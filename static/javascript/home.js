
const projectsHTML = `
<div class="topbar">
    <div class="topbarText">
        <h1>Projects</h1>
        <p>Build, manage, and organize your projects in Slider.</p>
    </div>

    <button class="orangeButton" onclick="openProjectSetup()">
        + Create a New Project
    </button>
</div>

<div id="projects">
    <div class="projectsHeader">
        <h2>Your Projects</h2>
        <p>Your created projects will appear here.</p>
    </div>
</div>

<div id="projectSetupOverlay" class="projectSetupOverlay">
    <div class="projectSetupWindow">
        <div class="setupTopbar">
            <div>
                <h2>Create a Project</h2>
                <p>Set up a new workspace for your next idea.</p>
            </div>

            <button class="closeButton" onclick="closeProjectSetup()">×</button>
        </div>

        <div class="setupContent">
            <label for="projectName">Project Name</label>
            <input 
                type="text" 
                id="projectName" 
                placeholder="Enter your project name"
            >

            <h2>Choose a Template</h2>
            <p>Select the environment you want to build in.</p>

            <div class="templateOptions">
                <button class="templateButton" onclick="selectTemplate('Python')" id="pythonTemplate">
                    <h3>Python</h3>
                    <p>Start a Python project.</p>
                </button>

                <button class="templateButton" onclick="selectTemplate('Java')" id="javaTemplate">
                    <h3>Java</h3>
                    <p>Start a Java project.</p>
                </button>
            </div>

        </div>

        <div class="setupBottom">
            <button class="cancelButton" onclick="closeProjectSetup()">
                Cancel
            </button>
            <button class="orangeButton" onclick="createProject()">
                Create Project
            </button>
        </div>
    </div>
</div>
`;

const agentsHTML = ``;
const communityHTML = ``;
const eventsHTML = ``;
const friendsHTML = ``;

const bodyElement = document.getElementById("home");

function projectsTab() {
    bodyElement.innerHTML = projectsHTML;
}

function agentsTab() {
    bodyElement.innerHTML = agentsHTML;
}

function communityTab() {
    bodyElement.innerHTML = communityHTML;
}

function eventsTab() {
    bodyElement.innerHTML = eventsHTML;
}

function friendsTab() {
    bodyElement.innerHTML = friendsHTML;
}

function openProjectSetup() {
    document.getElementById("projectSetupOverlay").style.display = "flex";
}

function closeProjectSetup() {
    document.getElementById("projectSetupOverlay").style.display = "none";
}

function selectTemplate(template) {
    console.log("Selected template:", template);
}

function createProject() {
    const projectName = document.getElementById("projectName").value;

    console.log("Project name:", projectName);
}
window.addEventListener("DOMContentLoaded", projectsTab);

let selectedTemplate = null;

function selectTemplate(template) {
    selectedTemplate = template;

    document.querySelectorAll(".templateButton").forEach(button => {
        button.classList.toggle(
            "selected",
            button.id === template.toLowerCase() + "Template"
        );
    });
}