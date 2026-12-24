// The boards run here as their own Paper code. A stage holds one live board inside a device screen and turns it into
// the next board the way the product does. The frame never goes in and out: north's ring, the globe, the space's name,
// the toolbar, the composer and the conversation hold still. What leaves recedes all the way out first, and only then
// does what is new arrive, from depth: opacity and blur, never a slide and never a scale.
const EASE = { camera: 'cubic-bezier(.4,0,.1,1)', settle: 'cubic-bezier(.2,0,0,1)', soft: 'cubic-bezier(.4,0,.6,1)', water: 'cubic-bezier(.3,0,.1,1)', tactile: 'cubic-bezier(.2,0,0,1)' };
const T = { leave: 150, enter: 320, gap: 10, step: 12, sky: 460, turn: 280, unfold: 260, focus: 200, camera: 760 };
const BD = window.BD || {};
const _tpl = document.createElement('template');
const parseHTML = html => { _tpl.innerHTML = html; return document.importNode(_tpl.content.firstElementChild, true); };
const parseBoard = key => parseHTML(BD[key].html);
const _px = v => { const f = parseFloat(v); return isNaN(f) ? null : f; };
const _sig = n => n.outerHTML.replace(/ class="[^"]*"/g, '');
const _glass = e => !!(e.style && (e.style.backdropFilter || e.style.webkitBackdropFilter));
const _unit = e => { const sg = e.closest && e.closest('.stage'); return sg ? Math.min(parseFloat(sg.dataset.u), 2.2) : 1; };
const _rgb = c => (String(c).match(/[\d.]+/g) || [255, 255, 255]).slice(0, 3).map(Number);
// the deck's own clock. it runs only while the page is really being drawn, so when the window is covered, hidden or held
// everything stops together and picks up together, and a screen can never run ahead of the film beside it
const DK = { t: 0, last: performance.now(), n: 0, hold: false, jobs: new Set() };
(function beat() {
  requestAnimationFrame(beat);
  const now = performance.now(), d = now - DK.last; DK.last = now; DK.n++;
  if (DK.hold) return;
  DK.t += Math.min(d, 250);
  for (const j of [...DK.jobs]) { if (j.at > DK.t || !DK.jobs.has(j)) continue; if (j.every) j.at = Math.max(j.at + j.every, DK.t); else DK.jobs.delete(j); try { j.fn(); } catch (e) { console.error(e); } }
})();
const after = (ms, fn) => { const j = { at: DK.t + ms, fn }; DK.jobs.add(j); return () => DK.jobs.delete(j); };
const repeat = (ms, fn) => { const j = { at: DK.t + ms, fn, every: ms }; DK.jobs.add(j); return () => DK.jobs.delete(j); };
// nobody is drawing the page: things then change without their motion, so what is on screen is always a finished slide
const asleep = () => document.hidden || (DK.n > 5 && performance.now() - DK.last > 700);
const sleep = ms => new Promise(r => after(ms, r));
// a phone draws less at once: nothing inside a screen is blurred while it moves, so every move keeps its frames
const LITE = matchMedia('(pointer: coarse)').matches || Math.min(innerWidth, innerHeight) < 560 || /[?&]lite/.test(location.search);
if (LITE) document.documentElement.classList.add('lite');
const inStage = e => !!(e.closest && e.closest('.stage'));

// ---- films ----
// every film in the deck is decoded once, off to the side, and painted onto the pictures that show it. so a film on two screens is
// one film, it opens on its first frame every time its slide comes up, it never flashes when a screen is rebuilt around it, and
// the end of a loop shows no gap. a film is never pulled forward to catch up with anything: the screens beside it follow it
const FILMS = (() => {
  const all = new Map(); let bay = null;
  const get = name => { let f = all.get(name); if (f) return f; f = { name, v: null, spots: new Set(), on: false, manual: false, once: false, stopAt: 0, first: null, n: -1, began: 0 }; all.set(name, f);
    const im = new Image(); im.onload = () => { f.first = im; f.spots.forEach(s => { if (!s.done) paint(s, im); }); }; im.src = 'vid/' + name + '.webp?v=' + VER; return f; };
  const load = name => { const f = get(name); if (f.v || STILL) return f; if (!bay) { bay = document.createElement('div'); bay.setAttribute('aria-hidden', 'true'); bay.style.cssText = 'position:fixed;left:0;top:0;width:2px;height:2px;overflow:hidden;opacity:.01;pointer-events:none;z-index:-1'; document.body.appendChild(bay); }
    const v = f.v = document.createElement('video'); v.muted = v.defaultMuted = v.playsInline = true; v.loop = !f.once; ['muted', 'playsinline', 'disableremoteplayback', 'disablepictureinpicture'].forEach(a => v.setAttribute(a, '')); v.tabIndex = -1; v.preload = 'auto'; v.style.cssText = 'position:absolute;left:0;top:0;width:2px;height:2px;opacity:1'; v.src = 'vid/' + name + '.mp4?v=' + VER; bay.appendChild(v); return f; };
  // a phone holds only a few films at a time
  const drop = f => { if (!f.v || f.on) return; f.v.pause(); f.v.removeAttribute('src'); f.v.load(); f.v.remove(); f.v = null; };
  const size = s => { const q = s.c.getBoundingClientRect(), d = Math.min(window.devicePixelRatio || 1, 2), w = q.width > 2 ? q.width * d : s.c.offsetWidth, h = q.height > 2 ? q.height * d : s.c.offsetHeight, k = Math.min(1, (LITE ? 900 : 1600) / Math.max(w, h, 1)), W = Math.round(w * k), H = Math.round(h * k); if (!W || !H) return; s.sized = true; if (Math.abs(W - s.c.width) < 3 && Math.abs(H - s.c.height) < 3) return; s.c.width = W; s.c.height = H; s.done = false; };
  const paint = (s, src) => { if (!s.sized) size(s); if (!s.sized) return; const iw = src.videoWidth || src.naturalWidth || src.width, ih = src.videoHeight || src.naturalHeight || src.height, W = s.c.width, H = s.c.height; if (!iw || !W) return; const k = s.contain ? Math.min(W / iw, H / ih) : Math.max(W / iw, H / ih), w = iw * k, h = ih * k; if (s.contain) { s.g.fillStyle = '#000'; s.g.fillRect(0, 0, W, H); } try { s.g.drawImage(src, (W - w) / 2, (H - h) / 2, w, h); s.done = true; } catch (e) {} };
  const seen = s => { if (!s.c.isConnected || s.c.closest('.meas')) return false; const sl = s.c.closest('.slide'), o = API.here && API.here(); if (sl && (!o || sl !== o.el)) return false; return getComputedStyle(s.c).visibility !== 'hidden'; };
  const start = f => { load(f.name); f.on = true; f.n = -1; f.began = DK.t; if (f.first) f.spots.forEach(s => paint(s, f.first)); const v = f.v; if (!v) return; v.loop = !f.once; try { if (v.currentTime > 0.01) v.currentTime = 0; } catch (e) {} if (!DK.hold && !document.hidden) { const p = v.play(); if (p && p.catch) p.catch(() => {}); } };
  const stop = f => { f.on = false; if (f.v) f.v.pause(); };
  // a film runs while a picture showing it is on the slide being looked at
  const sync = () => { if (DK.hold) return; all.forEach(f => { f.spots.forEach(s => { if (s.c.isConnected) s.gone = 0; else if (++s.gone > 12) f.spots.delete(s); }); if (f.manual) return; const want = [...f.spots].some(seen); if (want && !f.on) { if (performance.now() >= API.quiet) { f.cued = false; start(f); } else if (!f.cued) { f.cued = true; if (f.first) f.spots.forEach(s => paint(s, f.first)); } } else if (!want && f.on) stop(f); if (!want) f.cued = false; }); };
  const mount = (name, node, o) => { o = o || {}; const f = get(name), c = document.createElement('canvas'); c.className = 'film'; if (o.under) node.insertBefore(c, node.firstChild); else node.appendChild(c); const s = { c, g: c.getContext('2d'), gone: 0, contain: !!o.contain }; f.spots.add(s); if (c.isConnected) size(s); const v = f.v; if (f.on && v && v.readyState >= 2 && !v.seeking && f.n >= 0) paint(s, v); else if (f.first) paint(s, f.first); return { f, c, name }; };
  (function tick() { requestAnimationFrame(tick); if (DK.hold) return; all.forEach(f => { const v = f.v; if (!f.on || !v || v.readyState < 2 || v.seeking) return; const t = v.currentTime; if (f.stopAt && t >= f.stopAt - 0.02) { v.pause(); f.on = false; if (f.end) f.spots.forEach(s => paint(s, f.end)); return; } const n = Math.floor(t * 30 + 0.01); if (n === f.n || (t === 0 && f.n < 0)) return; f.n = n; f.spots.forEach(s => { if (s.c.isConnected) paint(s, v); }); }); })();
  document.addEventListener('visibilitychange', () => all.forEach(f => { if (!f.on || !f.v || DK.hold) return; if (document.hidden) f.v.pause(); else { const p = f.v.play(); if (p && p.catch) p.catch(() => {}); } }));
  let rz = null; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => all.forEach(f => f.spots.forEach(s => { if (!s.c.isConnected) return; size(s); if (!s.done) paint(s, f.on && f.v && f.v.readyState >= 2 ? f.v : f.first || s.c); })), 200); });
  // while a slide is still moving into place its films wait on their first frames, so nothing competes with the move
  const API = { here: null, quiet: 0, get, load, mount, start: n => start(get(n)), stop: n => stop(get(n)), sync,
    // how far a film has played. a film that can't load leaves its screens to go on without it
    time: n => { const f = all.get(n); return f && f.v && f.on && !f.v.seeking ? f.v.currentTime : 0; },
    moving: n => { const f = all.get(n); return !!(f && f.v && f.on && !f.v.seeking && f.v.readyState >= 2 && f.v.currentTime > 0.02); },
    hold: on => all.forEach(f => { if (!f.on || !f.v) return; if (on) f.v.pause(); else { const p = f.v.play(); if (p && p.catch) p.catch(() => {}); } }),
    keep: names => all.forEach(f => { if (!names.has(f.name)) drop(f); }), all };
  repeat(100, sync);
  return API;
})();
// the screens beside a film go by the film's own time. if it hasn't moved in three seconds they go on by the deck's clock
const follow = (name, len) => { let t0 = 0, alone = false; return { reset() { t0 = DK.t; alone = false; }, now() { if (!alone && FILMS.moving(name)) return FILMS.time(name); if (!alone && DK.t - t0 > 3000 && !FILMS.moving(name)) { alone = true; t0 = DK.t; } return alone ? ((DK.t - t0) / 1000) % len : 0; } }; };
const PLACEHOLDER = /^(what's on your mind|something else|find a space, or ask north)$/;

// arriving from depth, and receding into it
function arriveEl(y, delay, o) {
  if (!y || y.nodeType !== 1 || asleep()) return null;
  o = o || {};
  const cs = getComputedStyle(y), base = cs.filter === 'none' ? '' : cs.filter + ' ', b = (o.blur != null ? o.blur : 6) * _unit(y);
  const from = { opacity: 0 }, to = { opacity: cs.opacity };
  if (!o.plain && (!inStage(y) || (o.deep && !LITE))) { from.filter = base + 'blur(' + b + 'px)'; to.filter = base + 'blur(0px)'; }
  return y.animate([from, to], { duration: o.ms || T.enter, delay: delay || 0, easing: o.ease || EASE.settle, fill: 'backwards' });
}
function recedeEl(x, then, o) {
  if (!x || x.nodeType !== 1 || asleep()) { if (then) then(); return null; }
  o = o || {};
  const cs = getComputedStyle(x), base = cs.filter === 'none' ? '' : cs.filter + ' ';
  const lite = o.plain || inStage(x), a = x.animate(lite ? [{ opacity: cs.opacity }, { opacity: 0 }] : [{ opacity: cs.opacity, filter: base + 'blur(0px)' }, { opacity: 0, filter: base + 'blur(' + (o.blur != null ? o.blur : 6) * _unit(x) + 'px)' }], { duration: o.ms || T.leave, easing: o.ease || EASE.soft, fill: 'forwards' });
  if (then) a.onfinish = then;
  return a;
}

function stage(scr, bw, bh, touch) {
  const k = Math.max(scr._w / bw, scr._h / bh), u = 1 / k;
  const st = el('div', 'stage', scr); st.dataset.u = Math.min(u, 2.2);
  Object.assign(st.style, { width: bw + 'px', height: bh + 'px', left: (scr._w - bw * k) / 2 + 'px', top: (scr._h - bh * k) / 2 + 'px', transform: 'scale(' + k + ')' });
  st.style.setProperty('--u', u + 'px');
  const sky = el('div', 'sky', st), host = el('div', 'host', st), over = el('div', 'over', st), meas = el('div', 'meas', st);
  const S = { el: st, k, bw, bh, key: null, root: null, bg: '', ticks: [], R: null, queue: [], gen: 0, touch, parked: false, heldFrom: null };
  const kk = () => st.getBoundingClientRect().width / bw || 1;
  const stopTicks = () => { S.ticks.forEach(stop => stop()); S.ticks = []; };
  const box = e => { const r = e.getBoundingClientRect(), o = st.getBoundingClientRect(), q = kk(); return { x: (r.left - o.left) / q, y: (r.top - o.top) / q, w: r.width / q, h: r.height / q }; };
  S.box = box;

  function skyTo(bg, instant, ms) {
    if (bg === S.bg) return; S.bg = bg;
    const l = el('div', 'skyl', sky); l.style.backgroundImage = bg;
    if (instant) { [...sky.children].forEach(c => c !== l && c.remove()); return; }
    const under = () => { while (l.previousElementSibling) l.previousElementSibling.remove(); };
    if (asleep()) return under();
    l.animate([{ opacity: 0 }, { opacity: 1 }], { duration: ms || T.sky, easing: EASE.camera }).onfinish = under;
  }

  // ---- reading a board: which pieces are the frame ----
  // a toolbar drawn as one row of pills becomes its pills, so every board's toolbar is the same two pieces
  function hoist(root) {
    for (const c of [...root.children]) {
      if (c.tagName.toLowerCase() === 'svg' || _glass(c) || !c.children.length || c.children.length > 3) continue;
      const kids = [...c.children]; if (!kids.every(_glass)) continue;
      const cb = box(c); if (cb.h < 56 || cb.h > 84 || cb.y > bh * 0.5) continue;
      const bs = kids.map(box);
      kids.forEach((p, i) => { Object.assign(p.style, { position: 'absolute', left: bs[i].x + 'px', top: bs[i].y + 'px' }); root.insertBefore(p, c); });
      c.remove();
    }
  }
  const small = e => { let n = e; while (n.firstElementChild && !(n.childNodes[0].nodeType === 3 && n.childNodes[0].nodeValue.trim())) n = n.firstElementChild; return parseFloat(getComputedStyle(n).fontSize) < 15.5; };
  function markRows(list) { for (const r of list.children) { r._label = !r.style.backgroundColor && box(r).h <= 32 && small(r); for (const p of r.children) p._label = !p.style.backgroundColor && box(p).h <= 32 && small(p); } }
  function roles(root) {
    const R = { pills: [] };
    for (const c of root.children) {
      const b = box(c), txt = c.textContent.trim(), g = _glass(c);
      if (!R.ring && !c.children.length && b.w <= 34 && b.y < 150 && b.x > bw * 0.8 && (c.style.outlineStyle === 'solid' || c.style.borderStyle === 'solid' || _px(c.style.borderWidth) > 0)) {
        // a ring drawn with a border is the same ring drawn with an outline
        if (c.style.outlineStyle !== 'solid') { const t = _px(c.style.borderWidth) || _px(getComputedStyle(c).borderTopWidth) || 5, col = c.style.borderColor || getComputedStyle(c).borderTopColor;
          Object.assign(c.style, { left: (b.x + t) + 'px', top: (b.y + t) + 'px', width: (b.w - 2 * t) + 'px', height: (b.h - 2 * t) + 'px', border: 'none', outline: t + 'px solid ' + col }); }
        R.ring = c; continue; }
      if (b.y < 150 && b.h <= 44 && !g) {
        if (b.y < 60 && /^\d+:\d\d$/.test(txt)) { R.clock = c; continue; }
        if (!R.globe && !txt && b.w <= 44 && b.x < bw * 0.25) { R.globe = c; continue; }
        if (!R.name && txt && (touch || b.x < bw * 0.25)) { R.name = c; continue; }
      }
      if (Math.abs(b.w - 36) <= 6 && Math.abs(b.h - 5) <= 2) { R.handle = c; continue; }
      if (g && b.h <= 92 && [...c.querySelectorAll('div')].some(d => !d.children.length && PLACEHOLDER.test(d.textContent.trim()))) { R.composer = c; continue; }
      if (c.style.maskImage && c.style.flexDirection === 'column' && b.w >= 380 && b.w <= 560 && b.x < bw * 0.3) { if (!R.thread) R.thread = c; continue; }
      if (g && b.h > 250 && b.w >= 380 && b.w <= 560 && b.x < bw * 0.3 && b.y + b.h > bh * 0.88) { if (!R.chat) R.chat = c; continue; }
      if (g && b.h >= 56 && b.h <= 84 && b.w >= 110 && b.w <= 760 && b.y < bh * 0.5 && parseFloat(c.style.borderRadius) >= 30) { R.pills.push(c); continue; }
      if (touch && !g && b.y > bh * 0.82 && b.h >= 56 && b.h <= 84 && b.w >= 300 && c.children.length >= 2) { R.bar = c; continue; }
    }
    if (!R.thread && R.chat) R.thread = [...R.chat.querySelectorAll('div')].find(d => d.style.maskImage && d.style.flexDirection === 'column') || null;
    R.pills.sort((a, b) => box(a).x - box(b).x);
    R.nav = R.pills.find(p => p.children.length === 3 && Math.abs(box(p).w - 174) < 16) || null;
    R.tools = R.nav ? R.pills.filter(p => p !== R.nav && Math.abs(box(p).y - box(R.nav).y) < 8).pop() || null : null;
    return R;
  }
  function prepare(key) {
    const root = parseBoard(key), bg = root.style.backgroundImage; root.style.backgroundImage = 'none';
    if (S.dress) S.dress(key, root);
    meas.textContent = ''; meas.appendChild(root); hoist(root);
    [...root.children].forEach(c => { c._sig = _sig(c); });
    const R = roles(root); if (R.thread) markRows(R.thread);
    return { root, bg, R };
  }
  // the work and its side cards float, slowly and together, over their shadows. the frame holds still
  function float() {
    if (!S.root || touch) return;
    const R = S.R, frame = new Set([R.ring, R.globe, R.name, R.composer, R.handle, R.chat, R.thread, ...R.pills].filter(Boolean));
    for (const c of S.root.children) {
      if (frame.has(c) || c.classList.contains('bf') || c.classList.contains('bs') || c._still) continue;
      const b = box(c); if (b.w * b.h > bw * bh * 0.8) continue;
      c.classList.add(/blur\(/.test(c.style.filter) && !c.children.length && b.h <= 44 ? 'bs' : 'bf');
    }
    inStep();
  }

  // ---- the conversation ----
  // rows are held back from a thread and come in turn by turn. a row that holds a question and its answer splits in two
  function holdRows(list, pats, end) {
    const rows = [...list.children], atoms = [];
    rows.forEach((r, i) => {
      const parts = (r.children.length > 1 && !r.style.backgroundColor && r.style.flexDirection === 'column') ? [...r.children] : null;
      if (parts && parts.some(p => p.style.backgroundColor) ) parts.forEach((p, j) => atoms.push({ row: r, part: p, text: p.textContent.trim(), label: p._label, first: j === 0 }));
      else atoms.push({ row: r, part: null, text: r.textContent.trim(), label: r._label, first: true });
    });
    const starts = [];
    for (const p of pats) { let i = atoms.findIndex((a, n) => p.test(a.text) && !starts.includes(n)); if (i < 0) continue; if (i > 0 && atoms[i - 1].label) i--; starts.push(i); }
    if (!starts.length) return [];
    starts.sort((a, b) => a - b);
    let stop = atoms.length;
    if (end) { const e = atoms.findIndex((a, n) => n > starts[0] && end.test(a.text)); if (e >= 0) stop = (e > 0 && atoms[e - 1].label) ? e - 1 : e; }
    const turns = starts.map((s, n) => ({ list, atoms: atoms.slice(s, n + 1 < starts.length ? starts[n + 1] : stop) }));
    for (let i = starts[0]; i < stop; i++) { const a = atoms[i]; if (a.part) a.part.remove(); else a.row.remove(); }
    rows.forEach(r => { if (r.parentNode === list && r.children.length === 0 && !r.textContent.trim()) { r._empty = true; r.remove(); } });
    return turns;
  }
  function addRows(list, add) {
    const kids = [...list.children], before = kids.map(c => c.getBoundingClientRect().top), q = kk(), fresh = [];
    add(fresh);
    kids.forEach((c, i) => { if (!c.isConnected) return; const d = (before[i] - c.getBoundingClientRect().top) / q; if (Math.abs(d) > 0.5) c.animate([{ translate: '0 ' + d + 'px' }, { translate: '0 0' }], { duration: T.turn, easing: EASE.water }); });
    fresh.forEach((e, i) => arriveEl(e, 60 + i * 45, { ms: T.turn, ease: EASE.water }));
    while (list.children.length > 16) list.firstElementChild.remove();
  }
  const playTurn = turn => addRows(turn.list, fresh => turn.atoms.forEach(a => { if (a.part) { if (!a.row.isConnected) turn.list.appendChild(a.row); a.row.appendChild(a.part); fresh.push(a.part); } else { turn.list.appendChild(a.row); fresh.push(a.row); } }));
  const listOf = pat => { if (S.R && S.R.thread) return S.R.thread; let n = S.find(pat); while (n && n.parentNode && n.parentNode !== S.root && n.parentNode.children.length < 3) n = n.parentNode; return n ? n.parentNode : null; };
  S.hold = (...pats) => { const l = listOf(pats[0]); if (!l) return S; if (l !== (S.R && S.R.thread)) markRows(l); S.queue = S.queue.concat(holdRows(l, pats)); return S; };
  // turns from another board's conversation, to be said here, so one conversation runs across the screens of a space
  S.lend = (key, pats, end) => { const N = prepare(key); if (N.R.thread && S.R && S.R.thread) { const t = holdRows(N.R.thread, pats, end); t.forEach(x => { x.list = S.R.thread; }); S.queue = S.queue.concat(t); } meas.textContent = ''; return S; };
  S.type = async (w, text) => {
    const c = (S.R && S.R.composer && [...S.R.composer.querySelectorAll('div')].find(d => !d.children.length && PLACEHOLDER.test(d.textContent.trim()))) || S.find(PLACEHOLDER);
    if (!c) return;
    const ph = c.textContent, col = c.style.color;
    const send = S.R && S.R.composer && S.R.composer.contains(c) && S.R.composer.lastElementChild;
    c.style.color = 'rgb(' + _rgb(getComputedStyle(c).color).join(',') + ')'; c.textContent = '';
    for (const ch of text) { c.textContent += ch; await w(11 + Math.random() * 16); }
    await w(140); tap(S.center(send && send !== c ? send : c), send); await w(110);
    c.textContent = ph; c.style.color = col;
  };
  S.say = async (w, typed) => {
    const turn = S.queue.shift(); if (!turn) return;
    if (typed) await S.type(w, typed);
    playTurn(turn);
    await w(T.turn + 40);
  };
  S.drop = pat => { const l = S.R && S.R.thread; if (!l) return; const r = [...l.children].find(c => pat.test(c.textContent.trim())); if (r) addRows(l, () => r.remove()); };

  // ---- one board ----
  S.set = (key, arriving, opt) => {
    opt = opt || {}; S.gen++; stopTicks(); S.parked = false; host.textContent = ''; over.textContent = '';
    const N = prepare(key), from = S.heldFrom; S.heldFrom = null;
    if (from != null && from !== N.bg) { skyTo(from, true); skyTo(N.bg, false, 800); } else skyTo(N.bg, true);
    host.appendChild(N.root); S.root = N.root; S.key = key; S.R = N.R; S.queue = []; if (S.onkey) S.onkey(key);
    if (opt.hold && S.R.thread) S.queue = holdRows(S.R.thread, opt.hold);
    float();
    if (arriving) { const still = from != null ? new Set([S.R.ring, S.R.globe]) : new Set(); let i = 0; [...S.root.children].forEach(c => { if (!still.has(c)) arriveEl(c, 80 + Math.min(i++, 10) * (from != null ? 24 : T.step), { ms: from != null ? 480 : T.enter }); }); }
    return S;
  };
  // an empty room in a colorway: the sky and nothing on it yet
  S.clear = key => { S.gen++; stopTicks(); host.textContent = ''; over.textContent = ''; S.root = null; S.key = null; S.R = null; S.queue = []; S.parked = false; if (key) skyTo(parseBoard(key).style.backgroundImage, true); return S; };
  // the screen's contents recede while the slide around them changes. the ring and the globe stay
  S.park = () => { if (!S.root) return; S.gen++; stopTicks(); S.parked = true; const keep = new Set([S.R.ring, S.R.globe].filter(Boolean)); [...S.root.children].forEach(c => { if (!keep.has(c)) recedeEl(c, null, { ms: 320 }); }); [...over.children].forEach(c => recedeEl(c, null, { ms: 300 })); st.querySelectorAll('.ripple').forEach(r => r.remove()); };
  S.open = async (key, opt) => { if (!S.root || S.parked) S.set(key, true, opt); else if (S.key !== key) await S.to(key, opt); else if (opt && opt.hold && S.R.thread && !S.queue.length) S.queue = holdRows(S.R.thread, opt.hold); return S; };

  // ---- turning one board into another ----
  function restyle(x, y, hold) {
    const sy = y.getAttribute('style') || ''; if ((x.getAttribute('style') || '') === sy) return;
    const keep = hold ? ['left', 'top', 'right', 'bottom', 'width', 'height'].map(p => [p, x.style[p]]) : [];
    x.classList.add('mv'); x.setAttribute('style', sy); keep.forEach(([p, v]) => { if (v) x.style[p] = v; });
    setTimeout(() => x.classList.remove('mv'), 420);
  }
  // what differs inside a piece both boards keep: whole contents, single children, or just the look
  function plan(x, y, depth, out) {
    if (x.innerHTML === y.innerHTML) return;
    const A = [...x.children], B = [...y.children];
    if (!A.length || !B.length) { out.push({ self: x, src: y }); return; }
    if (A.length !== B.length || depth > 3) { out.push({ all: x, src: y }); return; }
    A.forEach((a, i) => { const b = B[i]; if (_sig(a) === _sig(b)) return;
      if (a.tagName === b.tagName && a.tagName.toLowerCase() !== 'svg' && a.children.length && b.children.length) { out.push({ look: a, src: b }); plan(a, b, depth + 1, out); }
      else if (a.tagName === b.tagName && a.innerHTML === b.innerHTML) out.push({ look: a, src: b });
      else out.push({ one: a, src: b }); });
  }
  const fadeOut = e => { const a = e.animate([{ opacity: getComputedStyle(e).opacity }, { opacity: 0 }], { duration: T.leave, easing: EASE.soft, fill: 'forwards' }); return a; };
  S.to = async (key, opt) => {
    opt = opt || {};
    if (!S.root || S.parked) { S.set(key, true, opt); return S; }
    if (key === S.key) return S;
    const gen = ++S.gen; stopTicks(); if (S.onkey) S.onkey(key);
    const N = prepare(key), A = S.R, B = N.R, same = !opt.space;
    skyTo(N.bg);
    const pairs = [], top = (e, r) => e && e.parentNode === r;
    ['ring', 'globe', 'name', 'clock', 'composer', 'handle', 'bar', 'chat', 'nav', 'tools'].forEach(r => { if (top(A[r], S.root) && top(B[r], N.root)) pairs.push([A[r], B[r], r]); });
    const talk = same && top(A.thread, S.root) && top(B.thread, N.root);
    if (talk) pairs.push([A.thread, B.thread, 'thread']);
    const usedA = new Set(pairs.map(p => p[0])), usedB = new Set(pairs.map(p => p[1])), bySig = new Map();
    [...S.root.children].forEach(x => { if (usedA.has(x)) return; const s = x._sig || _sig(x); if (!bySig.has(s)) bySig.set(s, []); bySig.get(s).push(x); });
    [...N.root.children].forEach(y => { if (usedB.has(y)) return; const l = bySig.get(y._sig || _sig(y)); if (l && l.length) { const x = l.shift(); pairs.push([x, y, 'same']); usedA.add(x); usedB.add(y); } });
    const uniq = (root, used) => { const m = new Map(); [...root.children].forEach(c => { if (used.has(c)) return; const n = c.getAttribute('layer-name'); if (n) m.set(n, m.has(n) ? null : c); }); return m; };
    const na = uniq(S.root, usedA), nb = uniq(N.root, usedB);
    nb.forEach((y, n) => { const x = na.get(n); if (x && y && x.tagName === y.tagName) { pairs.push([x, y, 'named']); usedA.add(x); usedB.add(y); } });
    const geo = c => c.tagName + '|' + ['left', 'top', 'width', 'height', 'backgroundColor'].map(p => c.style[p]).join('|') + '|' + (c.style.backgroundImage || '').slice(0, 90);
    const ga = new Map(); [...S.root.children].forEach(x => { if (!usedA.has(x) && x.children.length && _px(x.style.width)) ga.set(geo(x), x); });
    [...N.root.children].forEach(y => { if (usedB.has(y) || !y.children.length) return; const x = ga.get(geo(y)); if (x && !usedA.has(x)) { pairs.push([x, y, 'box']); usedA.add(x); usedB.add(y); } });
    // nothing travels across a screen. a piece both boards draw in the same place holds still. one the next board draws
    // somewhere else, or at another size, leaves where it is and comes back where it belongs. the toolbar is two pieces,
    // the tools and the arrows, and along one conversation the arrows keep their place so the tools stay lined up with them
    const close = (a, b, d) => Math.abs(a.x - b.x) <= d && Math.abs(a.y - b.y) <= d, sameSize = (a, b) => Math.abs(a.w - b.w) <= 2 && Math.abs(a.h - b.h) <= 2;
    const boxes = new Map(); const bx = e => { if (!boxes.has(e)) boxes.set(e, box(e)); return boxes.get(e); };
    const hasNav = top(A.nav, S.root) && top(B.nav, N.root), navHeld = hasNav && close(bx(A.nav), bx(B.nav), same ? 64 : 2) && sameSize(bx(A.nav), bx(B.nav));
    const off = navHeld ? { x: bx(A.nav).x - bx(B.nav).x, y: bx(A.nav).y - bx(B.nav).y } : { x: 0, y: 0 };
    const FRAME = new Set(['name', 'clock', 'composer', 'handle', 'bar', 'chat']);
    const stays = ([x, y, r]) => {
      if (r === 'same' || r === 'thread' || r === 'ring' || r === 'globe') return true;
      const a = bx(x), b = bx(y);
      if (r === 'nav') return navHeld;
      if (r === 'tools') { const t = { x: b.x + off.x, y: b.y + off.y, w: b.w, h: b.h }; return hasNav && close(a, t, 2) && sameSize(a, t); }
      if (r === 'handle' && !!A.chat !== !!B.chat) return false;
      if (FRAME.has(r)) return same || (close(a, b, 40) && (r === 'name' || r === 'clock' || sameSize(a, b)));
      return close(a, b, 2) && sameSize(a, b);
    };
    for (let i = pairs.length - 1; i >= 0; i--) if (!stays(pairs[i])) { usedA.delete(pairs[i][0]); usedB.delete(pairs[i][1]); pairs.splice(i, 1); }
    if (navHeld && B.tools && !usedB.has(B.tools) && B.tools.parentNode === N.root && (off.x || off.y)) { const b = bx(B.tools); Object.assign(B.tools.style, { left: (b.x + off.x) + 'px', top: (b.y + off.y) + 'px', right: 'auto', bottom: 'auto' }); }
    const leaving = [...S.root.children].filter(x => !usedA.has(x)), fresh = [...N.root.children].filter(y => !usedB.has(y));
    // first, everything that is going leaves, completely
    const plans = [], fades = [];
    pairs.forEach(([x, y, r]) => { if (r === 'same' || r === 'thread') return; const pl = []; plan(x, y, 0, pl); if (!pl.length) return; plans.push(pl);
      pl.forEach(p => { if (p.self) fades.push(fadeOut(p.self)); else if (p.all) [...p.all.children].forEach(c => fades.push(fadeOut(c))); else if (p.one) fades.push(fadeOut(p.one)); }); });
    [...over.children].forEach(c => recedeEl(c, () => c.remove(), { ms: T.leave }));
    leaving.forEach(x => recedeEl(x));
    if (leaving.length || fades.length) await sleep(T.leave + T.gap);
    if (gen !== S.gen) return S;
    // then the screen is the next one: what holds takes its new look, what is new arrives
    leaving.forEach(x => x.remove());
    [...S.root.children].forEach(c => c.classList.remove('dim'));
    pairs.forEach(([x, y, r]) => {
      if (r === 'same' || r === 'thread' && false) return;
      restyle(x, y, true);
    });
    fades.forEach(a => a.cancel());
    plans.forEach(pl => pl.forEach(p => {
      if (p.self) { p.self.innerHTML = p.src.innerHTML; arriveEl(p.self, 0, { ms: 300, plain: true }); }
      else if (p.all) { p.all.replaceChildren(...p.src.childNodes); [...p.all.children].forEach((c, i) => arriveEl(c, i * 12, { ms: 300, plain: true })); }
      else if (p.one) { p.one.replaceWith(p.src); arriveEl(p.src, 0, { ms: 300, plain: true }); }
      else if (p.look) { p.look.classList.add('mv'); p.look.setAttribute('style', p.src.getAttribute('style') || ''); const e = p.look; setTimeout(() => e.classList.remove('mv'), 420); }
    }));
    // one conversation: the thread keeps what was said, and what this screen adds waits its turn
    S.queue = [];
    if (talk) {
      const X = A.thread, Y = B.thread, norm = r => r.textContent.trim().replace(/\s+/g, ' '), have = new Set([...X.children].map(norm)), ty = box(Y).y;
      [...Y.children].forEach(r => { if (have.has(norm(r)) || box(r).y < ty - 4 || (opt.skip && opt.skip.some(p => p.test(r.textContent.trim())))) r.remove(); });
      if (opt.drop) opt.drop.forEach(p => S.drop(p));
      const t = opt.hold ? holdRows(Y, opt.hold) : []; t.forEach(x => { x.list = X; });
      const now = [...Y.children]; if (now.length) addRows(X, f => now.forEach(r => { X.appendChild(r); f.push(r); }));
      S.queue = t;
    }
    // every piece takes the depth the new board draws it at, whichever board it came from
    const map = new Map(pairs.map(p => [p[1], p[0]])), order = [...N.root.children];
    order.forEach((y, i) => { const e = map.get(y) || y; if (!map.has(y)) S.root.appendChild(y); e._sig = y._sig; e.style.zIndex = i + 1; });
    S.root.setAttribute('style', N.root.getAttribute('style')); S.root.setAttribute('layer-name', N.root.getAttribute('layer-name') || '');
    meas.textContent = ''; S.key = key;
    const R = roles(S.root); if (talk) R.thread = A.thread; else if (R.thread) markRows(R.thread);
    S.R = R;
    if (!talk && opt.hold && R.thread) S.queue = holdRows(R.thread, opt.hold);
    fresh.forEach((y, i) => arriveEl(y, Math.min(i, 9) * T.step));
    float();
    return S;
  };

  // ---- finding things, and the hand ----
  // the smallest element whose text is exactly this (or matches a pattern)
  S.find = (t, nth) => {
    if (!S.root) return null;
    const ok = s => t instanceof RegExp ? t.test(s) : s === t, hit = [];
    for (const base of [S.root, over]) { const w = document.createTreeWalker(base, NodeFilter.SHOW_ELEMENT); for (let n = w.nextNode(); n; n = w.nextNode()) if (ok(n.textContent.trim()) && ![...n.children].some(c => ok(c.textContent.trim()))) hit.push(n); }
    return hit[nth || 0] || null;
  };
  S.center = e => { const b = box(e); return [b.x + b.w / 2, b.y + b.h / 2]; };
  const where = t => Array.isArray(t) ? t : (typeof t === 'string' || t instanceof RegExp) ? (S.find(t) ? S.center(S.find(t)) : null) : t && t.nodeType ? S.center(t) : null;
  // a press is a ripple on the thing that was pressed, and what it does begins while the ripple is still opening. on a white page
  // the ripple is dark, everywhere else it is white
  const inkOn = e => { for (let n = e; n && n !== scr.parentNode; n = n.parentNode) { const m = (getComputedStyle(n).backgroundColor.match(/[\d.]+/g) || []).map(Number); if (m.length && (m.length < 4 || m[3] > 0.5)) return m[0] * 0.3 + m[1] * 0.59 + m[2] * 0.11 > 200 ? '#1B242C' : '#FFFFFF'; } return '#FFFFFF'; };
  const tap = (p, e) => { if (!p || asleep()) return; const ink = inkOn(e && e.nodeType ? e : S.root);
    [0, 1].forEach(i => { const r = el('div', 'ripple', st); r.style.left = p[0] + 'px'; r.style.top = p[1] + 'px'; r.style.borderColor = ink; if (!i) r.style.backgroundColor = ink + '59';
      r.animate(i ? [{ scale: 0.2, opacity: 0.9 }, { scale: 1.5, opacity: 0 }] : [{ scale: 0.12, opacity: 1 }, { scale: 1, opacity: 0 }], { duration: i ? 720 : 520, delay: i * 90, easing: 'cubic-bezier(.2,.6,.3,1)', fill: 'both' }).onfinish = () => r.remove(); });
    if (e && e.nodeType && e !== S.root) e.animate([{ opacity: getComputedStyle(e).opacity }, { opacity: 0.62, offset: 0.35 }, { opacity: getComputedStyle(e).opacity }], { duration: 260, easing: 'ease-out' }); };
  S.tap = t => tap(where(t), Array.isArray(t) ? null : t && t.nodeType ? t : S.find(t));
  S.press = async (w, target, opt) => {
    const p = where(target); if (!p) { console.warn('press: nothing called ' + String(target) + ' on ' + S.key); return; }
    tap(p, Array.isArray(target) ? null : target.nodeType ? target : S.find(target));
    await w(opt && opt.hold != null ? opt.hold : 170);
  };
  S.rest = () => {};

  // ---- focus: the room behind softens to blur at 30 percent while something is open over it ----
  const toolRGB = () => { const e = S.R && (S.R.nav || S.R.composer || S.R.tools || S.R.bar); return _rgb(e ? getComputedStyle(e).backgroundColor : 'rgb(75,96,124)'); };
  const tint = (rgb, t) => 'rgb(' + rgb.map(v => Math.round(v + (255 - v) * t)).join(',') + ')';
  const focus = keep => { [...S.root.children].forEach(c => { if (!keep.has(c)) c.classList.add('dim'); }); };
  S.undim = () => { if (S.root) [...S.root.children].forEach(c => c.classList.remove('dim')); };
  const thumbs = {};
  const thumbOf = key => { if (thumbs[key]) return thumbs[key]; const r = parseBoard(key); let best = null, area = 0;
    r.querySelectorAll('div').forEach(d => { const m = /url\(([^)]+)\)/.exec(d.style.backgroundImage || ''); const a = (_px(d.style.width) || 0) * (_px(d.style.height) || 0); if (m && a > area && a < bw * bh * 0.7) { area = a; best = m[1].replace(/["']/g, ''); } });
    return thumbs[key] = best ? 'background-image:url(' + best + ');background-position:50% 30%;background-size:cover' : 'background-image:' + r.style.backgroundImage; };
  // north's ring opens its list bare over the room: where you have been today, a picture, what it was, and the space
  S.ringTo = async (w, rows, pick, key, opt) => {
    const r = S.R && S.R.ring; if (!r || S.rung) { S.rest(); await S.to(key, Object.assign({ space: true }, opt)); return; }
    S.rung = true;
    tap(S.center(r), r); await w(150);
    const b = box(r), oc = getComputedStyle(r).outlineColor, ink = 'rgb(' + _rgb(oc).join(',') + ')', tool = toolRGB();
    const oc0 = r.style.outlineColor; r.style.transition = 'outline-color 180ms ease'; r.style.outlineColor = ink;
    const chev = '<svg width="18" height="18" viewBox="0 0 18 18" style="display:inline-block;flex-shrink:0;opacity:.75"><path d="M7 4l5 5-5 5" fill="none" stroke="' + ink + '" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    const row = t => '<div class="rrow" style="align-items:center;border-radius:32px;box-sizing:border-box;display:flex;flex-shrink:0;gap:12px;height:64px;padding-left:8px;padding-right:16px;transition:background-color 180ms ' + EASE.tactile + '"><div style="' + (t[2] ? thumbOf(t[2]) : 'background-color:#FFFFFF40') + ';border-radius:24px;box-sizing:border-box;flex-shrink:0;height:48px;width:48px"></div><div style="box-sizing:border-box;display:flex;flex-basis:0%;flex-direction:column;flex-grow:1;gap:2px"><div style="color:' + ink + ';font-family:Inter, system-ui;font-size:15px;font-weight:600;line-height:20px">' + t[0] + '</div><div style="color:' + ink + ';opacity:.8;font-family:Inter, system-ui;font-size:12px;font-weight:500;line-height:15px">' + t[1] + '</div></div>' + chev + '</div>';
    const m = parseHTML('<div style="border-radius:34px;box-sizing:border-box;display:flex;flex-direction:column;gap:12px;left:' + (b.x + b.w + 20 - 420) + 'px;padding:14px;position:absolute;top:' + (b.y + b.h + 24) + 'px;width:420px"><div class="rrow" style="align-items:baseline;box-sizing:border-box;display:flex;justify-content:space-between;padding-inline:8px;padding-top:4px"><div style="color:' + ink + ';font-family:Inter, system-ui;font-size:17px;font-weight:600;line-height:22px">today</div></div><div style="border-radius:30px;box-sizing:border-box;display:flex;flex-direction:column;gap:2px;padding:5px">' + rows.map(row).join('') + '</div></div>');
    over.appendChild(m);
    focus(new Set([S.R.ring, S.R.globe, S.R.name].filter(Boolean)));
    const items = [...m.querySelectorAll('.rrow')];
    items.forEach((e, i) => e.animate([{ opacity: 0 }, { opacity: 1 }], { duration: T.unfold, delay: i * 36, easing: EASE.water, fill: 'backwards' }));
    await w(780);
    const on = items[pick + 1]; on.style.backgroundColor = 'rgb(' + tool.join(',') + ')'; tap(S.center(on)); await w(240);
    m.animate([{ opacity: 1 }, { opacity: 0 }], { duration: T.leave, easing: EASE.soft, fill: 'forwards' }).onfinish = () => m.remove();
    r.style.outlineColor = oc0;
    await S.to(key, Object.assign({ space: true }, opt));
  };
  // keep going: the forward chevron is pressed and its pop-up unfolds from it, the one drawn on the what's next board,
  // in this screen's own tool colour. the picked row is what the screen turns into
  const ICON = { cal: 'M5 6.5H19V19.5H5V6.5ZM5 10.5H19M9 4V8M15 4V8', star: 'M12 4.5L14.3 9.3L19.5 10L15.7 13.6L16.6 18.8L12 16.3L7.4 18.8L8.3 13.6L4.5 10L9.7 9.3L12 4.5Z', chair: 'M6.5 10.5V8C6.5 6.9 7.4 6 8.5 6H15.5C16.6 6 17.5 6.9 17.5 8V10.5M4 13C4 11.9 4.9 11 6 11C7.1 11 8 11.9 8 13V14.5H16V13C16 11.9 16.9 11 18 11C19.1 11 20 11.9 20 13V17.5H4V13ZM6.5 17.5V20', send: 'M5 12H19M13 6L19 12L13 18', sheet: 'M4.5 5.5H19.5V18.5H4.5V5.5ZM4.5 10H19.5M4.5 14.2H19.5M10 5.5V18.5', talk: 'M5 5.5H19C20.1 5.5 21 6.4 21 7.5V15C21 16.1 20.1 17 19 17H12L7.5 20.5V17H5C3.9 17 3 16.1 3 15V7.5C3 6.4 3.9 5.5 5 5.5Z' };
  S.keepGoing = async (w, rows, pick, key, opt) => {
    const nav = S.R && S.R.nav; if (!nav) { await S.to(key, opt); return; }
    const btn = nav.children[1], tool = toolRGB(), hex = '#' + tool.map(v => v.toString(16).padStart(2, '0')).join('').toUpperCase(), lift = tint(tool, 0.27);
    const tplRoot = parseBoard('briefC'), tpl = [...tplRoot.children].find(c => /send the brief to amy/.test(c.textContent));
    let html = tpl.outerHTML.replace(/#4B607C/g, hex).replace(/#7E8894/g, lift);
    // over the job screens' white page the pop-up is nearly solid, so what it says never competes with the page behind it
    if (/^j\d/.test(S.key)) html = html.replace(hex + '4D', hex + 'F5').replace(hex + 'CC', '#' + toolRGB().map(v => Math.round(v + (255 - v) * 0.1).toString(16).padStart(2, '0')).join(''));
    const pop = parseHTML(html), track = pop.firstElementChild, rowEls = [...track.children];
    if (rows) {
      const plainRow = rowEls[1], lit = rowEls[2];
      track.textContent = '';
      rows.forEach((r, i) => { const e = (i === pick ? lit : plainRow).cloneNode(true); e.querySelector('path').setAttribute('d', ICON[r[0]]); [...e.children].find(c => c.tagName === 'DIV' && !c.children.length).textContent = r[1]; track.appendChild(e); });
    }
    const all = [...track.children], on = all[pick], onBg = on.style.backgroundColor, onW = [...on.children].find(c => c.tagName === 'DIV' && !c.children.length);
    on.style.backgroundColor = 'transparent'; on.style.transition = 'background-color 180ms ' + EASE.tactile;
    await S.press(w, btn);
    btn.style.transition = 'background-color 180ms ' + EASE.tactile; btn.style.backgroundColor = lift; btn.style.borderRadius = '25px'; btn.querySelectorAll('path').forEach(p => p.setAttribute('stroke', '#FFFFFF'));
    const bb = box(btn), nb = box(nav);
    Object.assign(pop.style, { left: Math.max(40, Math.min(bw - 480, bb.x - 7)) + 'px', top: (nb.y + nb.h + 21) + 'px' });
    over.appendChild(pop);
    focus(new Set([S.R.ring, S.R.globe, S.R.name, S.R.composer, S.R.handle, ...S.R.pills].filter(Boolean)));
    pop.animate([{ clipPath: 'inset(0 0 100% 0 round 34px)' }, { clipPath: 'inset(0 0 0% 0 round 34px)' }], { duration: T.unfold, easing: EASE.water, fill: 'backwards' });
    pop.animate([{ opacity: 0 }, { opacity: 1 }], { duration: T.focus, easing: EASE.soft, fill: 'backwards' });
    await w(820);
    on.style.backgroundColor = onBg; tap(S.center(on)); await w(240);
    pop.animate([{ opacity: 1 }, { opacity: 0 }], { duration: T.leave, easing: EASE.soft, fill: 'forwards' }).onfinish = () => pop.remove();
    await S.to(key, opt);
  };

  // a running clock in the board's own text: "0:42" counts down, "16:42" counts up
  S.tick = (t, dir, every) => {
    const e = t && t.nodeType ? t : S.find(t); if (!e) return;
    let node = null; const tw = document.createTreeWalker(e, NodeFilter.SHOW_TEXT); for (let n = tw.nextNode(); n; n = tw.nextNode()) if (/\d+:\d\d/.test(n.nodeValue)) { node = n; break; }
    if (!node) return;
    S.ticks.push(repeat(every || 1000, () => {
      node.nodeValue = node.nodeValue.replace(/(\d+):(\d\d)(?::(\d\d))?/, (m, a, b, c) => {
        let s = c != null ? (+a) * 3600 + (+b) * 60 + (+c) : (+a) * 60 + (+b); s = Math.max(0, s + dir);
        if (c != null) return Math.floor(s / 3600) + ':' + String(Math.floor(s / 60) % 60).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
        return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
      });
    }));
  };
  S.every = (fn, ms) => { S.ticks.push(repeat(ms, fn)); };
  return S;
}

// everything that floats does it on the browser's own animation, off the page's thread, and in step: one start for all of them
const FLOATS = /^(drift|ground|drift-in|ground-in)$/;
let floatAt = 0;
const inStep = all => { for (const a of document.getAnimations()) if (FLOATS.test(a.animationName || '') && (all || a.playState === 'running') && a.startTime !== floatAt) try { a.startTime = floatAt; } catch (e) {} };

// a script that plays while its slide is up and stops cleanly when the slide leaves
function runner(o, fn) {
  let tok = 0;
  o.enter.push(() => {
    const t = ++tok; if (o.S) o.S.rung = false;
    const w = ms => new Promise((res, rej) => after(ms, () => t === tok ? res() : rej('left')));
    // if a step of a script fails, the script starts its loop over, so a screen never freezes mid-flow
    (async () => { while (t === tok) { try { await fn(w); } catch (e) { if (e === 'left') return; console.error(e); await sleep(1200); } } })();
  });
  o.leave.push(() => { tok++; });
}
