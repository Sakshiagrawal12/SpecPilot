// Local development can access two separate account databases.
(() => {
    const hosted = "https://specpilot-1.onrender.com";
    const local = "http://127.0.0.1:8000";
    const development = ["localhost", "127.0.0.1"].includes(location.hostname);
    const sessionApi = () => development && localStorage.getItem("accountServer") !== "hosted"
        ? local : hosted;

    window.specPilotApi = sessionApi();
    window.socialApi = development ? local : hosted;
    window.passwordApi = hosted;

    window.saveSession = (data, server) => {
        if (!data?.access_token || !data.user?.id) throw new Error("The server returned an incomplete session.");
        if (server !== sessionApi() || String(data.user.id) !== localStorage.getItem("user_id")) {
            localStorage.removeItem("selected_project_id");
            localStorage.removeItem("selected_project_name");
        }
        localStorage.setItem("accountServer", server === hosted ? "hosted" : "local");
        localStorage.setItem("user", JSON.stringify(data.user));
        localStorage.setItem("user_id", data.user.id);
        localStorage.setItem("access_token", data.access_token);
    };

    if (development) {
        document.addEventListener("DOMContentLoaded", () => {
            const google = document.querySelector('[data-provider="google"]');
            if (google) google.append(" (local account)");
        });
        // An existing dashboard tab must switch servers when another tab changes accounts.
        const checkServer = () => {
            if (location.pathname.includes("/pages/") && sessionApi() !== window.specPilotApi) location.reload();
        };
        window.addEventListener("storage", checkServer);
        window.addEventListener("pageshow", checkServer);
    }
})();
