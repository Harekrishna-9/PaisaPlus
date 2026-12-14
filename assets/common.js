// Dynamic Footer Year
document.addEventListener("DOMContentLoaded", () => {
    const yearEl = document.getElementById("year");
    if (yearEl) yearEl.textContent = new Date().getFullYear();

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
