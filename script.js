const GRADE_POINTS = { "S": 10, "A+": 9, "A": 8, "B+": 7, "B": 6, "C": 5, "U": 0 };
const GRADE_COLORS = { "S": "#15803d", "A+": "#16a34a", "A": "#65a30d", "B+": "#ca8a04", "B": "#ea580c", "C": "#dc2626", "U": "#7f1d1d" };
const STORAGE_KEY = "cgpahub_user";
const THEME_KEY = "cgpahub_theme";

const splash = document.getElementById("splash");
const loginScreen = document.getElementById("loginScreen");
const loginForm = document.getElementById("loginForm");
const loginBtn = document.getElementById("loginBtn");
const nameInput = document.getElementById("userName");
const rollInput = document.getElementById("rollNo");
const nameError = document.getElementById("nameError");
const rollError = document.getElementById("rollError");
const app = document.getElementById("app");
const rowsBox = document.getElementById("rows");
const gpaValue = document.getElementById("gpaValue");
const gpaNote = document.getElementById("gpaNote");
const gaugeArc = document.getElementById("gaugeArc");
const moodEl = document.getElementById("mood");
const confettiCanvas = document.getElementById("confetti");
const themeBtn = document.getElementById("themeBtn");
const gaugeEl = document.querySelector(".gauge");
const scrollBar = document.getElementById("scrollBar");
const toast = document.getElementById("toast");

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// ---------- Saved user (so a returning student skips the login) ----------
function getUser() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY)); }
  catch (e) { return null; }
}
function saveUser(user) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(user)); } catch (e) {}
}
function clearUser() {
  try { localStorage.removeItem(STORAGE_KEY); } catch (e) {}
}

// ---------- Small helpers ----------
let toastTimer;
function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(function () { toast.classList.remove("show"); }, 2800);
}

function initialsOf(name) {
  const parts = name.trim().split(/\s+/);
  const first = parts[0][0] || "";
  const last = parts.length > 1 ? parts[parts.length - 1][0] : "";
  return (first + last).toUpperCase();
}

// ---------- Page navigation (browser Back goes login -> splash) ----------
// Page 1 = splash, page 2 = login, page 3 = app
history.replaceState({ page: "splash" }, "");

function showSplash() {
  splashClicked = false;
  clearTimeout(appTimer);
  app.hidden = true;
  app.classList.remove("entered");
  loginScreen.hidden = true;
  loginScreen.classList.remove("show", "leaving");
  document.body.classList.add("locked");
  window.scrollTo(0, 0);
  splash.hidden = false;
  splash.classList.remove("slide-up");
}

let splashClicked = false;
let appTimer;

splash.addEventListener("click", function () {
  if (splashClicked) return;
  splashClicked = true;
  splash.classList.add("slide-up");

  const user = getUser();
  if (user) {
    history.pushState({ page: "app" }, "");
    showApp(user, 450);
  } else {
    history.pushState({ page: "login" }, "");
    showLogin();
  }
});

splash.addEventListener("transitionend", function (event) {
  if (event.target === splash && event.propertyName === "transform" && splash.classList.contains("slide-up")) {
    splash.hidden = true;
  }
});

window.addEventListener("popstate", function (event) {
  const page = event.state && event.state.page;
  if (page === "login") {
    // Coming back to the login page
    app.hidden = true;
    app.classList.remove("entered");
    document.body.classList.add("locked");
    splash.hidden = true;
    showLogin();
  } else if (page === "app") {
    const user = getUser();
    if (user) {
      splash.hidden = true;
      loginScreen.hidden = true;
      showApp(user, 0);
    } else {
      history.replaceState({ page: "login" }, "");
      splash.hidden = true;
      showLogin();
    }
  } else {
    showSplash();
  }
});

function showLogin() {
  loginScreen.classList.remove("leaving", "show");
  loginScreen.hidden = false;
  // Wait a frame so the entrance animation plays from the start
  requestAnimationFrame(function () {
    requestAnimationFrame(function () { loginScreen.classList.add("show"); });
  });
  setTimeout(function () { nameInput.focus({ preventScroll: true }); }, 1100);
}

// ---------- Login form ----------
function setError(input, errorEl, message) {
  errorEl.textContent = message;
  if (message) input.setAttribute("aria-invalid", "true");
  else input.removeAttribute("aria-invalid");
}

function validateName(value) {
  if (!value) return "Enter your name.";
  if (!/^[A-Za-z][A-Za-z .'-]{1,39}$/.test(value)) return "Use letters only, at least 2 characters.";
  return "";
}

function validateRoll(value) {
  if (!value) return "Enter your roll number.";
  if (!/^[A-Z0-9-]{3,20}$/.test(value)) return "Use 3 to 20 letters, numbers or hyphens.";
  return "";
}

nameInput.addEventListener("input", function () { setError(nameInput, nameError, ""); });
rollInput.addEventListener("input", function () {
  rollInput.value = rollInput.value.toUpperCase();
  setError(rollInput, rollError, "");
});

loginForm.addEventListener("submit", function (event) {
  event.preventDefault();

  const name = nameInput.value.trim().replace(/\s+/g, " ");
  const roll = rollInput.value.trim().toUpperCase();
  const nameMsg = validateName(name);
  const rollMsg = validateRoll(roll);

  setError(nameInput, nameError, nameMsg);
  setError(rollInput, rollError, rollMsg);

  if (nameMsg || rollMsg) {
    loginForm.classList.remove("shake");
    void loginForm.offsetWidth; // restart the animation
    loginForm.classList.add("shake");
    (nameMsg ? nameInput : rollInput).focus();
    return;
  }

  const user = { name: name, roll: roll };
  saveUser(user);

  // Short "signing in" moment, then fade the login out and bring the app in
  loginBtn.classList.add("loading");
  loginBtn.querySelector(".btn-text").textContent = "Signing in";
  setTimeout(function () {
    loginScreen.classList.add("leaving");
    history.replaceState({ page: "app" }, "");
    showApp(user, 250);
    setTimeout(function () {
      loginScreen.hidden = true;
      loginBtn.classList.remove("loading");
      loginBtn.querySelector(".btn-text").textContent = "Continue";
    }, 550);
  }, 900);
});

// ---------- 3. App ----------
function showApp(user, delay) {
  document.getElementById("userAvatar").textContent = initialsOf(user.name);
  document.getElementById("userNameShown").textContent = user.name;
  document.getElementById("userRollShown").textContent = user.roll;
  document.getElementById("greeting").textContent = "Hi, " + user.name.split(" ")[0] + ".";

  clearTimeout(appTimer);
  appTimer = setTimeout(function () {
    app.hidden = false;
    document.body.classList.remove("locked");
    window.scrollTo(0, 0);
    // Restart the entrance animations each time
    app.classList.remove("entered");
    void app.offsetWidth;
    app.classList.add("entered");
    setupReveal();
    showToast("Welcome, " + user.name.split(" ")[0] + "!");
  }, delay);
}

document.getElementById("logoutBtn").addEventListener("click", function () {
  clearUser();
  app.hidden = true;
  app.classList.remove("entered");
  document.body.classList.add("locked");
  document.querySelectorAll(".reveal").forEach(function (el) { el.classList.remove("in"); });
  loginForm.reset();
  setError(nameInput, nameError, "");
  setError(rollInput, rollError, "");
  resetRows();
  history.replaceState({ page: "login" }, "");
  showLogin();
  showToast("You are logged out.");
});

// ---------- Scroll reveal ----------
let revealObserver;
function setupReveal() {
  const items = document.querySelectorAll(".reveal");
  if (!("IntersectionObserver" in window)) {
    items.forEach(function (el) { el.classList.add("in"); });
    return;
  }
  if (revealObserver) revealObserver.disconnect();
  revealObserver = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) {
        entry.target.classList.add("in");
        revealObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.15 });
  items.forEach(function (el) { revealObserver.observe(el); });
}

// ---------- Button ripple ----------
document.addEventListener("click", function (event) {
  const btn = event.target.closest(".btn");
  if (!btn || reduceMotion) return;
  const rect = btn.getBoundingClientRect();
  const dot = document.createElement("span");
  dot.className = "ripple";
  dot.style.left = (event.clientX - rect.left) + "px";
  dot.style.top = (event.clientY - rect.top) + "px";
  btn.appendChild(dot);
  setTimeout(function () { dot.remove(); }, 650);
});

// ---------- Subject rows ----------
function addRow(focusIt, index) {
  const row = document.createElement("div");
  row.className = "row";
  row.style.setProperty("--n", index || 0);
  row.innerHTML = `
    <input type="text" class="subject-name" placeholder="Subject name" aria-label="Subject name">
    <select class="credits" aria-label="Credits">
      <option>1</option>
      <option>2</option>
      <option selected>3</option>
      <option>4</option>
    </select>
    <button type="button" class="btn-remove" aria-label="Remove subject">✕</button>
    <input type="hidden" class="grade" value="">
    <div class="pills" role="group" aria-label="Choose grade">
      ${Object.keys(GRADE_POINTS).map(g => `<button type="button" class="pill" data-grade="${g}" style="--pc:${GRADE_COLORS[g]}" aria-pressed="false">${g}</button>`).join("")}
    </div>
  `;
  rowsBox.appendChild(row);
  if (focusIt) row.querySelector(".subject-name").focus({ preventScroll: false });
}

function resetRows() {
  rowsBox.innerHTML = "";
  for (let i = 0; i < 4; i++) addRow(false, i);
  calculate();
}

// ---------- GPA calculation (same formula as your Python code) ----------
let shownGpa = 0;
let gpaFrame = 0;

function showGpa(target) {
  cancelAnimationFrame(gpaFrame);
  gpaValue.classList.remove("pop");
  void gpaValue.offsetWidth;
  gpaValue.classList.add("pop");

  if (reduceMotion) {
    shownGpa = target;
    gpaValue.textContent = target.toFixed(2);
    return;
  }
  const from = shownGpa;
  const start = performance.now();
  const duration = 650;

  function step(now) {
    const t = Math.min((now - start) / duration, 1);
    const eased = 1 - Math.pow(1 - t, 3);
    shownGpa = from + (target - from) * eased;
    gpaValue.textContent = shownGpa.toFixed(2);
    if (t < 1) gpaFrame = requestAnimationFrame(step);
  }
  gpaFrame = requestAnimationFrame(step);
}

const ARC_LENGTH = 326.73;
let wasHigh = false;

function setGauge(gpa) {
  gaugeArc.style.strokeDashoffset = ARC_LENGTH * (1 - Math.min(gpa, 10) / 10);
}

function moodFor(gpa) {
  if (gpa >= 9) return "🤩";
  if (gpa >= 8) return "😎";
  if (gpa >= 7) return "😊";
  if (gpa >= 6) return "🙂";
  if (gpa >= 5) return "😅";
  return "😬";
}

// ---------- Confetti (when GPA reaches 9 or more) ----------
function launchConfetti() {
  if (reduceMotion) return;
  const ctx = confettiCanvas.getContext("2d");
  confettiCanvas.width = window.innerWidth;
  confettiCanvas.height = window.innerHeight;
  const colors = ["#facc15", "#1e3a8a", "#22c55e", "#ef4444", "#38bdf8", "#f97316"];
  const pieces = [];
  for (let i = 0; i < 140; i++) {
    pieces.push({
      x: confettiCanvas.width / 2,
      y: confettiCanvas.height * 0.35,
      vx: (Math.random() - 0.5) * 16,
      vy: Math.random() * -14 - 4,
      size: 6 + Math.random() * 6,
      rot: Math.random() * Math.PI,
      vr: (Math.random() - 0.5) * 0.4,
      color: colors[i % colors.length]
    });
  }
  const start = performance.now();
  function frame(now) {
    const age = now - start;
    ctx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
    pieces.forEach(function (p) {
      p.vy += 0.35;
      p.x += p.vx;
      p.y += p.vy;
      p.rot += p.vr;
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - age / 2600);
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
      ctx.restore();
    });
    if (age < 2600) requestAnimationFrame(frame);
    else ctx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
  }
  requestAnimationFrame(frame);
}

// ---------- Dark mode ----------
function applyTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);
  themeBtn.textContent = theme === "dark" ? "☀️" : "🌙";
  themeBtn.setAttribute("aria-label", theme === "dark" ? "Switch to light mode" : "Switch to dark mode");
}
themeBtn.addEventListener("click", function () {
  const next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
  try { localStorage.setItem(THEME_KEY, next); } catch (e) {}

  // New browsers: the new theme spreads out like a circle from the button
  if (!document.startViewTransition || reduceMotion) {
    applyTheme(next);
    return;
  }
  const box = themeBtn.getBoundingClientRect();
  const x = box.left + box.width / 2;
  const y = box.top + box.height / 2;
  const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
  document.documentElement.classList.add("vt");
  const transition = document.startViewTransition(function () { applyTheme(next); });
  transition.ready.then(function () {
    document.documentElement.animate(
      { clipPath: ["circle(0px at " + x + "px " + y + "px)", "circle(" + radius + "px at " + x + "px " + y + "px)"] },
      { duration: 650, easing: "ease-in-out", pseudoElement: "::view-transition-new(root)" }
    );
  });
  transition.finished.then(function () { document.documentElement.classList.remove("vt"); });
});
(function initTheme() {
  let saved = null;
  try { saved = localStorage.getItem(THEME_KEY); } catch (e) {}
  applyTheme(saved === "dark" ? "dark" : "light");
})();

function remarkFor(gpa) {
  if (gpa >= 9) return "Outstanding work!";
  if (gpa >= 8) return "Excellent. Keep it up.";
  if (gpa >= 7) return "Very good.";
  if (gpa >= 6) return "Good. There is room to climb.";
  if (gpa >= 5) return "Passing. A few better grades will lift this.";
  return "Low for now. Check your grades again.";
}

function calculate() {
  let points = 0;
  let credits = 0;
  let count = 0;

  rowsBox.querySelectorAll(".row").forEach(function (row) {
    const grade = row.querySelector(".grade").value;
    const c = Number(row.querySelector(".credits").value);
    if (grade === "") return;          // skip subjects without a grade
    points += c * GRADE_POINTS[grade];
    credits += c;
    count++;
  });

  if (credits === 0) {
    cancelAnimationFrame(gpaFrame);
    shownGpa = 0;
    gpaValue.textContent = "–";
    setGauge(0);
    moodEl.textContent = "🎯";
    wasHigh = false;
    gaugeEl.classList.add("idle");
    gaugeEl.classList.remove("high");
    gpaNote.textContent = "Pick a grade for at least one subject.";
  } else {
    const gpa = points / credits;
    showGpa(gpa);
    setGauge(gpa);
    const mood = moodFor(gpa);
    if (moodEl.textContent !== mood) {
      moodEl.textContent = mood;
      moodEl.classList.remove("bounce");
      void moodEl.offsetWidth;
      moodEl.classList.add("bounce");
    }
    if (gpa >= 9 && !wasHigh) launchConfetti();
    wasHigh = gpa >= 9;
    gaugeEl.classList.remove("idle");
    gaugeEl.classList.toggle("high", gpa >= 9);
    gpaNote.textContent = remarkFor(gpa);
  }
  setStat(document.getElementById("countValue"), count);
  setStat(document.getElementById("creditValue"), credits);
}

// ---------- Events ----------
document.getElementById("addRow").addEventListener("click", function () {
  addRow(true);
  calculate();
});

document.getElementById("resetAll").addEventListener("click", function () {
  resetRows();
  showToast("All subjects cleared.");
});

rowsBox.addEventListener("input", calculate);

rowsBox.addEventListener("click", function (event) {
  const pill = event.target.closest(".pill");
  if (pill) {
    const row = pill.closest(".row");
    const hidden = row.querySelector(".grade");
    const wasActive = pill.classList.contains("active");
    row.querySelectorAll(".pill").forEach(function (p) {
      p.classList.remove("active");
      p.setAttribute("aria-pressed", "false");
    });
    if (wasActive) {
      hidden.value = "";
      row.style.removeProperty("--gc");
    } else {
      pill.classList.add("active");
      pill.setAttribute("aria-pressed", "true");
      hidden.value = pill.dataset.grade;
      row.style.setProperty("--gc", GRADE_COLORS[hidden.value]);
      const box = pill.getBoundingClientRect();
      sparkle(box.left + box.width / 2, box.top + box.height / 2, GRADE_COLORS[hidden.value]);
    }
    hidden.dispatchEvent(new Event("input", { bubbles: true }));
    return;
  }
  const removeBtn = event.target.closest(".btn-remove");
  if (!removeBtn) return;
  const row = removeBtn.closest(".row");
  row.classList.add("removing");
  setTimeout(function () {
    row.remove();
    if (rowsBox.children.length === 0) addRow(false);
    calculate();
  }, reduceMotion ? 0 : 250);
});

// ---------- Extra animation helpers ----------
// Little burst of dots when a grade is chosen
function sparkle(x, y, color) {
  if (reduceMotion) return;
  for (let i = 0; i < 8; i++) {
    const dot = document.createElement("span");
    dot.className = "spark";
    dot.style.left = x + "px";
    dot.style.top = y + "px";
    dot.style.background = color;
    document.body.appendChild(dot);
    const angle = (Math.PI * 2 * i) / 8;
    const dist = 28 + Math.random() * 16;
    const move = "translate(calc(-50% + " + Math.cos(angle) * dist + "px), calc(-50% + " + Math.sin(angle) * dist + "px)) scale(0)";
    const anim = dot.animate(
      [{ transform: "translate(-50%, -50%) scale(1)", opacity: 1 }, { transform: move, opacity: 0 }],
      { duration: 550, easing: "ease-out" }
    );
    anim.onfinish = function () { dot.remove(); };
  }
}

// Numbers pop when they change
function setStat(el, value) {
  if (el.textContent === String(value)) return;
  el.textContent = value;
  el.classList.remove("bump");
  void el.offsetWidth;
  el.classList.add("bump");
}

// Glow that follows the mouse inside the panels
document.addEventListener("pointermove", function (event) {
  const panel = event.target.closest && event.target.closest(".subjects-panel, .result-panel");
  if (!panel) return;
  const box = panel.getBoundingClientRect();
  panel.style.setProperty("--mx", (event.clientX - box.left) + "px");
  panel.style.setProperty("--my", (event.clientY - box.top) + "px");
});

// Progress line at the top while scrolling
window.addEventListener("scroll", function () {
  const max = document.documentElement.scrollHeight - window.innerHeight;
  scrollBar.style.transform = "scaleX(" + (max > 0 ? Math.min(window.scrollY / max, 1) : 0) + ")";
}, { passive: true });

// Split the headline into words so they can fly in one by one
(function splitHeadline() {
  const title = document.getElementById("heroTitle");
  const text = title.textContent.trim();
  title.setAttribute("aria-label", text);
  title.textContent = "";
  text.split(" ").forEach(function (word, i, all) {
    const span = document.createElement("span");
    span.className = "w";
    span.style.setProperty("--i", i);
    span.setAttribute("aria-hidden", "true");
    span.textContent = word;
    title.appendChild(span);
    if (i < all.length - 1) title.appendChild(document.createTextNode(" "));
  });
})();

// ---------- Start ----------
resetRows();
