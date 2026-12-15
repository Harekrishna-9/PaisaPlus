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

function initTheme() {
  if (localStorage.getItem("pp_theme") === "light") {
    document.body.classList.add("light-mode");
  }

  const navInner = document.querySelector("nav .max-w-6xl") || document.querySelector("nav > div") || document.querySelector("nav");
  if (!navInner) return;

  navInner.classList.add("flex", "items-center", "justify-between", "gap-4");

  // Find calculator links container
  let linksDiv = null;
  navInner.querySelectorAll(":scope > div").forEach((div) => {
    if (div.querySelector('a[href*="calculator.html"]') || div.querySelector('a[href="blog.html"]')) {
      linksDiv = div;
    }
  });

  // Bigger text + vertically centered links
  if (linksDiv) {
    linksDiv.classList.remove("text-sm", "gap-3", "gap-2");
    linksDiv.classList.add(
      "flex", "flex-wrap", "items-center", "justify-center",
      "gap-4", "md:gap-6", "text-base", "md:text-lg", "font-medium"
    );
  }

  // Create right-side wrapper so theme toggle sits at absolute far right
  let rightGroup = document.getElementById("nav-right-group");
  if (!rightGroup) {
    rightGroup = document.createElement("div");
    rightGroup.id = "nav-right-group";
    rightGroup.className = "flex items-center gap-4 md:gap-6 ml-auto shrink-0";
    navInner.appendChild(rightGroup);
  }

  if (linksDiv && linksDiv.parentElement !== rightGroup) {
    rightGroup.appendChild(linksDiv);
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

// ================= DOM & UI INIT =================
function initCommonUI() {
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
