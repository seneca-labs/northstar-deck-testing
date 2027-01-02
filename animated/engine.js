// The boards run here as their own Paper code. A stage holds one live board inside a device screen and turns it into
// the next board the way the product does. The frame never goes in and out: north's ring, the globe, the space's name,
// the toolbar, the composer and the conversation hold still. What leaves recedes all the way out first, and only then
// does what is new arrive, from depth: opacity and blur, never a slide and never a scale.
const EASE = { camera: 'cubic-bezier(.4,0,.1,1)', settle: 'cubic-bezier(.2,0,0,1)', soft: 'cubic-bezier(.4,0,.6,1)', water: 'cubic-bezier(.3,0,.1,1)', tactile: 'cubic-bezier(.2,0,0,1)' };
const T = { leave: 400, enter: 760, gap: 60, step: 44, sky: 2400, dawn: 1350, turn: 480, unfold: 420, focus: 320, camera: 760 };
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
// a phone opens its pictures at a size it can show. one that opens at 1700 across costs the same memory however small it is drawn
if (LITE && window.SMALL) { const small = t => t.replace(/pics\/([\w-]+)\.webp/g, (m, n) => SMALL.has(n) ? 'pics/s/' + n + '.webp' : m); [...Object.values(SD), ...Object.values(BD)].forEach(d => { if (d.html) d.html = small(d.html); if (d.assets) d.assets = d.assets.map(small); }); }
const inStage = e => !!(e.closest && e.closest('.stage'));

// ---- skies ----
// one sky turns into the next the way the product does it. the horizon turns a touch before the corners, and both skies open outward from
// it, up and down alike, so the new color seems to come forward out of the distance. each color goes straight round the wheel to the next,
// with no third color on the way, and nothing dissolves. a way that would go by green goes straight across instead
const SKIES = (() => {
  const N = 96, HZ = 0.54, W = LITE ? 28 : 64, HH = LITE ? 72 : 120, seen = new Map(), un = c => (c /= 255) <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4), gam = c => c <= 0.0031308 ? c * 12.92 : 1.055 * Math.pow(c, 1 / 2.4) - 0.055, clamp = v => v < 0 ? 0 : v > 1 ? 1 : v;
  const lab = ([R, G, B]) => { R = un(R); G = un(G); B = un(B); const l = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B), m = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B), s = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B);
    return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s]; };
  const GAM = Float32Array.from({ length: 4097 }, (_, i) => gam(i / 4096) * 255), tone = v => GAM[Math.max(0, Math.min(4096, v * 4096)) | 0];
  const rgb = (L, a, b, out, at) => { const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3; out[at] = tone(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s); out[at + 1] = tone(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s); out[at + 2] = tone(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s); };
  const hex = c => c[0] === '#' ? [1, 3, 5].map(i => parseInt(c.substr(i, 2), 16)) : c.match(/[\d.]+/g).slice(0, 3).map(Number);
  // a sky as its rows, from the top to the ground
  const rows = bg => { if (seen.has(bg)) return seen.get(bg); let out = null; const i = (bg || '').lastIndexOf('linear-gradient('), g = i < 0 ? '' : bg.slice(i), ang = g.match(/(-?[\d.]+)deg/), st = [...g.matchAll(/(#[0-9a-f]{6}|rgba?\([^)]*\))\s+([\d.]+)%/gi)].map(m => [lab(hex(m[1])), +m[2] / 100]);
    if (st.length > 1 && (!ang || Math.abs(+ang[1] - 180) < 1)) out = Array.from({ length: N }, (_, n) => { const y = n / (N - 1); let j = st.findIndex(q => q[1] >= y); if (j < 0) return st[st.length - 1][0]; if (!j) return st[0][0]; const a = st[j - 1], b = st[j], k = (y - a[1]) / (b[1] - a[1] || 1); return a[0].map((v, c) => v + (b[0][c] - v) * k); });
    seen.set(bg, out); return out; };
  const band = (a, y) => { const q = clamp(y) * (N - 1), i = Math.min(N - 2, Math.floor(q)), k = q - i; return a[i].map((v, n) => v + (a[i + 1][n] - v) * k); };
  // the pace of it: cubic-bezier(.32, .04, .36, 1)
  const DR = Float32Array.from({ length: 1026 }, (_, i) => { const x = Math.min(1, i / 1024); let lo = 0, hi = 1; for (let n = 0; n < 24; n++) { const t = (lo + hi) / 2, X = 3 * (1 - t) * (1 - t) * t * 0.32 + 3 * (1 - t) * t * t * 0.36 + t * t * t; if (X < x) lo = t; else hi = t; } const t = (lo + hi) / 2; return 3 * (1 - t) * (1 - t) * t * 0.04 + 3 * (1 - t) * t * t + t * t * t; }), DRIFT = t => { const q = t * 1024, i = q | 0; return DR[i] + (DR[i + 1] - DR[i]) * (q - i); };
  const LAG = Float32Array.from({ length: W * HH }, (_, i) => { const d = Math.min(1, Math.hypot(((i % W) / (W - 1) - 0.5) * 0.42, (Math.floor(i / W) / (HH - 1) - HZ) * 1.5) / 0.82); return d * d * (3 - 2 * d); });
  const layer = (host, cls, bg) => { const l = el('div', cls, host); l.style.backgroundImage = bg; return l; };
  // host holds the sky. each(top, ground) is told the two end colors as they go
  const turn = (host, cls, bg, ms, each) => { const was = host._sky || {}; if (was.stop) was.stop(); const A0 = rows(was.bg), Z = rows(bg), me = host._sky = { bg, F: null, stop: null };
    const flat = R => { if (!each) return; const c = [0, 0, 0], say = r => { rgb(r[0], r[1], r[2], c, 0); return 'rgb(' + c.map(Math.round) + ')'; }; each(say(R[0]), say(R[N - 1])); };
    const clear = l => [...host.children].forEach(c => { if (c !== l) c.remove(); });
    if (!ms || asleep() || !was.bg) { clear(layer(host, cls, bg)); if (Z) flat(Z); return; }
    if ((!A0 && !was.F) || !Z) { const l = layer(host, cls, bg); if (Z) flat(Z); l.animate([{ opacity: 0 }, { opacity: 1 }], { duration: ms * 0.6, easing: EASE.soft }).onfinish = () => { while (l.previousElementSibling) l.previousElementSibling.remove(); }; return; }
    const A = new Float32Array(W * HH * 3); if (was.F) A.set(was.F); else for (let y = 0; y < HH; y++) { const a = band(A0, y / (HH - 1)); for (let x = 0; x < W; x++) A.set(a, (y * W + x) * 3); }
    const F = me.F = new Float32Array(A), c = document.createElement('canvas'), g = c.getContext('2d'), img = g.createImageData(W, HH), px = img.data; c.className = cls; c.width = W; c.height = HH; Object.assign(c.style, { position: 'absolute', inset: 0, width: '100%', height: '100%' });
    const t0 = DK.t, late = 0.18; let beat = 0;
    const draw = t => { const open = DRIFT(t), za = 1 / (1 + 0.16 * open), zb = 1.16 - 0.16 * open, lift = 0.022 * Math.sin(Math.PI * t);
      for (let y = 0; y < HH; y++) { const v = y / (HH - 1), B = band(Z, HZ + (v - HZ) * zb), Cb = Math.hypot(B[1], B[2]), hb = Math.atan2(B[2], B[1]), ya = clamp(HZ + (v - HZ) * za) * (HH - 1), y0 = Math.min(HH - 2, Math.floor(ya)), fy = ya - y0, glow = lift * Math.exp(-(((v - HZ) * 3.2) ** 2));
        // the two halves are the same, so one of them is worked out and set down twice
        for (let x = 0; x < W / 2; x++) { const i = y * W + x, p = (y0 * W + x) * 3, q = p + W * 3, k = DRIFT(clamp((t - LAG[i] * late) / (1 - late))), L0 = A[p] + (A[q] - A[p]) * fy, a0 = A[p + 1] + (A[q + 1] - A[p + 1]) * fy, b0 = A[p + 2] + (A[q + 2] - A[p + 2]) * fy;
          let a = a0 + (B[1] - a0) * k, b = b0 + (B[2] - b0) * k; const Ca = Math.hypot(a0, b0), m = clamp((Math.min(Ca, Cb) - 0.006) / 0.03);
          if (m > 0) { const ha = Math.atan2(b0, a0); let dh = hb - ha; if (dh > Math.PI) dh -= 2 * Math.PI; else if (dh < -Math.PI) dh += 2 * Math.PI; const by = ((ha + dh / 2) * 180 / Math.PI + 720) % 360, n = m * clamp((Math.PI - Math.abs(dh)) / 1.1) * (Math.abs(dh) < 0.5 ? 1 : clamp((Math.abs(by - 155) - 30) / 25)), h = ha + dh * k, C = Ca + (Cb - Ca) * k; a += (C * Math.cos(h) - a) * n; b += (C * Math.sin(h) - b) * n; }
          const L = L0 + (B[0] - L0) * k; for (const X of [x, W - 1 - x]) { const j = (y * W + X) * 3, u = (y * W + X) * 4; F[j] = L; F[j + 1] = a; F[j + 2] = b; if (X === x) rgb(L + glow, a, b, px, u); else { const o = (y * W + x) * 4; px[u] = px[o]; px[u + 1] = px[o + 1]; px[u + 2] = px[o + 2]; } px[u + 3] = 255; } } }
      g.putImageData(img, 0, 0); if (each && (!LITE || t >= 1 || (beat = (beat + 1) % 3) === 1)) { const css = n => 'linear-gradient(90deg,' + [0, 0.125, 0.25, 0.375, 0.5, 0.625, 0.75, 0.875, 1].map(x => { const i = (n * W + Math.round(x * (W - 1))) * 4; return 'rgb(' + px[i] + ',' + px[i + 1] + ',' + px[i + 2] + ')'; }) + ')'; each(css(0), css(HH - 1)); } };
    draw(0); host.appendChild(c);
    const step = () => { const t = Math.min(1, (DK.t - t0) / ms); draw(t); if (t < 1) return; stop(); me.F = null; me.stop = null; const l = layer(host, cls, bg); flat(Z); if (asleep()) return clear(l); l.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300 }).onfinish = () => { while (l.previousElementSibling) l.previousElementSibling.remove(); }; };
    const stop = repeat(LITE ? 40 : 16, step); me.stop = stop; };
  return { turn, rows };
})();

// ---- films ----
// a film is an ordinary video sitting in the picture that shows it, over its own first frame. it starts from the beginning every
// time its picture comes up, it goes round for as long as the picture is up, and the screens beside it never pull it anywhere.
// each file is fetched whole, nearest slide first, so by the time a slide is reached its film is already here. safari would rather
// be given a film's address than the fetched file, so it gets that, and whichever way fails once is swapped for the other
const FILMS = (() => {
  const SAFARI = 'webkitSupportsPresentationMode' in HTMLVideoElement.prototype || (/AppleWebKit/.test(navigator.userAgent) && !/Chrom|CriOS|Android/.test(navigator.userAgent)) || /iPhone|iPad|iPod/.test(navigator.userAgent);
  const file = f => 'vid/' + f.name + '.mp4?v=' + VER, from = f => f.plain || !f.url ? file(f) : f.url;
  const all = new Map(), line = []; let busy = 0;
  const get = name => { let f = all.get(name); if (!f) all.set(name, f = { name, url: null, plain: SAFARI, asked: false, spots: new Set(), manual: false, once: false, want: false }); return f; };
  // the film on screen comes first. while it is still arriving nothing else is fetched, so it has the whole connection to itself
  const waiting = () => { for (const f of all.values()) for (const s of f.spots) if (s.on && s.v && !s.v.error && s.v.readyState < 3) return true; return false; };
  const next = () => { while (busy < 2 && line.length && !waiting()) { const f = line.shift(); if (f.url) continue; busy++; const src = file(f);
    fetch(src).then(x => { if (!x.ok) throw 0; return x.blob(); }).then(b => { f.url = URL.createObjectURL(b.type ? b : new Blob([b], { type: 'video/mp4' })); }).catch(() => { f.url = src; f.plain = true; }).then(() => { busy--; f.spots.forEach(s => { if (s.on && !s.v) play(s); }); next(); }); } };
  // first: this film is needed now, so it streams straight into its own player and isn't fetched a second time beside it
  // safari plays a film from its address and never from a copy, so there a copy is only weight
  const load = (name, first) => { const f = get(name); if (f.url || STILL || first || SAFARI) return f; if (!f.asked) { f.asked = true; line.push(f); } next(); return f; };
  const make = s => { const v = s.v = document.createElement('video'); v.muted = v.defaultMuted = v.playsInline = true; v.loop = !s.f.once; v.preload = 'auto'; ['muted', 'playsinline', 'webkit-playsinline', 'disableremoteplayback', 'disablepictureinpicture'].forEach(a => v.setAttribute(a, '')); v.tabIndex = -1; v.style.opacity = 0; if (s.contain) v.style.objectFit = 'contain'; s.c.appendChild(v);
    // it shows itself once it has a frame to show. until then its first frame is already there, as a picture
    const up = () => { if (s.on || s.held) v.style.opacity = 1; }; v.addEventListener('playing', () => { if (v.requestVideoFrameCallback) v.requestVideoFrameCallback(up); else setTimeout(up, 60); }); v.addEventListener('timeupdate', () => { if (v.currentTime > 0.08) up(); });
    v.addEventListener('error', () => { if (s.v !== v || !v.error || (s.bad = (s.bad || 0) + 1) > 4) return; s.f.plain = !s.f.plain; const on = s.on; shut(s); if (on) play(s); }); return v; };
  const roll = v => { const p = v.play(); if (p && p.catch) p.catch(() => {}); };
  function play(s) { s.on = true; s.held = false; if (STILL) return; if (!s.f.url) load(s.f.name, true); const v = s.v || make(s); if (!v.src) v.src = from(s.f); v.loop = !s.f.once; if (!DK.hold && !document.hidden) roll(v); }
  // a film that is put away closes its player, and the next time it opens a new one. a player asked to go back and start over is the one
  // thing browsers disagree on, and this way there is never anything to go back in. what stays on the page is its first frame
  const shut = s => { const v = s.v; s.on = s.held = false; if (!v) return; s.v = null; v.pause(); v.removeAttribute('src'); v.load(); v.remove(); }, rest = shut;
  const up = s => { if (DK.t < s.at || !s.c.isConnected || s.c.closest('.meas')) return false; const sl = s.c.closest('.slide'), o = API.here && API.here(); if (sl && (!o || sl !== o.el) && sl !== API.coming) return false; return getComputedStyle(s.c).visibility !== 'hidden'; };
  // a film runs while a picture showing it is on the slide being looked at
  const sync = () => { if (DK.hold) return; all.forEach(f => { f.spots.forEach(s => { if (!s.c.isConnected) { if (++s.gone > 8) { shut(s); f.spots.delete(s); } return; } s.gone = 0; const want = f.manual ? f.want && up(s) : up(s);
      if (want && !s.on && !s.held) { s.seen = DK.t; play(s); } else if (!want && (s.on || s.held)) rest(s);
      else if (s.on && s.v && !document.hidden) { const v = s.v, t = v.currentTime; if (v.paused && !v.ended && v.readyState >= 2) roll(v);
        // one that has its picture and still isn't moving is opened again. one that is still arriving is left alone to arrive: opening it
        // again would throw away what has come so far and start over
        if (t !== s.was || v.ended || !v.src) { s.was = t; s.seen = DK.t; } else if (DK.t - s.seen > (v.readyState >= 3 ? 2500 : 20000)) { s.seen = DK.t; shut(s); play(s); } } }); }); next(); };
  const mount = (name, node, o) => { o = o || {}; const f = get(name), c = document.createElement('div'); c.className = 'film'; c.style.backgroundImage = 'url(vid/' + name + '.webp?v=' + VER + ')'; if (o.contain) { c.style.backgroundSize = 'contain'; c.style.backgroundRepeat = 'no-repeat'; c.style.backgroundColor = '#000'; } if (o.under) node.insertBefore(c, node.firstChild); else node.appendChild(c);
    const s = { f, c, v: null, on: false, held: false, gone: 0, contain: !!o.contain, at: DK.t + (o.after || 0) }; f.spots.add(s); if (!LITE) load(name); return { f, c, s, name }; };
  const one = n => { const f = all.get(n); if (!f) return null; for (const s of f.spots) if (s.v && s.c.isConnected && (s.on || s.held)) return s.v; return null; };
  // if a browser holds a film back until someone touches the page, the next press starts it
  ['pointerdown', 'touchend', 'keydown', 'click'].forEach(k => addEventListener(k, () => { if (!DK.hold) all.forEach(f => f.spots.forEach(s => { if (s.on && s.v && s.v.paused && !s.v.ended) roll(s.v); })); }, { capture: true, passive: true }));
  document.addEventListener('visibilitychange', () => all.forEach(f => f.spots.forEach(s => { if (!s.on || !s.v || DK.hold) return; if (document.hidden) s.v.pause(); else roll(s.v); })));
  const API = { here: null, coming: null, get, load, mount, sync,
    start: n => { const f = get(n); f.want = true; f.spots.forEach(s => { if (up(s)) { shut(s); play(s); } }); if (!f.url) load(n, true); }, stop: n => { const f = get(n); f.want = false; f.spots.forEach(rest); },
    // stopped where it is, and still on the page
    pause: n => { const f = get(n); f.want = false; f.manual = true; f.spots.forEach(s => { if (s.v && s.on) { s.v.pause(); s.on = false; s.held = true; } }); f.want = true; },
    // and on again from there
    go: n => { const f = get(n); f.want = true; f.spots.forEach(s => { if (s.v && s.held) { s.held = false; s.on = true; s.seen = DK.t; if (!DK.hold && !document.hidden) roll(s.v); } }); },
    time: n => { const v = one(n); return v ? v.currentTime : 0; }, moving: n => { const v = one(n); return !!(v && !v.paused && v.currentTime > 0.02); },
    hold: on => all.forEach(f => f.spots.forEach(s => { if (!s.on || !s.v) return; if (on) s.v.pause(); else roll(s.v); })),
    all };
  repeat(100, sync);
  return API;
})();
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
  o = o || {}; if (x.classList.contains('dim')) x.classList.add('gone');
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
    SKIES.turn(sky, 'skyl', bg, instant ? 0 : ms || T.sky);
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
      if (c._fig) continue;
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
      if (bw > 600 && g && b.h > 250 && b.w >= 380 && b.w <= 560 && b.x < bw * 0.3 && b.y + b.h > bh * 0.88) { if (!R.chat) R.chat = c; continue; }
      if (g && b.h >= 56 && b.h <= 84 && b.w >= 110 && b.w <= 760 && b.y < bh * 0.5 && parseFloat(c.style.borderRadius) >= 30) { R.pills.push(c); continue; }
      if (touch && !g && b.y > bh * 0.82 && b.h >= 56 && b.h <= 84 && b.w >= 300 && c.children.length >= 2) { R.bar = c; continue; }
    }
    if (!R.thread && R.chat) R.thread = [...R.chat.querySelectorAll('div')].find(d => d.style.maskImage && d.style.flexDirection === 'column') || null;
    R.pills.sort((a, b) => box(a).x - box(b).x);
    R.nav = R.pills.find(p => p.children.length === 3 && Math.abs(box(p).w - 174) < 16) || null;
    R.tools = R.nav ? R.pills.filter(p => p !== R.nav && Math.abs(box(p).y - box(R.nav).y) < 8).pop() || null : null;
    return R;
  }
  // the ground is the flat color at the foot of the sky. every shadow lies on it at one height, and whatever stood too high to belong to it comes down with it
  const GROUND = 988;
  // nothing comes down onto what he's typing in: where the composer stands on its own under a column, that column stays where it was drawn
  function settle(root, R) { const bar = R.composer && !(R.chat && R.chat.contains(R.composer)) && !(R.chat && box(R.chat).w && box(R.chat).x <= box(R.composer).x && box(R.chat).x + box(R.chat).w >= box(R.composer).x + box(R.composer).w && box(R.chat).y < box(R.composer).y - 60) ? box(R.composer) : null; const frame = new Set([R.ring, R.globe, R.name, R.composer, R.handle, R.chat, R.thread, ...R.pills].filter(Boolean)), kids = [...root.children], isSh = c => /blur\(/.test(c.style.filter) && !c.children.length && _px(c.style.height) <= 24 && _px(c.style.width) >= 120, B = new Map(kids.map(c => [c, box(c)]));
    kids.filter(isSh).forEach(s => { const b = B.get(s), dy = GROUND - b.y; if (dy < 14 || dy > 190) return; if (bar && b.x < bar.x + bar.w + 24 && b.x + b.w > bar.x - 24) return; const col = kids.filter(c => { if (c === s || isSh(c) || frame.has(c)) return false; const q = B.get(c), over = Math.min(q.x + q.w, b.x + b.w) - Math.max(q.x, b.x); return q.w * q.h > 0 && q.y > 120 && q.y + q.h <= b.y + 10 && over >= 0.6 * Math.min(q.w, b.w); });
      if (!col.length) return; [s, ...col].forEach(c => { c.style.top = _px(c.style.top) + dy + 'px'; B.set(c, box(c)); }); }); }
  function prepare(key) {
    const root = parseBoard(key), bg = root.style.backgroundImage; root.style.backgroundImage = 'none';
    if (S.dress) S.dress(key, root);
    // a screen can be set before its slide is on. it is laid out for a moment, unseen, so it can still be measured
    const off = []; for (let e = st; e && e !== document.body; e = e.parentElement) if (getComputedStyle(e).display === 'none') { off.push([e, e.style.display, e.style.visibility]); e.style.display = 'block'; e.style.visibility = 'hidden'; }
    meas.textContent = ''; meas.appendChild(root); hoist(root);
    [...root.children].forEach(c => { c._sig = _sig(c); });
    const R = roles(root); if (R.thread) markRows(R.thread); if (!(window.canon && window.canon(key, root, R, box)) && !touch) settle(root, R);
    off.forEach(([e, d, v]) => { e.style.display = d; e.style.visibility = v; });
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
    const kids = [...list.children], before = kids.map(c => c.getBoundingClientRect().top), q = kk(), fresh = []; let far = 0;
    add(fresh);
    kids.forEach((c, i) => { if (!c.isConnected) return; const d = (before[i] - c.getBoundingClientRect().top) / q; far = Math.max(far, Math.abs(d)); if (Math.abs(d) > 0.5) c.animate([{ translate: '0 ' + d + 'px' }, { translate: '0 0' }], { duration: T.turn, easing: EASE.water }); });
    // a new line waits for the ones above it to make room, so nothing is ever drawn over something still moving
    fresh.forEach((e, i) => arriveEl(e, Math.min(280, 60 + far * 2) + i * 45, { ms: 640, ease: EASE.soft }));
    while (list.children.length > 16) list.firstElementChild.remove();
  }
  const playTurn = (turn, gone) => addRows(turn.list, fresh => { if (gone) gone.remove(); turn.atoms.forEach(a => { if (a.part) { if (!a.row.isConnected) turn.list.appendChild(a.row); a.row.appendChild(a.part); fresh.push(a.part); } else { turn.list.appendChild(a.row); fresh.push(a.row); } }); });
  S.rows = add => { const l = S.R && S.R.thread; if (l) addRows(l, f => add(l, f)); };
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
    for (const ch of text) { c.textContent += ch; await w(30 + Math.random() * 34); }
    await w(240); tap(S.center(send && send !== c ? send : c), send); await w(200);
    c.textContent = ph; c.style.color = col;
  };
  // north at work: its circle completes beside what it is doing right now, and the ring at the top of the screen is lit until it is done
  const circle = (size, ms, thick) => { const e = parseHTML('<svg width="' + size + '" height="' + size + '" viewBox="0 0 24 24" style="display:block;flex-shrink:0;transform:rotate(-90deg)"><circle cx="12" cy="12" r="9" fill="none" stroke="#FFFFFF" stroke-opacity=".28" stroke-width="' + (thick || 4) + '"/><circle cx="12" cy="12" r="9" fill="none" stroke="#FFFFFF" stroke-width="' + (thick || 4) + '" stroke-dasharray="0.01 57"/></svg>');
    e.lastElementChild.animate([{ strokeDasharray: '0.01 57' }, { strokeDasharray: '57 57' }], { duration: ms, easing: 'cubic-bezier(.35,0,.4,1)', fill: 'forwards' }); return e; };
  S.circle = circle;
  const lit = on => { const r = S.R && S.R.ring; if (!r) return; if (on && r._c == null) r._c = r.style.outlineColor; r.style.transition = 'outline-color 380ms ' + EASE.soft; r.style.outlineColor = on ? '#FFFFFF' : r._c || ''; };
  // the line of words under way: each one gives way to the next
  const shine = e => { e.classList.add('shine'); return e; };
  const words = (e, list, each) => { let i = 0; e.textContent = list[0]; if (list.length < 2) return; const stop = repeat(each, () => { if (++i >= list.length || !e.isConnected) return stop(); const a = e.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, easing: EASE.soft, fill: 'forwards' }); a.onfinish = () => { e.textContent = list[i]; a.cancel(); e.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, easing: EASE.soft }); }; }); };
  S.work = async (w, what, ms) => { const l = S.R && S.R.thread, list = [].concat(what || 'thinking'), all = ms || 420 + list.length * 520; if (!l || asleep()) { await w(all); return null; }
    const row = el('div', 'work'); Object.assign(row.style, { display: 'flex', alignItems: 'center', gap: '10px', alignSelf: 'start', flexShrink: 0, height: '26px', paddingLeft: '4px' }); row._label = false;
    const t = el('div', ''); Object.assign(t.style, { font: '500 15px/21px "Inter", system-ui, sans-serif', color: '#FFFFFF', opacity: 0.86, whiteSpace: 'nowrap' }); row.append(shine(t));
    addRows(l, f => { l.appendChild(row); f.push(row); }); words(t, list, all * PACE / list.length); lit(true); await w(all); lit(false); return row; };
  S.say = async (w, typed, think) => {
    const turn = S.queue.shift(); if (!turn) return; let row = null;
    if (typed) await S.type(w, typed); else if (think !== false) row = await S.work(w, think);
    playTurn(turn, row);
    await w(T.turn + 80);
  };
  // something being made: it stands where it will be, soft and faint, and comes into focus as north works on it, with what is being done written under it
  S.making = (els, what, o) => { o = o || {}; els = [].concat(els).filter(Boolean); if (!els.length || !S.root) return async () => {}; const B = els.map(box), x = Math.min(...B.map(b => b.x)), y = Math.min(...B.map(b => b.y)), X = Math.max(...B.map(b => b.x + b.w)), Y = Math.max(...B.map(b => b.y + b.h)), list = [].concat(what), all = o.ms || 500 + list.length * 550, soft = LITE ? 0 : 1;
    els.forEach(e => { e.getAnimations().forEach(a => { if (!a.animationName) a.cancel(); }); e.style.visibility = ''; });
    const base = els.map(e => { const f = getComputedStyle(e).filter; return f === 'none' ? '' : f + ' '; }), op = els.map(e => +getComputedStyle(e).opacity || 1), A = asleep() ? [] : els.map((e, i) => e.animate([{ opacity: 0, filter: base[i] + 'blur(' + 46 * soft + 'px) saturate(.35)' }, { opacity: 0.42 * op[i], filter: base[i] + 'blur(' + 34 * soft + 'px) saturate(.5)', offset: 0.22 }, { opacity: 0.62 * op[i], filter: base[i] + 'blur(' + 16 * soft + 'px) saturate(.75)', offset: 0.68 }, { opacity: op[i], filter: base[i] + 'blur(0px) saturate(1)' }], { duration: all * PACE + 500, easing: 'cubic-bezier(.4,0,.5,1)', fill: 'backwards' }));
    const n = el('div', 'making', S.root); Object.assign(n.style, { position: 'absolute', left: x + 'px', top: (o.say != null ? o.say : Math.min(Y + 34, 1000)) + 'px', width: X - x + 'px', textAlign: 'center', zIndex: 45 });
    const t = el('div', ''); Object.assign(t.style, { font: '600 19px/26px "Inter", system-ui, sans-serif', color: '#FFFFFF', display: 'inline-block' }); n.append(shine(t)); words(t, list, all * PACE / list.length); arriveEl(n, 120, { ms: 400 }); lit(true);
    return async w => { await w(all); lit(false); recedeEl(n, () => n.remove(), { ms: 320 }); await w(o.after == null ? 700 : o.after); }; };
  S.drop = pat => { const l = S.R && S.R.thread; if (!l) return; const r = [...l.children].find(c => pat.test(c.textContent.trim())); if (r) addRows(l, () => r.remove()); };

  // ---- one board ----
  S.set = (key, arriving, opt) => {
    opt = opt || {}; S.gen++; stopTicks(); S.parked = false; host.textContent = ''; over.textContent = '';
    const N = prepare(key), from = S.heldFrom; S.heldFrom = null;
    const G = S.gliding; S.gliding = false; if (from != null && from !== N.bg) { skyTo(from, true); skyTo(N.bg, false, G ? 1600 : T.sky); } else skyTo(N.bg, true);
    host.appendChild(N.root); S.root = N.root; S.key = key; S.R = N.R; S.queue = []; if (S.onkey) S.onkey(key);
    if (opt.hold && S.R.thread) S.queue = holdRows(S.R.thread, opt.hold);
    float();
const calm = from == null || from === N.bg; if (S.ready && S.ready[key]) S.ready[key](!arriving ? 0 : calm ? (G ? 80 : 640) : G ? 900 : T.dawn);
    // it comes up once the color it belongs to is there. on the same color there is nothing to wait for but the words beside it
    if (arriving) { const still = from != null ? new Set([S.R.ring, S.R.globe]) : new Set(), dawn = from != null && from !== N.bg, wait = dawn ? (G ? 900 : T.dawn) : G ? 80 : 640, ms = G ? (dawn ? 800 : 480) : 950; S.up = DK.t + wait + ms * 0.7; let i = 0; [...S.root.children].forEach(c => { if (!still.has(c)) arriveEl(c, wait + Math.min(i++, 10) * (G ? 24 : 40), { ms, ease: G && !dawn ? EASE.settle : EASE.soft }); }); }
    return S;
  };
  // an empty room in a colorway: the sky and nothing on it yet
  S.clear = key => { S.gen++; stopTicks(); host.textContent = ''; over.textContent = ''; S.root = null; S.key = null; S.R = null; S.queue = []; S.parked = false; if (key) skyTo(parseBoard(key).style.backgroundImage, true); return S; };
  // the screen's contents recede while the slide around them changes. the ring and the globe stay
  S.park = () => { if (!S.root) return; S.gen++; stopTicks(); S.parked = true; const keep = new Set([S.R.ring, S.R.globe].filter(Boolean)); [...S.root.children].forEach(c => { if (!keep.has(c)) recedeEl(c, null, { ms: 320 }); }); [...over.children].forEach(c => recedeEl(c, null, { ms: 300 })); st.querySelectorAll('.ripple').forEach(r => r.remove()); };
  S.open = async (key, opt) => { if (!S.root || S.parked) { S.set(key, true, opt); if (!asleep() && S.up > DK.t + 640) await sleep(S.up - DK.t - 640); } else if (S.key !== key) await S.to(key, opt); else if (opt && opt.hold && S.R.thread && !S.queue.length) S.queue = holdRows(S.R.thread, opt.hold); return S; };

  // ---- turning one board into another ----
  let dusk = false;
  function restyle(x, y, hold) {
    const sy = y.getAttribute('style') || ''; if ((x.getAttribute('style') || '') === sy) return;
    const keep = hold ? ['left', 'top', 'right', 'bottom', 'width', 'height'].map(p => [p, x.style[p]]) : [];
    x.classList.add('mv'); x.setAttribute('style', sy); keep.forEach(([p, v]) => { if (v) x.style[p] = v; });
    if (dusk) x.classList.add('slow'); setTimeout(() => x.classList.remove('mv', 'slow'), dusk ? 1900 : 760);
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
    const turning = !asleep() && N.bg !== S.bg; if (turning) after(240, () => { if (gen === S.gen) skyTo(N.bg); }); else skyTo(N.bg);
    const pairs = [], top = (e, r) => e && e.parentNode === r;
    ['ring', 'globe', 'name', 'clock', 'composer', 'handle', 'bar', 'chat', 'nav', 'tools'].forEach(r => { if (top(A[r], S.root) && top(B[r], N.root)) pairs.push([A[r], B[r], r]); });
    const talk = same && !turning && top(A.thread, S.root) && top(B.thread, N.root);
    if (talk) pairs.push([A.thread, B.thread, 'thread']);
    { const a = [...S.root.children].find(c => c._fig), b = [...N.root.children].find(c => c._fig); if (a && b && touch && Math.abs(_px(a.style.height) - _px(b.style.height)) < 2) pairs.push([a, b, 'same']); }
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
    // when the color changes nothing of the old one stays on: only north's ring and the globe are the same on every sky
    if (turning || opt.whole) for (let i = pairs.length - 1; i >= 0; i--) if (!(opt.whole ? /^ring$/ : /^(ring|globe)$/).test(pairs[i][2])) { usedA.delete(pairs[i][0]); usedB.delete(pairs[i][1]); pairs.splice(i, 1); }
    const leaving = [...S.root.children].filter(x => !usedA.has(x)), fresh = [...N.root.children].filter(y => !usedB.has(y));
    // first, everything that is going leaves, completely
    const plans = [], fades = [];
    pairs.forEach(([x, y, r]) => { if (r === 'same' || r === 'thread') return; const pl = []; plan(x, y, 0, pl); if (!pl.length) return; plans.push(pl);
      pl.forEach(p => { if (p.self) fades.push(fadeOut(p.self)); else if (p.all) [...p.all.children].forEach(c => fades.push(fadeOut(c))); else if (p.one) fades.push(fadeOut(p.one)); }); });
    [...over.children].forEach(c => recedeEl(c, () => c.remove(), { ms: c._out || T.leave, plain: !!c._out }));
    leaving.forEach(x => recedeEl(x));
    if (leaving.length || fades.length) await sleep(T.leave + T.gap);
    if (turning) await sleep(240 + T.dawn - T.leave - T.gap);
    if (gen !== S.gen) return S;
    dusk = turning; const up = turning ? 1000 : 560;
    // then the screen is the next one: what holds takes its new look, what is new arrives
    leaving.forEach(x => x.remove());
    [...S.root.children].forEach(c => c.classList.remove('dim'));
    pairs.forEach(([x, y, r]) => {
      if (r === 'same' || r === 'thread' && false) return;
      restyle(x, y, true);
    });
    fades.forEach(a => a.cancel());
    plans.forEach(pl => pl.forEach(p => {
      if (p.self) { p.self.innerHTML = p.src.innerHTML; arriveEl(p.self, 0, { ms: up, plain: true }); }
      else if (p.all) { p.all.replaceChildren(...p.src.childNodes); [...p.all.children].forEach((c, i) => arriveEl(c, i * 12, { ms: up, plain: true })); }
      else if (p.one) { p.one.replaceWith(p.src); arriveEl(p.src, 0, { ms: up, plain: true }); }
      else if (p.look) { p.look.classList.add('mv'); p.look.setAttribute('style', p.src.getAttribute('style') || ''); const e = p.look; if (dusk) e.classList.add('slow'); setTimeout(() => e.classList.remove('mv', 'slow'), dusk ? 1900 : 760); }
    }));
    dusk = false;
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
    // what north is about to make isn't there yet, so it never shows and then goes away again
    if (S.veil) { [].concat(S.veil()).filter(Boolean).forEach(e => { e.style.visibility = 'hidden'; }); S.veil = null; }
    fresh.forEach((y, i) => arriveEl(y, Math.min(i, 9) * T.step, { ms: turning ? 1000 : T.enter, ease: EASE.soft }));
    float(); if (S.ready && S.ready[key]) S.ready[key](0);
    if (fresh.length && !asleep()) await sleep(opt.quick ? 200 : turning ? 1000 : 520);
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
  // a press is one small soft disc, once, where it was pressed. nothing rings out from it and the thing pressed doesn't flicker
  const rip = (p, on) => { const dark = on && inkOn(on) !== '#FFFFFF'; st.querySelectorAll('.ripple').forEach(r => r.remove()); const d = el('div', 'ripple', st); d.style.left = p[0] + 'px'; d.style.top = p[1] + 'px'; d.style.background = dark ? '#1B242C' : '#FFFFFF';
    d.animate([{ opacity: 0, scale: 0.55 }, { opacity: dark ? 0.3 : 0.6, scale: 0.86, offset: 0.3 }, { opacity: 0, scale: 1 }], { duration: 560, easing: 'cubic-bezier(.3,.5,.3,1)' }).onfinish = () => d.remove(); };
  S.ripple = p => rip(p, S.root);
  const tap = (p, e) => { if (!p || asleep()) return; rip(p, e && e.nodeType ? e : S.root); };
  S.tap = t => tap(where(t), Array.isArray(t) ? null : t && t.nodeType ? t : S.find(t));
  S.press = async (w, target, opt) => {
    const p = where(target); if (!p) { console.warn('press: nothing called ' + String(target) + ' on ' + S.key); return; }
    tap(p, Array.isArray(target) ? null : target.nodeType ? target : S.find(target));
    await w(opt && opt.hold != null ? opt.hold : 260);
  };
  S.rest = () => {};

  // ---- focus: the room behind softens to blur at 30 percent while something is open over it ----
  const toolRGB = () => { const e = S.R && (S.R.nav || S.R.composer || S.R.tools || S.R.bar); return _rgb(e ? getComputedStyle(e).backgroundColor : 'rgb(75,96,124)'); };
  const tint = (rgb, t) => 'rgb(' + rgb.map(v => Math.round(v + (255 - v) * t)).join(',') + ')';
  const focus = keep => { [...S.root.children].forEach(c => { if (!keep.has(c)) c.classList.add('dim'); }); };
  S.undim = () => { if (S.root) [...S.root.children].forEach(c => c.classList.remove('dim')); };
  const thumbs = {};
  // the globe opens its drawer: the exact markup in drawers/index.html, with this slide's moments as its recent rows, in the order
  // the slide visits them. it is there and then it isn't, and only one is ever open. pick is a row of recent, or -1 for home
  S.drawer = async (w, rows, pick, key, opt) => {
    const g = S.R && S.R.globe; if (!g || S.drawn || asleep()) { await S.to(key, Object.assign({ space: true }, opt)); return; }
    S.drawn = true; rip(S.center(g), g); await w(300);
    const D = window.DRAWER, sky = ((S.bg || '').match(/linear-gradient\(.*\)/) || [''])[0].match(/rgba?\([^)]*\)|#[0-9a-f]{6}/gi) || [], hex = c => c[0] === '#' ? [1, 3, 5].map(i => parseInt(c.substr(i, 2), 16)) : _rgb(c);
    const both = document.createElement('div'); both.innerHTML = D.html.replace('{recent}', () => rows.map(r => D.row.replace('{pic}', r[2]).replace('{what}', r[0]).replace('{where}', r[1])).join(''));
    const d = both.children[0], big = both.children[1]; d.classList.add('gdr');
    if (sky.length > 1) { const top = hex(sky[0]), tool = toolRGB(), land = hex(sky[sky.length - 1]); let ground = land.slice(), k = 0;
      // on the pale skies the ground is nearly white, and so is everything written on it, so it deepens toward the tool color until the last rows read
      const lum = c => { const [r, g, b] = c.map(v => { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; }; while (1.05 / (lum(ground.map((v, i) => v * 0.7 + land[i] * 0.3)) + 0.05) < 3.3) ground = k++ < 20 ? land.map((v, i) => v + (tool[i] - v) * k / 20) : ground.map(v => v * 0.98); ground = ground.map(Math.round);
      if (top.join() !== '30,31,46') d.style.background = 'linear-gradient(in oklab, rgba(' + top + ',.84), rgba(' + tool + ',.76) 55%, rgba(' + ground + ',.7))'; }
    const hl = d.querySelector('.hl'), y = pick < 0 ? 0 : (D.first || 106) + pick * 62; hl.style.opacity = 0; hl.style.transform = 'translate(0px, ' + y + 'px)';
    over.appendChild(d); over.appendChild(big);
    focus(new Set([S.R.ring, g].filter(Boolean))); g.classList.add('dim', 'gone'); [d, big].forEach(e => { e._out = 360; arriveEl(e, 0, { ms: 420, ease: EASE.soft, plain: true }); });
    await w(1500); rip([150, 204 + y + 34]); hl.style.transition = 'opacity 200ms ' + EASE.soft; hl.style.opacity = 1; await w(420);
    S.drawn = false; await S.to(key, Object.assign({ space: true, whole: true }, opt));
  };
  // keep going: the forward chevron is pressed and its pop-up unfolds from it, the one drawn on the what's next board,
  // in this screen's own tool colour. the picked row is what the screen turns into
  const ICON = { cube: 'M12 3L20 7.5V16.5L12 21L4 16.5V7.5ZM4 7.5L12 12L20 7.5M12 12V21', parts: 'M12 4L20 8.2L12 12.4L4 8.2L12 4ZM4.6 12.2L12 16.1L19.4 12.2M4.6 16L12 19.9L19.4 16', cut: 'M8.2 8L20 17.5M8.2 16L20 6.5M8.6 6.5A2.6 2.6 0 1 1 3.4 6.500A2.6 2.6 0 1 1 8.6 6.5M8.6 17.5A2.6 2.6 0 1 1 3.4 17.500A2.6 2.6 0 1 1 8.6 17.5', song: 'M9 17.5V6L19 4V15.5M9 17.5A2.5 2.5 0 1 1 4 17.500A2.5 2.5 0 1 1 9 17.5M19 15.5A2.5 2.5 0 1 1 14 15.500A2.5 2.5 0 1 1 19 15.5', cart: 'M3.5 4.5H6L8.2 15.5H18L20 7.5H6.8M9.5 19.4V19.5M16.8 19.4V19.5', cal: 'M5 6.5H19V19.5H5V6.5ZM5 10.5H19M9 4V8M15 4V8', star: 'M12 4.5L14.3 9.3L19.5 10L15.7 13.6L16.6 18.8L12 16.3L7.4 18.8L8.3 13.6L4.5 10L9.7 9.3L12 4.5Z', chair: 'M6.5 10.5V8C6.5 6.9 7.4 6 8.5 6H15.5C16.6 6 17.5 6.9 17.5 8V10.5M4 13C4 11.9 4.9 11 6 11C7.1 11 8 11.9 8 13V14.5H16V13C16 11.9 16.9 11 18 11C19.1 11 20 11.9 20 13V17.5H4V13ZM6.5 17.5V20', send: 'M5 12H19M13 6L19 12L13 18', sheet: 'M4.5 5.5H19.5V18.5H4.5V5.5ZM4.5 10H19.5M4.5 14.2H19.5M10 5.5V18.5', talk: 'M5 5.5H19C20.1 5.5 21 6.4 21 7.5V15C21 16.1 20.1 17 19 17H12L7.5 20.5V17H5C3.9 17 3 16.1 3 15V7.5C3 6.4 3.9 5.5 5 5.5Z' };
  S.keepGoing = async (w, rows, pick, key, opt) => {
    const nav = S.R && S.R.nav; if (!nav) { await S.to(key, opt); return; }
    const btn = nav.children[1], tool = toolRGB(), hex = '#' + tool.map(v => v.toString(16).padStart(2, '0')).join('').toUpperCase(), lift = tint(tool, 0.27);
    const tplRoot = parseBoard('briefC'), tpl = [...tplRoot.children].find(c => /send the brief to amy/.test(c.textContent));
    let html = tpl.outerHTML.replace(/#4B607C/g, hex).replace(/#7E8894/g, lift);
    // over the job screens' white page the pop-up is nearly solid, so what it says never competes with the page behind it
    if (/^[ij]\d/.test(S.key)) html = html.replace(hex + '4D', hex + 'F5').replace(hex + 'CC', '#' + toolRGB().map(v => Math.round(v + (255 - v) * 0.1).toString(16).padStart(2, '0')).join(''));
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
    await w(opt && opt.read || 1150);
    on.style.backgroundColor = onBg; tap(S.center(on)); await w(240);
    pop.animate([{ opacity: 1 }, { opacity: 0 }], { duration: T.leave, easing: EASE.soft, fill: 'forwards' }).onfinish = () => pop.remove();
    // some next steps change the screen he's already on, so it only comes back into focus
    if (opt && opt.stay) { [...S.root.children].forEach(c => c.classList.remove('dim')); btn.style.backgroundColor = 'transparent'; return; }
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
  S.every = (fn, ms) => { let home; S.ticks.push(repeat(ms, () => { if (home === undefined) home = scr.closest('.slide'); if (home && !home.classList.contains('on')) return; fn(); })); };
  return S;
}

// everything that floats does it on the browser's own animation, off the page's thread, and in step: one start for all of them
const FLOATS = /^(drift|ground|drift-in|ground-in)$/;
let floatAt = 0;
const inStep = all => { for (const a of document.getAnimations()) if (FLOATS.test(a.animationName || '') && (all || a.playState === 'running') && a.startTime !== floatAt) try { a.startTime = floatAt; } catch (e) {} };

// a script that plays while its slide is up and stops cleanly when the slide leaves
// how long a script lingers. one number for the whole deck
const PACE = 1.25;
function runner(o, fn) {
  let tok = 0;
  o.enter.push(() => {
    const t = ++tok; if (o.S) o.S.drawn = false;
    const w = ms => new Promise((res, rej) => after(ms >= 200 ? ms * PACE : ms, () => t === tok ? res() : rej('left')));
    // if a step of a script fails, the script starts its loop over, so a screen never freezes mid-flow
    (async () => { while (t === tok) { try { await fn(w); } catch (e) { if (e === 'left') return; console.error(e); await sleep(1200); } } })();
  });
  o.leave.push(() => { tok++; });
}
