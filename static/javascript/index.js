const loginHtml = `
  <div class="centerCard">
    <h2>Welcome Back</h2>
    <p>Log in to your Slider account.</p>

    <form id="loginForm">
      <div class="inputGroup">
        <label for="username">Username</label>
        <input
          type="text"
          id="username"
          name="username"
          placeholder="Enter your username"
          required
        >
      </div>

      <div class="inputGroup">
        <label for="password">Password</label>
        <input
          type="password"
          id="password"
          name="password"
          placeholder="Enter your password"
          required
        >
      </div>

      <button type="submit">Log In</button>
    </form>

    <div class="divider">
      <span>OR</span>
    </div>

    <button type="button">Continue with Google</button>
    <button type="button">Continue with GitHub</button>

    <p>Don't have an account? <a href="#" onclick="signupPage()">Sign up</a></p>
  </div>
`;

const signupHtml =  `
  <div class="centerCard">
    <h2>Create Your Account</h2>
    <p>Join the Slider community.</p>

    <form id="signupForm">
      <div class="inputGroup">
        <label for="usernameSignup">Username</label>
        <input
          type="text"
          id="usernameSignup"
          name="username"
          placeholder="Choose a username"
          required
        >
      </div>

      <div class="inputGroup">
        <label for="passwordSignup">Password</label>
        <input
          type="password"
          id="passwordSignup"
          name="password"
          placeholder="Create a password"
          required
        >
      </div>

      <div class="inputGroup">
        <label for="color">Choose a theme</label>
        <select name="colorTheme" id="color">
          <option value="Black">Black</option>
          <option value="White">White</option>
          <option value="Grey">Grey</option>
          <option value="Red">Red</option>
        </select>
      </div>

      <button type="submit">Create Account</button>
    </form>

    <div class="divider">
      <span>OR</span>
    </div>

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
