const loginForm = document.getElementById("loginForm");
const alertBox = document.getElementById("loginAlert");
const toggleLoginPassword = document.getElementById("toggleLoginPassword");
const loginPassword = document.getElementById("loginPassword");

toggleLoginPassword.addEventListener("click", () => {
  const type = loginPassword.type === "password" ? "text" : "password";
  loginPassword.type = type;
  toggleLoginPassword.classList.toggle("fa-eye");
  toggleLoginPassword.classList.toggle("fa-eye-slash");
});

loginForm.addEventListener("submit", (e) => {
  e.preventDefault();

  const contact = document.getElementById("loginContact").value.trim();
  const password = document.getElementById("loginPassword").value.trim();

  if (!contact || !password) {
    showAlert("Please enter email and password.", "error");
    return;
  }

  // Real Supabase Login
  window.supabaseClient.auth.signInWithPassword({
    email: contact,
    password: password
  }).then(({ data, error }) => {
    if (error) {
      showAlert(error.message, "error");
    } else {
      showAlert("Login Successful! Redirecting...", "success");
      setTimeout(() => { window.location.href = "dashboard.html"; }, 1500);
    }
  });
});

function showAlert(message, type) {
  alertBox.style.display = "block";
  alertBox.textContent = message;
  alertBox.className = `form-alert ${type}`;
}