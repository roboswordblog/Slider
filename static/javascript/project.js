
const projectId = window.sliderProjectId;
const projectName = window.sliderProjectName || "Project";

const API = {
    files: "/project/files",
    file: "/project/file",
    commit: "/project/commit",
    run: "/project/run"
};

let files = {};
let modifiedFiles = {};
let currentFile = null;
let saveTimers = {};
let isLoading = true;
let terminalMode = "terminal";
let terminalHistory = [];
let editor = null;
let highlightLayer = null;
let highlightCode = null;
let highlightLibraryReady = false;
let activeFilesPanelTab = "explorer";
let openEditorTabs = [];
let unsavedFiles = new Set();
let editorSettings = { fontSize: 13, tabSize: 4, wordWrap: false, minimap: false };
let searchPanel = null;
let cmView = null;
let cmModules = null;
let cmEditableCompartment = null;
let cmLanguageCompartment = null;
let cmWrapCompartment = null;

// ------------------------------
// DOM HELPERS
// ------------------------------

function element(id) {
    return document.getElementById(id);
}

function setText(id, value) {
    const node = element(id);
    if (node) node.textContent = value;
}


// ------------------------------
// CENTERED DIALOGS
// ------------------------------

function showDialog({
    title = "Slider",
    message = "",
    type = "notice",
    placeholder = "",
    defaultValue = "",
    confirmText = "Continue",
    danger = false
} = {}) {
    return new Promise(resolve => {
        const existing = element("sliderDialogOverlay");
        if (existing) existing.remove();

        const overlay = document.createElement("div");
        overlay.id = "sliderDialogOverlay";
        overlay.className = "sliderDialogOverlay";

        const dialog = document.createElement("div");
        dialog.className = "sliderDialog";
        dialog.setAttribute("role", "dialog");
        dialog.setAttribute("aria-modal", "true");

        const heading = document.createElement("h2");
        heading.textContent = title;
        const body = document.createElement("p");
        body.textContent = message;
        dialog.append(heading, body);

        let input = null;
        if (type === "prompt") {
            input = document.createElement("input");
            input.className = "sliderDialogInput";
            input.type = "text";
            input.placeholder = placeholder;
            input.value = defaultValue;
            dialog.appendChild(input);
        }

        const actions = document.createElement("div");
        actions.className = "sliderDialogActions";
        const cancel = document.createElement("button");
        cancel.type = "button";
        cancel.className = "sliderDialogCancel";
        cancel.textContent = type === "notice" ? "Close" : "Cancel";
        const confirm = document.createElement("button");
        confirm.type = "button";
        confirm.className = danger ? "sliderDialogConfirm danger" : "sliderDialogConfirm";
        confirm.textContent = type === "notice" ? "OK" : confirmText;
        actions.append(cancel, confirm);
        dialog.appendChild(actions);
        overlay.appendChild(dialog);
        document.body.appendChild(overlay);

        let closed = false;
        const close = value => {
            if (closed) return;
            closed = true;
            document.removeEventListener("keydown", onKeyDown);
            overlay.classList.remove("visible");
            setTimeout(() => overlay.remove(), 160);
            resolve(value);
        };
        const submit = () => close(type === "prompt" ? input.value : type === "confirm" ? true : true);
        const onKeyDown = event => {
            if (event.key === "Escape") close(type === "notice" ? true : null);
            if (event.key === "Enter" && type === "prompt") submit();
        };
        cancel.addEventListener("click", () => close(type === "notice" ? true : null));
        confirm.addEventListener("click", submit);
        overlay.addEventListener("click", event => {
            if (event.target === overlay) close(type === "notice" ? true : null);
        });
        document.addEventListener("keydown", onKeyDown);
        requestAnimationFrame(() => overlay.classList.add("visible"));
        if (input) input.focus(); else confirm.focus();
    });
}

function showNotice(message, title = "Slider") {
    return showDialog({ title, message, type: "notice", confirmText: "OK" });
}

function showPrompt(message, title = "Slider", placeholder = "", defaultValue = "") {
    return showDialog({ title, message, type: "prompt", placeholder, defaultValue, confirmText: "Continue" });
}

function showConfirm(message, title = "Are you sure?", danger = false) {
    return showDialog({ title, message, type: "confirm", confirmText: danger ? "Delete" : "Continue", danger });
}

function updateSaveStatus(message) {
    const status =
        element("saveStatus") ||
        document.querySelector(".saveStatus");

    if (status) status.textContent = message;
}

// ------------------------------
// API
// ------------------------------

async function apiRequest(url, method = "GET", data = null) {
    const options = {
        method,
        credentials: "same-origin",
        headers: {}
    };

    if (data !== null) {
        options.headers["Content-Type"] = "application/json";
        options.body = JSON.stringify(data);
    }

    const response = await fetch(url, options);

    let result;

    try {
        result = await response.json();
    } catch {
        throw new Error(
            `Server returned an invalid response (${response.status}).`
        );
    }

    if (!response.ok) {
        throw new Error(
            result.message || `Request failed (${response.status})`
        );
    }

    return result;
}

// ------------------------------
// LOCAL CACHE
// ------------------------------

function cacheKey() {
    return `slider_project_${projectId}`;
}

function saveLocalCache() {
    if (!projectId) return;

    try {
        localStorage.setItem(cacheKey(), JSON.stringify({
            files,
            modifiedFiles
        }));
    } catch (error) {
        console.error("Could not save project cache:", error);
    }
}

function loadLocalCache() {
    if (!projectId) return;

    try {
        const cached = localStorage.getItem(cacheKey());

        if (!cached) return;

        const data = JSON.parse(cached);

        if (
            data.files &&
            typeof data.files === "object"
        ) {
            files = {
                ...files,
                ...data.files
            };
        }

        if (
            data.modifiedFiles &&
            typeof data.modifiedFiles === "object"
        ) {
            modifiedFiles = data.modifiedFiles;

            Object.entries(modifiedFiles).forEach(([path, content]) => {
                if (content === null) {
                    delete files[path];
                } else {
                    files[path] = content;
                }
            });
        }
    } catch (error) {
        console.error("Could not load project cache:", error);
    }
}

// ------------------------------
// PROJECT LOADING
// ------------------------------

async function loadProject() {
    if (!projectId) {
        updateSaveStatus("Missing project ID");
        addTerminalLine("Error: Project ID was not provided.");
        return;
    }

    updateSaveStatus("Loading project...");

    setText("projectTitle", projectName);
    setText("fileProjectName", projectName.toUpperCase());

    try {
        const result = await apiRequest(
            `${API.files}?project_id=${encodeURIComponent(projectId)}`
        );

        if (
            !result.files ||
            typeof result.files !== "object" ||
            Array.isArray(result.files)
        ) {
            throw new Error("Invalid files response from server.");
        }

        files = result.files;
        modifiedFiles = {};

        loadLocalCache();

        renderFilesPanel();

        const firstFile = getVisibleFiles()[0];

        if (firstFile) {
            openFile(firstFile);
        } else {
            clearEditor();
        }

        updateSaveStatus("Connected");
        addTerminalLine("Project loaded.");

    } catch (error) {
        console.error("Project loading failed:", error);

        // Try to restore locally cached project data.
        files = {};
        modifiedFiles = {};

        loadLocalCache();

        renderFilesPanel();

        const firstFile = getVisibleFiles()[0];

        if (firstFile) {
            openFile(firstFile);
            updateSaveStatus("Offline - cached files");
        } else {
            clearEditor();
            updateSaveStatus("Loading failed");
        }

        addTerminalLine("Project loading failed: " + error.message);

    } finally {
        isLoading = false;
        updateLineNumbers();
    }
}

// ------------------------------
// FILE EXPLORER
// ------------------------------

const collapsedFolders = new Set();
const FOLDER_MARKER = ".slider-folder";
let explorerClipboard = null;
let activeContextMenu = null;

function normalizePath(path) {
    return String(path).replace(/\\/g, "/").split("/")
        .filter(part => part && part !== "." && part !== "..")
        .join("/");
}

function isFolderMarker(path) {
    return path.split("/").pop() === FOLDER_MARKER;
}

function getFolderPaths() {
    const folders = new Set();
    Object.keys(files).forEach(path => {
        const parts = path.split("/");
        for (let i = 1; i < parts.length; i++) folders.add(parts.slice(0, i).join("/"));
        if (isFolderMarker(path)) folders.add(parts.slice(0, -1).join("/"));
    });
    return folders;
}

function getVisibleFiles() {
    return Object.keys(files).filter(path => !isFolderMarker(path)).sort();
}

function renderFilesPanel() {
    const filesBar = element("filesBar");
    if (!filesBar) {
        console.error("Missing #filesBar element.");
        return;
    }

    filesBar.style.display = "block";
    filesBar.innerHTML = `
        <div class="filesPanelTabs">
            <button type="button" class="filesPanelTab" id="explorerTabButton">Explorer</button>
            <button type="button" class="filesPanelTab" id="sourceControlTabButton">Source Control</button>
        </div>
        <div id="explorerPanel" class="filesPanelView">
            <div class="panelHeader">
                <h3>Files</h3>
                <div class="panelActions">
                    <button type="button" id="uploadFilesButton" title="Upload text/code files" aria-label="Upload text/code files">↑</button>
                    <button type="button" id="newFileButton" title="New file">＋</button>
                    <button type="button" id="newFolderButton" title="New folder">▱</button>
                    <input type="file" id="uploadFilesInput" multiple hidden>
                </div>
            </div>
            <div class="projectFiles">
                <div class="fileProjectName" id="fileProjectName"></div>
                <div id="fileTree"></div>
            </div>
        </div>
        <div id="sourceControlPanel" class="filesPanelView" hidden>
            <div class="sourceControlContent">
                <div class="sourceControlHeading">
                    <span class="sourceControlIcon">↗</span>
                    <div>
                        <h3>Source Control</h3>
                        <p>Save a snapshot of your current changes.</p>
                    </div>
                </div>
                <label class="commitMessageLabel" for="commitMessageInput">Commit message</label>
                <textarea id="commitMessageInput" class="commitMessageInput" rows="4" placeholder="Describe what you changed..."></textarea>
                <div class="sourceControlChangeCount" id="sourceControlChangeCount"></div>
                <button type="button" class="commitButton" id="sourceCommitButton">
                    <span>Commit</span>
                    <span aria-hidden="true">→</span>
                </button>
            </div>
        </div>
    `;

    setText("fileProjectName", projectName.toUpperCase());
    element("newFileButton").addEventListener("click", createFile);
    element("newFolderButton").addEventListener("click", createFolder);
    element("uploadFilesButton").addEventListener("click", () => element("uploadFilesInput").click());
    element("uploadFilesInput").addEventListener("change", event => {
        uploadProjectFiles(event.target.files);
        event.target.value = "";
    });
    element("explorerTabButton").addEventListener("click", () => switchFilesPanelTab("explorer"));
    element("sourceControlTabButton").addEventListener("click", () => switchFilesPanelTab("source"));
    element("sourceCommitButton").addEventListener("click", commitProject);
    renderFileTree();
    switchFilesPanelTab(activeFilesPanelTab);
}

function switchFilesPanelTab(tab) {
    activeFilesPanelTab = tab === "source" ? "source" : "explorer";
    const explorerPanel = element("explorerPanel");
    const sourcePanel = element("sourceControlPanel");
    const explorerButton = element("explorerTabButton");
    const sourceButton = element("sourceControlTabButton");
    if (!explorerPanel || !sourcePanel || !explorerButton || !sourceButton) return;

    explorerPanel.hidden = activeFilesPanelTab !== "explorer";
    sourcePanel.hidden = activeFilesPanelTab !== "source";
    explorerButton.classList.toggle("active", activeFilesPanelTab === "explorer");
    sourceButton.classList.toggle("active", activeFilesPanelTab === "source");

    if (activeFilesPanelTab === "source") renderSourceControlPanel();
}

function renderSourceControlPanel() {
    const messageInput = element("commitMessageInput");
    const count = element("sourceControlChangeCount");
    const commitButton = element("sourceCommitButton");
    const changedCount = Object.keys(modifiedFiles).length;

    if (count) {
        count.textContent = changedCount === 0
            ? "No pending changes"
            : `${changedCount} ${changedCount === 1 ? "file" : "files"} changed and ready to commit`;
    }
    if (commitButton) commitButton.disabled = changedCount === 0;
    if (messageInput && !messageInput.value && changedCount > 0) {
        messageInput.placeholder = "Describe what you changed...";
    }
}

function updateSourceControlTab() {
    if (activeFilesPanelTab === "source") renderSourceControlPanel();
}

function renderFileTree() {
    const fileTree = element("fileTree");
    if (!fileTree) return;
    fileTree.innerHTML = "";

    const root = { folders: new Map(), files: [] };
    const paths = Object.keys(files).sort();

    paths.forEach(path => {
        const parts = path.split("/");
        let node = root;
        for (let i = 0; i < parts.length - 1; i++) {
            const folderPath = parts.slice(0, i + 1).join("/");
            if (!node.folders.has(parts[i])) {
                node.folders.set(parts[i], { name: parts[i], path: folderPath, folders: new Map(), files: [] });
            }
            node = node.folders.get(parts[i]);
        }
        if (parts[parts.length - 1] === FOLDER_MARKER) return;
        node.files.push({ name: parts[parts.length - 1], path });
    });

    if (paths.length === 0) {
        fileTree.innerHTML = '<p class="noFiles">No files yet. Create a file or folder.</p>';
        return;
    }

    function renderDirectory(node, parent) {
        [...node.folders.values()].sort((a, b) => a.name.localeCompare(b.name)).forEach(folder => {
            const row = document.createElement("div");
            row.className = "folderItem";
            const folderButton = document.createElement("button");
            folderButton.type = "button";
            folderButton.className = "folderButton";
            const arrow = document.createElement("span");
            arrow.className = "folderArrow";
            arrow.textContent = collapsedFolders.has(folder.path) ? "▸" : "▾";
            const icon = document.createElement("span");
            icon.className = "folderIcon";
            icon.textContent = "▰";
            const name = document.createElement("span");
            name.className = "folderName";
            name.textContent = folder.name;
            folderButton.append(arrow, icon, name);
            folderButton.addEventListener("click", () => {
                if (collapsedFolders.has(folder.path)) collapsedFolders.delete(folder.path);
                else collapsedFolders.add(folder.path);
                renderFileTree();
            });
            const deleteButton = document.createElement("button");
            deleteButton.type = "button";
            deleteButton.className = "folderDeleteButton";
            deleteButton.textContent = "×";
            deleteButton.title = "Delete folder";
            deleteButton.addEventListener("click", event => {
                event.stopPropagation();
                deleteFolder(folder.path);
            });
            row.append(folderButton, deleteButton);
            parent.appendChild(row);
            row.addEventListener("contextmenu", event => {
                event.preventDefault();
                event.stopPropagation();
                showExplorerContextMenu(event.clientX, event.clientY, [
                    { label: "Copy folder", action: () => copyExplorerItem("folder", folder.path) },
                    { label: "Paste into folder", action: () => pasteExplorerItem(folder.path), disabled: !explorerClipboard },
                    { separator: true },
                    { label: "Delete folder", danger: true, action: () => deleteFolder(folder.path) }
                ]);
            });

            if (!collapsedFolders.has(folder.path)) {
                const children = document.createElement("div");
                children.className = "folderChildren";
                parent.appendChild(children);
                renderDirectory(folder, children);
            }
        });

        node.files.sort((a, b) => a.name.localeCompare(b.name)).forEach(file => {
            const button = document.createElement("button");
            button.type = "button";
            button.className = "fileItem";
            if (file.path === currentFile) button.classList.add("selected");
            const icon = document.createElement("span");
            icon.className = "fileIcon " + getFileIconClass(file.path);
            icon.textContent = getFileIconText(file.path);
            const name = document.createElement("span");
            name.className = "fileName";
            name.textContent = file.name;
            button.append(icon, name);
            button.addEventListener("click", () => openFile(file.path));
            button.addEventListener("contextmenu", event => {
                event.preventDefault();
                event.stopPropagation();
                const parentPath = file.path.includes("/") ? file.path.slice(0, file.path.lastIndexOf("/")) : "";
                showExplorerContextMenu(event.clientX, event.clientY, [
                    { label: "Copy file", action: () => copyExplorerItem("file", file.path) },
                    { label: "Paste here", action: () => pasteExplorerItem(parentPath), disabled: !explorerClipboard },
                    { separator: true },
                    { label: "Delete file", danger: true, action: () => deleteExplorerFile(file.path) }
                ]);
            });
            parent.appendChild(button);
        });
    }
    fileTree.oncontextmenu = event => {
        if (event.target.closest(".fileItem, .folderItem")) return;
        event.preventDefault();
        showExplorerContextMenu(event.clientX, event.clientY, [
            { label: "Paste", action: () => pasteExplorerItem(""), disabled: !explorerClipboard },
            { label: "New file", action: createFile },
            { label: "New folder", action: createFolder }
        ]);
    };
    renderDirectory(root, fileTree);
}

function closeExplorerContextMenu() {
    if (activeContextMenu) activeContextMenu.remove();
    activeContextMenu = null;
    document.removeEventListener("keydown", onContextMenuKey);
}

function showExplorerContextMenu(x, y, items) {
    closeExplorerContextMenu();
    const menu = document.createElement("div");
    menu.className = "explorerContextMenu";
    menu.addEventListener("contextmenu", event => event.preventDefault());
    items.forEach(item => {
        if (item.separator) {
            const divider = document.createElement("div");
            divider.className = "explorerContextDivider";
            menu.appendChild(divider);
            return;
        }
        const button = document.createElement("button");
        button.type = "button";
        button.className = item.danger ? "contextDanger" : "";
        button.textContent = item.label;
        button.disabled = Boolean(item.disabled);
        button.addEventListener("click", async () => {
            closeExplorerContextMenu();
            if (item.action) await item.action();
        });
        menu.appendChild(button);
    });
    document.body.appendChild(menu);
    const rect = menu.getBoundingClientRect();
    menu.style.left = `${Math.max(8, Math.min(x, window.innerWidth - rect.width - 8))}px`;
    menu.style.top = `${Math.max(8, Math.min(y, window.innerHeight - rect.height - 8))}px`;
    activeContextMenu = menu;
    setTimeout(() => {
        document.addEventListener("click", closeExplorerContextMenu, { once: true });
        document.addEventListener("keydown", onContextMenuKey);
    }, 0);
}

function onContextMenuKey(event) {
    if (event.key === "Escape") closeExplorerContextMenu();
    if (!activeContextMenu) document.removeEventListener("keydown", onContextMenuKey);
}

function copyExplorerItem(type, path) {
    const prefix = type === "folder" ? path + "/" : path;
    const entries = Object.keys(files)
        .filter(filePath => type === "folder" ? filePath.startsWith(prefix) : filePath === path)
        .map(filePath => ({ relative: type === "folder" ? filePath.slice(prefix.length) : filePath.split("/").pop(), content: files[filePath] }));
    if (!entries.length) return;
    explorerClipboard = { type, name: path.split("/").pop(), entries };
    addTerminalLine(`Copied ${type} ${path}`);
}

async function pasteExplorerItem(targetFolder) {
    if (!explorerClipboard) return;
    const clipboard = explorerClipboard;
    const baseName = clipboard.name;
    let destinationName = baseName;
    let destinationRoot = targetFolder ? `${targetFolder}/${destinationName}` : destinationName;
    const exists = root => clipboard.type === "folder"
        ? Object.keys(files).some(path => path === root || path.startsWith(root + "/"))
        : Object.prototype.hasOwnProperty.call(files, root);
    let copyNumber = 1;
    while (exists(destinationRoot)) {
        const dot = clipboard.type === "file" ? destinationName.lastIndexOf(".") : -1;
        const stem = dot > 0 ? destinationName.slice(0, dot) : destinationName;
        const extension = dot > 0 ? destinationName.slice(dot) : "";
        destinationName = `${stem} copy${copyNumber > 1 ? ` ${copyNumber}` : ""}${extension}`;
        destinationRoot = targetFolder ? `${targetFolder}/${destinationName}` : destinationName;
        copyNumber++;
    }
    const created = [];
    try {
        for (const entry of clipboard.entries) {
            const newPath = clipboard.type === "folder"
                ? `${destinationRoot}/${entry.relative}`
                : destinationRoot;
            await apiRequest(API.file, "POST", { project_id: projectId, path: newPath, content: entry.content });
            files[newPath] = entry.content;
            modifiedFiles[newPath] = entry.content;
            created.push(newPath);
        }
        saveLocalCache();
        renderFileTree();
        updateSaveStatus("Pasted");
        addTerminalLine(`Pasted ${clipboard.type} as ${destinationRoot}`);
    } catch (error) {
        await showNotice(`Could not finish pasting: ${error.message}`, "Paste failed");
        saveLocalCache();
        renderFileTree();
    }
}

async function deleteExplorerFile(path) {
    if (!await showConfirm(`Delete ${path}?`, "Delete file", true)) return;
    try {
        await apiRequest(API.file, "DELETE", { project_id: projectId, path });
        delete files[path];
        modifiedFiles[path] = null;
        clearTimeout(saveTimers[path]);
        if (currentFile === path) clearEditor();
        saveLocalCache();
        renderFileTree();
        updateSaveStatus("File deleted");
        addTerminalLine(`Deleted ${path}`);
    } catch (error) {
        await showNotice("Could not delete file: " + error.message, "Delete failed");
    }
}

function getFileIconClass(path) {
    const extension = path.split(".").pop().toLowerCase();
    const icons = { py: "pythonIcon", js: "javascriptIcon", html: "htmlIcon", css: "cssIcon", md: "markdownIcon", json: "jsonIcon", txt: "textIcon" };
    return icons[extension] || "defaultIcon";
}

function getFileIconText(path) {
    const extension = path.split(".").pop().toLowerCase();
    const icons = { py: "Py", js: "JS", html: "H", css: "C", md: "M", json: "{}", txt: "T" };
    return icons[extension] || "F";
}

// ------------------------------
// EDITOR
// ------------------------------

function renderEditorTabs() {
    const tabs = document.querySelector(".editorTabs");
    if (!tabs) return;
    tabs.innerHTML = "";
    openEditorTabs.forEach(path => {
        const tab = document.createElement("button");
        tab.type = "button";
        tab.className = "editorTab" + (path === currentFile ? " active" : "");
        tab.title = path;
        const icon = document.createElement("span");
        icon.className = "fileIcon " + getFileIconClass(path);
        icon.textContent = getFileIconText(path);
        const name = document.createElement("span");
        name.className = "editorTabName";
        name.textContent = path.split("/").pop();
        const dirty = document.createElement("span");
        dirty.className = "editorDirtyDot";
        dirty.textContent = unsavedFiles.has(path) ? "●" : "";
        const close = document.createElement("span");
        close.className = "editorTabClose";
        close.textContent = "×";
        close.title = "Close tab";
        tab.append(icon, name, dirty, close);
        tab.addEventListener("click", event => {
            if (event.target === close) { closeEditorTab(path); return; }
            openFile(path);
        });
        tabs.appendChild(tab);
    });
}

function closeEditorTab(path) {
    if (unsavedFiles.has(path)) {
        const ok = window.confirm(`"${path}" has unsaved changes. Close it anyway?`);
        if (!ok) return;
    }
    openEditorTabs = openEditorTabs.filter(item => item !== path);
    if (currentFile === path) {
        const next = openEditorTabs[openEditorTabs.length - 1];
        if (next) openFile(next); else clearEditor();
    } else renderEditorTabs();
}

function clearEditor() {
    currentFile = null;
    if (editor) { editor.value = ""; editor.disabled = true; updateSyntaxHighlighting(); }
    setText("activeFileName", "No file selected");
    setText("editorBreadcrumb", "No file selected");
    const icon = element("activeFileIcon");
    if (icon) { icon.className = "fileIcon defaultIcon"; icon.textContent = "F"; }
    renderEditorTabs(); updateLineNumbers(); renderFileTree();
}

function openFile(path) {
    if (!Object.prototype.hasOwnProperty.call(files, path) || !editor) return;
    if (currentFile && currentFile !== path) files[currentFile] = editor.value;
    currentFile = path;
    if (!openEditorTabs.includes(path)) openEditorTabs.push(path);
    editor.disabled = false;
    editor.value = files[path];
    if (editor.setLanguage) editor.setLanguage(path);
    updateSyntaxHighlighting();
    setText("activeFileName", path);
    setText("editorBreadcrumb", path);
    const icon = element("activeFileIcon");
    if (icon) { icon.className = "fileIcon " + getFileIconClass(path); icon.textContent = getFileIconText(path); }
    renderEditorTabs(); renderFileTree(); updateLineNumbers(); editor.focus();
}

function editorChanged() {
    if (!currentFile || isLoading || !editor) return;

    const path = currentFile;
    const content = editor.value;

    files[path] = content;
    modifiedFiles[path] = content;
    unsavedFiles.add(path);

    saveLocalCache();
    renderEditorTabs();
    updateLineNumbers();
    updateSyntaxHighlighting();
    updateMiniMap();
    updateSaveStatus("Unsaved changes");
    updateSourceControlTab();

    clearTimeout(saveTimers[path]);

    saveTimers[path] = setTimeout(() => {
        saveFileToServer(path);
    }, 1000);
}

function updateLineNumbers() {
    const lineNumbers = element("lineNumbers");

    if (!lineNumbers || !editor) return;

    const lineCount = editor.value.split("\n").length;

    lineNumbers.textContent = Array.from(
        { length: lineCount },
        (_, index) => index + 1
    ).join("\n");

    syncEditorScroll();
}

function syncEditorScroll() {
    // CodeMirror owns its scroll container and line-number gutter.
}

// ------------------------------
// SAVING
// ------------------------------

async function saveFileToServer(path) {
    if (!Object.prototype.hasOwnProperty.call(files, path)) {
        return;
    }

    const content = files[path];

    try {
        await apiRequest(API.file, "PUT", {
            project_id: projectId,
            path,
            content
        });

        if (files[path] !== content) {
            // A newer edit is already waiting to sync.
        } else {
            unsavedFiles.delete(path);
            renderEditorTabs();
        }
        updateSaveStatus(unsavedFiles.size ? "Unsaved changes" : "All changes saved");

    } catch (error) {
        console.error("File save failed:", error);

        updateSaveStatus("Offline - changes cached");
        addTerminalLine(
            `Could not sync ${path}: ${error.message}`
        );
    }
}

function saveCurrentFile() {
    if (!currentFile) return;

    clearTimeout(saveTimers[currentFile]);
    saveFileToServer(currentFile);
}

// ------------------------------
// UPLOAD TEXT / CODE FILES
// ------------------------------

async function uploadProjectFiles(fileList) {
    const selectedFiles = Array.from(fileList || []);
    if (selectedFiles.length === 0) return;

    const preparedFiles = [];
    const invalidFiles = [];

    for (const file of selectedFiles) {
        const relativePath = file.webkitRelativePath || file.name;
        const path = normalizePath(relativePath);
        if (!path || isFolderMarker(path)) {
            invalidFiles.push(file.name);
            continue;
        }

        try {
            const content = await file.text();
            if (content.includes("\u0000")) {
                invalidFiles.push(file.name);
                continue;
            }
            preparedFiles.push({ path, content });
        } catch (error) {
            invalidFiles.push(file.name);
        }
    }

    if (preparedFiles.length === 0) {
        await showNotice("No readable text or code files were selected.", "Nothing to upload");
        return;
    }

    const collisions = preparedFiles.filter(file =>
        Object.prototype.hasOwnProperty.call(files, file.path)
    );
    if (collisions.length > 0) {
        const overwrite = await showConfirm(
            `${collisions.length} selected ${collisions.length === 1 ? "file already exists" : "files already exist"}. Overwrite them?`,
            "Replace existing files"
        );
        if (!overwrite) return;
    }

    let uploaded = 0;
    const failed = [];

    updateSaveStatus("Uploading files...");
    for (const file of preparedFiles) {
        try {
            await apiRequest(API.file, "POST", {
                project_id: projectId,
                path: file.path,
                content: file.content
            });
            files[file.path] = file.content;
            modifiedFiles[file.path] = file.content;
            uploaded++;
        } catch (error) {
            failed.push(`${file.path}: ${error.message}`);
        }
    }

    saveLocalCache();
    renderFileTree();
    updateSourceControlTab();
    updateSaveStatus(failed.length ? "Upload finished with errors" : "Files uploaded");
    addTerminalLine(`Uploaded ${uploaded} ${uploaded === 1 ? "file" : "files"}.`);

    let message = `${uploaded} ${uploaded === 1 ? "file was" : "files were"} uploaded successfully.`;
    if (invalidFiles.length) message += `\n\nSkipped unreadable or binary files: ${invalidFiles.join(", ")}`;
    if (failed.length) message += `\n\nUpload errors:\n${failed.join("\n")}`;
    await showNotice(message, failed.length || invalidFiles.length ? "Upload completed with issues" : "Upload complete");
}

// ------------------------------
// CREATE FILES AND FOLDERS
// ------------------------------

async function createFile() {
    const path = await showPrompt("Enter a file path. Use / to create it inside a folder.", "New file", "example.py");
    if (path === null) return;
    const cleanPath = normalizePath(path.trim());
    if (!cleanPath || isFolderMarker(cleanPath)) return;
    if (Object.prototype.hasOwnProperty.call(files, cleanPath)) {
        await showNotice("That file already exists.");
        return;
    }
    try {
        await apiRequest(API.file, "POST", { project_id: projectId, path: cleanPath, content: "" });
        files[cleanPath] = "";
        modifiedFiles[cleanPath] = "";
        saveLocalCache();
        renderFileTree();
        openFile(cleanPath);
        updateSaveStatus("File created");
        addTerminalLine(`Created ${cleanPath}`);
    } catch (error) {
        await showNotice("Could not create file: " + error.message, "File creation failed");
    }
}

async function createFolder() {
    const path = await showPrompt("Enter the folder path. Use / to create nested folders.", "New folder", "src/components");
    if (path === null) return;
    const cleanPath = normalizePath(path.trim());
    if (!cleanPath) return;
    if (getFolderPaths().has(cleanPath)) {
        await showNotice("That folder already exists.");
        return;
    }
    const markerPath = `${cleanPath}/${FOLDER_MARKER}`;
    try {
        await apiRequest(API.file, "POST", { project_id: projectId, path: markerPath, content: "" });
        files[markerPath] = "";
        modifiedFiles[markerPath] = "";
        saveLocalCache();
        renderFileTree();
        updateSaveStatus("Folder created");
        addTerminalLine(`Created folder ${cleanPath}`);
    } catch (error) {
        await showNotice("Could not create folder: " + error.message, "Folder creation failed");
    }
}

// ------------------------------
// DELETE FILES AND FOLDERS
// ------------------------------

async function deleteCurrentFile() {
    if (!currentFile) return;
    const path = currentFile;
    if (!await showConfirm(`Delete ${path}?`, "Delete file", true)) return;
    try {
        await apiRequest(API.file, "DELETE", { project_id: projectId, path });
        delete files[path];
        modifiedFiles[path] = null;
        clearTimeout(saveTimers[path]);
        saveLocalCache();
        clearEditor();
        renderFileTree();
        updateSaveStatus("File deleted");
        addTerminalLine(`Deleted ${path}`);
    } catch (error) {
        await showNotice("Could not delete file: " + error.message, "Delete failed");
    }
}

async function deleteFolder(folderPath) {
    if (!await showConfirm(`Delete the folder "${folderPath}" and everything inside it?`, "Delete folder", true)) return;
    const paths = Object.keys(files).filter(path => path.startsWith(folderPath + "/"));
    try {
        for (const path of paths) {
            await apiRequest(API.file, "DELETE", { project_id: projectId, path });
            delete files[path];
            modifiedFiles[path] = null;
            clearTimeout(saveTimers[path]);
        }
        if (currentFile && currentFile.startsWith(folderPath + "/")) clearEditor();
        saveLocalCache();
        renderFileTree();
        updateSaveStatus("Folder deleted");
        addTerminalLine(`Deleted folder ${folderPath}`);
    } catch (error) {
        saveLocalCache();
        renderFileTree();
        await showNotice("Could not completely delete folder: " + error.message, "Delete failed");
    }
}

// ------------------------------
// COMMITS
// ------------------------------

async function commitProject() {
    const paths = Object.keys(modifiedFiles);
    if (paths.length === 0) {
        renderSourceControlPanel();
        await showNotice("There are no changes to commit.");
        return;
    }

    const messageInput = element("commitMessageInput");
    const message = messageInput ? messageInput.value.trim() : "";
    if (!message) {
        if (messageInput) messageInput.focus();
        await showNotice("Enter a commit message before committing.", "Commit message required");
        return;
    }

    const commitButton = element("sourceCommitButton");
    if (commitButton) {
        commitButton.disabled = true;
        commitButton.textContent = "Committing...";
    }

    try {
        Object.values(saveTimers).forEach(clearTimeout);
        saveTimers = {};
        const result = await apiRequest(API.commit, "POST", {
            project_id: projectId,
            message,
            files: modifiedFiles
        });
        modifiedFiles = {};
        saveLocalCache();
        updateSaveStatus("All changes committed");
        addTerminalLine("Commit successful: " + message);
        if (result.commit_id) addTerminalLine("Commit ID: " + result.commit_id);
        if (messageInput) messageInput.value = "";
        renderSourceControlPanel();
        await showNotice("Project committed successfully.");
    } catch (error) {
        console.error("Commit failed:", error);
        updateSaveStatus("Commit failed");
        await showNotice("Could not commit project: " + error.message, "Commit failed");
    } finally {
        if (commitButton) {
            commitButton.innerHTML = '<span>Commit</span><span aria-hidden="true">→</span>';
        }
        renderSourceControlPanel();
    }
}

// ------------------------------
// RUN PROJECT
// ------------------------------

async function runCode() {
    const output = element("outputContent");

    if (output) {
        output.innerHTML = `
            <div class="outputPlaceholder">
                <h3>Starting project...</h3>
                <p>Waiting for the project environment.</p>
            </div>
        `;
    }

    addTerminalLine("Run requested.");

    try {
        // Save the currently open file before requesting a run.
        if (currentFile) {
            clearTimeout(saveTimers[currentFile]);
            await saveFileToServer(currentFile);
        }

        const result = await apiRequest(API.run, "POST", {
            project_id: projectId
        });

        if (output) {
            output.innerHTML = "";

            const pre = document.createElement("pre");
            pre.className = "runOutput";
            pre.textContent = result.output || "Project started.";

            output.appendChild(pre);
        }

        addTerminalLine("Run request completed.");

    } catch (error) {
        if (output) {
            output.innerHTML = "";

            const pre = document.createElement("pre");
            pre.className = "runOutput errorOutput";
            pre.textContent = error.message;

            output.appendChild(pre);
        }

        addTerminalLine("Run failed: " + error.message);
    }
}

// ------------------------------
// NAVIGATION
// ------------------------------

function setActiveNavigation(buttonId) {
    document.querySelectorAll(".navButton").forEach(button => {
        button.classList.remove("active");
    });

    const button = element(buttonId);

    if (button) {
        button.classList.add("active");
    }
}

function filesOpen() {
    setActiveNavigation("filesButton");
    renderFilesPanel();
}

function showWorkspaceMessage(title, description) {
    const filesBar = element("filesBar");

    if (!filesBar) return;

    filesBar.style.display = "block";

    filesBar.innerHTML = `
        <div class="panelHeader">
            <h3>${title}</h3>
        </div>

        <div class="workspaceMessage">
            <h3>${title}</h3>
            <p>${description}</p>
        </div>
    `;
}

function agent() {
    setActiveNavigation("agentButton");

    showWorkspaceMessage(
        "Agent",
        "Your development agent will appear here."
    );
}

function projectDesc() {
    setActiveNavigation("descriptionButton");

    showWorkspaceMessage(
        "Description",
        "Your project description will appear here."
    );
}

function friendsTab() {
    setActiveNavigation("friendsButton");

    showWorkspaceMessage(
        "Friends",
        "Your project collaborators will appear here."
    );
}

// ------------------------------
// TERMINAL
// ------------------------------

function addTerminalLine(message) {
    terminalHistory.push(String(message));

    const terminal = element("terminalContent");

    if (!terminal || terminalMode !== "terminal") return;

    const line = document.createElement("div");
    line.className = "terminalLine";

    const prompt = document.createElement("span");
    prompt.className = "terminalPrompt";
    prompt.textContent = "slider $";

    const text = document.createElement("span");
    text.textContent = String(message);

    line.appendChild(prompt);
    line.appendChild(text);

    terminal.appendChild(line);
    terminal.scrollTop = terminal.scrollHeight;
}

function clearTerminal() {
    terminalHistory = [];

    const terminal = element("terminalContent");

    if (terminal) {
        terminal.innerHTML = "";
    }
}

function clearOutput() {
    const output = element("outputContent");

    if (!output) return;

    output.innerHTML = `
        <div class="outputPlaceholder">
            <div class="outputPlaceholderIcon">▶</div>
            <h3>Nothing running</h3>
            <p>Run your project to see its output here.</p>
        </div>
    `;
}

function showTerminal() {
    terminalMode = "terminal";

    document.querySelectorAll(".terminalTab").forEach(tab => {
        tab.classList.remove("active");
    });

    const tab = document.querySelectorAll(".terminalTab")[0];

    if (tab) tab.classList.add("active");

    const terminal = element("terminalContent");

    if (!terminal) return;

    terminal.innerHTML = "";

    terminalHistory.forEach(message => {
        const line = document.createElement("div");
        line.className = "terminalLine";

        const prompt = document.createElement("span");
        prompt.className = "terminalPrompt";
        prompt.textContent = "slider $";

        const text = document.createElement("span");
        text.textContent = message;

        line.appendChild(prompt);
        line.appendChild(text);

        terminal.appendChild(line);
    });

    terminal.scrollTop = terminal.scrollHeight;
}

function showProblems() {
    terminalMode = "problems";

    document.querySelectorAll(".terminalTab").forEach(tab => {
        tab.classList.remove("active");
    });

    const tab = document.querySelectorAll(".terminalTab")[1];

    if (tab) tab.classList.add("active");

    const terminal = element("terminalContent");

    if (!terminal) return;

    terminal.innerHTML = `
        <div class="terminalLine">
            <span>No problems detected.</span>
        </div>
    `;
}

// ------------------------------
// SYNTAX HIGHLIGHTING
// ------------------------------

function loadSyntaxHighlighter() {
    // CodeMirror 6 provides native syntax highlighting.
}

function getHighlightLanguage(path) {
    const extension = (path || "").split(".").pop().toLowerCase();
    const languages = {
        py: "python", js: "javascript", mjs: "javascript", cjs: "javascript",
        html: "xml", htm: "xml", xml: "xml", svg: "xml",
        css: "css", scss: "scss", json: "json", java: "java",
        c: "c", h: "c", cpp: "cpp", cc: "cpp", hpp: "cpp",
        cs: "csharp", sql: "sql", sh: "bash", bash: "bash",
        md: "markdown", yml: "yaml", yaml: "yaml", toml: "ini"
    };
    return languages[extension] || "plaintext";
}

function updateSyntaxHighlighting() {
    // CodeMirror 6 renders syntax highlighting and caret in the same editor surface.
}

// ------------------------------
// EDITOR TOOLS
// ------------------------------
function ensureEditorTools() {
    const toolbar = document.querySelector(".editorToolbar");
    if (!toolbar || element("editorTools")) return;
    const tools = document.createElement("div");
    tools.id = "editorTools";
    tools.className = "editorTools";
    tools.innerHTML = `<button type="button" id="findButton" title="Find (Ctrl/Cmd+F)">Find</button><button type="button" id="replaceButton" title="Replace (Ctrl/Cmd+H)">Replace</button><button type="button" id="gotoButton" title="Go to line (Ctrl/Cmd+G)">Go to line</button><button type="button" id="settingsButton" title="Editor settings">⚙</button>`;
    toolbar.insertBefore(tools, toolbar.querySelector(".editorActions"));
    element("findButton").addEventListener("click", () => showSearchPanel(false));
    element("replaceButton").addEventListener("click", () => showSearchPanel(true));
    element("gotoButton").addEventListener("click", goToLine);
    element("settingsButton").addEventListener("click", showEditorSettings);
}

function showSearchPanel(replace = false) {
    if (!editor || !currentFile) return;
    if (searchPanel) searchPanel.remove();
    const panel = document.createElement("div");
    panel.className = "editorSearchPanel";
    panel.innerHTML = `<input id="editorFindInput" placeholder="Find" aria-label="Find"><input id="editorReplaceInput" placeholder="Replace with" aria-label="Replace with" ${replace ? "" : "hidden"}><button id="editorFindNext">Next</button><button id="editorReplaceOne" ${replace ? "" : "hidden"}>Replace</button><button id="editorReplaceAll" ${replace ? "" : "hidden"}>All</button><button id="editorSearchClose" aria-label="Close">×</button>`;
    document.querySelector("#ide").appendChild(panel);
    searchPanel = panel;
    const find = element("editorFindInput");
    const selectNext = () => {
        const term = find.value;
        if (!term) return;
        const from = editor.selectionEnd;
        let index = editor.value.toLowerCase().indexOf(term.toLowerCase(), from);
        if (index < 0) index = editor.value.toLowerCase().indexOf(term.toLowerCase());
        if (index >= 0) { editor.focus(); editor.setSelectionRange(index, index + term.length); }
    };
    element("editorFindNext").onclick = selectNext;
    element("editorReplaceOne").onclick = () => {
        if (editor.selectionStart !== editor.selectionEnd && find.value) {
            editor.setRangeText(element("editorReplaceInput").value, editor.selectionStart, editor.selectionEnd, "end");
            editorChanged(); selectNext();
        }
    };
    element("editorReplaceAll").onclick = () => {
        if (!find.value) return;
        const escaped = find.value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        editor.value = editor.value.replace(new RegExp(escaped, "gi"), () => element("editorReplaceInput").value);
        editorChanged();
    };
    element("editorSearchClose").onclick = () => { panel.remove(); searchPanel = null; editor.focus(); };
    find.addEventListener("keydown", e => { if (e.key === "Enter") selectNext(); if (e.key === "Escape") element("editorSearchClose").click(); });
    find.focus();
}

function goToLine() {
    if (!editor || !currentFile) return;
    const raw = window.prompt("Go to line number:", "1");
    if (raw === null) return;
    const line = Math.max(1, Math.min(editor.value.split("\n").length, Number.parseInt(raw, 10) || 1));
    const position = editor.value.split("\n").slice(0, line - 1).reduce((n, part) => n + part.length + 1, 0);
    editor.focus(); editor.setSelectionRange(position, position);
    const lineHeight = editor.style ? Number.parseFloat(editor.style.lineHeight) || editorSettings.fontSize * 1.69 : 22;
    editor.scrollTop = (line - 1) * lineHeight;
    syncEditorScroll();
}

function updateMiniMap() {
    const area = document.querySelector(".editorArea");
    if (!area) return;
    let map = element("editorMiniMap");
    if (!editorSettings.minimap) { if (map) map.remove(); return; }
    if (!map) { map = document.createElement("pre"); map.id = "editorMiniMap"; map.className = "editorMiniMap"; area.appendChild(map); }
    map.textContent = (editor?.value || "").split("\n").map(line => line.slice(0, 90)).join("\n");
}

function showEditorSettings() {
    const panel = document.createElement("div");
    panel.className = "sliderDialogOverlay";
    panel.innerHTML = `<div class="sliderDialog editorSettingsDialog"><h2>Editor settings</h2><label>Font size <input id="settingFontSize" type="number" min="10" max="28" value="${editorSettings.fontSize}"></label><label>Tab size <input id="settingTabSize" type="number" min="2" max="8" value="${editorSettings.tabSize}"></label><label class="settingCheck"><input id="settingWordWrap" type="checkbox" ${editorSettings.wordWrap ? "checked" : ""}> Word wrap</label><label class="settingCheck"><input id="settingMinimap" type="checkbox" ${editorSettings.minimap ? "checked" : ""}> Minimap (preview)</label><div class="sliderDialogActions"><button class="sliderDialogCancel">Cancel</button><button class="sliderDialogConfirm">Apply</button></div></div>`;
    document.body.appendChild(panel);
    panel.querySelector(".sliderDialogCancel").onclick = () => panel.remove();
    panel.querySelector(".sliderDialogConfirm").onclick = () => {
        editorSettings.fontSize = Math.max(10, Math.min(28, Number(element("settingFontSize").value) || 13));
        editorSettings.tabSize = Math.max(2, Math.min(8, Number(element("settingTabSize").value) || 4));
        editorSettings.wordWrap = element("settingWordWrap").checked;
        editorSettings.minimap = element("settingMinimap").checked;
        updateMiniMap();
        editor.style.fontSize = editorSettings.fontSize + "px";
        editor.style.lineHeight = (editorSettings.fontSize * 1.69) + "px";
        editor.style.tabSize = editorSettings.tabSize;
        editor.style.fontSize = editorSettings.fontSize + "px";
        if (cmView) { cmView.dom.style.fontSize = editorSettings.fontSize + "px"; cmView.dispatch({ effects: cmWrapCompartment.reconfigure(editorSettings.wordWrap ? core.EditorView.lineWrapping : []) }); cmView.requestMeasure(); }
        updateLineNumbers(); panel.remove();
    };
}

function handleEditorShortcut(event) {
    const mod = event.ctrlKey || event.metaKey;
    if (!mod) return false;
    const key = event.key.toLowerCase();
    if (key === "s") { event.preventDefault(); saveCurrentFile(); return true; }
    if (key === "f" || key === "h") { event.preventDefault(); showSearchPanel(key === "h"); return true; }
    if (key === "g") { event.preventDefault(); goToLine(); return true; }
    if (key === "d") {
        event.preventDefault();
        const start = editor.selectionStart, end = editor.selectionEnd;
        const lineStart = editor.value.lastIndexOf("\n", start - 1) + 1;
        const lineEndIndex = editor.value.indexOf("\n", end);
        const lineEnd = lineEndIndex < 0 ? editor.value.length : lineEndIndex;
        const block = editor.value.slice(lineStart, lineEnd);
        editor.setRangeText("\n" + block, lineStart, lineEnd, "select");
        editor.setSelectionRange(lineStart + block.length + 1, lineStart + block.length + 1 + (end - start));
        editorChanged(); return true;
    }
    if (key === "/") {
        event.preventDefault();
        const lineStart = editor.value.lastIndexOf("\n", editor.selectionStart - 1) + 1;
        const prefix = getHighlightLanguage(currentFile) === "python" || getHighlightLanguage(currentFile) === "bash" ? "# " : "// ";
        editor.setRangeText(prefix, lineStart, lineStart, "end"); editorChanged(); return true;
    }
    return false;
}

// ------------------------------
// EDITOR EVENTS
// ------------------------------

async function setupEditor() {
    const textarea = element("codeEditor");
    if (!textarea) {
        console.error("Missing #codeEditor element.");
        return;
    }

    const editorParent = textarea.parentElement;

    try {
        const [core, state, language, python, javascript, html, css, json, java, cpp, sql, markdown] = await Promise.all([
            import("https://esm.sh/codemirror@6.0.1"),
            import("https://esm.sh/@codemirror/state@6.5.2"),
            import("https://esm.sh/@codemirror/language@6.10.8"),
            import("https://esm.sh/@codemirror/lang-python@6.2.1"),
            import("https://esm.sh/@codemirror/lang-javascript@6.2.2"),
            import("https://esm.sh/@codemirror/lang-html@6.4.9"),
            import("https://esm.sh/@codemirror/lang-css@6.3.1"),
            import("https://esm.sh/@codemirror/lang-json@6.0.1"),
            import("https://esm.sh/@codemirror/lang-java@6.0.1"),
            import("https://esm.sh/@codemirror/lang-cpp@6.0.2"),
            import("https://esm.sh/@codemirror/lang-sql@6.8.0"),
            import("https://esm.sh/@codemirror/lang-markdown@6.3.2")
        ]);
        cmModules = { core, state, language, python, javascript, html, css, json, java, cpp, sql, markdown };

        const area = editorParent;
        const lineNumbers = element("lineNumbers");
        if (lineNumbers) lineNumbers.remove();
        textarea.remove();

        const mount = document.createElement("div");
        mount.id = "codeEditorMount";
        mount.className = "codeEditorMount";
        area.appendChild(mount);

        const { EditorView, basicSetup } = core;
        const { EditorState, Compartment } = state;
        cmEditableCompartment = new Compartment();
        cmLanguageCompartment = new Compartment();
        cmWrapCompartment = new Compartment();
        const theme = EditorView.theme({
            "&": { height: "100%", backgroundColor: "transparent", color: "#e5e5eb", fontSize: editorSettings.fontSize + "px" },
            ".cm-scroller": { overflow: "auto", fontFamily: '"SFMono-Regular", Consolas, monospace', lineHeight: "1.69", tabSize: String(editorSettings.tabSize) },
            ".cm-content": { padding: "0 15px 20px 0", caretColor: "#f5f5f5", minHeight: "100%" },
            ".cm-line": { padding: "0" },
            ".cm-gutters": { backgroundColor: "#111115", color: "#555560", border: "none" },
            ".cm-activeLine": { backgroundColor: "rgba(255,255,255,.035)" },
            ".cm-activeLineGutter": { backgroundColor: "rgba(255,255,255,.045)", color: "#b7b7c1" },
            ".cm-selectionBackground, ::selection": { backgroundColor: "rgba(240,120,50,.32) !important" },
            ".cm-cursor": { borderLeftColor: "#f5f5f5", borderLeftWidth: "2px" },
            ".cm-matchingBracket": { backgroundColor: "rgba(240,120,50,.28)", outline: "1px solid #f07832" },
            ".cm-tooltip": { backgroundColor: "#202026", border: "1px solid #38383f", color: "#f5f5f5" }
        }, { dark: true });

        cmView = new EditorView({
            state: EditorState.create({
                doc: "",
                extensions: [
                    basicSetup,
                    language.syntaxHighlighting(language.defaultHighlightStyle, { fallback: true }),
                    theme,
                    cmEditableCompartment.of(EditorView.editable.of(false)),
                    cmLanguageCompartment.of([]),
                    cmWrapCompartment.of([]),
                    EditorView.updateListener.of(update => {
                        if (update.docChanged) editorChanged();
                    })
                ]
            }),
            parent: mount
        });

        const languageForPath = path => {
            const ext = (path || "").split(".").pop().toLowerCase();
            if (ext === "py") return python.python();
            if (["js", "mjs", "cjs"].includes(ext)) return javascript.javascript();
            if (["html", "htm", "xml", "svg"].includes(ext)) return html.html();
            if (["css", "scss"].includes(ext)) return css.css();
            if (ext === "json") return json.json();
            if (ext === "java") return java.java();
            if (["c", "h", "cpp", "cc", "hpp"].includes(ext)) return cpp.cpp();
            if (ext === "sql") return sql.sql();
            if (ext === "md") return markdown.markdown();
            return [];
        };

        const setDocument = content => cmView.dispatch({
            changes: { from: 0, to: cmView.state.doc.length, insert: String(content ?? "") }
        });
        const setSelection = (start, end = start) => cmView.dispatch({
            selection: { anchor: Math.max(0, Math.min(start, cmView.state.doc.length)), head: Math.max(0, Math.min(end, cmView.state.doc.length)) }
        });

        // Compatibility adapter keeps the existing Slider save/search/shortcut code working.
        editor = {
            get value() { return cmView.state.doc.toString(); },
            set value(value) { setDocument(value); },
            get disabled() { return !cmView.state.facet(EditorView.editable); },
            set disabled(value) { cmView.dispatch({ effects: cmEditableCompartment.reconfigure(EditorView.editable.of(!value)) }); },
            get selectionStart() { return cmView.state.selection.main.from; },
            set selectionStart(value) { setSelection(value, cmView.state.selection.main.to); },
            get selectionEnd() { return cmView.state.selection.main.to; },
            set selectionEnd(value) { setSelection(cmView.state.selection.main.from, value); },
            get scrollTop() { return cmView.scrollDOM.scrollTop; },
            set scrollTop(value) { cmView.scrollDOM.scrollTop = value; },
            get scrollLeft() { return cmView.scrollDOM.scrollLeft; },
            set scrollLeft(value) { cmView.scrollDOM.scrollLeft = value; },
            get style() { return cmView.dom.style; },
            focus() { cmView.focus(); },
            addEventListener(type, callback) { cmView.dom.addEventListener(type, callback); },
            setSelectionRange(start, end) { setSelection(start, end); },
            setRangeText(text, start, end, mode = "end") {
                const insert = String(text);
                cmView.dispatch({ changes: { from: start, to: end, insert }, selection: mode === "select" ? { anchor: start, head: start + insert.length } : { anchor: start + insert.length } });
            },
            setLanguage(path) { cmView.dispatch({ effects: cmLanguageCompartment.reconfigure(languageForPath(path)) }); }
        };

        cmView.dom.addEventListener("keydown", event => {
            handleEditorShortcut(event);
        });

        cmView.dom.addEventListener("keyup", syncEditorScroll);
        cmView.scrollDOM.addEventListener("scroll", syncEditorScroll);
        editor.disabled = true;
        editor.setLanguage(null);
    } catch (error) {
        console.error("Could not load CodeMirror 6:", error);
        // Keep the original editor usable if a CDN import or CodeMirror setup fails.
        if (cmView) {
            try { cmView.destroy(); } catch (_) {}
            cmView = null;
        }
        const area = editorParent;
        if (area && !textarea.isConnected) area.appendChild(textarea);
        textarea.classList.add("codeEditorFallback");
        editor = textarea;
        textarea.addEventListener("input", editorChanged);
        textarea.addEventListener("scroll", syncEditorScroll);
        textarea.addEventListener("keydown", event => {
            if (handleEditorShortcut(event)) return;
        });
        showNotice("CodeMirror 6 could not load. Check your internet connection and reload Slider.", "Editor unavailable");
    }
}

// ------------------------------
// INITIALIZATION
// ------------------------------

document.addEventListener("DOMContentLoaded", async () => {
    try {
        await setupEditor();
    } catch (error) {
        console.error("Editor initialization failed:", error);
        const textarea = element("codeEditor");
        if (textarea) {
            editor = textarea;
            textarea.disabled = true;
            textarea.addEventListener("input", editorChanged);
        }
    }
    ensureEditorTools();
    await loadProject();
});

