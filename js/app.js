/* =========================================================
   EMARSTECH BOOKORA — APPOINTMENT BOOKING (main app)
   ========================================================= */

/* 1. DATA */
const SERVICE_SUGGESTIONS = [
  { id: "consult", emoji: "💬", name: "General Consultation", desc: "Talk to an advisor about anything",price: "free" },
  { id: "tech", emoji: "🛠️", name: "Tech Support", desc: "Laptop, phone, software, network help",price: "free" },
  { id: "tutorial", emoji: "📚", name: "Private Tutorial", desc: "One-on-one tutoring",price: "free" },
  { id: "design", emoji: "🎨", name: "Design Review", desc: "Feedback on your design project",price: "free" },
  { id: "interview", emoji: "🎯", name: "Mock Interview", desc: "Practice interview with feedback" ,price: "free" },
  { id: "repair", emoji: "🔧", name: "Device Repair", desc: "Diagnosis and repair",price: "free" }
];

const KEYS = {
  bookings: "sBookora_bookings",
  emailCfg: "Bookora_emailCfg",
  theme: "Bookora_theme"
};

/* 2. STATE */
const state = {
  step: 1,
  serviceName: "", serviceDesc: "", priceNote: "",
  date: null, time: null, duration: "", mode: "", timeNote: "",
  name: "", email: "", phone: "", organization: "", notes: "",
  lastBooking: null
};

/* 3. HELPERS */
const $ = (s) => document.querySelector(s);
const $$ = (s) => document.querySelectorAll(s);

function showView(name) {
  $$(".view").forEach((v) => v.classList.remove("active"));
  const el = document.getElementById("view-" + name);
  if (el) el.classList.add("active");
  $$(".nav-links button[data-nav]").forEach((b) => {
    b.classList.toggle("active", b.dataset.nav === name);
  });
  window.scrollTo({ top: 0, behavior: "smooth" });
  if (name === "bookings") renderBookings();
}

function isValidEmail(email) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email); }
function todayStr() { return new Date().toISOString().split("T")[0]; }
function formatDate(iso) {
  if (!iso) return "—";
  const d = new Date(iso + "T00:00:00");
  return d.toLocaleDateString(undefined, { weekday: "long", year: "numeric", month: "long", day: "numeric" });
}
function formatTime24to12(t) {
  if (!t) return "—";
  const [h, m] = t.split(":").map(Number);
  const suffix = h >= 12 ? "PM" : "AM";
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${String(hour12).padStart(2, "0")}:${String(m).padStart(2, "0")} ${suffix}`;
}
function makeRef() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let r = "BK-";
  for (let i = 0; i < 6; i++) r += chars[Math.floor(Math.random() * chars.length)];
  return r;
}

/* 4. HOME — SERVICE CARDS */
function renderServices() {
  const grid = $("#serviceGrid");
  grid.innerHTML = SERVICE_SUGGESTIONS.map((s, i) => `
    <div class="service-card" style="animation-delay:${i * 60}ms">
      <span class="icon">${s.emoji}</span>
      <h4>${s.name}</h4>
      <p>${s.desc}</p>
      <div class="service-meta">
        <span>💡 Suggestion</span>
        <span class="price">${s.price}</span>
      </div>
    </div>
  `).join("");

  $("#footerServices").innerHTML = SERVICE_SUGGESTIONS.map((s) =>
    `<li><a onclick="quickBook('${s.name}')">${s.emoji} ${s.name}</a></li>`
  ).join("");

  const datalist = $("#serviceSuggestions");
  if (datalist) {
    datalist.innerHTML = SERVICE_SUGGESTIONS.map((s) => `<option value="${s.name}">`).join("");
  }
}

function quickBook(serviceName) {
  state.serviceName = serviceName;
  resetBookingForm(false);
  showView("book");
  $("#serviceInput").value = serviceName;
  goStep(2);
}

/* 5. BOOKING FLOW */
function resetBookingForm(resetService = true) {
  state.step = 1;
  if (resetService) { state.serviceName = ""; state.serviceDesc = ""; state.priceNote = ""; }
  state.date = null; state.time = null;
  state.duration = ""; state.mode = ""; state.timeNote = "";
  state.name = ""; state.email = ""; state.phone = ""; state.organization = ""; state.notes = "";

  $("#serviceInput").value = "";
  $("#serviceDesc").value = "";
  $("#priceNote").value = "";
  $("#bookDate").value = "";
  $("#bookTime").value = "";
  $("#duration").value = "";
  $("#mode").value = "";
  $("#timeNote").value = "";
  $("#fullName").value = "";
  $("#email").value = "";
  $("#phone").value = "";
  $("#organization").value = "";
  $("#notes").value = "";
  $("#bookDate").min = todayStr();
  $("#conflictWarning").style.display = "none";

  $$(".field .err").forEach((e) => e.classList.remove("show"));
  $$(".field input, .field textarea").forEach((e) => e.classList.remove("invalid"));

  ["dot1","dot2","dot3","dot4"].forEach((id, i) => {
    const el = document.getElementById(id);
    el.classList.remove("active", "done");
    if (i + 1 === state.step) el.classList.add("active");
  });
  $$(".step-pane").forEach((p, i) => {
    p.classList.toggle("active", i + 1 === state.step);
  });
}

function startNewBooking() {
  resetBookingForm(true);
  showView("book");
}

function renderServiceChips() {
  const chipsBox = $("#serviceChips");
  if (!chipsBox) return;
  chipsBox.innerHTML = SERVICE_SUGGESTIONS.map((s) =>
    `<button class="chip" onclick="fillService('${s.name}','${s.desc}','${s.price}')">
      <span class="chip-emoji">${s.emoji}</span>${s.name}
    </button>`
  ).join("");
}

function fillService(name, desc, price) {
  $("#serviceInput").value = name;
  $("#serviceDesc").value = desc;
  $("#priceNote").value = price;
}

function goStep(n) {
  if (n > state.step) {
    if (state.step === 1 && !validateStep1()) return;
    if (state.step === 2 && !validateStep2()) return;
    if (state.step === 3 && !validateStep3()) return;
  }
  state.step = n;
  ["dot1","dot2","dot3","dot4"].forEach((id, i) => {
    const el = document.getElementById(id);
    el.classList.remove("active", "done");
    if (i + 1 < n) el.classList.add("done");
    else if (i + 1 === n) el.classList.add("active");
  });
  $$(".step-pane").forEach((p, i) => {
    p.classList.toggle("active", i + 1 === n);
  });
  if (n === 1) renderServiceChips();
  if (n === 2) { $("#bookDate").min = todayStr(); checkConflict(); }
  if (n === 4) renderSummary();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

/* STEP 1 */
function validateStep1() {
  const name = $("#serviceInput").value.trim();
  const errService = $("#errService");
  errService.classList.remove("show");
  $("#serviceInput").classList.remove("invalid");
  if (name.length < 2) {
    errService.classList.add("show");
    $("#serviceInput").classList.add("invalid");
    return false;
  }
  state.serviceName = name;
  state.serviceDesc = $("#serviceDesc").value.trim();
  state.priceNote = $("#priceNote").value.trim();
  return true;
}

/* STEP 2 */
function validateStep2() {
  let ok = true;
  const date = $("#bookDate").value;
  const time = $("#bookTime").value;
  const errDate = $("#errDate");
  const errTime = $("#errTime");
  errDate.classList.remove("show");
  errTime.classList.remove("show");
  $("#bookDate").classList.remove("invalid");
  $("#bookTime").classList.remove("invalid");

  if (!date) {
    errDate.textContent = "Please choose a date.";
    errDate.classList.add("show");
    $("#bookDate").classList.add("invalid");
    ok = false;
  } else {
    const d = new Date(date + "T00:00:00");
    const today = new Date(todayStr() + "T00:00:00");
    if (d < today) {
      errDate.textContent = "That date is in the past. Please pick today or later.";
      errDate.classList.add("show");
      $("#bookDate").classList.add("invalid");
      ok = false;
    }
  }

  if (!time) {
    errTime.textContent = "Please choose a time.";
    errTime.classList.add("show");
    $("#bookTime").classList.add("invalid");
    ok = false;
  } else {
    const [h, m] = time.split(":").map(Number);
    if (h < 8 || h > 20 || (h === 20 && m > 0)) {
      errTime.textContent = "Please choose a time between 8:00 AM and 8:00 PM.";
      errTime.classList.add("show");
      $("#bookTime").classList.add("invalid");
      ok = false;
    }
  }

  if (ok && hasConflict(date, time)) {
    const warn = $("#conflictWarning");
    warn.style.display = "block";
    warn.innerHTML = `⚠️ Another booking already exists at ${formatTime24to12(time)} on ${formatDate(date)}. You can still request this time — we'll contact you if it can't be accommodated.`;
  } else {
    $("#conflictWarning").style.display = "none";
  }

  if (ok) {
    state.date = date;
    state.time = time;
    state.duration = $("#duration").value.trim();
    state.mode = $("#mode").value.trim();
    state.timeNote = $("#timeNote").value.trim();
  }
  return ok;
}

function hasConflict(date, time) {
  const bookings = loadBookings();
  return bookings.some((b) => b.status !== "cancelled" && b.date === date && b.time === time);
}

function checkConflict() {
  const date = $("#bookDate").value;
  const time = $("#bookTime").value;
  const warn = $("#conflictWarning");
  if (date && time && hasConflict(date, time)) {
    warn.style.display = "block";
    warn.innerHTML = `⚠️ Another booking already exists at ${formatTime24to12(time)} on ${formatDate(date)}. You can still request this time — we'll contact you if it can't be accommodated.`;
  } else {
    warn.style.display = "none";
  }
}

document.addEventListener("change", (e) => {
  if (e.target.id === "bookDate" || e.target.id === "bookTime") checkConflict();
});

/* STEP 3 */
function validateStep3() {
  let ok = true;
  const name = $("#fullName").value.trim();
  const email = $("#email").value.trim();
  const phone = $("#phone").value.trim();
  const errName = $("#errName");
  const errEmail = $("#errEmail");
  const errPhone = $("#errPhone");
  errName.classList.remove("show");
  errEmail.classList.remove("show");
  errPhone.classList.remove("show");
  ["#fullName","#email","#phone"].forEach((s) => $(s).classList.remove("invalid"));

  if (name.length < 2) { errName.classList.add("show"); $("#fullName").classList.add("invalid"); ok = false; }
  if (!isValidEmail(email)) { errEmail.classList.add("show"); $("#email").classList.add("invalid"); ok = false; }
  if (phone.length < 7) { errPhone.classList.add("show"); $("#phone").classList.add("invalid"); ok = false; }

  if (ok) {
    state.name = name;
    state.email = email;
    state.phone = phone;
    state.organization = $("#organization").value.trim();
    state.notes = $("#notes").value.trim();
  }
  return ok;
}

/* STEP 4 summary */
function renderSummary() {
  const conflictMsg = hasConflict(state.date, state.time)
    ? `<div class="summary-row"><span>⚠️ Note</span><span style="color:var(--danger)">Time conflict — we'll confirm by email</span></div>`
    : "";

  $("#bookingSummary").innerHTML = `
    <div class="summary-row"><span>Service</span><span>${state.serviceName}</span></div>
    ${state.serviceDesc ? `<div class="summary-row"><span>Description</span><span>${state.serviceDesc}</span></div>` : ""}
    ${state.priceNote ? `<div class="summary-row"><span>Budget / Price</span><span>${state.priceNote}</span></div>` : ""}
    <div class="summary-row"><span>Date</span><span>${formatDate(state.date)}</span></div>
    <div class="summary-row"><span>Time</span><span>${formatTime24to12(state.time)}</span></div>
    ${state.duration ? `<div class="summary-row"><span>Duration</span><span>${state.duration}</span></div>` : ""}
    ${state.mode ? `<div class="summary-row"><span>Meeting Mode</span><span>${state.mode}</span></div>` : ""}
    ${state.timeNote ? `<div class="summary-row"><span>Time flexibility</span><span>${state.timeNote}</span></div>` : ""}
    <div class="summary-row"><span>Name</span><span>${state.name}</span></div>
    <div class="summary-row"><span>Email</span><span>${state.email}</span></div>
    <div class="summary-row"><span>Phone</span><span>${state.phone}</span></div>
    ${state.organization ? `<div class="summary-row"><span>Organisation</span><span>${state.organization}</span></div>` : ""}
    ${state.notes ? `<div class="summary-row"><span>Notes</span><span>${state.notes}</span></div>` : ""}
    ${conflictMsg}
  `;
}

/* 6. SUBMIT BOOKING */
async function submitBooking() {
  const booking = {
    id: Date.now(),
    ref: makeRef(),
    serviceName: state.serviceName,
    serviceDesc: state.serviceDesc,
    priceNote: state.priceNote,
    date: state.date,
    time: state.time,
    duration: state.duration,
    mode: state.mode,
    timeNote: state.timeNote,
    name: state.name,
    email: state.email,
    phone: state.phone,
    organization: state.organization,
    notes: state.notes,
    status: "upcoming",
    createdAt: new Date().toISOString()
  };

  const all = loadBookings();
  all.unshift(booking);
  localStorage.setItem(KEYS.bookings, JSON.stringify(all));
  state.lastBooking = booking;

  renderConfirmation(booking);
  sendConfirmationEmail(booking);
}

function renderConfirmation(b) {
  $("#ticketBox").innerHTML = `
    <div class="ticket-row"><span>Booking Reference</span><span class="ref-code">${b.ref}</span></div>
    <div class="ticket-row"><span>Service</span><span>${b.serviceName}</span></div>
    ${b.serviceDesc ? `<div class="ticket-row"><span>Description</span><span>${b.serviceDesc}</span></div>` : ""}
    <div class="ticket-row"><span>Date</span><span>${formatDate(b.date)}</span></div>
    <div class="ticket-row"><span>Time</span><span>${formatTime24to12(b.time)}</span></div>
    ${b.duration ? `<div class="ticket-row"><span>Duration</span><span>${b.duration}</span></div>` : ""}
    ${b.mode ? `<div class="ticket-row"><span>Mode</span><span>${b.mode}</span></div>` : ""}
    <div class="ticket-row"><span>Name</span><span>${b.name}</span></div>
    <div class="ticket-row"><span>Email</span><span>${b.email}</span></div>
    <div class="ticket-row"><span>Phone</span><span>${b.phone}</span></div>
    ${b.organization ? `<div class="ticket-row"><span>Organisation</span><span>${b.organization}</span></div>` : ""}
    ${b.priceNote ? `<div class="ticket-row"><span>Price / Budget</span><span>${b.priceNote}</span></div>` : ""}
    ${b.timeNote ? `<div class="ticket-row"><span>Time flexibility</span><span>${b.timeNote}</span></div>` : ""}
    ${b.notes ? `<div class="ticket-row"><span>Notes</span><span>${b.notes}</span></div>` : ""}
  `;

  const statusBox = $("#emailStatus");
  statusBox.style.display = "none";
  statusBox.className = "email-status";
  showView("confirm");
}

/* 7. EMAIL CONFIRMATION — sends to BOTH customer AND admin */
function loadEmailConfig() {
  try { return JSON.parse(localStorage.getItem(KEYS.emailCfg) || "null"); }
  catch (_) { return null; }
}

function hasEmailConfig() {
  const cfg = loadEmailConfig();
  return cfg && cfg.serviceId && cfg.templateId && cfg.publicKey;
}

function showEmailStatus(type, message) {
  const box = $("#emailStatus");
  box.style.display = "flex";
  box.className = "email-status " + type;
  box.textContent = message;
}

async function sendConfirmationEmail(b) {
  showEmailStatus("warn", "📤 Sending confirmation email…");

  if (!hasEmailConfig()) {
    showEmailStatus("warn", "📧 Email not sent — EmailJS is not configured. Ask the admin to set it up.");
    return;
  }

  const cfg = loadEmailConfig();

  if (typeof emailjs === "undefined") {
    try { await loadEmailJS(); }
    catch (e) {
      showEmailStatus("err", "❌ Could not load EmailJS library. Check your internet connection.");
      return;
    }
  }

  const baseParams = {
    booking_ref: b.ref,
    service: b.serviceName,
    service_desc: b.serviceDesc || "—",
    price: b.priceNote || "—",
    date: formatDate(b.date),
    time: formatTime24to12(b.time),
    duration: b.duration || "—",
    mode: b.mode || "—",
    time_note: b.timeNote || "—",
    phone: b.phone,
    organization: b.organization || "—",
    notes: b.notes || "—",
    status: "Confirmed",
    booking_id: String(b.id),
    created_at: new Date(b.createdAt).toLocaleString(),
    reply_to: "emarstechdigitalsolutions@gmail.com"
  };

  const customerParams = {
    ...baseParams,
    to_email: b.email,
    to_name: b.name,
    email_type: "customer"
  };

  const adminEmail = cfg.adminEmail || "emarstechdigitalsolutions@gmail.com";
  const adminParams = {
    ...baseParams,
    to_email: adminEmail,
    to_name: " Bookora Admin",
    customer_name: b.name,
    customer_email: b.email,
    email_type: "admin"
  };

  emailjs.init(cfg.publicKey);

  const results = await Promise.allSettled([
    emailjs.send(cfg.serviceId, cfg.templateId, customerParams),
    emailjs.send(cfg.serviceId, cfg.templateId, adminParams)
  ]);

  const customerOK = results[0].status === "fulfilled";
  const adminOK = results[1].status === "fulfilled";

  if (customerOK && adminOK) {
    showEmailStatus("ok", `✅ Confirmation sent to ${b.email} + admin copy sent`);
  } else if (customerOK && !adminOK) {
    showEmailStatus("ok", `✅ Confirmation sent to ${b.email} (admin copy failed)`);
    console.warn("Admin email failed:", results[1].reason);
  } else if (!customerOK && adminOK) {
    showEmailStatus("warn", `⚠️ Admin notified, but customer email failed. Check the email address.`);
    console.error("Customer email failed:", results[0].reason);
  } else {
    showEmailStatus("err", "❌ Both emails failed. Check your internet connection or EmailJS settings.");
    console.error("Both emails failed:", results);
  }
}

function loadEmailJS() {
  return new Promise((resolve, reject) => {
    if (typeof emailjs !== "undefined") return resolve();
    const script = document.createElement("script");
    script.src = "https://cdn.jsdelivr.net/npm/@emailjs/browser@4/dist/email.min.js";
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Failed to load EmailJS"));
    document.head.appendChild(script);
  });
}

/* 8. MY BOOKINGS */
function loadBookings() {
  try {
    const raw = localStorage.getItem(KEYS.bookings);
    if (!raw) return [];
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? arr : [];
  } catch (_) { return []; }
}

function saveBookings(list) {
  localStorage.setItem(KEYS.bookings, JSON.stringify(list));
}

function renderBookings() {
  const list = $("#bookingsList");
  const bookings = loadBookings();
  const now = new Date();
  bookings.forEach((b) => {
    if (b.status === "cancelled") return;
    const fullDt = new Date(b.date + "T" + b.time + ":00");
    b.status = fullDt < now ? "done" : "upcoming";
  });
  saveBookings(bookings);

  if (bookings.length === 0) {
    list.innerHTML = `<div class="empty"><span class="emoji">📭</span>No bookings yet. Click <b>Book Appointment</b> to schedule your first one!</div>`;
    return;
  }

  list.innerHTML = bookings.map((b) => {
    const label = b.status === "upcoming" ? "Upcoming" : b.status === "done" ? "Done" : "Cancelled";
    return `
      <div class="booking-item" style="border-left-color:${b.status === "cancelled" ? "var(--danger)" : b.status === "done" ? "var(--success)" : "var(--primary)"}">
        <div class="bi-main">
          <h4>${b.serviceName}</h4>
          <small>📅 ${formatDate(b.date)} • 🕒 ${formatTime24to12(b.time)}${b.duration ? " • ⏱ " + b.duration : ""}</small>
          <small>👤 ${b.name} • 📧 ${b.email} • 📱 ${b.phone}</small>
          <small>🔖 Ref: <b style="font-family:monospace;color:var(--primary)">${b.ref}</b></small>
        </div>
        <div class="bi-right">
          <span class="status-badge ${b.status}">${label}</span>
          ${b.status === "upcoming" ? `<button class="btn btn-danger" style="padding:7px 13px;font-size:.78rem" onclick="askCancel(${b.id})">Cancel</button>` : ""}
        </div>
      </div>
    `;
  }).join("");
}

function askCancel(id) {
  $("#modalTitle").textContent = "Cancel this booking?";
  $("#modalText").textContent = "The time will be freed up for others. This cannot be undone.";
  $("#modalYes").onclick = () => { closeModal(); cancelBooking(id); };
  $("#confirmOverlay").classList.add("open");
}

function closeModal() { $("#confirmOverlay").classList.remove("open"); }

function cancelBooking(id) {
  const list = loadBookings();
  const item = list.find((b) => b.id === id);
  if (item) item.status = "cancelled";
  saveBookings(list);
  renderBookings();
}

/* 9. THEME */
const themeBtn = $("#themeBtn");

function applyTheme(dark) {
  document.body.classList.toggle("dark", dark);
  themeBtn.textContent = dark ? "☀️" : "🌙";
}

const savedTheme = localStorage.getItem(KEYS.theme);
const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
applyTheme(savedTheme ? savedTheme === "dark" : prefersDark);

themeBtn.addEventListener("click", () => {
  const dark = !document.body.classList.contains("dark");
  applyTheme(dark);
  localStorage.setItem(KEYS.theme, dark ? "dark" : "light");
});

/* 10. INIT */
function init() {
  renderServices();
  renderServiceChips();
  resetBookingForm(true);
  $("#footerYear").textContent = new Date().getFullYear();
  $("#bookDate").min = todayStr();
}
init();
