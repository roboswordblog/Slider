

// features to add to the actual html is the daily streak feature ect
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

                <button class="templateButton" onclick="selectTemplate('Flask')" id="flaskTemplate">
                    <h3>Flask</h3>
                    <p>Start a Flask project.</p>
                </button>

                <button class="templateButton" onclick="selectTemplate('Frontend')" id="frontendTemplate">
                    <h3>Frontend</h3>
                    <p>Start a HTML, css, and javascript project.</p>
                </button>
                <button class="templateButton" onclick="selectTemplate('Pytorch')" id="pytorchTemplate">
                    <h3>Pytorch</h3>
                    <p>Start a pytorch project.</p>
                </button>

                <button class="templateButton" onclick="selectTemplate('Multiplayer')" id="multiplayerTemplate">
                    <h3>Multiplayer Game</h3>
                    <p>Start a multiplayer game.</p>
                </button>

                <button class="templateButton" onclick="selectTemplate('Blank')" id="blankTemplate">
                    <h3>Clean</h3>
                    <p>Start a completely blank project.</p>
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
const accountHTML = `
<div>
    // top left
    <h1>{{ Username }}'s Profile</h1>
    <div id="profilePic">
        {% if profilePic != None %}
         <img src="{{ url_for('static', filename=f'images/{profilePic}') }}" class="profileImage">
         {% elif profilePic == None %}
         <img src="{{ url_for('static', filename='images/noProfileDay.png')}}"
    </div>
    // top right
    <div id="stats">
        <h3>Stats</h3>
        <p>Coins: </p>
        <p>Max day streak: </p>
        <p>Events Participated In: </p>
        <p>Events Won: </p>
    </div>
    // bottom right
    <div id="commitTracker">

    </div>
    <div id="badgesProjects">
    </div>
</div>
`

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