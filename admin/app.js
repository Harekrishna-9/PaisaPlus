import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
  getAuth,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged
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
  setDoc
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

// ================= STATE =================
let blogs = [];
let messages = [];
let settings = { site_title: "Paisa Plus", contact_email: "", adsense_code: "" };
let activeSection = "overview";
let confirmCallback = null;

// ================= HELPERS =================
const $ = (id) => document.getElementById(id);

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function formatDate(iso) {
  if (!iso) return "—";
  const d = new Date(iso);
  if (isNaN(d)) return "—";
  return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

function formatDateTime(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  if (isNaN(d)) return "";
  return d.toLocaleString("en-IN", {
    day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit"
  });
}

function showToast(message, type = "success") {
  const container = $("toast-container");
  const toast = document.createElement("div");
  toast.className = `toast ${type === "error" ? "toast-error" : "toast-success"}`;
  toast.innerHTML = `<span>${escapeHtml(message)}</span><button class="opacity-70 hover:opacity-100">&times;</button>`;
  toast.querySelector("button").addEventListener("click", () => toast.remove());
  container.appendChild(toast);
  setTimeout(() => toast.remove(), 4000);
}

function openConfirm(title, text, onConfirm) {
  $("confirm-title").textContent = title;
  $("confirm-text").textContent = text;
  confirmCallback = onConfirm;
  const modal = $("confirm-modal");
  modal.classList.remove("hidden");
  modal.classList.add("flex");
}

function closeConfirm() {
  const modal = $("confirm-modal");
  modal.classList.add("hidden");
  modal.classList.remove("flex");
  confirmCallback = null;
}

$("confirm-cancel").addEventListener("click", closeConfirm);
$("confirm-backdrop").addEventListener("click", closeConfirm);
$("confirm-ok").addEventListener("click", async () => {
  const cb = confirmCallback;
  closeConfirm();
  if (cb) await cb();
});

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
  const btnText = $("login-btn-text");
  const spinner = $("login-spinner");

  errBox.classList.add("hidden");
  btnText.textContent = "Signing in...";
  spinner.classList.remove("hidden");

  try {
    await signInWithEmailAndPassword(auth, email, password);
  } catch (err) {
    errBox.textContent = err.message || "Login failed. Check your email/password.";
    errBox.classList.remove("hidden");
  } finally {
    btnText.textContent = "Sign In to Console";
    spinner.classList.add("hidden");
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
  overview: { title: "Overview", subtitle: "Real-time metrics from Firebase Firestore" },
  blogs: { title: "Blogs Manager", subtitle: "Create, edit and delete dynamic SEO articles" },
  messages: { title: "Inbox Messages", subtitle: "Messages submitted from the public Contact page" },
  settings: { title: "Site & AdSense", subtitle: "Global website configuration" }
};

function switchSection(name) {
  activeSection = name;
  ["overview", "blogs", "messages", "settings"].forEach(sec => {
    $(`section-${sec}`).classList.toggle("hidden", sec !== name);
  });
  document.querySelectorAll(".nav-btn").forEach(btn => {
    btn.classList.toggle("active", btn.dataset.section === name);
  });
  $("page-title").textContent = sectionMeta[name]?.title || "Dashboard";
  $("page-subtitle").textContent = sectionMeta[name]?.subtitle || "";
  closeSidebarMobile();
}

document.querySelectorAll(".nav-btn").forEach(btn => {
  btn.addEventListener("click", () => switchSection(btn.dataset.section));
});

document.querySelectorAll("[data-goto]").forEach(btn => {
  btn.addEventListener("click", () => switchSection(btn.dataset.goto));
});

// Mobile sidebar
function openSidebarMobile() {
  $("sidebar").classList.remove("-translate-x-full");
  $("sidebar-overlay").classList.remove("hidden");
}
function closeSidebarMobile() {
  if (window.innerWidth < 1024) {
    $("sidebar").classList.add("-translate-x-full");
  }
  $("sidebar-overlay").classList.add("hidden");
}
$("open-sidebar").addEventListener("click", openSidebarMobile);
$("close-sidebar").addEventListener("click", closeSidebarMobile);
$("sidebar-overlay").addEventListener("click", closeSidebarMobile);

// ================= DATA LOADING =================
async function loadAllData() {
  await Promise.all([loadBlogs(), loadMessages(), loadSettings()]);
  renderOverview();
  renderBlogsTable();
  renderMessagesList();
}

$("refresh-btn").addEventListener("click", async () => {
  await loadAllData();
  showToast("Dashboard refreshed from Firestore");
});

async function loadBlogs() {
  try {
    const snap = await getDocs(collection(db, "blogs"));
    blogs = snap.docs
      .map(d => ({ id: d.id, ...d.data() }))
      .sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""));
  } catch (e) {
    showToast("Failed to load blogs: " + e.message, "error");
  }
}

async function loadMessages() {
  try {
    const snap = await getDocs(collection(db, "messages"));
    messages = snap.docs
      .map(d => ({ id: d.id, ...d.data() }))
      .sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""));
  } catch (e) {
    showToast("Failed to load messages: " + e.message, "error");
  }
}

async function loadSettings() {
  try {
    const snap = await getDoc(doc(db, "settings", "site"));
    if (snap.exists()) {
      settings = { ...settings, ...snap.data() };
    }
    $("set-title").value = settings.site_title || "Paisa Plus";
    $("set-email").value = settings.contact_email || "";
    $("set-adsense").value = settings.adsense_code || "";
  } catch (e) {}
}

// ================= OVERVIEW RENDER =================
function renderOverview() {
  $("stat-blogs").textContent = blogs.length;
  $("stat-messages").textContent = messages.length;
  $("nav-blog-count").textContent = blogs.length;
  $("nav-msg-count").textContent = messages.length;

  const categories = new Set(blogs.map(b => (b.category || "Finance").trim()));
  $("stat-categories").textContent = categories.size;

  const hasAdsense = Boolean(settings.adsense_code && settings.adsense_code.trim());
  $("stat-adsense").textContent = hasAdsense ? "Active" : "Not Set";

  // Recent Blogs
  const rb = $("overview-recent-blogs");
  if (!blogs.length) {
    rb.innerHTML = `<p class="text-slate-500 text-sm">No blogs yet. Import the 20 default blogs above.</p>`;
  } else {
    rb.innerHTML = blogs.slice(0, 5).map(b => `
      <div class="flex items-center justify-between gap-2 p-3 rounded-xl bg-slate-900/70 border border-slate-800">
        <div class="min-w-0">
          <p class="text-sm font-semibold text-slate-100 truncate">${escapeHtml(b.title)}</p>
          <span class="text-[11px] text-emerald-400">${escapeHtml(b.category || "Finance")}</span>
        </div>
        <span class="text-[11px] text-slate-500 shrink-0">${formatDate(b.createdAt)}</span>
      </div>
    `).join("");
  }

  // Recent Messages
  const rm = $("overview-recent-messages");
  if (!messages.length) {
    rm.innerHTML = `<p class="text-slate-500 text-sm">No contact messages received yet.</p>`;
  } else {
    rm.innerHTML = messages.slice(0, 5).map(m => `
      <div class="p-3 rounded-xl bg-slate-900/70 border border-slate-800">
        <div class="flex justify-between items-center">
          <p class="text-sm font-semibold text-slate-100">${escapeHtml(m.name)}</p>
          <span class="text-[11px] text-slate-500">${formatDate(m.createdAt)}</span>
        </div>
        <p class="text-xs text-amber-300/90">${escapeHtml(m.email)}</p>
        <p class="text-xs text-slate-400 mt-1 line-clamp-2">${escapeHtml(m.message)}</p>
      </div>
    `).join("");
  }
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

function renderBlogsTable() {
  populateCategoryFilter();
  const q = ($("blog-search").value || "").toLowerCase().trim();
  const cat = $("blog-category-filter").value || "ALL";

  const filtered = blogs.filter(b => {
    const matchCat = cat === "ALL" || (b.category || "Finance").trim() === cat;
    const matchText = !q ||
      (b.title || "").toLowerCase().includes(q) ||
      (b.description || "").toLowerCase().includes(q) ||
      (b.category || "").toLowerCase().includes(q);
    return matchCat && matchText;
  });

  const tbody = $("blog-table-body");
  if (!filtered.length) {
    tbody.innerHTML = `<tr><td colspan="4" class="px-5 py-8 text-center text-slate-400 text-sm">No blogs match your filter.</td></tr>`;
    return;
  }

  tbody.innerHTML = filtered.map(b => `
    <tr class="hover:bg-slate-800/40 transition">
      <td class="px-5 py-4">
        <p class="font-semibold text-slate-100">${escapeHtml(b.title)}</p>
        <p class="text-xs text-slate-500 truncate max-w-md">${escapeHtml(b.description || "")}</p>
      </td>
      <td class="px-5 py-4">
        <span class="px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-500/15 text-emerald-300 border border-emerald-500/25">
          ${escapeHtml(b.category || "Finance")}
        </span>
      </td>
      <td class="px-5 py-4 text-xs text-slate-400 whitespace-nowrap">${formatDate(b.createdAt)}</td>
      <td class="px-5 py-4 text-right whitespace-nowrap space-x-2">
        <button data-edit="${b.id}" class="px-3 py-1.5 rounded-lg bg-blue-500/15 text-blue-300 hover:bg-blue-500/25 text-xs font-semibold">Edit</button>
        <button data-del="${b.id}" class="px-3 py-1.5 rounded-lg bg-red-500/15 text-red-300 hover:bg-red-500/25 text-xs font-semibold">Delete</button>
      </td>
    </tr>
  `).join("");

  tbody.querySelectorAll("[data-edit]").forEach(btn =>
    btn.addEventListener("click", () => openBlogModal(btn.dataset.edit))
  );
  tbody.querySelectorAll("[data-del]").forEach(btn =>
    btn.addEventListener("click", () => askDeleteBlog(btn.dataset.del))
  );
}

$("blog-search").addEventListener("input", renderBlogsTable);
$("blog-category-filter").addEventListener("change", renderBlogsTable);

// ================= BLOG MODAL =================
function openBlogModal(id = null) {
  const modal = $("blog-modal");
  if (id) {
    const post = blogs.find(b => b.id === id);
    if (!post) return;
    $("modal-heading").textContent = "Edit Blog Post";
    $("blog-id").value = post.id;
    $("blog-title").value = post.title || "";
    $("blog-category").value = post.category || "Finance";
    $("blog-desc").value = post.description || "";
    $("blog-content").value = post.content || "";
  } else {
    $("modal-heading").textContent = "Add New Blog";
    $("blog-id").value = "";
    $("blog-title").value = "";
    $("blog-category").value = "Finance";
    $("blog-desc").value = "";
    $("blog-content").value = "";
  }
  modal.classList.remove("hidden");
  modal.classList.add("flex");
}

function closeBlogModal() {
  const modal = $("blog-modal");
  modal.classList.add("hidden");
  modal.classList.remove("flex");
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
  const category = $("blog-category").value.trim() || "Finance";
  const description = $("blog-desc").value.trim();
  const content = $("blog-content").value.trim();

  if (!title || !content) {
    showToast("Title and Content are required", "error");
    return;
  }

  const btn = $("save-blog-btn");
  btn.disabled = true;
  btn.textContent = "Saving...";

  const payload = {
    title,
    category,
    description,
    content,
    updatedAt: new Date().toISOString()
  };

  try {
    if (id) {
      await updateDoc(doc(db, "blogs", id), payload);
      showToast("Blog updated successfully!");
    } else {
      payload.createdAt = new Date().toISOString();
      await addDoc(collection(db, "blogs"), payload);
      showToast("New blog published!");
    }
    closeBlogModal();
    await loadBlogs();
    renderOverview();
    renderBlogsTable();
  } catch (err) {
    showToast("Save failed: " + err.message, "error");
  } finally {
    btn.disabled = false;
    btn.textContent = "Save & Publish";
  }
});

function askDeleteBlog(id) {
  const post = blogs.find(b => b.id === id);
  openConfirm(
    "Delete Blog Post?",
    `"${post?.title || "This blog"}" will be permanently removed from Firestore.`,
    async () => {
      try {
        await deleteDoc(doc(db, "blogs", id));
        showToast("Blog deleted");
        await loadBlogs();
        renderOverview();
        renderBlogsTable();
      } catch (e) {
        showToast("Delete failed: " + e.message, "error");
      }
    }
  );
}

// ================= MESSAGES INBOX =================
function renderMessagesList() {
  const q = ($("msg-search").value || "").toLowerCase().trim();
  const list = $("messages-list");

  const filtered = messages.filter(m =>
    !q ||
    (m.name || "").toLowerCase().includes(q) ||
    (m.email || "").toLowerCase().includes(q) ||
    (m.message || "").toLowerCase().includes(q)
  );

  if (!filtered.length) {
    list.innerHTML = `
      <div class="glass-panel p-10 rounded-2xl text-center text-slate-400 text-sm">
        ${messages.length ? "No messages match your search." : "Inbox is empty. Messages sent from contact.html will appear here."}
      </div>
    `;
    return;
  }

  list.innerHTML = filtered.map(m => `
    <div class="glass-panel p-5 rounded-2xl flex flex-col md:flex-row md:items-start justify-between gap-4">
      <div class="space-y-1.5 min-w-0">
        <div class="flex flex-wrap items-center gap-2">
          <h4 class="font-bold text-white">${escapeHtml(m.name)}</h4>
          <span class="text-xs text-amber-300">&lt;${escapeHtml(m.email)}&gt;</span>
          <span class="text-xs text-slate-500">&bull; ${formatDateTime(m.createdAt)}</span>
        </div>
        <p class="text-sm text-slate-300 whitespace-pre-line pt-1">${escapeHtml(m.message)}</p>
      </div>
      <div class="flex md:flex-col gap-2 shrink-0">
        <a href="mailto:${escapeHtml(m.email)}?subject=Re:%20Paisa%20Plus%20Inquiry"
          class="px-3.5 py-1.5 rounded-lg bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25 text-xs font-semibold text-center">
          Reply Mail
        </a>
        <button data-msgdel="${m.id}" class="px-3.5 py-1.5 rounded-lg bg-red-500/15 text-red-300 hover:bg-red-500/25 text-xs font-semibold">
          Delete
        </button>
      </div>
    </div>
  `).join("");

  list.querySelectorAll("[data-msgdel]").forEach(btn =>
    btn.addEventListener("click", () => {
      openConfirm("Delete Message?", "This contact inquiry will be permanently deleted.", async () => {
        try {
          await deleteDoc(doc(db, "messages", btn.dataset.msgdel));
          showToast("Message deleted");
          await loadMessages();
          renderOverview();
          renderMessagesList();
        } catch (e) {
          showToast("Delete failed: " + e.message, "error");
        }
      });
    })
  );
}

$("msg-search").addEventListener("input", renderMessagesList);

// ================= SETTINGS =================
$("save-settings-btn").addEventListener("click", async () => {
  const site_title = $("set-title").value.trim();
  const contact_email = $("set-email").value.trim();
  const adsense_code = $("set-adsense").value.trim();

  try {
    await setDoc(doc(db, "settings", "site"), { site_title, contact_email, adsense_code }, { merge: true });
    settings = { site_title, contact_email, adsense_code };
    renderOverview();
    showToast("Settings saved to Firestore!");
  } catch (e) {
    showToast("Settings error: " + e.message, "error");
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
    showToast("20 blogs already imported. Delete old ones first to re-seed.", "error");
    return;
  }
  openConfirm(
    "Import 20 Default Blogs?",
    "This will add 20 financial guides to Firestore. Existing blogs won't be deleted.",
    async () => {
      const btn = $("seed-btn");
      btn.disabled = true;
      btn.textContent = "Importing...";
      try {
        const baseTime = Date.now();
        for (let i = 0; i < DEFAULT_20_BLOGS.length; i++) {
          const b = DEFAULT_20_BLOGS[i];
          await addDoc(collection(db, "blogs"), {
            ...b,
            createdAt: new Date(baseTime - (20 - i) * 60000).toISOString(),
            updatedAt: new Date().toISOString()
          });
        }
        showToast("20 Blogs successfully imported!");
        await loadBlogs();
        renderOverview();
        renderBlogsTable();
      } catch (e) {
        showToast("Import failed: " + e.message, "error");
      } finally {
        btn.disabled = false;
        btn.textContent = "Import 20 Default Blogs";
      }
    }
  );
});
