const loginHtml = "
  <div class="centerCard"> 
    <p class="loginLabel">Username</p>
    <input id="username">
    <p class="loginLabel">Password</p>
    <input  id="password"></input>
  </div>
  
";

const signupHtml = "
  <div class="centerCard"> 
    <p>Signup</p>
    <p class="signupLabel">Username</p>
    <input id="usernameSignup">
    <p class="signupLabel">Password</p>
    <input id="passwordSignup"></input>
  
  <label for="cars">Choose a car:</label>
  <select name="cars" id="cars">
    <option value="volvo">Volvo</option>
    <option value="saab">Saab</option>
    <option value="mercedes">Mercedes</option>
    <option value="audi">Audi</option>
  </select>
  </div>
  
";

const indexHtml = 
"
  <h1>Slider.... The next generation of coding</h1>
  <h1>Join slider</h1>
  <h1>Better, more focussed ai, automatically trains for the task at hand to destroy it </h1>
  <h1> A community enviorment, where you can chat with your friends, work on projects together, and seamless integration to github </h1>
  <h1> Community Hackathons where cash can be earned, non ai hackathon and ai hackathon are seperate.</h1>
  <h1> Daily coding challenges to earn a system of coins </h1>
";
  
bodyElement = document.getElementById("bodySpace");

function loginPage(){
  bodyElement.innerHTML = loginHtml
}

function signupPage(){
  bodyElement.innerHTML = signupHtml
}

function indexPage(){
  bodyElement.innerHTML = indexHtml
}

window.addEventListener("DOMContentLoaded", indexPage);
