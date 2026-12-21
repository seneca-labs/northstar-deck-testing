// The boards run here as their own Paper code. A stage holds one live board inside a device screen and turns it into
// the next board of a flow the way the product does: whatever two boards share holds still, what leaves recedes,
// what is new arrives from depth, nothing slides, and the floating instruments carry a small idle drift.
const EASE = { camera: 'cubic-bezier(.4,0,.1,1)', settle: 'cubic-bezier(.2,0,0,1)', soft: 'cubic-bezier(.4,0,.6,1)', water: 'cubic-bezier(.3,0,.1,1)' };
const BD = window.BD || {};
const _tpl = document.createElement('template');
const parseBoard = key => { _tpl.innerHTML = BD[key].html; return document.importNode(_tpl.content.firstElementChild, true); };
const _sig = n => n.nodeType === 3 ? n.nodeValue : n.outerHTML.replace(/ class="[^"]*"/g, '');
const _kids = n => [...n.childNodes].filter(c => c.nodeType === 1 || (c.nodeType === 3 && c.nodeValue.trim()));
const _key = n => n.nodeType === 3 ? '#t' : n.tagName + '|' + (n.getAttribute('layer-name') || '');
const _abs = n => n.nodeType === 1 && n.style && n.style.position === 'absolute';
const _px = v => { const f = parseFloat(v); return isNaN(f) ? null : f; };
function _near(x, y) {
  if (!_abs(x) || !_abs(y)) return true;
  for (const p of ['left', 'top', 'right', 'bottom']) { const a = _px(x.style[p]), b = _px(y.style[p]); if (a != null && b != null && Math.abs(a - b) > 28) return false; }
  return true;
}
// order-keeping pairing of two child lists: identical nodes anchor, same-named neighbours in the same place pair up
function _align(A, B) {
  const n = A.length, m = B.length, sa = A.map(_sig), sb = B.map(_sig), ka = A.map(_key), kb = B.map(_key);
  const W = (i, j) => sa[i] === sb[j] ? 3 : (ka[i] === kb[j] && _near(A[i], B[j]) ? 1 : 0);
  const T = Array.from({ length: n + 1 }, () => new Int32Array(m + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) { const w = W(i, j); T[i][j] = Math.max(T[i + 1][j], T[i][j + 1], w ? w + T[i + 1][j + 1] : 0); }
  const out = []; let i = 0, j = 0;
  while (i < n && j < m) { const w = W(i, j); if (w && T[i][j] === w + T[i + 1][j + 1]) { out.push([i, j, w === 3]); i++; j++; } else if (T[i + 1][j] >= T[i][j + 1]) i++; else j++; }
  return out;
}

function stage(scr, bw, bh, touch) {
  const k = Math.max(scr._w / bw, scr._h / bh);
  const st = el('div', 'stage', scr);
  Object.assign(st.style, { width: bw + 'px', height: bh + 'px', left: (scr._w - bw * k) / 2 + 'px', top: (scr._h - bh * k) / 2 + 'px', transform: 'scale(' + k + ')' });
  const sky = el('div', 'sky', st), host = el('div', 'host', st), ghosts = el('div', 'ghosts', st);
  const hand = el('div', 'hand' + (touch ? ' touch' : ''), st);
  hand.style.setProperty('--u', (1 / k) + 'px');
  if (!touch) hand.innerHTML = '<svg viewBox="0 0 24 24"><path d="M5 3l14 8.2-6.2 1.5L9.6 19z" fill="#111" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/></svg>';
  const S = { el: st, k, bw, bh, key: null, root: null, bg: '', ticks: [], hx: bw * 0.62, hy: bh * 0.7 };
  const kk = () => st.getBoundingClientRect().width / bw || 1;
  const stopTicks = () => { S.ticks.forEach(clearInterval); S.ticks = []; };

  function skyTo(bg, instant) {
    if (bg === S.bg) return; S.bg = bg;
    const l = el('div', 'skyl', sky); l.style.backgroundImage = bg;
    if (instant) { [...sky.children].forEach(c => c !== l && c.remove()); return; }
    l.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 760, easing: EASE.camera }).onfinish = () => [...sky.children].forEach(c => c !== l && c.remove());
  }
  function float() {
    if (!S.root) return;
    let i = 0;
    for (const c of S.root.children) {
      const glass = c.style.backdropFilter || c.style.webkitBackdropFilter;
      if (!glass || c.classList.contains('drift')) { if (glass) i++; continue; }
      const w = _px(c.style.width) || 0, h = _px(c.style.height) || 0;
      if (w * h > bw * bh * 0.45) continue;
      c.classList.add('drift');
      c.style.setProperty('--dx', (i % 2 ? -1 : 1) * 2 * (1 / k) * 0.75 + 'px'); c.style.setProperty('--dy', -3.2 * (1 / k) * 0.75 + 'px'); c.style.setProperty('--dl', (-1.7 * i) + 's'); i++;
    }
  }
  function enter(y, i, many) {
    if (y.nodeType !== 1) return;
    const cs = getComputedStyle(y), f = cs.filter === 'none' ? 'blur(0px)' : cs.filter;
    const from = many ? { opacity: 0 } : { opacity: 0, filter: 'blur(' + (6 / S.k * 0.6) + 'px)' }, to = many ? { opacity: cs.opacity } : { opacity: cs.opacity, filter: f };
    y.animate([from, to], { duration: 520, delay: 90 + Math.min(i, 12) * 46, easing: EASE.settle, fill: 'backwards' });
  }
  function leave(x) {
    if (x.nodeType !== 1) { x.remove(); return; }
    const r = x.getBoundingClientRect(), o = st.getBoundingClientRect(), q = kk(), cs = getComputedStyle(x);
    if (!r.width || !r.height) { x.remove(); return; }
    const g = document.createElement('div'); g.className = 'ghost';
    Object.assign(g.style, { left: (r.left - o.left) / q + 'px', top: (r.top - o.top) / q + 'px', width: r.width / q + 'px', height: r.height / q + 'px', color: cs.color, font: cs.font, letterSpacing: cs.letterSpacing, textAlign: cs.textAlign });
    const op = cs.opacity, fl = cs.filter === 'none' ? 'blur(0px)' : cs.filter;
    x.remove(); x.classList.remove('drift');
    Object.assign(x.style, { position: 'absolute', left: '0', top: '0', right: 'auto', bottom: 'auto', margin: '0', width: r.width / q + 'px', height: r.height / q + 'px', translate: 'none', flex: 'none' });
    if (/translate/.test(x.style.transform)) x.style.transform = 'none';
    g.appendChild(x); ghosts.appendChild(g);
    x.animate([{ opacity: op, filter: fl }, { opacity: 0, filter: 'blur(' + (6 / S.k * 0.6) + 'px)' }], { duration: 380, easing: EASE.soft, fill: 'forwards' }).onfinish = () => g.remove();
  }
  function pulse(p) { if (p && p.animate) p.animate([{ opacity: 0.2 }, { opacity: getComputedStyle(p).opacity }], { duration: 448, easing: EASE.water }); }
  function patch(a, b, depth, ctx) {
    const A = _kids(a), B = _kids(b), pairs = _align(A, B);
    const ma = new Set(pairs.map(p => p[0])), mb = new Map(pairs.map(p => [p[1], p]));
    A.forEach((x, i) => { if (!ma.has(i)) leave(x); });
    const fresh = [];
    let ref = null;
    for (let j = B.length - 1; j >= 0; j--) {
      const y = B[j], p = mb.get(j);
      if (p) { const x = A[p[0]]; ref = p[2] ? x : update(x, y, depth, ctx); }
      else { a.insertBefore(y, ref); fresh.unshift(y); ref = y; }
    }
    const many = fresh.length > 14;
    fresh.forEach(y => enter(y, ctx.n++, many));
  }
  function update(x, y, depth, ctx) {
    if (x.nodeType === 3 || y.nodeType === 3) { if (x.nodeType !== y.nodeType) { x.parentNode.insertBefore(y, x); x.nodeType === 1 ? leave(x) : x.remove(); enter(y, ctx.n++); return y; } if (x.nodeValue !== y.nodeValue) { x.nodeValue = y.nodeValue; pulse(x.parentNode); } return x; }
    if (x.tagName.toLowerCase() === 'svg' || x.namespaceURI !== 'http://www.w3.org/1999/xhtml' || depth > 8) { x.parentNode.insertBefore(y, x); leave(x); enter(y, ctx.n++); return y; }
    const sx = x.getAttribute('style'), sy = y.getAttribute('style');
    if (sx !== sy) {
      const keep = ['--dx', '--dy', '--dl'].map(v => [v, x.style.getPropertyValue(v)]);
      x.classList.add('mv'); x.setAttribute('style', sy || ''); keep.forEach(([v, val]) => val && x.style.setProperty(v, val));
      setTimeout(() => x.classList.remove('mv'), 620);
    }
    const ln = y.getAttribute('layer-name'); if (ln != null) x.setAttribute('layer-name', ln);
    patch(x, y, depth + 1, ctx);
    return x;
  }

  // put a board on the stage at once
  S.set = (key, arriving) => {
    stopTicks(); host.textContent = ''; ghosts.textContent = '';
    const root = parseBoard(key); skyTo(root.style.backgroundImage, true); root.style.backgroundImage = 'none';
    host.appendChild(root); S.root = root; S.key = key; float();
    if (arriving) [...root.children].forEach((c, i) => enter(c, i * 1.3));
    return S;
  };
  // an empty room in a colorway: the sky and nothing on it yet
  S.clear = key => { stopTicks(); host.textContent = ''; ghosts.textContent = ''; S.root = null; S.key = null; if (key) { const r = parseBoard(key); skyTo(r.style.backgroundImage, true); } return S; };
  // turn the board on the stage into another one
  S.to = key => {
    if (!S.root) return S.set(key, true);
    if (key === S.key) return S;
    stopTicks();
    const next = parseBoard(key); skyTo(next.style.backgroundImage); next.style.backgroundImage = 'none';
    const ctx = { n: 0 };
    patch(S.root, next, 0, ctx);
    S.root.setAttribute('style', next.getAttribute('style')); S.root.setAttribute('layer-name', next.getAttribute('layer-name') || '');
    S.key = key; float();
    return S;
  };
  // the smallest element whose text is exactly this (or matches a pattern)
  S.find = (t, nth) => {
    if (!S.root) return null;
    const hit = [];
    const w = document.createTreeWalker(S.root, NodeFilter.SHOW_ELEMENT);
    for (let n = w.nextNode(); n; n = w.nextNode()) { const s = n.textContent.trim(); if ((t instanceof RegExp ? t.test(s) : s === t) && ![...n.children].some(c => { const cs = c.textContent.trim(); return t instanceof RegExp ? t.test(cs) : cs === t; })) hit.push(n); }
    return hit[nth || 0] || null;
  };
  S.named = (name, nth) => S.root ? S.root.querySelectorAll('[layer-name="' + name + '"]')[nth || 0] || null : null;
  S.center = e => { const r = e.getBoundingClientRect(), o = st.getBoundingClientRect(), q = kk(); return [(r.left - o.left + r.width / 2) / q, (r.top - o.top + r.height / 2) / q]; };
  const where = t => Array.isArray(t) ? t : (typeof t === 'string' || t instanceof RegExp) ? (S.find(t) ? S.center(S.find(t)) : null) : t && t.nodeType ? S.center(t) : null;
  // the hand: a cursor on a desktop, a fingertip on a phone. it travels to a control and presses it
  S.press = async (w, target, opt) => {
    const p = where(target); if (!p) { console.warn('press: nothing called ' + String(target) + ' on ' + S.key); return; }
    opt = opt || {};
    const d = Math.hypot(p[0] - S.hx, p[1] - S.hy) * S.k, ms = touch ? 0 : Math.max(380, Math.min(900, 260 + d * 1.5));
    hand.style.transition = touch ? 'opacity 160ms ease' : 'translate ' + ms + 'ms ' + EASE.water + ', opacity 200ms ease';
    hand.style.translate = p[0] + 'px ' + p[1] + 'px'; hand.style.opacity = 1; S.hx = p[0]; S.hy = p[1];
    await w(ms + (touch ? 220 : 140));
    hand.animate([{ scale: 1 }, { scale: 0.82 }, { scale: 1 }], { duration: 240, easing: 'ease-out' });
    const ring = el('div', 'ring', st); ring.style.setProperty('--u', (1 / k) + 'px'); ring.style.left = p[0] + 'px'; ring.style.top = p[1] + 'px';
    ring.animate([{ scale: 0.3, opacity: 0.55 }, { scale: 1, opacity: 0 }], { duration: 460, easing: 'ease-out' }).onfinish = () => ring.remove();
    await w(opt.hold == null ? 200 : opt.hold);
    if (touch) hand.style.opacity = 0;
  };
  S.rest = () => { hand.style.opacity = 0; };
  // a running clock in the board's own text: "0:42" counts down, "16:42" counts up, "1:52 / 3:10" counts up on its first part
  S.tick = (t, dir, every) => {
    const e = S.find(t); if (!e) return;
    let node = null; const tw = document.createTreeWalker(e, NodeFilter.SHOW_TEXT); for (let n = tw.nextNode(); n; n = tw.nextNode()) if (/\d+:\d\d/.test(n.nodeValue)) { node = n; break; }
    if (!node) return;
    S.ticks.push(setInterval(() => {
      node.nodeValue = node.nodeValue.replace(/(\d+):(\d\d)(?::(\d\d))?/, (m, a, b, c) => {
        let s = c != null ? (+a) * 3600 + (+b) * 60 + (+c) : (+a) * 60 + (+b); s = Math.max(0, s + dir);
        if (c != null) return Math.floor(s / 3600) + ':' + String(Math.floor(s / 60) % 60).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
        return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
      });
    }, every || 1000));
  };
  S.every = (fn, ms) => { S.ticks.push(setInterval(fn, ms)); };
  return S;
}

// a script that plays while its slide is up and stops cleanly when the slide leaves
function runner(o, fn) {
  let tok = 0;
  o.enter.push(() => {
    const t = ++tok;
    const w = ms => new Promise((res, rej) => setTimeout(() => t === tok ? res() : rej('left'), ms));
    (async () => { try { while (t === tok) await fn(w); } catch (e) { if (e !== 'left') console.error(e); } })();
  });
  o.leave.push(() => { tok++; });
}
