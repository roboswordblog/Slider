
const projectsHTML = `
<div class="pageContent">
    <div class="topbar">
        <div class="topbarText">
            <h1>Projects</h1>
            <p>Build, manage, and organize your projects in Slider.</p>
        </div>

        <button class="orangeButton" onclick="openProjectSetup()">
            + Create a New Project
        </button>
    </div>

    <section class="projectsSection">
        <div class="sectionHeading">
            <div>
                <h2>Your Projects</h2>
                <p>All your work in one place.</p>
            </div>
        </div>

        <div id="projectsList" class="projectsGrid">
            <div class="emptyState">
                <div class="emptyIcon">＋</div>
                <h3>No projects yet</h3>
                <p>Create your first project and start building something.</p>
                <button class="orangeButton" onclick="openProjectSetup()">
                    Create Your First Project
                </button>
            </div>
        </div>
    </section>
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
                maxlength="50"
            >

            <div class="templateHeading">
                <h2>Choose a Template</h2>
                <p>Select the environment you want to build in.</p>
            </div>

            <div class="templateOptions">
                <button class="templateButton" onclick="selectTemplate('Python')" id="pythonTemplate">
                    <div class="templateNumber">01</div>
                    <div>
                        <h3>Python</h3>
                        <p>Start a Python project.</p>
                    </div>
                </button>

                <button class="templateButton" onclick="selectTemplate('Flask')" id="flaskTemplate">
                    <div class="templateNumber">02</div>
                    <div>
                        <h3>Flask</h3>
                        <p>Build a Python web application.</p>
                    </div>
                </button>

                <button class="templateButton" onclick="selectTemplate('Frontend')" id="frontendTemplate">
                    <div class="templateNumber">03</div>
                    <div>
                        <h3>Frontend</h3>
                        <p>Start an HTML, CSS, and JavaScript project.</p>
                    </div>
                </button>

                <button class="templateButton" onclick="selectTemplate('Pytorch')" id="pytorchTemplate">
                    <div class="templateNumber">04</div>
                    <div>
                        <h3>PyTorch</h3>
                        <p>Build a machine learning project.</p>
                    </div>
                </button>

                <button class="templateButton" onclick="selectTemplate('Multiplayer')" id="multiplayerTemplate">
                    <div class="templateNumber">05</div>
                    <div>
                        <h3>Multiplayer Game</h3>
                        <p>Start a multiplayer game project.</p>
                    </div>
                </button>

                <button class="templateButton" onclick="selectTemplate('Blank')" id="blankTemplate">
                    <div class="templateNumber">06</div>
                    <div>
                        <h3>Blank</h3>
                        <p>Start with a completely empty workspace.</p>
                    </div>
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

const agentsHTML = `
<div class="pageContent">
    <div class="topbar">
        <div class="topbarText">
            <h1>Agents</h1>
            <p>Manage your development agents.</p>
        </div>
    </div>
    <div class="emptyState">
        <h3>Coming Soon</h3>
        <p>Your agents will appear here.</p>
    </div>
</div>
`;

const communityHTML = `
<div class="pageContent">
    <div class="topbar">
        <div class="topbarText">
            <h1>Community</h1>
            <p>Discover projects and connect with other developers.</p>
        </div>
    </div>
</div>
`;

const eventsHTML = `
<div class="pageContent">
    <div class="topbar">
        <div class="topbarText">
            <h1>Events</h1>
            <p>Discover challenges, competitions, and community events.</p>
        </div>
    </div>
</div>
`;

const friendsHTML = `
<div class="pageContent">
    <div class="topbar">
        <div class="topbarText">
            <h1>Friends</h1>
            <p>Connect and collaborate with other developers.</p>
        </div>
    </div>
</div>
`;

function getAccountHTML() {
    const user = window.sliderUser || {};

    const username = user.username || "Developer";
    const profilePic = user.profilePic;
    const profileImage = profilePic
        ? `/static/images/${encodeURIComponent(profilePic)}`
        : "/static/images/noProfileDay.png";

    const coins = user.coins ?? 0;
    const currentStreak = user.currentStreak ?? 0;
    const maxStreak = user.maxStreak ?? 0;
    const eventsParticipated = user.eventsParticipated ?? 0;
    const eventsWon = user.eventsWon ?? 0;

    return `
    <div class="pageContent accountPage">

        <div class="accountHeader">
            <div class="profileIdentity">
                <img
                    src="${profileImage}"
                    class="profileImage"
                    alt="Profile picture"
                >

                <div>
                    <p class="profileLabel">YOUR ACCOUNT</p>
                    <h1>${escapeHTML(username)}'s Profile</h1>
                    <p class="profileSubtitle">Your development journey on Slider.</p>
                </div>
            </div>

            <button class="accountEditButton" onclick="editProfile()">
                Edit Profile
            </button>
        </div>

        <div class="accountDashboard">

            <section class="streakCard">
                <div class="streakTop">
                    <div>
                        <p class="cardEyebrow">DAILY ACTIVITY</p>
                        <h2>Daily Streak</h2>
                    </div>
                    <div class="streakIcon">🔥</div>
                </div>

                <div class="streakNumber">
                    ${currentStreak}
                    <span>days</span>
                </div>

                <p class="streakDescription">
                    Keep building every day to grow your streak.
                </p>

                <div class="streakDivider"></div>

                <div class="streakFooter">
                    <span>Current streak</span>
                    <strong>${currentStreak} days</strong>
                </div>

                <div class="streakFooter">
                    <span>Personal best</span>
                    <strong>${maxStreak} days</strong>
                </div>
            </section>

            <section class="statsCard">
                <div class="sectionHeading">
                    <div>
                        <p class="cardEyebrow">YOUR PROGRESS</p>
                        <h2>Statistics</h2>
                    </div>
                </div>

                <div class="statsGrid">
                    <div class="statItem">
                        <span class="statIcon">🪙</span>
                        <div>
                            <strong>${coins}</strong>
                            <p>Coins</p>
                        </div>
                    </div>

                    <div class="statItem">
                        <span class="statIcon">🔥</span>
                        <div>
                            <strong>${maxStreak}</strong>
                            <p>Max streak</p>
                        </div>
                    </div>

                    <div class="statItem">
                        <span class="statIcon">🎯</span>
                        <div>
                            <strong>${eventsParticipated}</strong>
                            <p>Events joined</p>
                        </div>
                    </div>

                    <div class="statItem">
                        <span class="statIcon">🏆</span>
                        <div>
                            <strong>${eventsWon}</strong>
                            <p>Events won</p>
                        </div>
                    </div>
                </div>
            </section>

            <section class="commitTracker">
                <div class="sectionHeading">
                    <div>
                        <p class="cardEyebrow">CONSISTENCY</p>
                        <h2>Activity Tracker</h2>
                        <p>Your recent development activity.</p>
                    </div>
                </div>

                <div class="trackerPlaceholder" id="commitTracker">
                    <div class="trackerDays">
                        <span>Mon</span>
                        <span>Tue</span>
                        <span>Wed</span>
                        <span>Thu</span>
                        <span>Fri</span>
                        <span>Sat</span>
                        <span>Sun</span>
                    </div>

                    <div class="trackerGrid" id="trackerGrid">
                        ${Array.from({length: 35}, () =>
                            '<div class="trackerCell" title="No activity data"></div>'
                        ).join("")}
                    </div>
                </div>

                <p class="trackerNote">
                    Activity tracking will appear here once connected to your project activity.
                </p>
            </section>

            <section class="badgesSection">
                <div class="sectionHeading">
                    <div>
                        <p class="cardEyebrow">ACHIEVEMENTS</p>
                        <h2>Badges</h2>
                        <p>Milestones you've earned on Slider.</p>
                    </div>
                </div>

                <div class="badgesGrid" id="badgesProjects">
                    <div class="badgeItem">
                        <div class="badgeIcon">🚀</div>
                        <h3>Getting Started</h3>
                        <p>Create your first project.</p>
                        <span class="badgeStatus">Coming soon</span>
                    </div>

                    <div class="badgeItem">
                        <div class="badgeIcon">🔥</div>
                        <h3>Consistent</h3>
                        <p>Build a 7-day streak.</p>
                        <span class="badgeStatus">Coming soon</span>
                    </div>

                    <div class="badgeItem">
                        <div class="badgeIcon">🏆</div>
                        <h3>Competitor</h3>
                        <p>Win your first event.</p>
                        <span class="badgeStatus">Coming soon</span>
                    </div>
                </div>
            </section>

        </div>
    </div>
    `;
}

function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[character]);
}

const bodyElement = document.getElementById("home");

function projectsTab() {
    const bodyElement = document.getElementById("home");
    if (bodyElement) {
        bodyElement.innerHTML = projectsHTML;
    }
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

function accountTab() {
    bodyElement.innerHTML = getAccountHTML();
}

function openProjectSetup() {
    const overlay = document.getElementById("projectSetupOverlay");
    if (overlay) overlay.style.display = "flex";
}

function closeProjectSetup() {
    const overlay = document.getElementById("projectSetupOverlay");
    if (overlay) overlay.style.display = "none";
}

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

async function createProject() {
    const projectName = document.getElementById("projectName").value.trim();

    if (!projectName) {
        alert("Please enter a project name.");
        return;
    }

    if (!selectedTemplate) {
        alert("Please select a project template.");
        return;
    }

    try {
        const response = await fetch("/createProject", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                name: projectName,
                type: selectedTemplate
            })
        });

        if (!response.ok) {
            alert("Failed to create project.");
            return;
        }

        const data = await response.json();

        if (data.success && data.redirect) {
            window.location.href = data.redirect;
        } else {
            alert(data.message || "Something went wrong.");
        }

    } catch (error) {
        console.error("Project creation error:", error);
        alert("Could not connect to the server.");
    }
}

function editProfile() {
    console.log("Edit profile clicked");
}
window.addEventListener("DOMContentLoaded", () => {
    if (document.getElementById("home")) {
        projectsTab();
    }
});
