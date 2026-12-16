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

const SITE_URL = "https://paisaplus.in";

const CALCULATORS = [
  { href: "emi-calculator.html", name: "EMI Calculator", desc: "Loan EMI, total interest & repayment" },
  { href: "sip-calculator.html", name: "SIP Calculator", desc: "Mutual fund SIP future value" },
  { href: "step-up-sip-calculator.html", name: "Step-Up SIP Calculator", desc: "SIP with annual increment" },
  { href: "income-tax-calculator.html", name: "Income Tax Calculator", desc: "Old vs New regime comparison" },
  { href: "ppf-calculator.html", name: "PPF Calculator", desc: "15-year PPF maturity" },
  { href: "rd-calculator.html", name: "RD Calculator", desc: "Recurring deposit maturity" },
  { href: "gst-calculator.html", name: "GST Calculator", desc: "Inclusive / exclusive GST split" },
  { href: "fd-calculator.html", name: "FD Calculator", desc: "Fixed deposit maturity" },
  { href: "inhand-salary-calculator.html", name: "In-Hand Salary Calculator", desc: "CTC to monthly take-home" }
];
const CALC_NAMES = Object.fromEntries(CALCULATORS.map((c) => [c.href, c.name]));

const PAGE_TITLES = {
  "about.html": "About Us",
  "contact.html": "Contact Us",
  "blog.html": "Blog",
  "faq.html": "FAQs",
  "privacy-policy.html": "Privacy Policy",
  "terms-and-conditions.html": "Terms & Conditions",
  "disclaimer.html": "Financial Disclaimer"
};

function getPathInfo() {
  const path = window.location.pathname || "/";
  const isBlogSub = path.includes("/blogs/");
  const prefix = isBlogSub ? "../" : "";
  const file = (path.split("/").pop() || "").toLowerCase();
  const isCalculator = file.includes("calculator");
  const isHome = !isBlogSub && (path.endsWith("/") || file === "index.html" || file === "");
  const isAdmin = path.includes("/admin/");
  return { path, isBlogSub, prefix, file, isCalculator, isHome, isAdmin };
}

// ================= GLOBAL HELPERS =================
window.acceptCookies = function () {
  localStorage.setItem("cookiesAccepted", "true");
  const banner = document.getElementById("cookie-banner");
  if (banner) banner.classList.add("hidden");
};

window.ppToast = function (msg) {
  let t = document.getElementById("pp-toast");
  if (!t) {
    t = document.createElement("div");
    t.id = "pp-toast";
    t.className = "pp-toast";
    document.body.appendChild(t);
  }
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(window.__ppToastTimer);
  window.__ppToastTimer = setTimeout(() => t.classList.remove("show"), 2200);
};

window.copyText = async function (text, okMsg = "Copied to clipboard") {
  if (!text) return false;
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
    } else {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
    }
    window.ppToast(okMsg);
    return true;
  } catch (e) {
    window.ppToast("Copy failed");
    return false;
  }
};

window.shareResult = function (title, text) {
  window.__ppLastShareText = (title ? title + "\n\n" : "") + text;
  const url = `https://wa.me/?text=${encodeURIComponent(
    title + "\n\n" + text + "\n\nCalculated on Paisa Plus: https://paisaplus.in"
  )}`;
  window.open(url, "_blank");
};

window.copyLastResult = function () {
  return window.copyText(window.__ppLastShareText || "", "Result copied");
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

const ICON_SUN = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"></circle><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"></path></svg>';
const ICON_MOON = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path></svg>';

function updateThemeIcon() {
  const btn = document.getElementById("theme-toggle");
  if (!btn) return;
  const isLight = document.body.classList.contains("light-mode");
  btn.innerHTML = isLight ? ICON_MOON : ICON_SUN;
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
  document.body.classList.add("pp-theme-transition");
  document.body.classList.toggle("light-mode");
  const isLight = document.body.classList.contains("light-mode");
  localStorage.setItem("pp_theme", isLight ? "light" : "dark");
  updateThemeIcon();
  refreshCharts();
  window.setTimeout(() => document.body.classList.remove("pp-theme-transition"), 350);
}

// ================= JSON-LD HELPER =================
function injectJsonLd(obj, id) {
  if (document.getElementById(id)) return;
  const sc = document.createElement("script");
  sc.type = "application/ld+json";
  sc.id = id;
  sc.textContent = JSON.stringify(obj);
  document.head.appendChild(sc);
}

function injectSiteSchema() {
  if (getPathInfo().isAdmin) return;
  injectJsonLd({
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": SITE_URL + "/#organization",
        "name": "Paisa Plus",
        "url": SITE_URL + "/",
        "logo": SITE_URL + "/assets/logo.png"
      },
      {
        "@type": "WebSite",
        "@id": SITE_URL + "/#website",
        "name": "Paisa Plus",
        "url": SITE_URL + "/",
        "inLanguage": "en-IN",
        "publisher": { "@id": SITE_URL + "/#organization" }
      }
    ]
  }, "pp-site-schema");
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
    nav .pp-nav-active { position: relative; }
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

    /* Footer light-mode link hover fix */
    body.light-mode footer a:hover { color: #047857 !important; }
    body.light-mode footer .pp-footer-heading { color: #0f172a !important; }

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
    #pp-scroll-top.show { opacity: 1; pointer-events: auto; transform: translateY(0); }
    #pp-scroll-top:hover { background: #34d399; }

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
      .pp-nav-links.pp-nav-open a:hover { background: rgba(16, 185, 129, 0.15); }
    }

    /* Smooth theme transition (only during toggle) */
    body.pp-theme-transition, body.pp-theme-transition * {
      transition: background-color 0.25s ease, color 0.25s ease, border-color 0.25s ease, fill 0.25s ease !important;
    }

    /* Toast */
    .pp-toast {
      position: fixed;
      left: 50%;
      bottom: 96px;
      transform: translateX(-50%) translateY(10px);
      background: #10b981;
      color: #0b1120;
      font-weight: 600;
      font-size: 0.875rem;
      padding: 0.55rem 0.95rem;
      border-radius: 9999px;
      z-index: 100000;
      opacity: 0;
      pointer-events: none;
      transition: opacity 0.2s ease, transform 0.2s ease;
      box-shadow: 0 6px 20px rgba(16, 185, 129, 0.35);
    }
    .pp-toast.show { opacity: 1; transform: translateX(-50%) translateY(0); }

    /* Breadcrumbs */
    #pp-breadcrumb {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 0.4rem;
      font-size: 0.85rem;
      color: #9ca3af;
      margin-bottom: 1rem;
    }
    #pp-breadcrumb a { color: #34d399; text-decoration: none; }
    #pp-breadcrumb a:hover { text-decoration: underline; }
    #pp-breadcrumb .pp-bc-sep { color: #6b7280; }
    #pp-breadcrumb .pp-bc-current { color: #e5e7eb; font-weight: 500; }
    body.light-mode #pp-breadcrumb { color: #64748b; }
    body.light-mode #pp-breadcrumb a { color: #047857; }
    body.light-mode #pp-breadcrumb .pp-bc-current { color: #0f172a; }

    /* Related calculators */
    .pp-related { margin-top: 2rem; }
    .pp-related-title { font-size: 1.25rem; font-weight: 700; color: #34d399; margin-bottom: 0.85rem; }
    body.light-mode .pp-related-title { color: #047857; }
    .pp-related-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 0.75rem; }
    .pp-related-card {
      display: flex;
      flex-direction: column;
      gap: 0.15rem;
      padding: 0.85rem 1rem;
      border-radius: 0.75rem;
      background: #1f2937;
      border: 1px solid #374151;
      text-decoration: none;
      transition: border-color 0.2s ease, transform 0.2s ease, background 0.2s ease;
    }
    .pp-related-card:hover { border-color: #10b981; transform: translateY(-2px); background: #111827; }
    .pp-related-name { color: #e5e7eb; font-weight: 600; font-size: 0.95rem; }
    .pp-related-desc { color: #9ca3af; font-size: 0.8rem; }
    body.light-mode .pp-related-card { background: #ffffff; border-color: #e2e8f0; box-shadow: 0 1px 3px rgba(15, 23, 42, 0.06); }
    body.light-mode .pp-related-card:hover { border-color: #10b981; background: #f8fafc; }
    body.light-mode .pp-related-name { color: #0f172a; }
    body.light-mode .pp-related-desc { color: #64748b; }

    /* Sticky result bar (mobile) */
    .pp-sticky-result {
      position: fixed;
      left: 0;
      right: 0;
      bottom: 0;
      z-index: 45;
      display: flex;
      align-items: center;
      gap: 0.6rem;
      padding: 0.6rem 1rem;
      background: rgba(17, 24, 39, 0.97);
      border-top: 1px solid #374151;
      backdrop-filter: blur(8px);
      transform: translateY(110%);
      transition: transform 0.25s ease;
    }
    .pp-sticky-result.show { transform: translateY(0); }
    .pp-sr-label {
      font-size: 0.68rem;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: #10b981;
      flex-shrink: 0;
    }
    .pp-sr-text {
      flex: 1;
      font-size: 0.85rem;
      color: #e5e7eb;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .pp-sr-btn {
      flex-shrink: 0;
      background: #10b981;
      color: #0b1120;
      font-weight: 700;
      font-size: 0.75rem;
      padding: 0.35rem 0.7rem;
      border-radius: 0.5rem;
      border: none;
      cursor: pointer;
    }
    body.light-mode .pp-sticky-result { background: rgba(255, 255, 255, 0.97); border-top-color: #e2e8f0; }
    body.light-mode .pp-sr-text { color: #0f172a; }
    body.light-mode .pp-sr-label { color: #047857; }

    /* Reading progress bar */
    #pp-reading-progress {
      position: fixed;
      left: 0;
      right: 0;
      height: 3px;
      z-index: 55;
      pointer-events: none;
    }
    #pp-reading-progress .pp-rp-fill {
      height: 100%;
      width: 0;
      background: linear-gradient(90deg, #10b981, #34d399);
      transition: width 0.12s linear;
    }

    /* Blog TOC */
    .pp-toc {
      background: rgba(31, 41, 55, 0.75);
      border: 1px solid #374151;
      border-radius: 0.85rem;
      padding: 1rem 1.25rem;
      margin: 1.5rem 0;
    }
    .pp-toc-title { font-weight: 700; color: #e5e7eb; font-size: 0.95rem; margin-bottom: 0.6rem; }
    .pp-toc ol {
      margin: 0;
      padding-left: 1.25rem;
      display: flex;
      flex-direction: column;
      gap: 0.35rem;
      list-style: decimal;
    }
    .pp-toc a { color: #34d399; text-decoration: none; font-size: 0.9rem; }
    .pp-toc a:hover { text-decoration: underline; }
    body.light-mode .pp-toc { background: #f8fafc; border-color: #e2e8f0; }
    body.light-mode .pp-toc-title { color: #0f172a; }
    body.light-mode .pp-toc a { color: #047857; }

    html { scroll-behavior: smooth; }
    main h2[id], main h3[id] { scroll-margin-top: 96px; }

    /* Print / PDF stylesheet */
    @media print {
      nav, footer, #pp-calc-root, #pp-scroll-top, #cookie-banner,
      #pp-breadcrumb, #pp-related-calcs, .pp-toc, #pp-reading-progress,
      .pp-sticky-result, .pp-toast, #pp-nav-hamburger, #theme-toggle,
      .pp-back-home { display: none !important; }
      body { background: #ffffff !important; color: #000000 !important; padding: 0 !important; }
      main { padding: 0 !important; max-width: none !important; }
      body * { color: #000000 !important; background: transparent !important; border-color: #d1d5db !important; box-shadow: none !important; }
      a { color: #000000 !important; text-decoration: underline; }
    }
  `;
  document.head.appendChild(style);
}

// ================= FOOTER REDESIGN =================
function rebuildFooter() {
  const footer = document.querySelector("footer");
  if (!footer) return;
  const info = getPathInfo();
  if (info.isAdmin) return;
  const p = info.prefix;

  const calcLinks = CALCULATORS
    .map((c) => `<li><a href="${p}${c.href}" class="hover:text-green-400 transition">${c.name}</a></li>`)
    .join("");

  footer.className = "bg-gray-800 border-t border-gray-700 mt-auto text-gray-400 text-sm";
  footer.innerHTML = `
    <div class="max-w-6xl mx-auto px-4 py-10 grid gap-8 md:grid-cols-4 text-left">
      <div>
        <a href="${p}index.html" class="inline-flex items-center mb-4">
          <img
            data-logo="footer-brand"
            src="${p}assets/logo.png"
            alt="Paisa Plus"
            class="h-14 w-auto object-contain"
          >
        </a>
        <p class="leading-relaxed">Free financial calculators and plain-English guides for Indian households, students, freelancers, and first-time investors.</p>
        <p class="mt-3 text-xs opacity-80">All calculations run locally in your browser. We never store your financial inputs.</p>
      </div>
      <div>
        <h3 class="pp-footer-heading text-white font-semibold mb-3 text-sm uppercase tracking-wider">Calculators</h3>
        <ul class="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2">${calcLinks}</ul>
      </div>
      <div>
        <h3 class="pp-footer-heading text-white font-semibold mb-3 text-sm uppercase tracking-wider">Resources</h3>
        <ul class="space-y-2">
          <li><a href="${p}blog.html" class="hover:text-green-400 transition">Blog</a></li>
          <li><a href="${p}faq.html" class="hover:text-green-400 transition">FAQs</a></li>
          <li><a href="${p}about.html" class="hover:text-green-400 transition">About Us</a></li>
          <li><a href="${p}contact.html" class="hover:text-green-400 transition">Contact Us</a></li>
        </ul>
        <p class="mt-4 text-xs">Email: <a href="mailto:contact@paisaplus.in" class="text-green-400 hover:underline">contact@paisaplus.in</a></p>
      </div>
      <div>
        <h3 class="pp-footer-heading text-white font-semibold mb-3 text-sm uppercase tracking-wider">Legal</h3>
        <ul class="space-y-2">
          <li><a href="${p}privacy-policy.html" class="hover:text-green-400 transition">Privacy Policy</a></li>
          <li><a href="${p}terms-and-conditions.html" class="hover:text-green-400 transition">Terms &amp; Conditions</a></li>
          <li><a href="${p}disclaimer.html" class="hover:text-green-400 transition">Financial Disclaimer</a></li>
        </ul>
      </div>
    </div>
    <div class="border-t border-gray-700">
      <div class="max-w-6xl mx-auto px-4 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-gray-500">
        <span>&copy; <span id="year"></span> <span class="font-semibold text-green-400">Paisa Plus</span>. All rights reserved.</span>
        <span>Made in India 🇮🇳 · For educational use only — not financial advice.</span>
      </div>
    </div>
  `;

  const footerLogo = footer.querySelector('img[data-logo="footer-brand"]');
  if (footerLogo) {
    footerLogo.onerror = () => {
      footerLogo.parentElement.innerHTML = `<span class="text-xl font-bold text-green-400">Paisa Plus</span>`;
    };
  }
}

// ================= BREADCRUMBS =================
function cleanTitle(t) {
  return (t || "").split(/\s[-|–—]\s/)[0].replace(/\s+/g, " ").trim();
}

function injectBreadcrumbs() {
  const info = getPathInfo();
  if (info.isHome || info.isAdmin) return;
  const main = document.querySelector("main");
  if (!main || document.getElementById("pp-breadcrumb")) return;

  const items = [{ name: "Home", href: info.prefix + "index.html" }];
  if (info.isBlogSub) {
    items.push({ name: "Blog", href: info.prefix + "blog.html" });
    const h1 = main.querySelector("h1");
    const title = cleanTitle(h1 ? h1.textContent : document.title) || "Article";
    items.push({ name: title, href: null });
  } else if (info.isCalculator) {
    items.push({ name: "Calculators", href: info.prefix + "index.html#calculators" });
    const h1 = main.querySelector("h1");
    const name = CALC_NAMES[info.file] || cleanTitle(h1 ? h1.textContent : document.title) || "Calculator";
    items.push({ name, href: null });
  } else {
    const h1 = main.querySelector("h1");
    const name = PAGE_TITLES[info.file] || cleanTitle(h1 ? h1.textContent : document.title);
    if (!name) return;
    items.push({ name, href: null });
  }

  const nav = document.createElement("nav");
  nav.id = "pp-breadcrumb";
  nav.setAttribute("aria-label", "Breadcrumb");
  items.forEach((it, i) => {
    if (i > 0) {
      const sep = document.createElement("span");
      sep.className = "pp-bc-sep";
      sep.setAttribute("aria-hidden", "true");
      sep.textContent = "›";
      nav.appendChild(sep);
    }
    if (it.href && i < items.length - 1) {
      const a = document.createElement("a");
      a.href = it.href;
      a.textContent = it.name;
      nav.appendChild(a);
    } else {
      const s = document.createElement("span");
      s.className = "pp-bc-current";
      s.setAttribute("aria-current", "page");
      s.textContent = it.name;
      nav.appendChild(s);
    }
  });
  main.insertBefore(nav, main.firstChild);

  const canonical = document.querySelector('link[rel="canonical"]');
  const currentUrl = canonical && canonical.href ? canonical.href : window.location.href.split("#")[0];
  const toAbs = (href) => SITE_URL + "/" + href.replace(/^\.\.\//, "").replace(/^\/+/, "");
  const itemList = items.map((it, i) => {
    let url;
    if (i === 0) url = SITE_URL + "/";
    else if (it.href) url = toAbs(it.href);
    else url = currentUrl;
    return { "@type": "ListItem", position: i + 1, name: it.name, item: url };
  });
  injectJsonLd({
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    "itemListElement": itemList
  }, "pp-breadcrumb-schema");
}

// ================= RELATED CALCULATORS =================
function injectRelatedCalculators() {
  const info = getPathInfo();
  if (!info.isCalculator || info.isAdmin) return;
  const main = document.querySelector("main");
  if (!main || document.getElementById("pp-related-calcs")) return;

  const others = CALCULATORS.filter((c) => c.href !== info.file);
  if (!others.length) return;

  const sec = document.createElement("section");
  sec.id = "pp-related-calcs";
  sec.className = "pp-related";
  sec.innerHTML = `<h2 class="pp-related-title">Explore Other Calculators</h2><div class="pp-related-grid"></div>`;
  const grid = sec.querySelector(".pp-related-grid");
  others.forEach((c) => {
    const a = document.createElement("a");
    a.className = "pp-related-card";
    a.href = c.href;
    a.innerHTML = `<span class="pp-related-name">${c.name}</span><span class="pp-related-desc">${c.desc}</span>`;
    grid.appendChild(a);
  });
  main.appendChild(sec);
}

// ================= STICKY RESULT BAR (MOBILE) =================
function initStickyResultBar() {
  const info = getPathInfo();
  if (!info.isCalculator || info.isAdmin) return;
  if (window.innerWidth > 767) return;
  if (document.getElementById("pp-sticky-result")) return;

  const main = document.querySelector("main");
  if (!main) return;

  const candidate = main.querySelector(
    "[data-sticky-result], #result, .result, .result-card, .result-box, .result-summary, #result-summary, .pp-result"
  );
  if (!candidate) return;

  const getText = () => {
    const clone = candidate.cloneNode(true);
    clone.querySelectorAll("button, a, input, select, textarea, script, svg").forEach((el) => el.remove());
    let t = (clone.innerText || clone.textContent || "").replace(/\s+/g, " ").trim();
    if (t.length > 110) t = t.slice(0, 107).trim() + "…";
    return t;
  };

  const initial = getText();
  if (!initial || initial.length < 5) return;

  const bar = document.createElement("div");
  bar.id = "pp-sticky-result";
  bar.className = "pp-sticky-result";
  bar.innerHTML = `<span class="pp-sr-label">Result</span><span class="pp-sr-text"></span><button type="button" class="pp-sr-btn">View</button>`;
  const textEl = bar.querySelector(".pp-sr-text");
  const btn = bar.querySelector(".pp-sr-btn");
  textEl.textContent = initial;
  document.body.appendChild(bar);

  btn.addEventListener("click", () => {
    candidate.scrollIntoView({ behavior: "smooth", block: "center" });
  });

  let shown = false;
  const show = () => {
    if (shown) return;
    shown = true;
    textEl.textContent = getText() || initial;
    bar.classList.add("show");
    document.body.classList.add("pp-has-sticky");
    if (window.ppAdjustFabPosition) window.ppAdjustFabPosition();
  };
  const hide = () => {
    if (!shown) return;
    shown = false;
    bar.classList.remove("show");
    document.body.classList.remove("pp-has-sticky");
    if (window.ppAdjustFabPosition) window.ppAdjustFabPosition();
  };

  try {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) hide();
        else if (e.boundingClientRect.top < 0) show();
        else hide();
      });
    }, { threshold: 0 });
    io.observe(candidate);

    const mo = new MutationObserver(() => {
      if (shown) textEl.textContent = getText() || initial;
    });
    mo.observe(candidate, { childList: true, subtree: true, characterData: true });
  } catch (e) {}
}

// ================= BLOG: READING PROGRESS + TOC =================
function initReadingProgress() {
  const info = getPathInfo();
  if (!info.isBlogSub || info.isAdmin) return;
  if (document.getElementById("pp-reading-progress")) return;

  const bar = document.createElement("div");
  bar.id = "pp-reading-progress";
  bar.innerHTML = `<div class="pp-rp-fill"></div>`;
  document.body.appendChild(bar);
  const fill = bar.firstElementChild;

  const nav = document.querySelector("nav");
  function place() {
    bar.style.top = (nav ? Math.max(0, nav.getBoundingClientRect().bottom) : 0) + "px";
  }
  function update() {
    const doc = document.documentElement;
    const max = doc.scrollHeight - window.innerHeight;
    const pct = max > 0 ? Math.min(100, Math.max(0, (window.scrollY / max) * 100)) : 0;
    fill.style.width = pct + "%";
    place();
  }
  window.addEventListener("scroll", update, { passive: true });
  window.addEventListener("resize", update);
  update();
}

function initBlogTOC() {
  const info = getPathInfo();
  if (!info.isBlogSub || info.isAdmin) return;
  if (document.querySelector(".pp-toc")) return;

  const main = document.querySelector("main");
  if (!main) return;

  const h2s = Array.from(main.querySelectorAll("h2")).filter((h) => {
    if (h.closest(".pp-toc, #pp-related-calcs")) return false;
    return h.textContent.trim().length > 0;
  });
  if (h2s.length < 3) return;

  const used = new Set();
  h2s.forEach((h) => { if (h.id) used.add(h.id); });

  h2s.forEach((h) => {
    if (!h.id) {
      const slug = h.textContent.trim().toLowerCase()
        .replace(/[^a-z0-9\s-]/g, "")
        .replace(/\s+/g, "-")
        .replace(/-+/g, "-")
        .slice(0, 60) || "section";
      let id = slug;
      let i = 2;
      while (used.has(id) || document.getElementById(id)) { id = slug + "-" + i++; }
      h.id = id;
      used.add(id);
    }
  });

  const toc = document.createElement("nav");
  toc.className = "pp-toc";
  toc.setAttribute("aria-label", "Table of contents");

  const title = document.createElement("div");
  title.className = "pp-toc-title";
  title.textContent = "In this article";
  toc.appendChild(title);

  const list = document.createElement("ol");
  h2s.forEach((h) => {
    const li = document.createElement("li");
    const a = document.createElement("a");
    a.href = "#" + h.id;
    a.textContent = h.textContent.trim();
    li.appendChild(a);
    list.appendChild(li);
  });
  toc.appendChild(list);

  h2s[0].parentNode.insertBefore(toc, h2s[0]);
}

// ================= FAQ SCHEMA =================
function extractFaqPairs(scope) {
  const pairs = [];
  const seen = new Set();
  const add = (q, a) => {
    q = (q || "").replace(/\s+/g, " ").trim();
    a = (a || "").replace(/\s+/g, " ").trim();
    if (!q || !a || q.length > 260 || a.length < 15) return;
    const key = q.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    pairs.push({ q, a });
  };

  scope.querySelectorAll("details").forEach((d) => {
    const s = d.querySelector("summary");
    if (!s) return;
    const clone = d.cloneNode(true);
    const cs = clone.querySelector("summary");
    if (cs) cs.remove();
    add(s.textContent, clone.textContent);
  });

  scope.querySelectorAll("h3").forEach((h) => {
    if (h.closest(".pp-toc, #pp-related-calcs, #pp-breadcrumb")) return;
    let n = h.nextElementSibling;
    while (n && !/^(P|UL|OL|DIV)$/.test(n.tagName) && !/^H[1-6]$/.test(n.tagName)) {
      n = n.nextElementSibling;
    }
    if (n && /^H[1-6]$/.test(n.tagName)) return;
    if (n && /^(P|UL|OL)$/.test(n.tagName)) add(h.textContent, n.textContent);
  });

  return pairs;
}

function injectFaqSchema() {
  const info = getPathInfo();
  if (info.isAdmin || info.isHome) return;
  const main = document.querySelector("main");
  if (!main) return;

  let pairs = [];
  if (info.file === "faq.html") {
    pairs = extractFaqPairs(main);
  } else if (info.isCalculator) {
    let faqHeading = null;
    main.querySelectorAll("h2, h3").forEach((h) => {
      if (/faq|frequently asked/i.test(h.textContent || "")) faqHeading = h;
    });
    if (!faqHeading) return;
    const level = parseInt(faqHeading.tagName.charAt(1), 10);
    const wrap = document.createElement("div");
    let n = faqHeading.nextElementSibling;
    while (n) {
      if (/^H[1-6]$/.test(n.tagName) && parseInt(n.tagName.charAt(1), 10) <= level) break;
      wrap.appendChild(n.cloneNode(true));
      n = n.nextElementSibling;
    }
    pairs = extractFaqPairs(wrap);
  }

  pairs = pairs.slice(0, 30);
  if (!pairs.length) return;

  injectJsonLd({
    "@context": "https://schema.org",
    "@type": "FAQPage",
    "mainEntity": pairs.map((p) => ({
      "@type": "Question",
      "name": p.q,
      "acceptedAnswer": { "@type": "Answer", "text": p.a }
    }))
  }, "pp-faq-schema");
}

// ================= NAV THEME INIT =================
function initTheme() {
  const saved = localStorage.getItem("pp_theme");
  if (saved === "light" ||
      (!saved && window.matchMedia && window.matchMedia("(prefers-color-scheme: light)").matches)) {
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
  btn.className = "shrink-0 p-2.5 rounded-xl bg-gray-700 hover:bg-gray-600 border border-gray-600 text-gray-200 leading-none transition flex items-center justify-center";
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
    const sticky = document.body.classList.contains("pp-has-sticky");
    let bottom = bannerVisible ? 172 : 84;
    if (sticky) bottom += 60;
    btn.style.bottom = bottom + "px";
  }
  adjust();

  const banner = document.getElementById("cookie-banner");
  if (banner) {
    new MutationObserver(adjust).observe(banner, { attributes: true, attributeFilter: ["class"] });
  }
  new MutationObserver(adjust).observe(document.body, { attributes: true, attributeFilter: ["class"] });

  window.addEventListener("scroll", () => {
    if (window.scrollY > 400) btn.classList.add("show");
    else btn.classList.remove("show");
  }, { passive: true });
}

// ================= DOM & UI INIT =================
function initCommonUI() {
  injectEnhancementStyles();
  injectSiteSchema();
  rebuildFooter();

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

  // 3. Card ke andar <h1> se pehle "← Back to Home" pill add karo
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

  // 4. Existing "Back to Home" links ko bhi pill style do
  document.querySelectorAll("main a").forEach((a) => {
    if (/back\s*to\s*home/i.test(a.textContent || "")) {
      a.classList.add("pp-back-home");
      a.classList.remove("text-gray-400", "hover:text-white", "text-sm", "no-underline", "inline-block", "mb-4");
    }
  });

  // 5. Breadcrumbs, related calculators, blog progress/TOC, FAQ schema, sticky result
  injectBreadcrumbs();
  injectRelatedCalculators();
  initReadingProgress();
  initBlogTOC();
  injectFaqSchema();
  initStickyResultBar();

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
    const sticky = document.body.classList.contains("pp-has-sticky");
    let fabBottom = bannerVisible ? 112 : 24;
    let panelBottom = bannerVisible ? 176 : 88;
    if (sticky) { fabBottom += 64; panelBottom += 64; }
    fab.style.bottom = fabBottom + "px";
    panel.style.bottom = panelBottom + "px";
  }
  window.ppAdjustFabPosition = adjustPosition;
  adjustPosition();

  const banner = document.getElementById("cookie-banner");
  if (banner) {
    new MutationObserver(adjustPosition).observe(banner, { attributes: true, attributeFilter: ["class"] });
  }
  new MutationObserver(adjustPosition).observe(document.body, { attributes: true, attributeFilter: ["class"] });

  update();
})();
