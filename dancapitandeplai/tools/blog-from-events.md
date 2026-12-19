# Daily run: blog posts from portfolio events

The scheduled task "Dan blog posts from events" (08:47 Romania time) follows this file.
Change the steps here, not in the task. Set up 2026-12-19 by Ionut (Dan asked for it).

Dan ticks **"Da, Claude să scrie un articol de blog din acest eveniment"** on an event in
admin → Portofoliu, with an optional note (direction + subject). He controls the writing
rules in admin → Blog → "Instrucțiuni pentru Claude". Those rules win over your own taste.

Standing go (Ionut, 2026-12-19): "if checked, you will create a blog article from that event".
So the run **publishes** the post on the site. It does nothing else outward.

## 1. Key

The API key is the Workers KV value `bot:key`:
Cloudflare account `3e099d3dab808ce99a0626101a60c610`, KV namespace
`e781b051fac8468593c5054e23f839e5`. Read it with Composio `CLOUDFLARE_MCP_EXECUTE`:
GET `/accounts/{account}/storage/kv/namespaces/{ns}/metadata/bot:key` → `result.k`
(the plain `/values/` read comes back empty through that tool).
Never print the key in a message, file or commit.
No Composio / no Cloudflare access → say which tool is missing in one line, stop, write nothing.

## 2. Read the queue

```
curl -s -H "authorization: Bearer $KEY" https://dancapitandeplai.ro/api/bot/blog
```

Answer: `prompt` (Dan's rules), `jobs[]` (eventId, note, event: title, kind, names, city,
venue, date, intro, url, path, cover, photos[]), `posts[]` (earlier posts: title, slug,
opening paragraph), `rules`. **0 jobs → resolve the thread, post nothing.**

## 3. Write each post

- Follow `prompt` first, then the job `note`. Without a note, pick a subject that fits the
  event and is not already covered by `posts[]`.
- Must differ from every earlier post: other title shape, other first sentence, other
  structure. Read `posts[].opening` and do not reuse their wording.
- Write in Romanian, then a natural English version. Do not invent facts about the event.
- To pick photos, look at them: `https://dancapitandeplai.ro/media/<id>-s.jpg` is the small
  copy of `/media/<id>.jpg`. Pick from `event.photos` only. Alt text = what the photo shows.
- No photo markup in the body; photos go in `photos` + `photoAlt`. Link the album with
  `[text](event.path)`.

## 4. Publish

```
POST https://dancapitandeplai.ro/api/bot/blog
authorization: Bearer $KEY
content-type: application/json

{ "eventId": "...",
  "post": {
    "title":   { "ro": "...", "en": "..." },
    "excerpt": { "ro": "1-2 sentences", "en": "..." },
    "body":    { "ro": ["paragraph", "## Subheading", "..."], "en": ["..."] },
    "cover":   "/media/<id>.jpg",
    "photos":  ["/media/<id>.jpg", "..."],
    "photoAlt": { "/media/<id>.jpg": { "ro": "...", "en": "..." } } } }
```

The server adds the post on top of the blog, unticks the event and shows Dan the link.
`409 not_requested` = Dan unticked it meanwhile: skip. `400 bad_post` = fix and send again once.

## 5. Check and report

- Open the returned `url` (and `/en/blog/<slug>/`): HTTP 200, title and photos show.
- Quiet report: one short line per post with its link, then resolve the thread.
- Never: edit other content, delete anything, message Dan or anyone, touch the repo.
