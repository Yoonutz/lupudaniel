// Admin panel for Dan's site. Talks to the REST API under /api.
(function () {
  var app = document.getElementById('app');

  var S = { content: null, email: '', tab: 'stats', edit: null, dirty: false, saving: false };

  // ---------- tiny DOM helper ----------
  function h(tag, attrs) {
    var el = document.createElement(tag);
    attrs = attrs || {};
    Object.keys(attrs).forEach(function (k) {
      var v = attrs[k];
      if (v == null || v === false) return;
      if (k === 'class') el.className = v;
      else if (k === 'text') el.textContent = v;
      else if (k.slice(0, 2) === 'on') el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v === true ? '' : v);
    });
    for (var i = 2; i < arguments.length; i++) add(el, arguments[i]);
    return el;
  }
  function add(el, c) {
    if (c == null || c === false) return;
    if (Array.isArray(c)) return c.forEach(function (x) { add(el, x); });
    el.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
  }
  function toast(msg) {
    var t = h('div', { class: 'toast', role: 'status', text: msg });
    document.body.appendChild(t);
    setTimeout(function () { t.remove(); }, 2600);
  }

  // ---------- API ----------
  function api(method, path, body, raw) {
    var opts = { method: method, credentials: 'same-origin', headers: { 'x-admin': '1' } };
    if (body !== undefined) {
      if (raw) { opts.body = body; opts.headers['content-type'] = 'application/octet-stream'; }
      else { opts.body = JSON.stringify(body); opts.headers['content-type'] = 'application/json'; }
    }
    return fetch(path, opts).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (d) {
        if (!r.ok) { var e = new Error(d.error || ('HTTP ' + r.status)); e.status = r.status; throw e; }
        return d;
      });
    });
  }

  // ---------- images: resize in the browser, upload full + small ----------
  // Decode a photo. Phones: keep the camera's rotation; if the fast way fails, fall back to a plain <img>.
  function decode(file) {
    var viaImg = function () {
      return new Promise(function (res, rej) {
        var u = URL.createObjectURL(file), im = new Image();
        im.onload = function () { res({ img: im, width: im.naturalWidth, height: im.naturalHeight, done: function () { URL.revokeObjectURL(u); } }); };
        im.onerror = function () { URL.revokeObjectURL(u); var e = new Error('bad_image'); rej(e); };
        im.src = u;
      });
    };
    if (!window.createImageBitmap) return viaImg();
    return createImageBitmap(file, { imageOrientation: 'from-image' })
      .then(function (b) { return { img: b, width: b.width, height: b.height, done: function () { if (b.close) b.close(); } }; }, viaImg);
  }
  // Make a smaller copy that keeps the exact shape (aspect ratio) of the photo.
  // Big jumps in one step make fine detail jagged, so we halve the size in steps
  // and do the last step to the exact size. Each step uses the best smoothing.
  function scaleDown(src, sw, sh, maxSide) {
    var scale = Math.min(1, maxSide / Math.max(sw, sh));
    var w = Math.max(1, Math.round(sw * scale)), hgt = Math.max(1, Math.round(sh * scale));
    var cur = src, cw = sw, ch = sh;
    var draw = function (img, iw, ih, white) {
      var c = document.createElement('canvas');
      c.width = iw; c.height = ih;
      var x = c.getContext('2d');
      if (white) { x.fillStyle = '#fff'; x.fillRect(0, 0, iw, ih); } // see-through parts (PNG) become white, not black
      x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high';
      x.drawImage(img, 0, 0, iw, ih);
      return c;
    };
    var first = true;
    while (cw / 2 >= w && ch / 2 >= hgt) {
      var nw = Math.round(cw / 2), nh = Math.round(ch / 2);
      var next = draw(cur, nw, nh, first);
      if (!first) { cur.width = cur.height = 0; }
      cur = next; cw = nw; ch = nh; first = false;
    }
    if (cw !== w || ch !== hgt || first) {
      var last = draw(cur, w, hgt, first);
      if (!first) { cur.width = cur.height = 0; }
      cur = last;
    }
    return { canvas: cur, w: w, h: hgt };
  }
  function toJpeg(cv, quality) {
    return new Promise(function (res, rej) { cv.toBlob(function (b) { if (b) res(b); else rej(new Error('bad_image')); }, 'image/jpeg', quality); });
  }
  // One decode per photo (less memory on phones): big copy for full screen, small copy for lists.
  // Re-saving as JPEG also drops hidden data in the file (for example GPS location).
  function resize(file) {
    return decode(file).then(function (bmp) {
      var full;
      try { full = scaleDown(bmp.img, bmp.width, bmp.height, 2400); } finally { bmp.done(); }
      return toJpeg(full.canvas, 0.88).then(function (fullBlob) {
        var sm = scaleDown(full.canvas, full.w, full.h, 900);
        full.canvas.width = full.canvas.height = 0;
        return toJpeg(sm.canvas, 0.82).then(function (smBlob) {
          sm.canvas.width = sm.canvas.height = 0;
          return { full: fullBlob, small: smBlob, w: full.w, h: full.h };
        });
      }, function (e) { full.canvas.width = full.canvas.height = 0; throw e; });
    });
  }
  function uploadOne(file) {
    return resize(file).then(function (r) {
      return api('POST', '/api/media?w=' + r.w + '&h=' + r.h, r.full, true).then(function (d) {
        return api('POST', '/api/media?v=s&id=' + d.id, r.small, true)
          .then(function () { return { url: d.url, w: r.w, h: r.h }; });
      });
    });
  }
  // Same file name rule as src/worker/photoseo.js albumSlug(): names, type, city, venue
  var KIND_SLUG = { nunta: 'nunta', after: 'after-wedding', cununie: 'cununie-civila', botez: 'botez', familie: 'sedinta-foto-familie' };
  function seoSlug(s) { return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, ''); }
  function albumSlug(ev) {
    var names = seoSlug(String(ev.names || '').trim() || ((ev.title && ev.title.ro) || '').replace(/^(nunt[ăa]|cununia(\s+civil[ăa])?|botezul(\s+micului|\s+micii)?|botez)\s+/i, '')), kind = KIND_SLUG[ev.cat] || '';
    var parts = [names];
    if (kind && names.indexOf(kind) < 0) parts.push(kind);
    var city = String(ev.city || '').trim(), venue = String(ev.venue || '').trim();
    [city, venue].filter(function (v, i, a) { return v && a.map(function (x) { return x.toLowerCase(); }).indexOf(v.toLowerCase()) === i; })
      .forEach(function (v) { parts.push(seoSlug(v)); });
    return parts.join('-').replace(/-+/g, '-').slice(0, 90).replace(/-+$/, '');
  }
  // Shows how Google will see the photos of this album; updates while typing
  function seoPreview(ev) {
    var code = h('code', { text: '' });
    var box = h('p', { class: 'hint seo-preview' }, 'Numele pozelor pe site: ', code);
    var upd = function () { code.textContent = albumSlug(ev) + '-….jpg'; };
    upd();
    setTimeout(function () { var p = box.parentNode; if (p) { p.addEventListener('input', upd); p.addEventListener('change', upd); } }, 0);
    return box;
  }
  // Photos being uploaded, shown as tiles with their status until they are saved and live.
  // Key = the list (or object) they go into. Each: { preview, state: 'up'|'err', err }
  var pending = new Map();
  var justLive = {}; // url -> true for a few seconds after it went live
  function pendingFor(target) { return pending.get(target) || []; }
  function pickFiles(multiple, cb, target) {
    var inp = h('input', { type: 'file', accept: 'image/*', multiple: multiple, style: 'position:fixed;left:-9999px;top:0;opacity:0', 'aria-hidden': 'true', tabindex: '-1' });
    // Kept in the page until a photo is picked (phones may lose the pick from a detached input)
    document.querySelectorAll('input[data-pick]').forEach(function (x) { if (x !== inp) x.remove(); });
    inp.setAttribute('data-pick', '1');
    document.body.appendChild(inp);
    inp.addEventListener('change', function () {
      setTimeout(function () { inp.remove(); }, 0);
      var files = Array.prototype.slice.call(inp.files || []);
      if (!files.length) return;
      var items = files.map(function (f) { return { preview: URL.createObjectURL(f), state: 'up', file: f }; });
      if (target) pending.set(target, pendingFor(target).concat(items));
      render();
      // One at a time keeps memory low on phones; each photo is saved (and live) as soon as it is up
      items.reduce(function (p, it) {
        return p.then(function () {
          return uploadOne(it.file).then(function (r) {
            if (target) pending.set(target, pendingFor(target).filter(function (x) { return x !== it; }));
            URL.revokeObjectURL(it.preview);
            justLive[r.url] = 'saving';
            cb([r]); markDirty(); render(); saveNow();
          }, function (e) {
            it.state = 'err'; it.err = e.status === 401 ? 'sesiunea a expirat, intră din nou' : e.message === 'bad_image' ? 'poza nu se poate citi, încearcă alta' : /fetch|network/i.test(e.message || '') ? 'fără internet, încearcă iar' : (e.message || 'eroare');
            render();
          });
        });
      }, Promise.resolve());
    });
    inp.click();
  }
  // Orientation of uploaded images is remembered for the hero warning badge
  var dims = {};

  // ---------- state helpers ----------
  // Unsaved edits are also kept in this browser, so a closed tab or an expired session loses nothing
  var draftTimer;
  function keepDraft() { try { localStorage.setItem('adminDraft', JSON.stringify({ at: Date.now(), loaded: S.loaded, content: S.content })); } catch (e) {} }
  function dropDraft() { clearTimeout(draftTimer); try { localStorage.removeItem('adminDraft'); } catch (e) {} }
  function readDraft() { try { return JSON.parse(localStorage.getItem('adminDraft') || 'null'); } catch (e) { return null; } }
  // Every change saves itself (and goes live) a moment after you stop typing or clicking
  var autoTimer;
  function markDirty() {
    S.dirty = true; S.ver = (S.ver || 0) + 1; S.error = '';
    updateStatus(); clearTimeout(draftTimer); draftTimer = setTimeout(keepDraft, 400);
    clearTimeout(autoTimer); autoTimer = setTimeout(save, 2500);
  }
  function saveNow() { clearTimeout(autoTimer); save(); }
  function move(arr, i, d) { var j = i + d; if (j < 0 || j >= arr.length) return; var x = arr[i]; arr[i] = arr[j]; arr[j] = x; markDirty(); render(); }
  // Warning before anything is deleted; it only goes after "Da, șterge" (Escape / outside click = cancel)
  function askDelete(o, yes) {
    var prev = document.activeElement;
    function close() { box.remove(); document.removeEventListener('keydown', onKey); if (prev && prev.focus) prev.focus(); }
    function onKey(e) { if (e.key === 'Escape') close(); }
    var cancel = h('button', { class: 'btn', onclick: close }, 'Anulează');
    var box = h('div', { class: 'modal-back', onclick: function (e) { if (e.target === box) close(); } },
      h('div', { class: 'modal', role: 'alertdialog', 'aria-modal': 'true', 'aria-labelledby': 'del-t' },
        o.img ? h('img', { class: 'modal-img', src: small(o.img), alt: '' }) : null,
        h('h2', { id: 'del-t', text: '⚠ ' + o.title }),
        h('p', { text: o.text || 'Dispare imediat și de pe site. Nu se poate anula.' }),
        h('div', { class: 'modal-actions' }, cancel,
          h('button', { class: 'btn btn-danger-solid', onclick: function () { close(); yes(); } }, o.ok || 'Da, șterge'))));
    document.body.appendChild(box); document.addEventListener('keydown', onKey); cancel.focus();
  }
  function removeAt(arr, i, ask, after) {
    var go = function () { arr.splice(i, 1); if (after) after(); markDirty(); render(); };
    if (!ask) return go();
    askDelete(typeof ask === 'string' ? { title: ask } : ask, go);
  }
  function uid() { return Math.random().toString(16).slice(2, 14); }
  var small = function (src) { return /^\/media\//.test(src) ? src.replace(/\.jpg$/, '-s.jpg') : src; };

  function save() {
    clearTimeout(autoTimer);
    if (!S.dirty) return;
    if (S.saving) { S.again = true; return; }
    S.saving = true; S.again = false; updateStatus();
    var ver = S.ver;
    api('PUT', '/api/content?loaded=' + (S.loaded || 0), S.content).then(function (d) {
      S.saving = false;
      // Keep what is on screen (you may be typing); only take the slugs the server made for new pages
      ['events', 'posts'].forEach(function (k) {
        (S.content[k] || []).forEach(function (it, i) { var r = (d.content[k] || [])[i]; if (r && r.id === it.id && !it.slug) it.slug = r.slug; });
      });
      var live = Object.keys(justLive).filter(function (u) { return justLive[u] === 'saving'; });
      live.forEach(function (u) { justLive[u] = 'live'; });
      if (S.ver === ver) { S.dirty = false; dropDraft(); }
      S.savedAt = new Date();
      if (live.length) { render(); setTimeout(function () { live.forEach(function (u) { delete justLive[u]; }); render(); }, 4000); }
      updateStatus();
      if (S.dirty || S.again) save();
      loadStorage();
    }).catch(function (e) {
      S.saving = false;
      if (e.status === 401) { keepDraft(); return showLogin('Sesiunea a expirat. Intră din nou: modificările tale sunt păstrate și se salvează după.'); }
      S.error = e.message || 'eroare'; updateStatus();
      clearTimeout(autoTimer); autoTimer = setTimeout(save, 15000); // try again by itself
    });
  }
  window.addEventListener('beforeunload', function (e) { if (S.dirty) { e.preventDefault(); e.returnValue = ''; } });

  // ---------- field builders ----------
  function textField(label, obj, key, opts) {
    opts = opts || {};
    var input = opts.area ? h('textarea', { class: opts.tall ? 'tall' : '' }) : h('input', { type: opts.type || 'text' });
    if (opts.ph) input.placeholder = opts.ph;
    input.value = obj[key] == null ? '' : obj[key];
    input.addEventListener('input', function () { obj[key] = input.value; markDirty(); });
    return h('label', { class: 'f' }, h('span', null, label, opts.lang ? h('em', { text: opts.lang }) : null), input);
  }
  function bilingual(label, obj, key, opts) {
    obj[key] = obj[key] || { ro: '', en: '' };
    var o = Object.assign({}, opts || {});
    return h('div', { class: 'grid2' },
      textField(label, obj[key], 'ro', Object.assign({}, o, { lang: 'RO' })),
      textField(label, obj[key], 'en', Object.assign({}, o, { lang: 'EN' })));
  }
  // Paragraph lists are edited as one textarea, paragraphs separated by an empty line
  function paragraphs(label, obj, key) {
    obj[key] = obj[key] || { ro: [], en: [] };
    function one(lang) {
      var ta = h('textarea', { class: 'tall' });
      ta.value = (obj[key][lang] || []).join('\n\n');
      ta.addEventListener('input', function () {
        obj[key][lang] = ta.value.split(/\n\s*\n/).map(function (s) { return s.trim(); }).filter(Boolean);
        markDirty();
      });
      return h('label', { class: 'f' }, h('span', null, label, h('em', { text: lang.toUpperCase() })), ta);
    }
    return h('div', null, h('p', { class: 'hint', text: 'Lasă un rând liber între paragrafe.' }), h('div', { class: 'grid2' }, one('ro'), one('en')));
  }

  function imageGrid(list, opts) {
    opts = opts || {};
    var grid = h('div', { class: 'thumbs ' + (opts.shape || '') });
    list.forEach(function (src, i) {
      var d = dims[src], warn = null;
      if (d && opts.expect === 'landscape' && d.h > d.w) warn = 'vertical';
      if (d && opts.expect === 'portrait' && d.w > d.h) warn = 'orizontal';
      grid.appendChild(h('div', { class: 'thumb sortable' + (justLive[src] ? ' is-' + justLive[src] : '') },
        h('img', { src: small(src), alt: '', loading: 'lazy', draggable: 'false' }),
        justLive[src] ? h('span', { class: 'live-badge', text: justLive[src] === 'live' ? '✓ Live pe site' : 'Se salvează…' }) : null,
        h('span', { class: 'num', text: String(i + 1) }),
        warn ? h('span', { class: 'warn', title: 'Poza nu are orientarea potrivită', text: '⚠ ' + warn }) : null,
        opts.cover && opts.cover() === src ? h('span', { class: 'cover-badge', text: 'Copertă' }) : null,
        h('div', { class: 'tools' },
          h('button', { class: 'icon-btn', title: 'Mută stânga', 'aria-label': 'Mută stânga', onclick: function () { move(list, i, -1); } }, '←'),
          opts.cover ? h('button', { class: 'icon-btn', title: 'Setează copertă', 'aria-label': 'Setează copertă', onclick: function () { opts.setCover(src); markDirty(); render(); } }, '★') : null,
          h('button', { class: 'icon-btn', title: 'Șterge', 'aria-label': 'Șterge', onclick: function () { removeAt(list, i, opts.del ? opts.del(src) : { title: 'Ștergi poza?', img: src, text: 'Poza dispare imediat și de pe site. Nu se poate anula.' }); } }, '×'),
          h('button', { class: 'icon-btn', title: 'Mută dreapta', 'aria-label': 'Mută dreapta', onclick: function () { move(list, i, 1); } }, '→'))));
    });
    pendingTiles(list).forEach(function (t) { grid.appendChild(t); });
    grid.appendChild(h('button', { class: 'add-tile', onclick: function () {
      pickFiles(true, function (res) { res.forEach(function (r) { dims[r.url] = r; list.push(r.url); }); }, list);
    } }, opts.addText || '+ Adaugă poze'));
    if (opts.more) grid.appendChild(opts.more);
    sortable(grid, list);
    return [h('p', { class: 'hint drag', text: 'Trage o poză ca să-i schimbi locul. Totul se salvează singur și apare pe site.' }), grid];
  }

  // Tiles for photos still uploading (or failed), in the place they will appear
  function pendingTiles(target) {
    return pendingFor(target).map(function (it) {
      return h('div', { class: 'thumb pending ' + (it.state === 'err' ? 'is-err' : 'is-up') },
        h('img', { src: it.preview, alt: '' }),
        h('span', { class: 'live-badge', text: it.state === 'err' ? '✕ Nu s-a încărcat: ' + it.err : 'Se încarcă…' }),
        it.state === 'err' ? h('div', { class: 'tools' }, h('span'),
          h('button', { class: 'icon-btn', title: 'Ascunde', 'aria-label': 'Ascunde', onclick: function () {
            pending.set(target, pendingFor(target).filter(function (x) { return x !== it; })); URL.revokeObjectURL(it.preview); render();
          } }, '×'), h('span')) : null);
    });
  }

  // Drag and drop to reorder photos (mouse and touch). Long-press on phones so scrolling still works.
  function sortable(grid, list) {
    if (!window.Sortable) return;
    window.Sortable.create(grid, {
      draggable: '.sortable', filter: 'button', preventOnFilter: false, animation: 150,
      delay: 180, delayOnTouchOnly: true, touchStartThreshold: 6, fallbackTolerance: 3, ghostClass: 'drag-ghost', chosenClass: 'drag-chosen',
      onEnd: function (ev) {
        var a = ev.oldDraggableIndex, b = ev.newDraggableIndex;
        if (a == null || b == null || a === b) return;
        var x = list.splice(a, 1)[0]; list.splice(b, 0, x);
        markDirty(); render();
      },
    });
  }

  // ---------- tabs ----------
  function heroTab() {
    var c = S.content;
    var lines = c.hero.lines;
    var linesBox = h('div');
    function renderLines() {
      linesBox.innerHTML = '';
      lines.ro.forEach(function (l, i) {
        lines.en[i] = lines.en[i] || { title: '', sub: '' };
        linesBox.appendChild(h('div', { class: 'faq-row' },
          h('div', { class: 'grid2' },
            h('div', null, textField('Titlu', l, 'title', { lang: 'RO' }), textField('Subtitlu', l, 'sub', { lang: 'RO' })),
            h('div', null, textField('Titlu', lines.en[i], 'title', { lang: 'EN' }), textField('Subtitlu', lines.en[i], 'sub', { lang: 'EN' }))),
          h('div', { class: 'row-tools' },
            h('button', { class: 'btn btn-sm btn-danger', onclick: function () { if (lines.ro.length < 2) return toast('Păstrează măcar un text.'); lines.ro.splice(i, 1); lines.en.splice(i, 1); markDirty(); render(); } }, 'Șterge'))));
      });
    }
    renderLines();
    var secs = [5, 6, 7, 8, 10, 12, 15, 20];
    var cur = c.hero.interval || 5;
    if (secs.indexOf(cur) < 0) secs.push(cur), secs.sort(function (a, b) { return a - b; });
    var speedSel = h('select', { onchange: function () { c.hero.interval = +speedSel.value; markDirty(); } },
      secs.map(function (s) { return h('option', { value: s, selected: s === cur ? 'selected' : null, text: s + ' secunde' }); }));
    return [
      h('div', { class: 'panel' },
        h('div', { class: 'panel-head' }, h('h2', { text: 'Cât stă fiecare poză' })),
        h('p', { class: 'hint', text: 'Trecerea lină dintre poze se potrivește singură cu timpul ales.' }),
        speedSel),
      h('div', { class: 'panel' },
        h('div', { class: 'panel-head' }, h('h2', { text: 'Hero desktop (' + c.hero.desktop.length + ')' })),
        h('p', { class: 'hint', text: 'Poze orizontale (landscape). Apar pe laptop și calculator. Recomandat 20–30.' }),
        imageGrid(c.hero.desktop, { expect: 'landscape' })),
      h('div', { class: 'panel' },
        h('div', { class: 'panel-head' }, h('h2', { text: 'Hero mobil (' + c.hero.mobile.length + ')' })),
        h('p', { class: 'hint', text: 'Poze verticale (portrait). Apar pe telefon. Recomandat 20–30.' }),
        imageGrid(c.hero.mobile, { expect: 'portrait', shape: 'portrait' })),
      h('div', { class: 'panel' },
        h('div', { class: 'panel-head' }, h('h2', { text: 'Texte peste poze' }),
          h('button', { class: 'btn btn-sm', onclick: function () { lines.ro.push({ title: '', sub: '' }); lines.en.push({ title: '', sub: '' }); markDirty(); render(); } }, '+ Text nou')),
        h('p', { class: 'hint', text: 'Se rotesc împreună cu pozele. Cât timp există recenzii (tab Pagina → Recenzii clienți), pe prima pagină apar recenziile în locul acestor texte.' }),
        linesBox),
    ];
  }

  // One photo slot: click to replace
  function singleImage(label, hint, obj, key, shape) {
    var pend = pendingTiles(obj);
    var src = obj[key] || '';
    return h('div', { class: 'single' },
      h('div', { class: 'thumbs ' + (shape || '') },
        pend.length ? pend[pend.length - 1] : h('div', { class: 'thumb' + (justLive[src] ? ' is-' + justLive[src] : '') },
          h('img', { src: small(src), alt: '', loading: 'lazy' }),
          justLive[src] ? h('span', { class: 'live-badge', text: justLive[src] === 'live' ? '✓ Live pe site' : 'Se salvează…' }) : null,
          h('div', { class: 'tools' },
            h('button', { class: 'btn btn-sm', onclick: function () { pickFiles(false, function (res) { obj[key] = res[0].url; }, obj); } }, 'Schimbă')))),
      h('strong', { text: label }),
      hint ? h('small', { text: hint }) : null);
  }

  function pageTab() {
    var c = S.content;
    var tileNames = { home: 'Acasă', portfolio: 'Portofoliu', blog: 'Blog', faq: 'Întrebări', contact: 'Contact' };
    return [
      h('div', { class: 'panel' },
        h('div', { class: 'panel-head' }, h('h2', { text: 'Butoanele cu poze' })),
        h('p', { class: 'hint', text: 'Cele 5 butoane de sub hero.' }),
        h('div', { class: 'singles' }, c.tiles.map(function (t) { return singleImage(tileNames[t.key] || t.key, '', t, 'img', 'portrait'); }))),
      h('div', { class: 'panel' },
        h('div', { class: 'panel-head' }, h('h2', { text: 'Poze din pagină' })),
        h('div', { class: 'singles' },
          singleImage('Despre (lângă text)', 'verticală', c, 'portrait', 'portrait'),
          singleImage('Poza ta', 'pătrată, apare și la Contact', c, 'profile', 'square'),
          singleImage('Banner jos', 'orizontală', c, 'cta_img'))),
      h('div', { class: 'panel' },
        h('div', { class: 'panel-head' }, h('h2', { text: 'Bandă Instagram (' + c.instagram_imgs.length + ')' })),
        h('p', { class: 'hint', text: 'Pozele mici de jos, cu link spre Instagram. Ideal 6.' }),
        imageGrid(c.instagram_imgs, { shape: 'square' })),
      reviewsPanel(c),
    ];
  }

  // Client reviews: one row = same review in RO + EN, optional round photo
  function reviewsPanel(c) {
    var t = c.testimonials = c.testimonials || { ro: [], en: [] };
    t.ro = t.ro || []; t.en = t.en || [];
    var n = Math.max(t.ro.length, t.en.length);
    var rows = [];
    for (var i = 0; i < n; i++) (function (i) {
      var ro = t.ro[i] = t.ro[i] || { img: '', quote: '', who: '' };
      var en = t.en[i] = t.en[i] || { img: ro.img, quote: '', who: '' };
      rows.push(h('div', { class: 'faq-row' },
        h('div', { class: 'grid2' },
          h('div', null, textField('Recenzie', ro, 'quote', { lang: 'RO', area: true }), textField('Nume · eveniment', ro, 'who', { lang: 'RO' })),
          h('div', null, textField('Recenzie', en, 'quote', { lang: 'EN', area: true }), textField('Nume · eveniment', en, 'who', { lang: 'EN' }))),
        h('div', { class: 'row-tools' },
          ro.img ? h('img', { src: small(ro.img), alt: '', style: 'width:48px;height:48px;border-radius:50%;object-fit:cover' }) : null,
          h('button', { class: 'btn btn-sm', onclick: function () { pickFiles(false, function (res) { ro.img = en.img = res[0].url; }, ro); } }, ro.img ? 'Schimbă poza' : '+ Poză (opțional)'),
          ro.img ? h('button', { class: 'btn btn-sm', onclick: function () { askDelete({ title: 'Scoți poza din recenzie?', img: ro.img, text: 'Poza dispare imediat și de pe site. Recenzia rămâne.', ok: 'Da, scoate poza' }, function () { ro.img = en.img = ''; markDirty(); render(); }); } }, 'Fără poză') : null,
          h('button', { class: 'btn btn-sm', onclick: function () { move(t.ro, i, -1); move(t.en, i, -1); } }, '↑'),
          h('button', { class: 'btn btn-sm btn-danger', onclick: function () { askDelete({ title: 'Ștergi recenzia?' }, function () { t.ro.splice(i, 1); t.en.splice(i, 1); markDirty(); render(); }); } }, 'Șterge'))));
    })(i);
    return h('div', { class: 'panel' },
      h('div', { class: 'panel-head' }, h('h2', { text: 'Recenzii clienți (' + n + ')' }),
        h('button', { class: 'btn btn-sm', onclick: function () { t.ro.push({ img: '', quote: '', who: '' }); t.en.push({ img: '', quote: '', who: '' }); markDirty(); render(); } }, '+ Recenzie nouă')),
      h('p', { class: 'hint', text: 'Doar recenzii reale, cu acordul clientului. Apar peste pozele din hero și în secțiunea de recenzii de pe prima pagină. Fără recenzii, hero-ul arată textele din tab-ul Hero.' }),
      rows);
  }

  function eventsTab() {
    var c = S.content, cats = c.categories.ro;
    if (S.edit != null && c.events[S.edit]) {
      var ev = c.events[S.edit];
      var catSel = h('select', { onchange: function () { ev.cat = catSel.value; markDirty(); } },
        Object.keys(cats).map(function (k) { return h('option', { value: k, selected: ev.cat === k }, cats[k]); }));
      return [
        h('button', { class: 'btn back', onclick: function () { S.edit = null; render(); } }, '← Toate evenimentele'),
        h('div', { class: 'panel' },
          h('div', { class: 'panel-head' }, h('h2', { text: ev.title.ro || 'Eveniment nou' }),
            ev.slug ? h('a', { class: 'btn btn-sm', href: '/portofoliu/' + ev.slug + '/', target: '_blank' }, 'Vezi pe site') : null),
          bilingual('Titlu', ev, 'title'),
          h('div', { class: 'grid2' },
            h('label', { class: 'f' }, h('span', { text: 'Categorie' }), catSel),
            textField('Nume (miri sau copil)', ev, 'names', { ph: 'ex. Felicia & Călin' })),
          h('div', { class: 'grid2' },
            textField('Oraș', ev, 'city', { ph: 'ex. Brașov' }),
            textField('Locație (sala, locul)', ev, 'venue', { ph: 'ex. Conacul Albert' })),
          seoPreview(ev),
          bilingual('Data (ex. Septembrie 2026)', ev, 'date'),
          bilingual('Descriere scurtă', ev, 'intro', { area: true })),
        videoPanel(ev),
        blogRequestPanel(ev),
        h('div', { class: 'panel' },
          h('div', { class: 'panel-head' }, h('h2', { text: 'Poze (' + ev.photos.length + ')' })),
          h('p', { class: 'hint', text: 'Apasă ★ ca să alegi coperta din portofoliu.' }),
          imageGrid(ev.photos, { shape: 'square', cover: function () { return ev.cover || ev.photos[0]; }, setCover: function (s) { ev.cover = s; } })),
        h('button', { class: 'btn btn-danger', onclick: function () { removeAt(c.events, S.edit, { title: 'Ștergi tot evenimentul „' + (ev.title.ro || '') + '”?', img: ev.cover || ev.photos[0], text: 'Se șterg pagina evenimentului și toate cele ' + ev.photos.length + ' poze ale lui, imediat și de pe site. Nu se poate anula.', ok: 'Da, șterge evenimentul' }, function () { S.edit = null; }); } }, 'Șterge evenimentul'),
      ];
    }
    return h('div', { class: 'panel' },
      h('div', { class: 'panel-head' }, h('h2', { text: 'Evenimente (' + c.events.length + ')' }),
        h('button', { class: 'btn btn-primary btn-sm', onclick: function () {
          c.events.unshift({ id: uid(), slug: '', cat: Object.keys(cats)[0], venue: '', names: '', city: '', cover: '', photos: [], title: { ro: '', en: '' }, date: { ro: '', en: '' }, intro: { ro: '', en: '' }, video: '', blog: { on: false, note: '' } });
          S.edit = 0; markDirty(); render();
        } }, '+ Eveniment nou')),
      h('p', { class: 'hint', text: 'Fiecare eveniment are pagina lui. Ordinea de aici e ordinea de pe site.' }),
      h('div', { class: 'items' }, c.events.map(function (ev, i) {
        return h('div', { class: 'item' },
          h('img', { src: small(ev.cover || ev.photos[0] || '/assets/img/favicon.svg'), alt: '' }),
          h('div', { class: 'meta' }, h('strong', { text: ev.title.ro || '(fără titlu)' }), h('small', { text: (cats[ev.cat] || '') + ' · ' + ev.photos.length + ' poze' })),
          h('div', { class: 'acts' },
            h('button', { class: 'btn btn-sm', 'aria-label': 'Mută sus', onclick: function () { move(c.events, i, -1); } }, '↑'),
            h('button', { class: 'btn btn-sm', 'aria-label': 'Mută jos', onclick: function () { move(c.events, i, 1); } }, '↓'),
            h('button', { class: 'btn btn-sm', onclick: function () { S.edit = i; render(); window.scrollTo(0, 0); } }, 'Editează')));
      })));
  }

  // Big header photo of an inner page (Dan, 2026-12-18). One photo for computers, one for
  // phones. Not chosen = the site uses hero photo no. n+1, as before. Same n as render.js.
  var PAGE_HEROES = {
    events: { key: 'portfolio', n: 1, name: 'Portofoliu', url: '/portofoliu/' },
    blog: { key: 'blog', n: 2, name: 'Blog', url: '/blog/' },
    faq: { key: 'faq', n: 3, name: 'Întrebări', url: '/intrebari-frecvente/' },
    contact: { key: 'contact', n: 4, name: 'Contact', url: '/contact/' },
  };
  var heroSlotKeys = {};
  function pageHeroPanel(pg) {
    var c = S.content, n = pg.n, no = n + 1;
    c.page_hero = c.page_hero || {};
    var ph = c.page_hero[pg.key] = c.page_hero[pg.key] || { desktop: '', mobile: '' };
    var keys = heroSlotKeys[pg.key] = heroSlotKeys[pg.key] || { desktop: {}, mobile: {} };
    function slot(kind, label, hint) {
      var list = (c.hero && c.hero[kind]) || [];
      var fallback = list.length ? list[n % list.length] : (kind === 'mobile' && c.hero.desktop.length ? c.hero.desktop[n % c.hero.desktop.length] : '');
      if (kind === 'mobile' && !ph.mobile && ph.desktop) fallback = ph.desktop;
      var src = ph[kind] || fallback, own = !!ph[kind];
      var pend = pendingTiles(keys[kind]);
      var tile = pend.length ? pend[pend.length - 1] : h('div', { class: 'thumb' + (justLive[src] ? ' is-' + justLive[src] : '') },
        src ? h('img', { src: small(src), alt: '', loading: 'lazy' }) : null,
        justLive[src] ? h('span', { class: 'live-badge', text: justLive[src] === 'live' ? '✓ Live pe site' : 'Se salvează…' }) : null);
      return h('div', { class: 'single hero-slot' },
        h('div', { class: 'thumbs ' + (kind === 'mobile' ? 'portrait' : '') }, tile),
        h('strong', { text: label }),
        h('small', { text: own ? 'Poza aleasă de tine.' : hint }),
        h('div', { class: 'slot-acts' },
          h('button', { class: 'btn btn-sm', onclick: function () { pickFiles(false, function (r) { if (r[0]) { dims[r[0].url] = r[0]; ph[kind] = r[0].url; } }, keys[kind]); } }, 'Încarcă poză'),
          h('button', { class: 'btn btn-sm', onclick: function () { albumPicker(null, function (s2) { ph[kind] = s2; justLive[s2] = 'saving'; }); } }, 'Din albume'),
          own ? h('button', { class: 'btn btn-sm btn-danger', onclick: function () {
            askDelete({ title: 'Revii la poza din Hero?', img: ph[kind], text: 'Pe pagina ' + pg.name + ' apare iar poza nr. ' + no + ' din Hero. Poza ta rămâne în album, dacă e acolo.', ok: 'Da, revino' }, function () { ph[kind] = ''; markDirty(); render(); saveNow(); });
          } }, 'Revino la Hero') : null));
    }
    return h('div', { class: 'panel' },
      h('div', { class: 'panel-head' }, h('h2', { text: 'Poza mare de sus a paginii ' + pg.name }),
        h('a', { class: 'btn btn-sm', href: pg.url, target: '_blank' }, 'Vezi pe site')),
      h('p', { class: 'hint', text: 'Încarcă o poză nouă sau alege una din albume. Se schimbă imediat pe site.' }),
      h('div', { class: 'singles hero-slots' },
        slot('desktop', 'Pe calculator', 'Acum: poza nr. ' + no + ' din Hero desktop. Recomandat: poză orizontală.'),
        slot('mobile', 'Pe telefon', ph.desktop ? 'Acum: aceeași poză ca pe calculator. Recomandat: poză verticală.' : 'Acum: poza nr. ' + no + ' din Hero mobil. Recomandat: poză verticală.')));
  }

  function blogTab() {
    var c = S.content;
    if (S.edit != null && c.posts[S.edit]) {
      var p = c.posts[S.edit];
      var coverBox = h('div', { class: 'thumbs' },
        p.cover ? h('div', { class: 'thumb' }, h('img', { src: small(p.cover), alt: '' })) : null,
        h('button', { class: 'add-tile', onclick: function () { pickFiles(false, function (r) { if (r[0]) p.cover = r[0].url; }, p); } }, p.cover ? 'Schimbă coperta' : '+ Adaugă copertă'));
      return [
        h('button', { class: 'btn back', onclick: function () { S.edit = null; render(); } }, '← Toate articolele'),
        h('div', { class: 'panel' },
          h('div', { class: 'panel-head' }, h('h2', { text: p.title.ro || 'Articol nou' }),
            p.slug ? h('a', { class: 'btn btn-sm', href: '/blog/' + p.slug + '/', target: '_blank' }, 'Vezi pe site') : null),
          bilingual('Titlu', p, 'title'),
          textField('Data publicării', p, 'date', { type: 'date' }),
          bilingual('Rezumat (apare în listă)', p, 'excerpt', { area: true }),
          paragraphs('Conținut', p, 'body')),
        h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, h('h2', { text: 'Copertă' })), coverBox),
        postPhotosPanel(p),
        h('button', { class: 'btn btn-danger', onclick: function () { removeAt(c.posts, S.edit, { title: 'Ștergi articolul?', img: p.cover }, function () { S.edit = null; }); } }, 'Șterge articolul'),
      ];
    }
    return [blogPromptPanel(c), h('div', { class: 'panel' },
      h('div', { class: 'panel-head' }, h('h2', { text: 'Articole (' + c.posts.length + ')' }),
        h('button', { class: 'btn btn-primary btn-sm', onclick: function () {
          c.posts.unshift({ id: uid(), slug: '', cover: '', date: new Date().toISOString().slice(0, 10), title: { ro: '', en: '' }, excerpt: { ro: '', en: '' }, body: { ro: [], en: [] }, photos: [], photoAlt: {} });
          S.edit = 0; markDirty(); render();
        } }, '+ Articol nou')),
      h('div', { class: 'items' }, c.posts.map(function (p, i) {
        return h('div', { class: 'item' },
          h('img', { src: small(p.cover || '/assets/img/favicon.svg'), alt: '' }),
          h('div', { class: 'meta' }, h('strong', { text: p.title.ro || '(fără titlu)' }), h('small', { text: p.date + (p.auto ? ' · scris de Claude' : '') })),
          h('div', { class: 'acts' }, h('button', { class: 'btn btn-sm', onclick: function () { S.edit = i; render(); window.scrollTo(0, 0); } }, 'Editează')));
      }))) ];
  }

  // ---------- blog posts written by Claude from an event (Dan, 2026-12-19) ----------
  // Tick on an event = Claude writes a blog post from it in the next daily run (08:47),
  // following the instructions from the Blog tab. Note = direction and subject (optional).
  function blogRequestPanel(ev) {
    var b = ev.blog = ev.blog || { on: false, note: '' };
    var done = b.done, post = done && (S.content.posts || []).filter(function (p) { return p.id === done.postId; })[0];
    var box = h('input', { type: 'checkbox', class: 'blog-check' });
    box.checked = !!b.on;
    box.addEventListener('change', function () { b.on = box.checked; markDirty(); saveNow(); render(); });
    var note = h('textarea', { class: 'blog-note', rows: 4, placeholder: 'Ex.: ' + (S.sampleNote || '') });
    note.value = b.note || '';
    note.addEventListener('input', function () { b.note = note.value; markDirty(); });
    var sample = b.note ? null : h('button', { type: 'button', class: 'btn btn-sm', onclick: function () { b.note = S.sampleNote; note.value = b.note; markDirty(); } }, 'Pune exemplul');
    return h('div', { class: 'panel blog-req' + (b.on ? ' is-on' : '') },
      h('div', { class: 'panel-head' }, h('h2', { text: 'Articol de blog din acest eveniment' })),
      h('label', { class: 'check-row' }, box, h('span', null, h('strong', { text: 'Da, Claude să scrie un articol de blog din acest eveniment' }),
        h('small', { text: b.on ? '✓ În așteptare. Claude îl scrie în fiecare dimineață la 08:47 și îl publică singur pe blog.' : 'Bifează și articolul apare pe blog a doua zi dimineață (la 08:47).' }))),
      h('label', { class: 'f' }, h('span', null, 'Direcția și subiectul articolului', h('em', { text: 'opțional' })), note),
      h('p', { class: 'hint' }, 'Scrie pe scurt ce vrei: subiectul, ce să sublinieze, cui se adresează. Gol = Claude alege singur un subiect potrivit. ', sample),
      done ? h('p', { class: 'hint ok' }, '✓ Articol scris de Claude pe ' + new Date(done.at).toLocaleDateString('ro-RO') + ': ',
        h('a', { href: '/blog/' + ((post && post.slug) || done.slug) + '/', target: '_blank' }, (post && post.title.ro) || 'vezi articolul'),
        '. Bifează din nou pentru încă un articol.') : null);
  }
  function blogPromptPanel(c) {
    if (typeof c.blog_prompt !== 'string') c.blog_prompt = '';
    var ta = h('textarea', { class: 'tall blog-prompt' });
    ta.value = c.blog_prompt || S.blogDefault;
    ta.addEventListener('input', function () { c.blog_prompt = ta.value; markDirty(); });
    var own = c.blog_prompt && c.blog_prompt.trim() !== String(S.blogDefault).trim();
    var det = h('details', { class: 'panel blog-prompt-panel', open: S.promptOpen ? true : null });
    det.addEventListener('toggle', function () { S.promptOpen = det.open; });
    return add(det, [
      h('summary', null, h('h2', { text: 'Instrucțiuni pentru Claude (articole din evenimente)' })),
      h('p', { class: 'hint', text: 'Claude citește acest text înainte de fiecare articol scris dintr-un eveniment bifat în Portofoliu. Schimbă ce vrei: tonul, lungimea, ce să evite, câte poze. Scrie simplu, ca și cum i-ai explica unui coleg. Textul de mai jos este un exemplu bun de pornire.' }),
      ta,
      h('div', { class: 'row-tools' },
        own ? h('button', { class: 'btn btn-sm', onclick: function () {
          askDelete({ title: 'Revii la textul inițial?', text: 'Textul tău se înlocuiește cu exemplul inițial.', ok: 'Da, revino' }, function () { c.blog_prompt = ''; markDirty(); render(); });
        } }, 'Revino la textul inițial') : h('small', { class: 'hint', text: 'Acum: textul inițial.' }))]), det;
  }

  // Photos inside a blog post: picked from the albums or uploaded. The site spreads them
  // between the paragraphs, in this order (Dan, 2026-12-18).
  function postPhotosPanel(p) {
    if (!Array.isArray(p.photos)) p.photos = [];
    var pickBtn = h('button', { class: 'add-tile pick-tile-btn', onclick: function () { albumPicker(p); } }, '+ Alege din albume');
    return h('div', { class: 'panel' },
      h('div', { class: 'panel-head' }, h('h2', { text: 'Poze în articol (' + p.photos.length + ')' })),
      h('p', { class: 'hint', text: p.photos.length ? 'Pozele apar printre paragrafe, în ordinea de aici.' : 'Articolul nu are încă poze. Alege 5–6 poze din albume: apar printre paragrafe.' }),
      imageGrid(p.photos, { addText: '+ Încarcă poze noi', more: pickBtn,
        del: function (src) { return { title: 'Scoți poza din articol?', img: src, text: 'Poza dispare din articol. În album rămâne.', ok: 'Da, scoate-o' }; } }));
  }
  // one(src): pick a single photo (page header) instead of adding many to a post
  function albumPicker(p, one) {
    var evs = (S.content.events || []).filter(function (ev) { return ev.photos && ev.photos.length; });
    if (!evs.length) return;
    var sel = [], cur = 0, prev = document.activeElement;
    var grid = h('div', { class: 'pick-grid' });
    var addBtn = h('button', { class: 'btn btn-primary', disabled: true, onclick: function () {
      sel.forEach(function (s) { if (p.photos.indexOf(s) < 0) p.photos.push(s); });
      close(); markDirty(); render();
    } }, 'Adaugă');
    var select = h('select', { 'aria-label': 'Album' });
    evs.forEach(function (ev, i) { select.appendChild(h('option', { value: String(i), text: (ev.title.ro || 'Album') + ' · ' + ev.photos.length + ' poze' })); });
    select.addEventListener('change', function () { cur = +select.value; fill(); grid.scrollTop = 0; });
    function count() { addBtn.disabled = !sel.length; addBtn.textContent = sel.length ? 'Adaugă ' + sel.length + (sel.length === 1 ? ' poză' : ' poze') : 'Adaugă'; }
    function fill() {
      grid.textContent = '';
      evs[cur].photos.forEach(function (src) {
        var inPost = !one && p.photos.indexOf(src) >= 0;
        var b = h('button', { class: 'pick' + (inPost ? ' is-in' : '') + (sel.indexOf(src) >= 0 ? ' is-on' : ''), type: 'button', 'aria-pressed': String(sel.indexOf(src) >= 0), disabled: inPost },
          h('img', { src: small(src), alt: '', loading: 'lazy', draggable: 'false' }),
          h('span', { class: 'pick-mark', text: inPost ? 'În articol' : '✓' }));
        b.addEventListener('click', function () {
          if (one) { close(); one(src); markDirty(); render(); saveNow(); return; }
          var j = sel.indexOf(src);
          if (j >= 0) sel.splice(j, 1); else sel.push(src);
          b.classList.toggle('is-on', j < 0); b.setAttribute('aria-pressed', String(j < 0)); count();
        });
        grid.appendChild(b);
      });
    }
    function close() { box.remove(); document.removeEventListener('keydown', onKey); document.documentElement.classList.remove('no-scroll'); if (prev && prev.focus) prev.focus(); }
    function onKey(e) { if (e.key === 'Escape') close(); }
    var box = h('div', { class: 'modal-back', onclick: function (e) { if (e.target === box) close(); } },
      h('div', { class: 'modal picker', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'pick-t' },
        h('div', { class: 'picker-head' }, h('h2', { id: 'pick-t', text: one ? 'Alege o poză din albume' : 'Alege poze din albume' }),
          h('label', { class: 'f' }, h('span', null, 'Album'), select),
          h('p', { class: 'hint', text: one ? 'Atinge poza pe care o vrei.' : 'Atinge pozele pe care le vrei. Poți alege din mai multe albume.' })),
        grid,
        h('div', { class: 'modal-actions' }, h('button', { class: 'btn', onclick: close }, 'Anulează'), one ? null : addBtn)));
    fill(); count();
    document.body.appendChild(box); document.documentElement.classList.add('no-scroll'); document.addEventListener('keydown', onKey); select.focus();
  }

  function faqTab() {
    var c = S.content;
    return h('div', { class: 'panel' },
      h('div', { class: 'panel-head' }, h('h2', { text: 'Întrebări frecvente (' + c.faq.length + ')' }),
        h('button', { class: 'btn btn-primary btn-sm', onclick: function () { c.faq.push({ q: { ro: '', en: '' }, a: { ro: '', en: '' } }); markDirty(); render(); } }, '+ Întrebare nouă')),
      c.faq.map(function (f, i) {
        return h('div', { class: 'faq-row' },
          bilingual('Întrebare', f, 'q'),
          bilingual('Răspuns', f, 'a', { area: true }),
          h('div', { class: 'row-tools' },
            h('button', { class: 'btn btn-sm', 'aria-label': 'Mută sus', onclick: function () { move(c.faq, i, -1); } }, '↑'),
            h('button', { class: 'btn btn-sm', 'aria-label': 'Mută jos', onclick: function () { move(c.faq, i, 1); } }, '↓'),
            h('button', { class: 'btn btn-sm btn-danger', onclick: function () { removeAt(c.faq, i, 'Ștergi întrebarea?'); } }, 'Șterge')));
      }));
  }

  function contactTab() {
    var k = S.content.contact;
    k.notes = k.notes || { ro: [], en: [] };
    return [
      h('div', { class: 'panel' },
        h('div', { class: 'panel-head' }, h('h2', { text: 'Date de contact' })),
        h('div', { class: 'grid2' },
          textField('Telefon / WhatsApp', k, 'phone'),
          textField('Email', k, 'email', { type: 'email' })),
        h('div', { class: 'grid2' },
          textField('Link Facebook', k, 'facebook', { type: 'url' }),
          textField('Link Messenger', k, 'messenger', { type: 'url' })),
        h('div', { class: 'grid2' },
          textField('Link Instagram', k, 'instagram', { type: 'url' }),
          textField('Nume Instagram (ex. @dancapitandeplai.ro)', k, 'instagram_handle')),
        bilingual('Zonă', k, 'area'),
        bilingual('Text sub titlu', k, 'intro', { area: true })),
      h('div', { class: 'panel' },
        h('div', { class: 'panel-head' }, h('h2', { text: 'Bine de știut' })),
        paragraphs('Puncte', k, 'notes')),
    ];
  }

  // ---------- event video (YouTube / Vimeo link) ----------
  function videoInfo(link) {
    var s = String(link || '').trim();
    var m = s.match(/^https?:\/\/(?:www\.|m\.)?(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([\w-]{11})/i);
    if (m) return { kind: 'YouTube', thumb: 'https://i.ytimg.com/vi/' + m[1] + '/hqdefault.jpg' };
    if (/^https?:\/\/(?:www\.|player\.)?vimeo\.com\/(?:video\/)?\d{6,12}/i.test(s)) return { kind: 'Vimeo' };
    return null;
  }
  function videoPanel(ev) {
    ev.video = ev.video || '';
    var input = h('input', { type: 'url', placeholder: 'https://youtu.be/... sau https://vimeo.com/...' });
    input.value = ev.video;
    var status = h('div', { class: 'video-status' });
    function show() {
      var v = videoInfo(input.value);
      status.innerHTML = '';
      if (!input.value.trim()) add(status, h('p', { class: 'hint', text: 'Fără film. Lipește un link ca să apară deasupra pozelor.' }));
      else if (!v) add(status, h('p', { class: 'hint bad', text: 'Linkul nu e de YouTube sau Vimeo. Nu se salvează.' }));
      else add(status, [h('p', { class: 'hint ok' }, '✓ Film ' + v.kind + ' găsit.'), v.thumb ? h('img', { class: 'video-thumb', src: v.thumb, alt: '' }) : null]);
    }
    input.addEventListener('input', function () { ev.video = input.value.trim(); markDirty(); show(); });
    show();
    return h('div', { class: 'panel' },
      h('div', { class: 'panel-head' }, h('h2', { text: 'Film' }),
        ev.video ? h('button', { class: 'btn btn-sm btn-danger', onclick: function () { ev.video = ''; markDirty(); render(); } }, 'Scoate filmul') : null),
      h('p', { class: 'hint', text: 'Urcă filmul pe YouTube (poate fi „Nelistat”) sau Vimeo, apoi lipește aici linkul. Nu ocupă spațiu pe site.' }),
      h('label', { class: 'f' }, h('span', { text: 'Link film' }), input),
      status);
  }

  // ---------- storage meter ----------
  var ST = { data: null, loading: false, error: '' };
  function mb(b) {
    if (b >= 1e9) return (b / 1e9).toFixed(2).replace('.', ',') + ' GB';
    if (b >= 1e7) return Math.round(b / 1e6) + ' MB';
    if (b >= 1e6) return (b / 1e6).toFixed(1).replace('.', ',') + ' MB';
    return Math.round(b / 1e3) + ' KB';
  }
  function loadStorage(fresh) {
    if (ST.loading) return;
    ST.loading = true; ST.error = '';
    api('GET', '/api/storage' + (fresh ? '?fresh=1' : '')).then(function (d) { ST.data = d; })
      .catch(function (e) { ST.error = e.message; })
      .finally(function () { ST.loading = false; render(); });
  }
  function meter(used, limit) {
    var pct = Math.min(100, used / limit * 100);
    var level = pct >= 90 ? ' bad' : pct >= 70 ? ' warn' : '';
    return h('div', { class: 'meter' + level, role: 'meter', 'aria-valuemin': '0', 'aria-valuemax': String(limit), 'aria-valuenow': String(used) },
      h('span', { style: 'width:' + Math.max(pct, 0.5).toFixed(1) + '%' }));
  }
  function storageChip() {
    var d = ST.data;
    var label = d ? 'Spațiu: ' + mb(d.bytes) + ' / 1 GB' : 'Spațiu…';
    return h('button', { class: 'btn btn-sm chip', title: 'Cât spațiu mai e pentru poze', onclick: function () { S.tab = 'storage'; S.edit = null; render(); window.scrollTo(0, 0); } },
      d ? h('i', { class: 'dot' + (d.bytes / d.limit >= 0.9 ? ' bad' : d.bytes / d.limit >= 0.7 ? ' warn' : '') }) : null, label);
  }
  function storageTab() {
    var d = ST.data;
    var refresh = h('button', { class: 'btn btn-sm', disabled: ST.loading, onclick: function () { loadStorage(true); render(); } }, ST.loading ? 'Se numără…' : 'Reîmprospătează');
    if (!d) return h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, h('h2', { text: 'Spațiu de stocare' }), refresh),
      h('p', { class: 'hint', text: ST.error ? 'Nu am putut citi spațiul: ' + ST.error : 'Se încarcă…' }));
    var left = Math.max(0, d.limit - d.bytes);
    var perPhoto = d.perPhoto || 500000;
    var fit = Math.floor(left / perPhoto);
    var when = new Date(d.at).toLocaleString('ro-RO', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
    var out = [
      h('div', { class: 'panel' },
        h('div', { class: 'panel-head' }, h('h2', { text: 'Spațiu de stocare' }), refresh),
        h('p', { class: 'big' }, h('strong', { text: mb(d.bytes) }), ' folosiți din 1 GB'),
        meter(d.bytes, d.limit),
        h('div', { class: 'stats' },
          h('div', null, h('strong', { text: mb(left) }), h('small', { text: 'liberi' })),
          h('div', null, h('strong', { text: String(d.photos) }), h('small', { text: 'poze încărcate' })),
          h('div', null, h('strong', { text: '~' + fit.toLocaleString('ro-RO') }), h('small', { text: 'poze mai încap (' + mb(perPhoto) + ' / poză)' }))),
        h('p', { class: 'hint', text: 'Numărat la ' + when + '. Se actualizează singur după fiecare Salvează.' + (d.pending ? ' Încă ' + d.pending + ' poze vechi de măsurat: apasă Reîmprospătează.' : '') })),
    ];
    var o = d.ops;
    out.push(h('div', { class: 'panel' },
      h('div', { class: 'panel-head' }, h('h2', { text: 'Câte poze pe zi' })),
      o ? [h('p', { class: 'big' }, h('strong', { text: String(o.used) }), ' din ' + o.limit + ' operații folosite azi'),
           meter(o.used, o.limit),
           h('p', { class: 'hint', text: 'Fiecare poză costă 2 operații, deci azi mai poți urca ~' + Math.max(0, Math.floor((o.limit - o.used) / 2)) + ' poze. Limita se resetează în fiecare zi la 02:00 (ora României, 03:00 vara).' })]
        : h('p', { class: 'hint', text: 'Regula: maxim ~400 de poze pe zi. Limita gratuită e de 1.000 operații pe zi, fiecare poză costă 2, iar restul rămâne pentru salvări. Limita se resetează în fiecare noapte la 02:00 (03:00 vara).' })));
    out.push(h('div', { class: 'panel' },
      h('div', { class: 'panel-head' }, h('h2', { text: 'Filme' })),
      h('p', { class: 'hint', text: 'Filmele nu intră aici: spațiul acesta primește maxim 25 MB pe fișier și ar umple 1 GB din câteva clipuri. Filmele se pun pe YouTube sau Vimeo și se leagă pe site.' })));
    return out;
  }

  // ---------- visitor stats (own counter, D1) ----------
  var AN = { days: 7, data: {}, loading: false, error: '' };
  function loadAnalytics(fresh) {
    if (AN.loading) return;
    var days = AN.days;
    AN.loading = true; AN.error = '';
    api('GET', '/api/analytics?days=' + days + (fresh ? '&fresh=1' : '')).then(function (d) { AN.data[days] = d; })
      .catch(function (e) { AN.error = e.message; })
      .finally(function () { AN.loading = false; if (S.tab === 'stats') render(); });
  }
  // Google Analytics 4 + Search Console (read-only service account, server side)
  var GO = { data: {}, loading: false, error: '' };
  function loadGoogle(fresh) {
    if (GO.loading) return;
    var days = AN.days;
    GO.loading = true; GO.error = '';
    api('GET', '/api/google?days=' + days + (fresh ? '&fresh=1' : '')).then(function (d) { GO.data[days] = d; })
      .catch(function (e) { GO.error = e.message; })
      .finally(function () { GO.loading = false; if (S.tab === 'stats') render(); });
  }
  var nf = function (n) { return Number(n || 0).toLocaleString('ro-RO'); };
  function shortDate(k, withMonth) {
    var d = new Date(k + 'T12:00:00Z');
    return d.toLocaleDateString('ro-RO', withMonth === false ? { day: 'numeric' } : { day: 'numeric', month: 'short' });
  }
  var regionNames = null;
  try { regionNames = new Intl.DisplayNames(['ro'], { type: 'region' }); } catch (e) {}
  function countryLabel(code) {
    if (!code) return 'Necunoscut';
    try { return (regionNames && regionNames.of(code)) || code; } catch (e) { return code; }
  }
  var DEVICES = { desktop: 'Calculator', mobile: 'Telefon', tablet: 'Tabletă' };
  // Turn a page address into something Dan recognises (event / post title)
  function pageLabel(path) {
    var c = S.content || {}, en = /^\/en(\/|$)/.test(path), lang = en ? 'en' : 'ro';
    var fixed = { '/': 'Prima pagină', '/portofoliu/': 'Portofoliu', '/blog/': 'Blog', '/intrebari-frecvente/': 'Întrebări frecvente', '/contact/': 'Contact',
      '/en/': 'Prima pagină', '/en/portfolio/': 'Portofoliu', '/en/blog/': 'Blog', '/en/faq/': 'Întrebări frecvente', '/en/contact/': 'Contact' };
    var name = fixed[path];
    if (!name) {
      var slug = (path.match(/\/([^\/]+)\/?$/) || [])[1];
      var hit = slug && ((c.events || []).filter(function (x) { return x.slug === slug; })[0] || (c.posts || []).filter(function (x) { return x.slug === slug; })[0]);
      name = hit ? (hit.title[lang] || hit.title.ro) : path;
    }
    return en ? name + ' · EN' : name;
  }
  function change(cur, prev) {
    if (!prev) return cur ? 'nou față de perioada dinainte' : '';
    var pct = Math.round((cur - prev) / prev * 100);
    return (pct > 0 ? '+' : '') + pct + '% față de cele ' + AN.days + ' zile dinainte';
  }
  function dailyChart(rows) {
    // Drawn at the real on-screen width so text and bars keep their size (redrawn on resize)
    var W = Math.max(260, Math.min(1200, document.documentElement.clientWidth) - 32 - 42), H = 190, top = 18, bottom = 26, n = rows.length;
    var top1 = function (r) { return Math.max(r.visits, r.uniques || 0); };
    var max = Math.max(1, Math.max.apply(null, rows.map(top1)));
    var step = Math.pow(10, Math.floor(Math.log10(max))), nice = Math.ceil(max / step) * step;
    var colW = W / n, bw = Math.max(2, colW - (n > 15 ? 3 : 8));
    var NS = 'http://www.w3.org/2000/svg';
    function s(tag, attrs, text) {
      var el = document.createElementNS(NS, tag);
      Object.keys(attrs).forEach(function (k) { el.setAttribute(k, attrs[k]); });
      if (text != null) el.textContent = text;
      return el;
    }
    var svg = s('svg', { viewBox: '0 0 ' + W + ' ' + H, class: 'chart', width: W, height: H, role: 'img', 'aria-label': 'Vizite pe zi' });
    var y = function (v) { return top + (H - top - bottom) * (1 - v / nice); };
    svg.appendChild(s('line', { x1: 0, x2: W, y1: y(nice), y2: y(nice), class: 'grid' }));
    svg.appendChild(s('text', { x: 0, y: y(nice) - 4, class: 'axis' }, nf(nice)));
    svg.appendChild(s('line', { x1: 0, x2: W, y1: y(0), y2: y(0), class: 'base' }));
    var tip = h('div', { class: 'chart-tip', hidden: true });
    rows.forEach(function (r, i) {
      var x = i * colW + (colW - bw) / 2;
      var g = s('g', { class: 'col' });
      g.appendChild(s('rect', { x: i * colW, y: top, width: colW, height: H - top - bottom, class: 'hit' }));
      // bar with rounded top, square on the baseline: all visits (light), unique visitors in front (dark)
      function bar(v, cls) {
        if (!v) return;
        var yy = y(v), rad = Math.min(4, bw / 2, y(0) - yy);
        g.appendChild(s('path', { class: cls, d: 'M' + x + ',' + y(0) + 'V' + (yy + rad) + 'Q' + x + ',' + yy + ' ' + (x + rad) + ',' + yy + 'H' + (x + bw - rad) + 'Q' + (x + bw) + ',' + yy + ' ' + (x + bw) + ',' + (yy + rad) + 'V' + y(0) + 'Z' }));
      }
      bar(top1(r), 'bar total');
      if (r.uniques != null) bar(Math.min(r.uniques, top1(r)), 'bar uniq');
      g.appendChild(s('title', {}, shortDate(r.key) + ': ' + nf(r.visits) + ' vizite' + (r.uniques != null ? ', ' + nf(r.uniques) + ' vizitatori unici' : '') + ', ' + nf(r.views) + ' pagini văzute'));
      g.addEventListener('pointerenter', function () {
        tip.innerHTML = '';
        add(tip, [h('strong', { text: new Date(r.key + 'T12:00:00Z').toLocaleDateString('ro-RO', { weekday: 'short', day: 'numeric', month: 'short' }) }),
          h('span', { text: nf(r.visits) + ' vizite' }), r.uniques != null ? h('span', { text: nf(r.uniques) + ' vizitatori unici' }) : null, h('span', { text: nf(r.views) + ' pagini văzute' })]);
        tip.hidden = false;
        tip.style.left = Math.min(Math.max((i + 0.5) / n * 100, 12), 88) + '%';
        g.classList.add('on');
      });
      g.addEventListener('pointerleave', function () { tip.hidden = true; g.classList.remove('on'); });
      svg.appendChild(g);
      var label = n <= 7 || i === 0 || i === n - 1 || (i % 7 === 0 && n - 1 - i >= 4);
      if (label) svg.appendChild(s('text', { x: i * colW + colW / 2, y: H - 6, class: 'axis', 'text-anchor': i === 0 && n > 7 ? 'start' : i === n - 1 && n > 7 ? 'end' : 'middle' },
        n <= 7 ? new Date(r.key + 'T12:00:00Z').toLocaleDateString('ro-RO', { weekday: 'short' }) : shortDate(r.key)));
    });
    return h('div', { class: 'chart-wrap' }, svg, tip);
  }
  function ranked(title, rows, label, metric) {
    metric = metric || 'visits';
    var max = Math.max(1, Math.max.apply(null, rows.map(function (r) { return r[metric]; }).concat([0])));
    return h('div', { class: 'panel' },
      h('div', { class: 'panel-head' }, h('h2', { text: title })),
      rows.length ? h('ol', { class: 'rank' }, rows.map(function (r) {
        return h('li', null,
          h('span', { class: 'rk-name', text: label(r.key), title: r.key }),
          h('span', { class: 'rk-val', text: nf(r[metric]) }),
          h('span', { class: 'rk-bar' }, h('i', { style: 'width:' + Math.max(1, r[metric] / max * 100).toFixed(1) + '%' })));
      })) : h('p', { class: 'hint', text: 'Încă nimic în perioada asta.' }));
  }
  function statsTab() {
    var d = AN.data[AN.days];
    if (!d && !AN.loading && !AN.error) loadAnalytics();
    var range = h('div', { class: 'seg', role: 'group', 'aria-label': 'Perioada' }, [7, 30].map(function (n) {
      return h('button', { class: 'btn btn-sm', 'aria-pressed': String(AN.days === n), onclick: function () { AN.days = n; AN.error = ''; render(); } }, n + ' zile');
    }));
    var refresh = h('button', { class: 'btn btn-sm', disabled: AN.loading, onclick: function () { loadAnalytics(true); loadGoogle(true); render(); } }, AN.loading ? 'Se încarcă…' : 'Reîmprospătează');
    var head = h('div', { class: 'panel-head' }, h('h2', { text: 'Vizitatori pe site' }, h('span', { class: 'src', text: 'numărătorul nostru' })), h('div', { class: 'head-tools' }, range, refresh));
    if (!d) {
      var msg = AN.error === 'not_configured' ? 'Statisticile nu sunt pornite încă (lipsește cheia Cloudflare). Le pornim noi.'
        : AN.error ? 'Nu am putut citi statisticile: ' + AN.error + '. Încearcă Reîmprospătează.' : 'Se încarcă…';
      return [h('div', { class: 'panel' }, head, h('p', { class: 'hint', text: msg }))].concat(googlePanels());
    }
    var when = new Date(d.at).toLocaleString('ro-RO', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
    var langTotal = d.lang.ro + d.lang.en;
    var refLabel = function (k) { return !k ? 'Direct (link salvat, scris sau din mesaje)' : k.replace(/^www\./, '').replace(/^l\.facebook\.com$|^m\.facebook\.com$|^lm\.facebook\.com$/, 'facebook.com').replace(/^l\.instagram\.com$/, 'instagram.com'); };
    // Merge referrers that map to the same name (e.g. facebook.com + m.facebook.com)
    var refs = [], seen = {};
    d.refs.forEach(function (r) { var k = refLabel(r.key); if (seen[k]) { seen[k].visits += r.visits; } else { seen[k] = { key: r.key, visits: r.visits }; refs.push(seen[k]); } });
    refs.sort(function (a, b) { return b.visits - a.visits; });
    return [
      h('div', { class: 'panel' }, head,
        h('div', { class: 'stats four' },
          h('div', null, h('strong', { text: nf(d.total.visits) }), h('small', { text: 'vizite' }), h('small', { class: 'delta', text: change(d.total.visits, d.prev.visits) })),
          d.total.uniques != null ? h('div', null, h('strong', { text: nf(d.total.uniques) }), h('small', { text: 'vizitatori unici' }), h('small', { class: 'delta', text: change(d.total.uniques, d.prev.uniques) })) : null,
          h('div', null, h('strong', { text: nf(d.total.views) }), h('small', { text: 'pagini văzute' }), h('small', { class: 'delta', text: d.total.visits ? (d.total.views / d.total.visits).toFixed(1).replace('.', ',') + ' pagini / vizită' : '' })),
          h('div', null, h('strong', { text: langTotal ? Math.round(d.lang.ro / langTotal * 100) + '% RO' : '–' }), h('small', { text: 'din pagini văzute în română' }), h('small', { class: 'delta', text: langTotal ? Math.round(d.lang.en / langTotal * 100) + '% în engleză (/en/)' : '' }))),
        h('div', { class: 'chart-head' }, h('h3', { class: 'sub', text: 'Pe zile' }),
          h('div', { class: 'legend' }, h('span', null, h('i', { class: 'sw total' }), 'Vizite'), d.own ? h('span', null, h('i', { class: 'sw uniq' }), 'din care vizitatori unici') : null)),
        dailyChart(d.daily),
        h('p', { class: 'hint', text: (d.since ? 'Numărăm doar vizitatori reali, de la ' + new Date(d.since).toLocaleString('ro-RO', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }) + ' (fără testele noastre și fără telefoanele/calculatoarele care au intrat în admin). ' : '') + 'O vizită = cineva intră pe site (venind din altă parte); paginile văzute numără fiecare pagină deschisă. Toate cifrele de aici (sus, pe zile și în cele 4 liste de mai jos) vin din același numărător, deci se potrivesc. Fără cookies, nu vedem cine e. Actualizat la ' + when + ' (apasă Reîmprospătează pentru ultimele vizite). Vizitator unic = aceeași persoană (același telefon sau calculator) numărată o singură dată, oricâte vizite ar face.' })),
      h('div', { class: 'grid2' },
        ranked('Cele mai văzute pagini (de câte ori)', d.pages, pageLabel, 'views'),
        ranked('De unde vin (vizite)', refs, refLabel),
        ranked('Din ce țări (vizite)', d.countries, countryLabel),
        ranked('De pe ce dispozitiv (vizite)', d.devices, function (k) { return DEVICES[k] || k || 'Altele'; })),
    ].concat(googlePanels());
  }
  function mmss(sec) { sec = Math.round(sec || 0); return Math.floor(sec / 60) + ' min ' + (sec % 60) + ' s'; }
  function googlePanels() {
    var g = GO.data[AN.days];
    if (!g && !GO.loading && !GO.error) loadGoogle();
    var gaHead = h('div', { class: 'panel-head' }, h('h2', { text: 'Google Analytics' }, h('span', { class: 'src', text: 'doar cine acceptă cookie-urile' })));
    var scHead = h('div', { class: 'panel-head' }, h('h2', { text: 'Căutări Google' }, h('span', { class: 'src', text: 'Search Console' })));
    if (!g) {
      var msg = GO.error === 'not_configured' ? 'Legătura cu Google nu e pornită încă. O pornim noi.'
        : GO.error ? 'Nu am putut citi datele Google: ' + GO.error + '. Încearcă Reîmprospătează.' : 'Se încarcă…';
      return [h('div', { class: 'panel' }, gaHead, h('p', { class: 'hint', text: msg }))];
    }
    var out = [];
    var a = g.ga4 || {};
    if (a.error) out.push(h('div', { class: 'panel' }, gaHead, h('p', { class: 'hint', text: 'Google Analytics nu a răspuns acum. Încearcă Reîmprospătează.' })));
    else {
      var gaDaily = a.daily.map(function (r) { return { key: r.key, visits: r.sessions, uniques: r.users, views: r.sessions }; });
      out.push(h('div', { class: 'panel' }, gaHead,
        h('div', { class: 'stats four' },
          h('div', null, h('strong', { text: nf(a.total.users) }), h('small', { text: 'utilizatori' }), h('small', { class: 'delta', text: change(a.total.users, a.prev.users) })),
          h('div', null, h('strong', { text: nf(a.total.sessions) }), h('small', { text: 'sesiuni (vizite)' }), h('small', { class: 'delta', text: change(a.total.sessions, a.prev.sessions) })),
          h('div', null, h('strong', { text: nf(a.total.views) }), h('small', { text: 'pagini văzute' }), h('small', { class: 'delta', text: a.total.sessions ? (a.total.views / a.total.sessions).toFixed(1).replace('.', ',') + ' pagini / sesiune' : '' })),
          h('div', null, h('strong', { text: a.total.sessions ? mmss(a.total.duration) : '–' }), h('small', { text: 'timp mediu pe site' }), h('small', { class: 'delta', text: nf(a.now30) + ' pe site în ultimele 30 min' }))),
        h('div', { class: 'chart-head' }, h('h3', { class: 'sub', text: 'Pe zile' }),
          h('div', { class: 'legend' }, h('span', null, h('i', { class: 'sw total' }), 'Sesiuni'), h('span', null, h('i', { class: 'sw uniq' }), 'din care utilizatori'))),
        dailyChart(gaDaily),
        h('p', { class: 'hint', text: 'Google Analytics vede doar vizitatorii care apasă „Accept” la cookie-uri, deci cifrele de aici sunt mai mici decât cele de sus. Numărătorul nostru (sus) rămâne cifra completă. Rapoartele Google apar cu câteva ore întârziere; „ultimele 30 min” e în timp real.' })));
      out.push(h('div', { class: 'grid2' },
        ranked('Surse de trafic (sesiuni, Google Analytics)', a.sources, function (k) { return k === '(direct) / (none)' ? 'Direct' : k; }, 'sessions'),
        ranked('Cele mai văzute pagini (Google Analytics)', a.pages, pageLabel, 'views')));
    }
    var c = g.gsc || {};
    if (c.error) out.push(h('div', { class: 'panel' }, scHead, h('p', { class: 'hint', text: 'Search Console nu a răspuns acum. Încearcă Reîmprospătează.' })));
    else {
      out.push(h('div', { class: 'panel' }, scHead,
        h('div', { class: 'stats four' },
          h('div', null, h('strong', { text: nf(c.total.clicks) }), h('small', { text: 'clicuri din Google' })),
          h('div', null, h('strong', { text: nf(c.total.impressions) }), h('small', { text: 'apariții în rezultate' })),
          h('div', null, h('strong', { text: c.total.impressions ? (c.total.ctr * 100).toFixed(1).replace('.', ',') + '%' : '–' }), h('small', { text: 'rata de click' })),
          h('div', null, h('strong', { text: c.total.position ? String(c.total.position).replace('.', ',') : '–' }), h('small', { text: 'poziția medie' }), h('small', { class: 'delta', text: 'mai mic = mai sus în Google' }))),
        h('p', { class: 'hint', text: 'Ce caută oamenii pe Google când apare site-ul lui Dan. Google trimite datele cu 2–3 zile întârziere' + (c.lastDay ? ' (ultima zi cu date: ' + shortDate(c.lastDay) + ')' : ', iar site-ul e nou, deci primele cifre apar în câteva zile') + '.' })));
      var q = function (title, rows, label) {
        return h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, h('h2', { text: title })),
          rows.length ? h('ol', { class: 'rank' }, rows.map(function (r) {
            return h('li', null, h('span', { class: 'rk-name', text: label(r.key), title: r.key }),
              h('span', { class: 'rk-val', text: nf(r.clicks) + ' clicuri · ' + nf(r.impressions) + ' apariții · poz. ' + String(r.position).replace('.', ',') }));
          })) : h('p', { class: 'hint', text: 'Încă nimic în perioada asta.' }));
      };
      out.push(h('div', { class: 'grid2' },
        q('Ce caută oamenii (Search Console)', c.queries, function (k) { return k; }),
        q('Pagini care apar în Google (Search Console)', c.pages, function (k) { return pageLabel(k.replace(/^https?:\/\/[^\/]+/, '')); })));
    }
    return out;
  }

  var resizeTimer, lastW = window.innerWidth;
  window.addEventListener('resize', function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () { if (S.tab === 'stats' && window.innerWidth !== lastW) { lastW = window.innerWidth; render(); } }, 200);
  });

  var TABS = [['stats', 'Statistici'], ['hero', 'Hero'], ['page', 'Pagina'], ['events', 'Portofoliu'], ['blog', 'Blog'], ['faq', 'Întrebări'], ['contact', 'Contact'], ['storage', 'Spațiu']];
  var statusEl, saveBtn, topSave;
  function updateStatus() {
    if (!statusEl) return;
    var t = S.savedAt ? ' (' + S.savedAt.toLocaleTimeString('ro-RO', { hour: '2-digit', minute: '2-digit' }) + ')' : '';
    var state = S.error ? 'err' : S.saving ? 'saving' : S.dirty ? 'dirty' : 'ok';
    statusEl.className = 'status ' + state;
    statusEl.textContent = {
      err: '✕ Nu s-a salvat: ' + S.error + '. Reîncerc singur, sau apasă Salvează.',
      saving: 'Se salvează…',
      dirty: 'Se salvează în câteva secunde…',
      ok: '✓ Totul e salvat și e live pe site' + t,
    }[state];
    if (statusEl.parentNode) statusEl.parentNode.className = 'savebar ' + state;
    if (saveBtn) saveBtn.disabled = state === 'ok' || state === 'saving';
    if (topSave) { topSave.disabled = state === 'ok' || state === 'saving'; topSave.className = 'btn btn-sm top-save ' + state; topSave.textContent = { err: 'Salvează', saving: 'Se salvează…', dirty: 'Salvează', ok: 'Salvat ✓' }[state]; }
  }

  function render() {
    var y = window.scrollY;
    var oldTabs = app.querySelector('.tabs'), tabsX = oldTabs ? oldTabs.scrollLeft : 0;
    statusEl = h('span', { class: 'status' });
    saveBtn = h('button', { class: 'btn btn-primary', onclick: saveNow }, 'Salvează');
    topSave = h('button', { class: 'btn btn-sm top-save', onclick: saveNow }, 'Salvează');
    var body = { stats: statsTab, hero: heroTab, page: pageTab, events: eventsTab, blog: blogTab, faq: faqTab, contact: contactTab, storage: storageTab }[S.tab]();
    if (PAGE_HEROES[S.tab] && S.edit == null) body = [pageHeroPanel(PAGE_HEROES[S.tab])].concat(body);
    app.innerHTML = '';
    add(app, [
      h('header', { class: 'topbar' },
        h('div', { class: 'topbar-in' },
          h('div', { class: 'brand' }, 'Dan Căpitan de Plai', h('small', { text: 'Admin · ' + S.email })),
          storageChip(),
          topSave,
          h('a', { class: 'btn btn-sm', href: '/', target: '_blank' }, 'Vezi site-ul'),
          h('button', { class: 'btn btn-sm', onclick: function () {
            if (S.dirty && !confirm('Ai modificări nesalvate. Ieși oricum?')) return;
            api('POST', '/api/auth/logout', {}).finally(function () { dropDraft(); S.dirty = false; showLogin(); });
          } }, 'Ieși')),
        h('nav', { class: 'tabs', role: 'tablist' }, TABS.map(function (t) {
          return h('button', { role: 'tab', 'aria-selected': String(S.tab === t[0]), onclick: function () { S.tab = t[0]; S.edit = null; render(); window.scrollTo(0, 0); } }, t[1]);
        }))),
      h('main', null, body),
      h('div', { class: 'savebar' }, statusEl, saveBtn),
    ]);
    updateStatus();
    window.scrollTo(0, y);
    var nav = app.querySelector('.tabs'), on = nav && nav.querySelector('[aria-selected="true"]');
    if (nav) {
      nav.scrollLeft = tabsX;
      if (on && (on.offsetLeft < nav.scrollLeft || on.offsetLeft + on.offsetWidth > nav.scrollLeft + nav.clientWidth)) nav.scrollLeft = on.offsetLeft - 16;
    }
  }
  // While typing on a phone the keyboard covers the bottom; hide the status bar until typing stops
  document.addEventListener('focusin', function (e) { if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) && e.target.type !== 'file') document.body.classList.add('typing'); });
  document.addEventListener('focusout', function () { setTimeout(function () { var a = document.activeElement; if (!a || !/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) document.body.classList.remove('typing'); }, 50); });

  // ---------- login ----------
  // Main: email link (/admin/#t=TOKEN). Backup: private link /admin/#key=... while ADMIN_KEY exists.
  var hashKey = (location.hash.match(/[#&]key=([^&]+)/) || [])[1];
  if (hashKey) { try { localStorage.setItem('adminKey', decodeURIComponent(hashKey)); } catch (e) {} }
  var linkToken = (location.hash.match(/[#&]t=([0-9a-f.]+)/) || [])[1];
  function adminKey() { try { return localStorage.getItem('adminKey') || ''; } catch (e) { return ''; } }
  function lastEmail() { try { return localStorage.getItem('adminEmail') || ''; } catch (e) { return ''; } }

  function showLogin(msg) {
    var info = h('p', { text: msg || 'Scrie emailul tău și îți trimitem un link de intrare.' });
    var email = h('input', { type: 'email', class: 'input', placeholder: 'email@exemplu.ro', autocomplete: 'email' });
    email.value = lastEmail();
    var btn = h('button', { class: 'btn btn-primary btn-block' }, 'Trimite linkul');
    var form = h('form', { class: 'login-form' }, email, btn);
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var addr = email.value.trim();
      if (!addr) { email.focus(); return; }
      try { localStorage.setItem('adminEmail', addr); } catch (e) {}
      btn.disabled = true;
      api('POST', '/api/auth/request', { email: addr }).then(function () {
        info.textContent = 'Gata! Dacă adresa e de admin, linkul ajunge în câteva secunde (verifică și Spam). Merge 15 minute.';
        btn.textContent = 'Trimite din nou';
      }).catch(function (e) {
        info.textContent = e.status === 429 ? 'Ți-am trimis deja un link. Mai încearcă peste 2 minute.'
          : e.status === 503 ? 'Trimiterea emailurilor nu e pornită încă.' : 'Ceva n-a mers: ' + e.message;
      }).finally(function () { btn.disabled = false; });
    });
    var extra = [];
    if (adminKey()) {
      var quick = h('button', { class: 'btn btn-sm', type: 'button' }, 'Intră cu linkul privat');
      quick.addEventListener('click', function () {
        api('POST', '/api/auth/login', { key: adminKey() }).then(start).catch(function () {
          try { localStorage.removeItem('adminKey'); } catch (e) {}
          quick.remove(); info.textContent = 'Linkul privat nu mai e valid. Folosește emailul.';
        });
      });
      extra.push(quick);
    }
    app.innerHTML = '';
    add(app, h('div', { class: 'login' }, h('div', { class: 'login-card' },
      [h('h1', { text: 'Admin' }), info, form].concat(extra))));
  }

  function start() {
    history.replaceState(null, '', '/admin/');
    return Promise.all([api('GET', '/api/auth/me'), api('GET', '/api/content')]).then(function (r) {
      S.email = r[0].email; S.content = r[1]; S.dirty = false;
      // Server time of this copy (an older copy must not undo Claude's blog posts) + texts for the Blog tab
      S.loaded = r[1]._at; S.blogDefault = r[1]._blogDefault || ''; S.sampleNote = r[1]._sampleNote || '';
      delete r[1]._at; delete r[1]._blogDefault; delete r[1]._sampleNote;
      var d = readDraft();
      if (d && d.content && d.content.hero && JSON.stringify(d.content) !== JSON.stringify(r[1])) { S.content = d.content; S.loaded = d.loaded || 0; render(); markDirty(); saveNow(); toast('Am recuperat modificările nesalvate și le-am salvat.'); }
      else { if (d) dropDraft(); render(); }
      loadStorage();
    });
  }

  if (linkToken) {
    history.replaceState(null, '', '/admin/');
    api('POST', '/api/auth/verify', { token: linkToken }).then(start)
      .catch(function () { showLogin('Linkul a expirat sau a fost folosit deja. Cere unul nou.'); });
  } else {
    start().catch(function () { showLogin(); });
  }
})();
