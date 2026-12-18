// Header, mobile menu, hero slider, scroll reveal, portfolio filter + lightbox
(function () {
  document.documentElement.classList.remove('no-js');

  // Light / dark theme: initial value set inline in <head>; this handles the toggle
  var root = document.documentElement;
  var themeBtn = document.querySelector('.theme-toggle');
  var setTheme = function (t, save) {
    root.setAttribute('data-theme', t);
    if (themeBtn) themeBtn.setAttribute('aria-pressed', String(t === 'dark'));
    if (save) { try { localStorage.setItem('theme', t); } catch (e) {} }
  };
  setTheme(root.getAttribute('data-theme') || 'light', false);
  if (themeBtn) themeBtn.addEventListener('click', function () {
    setTheme(root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark', true);
  });
  // Follow the device setting until the visitor picks one
  var mq = window.matchMedia('(prefers-color-scheme: dark)');
  var onChange = function (ev) {
    var saved; try { saved = localStorage.getItem('theme'); } catch (e) {}
    if (!saved) setTheme(ev.matches ? 'dark' : 'light', false);
  };
  mq.addEventListener ? mq.addEventListener('change', onChange) : mq.addListener(onChange);

  // Header turns solid after the hero
  var header = document.querySelector('.site-header');
  var onScroll = function () {
    if (header) header.classList.toggle('is-solid', window.scrollY > 60);
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // Mobile menu
  var toggle = document.querySelector('.menu-toggle');
  var nav = document.getElementById('nav');
  if (toggle && nav) {
    toggle.addEventListener('click', function () {
      var open = nav.classList.toggle('is-open');
      header.classList.toggle('menu-open', open);
      toggle.setAttribute('aria-expanded', String(open));
    });
    nav.addEventListener('click', function (e) {
      if (e.target.closest('a')) {
        nav.classList.remove('is-open');
        header.classList.remove('menu-open');
        toggle.setAttribute('aria-expanded', 'false');
      }
    });
  }

  // Hero slider: separate photo sets for landscape screens (desktop) and portrait screens (phones).
  // The first slide is in the HTML; the rest are built here from #hero-data.
  // Each photo stays `interval` seconds (admin → Hero); the crossfade and the slow zoom are
  // derived from it, so any interval from 5 to 20 s gives a fade that starts and ends cleanly.
  // A fade only starts once the next photo is decoded, and never while another fade runs.
  var hero = document.querySelector('[data-hero]');
  var dataEl = document.getElementById('hero-data');
  if (hero && dataEl) {
    var data = JSON.parse(dataEl.textContent);
    var counter = hero.querySelector('.hero-count');
    var portraitMq = window.matchMedia('(orientation: portrait)');
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var interval = Math.min(20, Math.max(5, +data.interval || 5)) * 1000;
    var fade = reduce ? 0 : Math.round(interval * 0.3);
    hero.style.setProperty('--hero-fade', fade + 'ms');
    hero.style.setProperty('--hero-zoom', (interval + fade) + 'ms');
    var slides = [], current = 0, upNext = 1, timer, fading = null, gen = 0, busy = false, queued = null, pend = null;
    // Auto-play jumps to a random other photo; it is picked one step ahead so it can preload
    var pickNext = function () {
      if (slides.length < 2) return 0;
      var n; do { n = Math.floor(Math.random() * slides.length) } while (n === current);
      return n;
    };
    var pad = function (n) { return (n < 10 ? '0' : '') + n; };
    var esc = function (s) { var d = document.createElement('div'); d.textContent = s; return d.innerHTML; };
    // Starts loading slide i; resolves when its photo is decoded (or failed, or after 8 s)
    var ready = function (i) {
      var el = slides[i];
      if (!el) return Promise.resolve(false);
      if (el._ready) return el._ready;
      var im = el.querySelector('img');
      if (im.dataset.src) {
        if (im.dataset.srcset) { im.srcset = im.dataset.srcset; im.removeAttribute('data-srcset'); }
        im.src = im.dataset.src; im.removeAttribute('data-src');
      }
      el._ready = new Promise(function (res) {
        var done = function (ok) { clearTimeout(t); res(ok); };
        var t = setTimeout(function () { done(im.complete && im.naturalWidth > 1); }, 8000);
        var dec = function () { (im.decode ? im.decode() : Promise.resolve()).then(function () { done(true); }, function () { done(im.naturalWidth > 1); }); };
        if (im.complete && im.naturalWidth > 1) dec();
        else { im.addEventListener('load', dec, { once: true }); im.addEventListener('error', function () { done(false); }, { once: true }); }
      }).then(function (ok) { if (!ok) el._ready = null; return ok; });
      return el._ready;
    };
    var setCount = function () { if (counter) counter.textContent = pad(current + 1) + ' / ' + pad(slides.length); };
    // A fade ends by hiding the old photo; then a queued click (if any) gets its turn
    var settle = function (snap) {
      if (!fading) return;
      clearTimeout(fading.t);
      // Cut short (tab hidden, rebuild): show the new photo fully before hiding the old one
      if (snap === true) { fading.to.style.transition = 'none'; void fading.to.offsetWidth; fading.to.style.transition = ''; }
      fading.to.removeEventListener('transitionend', fading.end);
      fading.from.classList.remove('is-prev');
      fading = null;
      busy = false;
      if (queued != null) { var q = queued; queued = null; show(q, true); }
    };
    var build = function () {
      gen++; queued = null; settle(true); busy = false; pend = null; clearTimeout(timer);
      var portrait = portraitMq.matches && data.mobile.length;
      var set = portrait ? data.mobile : data.desktop;
      // Phones get the 900px variant; wide screens pick between 900px and full via srcset
      var sm = function (u) { return /^\/media\//.test(u) ? u.replace(/\.jpg$/, '-s.jpg') : u; };
      // First build keeps the server-rendered first slide (same photo via <picture>), so its
      // <h1> and photo are not repainted: recreating them made the LCP late (PageSpeed)
      var keep = gen === 1 ? hero.querySelector('.hero-slide') : null;
      hero.querySelectorAll('.hero-slide').forEach(function (s) { if (s !== keep) s.remove(); });
      slides = set.map(function (src, i) {
        if (i === 0 && keep) return keep;
        var line = data.lines[i % data.lines.length];
        var tag = data.quotes ? 'p' : i === 0 ? 'h1' : 'h2';
        var el = document.createElement('div');
        el.className = 'hero-slide' + (i === 0 ? ' is-active' : '');
        el.setAttribute('aria-hidden', i === 0 ? 'false' : 'true');
        var ss = portrait ? '' : ' ' + (i === 0 ? 'srcset' : 'data-srcset') + '="' + esc(sm(src)) + ' 900w, ' + esc(src) + ' 2400w" sizes="100vw"';
        var real = portrait ? sm(src) : src;
        el.innerHTML = '<img ' + (i === 0 ? 'src' : 'data-src') + '="' + esc(real) + '" alt="" decoding="async"' + ss +
          (i === 0 ? '' : ' src="data:image/gif;base64,R0lGODlhAQABAAAAACw="') + '>' +
          '<div class="hero-caption">' + (data.quotes
            ? '<div class="hero-box"><p class="hero-quote">' + esc(line.title) + '</p><p>' + esc(line.sub) + '</p></div>'
            : '<' + tag + '>' + esc(line.title) + '</' + tag + '><p>' + esc(line.sub) + '</p>') + '</div>';
        hero.insertBefore(el, dataEl);
        return el;
      });
      current = 0;
      setCount();
      upNext = pickNext();
      ready(upNext);
    };
    // Crossfade: the new photo fades in on top while the old one stays fully visible underneath,
    // so there is never a dark dip. The old one is hidden only after the fade has finished.
    // Only one fade runs at a time: a click during a fade (or while a photo loads) waits its turn.
    var show = function (n, manual) {
      if (slides.length < 2 || n === current) return;
      if (busy) { queued = n; return; }
      busy = true; pend = n;
      clearTimeout(timer);
      var g = gen;
      ready(n).then(function (ok) {
        if (g !== gen) return;               // slides were rebuilt meanwhile
        pend = null;
        if (!ok) { busy = false; upNext = pickNext(); schedule(1000); return; }
        if (queued != null && queued !== n) { busy = false; var q = queued; queued = null; return show(q, true); }
        queued = null;
        return fresh(slides[n]).then(function () { if (g !== gen) return; go(n, manual); });
      });
    };
    // iOS Safari throws away the decoded pixels of hidden photos to save memory; fading one in
    // without decoding it again shows a black frame and then a pop. decode() is instant if it
    // is still decoded; capped at 600 ms so a slow phone never stalls the show.
    var fresh = function (el) {
      var im = el.querySelector('img');
      if (!im || !im.decode) return Promise.resolve();
      return Promise.race([im.decode().catch(function () {}), new Promise(function (r) { setTimeout(r, 600); })]);
    };
    var go = function (n, manual) {
      var from = slides[current], to = slides[n];
      void to.offsetWidth;                 // apply its hidden state first so the fade always runs
      // Clicks get a quicker fade; auto-play uses the full one
      var d = manual ? Math.min(fade, 700) : fade;
      to.style.setProperty('--hero-fade', d + 'ms');
      from.classList.remove('is-active'); from.classList.add('is-prev'); from.setAttribute('aria-hidden', 'true');
      to.classList.add('is-active'); to.setAttribute('aria-hidden', 'false');
      current = n; setCount();
      // Done when the fade-in really ends; the timer is a backstop for frozen or skipped transitions
      var end = function (ev) { if (ev.target === to && ev.propertyName === 'opacity') { to.removeEventListener('transitionend', end); settle(); } };
      to.addEventListener('transitionend', end);
      fading = { from: from, to: to, end: end, t: setTimeout(function () { settle(true); }, d + 1000) };
      upNext = pickNext();
      ready(upNext);
      schedule(interval);
    };
    var schedule = function (ms) {
      clearTimeout(timer);
      if (reduce || document.hidden || slides.length < 2) return;
      timer = setTimeout(function () { show(upNext); }, ms);
    };
    var step = function (d) { var base = queued != null ? queued : pend != null ? pend : current; show((base + d + slides.length) % slides.length, true); };
    var prev = hero.querySelector('.hero-prev'), next = hero.querySelector('.hero-next');
    prev && prev.addEventListener('click', function () { step(-1); });
    next && next.addEventListener('click', function () { step(1); });
    build();
    schedule(interval);
    // Background tabs pause the show (browsers freeze timers and transitions there);
    // on return the current photo gets a full interval before the next fade
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) { clearTimeout(timer); queued = null; settle(true); }
      else schedule(interval);
    });
    // iPhone back/forward cache: the page comes back frozen mid-fade unless we restart it
    window.addEventListener('pagehide', function () { clearTimeout(timer); queued = null; settle(true); });
    window.addEventListener('pageshow', function (ev) { if (ev.persisted) { busy = false; schedule(interval); } });
    // Rotating the phone or resizing the window swaps to the other set
    var onFlip = function () { build(); schedule(interval); };
    portraitMq.addEventListener ? portraitMq.addEventListener('change', onFlip) : portraitMq.addListener(onFlip);
  }

  // Reveal on scroll
  var reveals = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -10% 0px' });
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add('is-in'); });
  }

  // Portfolio filter
  var filterBtns = document.querySelectorAll('.filters button');
  var cards = document.querySelectorAll('.events [data-cat]');
  filterBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var cat = btn.dataset.filter;
      filterBtns.forEach(function (b) { b.setAttribute('aria-pressed', String(b === btn)); });
      cards.forEach(function (c) { c.hidden = cat !== 'all' && c.dataset.cat !== cat; });
    });
  });
  var items = Array.prototype.slice.call(document.querySelectorAll('.gallery a'));

  // Desktop gallery: dynamic masonry. Each photo goes, in order, into the shortest column,
  // so the page reads left to right. Tiles get varied shapes from a fixed pattern, kept
  // close to the photo's own shape (portrait stays portrait), so the wall is not a flat grid.
  // Photos are placed one by one as their size becomes known, so nothing jumps after it shows.
  var gal = document.querySelector('.gallery');
  var wide = window.matchMedia('(min-width: 901px)');
  if (gal && items.length > 2) {
    var PORT = [2 / 3, 4 / 5, 3 / 4, 4 / 5, 2 / 3, 3 / 4, 4 / 5];
    var LAND = [3 / 2, 4 / 3, 16 / 10, 5 / 4];
    var ratio = [], built = false, placed = 0, cols = [], hs = [], stage;
    var shape = function (i) {
      var r = ratio[i];
      if (r > 1.05) return LAND[i % LAND.length];
      if (r > 0.95) return 1;
      return PORT[i % PORT.length];
    };
    var ncols = function () { var w = window.innerWidth; return w >= 1800 ? 5 : w >= 1200 ? 4 : 3; };
    var place = function (anim) {
      while (placed < items.length && ratio[placed]) {
        var i = placed, a = items[i], k = 0, ar = shape(i);
        for (var j = 1; j < cols.length; j++) if (hs[j] < hs[k] - 0.001) k = j;
        a.style.setProperty('--ar', String(ar));
        if (anim) a.classList.add('is-new');
        cols[k].appendChild(a);
        hs[k] += 1 / ar + 0.02;              // height per column width (+ gap)
        placed++;
      }
    };
    var build = function () {
      var n = ncols();
      gal.classList.add('masonry');
      if (!stage) { stage = document.createElement('div'); stage.className = 'mstage'; }
      items.forEach(function (a) { stage.appendChild(a); });
      Array.prototype.slice.call(gal.querySelectorAll('.mcol')).forEach(function (c) { c.remove(); });
      cols = []; hs = []; placed = 0;
      for (var j = 0; j < n; j++) { var c = document.createElement('div'); c.className = 'mcol'; gal.appendChild(c); cols.push(c); hs.push(0); }
      gal.appendChild(stage);
      place(false);
      built = true;
    };
    var unbuild = function () {
      if (!built) return;
      items.forEach(function (a) { a.classList.remove('is-new'); a.style.removeProperty('--ar'); gal.appendChild(a); });
      Array.prototype.slice.call(gal.querySelectorAll('.mcol, .mstage')).forEach(function (c) { c.remove(); });
      gal.classList.remove('masonry');
      built = false;
    };
    items.forEach(function (a, i) {
      var im = a.querySelector('img');
      var known = function () {
        if (ratio[i]) return;
        ratio[i] = im.naturalWidth && im.naturalHeight ? im.naturalWidth / im.naturalHeight : 0.75;
        if (built) place(true);
      };
      if (im.complete && im.naturalWidth) known();
      else { im.addEventListener('load', known); im.addEventListener('error', known); }
    });
    var sync = function () {
      if (!wide.matches) { unbuild(); return; }
      // Load all gallery photos now (same small files the page shows), to learn their shapes
      items.forEach(function (a) { var im = a.querySelector('img'); if (im.loading === 'lazy') im.loading = 'eager'; });
      if (!built || cols.length !== ncols()) build();
    };
    sync();
    var rt;
    window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(sync, 150); });
  }

  // Lightbox
  var lb = document.querySelector('.lightbox');
  if (lb && items.length) {
    var lbImg = lb.querySelector('img');
    var lbCount = lb.querySelector('.lb-count');
    var visible = [], idx = 0, lastFocus;
    var render = function () {
      var a = visible[idx];
      lbImg.src = a.href;
      lbImg.alt = a.querySelector('img').alt;
      lbCount.textContent = (idx + 1) + ' / ' + visible.length;
    };
    var open = function (a) {
      visible = items.filter(function (it) { return !it.hidden; });
      idx = visible.indexOf(a);
      lastFocus = document.activeElement;
      render();
      lb.classList.add('is-open');
      document.body.style.overflow = 'hidden';
      root.style.overflow = 'hidden';           // iOS Safari ignores overflow on <body> alone
      lb.querySelector('.lb-close').focus();
    };
    var close = function () {
      lb.classList.remove('is-open');
      document.body.style.overflow = '';
      root.style.overflow = '';
      lastFocus && lastFocus.focus();
    };
    var step = function (n) { idx = (idx + n + visible.length) % visible.length; render(); };
    items.forEach(function (a) {
      a.addEventListener('click', function (e) { e.preventDefault(); open(a); });
    });
    lb.querySelector('.lb-close').addEventListener('click', close);
    lb.querySelector('.lb-prev').addEventListener('click', function () { step(-1); });
    lb.querySelector('.lb-next').addEventListener('click', function () { step(1); });
    lb.addEventListener('click', function (e) { if (e.target === lb) close(); });
    document.addEventListener('keydown', function (e) {
      if (!lb.classList.contains('is-open')) return;
      if (e.key === 'Escape') close();
      if (e.key === 'ArrowLeft') step(-1);
      if (e.key === 'ArrowRight') step(1);
    });
    // Swipe on phones
    var x0 = null;
    lb.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; }, { passive: true });
    lb.addEventListener('touchend', function (e) {
      if (x0 === null) return;
      var dx = e.changedTouches[0].clientX - x0;
      if (Math.abs(dx) > 40) step(dx < 0 ? 1 : -1);
      x0 = null;
    });
  }

  var y = document.getElementById('year');
  if (y) y.textContent = new Date().getFullYear();
  // Event video: swap the thumbnail for the YouTube/Vimeo player on click
  // The player URL is rebuilt here from a fixed host + a strictly checked id
  function playerUrl(box) {
    var kind = box.getAttribute('data-kind'), id = box.getAttribute('data-id') || '', hash = box.getAttribute('data-h') || '';
    if (kind === 'youtube' && /^[\w-]{11}$/.test(id)) return 'https://www.youtube-nocookie.com/embed/' + id + '?autoplay=1&rel=0';
    if (kind === 'vimeo' && /^\d{6,12}$/.test(id)) return 'https://player.vimeo.com/video/' + id + '?autoplay=1' + (/^[0-9a-f]{6,20}$/.test(hash) ? '&h=' + hash : '');
    return null;
  }
  document.querySelectorAll('.video[data-kind]').forEach(function (box) {
    var btn = box.querySelector('.video-play');
    if (!btn) return;
    btn.addEventListener('click', function () {
      var src = playerUrl(box);
      if (!src) return;
      var f = document.createElement('iframe');
      f.src = src;
      f.title = btn.getAttribute('aria-label') || 'Video';
      f.allow = 'autoplay; fullscreen; picture-in-picture; encrypted-media';
      f.allowFullscreen = true;
      box.replaceChildren(f);
    });
  });
  // Cookie consent (Google Consent Mode v2). Google tags load only after "Accept".
  // window.__gcfg is set in <head> only for real visitors (left out for admin devices).
  (function () {
    var cfg = window.__gcfg;
    if (!cfg || typeof window.gtag !== 'function') return;
    var en = document.documentElement.lang === 'en';
    var T = en ? {
      text: 'I use Google Analytics to see which pages you find most helpful. Its cookies are only set if you agree.',
      yes: 'I agree', no: 'No, thanks', label: 'Cookies', settings: 'Cookie settings'
    } : {
      text: 'Folosesc Google Analytics ca să văd ce pagini vă sunt cele mai utile. Cookie-urile se activează doar dacă sunteți de acord.',
      yes: 'Sunt de acord', no: 'Nu, mulțumesc', label: 'Cookie-uri', settings: 'Setări cookie-uri'
    };
    var KEY = 'consent';
    function read() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
    function save(v) { try { localStorage.setItem(KEY, v); } catch (e) {} }
    var loaded = false;
    function addScript(src) { var s = document.createElement('script'); s.async = true; s.src = src; document.head.appendChild(s); }
    function load() {
      if (loaded) return;
      loaded = true;
      if (cfg.gtm && /^GTM-[A-Z0-9]+$/.test(cfg.gtm)) {
        window.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
        addScript('https://www.googletagmanager.com/gtm.js?id=' + cfg.gtm);
      }
      if (cfg.ga4 && /^G-[A-Z0-9]+$/.test(cfg.ga4)) {
        addScript('https://www.googletagmanager.com/gtag/js?id=' + cfg.ga4);
        window.gtag('js', new Date());
        window.gtag('config', cfg.ga4);
      }
    }
    function apply(v) {
      var g = v === 'granted' ? 'granted' : 'denied';
      window.gtag('consent', 'update', { ad_storage: g, ad_user_data: g, ad_personalization: g, analytics_storage: g });
      if (g === 'granted') load();
      else document.cookie.split(';').forEach(function (c) {
        var n = c.split('=')[0].trim();
        if (/^_ga/.test(n)) document.cookie = n + '=; Max-Age=0; Path=/; Domain=.' + location.hostname.replace(/^www\./, '');
      });
    }
    var bar;
    function show() {
      if (bar) { bar.hidden = false; return; }
      bar = document.createElement('div');
      bar.className = 'consent';
      bar.setAttribute('role', 'dialog');
      bar.setAttribute('aria-label', T.label);
      var p = document.createElement('p'); p.textContent = T.text;
      var box = document.createElement('div'); box.className = 'consent-btns';
      [['no', 'btn'], ['yes', 'btn btn--solid']].forEach(function (b) {
        var x = document.createElement('button');
        x.type = 'button'; x.className = b[1]; x.textContent = T[b[0]];
        x.addEventListener('click', function () { var v = b[0] === 'yes' ? 'granted' : 'denied'; save(v); apply(v); bar.hidden = true; });
        box.appendChild(x);
      });
      bar.appendChild(p); bar.appendChild(box);
      document.body.appendChild(bar);
    }
    var v = read();
    if (v === 'granted' || v === 'denied') apply(v); else show();
    // Footer link to change the choice later
    var fb = document.querySelector('.footer-bottom');
    if (fb) {
      var a = document.createElement('button');
      a.type = 'button'; a.className = 'consent-link'; a.textContent = T.settings;
      a.addEventListener('click', show);
      fb.insertBefore(a, fb.lastElementChild);
    }
  })();
})();
