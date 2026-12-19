// Blog posts written by Claude from portfolio events (Dan + Ionut, 2026-12-19).
// Dan ticks "Fă un articol de blog" on an event (optional note: direction + subject).
// A scheduled Claude run, once a day, reads the queue here, writes the post as Dan's
// instructions (blog_prompt, editable in admin → Blog) say, and publishes it here.
// Auth for the run: "Authorization: Bearer <key>", key = KV value "bot:key" (min 32 chars).

// Default instructions. Dan can change them in admin → Blog. Empty = this text again.
export const DEFAULT_BLOG_PROMPT = `Ești Dan (Dan Căpitan de Plai), fotograf de nunți, botezuri și ședințe foto din Brașov. Scrii un articol de blog pornind de la un eveniment din portofoliu.

TON
- Casual, ca și cum povestești unui prieten la o cafea. Nici siropos, nici prea formal.
- Te adresezi cititorilor cu „voi” (niciodată „tu” sau „dumneavoastră”).
- Paragrafe scurte (1–3 propoziții). Puțin umor e binevenit. Emoji rar (maxim 1–2): 🤍 📸 ✨
- Fiecare articol trebuie să sune diferit de celelalte: alte începuturi, alte formulări, altă structură. Fără clișee („ziua cea mare”, „momente de neuitat”, „povești de iubire”).

CONȚINUT
- Pornește de la evenimentul ales (nume, loc, oraș, tipul evenimentului) și de la nota mea, dacă am scris una.
- Dă cititorilor ceva util: un sfat, o idee, o greșeală de evitat, ce să întrebe fotograful.
- Nu inventa detalii pe care nu le știi (ce s-a întâmplat la eveniment, vremea, meniul). Dacă nu știi, scrie general.
- Fără prețuri.
- La final, o întrebare sau o invitație scurtă să-mi scrie.

SEO
- Titlu clar, cu tipul evenimentului și orașul (ex. „... în Brașov”).
- 2–4 subtitluri care încep cu „## ”.
- Lungime: 400–700 de cuvinte.
- Un link spre albumul evenimentului.

POZE
- Alege 4–6 poze din albumul evenimentului, diferite între ele (portrete, detalii, atmosferă).
- Fiecare poză are un text alternativ scurt care spune ce se vede în ea.

LIMBI
- Scrie articolul în română, apoi aceeași idee în engleză (traducere naturală, nu cuvânt cu cuvânt).`;

// Example of a note Dan writes on an event (shown under the note box in admin)
export const SAMPLE_NOTE = "Vreau un articol despre cum să alegi locația pentru o ședință de cuplu acasă. Pune accent pe lumina de la fereastră și pe faptul că nu trebuie să știi să pozezi.";

const enc = new TextEncoder();
async function sha256(s) { return [...new Uint8Array(await crypto.subtle.digest("SHA-256", enc.encode(s)))].map(b => b.toString(16).padStart(2, "0")).join(""); }

export async function botAllowed(req, env) {
  const m = String(req.headers.get("authorization") || "").match(/^Bearer\s+(\S{32,200})$/);
  if (!m) return false;
  const key = await env.CONTENT.get("bot:key");
  if (!key || key.length < 32) return false;
  return (await sha256(m[1])) === (await sha256(key));
}

// Events Dan ticked and that have no article yet
export function blogQueue(c, site) {
  const prompt = String(c.blog_prompt || "").trim() || DEFAULT_BLOG_PROMPT;
  const cats = (c.categories && c.categories.ro) || {};
  const jobs = (c.events || []).filter(ev => ev.blog && ev.blog.on).map(ev => ({
    eventId: ev.id, note: ev.blog.note || "",
    event: {
      title: ev.title, date: ev.date, intro: ev.intro, kind: cats[ev.cat] || ev.cat,
      names: ev.names, city: ev.city, venue: ev.venue,
      url: `${site}/portofoliu/${ev.slug}/`, path: `/portofoliu/${ev.slug}/`, cover: ev.cover || ev.photos[0] || "",
      photos: ev.photos,
    },
  }));
  // Earlier posts, so a new one does not repeat their titles or openings
  const posts = (c.posts || []).map(p => ({
    title: p.title && p.title.ro, slug: p.slug, date: p.date,
    opening: ((p.body && p.body.ro) || []).find(s => s && !/^(##|!\[)/.test(s)) || "",
  }));
  return { prompt, jobs, posts, rules: {
    body: "body.ro / body.en = list of paragraphs. '## ' starts a subheading. Links: [text](/path). No photo markup in body: photos go in photos[] + photoAlt.",
    photos: "Use only paths from event.photos (/media/<24 hex>.jpg). cover = one of them.",
  } };
}
