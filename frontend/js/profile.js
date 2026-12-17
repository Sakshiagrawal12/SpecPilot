import { request } from "./project-api.js";

const byId = id => document.getElementById(id);

function displayAccount(user) {
    const name = user.name || user.email || "SpecPilot user";
    byId("name").textContent = name;
    byId("email").textContent = user.email || "";
    byId("avatar").textContent = name.trim().split(/\s+/).slice(0, 2)
        .map(word => word.charAt(0)).join("").toUpperCase();
    byId("accountSource").textContent = new URL(window.specPilotApi).hostname === "127.0.0.1"
        ? "Local development" : "SpecPilot Cloud";
}

async function loadProjects() {
    const status = byId("projectStatus");
    try {
        const response = await request("/projects/");
        const projects = Array.isArray(response) ? response : response.projects;
        byId("count").textContent = "(" + projects.length + ")";
        status.textContent = projects.length ? "" : "Create your first project to get started.";
        for (const project of projects) {
            const id = encodeURIComponent(project.id ?? project.project_id);
            const row = document.createElement("li");
            const link = document.createElement("a");
            row.className = "border-t border-outline-variant flex flex-wrap items-center justify-between gap-3 py-4";
            link.className = "font-semibold hover:text-primary break-words min-w-0 max-w-full";
            link.href = "project-details.html?id=" + id;
            link.textContent = project.project_name || project.name || "Untitled project";
            const feedback = document.createElement("a");
            feedback.className = "text-primary font-label-md text-label-md";
            feedback.href = "feedback.html?id=" + id;
            feedback.textContent = "Add feedback";
            feedback.setAttribute("aria-label", "Add feedback for " + link.textContent);
            row.append(link, feedback);
            byId("projects").append(row);
        }
    } catch {
        status.textContent = "Could not load your projects. Refresh to retry.";
    }
}

if (window.requireAuthentication()) {
    displayAccount(window.getCurrentUser());
    request("/auth/me").then(displayAccount).catch(() => {
        byId("profileStatus").textContent = "Showing saved account details. Refresh to try again.";
    });
    loadProjects();
}
