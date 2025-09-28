// ===================== BOOT =====================
(async function boot() {
    const status       = document.getElementById("status");
    status.textContent = "Loading images…";

    try {

        setInterval(() => {
            document.getElementById('MyImage').src = '/pic?ts=' + Date.now();
        }, 5000);


    } catch (err) {
        console.error(err);
        status.textContent     = "No images available";
        const g                = document.getElementById("gallery");
        g.innerHTML            = "";
        const msg              = document.createElement("div");
        msg.className          = "error-slate";
        msg.style.borderRadius = "var(--tile-radius)";
        msg.textContent        = "No images available. Check the gallery feed.";
        g.appendChild(msg);
    }
})();
