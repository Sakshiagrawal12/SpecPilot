const loginForm = document.getElementById("loginForm");
const submitButton = loginForm.querySelector('[type="submit"]');
const label = document.getElementById("loginLabel");
const statusMessage = document.getElementById("loginStatus");
const providers = document.querySelectorAll("[data-provider]");
const cancelLink = document.getElementById("cancelLink");
const callback = new URL("./social-callback.html", location.href).href;
const names = { google: "Google", github: "GitHub" };
let pendingLink;

function base64url(bytes) {
    return btoa(String.fromCharCode(...bytes)).replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "");
}

async function post(path, body, token, server = window.socialApi) {
    const headers = { "Content-Type": "application/json" };
    if (token) headers.Authorization = "Bearer " + token;
    const response = await fetch(server + "/auth" + path, {
        method: "POST", headers, body: JSON.stringify(body), signal: AbortSignal.timeout(90000)
    });
    const data = await response.json().catch(() => null);
    if (!response.ok || !data) {
        if (path.startsWith("/social/") && response.status === 404) {
            throw new Error("Social sign-in is unavailable on this server. Please try again later.");
        }
        if (path === "/login" && response.status === 401) throw new Error("Invalid email or password.");
        throw new Error(typeof data?.detail === "string" ? data.detail : "Sign-in failed. Please try again.");
    }
    return data;
}

function showLink(link) {
    pendingLink = link;
    cancelLink.classList.toggle("hidden", !link);
    if (link) {
        sessionStorage.setItem("pendingLink", JSON.stringify(link));
        document.getElementById("email").value = link.email;
        statusMessage.textContent = "To link " + names[link.provider] + " to " + link.email +
            ", sign in once with your existing password or linked provider.";
    } else {
        sessionStorage.removeItem("pendingLink");
        statusMessage.textContent = "";
    }
}

async function finish(data, server = window.socialApi) {
    if (!data?.access_token || !data.user?.id) throw new Error("The server returned an incomplete session.");
    if (pendingLink) {
        if (pendingLink.email !== data.user.email) throw new Error("Sign in with the matching account or cancel linking.");
        await post("/social/link", { proof: pendingLink.proof }, data.access_token);
        showLink(null);
    }
    window.saveSession(data, server);
    location.assign("./pages/dashboard.html");
}

function setBusy(busy) {
    for (const control of [submitButton, cancelLink, ...providers]) control.disabled = busy;
    label.textContent = busy ? "Signing in…" : "Sign In";
}

async function run(action) {
    if (submitButton.disabled) return;
    setBusy(true);
    statusMessage.textContent = "";
    const waiting = setTimeout(() => {
        statusMessage.textContent = "Waiting for the sign-in service to respond…";
    }, 5000);
    try {
        await action();
    } catch (error) {
        if (error.name === "TimeoutError") statusMessage.textContent = "Sign-in timed out. Please try again.";
        else if (error.name === "SecurityError") statusMessage.textContent = "Allow site storage to sign in.";
        else if (error instanceof TypeError) statusMessage.textContent = "Could not reach the sign-in service. Please try again.";
        else statusMessage.textContent = error.message;
    } finally {
        clearTimeout(waiting);
        setBusy(false);
    }
}

loginForm.addEventListener("submit", event => {
    event.preventDefault();
    const server = pendingLink ? window.socialApi : window.passwordApi;
    run(async () => {
        const data = await post("/login", {
            email: document.getElementById("email").value.trim().toLowerCase(),
            password: document.getElementById("password").value
        }, null, server);
        await finish(data, server);
    });
});

for (const button of providers) {
    button.onclick = () => run(async () => {
        const provider = button.dataset.provider;
        if (pendingLink?.provider === provider) throw new Error("Use your original sign-in method to finish linking.");
        if (!crypto.subtle) throw new Error("Social sign-in requires HTTPS or localhost.");
        const state = base64url(crypto.getRandomValues(new Uint8Array(32)));
        const verifier = base64url(crypto.getRandomValues(new Uint8Array(32)));
        const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier));
        const challenge = base64url(new Uint8Array(digest));
        const { url } = await post("/social/" + provider + "/start", { state, challenge, redirect_uri: callback });
        const redirect = new URL(new URL(url).searchParams.get("redirect_uri"));
        // Start on the registered origin so sessionStorage survives the Google round trip.
        const loopback = ["localhost", "127.0.0.1"];
        const localGoogle = provider === "google" && loopback.includes(location.hostname)
            && loopback.includes(redirect.hostname) && redirect.protocol === "http:"
            && redirect.port === "5500"
            && ["/social-callback.html", "/frontend/social-callback.html"].includes(redirect.pathname);
        if (localGoogle && redirect.origin !== location.origin) {
            location.replace(redirect.origin + location.pathname + "#start-google");
            return;
        }
        if (!localGoogle && redirect.href !== callback) {
            throw new Error("Social sign-in is configured for " + redirect.origin + ". Open the sign-in page there.");
        }
        sessionStorage.setItem("socialAttempt", JSON.stringify({
            provider, state, verifier, callback: redirect.href, expires: Date.now() + 600000
        }));
        location.assign(url);
    });
}

cancelLink.onclick = () => showLink(null);
try {
    const link = JSON.parse(sessionStorage.getItem("pendingLink"));
    if (link) showLink(link.expires > Date.now() ? link : null);
    const result = JSON.parse(sessionStorage.getItem("socialResult"));
    sessionStorage.removeItem("socialResult");
    if (!result && location.hash === "#start-google") {
        history.replaceState(null, "", location.pathname);
        document.querySelector('[data-provider="google"]').click();
    }
    if (result) run(async () => {
        if (result.error) throw new Error(result.error);
        const { provider, code, verifier } = result;
        const data = await post("/social/" + provider + "/exchange", { code, verifier, redirect_uri: result.callback || callback });
        if (data.link) {
            showLink({ provider, proof: data.link, email: data.email, expires: Date.now() + 600000 });
        } else {
            await finish(data);
        }
    });
} catch {
    statusMessage.textContent = "Allow site storage to sign in.";
}
