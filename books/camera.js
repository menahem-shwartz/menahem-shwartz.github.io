/* המצלמה: בחירת העדשה הנכונה, מיקוד, זום ופנס. משמש את סריקת הברקוד ואת צילום הציטוט. */
'use strict';
const camSave = v => { try { if (v == null) return localStorage.getItem('cam') || ''; localStorage.setItem('cam', v); } catch { /* אין אחסון */ } return ''; };
const camWait = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(Error('timeout')), ms))]), nap = ms => new Promise(r => setTimeout(r, ms));
// בטלפון עם כמה עדשות הדפדפן בוחר לפעמים עדשה רחבה בלי מיקוד. הראשית היא זו עם המספר הנמוך ביותר
function camRank(d) {
  const l = d.label.toLowerCase(), n = /camera2? (\d+)/.exec(l); if (/ultra|tele|depth|macro|infrared/.test(l)) return 50; if (/triple|dual wide/.test(l)) return -2; if (/dual/.test(l)) return -1; return n ? +n[1] : 5;
}
async function openCam(v, { w = 1920, h = 1080, zoom = 1 } = {}) {
  let stream = null, track = null, caps = {}, st = {}, z = 1, css = 1, dead = false, list = [], id = '', back = 0;
  const get = async want => { stream?.getTracks().forEach(t => t.stop()); stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { ...(want ? { deviceId: { exact: want } } : { facingMode: { ideal: 'environment' } }), width: { ideal: w }, height: { ideal: h } } }); if (dead) { stream.getTracks().forEach(t => t.stop()); throw Error('closed'); } track = stream.getVideoTracks()[0]; id = track.getSettings?.().deviceId || want || ''; caps = track.getCapabilities?.() || {}; };
  const cams = async () => (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === 'videoinput' && d.deviceId && /back|rear|environment|אחור/i.test(d.label)).sort((a, b) => camRank(a) - camRank(b));
  const auto = () => caps.focusMode?.includes('continuous');
  // כל קריאה מחליפה את הקודמות, ולכן כל ההגדרות נשלחות תמיד יחד
  const apply = async (o = {}) => { st = { ...st, ...o }; const set = Object.fromEntries(Object.entries(st).filter(([, x]) => x !== undefined)); if (!Object.keys(set).length) return; try { await track.applyConstraints({ advanced: [set] }); } catch { /* הטלפון לא תומך */ } };
  const setZoom = async n => { z = n; const c = caps.zoom; css = 1; if (c && c.max > c.min) { const unit = c.min >= 50 ? 100 : 1, t = Math.min(c.max, Math.max(c.min, n * unit)); css = Math.max(1, n * unit / t); await apply({ zoom: t }); } else css = n; v.style.transform = css > 1.01 ? `scale(${css})` : ''; };
  const show = async () => { st = {}; v.srcObject = stream; await v.play(); await apply({ focusMode: auto() ? 'continuous' : undefined }); await setZoom(z); };
  z = zoom; list = await cams().catch(() => []); const saved = camSave(); let first = list.find(d => d.deviceId === saved)?.deviceId || list[0]?.deviceId || '';
  try { await get(first); } catch (e) { if (!first || dead) throw e; await get(''); first = ''; }
  if (!list.length) { list = await cams().catch(() => []); first = list.find(d => d.deviceId === saved)?.deviceId || list[0]?.deviceId || ''; if (first && first !== id) await get(first).catch(() => get('')); }
  // אם העדשה שנבחרה לא יודעת להתמקד לבד, מנסים את האחרות
  if (!saved && caps.focusMode && !auto()) { const was = id; for (const d of list.filter(d => d.deviceId !== was).slice(0, 3)) { await get(d.deviceId).catch(() => {}); if (auto()) break; } if (!auto() && was !== id) await get(was).catch(() => get('')); }
  await show();
  // חזרה מאפליקציה אחרת (למשל מצלמת הטלפון), שלפעמים לוקחת את המצלמה
  const wake = async () => { if (dead || document.hidden) return; try { if (track.readyState === 'ended') { await get(id); await show(); } else await v.play(); } catch { /* ננסה בחזרה הבאה */ } }; document.addEventListener('visibilitychange', wake);
  return {
    get many() { return list.length > 1; }, get torch() { return !!caps.torch; }, get lit() { return !!st.torch; }, get zoom() { return z; }, get css() { return css; }, setZoom, tapped: 0,
    light: () => apply({ torch: !st.torch }),
    // נגיעה בנקודה: מיקוד חד-פעמי עליה, ואז חזרה למיקוד רציף
    async focus(x = .5, y = .5) {
      clearTimeout(back); const one = caps.focusMode?.includes('single-shot'); if (!one && !auto()) return;
      if (one) await apply({ focusMode: 'single-shot', pointsOfInterest: [{ x, y }] }); else { if (caps.focusMode.includes('manual')) await apply({ focusMode: 'manual' }); await apply({ focusMode: 'continuous', pointsOfInterest: [{ x, y }] }); }
      if (one && auto()) back = setTimeout(() => !dead && apply({ focusMode: 'continuous', pointsOfInterest: undefined }), 3000);
    },
    async next() { const i = list.findIndex(d => d.deviceId === id), d = list[(i + 1) % list.length]; clearTimeout(back); try { await get(d.deviceId); camSave(d.deviceId); } catch { await get(''); } await show(); },
    // תמונה מלאה מהחיישן, ואם אי אפשר אז הפריים החד ביותר מתוך כמה
    async photo() {
      if (window.ImageCapture && css < 1.01) try { const b = await camWait(new ImageCapture(track).takePhoto(), 5000); if (b?.size > 2000) return b; } catch { /* עוברים לפריים */ }
      let best = null, top = -1; for (let i = 0; i < 6; i++) { const c = document.createElement('canvas'); c.width = v.videoWidth; c.height = v.videoHeight; c.getContext('2d').drawImage(v, 0, 0); const s = sharpness(c); if (s > top) { top = s; best = c; } await nap(110); } return best;
    },
    stop() { dead = true; document.removeEventListener('visibilitychange', wake); clearTimeout(back); stream?.getTracks().forEach(t => t.stop()); v.srcObject = null; }
  };
}
// כמה פרטים חדים יש במרכז התמונה
function sharpness(src) {
  const c = document.createElement('canvas'), n = 240; c.width = c.height = n; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(src, (src.width - n) / 2, (src.height - n) / 2, n, n, 0, 0, n, n);
  const d = x.getImageData(0, 0, n, n).data; let s = 0; for (let y = 1; y < n - 1; y++) for (let q = 1; q < n - 1; q++) { const i = (y * n + q) * 4 + 1, k = 4 * d[i] - d[i - 4] - d[i + 4] - d[i - n * 4] - d[i + n * 4]; s += k * k; } return s;
}
// החלק של הווידאו שנראה בתוך אלמנט, בשברים 0 עד 1
function camRegion(v, el, css = 1) {
  const p = v.parentNode.getBoundingClientRect(), e = el.getBoundingClientRect(), k = Math.max(p.width / v.videoWidth, p.height / v.videoHeight) * css, W = v.videoWidth * k, H = v.videoHeight * k, L = p.left + (p.width - W) / 2, T = p.top + (p.height - H) / 2, c = n => Math.min(1, Math.max(0, n));
  return [c((e.left - L) / W), c((e.top - T) / H), c((e.right - L) / W), c((e.bottom - T) / H)];
}
const camBtns = cam => `${cam.torch ? `<button type="button" class="icon" data-c="torch" aria-pressed="${cam.lit}" aria-label="פנס">${ic('bolt')}</button>` : ''}${cam.many ? `<button type="button" class="icon" data-c="lens" aria-label="החלפת עדשה">${ic('lens')}</button>` : ''}`;
// נגיעה בתמונה, פנס, זום והחלפת עדשה, אותו דבר בשני המסכים
function camWire(box, v, cam, draw) {
  let busy = false;
  box.onclick = async e => {
    const b = e.target.closest('[data-c]'), a = b?.dataset.c; if (busy) return;
    if (a) { if (!['torch', 'lens', 'zoom'].includes(a)) return; busy = true; try { if (a === 'torch') await cam.light(); else if (a === 'lens') await cam.next(); else await cam.setZoom(cam.zoom >= 3 ? 1 : cam.zoom + 1); } catch { toast('העדשה הזאת לא נפתחה'); } busy = false; return draw(); }
    const r = v.parentNode.getBoundingClientRect(); if (e.clientY < r.top || e.clientY > r.bottom) return; const dot = document.createElement('i'); dot.className = 'cfo'; dot.style.left = e.clientX - r.left + 'px'; dot.style.top = e.clientY - r.top + 'px'; v.parentNode.append(dot); setTimeout(() => dot.remove(), 900);
    const pt = { getBoundingClientRect: () => ({ left: e.clientX, right: e.clientX, top: e.clientY, bottom: e.clientY }) }, [x, y] = camRegion(v, pt, cam.css); cam.tapped = Date.now(); cam.focus(x, y);
  };
}
const camErr = e => e.name === 'NotAllowedError' ? 'אין הרשאה למצלמה. אפשר לאשר אותה בהגדרות.' : 'המצלמה לא נפתחה.';

/* ---------- סריקת ברקוד ---------- */
const script = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => no(Error('load')); document.head.append(s); });
async function eanReader() {
  try { if ('BarcodeDetector' in window && (await BarcodeDetector.getSupportedFormats()).includes('ean_13')) { const d = new BarcodeDetector({ formats: ['ean_13'] }); return async c => (await d.detect(c)).map(x => x.rawValue); } } catch { /* עוברים לספרייה */ }
  if (!window.ZXing) await script('lib/zxing.min.js'); const r = new ZXing.MultiFormatReader(), h = new Map([[ZXing.DecodeHintType.POSSIBLE_FORMATS, [ZXing.BarcodeFormat.EAN_13]], [ZXing.DecodeHintType.TRY_HARDER, true]]);
  return async c => { const s = new ZXing.HTMLCanvasElementLuminanceSource(c); for (const B of [ZXing.HybridBinarizer, ZXing.GlobalHistogramBinarizer]) try { return [r.decode(new ZXing.BinaryBitmap(new B(s)), h).getText()]; } catch { /* אין ברקוד */ } return []; };
}
const cutOut = (src, [l, t, r, b], max) => { const W = src.videoWidth || src.width, H = src.videoHeight || src.height, w = (r - l) * W, h = (b - t) * H, k = Math.min(1, max / Math.max(w, h)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k)); c.getContext('2d', { willReadFrequently: true }).drawImage(src, l * W, t * H, w, h, 0, 0, c.width, c.height); return c; };
async function scan() {
  let stop = false, cam = null;
  sheet('סריקת ברקוד', `<div class="cam sc" id="cam"><div class="cv"><video id="vid" playsinline muted></video><div class="cfr" id="cfr"></div></div><div class="cb" id="cb"></div></div><p class="sub" id="scanmsg" style="text-align:center;margin-top:12px">מכניסים את הברקוד למסגרת ממרחק של כ-20 ס"מ. קרוב מדי יוצא מטושטש. נגיעה בתמונה ממקדת.</p><button class="btn" style="width:100%;margin-top:12px" data-act="scanphoto">${ic('img')}צילום הברקוד במקום סריקה</button>`, { full: true, close: () => { stop = true; cam?.stop(); } });
  const v = $('#vid'), box = $('#cam'), hit = c => { if (stop || !isbnOf(c)) return false; buzz(60); addSheet(c); return true; };
  try {
    cam = await openCam(v, { zoom: 2 }).then(c => { if (stop) c.stop(); return c; }); if (stop) return; const draw = () => { if ($('#cb')) $('#cb').innerHTML = `<button type="button" class="icon" data-c="zoom" aria-label="זום, כרגע פי ${cam.zoom}"><b class="num">×${cam.zoom}</b></button>` + camBtns(cam); }; draw(); camWire(box, v, cam, draw);
    const read = await eanReader(); let at = Date.now(), n = 0;
    while (!stop) {
      if (v.videoWidth && !document.hidden) {
        const r = n++ % 3 ? camRegion(v, $('#cfr'), cam.css) : camRegion(v, v.parentNode, cam.css), got = await read(cutOut(v, r, [1400, 1000, 700, 1200][n % 4])).catch(() => []);
        for (const c of got) { if (hit(c)) return; if (!stop && $('#scanmsg')) $('#scanmsg').textContent = 'זה ברקוד של מוצר, לא של ספר. ברקוד של ספר מתחיל ב-978.'; }
        if (Date.now() - Math.max(at, cam.tapped) > 6000) { at = Date.now(); cam.focus(); }
      }
      await nap(120);
    }
  } catch (e) { if (stop) return; cam?.stop(); const m = $('#scanmsg'); if (m) { m.className = 'err'; m.textContent = camErr(e) + ' אפשר לצלם את הברקוד, או להקליד את מספר ה-ISBN בשדה החיפוש.'; } }
}
// מצלמת הטלפון עצמה מתמקדת תמיד. כאן מפענחים תמונה אחת, בכמה גדלים וזוויות
async function scanFile(f) {
  let bm; try { bm = await createImageBitmap(f, { imageOrientation: 'from-image' }); } catch { return toast('הקובץ הזה הוא לא תמונה שאפשר לקרוא'); }
  toast('מחפש ברקוד…'); const read = await eanReader().catch(() => null); if (!read) return toast('אין חיבור לרשת');
  for (const r of [[0, 0, 1, 1], [.15, .15, .85, .85], [0, .4, 1, 1], [.3, .3, .7, .7], [0, 0, 1, .6]]) for (const m of [1200, 2200]) { const c = cutOut(bm, r, m), t = document.createElement('canvas'); t.width = c.height; t.height = c.width; const x = t.getContext('2d', { willReadFrequently: true }); x.translate(t.width, 0); x.rotate(Math.PI / 2); x.drawImage(c, 0, 0); for (const q of [c, t]) for (const s of await read(q).catch(() => [])) if (isbnOf(s)) { buzz(60); return addSheet(s); } }
  toast('לא נמצא ברקוד של ספר בתמונה. אפשר לצלם שוב מקרוב, או להקליד את המספר');
}
const photoIn = cb => { const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*'; i.capture = 'environment'; i.onchange = () => i.files.length && cb(i.files[0]); i.click(); };

/* ---------- צילום עמוד לציטוט ---------- */
async function quoteCam(done) {
  const el = document.createElement('dialog'); el.className = 'std qc'; el.setAttribute('aria-label', 'צילום ציטוט');
  el.innerHTML = `<div class="cam"><div class="cv"><video playsinline muted></video><div class="cfr"></div></div><button type="button" class="icon ccl" data-c="close" aria-label="סגירה">${ic('x')}</button><div class="cb"></div></div><p role="status">מכוונים כך שהציטוט יהיה בתוך המסגרת. נגיעה בטקסט ממקדת.</p><div class="csh"><button type="button" class="icon" data-c="gal" aria-label="בחירה מהגלריה">${ic('img')}</button><button type="button" class="shut" data-c="shot" aria-label="צילום" disabled></button><span></span></div>`; document.body.append(el);
  const v = $('video', el), box = $('.cam', el), msg = $('p', el); let cam = null, dead = false;
  const close = () => { dead = true; cam?.stop(); ocrClose = null; el.close(); el.remove(); }; ocrClose = close; el.addEventListener('cancel', e => { e.preventDefault(); close(); });
  const edit = (f, box) => photoQuote(f, done, { box, again: () => quoteCam(done) });
  $('.csh', el).onclick = async e => {
    const b = e.target.closest('[data-c]'); if (!b || b.disabled) return; if (b.dataset.c === 'gal') return pickFile('image/*', f => { close(); if (f.length > 1) photoBatch(f); else edit(f[0]); }, true);
    b.disabled = true; msg.textContent = 'מצלם. לא להזיז…'; const f = $('.cfr', el), r = camRegion(v, f, cam.css), ar = v.videoWidth / v.videoHeight; cam.focus((r[0] + r[2]) / 2, (r[1] + r[3]) / 2); await nap(700); if (dead) return;
    const shot = await cam.photo().catch(() => null); if (dead) return; if (!shot) { b.disabled = false; msg.textContent = 'הצילום לא הצליח. אפשר לנסות שוב.'; return; }
    buzz(30); let same = shot instanceof HTMLCanvasElement; if (!same) try { const bm = await createImageBitmap(shot, { imageOrientation: 'from-image' }); same = Math.abs(bm.width / bm.height / ar - 1) < .03; bm.close(); } catch { /* photoQuote יודיע */ } if (dead) return; close(); edit(shot, same ? r : null);
  };
  $('.ccl', el).addEventListener('click', e => { e.stopPropagation(); close(); }); el.showModal();
  try { cam = await openCam(v, { w: 1920, h: 1440 }).then(c => { if (dead) c.stop(); return c; }); if (dead) return; const draw = () => { $('.cb', el).innerHTML = camBtns(cam); }; draw(); camWire(box, v, cam, draw); $('.shut', el).disabled = false; }
  catch (e) { if (!dead) { msg.className = 'err'; msg.textContent = camErr(e) + ' אפשר לבחור תמונה מהגלריה.'; } }
}
