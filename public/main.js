// ===================== BOOT =====================
(async function boot() {
    const status       = document.getElementById("status");
    status.textContent = "Loading images…";

    try {

        setInterval(() => {
            fetch('/pic')
                .then(response => {
                    if (!response.ok) {
                        throw new Error("HTTP error " + response.status);
                    }
                    return response.text();
                })
                .then((imageName) => {
                    console.log( imageName );
                    document.getElementById('MyImage').src = "/gallery/" + imageName
                })
                .catch(err => {
                    console.error( "Fetch error: " , err );
                })
        }, 2000);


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
