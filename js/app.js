const STORAGE_KEY = "veriprice_state";
let chart = null;

const loadState = () =>
  JSON.parse(localStorage.getItem(STORAGE_KEY) || "null") || {
    user: null,
    isPro: false,
    reports: []
  };

let appState = loadState();
const saveState = () => localStorage.setItem(STORAGE_KEY, JSON.stringify(appState));
const fmt = (n) => `₦${Math.round(n).toLocaleString("en-NG")}`;

/**
 * AUTHENTICATION OBSERVER
 * Blocks access to #appShell unless appState.user exists on this device.
 */
function checkAuthState() {
  const isLoggedIn = Boolean(appState.user && appState.user.email);
  document.getElementById("authGate").classList.toggle("hidden", isLoggedIn);
  document.getElementById("appShell").classList.toggle("hidden", !isLoggedIn);

  if (isLoggedIn) {
    syncSessionUI();
  }
}

function getMultiplier() {
  const stateKey = document.getElementById("stateSelect").value;
  const originKey = document.getElementById("originSelect").value;
  const s = STATE_INDEX[stateKey] || { inflation: 1, fuel: 1 };
  const haul = originKey === stateKey ? 1 : (ORIGIN_HAULAGE[originKey] || 1.1);
  const mult = Number((s.inflation * s.fuel * haul).toFixed(2));
  document.getElementById("multiplierReadout").textContent = `${mult.toFixed(2)}x`;
  return mult;
}

function syncSessionUI() {
  const badge = document.getElementById("tierBadge");
  const handle = document.getElementById("userHandle");
  badge.textContent = appState.isPro ? "PRO" : "FREE TIER";
  badge.className = `pill ${appState.isPro ? "pro" : "free"}`;
  handle.textContent = appState.user?.name || appState.user?.email || "Member";

  document.getElementById("proGate").classList.toggle("hidden", appState.isPro);
  document.getElementById("proContent").classList.toggle("hidden", !appState.isPro);
  document.getElementById("proLockTag").textContent = appState.isPro ? "ACTIVE" : "PRO";
  renderArbitrage();
}

function initSelectors() {
  const stateSel = document.getElementById("stateSelect");
  const originSel = document.getElementById("originSelect");
  Object.keys(STATE_INDEX).forEach((st) => stateSel.add(new Option(st, st)));
  ["Local", ...Object.keys(ORIGIN_HAULAGE).filter((k) => k !== "Local")].forEach((o) =>
    originSel.add(new Option(o, o))
  );
  stateSel.value = "Abia";
  originSel.value = "Sokoto";
  stateSel.addEventListener("change", () => { getMultiplier(); renderArbitrage(); });
  originSel.addEventListener("change", () => { getMultiplier(); renderArbitrage(); });
  getMultiplier();
}

function renderScanner(key) {
  const item = ITEMS_DB[key] || ITEMS_DB.tomatoes;
  const mult = getMultiplier();
  const buyerState = document.getElementById("stateSelect").value;
  const origin = document.getElementById("originSelect").value;
  const series = item.basePrices.map((p) => Math.round(p * mult));
  const start = series[0];
  const current = series[series.length - 1];
  const delta = (((current - start) / start) * 100).toFixed(1);

  document.getElementById("itemTitle").textContent = item.name;
  document.getElementById("haulageExplain").textContent =
    origin === "Local" || origin === buyerState
      ? `Sourced locally in ${buyerState} — minimal haulage drag.`
      : `Hauled from ${origin} to ${buyerState} — fuel & inflation surcharge applied.`;
  document.getElementById("adjPrice").textContent = fmt(current);
  document.getElementById("mStart").textContent = fmt(start);
  document.getElementById("mHigh").textContent = fmt(Math.max(...series));
  document.getElementById("mLow").textContent = fmt(Math.min(...series));

  const pill = document.getElementById("deltaPill");
  pill.textContent = `${delta >= 0 ? "▲ +" : "▼ "}${delta}%`;
  pill.className = `delta ${delta >= 0 ? "up" : "down"}`;
  document.getElementById("scannerResult").classList.remove("hidden");

  if (chart) chart.destroy();
  chart = new Chart(document.getElementById("priceChart").getContext("2d"), {
    type: "line",
    data: {
      labels: item.labels,
      datasets: [{
        data: series,
        borderColor: "#6b4423",
        backgroundColor: "rgba(212, 155, 58, 0.22)",
        borderWidth: 3,
        pointBackgroundColor: "#d49b3a",
        fill: true,
        tension: 0.35
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false } }
    }
  });
}

function renderArbitrage() {
  if (!appState.isPro) return;
  const buyerState = document.getElementById("stateSelect").value;
  const localEst = Math.round(42000 * (STATE_INDEX[buyerState]?.inflation || 1));
  const sokotoEst = Math.round(42000 * (STATE_INDEX.Sokoto.inflation * ORIGIN_HAULAGE.Sokoto));
  document.getElementById("arbitrageList").innerHTML = `
    <div class="callout">Local ${buyerState} baseline: <strong>${fmt(localEst)}</strong></div>
    <div class="callout">Sokoto-hauled equivalent: <strong>${fmt(sokotoEst)}</strong> (${sokotoEst > localEst ? "Local wins" : "Import cheaper"})</div>
  `;
}

// Tabs
document.querySelectorAll(".tab").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".tab").forEach((b) => b.classList.remove("active"));
    document.querySelectorAll(".panel").forEach((p) => p.classList.remove("active"));
    btn.classList.add("active");
    document.getElementById(btn.dataset.tab).classList.add("active");
  });
});

// Scanner & crowdsource
document.querySelectorAll(".chip").forEach((c) => c.addEventListener("click", () => renderScanner(c.dataset.item)));
document.getElementById("imageInput").addEventListener("change", (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const r = new FileReader();
  r.onload = (ev) => {
    document.getElementById("previewBox").innerHTML = `<img src="${ev.target.result}" class="preview-thumb" alt="Scan" />`;
    renderScanner("tomatoes");
  };
  r.readAsDataURL(file);
});

document.getElementById("sendReportBtn").addEventListener("click", () => {
  const amt = Number(document.getElementById("paidInput").value);
  if (!amt) return;
  appState.reports.push({
    state: document.getElementById("stateSelect").value,
    origin: document.getElementById("originSelect").value,
    amt,
    ts: new Date().toISOString()
  });
  saveState();
  document.getElementById("reportStatus").textContent = `Logged ${fmt(amt)} to local grid.`;
  document.getElementById("paidInput").value = "";
});

// Transit & repair
document.getElementById("transitForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const mult = getMultiplier();
  const [lo, hi] = TRANSIT_DB[document.getElementById("modeSelect").value];
  const el = document.getElementById("transitOut");
  el.textContent = `Fair corridor: ${fmt(lo * mult)} – ${fmt(hi * mult)}`;
  el.classList.remove("hidden");
});

document.getElementById("repairForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const txt = document.getElementById("issueInput").value.toLowerCase();
  const hit = REPAIR_DB.find((r) => r.keys.some((k) => txt.includes(k))) || { fault: "Diagnostic Check", part: 10000, labor: 5000 };
  const el = document.getElementById("repairOut");
  el.textContent = `${hit.fault} — Part ${fmt(hit.part)} + Labor ${fmt(hit.labor)} = ${fmt(hit.part + hit.labor)}`;
  el.classList.remove("hidden");
});

// Pro Lab actions
document.getElementById("verifyInvoiceBtn").addEventListener("click", () => {
  const inv = Number(document.getElementById("invoiceAmount").value);
  const fair = Math.round(69000 * getMultiplier());
  document.getElementById("invoiceVerdict").textContent =
    !inv ? "Enter an invoice amount." : inv > fair * 1.15 ? `Overpriced vs ${fmt(fair)} ceiling.` : `Within fair band (${fmt(fair)}).`;
});
document.getElementById("saveAlertBtn").addEventListener("click", () => {
  const t = document.getElementById("alertThreshold").value;
  document.getElementById("alertStatus").textContent = t ? `Armed spike alert at ${t}%.` : "Enter a % threshold.";
});
document.getElementById("exportCsvBtn").addEventListener("click", () => {
  const rows = ["state,origin,amount,timestamp", ...appState.reports.map((r) => `${r.state},${r.origin},${r.amt},${r.ts}`)];
  const blob = new Blob([rows.join("\n")], { type: "text/csv" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "veriprice-telemetry.csv";
  a.click();
});

// Modals & Legal
const openModal = (id) => document.getElementById(id).classList.remove("hidden");
document.querySelectorAll("[data-close]").forEach((b) => b.addEventListener("click", () => document.getElementById(b.dataset.close).classList.add("hidden")));
document.getElementById("openProBtn").addEventListener("click", () => openModal("payModal"));
document.getElementById("gateUpgradeBtn").addEventListener("click", () => openModal("payModal"));

document.getElementById("showTerms").addEventListener("click", (e) => {
  e.preventDefault();
  document.getElementById("legalTitle").textContent = "Terms & Conditions";
  document.getElementById("legalBody").textContent = "VeriPrice provides crowdsourced and modeled estimates, not financial advice. Submitting false prices may restrict your account.";
  openModal("legalModal");
});
document.getElementById("showPrivacy").addEventListener("click", (e) => {
  e.preventDefault();
  document.getElementById("legalTitle").textContent = "Privacy Policy";
  document.getElementById("legalBody").textContent = "We store account metadata, state telemetry, and billing references to run price intelligence. Payment credentials stay with ALATPay.";
  openModal("legalModal");
});

// Auth Gate Switchers & Handlers
document.getElementById("tabSignup").addEventListener("click", () => {
  document.getElementById("tabSignup").classList.add("active");
  document.getElementById("tabLogin").classList.remove("active");
  document.getElementById("signupForm").classList.remove("hidden");
  document.getElementById("loginForm").classList.add("hidden");
  document.getElementById("authMsg").textContent = "";
});

document.getElementById("tabLogin").addEventListener("click", () => {
  document.getElementById("tabLogin").classList.add("active");
  document.getElementById("tabSignup").classList.remove("active");
  document.getElementById("loginForm").classList.remove("hidden");
  document.getElementById("signupForm").classList.add("hidden");
  document.getElementById("authMsg").textContent = "";
});

document.getElementById("signupForm").addEventListener("submit", (e) => {
  e.preventDefault();
  if (!document.getElementById("acceptTerms").checked) {
    document.getElementById("authMsg").textContent = "Accept Terms & Privacy Policy first.";
    return;
  }
  appState.user = {
    name: document.getElementById("suName").value.trim(),
    email: document.getElementById("suEmail").value.trim()
  };
  saveState();
  checkAuthState();
});

document.getElementById("loginForm").addEventListener("submit", (e) => {
  e.preventDefault();
  appState.user = {
    name: document.getElementById("liEmail").value.trim().split("@")[0],
    email: document.getElementById("liEmail").value.trim()
  };
  saveState();
  checkAuthState();
});

document.getElementById("logoutBtn").addEventListener("click", () => {
  appState.user = null;
  saveState();
  checkAuthState();
});

// ALATPay hook
document.getElementById("alatpayBtn").addEventListener("click", () => {
  const email = document.getElementById("payEmail").value.trim();
  const status = document.getElementById("payStatus");
  if (!email) return (status.textContent = "Enter a billing email.");
  if (ALATPAY_CONFIG.publicKey.startsWith("REPLACE_")) {
    status.textContent = "Add your ALATPay publicKey & businessId in js/config.js, or use Simulate Paid (Dev).";
    return;
  }
  status.textContent = `Initializing ₦${ALATPAY_CONFIG.monthlyPlanAmount} checkout for ${email}...`;
});

document.getElementById("demoUnlockBtn").addEventListener("click", () => {
  appState.isPro = true;
  saveState();
  syncSessionUI();
  document.getElementById("payStatus").textContent = "Pro activated (local dev mode).";
});

// Boot
initSelectors();
checkAuthState();
