/* Журнал розробника: мова, назва мода, навігація і всі інтерактивні частини. Тексти в texts.js, назва й промо в config.js. */
(function () {
  'use strict';
  const CFG = window.JOURNAL, TEXTS = window.TEXTS;
  const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t;
  const make = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html) e.innerHTML = html; return e; };
  const ICON = { play: '<svg viewBox="0 0 24 24" width="16" height="16"><path d="M7 4.5v15l12-7.5z" fill="currentColor"/></svg>', pause: '<svg viewBox="0 0 24 24" width="16" height="16"><path d="M6 5h4v14H6zM14 5h4v14h-4z" fill="currentColor"/></svg>' };

  /* викликає fn(true/false), коли елемент з'являється на екрані або зникає */
  function watch(el, fn, options) { const io = new IntersectionObserver(es => es.forEach(e => fn(e.isIntersecting, e)), options); io.observe(el); return io; }
  function once(el, fn, margin) { const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { io.disconnect(); fn(); } }, { rootMargin: margin || '0px' }); io.observe(el); }
  /* полотно під розмір екрана */
  function fit(cv, max) { const d = Math.min(devicePixelRatio || 1, 2), r = cv.getBoundingClientRect(); let w = Math.round(r.width * d), h = Math.round(r.height * d); if (max && w > max) { h = Math.round(h * max / w); w = max; } if (w && h && (cv.width !== w || cv.height !== h)) { cv.width = w; cv.height = h; } return r.width ? cv.width / r.width : d; }

  /* ---------- мова і назва мода ---------- */
  let lang = CFG.DEFAULT_LANG === 'en' ? 'en' : 'uk';
  try { const s = localStorage.getItem('journal-lang'); if (s === 'uk' || s === 'en') lang = s; } catch (e) { /* сховище недоступне: просто мова за замовчуванням */ }
  const asked = new URLSearchParams(location.search).get('lang'); if (asked === 'uk' || asked === 'en') lang = asked;
  const onLang = [];
  const t = k => (k in TEXTS[lang] ? TEXTS[lang][k] : k);
  const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const modName = () => ((CFG.MOD_NAME && (CFG.MOD_NAME[lang] || CFG.MOD_NAME.uk || CFG.MOD_NAME.en)) || '').trim();
  const num = v => v.toLocaleString(lang === 'uk' ? 'uk-UA' : 'en-US');
  const sec = v => v.toFixed(1).replace('.', lang === 'uk' ? ',' : '.');

  function setLang(next) {
    lang = next;
    const root = document.documentElement, name = modName();
    root.lang = lang;
    document.title = (name || t('noname')) + ' · ' + t('tabTitle');
    const [src, w, h] = CFG.LOGO[lang]; $$('[data-logo]').forEach(e => { e.src = src; e.width = w; e.height = h; e.alt = name; });
    $$('[data-t]').forEach(e => { const v = t(e.dataset.t); if (e.matches('.nk-post-title')) { e.innerHTML = '<span></span>'; e.firstChild.textContent = v; } else e.textContent = v; });
    $$('[data-h]').forEach(e => { e.innerHTML = t(e.dataset.h).replace('{mod}', name ? esc(t('modNamed').replace('{n}', name)) : t('modBare')); });
    $$('[data-aria]').forEach(e => e.setAttribute('aria-label', t(e.dataset.aria)));
    $$('[data-alt]').forEach(e => { e.alt = t(e.dataset.alt); });
    $$('[data-lang]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.lang === lang)));
    onLang.forEach(f => f());
    try { localStorage.setItem('journal-lang', lang); } catch (e) { /* не страшно */ }
  }
  $$('[data-lang]').forEach(b => b.addEventListener('click', () => { setLang(b.dataset.lang); layout(); }));

  /* ---------- лог версій ---------- */
  onLang.push(() => {
    $('#logList').innerHTML = t('log').map(([v, d, h, list], i) => '<li><div class="log-v">' + v + (i ? '' : '<i>' + t('log_now') + '</i>') + '<small>' + d + '</small></div><div><h3>' + h + '</h3>' + list.map(p => '<p>' + p + '</p>').join('') + '</div></li>').join('');
  });

  /* ---------- розділи: бічне меню, меню паузи ---------- */
  const posts = $$('.post'), side = $('#sideNav ul'), strip = $('#sideNav .strip'), menu = $('#menu'), menuList = $('#menu ul');
  const rows = posts.map(p => {
    const link = () => { const li = make('li'), a = make('a'); a.href = '#' + p.id; a.dataset.t = p.dataset.nav; li.append(a); return [li, a]; };
    const [li, a] = link(), [mi, m] = link();
    side.append(li); menuList.append(mi);
    m.addEventListener('click', () => menu.close());
    return { p, a, m, at: 0 };
  });
  $('#menuOpen').addEventListener('click', () => menu.showModal());
  $('.pause-close').addEventListener('click', () => menu.close());
  let current = -2;
  function layout() {
    const bar = $('.nk-navbar').offsetHeight + 28;
    rows.forEach(r => { r.at = r.p.getBoundingClientRect().top + scrollY - bar; });
    current = -2; onScroll();
  }
  function onScroll() {
    const y = scrollY; let n = -1;
    rows.forEach((r, i) => { if (r.at <= y + innerHeight * 0.36) n = i; });
    if (n !== current) {
      current = n;
      rows.forEach((r, i) => { [r.a, r.m].forEach(a => i === n ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')); });
      const on = rows[Math.max(0, n)].a; strip.style.opacity = n < 0 ? 0 : 1; strip.style.height = on.offsetHeight + 'px'; strip.style.transform = 'translateY(' + on.parentNode.offsetTop + 'px)';
    }
    $('.nk-navbar').classList.toggle('over', y < innerHeight * 0.7);
    const pic = $('.bleed-pic'), r = pic.getBoundingClientRect();
    if (!calm && r.bottom > 0 && r.top < innerHeight) { const k = (r.top + r.height / 2 - innerHeight / 2) / innerHeight; $$('img', pic).forEach(i => { i.style.transform = 'translateY(' + (-k * 5).toFixed(2) + '%)'; }); }
  }
  let ticking = false;
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(() => { ticking = false; onScroll(); }); } }, { passive: true });
  new ResizeObserver(() => layout()).observe(document.body);

  /* ---------- поява заголовків і кадрів ---------- */
  $$('.nk-post-title').forEach(h => once(h, () => h.classList.add('seen'), '0px 0px -14% 0px'));
  if (!calm) $$('.shot .zoom').forEach(z => { if (z.getBoundingClientRect().top > innerHeight) { z.classList.add('wait'); once(z.parentNode, () => z.classList.remove('wait'), '0px 0px -8% 0px'); } });

  /* ---------- попіл у повітрі, іскри над вогнищем ---------- */
  function particles(cv, opt) {
    if (calm) return;
    const c = cv.getContext('2d'), P = []; let live = false, last = 0;
    const born = any => { const s = { l: any ? Math.random() : 0, v: 0.6 + Math.random(), p: Math.random() * 7 }; if (opt.fire) { s.x = opt.fire[0] + (Math.random() - 0.5) * 0.05; s.y = opt.fire[1]; } else { s.x = Math.random(); s.y = Math.random(); } return s; };
    for (let i = 0; i < opt.count; i++) P.push(born(true));
    function step(now) {
      if (!live) return;
      const d = Math.min(0.05, (now - last) / 1000 || 0.016), k = fit(cv, 1600), W = cv.width, H = cv.height; last = now;
      c.clearRect(0, 0, W, H);
      if (opt.fire) { const f = 0.13 + 0.05 * Math.sin(now / 90) + 0.04 * Math.sin(now / 37), g = c.createRadialGradient(opt.fire[0] * W, opt.fire[1] * H, 0, opt.fire[0] * W, opt.fire[1] * H, W * 0.3); g.addColorStop(0, 'rgba(255,150,50,' + f + ')'); g.addColorStop(1, 'rgba(255,120,30,0)'); c.fillStyle = g; c.fillRect(0, 0, W, H); }
      P.forEach((s, i) => {
        s.l += d * s.v * (opt.fire ? 0.42 : 0.06); if (s.l > 1) P[i] = born(false);
        const x = opt.fire ? s.x + Math.sin(s.p + s.l * 6) * 0.03 * s.l + s.l * 0.04 : (s.x + s.l * 0.22 + Math.sin(s.p + s.l * 9) * 0.012) % 1, y = opt.fire ? s.y - s.l * 0.55 : (s.y + s.l * 0.3) % 1;
        c.globalAlpha = Math.sin(Math.PI * clamp(s.l, 0, 1)) * (opt.fire ? 0.95 : 0.45); c.fillStyle = opt.fire ? 'hsl(' + (34 - s.l * 20) + ',95%,' + (68 - s.l * 22) + '%)' : '#d9d7ca';
        const z = (opt.fire ? 1.7 - s.l : 0.7 + (i % 3) * 0.5) * k; c.beginPath(); c.arc(x * W, y * H, Math.max(0.4, z), 0, 7); c.fill();
      });
      c.globalAlpha = 1; requestAnimationFrame(step);
    }
    watch(cv, v => { if (v && !live) { live = true; last = performance.now(); requestAnimationFrame(step); } else if (!v) live = false; });
  }
  particles($('#heroAsh'), { count: 46 });

  /* ---------- шапка і промовідео ---------- */
  const hero = $('#hero'), film = $('#film'), loop = $('#heroLoop'), promo = $('#promo'), promoBtn = $('#promoPlay');
  let heroSeen = true;
  watch(hero, v => { heroSeen = v; });
  watch(film, v => { if (calm || !v) loop.pause(); else loop.play().catch(() => {}); });
  const pick = p => typeof p === 'string' ? p : (p && (p[lang] || p.en || p.uk)) || '';
  const ytId = u => (u.match(/(?:youtu\.be\/|[?&]v=|\/embed\/|\/shorts\/)([\w-]{11})/) || [])[1];
  onLang.push(() => { const src = pick(CFG.PROMO_VIDEO); promoBtn.disabled = !src; $('#promoNote').textContent = t(src ? 'promoPlay' : 'promoSoon'); $('#promoPoster').src = pick(CFG.PROMO_POSTER); });
  let endPromo = null;
  onLang.push(() => { if (endPromo) endPromo(); });
  function playPromo() {
    const src = pick(CFG.PROMO_VIDEO), id = ytId(src), v = make(id ? 'iframe' : 'video'), bar = make('div', 'promo-bar'), x = make('button', 'act small', '<kbd class="keycap w" aria-hidden="true">Esc</kbd><span></span>');
    if (id) { v.src = 'https://www.youtube-nocookie.com/embed/' + id + '?autoplay=1&rel=0&playsinline=1&hl=' + lang; v.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'; v.allowFullscreen = true; v.referrerPolicy = 'strict-origin-when-cross-origin'; v.title = t('promoTitle'); const a = make('a', 'act small', '<kbd class="keycap" aria-hidden="true">↗</kbd><span></span>'); a.href = src; a.target = '_blank'; a.rel = 'noopener'; a.lastChild.textContent = t('promoTube'); bar.append(a); }
    else { v.src = src; v.controls = true; v.playsInline = true; }
    x.type = 'button'; x.lastChild.textContent = t('promoClose'); bar.append(x);
    const end = () => { endPromo = null; if (!id) v.pause(); v.remove(); bar.remove(); hero.classList.remove('playing'); removeEventListener('keydown', key); promoBtn.focus(); };
    const key = e => { if (e.key === 'Escape') end(); };
    x.addEventListener('click', end); addEventListener('keydown', key);
    hero.classList.add('playing'); promo.append(v, bar); if (!id) v.play().catch(() => {}); x.focus({ preventScroll: true }); endPromo = end;
  }
  promoBtn.addEventListener('click', playPromo);
  $$('[data-get]').forEach(a => { const u = CFG[a.dataset.get]; a.hidden = !u; if (u) a.href = u; });

  /* ---------- рюкзак ---------- */
  const ITEMS = { ac: { n: 'it_ac', cost: 200 }, el: { n: 'it_el', cost: 500 }, am: { n: 'it_am', cost: 500 } }, tip = $('#tip');
  let picked = 'el';
  function showItem(id, anim) {
    picked = id; const it = ITEMS[id];
    $('h3', tip).textContent = t(it.n); $('p', tip).textContent = t(it.n + '_d'); $('.tip-kg', tip).textContent = sec(0.5) + ' ' + t('bag_kg'); $('.tip-price', tip).innerHTML = it.cost + ' <i class="coup"></i>';
    $$('.item').forEach(b => { b.setAttribute('aria-pressed', String(b.dataset.item === id)); b.setAttribute('aria-label', t(ITEMS[b.dataset.item].n)); });
    if (anim) { tip.classList.remove('swap'); void tip.offsetWidth; tip.classList.add('swap'); }
  }
  $$('.item').forEach(b => ['pointerenter', 'focus', 'click'].forEach(ev => b.addEventListener(ev, () => { if (picked !== b.dataset.item) showItem(b.dataset.item, true); })));
  onLang.push(() => showItem(picked));

  /* ---------- сітка, форма, матеріал ---------- */
  $$('.stages').forEach(box => {
    const k = box.dataset.stages, R = 'media/render/' + k, name = k === 'gtr' ? 'm_gtr' : 'm_amp';
    box.innerHTML = '<div class="stage-pic"><img src="' + R + '-wire.webp" loading="lazy" alt=""><img class="clay" src="' + R + '-clay.webp" loading="lazy" alt=""><img class="final" src="' + R + '.webp" loading="lazy" alt="" data-alt="' + name + '">' +
      '<input type="range" min="-16" max="116" step="0.5" value="-16" data-aria="m_slider"><span class="stage-line a"></span><span class="stage-line b"></span><p class="stage-fact"><b></b><span data-t="m_tris"></span></p></div>' +
      '<div class="stage-tabs"><button type="button" data-t="m_final"></button><button type="button" data-t="m_clay"></button><button type="button" data-t="m_wire"></button></div>';
    const inp = $('input', box), [fin, clay, wire] = $$('.stage-tabs button', box), a = $('.a', box), b = $('.b', box); let x = -16, w = 13, touched = false, run = 0;
    onLang.push(() => { $('.stage-fact b', box).textContent = num(+box.dataset.tris); });
    function draw() {
      const l = x - w, r = x + w;
      $('.final', box).style.clipPath = 'inset(0 ' + clamp(100 - l, 0, 100) + '% 0 0)'; $('.clay', box).style.clipPath = 'inset(0 ' + clamp(100 - r, 0, 100) + '% 0 0)';
      a.style.left = l + '%'; b.style.left = r + '%'; a.hidden = l <= 0 || l >= 100; b.hidden = r <= 0 || r >= 100;
      fin.classList.toggle('on', l > 4); clay.classList.toggle('on', r > 4 && l < 96); wire.classList.toggle('on', r < 96); inp.value = x;
    }
    function go(tx, tw, ms) { const id = ++run, x0 = x, w0 = w, s = performance.now(); (function f(n) { if (id !== run) return; const q = calm ? 1 : clamp((n - s) / ms, 0, 1), e = 1 - Math.pow(1 - q, 3); x = lerp(x0, tx, e); w = lerp(w0, tw, e); draw(); if (q < 1) requestAnimationFrame(f); })(s); }
    inp.addEventListener('input', () => { touched = true; run++; x = +inp.value; w = 13; draw(); });
    fin.addEventListener('click', () => { touched = true; go(116, 13, 900); }); clay.addEventListener('click', () => { touched = true; go(50, 64, 900); }); wire.addEventListener('click', () => { touched = true; go(-16, 13, 900); });
    draw(); once($('.stage-pic', box), () => { if (!touched) go(56, 13, 2600); }, '0px 0px -30% 0px');
  });

  /* ---------- моделі, які можна крутити ---------- */
  $$('[data-turn]').forEach(cv => {
    const N = 48, k = cv.dataset.turn, c = cv.getContext('2d'), F = new Array(N); let at = 0, vis = false, free = !calm, last = 0, loaded = false;
    cv.width = +cv.dataset.w; cv.height = +cv.dataset.h; cv.style.aspectRatio = cv.width + '/' + cv.height;
    const draw = () => { const i = ((Math.round(at) % N) + N) % N; let f = F[i]; for (let j = 1; !f && j < N; j++) f = F[(i + j) % N] || F[(i - j + N) % N]; if (f) { c.clearRect(0, 0, cv.width, cv.height); c.drawImage(f, 0, 0, cv.width, cv.height); } cv.setAttribute('aria-valuenow', i); };
    function load() { if (loaded) return; loaded = true; const order = []; for (let s = 8; s >= 1; s = s >> 1) for (let i = 0; i < N; i += s) if (!order.includes(i)) order.push(i); let n = 0; const next = () => { const i = order[n++]; if (i === undefined) return; const im = new Image(); im.onload = () => { F[i] = im; draw(); next(); }; im.onerror = next; im.src = 'media/spin/' + k + '/' + String(i).padStart(2, '0') + '.webp'; }; for (let j = 0; j < 6; j++) next(); }
    once(cv, load, '900px 0px');
    const spin = now => { if (!vis || !free) return; at += Math.min(0.1, (now - last) / 1000) * 7; last = now; draw(); requestAnimationFrame(spin); };
    watch(cv, v => { const was = vis; vis = v; if (v && !was && free) { last = performance.now(); requestAnimationFrame(spin); } });
    let from = null; cv.addEventListener('pointerdown', e => { free = false; from = [e.clientX, at]; cv.setPointerCapture(e.pointerId); });
    cv.addEventListener('pointermove', e => { if (from) { at = from[1] - (e.clientX - from[0]) / 9; draw(); } });
    ['pointerup', 'pointercancel'].forEach(ev => cv.addEventListener(ev, () => { from = null; }));
    cv.addEventListener('keydown', e => { const d = { ArrowLeft: 1, ArrowRight: -1 }[e.key]; if (d) { e.preventDefault(); free = false; at += d; draw(); } });
    onLang.push(() => cv.setAttribute('aria-label', t('m_turn') + ': ' + t(k === 'amp' ? 'm_amp' : 'm_gtr')));
  });

  /* ---------- шторка «рендер / гра» ---------- */
  /* end: скільки триває кліп, poster: мить, яку видно до його завантаження; обидві половини одного кадру лежать у media/poster */
  const CLIPS = { guitar: { end: 5.8, poster: 3.33 }, amp: { end: 4.57, poster: 3.5 }, plug: { end: 3.7, poster: 1.8 }, put: { end: 3, poster: 0.37 }, tune: { end: 3.8, poster: 0.8 } };
  $$('.clip').forEach(box => {
    const k = box.dataset.clip, C = CLIPS[k];
    box.innerHTML = '<div class="clip-head"><h3 data-t="c_' + k + '"></h3><p data-t="c_' + k + '_d"></p></div>' +
      '<div class="wipe"><canvas width="1280" height="720"></canvas><input type="range" min="0" max="100" step="0.5" value="50" data-aria="w_drag"><span class="wipe-line"></span><span class="tag l" data-t="w_render"></span><span class="tag r" data-t="' + 'w_game' + '"></span></div>' +
        '<div class="clip-bar"><button type="button" class="act small"><kbd class="keycap" aria-hidden="true"></kbd><span class="vh"></span></button><div class="clip-line"><i></i></div><span class="clip-time"></span></div>';
    const wipe = $('.wipe', box), cv = $('canvas', wipe), g = cv.getContext('2d'), inp = $('input', wipe), line = $('.wipe-line', wipe), btn = $('.clip-bar button', box), bar = $('.clip-line i', box), time = $('.clip-time', box);
    const v = make('video'); v.muted = true; v.playsInline = true; v.loop = true; v.preload = 'none'; v.src = 'media/clips/' + k + '.mp4'; v.setAttribute('aria-hidden', 'true'); v.tabIndex = -1; v.style.cssText = 'position:absolute;width:2px;height:2px;opacity:0;pointer-events:none;left:0;top:0'; wipe.append(v);
    let p = 0.5, touched = false, want = !calm, vis = false, begun = performance.now();
    const still = ['game', 'render'].map(n => { const im = new Image(); im.onload = () => draw(); return [im, 'media/poster/' + k + '-' + n + '.webp']; });
    once(wipe, () => { still.forEach(s => { s[0].src = s[1]; }); v.preload = 'auto'; }, '800px 0px');
    let shown = false, size = 0; /* кліп уже видно: поки він перемотується на початок, на полотні лишається останній кадр, а не заставка */
    function draw() {
      fit(cv, 1920); if (size !== cv.width) { size = cv.width; shown = false; } const W = cv.width, H = cv.height, live = v.readyState >= 2 && (v.currentTime > 0 || !v.paused), cut = Math.round(p * W);
      if (live) { shown = true; const w = v.videoWidth, h = v.videoHeight / 2; g.drawImage(v, 0, 0, w, h - 2, 0, 0, W, H); if (cut) g.drawImage(v, 0, h + 1, w * cut / W, h - 2, 0, 0, cut, H); } /* у кліпі гра зверху, рендер знизу */
      else if (!shown && still[0][0].naturalWidth && still[1][0].naturalWidth) { const w = still[0][0].naturalWidth, h = still[0][0].naturalHeight; g.drawImage(still[0][0], 0, 0, W, H); if (cut) g.drawImage(still[1][0], 0, 0, w * cut / W, h, 0, 0, cut, H); }
      line.style.left = p * 100 + '%';
      const now = live || shown ? v.currentTime : C.poster; bar.style.width = clamp(now / C.end, 0, 1) * 100 + '%'; time.textContent = sec(now) + ' / ' + sec(C.end) + ' ' + t('w_sec');
    }
    const label = () => { const play = v.paused; $('.keycap', btn).innerHTML = play ? ICON.play : ICON.pause; $('.vh', btn).textContent = t(play ? 'w_play' : 'w_pause'); };
    function frame() { if (!vis) return; if (!touched && !calm) { p = 0.5 + 0.2 * Math.sin((performance.now() - begun) / 1900); inp.value = p * 100; } draw(); if (!v.paused || !touched) requestAnimationFrame(frame); else running = false; }
    let running = false; const start = () => { if (!running && vis) { running = true; requestAnimationFrame(frame); } };
    ['play', 'pause'].forEach(e => v.addEventListener(e, () => { label(); start(); })); ['seeked', 'loadeddata'].forEach(e => v.addEventListener(e, draw));
    watch(wipe, s => { vis = s; if (s) { if (want) v.play().catch(() => {}); start(); } else { v.pause(); running = false; } }, { threshold: 0.35 });
    inp.addEventListener('input', () => { touched = true; p = inp.value / 100; draw(); });
    inp.addEventListener('pointerdown', () => { touched = true; });
    btn.addEventListener('click', () => { want = v.paused; if (want) v.play().catch(() => {}); else v.pause(); });
    new ResizeObserver(draw).observe(cv); onLang.push(() => { label(); draw(); }); label();
  });

  /* стрілки під стрічками, які не вміщаються по ширині */
  $$('.reel').forEach(row => {
    const box = make('div', 'arrows', [-1, 1].map(d => '<button type="button" data-d="' + d + '" data-aria="' + (d < 0 ? 'w_prev' : 'w_next') + '"><kbd class="keycap" aria-hidden="true">' + (d < 0 ? '←' : '→') + '</kbd></button>').join('')), [prev, next] = $$('button', box);
    const upd = () => { const over = row.scrollWidth - row.clientWidth; box.hidden = over < 8; prev.disabled = row.scrollLeft < 4; next.disabled = row.scrollLeft > over - 4; };
    $$('button', box).forEach(b => b.addEventListener('click', () => row.scrollBy({ left: +b.dataset.d * row.clientWidth * 0.8, behavior: calm ? 'auto' : 'smooth' })));
    row.after(box); row.addEventListener('scroll', upd, { passive: true }); new ResizeObserver(upd).observe(row); addEventListener('load', upd);
  });

  /* ---------- запис із гри по колу: грає, лише коли його видно ---------- */
  $$('.loop').forEach(v => { onLang.push(() => v.setAttribute('aria-label', t(v.dataset.label))); if (calm) { v.controls = true; return; } once(v, () => { v.preload = 'auto'; }, '700px 0px'); watch(v, s => { if (s) v.play().catch(() => {}); else v.pause(); }, { threshold: 0.2 }); });

  /* ---------- блискавка під час викиду ---------- */
  if (!calm) { const b = $('#bleed'); let vis = false, timer = 0; const strike = () => { clearTimeout(timer); if (!vis) return; b.classList.remove('strike'); void b.offsetWidth; b.classList.add('strike'); timer = setTimeout(strike, 9000); }; watch(b, v => { vis = v; clearTimeout(timer); if (v) timer = setTimeout(strike, 500); }, { threshold: 0.45 }); }

  /* ---------- звук ---------- */
  let ac = null, out = null; const bufs = new Map();
  function audio() { if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); out = ac.createGain(); out.gain.value = 0.92; out.connect(ac.destination); } if (ac.state === 'suspended') ac.resume(); return ac; }
  /* звук у пам'ять ще до першого натискання; сторінка, відкрита просто файлом з диска, бере ті самі звуки з файлів .js поруч */
  function fromDisk(name) { return new Promise((ok, no) => { const s = make('script'); s.src = 'media/sound/' + name + '.js'; s.onerror = no; s.onload = () => { s.remove(); const q = atob(window.SOUND[name]), b = new Uint8Array(q.length); delete window.SOUND[name]; for (let i = 0; i < q.length; i++) b[i] = q.charCodeAt(i); ok(b.buffer); }; document.head.append(s); }); }
  function sound(name) {
    if (!bufs.has(name)) {
      const bytes = location.protocol === 'file:' ? fromDisk(name) : fetch('media/sound/' + name + '.mp3').then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); });
      bufs.set(name, bytes.then(b => new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(1, 1, 48000).decodeAudioData(b)).catch(e => { bufs.delete(name); throw e; }));
    }
    return bufs.get(name);
  }
  const state = { amp: 1 };

  /* уривок двома способами */
  const player = $('#player'), wave = $('#wave'), playBtn = $('#playBtn'), LOUD = window.PEAKS['kino-amp'], BARE = window.PEAKS['kino-bare'];
  let track = null, busy = false, failed = false, mix = 1, wraf = 0;
  async function openTrack(from) {
    const pair = await Promise.all(['kino-amp', 'kino-bare'].map(sound)), at = ac.currentTime + 0.04;
    const nodes = pair.map((buf, i) => { const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = buf; g.gain.value = (i === 0) === !!state.amp ? 1 : 0; s.connect(g).connect(out); s.start(at, from); return { s, g }; });
    nodes[0].s.onended = () => { if (track && track.nodes === nodes) stop(); };
    return { nodes, time: () => from + Math.max(0, ac.currentTime - at), amp: a => nodes.forEach((n, i) => n.g.gain.setTargetAtTime((i === 0) === !!a ? 1 : 0, ac.currentTime, 0.03)), end: () => nodes.forEach(n => { n.s.onended = null; try { n.s.stop(); } catch (e) { /* вже зупинено */ } }) };
  }
  async function start(from) { if (busy) return; stop(); song.stop(); busy = true; failed = false; audio(); words(); try { track = await openTrack(from || 0); } catch (e) { failed = true; } busy = false; if (track) track.amp(state.amp); words(); wake(); }
  function stop() { if (track) { track.end(); track = null; } words(); wake(); }
  const stopTrack = stop;
  function words() { $('span', playBtn).textContent = t(busy ? 's_wait' : failed ? 's_fail' : track ? 's_stop' : 's_play'); $('.keycap', playBtn).innerHTML = track ? ICON.pause : ICON.play; $$('[data-amp]').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.amp === state.amp))); }
  function drawWave() {
    const k = fit(wave), c = wave.getContext('2d'), W = wave.width, H = wave.height, a = LOUD.v, b = BARE.v, n = a.length, step = W / n, now = track ? track.time() / LOUD.dur : 0;
    c.clearRect(0, 0, W, H); mix += (state.amp - mix) * (calm ? 1 : 0.14);
    for (let i = 0; i < n; i++) { const full = a[i] / 0.4, h = clamp(lerp(b[i], a[i], mix) / 0.4, 0.012, 1) * H * 0.86, g = clamp(full, 0.012, 1) * H * 0.86; c.fillStyle = '#23261f'; c.fillRect(i * step + step * 0.2, (H - g) / 2, step * 0.6, g); c.fillStyle = track && i / n < now ? '#e09232' : '#d2d0c4'; c.fillRect(i * step + step * 0.2, (H - h) / 2, step * 0.6, h); }
    if (track) { c.fillStyle = '#ecebe0'; c.fillRect(now * W - k, 0, 2 * k, H); }
  }
  function wake() { if (!wraf) wraf = requestAnimationFrame(function f() { wraf = 0; drawWave(); if (track || Math.abs(mix - state.amp) > 0.004) wraf = requestAnimationFrame(f); }); }
  playBtn.addEventListener('click', () => { if (track) stop(); else start(0); });
  wave.addEventListener('click', e => { const r = wave.getBoundingClientRect(); start(clamp((e.clientX - r.left) / r.width, 0, 0.98) * LOUD.dur); });
  $$('[data-amp]').forEach(b => b.addEventListener('click', () => { state.amp = +b.dataset.amp; if (track) track.amp(state.amp); words(); wake(); if (guitar.name) guitar.load(); }));
  new ResizeObserver(wake).observe(wave); onLang.push(words);

  /* окремі струни: шість акордів по шість струн в одному файлі. З комбіком на кожну сім секунд і безшовна петля, без нього чотири: нота гасне сама */
  const CHORDS = ['C', 'G', 'Dm', 'Am', 'Em', 'F'], board = $('#board6'), area = $('#strings'), scv = $('canvas', area), down = new Set();
  const guitar = { chord: 3, buf: null, name: '', bus: null, wave: null, voices: [], amp: new Array(6).fill(0) };
  const slot = (c, s) => 0.5 + (guitar.name === 'str-kino' ? 7 : 4) * (c * 6 + s);
  guitar.load = async function () {
    const n = state.amp ? 'str-kino' : 'str-bare'; if (guitar.name === n) return;
    for (let i = 0; i < 6; i++) damp(i, 0.08);
    guitar.name = n; guitar.buf = null; board.classList.add('wait');
    try { const b = await sound(n); if (guitar.name === n) { guitar.buf = b; board.classList.remove('wait'); down.forEach(pluck); } } catch (e) { if (guitar.name === n) guitar.name = ''; }
  };
  const onset = {}; /* справжній початок щипка: у стисненому файлі він трохи зсувається */
  function startOf(c, s) { const id = guitar.name + c + s; if (id in onset) return onset[id]; const b = guitar.buf, d = b.getChannelData(0), r = b.sampleRate, i0 = Math.floor((slot(c, s) - 0.03) * r), i1 = Math.floor((slot(c, s) + 0.25) * r); let top = 0; for (let i = i0; i < i1; i++) top = Math.max(top, Math.abs(d[i])); let i = i0; while (i < i1 && Math.abs(d[i]) < top * 0.06) i++; return (onset[id] = Math.max(0, i / r - 0.003)); }

  /* Вібрато, як у рушії мода: спершу чиста нота, за чверть секунди палець починає розгойдувати струну, усе ширше і трохи швидше. CENTS: розмах на кожній струні в сотих частках півтону. */
  const CENTS = [46, 46, 44, 38, 32, 28], WAIT = 0.24, GROW = 0.85, RING = [1.2, 1.35, 1.6, 2, 2.4, 2.8]; /* RING: як довго нота дозвучує після відпускання, с */
  function vibrato(s, src, g, n) {
    const osc = ac.createOscillator(), mid = ac.createConstantSource(), rise = ac.createGain(), hand = ac.createGain(), loud = ac.createGain(), at = n + WAIT;
    const deep = (Math.pow(2, CENTS[s] * (0.9 + Math.random() * 0.2) / 1200) - 1) / 2;
    guitar.wave = guitar.wave || ac.createPeriodicWave(new Float32Array([0, -1]), new Float32Array([0, 0]), { disableNormalization: true });
    osc.setPeriodicWave(guitar.wave); osc.frequency.setValueAtTime(4.3, at); osc.frequency.linearRampToValueAtTime(5.3, at + GROW); mid.offset.value = 0.64;
    rise.gain.setValueAtTime(0, n); rise.gain.setValueCurveAtTime(Float32Array.from({ length: 33 }, (_, i) => { const u = i / 32; return deep * u * u * (3 - 2 * u); }), at, GROW);
    loud.gain.value = 2.5; osc.connect(rise); mid.connect(rise); rise.connect(hand); hand.connect(src.playbackRate); hand.connect(loud).connect(g.gain); osc.start(at); mid.start(at);
    src.onended = () => { osc.stop(); mid.stop(); g.disconnect(); };
    return hand;
  }
  function pluck(s) {
    audio(); song.stop(); if (!guitar.buf) { guitar.load(); return; }
    if (!guitar.bus) { const q = guitar.bus = ac.createDynamicsCompressor(); q.threshold.value = -5; q.knee.value = 4; q.ratio.value = 14; q.attack.value = 0.002; q.release.value = 0.18; q.connect(out); }
    damp(s, 0.015); guitar.amp[s] = 1; $$('button', area)[s].classList.add('ring');
    const n = ac.currentTime + 0.005, c = guitar.chord, src = ac.createBufferSource(), g = ac.createGain(), full = guitar.name === 'str-kino', at = startOf(c, s);
    src.buffer = guitar.buf; g.gain.value = full ? 0.9 : 1.5; src.connect(g).connect(guitar.bus);
    if (full) { src.loop = true; src.loopStart = slot(c, s) + 2.23; src.loopEnd = src.loopStart + window.PEAKS.loops[c * 6 + s]; src.start(n, at); } else src.start(n, at, 3.5);
    guitar.voices[s] = { g, src, full, hand: vibrato(s, src, g, n), from: n, held: true }; sWake();
  }
  /* клавішу відпущено: вібрато завмирає, нота дозвучує сама */
  function release(s) { const v = guitar.voices[s]; if (!v || !v.held) return; const n = ac.currentTime; v.held = false; v.hand.gain.setTargetAtTime(0, n, 0.09); if (v.full) { v.g.gain.setTargetAtTime(0, n, RING[s]); v.src.stop(n + RING[s] * 8); } }
  function damp(s, time) { const v = guitar.voices[s]; if (!v) return; const n = ac.currentTime; v.held = false; v.hand.gain.setTargetAtTime(0, n, time); v.g.gain.cancelScheduledValues(n); v.g.gain.setTargetAtTime(0, n, time); try { v.src.stop(n + time * 9); } catch (e) { /* вже стихло */ } guitar.voices[s] = null; if (time > 0.05) guitar.amp[s] = Math.min(guitar.amp[s], 0.25); }
  function strum() { for (let i = 0; i < 6; i++) setTimeout(() => { pluck(5 - i); release(5 - i); }, i * 26); }

  for (let i = 0; i < 6; i++) { const b = make('button', '', '<kbd class="keycap" aria-hidden="true">' + (i + 1) + '</kbd>'); b.type = 'button'; b.style.top = i * 100 / 6 + '%'; b.style.height = 100 / 6 + '%'; b.addEventListener('click', e => { if (e.detail === 0) { pluck(i); release(i); } }); area.append(b); }
  let finger = null; const row = e => { const r = area.getBoundingClientRect(); return clamp(Math.floor((e.clientY - r.top) / r.height * 6), 0, 5); };
  area.addEventListener('pointerdown', e => { if (e.button) return; finger = row(e); area.setPointerCapture(e.pointerId); pluck(finger); });
  area.addEventListener('pointermove', e => { if (finger === null) return; const s = row(e); while (finger !== s) { release(finger); finger += Math.sign(s - finger); pluck(finger); } });
  ['pointerup', 'pointercancel'].forEach(ev => area.addEventListener(ev, () => { if (finger !== null) release(finger); finger = null; }));
  area.addEventListener('contextmenu', e => e.preventDefault());
  let sraf = 0; function sWake() { if (!sraf) sraf = requestAnimationFrame(drawStrings); }
  function drawStrings(now) {
    sraf = 0; const k = fit(scv), c = scv.getContext('2d'), W = scv.width, H = scv.height, x0 = 50 * k; let live = false; c.clearRect(0, 0, W, H);
    for (let i = 0; i < 6; i++) {
      const y = H * (i + 0.5) / 6, a = guitar.amp[i], th = (1 + i * 0.52) * k; if (a > 0.01) live = true; const v = guitar.voices[i], held = v && v.held && ac.currentTime - v.from, sway = held > WAIT ? clamp((held - WAIT) / GROW, 0, 1) * (v.full ? 1 : clamp(a * 4, 0, 1)) * Math.sin((held - WAIT) * 30) * 3.4 * k : 0; guitar.amp[i] = held && v.full ? Math.max(a * 0.978, 0.3) : a * 0.978; if (a <= 0.02 && a > 0) { guitar.amp[i] = 0; $$('button', area)[i].classList.remove('ring'); }
      c.strokeStyle = '#0009'; c.lineWidth = th; c.beginPath(); c.moveTo(x0, y + 5 * k); c.lineTo(W, y + 5 * k); c.stroke();
      c.strokeStyle = a > 0.03 ? 'rgb(' + Math.round(lerp(176, 240, a)) + ',' + Math.round(lerp(172, 168, a)) + ',' + Math.round(lerp(158, 84, a)) + ')' : '#b0ac9e'; c.lineWidth = th; c.beginPath();
      for (let q = 0; q <= 60; q++) { const u = q / 60, yy = y + Math.sin(u * Math.PI) * sway + Math.sin(u * Math.PI) * Math.sin(now / (9 + i * 2.4)) * a * 9 * k + Math.sin(u * Math.PI * 3) * Math.sin(now / 7) * a * 2.4 * k; if (q) c.lineTo(lerp(x0, W, u), yy); else c.moveTo(x0, yy); } c.stroke();
    }
    if (live) sWake();
  }
  new ResizeObserver(sWake).observe(scv);

  /* колесо акордів, як у грі */
  const NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg'); svg.setAttribute('viewBox', '-112 -112 224 224');
  const sectors = CHORDS.map((n, i) => {
    const a0 = (i * 60 - 118) * Math.PI / 180, a1 = (i * 60 - 62) * Math.PI / 180, am = (a0 + a1) / 2, pt = (r, a) => (r * Math.cos(a)).toFixed(1) + ' ' + (r * Math.sin(a)).toFixed(1), g = document.createElementNS(NS, 'g');
    g.setAttribute('role', 'radio'); g.setAttribute('aria-label', n); g.innerHTML = '<path d="M' + pt(108, a0) + 'A108 108 0 0 1 ' + pt(108, a1) + 'L' + pt(36, a1) + 'A36 36 0 0 0 ' + pt(36, a0) + 'Z"/><circle cx="' + pt(76, am).replace(' ', '" cy="') + '" r="21"/><text x="' + pt(76, am).replace(' ', '" y="') + '">' + n + '</text>';
    g.addEventListener('click', () => { choose(i); strum(); }); g.addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: 5, ArrowUp: 5 }[e.key]; if (d) { e.preventDefault(); choose((i + d) % 6); sectors[guitar.chord].focus(); } if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); choose(i); strum(); } }); svg.append(g); return g;
  });
  svg.insertAdjacentHTML('beforeend', '<circle class="hub" r="30"/>'); $('#wheel').append(svg);
  function choose(i) { guitar.chord = i; sectors.forEach((g, j) => { g.setAttribute('aria-checked', String(j === i)); g.setAttribute('tabindex', j === i ? '0' : '-1'); }); }
  choose(3);
  onLang.push(() => $$('button', area).forEach((b, i) => b.setAttribute('aria-label', t('str_aria') + ' ' + (i + 1))));
  once(board, () => guitar.load(), '900px 0px');
  let boardSeen = false; const quiet = () => { down.clear(); finger = null; for (let i = 0; i < 6; i++) damp(i, 0.2); };
  watch(board, v => { boardSeen = v; if (!v) quiet(); }, { threshold: 0.25 }); addEventListener('blur', quiet);
  const digit = e => { const m = /^(?:Digit|Numpad)([1-6])$/.exec(e.code); return m ? +m[1] - 1 : -1; };
  addEventListener('keydown', e => {
    if (e.ctrlKey || e.altKey || e.metaKey || e.repeat || $('dialog[open]')) return;
    if (heroSeen && scrollY < innerHeight * 0.5 && e.code === 'KeyF' && !hero.classList.contains('playing')) { $('#add').scrollIntoView(); return; }
    if (!boardSeen) return; const s = digit(e); if (s >= 0) { e.preventDefault(); down.add(s); pluck(s); }
  });
  addEventListener('keyup', e => { const s = digit(e); if (s >= 0) { down.delete(s); release(s); } });

  /* ---------- пісня на клавіатурі: дані в song.js, звук один файл ---------- */
  const song = (() => {
    const S = window.SONG, kb = $('#kb'), btn = $('#songBtn'), line = $('#songLine'), K = {};
    /* ряди клавіатури: [напис, ширина, назва в даних]. Порожній напис: проміжок. far: клавіша, якої немає на вузькому екрані */
    const far = true, dim = (s, w) => s.split(' ').map(c => [c, w || 1]);
    const ROWS = [
      [['Esc', 1, 0, far], ['', 1, 0, far], ['F1', 1, 'F1'], ['F2', 1, 'F2'], ['F3', 1, 'F3'], ['F4', 1, 'F4'], ['', .5, 0, far], ['F5', 1, 'F5'], ['F6', 1, 'F6'], ['F7', 1, 0, far], ['F8', 1, 0, far], ['', .5, 0, far], ['F9', 1, 0, far], ['F10', 1, 0, far], ['F11', 1, 0, far], ['F12', 1, 0, far], ['', 3.5, 0, 'near']],
      [['`', 1, 0, far], ['1', 1, '1'], ['2', 1, '2'], ['3', 1, '3'], ['4', 1, '4'], ['5', 1, '5'], ['6', 1, '6'], ['', .5, 0, 'near'], ['7', 1, 0, far], ['8', 1, 0, far], ['9', 1, 0, far], ['0', 1, '0'], ['−', 1, '-'], ['=', 1, '='], ['Backspace', 2, 0, far]],
      [['Tab', 1.5, 'Tab'], ...dim('Q W E R T Y U I'), ...dim('O P [ ]').map(k => [...k, 0, far]), ['\\', 1.5, 0, far]],
      [['Caps', 1.75], ...dim('A S D F G H J K L ; \''), ['Enter', 2.25]].map(k => [k[0], k[1], 0, 'row']),
      [['Shift', 2.25], ...dim('Z X C V B N M , . /'), ['Shift', 2.75]].map(k => [k[0], k[1], 0, 'row']),
      [['Ctrl', 1.25], ['Win', 1.25], ['Alt', 1.25], [' ', 6.25], ['Alt', 1.25], ['Win', 1.25], ['Menu', 1.25], ['Ctrl', 1.25]].map(k => [k[0], k[1], 0, 'row'])
    ];
    const SETS = [['C', 'G', 'Dm', 'Am', 'Em', 'F'], ['A', 'E', 'Bm', 'F♯m', 'C♯m', 'D']];
    ROWS.forEach(r => {
      const row = make('div', 'kb-row' + (r[0][3] === 'row' ? ' far' : ''));
      r.forEach(([text, w, id, hide]) => { const k = make('span', (text ? 'k' : 'gap') + (id ? '' : ' off') + (hide === true ? ' far' : hide === 'near' ? ' near' : '')); k.style.flexGrow = w; if (text) { const b = make('b'); b.textContent = text; k.append(b); } if (/^F[1-6]$/.test(id)) k.append(make('small')); if (id) K[id] = k; row.append(k); });
      kb.append(row);
    });
    let run = null, wait = false, bad = false, raf = 0, tab = null; const over = Math.max(...S.keys.map(k => k[2]));
    const names = second => { if (second === tab) return; tab = second; SETS[second ? 1 : 0].forEach((n, i) => { $('small', K['F' + (i + 1)]).textContent = n; }); };
    const last = (list, now) => { let v = null; list.forEach(x => { if (x[0] <= now) v = x[1]; }); return v; };
    function paint(now) {
      const on = new Set(); S.keys.forEach(([k, a, b]) => { if (now >= a && now < b) on.add(k); });
      Object.keys(K).forEach(k => K[k].classList.toggle('on', on.has(k))); names(on.has('Tab'));
      const tune = last(S.tune, now) || 0, chord = now < over ? last(S.chords, now) : null;
      $('#songTune').textContent = String(tune).replace('-', '−'); $('#songChord').textContent = chord || '–'; $('i', line).style.width = clamp(now / S.dur, 0, 1) * 100 + '%';
    }
    function words() { $('span', btn).textContent = t(wait ? 's_wait' : bad ? 's_fail' : run ? 's_stop' : 'song_play'); $('.keycap', btn).innerHTML = run ? ICON.pause : ICON.play; }
    function frame() { raf = 0; if (!run) return; paint(run.from + Math.max(0, ac.currentTime - run.at - (ac.outputLatency || 0))); raf = requestAnimationFrame(frame); }
    function stop() { if (run) { const s = run.src; run = null; s.onended = null; try { s.stop(); } catch (e) { /* вже зупинено */ } paint(-1); words(); } }
    async function play(from) {
      if (wait) return; stop(); stopTrack(); for (let i = 0; i < 6; i++) damp(i, 0.08); audio(); wait = true; bad = false; words();
      try { const buf = await sound('song'), src = ac.createBufferSource(); src.buffer = buf; src.connect(out); run = { src, from, at: ac.currentTime + 0.05 }; src.start(run.at, from); src.onended = stop; } catch (e) { bad = true; }
      wait = false; words(); if (run && !raf) raf = requestAnimationFrame(frame);
    }
    btn.addEventListener('click', () => { if (run) stop(); else play(0); });
    line.addEventListener('click', e => { const r = line.getBoundingClientRect(); play(clamp((e.clientX - r.left) / r.width, 0, 0.98) * S.dur); });
    const mark = make('b'); mark.style.left = S.start / S.dur * 100 + '%'; line.append(mark); /* тут настроювання закінчується і починається пісня */
    once(kb, () => { sound('song').catch(() => {}); }, '700px 0px'); onLang.push(words); names(false); paint(-1);
    return { stop };
  })();

  /* ---------- канал і соцмережі ---------- */
  $$('[data-yt]').forEach(a => { let u = CFG.YOUTUBE; if (/^https:\/\/(www\.)?youtube\.com\//.test(u)) u += (u.includes('?') ? '&' : '?') + 'utm_source=journal&utm_medium=button&utm_campaign=guitar_mod&utm_content=' + a.dataset.yt + (a.dataset.yt === 'header' ? '' : '&sub_confirmation=1'); a.href = u; });
  const NETS = [
    ['YouTube', CFG.YOUTUBE, 'M21.6 7.200a2.500 2.500 0 0 0-1.770-1.780C18.270 5 12 5 12 5s-6.270 0-7.830.420A2.500 2.500 0 0 0 2.400 7.200 26 26 0 0 0 2 12a26 26 0 0 0 .4 4.800 2.500 2.500 0 0 0 1.770 1.780C5.730 19 12 19 12 19s6.270 0 7.830-.420a2.500 2.500 0 0 0 1.770-1.780A26 26 0 0 0 22 12a26 26 0 0 0-.4-4.800zM10 15V9l5.200 3z'],
    ['Nexus Mods', CFG.NEXUS_PROFILE, 'M17.376 0c-.993 0-2.18.686-2.907 1.182-1.676-.36-4.036-.545-6.787.635-1.365-.513-2.425-.562-3.32-.488a2.16 2.16 0 0 0-1.27.429c-.33.22-2.788 2.69-3.069 4.652C-.15 7.508.68 8.932 1.218 9.718c-.44 1.76-.2 4.572.517 6.188-.353 1.041-.713 2.089-.664 3.205.01.584.061 1.188.398 1.684C1.72 21.19 4.528 24 6.545 24c.957 0 1.93-.428 3.07-1.24 2.16.383 4.402.348 6.448-.532 2.573 1.001 4.224.625 4.84.162.587-.457 2.826-2.915 3.07-4.622.1-.672-.023-1.638-1.226-3.397a10.983 10.983 0 0 0-.501-6.455c.396-1.069.673-2.188.59-3.337-.015-.68-.221-1.167-.487-1.507-.209-.335-2.415-2.39-4.028-2.91A3.105 3.105 0 0 0 17.376 0m-.03 2.082c.65.015 2.155 1.093 3.01 1.906l.355.34c-.959-.163-2.125.428-3.26 1.55a10.28 10.28 0 0 0-1.358 1.595c-.28.384-.517.768-.753 1.285l1.18.635-3.895 1.477-1.122-4.18 1.033.547c1.358-3.102 2.524-3.973 3.232-4.416h.015a5.12 5.12 0 0 1 1.49-.724zM12 3.065a8.932 8.932 0 0 1 2.22.279 7.67 7.67 0 0 0-.42.488 8.403 8.403 0 0 0-1.8-.196 8.336 8.336 0 0 0-5.897 2.432 7.86 7.86 0 0 1-.37-.433A8.905 8.905 0 0 1 12 3.065m-7.076.305c.71-.002 1.309.127 2.2.466a9.526 9.526 0 0 0-1.713 1.337c-.327-.542-.624-1.156-.488-1.803m-.606.042c-.162.96.428 2.126 1.55 3.264.457.487 1.003.945 1.594 1.358.383.281.767.517 1.283.754l.62-1.182 1.49 3.914-4.176 1.122.546-1.033c-3.099-1.36-3.969-2.526-4.412-3.235v-.015a5.144 5.144 0 0 1-.723-1.491l-.015-.074c.015-.65 1.092-2.156 1.904-3.013Zm16.035 1.483a1.259 1.259 0 0 1 .26.015l.14.023a5.05 5.05 0 0 1-.13 1.137v.015c-.1.383-.228.765-.377 1.148a9.526 9.526 0 0 0-1.346-1.776c.547-.357 1.051-.546 1.453-.562M18.43 5.8a8.903 8.903 0 0 1 2.506 6.2 8.937 8.937 0 0 1-.27 2.183 7.658 7.658 0 0 0-.488-.425A8.407 8.407 0 0 0 20.364 12 8.334 8.334 0 0 0 18 6.173a7.904 7.904 0 0 1 .429-.373M3.315 9.905c.157.148.319.29.488.425A8.417 8.417 0 0 0 3.636 12c0 2.248.887 4.286 2.327 5.788a8.11 8.11 0 0 1-.426.376A8.902 8.902 0 0 1 3.065 12a8.937 8.937 0 0 1 .25-2.095m13.988 1.541-.546 1.034c3.098 1.359 3.969 2.526 4.412 3.235v.014c.34.488.575.99.723 1.492l.014.074c-.014.65-1.092 2.156-1.903 3.013l-.34.354c.163-.96-.427-2.127-1.549-3.264a10.298 10.298 0 0 0-1.594-1.359 7.008 7.008 0 0 0-1.283-.753l-.605 1.152-1.505-3.87zm-6.006 1.684 1.121 4.18-1.033-.547c-1.357 3.102-2.523 3.973-3.231 4.416h-.015c-.487.34-.989.576-1.49.724l-.074.015c-.65-.015-2.154-1.093-3.01-1.906l-.354-.34c.959.163 2.124-.428 3.26-1.55.488-.458.945-1.004 1.358-1.595.28-.384.517-.768.753-1.285l-1.166-.635ZM3.72 16.663A9.526 9.526 0 0 0 5.086 18.5c-.697.47-1.33.665-1.777.59l-.138-.024c0-.367.038-.748.128-1.137v-.015c.11-.417.254-.835.42-1.252m14.131 1.314c.129.14.253.283.372.43A8.904 8.904 0 0 1 12 20.936a8.932 8.932 0 0 1-2.282-.296 7.757 7.757 0 0 0 .417-.487 8.335 8.335 0 0 0 7.716-2.175m.696.889c.43.666.607 1.267.534 1.698l-.023.138a5.034 5.034 0 0 1-1.136-.128h-.014a10.718 10.718 0 0 1-1.114-.366 9.526 9.526 0 0 0 1.753-1.342', '-3 -3 30 30'],
    ['TikTok', CFG.TIKTOK, 'M16.6 5.82A4.28 4.28 0 0 1 15.54 3h-3.09v12.4a2.59 2.59 0 0 1-2.59 2.5c-1.42 0-2.6-1.16-2.6-2.6 0-1.72 1.66-3.01 3.37-2.48V9.66c-3.45-.46-6.47 2.22-6.47 5.64 0 3.33 2.76 5.7 5.69 5.7 3.14 0 5.69-2.55 5.69-5.7V9.01a7.35 7.35 0 0 0 4.3 1.38V7.3s-1.88.09-3.24-1.48z'],
    ['Instagram', CFG.INSTAGRAM, 'M7.5 3h9A4.5 4.5 0 0 1 21 7.5v9a4.5 4.5 0 0 1-4.5 4.5h-9A4.5 4.5 0 0 1 3 16.5v-9A4.5 4.5 0 0 1 7.500 3zm.2 1.900A2.8 2.8 0 0 0 4.900 7.700v8.600a2.800 2.800 0 0 0 2.800 2.800h8.600a2.800 2.800 0 0 0 2.800-2.800V7.700a2.800 2.800 0 0 0-2.800-2.800zM12 7.600a4.400 4.400 0 1 1 0 8.800 4.400 4.400 0 0 1 0-8.800zm0 1.800a2.600 2.600 0 1 0 0 5.200 2.600 2.600 0 0 0 0-5.200zM16.700 6.200a1.100 1.100 0 1 1 0 2.200 1.100 1.100 0 0 1 0-2.200z'],
    ['Facebook', CFG.FACEBOOK, 'M13.5 21v-8.2h2.75l.41-3.2H13.5V7.56c0-.92.26-1.55 1.58-1.55h1.69V3.14A22.6 22.6 0 0 0 14.3 3c-2.44 0-4.11 1.49-4.11 4.22V9.6H7.43v3.2h2.76V21z'],
    ['Reddit', CFG.REDDIT, 'M21.5 12.1a2.1 2.1 0 0 0-3.55-1.5 10.300 10.300 0 0 0-5.4-1.7l.92-4.300 2.980.630a1.500 1.500 0 1 0 .17-.98l-3.500-.74a.5.5 0 0 0-.59.380L11.500 8.880a10.400 10.400 0 0 0-5.480 1.700 2.100 2.100 0 1 0-2.300 3.430c-.03.2-.04.400-.04.610 0 3.100 3.720 5.630 8.320 5.630s8.320-2.520 8.320-5.630c0-.2-.02-.4-.04-.600a2.100 2.100 0 0 0 1.220-1.920zM7.300 13.600a1.450 1.450 0 1 1 2.900 0 1.450 1.450 0 0 1-2.900 0zm8.050 3.880c-.99.980-2.880 1.060-3.440 1.060s-2.450-.08-3.440-1.060a.37.37 0 0 1 .53-.53c.62.620 1.960.850 2.910.850s2.290-.23 2.920-.85a.37.37 0 0 1 .52.530zm-.27-2.430a1.450 1.450 0 1 1 0-2.900 1.450 1.450 0 0 1 0 2.900z']
  ];
  const social = $('#social'); social.dataset.aria = 'social';
  NETS.forEach(([name, url, d, box]) => { if (!url) return; const li = make('li'), a = make('a', '', '<svg viewBox="' + (box || '0 0 24 24') + '" width="22" height="22" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="' + d + '"/></svg>'); a.href = url; a.target = '_blank'; a.rel = 'noopener'; a.setAttribute('aria-label', name + ', Ambispot'); a.title = name; li.append(a); social.append(li); });

  /* ---------- перегляд кадрів на весь екран ---------- */
  const dlg = $('#box'), pic = $('.box-pic', dlg), big = $('img', pic), zooms = $$('.zoom'); let shown = 0;
  function show(i) { shown = (i + zooms.length) % zooms.length; const im = $('img', zooms[shown]); pic.classList.remove('full'); big.src = im.currentSrc || im.src; big.alt = im.alt; $('figcaption', dlg).textContent = $('figcaption', zooms[shown].parentNode).textContent; }
  zooms.forEach((z, i) => z.addEventListener('click', () => { show(i); dlg.showModal(); }));
  $$('[data-go]', dlg).forEach(b => b.addEventListener('click', () => { if (b.dataset.go === '0') dlg.close(); else show(shown + +b.dataset.go); }));
  dlg.addEventListener('keydown', e => { if (e.key === 'ArrowRight') show(shown + 1); if (e.key === 'ArrowLeft') show(shown - 1); });
  pic.addEventListener('click', e => { if (e.target !== big) { dlg.close(); return; } const r = big.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height; if (pic.classList.toggle('full')) { pic.scrollLeft = big.offsetWidth * x - pic.clientWidth / 2; pic.scrollTop = big.offsetHeight * y - pic.clientHeight / 2; } });
  dlg.addEventListener('close', () => { big.removeAttribute('src'); });

  setLang(lang); layout(); addEventListener('load', layout);
})();
