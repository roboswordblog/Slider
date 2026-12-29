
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

        const firstFile = Object.keys(files).sort()[0];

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

        const firstFile = Object.keys(files).sort()[0];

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

function renderFilesPanel() {
    const filesBar = element("filesBar");

    if (!filesBar) {
        console.error("Missing #filesBar element.");
        return;
    }

    filesBar.style.display = "block";

    filesBar.innerHTML = `
        <div class="panelHeader">
            <h3>Files</h3>

            <button
                type="button"
                onclick="createFile()"
                title="Create file"
            >+</button>
        </div>

        <div id="fileTree"></div>
    `;

    renderFileTree();
}

function renderFileTree() {
    const fileTree = element("fileTree");

    if (!fileTree) return;

    fileTree.innerHTML = "";

    const paths = Object.keys(files).sort();

    if (paths.length === 0) {
        fileTree.innerHTML = `
            <p class="noFiles">No files yet.</p>
        `;
        return;
    }

    paths.forEach(path => {
        const button = document.createElement("button");

        button.type = "button";
        button.className = "fileItem";

        if (path === currentFile) {
            button.classList.add("selected");
        }

        const icon = document.createElement("span");
        icon.className = "fileIcon " + getFileIconClass(path);
        icon.textContent = getFileIconText(path);

        const name = document.createElement("span");
        name.className = "fileName";
        name.textContent = path;

        button.appendChild(icon);
        button.appendChild(name);

        button.addEventListener("click", () => {
            openFile(path);
        });

        fileTree.appendChild(button);
    });
}

function getFileIconClass(path) {
    const extension = path.split(".").pop().toLowerCase();

    const icons = {
        py: "pythonIcon",
        js: "javascriptIcon",
        html: "htmlIcon",
        css: "cssIcon",
        md: "markdownIcon",
        json: "jsonIcon",
        txt: "textIcon"
    };

    return icons[extension] || "defaultIcon";
}

function getFileIconText(path) {
    const extension = path.split(".").pop().toLowerCase();

    const icons = {
        py: "Py",
        js: "JS",
        html: "H",
        css: "C",
        md: "M",
        json: "{}",
        txt: "T"
    };

    return icons[extension] || "F";
}

// ------------------------------
// EDITOR
// ------------------------------

function clearEditor() {
    currentFile = null;

    if (editor) {
        editor.value = "";
        editor.disabled = true;
    }

    setText("activeFileName", "No file selected");
    setText("editorBreadcrumb", "No file selected");

    const icon = element("activeFileIcon");

    if (icon) {
        icon.className = "fileIcon defaultIcon";
        icon.textContent = "F";
    }

    updateLineNumbers();
    renderFileTree();
}

function openFile(path) {
    if (!Object.prototype.hasOwnProperty.call(files, path)) {
        return;
    }

    if (!editor) return;

    currentFile = path;

    editor.disabled = false;
    editor.value = files[path];

    setText("activeFileName", path);
    setText("editorBreadcrumb", path);

    const icon = element("activeFileIcon");

    if (icon) {
        icon.className = "fileIcon " + getFileIconClass(path);
        icon.textContent = getFileIconText(path);
    }

    renderFileTree();
    updateLineNumbers();

    editor.focus();
}

function editorChanged() {
    if (!currentFile || isLoading || !editor) return;

    const path = currentFile;
    const content = editor.value;

    files[path] = content;
    modifiedFiles[path] = content;

    saveLocalCache();
    updateLineNumbers();
    updateSaveStatus("Unsaved changes");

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
    const lineNumbers = element("lineNumbers");

    if (!lineNumbers || !editor) return;

    lineNumbers.scrollTop = editor.scrollTop;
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

        updateSaveStatus("Changes synced");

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
// CREATE FILES
// ------------------------------

async function createFile() {
    const path = prompt("Enter the file path:");

    if (!path) return;

    const cleanPath = path.trim();

    if (!cleanPath) return;

    if (Object.prototype.hasOwnProperty.call(files, cleanPath)) {
        alert("That file already exists.");
        return;
    }

    try {
        await apiRequest(API.file, "POST", {
            project_id: projectId,
            path: cleanPath,
            content: ""
        });

        files[cleanPath] = "";
        modifiedFiles[cleanPath] = "";

        saveLocalCache();

        renderFileTree();
        openFile(cleanPath);

        updateSaveStatus("File created");
        addTerminalLine(`Created ${cleanPath}`);

    } catch (error) {
        alert("Could not create file: " + error.message);
    }
}

function createFolder() {
    alert("Folder creation is not supported by the current backend.");
}

// ------------------------------
// DELETE FILES
// ------------------------------

async function deleteCurrentFile() {
    if (!currentFile) return;

    const path = currentFile;

    if (!confirm(`Delete ${path}?`)) return;

    try {
        await apiRequest(API.file, "DELETE", {
            project_id: projectId,
            path
        });

        delete files[path];
        modifiedFiles[path] = null;

        clearTimeout(saveTimers[path]);

        saveLocalCache();

        clearEditor();
        renderFileTree();

        updateSaveStatus("File deleted");
        addTerminalLine(`Deleted ${path}`);

    } catch (error) {
        alert("Could not delete file: " + error.message);
    }
}

// ------------------------------
// COMMITS
// ------------------------------

async function commitProject() {
    const paths = Object.keys(modifiedFiles);

    if (paths.length === 0) {
        alert("There are no changes to commit.");
        return;
    }

    const message = prompt("Enter a commit message:");

    if (message === null) return;

    if (!message.trim()) {
        alert("A commit message is required.");
        return;
    }

    const commitButton = document.querySelector(".commitButton");

    if (commitButton) {
        commitButton.disabled = true;
        commitButton.textContent = "Committing...";
    }

    try {
        Object.values(saveTimers).forEach(clearTimeout);
        saveTimers = {};

        const result = await apiRequest(API.commit, "POST", {
            project_id: projectId,
            message: message.trim(),
            files: modifiedFiles
        });

        modifiedFiles = {};

        saveLocalCache();

        updateSaveStatus("All changes committed");

        addTerminalLine("Commit successful: " + message.trim());

        if (result.commit_id) {
            addTerminalLine("Commit ID: " + result.commit_id);
        }

        alert("Project committed successfully.");

    } catch (error) {
        console.error("Commit failed:", error);

        updateSaveStatus("Commit failed");
        alert("Could not commit project: " + error.message);

    } finally {
        if (commitButton) {
            commitButton.disabled = false;
            commitButton.textContent = "Commit";
        }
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
// EDITOR EVENTS
// ------------------------------

function setupEditor() {
    editor = element("codeEditor");

    if (!editor) {
        console.error("Missing #codeEditor element.");
        return;
    }

    editor.addEventListener("input", editorChanged);

    editor.addEventListener("scroll", syncEditorScroll);

    editor.addEventListener("keydown", event => {
        if (event.key === "Tab") {
            event.preventDefault();

            const start = editor.selectionStart;
            const end = editor.selectionEnd;

            editor.setRangeText("    ", start, end, "end");

            editorChanged();
        }

        if (
            (event.metaKey || event.ctrlKey) &&
            event.key.toLowerCase() === "s"
        ) {
            event.preventDefault();
            saveCurrentFile();
        }
    });
}

// ------------------------------
// INITIALIZATION
// ------------------------------

document.addEventListener("DOMContentLoaded", () => {
    setupEditor();

    loadProject();
});
