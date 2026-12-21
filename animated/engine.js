// The boards run here as their own Paper code. A stage holds one live board inside a device screen and turns it into
// the next board of a flow the way the product does: whatever two boards share holds still, what leaves recedes all
// the way out, then what is new arrives from depth, gently. Nothing slides, and the glass carries a small idle drift.
const EASE = { camera: 'cubic-bezier(.4,0,.1,1)', settle: 'cubic-bezier(.2,0,0,1)', soft: 'cubic-bezier(.4,0,.6,1)', water: 'cubic-bezier(.3,0,.1,1)' };
const T = { leave: 640, enter: 980, wait: 420, step: 70, sky: 1500 };
const BD = window.BD || {};
const _tpl = document.createElement('template');
const parseHTML = html => { _tpl.innerHTML = html; return document.importNode(_tpl.content.firstElementChild, true); };
const parseBoard = key => parseHTML(BD[key].html);
const _sig = n => n.nodeType === 3 ? n.nodeValue : n.outerHTML.replace(/ class="[^"]*"/g, '');
const _kids = n => [...n.childNodes].filter(c => c.nodeType === 1 || (c.nodeType === 3 && c.nodeValue.trim()));
const _key = n => n.nodeType === 3 ? '#t' : n.tagName + '|' + (n.getAttribute('layer-name') || '');
const _abs = n => n.nodeType === 1 && n.style && n.style.position === 'absolute';
const _px = v => { const f = parseFloat(v); return isNaN(f) ? null : f; };
const _edges = ['left', 'top', 'right', 'bottom'];
function _near(x, y) {
  if (!_abs(x) || !_abs(y)) return true;
  for (const p of _edges) { const a = _px(x.style[p]), b = _px(y.style[p]); if (a != null && b != null && Math.abs(a - b) > 30) return false; }
  return true;
}
// order-keeping pairing of two child lists: identical nodes anchor, same-named neighbours in the same place pair up
function _align(A, B) {
  const n = A.length, m = B.length, sa = A.map(_sig), sb = B.map(_sig), ka = A.map(_key), kb = B.map(_key);
  const W = (i, j) => sa[i] === sb[j] ? 3 : (ka[i] === kb[j] && _near(A[i], B[j]) ? 1 : 0);
  const M = Array.from({ length: n + 1 }, () => new Int32Array(m + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) { const w = W(i, j); M[i][j] = Math.max(M[i + 1][j], M[i][j + 1], w ? w + M[i + 1][j + 1] : 0); }
  const out = []; let i = 0, j = 0;
  while (i < n && j < m) { const w = W(i, j); if (w && M[i][j] === w + M[i + 1][j + 1]) { out.push([i, j, w === 3]); i++; j++; } else if (M[i + 1][j] >= M[i][j + 1]) i++; else j++; }
  return out;
}
// arriving from depth, and receding into it
function arriveEl(y, delay, light, deep) {
  if (y.nodeType !== 1) return;
  const cs = getComputedStyle(y), f = cs.filter === 'none' ? 'blur(0px)' : cs.filter, sg = y.closest('.stage'), u = sg ? parseFloat(sg.dataset.u) : 1;
  const from = light ? { opacity: 0 } : { opacity: 0, filter: 'blur(' + (deep ? 13 : 7 * u) + 'px)', scale: deep ? 0.93 : 0.972 }, to = light ? { opacity: cs.opacity } : { opacity: cs.opacity, filter: f, scale: 1 };
  return y.animate([from, to], { duration: deep ? 1250 : T.enter, delay: delay || 0, easing: EASE.settle, fill: 'backwards' });
}
function recedeEl(x, then) {
  const cs = getComputedStyle(x), sg = x.closest('.stage'), u = sg ? parseFloat(sg.dataset.u) : 1;
  const a = x.animate([{ opacity: cs.opacity, filter: cs.filter === 'none' ? 'blur(0px)' : cs.filter, scale: 1 }, { opacity: 0, filter: 'blur(' + 7 * u + 'px)', scale: 0.975 }], { duration: T.leave, easing: EASE.soft, fill: 'forwards' });
  if (then) a.onfinish = then;
  return a;
}

function stage(scr, bw, bh, touch) {
  const k = Math.max(scr._w / bw, scr._h / bh), u = 1 / k;
  const st = el('div', 'stage', scr); st.dataset.u = Math.min(u, 2.2);
  Object.assign(st.style, { width: bw + 'px', height: bh + 'px', left: (scr._w - bw * k) / 2 + 'px', top: (scr._h - bh * k) / 2 + 'px', transform: 'scale(' + k + ')' });
  st.style.setProperty('--u', u + 'px');
  const sky = el('div', 'sky', st), host = el('div', 'host', st), ghosts = el('div', 'ghosts', st), menu = el('div', 'ringmenu', st);
  const hand = el('div', 'hand' + (touch ? ' touch' : ''), st);
  const S = { el: st, k, bw, bh, key: null, root: null, bg: '', ticks: [], hx: bw * 0.6, hy: bh * 0.66 };
  const kk = () => st.getBoundingClientRect().width / bw || 1;
  const stopTicks = () => { S.ticks.forEach(clearInterval); S.ticks = []; };
  const box = e => { const r = e.getBoundingClientRect(), o = st.getBoundingClientRect(), q = kk(); return { x: (r.left - o.left) / q, y: (r.top - o.top) / q, w: r.width / q, h: r.height / q }; };

  function skyTo(bg, instant) {
    if (bg === S.bg) return; S.bg = bg;
    const l = el('div', 'skyl', sky); l.style.backgroundImage = bg;
    if (instant) { [...sky.children].forEach(c => c !== l && c.remove()); return; }
    l.animate([{ opacity: 0 }, { opacity: 1 }], { duration: T.sky, easing: EASE.camera }).onfinish = () => [...sky.children].forEach(c => c !== l && c.remove());
  }
  function float() {
    if (!S.root) return;
    let i = 0;
    for (const c of S.root.children) {
      const glass = c.style.backdropFilter || c.style.webkitBackdropFilter;
      if (!glass) continue;
      if (!c.classList.contains('drift')) {
        const w = _px(c.style.width) || 0, h = _px(c.style.height) || 0;
        if (w * h > bw * bh * 0.45) continue;
        c.classList.add('drift');
        c.style.setProperty('--dx', (i % 2 ? -1.6 : 1.6) * u + 'px'); c.style.setProperty('--dy', -3.4 * u + 'px'); c.style.setProperty('--dl', (-1.7 * i) + 's');
      }
      i++;
    }
  }
  function leave(x) {
    if (x.nodeType !== 1) { x.remove(); return; }
    const b = box(x), cs = getComputedStyle(x);
    if (!b.w || !b.h) { x.remove(); return; }
    const g = document.createElement('div'); g.className = 'ghost';
    Object.assign(g.style, { left: b.x + 'px', top: b.y + 'px', width: b.w + 'px', height: b.h + 'px', color: cs.color, font: cs.font, letterSpacing: cs.letterSpacing, textAlign: cs.textAlign });
    x.remove(); x.classList.remove('drift', 'dim');
    Object.assign(x.style, { position: 'absolute', left: '0', top: '0', right: 'auto', bottom: 'auto', margin: '0', width: b.w + 'px', height: b.h + 'px', translate: 'none', flex: 'none' });
    if (/translate/.test(x.style.transform)) x.style.transform = 'none';
    g.appendChild(x); ghosts.appendChild(g);
    recedeEl(x, () => g.remove());
  }
  function pulse(p) { if (p && p.animate) p.animate([{ opacity: 0.15 }, { opacity: getComputedStyle(p).opacity }], { duration: 620, easing: EASE.water }); }
  function patch(a, b, depth, ctx) {
    const A = _kids(a), B = _kids(b), pairs = _align(A, B);
    const ma = new Set(pairs.map(p => p[0])), mb = new Map(pairs.map(p => [p[1], p]));
    A.forEach((x, i) => { if (!ma.has(i)) { leave(x); ctx.left++; } });
    const fresh = [];
    let ref = null;
    for (let j = B.length - 1; j >= 0; j--) {
      const y = B[j], p = mb.get(j);
      if (p) { const x = A[p[0]]; ref = p[2] ? x : update(x, y, depth, ctx); }
      else { a.insertBefore(y, ref); fresh.unshift(y); ref = y; }
    }
    fresh.forEach(y => ctx.fresh.push([y, fresh.length > 14]));
  }
  function update(x, y, depth, ctx) {
    if (x.nodeType !== y.nodeType) { x.parentNode.insertBefore(y, x); x.nodeType === 1 ? leave(x) : x.remove(); ctx.fresh.push([y, false]); return y; }
    if (x.nodeType === 3) { if (x.nodeValue !== y.nodeValue) { x.nodeValue = y.nodeValue; pulse(x.parentNode); } return x; }
    if (x.tagName.toLowerCase() === 'svg' || x.namespaceURI !== 'http://www.w3.org/1999/xhtml' || depth > 8) { x.parentNode.insertBefore(y, x); leave(x); ctx.left++; ctx.fresh.push([y, false]); return y; }
    const sx = x.getAttribute('style'), sy = y.getAttribute('style');
    if (sx !== sy) {
      const keep = ['--dx', '--dy', '--dl'].map(v => [v, x.style.getPropertyValue(v)]);
      // a piece that two boards share stays exactly where it is, even if the boards drew it a few pixels apart
      const hold = _abs(x) && _abs(y) ? _edges.map(p => [p, x.style[p]]) : [];
      x.classList.add('mv'); x.setAttribute('style', sy || ''); keep.forEach(([v, val]) => val && x.style.setProperty(v, val));
      hold.forEach(([p, v]) => { if (v && x.style[p] && _px(v) != null) x.style[p] = v; });
      setTimeout(() => x.classList.remove('mv'), 900);
    }
    const ln = y.getAttribute('layer-name'); if (ln != null) x.setAttribute('layer-name', ln);
    patch(x, y, depth + 1, ctx);
    return x;
  }

  S.set = (key, arriving) => {
    stopTicks(); host.textContent = ''; ghosts.textContent = ''; menu.textContent = ''; menu.classList.remove('open');
    const root = parseBoard(key); skyTo(root.style.backgroundImage, true); root.style.backgroundImage = 'none';
    if (S.dress) S.dress(key, root);
    host.appendChild(root); S.root = root; S.key = key; float();
    if (arriving) [...root.children].forEach((c, i) => arriveEl(c, 120 + Math.min(i, 14) * T.step));
    return S;
  };
  // an empty room in a colorway: the sky and nothing on it yet
  S.clear = key => { stopTicks(); host.textContent = ''; ghosts.textContent = ''; menu.textContent = ''; S.root = null; S.key = null; if (key) skyTo(parseBoard(key).style.backgroundImage, true); return S; };
  // turn the board on the stage into another one
  S.to = key => {
    if (!S.root) return S.set(key, true);
    if (key === S.key) return S;
    stopTicks(); S.undim();
    const next = parseBoard(key); skyTo(next.style.backgroundImage); next.style.backgroundImage = 'none';
    if (S.dress) S.dress(key, next);
    const ctx = { fresh: [], left: 0 };
    patch(S.root, next, 0, ctx);
    const wait = ctx.left ? T.wait : 60;
    ctx.fresh.forEach(([y, many], i) => arriveEl(y, wait + Math.min(i, 14) * T.step, many));
    S.root.setAttribute('style', next.getAttribute('style')); S.root.setAttribute('layer-name', next.getAttribute('layer-name') || '');
    S.key = key; float();
    return S;
  };
  // the smallest element whose text is exactly this (or matches a pattern)
  S.find = (t, nth) => {
    if (!S.root) return null;
    const ok = s => t instanceof RegExp ? t.test(s) : s === t, hit = [];
    const w = document.createTreeWalker(S.root, NodeFilter.SHOW_ELEMENT);
    for (let n = w.nextNode(); n; n = w.nextNode()) if (ok(n.textContent.trim()) && ![...n.children].some(c => ok(c.textContent.trim()))) hit.push(n);
    return hit[nth || 0] || null;
  };
  S.center = e => { const b = box(e); return [b.x + b.w / 2, b.y + b.h / 2]; };
  S.box = box;
  const where = t => Array.isArray(t) ? t : (typeof t === 'string' || t instanceof RegExp) ? (S.find(t) ? S.center(S.find(t)) : null) : t && t.nodeType ? S.center(t) : null;
  // the hand is north's ring: it travels to a control, rests on it, and presses
  S.move = async (w, target, quick) => {
    const p = where(target); if (!p) { console.warn('hand: nothing called ' + String(target) + ' on ' + S.key); return null; }
    const d = Math.hypot(p[0] - S.hx, p[1] - S.hy) * S.k, ms = touch ? 0 : Math.max(520, Math.min(1250, 360 + d * 2.1));
    hand.style.transition = touch ? 'opacity 260ms ease' : 'translate ' + ms + 'ms ' + EASE.water + ', opacity 320ms ease';
    hand.style.translate = p[0] + 'px ' + p[1] + 'px'; hand.style.opacity = 1; S.hx = p[0]; S.hy = p[1];
    await w(ms + (touch ? 300 : quick ? 120 : 260));
    return p;
  };
  S.press = async (w, target, opt) => {
    const p = await S.move(w, target); if (!p) return;
    hand.animate([{ scale: 1 }, { scale: 0.72 }, { scale: 1 }], { duration: 360, easing: 'ease-out' });
    const ring = el('div', 'ripple', st); ring.style.left = p[0] + 'px'; ring.style.top = p[1] + 'px';
    ring.animate([{ scale: 0.35, opacity: 0.5 }, { scale: 1, opacity: 0 }], { duration: 620, easing: 'ease-out' }).onfinish = () => ring.remove();
    await w(opt && opt.hold != null ? opt.hold : 320);
    if (touch) hand.style.opacity = 0;
  };
  S.rest = () => { hand.style.opacity = 0; };
  // carrying something across the board: a copy of it travels with the hand and settles where it is dropped
  S.drag = async (w, from, to) => {
    const e = from && from.nodeType ? from : S.find(from), p = e && await S.move(w, e); if (!p) return;
    const b = box(e), g = e.cloneNode(true);
    Object.assign(g.style, { position: 'absolute', left: b.x + 'px', top: b.y + 'px', width: b.w + 'px', height: b.h + 'px', margin: '0', zIndex: 5, transition: 'translate 1300ms ' + EASE.water + ', scale 1300ms ' + EASE.water + ', opacity 500ms ease' });
    ghosts.appendChild(g); hand.animate([{ scale: 1 }, { scale: 0.78 }], { duration: 220, fill: 'forwards' });
    await w(260);
    const q = where(to); g.style.translate = (q[0] - p[0]) + 'px ' + (q[1] - p[1]) + 'px'; g.style.scale = 0.8;
    hand.style.transition = 'translate 1300ms ' + EASE.water; hand.style.translate = q[0] + 'px ' + q[1] + 'px'; S.hx = q[0]; S.hy = q[1];
    await w(1420); hand.animate([{ scale: 0.78 }, { scale: 1 }], { duration: 260, fill: 'forwards' });
    g.style.opacity = 0; setTimeout(() => g.remove(), 520);
  };
  // the ring's trail: north's ring unfolds the other spaces bare beneath it while the room behind blurs to 30 percent,
  // the hand rests on one, and that space arrives
  S.ringEl = () => S.root && [...S.root.children].find(c => c.style.outlineStyle === 'solid' && _px(c.style.width) <= 24 && _px(c.style.top) < 140);
  S.undim = () => { if (S.root) [...S.root.children].forEach(c => c.classList.remove('dim')); menu.classList.remove('open'); };
  S.ringTo = async (w, rows, pick, key) => {
    const r = S.ringEl(); if (!r) { S.to(key); return; }
    await S.move(w, r);
    const b = box(r), oc = (getComputedStyle(r).outlineColor.match(/[\d.]+/g) || [255, 255, 255]).slice(0, 3), ink = 'rgb(' + oc.join(',') + ')';
    menu.textContent = ''; Object.assign(menu.style, { right: (bw - (b.x + b.w)) - 14 + 'px', top: b.y + b.h + 22 + 'px', color: ink });
    rows.forEach((t, i) => { const row = el('div', 'barerow', menu); row.style.transitionDelay = (i * 46) + 'ms'; el('span', 'sw', row); el('span', '', row).textContent = t[0]; if (t[1]) el('span', 'sub', row).textContent = '· ' + t[1]; });
    [...S.root.children].forEach(c => { if (c !== r) c.classList.add('dim'); });
    void menu.offsetWidth; menu.classList.add('open');
    await w(950);
    const row = menu.children[pick]; await S.move(w, row); row.classList.add('hover'); await w(420);
    hand.animate([{ scale: 1 }, { scale: 0.72 }, { scale: 1 }], { duration: 360, easing: 'ease-out' }); row.classList.add('picked');
    await w(380);
    S.to(key);
  };
  // keep going: the forward chevron is pressed, its pop-up hangs from it over the room blurred to 30 percent, and the
  // picked row is what the screen turns into
  const ICON = { cal: 'M5 6.5H19V19.5H5V6.5ZM5 10.5H19M9 4V8M15 4V8', star: 'M12 4.5L14.3 9.3L19.5 10L15.7 13.6L16.6 18.8L12 16.3L7.4 18.8L8.3 13.6L4.5 10L9.7 9.3L12 4.5Z', chair: 'M6.5 10.5V8C6.5 6.9 7.4 6 8.5 6H15.5C16.6 6 17.5 6.9 17.5 8V10.5M4 13C4 11.9 4.9 11 6 11C7.1 11 8 11.9 8 13V14.5H16V13C16 11.9 16.9 11 18 11C19.1 11 20 11.9 20 13V17.5H4V13ZM6.5 17.5V20M17.5 17.5V20' };
  S.keepGoing = async (w, at, rows, pick, key) => {
    const pill = [...S.root.children].find(c => { const b = box(c); return c.style.backdropFilter && at[0] > b.x && at[0] < b.x + b.w && at[1] > b.y && at[1] < b.y + b.h; });
    const rgb = ((pill ? getComputedStyle(pill).backgroundColor : 'rgb(75,96,124)').match(/[\d.]+/g) || [75, 96, 124]).slice(0, 3).map(Number), c = a => 'rgba(' + rgb.join(',') + ',' + a + ')', tint = 'rgb(' + rgb.map(v => Math.round(v + (255 - v) * 0.2)).join(',') + ')';
    await S.press(w, at);
    const btn = pill && [...pill.children].find(e => { const b = box(e); return at[0] > b.x && at[0] < b.x + b.w; });
    if (btn) { btn.style.transition = 'background-color 300ms ease'; btn.style.backgroundColor = tint; btn.style.borderRadius = '999px'; }
    const chev = '<svg width="18" height="18" viewBox="0 0 18 18" style="flex-shrink:0"><path d="M7 4l5 5-5 5" fill="none" stroke="#FFFFFFB3" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    const row = (r, on) => '<div class="kgrow" style="align-items:center;border-radius:28px;box-sizing:border-box;display:flex;flex-shrink:0;gap:12px;height:56px;padding-left:8px;padding-right:14px;transition:background-color 300ms ease"' + (on ? ' data-pick="1"' : '') + '><div style="align-items:center;background-color:#FFFFFF26;border-radius:20px;display:flex;flex-shrink:0;height:40px;justify-content:center;width:40px"><svg width="18" height="18" viewBox="0 0 24 24"><path d="' + ICON[r[0]] + '" fill="none" stroke="#FFFFFF" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/></svg></div><div style="color:#FFFFFFE6;flex:1 1 0%;font-family:Inter, system-ui;font-size:15px;font-weight:500;line-height:20px">' + r[1] + '</div>' + chev + '</div>';
    const pop = parseHTML('<div style="-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);background-color:' + c(0.3) + ';border-radius:34px;box-shadow:#FFFFFF33 0px 1px 0px inset;box-sizing:border-box;display:flex;flex-direction:column;gap:10px;left:' + (at[0] - 28) + 'px;padding:14px;position:absolute;top:' + (at[1] + 56) + 'px;width:440px"><div style="background-color:' + c(0.8) + ';border-radius:30px;box-shadow:#FFFFFF40 0px 1px 0px inset;box-sizing:border-box;display:flex;flex-direction:column;gap:2px;padding:5px">' + rows.map((r, i) => row(r, i === pick)).join('') + '</div><div style="align-items:center;background-color:' + c(0.7) + ';border-radius:25px;box-shadow:#FFFFFF40 0px 1px 0px inset;box-sizing:border-box;display:flex;height:50px;padding-left:18px;color:#FFFFFFA6;font-family:Inter, system-ui;font-size:15px;font-weight:500">something else</div></div>');
    [...S.root.children].forEach(e => { const t = _px(e.style.top), hh = _px(e.style.height) || 30; if (!(t < 150 && hh <= 80) && !(t > 930 && e.style.backdropFilter)) e.classList.add('dim'); });
    ghosts.appendChild(pop); arriveEl(pop, 80);
    await w(1500);
    const on = pop.querySelector('[data-pick]'); await S.move(w, on); on.style.backgroundColor = tint; await w(520);
    hand.animate([{ scale: 1 }, { scale: 0.72 }, { scale: 1 }], { duration: 360, easing: 'ease-out' });
    await w(420); recedeEl(pop, () => pop.remove());
    S.to(key);
  };
  // the conversation plays: the question is typed into the composer, sent, and north's answer arrives
  const rowOf = e => { let n = e; while (n.parentNode && n.parentNode !== S.root && n.parentNode.children.length < 3) n = n.parentNode; return n; };
  S.holdBack = (...texts) => {
    const rows = texts.map(t => S.find(t)).filter(Boolean).map(rowOf); if (!rows.length) return null;
    const list = rows[0].parentNode, first = rows[0], prev = first.previousElementSibling;
    const lastB = box(rows[rows.length - 1]), H = lastB.y + lastB.h - (prev ? box(prev).y + box(prev).h : box(first).y);
    rows.forEach(r => { r.style.opacity = 0; });
    const before = [...list.children].slice(0, [...list.children].indexOf(first));
    before.forEach(r => { r.style.translate = '0 ' + H + 'px'; });
    return { rows, before };
  };
  S.say = async (w, held, i, typed) => {
    if (!held || !held.rows[i]) return;
    const row = held.rows[i];
    if (typed) {
      const c = S.find(/^(what's on your mind|something else|find a space, or ask north)$/);
      if (c) { const ph = c.textContent, op = c.style.opacity, col = c.style.color; await S.move(w, c, true); c.style.opacity = 1; c.style.color = 'inherit'; c.textContent = '';
        for (const ch of typed) { c.textContent += ch; await w(24 + Math.random() * 36); }
        await w(460); c.textContent = ph; c.style.opacity = op; c.style.color = col; }
    }
    const rest = held.rows.slice(i + 1), b = box(row), last = rest.length ? box(rest[rest.length - 1]) : null, left = last ? (last.y + last.h) - (b.y + b.h) : 0;
    [...held.before, ...held.rows.slice(0, i + 1)].forEach(r => { r.style.transition = 'translate 760ms ' + EASE.water; r.style.translate = left ? '0 ' + left + 'px' : 'none'; });
    row.style.opacity = '';
    arriveEl(row, 180);
    await w(1000);
  };
  // a running clock in the board's own text: "0:42" counts down, "16:42" counts up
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
