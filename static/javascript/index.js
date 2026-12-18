const loginHtml = "
  
  
";

const signupHtml = "
  
  
";

const indexHtml = 
"
  
  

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
