// ===================== CONFIG =====================
const CONFIG = {
    /**
     * Endpoint that returns a JSON array of image URLs.
     * Example response: ["/media/a.jpg", "/media/b.jpg", ...]
     */
    FEED_URL: "/gallery", // <-- change to your endpoint

    /** Number of visible tiles on screen (slots).
     * If null, we will size by CSS grid and back-fill enough tiles to
     * approximately fill the viewport based on min tile size.
     */
    SLOTS: 8,

    /** Swap one tile every N milliseconds */
    INTERVAL_MS: 4000,

    /** Optional: add a cache-busting query on each request */
    CACHE_BUST: true,

    /** If true, loop through the list; if false, stop when exhausted */
    LOOP: true,

    /** Optional: downscale large images via CSS object-fit cover. */
    OBJECT_FIT: "cover",

    /** Optional: maximum number of images to pull from the feed (null = all). */
    MAX_IMAGES: null,

    /** Optional headers (e.g., auth). */
    FETCH_OPTIONS: {headers: {}},
};

// ===================== UTILITIES =====================
const $  = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

function withCacheBuster(url) {
    if (!CONFIG.CACHE_BUST)
        return url;
    const u = new URL(url, location.origin);
    u.searchParams.set("_", Date.now().toString());
    return u.toString();
}

async function fetchImageList() {
    const u = new URL(CONFIG.FEED_URL, location.origin);
    if (CONFIG.CACHE_BUST) {
        u.searchParams.set("_", Date.now().toString());
        console.log(u.searchParams);
        console.log( u.toString());
    }
    const res = await fetch(u.toString(), CONFIG.FETCH_OPTIONS).catch(() => null);
    if (!res || !res.ok)
        throw new Error("Failed to fetch image feed");
    const data = await res.json();
    let urls   = Array.isArray(data) ? data : [];
    if (CONFIG.MAX_IMAGES && Number.isFinite(CONFIG.MAX_IMAGES)) {
        urls = urls.slice(0, CONFIG.MAX_IMAGES);
    }
    // Normalize to absolute URLs relative to current origin
    urls = urls.map((src) => new URL(src, location.origin).toString());
    return urls;
}

function preload(src) {
    return new Promise((resolve, reject) => {
        const img    = new Image();
        img.decoding = "async";
        img.loading  = "eager";
        img.src      = withCacheBuster(src);
        img.addEventListener("load", () => resolve(img), {once: true});
        img.addEventListener("error", () => reject(new Error("image-failed")), {once: true});
    });
}

function slate(message = "Unable to load image") {
    const div       = document.createElement("div");
    div.className   = "error-slate";
    div.textContent = message;
    return div;
}

// ===================== GALLERY ENGINE =====================
class KioskGallery {
    constructor(root, urls) {
        console.log(urls);
        this.root          = root;
        this.urls          = urls.slice();
        this.slotCount     = CONFIG.SLOTS ?? 8;
        this.pointer       = 0;            // next URL index to use
        this.nextSlotIndex = 0;      // next tile to replace (round-robin)
        this.timer         = null;
        this.statusEl      = $("#status");
        this.tiles         = [];

        this.initTiles();
        this.primeInitialImages();
        this.start();
        this.bindVisibilityPause();
    }

    initTiles() {
        // Create the fixed number of tiles
        for (let i = 0; i < this.slotCount; i++) {
            const fig     = document.createElement("figure");
            fig.className = "tile";

            const img           = document.createElement("img");
            img.alt             = "";
            img.decoding        = "async";
            img.style.objectFit = CONFIG.OBJECT_FIT;

            fig.appendChild(img);
            this.root.appendChild(fig);
            this.tiles.push({fig, img});
        }
        this.root.setAttribute("aria-hidden", "false");
    }

    async primeInitialImages() {
        const initial = Math.min(this.slotCount, this.urls.length);
        for (let i = 0; i < initial; i++) {
            await this.swapIntoSlot(i); // sequential to reduce bandwidth spikes
        }
    }

    pickNextUrl() {
        if (this.urls.length === 0) return null;
        const src = this.urls[this.pointer];
        this.pointer += 1;
        if (this.pointer >= this.urls.length) {
            if (CONFIG.LOOP) this.pointer = 0; else this.stop();
        }
        return src;
    }

    async swapIntoSlot(slotIndex) {
        const entry = this.tiles[slotIndex];
        const imgEl = entry.img;
        const prev  = slotIndex;
        const src   = this.pickNextUrl();
        if (!src) return;

        try {
            const pre             = await preload(src);
            // Insert a fresh <img> for smooth crossfade
            const fresh           = document.createElement("img");
            fresh.alt             = "";
            fresh.decoding        = "async";
            fresh.style.objectFit = CONFIG.OBJECT_FIT;
            fresh.src             = pre.src;

            // Start hidden, then reveal to crossfade
            entry.fig.appendChild(fresh);
            requestAnimationFrame(() => {
                fresh.classList.add("ready", "appear");
                imgEl.classList.remove("ready", "appear");
                // Remove the old image after fade completes
                setTimeout(() => {
                    entry.fig.removeChild(imgEl);
                    entry.img = fresh; // update pointer
                }, parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--fade-ms')) || 450);
            });

        } catch (err) {
            // Show an error slate in the tile for this cycle
            const panel = slate("Image failed to load");
            // Remove any previous slates
            $$(".error-slate", entry.fig).forEach(n => n.remove());
            entry.fig.appendChild(panel);
            setTimeout(() => panel.remove(), 1500);
        }
    }

    tick = async () => {
        const slot         = this.nextSlotIndex;
        this.nextSlotIndex = (this.nextSlotIndex + 1) % this.slotCount;
        await this.swapIntoSlot(slot);
        this.updateStatus();
    }

    start() {
        if (this.timer) return;
        this.updateStatus("Running");
        this.timer = setInterval(this.tick, CONFIG.INTERVAL_MS);
    }

    stop() {
        if (this.timer) {
            clearInterval(this.timer);
            this.timer = null;
        }
        this.updateStatus("Stopped");
    }

    updateStatus(extra) {
        const total = this.urls.length;
        const next  = this.pointer % (total || 1);
        const msg   = extra ? `${extra} • ${this.slotCount} slots • ${total} images` : `${this.slotCount} slots • ${total} images`;
        if (this.statusEl) this.statusEl.textContent = msg;
    }

    bindVisibilityPause() {
        document.addEventListener("visibilitychange", () => {
            if (document.hidden) this.stop(); else this.start();
        });
    }
}

// ===================== BOOT =====================
(async function boot() {
    const status       = document.getElementById("status");
    status.textContent = "Loading images…";

    try {
        const urls = await fetchImageList();
        if (!urls.length) throw new Error("No images");
        new KioskGallery(document.getElementById("gallery"), urls);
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
