/* המדף של השנה: כל ספר הוא שדרה בצבע הכריכה שלו ובעובי שלו. כאן גם הרגע שבו ספר שהסתיים נכנס למדף. */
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

/* ---------- המדף בראש מסך הבית ---------- */
const spineCss = s => `--w:${s.w};--h:${s.h};--c:${s.c};--a:${s.a};--t:${s.ink}`;
const spineB = (b, s) => { const f = spineText(b, s); return `<b style="--z:${f.z.toFixed(2)}">${f.l.map(esc).join('<br>')}</b>`; };
const spineBtn = (b, i, n) => { const s = spineOf(b); return `<button class="sp s${s.s}" data-act="spine" data-id="${b.id}" style="${spineCss(s)}" aria-label="${esc(b.title)}${b.pages ? `, ${nf(b.pages)} עמודים` : ''}">${spineB(b, s)}</button>`; };
// מתחת למדף: כמה נקראו, ועד כמה קרוב היעד
function yearCap(n, y) {
  const g = S.set.goalYear, over = n - g, hit = over >= 0, p = pace(y, n, g);
  return `<div class="cap"><button class="cn" data-act="thisyear" ${n ? '' : 'disabled'} aria-label="${count(n, 'ספר אחד', 'ספרים')} ב-${y}. הצגת הספרים"><b>${nf(n)}</b><span>${n === 1 ? 'ספר' : 'ספרים'}<br>ב-${y}</span></button>
   <button class="cg" data-act="goals"><span class="ct"><b>${hit ? over ? `${nf(over)} מעבר ליעד` : 'היעד הושג' : over === -1 ? 'עוד ספר אחד ליעד' : `עוד ${nf(-over)} ליעד`}</b><span>${hit ? `היעד היה ${count(g, 'ספר אחד', 'ספרים')}` : p.replace('להשלמת הקצב', 'מתחת לקצב')}</span></span><span class="cr">${ring(n, g, 29, 5)}<span>${hit ? '✓' : nf(g)}</span></span></button></div>`;
}
const yearShelf = y => doneIn(y).sort((a, b) => a.finish.localeCompare(b.finish));
// המדף המלא. הבית שלו הוא לשונית "המדף", לשנה שמוצגת שם
function shelfBox(y) {
  const now = y === today().slice(0, 4), d = yearShelf(y), left = now ? Math.max(0, S.set.goalYear - d.length) : 0;
  return `<section class="sbox"><div class="case"><div class="spines" id="shelf" data-y="${y}" role="group" aria-label="הספרים שסיימתי ב-${y}">${d.map(spineBtn).join('')}${'<i class="gap"></i>'.repeat(Math.min(left, d.length ? 6 : 12))}</div></div><span class="plank"></span>${now ? yearCap(d.length, y) : ''}</section>`;
}
// תזכורת קטנה למסך הבית: אותן שדרות בזעיר, בלי שמות
function miniShelf(y) {
  const d = yearShelf(y), g = S.set.goalYear, n = d.length, W = 140, H = 44, tot = d.reduce((a, b) => a + spineOf(b).w, 0), k = Math.min(H / SH, W * Math.min(1, n / Math.max(g, 1)) / Math.max(1, tot)); let x = W;
  return `<svg class="ms" viewBox="0 0 ${W} ${H + 5}" aria-hidden="true">${d.map(b => { const s = spineOf(b), w = s.w * k, h = Math.min(H, s.h * H / SH); x -= w; return `<rect x="${x.toFixed(1)}" y="${(H - h).toFixed(1)}" width="${Math.max(.6, w - .5).toFixed(1)}" height="${h.toFixed(1)}" rx=".8" fill="${s.c}"/>`; }).join('')}<rect x="0" y="${H}" width="${W}" height="4" rx="2" fill="var(--line)"/><rect x="${(W * (1 - Math.min(1, n / Math.max(g, 1)))).toFixed(1)}" y="${H}" width="${(W * Math.min(1, n / Math.max(g, 1))).toFixed(1)}" height="4" rx="2" fill="#CFA550"/></svg>`;
}
let shelfAt = null, shelfN = 0, shelfY = '';
function shelfReady() {
  const el = $('#shelf'); if (!el) return; const last = $$('.sp', el).at(-1), max = el.scrollWidth - el.clientWidth, y = el.dataset.y; if (shelfY !== y) { shelfAt = null; shelfY = y; }
  el.parentNode.classList.toggle('more', max > 4);
  if (max > 4 && last) {
    // הספר האחרון שהסתיים נראה תמיד, עם קצת מקום פנוי אחריו
    const m = el.getBoundingClientRect(), to = Math.min(0, last.getBoundingClientRect().left - m.left - 34 + el.scrollLeft), n = $$('.sp', el).length;
    if (shelfAt !== null && shelfN === n) el.scrollLeft = shelfAt;
    else if (shelfAt === null && !calm() && !document.hidden) { el.scrollLeft = 0; glide(el, to, 1100); } else el.scrollLeft = to;
    shelfN = n;
  } else shelfAt = 0;
  el.addEventListener('scroll', () => { shelfAt = el.scrollLeft; }, { passive: true });
  shelfTones(y);
}
// משלים צבעים שעוד לא חושבו, וצובע את מה שעל המסך
function shelfTones(y) {
  const l = yearShelf(y); if (l.some(b => b.cover && TN[b.id]?.k !== toneKey(b))) toneRun ||= tones(l).then(() => { for (const n of $$('#shelf .sp')) { const b = book(n.dataset.id); if (b) n.style.cssText = spineCss(spineOf(b)); } if ($('.ms')) $('.ms').outerHTML = miniShelf(today().slice(0, 4)); nowTone(); }).catch(console.error).finally(() => { toneRun = null; });
}
function glide(el, to, ms) {
  const from = el.scrollLeft, t0 = performance.now(); let stop = false; for (const e of ['pointerdown', 'wheel', 'touchstart']) el.addEventListener(e, () => { stop = true; }, { once: true, passive: true });
  const f = t => { if (stop || !el.isConnected) return; const p = Math.min(1, (t - t0) / ms), e = p < .5 ? 4 * p ** 3 : 1 - (-2 * p + 2) ** 3 / 2; el.scrollLeft = from + (to - from) * e; if (p < 1) requestAnimationFrame(f); }; requestAnimationFrame(f);
}
// נגיעה בשדרה: הספר נשלף מעט, ואז נפתח
const spineTap = (d, el) => { if (calm()) return bookSheet(d.id); el.classList.add('out'); buzz(8); setTimeout(() => { bookSheet(d.id); el.classList.remove('out'); }, 190); };

/* ---------- אותן שדרות על קנבס, לשיתוף ולסיכום השנה ---------- */
// px הוא הצד השמאלי ו-base הוא קו המדף. k הוא יחס ההגדלה מול מדף בגובה SH
function paintSpine(x, b, px, base, k, al = 1) {
  const s = spineOf(b), w = s.w * k, h = s.h * k, top = base - h, r = Math.min(3 * k, w / 4); x.save(); x.globalAlpha = al; x.beginPath(); x.roundRect(px, top, w, h, [r, r, 0, 0]); x.clip(); x.fillStyle = s.c; x.fillRect(px, top, w, h);
  x.fillStyle = s.a; const bar = (at, t) => x.fillRect(px, top + h * at, w, Math.max(1, t * k));
  if (s.s === 0) { bar(.07, 1); bar(.1, 1); bar(.88, 1); bar(.91, 1); } else if (s.s === 1) { bar(.06, 4); bar(.89, 4); } else if (s.s === 2) { bar(.09, 1.4); bar(.9, 1.4); } else bar(.86, 7);
  const g = x.createLinearGradient(px, 0, px + w, 0); g.addColorStop(0, 'rgba(0,0,0,.34)'); g.addColorStop(.2, 'rgba(255,255,255,.12)'); g.addColorStop(.42, 'rgba(255,255,255,.05)'); g.addColorStop(1, 'rgba(0,0,0,.26)'); x.fillStyle = g; x.fillRect(px, top, w, h);
  const f = spineText(b, s), z = f.z * k, lh = z * 1.06; x.fillStyle = s.ink; x.textAlign = 'center'; x.textBaseline = 'middle'; x.direction = 'rtl'; x.font = `700 ${z}px Plex`; x.translate(px + w / 2, top + h * .495); x.rotate(-Math.PI / 2); f.l.forEach((q, i) => x.fillText(q, 0, (i - (f.l.length - 1) / 2) * lh + z * .04));
  x.restore(); x.globalAlpha = 1; return w;
}
function paintPlank(x, px, y, w, t, gold = GOLD) { const g = x.createLinearGradient(0, y, 0, y + t); g.addColorStop(0, '#F0D79A'); g.addColorStop(.18, gold); g.addColorStop(1, '#8E6A22'); x.fillStyle = g; x.beginPath(); x.roundRect(px, y, w, t, t * .22); x.fill(); }
