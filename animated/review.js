// Review: a voice note on each slide. Press the button (or r), say what is wrong, press again. The recording and what
// was heard are saved by the local server into the deck's feedback folder, named by slide, where Claude reads them.
// On the hosted page there is no server, so the words are kept in this browser and "copy notes" puts them on the clipboard.
(() => {
  const LOCAL = /^(localhost|127\.0\.0\.1|\[::1\]|.*\.local|\d+\.\d+\.\d+\.\d+)$/.test(location.hostname);
  if (!LOCAL && !new URLSearchParams(location.search).has('review')) return;
  const bar = document.getElementById('rev'), btn = document.getElementById('recb'), lab = document.getElementById('recl'), where = document.getElementById('revw'), said = document.getElementById('revs'), typed = document.getElementById('revt'), copy = document.getElementById('revc');
  bar.classList.add('on');
  ['click', 'mousedown', 'touchstart'].forEach(t => bar.addEventListener(t, e => e.stopPropagation()));
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  let rec = null, sr = null, chunks = [], t0 = 0, finals = '', interim = '', events = [], startSlide = 0, tm = null, stream = null, counts = {};
  const kept = () => { try { return JSON.parse(localStorage.getItem('ns-notes') || '[]'); } catch (e) { return []; } };
  const keep = n => { try { const a = kept(); a.push(n); localStorage.setItem('ns-notes', JSON.stringify(a)); } catch (e) {} copy.style.display = ''; };
  if (!LOCAL && kept().length) copy.style.display = '';
  const stamp = () => { const d = new Date(), p = n => String(n).padStart(2, '0'); return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + '_' + p(d.getHours()) + p(d.getMinutes()) + p(d.getSeconds()); };
  const label = i => 'page ' + (i + 1) + (slides[i] && slides[i].name ? ', ' + slides[i].name : '');
  const show = () => { const n = counts[cur] || 0; where.textContent = (cur + 1) + ' of ' + slides.length + (n ? ' · ' + n + (n === 1 ? ' note' : ' notes') : ''); };
  window.onSlide = i => { show(); if (rec) events.push({ t: +((performance.now() - t0) / 1000).toFixed(1), slide: i + 1, name: slides[i].name }); };
  async function send(meta, blob) {
    meta.page = location.href; meta.agent = navigator.userAgent;
    try {
      const r = await fetch('note', { method: 'POST', headers: { 'X-Note': encodeURIComponent(JSON.stringify(meta)), 'Content-Type': blob ? blob.type || 'application/octet-stream' : 'text/plain' }, body: blob || '' });
      if (!r.ok) throw new Error(r.status);
      return true;
    } catch (e) { keep(meta); return false; }
  }
  async function start() {
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch (e) { said.textContent = 'the microphone is blocked for this page, type the note instead'; return; }
    const type = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/webm'].find(t => window.MediaRecorder && MediaRecorder.isTypeSupported(t)) || '';
    chunks = []; finals = ''; interim = ''; events = []; startSlide = cur; t0 = performance.now();
    rec = new MediaRecorder(stream, type ? { mimeType: type } : undefined);
    rec.ondataavailable = e => { if (e.data && e.data.size) chunks.push(e.data); };
    rec.start(1000);
    if (SR) { try {
      sr = new SR(); sr.continuous = true; sr.interimResults = true; sr.lang = 'en-US';
      sr.onresult = e => { interim = ''; for (let i = e.resultIndex; i < e.results.length; i++) { const r = e.results[i]; if (r.isFinal) finals += r[0].transcript.trim() + ' '; else interim += r[0].transcript; } said.textContent = (finals + interim).slice(-160); };
      sr.onend = () => { if (rec && sr) { try { sr.start(); } catch (e) {} } };
      sr.onerror = () => {};
      sr.start();
    } catch (e) { sr = null; } }
    bar.classList.add('rec'); said.textContent = SR ? 'listening' : 'recording';
    tm = setInterval(() => { const s = Math.floor((performance.now() - t0) / 1000); lab.textContent = 'stop · ' + Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }, 250);
  }
  function stop() {
    const r = rec, s = sr; rec = null; sr = null; clearInterval(tm); bar.classList.remove('rec'); lab.textContent = 'voice note';
    if (s) { try { s.stop(); } catch (e) {} }
    r.onstop = async () => {
      stream.getTracks().forEach(t => t.stop());
      const blob = new Blob(chunks, { type: r.mimeType || 'audio/webm' });
      const meta = { kind: 'voice', slide: startSlide + 1, name: slides[startSlide].name, at: stamp(), seconds: +((performance.now() - t0) / 1000).toFixed(1), heard: (finals + interim).trim(), moved: events, ext: /mp4/.test(blob.type) ? 'm4a' : 'webm' };
      counts[startSlide] = (counts[startSlide] || 0) + 1; show();
      const ok = await send(meta, blob);
      said.textContent = ok ? 'saved to the feedback folder · ' + label(startSlide) : (meta.heard ? 'kept in this browser, use copy notes' : 'could not save the recording here, type the note instead');
    };
    r.stop();
  }
  window.toggleNote = () => { if (rec) stop(); else start(); };
  btn.addEventListener('click', () => { btn.blur(); window.toggleNote(); });
  typed.addEventListener('keydown', async e => {
    if (e.key !== 'Enter' || !typed.value.trim()) return;
    const meta = { kind: 'typed', slide: cur + 1, name: slides[cur].name, at: stamp(), heard: typed.value.trim() };
    typed.value = ''; counts[cur] = (counts[cur] || 0) + 1; show();
    const ok = await send(meta, null); said.textContent = ok ? 'saved · ' + label(cur) : 'kept in this browser, use copy notes';
  });
  copy.addEventListener('click', async () => {
    const text = kept().map(n => 'page ' + n.slide + ' (' + n.name + '), ' + n.at + ': ' + (n.heard || '[no words heard]')).join('\n\n');
    try { await navigator.clipboard.writeText(text); said.textContent = 'copied, paste it into the chat'; } catch (e) { prompt('copy these notes', text); }
  });
  addEventListener('keydown', e => { if (e.key === 'b' && e.target.tagName !== 'INPUT') bar.classList.toggle('on'); });
  show();
})();
