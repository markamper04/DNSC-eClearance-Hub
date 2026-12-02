// Leave empty when served from the same host as the API
const API_BASE = "";

const state = {
  token: sessionStorage.getItem("hub_token") || "",
  user: null,
};

const $ = (id) => document.getElementById(id);

function announce(msg) {
  $("live-announcer").textContent = msg;
}

let flashTimer = 0;

function renderNotice(el, msg, isError, onDismiss) {
  const icon = isError
    ? '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>'
    : '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>';
  el.className = `${el.id === "app-flash" ? "notice toast" : "notice"} ${isError ? "notice-error" : "notice-ok"}`;
  el.innerHTML = `<span class="notice-icon">${icon}</span><span class="notice-text">${esc(msg)}</span><button type="button" class="notice-close" aria-label="Dismiss notification"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button>`;
  el.querySelector(".notice-close").addEventListener("click", onDismiss);
  el.hidden = false;
}

function showFlash(msg, isError = false) {
  clearTimeout(flashTimer);
  const el = $("app-flash");
  renderNotice(el, msg, isError, clearFlash);
  announce(msg);
  if (!isError) {
    flashTimer = setTimeout(clearFlash, 4000);
  }
}

async function withLoading(btn, label, fn) {
  if (!btn) return fn();
  const prev = btn.innerHTML;
  btn.disabled = true;
  btn.innerHTML = `<span class="btn-spinner" aria-hidden="true"></span>${esc(label)}`;
  try {
    return await fn();
  } finally {
    btn.disabled = false;
    btn.innerHTML = prev;
  }
}

function clearFlash() {
  clearTimeout(flashTimer);
  $("app-flash").hidden = true;
}

async function api(path, options = {}) {
  const headers = { ...(options.headers || {}) };
  if (state.token) headers.Authorization = `Bearer ${state.token}`;
  if (options.body && !(options.body instanceof FormData)) {
    headers["Content-Type"] = "application/json";
  }
  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
  const text = await res.text();
  let data = null;
  try { data = JSON.parse(text); } catch { data = text; }
  if (!res.ok) {
    const err = (data && data.error) || `Request failed (${res.status})`;
    throw new Error(err);
  }
  return data;
}

function badgeHTML(status, label = status) {
  const ok = status === "CLEARED";
  const icon = ok
    ? '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>'
    : '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>';
  const sr = label === status ? "" : `<span class="visually-hidden">: ${esc(status)}</span>`;
  return `<span class="badge ${ok ? "badge-ok" : "badge-hold"}">${icon} ${esc(label)}${sr}</span>`;
}

function esc(str) {
  return String(str ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

function formatLocalTime(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}

function renderNav(role) {
  const items = role === "student"
    ? [{ id: "panel-student", label: "My Clearance" }]
    : role === "staff"
      ? [{ id: "panel-staff", label: "Clearance Desk" }]
      : [{ id: "panel-admin", label: "Admin Console" }, { id: "panel-staff", label: "Clearance Desk" }];

  const iconSvg = (id) => id === "panel-admin"
    ? '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>'
    : '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><polyline points="9 15 11 17 15 13"/></svg>';
  const arrowSvg = '<span class="nav-btn-arrow" aria-hidden="true"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><polyline points="9 18 15 12 9 6"/></svg></span>';

  const buildList = (container, isMobile) => {
    container.innerHTML = "";
    items.forEach((item, idx) => {
      const li = document.createElement("li");
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "nav-btn";
      btn.dataset.panel = item.id;
      btn.setAttribute("aria-label", item.label);
      btn.title = item.label;
      if (idx === 0) btn.setAttribute("aria-current", "page");
      btn.innerHTML = `<span class="nav-btn-left">${iconSvg(item.id)}<span class="nav-btn-label">${esc(item.label)}</span></span>${isMobile ? "" : arrowSvg}`;
      btn.addEventListener("click", () => {
        switchPanel(item.id);
        if (isMobile) $("mobile-nav").hidePopover();
      });
      li.appendChild(btn);
      container.appendChild(li);
    });
  };

  buildList($("sidebar-nav"), false);
  buildList($("mobile-nav-list"), true);
  switchPanel(items[0].id);
}

function switchPanel(panelId) {
  stopQrScanner();
  ["panel-student", "panel-staff", "panel-admin"].forEach((id) => {
    $(id).hidden = id !== panelId;
  });
  ["sidebar-nav", "mobile-nav-list"].forEach((navId) => {
    $(navId).querySelectorAll("button").forEach((b) => {
      const active = b.dataset.panel === panelId;
      if (active) b.setAttribute("aria-current", "page");
      else b.removeAttribute("aria-current");
    });
  });
  if (panelId === "panel-student") loadStudentView();
  if (panelId === "panel-staff") loadStaffView();
  if (panelId === "panel-admin") loadAdminView();
}

async function loadStudentView() {
  try {
    const data = await api("/api/clearance/me");
    const s = data.student;
    $("student-meta").textContent = `${s.name} (${s.student_id} · ${s.program} ${s.year}) · Deadline: ${data.deadline}`;
    $("student-overall-badge").outerHTML = badgeHTML(data.overall_status).replace("<span ", '<span id="student-overall-badge" ');
    $("student-summary-note").textContent = data.overall_status === "CLEARED"
      ? "All 4 offices cleared. Your verifiable QR slip is ready below."
      : "Resolve any HOLD items below before your QR slip can be issued.";

    $("student-offices-body").innerHTML = data.offices.map((o) => `
      <tr>
        <th>${esc(o.office)}</th>
        <td data-label="Status">${badgeHTML(o.status)}</td>
        <td data-label="Remarks">${esc(o.reason || "Cleared")}</td>
        <td data-label="Updated">${esc(formatLocalTime(o.updated_at))}</td>
      </tr>
    `).join("");

    if (data.overall_status === "CLEARED") {
      const slip = await api("/api/clearance/slip");
      renderQrSlip(slip.slip_token);
    } else {
      $("slip-content").innerHTML = '<p class="meta-line">QR slip is locked until all 4 offices show CLEARED.</p>';
    }
  } catch (err) {
    showFlash(err.message, true);
  }
}

function renderQrSlip(token) {
  const wrap = $("slip-content");
  let qrHtml = "";
  if (typeof window.qrcode === "function") {
    const qr = window.qrcode(0, "M");
    qr.addData(token);
    qr.make();
    qrHtml = `<div class="qr-frame">${qr.createSvgTag(4, 2)}</div>`;
  }
  wrap.innerHTML = `
    <div class="qr-wrap">
      ${qrHtml}
      <div>
        <p style="margin:0 0 0.5rem;font-weight:600;">Signed Clearance Token (verifiable by any office):</p>
        <div class="token-box">${esc(token)}</div>
      </div>
    </div>
  `;
}

const PAGE_SIZE = 15;
const pagerState = {
  staff: { items: [], page: 1 },
  admin: { items: [], page: 1 },
};

function renderPaginated(key, tbodyId, pagerId, rowFn) {
  const st = pagerState[key];
  const total = st.items.length;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  st.page = Math.min(Math.max(1, st.page), pages);
  const start = (st.page - 1) * PAGE_SIZE;
  const slice = st.items.slice(start, start + PAGE_SIZE);
  $(tbodyId).innerHTML = slice.map(rowFn).join("");

  const pager = $(pagerId);
  if (total <= PAGE_SIZE) {
    pager.hidden = true;
    pager.innerHTML = "";
    return;
  }
  pager.hidden = false;
  const end = Math.min(total, start + PAGE_SIZE);
  const pageBtns = Array.from({ length: pages }, (_, i) => i + 1)
    .map((p) => `<button type="button" class="pager-btn" data-page="${p}" ${p === st.page ? 'aria-current="page"' : ""}>${p}</button>`)
    .join("");
  pager.innerHTML = `
    <span class="pager-info">Showing ${start + 1}–${end} of ${total}</span>
    <div class="pager-nav">
      <button type="button" class="pager-btn" data-page="${st.page - 1}" ${st.page === 1 ? "disabled" : ""}>Prev</button>
      ${pageBtns}
      <button type="button" class="pager-btn" data-page="${st.page + 1}" ${st.page === pages ? "disabled" : ""}>Next</button>
    </div>
  `;
  pager.querySelectorAll("button[data-page]").forEach((btn) => {
    btn.addEventListener("click", () => {
      st.page = Number(btn.dataset.page);
      renderPaginated(key, tbodyId, pagerId, rowFn);
    });
  });
}

async function loadStaffView(query = "") {
  const office = state.user.office;
  $("staff-meta").textContent = office ? `Assigned office: ${office}` : "Admin override: all offices";
  const select = $("staff-office");
  if (office) {
    select.value = office;
    select.disabled = true;
  } else {
    select.disabled = false;
  }
  try {
    const qs = query ? `?q=${encodeURIComponent(query)}` : "";
    const data = await api(`/api/staff/students${qs}`);
    pagerState.staff = { items: data.students, page: 1 };
    renderPaginated("staff", "staff-students-body", "staff-pager", (s) => `
      <tr data-sid="${esc(s.student_id)}">
        <th>${esc(s.student_id)}</th>
        <td data-label="Name">${esc(s.name)}</td>
        <td data-label="Program">${esc(s.program)} ${esc(s.year)}</td>
        <td data-label="Overall">${badgeHTML(s.overall_status)}</td>
        <td data-label="Offices"><div class="office-chips">${s.offices.map((o) => badgeHTML(o.status, o.office)).join("")}</div></td>
      </tr>
    `);
  } catch (err) {
    showFlash(err.message, true);
  }
}

async function loadAdminView() {
  try {
    const data = await api("/api/admin/audit");
    pagerState.admin = { items: data.audit_log, page: 1 };
    renderPaginated("admin", "admin-audit-body", "admin-pager", (row) => `
      <tr>
        <th>${esc(formatLocalTime(row.timestamp))}</th>
        <td data-label="Who">${esc(row.who)}</td>
        <td data-label="Action">${esc(row.action)}</td>
        <td data-label="Target">${esc(row.target)}</td>
        <td data-label="Details">${esc(row.details)}</td>
      </tr>
    `);
  } catch (err) {
    showFlash(err.message, true);
  }
}

async function bootSession() {
  if (!state.token) {
    $("view-login").hidden = false;
    $("view-app").hidden = true;
    return;
  }
  try {
    const data = await api("/api/auth/me");
    state.user = data.user;
    $("view-login").hidden = true;
    $("view-app").hidden = false;
    $("user-label").textContent = state.user.sub;
    $("user-role-meta").textContent = `Role: ${state.user.role}`;
    renderNav(state.user.role);
  } catch {
    sessionStorage.removeItem("hub_token");
    state.token = "";
    $("view-login").hidden = false;
    $("view-app").hidden = true;
  }
}

$("login-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const form = e.target;
  if (!form.checkValidity()) {
    form.querySelector(":invalid")?.focus();
    return;
  }
  const errBox = $("login-error");
  errBox.hidden = true;
  await withLoading($("login-submit"), "Signing in...", async () => {
    try {
      const data = await api("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({
          username: $("login-username").value.trim(),
          password: $("login-password").value,
        }),
      });
      state.token = data.token;
      sessionStorage.setItem("hub_token", data.token);
      await bootSession();
    } catch (err) {
      errBox.textContent = err.message;
      errBox.hidden = false;
    }
  });
});

$("logout-btn").addEventListener("click", () => {
  stopQrScanner();
  $("user-menu-popover").hidePopover();
  $("login-form").reset();
  $("staff-update-form").reset();
  $("verify-slip-form").reset();
  $("verify-result").hidden = true;
  sessionStorage.removeItem("hub_token");
  state.token = "";
  state.user = null;
  clearFlash();
  bootSession();
});

$("sidebar-toggle").addEventListener("click", () => {
  if (window.matchMedia("(max-width: 760px)").matches) {
    $("mobile-nav").togglePopover();
    return;
  }
  const collapsed = $("view-app").classList.toggle("sidebar-collapsed");
  $("sidebar-toggle").setAttribute("aria-expanded", String(!collapsed));
});

$("staff-update-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!e.target.checkValidity()) { e.target.querySelector(":invalid")?.focus(); return; }
  const btn = e.target.querySelector('button[type="submit"]');
  await withLoading(btn, "Saving...", async () => {
    try {
      await api("/api/staff/clearance", {
        method: "POST",
        body: JSON.stringify({
          student_id: $("staff-sid").value.trim(),
          office: $("staff-office").value,
          status: $("staff-status").value,
          reason: $("staff-reason").value.trim(),
        }),
      });
      showFlash("Clearance status updated.");
      loadStaffView($("staff-search-q").value.trim());
    } catch (err) {
      showFlash(err.message, true);
    }
  });
});

$("staff-search-form").addEventListener("submit", (e) => {
  e.preventDefault();
  loadStaffView($("staff-search-q").value.trim());
});

$("staff-students-body").addEventListener("click", (e) => {
  const row = e.target.closest("tr[data-sid]");
  if (!row) return;
  $("staff-sid").value = row.dataset.sid;
  $("staff-reason").focus();
});

let qrStream = null;
let qrRaf = 0;
let qrCanvas = null;
let qrCtx = null;

function stopQrScanner() {
  if (qrRaf) cancelAnimationFrame(qrRaf);
  qrRaf = 0;
  if (qrStream) {
    qrStream.getTracks().forEach((t) => t.stop());
    qrStream = null;
  }
  const video = $("qr-video");
  if (video) video.srcObject = null;
  const box = $("qr-scanner-box");
  if (box) box.hidden = true;
}

function loadJsQr() {
  if (typeof window.jsQR === "function") return Promise.resolve(window.jsQR);
  return new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = "https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.min.js";
    s.onload = () => (typeof window.jsQR === "function" ? resolve(window.jsQR) : reject(new Error("QR decoder failed to load")));
    s.onerror = () => reject(new Error("QR decoder unavailable offline"));
    document.head.appendChild(s);
  });
}

function showVerifyNotice(msg, isError = false) {
  const out = $("verify-result");
  renderNotice(out, msg, isError, () => { out.hidden = true; });
  announce(msg);
}

async function verifySlipToken(tok) {
  try {
    const res = await api(`/api/clearance/verify?token=${encodeURIComponent(tok)}`);
    showVerifyNotice(`VALID: ${res.student_id} (${res.overall_status})`);
    return true;
  } catch (err) {
    showVerifyNotice(`INVALID: ${err.message}`, true);
    return false;
  }
}

async function startQrScanner() {
  if (!navigator.mediaDevices?.getUserMedia) {
    showVerifyNotice("Camera access requires HTTPS or localhost. Paste the slip token above instead.", true);
    return;
  }
  stopQrScanner();

  let detector = null;
  if ("BarcodeDetector" in window) {
    try { detector = new window.BarcodeDetector({ formats: ["qr_code"] }); } catch { detector = null; }
  }
  let jsQrFn = null;
  if (!detector) {
    try {
      jsQrFn = await loadJsQr();
    } catch {
      showVerifyNotice("QR decoder unavailable offline. Paste the slip token above instead.", true);
      return;
    }
  }

  try {
    qrStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" } } });
  } catch {
    showVerifyNotice("Camera unavailable — allow camera access or paste the slip token above.", true);
    return;
  }

  const video = $("qr-video");
  video.srcObject = qrStream;
  $("qr-scanner-box").hidden = false;

  const scanFrame = async () => {
    if (!qrStream) return;
    if (video.readyState >= 2 && video.videoWidth > 0) {
      let decoded = "";
      if (detector) {
        const codes = await detector.detect(video).catch(() => []);
        if (codes.length) decoded = (codes[0].rawValue || "").trim();
      } else if (jsQrFn) {
        if (!qrCanvas) {
          qrCanvas = document.createElement("canvas");
          qrCtx = qrCanvas.getContext("2d", { willReadFrequently: true });
        }
        qrCanvas.width = video.videoWidth;
        qrCanvas.height = video.videoHeight;
        qrCtx.drawImage(video, 0, 0, qrCanvas.width, qrCanvas.height);
        const img = qrCtx.getImageData(0, 0, qrCanvas.width, qrCanvas.height);
        const hit = jsQrFn(img.data, img.width, img.height, { inversionAttempts: "dontInvert" });
        if (hit?.data) decoded = hit.data.trim();
      }
      if (decoded) {
        stopQrScanner();
        const ok = await verifySlipToken(decoded);
        if (ok) $("verify-token-input").value = decoded;
        return;
      }
    }
    qrRaf = requestAnimationFrame(scanFrame);
  };
  qrRaf = requestAnimationFrame(scanFrame);
}

$("verify-slip-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const tok = $("verify-token-input").value.trim();
  if (!tok) return;
  const btn = e.target.querySelector('button[type="submit"]');
  await withLoading(btn, "Verifying...", () => verifySlipToken(tok));
});

$("scan-qr-btn").addEventListener("click", startQrScanner);
$("stop-scan-btn").addEventListener("click", stopQrScanner);

$("sync-registrar-btn").addEventListener("click", async (e) => {
  await withLoading(e.currentTarget, "Syncing...", async () => {
    try {
      const res = await api("/api/admin/sync-registrar", { method: "POST" });
      showFlash(`Synced ${res.synced} students from Registrar API.`);
      loadAdminView();
    } catch (err) {
      showFlash(err.message, true);
    }
  });
});

document.querySelectorAll("[data-export]").forEach((btn) => {
  btn.addEventListener("click", async () => {
    const fmt = btn.dataset.export;
    await withLoading(btn, "Exporting...", async () => {
      try {
        const res = await fetch(`${API_BASE}/api/admin/reports?format=${fmt}`, {
          headers: { Authorization: `Bearer ${state.token}` },
        });
        if (!res.ok) throw new Error(`Export failed (${res.status})`);
        const blob = await res.blob();
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `clearance_report.${fmt}`;
        a.click();
        URL.revokeObjectURL(url);
      } catch (err) {
        showFlash(err.message, true);
      }
    });
  });
});

$("toggle-pw")?.addEventListener("click", (e) => {
  const input = $("login-password");
  const show = input.type === "password";
  input.type = show ? "text" : "password";
  e.currentTarget.setAttribute("aria-pressed", String(show));
  e.currentTarget.textContent = show ? "Hide" : "Show";
});

bootSession();
