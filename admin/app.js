import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
  getAuth,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  updatePassword,
  EmailAuthProvider,
  reauthenticateWithCredential
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {
  getFirestore,
  collection,
  getDocs,
  addDoc,
  doc,
  updateDoc,
  deleteDoc,
  getDoc,
  setDoc,
  deleteField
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

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

let blogs = [];
let messages = [];
let settings = {
  site_title: "Paisa Plus",
  contact_email: "",
  adsense_code: "",
  adsense_enabled: true,
  announcement: "",
  announcement_enabled: false,
  maintenance_mode: false,
  maintenance_message: "We are performing scheduled maintenance. Please check back soon.",
  calculator_rates: {
    emi_rate: 8.5, emi_years: 20,
    sip_rate: 12, sip_years: 10,
    fd_rate: 7.1, fd_years: 5
  },
  affiliates: {
    emi: { enabled: false, title: "", text: "", imageUrl: "", url: "", btnText: "Apply Now" },
    sip: { enabled: false, title: "", text: "", imageUrl: "", url: "", btnText: "Start SIP" },
    gst: { enabled: false, title: "", text: "", imageUrl: "", url: "", btnText: "Learn More" },
    fd: { enabled: false, title: "", text: "", imageUrl: "", url: "", btnText: "View Offers" }
  }
};
let stats = { emi: 0, sip: 0, gst: 0, fd: 0, total: 0 };
let logs = [];
let confirmCallback = null;

const $ = (id) => document.getElementById(id);

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;").replace(/</g, "&lt;")
    .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
function slugify(text) {
  return String(text || "").toLowerCase().trim()
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}
function formatDate(iso) {
  if (!iso) return "—";
  const d = new Date(iso);
  return isNaN(d) ? "—" : d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}
function formatDateTime(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  return isNaN(d) ? "" : d.toLocaleString("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
}
function showToast(message, type = "success") {
  const container = $("toast-container");
  const toast = document.createElement("div");
  toast.className = `toast ${type === "error" ? "toast-error" : "toast-success"}`;
  toast.innerHTML = `<span>${escapeHtml(message)}</span><button class="opacity-70 hover:opacity-100">&times;</button>`;
  toast.querySelector("button").addEventListener("click", () => toast.remove());
  container.appendChild(toast);
  setTimeout(() => toast.remove(), 4200);
}
function openConfirm(title, text, onConfirm, btnLabel = "Confirm") {
  $("confirm-title").textContent = title;
  $("confirm-text").textContent = text;
  $("confirm-ok").textContent = btnLabel;
  confirmCallback = onConfirm;
  const modal = $("confirm-modal");
  modal.classList.remove("hidden"); modal.classList.add("flex");
}
function closeConfirm() {
  const modal = $("confirm-modal");
  modal.classList.add("hidden"); modal.classList.remove("flex");
  confirmCallback = null;
}
$("confirm-cancel").addEventListener("click", closeConfirm);
$("confirm-backdrop").addEventListener("click", closeConfirm);
$("confirm-ok").addEventListener("click", async () => {
  const cb = confirmCallback;
  closeConfirm();
  if (cb) await cb();
});

// ================= AUDIT LOG HELPER =================
async function logAction(action, details) {
  try {
    await addDoc(collection(db, "logs"), {
      action,
      details,
      by: auth.currentUser?.email || "admin",
      createdAt: new Date().toISOString()
    });
  } catch (e) {}
}

// ================= AUTH =================
$("toggle-pass").addEventListener("click", () => {
  const input = $("admin-pass");
  const isPass = input.type === "password";
  input.type = isPass ? "text" : "password";
  $("toggle-pass").textContent = isPass ? "Hide" : "Show";
});

$("login-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const email = $("admin-email").value.trim();
  const password = $("admin-pass").value;
  const errBox = $("login-error");
  $("login-btn-text").textContent = "Signing in...";
  $("login-spinner").classList.remove("hidden");
  errBox.classList.add("hidden");
  try {
    await signInWithEmailAndPassword(auth, email, password);
  } catch (err) {
    errBox.textContent = err.message || "Login failed";
    errBox.classList.remove("hidden");
  } finally {
    $("login-btn-text").textContent = "Sign In to Console";
    $("login-spinner").classList.add("hidden");
  }
});

$("logout-btn").addEventListener("click", () => signOut(auth));

onAuthStateChanged(auth, async (user) => {
  if (user) {
    $("login-view").classList.add("hidden");
    $("dashboard-view").classList.remove("hidden");
    $("admin-user-email").textContent = user.email || "admin";
    await loadAllData();
  } else {
    $("login-view").classList.remove("hidden");
    $("dashboard-view").classList.add("hidden");
  }
});

// ================= NAVIGATION =================
const sectionMeta = {
  overview: { title: "Overview & Stats", subtitle: "Real-time metrics, tool usage & audit trail" },
  blogs: { title: "Blogs Manager", subtitle: "Draft, schedule, publish & manage SEO articles" },
  messages: { title: "Inbox Messages", subtitle: "Read/unread, star, search and export inquiries" },
  rates: { title: "Rates & Affiliate Banners", subtitle: "Dynamic calculator defaults and monetization banners" },
  settings: { title: "Site, Security & Backup", subtitle: "AdSense, ticker, maintenance, password & backups" }
};

function switchSection(name) {
  ["overview", "blogs", "messages", "rates", "settings"].forEach(sec => {
    $(`section-${sec}`).classList.toggle("hidden", sec !== name);
  });
  document.querySelectorAll(".nav-btn").forEach(btn => {
    btn.classList.toggle("active", btn.dataset.section === name);
  });
  $("page-title").textContent = sectionMeta[name]?.title || "Dashboard";
  $("page-subtitle").textContent = sectionMeta[name]?.subtitle || "";
  closeSidebarMobile();
}
document.querySelectorAll(".nav-btn").forEach(btn => btn.addEventListener("click", () => switchSection(btn.dataset.section)));
document.querySelectorAll("[data-goto]").forEach(btn => btn.addEventListener("click", () => switchSection(btn.dataset.goto)));

function openSidebarMobile() {
  $("sidebar").classList.remove("-translate-x-full");
  $("sidebar-overlay").classList.remove("hidden");
}
function closeSidebarMobile() {
  if (window.innerWidth < 1024) $("sidebar").classList.add("-translate-x-full");
  $("sidebar-overlay").classList.add("hidden");
}
$("open-sidebar").addEventListener("click", openSidebarMobile);
$("close-sidebar").addEventListener("click", closeSidebarMobile);
$("sidebar-overlay").addEventListener("click", closeSidebarMobile);

// ================= LOAD DATA =================
async function loadAllData() {
  await Promise.all([loadBlogs(), loadMessages(), loadSettings(), loadStats(), loadLogs()]);
  renderOverview();
  renderBlogsTable();
  renderMessagesList();
  populateRatesAndAffiliatesForm();
}

$("refresh-btn").addEventListener("click", async () => {
  await loadAllData();
  showToast("Dashboard refreshed from Firestore");
});

async function loadBlogs() {
  try {
    const snap = await getDocs(collection(db, "blogs"));
    blogs = snap.docs.map(d => ({ id: d.id, views: 0, ...d.data() }))
      .sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""));
  } catch (e) { showToast("Blogs load error: " + e.message, "error"); }
}

async function loadMessages() {
  try {
    const snap = await getDocs(collection(db, "messages"));
    messages = snap.docs.map(d => ({ id: d.id, read: false, starred: false, ...d.data() }))
      .sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""));
  } catch (e) { showToast("Messages load error: " + e.message, "error"); }
}

async function loadSettings() {
  try {
    const snap = await getDoc(doc(db, "settings", "site"));
    if (snap.exists()) {
      const d = snap.data();
      settings = {
        ...settings,
        ...d,
        calculator_rates: { ...settings.calculator_rates, ...(d.calculator_rates || {}) },
        affiliates: {
          emi: { ...settings.affiliates.emi, ...(d.affiliates?.emi || {}) },
          sip: { ...settings.affiliates.sip, ...(d.affiliates?.sip || {}) },
          gst: { ...settings.affiliates.gst, ...(d.affiliates?.gst || {}) },
          fd:  { ...settings.affiliates.fd,  ...(d.affiliates?.fd  || {}) }
        }
      };
    }
    $("set-title").value = settings.site_title || "Paisa Plus";
    $("set-email").value = settings.contact_email || "";
    $("set-adsense").value = settings.adsense_code || "";
    $("set-adsense-enabled").checked = settings.adsense_enabled !== false;
    $("set-announcement").value = settings.announcement || "";
    $("set-announcement-enabled").checked = Boolean(settings.announcement_enabled);
    $("set-maintenance").checked = Boolean(settings.maintenance_mode);
    $("set-maintenance-msg").value = settings.maintenance_message || "";
  } catch (e) {}
}

async function loadStats() {
  try {
    const snap = await getDoc(doc(db, "stats", "tools"));
    if (snap.exists()) {
      const d = snap.data();
      stats = { emi: d.emi || 0, sip: d.sip || 0, gst: d.gst || 0, fd: d.fd || 0, total: d.total || 0 };
    }
  } catch (e) {}
}

async function loadLogs() {
  try {
    const snap = await getDocs(collection(db, "logs"));
    logs = snap.docs.map(d => ({ id: d.id, ...d.data() }))
      .sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""))
      .slice(0, 30);
  } catch (e) {}
}

// ================= OVERVIEW =================
function renderOverview() {
  $("stat-blogs").textContent = blogs.length;
  const pubCount = blogs.filter(b => (b.status || "published") === "published").length;
  const draftCount = blogs.filter(b => b.status === "draft").length;
  const schedCount = blogs.filter(b => b.status === "scheduled").length;
  $("stat-blogs-sub").textContent = `Published: ${pubCount} | Drafts: ${draftCount} | Scheduled: ${schedCount}`;
  $("nav-blog-count").textContent = blogs.length;

  $("stat-messages").textContent = messages.length;
  const unread = messages.filter(m => !m.read).length;
  $("stat-messages-sub").textContent = `Unread: ${unread}`;
  $("nav-msg-count").textContent = unread || messages.length;

  $("stat-tool-total").textContent = stats.total;
  $("stat-site-status").textContent = settings.maintenance_mode ? "Maintenance" : "Live";
  $("stat-adsense-sub").textContent = (settings.adsense_code && settings.adsense_enabled) ? "AdSense: Active" : "AdSense: Not Set";

  // Tool usage bars
  const maxVal = Math.max(stats.emi, stats.sip, stats.gst, stats.fd, 1);
  const tools = [
    { key: "emi", label: "EMI Calculator", color: "bg-red-500", val: stats.emi },
    { key: "sip", label: "SIP Calculator", color: "bg-purple-500", val: stats.sip },
    { key: "gst", label: "GST Calculator", color: "bg-blue-500", val: stats.gst },
    { key: "fd", label: "FD Calculator", color: "bg-yellow-500", val: stats.fd }
  ];
  $("tool-usage-bars").innerHTML = tools.map(t => `
    <div>
      <div class="flex justify-between text-xs mb-1">
        <span class="text-slate-300 font-semibold">${t.label}</span>
        <span class="text-slate-400">${t.val} uses</span>
      </div>
      <div class="w-full h-2.5 rounded-full bg-slate-800 overflow-hidden">
        <div class="${t.color} h-full rounded-full" style="width:${Math.round((t.val / maxVal) * 100)}%"></div>
      </div>
    </div>
  `).join("");

  // Top viewed blogs
  const topBlogs = [...blogs].sort((a, b) => (b.views || 0) - (a.views || 0)).slice(0, 5);
  $("top-viewed-blogs").innerHTML = topBlogs.length
    ? topBlogs.map(b => `
      <div class="flex items-center justify-between p-3 rounded-xl bg-slate-900/70 border border-slate-800">
        <span class="text-sm text-slate-200 truncate pr-2">${escapeHtml(b.title)}</span>
        <span class="text-xs font-bold text-emerald-400 shrink-0">${b.views || 0} views</span>
      </div>`).join("")
    : `<p class="text-slate-500 text-sm">No blog views recorded yet.</p>`;

  // Recent Blogs
  $("overview-recent-blogs").innerHTML = blogs.length
    ? blogs.slice(0, 5).map(b => `
      <div class="flex items-center justify-between gap-2 p-3 rounded-xl bg-slate-900/70 border border-slate-800">
        <div class="min-w-0">
          <p class="text-sm font-semibold text-slate-100 truncate">${escapeHtml(b.title)}</p>
          <span class="text-[11px] text-emerald-400">${escapeHtml(b.category || "Finance")} • ${b.status || "published"}</span>
        </div>
        <span class="text-[11px] text-slate-500 shrink-0">${formatDate(b.createdAt)}</span>
      </div>`).join("")
    : `<p class="text-slate-500 text-sm">No blogs yet.</p>`;

  // Audit Logs
  $("overview-audit-logs").innerHTML = logs.length
    ? logs.slice(0, 8).map(l => `
      <div class="p-2.5 rounded-lg bg-slate-900/70 border border-slate-800 flex justify-between gap-2">
        <div>
          <span class="font-bold text-emerald-400">${escapeHtml(l.action)}</span>
          <p class="text-slate-300">${escapeHtml(l.details)}</p>
        </div>
        <span class="text-slate-500 shrink-0">${formatDateTime(l.createdAt)}</span>
      </div>`).join("")
    : `<p class="text-slate-500">No admin actions logged yet.</p>`;
}

// ================= BLOGS MANAGER =================
function populateCategoryFilter() {
  const select = $("blog-category-filter");
  const current = select.value || "ALL";
  const cats = Array.from(new Set(blogs.map(b => (b.category || "Finance").trim()))).sort();
  select.innerHTML = `<option value="ALL">All Categories (${blogs.length})</option>` +
    cats.map(c => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join("");
  if ([...select.options].some(o => o.value === current)) select.value = current;
}

function getEffectiveStatus(b) {
  const st = b.status || "published";
  if (st === "scheduled" && b.publishAt) {
    return new Date(b.publishAt) <= new Date() ? "published" : "scheduled";
  }
  return st;
}

function renderBlogsTable() {
  populateCategoryFilter();
  const q = ($("blog-search").value || "").toLowerCase().trim();
  const cat = $("blog-category-filter").value || "ALL";
  const stFilter = $("blog-status-filter").value || "ALL";

  const filtered = blogs.filter(b => {
    const eff = getEffectiveStatus(b);
    const matchCat = cat === "ALL" || (b.category || "Finance").trim() === cat;
    const matchSt = stFilter === "ALL" || eff === stFilter;
    const matchText = !q ||
      (b.title || "").toLowerCase().includes(q) ||
      (b.slug || "").toLowerCase().includes(q) ||
      (b.description || "").toLowerCase().includes(q);
    return matchCat && matchSt && matchText;
  });

  const tbody = $("blog-table-body");
  if (!filtered.length) {
    tbody.innerHTML = `<tr><td colspan="5" class="px-5 py-8 text-center text-slate-400 text-sm">No blogs match your filter.</td></tr>`;
    return;
  }

  const badgeClass = {
    published: "bg-emerald-500/15 text-emerald-300 border-emerald-500/25",
    draft: "bg-slate-700/40 text-slate-300 border-slate-600/40",
    scheduled: "bg-amber-500/15 text-amber-300 border-amber-500/25"
  };

  tbody.innerHTML = filtered.map(b => {
    const eff = getEffectiveStatus(b);
    const thumb = b.imageUrl
      ? `<img src="${escapeHtml(b.imageUrl)}" alt="" class="w-10 h-10 rounded-lg object-cover shrink-0 border border-slate-700">`
      : `<div class="w-10 h-10 rounded-lg bg-slate-800 border border-slate-700 flex items-center justify-center text-xs text-slate-500 shrink-0">P+</div>`;
    return `
      <tr class="hover:bg-slate-800/40 transition">
        <td class="px-5 py-4">
          <div class="flex items-center gap-3">
            ${thumb}
            <div class="min-w-0">
              <p class="font-semibold text-slate-100 truncate max-w-sm">${escapeHtml(b.title)}</p>
              <p class="text-xs text-slate-500 truncate max-w-sm">${escapeHtml(b.slug || slugify(b.title))}</p>
            </div>
          </div>
        </td>
        <td class="px-5 py-4">
          <span class="px-2.5 py-1 rounded-full text-xs font-semibold border ${badgeClass[eff] || badgeClass.published}">${eff}</span>
        </td>
        <td class="px-5 py-4">
          <span class="px-2.5 py-1 rounded-full text-xs font-semibold bg-blue-500/15 text-blue-300 border border-blue-500/25">${escapeHtml(b.category || "Finance")}</span>
        </td>
        <td class="px-5 py-4 text-xs text-slate-300 font-bold">${b.views || 0}</td>
        <td class="px-5 py-4 text-right whitespace-nowrap space-x-2">
          <button data-edit="${b.id}" class="px-3 py-1.5 rounded-lg bg-blue-500/15 text-blue-300 hover:bg-blue-500/25 text-xs font-semibold">Edit</button>
          <button data-del="${b.id}" class="px-3 py-1.5 rounded-lg bg-red-500/15 text-red-300 hover:bg-red-500/25 text-xs font-semibold">Delete</button>
        </td>
      </tr>`;
  }).join("");

  tbody.querySelectorAll("[data-edit]").forEach(btn => btn.addEventListener("click", () => openBlogModal(btn.dataset.edit)));
  tbody.querySelectorAll("[data-del]").forEach(btn => btn.addEventListener("click", () => askDeleteBlog(btn.dataset.del)));
}

$("blog-search").addEventListener("input", renderBlogsTable);
$("blog-category-filter").addEventListener("change", renderBlogsTable);
$("blog-status-filter").addEventListener("change", renderBlogsTable);

// ================= BLOG MODAL =================
function openBlogModal(id = null) {
  const modal = $("blog-modal");
  if (id) {
    const post = blogs.find(b => b.id === id);
    if (!post) return;
    $("modal-heading").textContent = "Edit Blog Post";
    $("blog-id").value = post.id;
    $("blog-title").value = post.title || "";
    $("blog-slug").value = post.slug || slugify(post.title);
    $("blog-category").value = post.category || "Finance";
    $("blog-status").value = post.status || "published";
    $("blog-publish-at").value = post.publishAt || "";
    $("blog-image").value = post.imageUrl || "";
    $("blog-desc").value = post.description || "";
    $("blog-content").value = post.content || "";
  } else {
    $("modal-heading").textContent = "Add New Blog";
    $("blog-id").value = "";
    $("blog-title").value = "";
    $("blog-slug").value = "";
    $("blog-category").value = "Finance";
    $("blog-status").value = "published";
    $("blog-publish-at").value = "";
    $("blog-image").value = "";
    $("blog-desc").value = "";
    $("blog-content").value = "";
  }
  modal.classList.remove("hidden"); modal.classList.add("flex");
}
function closeBlogModal() {
  const modal = $("blog-modal");
  modal.classList.add("hidden"); modal.classList.remove("flex");
}
$("top-new-blog-btn").addEventListener("click", () => openBlogModal());
$("blogs-add-btn").addEventListener("click", () => openBlogModal());
$("close-blog-modal").addEventListener("click", closeBlogModal);
$("cancel-blog-modal").addEventListener("click", closeBlogModal);
$("blog-modal-backdrop").addEventListener("click", closeBlogModal);

$("blog-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const id = $("blog-id").value;
  const title = $("blog-title").value.trim();
  const slug = ($("blog-slug").value.trim() || slugify(title));
  const category = $("blog-category").value.trim() || "Finance";
  const status = $("blog-status").value;
  const publishAt = $("blog-publish-at").value;
  const imageUrl = $("blog-image").value.trim();
  const description = $("blog-desc").value.trim();
  const content = $("blog-content").value.trim();

  if (!title || !content) { showToast("Title and Content are required", "error"); return; }

  const btn = $("save-blog-btn");
  btn.disabled = true; btn.textContent = "Saving...";

  const payload = {
    title, slug, category, status, publishAt, imageUrl, description, content,
    updatedAt: new Date().toISOString()
  };

  try {
    if (id) {
      await updateDoc(doc(db, "blogs", id), payload);
      await logAction("UPDATE_BLOG", `Updated blog: ${title}`);
      showToast("Blog updated!");
    } else {
      payload.createdAt = new Date().toISOString();
      payload.views = 0;
      await addDoc(collection(db, "blogs"), payload);
      await logAction("CREATE_BLOG", `Created blog (${status}): ${title}`);
      showToast("New blog created!");
    }
    closeBlogModal();
    await Promise.all([loadBlogs(), loadLogs()]);
    renderOverview(); renderBlogsTable();
  } catch (err) {
    showToast("Save failed: " + err.message, "error");
  } finally {
    btn.disabled = false; btn.textContent = "Save Blog";
  }
});

function askDeleteBlog(id) {
  const post = blogs.find(b => b.id === id);
  openConfirm("Delete Blog Post?", `"${post?.title || "This blog"}" will be permanently removed.`, async () => {
    try {
      await deleteDoc(doc(db, "blogs", id));
      await logAction("DELETE_BLOG", `Deleted blog: ${post?.title || id}`);
      showToast("Blog deleted");
      await Promise.all([loadBlogs(), loadLogs()]);
      renderOverview(); renderBlogsTable();
    } catch (e) { showToast("Delete failed: " + e.message, "error"); }
  }, "Delete");
}

// ================= MESSAGES INBOX =================
function renderMessagesList() {
  const q = ($("msg-search").value || "").toLowerCase().trim();
  const filter = $("msg-filter").value || "ALL";
  const list = $("messages-list");

  const filtered = messages.filter(m => {
    const matchQ = !q || (m.name || "").toLowerCase().includes(q) ||
      (m.email || "").toLowerCase().includes(q) || (m.message || "").toLowerCase().includes(q);
    const matchF = filter === "ALL" || (filter === "unread" && !m.read) || (filter === "starred" && m.starred);
    return matchQ && matchF;
  });

  if (!filtered.length) {
    list.innerHTML = `<div class="glass-panel p-10 rounded-2xl text-center text-slate-400 text-sm">${messages.length ? "No messages match your filter." : "Inbox is empty."}</div>`;
    return;
  }

  list.innerHTML = filtered.map(m => `
    <div class="glass-panel p-5 rounded-2xl flex flex-col md:flex-row md:items-start justify-between gap-4 ${m.read ? "opacity-90" : "border-amber-500/40"}">
      <div class="space-y-1.5 min-w-0">
        <div class="flex flex-wrap items-center gap-2">
          <button data-star="${m.id}" class="text-lg leading-none ${m.starred ? "text-amber-400" : "text-slate-600 hover:text-amber-300"}">${m.starred ? "★" : "☆"}</button>
          <h4 class="font-bold text-white">${escapeHtml(m.name)}</h4>
          ${!m.read ? `<span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">UNREAD</span>` : ""}
          <span class="text-xs text-amber-300">&lt;${escapeHtml(m.email)}&gt;</span>
          <span class="text-xs text-slate-500">&bull; ${formatDateTime(m.createdAt)}</span>
        </div>
        <p class="text-sm text-slate-300 whitespace-pre-line pt-1">${escapeHtml(m.message)}</p>
      </div>
      <div class="flex md:flex-col gap-2 shrink-0">
        <button data-toggle-read="${m.id}" class="px-3.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold">${m.read ? "Mark Unread" : "Mark Read"}</button>
        <a href="mailto:${escapeHtml(m.email)}?subject=Re:%20Paisa%20Plus%20Inquiry" class="px-3.5 py-1.5 rounded-lg bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25 text-xs font-semibold text-center">Reply Mail</a>
        <button data-msgdel="${m.id}" class="px-3.5 py-1.5 rounded-lg bg-red-500/15 text-red-300 hover:bg-red-500/25 text-xs font-semibold">Delete</button>
      </div>
    </div>
  `).join("");

  list.querySelectorAll("[data-star]").forEach(btn => btn.addEventListener("click", async () => {
    const m = messages.find(x => x.id === btn.dataset.star);
    if (!m) return;
    await updateDoc(doc(db, "messages", m.id), { starred: !m.starred });
    await loadMessages(); renderOverview(); renderMessagesList();
  }));

  list.querySelectorAll("[data-toggle-read]").forEach(btn => btn.addEventListener("click", async () => {
    const m = messages.find(x => x.id === btn.dataset.toggleRead);
    if (!m) return;
    await updateDoc(doc(db, "messages", m.id), { read: !m.read });
    await loadMessages(); renderOverview(); renderMessagesList();
  }));

  list.querySelectorAll("[data-msgdel]").forEach(btn => btn.addEventListener("click", () => {
    openConfirm("Delete Message?", "This inquiry will be permanently deleted.", async () => {
      try {
        await deleteDoc(doc(db, "messages", btn.dataset.msgdel));
        await logAction("DELETE_MESSAGE", `Deleted message ${btn.dataset.msgdel}`);
        showToast("Message deleted");
        await Promise.all([loadMessages(), loadLogs()]);
        renderOverview(); renderMessagesList();
      } catch (e) { showToast("Delete failed: " + e.message, "error"); }
    }, "Delete");
  }));
}

$("msg-search").addEventListener("input", renderMessagesList);
$("msg-filter").addEventListener("change", renderMessagesList);

$("export-csv-btn").addEventListener("click", () => {
  if (!messages.length) { showToast("No messages to export", "error"); return; }
  const rows = [["Name", "Email", "Message", "Read", "Starred", "Date"]];
  messages.forEach(m => {
    rows.push([
      m.name || "", m.email || "", (m.message || "").replace(/"/g, '""'),
      m.read ? "Yes" : "No", m.starred ? "Yes" : "No", m.createdAt || ""
    ]);
  });
  const csv = "\uFEFF" + rows.map(r => r.map(c => `"${c}"`).join(",")).join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `paisaplus-messages-${Date.now()}.csv`;
  a.click();
  URL.revokeObjectURL(a.href);
  showToast("Messages CSV exported!");
});

// ================= RATES & AFFILIATES =================
function populateRatesAndAffiliatesForm() {
  const r = settings.calculator_rates || {};
  $("rate-emi-rate").value = r.emi_rate ?? 8.5;
  $("rate-emi-years").value = r.emi_years ?? 20;
  $("rate-sip-rate").value = r.sip_rate ?? 12;
  $("rate-sip-years").value = r.sip_years ?? 10;
  $("rate-fd-rate").value = r.fd_rate ?? 7.1;
  $("rate-fd-years").value = r.fd_years ?? 5;

  ["emi", "sip", "gst", "fd"].forEach(k => {
    const a = settings.affiliates?.[k] || {};
    $(`aff-${k}-enabled`).checked = Boolean(a.enabled);
    $(`aff-${k}-title`).value = a.title || "";
    $(`aff-${k}-text`).value = a.text || "";
    $(`aff-${k}-image`).value = a.imageUrl || "";
    $(`aff-${k}-url`).value = a.url || "";
    $(`aff-${k}-btn`).value = a.btnText || "";
  });
}

$("save-rates-btn").addEventListener("click", async () => {
  const calculator_rates = {
    emi_rate: parseFloat($("rate-emi-rate").value) || 8.5,
    emi_years: parseFloat($("rate-emi-years").value) || 20,
    sip_rate: parseFloat($("rate-sip-rate").value) || 12,
    sip_years: parseFloat($("rate-sip-years").value) || 10,
    fd_rate: parseFloat($("rate-fd-rate").value) || 7.1,
    fd_years: parseFloat($("rate-fd-years").value) || 5
  };
  const affiliates = {};
  ["emi", "sip", "gst", "fd"].forEach(k => {
    affiliates[k] = {
      enabled: $(`aff-${k}-enabled`).checked,
      title: $(`aff-${k}-title`).value.trim(),
      text: $(`aff-${k}-text`).value.trim(),
      imageUrl: $(`aff-${k}-image`).value.trim(),
      url: $(`aff-${k}-url`).value.trim(),
      btnText: $(`aff-${k}-btn`).value.trim() || "Learn More"
    };
  });

  try {
    await setDoc(doc(db, "settings", "site"), { calculator_rates, affiliates }, { merge: true });
    settings.calculator_rates = calculator_rates;
    settings.affiliates = affiliates;
    await logAction("UPDATE_RATES_AFFILIATES", "Updated calculator defaults and affiliate banners");
    await loadLogs(); renderOverview();
    showToast("Rates & Affiliate Banners saved!");
  } catch (e) { showToast("Save error: " + e.message, "error"); }
});

// ================= SETTINGS, SECURITY, BACKUP =================
$("save-settings-btn").addEventListener("click", async () => {
  const payload = {
    site_title: $("set-title").value.trim(),
    contact_email: $("set-email").value.trim(),
    adsense_code: $("set-adsense").value.trim(),
    adsense_enabled: $("set-adsense-enabled").checked,
    announcement: $("set-announcement").value.trim(),
    announcement_enabled: $("set-announcement-enabled").checked,
    maintenance_mode: $("set-maintenance").checked,
    maintenance_message: $("set-maintenance-msg").value.trim()
  };
  try {
    await setDoc(doc(db, "settings", "site"), payload, { merge: true });
    settings = { ...settings, ...payload };
    await logAction("UPDATE_SETTINGS", "Updated site/AdSense/announcement/maintenance settings");
    await loadLogs(); renderOverview();
    showToast("All settings saved!");
  } catch (e) { showToast("Settings error: " + e.message, "error"); }
});

// Change Password
$("change-pass-btn").addEventListener("click", async () => {
  const cur = $("cur-pass").value;
  const next = $("new-pass").value;
  if (!cur || next.length < 6) { showToast("Enter current password and new password (min 6 chars)", "error"); return; }
  try {
    const user = auth.currentUser;
    const cred = EmailAuthProvider.credential(user.email, cur);
    await reauthenticateWithCredential(user, cred);
    await updatePassword(user, next);
    $("cur-pass").value = ""; $("new-pass").value = "";
    await logAction("CHANGE_PASSWORD", "Admin password updated");
    showToast("Password updated successfully!");
  } catch (e) {
    showToast("Password error: " + e.message, "error");
  }
});

// Backup JSON
$("download-backup-btn").addEventListener("click", async () => {
  try {
    const [bSnap, mSnap, sSnap, stSnap, lSnap] = await Promise.all([
      getDocs(collection(db, "blogs")),
      getDocs(collection(db, "messages")),
      getDoc(doc(db, "settings", "site")),
      getDoc(doc(db, "stats", "tools")),
      getDocs(collection(db, "logs"))
    ]);
    const backup = {
      exportedAt: new Date().toISOString(),
      blogs: bSnap.docs.map(d => ({ id: d.id, ...d.data() })),
      messages: mSnap.docs.map(d => ({ id: d.id, ...d.data() })),
      settings: sSnap.exists() ? sSnap.data() : {},
      stats: stSnap.exists() ? stSnap.data() : {},
      logs: lSnap.docs.map(d => ({ id: d.id, ...d.data() }))
    };
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `paisaplus-backup-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
    await logAction("BACKUP_DOWNLOAD", "Downloaded full JSON backup");
    showToast("Backup JSON downloaded!");
  } catch (e) { showToast("Backup error: " + e.message, "error"); }
});

// Restore JSON
$("restore-backup-input").addEventListener("change", async (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  try {
    const text = await file.text();
    const data = JSON.parse(text);
    openConfirm("Restore Backup?", "Blogs and settings from the JSON file will be added/merged into Firestore.", async () => {
      let added = 0;
      if (Array.isArray(data.blogs)) {
        for (const b of data.blogs) {
          const { id, ...rest } = b;
          await addDoc(collection(db, "blogs"), {
            title: rest.title || "Untitled",
            slug: rest.slug || slugify(rest.title || "untitled"),
            category: rest.category || "Finance",
            status: rest.status || "published",
            publishAt: rest.publishAt || "",
            imageUrl: rest.imageUrl || "",
            description: rest.description || "",
            content: rest.content || "",
            views: rest.views || 0,
            createdAt: rest.createdAt || new Date().toISOString(),
            updatedAt: new Date().toISOString()
          });
          added++;
        }
      }
      if (data.settings && typeof data.settings === "object") {
        await setDoc(doc(db, "settings", "site"), data.settings, { merge: true });
      }
      await logAction("BACKUP_RESTORE", `Restored ${added} blogs and settings from JSON`);
      await loadAllData();
      showToast(`Backup restored! ${added} blogs imported.`);
    }, "Restore");
  } catch (err) {
    showToast("Invalid JSON backup file", "error");
  } finally {
    e.target.value = "";
  }
});

// ================= SEED 20 DEFAULT BLOGS =================
const DEFAULT_20_BLOGS = [
  { title: "How to Choose the Best Home Loan in 2024?", category: "Loans", description: "CIBIL score, interest rates, hidden charges and fixed vs floating home loans explained.", content: "<h2>1. Check Your CIBIL Score</h2><p>A CIBIL score of 750+ helps you get lower home loan interest rates from SBI, HDFC, and ICICI.</p><h2>2. Compare Interest Rates</h2><p>Even a 0.5% difference saves lakhs over 20 years. Use our <a href='../emi-calculator.html'>EMI Calculator</a>.</p><h2>3. Hidden Charges</h2><p>Watch processing fees, legal charges, and valuation fees.</p><h2>Fixed vs Floating</h2><ul><li><strong>Fixed:</strong> Constant EMI.</li><li><strong>Floating:</strong> Changes with repo rate; best for long tenures.</li></ul>" },
  { title: "SIP vs Lump Sum: Which is Better?", category: "Investing", description: "Compare monthly SIP investing vs one-time lump sum investment in mutual funds.", content: "<h2>SIP Investing</h2><p>A Systematic Investment Plan averages out purchase cost across market cycles via Rupee Cost Averaging.</p><h2>Lump Sum Investing</h2><p>Best when deploying surplus cash during undervalued markets.</p><h2>Verdict</h2><p>Salaried investors should prefer SIP for 10+ year goals. Use our <a href='../sip-calculator.html'>SIP Calculator</a>.</p>" },
  { title: "What is GST? Complete Guide to CGST, SGST & IGST", category: "Taxation", description: "Understand GST slabs 0%, 5%, 12%, 18%, 28% and intra-state vs inter-state tax split.", content: "<h2>GST Slabs</h2><ul><li>0%: Essentials</li><li>5%: Basic goods</li><li>12%: Processed foods</li><li>18%: IT & services</li><li>28%: Luxury & tobacco</li></ul><h2>CGST vs SGST vs IGST</h2><p>Intra-state splits equally into CGST + SGST. Inter-state uses IGST. Check <a href='../gst-calculator.html'>GST Calculator</a>.</p>" },
  { title: "FD vs RD: Which Savings Instrument Should You Pick?", category: "Savings", description: "Fixed Deposit vs Recurring Deposit interest rates and suitability.", content: "<h2>FD Overview</h2><p>Lump sum deposit with guaranteed 6.5%-7.5% returns.</p><h2>RD Overview</h2><p>Monthly deposits ideal for salaried savers.</p><p>Calculate maturity with <a href='../fd-calculator.html'>FD Calculator</a>.</p>" },
  { title: "How to Calculate EMI and Reduce Your Loan Burden", category: "Loans", description: "Learn the EMI formula and ways to lower monthly payments.", content: "<h2>EMI Formula</h2><p>EMI = P x R x (1+R)^N / [(1+R)^N-1].</p><h2>Tips to Reduce EMI</h2><ul><li>Higher down payment</li><li>750+ CIBIL score</li><li>Part prepayment</li></ul><p>Try <a href='../emi-calculator.html'>EMI Calculator</a>.</p>" },
  { title: "Old vs New Income Tax Regime Comparison", category: "Taxation", description: "Compare tax slabs and deductions under 80C vs New Regime.", content: "<h2>New Regime</h2><p>Lower slab rates, standard deduction ₹75,000, no 80C deductions.</p><h2>Old Regime</h2><p>Higher slabs but allows 80C, HRA, 80D and home loan interest deductions.</p>" },
  { title: "7 Benefits of Starting SIP Early in Your 20s", category: "Investing", description: "Why compounding rewards young investors massively.", content: "<h2>Compounding Advantage</h2><p>Starting at 22 vs 32 can more than double your retirement corpus.</p><p>Use <a href='../sip-calculator.html'>SIP Calculator</a> to test.</p>" },
  { title: "What is Rupee Cost Averaging in SIP?", category: "Investing", description: "How buying more units when markets fall reduces average cost.", content: "<h2>How It Works</h2><p>Fixed monthly investment buys more units at low NAV and fewer at high NAV, lowering break-even cost.</p>" },
  { title: "How CIBIL Score Affects Your Loan EMI", category: "Loans", description: "How 750+ score saves lakhs in interest.", content: "<h2>CIBIL Impact</h2><p>Score 750+ gets best rates (~8.4%), while sub-650 gets expensive or rejected loans.</p>" },
  { title: "Step-Up SIP vs Regular SIP", category: "Investing", description: "Increase SIP yearly with salary hikes to grow faster.", content: "<h2>Step-Up SIP</h2><p>Increasing SIP by 10% yearly can add 50%+ extra maturity corpus over 20 years.</p>" },
  { title: "Cumulative vs Non-Cumulative FD", category: "Savings", description: "Reinvest interest vs monthly payout FDs.", content: "<h2>Cumulative FD</h2><p>Compounds quarterly; paid at maturity.</p><h2>Non-Cumulative FD</h2><p>Monthly/quarterly interest payouts for regular income.</p>" },
  { title: "GST on Online Shopping & Services in India", category: "Taxation", description: "GST on Swiggy, Zomato, Amazon, mobile bills.", content: "<h2>Common GST Rates</h2><ul><li>Food apps: 5%</li><li>Electronics: 18%</li><li>Mobile bills: 18%</li></ul>" },
  { title: "Home Loan Prepayment: Pay or Invest?", category: "Loans", description: "Bonus dilemma: prepay loan or invest in mutual funds.", content: "<h2>Comparison</h2><p>Prepaying 8.5% loan gives tax-free 8.5% saving; equity SIP may yield 12% long-term.</p>" },
  { title: "What is PPF and How to Calculate Returns?", category: "Savings", description: "15-year tax-free Public Provident Fund guide.", content: "<h2>PPF Rules</h2><p>₹500 to ₹1.5 lakh/year, EEE tax status, ~7.1% sovereign guaranteed interest.</p>" },
  { title: "Emergency Fund: How Much to Save Before Loan?", category: "Personal Finance", description: "Save 6-12 months expenses before taking EMI.", content: "<h2>Why It Matters</h2><p>Protects your EMI and CIBIL score during job loss or medical emergencies.</p>" },
  { title: "Understanding Compound Interest & Rule of 72", category: "Investing", description: "How interest on interest grows wealth.", content: "<h2>Rule of 72</h2><p>Divide 72 by return rate to find years to double money. At 12%, money doubles in 6 years.</p>" },
  { title: "Car Loan EMI: Tips to Get Lower Interest", category: "Loans", description: "5 tips to reduce car loan EMI.", content: "<h2>Tips</h2><ul><li>Pay 25% down payment</li><li>Keep tenure 3-5 years</li><li>Compare PSU bank vs dealer finance</li></ul>" },
  { title: "Tax Benefits on Home Loan Under 24(b) & 80C", category: "Taxation", description: "Save tax on home loan interest and principal.", content: "<h2>Section 24(b)</h2><p>Up to ₹2 lakh interest deduction in Old Regime.</p><h2>Section 80C</h2><p>Up to ₹1.5 lakh principal repayment deduction.</p>" },
  { title: "Debt-to-Income Ratio & Loan Eligibility", category: "Personal Finance", description: "How FOIR determines loan approval.", content: "<h2>FOIR Rule</h2><p>Banks cap total EMIs at 40%-50% of net monthly income.</p>" },
  { title: "Beginner's Guide to Mutual Funds in India", category: "Investing", description: "Equity, Debt, Hybrid and Index funds explained.", content: "<h2>Types</h2><ul><li>Large Cap: Stable 10-12%</li><li>Mid/Small Cap: High growth, high risk</li><li>Index Funds: Low cost Nifty 50</li><li>Debt Funds: Stable 6-7%</li></ul>" }
];

$("seed-btn").addEventListener("click", () => {
  if (blogs.length >= 20) {
    showToast("20+ blogs already exist. Delete some first to re-seed.", "error");
    return;
  }
  openConfirm("Import 20 Default Blogs?", "This adds 20 financial guides to Firestore.", async () => {
    const btn = $("seed-btn");
    btn.disabled = true; btn.textContent = "Importing...";
    try {
      const baseTime = Date.now();
      for (let i = 0; i < DEFAULT_20_BLOGS.length; i++) {
        const b = DEFAULT_20_BLOGS[i];
        await addDoc(collection(db, "blogs"), {
          ...b,
          slug: slugify(b.title),
          status: "published",
          publishAt: "",
          imageUrl: "",
          views: 0,
          createdAt: new Date(baseTime - (20 - i) * 60000).toISOString(),
          updatedAt: new Date().toISOString()
        });
      }
      await logAction("SEED_BLOGS", "Imported 20 default blogs");
      showToast("20 Blogs imported!");
      await loadAllData();
    } catch (e) {
      showToast("Import failed: " + e.message, "error");
    } finally {
      btn.disabled = false; btn.textContent = "Import 20 Default Blogs";
    }
  }, "Import");
});
