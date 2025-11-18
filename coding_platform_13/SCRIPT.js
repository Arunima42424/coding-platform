// =====================================================
// Global App State
// =====================================================
const AppState = {
  currentUser: null,
  currentPage: "home",
  problems: [],
  currentProblem: null,
  currentCategory: null,
};

// =====================================================
// Initialize App
// =====================================================
document.addEventListener("DOMContentLoaded", () => {
  checkUserSession();
  initializeCarousel();
  setupEventListeners();
  loadProblems();
});

// =====================================================
// CAROUSEL
// =====================================================
let currentSlide = 0;
let slides;

function initializeCarousel() {
  slides = document.querySelectorAll(".slide");
  showSlide(0);

  setInterval(() => {
      currentSlide = (currentSlide + 1) % slides.length;
      showSlide(currentSlide);
  }, 4000);
}

function showSlide(index) {
  const slidesContainer = document.querySelector(".slides");
  slidesContainer.style.transform = `translateX(-${index * 100}%)`;
}

document.querySelector(".prev").addEventListener("click", () => {
  currentSlide = (currentSlide - 1 + slides.length) % slides.length;
  showSlide(currentSlide);
});

document.querySelector(".next").addEventListener("click", () => {
  currentSlide = (currentSlide + 1) % slides.length;
  showSlide(currentSlide);
});

// =====================================================
// EVENT LISTENERS
// =====================================================
function setupEventListeners() {
  // Close modals on outside click
  window.addEventListener("click", (e) => {
      if (e.target.classList.contains("modal")) {
          e.target.classList.remove("show");
      }
  });

  // Close modal buttons
  document.getElementById("closeLogin").onclick = () =>
      closeModal("loginModal");
  document.getElementById("closeRegister").onclick = () =>
      closeModal("registerModal");
  document.getElementById("closeProfile").onclick = () =>
      closeModal("profileModal");

  // Category card buttons

  document.querySelectorAll(".explore-btn").forEach((btn) => {
    btn.onclick = () => {
        const category = btn.getAttribute("data-category");
        window.location.href = `dashboard.html?category=${category}`;
    };
});


  

  // Close dropdown if clicked outside icon
  window.onclick = (event) => {
      if (!event.target.closest(".profile-menu")) {
          document.getElementById("dropdownMenu").style.display = "none";
      }
  };
}

// =====================================================
// AUTH UI (Profile Icon Menu)
// =====================================================
function toggleMenu() {
  const menu = document.getElementById("dropdownMenu");
  menu.style.display = menu.style.display === "block" ? "none" : "block";
}

function updateUserUI() {
  const dropdownMenu = document.getElementById("dropdownMenu");

  if (AppState.currentUser) {
      // Logged-in UI
      dropdownMenu.innerHTML = `
          <a href="#" id="openProfile">My Profile</a>
          <a href="#" id="logoutUser">Logout</a>
      `;

      document.getElementById("openProfile").onclick = () =>
          openModal("profileModal");

      document.getElementById("logoutUser").onclick = logout;
  } else {
      // Logged-out UI
      dropdownMenu.innerHTML = `
          <a href="login.html">Login</a>
          <a href="register.html">Register</a>
      `;
  }
}

// =====================================================
// MODALS
// =====================================================
function openModal(id) {
  document.getElementById(id).classList.add("show");
}

function closeModal(id) {
  document.getElementById(id).classList.remove("show");
}

// =====================================================
// AUTH SYSTEM
// =====================================================
function checkUserSession() {
  const storedUser = localStorage.getItem("currentUser");
  if (storedUser) {
      AppState.currentUser = JSON.parse(storedUser);
      updateUserUI();
      updateProfileModal();
  }
}

async function register() {
  const name = document.getElementById("regName").value;
  const email = document.getElementById("regEmail").value;
  const password = document.getElementById("regPassword").value;

  if (!name || !email || !password) {
      showToast("Please fill all fields", "error");
      return;
  }

  try {
      const response = await fetch("api.php?action=register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
              fullName: name,
              username: email,
              email,
              password,
          }),
      });

      const result = await response.json();

      if (result.success) {
          showToast("Registration successful!", "success");
          closeModal("registerModal");
          openModal("loginModal");
      } else showToast(result.message, "error");
  } catch {
      showToast("Registration failed", "error");
  }
}

async function login() {
  const email = document.getElementById("loginEmail").value;
  const password = document.getElementById("loginPassword").value;

  if (!email || !password) {
      showToast("Please fill all fields", "error");
      return;
  }

  try {
      const response = await fetch("api.php?action=login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ username: email, password }),
      });

      const result = await response.json();

      if (result.success) {
          AppState.currentUser = result.user;
          localStorage.setItem(
              "currentUser",
              JSON.stringify(AppState.currentUser)
          );
          updateUserUI();
          updateProfileModal();
          showToast("Login successful!", "success");
          closeModal("loginModal");
      } else showToast(result.message, "error");
  } catch {
      showToast("Login failed", "error");
  }
}

function logout() {
  AppState.currentUser = null;
  localStorage.removeItem("currentUser");
  updateUserUI();
  showToast("Logged out", "success");
}

// =====================================================
// PROFILE MODAL
// =====================================================
function updateProfileModal() {
  if (!AppState.currentUser) return;

  document.getElementById("profName").textContent =
      AppState.currentUser.full_name || AppState.currentUser.username;

  document.getElementById("profEmail").textContent =
      AppState.currentUser.email;

  document.getElementById("profDate").textContent = new Date(
      AppState.currentUser.created_at
  ).toLocaleDateString();
}

// =====================================================
// PROBLEMS SYSTEM
// =====================================================
async function loadProblems() {
  try {
      const response = await fetch("api.php?action=getProblems");
      AppState.problems = await response.json();
  } catch {
      console.error("Error loading problems");
  }
}


function goToDashboard() {
  window.location.href = "dashboard.html";
} 


function showProblemsByCategory(category) {
  AppState.currentCategory = category;

  const categoryProblems = AppState.problems.filter(
      (p) => p.category === category
  );

  displayProblems(categoryProblems);
  showProblemsPage();
}

function displayProblems(problems) {
  const list = document.getElementById("problemList");
  list.innerHTML = "";

  if (problems.length === 0) {
      list.innerHTML = `<h3>No problems found</h3>`;
      return;
  }

  problems.forEach((p) => {
      const item = document.createElement("div");
      item.className = "problem-item";
      item.onclick = () => showProblemDetail(p);

      item.innerHTML = `
          <div class="problem-info">
              <h3>${p.title}</h3>
              <p>${(p.description || "").substring(0, 80)}...</p>
          </div>
          <span class="difficulty">${p.difficulty || "Easy"}</span>
      `;
      list.appendChild(item);
  });
}

function showProblemDetail(problem) {
  AppState.currentProblem = problem;

  document.getElementById("problemTitle").textContent = problem.title;
  document.getElementById("problemDesc").textContent =
      problem.description || "No description";
  document.getElementById("problemInput").textContent =
      problem.input_format || "N/A";
  document.getElementById("problemOutput").textContent =
      problem.output_format || "N/A";
  document.getElementById("sampleInput").textContent =
      problem.sample_input || "N/A";
  document.getElementById("sampleOutput").textContent =
      problem.sample_output || "N/A";

  showProblemDetailPage();
}

// =====================================================
// SUBMISSION
// =====================================================
async function submitSolution() {
  if (!AppState.currentUser) {
      showToast("Please login to submit", "error");
      openModal("loginModal");
      return;
  }

  const code = document.getElementById("codeEditor").value;
  const language = document.getElementById("languageSelect").value;

  if (!code.trim()) {
      showToast("Write some code", "error");
      return;
  }

  try {
      const response = await fetch("api.php?action=submit", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
              userId: AppState.currentUser.id,
              problemId: AppState.currentProblem.id,
              code,
              language,
          }),
      });

      const result = await response.json();
      showToast(result.success ? "Submitted!" : "Failed", "success");
  } catch {
      showToast("Submit error", "error");
  }
}

// =====================================================
// PAGE NAVIGATION
// =====================================================
function showHomePage() {
  document.querySelector(".categories").style.display = "block";
  document.querySelector(".carousel").style.display = "block";
  document.querySelector(".problems-page").classList.remove("show");
  document.querySelector(".problem-detail").classList.remove("show");
}

function showProblemsPage() {
  document.querySelector(".categories").style.display = "none";
  document.querySelector(".carousel").style.display = "none";
  document.querySelector(".problems-page").classList.add("show");
  document.querySelector(".problem-detail").classList.remove("show");
}

function showProblemDetailPage() {
  document.querySelector(".categories").style.display = "none";
  document.querySelector(".carousel").style.display = "none";
  document.querySelector(".problems-page").classList.remove("show");
  document.querySelector(".problem-detail").classList.add("show");
}

// =====================================================
// TOAST
// =====================================================
function showToast(msg, type = "success") {
  const toast = document.createElement("div");
  toast.className = `toast ${type} show`;
  toast.innerHTML = `
      <span>${type === "success" ? "✓" : "⚠"}</span>
      <span>${msg}</span>
  `;
  document.body.appendChild(toast);
  setTimeout(() => toast.remove(), 3000);
}
