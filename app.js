/* =========================================================
   CampusPulse — College Event Tracker & Notification Engine
   ========================================================= */

(function () {
  "use strict";

  const STORAGE_KEYS = {
    events: "mgr_eventpulse_events_v4",
    notifs: "mgr_eventpulse_notifs_v4",
    subs: "mgr_eventpulse_subs_v4",
    prefs: "mgr_eventpulse_prefs_v4",
    theme: "mgr_eventpulse_theme_v4",
    sources: "mgr_eventpulse_sources_v4",
    adminPass: "mgr_eventpulse_adminpass_v4",
    roleSession: "mgr_eventpulse_role_session_v4"
  };

  const DEFAULT_PREFS = {
    toasts: true,
    sound: false,
    categories: ["Technical", "Non-Technical", "Sports", "Cultural", "Workshop"],
    audiences: ["Students", "Staff", "Both"]
  };

  const AUDIENCE_META = {
    Students: { label: "For Students (Non-Staff)", short: "Students (Non-Staff)", icon: "🎒" },
    Staff: { label: "For Staff / Faculty Only", short: "Staff / Faculty", icon: "👨‍🏫" },
    Both: { label: "Open to All (Students & Staff)", short: "Open to All", icon: "🌟" }
  };

  const CAT_ICON = {
    Technical: "💻",
    "Non-Technical": "🎨",
    Sports: "🏆",
    Cultural: "🎤",
    Workshop: "🎓"
  };

  const CAT_COLORS = {
    Technical: "linear-gradient(135deg,#007cf0,#00b8d9)",
    "Non-Technical": "linear-gradient(135deg,#ff3d81,#ff8a00)",
    Sports: "linear-gradient(135deg,#00b574,#65a30d)",
    Cultural: "linear-gradient(135deg,#7c3aed,#ec4899)",
    Workshop: "linear-gradient(135deg,#f59e0b,#ef4444)"
  };

  // ---------- App State ----------
  let state = {
    events: loadJSON(STORAGE_KEYS.events, window.DEFAULT_EVENTS),
    notifs: loadJSON(STORAGE_KEYS.notifs, window.DEFAULT_NOTIFICATIONS),
    subs: loadJSON(STORAGE_KEYS.subs, ["mgr-techastra"]),
    prefs: { ...DEFAULT_PREFS, ...loadJSON(STORAGE_KEYS.prefs, {}) },
    sources: { ...window.MGR_DEFAULT_SOURCES, ...loadJSON(STORAGE_KEYS.sources, {}) },
    adminPass: localStorage.getItem(STORAGE_KEYS.adminPass) || "admin@123",
    role: sessionStorage.getItem(STORAGE_KEYS.roleSession) === "admin" ? "admin" : "student",
    category: "All",
    audience: "All",
    search: "",
    sort: "soonest",
    view: "grid",
    notifTab: "all",
    calYear: new Date().getFullYear(),
    calMonth: new Date().getMonth(),
    calSelectedDate: null,
    formExtraPhotos: []
  };

  // ---------- Persistence Helpers ----------
  function cloneData(val) {
    return typeof structuredClone === "function"
      ? structuredClone(val)
      : JSON.parse(JSON.stringify(val));
  }

  function loadJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return cloneData(fallback);
      return JSON.parse(raw);
    } catch {
      return cloneData(fallback);
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEYS.events, JSON.stringify(state.events));
      localStorage.setItem(STORAGE_KEYS.notifs, JSON.stringify(state.notifs));
      localStorage.setItem(STORAGE_KEYS.subs, JSON.stringify(state.subs));
      localStorage.setItem(STORAGE_KEYS.prefs, JSON.stringify(state.prefs));
      localStorage.setItem(STORAGE_KEYS.sources, JSON.stringify(state.sources));
      localStorage.setItem(STORAGE_KEYS.adminPass, state.adminPass);
    } catch (e) {
      showToast("Storage Nearly Full", "Try using smaller photo files or image URLs.", "info");
    }
  }

  function isAdmin() {
    return state.role === "admin";
  }

  function applyRoleUI() {
    const admin = isAdmin();
    document.body.classList.toggle("role-admin", admin);
    document.body.classList.toggle("role-student", !admin);
    document.getElementById("adminBanner").hidden = !admin;

    const btn = document.getElementById("roleSwitchBtn");
    const icon = document.getElementById("roleBtnIcon");
    const txt = document.getElementById("roleBtnText");
    const footerBtn = document.getElementById("footerRoleBtn");
    if (admin) {
      btn.classList.remove("student");
      btn.classList.add("admin");
      icon.textContent = "🛡️";
      txt.textContent = "Admin";
      if (footerBtn) footerBtn.textContent = "🛡️ Admin Active (Switch)";
    } else {
      btn.classList.remove("admin");
      btn.classList.add("student");
      icon.textContent = "🔐";
      txt.textContent = "Admin Login";
      if (footerBtn) footerBtn.textContent = "🔐 Admin Login";
    }
  }

  function setRole(nextRole) {
    state.role = nextRole === "admin" ? "admin" : "student";
    sessionStorage.setItem(STORAGE_KEYS.roleSession, state.role);
    applyRoleUI();
    renderEvents();
  }

  function escapeHTML(str = "") {
    return String(str).replace(/[&<>"']/g, (ch) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    }[ch]));
  }

  function safeUrl(url) {
    if (!url) return "";
    const trimmed = url.trim();
    if (/^https?:\/\//i.test(trimmed)) return trimmed;
    if (/^data:image\//i.test(trimmed)) return trimmed;
    if (/^assets\//i.test(trimmed)) return trimmed;
    return "";
  }

  function safeVideoUrl(url) {
    if (!url) return "";
    const trimmed = url.trim();
    if (/^https?:\/\//i.test(trimmed)) return trimmed;
    if (/^data:video\//i.test(trimmed)) return trimmed;
    if (/^assets\//i.test(trimmed)) return trimmed;
    return "";
  }

  function safeRegUrl(url) {
    if (!url) return "";
    const trimmed = url.trim();
    if (/^https?:\/\//i.test(trimmed)) return trimmed;
    if (/^[a-z0-9.-]+\.[a-z]{2,}\//i.test(trimmed)) return "https://" + trimmed;
    return "";
  }

  // ---------- Date & Time Formatters ----------
  function parseEventDateTime(dateStr, timeStr = "09:00") {
    const [y, m, d] = (dateStr || "").split("-").map(Number);
    const [hh, mm] = (timeStr || "09:00").split(":").map(Number);
    return new Date(y, (m || 1) - 1, d || 1, hh || 0, mm || 0, 0);
  }

  function formatDateNice(dateStr) {
    if (!dateStr) return "TBA";
    const d = parseEventDateTime(dateStr, "12:00");
    return d.toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short", year: "numeric" });
  }

  function formatTime12(timeStr) {
    if (!timeStr) return "";
    const [h, m] = timeStr.split(":").map(Number);
    const ampm = h >= 12 ? "PM" : "AM";
    const h12 = h % 12 || 12;
    return `${h12}:${String(m || 0).padStart(2, "0")} ${ampm}`;
  }

  function daysUntil(dateStr) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const target = parseEventDateTime(dateStr, "00:00");
    return Math.round((target - today) / (1000 * 60 * 60 * 24));
  }

  function countdownLabel(ev) {
    if (ev.status === "Live Today") return "🔴 Live Today";
    if (ev.status === "Postponed") return "⏸ Postponed";
    const d = daysUntil(ev.date);
    if (d === 0) return "🔴 Today!";
    if (d === 1) return "🔥 Tomorrow";
    if (d > 1 && d <= 7) return `⏳ In ${d} days`;
    if (d > 7) return `📅 In ${d} days`;
    return "Ended";
  }

  function relativeTime(ts) {
    const diff = Math.floor((Date.now() - ts) / 1000);
    if (diff < 60) return "Just now";
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
    if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
    return `${Math.floor(diff / 86400)}d ago`;
  }

  function formatINR(num) {
    if (!num) return "₹0";
    return "₹" + Number(num).toLocaleString("en-IN");
  }

  function getStatusBadge(ev) {
    if (ev.status === "Live Today") return `<span class="status-badge status-Live">LIVE TODAY</span>`;
    if (ev.status === "Closing Soon") return `<span class="status-badge status-Closing">CLOSING SOON</span>`;
    if (ev.status === "Postponed") return `<span class="status-badge status-Postponed">POSTPONED</span>`;
    if (ev.updatedAt && Date.now() - ev.updatedAt < 48 * 3600 * 1000) {
      return `<span class="status-badge status-Updated">UPDATED</span>`;
    }
    return "";
  }

  // ---------- Soft Alert Sound (Web Audio API) ----------
  function playChime() {
    if (!state.prefs.sound) return;
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(587.33, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.14);
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.36);
    } catch { /* ignore audio errors */ }
  }

  // ---------- Push & Toast Notification System ----------
  function pushNotification({ kind = "update", eventId = null, title, message, thumb = "assets/hackathon.jpg", category = null, audience = null }) {
    const notif = {
      id: "nt-" + Date.now() + "-" + Math.random().toString(36).slice(2, 6),
      kind,
      eventId,
      title,
      message,
      thumb: safeUrl(thumb) || "assets/hackathon.jpg",
      timestamp: Date.now(),
      read: false
    };
    state.notifs.unshift(notif);
    state.notifs = state.notifs.slice(0, 60);
    saveState();
    renderNotifBadge();
    renderTicker();
    renderNotifDrawer();

    const matchesPrefs =
      (!category || state.prefs.categories.includes(category)) &&
      (!audience || state.prefs.audiences.includes(audience));

    if (matchesPrefs) {
      if (state.prefs.toasts) {
        showToast(title, message, kind, eventId);
      }
      playChime();
      sendBrowserNotification(title, message, eventId);
    }
  }

  function sendBrowserNotification(title, body, eventId) {
    if (!("Notification" in window) || Notification.permission !== "granted") return;
    try {
      const n = new Notification(`Dr. M.G.R. EventPulse — ${title}`, {
        body,
        icon: "assets/hackathon.jpg"
      });
      n.onclick = () => {
        window.focus();
        if (eventId) openEventDetail(eventId);
        n.close();
      };
    } catch { /* fallback silently */ }
  }

  function showToast(title, message, kind = "info", eventId = null) {
    const container = document.getElementById("toastContainer");
    const icons = { update: "📢", new: "🚀", prize: "🏆", reminder: "⏰", info: "🔔" };
    const toast = document.createElement("div");
    toast.className = `toast toast-${kind}`;
    toast.innerHTML = `
      <span class="toast-icon">${icons[kind] || "🔔"}</span>
      <div class="toast-body">
        <p class="toast-title">${escapeHTML(title)}</p>
        <p class="toast-msg">${escapeHTML(message)}</p>
      </div>
      <button class="toast-x" aria-label="Dismiss">✕</button>
    `;
    toast.addEventListener("click", (e) => {
      if (e.target.closest(".toast-x")) {
        toast.remove();
        return;
      }
      if (eventId) openEventDetail(eventId);
      toast.remove();
    });
    container.appendChild(toast);
    setTimeout(() => {
      toast.style.transition = "opacity 0.25s, transform 0.25s";
      toast.style.opacity = "0";
      toast.style.transform = "translateX(30px)";
      setTimeout(() => toast.remove(), 260);
    }, 5500);
  }

  // ---------- Filtering & Sorting ----------
  function getFilteredEvents() {
    const q = state.search.trim().toLowerCase();
    let list = state.events.filter((ev) => {
      if (state.category !== "All" && ev.category !== state.category) return false;
      if (state.audience !== "All") {
        if (state.audience === "Students" && ev.audience === "Staff") return false;
        if (state.audience === "Staff" && ev.audience === "Students") return false;
        if (state.audience === "Both" && ev.audience !== "Both") return false;
      }
      if (state.calSelectedDate && state.view === "calendar" && ev.date !== state.calSelectedDate) {
        return true; // calendar highlights instead of hiding grid
      }
      if (state.sort === "saved" && !state.subs.includes(ev.id)) return false;
      if (q) {
        const hay = `${ev.title} ${ev.category} ${ev.audience} ${AUDIENCE_META[ev.audience]?.label} ${ev.venue} ${ev.prize} ${ev.organizer} ${ev.description} ${(ev.highlights || []).join(" ")}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (state.sort === "prize") {
      list.sort((a, b) => (b.prizeNumeric || 0) - (a.prizeNumeric || 0));
    } else if (state.sort === "updated") {
      list.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
    } else {
      list.sort((a, b) => parseEventDateTime(a.date, a.startTime) - parseEventDateTime(b.date, b.startTime));
    }
    return list;
  }

  // ---------- Rendering ----------
  function renderAll() {
    applyRoleUI();
    renderStats();
    renderCategoryCounts();
    renderTicker();
    renderHeroSpotlight();
    renderReels();
    renderEvents();
    renderSources();
    renderCampusDirectory();
    renderNotifBadge();
    renderNotifDrawer();
  }

  // ---------- Scroll-Driven Muted Video & Reel Autoplay ----------
  let reelObserver = null;
  function setupScrollAutoplay() {
    if (reelObserver) reelObserver.disconnect();
    const videos = document.querySelectorAll("video[data-autoplay-muted]");
    const reelCards = document.querySelectorAll(".reel-card");

    if (!("IntersectionObserver" in window)) {
      videos.forEach((v) => v.play().catch(() => {}));
      reelCards.forEach((c) => c.classList.add("is-playing"));
      return;
    }

    reelObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        const el = entry.target;
        if (el.tagName === "VIDEO") {
          if (entry.isIntersecting) {
            el.muted = el.dataset.userUnmuted !== "true";
            el.play().catch(() => {});
          } else {
            el.pause();
          }
        } else if (el.classList.contains("reel-card")) {
          el.classList.toggle("is-playing", entry.isIntersecting);
          const v = el.querySelector("video");
          if (v) {
            if (entry.isIntersecting) {
              v.muted = v.dataset.userUnmuted !== "true";
              v.play().catch(() => {});
            } else {
              v.pause();
            }
          }
        }
      });
    }, { threshold: 0.25 });

    videos.forEach((v) => reelObserver.observe(v));
    reelCards.forEach((c) => reelObserver.observe(c));
  }

  function renderReels() {
    const track = document.getElementById("reelsTrack");
    if (!track) return;
    const list = [...state.events].sort((a, b) => (b.videoUrl ? 1 : 0) - (a.videoUrl ? 1 : 0));
    track.innerHTML = list.map((ev, i) => {
      const aud = AUDIENCE_META[ev.audience] || AUDIENCE_META.Students;
      const vid = safeVideoUrl(ev.videoUrl);
      const poster = safeUrl(ev.thumbnail) || "assets/hackathon.jpg";
      return `
        <article class="reel-card ${i % 2 === 1 ? "alt-pan" : ""}" data-open-detail="${escapeHTML(ev.id)}" aria-label="${escapeHTML(ev.title)}">
          <div class="reel-progress"><span></span></div>
          ${vid
            ? `<video class="reel-media-video" src="${escapeHTML(vid)}" poster="${escapeHTML(poster)}" muted loop playsinline preload="metadata" data-autoplay-muted="true"></video>`
            : `<img class="reel-media-poster" src="${escapeHTML(poster)}" alt="${escapeHTML(ev.title)}" loading="lazy" />`}
          <div class="reel-top-row">
            <span class="reel-pill">
              <span class="reel-live-dot"></span>
              ${vid ? "VIDEO • MUTED" : "PREVIEW REEL"}
            </span>
            ${vid ? `<button type="button" class="mute-toggle-btn" data-toggle-mute title="Mute / Unmute video" aria-label="Toggle sound">🔇</button>` : ""}
          </div>
          <div class="reel-bottom">
            <span class="cat-badge cat-${escapeHTML(ev.category)}" style="width:max-content;font-size:0.62rem;padding:2px 8px">${CAT_ICON[ev.category] || "✨"} ${escapeHTML(ev.category)}</span>
            <h3 class="reel-title">${escapeHTML(ev.title)}</h3>
            <div class="reel-meta">
              <span>${aud.icon} ${escapeHTML(aud.short)}</span>
              <span>${countdownLabel(ev)}</span>
            </div>
            ${ev.prize ? `<div class="reel-prize">🏆 ${escapeHTML(ev.prize)}</div>` : ""}
          </div>
        </article>
      `;
    }).join("");

    track.querySelectorAll(".reel-card").forEach((card) => {
      card.addEventListener("click", (e) => {
        if (e.target.closest("[data-toggle-mute]")) return;
        openEventDetail(card.dataset.openDetail);
      });
    });
    wireMuteButtons(track);
    setupScrollAutoplay();
  }

  function wireMuteButtons(scope) {
    scope.querySelectorAll("[data-toggle-mute]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const container = btn.closest(".reel-card, .card-thumb");
        const video = container?.querySelector("video");
        if (!video) return;
        const willUnmute = video.muted;
        video.muted = !willUnmute;
        video.dataset.userUnmuted = willUnmute ? "true" : "false";
        btn.textContent = willUnmute ? "🔊" : "🔇";
        if (willUnmute) video.play().catch(() => {});
      });
    });
  }

  function renderSources() {
    const grid = document.getElementById("sourcesGrid");
    if (!grid) return;
    const s = state.sources;
    const cards = [
      { cls: "src-official", icon: "🏛️", name: "Official Website", desc: "drmgrdu.ac.in • Notices, academics & admissions", url: s.website, cta: "Visit Portal ↗" },
      { cls: "src-google", icon: "🔍", name: "Google Search", desc: "Latest reviews, campus news & Dr. M.G.R. info", url: s.google, cta: "Search Google ↗" },
      { cls: "src-insta", icon: "📸", name: "Instagram", desc: "Campus reels, RAIN fest photos & club highlights", url: s.instagram, cta: "Open Instagram ↗" },
      { cls: "src-youtube", icon: "▶️", name: "YouTube (@MGRERI)", desc: "Event replays, Techastra & cultural videos", url: s.youtube, cta: "Watch Videos ↗" },
      { cls: "src-maps", icon: "📍", name: "Main Campus Map", desc: "NH-4 Periyar E.V.R. Salai, Maduravoyal, Chennai", url: s.maps, cta: "Get Directions ↗" }
    ];
    grid.innerHTML = cards.map((c) => `
      <a class="source-card ${c.cls}" href="${escapeHTML(safeRegUrl(c.url) || "https://drmgrdu.ac.in/")}" target="_blank" rel="noopener noreferrer">
        <span class="src-icon">${c.icon}</span>
        <strong>${escapeHTML(c.name)}</strong>
        <small>${escapeHTML(c.desc)}</small>
        <span class="src-arrow">${escapeHTML(c.cta)}</span>
      </a>
    `).join("");
  }

  function renderCampusDirectory() {
    const vGrid = document.getElementById("campusVenuesGrid");
    const fGrid = document.getElementById("campusFacultiesGrid");
    const vList = document.getElementById("mgrVenuesList");
    const dList = document.getElementById("mgrDeptsList");

    const venues = window.MGR_CAMPUS_VENUES || [];
    const faculties = window.MGR_FACULTIES || [];

    if (vGrid) {
      vGrid.innerHTML = venues.map((v) => `
        <button type="button" class="venue-chip-btn" data-venue-filter="${escapeHTML(v.filter)}">
          <strong>📍 ${escapeHTML(v.name)}</strong>
          <small>${escapeHTML(v.note)}</small>
        </button>
      `).join("");
      vGrid.querySelectorAll("[data-venue-filter]").forEach((btn) => {
        btn.addEventListener("click", () => {
          state.category = "All";
          state.audience = "All";
          state.search = btn.dataset.venueFilter;
          document.getElementById("searchInput").value = state.search;
          document.getElementById("searchClearBtn").hidden = false;
          document.querySelectorAll(".aud-pill").forEach((b) => b.classList.toggle("active", b.dataset.audience === "All"));
          renderCategoryCounts();
          renderEvents();
          document.getElementById("eventsSection").scrollIntoView({ behavior: "smooth", block: "start" });
        });
      });
    }

    if (fGrid) {
      fGrid.innerHTML = faculties.map((f, idx) => `
        <span class="faculty-pill fp-${idx % 6}">${escapeHTML(f)}</span>
      `).join("");
    }

    if (vList) {
      vList.innerHTML = venues.map((v) => `<option value="${escapeHTML(v.name)}"></option>`).join("");
    }
    if (dList) {
      dList.innerHTML = faculties.map((f) => `<option value="${escapeHTML(f)}"></option>`).join("");
    }
  }

  function renderStats() {
    const upcoming = state.events.filter((ev) => daysUntil(ev.date) >= 0);
    const totalPrize = upcoming.reduce((sum, ev) => sum + (Number(ev.prizeNumeric) || 0), 0);
    const studentCount = upcoming.filter((ev) => ev.audience === "Students" || ev.audience === "Both").length;
    const staffCount = upcoming.filter((ev) => ev.audience === "Staff" || ev.audience === "Both").length;

    document.getElementById("statTotal").textContent = upcoming.length;
    document.getElementById("statPrize").textContent = totalPrize >= 1000 ? `₹${Math.round(totalPrize / 1000)}K+` : formatINR(totalPrize);
    document.getElementById("statStudents").textContent = studentCount;
    document.getElementById("statStaff").textContent = staffCount;
  }

  function renderCategoryCounts() {
    const cats = {
      All: state.events.length,
      Technical: state.events.filter((e) => e.category === "Technical").length,
      "Non-Technical": state.events.filter((e) => e.category === "Non-Technical").length,
      Sports: state.events.filter((e) => e.category === "Sports").length,
      Cultural: state.events.filter((e) => e.category === "Cultural").length,
      Workshop: state.events.filter((e) => e.category === "Workshop").length
    };
    document.getElementById("cntAll").textContent = `${cats.All} upcoming`;
    document.getElementById("cntTech").textContent = `${cats.Technical} upcoming`;
    document.getElementById("cntNonTech").textContent = `${cats["Non-Technical"]} upcoming`;
    document.getElementById("cntSports").textContent = `${cats.Sports} upcoming`;
    document.getElementById("cntCultural").textContent = `${cats.Cultural} upcoming`;
    document.getElementById("cntWorkshop").textContent = `${cats.Workshop} upcoming`;

    document.querySelectorAll(".ribbon-card").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.catJump === state.category);
    });
  }

  function renderTicker() {
    const track = document.getElementById("tickerTrack");
    const items = state.notifs.slice(0, 6);
    if (!items.length) {
      track.innerHTML = `<span class="ticker-item">🎉 Welcome to CampusPulse! Post an upcoming college event to alert everyone live.</span>`;
      return;
    }
    const html = items.map((n) => `
      <span class="ticker-item" data-event-id="${escapeHTML(n.eventId || "")}">
        <span class="t-tag">${escapeHTML(n.kind)}</span>
        <strong>${escapeHTML(n.title)}:</strong>
        <span>${escapeHTML(n.message)}</span>
      </span>
    `).join("");
    // Duplicate for seamless marquee loop
    track.innerHTML = html + html;
    track.querySelectorAll(".ticker-item").forEach((el) => {
      el.addEventListener("click", () => {
        if (el.dataset.eventId) openEventDetail(el.dataset.eventId);
      });
    });
  }

  let spotlightTimer = null;
  function renderHeroSpotlight() {
    const container = document.getElementById("heroSpotlight");
    const candidates = [...state.events]
      .filter((e) => daysUntil(e.date) >= 0)
      .sort((a, b) => (b.prizeNumeric || 0) - (a.prizeNumeric || 0));
    const ev = candidates[0] || state.events[0];
    if (!ev) {
      container.innerHTML = "";
      return;
    }
    const aud = AUDIENCE_META[ev.audience] || AUDIENCE_META.Students;
    const regUrl = safeRegUrl(ev.regLink);
    const isSub = state.subs.includes(ev.id);

    container.innerHTML = `
      <article class="spotlight-card">
        <div class="spotlight-media">
          <img src="${escapeHTML(safeUrl(ev.thumbnail) || "assets/hackathon.jpg")}" alt="${escapeHTML(ev.title)}" />
          <div class="spotlight-top-tags">
            <span class="spotlight-pill">🔥 Top Spotlight • ${escapeHTML(ev.category)}</span>
            <span class="spotlight-pill">${aud.icon} ${escapeHTML(aud.short)}</span>
          </div>
          <div class="spotlight-overlay-info">
            <div class="cat-badge cat-${escapeHTML(ev.category)}">${escapeHTML(ev.prize || "Upcoming Featured")}</div>
            <h3 class="spotlight-title">${escapeHTML(ev.title)}</h3>
            <div class="spotlight-meta">
              <span>📅 ${formatDateNice(ev.date)}</span>
              <span>📍 ${escapeHTML(ev.venue)}</span>
            </div>
          </div>
        </div>
        <div class="spotlight-body">
          <div class="countdown-row" id="spotlightCountdown">
            <div class="cd-box"><span class="cd-num" id="cdDays">00</span><span class="cd-lbl">Days</span></div>
            <div class="cd-box"><span class="cd-num" id="cdHours">00</span><span class="cd-lbl">Hours</span></div>
            <div class="cd-box"><span class="cd-num" id="cdMins">00</span><span class="cd-lbl">Mins</span></div>
            <div class="cd-box"><span class="cd-num" id="cdSecs">00</span><span class="cd-lbl">Secs</span></div>
          </div>
          <div class="spotlight-actions">
            ${regUrl
              ? `<a href="${escapeHTML(regUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-register btn-sm">Register Link ↗</a>`
              : `<button class="btn btn-disabled btn-sm" disabled>Link Soon</button>`}
            <button class="btn btn-outline btn-sm" data-open-detail="${escapeHTML(ev.id)}">Details</button>
            <button class="icon-btn-sm ${isSub ? "subscribed" : ""}" data-toggle-sub="${escapeHTML(ev.id)}" title="${isSub ? "Alert ON" : "Notify Me"}" style="width:36px;height:36px;${isSub ? "background:linear-gradient(135deg,#ff3d81,#ff7a00);color:#fff;border:none;" : ""}">
              🔔
            </button>
          </div>
        </div>
      </article>
    `;

    container.querySelector("[data-open-detail]")?.addEventListener("click", () => openEventDetail(ev.id));
    container.querySelector("[data-toggle-sub]")?.addEventListener("click", () => toggleSubscribe(ev.id));

    if (spotlightTimer) clearInterval(spotlightTimer);
    const updateCD = () => {
      const target = parseEventDateTime(ev.date, ev.startTime).getTime();
      const diff = Math.max(0, target - Date.now());
      const d = Math.floor(diff / 86400000);
      const h = Math.floor((diff % 86400000) / 3600000);
      const m = Math.floor((diff % 3600000) / 60000);
      const s = Math.floor((diff % 60000) / 1000);
      const set = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = String(v).padStart(2, "0"); };
      set("cdDays", d); set("cdHours", h); set("cdMins", m); set("cdSecs", s);
    };
    updateCD();
    spotlightTimer = setInterval(updateCD, 1000);
  }

  function renderEvents() {
    const list = getFilteredEvents();
    const gridEl = document.getElementById("gridViewContainer");
    const tlEl = document.getElementById("timelineViewContainer");
    const calEl = document.getElementById("calendarViewContainer");
    const emptyEl = document.getElementById("emptyState");
    const metaEl = document.getElementById("resultsMeta");

    const filterParts = [];
    if (state.category !== "All") filterParts.push(state.category);
    if (state.audience !== "All") filterParts.push(AUDIENCE_META[state.audience]?.short || state.audience);
    if (state.search.trim()) filterParts.push(`"${state.search.trim()}"`);

    metaEl.innerHTML = `
      <span>Showing <strong>${list.length}</strong> ${list.length === 1 ? "event" : "events"}${filterParts.length ? ` • Filtered by: ${escapeHTML(filterParts.join(" / "))}` : ""}</span>
      ${filterParts.length || state.sort === "saved" ? `<button class="text-btn" id="clearFiltersLink">Clear filters</button>` : `<span>🔔 <strong>${state.subs.length}</strong> alert reminders active</span>`}
    `;
    document.getElementById("clearFiltersLink")?.addEventListener("click", resetFilters);

    gridEl.hidden = state.view !== "grid";
    gridEl.style.display = state.view === "grid" ? "" : "none";
    tlEl.hidden = state.view !== "timeline";
    tlEl.style.display = state.view === "timeline" ? "" : "none";
    calEl.hidden = state.view !== "calendar";
    calEl.style.display = state.view === "calendar" ? "" : "none";

    if (state.view !== "calendar" && !list.length) {
      emptyEl.hidden = false;
      emptyEl.style.display = "";
      gridEl.innerHTML = "";
      tlEl.innerHTML = "";
      return;
    }
    emptyEl.hidden = true;
    emptyEl.style.display = "none";

    if (state.view === "grid") renderGrid(list, gridEl);
    else if (state.view === "timeline") renderTimeline(list, tlEl);
    else renderCalendar(calEl);
  }

  function renderGrid(list, container) {
    container.innerHTML = list.map((ev) => {
      const aud = AUDIENCE_META[ev.audience] || AUDIENCE_META.Students;
      const isSub = state.subs.includes(ev.id);
      const regUrl = safeRegUrl(ev.regLink);
      const photoCount = (ev.gallery || []).length;
      const vidUrl = safeVideoUrl(ev.videoUrl);
      const posterUrl = safeUrl(ev.thumbnail) || "assets/hackathon.jpg";
      const latestUpdate = (ev.updates || [])[0];

      return `
        <article class="event-card" data-id="${escapeHTML(ev.id)}">
          <div class="card-thumb" data-open-detail="${escapeHTML(ev.id)}">
            ${vidUrl
              ? `<video class="card-video" src="${escapeHTML(vidUrl)}" poster="${escapeHTML(posterUrl)}" muted loop playsinline preload="metadata" data-autoplay-muted="true"></video>`
              : `<img src="${escapeHTML(posterUrl)}" alt="${escapeHTML(ev.title)}" loading="lazy" />`}
            <div class="card-thumb-top">
              <div class="card-top-badges">
                <span class="cat-badge cat-${escapeHTML(ev.category)}">${CAT_ICON[ev.category] || "✨"} ${escapeHTML(ev.category)}</span>
                ${vidUrl ? `<span class="video-chip">🎬 REEL</span>` : ""}
                ${getStatusBadge(ev)}
              </div>
              <div style="display:flex;gap:6px;align-items:center">
                ${vidUrl ? `<button type="button" class="mute-toggle-btn" data-toggle-mute title="Mute / Unmute" aria-label="Toggle video sound">🔇</button>` : ""}
                <button class="card-bell-btn ${isSub ? "subscribed" : ""}" data-toggle-sub="${escapeHTML(ev.id)}" title="${isSub ? "Alert enabled — click to mute" : "Notify me about updates"}" aria-label="Toggle event alert">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="${isSub ? "currentColor" : "none"}" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>
                </button>
              </div>
            </div>
            <div class="card-thumb-bottom">
              <span class="countdown-chip">${countdownLabel(ev)}</span>
              ${photoCount > 1 ? `<span class="photo-count-chip">📷 ${photoCount}</span>` : ""}
            </div>
          </div>

          <div class="card-body">
            <h3 class="card-title" data-open-detail="${escapeHTML(ev.id)}">${escapeHTML(ev.title)}</h3>

            <div class="audience-row">
              <span class="aud-tag aud-tag-${escapeHTML(ev.audience)}">${aud.icon} ${escapeHTML(aud.label)}</span>
              <span class="dept-label">${escapeHTML(ev.organizer.split("&")[0].trim())}</span>
            </div>

            ${ev.prize ? `<div class="prize-banner"><span>🏆</span><span>${escapeHTML(ev.prize)}</span></div>` : ""}

            <div class="card-meta-list">
              <div class="meta-item">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
                <span><strong>${formatDateNice(ev.date)}</strong> • ${formatTime12(ev.startTime)} – ${formatTime12(ev.endTime)}</span>
              </div>
              <div class="meta-item">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>
                <span>${escapeHTML(ev.venue)}</span>
              </div>
            </div>

            ${latestUpdate ? `
              <div class="card-update-snippet">
                <strong>Latest Update (${relativeTime(latestUpdate.at)}):</strong> ${escapeHTML(latestUpdate.message)}
              </div>` : ""}

            <div class="card-footer">
              ${regUrl
                ? `<a href="${escapeHTML(regUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-register btn-sm">Register Now ↗</a>`
                : `<button class="btn btn-disabled btn-sm" disabled>Link Coming Soon</button>`}
              <button class="card-mini-btn" data-open-detail="${escapeHTML(ev.id)}" title="View full details & photos" aria-label="View details">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
              </button>
              <button class="card-mini-btn admin-only" data-edit-event="${escapeHTML(ev.id)}" title="Edit & push update alert" aria-label="Edit event">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
              </button>
              <button class="card-mini-btn del admin-only" data-delete-event="${escapeHTML(ev.id)}" title="Delete event" aria-label="Delete event">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/></svg>
              </button>
            </div>
          </div>
        </article>
      `;
    }).join("");

    wireCardActions(container);
    wireMuteButtons(container);
    setupScrollAutoplay();
  }

  function renderTimeline(list, container) {
    const groups = [
      { key: "today", label: "🔥 Happening Today & Live", items: [] },
      { key: "week", label: "📅 This Week (Next 7 Days)", items: [] },
      { key: "next", label: "🚀 Next 2 Weeks", items: [] },
      { key: "later", label: "🔮 Future Forecast", items: [] }
    ];

    list.forEach((ev) => {
      const d = daysUntil(ev.date);
      if (d <= 0) groups[0].items.push(ev);
      else if (d <= 7) groups[1].items.push(ev);
      else if (d <= 14) groups[2].items.push(ev);
      else groups[3].items.push(ev);
    });

    container.innerHTML = groups
      .filter((g) => g.items.length)
      .map((g) => `
        <div>
          <div class="timeline-group-header">
            <span class="timeline-group-pill ${g.key}">${g.label}</span>
            <small style="color:var(--text-soft);font-weight:700">${g.items.length} event(s)</small>
          </div>
          <div class="timeline-list">
            ${g.items.map((ev) => {
              const aud = AUDIENCE_META[ev.audience] || AUDIENCE_META.Students;
              const regUrl = safeRegUrl(ev.regLink);
              return `
                <div class="tl-item">
                  <img class="tl-thumb" src="${escapeHTML(safeUrl(ev.thumbnail) || "assets/hackathon.jpg")}" alt="${escapeHTML(ev.title)}" data-open-detail="${escapeHTML(ev.id)}" />
                  <div>
                    <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center">
                      <span class="cat-badge cat-${escapeHTML(ev.category)}">${escapeHTML(ev.category)}</span>
                      <span class="aud-tag aud-tag-${escapeHTML(ev.audience)}">${aud.icon} ${escapeHTML(aud.label)}</span>
                    </div>
                    <h4 class="tl-title" data-open-detail="${escapeHTML(ev.id)}">${escapeHTML(ev.title)}</h4>
                    <div class="tl-meta">
                      <span>📅 <strong>${formatDateNice(ev.date)}</strong> (${formatTime12(ev.startTime)})</span>
                      <span>📍 ${escapeHTML(ev.venue)}</span>
                      ${ev.prize ? `<span>🏆 <strong>${escapeHTML(ev.prize)}</strong></span>` : ""}
                    </div>
                  </div>
                  <div class="tl-actions">
                    ${regUrl
                      ? `<a href="${escapeHTML(regUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-register btn-sm">Register ↗</a>`
                      : `<button class="btn btn-disabled btn-sm" disabled>Link Soon</button>`}
                    <button class="btn btn-outline btn-sm" data-open-detail="${escapeHTML(ev.id)}">Details &amp; Photos</button>
                  </div>
                </div>
              `;
            }).join("")}
          </div>
        </div>
      `).join("");

    wireCardActions(container);
    wireMuteButtons(container);
    setupScrollAutoplay();
  }

  function renderCalendar(container) {
    const year = state.calYear;
    const month = state.calMonth;
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const monthLabel = new Date(year, month, 1).toLocaleDateString(undefined, { month: "long", year: "numeric" });
    const todayISO = offsetTodayISO();

    const filtered = getFilteredEvents();
    const byDate = {};
    filtered.forEach((ev) => {
      if (!byDate[ev.date]) byDate[ev.date] = [];
      byDate[ev.date].push(ev);
    });

    const dows = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    let cells = dows.map((d) => `<div class="cal-dow">${d}</div>`).join("");
    for (let i = 0; i < firstDay; i++) cells += `<div class="cal-cell empty"></div>`;

    for (let d = 1; d <= daysInMonth; d++) {
      const iso = `${year}-${String(month + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
      const dayEvents = byDate[iso] || [];
      const isToday = iso === todayISO;
      cells += `
        <div class="cal-cell ${isToday ? "today" : ""}" data-cal-date="${iso}">
          <span class="cal-day-num">${d}</span>
          ${dayEvents.slice(0, 2).map((ev) => `
            <span class="cal-ev-dot" style="background:${CAT_COLORS[ev.category] || CAT_COLORS.Technical}" title="${escapeHTML(ev.title)} (${escapeHTML(ev.audience)})">
              ${escapeHTML(ev.title)}
            </span>
          `).join("")}
          ${dayEvents.length > 2 ? `<small style="font-size:0.65rem;color:var(--primary);font-weight:800">+${dayEvents.length - 2} more</small>` : ""}
        </div>
      `;
    }

    container.innerHTML = `
      <div class="cal-header">
        <div class="cal-month-title">📅 ${monthLabel}</div>
        <div class="cal-nav">
          <button class="btn btn-outline btn-sm" id="calPrevBtn">← Prev</button>
          <button class="btn btn-outline btn-sm" id="calTodayBtn">Today</button>
          <button class="btn btn-outline btn-sm" id="calNextBtn">Next →</button>
        </div>
      </div>
      <div class="cal-grid">${cells}</div>
      <div id="calSelectedPanel" style="margin-top:18px"></div>
    `;

    document.getElementById("calPrevBtn").addEventListener("click", () => {
      state.calMonth--;
      if (state.calMonth < 0) { state.calMonth = 11; state.calYear--; }
      renderCalendar(container);
    });
    document.getElementById("calNextBtn").addEventListener("click", () => {
      state.calMonth++;
      if (state.calMonth > 11) { state.calMonth = 0; state.calYear++; }
      renderCalendar(container);
    });
    document.getElementById("calTodayBtn").addEventListener("click", () => {
      const now = new Date();
      state.calYear = now.getFullYear();
      state.calMonth = now.getMonth();
      state.calSelectedDate = todayISO;
      renderCalendar(container);
    });

    container.querySelectorAll("[data-cal-date]").forEach((cell) => {
      cell.addEventListener("click", () => {
        const iso = cell.dataset.calDate;
        const evs = byDate[iso] || [];
        const panel = document.getElementById("calSelectedPanel");
        if (!evs.length) {
          panel.innerHTML = `<div class="card-update-snippet">No events scheduled on <strong>${formatDateNice(iso)}</strong>. Click <strong>+ Post Event</strong> to add one!</div>`;
          return;
        }
        panel.innerHTML = `
          <h4 style="margin:0 0 10px">Events on ${formatDateNice(iso)} (${evs.length})</h4>
          <div class="timeline-list" style="margin-left:0;padding-left:14px">
            ${evs.map((ev) => {
              const aud = AUDIENCE_META[ev.audience] || AUDIENCE_META.Students;
              return `
                <div class="tl-item">
                  <img class="tl-thumb" src="${escapeHTML(safeUrl(ev.thumbnail) || "assets/hackathon.jpg")}" data-open-detail="${escapeHTML(ev.id)}" />
                  <div>
                    <span class="aud-tag aud-tag-${escapeHTML(ev.audience)}">${aud.icon} ${escapeHTML(aud.label)}</span>
                    <h4 class="tl-title" data-open-detail="${escapeHTML(ev.id)}">${escapeHTML(ev.title)}</h4>
                    <div class="tl-meta"><span>🕒 ${formatTime12(ev.startTime)}</span><span>📍 ${escapeHTML(ev.venue)}</span>${ev.prize ? `<span>🏆 ${escapeHTML(ev.prize)}</span>` : ""}</div>
                  </div>
                  <div class="tl-actions">
                    <button class="btn btn-primary btn-sm" data-open-detail="${escapeHTML(ev.id)}">View Event</button>
                  </div>
                </div>
              `;
            }).join("")}
          </div>
        `;
        wireCardActions(panel);
      });
    });
  }

  function offsetTodayISO() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }

  function wireCardActions(scope) {
    scope.querySelectorAll("[data-open-detail]").forEach((el) => {
      el.addEventListener("click", () => openEventDetail(el.dataset.openDetail));
    });
    scope.querySelectorAll("[data-toggle-sub]").forEach((el) => {
      el.addEventListener("click", (e) => {
        e.stopPropagation();
        toggleSubscribe(el.dataset.toggleSub);
      });
    });
    scope.querySelectorAll("[data-edit-event]").forEach((el) => {
      el.addEventListener("click", (e) => {
        e.stopPropagation();
        openEventForm(el.dataset.editEvent);
      });
    });
    scope.querySelectorAll("[data-delete-event]").forEach((el) => {
      el.addEventListener("click", (e) => {
        e.stopPropagation();
        deleteEvent(el.dataset.deleteEvent);
      });
    });
  }

  // ---------- Subscribe / Notify Me ----------
  function toggleSubscribe(eventId) {
    const ev = state.events.find((x) => x.id === eventId);
    if (!ev) return;
    const idx = state.subs.indexOf(eventId);
    if (idx === -1) {
      state.subs.push(eventId);
      showToast("Alert Reminder ON 🔔", `You'll get notified about updates to "${ev.title}" (${formatDateNice(ev.date)}).`, "reminder", ev.id);
    } else {
      state.subs.splice(idx, 1);
      showToast("Reminder Muted", `Alerts paused for "${ev.title}".`, "info");
    }
    saveState();
    renderHeroSpotlight();
    renderEvents();
  }

  // ---------- Event Detail Modal ----------
  function openEventDetail(eventId) {
    const ev = state.events.find((x) => x.id === eventId);
    if (!ev) return;
    const aud = AUDIENCE_META[ev.audience] || AUDIENCE_META.Students;
    const regUrl = safeRegUrl(ev.regLink);
    const isSub = state.subs.includes(ev.id);
    const gallery = Array.from(new Set([ev.thumbnail, ...(ev.gallery || [])].filter(Boolean)));

    const content = document.getElementById("detailModalContent");
    content.innerHTML = `
      <div class="detail-hero">
        <img src="${escapeHTML(safeUrl(ev.thumbnail) || "assets/hackathon.jpg")}" alt="${escapeHTML(ev.title)}" data-zoom-src="${escapeHTML(safeUrl(ev.thumbnail) || "assets/hackathon.jpg")}" />
        <div class="detail-hero-overlay">
          <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center">
            <span class="cat-badge cat-${escapeHTML(ev.category)}">${CAT_ICON[ev.category] || "✨"} ${escapeHTML(ev.category)}</span>
            <span class="spotlight-pill">${aud.icon} ${escapeHTML(aud.label)}</span>
            ${getStatusBadge(ev)}
          </div>
          <h2 id="detailModalTitle">${escapeHTML(ev.title)}</h2>
          <div class="spotlight-meta">
            <span>${countdownLabel(ev)}</span>
            <span>🏛️ ${escapeHTML(ev.organizer)}</span>
          </div>
        </div>
      </div>

      <div class="detail-body">
        <!-- External Registration Link CTA -->
        <div class="detail-reg-cta">
          <div style="flex:1;min-width:220px">
            <strong style="font-size:0.96rem">🔗 Direct Registration Link</strong>
            <p>${regUrl ? escapeHTML(regUrl) : "No external registration link added yet."}</p>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            ${regUrl ? `
              <a href="${escapeHTML(regUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-register btn-sm">Open Form ↗</a>
              <button type="button" class="btn btn-outline btn-sm" id="copyRegLinkBtn">Copy Link</button>
            ` : `<button type="button" class="btn btn-disabled btn-sm" disabled>Link Soon</button>`}
            <button type="button" class="btn ${isSub ? "btn-primary" : "btn-outline"} btn-sm" id="detailSubBtn">
              ${isSub ? "🔔 Alert ON" : "🔕 Notify Me"}
            </button>
          </div>
        </div>

        <!-- Core Event Details -->
        <div class="detail-info-grid">
          <div class="detail-box">
            <small>📅 Date &amp; Timing</small>
            <strong>${formatDateNice(ev.date)}</strong><br/>
            <span style="font-size:0.84rem;color:var(--text-muted)">${formatTime12(ev.startTime)} – ${formatTime12(ev.endTime)}</span>
          </div>
          <div class="detail-box">
            <small>📍 Venue / Location</small>
            <strong>${escapeHTML(ev.venue)}</strong>
          </div>
          <div class="detail-box">
            <small>🏆 Cash Prize / Perks</small>
            <strong style="color:#d97706">${escapeHTML(ev.prize || "Certificates & Participation Perks")}</strong>
          </div>
          <div class="detail-box">
            <small>⏳ Registration Deadline</small>
            <strong>${ev.deadline ? formatDateNice(ev.deadline) : "Until slots fill"}</strong>
          </div>
          <div class="detail-box">
            <small>👥 Eligibility (Staff / Non-Staff)</small>
            <strong>${aud.icon} ${escapeHTML(aud.label)}</strong>
          </div>
          <div class="detail-box">
            <small>📞 Contact / Coordinator</small>
            <strong>${escapeHTML(ev.contact || ev.organizer)}</strong>
          </div>
        </div>

        <div>
          <h4 style="margin:0 0 6px;font-family:var(--font-display)">About This Event</h4>
          <p style="margin:0;color:var(--text-muted);font-size:0.93rem;white-space:pre-line">${escapeHTML(ev.description)}</p>
        </div>

        ${(ev.highlights || []).length ? `
          <div class="detail-highlights">
            ${ev.highlights.map((h) => `<span class="hl-chip">✨ ${escapeHTML(h)}</span>`).join("")}
          </div>
        ` : ""}

        ${safeVideoUrl(ev.videoUrl) ? `
          <div>
            <h4 style="margin:0 0 8px;font-family:var(--font-display)">🎬 Event Poster &amp; Promo Video</h4>
            <div class="detail-media-grid">
              <div class="detail-media-card">
                <img src="${escapeHTML(safeUrl(ev.thumbnail) || "assets/hackathon.jpg")}" alt="Event poster" data-zoom-src="${escapeHTML(safeUrl(ev.thumbnail) || "assets/hackathon.jpg")}" />
                <small>🖼️ Official Event Poster (Click to zoom)</small>
              </div>
              <div class="detail-media-card">
                <video src="${escapeHTML(safeVideoUrl(ev.videoUrl))}" poster="${escapeHTML(safeUrl(ev.thumbnail) || "assets/hackathon.jpg")}" muted loop playsinline controls autoplay></video>
                <small>🎥 Promo Video (Starts muted — tap speaker for audio)</small>
              </div>
            </div>
          </div>
        ` : ""}

        ${gallery.length ? `
          <div>
            <h4 style="margin:0 0 8px;font-family:var(--font-display)">Event Photos &amp; Thumbnails</h4>
            <div class="detail-gallery">
              ${gallery.map((src) => `<img src="${escapeHTML(safeUrl(src))}" alt="Event photo" data-zoom-src="${escapeHTML(safeUrl(src))}" />`).join("")}
            </div>
          </div>
        ` : ""}

        <div>
          <h4 style="margin:0 0 8px;font-family:var(--font-display)">📢 Updates &amp; Alert History</h4>
          <div class="update-log">
            ${(ev.updates || []).length
              ? ev.updates.map((u) => `
                  <div class="update-log-item">
                    <strong>${escapeHTML(u.message)}</strong>
                    <small>${relativeTime(u.at)}</small>
                  </div>
                `).join("")
              : `<div style="font-size:0.83rem;color:var(--text-soft)">No updates posted yet. Enable <strong>Notify Me</strong> to get alerted if venue, timing, or prize changes!</div>`
            }
          </div>
        </div>

        <div class="form-footer admin-only" style="padding-top:14px">
          <button type="button" class="btn btn-outline btn-sm" id="detailEditBtn">✏️ Edit / Post Update Alert</button>
          <button type="button" class="text-btn danger" id="detailDeleteBtn">Delete Event</button>
        </div>
      </div>
    `;

    document.getElementById("detailModalBackdrop").hidden = false;
    document.body.style.overflow = "hidden";

    document.getElementById("detailSubBtn")?.addEventListener("click", () => {
      toggleSubscribe(ev.id);
      openEventDetail(ev.id);
    });
    document.getElementById("copyRegLinkBtn")?.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(regUrl);
        showToast("Link Copied! 🔗", "Share this registration link anywhere.", "info");
      } catch {
        showToast("Copy Failed", regUrl, "info");
      }
    });
    document.getElementById("detailEditBtn")?.addEventListener("click", () => {
      closeDetailModal();
      openEventForm(ev.id);
    });
    document.getElementById("detailDeleteBtn")?.addEventListener("click", () => {
      closeDetailModal();
      deleteEvent(ev.id);
    });
    content.querySelectorAll("[data-zoom-src]").forEach((img) => {
      img.addEventListener("click", () => openLightbox(img.dataset.zoomSrc));
    });
  }

  function closeDetailModal() {
    document.getElementById("detailModalBackdrop").hidden = true;
    document.body.style.overflow = "";
  }

  function openLightbox(src) {
    document.getElementById("lightboxImg").src = src;
    document.getElementById("photoLightbox").hidden = false;
  }

  // ---------- Add / Edit Event Modal (Registration Link ONLY) ----------
  function renderPresetThumbPicker(selectedSrc) {
    const wrap = document.getElementById("presetThumbs");
    wrap.innerHTML = window.PRESET_THUMBNAILS.map((p) => `
      <button type="button" class="preset-thumb-btn ${selectedSrc === p.src ? "selected" : ""}" data-preset-src="${p.src}" title="${p.label}">
        <img src="${p.src}" alt="${p.label}" />
      </button>
    `).join("");

    wrap.querySelectorAll("[data-preset-src]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const src = btn.dataset.presetSrc;
        document.getElementById("evThumbnailUrl").value = src;
        updateThumbPreview(src);
        wrap.querySelectorAll(".preset-thumb-btn").forEach((b) => b.classList.remove("selected"));
        btn.classList.add("selected");
      });
    });
  }

  function updateThumbPreview(src) {
    const wrap = document.getElementById("thumbPreviewWrap");
    const img = document.getElementById("thumbPreviewImg");
    const safe = safeUrl(src);
    if (safe) {
      img.src = safe;
      wrap.hidden = false;
    } else {
      wrap.hidden = true;
    }
  }

  function updateVideoPreview(src) {
    const wrap = document.getElementById("videoPreviewWrap");
    const player = document.getElementById("videoPreviewPlayer");
    const clearBtn = document.getElementById("clearVideoBtn");
    const safe = safeVideoUrl(src);
    if (safe) {
      player.src = safe;
      player.muted = true;
      player.play().catch(() => {});
      wrap.hidden = false;
      clearBtn.hidden = false;
    } else {
      player.pause();
      player.removeAttribute("src");
      wrap.hidden = true;
      clearBtn.hidden = true;
    }
  }

  function renderExtraPhotosStrip() {
    const strip = document.getElementById("extraPhotosStrip");
    strip.innerHTML = state.formExtraPhotos.map((src, i) => `
      <div class="extra-photo-item">
        <img src="${escapeHTML(safeUrl(src))}" alt="Extra event photo ${i + 1}" />
        <button type="button" class="extra-photo-remove" data-rm-extra="${i}" title="Remove photo">✕</button>
      </div>
    `).join("");
    strip.querySelectorAll("[data-rm-extra]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.formExtraPhotos.splice(Number(btn.dataset.rmExtra), 1);
        renderExtraPhotosStrip();
      });
    });
  }

  function openEventForm(eventId = null) {
    if (!isAdmin()) {
      openRoleModal(true);
      showToast("Admin Access Required", "Please log in as Admin to post or edit events.", "info");
      return;
    }
    const isEdit = Boolean(eventId);
    const ev = isEdit ? state.events.find((e) => e.id === eventId) : null;
    const form = document.getElementById("eventForm");
    form.reset();

    document.getElementById("eventFormEyebrow").textContent = isEdit ? "Update Event & Alert Everyone" : "Organizer Studio";
    document.getElementById("eventFormTitle").textContent = isEdit ? "Edit Event & Push Live Update" : "Post New Upcoming Event";
    document.getElementById("submitEventBtn").textContent = isEdit ? "📢 Save Changes & Alert Everyone" : "🚀 Publish Event & Notify Everyone";
    document.getElementById("updateNoteBox").hidden = !isEdit;
    document.getElementById("evUpdateNote").value = "";

    document.getElementById("evId").value = ev ? ev.id : "";
    document.getElementById("evRegLink").value = ev ? (ev.regLink || "") : "";
    document.getElementById("evTitle").value = ev ? ev.title : "";
    document.getElementById("evCategory").value = ev ? ev.category : "Technical";
    document.getElementById("evAudience").value = ev ? ev.audience : "Students";
    document.getElementById("evDate").value = ev ? ev.date : offsetFutureISO(3);
    document.getElementById("evDeadline").value = ev ? (ev.deadline || "") : offsetFutureISO(2);
    document.getElementById("evStartTime").value = ev ? ev.startTime : "10:00";
    document.getElementById("evEndTime").value = ev ? ev.endTime : "16:00";
    document.getElementById("evVenue").value = ev ? ev.venue : "";
    document.getElementById("evPrize").value = ev ? (ev.prize || "") : "";
    document.getElementById("evPrizeNumeric").value = ev ? (ev.prizeNumeric || "") : "";
    document.getElementById("evStatus").value = ev ? ev.status : "Upcoming";
    document.getElementById("evOrganizer").value = ev ? ev.organizer : "";
    document.getElementById("evContact").value = ev ? (ev.contact || "") : "";
    document.getElementById("evDescription").value = ev ? ev.description : "";
    document.getElementById("evHighlights").value = ev ? (ev.highlights || []).join(", ") : "";

    const thumb = ev ? ev.thumbnail : "assets/hackathon.jpg";
    document.getElementById("evThumbnailUrl").value = thumb;
    updateThumbPreview(thumb);
    renderPresetThumbPicker(thumb);

    const vid = ev ? (ev.videoUrl || "") : "";
    document.getElementById("evVideoUrl").value = vid;
    updateVideoPreview(vid);

    state.formExtraPhotos = ev ? [...(ev.gallery || []).filter((g) => g !== thumb)] : [];
    renderExtraPhotosStrip();

    document.getElementById("eventFormBackdrop").hidden = false;
    document.body.style.overflow = "hidden";
  }

  function offsetFutureISO(days) {
    const d = new Date();
    d.setDate(d.getDate() + days);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }

  function closeEventForm() {
    document.getElementById("eventFormBackdrop").hidden = true;
    document.body.style.overflow = "";
  }

  // Compress uploaded photo to fit smoothly in localStorage
  function compressImageFile(file, maxWidth = 960, quality = 0.78) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement("canvas");
          const scale = Math.min(1, maxWidth / img.width);
          canvas.width = Math.round(img.width * scale);
          canvas.height = Math.round(img.height * scale);
          const ctx = canvas.getContext("2d");
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          resolve(canvas.toDataURL("image/jpeg", quality));
        };
        img.onerror = reject;
        img.src = e.target.result;
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  function handleEventSubmit(e) {
    e.preventDefault();
    if (!isAdmin()) {
      showToast("Admin Access Required", "Only Admins can publish or update events.", "info");
      return;
    }
    const id = document.getElementById("evId").value;
    const rawReg = document.getElementById("evRegLink").value.trim();
    const regLink = rawReg ? safeRegUrl(rawReg) : "";

    if (rawReg && !regLink) {
      showToast("Invalid Registration Link", "Please paste a valid link starting with https:// or http://", "info");
      return;
    }

    const thumbVal = document.getElementById("evThumbnailUrl").value.trim() || "assets/hackathon.jpg";
    const payload = {
      title: document.getElementById("evTitle").value.trim(),
      category: document.getElementById("evCategory").value,
      audience: document.getElementById("evAudience").value,
      date: document.getElementById("evDate").value,
      deadline: document.getElementById("evDeadline").value,
      startTime: document.getElementById("evStartTime").value,
      endTime: document.getElementById("evEndTime").value,
      venue: document.getElementById("evVenue").value.trim(),
      prize: document.getElementById("evPrize").value.trim(),
      prizeNumeric: Number(document.getElementById("evPrizeNumeric").value) || extractPrizeNumber(document.getElementById("evPrize").value),
      status: document.getElementById("evStatus").value,
      organizer: document.getElementById("evOrganizer").value.trim(),
      contact: document.getElementById("evContact").value.trim(),
      regLink,
      description: document.getElementById("evDescription").value.trim(),
      highlights: document.getElementById("evHighlights").value.split(",").map((s) => s.trim()).filter(Boolean),
      thumbnail: thumbVal,
      videoUrl: safeVideoUrl(document.getElementById("evVideoUrl").value),
      gallery: Array.from(new Set([thumbVal, ...state.formExtraPhotos]))
    };

    if (id) {
      const idx = state.events.findIndex((x) => x.id === id);
      if (idx === -1) return;
      const old = state.events[idx];
      const changes = [];
      if (old.venue !== payload.venue) changes.push(`Venue: ${old.venue} → ${payload.venue}`);
      if (old.date !== payload.date) changes.push(`Date: ${formatDateNice(old.date)} → ${formatDateNice(payload.date)}`);
      if (old.startTime !== payload.startTime || old.endTime !== payload.endTime) {
        changes.push(`Timing: ${formatTime12(old.startTime)} → ${formatTime12(payload.startTime)}`);
      }
      if (old.prize !== payload.prize) changes.push(`Prize updated: ${payload.prize || "Updated"}`);
      if (old.audience !== payload.audience) changes.push(`Audience: ${AUDIENCE_META[payload.audience].short}`);
      if (old.regLink !== payload.regLink) changes.push(`Registration link updated`);
      if (old.status !== payload.status) changes.push(`Status: ${payload.status}`);

      const customNote = document.getElementById("evUpdateNote").value.trim();
      const summary = [customNote, changes.join(" • ")].filter(Boolean).join(" — ") || "Event details have been refreshed.";

      const updated = {
        ...old,
        ...payload,
        updatedAt: Date.now(),
        updates: [{ at: Date.now(), message: summary }, ...(old.updates || [])]
      };
      state.events[idx] = updated;
      saveState();
      closeEventForm();
      renderAll();

      pushNotification({
        kind: "update",
        eventId: updated.id,
        title: `Update: ${updated.title}`,
        message: summary,
        thumb: updated.thumbnail,
        category: updated.category,
        audience: updated.audience
      });
    } else {
      const newEvent = {
        id: "ev-" + Date.now(),
        ...payload,
        updatedAt: Date.now(),
        updates: [{ at: Date.now(), message: "New event published! Check details and register via the external link." }]
      };
      state.events.unshift(newEvent);
      saveState();
      closeEventForm();
      renderAll();

      const aud = AUDIENCE_META[newEvent.audience];
      pushNotification({
        kind: newEvent.prizeNumeric >= 20000 ? "prize" : "new",
        eventId: newEvent.id,
        title: `New Event: ${newEvent.title}`,
        message: `${newEvent.category} • ${aud.short} • ${formatDateNice(newEvent.date)} at ${newEvent.venue}${newEvent.prize ? ` • ${newEvent.prize}` : ""}`,
        thumb: newEvent.thumbnail,
        category: newEvent.category,
        audience: newEvent.audience
      });
    }
  }

  function extractPrizeNumber(text = "") {
    const clean = text.replace(/,/g, "");
    const m = clean.match(/(\d{3,})/);
    return m ? Number(m[1]) : 0;
  }

  function deleteEvent(eventId) {
    if (!isAdmin()) {
      openRoleModal(true);
      showToast("Admin Access Required", "Please log in as Admin to delete events.", "info");
      return;
    }
    const ev = state.events.find((x) => x.id === eventId);
    if (!ev) return;
    if (!confirm(`Delete "${ev.title}" from the event forecast?`)) return;
    state.events = state.events.filter((x) => x.id !== eventId);
    state.subs = state.subs.filter((id) => id !== eventId);
    saveState();
    renderAll();
    showToast("Event Removed", `"${ev.title}" was deleted from the forecast.`, "info");
  }

  // ---------- Notification Drawer ----------
  function renderNotifBadge() {
    const unread = state.notifs.filter((n) => !n.read).length;
    const badge = document.getElementById("notifBadge");
    badge.textContent = unread > 99 ? "99+" : unread;
    badge.classList.toggle("zero", unread === 0);
    document.getElementById("notifSubtitle").textContent = unread
      ? `${unread} unread alert${unread === 1 ? "" : "s"} across campus`
      : "You're all caught up on event alerts!";
  }

  function renderNotifDrawer() {
    const listEl = document.getElementById("notifList");
    let items = state.notifs;
    if (state.notifTab !== "all") {
      items = items.filter((n) => n.kind === state.notifTab || (state.notifTab === "new" && n.kind === "prize"));
    }

    if (!items.length) {
      listEl.innerHTML = `<div style="text-align:center;padding:40px 16px;color:var(--text-soft)">🔔 No alerts in this tab yet.</div>`;
      return;
    }

    const labels = { update: "Updated", new: "New Event", reminder: "Reminder", prize: "Prize Alert" };
    listEl.innerHTML = items.map((n) => `
      <div class="notif-item ${n.read ? "" : "unread"}" data-nid="${escapeHTML(n.id)}" data-eid="${escapeHTML(n.eventId || "")}">
        <img class="notif-thumb" src="${escapeHTML(safeUrl(n.thumb) || "assets/hackathon.jpg")}" alt="" />
        <div class="notif-content">
          <span class="notif-kind nk-${escapeHTML(n.kind)}">${labels[n.kind] || "Alert"}</span>
          <p class="notif-title">${escapeHTML(n.title)}</p>
          <p class="notif-msg">${escapeHTML(n.message)}</p>
          <span class="notif-time">${relativeTime(n.timestamp)}</span>
        </div>
      </div>
    `).join("");

    listEl.querySelectorAll(".notif-item").forEach((el) => {
      el.addEventListener("click", () => {
        const nid = el.dataset.nid;
        const found = state.notifs.find((x) => x.id === nid);
        if (found) found.read = true;
        saveState();
        renderNotifBadge();
        renderNotifDrawer();
        if (el.dataset.eid) {
          closeNotifDrawer();
          openEventDetail(el.dataset.eid);
        }
      });
    });
  }

  function openNotifDrawer() {
    document.getElementById("notifOverlay").hidden = false;
    const d = document.getElementById("notifDrawer");
    d.classList.add("open");
    d.setAttribute("aria-hidden", "false");
  }

  function closeNotifDrawer() {
    document.getElementById("notifOverlay").hidden = true;
    const d = document.getElementById("notifDrawer");
    d.classList.remove("open");
    d.setAttribute("aria-hidden", "true");
  }

  // ---------- Alert Preferences ----------
  function openPrefsModal() {
    document.getElementById("prefToasts").checked = state.prefs.toasts;
    document.getElementById("prefSound").checked = state.prefs.sound;
    document.querySelectorAll("#prefCategories input").forEach((cb) => {
      cb.checked = state.prefs.categories.includes(cb.value);
    });
    document.querySelectorAll("#prefAudiences input").forEach((cb) => {
      cb.checked = state.prefs.audiences.includes(cb.value);
    });
    updateBrowserPushBtn();
    document.getElementById("prefsModalBackdrop").hidden = false;
  }

  function updateBrowserPushBtn() {
    const btn = document.getElementById("browserPushBtn");
    if (!("Notification" in window)) {
      btn.textContent = "Unsupported";
      btn.disabled = true;
    } else if (Notification.permission === "granted") {
      btn.textContent = "Enabled ✓";
      btn.disabled = true;
    } else if (Notification.permission === "denied") {
      btn.textContent = "Blocked in Browser";
      btn.disabled = true;
    } else {
      btn.textContent = "Enable";
      btn.disabled = false;
    }
  }

  async function requestBrowserPush() {
    if (!("Notification" in window)) {
      showToast("In-App Alerts Active", "Browser notifications aren't supported here — live popups will still work!", "info");
      return;
    }
    if (Notification.permission === "granted") {
      showToast("Alerts Already Active! 🔔", "You're already subscribed to live college event alerts.", "new");
      return;
    }
    const perm = await Notification.requestPermission();
    updateBrowserPushBtn();
    if (perm === "granted") {
      showToast("Browser Alerts Enabled! 🎉", "You'll receive instant alerts for Dr. M.G.R. University events & updates.", "new");
      sendBrowserNotification("MGR EventPulse Alerts Activated!", "You'll now receive live Maduravoyal campus event updates.");
    } else {
      showToast("In-App Alerts Active", "No problem! You'll still see live toast alerts & the notification center here.", "info");
    }
  }

  function sendDemoAlert() {
    const sample = state.events[0] || window.DEFAULT_EVENTS[0];
    pushNotification({
      kind: "update",
      eventId: sample.id,
      title: `LIVE UPDATE: ${sample.title}`,
      message: `Venue confirmed: ${sample.venue} • Timing: ${formatTime12(sample.startTime)} • Prize: ${sample.prize || "Certificates"}`,
      thumb: sample.thumbnail,
      category: sample.category,
      audience: sample.audience
    });
  }

  // ---------- Filters Reset ----------
  function resetFilters() {
    state.category = "All";
    state.audience = "All";
    state.search = "";
    state.sort = "soonest";
    document.getElementById("searchInput").value = "";
    document.getElementById("searchClearBtn").hidden = true;
    document.getElementById("sortSelect").value = "soonest";
    document.querySelectorAll(".aud-pill").forEach((b) => b.classList.toggle("active", b.dataset.audience === "All"));
    document.querySelectorAll(".nav-link, .mnav-link").forEach((l) => l.classList.toggle("active", l.dataset.nav === "all"));
    renderCategoryCounts();
    renderEvents();
  }

  // ---------- Theme ----------
  function initTheme() {
    const saved = localStorage.getItem(STORAGE_KEYS.theme) || "light";
    document.documentElement.setAttribute("data-theme", saved);
  }

  // ---------- Role Access / Login / Admin Modals ----------
  function openRoleModal(defaultAdmin = false) {
    const modal = document.getElementById("roleModalBackdrop");
    const chooseStudent = document.getElementById("chooseStudentCard");
    const chooseAdmin = document.getElementById("chooseAdminCard");
    const loginForm = document.getElementById("adminLoginForm");
    const studentArea = document.getElementById("studentContinueArea");
    const err = document.getElementById("adminLoginError");
    err.hidden = true;

    const showAdminTab = (on) => {
      chooseAdmin.classList.toggle("active", on);
      chooseStudent.classList.toggle("active", !on);
      loginForm.hidden = !on;
      loginForm.style.display = on ? "" : "none";
      studentArea.hidden = on;
      studentArea.style.display = on ? "none" : "";
    };
    showAdminTab(defaultAdmin || !isAdmin());
    modal.hidden = false;
    document.body.style.overflow = "hidden";
  }

  function closeRoleModal() {
    document.getElementById("roleModalBackdrop").hidden = true;
    document.body.style.overflow = "";
  }

  function openAdminSettings() {
    if (!isAdmin()) { openRoleModal(true); return; }
    document.getElementById("setAdminPass").value = state.adminPass;
    document.getElementById("setInstagramUrl").value = state.sources.instagram || "";
    document.getElementById("setYoutubeUrl").value = state.sources.youtube || "";
    document.getElementById("setWebsiteUrl").value = state.sources.website || "";
    document.getElementById("setMapsUrl").value = state.sources.maps || "";
    document.getElementById("adminSettingsBackdrop").hidden = false;
    document.body.style.overflow = "hidden";
  }

  // ---------- Event Wiring ----------
  function bindEvents() {
    // Role Switcher & Admin Banner Buttons
    document.getElementById("roleSwitchBtn").addEventListener("click", () => openRoleModal(!isAdmin()));
    document.getElementById("footerRoleBtn").addEventListener("click", () => openRoleModal(!isAdmin()));
    document.getElementById("closeRoleModalBtn").addEventListener("click", closeRoleModal);
    document.getElementById("roleModalBackdrop").addEventListener("click", (e) => {
      if (e.target.id === "roleModalBackdrop") closeRoleModal();
    });
    document.getElementById("chooseStudentCard").addEventListener("click", () => {
      document.getElementById("chooseStudentCard").classList.add("active");
      document.getElementById("chooseAdminCard").classList.remove("active");
      const lf = document.getElementById("adminLoginForm");
      const sa = document.getElementById("studentContinueArea");
      lf.hidden = true;
      lf.style.display = "none";
      sa.hidden = false;
      sa.style.display = "";
    });
    document.getElementById("chooseAdminCard").addEventListener("click", () => {
      document.getElementById("chooseAdminCard").classList.add("active");
      document.getElementById("chooseStudentCard").classList.remove("active");
      const lf = document.getElementById("adminLoginForm");
      const sa = document.getElementById("studentContinueArea");
      lf.hidden = false;
      lf.style.display = "";
      sa.hidden = true;
      sa.style.display = "none";
      document.getElementById("adminPassInput").focus();
    });
    document.getElementById("stayStudentBtn").addEventListener("click", () => {
      setRole("student");
      closeRoleModal();
      showToast("Student Access Active 🎓", "You're browsing in Student / Staff Viewer mode.", "info");
    });
    document.getElementById("adminLoginForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const user = document.getElementById("adminUserInput").value.trim().toLowerCase();
      const pass = document.getElementById("adminPassInput").value;
      const err = document.getElementById("adminLoginError");
      if (user === "admin" && pass === state.adminPass) {
        err.hidden = true;
        document.getElementById("adminPassInput").value = "";
        setRole("admin");
        closeRoleModal();
        showToast("Admin Access Unlocked 🛡️", "You can now post, edit, delete events & send campus alerts!", "new");
      } else {
        err.textContent = "Invalid username or passcode. Demo login: admin / admin@123";
        err.hidden = false;
      }
    });

    document.getElementById("adminPostBtn").addEventListener("click", () => openEventForm());
    document.getElementById("adminLogoutBtn").addEventListener("click", () => {
      setRole("student");
      showToast("Logged Out", "Switched back to Student Access mode.", "info");
    });

    // Broadcast Announcement (Admin Only)
    document.getElementById("adminBroadcastBtn").addEventListener("click", () => {
      if (!isAdmin()) { openRoleModal(true); return; }
      document.getElementById("broadcastForm").reset();
      document.getElementById("broadcastModalBackdrop").hidden = false;
      document.body.style.overflow = "hidden";
    });
    document.getElementById("closeBroadcastBtn").addEventListener("click", () => {
      document.getElementById("broadcastModalBackdrop").hidden = true;
      document.body.style.overflow = "";
    });
    document.getElementById("broadcastForm").addEventListener("submit", (e) => {
      e.preventDefault();
      if (!isAdmin()) return;
      const kind = document.getElementById("bcKind").value;
      const title = document.getElementById("bcTitle").value.trim();
      const message = document.getElementById("bcMessage").value.trim();
      pushNotification({ kind, title, message, thumb: "assets/hackathon.jpg" });
      document.getElementById("broadcastModalBackdrop").hidden = true;
      document.body.style.overflow = "";
    });

    // Admin Settings & Sources Editor
    document.getElementById("adminSettingsBtn").addEventListener("click", openAdminSettings);
    document.getElementById("editSourcesBtn").addEventListener("click", openAdminSettings);
    document.getElementById("closeAdminSettingsBtn").addEventListener("click", () => {
      document.getElementById("adminSettingsBackdrop").hidden = true;
      document.body.style.overflow = "";
    });
    document.getElementById("adminSettingsForm").addEventListener("submit", (e) => {
      e.preventDefault();
      if (!isAdmin()) return;
      const newPass = document.getElementById("setAdminPass").value.trim();
      if (newPass.length < 4) {
        showToast("Passcode Too Short", "Use at least 4 characters.", "info");
        return;
      }
      state.adminPass = newPass;
      state.sources.instagram = document.getElementById("setInstagramUrl").value.trim() || window.MGR_DEFAULT_SOURCES.instagram;
      state.sources.youtube = document.getElementById("setYoutubeUrl").value.trim() || window.MGR_DEFAULT_SOURCES.youtube;
      state.sources.website = document.getElementById("setWebsiteUrl").value.trim() || window.MGR_DEFAULT_SOURCES.website;
      state.sources.maps = document.getElementById("setMapsUrl").value.trim() || window.MGR_DEFAULT_SOURCES.maps;
      saveState();
      renderSources();
      document.getElementById("adminSettingsBackdrop").hidden = true;
      document.body.style.overflow = "";
      showToast("Admin Settings Saved ✅", "Passcode and official social links updated.", "new");
    });

    // Theme toggle
    document.getElementById("themeToggleBtn").addEventListener("click", () => {
      const next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
      document.documentElement.setAttribute("data-theme", next);
      localStorage.setItem(STORAGE_KEYS.theme, next);
    });

    // Ticker close
    document.getElementById("tickerCloseBtn").addEventListener("click", () => {
      document.getElementById("alertTicker").classList.add("hidden");
    });

    // Desktop & Mobile quick nav filters
    document.querySelectorAll(".nav-link, .mnav-link").forEach((link) => {
      link.addEventListener("click", () => {
        const nav = link.dataset.nav;
        document.querySelectorAll(".nav-link, .mnav-link").forEach((l) => l.classList.toggle("active", l.dataset.nav === nav));
        if (nav === "about") return;
        if (nav === "all") {
          state.category = "All";
          state.audience = "All";
        } else if (nav === "staff") {
          state.category = "All";
          state.audience = "Staff";
        } else {
          state.category = nav;
          state.audience = "All";
        }
        document.querySelectorAll(".aud-pill").forEach((b) => b.classList.toggle("active", b.dataset.audience === state.audience));
        renderCategoryCounts();
        renderEvents();
      });
    });

    // Category ribbon
    document.querySelectorAll(".ribbon-card").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.category = btn.dataset.catJump;
        renderCategoryCounts();
        renderEvents();
        document.getElementById("eventsSection").scrollIntoView({ behavior: "smooth", block: "start" });
      });
    });

    // Audience pills
    document.querySelectorAll(".aud-pill").forEach((pill) => {
      pill.addEventListener("click", () => {
        state.audience = pill.dataset.audience;
        document.querySelectorAll(".aud-pill").forEach((b) => b.classList.remove("active"));
        pill.classList.add("active");
        renderEvents();
      });
    });

    // Search
    const searchInput = document.getElementById("searchInput");
    const clearBtn = document.getElementById("searchClearBtn");
    searchInput.addEventListener("input", () => {
      state.search = searchInput.value;
      clearBtn.hidden = !state.search;
      renderEvents();
    });
    clearBtn.addEventListener("click", () => {
      searchInput.value = "";
      state.search = "";
      clearBtn.hidden = true;
      renderEvents();
    });

    // Sort
    document.getElementById("sortSelect").addEventListener("change", (e) => {
      state.sort = e.target.value;
      renderEvents();
    });

    // View switcher
    document.querySelectorAll(".view-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.view = btn.dataset.view;
        document.querySelectorAll(".view-btn").forEach((b) => {
          const active = b === btn;
          b.classList.toggle("active", active);
          b.setAttribute("aria-selected", String(active));
        });
        renderEvents();
      });
    });

    // Empty reset
    document.getElementById("emptyResetBtn").addEventListener("click", resetFilters);

    // Notification drawer
    document.getElementById("notifBellBtn").addEventListener("click", openNotifDrawer);
    document.getElementById("closeNotifBtn").addEventListener("click", closeNotifDrawer);
    document.getElementById("notifOverlay").addEventListener("click", closeNotifDrawer);
    document.getElementById("markAllReadBtn").addEventListener("click", () => {
      state.notifs.forEach((n) => (n.read = true));
      saveState();
      renderNotifBadge();
      renderNotifDrawer();
    });
    document.getElementById("clearNotifsBtn").addEventListener("click", () => {
      state.notifs = [];
      saveState();
      renderNotifBadge();
      renderNotifDrawer();
      renderTicker();
    });
    document.getElementById("sendTestNotifBtn").addEventListener("click", sendDemoAlert);
    document.getElementById("footerTestAlertBtn").addEventListener("click", sendDemoAlert);
    document.getElementById("enableAlertsHeroBtn").addEventListener("click", requestBrowserPush);

    document.querySelectorAll(".notif-tab").forEach((tab) => {
      tab.addEventListener("click", () => {
        state.notifTab = tab.dataset.ntab;
        document.querySelectorAll(".notif-tab").forEach((t) => t.classList.toggle("active", t === tab));
        renderNotifDrawer();
      });
    });

    // Post / Edit event modal
    document.getElementById("addEventBtn").addEventListener("click", () => openEventForm());
    document.getElementById("addReelQuickBtn")?.addEventListener("click", () => openEventForm());
    document.getElementById("closeEventFormBtn").addEventListener("click", closeEventForm);
    document.getElementById("cancelEventFormBtn").addEventListener("click", closeEventForm);
    document.getElementById("eventForm").addEventListener("submit", handleEventSubmit);
    document.getElementById("eventFormBackdrop").addEventListener("click", (e) => {
      if (e.target.id === "eventFormBackdrop") closeEventForm();
    });

    // Thumbnail URL & file upload
    document.getElementById("evThumbnailUrl").addEventListener("input", (e) => updateThumbPreview(e.target.value));

    // Promo Video URL & file upload
    document.getElementById("evVideoUrl").addEventListener("input", (e) => updateVideoPreview(e.target.value));
    document.getElementById("clearVideoBtn").addEventListener("click", () => {
      document.getElementById("evVideoUrl").value = "";
      updateVideoPreview("");
    });
    document.getElementById("evVideoFile").addEventListener("change", (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      if (file.size > 3.2 * 1024 * 1024) {
        showToast("Video Too Large for Browser Storage", "Please paste a direct .mp4 URL (or use a clip under 3 MB) for fast mobile loading.", "info");
        e.target.value = "";
        return;
      }
      const reader = new FileReader();
      reader.onload = (ev) => {
        const dataUrl = ev.target.result;
        document.getElementById("evVideoUrl").value = dataUrl;
        updateVideoPreview(dataUrl);
        showToast("Promo Video Ready 🎬", "It will autoplay muted as students scroll down!", "new");
      };
      reader.onerror = () => showToast("Upload Error", "Could not read that video file.", "info");
      reader.readAsDataURL(file);
    });
    document.getElementById("evThumbnailFile").addEventListener("change", async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        const dataUrl = await compressImageFile(file);
        document.getElementById("evThumbnailUrl").value = dataUrl;
        updateThumbPreview(dataUrl);
        document.querySelectorAll(".preset-thumb-btn").forEach((b) => b.classList.remove("selected"));
      } catch {
        showToast("Upload Error", "Could not read that image file.", "info");
      }
    });

    // Extra gallery photos
    document.getElementById("addExtraPhotoBtn").addEventListener("click", () => {
      const input = document.getElementById("evExtraPhotoUrl");
      const val = safeUrl(input.value);
      if (!val) {
        showToast("Invalid Image URL", "Please enter a valid http(s) image URL.", "info");
        return;
      }
      state.formExtraPhotos.push(val);
      input.value = "";
      renderExtraPhotosStrip();
    });
    document.getElementById("evExtraPhotoFile").addEventListener("change", async (e) => {
      for (const file of Array.from(e.target.files || []).slice(0, 4)) {
        try {
          const dataUrl = await compressImageFile(file, 800, 0.72);
          state.formExtraPhotos.push(dataUrl);
        } catch { /* skip bad file */ }
      }
      renderExtraPhotosStrip();
      e.target.value = "";
    });

    // Detail modal & lightbox
    document.getElementById("closeDetailModalBtn").addEventListener("click", closeDetailModal);
    document.getElementById("detailModalBackdrop").addEventListener("click", (e) => {
      if (e.target.id === "detailModalBackdrop") closeDetailModal();
    });
    document.getElementById("closeLightboxBtn").addEventListener("click", () => {
      document.getElementById("photoLightbox").hidden = true;
    });
    document.getElementById("photoLightbox").addEventListener("click", (e) => {
      if (e.target.id === "photoLightbox") document.getElementById("photoLightbox").hidden = true;
    });

    // Alert preferences modal
    document.getElementById("alertPrefsBtn").addEventListener("click", openPrefsModal);
    document.getElementById("closePrefsModalBtn").addEventListener("click", () => {
      document.getElementById("prefsModalBackdrop").hidden = true;
    });
    document.getElementById("prefsModalBackdrop").addEventListener("click", (e) => {
      if (e.target.id === "prefsModalBackdrop") document.getElementById("prefsModalBackdrop").hidden = true;
    });
    document.getElementById("browserPushBtn").addEventListener("click", requestBrowserPush);
    document.getElementById("testPrefAlertBtn").addEventListener("click", sendDemoAlert);
    document.getElementById("savePrefsBtn").addEventListener("click", () => {
      state.prefs.toasts = document.getElementById("prefToasts").checked;
      state.prefs.sound = document.getElementById("prefSound").checked;
      state.prefs.categories = Array.from(document.querySelectorAll("#prefCategories input:checked")).map((c) => c.value);
      state.prefs.audiences = Array.from(document.querySelectorAll("#prefAudiences input:checked")).map((c) => c.value);
      saveState();
      document.getElementById("prefsModalBackdrop").hidden = true;
      showToast("Alert Preferences Saved! ✅", "You'll only get notified for your selected categories & audiences.", "info");
    });

    // Reset sample data
    document.getElementById("footerResetDataBtn").addEventListener("click", () => {
      if (!confirm("Reset events and notifications back to the default Dr. M.G.R. University sample showcase?")) return;
      state.events = cloneData(window.DEFAULT_EVENTS);
      state.notifs = cloneData(window.DEFAULT_NOTIFICATIONS);
      state.subs = ["mgr-techastra"];
      saveState();
      resetFilters();
      renderAll();
      showToast("MGR Sample Events Restored", "Fresh Dr. M.G.R. University showcase is loaded!", "new");
    });

    // Escape key closes open modals/drawers
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        closeNotifDrawer();
        closeDetailModal();
        closeEventForm();
        closeRoleModal();
        document.getElementById("broadcastModalBackdrop").hidden = true;
        document.getElementById("adminSettingsBackdrop").hidden = true;
        document.getElementById("prefsModalBackdrop").hidden = true;
        document.getElementById("photoLightbox").hidden = true;
      }
    });
  }

  // ---------- Boot ----------
  initTheme();
  bindEvents();
  renderAll();

  // Welcome live alert popup shortly after load so the user sees notifications working right away
  setTimeout(() => {
    const unread = state.notifs.filter((n) => !n.read).length;
    if (unread > 0 && state.prefs.toasts) {
      const top = state.notifs.find((n) => !n.read);
      if (top) showToast(top.title, top.message, top.kind, top.eventId);
    }
  }, 1200);
})();
