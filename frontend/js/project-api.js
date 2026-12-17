export function selectedProject() {
    const params = new URLSearchParams(location.search);
    const id = params.get("id") || params.get("project_id") || localStorage.getItem("selected_project_id");
    return /^[1-9]\d*$/.test(id) ? id : "";
}

export async function request(path, method = "GET", data) {
    const headers = { Authorization: "Bearer " + localStorage.getItem("access_token") };
    if (data) headers["Content-Type"] = "application/json";
    const response = await fetch(window.specPilotApi + path, {
        method, headers, body: JSON.stringify(data)
    });
    if (response.status === 401) {
        location.replace("../index.html");
        throw new Error("Please sign in again.");
    }
    if (!response.ok) throw new Error("Request failed (" + response.status + "). Please try again.");
    return response.json();
}
