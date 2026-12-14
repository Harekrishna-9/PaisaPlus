// Paisa Plus Common JS - Auto Logo, Footer, Cookie Banner, Share
document.addEventListener("DOMContentLoaded", () => {
    // 1. Dynamic Footer Year
    const yearEl = document.getElementById("year");
    if (yearEl) yearEl.textContent = new Date().getFullYear();

    // 2. Detect subfolder (blogs/) for correct asset path
    const isSubFolder = window.location.pathname.includes('/blogs/');
    const logoPath = isSubFolder ? '../assets/logo.png' : 'assets/logo.png';

    // 3. Add Favicon automatically
    if (!document.querySelector('link[rel="icon"]')) {
        const favicon = document.createElement('link');
        favicon.rel = 'icon';
        favicon.type = 'image/png';
        favicon.href = logoPath;
        document.head.appendChild(favicon);
    }

    // 4. Replace "Paisa Plus" text in Navbar with Logo Image
    document.querySelectorAll('nav a').forEach(link => {
        if (link.textContent.trim().includes('Paisa Plus')) {
            link.innerHTML = `<img src="${logoPath}" alt="Paisa Plus Logo" class="h-10 md:h-12 w-auto bg-white rounded-lg px-2 py-1 object-contain shadow">`;
            link.classList.remove('text-2xl', 'font-bold', 'text-green-400', 'text-white', 'flex', 'items-center', 'gap-2');
            link.classList.add('inline-flex', 'items-center');
        }
    });

    // 5. Add Logo in Footer of every page
    document.querySelectorAll('footer').forEach(footer => {
        if (!footer.querySelector('.footer-logo')) {
            const logoDiv = document.createElement('div');
            logoDiv.className = 'footer-logo mb-3 flex justify-center';
            logoDiv.innerHTML = `<a href="${isSubFolder ? '../index.html' : 'index.html'}"><img src="${logoPath}" alt="Paisa Plus Logo" class="h-10 w-auto bg-white rounded-lg px-2 py-1 object-contain"></a>`;
            footer.prepend(logoDiv);
        }
    });

    // 6. Add Big Logo on Homepage Hero
    if (!isSubFolder && (window.location.pathname.endsWith('/') || window.location.pathname.endsWith('index.html'))) {
        const hero = document.querySelector('main .text-center');
        if (hero && !hero.querySelector('.hero-logo')) {
            const heroLogo = document.createElement('div');
            heroLogo.className = 'hero-logo mb-5 flex justify-center';
            heroLogo.innerHTML = `<img src="${logoPath}" alt="Paisa Plus Logo" class="h-20 md:h-24 w-auto bg-white rounded-2xl px-3 py-2 shadow-lg object-contain">`;
            hero.prepend(heroLogo);
        }
    }

    // 7. Cookie Consent Banner
    const banner = document.getElementById("cookie-banner");
    if (banner && !localStorage.getItem("cookiesAccepted")) {
        banner.classList.remove("hidden");
    }
});

// Cookie Consent
function acceptCookies() {
    localStorage.setItem("cookiesAccepted", "true");
    const banner = document.getElementById("cookie-banner");
    if (banner) banner.classList.add("hidden");
}

// WhatsApp Share
function shareResult(title, text) {
    const url = `https://wa.me/?text=${encodeURIComponent(title + "\n\n" + text + "\n\nCalculated on Paisa Plus: https://paisaplus.in")}`;
    window.open(url, "_blank");
}
