// Shared chrome for signed-in pages. Each page supplies its header control.
(() => {
    const header = document.querySelector(".mobile-main-content > header");
    document.body.insertAdjacentHTML("afterbegin", `
        <div id="mobileSidebarOverlay" class="fixed inset-0 bg-black/40 z-40 hidden md:hidden"></div>
        <aside id="mainSidebar" class="w-sidebar-width h-screen fixed left-0 top-0 bg-surface-container-lowest border-r border-outline-variant hidden md:flex flex-col z-50">
        <div class="flex items-center gap-3 px-4 py-4 border-b border-outline-variant">
        <div class="w-8 h-8 rounded-full bg-primary-container flex items-center justify-center text-on-primary-container flex-shrink-0">
        <span class="material-symbols-outlined text-[20px]"> rocket_launch </span>
        </div>
        <div class="min-w-0">
        <h1 class="font-headline-md text-headline-md font-bold text-primary"> SpecPilot </h1>
        <p class="font-label-sm text-label-sm text-on-surface-variant"> AI Project Manager </p>
        </div>
        <button id="mobileSidebarClose" type="button" aria-label="Close navigation" class="md:hidden ml-auto p-2 rounded-full text-on-surface-variant hover:bg-surface-container-high transition-colors">
        <span class="material-symbols-outlined"> close </span>
        </button>
        </div>
        <nav class="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        <a href="dashboard.html" data-page="dashboard" class="sidebar-link flex items-center gap-3 text-on-surface-variant hover:bg-surface-container-high hover:text-primary transition-colors duration-200 px-4 py-3 rounded-lg group">
        <span class="material-symbols-outlined text-outline group-hover:text-primary"> dashboard </span>
        <span class="font-label-md text-label-md"> Dashboard </span>
        </a>
        <a href="project-details.html" data-page="project-details" class="sidebar-link flex items-center gap-3 text-on-surface-variant hover:bg-surface-container-high hover:text-primary transition-colors duration-200 px-4 py-3 rounded-lg group">
        <span class="material-symbols-outlined text-outline group-hover:text-primary"> folder_open </span>
        <span class="font-label-md text-label-md"> Projects </span>
        </a>
        <a href="agent.html" data-page="agent" class="sidebar-link flex items-center gap-3 text-on-surface-variant hover:bg-surface-container-high hover:text-primary transition-colors duration-200 px-4 py-3 rounded-lg group">
        <span class="material-symbols-outlined text-outline group-hover:text-primary"> smart_toy </span>
        <span class="font-label-md text-label-md"> SpecPilot Agent </span>
        </a>
        <a href="code-spec.html" data-page="code-spec" class="sidebar-link flex items-center gap-3 text-on-surface-variant hover:bg-surface-container-high hover:text-primary transition-colors duration-200 px-4 py-3 rounded-lg group">
        <span class="material-symbols-outlined text-outline group-hover:text-primary"> code </span>
        <span class="font-label-md text-label-md"> Code Spec </span>
        </a>
        <a href="feedback.html" data-page="feedback" class="sidebar-link flex items-center gap-3 text-on-surface-variant hover:bg-surface-container-high hover:text-primary transition-colors duration-200 px-4 py-3 rounded-lg group">
        <span class="material-symbols-outlined text-outline group-hover:text-primary"> feedback </span>
        <span class="font-label-md text-label-md"> Feedback </span>
        </a>
        <div id="sidebarCurrentProject" class="mt-5 mx-1 p-3 rounded-lg bg-surface-container-low border border-outline-variant">
        <div class="text-[10px] font-bold tracking-wider text-on-surface-variant mb-1"> CURRENT PROJECT </div>
        <div id="sidebarProjectName" class="text-sm font-semibold text-on-surface break-words"> No project selected </div>
        </div>
        </nav>
        <div class="p-3 border-t border-outline-variant space-y-2">
        <button id="newProjectBtn" type="button" class="w-full bg-primary hover:bg-[#3730a3] text-on-primary font-label-md text-label-md py-3 px-4 rounded-[12px] flex items-center justify-center gap-2 shadow-sm hover:shadow-md transition-all duration-200 active:scale-95">
        <span class="material-symbols-outlined text-[18px]"> add </span> New Project </button>
        <button type="button" id="sidebarProfileButton" data-page="profile" class="sidebar-link sidebar-button w-full flex items-center gap-3 text-on-surface-variant hover:bg-surface-container-high hover:text-primary px-4 py-3 rounded-lg transition-colors">
        <span class="material-symbols-outlined"> account_circle </span>
        <span class="font-label-md text-label-md"> Profile </span>
        </button>
        <button type="button" id="sidebarLogoutButton" class="sidebar-link sidebar-button w-full flex items-center gap-3 text-on-surface-variant hover:bg-error-container hover:text-error px-4 py-3 rounded-lg transition-colors">
        <span class="material-symbols-outlined"> logout </span>
        <span class="font-label-md text-label-md"> Logout </span>
        </button>
        </div>
        </aside>
    `);
    header.insertAdjacentHTML("afterbegin", `
        <button id="mobileMenuButton" type="button" aria-label="Open navigation" class="p-2 rounded-full text-on-surface-variant hover:bg-surface-container-highest transition-colors">
        <span class="material-symbols-outlined"> menu </span>
        </button>
    `);
    header.insertAdjacentHTML("beforeend", `
        <div class="ml-auto flex items-center gap-2">
        <div class="relative ml-2">
        <button id="userProfileBtn" type="button" class="flex items-center gap-2 px-2 py-1.5 rounded-xl hover:bg-surface-container-high transition-colors border border-transparent hover:border-outline-variant/30">
        <div id="userProfileInitial" class="w-9 h-9 rounded-full bg-primary-fixed text-primary flex items-center justify-center font-bold text-sm border border-outline-variant"> U </div>
        <div class="hidden sm:block text-left min-w-0">
        <p id="userName" class="font-label-sm text-label-sm text-on-surface truncate font-bold max-w-[130px]"> User </p>
        <p id="userRole" class="text-[11px] leading-tight text-on-surface-variant truncate"> Project Member </p>
        </div>
        <span id="profileArrow" class="material-symbols-outlined text-[18px] text-on-surface-variant transition-transform"> expand_more </span>
        </button>
        <div id="profileDropdown" class="hidden absolute right-0 top-full mt-2 w-56 bg-surface-container-lowest border border-outline-variant rounded-xl shadow-lg z-50 overflow-hidden">
        <div class="px-4 py-3 border-b border-outline-variant">
        <p id="dropdownUserName" class="font-label-sm text-label-sm text-on-surface font-bold truncate"> User </p>
        <p id="dropdownUserEmail" class="text-[11px] text-on-surface-variant truncate"> User account </p>
        </div>
        <a href="profile.html" class="flex items-center gap-3 px-4 py-3 text-on-surface hover:bg-surface-container-high">
        <span class="material-symbols-outlined text-[20px]" aria-hidden="true">account_circle</span> View profile </a>
        <button id="signOutBtn" type="button" class="w-full flex items-center gap-3 px-4 py-3 text-left text-error hover:bg-error-container transition-colors">
        <span class="material-symbols-outlined text-[20px]"> logout </span>
        <span class="font-label-md text-label-md"> Sign Out </span>
        </button>
        </div>
        </div>
        </div>
    `);
    document.getElementById("newProjectBtn").onclick = () => location.assign("create-project.html");
    if (location.pathname.endsWith("/edit-project.html")) {
        document.querySelector('[data-page="project-details"]').classList.add("active");
    }
    setupUserProfile();

    function setupUserProfile() {
        const button = document.getElementById("userProfileBtn");
        const dropdown = document.getElementById("profileDropdown");
        function toggle(open) {
            button.setAttribute("aria-expanded", String(open));
            dropdown.classList.toggle("hidden", !open);
            document.getElementById("profileArrow").classList.toggle("rotate-180", open);
        }
        button.setAttribute("aria-controls", "profileDropdown");
        toggle(false);
        button.onclick = () => toggle(dropdown.classList.contains("hidden"));
        document.addEventListener("click", event => {
            if (!button.contains(event.target) && !dropdown.contains(event.target)) toggle(false);
        });
        document.addEventListener("keydown", event => {
            if (event.key === "Escape" && !dropdown.classList.contains("hidden")) {
                toggle(false);
                button.focus();
            }
        });
        document.getElementById("signOutBtn").onclick = window.signOut;
        const user = window.getCurrentUser();
        if (!user) return;
        const name = user.name || user.username || "User";
        document.getElementById("userName").textContent = name;
        document.getElementById("dropdownUserName").textContent = name;
        document.getElementById("userRole").textContent = user.role || "Project Member";
        document.getElementById("dropdownUserEmail").textContent = user.email || "User account";
        document.getElementById("userProfileInitial").textContent = name.trim().charAt(0).toUpperCase() || "U";
    }
})();
