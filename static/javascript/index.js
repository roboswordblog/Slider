const loginHtml = `
    <div class="centerCard">
        <h2>Welcome Back</h2>
        <p>Log in to your Slider account.</p>

        <div class="inputGroup">
            <label for="username">Username</label>
            <input type="text" id="username" placeholder="Enter username">
        </div>

        <div class="inputGroup">
            <label for="password">Password</label>
            <input type="password" id="password" placeholder="Enter password">
        </div>

        <button type="button" onclick="login()">Log In</button>

        <div class="divider"><span>OR</span></div>

        <button type="button">Continue with Google</button>
        <button type="button">Continue with GitHub</button>

        <p>Don't have an account? <a href="#" onclick="signupPage()">Sign up</a></p>
    </div>
`;

const signupHtml = `
    <div class="centerCard">
        <p class="hidden">This username is taken</p>
        <h2>Create Your Account</h2>
        <p>Join the Slider community.</p>

        <div class="inputGroup">
            <label for="usernameSignup">Username</label>
            <input type="text" id="usernameSignup" placeholder="Choose username">
        </div>

        <div class="inputGroup">
            <label for="passwordSignup">Password</label>
            <input type="password" id="passwordSignup" placeholder="Create password">
        </div>

        <div class="inputGroup">
            <label for="color">Choose a theme</label>
            <select id="color">
                <option value="Black">Black</option>
                <option value="White">White</option>
                <option value="Grey">Grey</option>
                <option value="Red">Red</option>
            </select>
        </div>

        <button type="button" onclick="signup()">Create Account</button>

        <div class="divider"><span>OR</span></div>

        <button type="button">Continue with Google</button>
        <button type="button">Continue with GitHub</button>

        <p>Already have an account? <a href="#" onclick="loginPage()">Log in</a></p>
    </div>
`;

const indexHtml = `
  <main class="landingPage">

    <section class="hero">
      <h1>Slider</h1>
      <h2>The Next Generation of Coding</h2>

      <p>
        A smarter way to code, collaborate, compete, and build.
      </p>

      <button onclick="signupPage()">Join Slider</button>
      <button onclick="loginPage()">Log In</button>
    </section>

    <section class="features">
      <div class="featureCard">
        <h2>AI That Adapts</h2>
        <p>
          Better, more focused AI that automatically trains
          for the task at hand.
        </p>
      </div>

      <div class="featureCard">
        <h2>Developer Community</h2>
        <p>
          Chat with friends, collaborate on projects,
          and seamlessly integrate with GitHub.
        </p>
      </div>

      <div class="featureCard">
        <h2>Community Hackathons</h2>
        <p>
          Compete in coding competitions with separate
          AI and non-AI hackathon categories.
        </p>
      </div>

      <div class="featureCard">
        <h2>Daily Challenges</h2>
        <p>
          Complete daily coding challenges and earn
          Slider coins.
        </p>
      </div>
    </section>

    <section class="cta">
      <h2>Ready to start building?</h2>
      <button onclick="signupPage()">Get Started</button>
    </section>

  </main>
`;

bodyElement = document.getElementById("bodySpace");

async function sendAndGetData(url, payload) {
    try {
        const response = await fetch(url, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Accept": "application/json"
            },
            body: JSON.stringify(payload)
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || `HTTP error: ${response.status}`);
        }

        return data;

    } catch (error) {
        console.error("Request failed:", error);
        return null;
    }
}

function loginPage(){
  bodyElement.innerHTML = loginHtml;
}

function signupPage(){
  bodyElement.innerHTML = signupHtml;
}

function indexPage(){
  bodyElement.innerHTML = indexHtml;
}

window.addEventListener("DOMContentLoaded", indexPage);

async function signup(){
    const signupUsername = document.getElementById("usernameSignup").value;
    const signupPassword = document.getElementById("passwordSignup").value;
    const signupColor = document.getElementById("color").value;

    const worked = await sendAndGetData("/signup", {
        username: signupUsername,
        password: signupPassword,
        colorTheme: signupColor
    });

    if (worked && worked.correct === true) {
        window.location.href = worked.redirect;
    } else {
        console.log("Signup failed");
    }
}
async function login() {
    const username = document.getElementById("username").value;
    const password = document.getElementById("password").value;

    const worked = await sendAndGetData("/login", {
        username: username,
        password: password
    });

    if (worked && worked.correct === true) {
        window.location.href = worked.redirect;
    } else {
        console.log("Login failed");
    }
}


