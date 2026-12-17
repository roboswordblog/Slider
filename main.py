from flask import Flask, render_template, request, session, jsonify
from delta import timedelta
from project import *
app = Flask(__name__)

app.secret_key = "HIyABENJALInG"
app.permanent_session_lifetime = timedelta(days=30)

@app.route("/", methods=["GET", "POST"])
def index():
  return render_template("index.html")

@app.route("/signup", methods=["POST","GET"])
def signup(request):
  if request.method == "POST":
        username = request.form.get("username")
        password = request.form.get("password")
        colorTheme = request.form.get("colorTheme")
        addUsers(username, password, colorTheme)
        session["username"] = username
        session["colorTheme"] = colorTheme
        return render_template("home.html", username=username, colorTheme = colorTheme)
    
    return None

@app.route("/login", methods=["GET", "POST"])
def login(request):
  if request.method == "POST":
    username = request.form.get("username")
    password = request.form.get("password")
    correct,colorTheme = check(username, password)
    if correct:
      session["username"] = username
      session["colorTheme"] = colorTheme
      return render_template
    else:
      return jsonify({"correct": False})

@app.route("/createProject")
def createProject(request):
  if request.method ==  "POST":
    projectName = request.form.get("name")
    projectType = request.form.get("type")
    projectCategory = request.form.get("type")
    username = session["username"]
    session["projectName"] = projectName
    session["projectType"] = projectType
    session["projectCategory"] = projectCategory
    instantiateProject(projectName, projectType, projectCategory)
    return render_template("codespace.html", projectName=projectName,projectType=projectType)

@app.route("/createFile")
def createFile(request):
  if request.method == "POST":
    
    
