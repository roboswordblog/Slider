
const projectId = window.sliderProjectId;
const projectName = window.sliderProjectName || "Project";

let files = {};
let modifiedFiles = {};
let currentFile = null;
let saveTimers = {};
let terminalMode = "terminal";
let isLoading = true;

const editor = document.getElementById("codeEditor");

const API = {
    files: "/project/files",
    file: "/project/file",
    commit: "/project/commit",
    run: "/project/run"
};

function cacheKey() {
    return `slider_project_${projectId}`;
}

function saveLocalCache() {
    localStorage.setItem(cacheKey(), JSON.stringify({
        files,
        modifiedFiles
    }));
}

function loadLocalCache() {
    try {
        const cached = localStorage.getItem(cacheKey());

        if (!cached) return;

        const data = JSON.parse(cached);

        if (data.files && typeof data.files === "object") {
            files = {
                ...files,
                ...data.files
            };
        }

        if (data.modifiedFiles && typeof data.modifiedFiles === "object") {
            modifiedFiles = data.modifiedFiles;

            Object.keys(modifiedFiles).forEach(path => {
                if (modifiedFiles[path] === null) {
                    delete files[path];
                } else {
                    files[path] = modifiedFiles[path];
                }
            });
        }
    } catch (error) {
        console.error("Could not load local project cache:", error);
    }
}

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

    let result = {};

    try {
        result = await response.json();
    } catch {
        throw new Error("The server returned an invalid response.");
    }

    if (!response.ok) {
        throw new Error(result.message || `Request failed (${response.status})`);
    }

    return result;
}

/* Project loading */

async function loadProject() {
    updateSaveStatus("Loading project...");

    try {
        const result = await apiRequest(
            `${API.files}?project_id=${encodeURIComponent(projectId)}`
        );

        if (!result.files || typeof result.files !== "object") {
            throw new Error("Invalid project files response.");
        }

        files = result.files;

        // Restore locally modified files over the server copy.
        loadLocalCache();

        document.getElementById("projectTitle").textContent = projectName;
        document.getElementById("fileProjectName").textContent =
            projectName.toUpperCase();

        renderFileTree();

        const firstFile = Object.keys(files)[0];

        if (firstFile) {
            openFile(firstFile);
        }

        updateSaveStatus(
            Object.keys(modifiedFiles).length
                ? "Local changes restored"
                : "Connected"
        );

        addTerminalLine("Project loaded.");

    } catch (error) {
        console.error(error);

        // Try to recover from the browser cache if Flask is unavailable.
        loadLocalCache();

        renderFileTree();

        const firstFile = Object.keys(files)[0];

        if (firstFile) {
            openFile(firstFile);
        }

        updateSaveStatus("Offline - local cache");

        addTerminalLine("Server connection failed: " + error.message);
    }

    isLoading = false;
}

/* File explorer */

function renderFileTree() {
    const fileTree = document.getElementById("fileTree");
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
        button.className = "fileItem";

        if (path === currentFile) {
            button.classList.add("selected");
        }

        const icon = document.createElement("span");
        icon.className = "fileIcon " + getFileIconClass(path);
        icon.textContent = getFileIconText(path);

        const name = document.createElement("span");
        name.textContent = path;

        button.appendChild(icon);
        button.appendChild(name);

        button.onclick = () => openFile(path);

        fileTree.appendChild(button);
    });
}

function getFileIconClass(path) {
    if (path.endsWith(".py")) return "pythonIcon";
    if (path.endsWith(".js")) return "javascriptIcon";
    if (path.endsWith(".html")) return "htmlIcon";
    if (path.endsWith(".css")) return "cssIcon";
    if (path.endsWith(".md")) return "markdownIcon";

    return "defaultIcon";
}

function getFileIconText(path) {
    if (path.endsWith(".py")) return "Py";
    if (path.endsWith(".js")) return "JS";
    if (path.endsWith(".html")) return "H";
    if (path.endsWith(".css")) return "C";
    if (path.endsWith(".md")) return "M";

    return "F";
}

/* Opening and editing files */

async function openFile(path) {
    if (!(path in files)) return;

    currentFile = path;

    editor.disabled = false;
    editor.value = files[path];

    document.getElementById("activeFileName").textContent = path;
    document.getElementById("editorBreadcrumb").textContent = path;

    const icon = document.getElementById("activeFileIcon");
    icon.className = "fileIcon " + getFileIconClass(path);
    icon.textContent = getFileIconText(path);

    renderFileTree();
    updateLineNumbers();
}

function editorChanged() {
    if (!currentFile || isLoading) return;

    files[currentFile] = editor.value;

    // Mark this file as changed since the last commit.
    modifiedFiles[currentFile] = editor.value;

    saveLocalCache();
    updateLineNumbers();
    updateSaveStatus("Unsaved changes");

    // Debounced server save.
    clearTimeout(saveTimers[currentFile]);

    saveTimers[currentFile] = setTimeout(() => {
        saveFileToServer(currentFile);
    }, 1000);
}

async function saveFileToServer(path) {
    if (!(path in files)) return;

    const content = files[path];

    try {
        await apiRequest(API.file, "PUT", {
            project_id: projectId,
            path,
            content
        });

        // Do not clear modifiedFiles here.
        // A file remains modified until it is committed.

        updateSaveStatus("Changes synced");

    } catch (error) {
        console.error(error);
        updateSaveStatus("Offline - changes cached");
        addTerminalLine("Could not sync " + path + ": " + error.message);
    }
}

function saveCurrentFile() {
    if (!currentFile) return;

    clearTimeout(saveTimers[currentFile]);
    saveFileToServer(currentFile);
}

function updateLineNumbers() {
    const lines = editor.value.split("\n").length;

    document.getElementById("lineNumbers").textContent =
        Array.from({ length: lines }, (_, index) => index + 1).join("\n");
}

function syncEditorScroll() {
    document.getElementById("lineNumbers").scrollTop = editor.scrollTop;
}

/* Creating files */

async function createFile() {
    const path = prompt("Enter the file path:");

    if (!path) return;

    if (files[path] !== undefined) {
        alert("That file already exists.");
        return;
    }

    try {
        await apiRequest(API.file, "POST", {
            project_id: projectId,
            path,
            content: ""
        });

        files[path] = "";
        modifiedFiles[path] = "";

        saveLocalCache();
        renderFileTree();
        openFile(path);

        updateSaveStatus("File created");

    } catch (error) {
        alert("Could not create file: " + error.message);
    }
}

function createFolder() {
    alert("Folder creation will be added when the backend supports directories.");
}

/* Deleting files */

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

        // null represents a deleted file in the commit payload.
        modifiedFiles[path] = null;

        saveLocalCache();

        currentFile = null;
        editor.value = "";
        editor.disabled = true;

        document.getElementById("activeFileName").textContent =
            "No file selected";

        document.getElementById("editorBreadcrumb").textContent =
            "No file selected";

        renderFileTree();
        updateLineNumbers();
        updateSaveStatus("File deleted");

    } catch (error) {
        alert("Could not delete file: " + error.message);
    }
}

/* Commit system */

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

    commitButton.disabled = true;
    commitButton.textContent = "Committing...";

    try {
        // Wait for pending editor debounce timers.
        Object.values(saveTimers).forEach(clearTimeout);

        // Commit sends the entire set of changes together.
        const result = await apiRequest(API.commit, "POST", {
            project_id: projectId,
            message: message.trim(),
            files: modifiedFiles
        });

        modifiedFiles = {};

        saveLocalCache();

        updateSaveStatus("All changes committed");

        addTerminalLine("Commit successful: " + message);

        if (result.commit_id) {
            addTerminalLine("Commit ID: " + result.commit_id);
        }

        alert("Project committed successfully.");

    } catch (error) {
        console.error(error);

        updateSaveStatus("Commit failed");

        alert("Could not commit project: " + error.message);

    } finally {
        commitButton.disabled = false;
        commitButton.textContent = "Commit";
    }
}

/* Running project */

async function runCode() {
    const output = document.getElementById("outputContent");

    output.innerHTML = `
        <div class="outputPlaceholder">
            <h3>Starting project...</h3>
            <p>Waiting for the project environment.</p>
        </div>
    `;

    addTerminalLine("Run requested.");

    try {
        const result = await apiRequest(API.run, "POST", {
            project_id: projectId
        });

        output.innerHTML = "";

        const pre = document.createElement("pre");
        pre.className = "runOutput";
        pre.textContent = result.output || "Project started.";

        output.appendChild(pre);

        addTerminalLine("Run request completed.");

    } catch (error) {
        output.innerHTML = "";

        const pre = document.createElement("pre");
        pre.className = "runOutput errorOutput";
        pre.textContent = error.message;

        output.appendChild(pre);

        addTerminalLine("Run failed: " + error.message);
    }
}

/* Navigation */

function setActiveNavigation(buttonId) {
    document.querySelectorAll(".navButton").forEach(button => {
        button.classList.remove("active");
    });

    document.getElementById(buttonId).classList.add("active");
}

function filesOpen() {
    setActiveNavigation("filesButton");
    document.getElementById("filesBar").style.display = "block";
}

function showWorkspaceMessage(title, description) {
    const filesBar = document.getElementById("filesBar");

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
    showWorkspaceMessage("Agent", "Your development agent will appear here.");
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

/* Terminal */

function addTerminalLine(message) {
    const terminal = document.getElementById("terminalContent");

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
    terminal.scrollTop = terminal.scrollHeight;
}

function clearTerminal() {
    document.getElementById("terminalContent").innerHTML = "";
}

function clearOutput() {
    document.getElementById("outputContent").innerHTML = `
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

    document.querySelectorAll(".terminalTab")[0].classList.add("active");
}

function showProblems() {
    terminalMode = "problems";

    document.querySelectorAll(".terminalTab").forEach(tab => {
        tab.classList.remove("active");
    });

    document.querySelectorAll(".terminalTab")[1].classList.add("active");

    document.getElementById("terminalContent").innerHTML = `
        <div class="terminalLine">
            <span>No problems detected.</span>
        </div>
    `;
}

/* Editor keyboard shortcuts */

editor.addEventListener("keydown", event => {
    if (event.key === "Tab") {
        event.preventDefault();

        const start = editor.selectionStart;
        const end = editor.selectionEnd;

        editor.setRangeText("    ", start, end, "end");
        editorChanged();
    }

    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "s") {
        event.preventDefault();
        saveCurrentFile();
    }
});

window.addEventListener("DOMContentLoaded", () => {
    loadProject();
});
