
const files = {
    "main.py": 'print("Hello, Slider!")',
    "README.md": "# My Slider Project\n\nWelcome to my project!"
};

let currentFile = "main.py";
let terminalMode = "terminal";

function filesOpen() {
    setActiveNavigation("filesButton");
    document.getElementById("filesBar").style.display = "block";
}

function agent() {
    setActiveNavigation("agentButton");
    showWorkspaceMessage("Agent", "Your development agent will appear here.");
}

function projectDesc() {
    setActiveNavigation("descriptionButton");
    showWorkspaceMessage(
        "Project Description",
        "Your project description and documentation will appear here."
    );
}

function friendsTab() {
    setActiveNavigation("friendsButton");
    showWorkspaceMessage(
        "Friends",
        "Collaborators working on this project will appear here."
    );
}

function setActiveNavigation(buttonId) {
    document.querySelectorAll(".navButton").forEach(button => {
        button.classList.remove("active");
    });

    const button = document.getElementById(buttonId);
    if (button) button.classList.add("active");
}

function showWorkspaceMessage(title, description) {
    const filesBar = document.getElementById("filesBar");

    filesBar.innerHTML = `
        <div class="panelHeader">
            <h3>${title}</h3>
        </div>

        <div class="outputPlaceholder">
            <h3>${title}</h3>
            <p>${description}</p>
        </div>
    `;
}

function openFile(fileName, button) {
    if (!(fileName in files)) return;

    currentFile = fileName;

    document.getElementById("codeEditor").value = files[fileName];
    document.getElementById("activeFileName").textContent = fileName;
    document.getElementById("editorBreadcrumb").textContent = fileName;

    const tabIcon = document.querySelector(".editorTab .fileIcon");
    if (tabIcon) {
        tabIcon.textContent = fileName.endsWith(".py") ? "Py" : "M";
        tabIcon.className = "fileIcon " +
            (fileName.endsWith(".py") ? "pythonIcon" : "markdownIcon");
    }

    document.querySelectorAll(".fileItem").forEach(item => {
        item.classList.remove("selected");
    });

    if (button) {
        button.classList.add("selected");
    }

    updateLineNumbers();
    updateSaveStatus("All changes saved");
}

function editorChanged() {
    files[currentFile] = document.getElementById("codeEditor").value;

    updateLineNumbers();
    updateSaveStatus("Unsaved changes");
}

function updateLineNumbers() {
    const editor = document.getElementById("codeEditor");
    const lineNumbers = document.getElementById("lineNumbers");

    const lines = editor.value.split("\n").length;

    lineNumbers.textContent = Array.from(
        { length: lines },
        (_, index) => index + 1
    ).join("\n");
}

function syncEditorScroll() {
    const editor = document.getElementById("codeEditor");
    const lineNumbers = document.getElementById("lineNumbers");

    lineNumbers.scrollTop = editor.scrollTop;
}

function saveFile() {
    files[currentFile] = document.getElementById("codeEditor").value;
    updateSaveStatus("All changes saved");

    addTerminalLine("Saved " + currentFile);
}

function updateSaveStatus(message) {
    document.getElementById("saveStatus").textContent = message;
}

function runCode() {
    addTerminalLine("Run requested for " + currentFile);
    addTerminalLine("Code execution has not been connected yet.");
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

function handleTerminalInput(event) {
    if (event.key !== "Enter") return;

    const input = document.getElementById("terminalInput");
    const command = input.value.trim();

    if (!command) return;

    addTerminalLine(command);

    if (command === "clear") {
        clearTerminal();
    } else if (command === "help") {
        addTerminalLine("Terminal commands will be connected to your project environment.");
    } else {
        addTerminalLine("Terminal execution has not been connected yet.");
    }

    input.value = "";
}

function clearTerminal() {
    document.getElementById("terminalContent").innerHTML = "";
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

function createFile() {
    const fileName = prompt("Enter a file name:");

    if (!fileName) return;

    if (files[fileName]) {
        alert("A file with that name already exists.");
        return;
    }

    files[fileName] = "";

    const fileTree = document.getElementById("fileTree");

    const button = document.createElement("button");
    button.className = "fileItem";
    button.onclick = () => openFile(fileName, button);

    const icon = document.createElement("span");
    icon.className = "fileIcon " +
        (fileName.endsWith(".py") ? "pythonIcon" : "markdownIcon");

    icon.textContent = fileName.endsWith(".py") ? "Py" : "M";

    button.appendChild(icon);
    button.appendChild(document.createTextNode(fileName));

    fileTree.appendChild(button);

    openFile(fileName, button);
}

function createFolder() {
    alert("Folder creation will be connected to the project file system.");
}

document.addEventListener("DOMContentLoaded", () => {
    updateLineNumbers();

    document.getElementById("codeEditor").addEventListener("keydown", event => {
        if (event.key === "Tab") {
            event.preventDefault();

            const editor = event.target;
            const start = editor.selectionStart;
            const end = editor.selectionEnd;

            editor.setRangeText("    ", start, end, "end");
            editorChanged();
        }
    });
});

