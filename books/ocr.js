/* ציטוט מצילום: זיהוי טקסט עברי על המכשיר עצמו (Tesseract, קוד פתוח). בלי AI, בלי שרת, והתמונה לא נשלחת לשום מקום. */
'use strict';
const OCR = new URL('lib/ocr/', location.href).href;
let ocrW = null, ocrClose = null; // ocrClose קיים רק כשמסך הצילום פתוח
function ocrWorker() {
  return ocrW ||= (async () => {
    if (!window.Tesseract) await script('lib/ocr/tesseract.min.js');
    const w = await Tesseract.createWorker('heb', 1, { workerPath: OCR + 'worker.min.js', corePath: OCR + 'tesseract-core-simd-lstm.wasm.js', langPath: OCR.replace(/\/$/, ''), workerBlobURL: false, cacheMethod: 'none' });
    await w.setParameters({ tessedit_pageseg_mode: '6', user_defined_dpi: '300' }); return w;
  })().catch(e => { ocrW = null; throw e; });
}
// מיישר את התאורה: כל נקודה נמדדת מול בהירות הנייר סביבה, וכך צל על הדף לא מפריע
function ocrClean(cv) {
  const w = cv.width, h = cv.height, x = cv.getContext('2d', { willReadFrequently: true }), im = x.getImageData(0, 0, w, h), d = im.data, n = w * h, g = new Uint8Array(n), W1 = w + 1;
  for (let i = 0; i < n; i++) g[i] = (d[i * 4] * 77 + d[i * 4 + 1] * 150 + d[i * 4 + 2] * 29) >> 8;
  const integ = f => { const s = new Uint32Array(W1 * (h + 1)); for (let y = 0; y < h; y++) { let r = 0; for (let c = 0; c < w; c++) { r += f(y * w + c); s[(y + 1) * W1 + c + 1] = s[y * W1 + c + 1] + r; } } return s; };
  const R = Math.max(12, Math.round(Math.min(w, h, 1200) / 24)), box = (s, c, y) => { const a = Math.max(0, c - R), b = Math.min(w, c + R + 1), t = Math.max(0, y - R), z = Math.min(h, y + R + 1); return s[z * W1 + b] - s[t * W1 + b] - s[z * W1 + a] + s[t * W1 + a]; };
  const s1 = integ(i => g[i]), area = (c, y) => (Math.min(w, c + R + 1) - Math.max(0, c - R)) * (Math.min(h, y + R + 1) - Math.max(0, y - R)), paper = new Uint8Array(n);
  for (let y = 0; y < h; y++) for (let c = 0; c < w; c++) { const i = y * w + c; paper[i] = g[i] * area(c, y) >= box(s1, c, y) * .97 ? 1 : 0; }
  const s2 = integ(i => paper[i] ? g[i] : 0), s3 = integ(i => paper[i]);
  for (let y = 0; y < h; y++) for (let c = 0; c < w; c++) { const i = y * w + c, k = box(s3, c, y), l = k ? box(s2, c, y) / k : 255, v = Math.max(0, Math.min(255, (g[i] / l - .4) * 255 / .5)); d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = v; }
  x.putImageData(im, 0, 0); return cv;
}
// כל המילים לפי הסדר, עם רמת הביטחון של כל אחת
async function ocrRead(src, [l, t, r, b]) {
  const sw = (r - l) * src.width, sh = (b - t) * src.height, k = Math.min(3, 2000 / sw, 2000 / sh), cv = document.createElement('canvas'); cv.width = Math.max(1, Math.round(sw * k)); cv.height = Math.max(1, Math.round(sh * k));
  const x = cv.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; x.drawImage(src, l * src.width, t * src.height, sw, sh, 0, 0, cv.width, cv.height);
  const w = await ocrWorker(), { data } = await w.recognize(ocrClean(cv), { rotateAuto: true }, { blocks: true, text: true }), out = [];
  for (const bl of data.blocks || []) for (const p of bl.paragraphs) for (const ln of p.lines) for (const wd of ln.words) { const s = wd.text.replace(/[\u200e\u200f\u202a-\u202e]/g, '').trim(); if (s && !(/^[^\u05d0-\u05ea\w]+$/.test(s) && wd.confidence < 60 && !/^[-–—"'.,!?]$/.test(s))) out.push({ s, c: wd.confidence }); }
  return out;
}
// step: [מספר התמונה, כמה יש] כשעוברים על כמה תמונות. skip ו-stop נקראים בדילוג ובסגירה, ואז המנוע נשאר ער לתמונה הבאה
async function photoQuote(file, done, { box: frame = null, again = null, step = null, skip = null, stop = null } = {}) {
  let src; try { const bm = await createImageBitmap(file, { imageOrientation: 'from-image' }), k = Math.min(1, 3200 / Math.max(bm.width, bm.height)); src = document.createElement('canvas'); src.width = Math.round(bm.width * k); src.height = Math.round(bm.height * k); src.getContext('2d').drawImage(bm, 0, 0, src.width, src.height); bm.close(); } catch { toast(step ? `תמונה ${step[0]} לא נפתחה, עוברים הלאה` : 'הקובץ הזה הוא לא תמונה שאפשר לקרוא'); return skip?.(); }
  ocrWorker().catch(() => {}); // מתחיל לרדת כבר עכשיו, בזמן שמסמנים
  const el = document.createElement('dialog'); el.className = 'phd'; el.setAttribute('aria-label', 'ציטוט מצילום'); document.body.append(el);
  let box = frame || [.06, .3, .94, .7], alive = true, words = [], from = 0, to = -1, tap = 0;
  const close = keep => { alive = false; ocrClose = null; el.close(); el.remove(); if (keep) return; const w = ocrW; ocrW = null; w?.then(x => x.terminate()).catch(() => {}); }; ocrClose = () => close(); const quit = () => { close(); stop?.(); }; el.addEventListener('cancel', e => { e.preventDefault(); quit(); });
  const head = t => `<header class="sh"><button class="icon" data-x="close" aria-label="ביטול">${ic('x')}</button><h2>${t}</h2>${step ? `<span class="sub num" style="margin-inline-start:auto">תמונה ${step[0]} מתוך ${step[1]}</span>` : ''}</header>`;
  function mark(err = '') {
    el.innerHTML = head('סימון המשפט') + `<p class="sub">גוררים את הפינות, כך שבמסגרת יהיו רק השורות של הציטוט.</p>${err ? `<p class="err" role="alert">${err}</p>` : ''}<div class="phs"><div class="phi"><div class="phb">${['nw', 'ne', 'sw', 'se'].map(c => `<i class="${c}" data-c="${c}"></i>`).join('')}</div></div></div><div class="row"><button class="btn p g" data-x="read">זיהוי הטקסט</button><button class="btn" data-x="turn">סיבוב</button>${again ? '<button class="btn" data-x="again">צילום חוזר</button>' : ''}${skip ? '<button class="btn" data-x="skip">דילוג</button>' : ''}</div>`;
    const st = $('.phs', el), im = $('.phi', el), bx = $('.phb', el); im.prepend(src);
    const k = Math.min(st.clientWidth / src.width, st.clientHeight / src.height); im.style.width = src.width * k + 'px'; im.style.height = src.height * k + 'px';
    const put = () => { bx.style.left = box[0] * 100 + '%'; bx.style.top = box[1] * 100 + '%'; bx.style.width = (box[2] - box[0]) * 100 + '%'; bx.style.height = (box[3] - box[1]) * 100 + '%'; }; put();
    bx.onpointerdown = e => {
      e.preventDefault(); bx.setPointerCapture(e.pointerId); const c = e.target.dataset.c || '', r = im.getBoundingClientRect(), s = [...box], X = e.clientX, Y = e.clientY, m = .05, lim = (v, a, b) => Math.min(b, Math.max(a, v));
      bx.onpointermove = v => {
        let dx = (v.clientX - X) / r.width, dy = (v.clientY - Y) / r.height;
        if (!c) { dx = lim(dx, -s[0], 1 - s[2]); dy = lim(dy, -s[1], 1 - s[3]); box = [s[0] + dx, s[1] + dy, s[2] + dx, s[3] + dy]; }
        else { box = [...s]; if (c[1] === 'w') box[0] = lim(s[0] + dx, 0, s[2] - m); else box[2] = lim(s[2] + dx, s[0] + m, 1); if (c[0] === 'n') box[1] = lim(s[1] + dy, 0, s[3] - m); else box[3] = lim(s[3] + dy, s[1] + m, 1); } put();
      }; bx.onpointerup = bx.onpointercancel = () => { bx.onpointermove = null; };
    };
  }
  function pick() {
    el.innerHTML = head('בחירת המילים') + `<p class="sub">לוחצים על המילה הראשונה ואז על האחרונה. מילה עם קו מתחתיה כדאי לבדוק.</p><div class="phw">${words.map((w, i) => `<button data-i="${i}" class="${w.c < 75 ? 'low' : ''}">${esc(w.s)}</button>`).join(' ')}</div><div class="row"><button class="btn p g" data-x="use">${step && step[0] < step[1] ? 'לתמונה הבאה' : step ? 'סיום' : 'הוספה לציטוט'}</button><button class="btn" data-x="mark">סימון מחדש</button></div>`; paint();
  }
  const paint = () => $$('.phw button', el).forEach((b, i) => { const on = i >= from && i <= to; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
  async function read() {
    el.innerHTML = head('זיהוי הטקסט') + '<div class="phl"><div class="spin"></div><p>מזהה את המילים…</p><p class="sub">בפעם הראשונה יורד מנוע הזיהוי, בערך 5 מגה. אחר כך זה עובד גם בלי רשת.</p></div>';
    try { words = await ocrRead(src, box); if (!alive) return; if (!words.length) return mark('לא זוהו מילים. אפשר לקרב את המסגרת לשורות, או לצלם שוב באור טוב.'); from = 0; to = words.length - 1; tap = 0; pick(); }
    catch (e) { console.error(e); if (alive) mark(navigator.onLine ? 'הזיהוי לא הצליח. אפשר לנסות שוב.' : 'בפעם הראשונה צריך חיבור לאינטרנט, כדי להוריד את מנוע הזיהוי.'); }
  }
  el.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const a = b.dataset.x;
    if (b.dataset.i) { const i = +b.dataset.i; if (!tap) { from = to = i; tap = 1; } else { if (i < from) to = from, from = i; else to = i; tap = 0; } paint(); }
    else if (a === 'close') quit(); else if (a === 'skip') { close(true); skip(); } else if (a === 'again') { close(); again(); } else if (a === 'read') read(); else if (a === 'mark') mark();
    else if (a === 'turn') { const c = document.createElement('canvas'); c.width = src.height; c.height = src.width; const x = c.getContext('2d'); x.translate(c.width, 0); x.rotate(Math.PI / 2); x.drawImage(src, 0, 0); src = c; mark(); }
    else if (a === 'use') { const t = words.slice(from, to + 1).map(w => w.s).join(' ').replace(/\s+([,.!?;:])/g, '$1'); close(!!step); done(t); }
  });
  el.showModal(); mark();
}
