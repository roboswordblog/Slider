from flask import Flask, render_template, request, session, jsonify, Response, stream_with_context
from datetime import timedelta
from project import *
import subprocess
from datahandle import *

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

@app.route("/createProject", methods=["POST"])
def createProject():
    if request.method == "POST":
        projectName = request.form.get("name")
        projectType = request.form.get("type")
        projectCategory = request.form.get("type")
        username = session["username"]
        session["projectName"] = projectName
        session["projectType"] = projectType
        session["projectCategory"] = projectCategory
        # instantiateProject(projectName, projectType, projectCategory)
        return render_template("codespace.html", projectName=projectName, projectType=projectType)
    return None


@app.route("/createFile", methods=["POST"])
def createFile():
    fileName = request.form.get("fileName")
    # addFile(fileName)
    return jsonify({"fileName": fileName})


@app.route("/save", methods=["POST"])
def save(request):
    fileName = request.form.get("fileName")
    fileContext = request.form.get("fileContext")
    # saveFile(fileName, fileContext)
    return jsonify({"fileName": fileName, "fileContext": fileContext})


@app.route("/saveAll", methods=["POST"])
def saveAll():
    files = request.form.get("fileNames")
    fileContext = request.form.get("fileContexts")
    for e, i in enumerate(files):
        # saveFile(i, fileContext[e])
        pass
    return {}


@app.route("/run", methods=["POST"])
def run():
    files = request.form.getlist("fileNames")
    file_contexts = request.form.getlist("fileContexts")

    for filename, content in zip(files, file_contexts):
        #saveFile(filename, content)
        pass

    def generate_output():
        cmd = ["docker", "run", "--rm", "-v", "/path/to/code:/app", "python:3.11", "python", "-u", "/app/main.py"]

        process = subprocess.Popen(
            cmd,
            stdout=subprocess.PIPE,
            stderr=subprocess.STDOUT,
            text=True,
            bufsize=1
        )

        for line in iter(process.stdout.readline, ""):
            yield line

        process.stdout.close()
        process.wait()

    return Response(stream_with_context(generate_output()), mimetype="text/plain")


app.run(host="0.0.0.0", port=8080, debug=True)
