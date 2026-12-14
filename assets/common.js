// Paisa Plus Common JS - Transparent Logo, Year, Cookie Banner, Share
document.addEventListener("DOMContentLoaded", () => {
    const yearEl = document.getElementById("year");
    if (yearEl) yearEl.textContent = new Date().getFullYear();

    const isSubFolder = window.location.pathname.includes('/blogs/');
    const logoPath = isSubFolder ? '../assets/logo.png' : 'assets/logo.png';

    // Favicon
    if (!document.querySelector('link[rel="icon"]')) {
        const favicon = document.createElement('link');
        favicon.rel = 'icon';
        favicon.type = 'image/png';
        favicon.href = logoPath;
        document.head.appendChild(favicon);
    }

    // Navbar Logo (No white bg, text fallback if missing)
    document.querySelectorAll('nav a').forEach(link => {
        if (link.textContent.trim().includes('Paisa Plus')) {
            link.innerHTML = `<img data-logo="nav" src="${logoPath}" alt="Paisa Plus" class="h-10 md:h-12 w-auto object-contain">`;
            link.classList.remove('text-2xl', 'font-bold', 'text-green-400', 'text-white', 'flex', 'items-center', 'gap-2');
            link.classList.add('inline-flex', 'items-center');
            const img = link.querySelector('img');
            img.onerror = () => {
                link.innerHTML = `<span class="text-2xl font-bold text-green-400">Paisa Plus</span>`;
            };
        }
    });

    // Footer Logo
    document.querySelectorAll('footer').forEach(footer => {
        if (!footer.querySelector('.footer-logo')) {
            const logoDiv = document.createElement('div');
            logoDiv.className = 'footer-logo mb-3 flex justify-center';
            logoDiv.innerHTML = `<a href="${isSubFolder ? '../index.html' : 'index.html'}"><img data-logo="footer" src="${logoPath}" alt="Paisa Plus" class="h-10 w-auto object-contain"></a>`;
            footer.prepend(logoDiv);
            const img = logoDiv.querySelector('img');
            img.onerror = () => logoDiv.remove();
        }
    });

    // Homepage Hero Logo
    if (!isSubFolder && (window.location.pathname.endsWith('/') || window.location.pathname.endsWith('index.html'))) {
        const hero = document.querySelector('main .text-center');
        if (hero && !hero.querySelector('.hero-logo')) {
            const heroLogo = document.createElement('div');
            heroLogo.className = 'hero-logo mb-5 flex justify-center';
            heroLogo.innerHTML = `<img data-logo="hero" src="${logoPath}" alt="Paisa Plus Logo" class="h-20 md:h-28 w-auto object-contain drop-shadow-lg">`;
            hero.prepend(heroLogo);
            const img = heroLogo.querySelector('img');
            img.onerror = () => heroLogo.remove();
        }
    }

    // Auto-remove outer white background from PNG using Canvas Flood-Fill
    const rawImg = new Image();
    rawImg.crossOrigin = "anonymous";
    rawImg.onload = () => {
        try {
            const canvas = document.createElement('canvas');
            const w = rawImg.naturalWidth;
            const h = rawImg.naturalHeight;
            canvas.width = w;
            canvas.height = h;
            const ctx = canvas.getContext('2d');
            ctx.drawImage(rawImg, 0, 0);

            const imgData = ctx.getImageData(0, 0, w, h);
            const data = imgData.data;
            const visited = new Uint8Array(w * h);
            const queue = [];

            const isWhite = (idx) => {
                const p = idx * 4;
                return data[p] > 232 && data[p + 1] > 232 && data[p + 2] > 232;
            };
            const pushIfWhite = (x, y) => {
                const idx = y * w + x;
                if (!visited[idx] && isWhite(idx)) {
                    visited[idx] = 1;
                    queue.push([x, y]);
                }
            };

            // Start flood-fill from all 4 corners
            pushIfWhite(0, 0);
            pushIfWhite(w - 1, 0);
            pushIfWhite(0, h - 1);
            pushIfWhite(w - 1, h - 1);

            while (queue.length) {
                const [x, y] = queue.pop();
                const idx = y * w + x;
                data[idx * 4 + 3] = 0; // Make transparent
                if (x > 0) pushIfWhite(x - 1, y);
                if (x < w - 1) pushIfWhite(x + 1, y);
                if (y > 0) pushIfWhite(x, y - 1);
                if (y < h - 1) pushIfWhite(x, y + 1);
            }

            ctx.putImageData(imgData, 0, 0);
            const transparentUrl = canvas.toDataURL("image/png");
            document.querySelectorAll('img[data-logo]').forEach(el => {
                el.src = transparentUrl;
            });
        } catch (e) {
            // Fallback to original PNG if canvas blocked
        }
    };
    rawImg.src = logoPath;

    // Cookie Banner
    const banner = document.getElementById("cookie-banner");
    if (banner && !localStorage.getItem("cookiesAccepted")) {
        banner.classList.remove("hidden");
    }
});

function acceptCookies() {
    localStorage.setItem("cookiesAccepted", "true");
    const banner = document.getElementById("cookie-banner");
    if (banner) banner.classList.add("hidden");
}

function shareResult(title, text) {
    const url = `https://wa.me/?text=${encodeURIComponent(title + "\n\n" + text + "\n\nCalculated on Paisa Plus: https://paisaplus.in")}`;
    window.open(url, "_blank");
}
