/* =========================================================
   EMARSTECH BOOKORA — ADMIN PANEL
   ========================================================= */



/* 2. KEYS */
const KEYS = {
  emailCfg: "emarsBookora_emailCfg",
  bookings: "emarsBookora_bookings",
  adminSession: "emarsBookora_adminSession"
};

/* 3. HELPERS */
const $ = (s) => document.querySelector(s);
const $$ = (s) => document.querySelectorAll(s);

function showView(id) {
  $$(".view").forEach((v) => v.classList.remove("active"));
  const el = document.getElementById(id);
  if (el) el.classList.add("active");
}

/* 4. LOGIN / LOGOUT */
function tryLogin() {
  const input = $("#adminPassword");
  const err = $("#loginErr");
  const value = input.value;
  err.classList.remove("show");
  if (value === ADMIN_PASSWORD) {
    sessionStorage.setItem(KEYS.adminSession, "1");
    input.value = "";
    enterAdmin();
  } else {
    err.classList.add("show");
    input.classList.add("invalid");
    const box = document.querySelector(".admin-login");
    box.classList.remove("shake");
    void box.offsetWidth;
    box.classList.add("shake");
    setTimeout(() => input.classList.remove("invalid"), 900);
  }
}

const ADMIN_PASSWORD = "bookora-admin-2026";

function enterAdmin() {
  showView("adminView");
  populateSettings();
  renderAdminStats();
  renderAdminBookings();
}

function lockAdmin() {
  sessionStorage.removeItem(KEYS.adminSession);
  showView("loginView");
  $("#adminPassword").value = "";
}

/* 5. EMAIL SETTINGS */
function loadEmailConfig() {
  try { return JSON.parse(localStorage.getItem(KEYS.emailCfg) || "null"); }
  catch (_) { return null; }
}

function hasEmailConfig() {
  const cfg = loadEmailConfig();
  return cfg && cfg.serviceId && cfg.templateId && cfg.publicKey;
}

function populateSettings() {
  const cfg = loadEmailConfig();
  if (!cfg) return;
  $("#serviceId").value = cfg.serviceId || "";
  $("#templateId").value = cfg.templateId || "";
  $("#publicKey").value = cfg.publicKey || "";
  $("#adminEmail").value = cfg.adminEmail || "bookings@emarstech.com";
}

function saveEmailSettings() {
  const cfg = {
    serviceId: $("#serviceId").value.trim(),
    templateId: $("#templateId").value.trim(),
    publicKey: $("#publicKey").value.trim(),
    adminEmail: $("#adminEmail").value.trim()
  };
  localStorage.setItem(KEYS.emailCfg, JSON.stringify(cfg));
  const msg = $("#settingsMsg");
  if (cfg.serviceId && cfg.templateId && cfg.publicKey && cfg.adminEmail) {
    msg.textContent = "✅ Settings saved. Every booking will now email BOTH the customer AND the admin.";
    msg.style.color = "var(--success)";
  } else {
    msg.textContent = "⚠️ Please fill in all four fields.";
    msg.style.color = "#b45309";
  }
}

/* 6. TEST EMAIL */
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

async function testEmail() {
  const msg = $("#settingsMsg");
  if (!hasEmailConfig()) {
    msg.textContent = "⚠️ Save your EmailJS settings first.";
    msg.style.color = "#b45309";
    return;
  }
  msg.textContent = "📤 Sending test emails…";
  msg.style.color = "var(--muted)";

  try {
    if (typeof emailjs === "undefined") await loadEmailJS();
    const cfg = loadEmailConfig();
    emailjs.init(cfg.publicKey);
    const testEmailAddr = prompt("Send TEST customer email to:", "test@example.com") || "test@example.com";

    const baseParams = {
      booking_ref: "TEST-000",
      service: "Tech Support",
      service_desc: "This is a test booking description",
      price: "₦3,000",
      date: new Date().toLocaleDateString(undefined, { weekday: "long", year: "numeric", month: "long", day: "numeric" }),
      time: "10:30 AM",
      duration: "45 minutes",
      mode: "Online (Zoom)",
      time_note: "Any time after 2pm works too",
      phone: "+234 800 000 0000",
      organization: "EmarsTech",
      notes: "This is a test email from EmarsTech Bookora.",
      status: "Confirmed",
      booking_id: String(Date.now()),
      created_at: new Date().toLocaleString(),
      reply_to: "bookings@emarstech.com"
    };

    const customerParams = {
      ...baseParams,
      to_email: testEmailAddr,
      to_name: "Test User",
      email_type: "customer"
    };
    const adminParams = {
      ...baseParams,
      to_email: cfg.adminEmail || "bookings@emarstech.com",
      to_name: "EmarsTech Bookora Admin",
      customer_name: "Test User",
      customer_email: testEmailAddr,
      email_type: "admin"
    };

    const results = await Promise.allSettled([
      emailjs.send(cfg.serviceId, cfg.templateId, customerParams),
      emailjs.send(cfg.serviceId, cfg.templateId, adminParams)
    ]);

    if (results[0].status === "fulfilled" && results[1].status === "fulfilled") {
      msg.textContent = `✅ Both test emails sent! Customer → ${testEmailAddr}, Admin → ${cfg.adminEmail}`;
      msg.style.color = "var(--success)";
    } else {
      msg.textContent = "⚠️ One or both test emails failed — check the console.";
      msg.style.color = "#b45309";
      console.error(results);
    }
  } catch (err) {
    console.error(err);
    msg.textContent = "❌ Test failed. Check the console and your EmailJS settings.";
    msg.style.color = "var(--danger)";
  }
}

/* 7. ADMIN STATS */
function renderAdminStats() {
  const box = $("#adminStats");
  if (!box) return;
  let bookings = [];
  try { bookings = JSON.parse(localStorage.getItem(KEYS.bookings) || "[]"); }
  catch (_) {}
  const total = bookings.length;
  const upcoming = bookings.filter((b) => b.status === "upcoming").length;
  const done = bookings.filter((b) => b.status === "done").length;
  const cancelled = bookings.filter((b) => b.status === "cancelled").length;
  const emailStatus = hasEmailConfig() ? "✅ Configured" : "⚠️ Not configured";

  box.innerHTML = `
    <div class="admin-stat"><b>${total}</b><span>Total Bookings</span></div>
    <div class="admin-stat"><b>${upcoming}</b><span>Upcoming</span></div>
    <div class="admin-stat"><b>${done}</b><span>Completed</span></div>
    <div class="admin-stat"><b>${cancelled}</b><span>Cancelled</span></div>
    <div class="admin-stat" style="grid-column:1/-1">
      <b style="font-size:1rem;color:${hasEmailConfig() ? "var(--success)" : "#b45309"}">${emailStatus}</b>
      <span>EmailJS Status</span>
    </div>
  `;
}

/* 8. ADMIN BOOKINGS INBOX */
function renderAdminBookings() {
  const list = $("#adminBookingsList");
  if (!list) return;
  let bookings = [];
  try { bookings = JSON.parse(localStorage.getItem(KEYS.bookings) || "[]"); }
  catch (_) {}

  if (bookings.length === 0) {
    list.innerHTML = `<div class="empty"><span class="emoji">📭</span>No bookings yet. They'll appear here when customers book!</div>`;
    return;
  }

  list.innerHTML = bookings.map((b) => {
    const label = b.status === "upcoming" ? "Upcoming" : b.status === "done" ? "Done" : "Cancelled";
    return `
      <div class="booking-item" style="border-left-color:${b.status === "cancelled" ? "var(--danger)" : b.status === "done" ? "var(--success)" : "var(--primary)"}">
        <div class="bi-main">
          <h4>${b.serviceName}</h4>
          <small>📅 ${b.date} • 🕒 ${b.time}${b.duration ? " • ⏱ " + b.duration : ""}${b.mode ? " • " + b.mode : ""}</small>
          <small>👤 ${b.name} • 📧 ${b.email} • 📱 ${b.phone}</small>
          ${b.organization ? `<small>🏢 ${b.organization}</small>` : ""}
          ${b.notes ? `<small>📝 ${b.notes}</small>` : ""}
          <small>🔖 Ref: <b style="font-family:monospace;color:var(--primary)">${b.ref}</b></small>
        </div>
        <div class="bi-right">
          <span class="status-badge ${b.status}">${label}</span>
        </div>
      </div>
    `;
  }).join("");
}

/* 9. INIT */
function init() {
  $("#footerYear").textContent = new Date().getFullYear();
  if (sessionStorage.getItem(KEYS.adminSession) === "1") {
    enterAdmin();
  } else {
    showView("loginView");
  }
}
init();
