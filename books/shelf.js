/* המדף של השנה: הכריכות עצמן, על מדף זהב. השדרה והעובי משמשים את הספר התלת-ממדי של רגע הסיום. */
'use strict';
/* ---------- צבע מתוך הכריכה ---------- */
// נשמר פעם אחת לכל כריכה. k מזהה את הכריכה, כך שהחלפת כריכה מחשבת צבע חדש
let TN = {};
const toneKey = b => b.cover ? 'c' + b.cover.size : '';
const hash = s => [...String(s || '?')].reduce((a, x) => (a * 31 + x.codePointAt(0)) >>> 0, 7);
const hexC = c => '#' + c.map(v => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, '0')).join('');
const rgbC = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const lum = c => { const v = c.map(x => x / 255).map(x => x <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; };
const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
async function readTone(blob) {
  const im = await createImageBitmap(blob), c = document.createElement('canvas'); c.width = 24; c.height = 36; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, 24, 36); im.close?.();
  const d = x.getImageData(0, 0, 24, 36).data, bin = new Map();
  for (let i = 0; i < d.length; i += 4) {
    const p = [d[i], d[i + 1], d[i + 2]], mx = Math.max(...p), mn = Math.min(...p), sat = mx ? (mx - mn) / mx : 0, w = (mx < 28 || mn > 236 ? .4 : 1) * (1 + sat * 1.3), k = p.map(v => v >> 5).join();
    const o = bin.get(k) || { w: 0, s: [0, 0, 0] }; o.w += w; p.forEach((v, j) => { o.s[j] += v * w; }); bin.set(k, o);
  }
  const l = [...bin.values()].sort((a, b) => b.w - a.w).map(o => ({ w: o.w, c: o.s.map(v => v / o.w) })), far = (a, b) => Math.hypot(...a.map((v, i) => v - b[i])), main = l[0].c, two = l.find(o => far(o.c, main) > 95 && o.w > l[0].w * .06);
  // לבן בוהק ושחור מוחלט נראים כמו חור במדף, ולכן הם מתרככים מעט
  const soft = c => { const L = lum(c); return L > .82 ? c.map((v, i) => v * .9 + [242, 234, 218][i] * .1 - 6) : L < .012 ? c.map((v, i) => v * .6 + [58, 50, 78][i] * .55) : c; };
  return { c: hexC(soft(main)), a: two ? hexC(two.c) : '' };
}
const IVORY = '#F5EFE2', INK = '#1C1532', GOLD = '#CFA550';
// כל מה שצריך כדי לצייר שדרה: רוחב, גובה, צבעים וסגנון עיטור, ביחס לגובה מדף של SH.
// הרוחב גדל עם מספר העמודים, אבל גם הספר הדק ביותר רחב מספיק כדי שיהיה עליו שם קריא
const SH = 150;
function spineOf(b) {
  const h = hash(b.title), t = TN[b.id], ok = t && t.k === toneKey(b), c = ok ? t.c : HUES[[...(b.title || '?')].reduce((a, x) => a + x.codePointAt(0), 0) % HUES.length], C = rgbC(c), pg = b.pages || 220;
  const ink = contrast(rgbC(IVORY), C) >= 3.2 ? IVORY : INK, a = ok && t.a && contrast(rgbC(t.a), C) > 1.9 ? t.a : contrast(rgbC(GOLD), C) > 1.7 ? GOLD : ink;
  return { w: Math.round(Math.min(70, 22 + pg * .037)), h: Math.round(118 + h % 15 + Math.min(17, pg / 70)), c, a, ink, s: h % 4 };
}
// השם על השדרה: הגודל הגדול ביותר שנכנס, בשורה אחת או בכמה שורות לפי העובי
let fitX = null; const fits = new Map();
function spineText(b, s) {
  const t = mainTitle(b.title), k = t + s.w + '|' + s.h; if (fits.has(k)) return fits.get(k);
  fitX ||= document.createElement('canvas').getContext('2d'); fitX.font = '700 20px Plex'; const W = q => fitX.measureText(q).width / 20, room = s.h * .73, ws = t.split(' '); let best = { z: 0 };
  for (let n = 1; n <= Math.min(3, ws.length); n++) {
    // החלוקה המאוזנת ביותר ל-n שורות
    let cut = [t], w = W(t); if (n > 1) { w = 1e9; const go = (at, left, acc) => { if (left === 1) { const l = [...acc, ws.slice(at).join(' ')], m = Math.max(...l.map(W)); if (m < w) { w = m; cut = l; } return; } for (let e = at + 1; e <= ws.length - left + 1; e++) go(e, left - 1, [...acc, ws.slice(at, e).join(' ')]); }; if (ws.length < 10) go(0, n, []); else continue; }
    const z = Math.min(17, s.w * (n === 1 ? .56 : .84 / n), room / w); if (z > best.z * 1.08) best = { z, l: cut };
  }
  if (best.z < 9.5) { let q = t; while (W(q) * 9.5 > room && q.length > 2) q = q.replace(/…$/, '').slice(0, -1).trimEnd() + '…'; best = { z: 9.5, l: [q] }; }
  fits.set(k, best); return best;
}
let toneRun = null;
// מחשב צבעים שחסרים ברקע, וצובע את מה שכבר על המסך
async function tones(l) {
  const todo = [...new Map(l.filter(b => b.cover && TN[b.id]?.k !== toneKey(b)).map(b => [b.id, b])).values()]; if (!todo.length) return;
  for (const b of todo) TN[b.id] = { k: toneKey(b), ...await readTone(b.cover).catch(() => ({ c: '#33395F', a: '' })) };
  const live = new Set(S.books.map(b => b.id)); for (const k of Object.keys(TN)) if (!live.has(k)) delete TN[k];
  await tx('kv', 'readwrite', t => { t.objectStore('kv').put(TN, 'tones'); });
}
const loadTones = async () => { TN = await tx('kv', 'readonly', t => t.objectStore('kv').get('tones')) || {}; };

/* ---------- הספרים עומדים על המדף עם הכריכה קדימה ---------- */
const spineCss = s => `--w:${s.w};--h:${s.h};--c:${s.c};--a:${s.a};--t:${s.ink}`;
const spineB = (b, s) => { const f = spineText(b, s); return `<b style="--z:${f.z.toFixed(2)}">${f.l.map(esc).join('<br>')}</b>`; };
const coverBtn = b => `<button class="cvb" data-act="book" data-id="${b.id}" aria-label="${esc(b.title)}">${cover(b)}</button>`;
// מתחת למדף: כמה נקראו, ועד כמה קרוב היעד
function yearCap(n, y) {
  const g = S.set.goalYear, over = n - g, hit = over >= 0, p = pace(y, n, g);
  return `<div class="cap"><button class="cn" data-act="thisyear" ${n ? '' : 'disabled'} aria-label="${count(n, 'ספר אחד', 'ספרים')} ב-${y}. הצגת הספרים"><b>${nf(n)}</b><span>${n === 1 ? 'ספר' : 'ספרים'}<br>ב-${y}</span></button>
   <button class="cg" data-act="goals"><span class="ct"><b>${hit ? over ? `${nf(over)} מעבר ליעד` : 'היעד הושג' : over === -1 ? 'עוד ספר אחד ליעד' : `עוד ${nf(-over)} ליעד`}</b><span>${hit ? `היעד היה ${count(g, 'ספר אחד', 'ספרים')}` : p.replace('להשלמת הקצב', 'מתחת לקצב')}</span></span><span class="cr">${ring(n, g, 29, 5)}<span>${hit ? '✓' : nf(g)}</span></span></button></div>`;
}
const yearShelf = y => doneIn(y).sort((a, b) => a.finish.localeCompare(b.finish));
// בלשונית "המדף" הכריכות עצמן מופיעות מתחת, ולכן כאן רק המספר והיעד
function shelfBox(y) {
  const n = yearShelf(y).length, now = y === today().slice(0, 4), g = goalY(y), over = n - g, p = now && over < 0 ? pace(y, n, g).replace('להשלמת הקצב', 'מתחת לקצב') : '';
  return `<section class="sbox"><button class="cn" data-act="goals" data-v="${y}"><b class="num">${nf(n)}</b><span>${n === 1 ? 'ספר' : 'ספרים'} ב-${y}${g ? `<br><em>${over > 0 ? `${nf(over)} מעבר ליעד` : over ? now ? `עוד ${nf(-over)} ליעד${p ? ', ' + p : ''}` : `היעד היה ${nf(g)}` : 'היעד הושג'}</em>` : ''}</span></button>${n ? `<button class="btn" data-act="reel" data-v="${y}">${ic('play')}להציג</button>` : ''}</section>`;
}
// המדף של מסך הבית: האחרון שהסתיים ראשון, ולפניו המקום שמחכה לספר הבא
function homeShelf(y) {
  const d = yearShelf(y).reverse(), left = Math.max(0, (S.set.goalYear || 0) - d.length), k = d.length ? Math.min(1, left) : Math.min(5, Math.max(1, left));
  return `<div class="hsh"><div class="cvs" role="group" aria-label="הספרים שסיימתי ב-${y}">${'<i class="slot" aria-hidden="true"></i>'.repeat(k)}${d.map(coverBtn).join('')}</div><span class="plank"></span></div>`;
}
// צבעי הכריכות מחושבים ברקע, לרקע של המסך ולספר התלת-ממדי
function shelfTones(y) { const l = yearShelf(y); if (l.some(b => b.cover && TN[b.id]?.k !== toneKey(b))) toneRun ||= tones(l).then(nowTone).catch(console.error).finally(() => { toneRun = null; }); }

/* ---------- כריכות על קנבס: לשיתוף, לסיכום השנה ולהצגה ---------- */
// im: התמונה, או null לספר בלי כריכה, ואז מצוירת כריכה בצבע ובשם שלו
function paintCover(x, b, im, px, py, w, h = w * 1.5) {
  x.save(); x.beginPath(); x.roundRect(px, py, w, h, Math.max(2, w / 40)); x.clip();
  if (im) { const k = Math.max(w / im.width, h / im.height); x.drawImage(im, px + (w - im.width * k) / 2, py + (h - im.height * k) / 2, im.width * k, im.height * k); }
  else {
    const s = spineOf(b), C = px + w / 2, fit = (t, z, wt, mx) => { x.font = `${wt} ${z}px Plex`; while (x.measureText(t).width > mx && t.length > 2) t = t.replace(/…$/, '').slice(0, -1) + '…'; return t; }; x.fillStyle = s.c; x.fillRect(px, py, w, h); x.strokeStyle = GOLD; x.lineWidth = w * .008; x.strokeRect(px + w * .07, py + w * .07, w * .86, h - w * .14);
    x.fillStyle = s.ink; x.direction = 'rtl'; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; const z = w * .135, ls = ['']; x.font = `700 ${z}px Plex`; for (const q of String(b.title).split(' ')) { if (ls.at(-1) && x.measureText(ls.at(-1) + ' ' + q).width > w * .74) ls.push(q); else ls[ls.length - 1] = (ls.at(-1) + ' ' + q).trim(); }
    ls.slice(0, 5).forEach((q, i) => x.fillText(fit(q, z, 700, w * .78), C, py + h * .28 + i * w * .165)); x.fillText(fit(String(b.author || ''), w * .078, 400, w * .74), C, py + h * .87);
  }
  const e = x.createLinearGradient(px + w, 0, px + w * .9, 0); e.addColorStop(0, 'rgba(0,0,0,.05)'); e.addColorStop(.55, 'rgba(0,0,0,.2)'); e.addColorStop(.75, 'rgba(255,255,255,.14)'); e.addColorStop(1, 'transparent'); x.fillStyle = e; x.fillRect(px + w * .9, py, w * .1, h); x.restore();
}
// כריכה אחת כקנבס קטן ברוחב w. ספר שיש לו רק כתובת של תמונה נטען ממנה
async function coverCanvas(b, w) {
  const c = document.createElement('canvas'), D = Math.min(2, devicePixelRatio || 1); c.width = Math.round(w * D); c.height = Math.round(w * 1.5 * D); let im = null;
  if (b.cover) im = await createImageBitmap(b.cover, { resizeWidth: c.width, resizeQuality: 'high' }).catch(() => null);
  else if (safeUrl(b.coverUrl)) im = await Promise.race([new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = safeUrl(b.coverUrl); }), new Promise(ok => setTimeout(ok, 1500, null))]);
  paintCover(c.getContext('2d'), b, im, 0, 0, c.width, c.height); im?.close?.(); return c;
}
// חלוקה לשורות: הכריכה הגדולה ביותר שבה n ספרים נכנסים לרוחב W ולגובה H. pad הוא הגובה של המדף והרווח
function fitRows(n, W, H, gap, pad, maxW = 1e9) { let o = { w: 0 }; for (let cols = 1; cols <= Math.max(1, Math.min(n, 24)); cols++) { const rows = Math.ceil(n / cols), w = Math.min(maxW, (W - (cols - 1) * gap) / cols, (H / rows - pad) / 1.5); if (w > o.w + .01) o = { w, cols, rows }; } return o; }
function paintPlank(x, px, y, w, t, gold = GOLD) { const g = x.createLinearGradient(0, y, 0, y + t); g.addColorStop(0, '#F0D79A'); g.addColorStop(.18, gold); g.addColorStop(1, '#8E6A22'); x.fillStyle = g; x.beginPath(); x.roundRect(px, y, w, t, t * .22); x.fill(); }
