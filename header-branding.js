(function () {
    const CACHE_KEY = "kp_site_branding_v1";

    function resolveAssetUrl(rawUrl) {
        const url = String(rawUrl || "").trim();
        if (!url) return "";
        if (/^(https?:|data:|blob:|\/)/i.test(url)) return url;
        return "/" + url.replace(/^\.?\//, "");
    }

    function applyLogo(logoUrl) {
        const img = document.getElementById("header-logo-img");
        const fallback = document.getElementById("header-logo-fallback");
        if (!img || !fallback) return;

        const resolved = resolveAssetUrl(logoUrl);
        if (resolved) {
            img.onerror = function () {
                img.hidden = true;
                fallback.hidden = false;
            };
            img.src = resolved;
            img.hidden = false;
            fallback.hidden = true;
        } else {
            img.hidden = true;
            fallback.hidden = false;
        }
    }

    function applyBranding(siteData, opts) {
        if (!siteData || typeof siteData !== "object") return;

        if ("logoUrl" in siteData) {
            applyLogo(siteData.logoUrl);
        }

        if (siteData.phone) {
            const telDigits = String(siteData.phone).replace(/\D/g, "") || siteData.phone;
            const phoneLink = document.getElementById("header-phone-link");
            if (phoneLink) phoneLink.href = "tel:" + telDigits;

            const smsLink = document.getElementById("header-sms-link");
            if (smsLink) {
                const isGiftPage = window.location.pathname.indexOf("/gift-certificates") === 0;
                const body = isGiftPage
                    ? "Hi!%20I%20have%20a%20question%20about%20a%20Krueger%20Painting%20Gift%20Certificate."
                    : "Hi!%20I'm%20interested%20in%20getting%20a%20free%20estimate%20for%20a%20painting%20project.";
                smsLink.href = "sms:" + telDigits + "?body=" + body;
            }

            const footerPhone = document.getElementById("footer-phone-text");
            if (footerPhone) {
                footerPhone.textContent = "📞 Call " + siteData.phone;
                footerPhone.href = "tel:" + telDigits;
            }
        }

        const banner = document.getElementById("header-announcement-banner");
        const bannerWrap = banner ? banner.closest(".header-center-banner") : null;
        if (banner && ("bannerActive" in siteData || "bannerText" in siteData)) {
            if (siteData.bannerActive && siteData.bannerText) {
                banner.textContent = siteData.bannerText;
                banner.style.display = "block";
                if (bannerWrap) bannerWrap.classList.add("has-banner");
            } else {
                banner.style.display = "none";
                if (bannerWrap) bannerWrap.classList.remove("has-banner");
            }
        }

        if (opts && opts.cache) {
            try {
                const payload = {
                    logoUrl: siteData.logoUrl || "",
                    bizName: siteData.bizName || "",
                    phone: siteData.phone || "",
                    bannerActive: !!siteData.bannerActive,
                    bannerText: siteData.bannerText || ""
                };
                localStorage.setItem(CACHE_KEY, JSON.stringify(payload));
            } catch (e) {
                // Ignore storage quota or private browsing errors
            }
        }
    }

    function initHamburgerDrawer() {
        const menuBtn = document.getElementById("header-menu-btn");
        if (!menuBtn || document.getElementById("site-nav-drawer")) return;

        const backdrop = document.createElement("div");
        backdrop.id = "site-nav-backdrop";
        backdrop.className = "site-nav-backdrop";
        backdrop.setAttribute("aria-hidden", "true");

        const drawer = document.createElement("aside");
        drawer.id = "site-nav-drawer";
        drawer.className = "site-nav-drawer";
        drawer.setAttribute("aria-label", "Site Navigation Menu");
        drawer.setAttribute("aria-hidden", "true");
        drawer.innerHTML = `
            <div class="site-nav-drawer-header">
                <span class="site-nav-drawer-title">Krueger Painting Menu</span>
                <button type="button" class="site-nav-drawer-close" id="site-nav-drawer-close" aria-label="Close Menu">✕</button>
            </div>
            <nav class="site-nav-drawer-links" aria-label="Drawer Navigation">
                <a href="/"><span>Home</span><span>→</span></a>
                <a href="/#services"><span>Services</span><span>→</span></a>
                <a href="/gallery.html"><span>Project Gallery</span><span>→</span></a>
                <a href="/#service-area"><span>Service Area</span><span>→</span></a>
                <a href="/faq.html"><span>FAQ</span><span>→</span></a>
                <a href="/gift-certificates/"><span>Gift Certificates</span><span>→</span></a>
                <a href="/estimate.html" class="drawer-cta"><span>Free Written Estimate</span><span>→</span></a>
            </nav>
        `;

        document.body.appendChild(backdrop);
        document.body.appendChild(drawer);

        const closeBtn = document.getElementById("site-nav-drawer-close");

        function openDrawer() {
            backdrop.classList.add("is-open");
            drawer.classList.add("is-open");
            backdrop.setAttribute("aria-hidden", "false");
            drawer.setAttribute("aria-hidden", "false");
            menuBtn.setAttribute("aria-expanded", "true");
        }

        function closeDrawer() {
            backdrop.classList.remove("is-open");
            drawer.classList.remove("is-open");
            backdrop.setAttribute("aria-hidden", "true");
            drawer.setAttribute("aria-hidden", "true");
            menuBtn.setAttribute("aria-expanded", "false");
        }

        menuBtn.addEventListener("click", () => {
            if (drawer.classList.contains("is-open")) {
                closeDrawer();
            } else {
                openDrawer();
            }
        });
        backdrop.addEventListener("click", closeDrawer);
        if (closeBtn) closeBtn.addEventListener("click", closeDrawer);
        drawer.querySelectorAll("a").forEach((link) => {
            link.addEventListener("click", closeDrawer);
        });
        document.addEventListener("keydown", (e) => {
            if (e.key === "Escape" && drawer.classList.contains("is-open")) {
                closeDrawer();
            }
        });
    }

    window.kpResolveAssetUrl = resolveAssetUrl;
    window.kpApplyHeaderBranding = applyBranding;

    // Apply cached branding synchronously right after <header> is parsed
    try {
        const raw = localStorage.getItem(CACHE_KEY);
        if (raw) {
            const cached = JSON.parse(raw);
            applyBranding(cached, { cache: false });
        }
    } catch (e) {
        // Ignore invalid cache
    }

    initHamburgerDrawer();
})();
