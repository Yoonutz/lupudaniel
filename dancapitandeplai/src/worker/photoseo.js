// Photo SEO for event albums: file names, alt text and metadata inside the JPEG,
// all made from the album fields: names (couple or child), city, venue (location).
// Photos stay stored once under their id; the name in the URL is only for search engines,
// so renaming an album renames all its photos at once, old and new.
// Same rules as slugify() in api.js (kept here to avoid a circular import)
const slugify = s => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
  .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

const KIND = {
  slug: { nunta: "nunta", after: "after-wedding", cununie: "cununie-civila", botez: "botez", familie: "sedinta-foto-familie" },
  ro: { nunta: "fotografie de nuntă", after: "sesiune after-wedding", cununie: "fotografie de cununie civilă", botez: "fotografie de botez", familie: "ședință foto de familie" },
  en: { nunta: "wedding photo", after: "after-wedding session", cununie: "civil ceremony photo", botez: "christening photo", familie: "family photo session" },
};
const ID_SRC = /^\/media\/([0-9a-f]{24})\.jpg$/;
const tx = (o, lang) => (o && typeof o === "object" ? (o[lang] || o.ro || "") : o || "");

// Names first. Older albums without names use their title, without the event type
// words in front ("Nuntă Felicia & Călin" -> "Felicia & Călin"), because the type is added anyway.
export const TYPE_WORDS = /^(nunt[ăa]|cununia(\s+civil[ăa])?|botezul(\s+micului|\s+micii)?|botez)\s+/i;
export const albumNames = (ev, lang = "ro") => String(ev.names || "").trim() ||
  (lang === "ro" ? tx(ev.title, "ro").replace(TYPE_WORDS, "") : tx(ev.title, lang));
// City, then venue (left out when it only repeats the city)
function places(ev) {
  const city = String(ev.city || "").trim(), venue = String(ev.venue || "").trim();
  return [city, venue].filter((v, i, a) => v && a.findIndex(x => x.toLowerCase() === v.toLowerCase()) === i);
}

// "felicia-calin-nunta-brasov-conacul-albert"
// Two albums with the same name get "-2", "-3" (see indexAlbums), so each photo number has one album.
const UNIQUE = new WeakMap();
export function indexAlbums(events) {
  const seen = new Map();
  (events || []).forEach(ev => {
    const base = baseSlug(ev), n = (seen.get(base) || 0) + 1;
    seen.set(base, n);
    UNIQUE.set(ev, n > 1 ? `${base}-${n}` : base);
  });
}
export const albumSlug = ev => UNIQUE.get(ev) || baseSlug(ev);
function baseSlug(ev) {
  const names = slugify(albumNames(ev)), kind = KIND.slug[ev.cat] || "";
  const parts = [names];
  if (kind && !names.includes(kind)) parts.push(kind);
  places(ev).forEach(p => parts.push(slugify(p)));
  return parts.join("-").replace(/-+/g, "-").slice(0, 90).replace(/-+$/, "");
}

// /media/<id>.jpg -> /media/<album-slug>-<number>.jpg, number = position in the album (1, 2, 3...).
// A photo that is not in the album list (a cover only) keeps its id: /media/<album-slug>-<id>.jpg.
// Other images stay as they are.
export function photoSrc(ev, src) {
  const m = String(src || "").match(ID_SRC);
  if (!m) return src;
  const n = (ev.photos || []).indexOf(src);
  return `/media/${albumSlug(ev)}-${n >= 0 ? n + 1 : m[1]}.jpg`;
}

// "Felicia & Călin · fotografie de nuntă · Brașov, Conacul Albert · 3"
export function photoAlt(ev, lang, n) {
  const kind = KIND[lang][ev.cat] || "", pl = places(ev).join(", ");
  return [albumNames(ev, lang), kind, pl, n > 0 ? String(n + 1) : ""].filter(Boolean).join(" · ");
}

// ---------- metadata inside the JPEG (XMP, read by Google Images and photo apps) ----------

const x = s => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const alt1 = v => `<rdf:Alt><rdf:li xml:lang="x-default">${x(v)}</rdf:li></rdf:Alt>`;

export function photoXmp(ev, site) {
  const names = albumNames(ev), city = String(ev.city || "").trim(), venue = String(ev.venue || "").trim();
  const year = (String(tx(ev.date, "ro")).match(/\d{4}/) || [""])[0];
  const keys = [names, KIND.ro[ev.cat], ...places(ev), "fotograf Brașov", site.name].filter(Boolean);
  return `<?xpacket begin="﻿" id="W5M0MpCehiHzreSzNTczkc9d"?><x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#">` +
    `<rdf:Description rdf:about="" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:photoshop="http://ns.adobe.com/photoshop/1.0/" ` +
    `xmlns:Iptc4xmpCore="http://iptc.org/std/Iptc4xmpCore/1.0/xmlns/" xmlns:xmpRights="http://ns.adobe.com/xap/1.0/rights/">` +
    `<dc:title>${alt1(names)}</dc:title>` +
    `<dc:description>${alt1(photoAlt(ev, "ro", 0))}</dc:description>` +
    `<dc:creator><rdf:Seq><rdf:li>${x(site.name)}</rdf:li></rdf:Seq></dc:creator>` +
    `<dc:rights>${alt1(`© ${year ? year + " " : ""}${site.name} · ${site.url}`)}</dc:rights>` +
    `<dc:subject><rdf:Bag>${keys.map(k => `<rdf:li>${x(k)}</rdf:li>`).join("")}</rdf:Bag></dc:subject>` +
    `<photoshop:Headline>${x(names)}</photoshop:Headline><photoshop:Credit>${x(site.name)}</photoshop:Credit>` +
    (city ? `<photoshop:City>${x(city)}</photoshop:City>` : "") +
    (venue && venue !== city ? `<Iptc4xmpCore:Location>${x(venue)}</Iptc4xmpCore:Location>` : "") +
    `<xmpRights:Marked>True</xmpRights:Marked><xmpRights:WebStatement>${x(site.url)}</xmpRights:WebStatement>` +
    `</rdf:Description></rdf:RDF></x:xmpmeta><?xpacket end="w"?>`;
}

// Put an XMP block into a JPEG, after its first header (JFIF). Any old XMP block is removed.
export function withXmp(buf, xml) {
  const b = new Uint8Array(buf);
  if (b[0] !== 0xff || b[1] !== 0xd8) return buf;
  const NS = "http://ns.adobe.com/xap/1.0/\0";
  const body = new TextEncoder().encode(NS + xml);
  if (body.length + 2 > 0xffff) return buf;
  const seg = new Uint8Array(body.length + 4);
  seg.set([0xff, 0xe1, (body.length + 2) >> 8, (body.length + 2) & 0xff]);
  seg.set(body, 4);
  // Walk the header blocks: keep all but old XMP; insert ours after APP0
  const parts = [b.subarray(0, 2)];
  let i = 2, put = false;
  while (i + 4 <= b.length && b[i] === 0xff) {
    const mk = b[i + 1];
    if (mk === 0xda || mk === 0xd9) break; // image data starts
    const len = (b[i + 2] << 8) | b[i + 3];
    const block = b.subarray(i, i + 2 + len);
    const isXmp = mk === 0xe1 && new TextDecoder().decode(block.subarray(4, 4 + NS.length - 1)) === NS.slice(0, -1);
    if (!put && mk !== 0xe0) { parts.push(seg); put = true; }
    if (!isXmp) parts.push(block);
    i += 2 + len;
  }
  if (!put) parts.push(seg);
  parts.push(b.subarray(i));
  const out = new Uint8Array(parts.reduce((s, p) => s + p.length, 0));
  let o = 0;
  for (const p of parts) { out.set(p, o); o += p.length; }
  return out.buffer;
}
