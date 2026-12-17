import { request, selectedProject } from "./project-api.js";

const id = selectedProject();
const form = document.getElementById("editProject");
const fields = form.querySelector("fieldset");
const message = document.getElementById("editStatus");
const back = document.getElementById("cancel");
const original = {};

async function load() {
    if (!id) {
        message.textContent = "Choose a project from the dashboard first.";
        return;
    }
    back.href = "project-details.html?id=" + id;
    try {
        const project = await request("/projects/" + id);
        for (const input of fields.querySelectorAll("[name]")) {
            input.value = project[input.name] ?? "";
            original[input.name] = input.value;
        }
        fields.disabled = false;
        message.textContent = "";
    } catch (error) {
        message.textContent = error.message;
    }
}

form.addEventListener("submit", async event => {
    event.preventDefault();
    if (fields.disabled) return;
    const values = Object.fromEntries(new FormData(form));
    values.project_name = values.project_name.trim();
    if (!values.project_name) {
        message.textContent = "Enter a project name.";
        return;
    }
    fields.disabled = true;
    message.textContent = "Saving…";
    try {
        for (const [field, value] of Object.entries(values)) {
            if (value === original[field]) continue;
            await request("/projects/" + id + "/field", "PUT", { field, value });
            original[field] = value;
            if (field === "project_name" && localStorage.selected_project_id === id) {
                localStorage.selected_project_name = value;
            }
        }
        location.assign(back.href);
    } catch (error) {
        message.textContent = "Some changes may have been saved. " + error.message;
        fields.disabled = false;
    }
});

if (window.requireAuthentication()) load();
