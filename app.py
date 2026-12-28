from flask import Flask, render_template, request, session, jsonify, Response, stream_with_context
from datetime import timedelta
from project import *
import subprocess
from datahandle import *
import uuid
from datetime import datetime

app = Flask(__name__)

app.secret_key = "HIyABENJALInG"
app.permanent_session_lifetime = timedelta(days=30)


@app.route("/", methods=["GET", "POST"])
def index():
    return render_template("index.html")


@app.route("/signup", methods=["POST"])
def signup():
    data = request.get_json()

    username = data.get("username")
    password = data.get("password")
    colorTheme = data.get("colorTheme")

    d = addUsers(username, password, colorTheme)

    if d == False:
        return jsonify({"correct": False})

    session["username"] = username
    session["colorTheme"] = colorTheme

    return jsonify({
        "correct": True,
        "redirect": "/home"
    })


@app.route("/login", methods=["POST"])
def login():
    data = request.get_json()

    username = data.get("username")
    password = data.get("password")

    correct, colorTheme = checkUser(username, password)

    if correct:
        session["username"] = username
        session["colorTheme"] = colorTheme

        return jsonify({
            "correct": True,
            "redirect": "/home"
        })

    return jsonify({"correct": False})


@app.route("/home", methods=["GET"])
def home():
    if "username" not in session:
        return jsonify({"correct": False, "message": "Not authenticated"}), 401

    return render_template(
        "home.html",
        username=session["username"],
        colorTheme=session["colorTheme"],

        profilePic=None,

        coins=250,
        currentStreak=5,
        maxStreak=14,
        eventsParticipated=8,
        eventsWon=3
    )


# Temporary in-memory project storage
# Replace this with your actual database and Docker storage later.

projectStore = {}


def getProject(projectId):
    project = projectStore.get(projectId)

    if not project:
        return None

    if project["owner"] != session.get("username"):
        return None

    return project


@app.route("/createProject", methods=["POST"])
def createProject():
    if "username" not in session:
        return jsonify({"success": False, "message": "Not authenticated"}), 401

    data = request.get_json(silent=True) or {}

    projectName = data.get("name") or request.form.get("name")
    projectType = data.get("type") or request.form.get("type")

    if not projectName or not projectType:
        return jsonify({
            "success": False,
            "message": "Project name and type are required."
        }), 400

    projectId = str(uuid.uuid4())

    projectStore[projectId] = {
        "owner": session["username"],
        "name": projectName,
        "type": projectType,
        "files": {
            "main.py": 'print("Hello, Slider!")',
            "README.md": "# " + projectName
        },
        "commits": []
    }

    session["projectId"] = projectId

    return jsonify({
        "success": True,
        "redirect": f"/project/{projectId}"
    })

@app.route("/project/<projectId>", methods=["GET"])
def openProject(projectId):
    if "username" not in session:
        return jsonify({"correct": False}), 401

    project = getProject(projectId)

    if not project:
        return "Project not found", 404

    return render_template(
        "project.html",
        project_id=projectId,
        project_name=project["name"],
        project_type=project["type"]
    )


# Get all project files
@app.route("/project/files", methods=["GET"])
def getProjectFiles():
    if "username" not in session:
        return jsonify({"success": False, "message": "Not authenticated"}), 401

    projectId = request.args.get("project_id")
    project = getProject(projectId)

    if not project:
        return jsonify({"success": False, "message": "Project not found"}), 404

    return jsonify({
        "success": True,
        "files": project["files"]
    })


# Get, create, update, and delete individual files
@app.route("/project/file", methods=["GET", "POST", "PUT", "DELETE"])
def projectFile():
    if "username" not in session:
        return jsonify({"success": False, "message": "Not authenticated"}), 401

    if request.method == "GET":
        data = request.args
    else:
        data = request.get_json(silent=True) or {}

    projectId = data.get("project_id")
    path = data.get("path")

    project = getProject(projectId)

    if not project:
        return jsonify({"success": False, "message": "Project not found"}), 404

    if not path:
        return jsonify({"success": False, "message": "File path required"}), 400

    files = project["files"]

    if request.method == "GET":
        if path not in files:
            return jsonify({"success": False, "message": "File not found"}), 404

        return jsonify({
            "success": True,
            "path": path,
            "content": files[path]
        })

    if request.method == "POST":
        if path in files:
            return jsonify({
                "success": False,
                "message": "File already exists"
            }), 409

        files[path] = data.get("content", "")

        return jsonify({
            "success": True,
            "path": path
        })

    if request.method == "PUT":
        if path not in files:
            return jsonify({"success": False, "message": "File not found"}), 404

        files[path] = data.get("content", "")

        return jsonify({
            "success": True,
            "path": path
        })

    if request.method == "DELETE":
        if path not in files:
            return jsonify({"success": False, "message": "File not found"}), 404

        del files[path]

        return jsonify({
            "success": True,
            "path": path
        })


# Commit project changes
@app.route("/project/commit", methods=["POST"])
def commitProject():
    if "username" not in session:
        return jsonify({"success": False, "message": "Not authenticated"}), 401

    data = request.get_json(silent=True) or {}

    projectId = data.get("project_id")
    message = data.get("message")
    changedFiles = data.get("files")

    project = getProject(projectId)

    if not project:
        return jsonify({"success": False, "message": "Project not found"}), 404

    if not message or not isinstance(changedFiles, dict):
        return jsonify({
            "success": False,
            "message": "Commit message and files are required."
        }), 400

    # Apply the committed changes to the project.
    for path, content in changedFiles.items():
        if content is None:
            project["files"].pop(path, None)
        else:
            project["files"][path] = content

    commitId = str(uuid.uuid4())[:8]

    project["commits"].append({
        "id": commitId,
        "message": message,
        "author": session["username"],
        "timestamp": datetime.now().isoformat(),
        "files": changedFiles.copy()
    })

    return jsonify({
        "success": True,
        "commit_id": commitId,
        "message": message
    })


# Run project (dummy response for now)
@app.route("/project/run", methods=["POST"])
def runProject():
    if "username" not in session:
        return jsonify({"success": False, "message": "Not authenticated"}), 401

    data = request.get_json(silent=True) or {}

    projectId = data.get("project_id")
    project = getProject(projectId)

    if not project:
        return jsonify({"success": False, "message": "Project not found"}), 404

    return jsonify({
        "success": True,
        "output": (
                "Starting project...\n"
                "Loading environment...\n"
                "Project: " + project["name"] + "\n"
                                                "Container ready.\n"
                                                "Hello from the dummy Slider runtime!"
        )
    })


app.run(host="0.0.0.0", port=8080, debug=True)
