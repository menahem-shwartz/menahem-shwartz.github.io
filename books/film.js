/* ההצגה כסרטון. לא הקלטת מסך: ההצגה רצה מחדש במסגרת נסתרת בגודל של סטורי, בשעון משלה, וכל תמונה מצוירת במלואה ונשלחת
   למקודד. לכן הסרטון חלק ב-30 תמונות בשנייה גם בטלפון איטי. הקול מנוגן מחדש לפי אותם רגעים.
   הכול קורה על המכשיר. המקודד: WebCodecs. האריזה ל-MP4: mp4-muxer (MIT). */
'use strict';
const FQ = new URLSearchParams(location.search).get('film'), FILM_W = 405, FILM_H = 720;
const filmCan = () => 'VideoEncoder' in window && 'VideoFrame' in window;

/* ---------- בתוך המסגרת הנסתרת ---------- */
// on: { frame(canvas, i, sec), stop() } . מחזיר Blob
async function filmMake(key, on) {
  const real = { now: performance.now.bind(performance), raf: window.requestAnimationFrame.bind(window), to: window.setTimeout.bind(window) }, W = 1080, H = 1920, K = W / FILM_W, FPS = 30, nap = ms => new Promise(ok => real.to(ok, ms)), mc = new MessageChannel(), wait = []; mc.port1.onmessage = () => wait.shift()?.(); const macro = () => new Promise(ok => { wait.push(ok); mc.port2.postMessage(0); });
  // בוחרים מקודד לפני שמתחילים. באפליקציית האנדרואיד הקובץ עובר לטלפון כטקסט דרך הזיכרון, ולכן שם הוא קטן יותר
  let size = [W, H], cfg = null; const small0 = !!window.ShelfNative; for (const [w, h, codecs] of [[1080, 1920, ['avc1.640028', 'avc1.4d0028', 'avc1.42e028']], [720, 1280, ['avc1.64001f', 'avc1.4d001f', 'avc1.42e01f']], [1080, 1920, ['vp09.00.40.08']], [720, 1280, ['vp09.00.31.08']]].filter(q => !small0 || q[0] < 1000)) { for (const codec of codecs) { const c = { codec, width: w, height: h, bitrate: w > 1000 ? 6e6 : small0 ? 2.2e6 : 3.2e6, framerate: FPS, latencyMode: 'quality', ...(codec.startsWith('avc') ? { avc: { format: 'avc' } } : {}) }; if ((await VideoEncoder.isConfigSupported(c).catch(() => ({}))).supported) { cfg = c; size = [w, h]; break; } } if (cfg) break; } if (!cfg) throw Error('codec');
  if (!window.Mp4Muxer) { const u = URL.createObjectURL(new Blob([await hallGet('lib/hall/mp4.js')], { type: 'text/javascript' })); try { await script(u); } finally { URL.revokeObjectURL(u); } window.Mp4Muxer ||= Mp4Muxer; }
  await Promise.all([loadQFonts(), ...['700 90px Plex', '600 40px Plex', '500 30px Plex', '400 30px Plex'].map(f => document.fonts.load(f, 'אב12'))]).catch(() => {});
  // ---- השעון של הסרטון
  let V = 0, raf = [], id = 1; const timers = new Map(), seen = new WeakMap(), over = new WeakSet();
  Object.defineProperty(performance, 'now', { value: () => V, configurable: true }); window.requestAnimationFrame = f => { raf.push([++id, f]); return id; }; window.cancelAnimationFrame = i => { raf = raf.filter(r => r[0] !== i); }; window.setTimeout = (f, ms = 0, ...a) => { timers.set(++id, [V + ms, f, a]); return id; }; window.clearTimeout = i => { timers.delete(i); }; navigator.vibrate = () => true;
  const out = document.createElement('canvas'), base = document.createElement('canvas'); out.width = base.width = W; out.height = base.height = H; const x = out.getContext('2d', { alpha: false }), bx = base.getContext('2d', { alpha: false }); let got = false, rec = false, t0 = 0, n = 0, err = null, ended = 0;
  FILM.on = true; FILM.pr = K; FILM.shot = c => { bx.drawImage(c, 0, 0, W, H); got = true; }; FILM.calls = []; FILM.mark = (k, a) => { FILM.calls.push([k, a, V]); };
  const step = el => { for (const a of el.getAnimations({ subtree: true })) { if (over.has(a)) continue; if (!seen.has(a)) { a.pause(); seen.set(a, V); } const t = V - seen.get(a), end = a.effect.getComputedTiming().endTime; if (t >= end) { over.add(a); a.finish(); } else a.currentTime = t; } };
  const tick = async () => { V += 1000 / FPS; for (const [i, [at, f, a]] of [...timers]) if (at <= V) { timers.delete(i); f(...a); } const el = $('.fin'); if (el) step(el); await macro(); if (el) step(el); const l = raf; raf = []; for (const [, f] of l) f(V); return $('.fin'); };
  const draw = filmPaint(x, W, H, K);
  void reel(key); const mux = new Mp4Muxer.Muxer({ target: new Mp4Muxer.ArrayBufferTarget(), video: { codec: cfg.codec.startsWith('avc') ? 'avc' : 'vp9', width: size[0], height: size[1] }, ...(FILM.audio = await filmAudioCfg(), FILM.audio ? { audio: { codec: FILM.audio.mux, sampleRate: FILM.audio.sampleRate, numberOfChannels: 2 } } : {}), fastStart: 'in-memory', firstTimestampBehavior: 'offset' });
  const enc = new VideoEncoder({ output: (c, m) => mux.addVideoChunk(c, m), error: e => { err = e; } }); enc.configure(cfg); let small = null; if (size[0] !== W) { small = document.createElement('canvas'); small.width = size[0]; small.height = size[1]; }
  // הטעינה רצה בקצב רגיל. הצילום מתחיל כשהסצנה הראשונה באוויר
  for (;;) {
    if (err) throw err; if (on.stop()) { enc.close(); return null; } got = false; const el = await tick(); if (!el) throw Error('closed'); if (!rec) { if (!got) { if (V > 60000) throw Error('start'); await nap(28); continue; } rec = true; t0 = V; }
    const fade = ended ? Math.min(1, Math.max(0, (V - ended - 2400) / 700)) : 0; draw(el, base, { t: V - t0, fade, end: ended ? V - ended : 0 });
    let src = out; if (small) { const s = small.getContext('2d', { alpha: false }); s.imageSmoothingQuality = 'high'; s.drawImage(out, 0, 0, size[0], size[1]); src = small; } const f = new VideoFrame(src, { timestamp: Math.round(n * 1e6 / FPS), duration: Math.round(1e6 / FPS) }); enc.encode(f, { keyFrame: n % 60 === 0 }); f.close(); n++; if (ended && !on.pic && V - ended > 2000) on.pic = out.toDataURL('image/jpeg', .8); on.frame(out, n, (V - t0) / 1000);
    while (enc.encodeQueueSize > 5) await nap(4); if (n % 6 === 0) await nap(0); if (!ended && el.classList.contains('end')) ended = V; if (ended && V - ended > 3200) break; if (n > FPS * 150) break;
  }
  await enc.flush(); enc.close(); if (err) throw err; const len = n / FPS; on.frame(out, n, len, true); if (FILM.audio) await filmAudio(mux, len, t0); mux.finalize(); return new Blob([mux.target.buffer], { type: 'video/mp4' });
}
async function filmAudioCfg() { if (!('AudioEncoder' in window) || !sndOn()) return null; for (const [codec, mux, sampleRate] of [['mp4a.40.2', 'aac', 44100], ['mp4a.40.2', 'aac', 48000], ['opus', 'opus', 48000]]) { const c = { codec, sampleRate, numberOfChannels: 2, bitrate: 160000 }; if ((await AudioEncoder.isConfigSupported(c).catch(() => ({}))).supported) return { ...c, mux }; } return null; }
// מנגנים את כל מה שההצגה ביקשה, באותם רגעים, ומקודדים
async function filmAudio(mux, len, t0) {
  const { mux: _, ...c } = FILM.audio, R = c.sampleRate; if (!FILM.calls.length) FILM.calls.push(['quiet', [], t0]); const ctx = new OfflineAudioContext(2, Math.ceil(len * R), R), B = sndBand(ctx); B.out.gain.value = .85; B.out.gain.setValueAtTime(.85, Math.max(0, len - 1.4)); B.out.gain.linearRampToValueAtTime(0, len); B.bank = await sndBank(ctx); const S1 = sndScore(B); B.big = S1.big; for (const [k, a, v] of FILM.calls) S1[k]?.((v - t0) / 1000 + .03, ...a);
  const b = await ctx.startRendering(), L = b.getChannelData(0), D = b.getChannelData(1); let err = null; const enc = new AudioEncoder({ output: (q, m) => mux.addAudioChunk(q, m), error: e => { err = e; } }); enc.configure(c); const N = 4800; for (let i = 0; i < L.length; i += N) { const k = Math.min(N, L.length - i), d = new Float32Array(k * 2); d.set(L.subarray(i, i + k), 0); d.set(D.subarray(i, i + k), k); const q = new AudioData({ format: 'f32-planar', sampleRate: R, numberOfFrames: k, numberOfChannels: 2, timestamp: Math.round(i / R * 1e6), data: d }); enc.encode(q); q.close(); } await enc.flush(); enc.close(); if (err) throw err;
}
// מצייר תמונה אחת: החלל, מעברים, הצללות וכל הטקסטים שעל הבמה, לפי מה שהדפדפן חישב להם
function filmPaint(x, W, H, K) {
  const layer = f => { const c = document.createElement('canvas'); c.width = W; c.height = H; f(c.getContext('2d')); return c; }, lin = (g, a, b, st) => { const q = g.createLinearGradient(0, a, 0, b); st.forEach(([o, c]) => q.addColorStop(o, c)); return q; }, INK = '9,4,1';
  const rad = (g, cx, cy, rx, ry, st) => { g.save(); g.translate(cx, cy); g.scale(1, ry / rx); const q = g.createRadialGradient(0, 0, 0, 0, 0, rx); st.forEach(([o, c]) => q.addColorStop(o, c)); g.fillStyle = q; g.fillRect(-W * 3, -H * 3 * rx / ry, W * 6, H * 6 * rx / ry); g.restore(); };
  const vig = layer(g => { rad(g, W / 2, H * .44, W * .95, H * .72, [[0, `rgba(${INK},0)`], [.42, `rgba(${INK},0)`], [1, `rgba(${INK},.62)`]]); g.fillStyle = lin(g, 0, H, [[0, `rgba(${INK},.42)`], [.17, `rgba(${INK},0)`], [.66, `rgba(${INK},0)`], [1, `rgba(${INK},.66)`]]); g.fillRect(0, 0, W, H); }), tow = layer(g => { g.fillStyle = lin(g, 0, H, [[0, `rgba(${INK},.86)`], [.14, `rgba(${INK},.86)`], [.4, `rgba(${INK},0)`], [.74, `rgba(${INK},0)`], [1, `rgba(${INK},.8)`]]); g.fillRect(0, 0, W, H); }), dawn = layer(g => rad(g, W / 2, H * .46, Math.hypot(W / 2, H * .54), Math.hypot(W / 2, H * .54), [[0, '#FFF3D6'], [.38, '#FFDFA3'], [.78, '#E9B26A'], [1, '#C98A55']]));
  const css = e => getComputedStyle(e), op = e => +css(e).opacity;
  const text = root => {
    const a0 = op(root); if (a0 < .012 || css(root).visibility === 'hidden') return; const rr = root.getBoundingClientRect(), sc = root.offsetWidth ? rr.width / root.offsetWidth : 1, w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), rg = document.createRange(); let nd;
    while ((nd = w.nextNode())) {
      if (!nd.data.trim()) continue; const p = nd.parentElement, dg = p.closest('.odo i'), clip = dg?.getBoundingClientRect(); if (clip) { const r = p.getBoundingClientRect(); if (r.bottom < clip.top + 1 || r.top > clip.bottom - 1 || clip.width < 1) continue; } if (p.closest('q') && !p.closest('.odo')) { /* ציטוט רגיל */ }
      let a = a0; for (let e = p; e && e !== root; e = e.parentElement) a *= op(e); if (a < .012) continue; const c = css(p); if (c.visibility === 'hidden') continue; const bl = p.offsetWidth > 6 ? p.getBoundingClientRect().width / p.offsetWidth : sc, k = Number.isFinite(bl) && bl > .05 ? bl : sc, fs = parseFloat(c.fontSize) * k * K; x.save(); x.globalAlpha = Math.min(1, a); x.font = `${c.fontWeight} ${fs}px ${c.fontFamily}`; x.fillStyle = c.color; x.direction = c.direction; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.shadowColor = 'rgba(13,6,3,.75)'; x.shadowBlur = 12 * K;
      if (clip) { x.beginPath(); x.rect((clip.left - 4) * K, clip.top * K, (clip.width + 8) * K, clip.height * K); x.clip(); }
      rg.selectNodeContents(nd); const rs = [...rg.getClientRects()].filter(r => r.width > .5), put = (t, r) => { const m = x.measureText(t), asc = m.fontBoundingBoxAscent, h = asc + m.fontBoundingBoxDescent; x.fillText(t, (r.left + r.width / 2) * K, (r.top + r.height / 2) * K - h / 2 + asc); };
      if (rs.length < 2 || clip) { if (rs[0]) put(nd.data.trim(), rs[0]); }
      else { const by = new Map(); for (const m of nd.data.matchAll(/\S+/g)) { rg.setStart(nd, m.index); rg.setEnd(nd, m.index + m[0].length); const r = rg.getBoundingClientRect(), y = Math.round(r.top / 4), o = by.get(y); if (!o) by.set(y, { t: m[0], left: r.left, right: r.right, top: r.top, height: r.height }); else { o.t += ' ' + m[0]; o.left = Math.min(o.left, r.left); o.right = Math.max(o.right, r.right); } } for (const o of by.values()) put(o.t, { left: o.left, width: o.right - o.left, top: o.top, height: o.height }); }
      x.restore();
    }
  };
  return (el, base, { t, fade, end }) => {
    x.globalAlpha = 1; x.fillStyle = '#0d0603'; x.fillRect(0, 0, W, H); const wc = $('.wcv', el), hv = $('.hall:not(.hold)', el); if (wc) x.drawImage(wc, 0, 0, W, H); else { if (hv) x.globalAlpha = op(hv); x.drawImage(base, 0, 0); x.globalAlpha = 1; const m = hv && /brightness\(([\d.]+)\)/.exec(css(hv).filter); if (m && +m[1] < 1) { x.fillStyle = `rgba(0,0,0,${1 - m[1]})`; x.fillRect(0, 0, W, H); } }
    for (const c of $$('.hall.hold', el)) { const a = op(c); if (a < .01) continue; const r = c.getBoundingClientRect(); x.globalAlpha = a; x.drawImage(c, r.left * K, r.top * K, r.width * K, r.height * K); } x.globalAlpha = 1;
    const isT = el.classList.contains('tow'); x.globalAlpha = el.classList.contains('end') ? .6 : 1; x.drawImage(isT ? tow : vig, 0, 0); x.globalAlpha = 1;
    const hd = $('.rhead', el), ho = hd ? op(hd) : 0; if (ho > .01 && !el.classList.contains('dsk')) { const r = hd.getBoundingClientRect(), a = (r.top - 60) * K, b = (r.bottom + 46) * K; x.globalAlpha = ho * (end ? Math.max(.5, 1 - end / 1600) : 1); x.fillStyle = lin(x, a, b, [[0, `rgba(${INK},.94)`], [.58, `rgba(${INK},.94)`], [1, `rgba(${INK},0)`]]); x.fillRect(0, a, W, b - a); x.globalAlpha = 1; }
    const md = $('.rmid', el), mo = md && css(md).visibility !== 'hidden' ? op(md) : 0; if (mo > .01) { const r = md.getBoundingClientRect(), rw = Math.min(FILM_W * 1.3, 560) * .73 * K / 2; x.globalAlpha = mo; rad(x, (r.left + r.width / 2) * K, (r.top + r.height / 2) * K, rw, rw / 1.5, [[0, 'rgba(13,6,3,.8)'], [.25, 'rgba(13,6,3,.8)'], [.62, 'rgba(13,6,3,.42)'], [1, 'rgba(13,6,3,0)']]); x.globalAlpha = 1; }
    const da = $('.dawn', el), dop = da ? op(da) : 0; if (dop > .01) { x.globalAlpha = dop; x.drawImage(dawn, 0, 0); x.globalAlpha = 1; } const mc = $('.fcv', el); if (mc?.width) x.drawImage(mc, 0, 0, W, H);
    for (const s of ['.rint', '.rmid', '.rhead', '.rpg', '.rcap']) { const e = $(s, el); if (e) text(e); }
    if (end > 600) { x.save(); x.globalAlpha = Math.min(1, (end - 600) / 700) * .85; x.font = `600 ${17 * K}px Plex`; x.fillStyle = '#E9D6B8'; x.textAlign = 'center'; x.direction = 'rtl'; x.shadowColor = '#0d0603'; x.shadowBlur = 20; x.fillText('המדף שלי', W / 2, H - 34 * K); x.restore(); }
    if (t < 500) { x.fillStyle = `rgba(5,2,1,${1 - t / 500})`; x.fillRect(0, 0, W, H); } if (fade) { x.fillStyle = `rgba(5,2,1,${fade})`; x.fillRect(0, 0, W, H); }
  };
}

/* ---------- המסך: התקדמות, תצוגה חיה ושיתוף ---------- */
let filmDone = {};
async function filmSheet(key) {
  if (!filmCan()) return toast('הדפדפן הזה לא יודע ליצור סרטונים. אפשר לשתף תמונה'); if (key.length === 4 && doneIn(key).length < 1) return; const nm = key.length === 4 ? `השנה שלי, ${key}` : mName(key), el = document.createElement('dialog'); el.className = 'fin flm'; el.setAttribute('aria-label', 'סרטון'); const sig = key + hallKey() + '|' + shList(key).map(b => b.id + (b.pages || 0)).join(); let stop = false, fr = null, lock = null, file = filmDone.sig === sig ? filmDone.file : null;
  document.body.append(el); el.showModal(); const close = () => { stop = true; fr?.remove(); lock?.release?.().catch(() => {}); NA?.awake?.(!!J && !J.done); el.close(); el.remove(); }; el.addEventListener('cancel', e => { e.preventDefault(); close(); });
  const ready = () => { const u = URL.createObjectURL(file); el.innerHTML = `<h2>הסרטון מוכן</h2><video class="fprv" src="${u}" poster="${filmDone.pic || ''}" controls playsinline loop></video><div class="fact"><button class="btn gold" data-f="share">${ic('share')}שיתוף</button><button class="btn" data-f="save">${ic('down')}שמירה</button></div><button class="btn" data-f="close">סגירה</button>`; };
  el.addEventListener('click', async e => { const b = e.target.closest('[data-f]'); if (!b) return; const f = b.dataset.f; if (f === 'close') return close(); if (f === 'save') { download(file); return toast('הסרטון נשמר בהורדות'); } if (f === 'again') { el.innerHTML = ''; return run(); }
    if (!navigator.canShare?.({ files: [file] })) { download(file); return toast('הסרטון נשמר בהורדות, ומשם אפשר לשלוח אותו'); } try { await navigator.share({ files: [file] }); } catch (x) { if (x.name !== 'AbortError') toast('השיתוף לא הצליח. אפשר לשמור ולשלוח מהגלריה'); } });
  async function run() {
    el.innerHTML = `<h2>יוצר את הסרטון</h2><p class="fsub">${nm}. כל תמונה מצוירת באיכות מלאה, וזה לוקח כמה דקות. כדאי להשאיר את המסך פתוח.</p><canvas class="fprv" width="405" height="720"></canvas><div class="bar"><i style="width:0"></i></div><p class="num fpc" aria-live="polite">מתחיל…</p><button class="btn" data-f="close">ביטול</button>`; try { lock = await navigator.wakeLock?.request('screen'); } catch { /* לא חובה */ } NA?.awake?.(true);
    const pv = $('canvas', el).getContext('2d'), n = shList(key).length, guess = key.length === 4 && n > 7 ? 76 : 16 + Math.max(2.5 * Math.min(n, 4), Math.min(14, n * 1.8)), t0 = performance.now(); fr = document.createElement('iframe'); fr.className = 'ffr'; fr.setAttribute('aria-hidden', 'true'); fr.tabIndex = -1; fr.width = FILM_W; fr.height = FILM_H; fr.src = `./?film=${key}${DEMO ? '&demo=1' : ''}`; el.append(fr);
    try {
      await new Promise((ok, no) => { fr.onload = ok; fr.onerror = no; }); const w = fr.contentWindow; for (let i = 0; i < 300 && !w.filmReady && !stop; i++) await napJ(100); if (stop) return; if (!w.filmReady) throw Error('load');
      const on = { stop: () => stop, frame: (c, i, sec, last) => { if (i % 4 && !last) return; if ($('.fpc', el)) { const p = Math.min(.985, sec / guess); if (i % 8 === 0 || last) pv.drawImage(c, 0, 0, 405, 720); $('.bar i', el).style.width = p * 100 + '%'; const left = (performance.now() - t0) / p * (1 - p) / 1000; $('.fpc', el).textContent = last ? 'מוסיף את המוזיקה…' : i < 90 ? 'מתחיל…' : `${Math.round(p * 100)}%, נשאר${left > 75 ? `ו בערך ${Math.round(left / 60)} דקות` : left > 45 ? 'ה בערך דקה' : 'ה פחות מדקה'}`; } } }, blob = await w.filmReady.make(key, on);
      if (stop || !blob) return; file = new File([blob], `my-shelf-${key}.mp4`, { type: 'video/mp4' }); filmDone = { sig, file, pic: on.pic }; fr.remove(); fr = null; lock?.release?.().catch(() => {}); buzz([14, 50, 14]); ready();
    } catch (e) { console.error('film', e); if (stop) return; fr?.remove(); fr = null; el.innerHTML = `<h2>הסרטון לא נוצר</h2><p class="fsub">${e?.message === 'codec' ? 'הטלפון לא תומך ביצירת וידאו מתוך האפליקציה.' : 'משהו נעצר באמצע. אפשר לנסות שוב, עם המסך פתוח.'}</p><button class="btn gold" data-f="again">ניסיון נוסף</button><button class="btn" data-f="close">סגירה</button>`; }
  }
  file ? ready() : run();
}
