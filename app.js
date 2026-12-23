const authForm = document.getElementById("authForm");
const loginTab = document.getElementById("loginTab");
const registerTab = document.getElementById("registerTab");
const submitButton = document.getElementById("submitButton");
const message = document.getElementById("message");
const passwordInput = document.getElementById("password");
const authArea = document.getElementById("authArea");
const dashboard = document.getElementById("dashboard");
let mode = "login";

function showMessage(text, success = false) {
  message.textContent = text;
  message.className = success ? "message success" : "message";
}

function setMode(nextMode) {
  mode = nextMode;
  const registering = mode === "register";
  loginTab.classList.toggle("active", !registering);
  registerTab.classList.toggle("active", registering);
  submitButton.textContent = registering ? "Create account" : "Login";
  passwordInput.autocomplete = registering ? "new-password" : "current-password";
  showMessage("");
}

loginTab.addEventListener("click", () => setMode("login"));
registerTab.addEventListener("click", () => setMode("register"));

document.getElementById("togglePassword").addEventListener("click", (event) => {
  const reveal = passwordInput.type === "password";
  passwordInput.type = reveal ? "text" : "password";
  event.currentTarget.textContent = reveal ? "Hide" : "Show";
});

authForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const username = document.getElementById("username").value.trim();
  const password = passwordInput.value;

  if (!/^[a-zA-Z0-9_]{3,20}$/.test(username)) {
    return showMessage("Username must be 3–20 letters, numbers or underscores.");
  }
  if (password.length < 8 || password.length > 72) {
    return showMessage("Password must be between 8 and 72 characters.");
  }

  submitButton.disabled = true;
  submitButton.textContent = "Please wait...";
  try {
    const response = await fetch(`/api/${mode}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password })
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || "Request failed.");
    showMessage(data.message, true);
    if (mode === "register" || mode === "login") showDashboard(data.username);
  } catch (error) {
    showMessage(error.message);
  } finally {
    submitButton.disabled = false;
    submitButton.textContent = mode === "register" ? "Create account" : "Login";
  }
});

function showDashboard(username) {
  document.getElementById("welcomeName").textContent = username;
  authArea.classList.add("hidden");
  dashboard.classList.remove("hidden");
  showMessage("");
}

document.getElementById("logoutButton").addEventListener("click", async () => {
  try {
    const response = await fetch("/api/logout", { method: "POST" });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || "Logout failed.");
    dashboard.classList.add("hidden");
    authArea.classList.remove("hidden");
    authForm.reset();
    setMode("login");
    showMessage(data.message, true);
  } catch (error) {
    showMessage(error.message);
  }
});

// Restore the signed-in state after refreshing the page.
(async function restoreSession() {
  try {
    const response = await fetch("/api/me");
    if (response.ok) {
      const data = await response.json();
      showDashboard(data.username);
    }
  } catch (_) {
    // The user can still use the login form if the session check fails.
  }
})();