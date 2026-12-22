(function () {
    const BRANDING_CACHE_KEY = "kp_site_branding_v1";
    const THEME_CACHE_KEY = "kp_site_theme_v1";
    const DEFAULT_FONT_STACK = 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';

    function resolveAssetUrl(rawUrl) {
        const url = String(rawUrl || "").trim();
        if (!url) return "";
        if (/^(https?:|data:|blob:|\/)/i.test(url)) return url;
        return "/" + url.replace(/^\.?\//, "");
    }

    function pickString() {
        for (let i = 0; i < arguments.length; i++) {
            const v = arguments[i];
            if (typeof v === "string" && v.trim()) return v.trim();
        }
        return "";
    }

    function buildFontStack(fontName) {
        const clean = String(fontName || "").trim();
        if (!clean || /^system-ui/i.test(clean)) return DEFAULT_FONT_STACK;
        const safe = clean.replace(/["']/g, "");
        return `"${safe}", ${DEFAULT_FONT_STACK}`;
    }

    function extractThemeTokens(siteData) {
        const d = (siteData && typeof siteData === "object") ? siteData : {};
        const t = (d.theme && typeof d.theme === "object") ? d.theme : {};
        const b = (d.branding && typeof d.branding === "object") ? d.branding : {};

        return {
            primary: pickString(t.accentColor, b.colorPrimary, d.primaryColor),
            accentHover: pickString(t.accentHover, b.colorAccent),
            bg: pickString(t.bgColor, b.colorBg),
            cardBg: pickString(t.cardColor),
            text: pickString(t.textColor),
            textMuted: pickString(t.mutedColor),
            borderColor: pickString(t.borderColor, d.borderColor),
            btnRadius: pickString(t.buttonRadius),
            buttonStyle: pickString(t.buttonStyle),
            headingFont: pickString(t.headingFont),
            bodyFont: pickString(t.bodyFont)
        };
    }

    function applyThemeTokens(tokens) {
        if (!tokens || typeof tokens !== "object") return;
        const root = document.documentElement;
        if (tokens.primary) root.style.setProperty("--primary", tokens.primary);
        if (tokens.accentHover) {
            root.style.setProperty("--accent-hover", tokens.accentHover);
            root.style.setProperty("--accent-blue", tokens.accentHover);
        }
        if (tokens.bg) root.style.setProperty("--bg", tokens.bg);
        if (tokens.cardBg) root.style.setProperty("--card-bg", tokens.cardBg);
        if (tokens.text) root.style.setProperty("--text", tokens.text);
        if (tokens.textMuted) root.style.setProperty("--text-muted", tokens.textMuted);
        if (tokens.borderColor) root.style.setProperty("--border-color", tokens.borderColor);
        if (tokens.btnRadius) root.style.setProperty("--btn-radius", tokens.btnRadius);
        if (tokens.bodyFont) root.style.setProperty("--font-body", buildFontStack(tokens.bodyFont));
        if (tokens.headingFont) root.style.setProperty("--font-heading", buildFontStack(tokens.headingFont));
        if (tokens.buttonStyle) root.dataset.buttonStyle = tokens.buttonStyle;
    }

    function applyTheme(siteData, opts) {
        if (!siteData || typeof siteData !== "object") return;
        const tokens = extractThemeTokens(siteData);
        applyThemeTokens(tokens);
        if (opts && opts.cache) {
            try {
                localStorage.setItem(THEME_CACHE_KEY, JSON.stringify(tokens));
            } catch (e) {
                // Ignore storage quota or private browsing errors
            }
        }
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
        const b = (siteData.branding && typeof siteData.branding === "object") ? siteData.branding : {};

        applyTheme(siteData, opts);

        const logoUrl = pickString(siteData.logoUrl, b.logoUrl);
        if ("logoUrl" in siteData || "logoUrl" in b) {
            applyLogo(logoUrl);
        }

        const phone = pickString(siteData.phone, b.phone);
        if (phone) {
            const phoneLink = document.getElementById("header-phone-link");
            if (phoneLink) phoneLink.href = "tel:" + phone;

            const smsLink = document.getElementById("header-sms-link");
            if (smsLink) {
                const isGiftPage = window.location.pathname.indexOf("/gift-certificates") === 0;
                const body = isGiftPage
                    ? "Hi!%20I%20have%20a%20question%20about%20a%20Krueger%20Painting%20Gift%20Certificate."
                    : "Hi!%20I'm%20interested%20in%20getting%20a%20free%20estimate%20for%20a%20painting%20project.";
                smsLink.href = "sms:" + phone + "?body=" + body;
            }

            const footerPhone = document.getElementById("footer-phone-text");
            if (footerPhone) {
                const telDigits = phone.replace(/[^\d+]/g, "") || phone;
                footerPhone.textContent = "📞 Call " + phone;
                footerPhone.href = "tel:" + telDigits;
            }
        }

        const banner = document.getElementById("header-announcement-banner");
        const bannerWrap = banner ? banner.closest(".header-center-banner") : null;
        const bannerActive = ("bannerActive" in siteData) ? !!siteData.bannerActive : !!b.bannerActive;
        const bannerText = pickString(siteData.bannerText, b.bannerText);
        if (banner && ("bannerActive" in siteData || "bannerText" in siteData || "bannerActive" in b || "bannerText" in b)) {
            if (bannerActive && bannerText) {
                banner.textContent = bannerText;
                banner.style.display = "block";
                if (bannerWrap) bannerWrap.classList.add("has-banner");
            } else {
                banner.style.display = "none";
                if (bannerWrap) bannerWrap.classList.remove("has-banner");
            }
        }

        if (typeof siteData.features === "object" && siteData.features) {
            applyFeatureFlags(siteData);
        }

        if (opts && opts.cache) {
            try {
                const payload = {
                    logoUrl: logoUrl,
                    bizName: pickString(siteData.bizName, b.bizName),
                    phone: phone,
                    bannerActive: bannerActive,
                    bannerText: bannerText
                };
                localStorage.setItem(BRANDING_CACHE_KEY, JSON.stringify(payload));
            } catch (e) {
                // Ignore storage quota or private browsing errors
            }
        }
    }

    const OPT_IN_FEATURES = { stripePayments: true, bookingButton: true };

    function applyFeatureFlags(siteData) {
        if (!siteData || typeof siteData !== "object") return;
        const features = (siteData.features && typeof siteData.features === "object") ? siteData.features : {};
        const mon = (siteData.monetization && typeof siteData.monetization === "object") ? siteData.monetization : {};
        const booking = (siteData.booking && typeof siteData.booking === "object") ? siteData.booking : {};

        const isEnabled = (key) => {
            if (key === "giftCertificates" && features.giftCertificates === undefined) {
                if (mon.enableGiftCertificates !== undefined) return !!mon.enableGiftCertificates;
                if (siteData.enableGiftCertificates !== undefined) return !!siteData.enableGiftCertificates;
            }
            if (key === "stripePayments" && features.stripePayments === undefined) {
                if (mon.enablePayments !== undefined) return !!mon.enablePayments;
                if (siteData.enablePayments !== undefined) return !!siteData.enablePayments;
            }
            if (features[key] !== undefined) return !!features[key];
            return !OPT_IN_FEATURES[key];
        };

        document.querySelectorAll("[data-feature]").forEach((el) => {
            const key = el.getAttribute("data-feature");
            if (!key) return;
            let show = isEnabled(key);
            if (key === "bookingButton" && show && !pickString(booking.url)) show = false;
            if (key === "stripePayments" && show && !pickString(mon.paymentsStripeUrl)) show = false;
            el.style.display = show ? "" : "none";
        });

        const bookingUrl = pickString(booking.url);
        const bookingLabel = pickString(booking.label) || "Book Now";
        const drawerBooking = document.getElementById("drawer-booking-link");
        if (drawerBooking && bookingUrl) {
            drawerBooking.href = bookingUrl;
            const span = drawerBooking.querySelector("span");
            if (span) span.textContent = bookingLabel;
        }
        const heroBooking = document.getElementById("hero-booking-btn");
        if (heroBooking && bookingUrl) {
            heroBooking.href = bookingUrl;
            heroBooking.textContent = bookingLabel;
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
                <a href="/gallery.html" data-feature="photoGallery"><span>Project Gallery</span><span>→</span></a>
                <a href="/#service-area"><span>Service Area</span><span>→</span></a>
                <a href="/faq.html"><span>FAQ</span><span>→</span></a>
                <a href="/gift-certificates/" data-feature="giftCertificates"><span>Gift Certificates</span><span>→</span></a>
                <a href="/#stripe-payments-section" id="drawer-payments-link" data-feature="stripePayments" style="display:none;"><span>Pay Invoice Online</span><span>→</span></a>
                <a href="#" id="drawer-booking-link" data-feature="bookingButton" target="_blank" rel="noopener" style="display:none;"><span>Book Now</span><span>→</span></a>
                <a href="/estimate.html" class="drawer-cta" data-feature="estimateForm"><span>Free Written Estimate</span><span>→</span></a>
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
    window.kpApplyTheme = applyTheme;
    window.kpApplyFeatures = applyFeatureFlags;
    window.kpApplyHeaderBranding = applyBranding;

    // Apply cached theme & branding synchronously right after <header> is parsed
    try {
        const rawTheme = localStorage.getItem(THEME_CACHE_KEY);
        if (rawTheme) {
            applyThemeTokens(JSON.parse(rawTheme));
        }
    } catch (e) {
        // Ignore invalid cache
    }
    try {
        const raw = localStorage.getItem(BRANDING_CACHE_KEY);
        if (raw) {
            const cached = JSON.parse(raw);
            applyBranding(cached, { cache: false });
        }
    } catch (e) {
        // Ignore invalid cache
    }

    initHamburgerDrawer();
})();
