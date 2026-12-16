import { initializeApp, getApps } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
  getFirestore, doc, getDoc, setDoc, updateDoc, increment
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyA7mH3R1sVZAiNiWFoM9dr_kprTpE_QiSU",
  authDomain: "paisapluse-b46a4.firebaseapp.com",
  projectId: "paisapluse-b46a4",
  storageBucket: "paisapluse-b46a4.firebasestorage.app",
  messagingSenderId: "50936394874",
  appId: "1:50936394874:web:37b3c638e6fc7e9472f7c3",
  measurementId: "G-GMZ4RE0ZKT"
};

const app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
const db = getFirestore(app);

// ================= GLOBAL HELPERS =================
window.acceptCookies = function () {
  localStorage.setItem("cookiesAccepted", "true");
  const banner = document.getElementById("cookie-banner");
  if (banner) banner.classList.add("hidden");
};

window.shareResult = function (title, text) {
  const url = `https://wa.me/?text=${encodeURIComponent(
    title + "\n\n" + text + "\n\nCalculated on Paisa Plus: https://paisaplus.in"
  )}`;
  window.open(url, "_blank");
};

window.trackToolUsage = async function (tool) {
  if (!tool) return;
  try {
    await setDoc(doc(db, "stats", "tools"), { [tool]: increment(1), total: increment(1) }, { merge: true });
  } catch (e) {}
};

window.trackBlogView = async function (blogId) {
  if (!blogId) return;
  const key = `viewed_blog_${blogId}`;
  if (sessionStorage.getItem(key)) return;
  try {
    await updateDoc(doc(db, "blogs", blogId), { views: increment(1) });
    sessionStorage.setItem(key, "1");
  } catch (e) {}
};

// ================= THEME (DARK / LIGHT) =================
window.ppChartColors = function () {
  const isLight = document.body.classList.contains("light-mode");
  return {
    label: isLight ? "#334155" : "#e5e7eb",
    grid: isLight ? "rgba(100,116,139,0.25)" : "rgba(148,163,184,0.1)",
    border: isLight ? "#ffffff" : "#0f172a"
  };
};

function updateThemeIcon() {
  const btn = document.getElementById("theme-toggle");
  if (!btn) return;
  const isLight = document.body.classList.contains("light-mode");
  btn.innerHTML = isLight ? "🌙" : "☀️";
  btn.title = isLight ? "Switch to Dark Theme" : "Switch to Light Theme";
  btn.setAttribute("aria-label", btn.title);
}

function refreshCharts() {
  const c = window.ppChartColors();
  [window.emiChartInstance, window.sipChartInstance].forEach((chart) => {
    if (!chart) return;
    if (chart.options.plugins?.legend?.labels) chart.options.plugins.legend.labels.color = c.label;
    if (chart.options.plugins?.title) chart.options.plugins.title.color = c.label;
    if (chart.options.scales) {
      Object.values(chart.options.scales).forEach((sc) => {
        if (sc.ticks) sc.ticks.color = c.label;
        if (sc.grid) sc.grid.color = c.grid;
      });
    }
    if (chart.config.type === "doughnut") {
      chart.data.datasets.forEach((ds) => { ds.borderColor = c.border; });
    }
    chart.update();
  });
}

function toggleTheme() {
  document.body.classList.toggle("light-mode");
  const isLight = document.body.classList.contains("light-mode");
  localStorage.setItem("pp_theme", isLight ? "light" : "dark");
  updateThemeIcon();
  refreshCharts();
}

// ================= ENHANCEMENT STYLES (inject once) =================
function injectEnhancementStyles() {
  if (document.getElementById("pp-enhanced-styles")) return;
  const style = document.createElement("style");
  style.id = "pp-enhanced-styles";
  style.textContent = `
    /* Back to Home pill */
    .pp-back-home {
      display: inline-flex;
      align-items: center;
      gap: 0.25rem;
      padding: 0.4rem 0.85rem;
      border-radius: 9999px;
      background: rgba(16, 185, 129, 0.12);
      border: 1px solid rgba(16, 185, 129, 0.35);
      color: #34d399 !important;
      font-size: 0.875rem;
      font-weight: 500;
      text-decoration: none !important;
      margin-bottom: 1rem;
      transition: all 0.2s ease;
    }
    .pp-back-home:hover {
      background: rgba(16, 185, 129, 0.22);
      border-color: rgba(16, 185, 129, 0.6);
      color: #6ee7b7 !important;
      transform: translateX(-2px);
    }
    body.light-mode .pp-back-home {
      background: rgba(16, 185, 129, 0.12);
      color: #047857 !important;
      border-color: rgba(16, 185, 129, 0.45);
    }
    body.light-mode .pp-back-home:hover {
      background: rgba(16, 185, 129, 0.2);
      color: #065f46 !important;
    }

    /* Active nav link underline */
    nav .pp-nav-active {
      position: relative;
    }
    nav .pp-nav-active::after {
      content: "";
      position: absolute;
      left: 0;
      right: 0;
      bottom: -4px;
      height: 2px;
      background: #10b981;
      border-radius: 2px;
    }

    /* Scroll to top button */
    #pp-scroll-top {
      position: fixed;
      right: 24px;
      bottom: 84px;
      width: 46px;
      height: 46px;
      border-radius: 50%;
      background: #10b981;
      color: #0b1120;
      border: none;
      cursor: pointer;
      font-size: 1.2rem;
      font-weight: 700;
      display: flex;
      align-items: center;
      justify-content: center;
      box-shadow: 0 4px 16px rgba(16, 185, 129, 0.4);
      opacity: 0;
      pointer-events: none;
      transform: translateY(16px);
      transition: opacity 0.25s ease, transform 0.25s ease, bottom 0.2s ease;
      z-index: 40;
    }
    #pp-scroll-top.show {
      opacity: 1;
      pointer-events: auto;
      transform: translateY(0);
    }
    #pp-scroll-top:hover {
      background: #34d399;
    }

    /* Mobile hamburger nav */
    .pp-nav-hamburger {
      display: none;
      align-items: center;
      justify-content: center;
      padding: 8px;
      border-radius: 10px;
      background: #374151;
      color: #ffffff;
      font-size: 1.25rem;
      line-height: 1;
      cursor: pointer;
      border: 1px solid #4b5563;
      transition: background 0.2s ease;
    }
    .pp-nav-hamburger:hover { background: #4b5563; }

    @media (max-width: 767px) {
      .pp-nav-hamburger { display: inline-flex; }
      #nav-right-group { position: relative; }
      .pp-nav-links:not(.pp-nav-open) { display: none !important; }
      .pp-nav-links.pp-nav-open {
        display: flex !important;
        position: absolute;
        top: calc(100% + 8px);
        right: 0;
        flex-direction: column !important;
        align-items: stretch !important;
        background: #1f2937;
        border: 1px solid #374151;
        border-radius: 0.75rem;
        padding: 0.75rem;
        min-width: 220px;
        gap: 0.25rem !important;
        box-shadow: 0 12px 32px rgba(0, 0, 0, 0.5);
        z-index: 60;
        text-align: left;
      }
      .pp-nav-links.pp-nav-open a {
        padding: 0.5rem 0.75rem;
        border-radius: 0.5rem;
        font-size: 1rem;
      }
      .pp-nav-links.pp-nav-open a:hover {
        background: rgba(16, 185, 129, 0.15);
      }
    }
  `;
  document.head.appendChild(style);
}

function initTheme() {
  if (localStorage.getItem("pp_theme") === "light") {
    document.body.classList.add("light-mode");
  }

  const navInner = document.querySelector("nav .max-w-6xl") || document.querySelector("nav > div") || document.querySelector("nav");
  if (!navInner) return;

  navInner.classList.add("flex", "items-center", "justify-between", "gap-4");

  // 1. Header/logo ke paas wala "← Back to Home" / "← Home" link remove karo
  document.querySelectorAll("nav a, header a").forEach((link) => {
    if (link.querySelector("img")) return;
    const text = (link.textContent || "").replace(/[\s\u00A0]+/g, " ").trim();
    if (/^(?:&larr;|←|<-)?\s*(?:Back\s+to\s+)?Home$/i.test(text)) {
      const parent = link.parentElement;
      link.remove();
      if (parent && parent !== navInner && parent.children.length === 0 && parent.textContent.trim() === "") {
        parent.remove();
      }
    }
  });

  // Find existing calculator links container
  let linksDiv = null;
  navInner.querySelectorAll(":scope > div").forEach((div) => {
    if (div.querySelector('a[href*="calculator.html"]') || div.querySelector('a[href="blog.html"]')) {
      linksDiv = div;
    }
  });

  // 2. Agar page par full nav links missing hain to about.html jaisa navbar inject karo
  if (!linksDiv && !window.location.pathname.includes("/admin/")) {
    const isBlogSub = window.location.pathname.includes("/blogs/");
    const prefix = isBlogSub ? "../" : "";
    linksDiv = document.createElement("div");
    linksDiv.innerHTML = `
      <a href="${prefix}emi-calculator.html" class="hover:text-green-400 transition">EMI</a>
      <a href="${prefix}sip-calculator.html" class="hover:text-green-400 transition">SIP</a>
      <a href="${prefix}income-tax-calculator.html" class="hover:text-green-400 transition">Income Tax</a>
      <a href="${prefix}ppf-calculator.html" class="hover:text-green-400 transition">PPF</a>
      <a href="${prefix}rd-calculator.html" class="hover:text-green-400 transition">RD</a>
      <a href="${prefix}gst-calculator.html" class="hover:text-green-400 transition">GST</a>
      <a href="${prefix}fd-calculator.html" class="hover:text-green-400 transition">FD</a>
      <a href="${prefix}blog.html" class="hover:text-green-400 transition">Blog</a>
      <a href="${prefix}faq.html" class="hover:text-green-400 transition">FAQ</a>
      <a href="${prefix}about.html" class="hover:text-green-400 transition">About</a>
    `;
  }

  // Active page link highlight + underline
  if (linksDiv) {
    const currentFile = (window.location.pathname.split("/").pop() || "").toLowerCase();
    linksDiv.querySelectorAll("a").forEach((a) => {
      const href = (a.getAttribute("href") || "").split("/").pop().toLowerCase();
      if (currentFile && href === currentFile) {
        a.classList.add("text-green-400", "font-bold", "pp-nav-active");
      }
    });

    linksDiv.classList.remove("text-sm", "gap-3", "gap-2");
    linksDiv.classList.add(
      "pp-nav-links",
      "flex", "flex-wrap", "items-center", "justify-center",
      "gap-4", "md:gap-6", "text-base", "md:text-lg", "font-medium"
    );
  }

  // Create right-side wrapper
  let rightGroup = document.getElementById("nav-right-group");
  if (!rightGroup) {
    rightGroup = document.createElement("div");
    rightGroup.id = "nav-right-group";
    rightGroup.className = "flex items-center gap-2 md:gap-6 ml-auto shrink-0";
    navInner.appendChild(rightGroup);
  }

  if (linksDiv && linksDiv.parentElement !== rightGroup) {
    rightGroup.appendChild(linksDiv);
  }

  // Mobile hamburger (before linksDiv)
  let hamburger = document.getElementById("pp-nav-hamburger");
  if (!hamburger && linksDiv) {
    hamburger = document.createElement("button");
    hamburger.id = "pp-nav-hamburger";
    hamburger.type = "button";
    hamburger.className = "pp-nav-hamburger";
    hamburger.innerHTML = "☰";
    hamburger.setAttribute("aria-label", "Toggle navigation menu");
    hamburger.addEventListener("click", (e) => {
      e.stopPropagation();
      linksDiv.classList.toggle("pp-nav-open");
      hamburger.innerHTML = linksDiv.classList.contains("pp-nav-open") ? "✕" : "☰";
    });
    rightGroup.insertBefore(hamburger, linksDiv);

    // Close dropdown on outside click
    document.addEventListener("click", (e) => {
      if (!linksDiv.classList.contains("pp-nav-open")) return;
      if (!hamburger.contains(e.target) && !linksDiv.contains(e.target)) {
        linksDiv.classList.remove("pp-nav-open");
        hamburger.innerHTML = "☰";
      }
    });
  }

  // Theme toggle button at far right
  let btn = document.getElementById("theme-toggle");
  if (!btn) {
    btn = document.createElement("button");
    btn.id = "theme-toggle";
    btn.type = "button";
    btn.addEventListener("click", toggleTheme);
  }
  btn.className = "shrink-0 p-2.5 rounded-xl bg-gray-700 hover:bg-gray-600 border border-gray-600 text-lg leading-none transition flex items-center justify-center";
  rightGroup.appendChild(btn);
  updateThemeIcon();
}

// ================= SCROLL TO TOP =================
function initScrollTop() {
  if (document.getElementById("pp-scroll-top")) return;
  const btn = document.createElement("button");
  btn.id = "pp-scroll-top";
  btn.type = "button";
  btn.setAttribute("aria-label", "Scroll to top");
  btn.innerHTML = "↑";
  btn.addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  });
  document.body.appendChild(btn);

  function adjust() {
    const banner = document.getElementById("cookie-banner");
    const bannerVisible = banner && !banner.classList.contains("hidden");
    btn.style.bottom = bannerVisible ? "172px" : "84px";
  }
  adjust();

  const banner = document.getElementById("cookie-banner");
  if (banner) {
    new MutationObserver(adjust).observe(banner, { attributes: true, attributeFilter: ["class"] });
  }

  window.addEventListener("scroll", () => {
    if (window.scrollY > 400) btn.classList.add("show");
    else btn.classList.remove("show");
  }, { passive: true });
}

// ================= DOM & UI INIT =================
function initCommonUI() {
  injectEnhancementStyles();

  const yearEl = document.getElementById("year");
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  const isSubFolder = window.location.pathname.includes("/blogs/");
  const logoPath = isSubFolder ? "../assets/logo.png" : "assets/logo.png";

  const faviconPath = isSubFolder ? "../assets/ppfevicon.png" : "assets/ppfevicon.png";
  let favLink = document.querySelector('link[rel="icon"]');
  if (!favLink) {
    favLink = document.createElement("link");
    favLink.rel = "icon";
    document.head.appendChild(favLink);
  }
  favLink.type = "image/png";
  favLink.href = faviconPath;

  document.querySelectorAll('.footer-logo, footer img[data-logo="footer"]').forEach((el) => {
    const wrapper = el.closest(".footer-logo") || el.closest("a") || el;
    wrapper.remove();
  });

  document.querySelectorAll("nav a").forEach((link) => {
    if (link.textContent.trim().includes("Paisa Plus")) {
      link.innerHTML = `<img data-logo="nav" src="${logoPath}" alt="Paisa Plus" class="h-10 md:h-12 w-auto object-contain">`;
      link.classList.remove("text-2xl", "font-bold", "text-green-400", "text-white", "flex", "items-center", "gap-2");
      link.classList.add("inline-flex", "items-center", "shrink-0");
      const img = link.querySelector("img");
      if (img) {
        img.onerror = () => {
          link.innerHTML = `<span class="text-2xl font-bold text-green-400">Paisa Plus</span>`;
        };
      }
    }
  });

  const isHome = !isSubFolder && (window.location.pathname.endsWith("/") || window.location.pathname.endsWith("index.html"));
  if (isHome) {
    const hero = document.querySelector("main .text-center");
    if (hero && !hero.querySelector(".hero-logo")) {
      const heroLogo = document.createElement("div");
      heroLogo.className = "hero-logo mb-5 flex justify-center";
      heroLogo.innerHTML = `<img data-logo="hero" src="${logoPath}" alt="Paisa Plus Logo" class="h-20 md:h-28 w-auto object-contain drop-shadow-lg">`;
      hero.prepend(heroLogo);
      const img = heroLogo.querySelector("img");
      if (img) img.onerror = () => heroLogo.remove();
    }
  }

  // 3. Card ke andar <h1> se pehle "← Back to Home" add karo (sab pages including calculators)
  const currentPath = window.location.pathname;
  if (!isHome && !isSubFolder && !currentPath.includes("/admin/")) {
    const mainEl = document.querySelector("main");
    if (mainEl && !mainEl.querySelector(".pp-back-home")) {
      const h1 = mainEl.querySelector("h1");
      const hasBackLink = Array.from(mainEl.querySelectorAll("a")).some((a) =>
        /back\s*to\s*home/i.test(a.textContent || "")
      );
      if (h1 && !hasBackLink) {
        const backLink = document.createElement("a");
        backLink.href = "index.html";
        backLink.className = "pp-back-home";
        backLink.innerHTML = "&larr; Back to Home";
        h1.parentNode.insertBefore(backLink, h1);
      }
    }
  }

  // 4. Existing "Back to Home" links (jaise about.html mein) ko bhi pill style do
  document.querySelectorAll("main a").forEach((a) => {
    if (/back\s*to\s*home/i.test(a.textContent || "")) {
      a.classList.add("pp-back-home");
      a.classList.remove("text-gray-400", "hover:text-white", "text-sm", "no-underline", "inline-block", "mb-4");
    }
  });

  // Auto remove white background from PNG logo
  const rawImg = new Image();
  rawImg.crossOrigin = "anonymous";
  rawImg.onload = () => {
    try {
      const canvas = document.createElement("canvas");
      const w = rawImg.naturalWidth, h = rawImg.naturalHeight;
      canvas.width = w; canvas.height = h;
      const ctx = canvas.getContext("2d");
      ctx.drawImage(rawImg, 0, 0);
      const imgData = ctx.getImageData(0, 0, w, h);
      const data = imgData.data;
      const visited = new Uint8Array(w * h);
      const queue = [];
      const isWhite = (idx) => { const p = idx * 4; return data[p] > 232 && data[p + 1] > 232 && data[p + 2] > 232; };
      const pushIfWhite = (x, y) => { const idx = y * w + x; if (!visited[idx] && isWhite(idx)) { visited[idx] = 1; queue.push([x, y]); } };
      pushIfWhite(0, 0); pushIfWhite(w - 1, 0); pushIfWhite(0, h - 1); pushIfWhite(w - 1, h - 1);
      while (queue.length) {
        const [x, y] = queue.pop();
        data[(y * w + x) * 4 + 3] = 0;
        if (x > 0) pushIfWhite(x - 1, y);
        if (x < w - 1) pushIfWhite(x + 1, y);
        if (y > 0) pushIfWhite(x, y - 1);
        if (y < h - 1) pushIfWhite(x, y + 1);
      }
      ctx.putImageData(imgData, 0, 0);
      const transparentUrl = canvas.toDataURL("image/png");
      document.querySelectorAll("img[data-logo]").forEach((el) => { el.src = transparentUrl; });
    } catch (e) {}
  };
  rawImg.src = logoPath;

  // Theme init
  initTheme();

  // Scroll-to-top button
  initScrollTop();

  // Cookie Banner
  const banner = document.getElementById("cookie-banner");
  if (banner && !localStorage.getItem("cookiesAccepted")) banner.classList.remove("hidden");
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initCommonUI);
} else {
  initCommonUI();
}

// ================= FIREBASE PUBLIC SETTINGS =================
(async () => {
  try {
    const snap = await getDoc(doc(db, "settings", "site"));
    if (!snap.exists()) return;
    const s = snap.data();
    const isAdminPath = window.location.pathname.includes("/admin/");

    if (s.maintenance_mode && !isAdminPath) {
      const overlay = document.createElement("div");
      overlay.style.cssText = "position:fixed;inset:0;z-index:99999;background:#0b1120;color:#fff;display:flex;align-items:center;justify-content:center;padding:24px;text-align:center;font-family:system-ui,sans-serif;";
      const msg = (s.maintenance_message || "We will be back soon.").replace(/</g, "&lt;").replace(/>/g, "&gt;");
      overlay.innerHTML = `<div><h1 style="font-size:1.8rem;color:#10b981;margin-bottom:12px;font-weight:800;">Under Maintenance</h1><p style="color:#cbd5e1;max-width:420px;line-height:1.6;">${msg}</p></div>`;
      document.body.appendChild(overlay);
      return;
    }

    if (s.announcement_enabled && s.announcement && !isAdminPath) {
      const nav = document.querySelector("nav");
      if (nav && !document.getElementById("pp-announcement-bar")) {
        const bar = document.createElement("div");
        bar.id = "pp-announcement-bar";
        bar.style.cssText = "background:#065f46;color:#ecfdf5;text-align:center;padding:7px 14px;font-size:13px;font-weight:600;border-bottom:1px solid rgba(16,185,129,0.3);";
        bar.textContent = s.announcement;
        nav.insertAdjacentElement("afterend", bar);
      }
    }

    if (s.adsense_enabled !== false && s.adsense_code && !isAdminPath) {
      const temp = document.createElement("div");
      temp.innerHTML = s.adsense_code;
      Array.from(temp.childNodes).forEach((node) => {
        if (node.tagName === "SCRIPT") {
          const sc = document.createElement("script");
          sc.async = true;
          if (node.src) sc.src = node.src;
          else sc.textContent = node.textContent;
          document.head.appendChild(sc);
        } else {
          document.head.appendChild(node);
        }
      });
    }

    if (!isAdminPath) {
      const affs = s.affiliates || {};
      document.querySelectorAll("[data-affiliate-slot]").forEach((slot) => {
        const key = slot.getAttribute("data-affiliate-slot");
        const a = affs[key];
        if (!a || !a.enabled || !a.url) return;
        const title = (a.title || "Recommended Offer").replace(/</g, "&lt;");
        const text = (a.text || "").replace(/</g, "&lt;");
        const btn = (a.btnText || "Apply Now").replace(/</g, "&lt;");
        const imgHtml = a.imageUrl ? `<img src="${a.imageUrl}" alt="" class="w-16 h-16 rounded-lg object-cover shrink-0">` : "";
        slot.innerHTML = `
          <div class="mt-6 p-5 rounded-xl bg-gray-900 border border-green-500/40 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div class="flex items-center gap-4">${imgHtml}<div><h4 class="font-bold text-green-400 text-lg">${title}</h4><p class="text-gray-300 text-sm">${text}</p></div></div>
            <a href="${a.url}" target="_blank" rel="noopener sponsored" class="shrink-0 px-4 py-2 bg-green-500 hover:bg-green-600 text-gray-900 font-bold rounded-lg text-sm transition">${btn}</a>
          </div>`;
      });
    }
  } catch (e) {}
})();

// ================= FLOATING QUICK CALCULATOR WIDGET =================
(function initQuickCalculator() {
  if (document.getElementById("pp-calc-fab")) return;

  const root = document.createElement("div");
  root.id = "pp-calc-root";
  root.innerHTML = `
    <button id="pp-calc-fab" type="button" title="Quick Calculator" aria-label="Open Quick Calculator">
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <rect x="4" y="2" width="16" height="20" rx="2"></rect>
        <line x1="8" y1="6" x2="16" y2="6"></line>
        <line x1="8" y1="10" x2="8" y2="10.01"></line>
        <line x1="12" y1="10" x2="12" y2="10.01"></line>
        <line x1="16" y1="10" x2="16" y2="10.01"></line>
        <line x1="8" y1="14" x2="8" y2="14.01"></line>
        <line x1="12" y1="14" x2="12" y2="14.01"></line>
        <line x1="16" y1="14" x2="16" y2="14.01"></line>
        <line x1="8" y1="18" x2="16" y2="18"></line>
      </svg>
    </button>
    <div id="pp-calc-panel" role="dialog" aria-label="Quick Calculator">
      <div class="pp-calc-head">
        <span>Quick Calculator</span>
        <button id="pp-calc-close" type="button" aria-label="Close calculator">&times;</button>
      </div>
      <div class="pp-calc-sub" id="pp-calc-sub"></div>
      <div class="pp-calc-display" id="pp-calc-display">0</div>
      <div class="pp-calc-grid">
        <button class="pp-calc-btn clear" type="button" data-action="clear">C</button>
        <button class="pp-calc-btn" type="button" data-action="back">⌫</button>
        <button class="pp-calc-btn" type="button" data-action="percent">%</button>
        <button class="pp-calc-btn op" type="button" data-op="/">÷</button>
        <button class="pp-calc-btn" type="button" data-num="7">7</button>
        <button class="pp-calc-btn" type="button" data-num="8">8</button>
        <button class="pp-calc-btn" type="button" data-num="9">9</button>
        <button class="pp-calc-btn op" type="button" data-op="*">×</button>
        <button class="pp-calc-btn" type="button" data-num="4">4</button>
        <button class="pp-calc-btn" type="button" data-num="5">5</button>
        <button class="pp-calc-btn" type="button" data-num="6">6</button>
        <button class="pp-calc-btn op" type="button" data-op="-">−</button>
        <button class="pp-calc-btn" type="button" data-num="1">1</button>
        <button class="pp-calc-btn" type="button" data-num="2">2</button>
        <button class="pp-calc-btn" type="button" data-num="3">3</button>
        <button class="pp-calc-btn op" type="button" data-op="+">+</button>
        <button class="pp-calc-btn" type="button" data-action="sign">±</button>
        <button class="pp-calc-btn" type="button" data-num="0">0</button>
        <button class="pp-calc-btn" type="button" data-action="dot">.</button>
        <button class="pp-calc-btn eq" type="button" data-action="equals">=</button>
      </div>
    </div>
  `;
  document.body.appendChild(root);

  const fab = document.getElementById("pp-calc-fab");
  const panel = document.getElementById("pp-calc-panel");
  const displayEl = document.getElementById("pp-calc-display");
  const subEl = document.getElementById("pp-calc-sub");
  const closeBtn = document.getElementById("pp-calc-close");

  let display = "0";
  let prev = null;
  let op = null;
  let waiting = false;
  let expr = "";

  const sym = { "+": "+", "-": "−", "*": "×", "/": "÷" };

  function format(n) {
    if (n === "Error") return "Error";
    if (typeof n !== "number" || !isFinite(n)) return "Error";
    const rounded = Math.round(n * 1e10) / 1e10;
    const s = String(rounded);
    return s.length > 14 ? rounded.toExponential(6) : s;
  }

  function compute(a, b, operator) {
    if (operator === "+") return a + b;
    if (operator === "-") return a - b;
    if (operator === "*") return a * b;
    if (operator === "/") return b === 0 ? "Error" : a / b;
    return b;
  }

  function update() {
    displayEl.textContent = display;
    subEl.textContent = expr;
  }

  function reset() {
    display = "0";
    prev = null;
    op = null;
    waiting = false;
    expr = "";
    update();
  }

  function inputDigit(d) {
    if (display === "Error") reset();
    if (waiting) {
      display = d;
      waiting = false;
      if (op === null) expr = "";
    } else if (display === "0") {
      display = d;
    } else if (display.replace("-", "").replace(".", "").length < 12) {
      display += d;
    }
    update();
  }

  function inputDot() {
    if (display === "Error") reset();
    if (waiting) {
      display = "0.";
      waiting = false;
      if (op === null) expr = "";
    } else if (!display.includes(".")) {
      display += ".";
    }
    update();
  }

  function chooseOp(newOp) {
    if (display === "Error") return;
    if (op !== null && waiting) {
      op = newOp;
      expr = `${format(prev)} ${sym[newOp]}`;
      update();
      return;
    }
    const val = parseFloat(display);
    if (op !== null && prev !== null) {
      const res = compute(prev, val, op);
      if (res === "Error") {
        display = "Error";
        prev = null;
        op = null;
        waiting = true;
        expr = "";
        update();
        return;
      }
      display = format(res);
      prev = res;
    } else {
      prev = isNaN(val) ? 0 : val;
    }
    op = newOp;
    waiting = true;
    expr = `${format(prev)} ${sym[newOp]}`;
    update();
  }

  function equals() {
    if (op === null || prev === null) return;
    const val = parseFloat(display);
    const res = compute(prev, val, op);
    expr = `${format(prev)} ${sym[op]} ${format(isNaN(val) ? 0 : val)} =`;
    display = res === "Error" ? "Error" : format(res);
    prev = null;
    op = null;
    waiting = true;
    update();
  }

  function percent() {
    if (display === "Error") return;
    const val = parseFloat(display);
    display = format((isNaN(val) ? 0 : val) / 100);
    waiting = true;
    update();
  }

  function sign() {
    if (display === "Error" || display === "0") return;
    display = display.startsWith("-") ? display.slice(1) : "-" + display;
    update();
  }

  function backspace() {
    if (display === "Error") { reset(); return; }
    if (waiting) return;
    display = display.length > 1 ? display.slice(0, -1) : "0";
    if (display === "-" || display === "") display = "0";
    update();
  }

  panel.addEventListener("click", (e) => {
    const btn = e.target.closest("button");
    if (!btn) return;
    if (btn.dataset.num !== undefined) inputDigit(btn.dataset.num);
    else if (btn.dataset.op !== undefined) chooseOp(btn.dataset.op);
    else if (btn.dataset.action === "dot") inputDot();
    else if (btn.dataset.action === "clear") reset();
    else if (btn.dataset.action === "back") backspace();
    else if (btn.dataset.action === "percent") percent();
    else if (btn.dataset.action === "sign") sign();
    else if (btn.dataset.action === "equals") equals();
  });

  function openPanel() {
    panel.classList.add("open");
    fab.setAttribute("aria-expanded", "true");
    adjustPosition();
  }
  function closePanel() {
    panel.classList.remove("open");
    fab.setAttribute("aria-expanded", "false");
  }

  fab.addEventListener("click", () => {
    panel.classList.contains("open") ? closePanel() : openPanel();
  });
  closeBtn.addEventListener("click", closePanel);

  document.addEventListener("keydown", (e) => {
    if (!panel.classList.contains("open")) return;
    const tag = (e.target.tagName || "").toLowerCase();
    if (tag === "input" || tag === "textarea" || tag === "select" || e.target.isContentEditable) return;
    if (e.key >= "0" && e.key <= "9") { inputDigit(e.key); e.preventDefault(); }
    else if (e.key === ".") { inputDot(); e.preventDefault(); }
    else if (e.key === "+" || e.key === "-" || e.key === "*" || e.key === "/") { chooseOp(e.key); e.preventDefault(); }
    else if (e.key === "Enter" || e.key === "=") { equals(); e.preventDefault(); }
    else if (e.key === "Backspace") { backspace(); e.preventDefault(); }
    else if (e.key === "Escape") { closePanel(); }
  });

  function adjustPosition() {
    const banner = document.getElementById("cookie-banner");
    const bannerVisible = banner && !banner.classList.contains("hidden");
    fab.style.bottom = bannerVisible ? "112px" : "24px";
    panel.style.bottom = bannerVisible ? "176px" : "88px";
  }
  adjustPosition();

  const banner = document.getElementById("cookie-banner");
  if (banner) {
    new MutationObserver(adjustPosition).observe(banner, { attributes: true, attributeFilter: ["class"] });
  }

  update();
})();
