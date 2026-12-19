// HTML rendering for every public page. Content comes from the KV "site" JSON
// (seed.json until Dan saves in the admin panel). All text is escaped here.

export const SITE = {
  name: "Dan Căpitan de Plai",
  tagline: { ro: "Fotograf de nuntă · Brașov", en: "Wedding photographer · Brașov" },
  url: "https://dancapitandeplai.ro",
};
const ASSET_V = "20";
// Cloudflare Web Analytics; left out for admin devices and test browsers (see index.js)
export const BEACON = `<script defer src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon='{"token": "df42d30f0ed4484a949473d11ffd4b8c"}'></script>`;
// Own visitor counter (Statistici tab). The visit is counted only when the browser runs this
// script AND the visitor stays 2.5 s or scrolls / taps / presses a key first. Bots that only
// read the HTML never count (Ionut, 2026-12-19). Left out for admin devices and test browsers.
export const COUNTER = `<script>(function(){var d=0,E=["scroll","pointerdown","touchstart","keydown"];function go(){if(d)return;d=1;E.forEach(function(e){removeEventListener(e,go,true)});var b=JSON.stringify({p:location.pathname,r:document.referrer||""});try{if(!(navigator.sendBeacon&&navigator.sendBeacon("/api/hit",new Blob([b],{type:"text/plain"}))))fetch("/api/hit",{method:"POST",body:b,keepalive:true})}catch(e){}}E.forEach(function(e){addEventListener(e,go,{capture:true,passive:true})});setTimeout(go,2500)})()</script>`;
// Google Analytics 4 + Tag Manager: loaded only after the visitor accepts cookies
// (Consent Mode v2, banner in main.js). Empty id = that tag is off.
const GA4_ID = "G-L42LWHDQLX";
const GTM_ID = "GTM-TF68724C";
// Search Console HTML-tag verification. Outside the strip block on purpose: Googlebot
// counts as "internal" (see isInternal) and must still see it.
const GSC_TOKEN = "";
export const GTAG_START = "<!--gtag-->", GTAG_END = "<!--/gtag-->";
function googleTags(lang) {
  if (!GA4_ID && !GTM_ID) return "";
  const cfg = JSON.stringify({ ga4: GA4_ID, gtm: GTM_ID }).replace(/</g, "\\u003c");
  return GTAG_START + "<script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}" +
    "gtag('consent','default',{ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied',analytics_storage:'denied',wait_for_update:500});" +
    "gtag('set','ads_data_redaction',true);window.__gcfg=" + cfg + ";</script>" + GTAG_END;
}
// style.css is inlined in <head> (no render-blocking request); bundled as text by esbuild
import { videoEmbed } from "./api.js";
import { photoSrc, photoAlt } from "./photoseo.js";
import CSS from "../../public/assets/css/style.css";

export const ROUTES = {
  ro: { home: "/", portfolio: "/portofoliu/", blog: "/blog/", faq: "/intrebari-frecvente/", contact: "/contact/",
        wedding: "/fotograf-nunta-brasov/", christening: "/fotograf-botez-brasov/", family: "/sedinta-foto-familie-brasov/" },
  en: { home: "/en/", portfolio: "/en/portfolio/", blog: "/en/blog/", faq: "/en/faq/", contact: "/en/contact/",
        wedding: "/en/wedding-photographer-brasov/", christening: "/en/christening-photographer-brasov/", family: "/en/family-newborn-photographer-brasov/" },
};
const NAV = {
  ro: [["home", "Acasă"], ["portfolio", "Portofoliu"], ["blog", "Blog"], ["faq", "Întrebări"], ["contact", "Contact"]],
  en: [["home", "Home"], ["portfolio", "Portfolio"], ["blog", "Blog"], ["faq", "FAQ"], ["contact", "Contact"]],
};
const UI = {
  ro: {
    book: "Programează o discuție", wa_msg: "Bună, Dan! Am văzut site-ul și aș vrea să vorbim despre o ședință foto.",
    scroll: "Derulează", view_work: "Vezi portofoliul", all: "Toate", photos: "fotografii",
    back_portfolio: "Înapoi la portofoliu", read_more: "Citește", back_blog: "Înapoi la blog", next_event: "Următorul eveniment", play_video: "Pornește filmul",
    rights: "Toate drepturile rezervate.", top: "Sus", menu: "Meniu", close: "Închide", prev: "Anterioara", next: "Următoarea",
    switch: "EN", switch_label: "English version", resume_label: "Despre Dan (CV)", resume_link: "Povestea și experiența lui Dan", theme: "Schimbă tema (luminoasă / întunecată)",
  },
  en: {
    book: "Book a chat", wa_msg: "Hi Dan! I saw your website and I'd like to talk about a photo session.",
    scroll: "Scroll", view_work: "View portfolio", all: "All", photos: "photos",
    back_portfolio: "Back to portfolio", read_more: "Read", back_blog: "Back to blog", next_event: "Next event", play_video: "Play video",
    rights: "All rights reserved.", top: "Top", menu: "Menu", close: "Close", prev: "Previous", next: "Next",
    resume_label: "About Dan (resume)", resume_link: "Dan's story and experience", switch: "RO", switch_label: "Versiunea în română", theme: "Switch theme (light / dark)",
  },
};
const MONTHS = {
  ro: ["ianuarie", "februarie", "martie", "aprilie", "mai", "iunie", "iulie", "august", "septembrie", "octombrie", "noiembrie", "decembrie"],
  en: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"],
};
const OTHER = { ro: "en", en: "ro" };

// Search keywords (Ionut, 2026-11-02). Top Brașov searches by Google autocomplete:
// fotograf nuntă Brașov, fotograf Brașov, fotograf botez Brașov, fotograf nuntă Brașov preț,
// fotograf Brașov prețuri, fotograf evenimente Brașov, fotograf cununie civilă Brașov,
// ședință foto Brașov / familie, fotografie de nuntă, wedding photographer Brașov.
// Used only in <title>/<meta description> so the page headings Dan edits in the admin stay his.
const SEO = {
  ro: {
    home: ["Fotograf nuntă și botez Brașov · Dan Căpitan de Plai",
      "Fotograf de nuntă și botez în Brașov: fotografie documentară, momente reale, lumină naturală. Cununii civile, evenimente și ședințe foto de familie. Cereți o ofertă."],
    portfolio: ["Portofoliu fotograf nuntă și botez Brașov · Dan Căpitan de Plai",
      "Nunți, botezuri și cununii civile fotografiate în Brașov și împrejurimi. Fotografie de nuntă documentară: alegeți un eveniment și intrați în ziua respectivă."],
    blog: ["Blog · Sfaturi de la un fotograf de nuntă din Brașov",
      "Sfaturi pentru miri și părinți de la un fotograf de nuntă și botez din Brașov: pregătiri, ședințe foto, cum să nu vă pierdeți pozele."],
    faq: ["Întrebări frecvente · Fotograf nuntă și botez Brașov",
      "Cum lucrez, ce primiți și cum se stabilește oferta pentru o nuntă sau un botez în Brașov. Răspunsuri scurte la ce mă întreabă cel mai des cuplurile."],
    contact: ["Contact · Fotograf Brașov pentru nunți, botezuri și evenimente",
      "Scrieți-mi data și locul: fotograf de nuntă, botez și evenimente în Brașov. Ofertă personalizată; de obicei răspund în aceeași zi."],
  },
  en: {
    home: ["Wedding & christening photographer in Brașov · Dan Căpitan de Plai",
      "Wedding and christening photographer in Brașov, Romania: documentary photography, real moments, natural light. Civil ceremonies, events and family photo sessions."],
    portfolio: ["Portfolio · Wedding photographer Brașov · Dan Căpitan de Plai",
      "Weddings, christenings and civil ceremonies photographed in and around Brașov, Romania. Documentary wedding photography: pick an event and step into that day."],
    blog: ["Blog · Tips from a Brașov wedding photographer",
      "Tips for couples and parents from a wedding and christening photographer in Brașov: getting ready, photo sessions and how not to lose your photos."],
    faq: ["FAQ · Wedding and christening photographer in Brașov",
      "How I work, what you get and how the quote is worked out for a wedding or christening in Brașov. Short answers to what couples ask me most."],
    contact: ["Contact · Photographer in Brașov for weddings and events",
      "Send me your date and place: wedding, christening and event photographer in Brașov, Romania. Tailored quote, I usually reply the same day."],
  },
};
// Event pages: the search phrase that fits the event type
const CAT_KW = {
  ro: { nunta: "fotograf nuntă Brașov", after: "fotograf nuntă Brașov", cununie: "fotograf cununie civilă Brașov", botez: "fotograf botez Brașov", familie: "ședință foto familie Brașov" },
  en: { nunta: "wedding photographer Brașov", after: "wedding photographer Brașov", cununie: "civil ceremony photographer Brașov", botez: "christening photographer Brașov", familie: "family photo session Brașov" },
};

const ICON = {
  menu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M3 7h18M3 12h18M3 17h18"/></svg>',
  wa: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M17.5 14.4c-.3-.1-1.8-.9-2-1-.3-.1-.5-.1-.7.1-.2.3-.8 1-.9 1.2-.2.2-.3.2-.6.1-.3-.1-1.2-.5-2.4-1.5-.9-.8-1.5-1.8-1.6-2.1-.2-.3 0-.5.1-.6l.4-.5c.2-.2.2-.3.3-.5.1-.2 0-.4 0-.5l-.9-2.2c-.2-.6-.5-.5-.7-.5h-.6c-.2 0-.5.1-.8.4-.3.3-1 1-1 2.5s1.1 2.9 1.2 3.1c.1.2 2.1 3.2 5.1 4.5.7.3 1.3.5 1.7.6.7.2 1.4.2 1.9.1.6-.1 1.8-.7 2-1.4.2-.7.2-1.3.2-1.4-.1-.2-.3-.3-.6-.4zM12 21.8c-1.8 0-3.5-.5-5-1.4l-.4-.2-3.7 1 1-3.6-.2-.4A9.8 9.8 0 1 1 12 21.8zm8.4-18.2A11.8 11.8 0 0 0 1.7 17.8L0 24l6.3-1.7a11.8 11.8 0 0 0 5.7 1.4c6.5 0 11.8-5.3 11.8-11.8 0-3.2-1.2-6.1-3.4-8.3z"/></svg>',
  phone: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z"/></svg>',
  mail: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 6-10 7L2 6"/></svg>',
  fb: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M14 8h3V4h-3c-2.8 0-4.5 1.8-4.5 4.6V11H7v4h2.5v9h4v-9h3l.5-4h-3.5V8.8c0-.5.3-.8.5-.8z"/></svg>',
  ig: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><rect x="2" y="2" width="20" height="20" rx="5"/><circle cx="12" cy="12" r="4.2"/><circle cx="17.6" cy="6.4" r="1" fill="currentColor"/></svg>',
  user: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg>',
  pin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M12 22s7-6.2 7-12a7 7 0 1 0-14 0c0 5.8 7 12 7 12z"/><circle cx="12" cy="10" r="2.5"/></svg>',
  x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>',
  left: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="m15 5-7 7 7 7"/></svg>',
  right: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg>',
  sun: '<svg class="i-sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><circle cx="12" cy="12" r="4.5"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>',
  moon: '<svg class="i-moon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>',
  arrow: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
};

// Runs before CSS so the page paints in the right theme (saved choice, else device setting)
const THEME_JS = "<script>(function(){var t;try{t=localStorage.getItem('theme')}catch(e){}" +
  "if(t!=='light'&&t!=='dark'){t=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'}" +
  "document.documentElement.setAttribute('data-theme',t)})();</script>";

export const e = s => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#x27;");
const t = (o, lang) => (o && typeof o === "object" ? (o[lang] ?? o.ro ?? "") : o ?? "");
const r = (lang, key) => ROUTES[lang][key];
const eventUrl = (lang, ev) => `${r(lang, "portfolio")}${ev.slug}/`;
const postUrl = (lang, p) => `${r(lang, "blog")}${p.slug}/`;
// Uploaded images have a small variant for grids; static placeholders don't
const small = src => (src && src.startsWith("/media/") ? src.replace(/\.jpg$/, "-s.jpg") : src);
const safeUrl = u => (/^https?:\/\/[^\s"'<>]+$/i.test(u || "") ? u : "#");
const waLink = (c, lang) => `https://wa.me/${String(c.contact.phone || "").replace(/\D/g, "")}?text=${encodeURIComponent(UI[lang].wa_msg)}`;

// Uploaded photos exist in two sizes (900px "-s" and up to 2400px), so a full-size
// src gets a srcset and the browser picks; callers pass small(src) to force the 900px one.
// eager: LCP candidate (high priority); above: in the first screen, so not lazy-loaded
function img(src, alt, { w, h, eager, above, cls, sizes } = {}) {
  const a = [`src="${e(src)}"`, `alt="${e(alt)}"`, 'decoding="async"', eager ? 'fetchpriority="high"' : above ? "" : 'loading="lazy"'].filter(Boolean);
  if (/^\/media\/(?:[a-z0-9-]+-)?[0-9a-f]{24}\.jpg$/.test(src)) a.push(`srcset="${e(small(src))} 900w, ${e(src)} 2400w"`, `sizes="${sizes || "100vw"}"`);
  if (w && h) a.push(`width="${w}"`, `height="${h}"`);
  if (cls) a.push(`class="${cls}"`);
  return `<img ${a.join(" ")}>`;
}

function fmtDate(iso, lang) {
  const [y, m, d] = String(iso || "").split("-");
  if (!y || !m || !d) return e(iso);
  const month = MONTHS[lang][parseInt(m, 10) - 1] || "";
  return lang === "ro" ? `${parseInt(d, 10)} ${month} ${y}` : `${month} ${parseInt(d, 10)}, ${y}`;
}

function layout(c, lang, key, { title, desc, body, alt, hasHero = false, ogImage, schema, noindex = false, cta = false }) {
  if (cta) body += ctaBand(c, lang);
  const ui = UI[lang];
  const navItems = NAV[lang].map(([k, label]) => `<li><a href="${r(lang, k)}"${k === key ? ' aria-current="page"' : ""}>${e(label)}</a></li>`).join("");
  const footerNav = NAV[lang].map(([k, label]) => `<li><a href="${r(lang, k)}">${e(label)}</a></li>`).join("");
  const footerSeo = ["wedding", "christening", "family"].map(k => `<li><a href="${r(lang, k)}">${e(LANDING[k][lang].h1)}</a></li>`).join("");
  const canonical = SITE.url + alt[lang];
  const alternates = ["ro", "en"].map(l => `<link rel="alternate" hreflang="${l}" href="${SITE.url}${alt[l]}">`).join("") +
    `<link rel="alternate" hreflang="x-default" href="${SITE.url}${alt.ro}">`;
  const og = ogImage ? (ogImage.startsWith("http") ? ogImage : SITE.url + ogImage) : SITE.url + ((c.hero && c.hero.desktop[0]) || "/assets/img/hero-1.jpg");
  const schemaTag = schema ? `<script type="application/ld+json">${JSON.stringify(schema).replace(/</g, "\\u003c")}</script>` : "";
  const wa = waLink(c, lang);
  return `<!doctype html>
<html lang="${lang}" class="no-js">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${e(title)}</title>
<meta name="description" content="${e(desc)}">
${noindex ? '<meta name="robots" content="noindex">' : ""}
<link rel="canonical" href="${canonical}">
${alternates}
<meta property="og:type" content="website">
<meta property="og:title" content="${e(title)}">
<meta property="og:description" content="${e(desc)}">
<meta property="og:image" content="${e(og)}">
<meta property="og:url" content="${canonical}">
<meta property="og:locale" content="${lang === "ro" ? "ro_RO" : "en_US"}">
<meta name="theme-color" content="#0f0f0f">
${GSC_TOKEN ? `<meta name="google-site-verification" content="${e(GSC_TOKEN)}">` : ""}
${THEME_JS}
${googleTags(lang)}
<link rel="icon" href="/favicon.ico" sizes="48x48">
<link rel="icon" href="/assets/img/favicon.svg?v=${ASSET_V}" type="image/svg+xml">
<link rel="apple-touch-icon" href="/assets/img/apple-touch-icon.png?v=${ASSET_V}">
<link rel="manifest" href="/assets/site.webmanifest?v=${ASSET_V}">
<link rel="preload" href="/assets/fonts/jost-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/assets/fonts/inter-400.woff2" as="font" type="font/woff2" crossorigin>
<style>${CSS}</style>
${schemaTag}
</head>
<body class="${hasHero ? "has-hero" : ""}">
<a class="skip" href="#main">Skip</a>
<header class="site-header">
  <div class="wrap">
    <a class="logo" href="${r(lang, "home")}" aria-label="${e(SITE.name)}"><span class="logo-img" aria-hidden="true"></span></a>
    <button class="menu-toggle" aria-controls="nav" aria-expanded="false" aria-label="${e(ui.menu)}">${ICON.menu}</button>
    <nav class="nav" id="nav" aria-label="Main">
      <ul>${navItems}</ul>
      <button class="theme-toggle" type="button" aria-label="${e(ui.theme)}" title="${e(ui.theme)}">${ICON.moon}${ICON.sun}</button>
      <a class="lang" href="${alt[OTHER[lang]]}" hreflang="${OTHER[lang]}" aria-label="${ui.switch} · ${e(ui.switch_label)}">${ui.switch}</a>
      <a class="btn" href="${wa}" target="_blank" rel="noopener">${e(ui.book)}</a>
    </nav>
  </div>
</header>
<main id="main">
${body}
</main>
<footer class="site-footer">
  <div class="wrap">
    <div class="footer-top">
      <a class="logo" href="${r(lang, "home")}" aria-label="${e(SITE.name)}"><span class="logo-img" aria-hidden="true"></span><small>${e(SITE.tagline[lang])}</small></a>
      <ul class="footer-nav">${footerNav}</ul>
      <div class="socials">
        <a href="${e(safeUrl(c.contact.instagram))}" target="_blank" rel="noopener" aria-label="Instagram">${ICON.ig}</a>
        <a href="${e(safeUrl(c.contact.facebook))}" target="_blank" rel="noopener" aria-label="Facebook">${ICON.fb}</a>
        <a href="${wa}" target="_blank" rel="noopener" aria-label="WhatsApp">${ICON.wa}</a>
      </div>
    </div>
    <ul class="footer-nav footer-seo">${footerSeo}</ul>
    <div class="footer-bottom">
      <span>© <span id="year">2026</span> ${e(SITE.name)} · ${e(ui.rights)}</span>
      <a href="#main">${e(ui.top)} ↑</a>
    </div>
  </div>
</footer>
<a class="wa-float" href="${wa}" target="_blank" rel="noopener" aria-label="WhatsApp">${ICON.wa}</a>
<script src="/assets/js/main.js?v=${ASSET_V}" defer></script>
${BEACON}
${COUNTER}
</body>
</html>`;
}

function businessSchema(c, lang) {
  return {
    "@context": "https://schema.org", "@type": "ProfessionalService", name: SITE.name,
    description: t(c.home, lang).desc, url: SITE.url + r(lang, "home"), logo: SITE.url + "/assets/img/icon-512.png", image: SITE.url + ((c.hero && c.hero.desktop[0]) || "/assets/img/hero-1.jpg"),
    telephone: c.contact.phone, email: c.contact.email, areaServed: [{ "@type": "City", name: "Brașov" }, "Romania"],
    knowsAbout: lang === "ro" ? ["fotografie de nuntă", "fotograf botez", "fotograf cununie civilă", "fotograf evenimente", "ședință foto familie"] : ["wedding photography", "christening photography", "civil ceremony photography", "event photography", "family photo sessions"],
    address: { "@type": "PostalAddress", addressLocality: "Brașov", addressCountry: "RO" },
    sameAs: [c.contact.facebook, c.contact.instagram].filter(Boolean), founder: { "@type": "Person", name: "Daniel Lupu" },
  };
}

// Inner pages open with a photo banner in the same style as the home hero
// (white header over the photo, dark gradient, white title). mobileSrc: portrait crop for phones.
function banner({ src, mobileSrc, eyebrow, title, intro, extra = "" }) {
  const pic = src ? `<picture>${mobileSrc && mobileSrc !== src ? `<source media="(orientation: portrait)" srcset="${e(small(mobileSrc))}">` : ""}` +
    `${img(src, "", { eager: true, sizes: "100vw" })}</picture>` : "";
  return `<section class="page-hero">${pic}<div class="wrap">` +
    `${eyebrow ? `<span class="eyebrow">${eyebrow}</span>` : ""}<h1 class="h-xl">${e(title)}</h1>` +
    `${intro ? `<p class="lead">${e(intro)}</p>` : ""}${extra}</div></section>`;
}
// Hero photo n for a page (desktop + matching portrait for phones)
const heroPick = (c, n) => {
  const d = (c.hero && c.hero.desktop) || [], m = (c.hero && c.hero.mobile) || [];
  return { src: d.length ? d[n % d.length] : "/assets/img/hero-1.jpg", mobileSrc: m.length ? m[n % m.length] : undefined };
};
// Header photo of an inner page: the one Dan chose in the admin (page_hero), else hero photo n.
// Only a computer photo chosen → phones show it too (centre crop).
const pageHero = (c, key, n) => {
  const p = (c.page_hero && c.page_hero[key]) || {}, d = heroPick(c, n);
  if (!p.desktop && !p.mobile) return d;
  return { src: p.desktop || d.src, mobileSrc: p.mobile || (p.desktop ? undefined : d.mobileSrc) };
};
// Same closing call-to-action band as the home page
function ctaBand(c, lang) {
  const h = c.home[lang];
  return `<section class="section cta">
  ${img(c.cta_img, "", { w: 1600, h: 900 })}
  <div class="wrap narrow reveal">
    <h2 class="h-xl">${e(h.cta_title)}</h2>
    <p class="lead" style="color:inherit">${e(h.cta_p)}</p>
    <a class="btn btn--light" href="${waLink(c, lang)}" target="_blank" rel="noopener">${ICON.wa} ${e(UI[lang].book)}</a>
  </div>
</section>`;
}

export function home(c, lang) {
  const h = c.home[lang], ui = UI[lang];
  const desktop = c.hero.desktop.length ? c.hero.desktop : ["/assets/img/hero-1.jpg"];
  const mobile = c.hero.mobile.length ? c.hero.mobile : desktop;
  // Client reviews take the place of the pitch text over the photos (Ionut, 2026-11-01).
  // No reviews -> back to the hero texts from the admin.
  const reviews = ((c.testimonials || {})[lang] || []).filter(x => x.quote);
  const quotes = reviews.length > 0;
  const lines = quotes ? reviews.map(x => ({ title: `„${x.quote}”`, sub: x.who }))
    : c.hero.lines[lang] && c.hero.lines[lang].length ? c.hero.lines[lang] : [{ title: SITE.name, sub: SITE.tagline[lang] }];
  // First slide is real markup (fast first paint, picks the right set via <picture>); main.js builds the rest
  const first = lines[0];
  const heroData = JSON.stringify({ desktop, mobile, lines, quotes, interval: c.hero.interval || 5 }).replace(/</g, "\\u003c");
  const nav = NAV[lang].reduce((o, [k, l]) => (o[k] = l, o), {});
  const tiles = c.tiles.map(tl => `<a class="tile reveal" href="${r(lang, tl.key)}">${img(small(tl.img), "", { w: 900, h: 1100 })}` +
    `<div><span class="tile-label">${e(nav[tl.key])}</span><span class="tile-sub">${e(t(c.tile_sub, lang)[tl.key])}</span></div></a>`).join("");
  const services = c.services[lang].map(s => `<div class="service"><h3>${e(s.title)}</h3><p>${e(s.text)}</p></div>`).join("");
  const stats = c.stats[lang].map(s => `<div class="stat"><strong>${e(s.num)}</strong><span>${e(s.label)}</span></div>`).join("");
  const testi = ((c.testimonials || {})[lang] || []).filter(x => x.quote).map(x => `<figure class="testimonial reveal">${x.img ? img(small(x.img), "", { w: 300, h: 300 }) : ""}<blockquote>„${e(x.quote)}”</blockquote><cite>${e(x.who)}</cite></figure>`).join("");
  const ig = c.instagram_imgs.map(src => `<a href="${e(safeUrl(c.contact.instagram))}" target="_blank" rel="noopener" aria-label="Instagram">${img(small(src), "", { w: 600, h: 600 })}</a>`).join("");
  const n = Math.max(desktop.length, 1);
  const body = `
<section class="hero${quotes ? " hero--quotes" : ""}" aria-label="${e(SITE.name)}" data-hero>
  ${quotes ? `<h1 class="sr-only">${e(SITE.name)} · ${e(SEO[lang].home[0].split(" · ")[0])}</h1>` : ""}
  <div class="hero-slide is-active" aria-hidden="false">
    <picture><source media="(orientation: portrait)" srcset="${e(small(mobile[0]))}"><img src="${e(desktop[0])}" srcset="${e(small(desktop[0]))} 900w, ${e(desktop[0])} 2400w" sizes="100vw" alt="" fetchpriority="high" decoding="async"></picture>
    <div class="hero-caption">${quotes ? `<div class="hero-box"><p class="hero-quote">${e(first.title)}</p><p>${e(first.sub)}</p></div>` : `<h1>${e(first.title)}</h1><p>${e(first.sub)}</p>`}</div>
  </div>
  <script type="application/json" id="hero-data">${heroData}</script>
  <div class="hero-controls"><button class="hero-prev" aria-label="${e(ui.prev)}">${ICON.left}</button><span class="hero-count" aria-live="polite">01 / ${String(n).padStart(2, "0")}</span><button class="hero-next" aria-label="${e(ui.next)}">${ICON.right}</button></div>
  <a class="hero-scroll" href="#intro">${e(ui.scroll)}</a>
</section>

<section class="section" id="intro">
  <div class="wrap split">
    <div class="reveal">
      <span class="eyebrow">${e(h.intro_eyebrow)}</span>
      <h2 class="h-xl">${e(h.intro_title)}</h2>
      ${(h.intro_p || []).map(p => `<p>${e(p)}</p>`).join("")}
      <p class="signature">Dan</p>
    </div>
    <div class="split-media reveal">${img(c.portrait, SITE.name, { w: 900, h: 1200, sizes: "(min-width: 900px) 45vw, 100vw" })}</div>
  </div>
</section>

<section class="section section--tint">
  <div class="wrap">
    <div class="center reveal"><span class="eyebrow">${e(h.tiles_eyebrow)}</span><h2 class="h-lg">${e(h.tiles_title)}</h2></div>
    <div class="tiles">${tiles}</div>
  </div>
</section>

<section class="section">
  <div class="wrap center reveal">
    <blockquote class="quote">„${e(h.quote)}”<span class="quote-by">${e(h.quote_by)}</span></blockquote>
    <div class="stats">${stats}</div>
  </div>
</section>

<section class="section section--tint">
  <div class="wrap">
    <div class="center reveal"><span class="eyebrow">${e(h.services_eyebrow)}</span><h2 class="h-lg">${e(h.services_title)}</h2></div>
    <div class="services reveal">${services}</div>
  </div>
</section>

<section class="section">
  <div class="wrap split split--rev">
    <div class="reveal">
      <span class="eyebrow">${e(h.profile_eyebrow)}</span>
      <h2 class="h-xl">${e(h.profile_title)}</h2>
      ${(h.profile_p || []).map(p => `<p>${e(p)}</p>`).join("")}
      <a class="btn" href="${r(lang, "portfolio")}">${e(ui.view_work)} ${ICON.arrow}</a>
    </div>
    <div class="split-media split-media--square reveal">${img(c.profile, "Daniel Lupu", { w: 900, h: 900, sizes: "(min-width: 900px) 40vw, 100vw" })}</div>
  </div>
</section>

${testi ? `<section class="section section--tint">
  <div class="wrap">
    <h2 class="h-lg center reveal">${e(h.testimonials_title)}</h2>
    <div class="testimonials">${testi}</div>
  </div>
</section>` : ""}

<section class="section cta">
  ${img(c.cta_img, "", { w: 1600, h: 900 })}
  <div class="wrap narrow reveal">
    <h2 class="h-xl">${e(h.cta_title)}</h2>
    <p class="lead" style="color:inherit">${e(h.cta_p)}</p>
    <a class="btn btn--light" href="${waLink(c, lang)}" target="_blank" rel="noopener">${ICON.wa} ${e(ui.book)}</a>
  </div>
</section>

<section class="section">
  <div class="wrap">
    <div class="ig-head"><h2 class="h-lg" style="margin:0">${e(h.ig_title)}</h2><a href="${e(safeUrl(c.contact.instagram))}" target="_blank" rel="noopener">${e(c.contact.instagram_handle)}</a></div>
  </div>
  <div class="ig-grid">${ig}</div>
</section>`;
  const alt = { ro: r("ro", "home"), en: r("en", "home") };
  return layout(c, lang, "home", { title: SEO[lang].home[0], desc: SEO[lang].home[1], body, alt, hasHero: true, ogImage: desktop[0], schema: businessSchema(c, lang) });
}

export function portfolio(c, lang) {
  const [title, intro] = c.pages[lang].portfolio;
  const ui = UI[lang], cats = c.categories[lang];
  const used = Object.keys(cats).filter(k => c.events.some(ev => ev.cat === k));
  const filters = `<button data-filter="all" aria-pressed="true">${e(ui.all)}</button>` +
    used.map(k => `<button data-filter="${e(k)}" aria-pressed="false">${e(cats[k])}</button>`).join("");
  const cards = c.events.map((ev, n) => `<a class="event-card${n < 4 ? "" : " reveal"}" href="${eventUrl(lang, ev)}" data-cat="${e(ev.cat)}">` +
    `${img(small(photoSrc(ev, ev.cover || ev.photos[0] || "")), photoAlt(ev, lang, 0), { eager: n === 0 })}` +
    `<div class="event-meta"><span class="eyebrow">${e(cats[ev.cat] || "")} · ${e(t(ev.date, lang))}</span>` +
    `<h2>${e(t(ev.title, lang))}</h2><span class="event-count">${ev.photos.length} ${e(ui.photos)} ${ICON.arrow}</span></div></a>`).join("");
  const body = `${banner({ ...pageHero(c, "portfolio", 1), title, intro })}<section class="section"><div class="wrap"><div class="filters" role="group">${filters}</div><div class="events">${cards}</div></div></section>`;
  return layout(c, lang, "portfolio", { title: SEO[lang].portfolio[0], desc: SEO[lang].portfolio[1], body, alt: { ro: r("ro", "portfolio"), en: r("en", "portfolio") }, hasHero: true, cta: true });
}

export function event(c, lang, i) {
  const ev = c.events[i], ui = UI[lang], cats = c.categories[lang];
  const nxt = c.events[(i + 1) % c.events.length];
  const title = t(ev.title, lang), kw = CAT_KW[lang][ev.cat] || CAT_KW[lang].nunta;
  const place = [ev.venue, ev.city].map(v => String(v || "").trim()).filter((v, i, a) => v && a.indexOf(v) === i).join(", ");
  const photos = ev.photos.map((p, n) => { const s = photoSrc(ev, p); return `<a href="${e(s)}"><figure style="margin:0">${img(small(s), photoAlt(ev, lang, n), { above: n < 3 })}</figure></a>`; }).join("");
  const vid = videoEmbed(ev.video);
  const video = vid ? `<div class="video" data-kind="${vid.kind}" data-id="${e(vid.id)}"${vid.hash ? ` data-h="${e(vid.hash)}"` : ""}>
      ${vid.kind === "youtube" ? `<img src="https://i.ytimg.com/vi/${e(vid.id)}/hqdefault.jpg" alt="" loading="lazy" decoding="async" width="480" height="360">` : ""}
      <button class="video-play" aria-label="${e(ui.play_video)}: ${e(title)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z" fill="currentColor"/></svg></button>
    </div>` : "";
  const nextBtn = c.events.length > 1 ? `<a class="btn btn--solid" href="${eventUrl(lang, nxt)}">${e(ui.next_event)}: ${e(t(nxt.title, lang))} ${ICON.arrow}</a>` : "";
  const body = `
${banner({ src: photoSrc(ev, ev.cover || ev.photos[0]), eyebrow: `${e(cats[ev.cat] || "")} · ${e(t(ev.date, lang))}`, title, intro: t(ev.intro, lang),
  extra: place ? `<p class="event-venue">${ICON.pin} ${e(place)}</p>` : "" })}
<section class="section">
  <div class="wrap">
    ${video}
    <div class="gallery">${photos}</div>
    <div class="event-nav">
      <a class="btn" href="${r(lang, "portfolio")}">← ${e(ui.back_portfolio)}</a>
      ${nextBtn}
    </div>
  </div>
</section>
<div class="lightbox" role="dialog" aria-modal="true" aria-label="${e(title)}">
  <button class="lb-close" aria-label="${e(ui.close)}">${ICON.x}</button>
  <button class="lb-prev" aria-label="${e(ui.prev)}">${ICON.left}</button>
  <img alt="">
  <button class="lb-next" aria-label="${e(ui.next)}">${ICON.right}</button>
  <span class="lb-count"></span>
</div>`;
  return layout(c, lang, "portfolio", { title: `${title} · ${kw[0].toUpperCase()}${kw.slice(1)} · ${SITE.name}`, desc: t(ev.intro, lang), body,
    alt: { ro: eventUrl("ro", ev), en: eventUrl("en", ev) }, ogImage: photoSrc(ev, ev.cover || ev.photos[0]), hasHero: true, cta: true });
}

export function blog(c, lang) {
  const [title, intro] = c.pages[lang].blog;
  const ui = UI[lang];
  const posts = [...c.posts].sort((a, b) => String(b.date).localeCompare(String(a.date)));
  const cards = posts.map(p => `<a class="post-card reveal" href="${postUrl(lang, p)}">${img(small(p.cover), t(p.title, lang), { w: 1600, h: 1000 })}` +
    `<div><time datetime="${e(p.date)}">${fmtDate(p.date, lang)}</time><h2>${e(t(p.title, lang))}</h2>` +
    `<p>${e(t(p.excerpt, lang))}</p><span class="more">${e(ui.read_more)} ${ICON.arrow}</span></div></a>`).join("");
  const body = `${banner({ ...pageHero(c, "blog", 2), title, intro })}<section class="section"><div class="wrap"><div class="posts">${cards}</div></div></section>`;
  return layout(c, lang, "blog", { title: SEO[lang].blog[0], desc: SEO[lang].blog[1], body, alt: { ro: r("ro", "blog"), en: r("en", "blog") }, hasHero: true, cta: true });
}

// Blog body paragraphs (admin: one block per blank line). Small markdown subset so posts can
// have SEO subheadings, photos and links: "## Heading", "![alt](/media/x.jpg)", "[text](/path)".
const linkify = s => s.replace(/\[([^\]]+)\]\((\/[^\s)]*|https:\/\/[^\s)]+)\)/g, (_, txt, url) => `<a href="${url}">${txt}</a>`);
function proseBlock(x) {
  const s = String(x || "").trim();
  if (s.startsWith("## ")) return `<h2>${e(s.slice(3))}</h2>`;
  const m = s.match(/^!\[([^\]]*)\]\((\/media\/[a-z0-9-]+\.jpg)\)$/);
  if (m) return `<figure class="post-photo">${img(m[2], m[1], { sizes: "(min-width: 800px) 760px, 100vw" })}</figure>`;
  return `<p>${linkify(e(s))}</p>`;
}

// Photos Dan picks for a post (admin → Blog → "Poze în articol") are spread evenly between the
// text paragraphs, never right after a subheading and not after the closing paragraph.
// Alt text: the one saved for the post, else the album's own alt, else the post title.
function postFigures(c, p, lang) {
  const photos = Array.isArray(p.photos) ? p.photos : [];
  const alts = p.photoAlt || {};
  return photos.map((src, k) => {
    const ev = (c.events || []).find(x => (x.photos || []).includes(src) || x.cover === src);
    const alt = t(alts[src], lang) || (ev ? photoAlt(ev, lang, 0) : `${t(p.title, lang)} · ${k + 1}`);
    return `<figure class="post-photo">${img(ev ? photoSrc(ev, src) : src, alt, { sizes: "(min-width: 800px) 760px, 100vw" })}</figure>`;
  });
}
function withPhotos(blocks, figs) {
  const out = blocks.map(b => [proseBlock(b)]);
  if (!figs.length) return out.flat().join("");
  const isText = b => { const s = String(b || "").trim(); return s && !s.startsWith("## ") && !s.startsWith("!["); };
  let spots = blocks.map((b, i) => i).filter(i => i < blocks.length - 1 && isText(blocks[i]));
  if (!spots.length) spots = [blocks.length - 1];
  if (spots[0] < 0) return figs.join("") + out.flat().join("");
  const m = spots.length, n = figs.length;
  figs.forEach((f, k) => out[spots[Math.min(m - 1, Math.floor(((k + 1) * m) / (n + 1)))]].push(f));
  return out.flat().join("");
}

export function post(c, lang, i) {
  const p = c.posts[i], ui = UI[lang];
  const paras = withPhotos(t(p.body, lang) || [], postFigures(c, p, lang));
  const body = `
<article>
  ${banner({ ...(p.cover ? { src: p.cover } : heroPick(c, 2)), eyebrow: `<time datetime="${e(p.date)}">${fmtDate(p.date, lang)}</time>`, title: t(p.title, lang), intro: t(p.excerpt, lang) })}
  <section class="section"><div class="wrap narrow prose">${paras}
    <p style="margin-top:48px"><a class="btn" href="${r(lang, "blog")}">← ${e(ui.back_blog)}</a></p>
  </div></section>
</article>`;
  const schema = { "@context": "https://schema.org", "@type": "BlogPosting", headline: t(p.title, lang), description: t(p.excerpt, lang), inLanguage: lang, datePublished: p.date,
    author: { "@type": "Person", name: "Daniel Lupu" }, image: p.cover ? SITE.url + p.cover : undefined };
  return layout(c, lang, "blog", { title: `${t(p.title, lang)} · ${SITE.name}`, desc: t(p.excerpt, lang), body,
    alt: { ro: postUrl("ro", p), en: postUrl("en", p) }, ogImage: p.cover, schema, hasHero: true, cta: true });
}

export function faq(c, lang) {
  const [title, intro] = c.pages[lang].faq;
  const items = c.faq.map(f => `<details class="faq-item"><summary>${e(t(f.q, lang))}</summary><p>${e(t(f.a, lang))}</p></details>`).join("");
  const body = `${banner({ ...pageHero(c, "faq", 3), title, intro })}
<section class="section"><div class="wrap narrow">
  <div class="faq">${items}</div>
  <p class="center" style="margin-top:48px"><a class="btn btn--solid" href="${waLink(c, lang)}" target="_blank" rel="noopener">${ICON.wa} ${e(UI[lang].book)}</a></p>
</div></section>`;
  const schema = { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: c.faq.map(f => ({ "@type": "Question", name: t(f.q, lang), acceptedAnswer: { "@type": "Answer", text: t(f.a, lang) } })) };
  return layout(c, lang, "faq", { title: SEO[lang].faq[0], desc: SEO[lang].faq[1], body, alt: { ro: r("ro", "faq"), en: r("en", "faq") }, schema, hasHero: true, cta: true });
}

export function contact(c, lang) {
  const P = c.pages[lang], ui = UI[lang], k = c.contact;
  const title = P.contact[0], intro = t(k.intro, lang) || P.contact[1];
  const tel = String(k.phone || "").replace(/[^\d+]/g, "");
  const wa = waLink(c, lang);
  const side = (t(k.notes, lang) || []).map(x => `<li>${e(x)}</li>`).join("");
  const fbName = (String(k.facebook || "").match(/facebook\.com\/([^/?#]+)/) || [])[1] || "Facebook";
  const body = `${banner({ ...pageHero(c, "contact", 4), title, intro })}
<section class="section"><div class="wrap contact-grid">
  <div>
    <a class="btn btn--solid" href="${wa}" target="_blank" rel="noopener">${ICON.wa} ${e(ui.book)}</a>
    <ul class="contact-list">
      <li>${ICON.wa}<div><small>${e(P.wa_label)}</small><a href="${wa}" target="_blank" rel="noopener">${e(k.phone)}</a></div></li>
      <li>${ICON.phone}<div><small>${e(P.phone_label)}</small><a href="tel:${e(tel)}">${e(k.phone)}</a></div></li>
      <li>${ICON.mail}<div><small>${e(P.email_label)}</small><!--email_off--><a href="mailto:${e(k.email)}">${e(k.email)}</a><!--/email_off--></div></li>
      <li>${ICON.fb}<div><small>${e(P.fb_label)}</small><a href="${e(safeUrl(k.messenger || k.facebook))}" target="_blank" rel="noopener">${e(fbName)}</a></div></li>
      <li>${ICON.ig}<div><small>${e(P.ig_label)}</small><a href="${e(safeUrl(k.instagram))}" target="_blank" rel="noopener">${e(k.instagram_handle)}</a></div></li>
      <li>${ICON.pin}<div><small>${e(P.area_label)}</small>${e(t(k.area, lang))}</div></li>
      <li>${ICON.user}<div><small>${e(ui.resume_label)}</small><a href="https://lupudaniel.pages.dev/" target="_blank" rel="noopener">${e(ui.resume_link)}</a></div></li>
    </ul>
  </div>
  <div>
    <div class="split-media split-media--square" style="margin-bottom:32px">${img(c.profile, "Daniel Lupu", { w: 900, h: 900, sizes: "(min-width: 900px) 40vw, 100vw" })}</div>
    <div class="note"><h2 class="h-lg" style="font-size:20px">${e(P.contact_side_title)}</h2><ul>${side}</ul></div>
  </div>
</div></section>`;
  return layout(c, lang, "contact", { title: SEO[lang].contact[0], desc: SEO[lang].contact[1], body, alt: { ro: r("ro", "contact"), en: r("en", "contact") }, schema: businessSchema(c, lang), hasHero: true });
}

// SEO landing pages ("fotograf nuntă Brașov", "fotograf botez Brașov").
// Copy lives here (not in the admin); photos come from the live portfolio by category.
const LANDING = {
  wedding: {
    cats: ["nunta", "cununie", "after"],
    ro: {
      h1: "Fotograf nuntă Brașov",
      title: "Fotograf nuntă Brașov: portofoliu și ofertă · Dan Căpitan de Plai",
      desc: "Fotograf de nuntă în Brașov: fotografie de nuntă documentară, momente reale, lumină naturală. Nunți, cununii civile și after-wedding, cu ofertă personalizată.",
      lead: "Fotografie documentară de nuntă în Brașov. Voi vă trăiți ziua, eu surprind momentele reale.",
      sections: [
        ["Cum lucrez la nuntă", [
          "Sunt alături de voi toată ziua, de la pregătiri până la petrecere. Nu vă cer să pozați și nu opresc nimic pentru fotografii. Stau aproape, discret, și fotografiez ce se întâmplă cu adevărat: emoția părinților, glumele prietenilor, privirile dintre voi.",
          "Lucrez cu lumină naturală. Dacă sunteți timizi în fața aparatului, nu e nicio problemă: majoritatea cuplurilor uită de mine după primele minute.",
        ]],
        ["Unde fotografiez", [
          "Sunt din Brașov și fotografiez nunți în oraș și în împrejurimi: în Centrul Vechi, în Poiana Brașov, la conace și restaurante din zonă. Am lucrat, printre altele, la Conacul Albert și la Naturalia Inn. Merg oriunde vreți voi; în afara Brașovului, transportul și cazarea se plătesc separat.",
        ]],
        ["Ofertă personalizată pentru nunta voastră", [
          "Nu am pachete fixe. Oferta depinde de durată, de locație și de ce vă doriți. Scrieți-mi data și locul, iar eu vă trimit o ofertă personalizată.",
        ]],
        ["Și după nuntă", [
          "Pe lângă nunta propriu-zisă, fotografiez cununii civile la starea civilă din Brașov, ședințe after-wedding și Trash The Dress la munte, pentru o zi doar a voastră. Dacă aveți nevoie de un fotograf de cununie civilă în Brașov doar pentru câteva ore, scrieți-mi.",
        ]],
      ],
      work: "Nunți fotografiate de mine",
      cta: "Spuneți-mi data și locul nunții",
    },
    en: {
      h1: "Wedding photographer in Brașov",
      title: "Wedding photographer in Brașov: portfolio & quote · Dan Căpitan de Plai",
      desc: "Wedding photographer in Brașov, Romania: documentary photography, real moments, natural light. Weddings, civil ceremonies and after-wedding sessions in Brașov and anywhere you like.",
      lead: "Documentary wedding photography in Brașov. You enjoy your day, I catch the real moments.",
      sections: [
        ["How I work on the day", [
          "I'm with you the whole day, from getting ready to the party. I don't ask you to pose and I don't stop the day for photos. I stay close and quiet and photograph what really happens: your parents' emotion, your friends' jokes, the looks between you two.",
          "I work with natural light. If you're shy in front of the camera, that's perfect: most couples forget I'm there after the first few minutes.",
        ]],
        ["Where I shoot", [
          "I'm based in Brașov and photograph weddings in the city and around it: the Old Town, Poiana Brașov, manors and restaurants nearby. Among others, I've worked at Conacul Albert and Naturalia Inn. I travel anywhere you like; outside Brașov, travel and accommodation are charged separately.",
        ]],
        ["A quote made for your wedding", [
          "I don't do fixed packages. The quote depends on hours, location and what you'd like. Send me your date and place and I'll send you a tailored quote.",
        ]],
        ["After the wedding", [
          "Besides the wedding day, I photograph civil ceremonies, after-wedding sessions and Trash The Dress in the mountains: a day just for the two of you.",
        ]],
      ],
      work: "Weddings I've photographed",
      cta: "Tell me your wedding date and place",
    },
  },
  christening: {
    cats: ["botez", "familie"],
    ro: {
      h1: "Fotograf botez Brașov",
      title: "Fotograf botez Brașov: portofoliu și ofertă · Dan Căpitan de Plai",
      desc: "Fotograf de botez în Brașov: momente reale de la biserică și de la petrecere, fără agitație, cu lumină naturală. Botezuri, ședințe foto de familie și nou-născuți.",
      lead: "Fotografie de botez în Brașov, fără agitație. Familia, nașii și cel mic, așa cum sunt.",
      sections: [
        ["Cum lucrez la botez", [
          "Fotografiez totul, de la pregătirile de acasă și slujba de la biserică până la petrecere. Nu opresc nimic pentru fotografii și nu stresez copilul: stau discret și surprind momentele care contează, de la cristelniță până la zâmbetele bunicilor.",
          "Lucrez cu lumină naturală și am răbdare cu cei mici. Copiii nu pozează, și tocmai de aceea fotografiile lor ies cele mai frumoase.",
        ]],
        ["Unde fotografiez", [
          "Sunt din Brașov și fotografiez botezuri în bisericile și restaurantele din oraș și din împrejurimi, inclusiv la Conacul Albert și la Restaurant Adaggio. Merg și în afara Brașovului; în acest caz, transportul și cazarea se plătesc separat.",
        ]],
        ["Ședințe foto de familie și nou-născuți", [
          "Dacă vreți mai multe amintiri cu cel mic, fac și ședințe foto de familie în Brașov, acasă sau în natură, precum și ședințe cu nou-născuți, cu blândețe și răbdare.",
        ]],
        ["Ofertă personalizată pentru botez", [
          "Nu am pachete fixe. Scrieți-mi data, biserica și locul petrecerii, iar eu vă trimit o ofertă personalizată.",
        ]],
      ],
      work: "Botezuri și familii fotografiate de mine",
      cta: "Spuneți-mi data botezului",
    },
    en: {
      h1: "Christening photographer in Brașov",
      title: "Christening photographer in Brașov: portfolio & quote · Dan Căpitan de Plai",
      desc: "Christening (baptism) photographer in Brașov, Romania: real moments at church and at the party, no fuss, natural light. Christenings, family and newborn sessions.",
      lead: "Christening photography in Brașov, without the fuss. Family, godparents and the little one, just as they are.",
      sections: [
        ["How I work at a christening", [
          "I photograph from getting ready at home, through the church service, to the party. I don't stop anything for photos and I don't stress the baby: I stay in the background and catch the moments that matter, from the font to the grandparents' smiles.",
          "I work with natural light and I'm patient with little ones. Kids don't pose, and that's exactly what turns out best.",
        ]],
        ["Where I shoot", [
          "I'm based in Brașov and photograph christenings in churches and restaurants in and around the city, including Conacul Albert and Restaurant Adaggio. I also travel outside Brașov; then travel and accommodation are charged separately.",
        ]],
        ["Family and newborns", [
          "If you'd like more memories of your little one, I also do family sessions, at home or outdoors, and gentle, patient newborn sessions.",
        ]],
        ["A quote made for your christening", [
          "I don't do fixed packages. Send me the date, the church and the party venue and I'll send you a tailored quote.",
        ]],
      ],
      work: "Christenings and families I've photographed",
      cta: "Tell me your christening date",
    },
  },
  family: {
    cats: ["familie", "botez"],
    ro: {
      h1: "Ședință foto de familie în Brașov",
      title: "Ședință foto familie și nou-născut Brașov · Dan Căpitan de Plai",
      desc: "Ședințe foto de familie și cu nou-născuți în Brașov, acasă sau în natură. Fotografie documentară, fără poze regizate, cu lumină naturală și multă răbdare.",
      lead: "Ședințe foto de familie și cu nou-născuți în Brașov. Fără poze regizate, doar voi, așa cum sunteți.",
      sections: [
        ["Cum arată o ședință", [
          "Nu vă cer să stați cuminți și să zâmbiți la aparat. Vă jucați, vă îmbrățișați, faceți ce faceți de obicei împreună, iar eu fotografiez momentele care apar de la sine. Copiii nu pozează, și tocmai de aceea fotografiile lor ies cele mai frumoase.",
          "Lucrez cu lumină naturală, fără blitz, așa că cei mici nu se sperie și nu obosesc.",
        ]],
        ["Ședință foto cu nou-născut", [
          "Primele săptămâni trec foarte repede. Vin la voi acasă, unde bebelușul se simte în siguranță, și am răbdare: luăm pauze ori de câte ori cel mic trebuie hrănit, adormit sau liniștit. Fotografiez detaliile mici, mânuțele, piciorușele, și momentele de tandrețe dintre voi și cel mic.",
        ]],
        ["Unde fotografiez", [
          "Acasă la voi, în parcurile din Brașov, pe dealurile din jur sau la munte. Sunt din Brașov și merg și în afara orașului; în acest caz, transportul și cazarea se plătesc separat.",
        ]],
        ["Ofertă personalizată", [
          "Nu am pachete fixe. Scrieți-mi ce fel de ședință vă doriți și când, iar eu vă trimit o ofertă personalizată.",
        ]],
      ],
      work: "Familii și botezuri fotografiate de mine",
      cta: "Programați o ședință de familie",
    },
    en: {
      h1: "Family and newborn photographer in Brașov",
      title: "Family & newborn photographer in Brașov · Dan Căpitan de Plai",
      desc: "Family and newborn photo sessions in Brașov, Romania, at home or outdoors. Documentary photography, no staged poses, natural light and plenty of patience.",
      lead: "Family and newborn photo sessions in Brașov. No staged poses, just you, as you are.",
      sections: [
        ["What a session looks like", [
          "I won't ask you to sit still and smile at the camera. You play, hug and do what you normally do together, and I photograph the moments that happen on their own. Kids don't pose, and that's exactly why their photos turn out best.",
          "I work with natural light and no flash, so little ones don't get startled or tired.",
        ]],
        ["Newborn sessions", [
          "The first weeks go by fast. I come to your home, where the baby feels safe, and I take my time: we pause for feeding, naps and calming down. I photograph the tiny details, little hands and feet, and the tender moments between you and your baby.",
        ]],
        ["Where I shoot", [
          "At your home, in Brașov's parks, on the hills around the city or in the mountains. I'm based in Brașov and also travel further; then travel and accommodation are charged separately.",
        ]],
        ["A quote made for you", [
          "I don't do fixed packages. Tell me what kind of session you'd like and when, and I'll send you a tailored quote.",
        ]],
      ],
      work: "Families and christenings I've photographed",
      cta: "Book a family session",
    },
  },
};

export function landing(c, lang, key) {
  const L = LANDING[key], T = L[lang], ui = UI[lang], cats = c.categories[lang];
  const evs = c.events.filter(ev => L.cats.includes(ev.cat)).sort((a, b) => L.cats.indexOf(a.cat) - L.cats.indexOf(b.cat)).slice(0, 6);
  const cards = evs.map((ev, n) => `<a class="event-card${n < 2 ? "" : " reveal"}" href="${eventUrl(lang, ev)}">` +
    `${img(small(photoSrc(ev, ev.cover || ev.photos[0] || "")), photoAlt(ev, lang, 0), {})}` +
    `<div class="event-meta"><span class="eyebrow">${e(cats[ev.cat] || "")}${ev.venue || ev.city ? ` · ${e(ev.venue || ev.city)}` : ""}</span>` +
    `<h3>${e(t(ev.title, lang))}</h3><span class="event-count">${ev.photos.length} ${e(ui.photos)} ${ICON.arrow}</span></div></a>`).join("");
  const text = T.sections.map(([h, ps]) => `<h2 class="h-lg">${e(h)}</h2>${ps.map(x => `<p>${e(x)}</p>`).join("")}`).join("");
  const wa = waLink(c, lang);
  const top = evs[0] ? { src: evs[0].cover || evs[0].photos[0] } : heroPick(c, 0);
  const body = `${banner({ ...top, title: T.h1, intro: T.lead })}
<section class="section"><div class="wrap narrow prose landing">
  ${text}
  <p class="center" style="margin-top:40px"><a class="btn btn--solid" href="${wa}" target="_blank" rel="noopener">${ICON.wa} ${e(T.cta)}</a></p>
</div></section>
${cards ? `<section class="section section--tint"><div class="wrap">
  <h2 class="h-lg center reveal">${e(T.work)}</h2>
  <div class="events" style="margin-top:40px">${cards}</div>
  <p class="center" style="margin-top:40px"><a class="btn" href="${r(lang, "portfolio")}">${e(ui.view_work)} ${ICON.arrow}</a></p>
</div></section>` : ""}`;
  const schema = { "@context": "https://schema.org", "@type": "Service", name: T.h1, serviceType: T.h1, description: T.desc,
    url: SITE.url + r(lang, key), areaServed: { "@type": "City", name: "Brașov" }, provider: businessSchema(c, lang) };
  return layout(c, lang, key, { title: T.title, desc: T.desc, body, alt: { ro: r("ro", key), en: r("en", key) },
    ogImage: evs[0] ? (evs[0].cover || evs[0].photos[0]) : undefined, schema, hasHero: true, cta: true });
}

export function notFound(c) {
  const body = `<section class="page-head" style="min-height:70vh;display:grid;place-content:center"><div class="wrap">
<h1 class="h-xl">404</h1><p class="lead">Pagina nu există. · This page doesn't exist.</p>
<p><a class="btn" href="/">Acasă</a> <a class="btn" href="/en/">Home</a></p></div></section>`;
  return layout(c, "ro", "", { title: `404 · ${SITE.name}`, desc: "404", body, alt: { ro: "/", en: "/en/" }, noindex: true });
}

// Map a path to its page. Returns null when nothing matches.
export function route(c, path) {
  for (const lang of ["ro", "en"]) {
    const R = ROUTES[lang];
    if (path === R.home) return home(c, lang);
    if (path === R.portfolio) return portfolio(c, lang);
    if (path === R.blog) return blog(c, lang);
    if (path === R.faq) return faq(c, lang);
    if (path === R.contact) return contact(c, lang);
    if (path === R.wedding) return landing(c, lang, "wedding");
    if (path === R.christening) return landing(c, lang, "christening");
    if (path === R.family) return landing(c, lang, "family");
    if (path.startsWith(R.portfolio)) {
      const i = c.events.findIndex(ev => path === eventUrl(lang, ev));
      if (i >= 0) return event(c, lang, i);
    }
    if (path.startsWith(R.blog)) {
      const i = c.posts.findIndex(p => path === postUrl(lang, p));
      if (i >= 0) return post(c, lang, i);
    }
  }
  return null;
}

export function sitemap(c) {
  const urls = [];
  for (const lang of ["ro", "en"]) {
    for (const k of Object.keys(ROUTES[lang])) urls.push(ROUTES[lang][k]);
    c.events.forEach(ev => urls.push([eventUrl(lang, ev), ev.photos.map(p => photoSrc(ev, p))]));
    c.posts.forEach(p => urls.push(postUrl(lang, p)));
  }
  return `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">${urls.map(u => Array.isArray(u) ? `<url><loc>${SITE.url}${u[0]}</loc>${u[1].map(i => `<image:image><image:loc>${SITE.url}${e(i)}</image:loc></image:image>`).join("")}</url>` : `<url><loc>${SITE.url}${u}</loc></url>`).join("")}</urlset>`;
}
