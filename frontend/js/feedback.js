import { request, selectedProject } from "./project-api.js";

const byId = id => document.getElementById(id);
const project = byId("projectSelect");
const notes = byId("feedbackNotes");
const list = byId("feedbackTasksList");
const status = byId("feedbackStatus");
const backlog = byId("backlog");
const add = byId("addToBacklogBtn");
const checkboxes = () => [...list.querySelectorAll('input[type="checkbox"]')];
const projectStatus = byId("projectStatus");
const view = byId("viewBacklogBtn");
const generate = byId("generateFeedbackBtn");
const titleOf = box => box.parentElement.querySelector('input[type="text"]');
const key = value => value.trim().replace(/\s+/g, " ").toLowerCase();
let backlogVersion = 0;

function syncNotes() {
    notes.value = checkboxes().map(box => titleOf(box).value).join("\n");
}

function updateSelection() {
    const count = checkboxes().filter(box => box.checked).length;
    byId("selectedCountText").textContent = count + " selected";
    byId("selectionBar").classList.toggle("hidden", !count);
    byId("noFeedbackTasks").classList.toggle("hidden", !!list.childElementCount);
}

function clearPreview() {
    list.replaceChildren();
    status.textContent = "";
    updateSelection();
}

function changeProject() {
    clearPreview();
    backlogVersion++;
    backlog.hidden = true;
    view.disabled = !project.value;
    projectStatus.textContent = project.value ? "" : "Select a project to review feedback.";
    const name = project.selectedOptions[0].text;
    byId("sidebarProjectName").textContent = project.value ? name : "No project selected";
    if (project.value) {
        localStorage.setItem("selected_project_id", project.value);
        localStorage.setItem("selected_project_name", name);
    }
}

async function loadProjects() {
    try {
        const data = await request("/projects/");
        const projects = Array.isArray(data) ? data : data.projects;
        project.replaceChildren(new Option(projects.length ? "Select project" : "Create a project first", ""));
        for (const item of projects) {
            project.add(new Option(item.project_name || item.name, item.id ?? item.project_id));
        }
        project.value = selectedProject();
        if (!project.value) project.selectedIndex = projects.length === 1 ? 1 : 0;
        changeProject();
        if (!projects.length) {
            byId("createFirstProject").classList.remove("hidden");
            projectStatus.textContent = "Create a project before adding feedback.";
        }
    } catch (error) {
        project.replaceChildren(new Option("Could not load projects", ""));
        projectStatus.textContent = error.message;
    }
}

project.onchange = () => {
    const url = new URL(location.href);
    url.searchParams.delete("project_id");
    if (project.value) url.searchParams.set("id", project.value);
    else url.searchParams.delete("id");
    history.replaceState(null, "", url);
    changeProject();
};
notes.oninput = clearPreview;
generate.onclick = () => {
    clearPreview();
    if (!project.value) {
        status.textContent = "Choose a project first.";
        return;
    }
    const titles = notes.value.split(/\r?\n/)
        .map(line => line.trim().replace(/^(?:[-*•]|\d+[.)])\s+/, ""))
        .filter(Boolean);
    if (!titles.length) {
        status.textContent = "Enter at least one feedback note.";
        notes.focus();
        return;
    }
    for (const title of titles) {
        const row = byId("feedbackTask").content.firstElementChild.cloneNode(true);
        const index = list.childElementCount + 1;
        const box = row.querySelector('[type="checkbox"]');
        box.setAttribute("aria-label", "Select task " + index);
        titleOf(box).value = title;
        titleOf(box).setAttribute("aria-label", "Task title " + index);
        row.querySelector("select").setAttribute("aria-label", "Priority " + index);
        list.append(row);
    }
    updateSelection();
    list.scrollIntoView({ block: "center" });
};

list.oninput = event => {
    if (event.target.type === "text") syncNotes();
};
list.onchange = updateSelection;
for (const id of ["selectAllBtn", "clearSelectionBtn"]) {
    byId(id).onclick = () => {
        for (const box of checkboxes()) box.checked = id === "selectAllBtn";
        updateSelection();
    };
}

add.onclick = async () => {
    const selected = checkboxes().filter(box => box.checked);
    if (!project.value || !selected.length || add.disabled) return;
    for (const box of selected) {
        const input = titleOf(box);
        if (!input.value.trim() || input.value.trim().length > 255) {
            status.textContent = "Each task needs a title of 1 to 255 characters.";
            input.focus();
            return;
        }
    }
    const path = "/tasks/project/" + project.value;
    const controls = [project, notes, add, generate, byId("selectAllBtn"),
        byId("clearSelectionBtn"), view, ...list.querySelectorAll("input, select")];
    controls.forEach(control => control.disabled = true);
    backlogVersion++;
    backlog.hidden = true;
    projectStatus.textContent = "";
    let saved = 0;
    let skipped = 0;
    status.textContent = "Checking the backlog…";
    try {
        const tasks = await request(path);
        const known = new Set(tasks.map(task => key(task.task_title)));
        for (const box of selected) {
            const title = titleOf(box).value.trim();
            const priority = box.parentElement.querySelector("select").value;
            if (known.has(key(title))) {
                skipped++;
                box.checked = false;
                continue;
            }
            status.textContent = "Adding tasks…";
            await request(path, "POST", { task_title: title, priority, source: "feedback" });
            known.add(key(title));
            box.parentElement.remove();
            saved++;
        }
        status.textContent = saved + " added to the backlog." +
            (skipped ? " Skipped " + skipped + " matching titles." : "");
    } catch (error) {
        status.textContent = saved + " confirmed. Check the backlog before retrying. " + error.message;
    } finally {
        syncNotes();
        controls.forEach(control => control.disabled = false);
        updateSelection();
        status.scrollIntoView({ block: "center" });
    }
};

byId("closeBacklog").onclick = () => {
    backlog.hidden = true;
    view.focus();
};
view.onclick = async () => {
    const id = project.value;
    if (!id) return;
    const version = ++backlogVersion;
    projectStatus.textContent = "Loading backlog…";
    backlog.hidden = true;
    try {
        const tasks = await request("/tasks/project/" + id);
        if (version !== backlogVersion) return;
        projectStatus.textContent = "";
        const items = backlog.querySelector("ul");
        items.replaceChildren();
        for (const task of tasks) {
            const item = document.createElement("li");
            item.className = "flex flex-wrap items-center justify-between gap-2 py-3";
            const title = document.createElement("span");
            title.className = "break-words min-w-0 max-w-full";
            title.textContent = task.task_title;
            const meta = document.createElement("span");
            meta.className = "text-xs text-on-surface-variant";
            meta.textContent = (task.priority || "Medium") + " · " + (task.status || "Todo");
            item.append(title, meta);
            items.append(item);
        }
        if (!tasks.length) items.textContent = "No tasks yet.";
        backlog.hidden = false;
        backlog.scrollIntoView({ block: "nearest" });
    } catch (error) {
        if (version === backlogVersion) projectStatus.textContent = error.message;
    }
};

const zone = byId("dropzone");
const fileInput = byId("imageFileInput");
const preview = byId("imagePreview");
function showImage(file) {
    if (file && !file.type.startsWith("image/")) {
        status.textContent = "Choose an image file.";
        return;
    }
    if (preview.src.startsWith("blob:")) URL.revokeObjectURL(preview.src);
    preview.removeAttribute("src");
    if (file) preview.src = URL.createObjectURL(file);
    byId("fileNameText").textContent = file?.name || "";
    byId("dropzonePrompt").classList.toggle("hidden", !!file);
    byId("imagePreviewContainer").classList.toggle("hidden", !file);
    fileInput.value = "";
}
document.addEventListener("paste", event => {
    const image = [...event.clipboardData.files].find(file => file.type.startsWith("image/"));
    if (image) {
        event.preventDefault();
        showImage(image);
    }
});
zone.onclick = () => fileInput.click();
zone.onkeydown = event => {
    if (event.target === zone && ["Enter", " "].includes(event.key)) {
        event.preventDefault();
        fileInput.click();
    }
};
zone.ondragover = event => event.preventDefault();
zone.ondrop = event => {
    event.preventDefault();
    showImage(event.dataTransfer.files[0]);
};
fileInput.onchange = () => showImage(fileInput.files[0]);
byId("removeFileBtn").onclick = event => {
    event.stopPropagation();
    showImage(null);
};

if (window.requireAuthentication()) loadProjects();
