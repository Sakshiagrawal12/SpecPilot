// Keep authorization codes out of the login page and its third-party scripts' URLs.
const query = new URLSearchParams(location.search);
history.replaceState(null, "", location.pathname);
try {
    const attempt = JSON.parse(sessionStorage.getItem("socialAttempt"));
    sessionStorage.removeItem("socialAttempt");
    let result;
    if (!attempt || attempt.state !== query.get("state") || Date.now() > attempt.expires) {
        result = { error: "Sign-in could not be verified. Start again." };
    } else if (query.has("error") || !query.get("code")) {
        result = { error: "Social sign-in was cancelled or denied." };
    } else {
        result = { provider: attempt.provider, callback: attempt.callback, verifier: attempt.verifier, code: query.get("code") };
    }
    sessionStorage.setItem("socialResult", JSON.stringify(result));
    location.replace(new URL("./index.html", document.baseURI).href);
} catch {
    document.getElementById("progress").textContent = "Allow site storage and try signing in again.";
}
