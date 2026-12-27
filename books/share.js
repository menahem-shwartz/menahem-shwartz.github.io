/* תמונות לשיתוף: ארבעה עיצובים, שלוש ערכות צבע ושני גדלים. הכול מצויר ביחידות של 1080 ומוגדל פי שניים (2160 פיקסלים לרוחב). */
'use strict';
const SHP = {
  night: { n: 'לילה', bg: ['#3E2A8C', '#251659', '#150C33'], ink: '#F5EFE2', soft: '#CFC4E4', gold: '#CFA550', line: 'rgba(207,165,80,.5)', hole: 'rgba(255,255,255,.08)' },
  ivory: { n: 'שנהב', bg: ['#FBF7EE', '#F3ECDD', '#E9DFCB'], ink: '#1F1638', soft: '#6A5F78', gold: '#94691A', line: 'rgba(148,105,26,.5)', hole: 'rgba(31,22,56,.07)' },
  green: { n: 'ספרייה', bg: ['#1F4A3D', '#143529', '#0A2019'], ink: '#F5EFE2', soft: '#B9CFC4', gold: '#D3AE62', line: 'rgba(211,174,98,.5)', hole: 'rgba(255,255,255,.08)' }
};
const SHD = { shelf: ['ארון ספרים', 'כל הספרים בעובי ובצבע שלהם'], covers: ['כריכות', 'כל הכריכות, גדולות ככל האפשר'], poster: ['פוסטר', 'המספרים והספרים שאהבת'], index: ['רשימה', 'כל השמות והסופרים, לפי חודשים'] };
const SHF = { story: ['סטורי', 1920], post: ['פוסט', 1350] };
let shr = { key: '', d: 'shelf', p: 'night', f: 'story', files: [], busy: 0 };
const shName = key => key === 'all' ? 'כל הספרים שלי' : key.length === 7 ? `${mName(key)} ${key.slice(0, 4)}` : key;
const shList = key => (key.length === 7 ? doneMonth(key) : doneIn(key)).sort((a, b) => (a.finish || '').localeCompare(b.finish || ''));
const shBitmaps = new Map();
async function shImage(b) { if (!b.cover) return null; const h = shBitmaps.get(b.id); if (h?.k === b.cover) return h.im; const im = await createImageBitmap(b.cover).catch(() => null); if (im) shBitmaps.set(b.id, { k: b.cover, im }); return im; }
const shFree = () => { for (const h of shBitmaps.values()) h.im.close?.(); shBitmaps.clear(); };

// page: null לתמונה אחת, או [מספר עמוד, ספרים] באלבום
async function shDraw({ key, d, p, f }, scale = 2, page = null) {
  const P = SHP[p], W = 1080, H = SHF[f][1], l = page ? page.l : shList(key), all = page ? shList(key) : l, c = document.createElement('canvas'), x = c.getContext('2d'), C = W / 2, M = 84; c.width = W * scale; c.height = H * scale; x.scale(scale, scale); x.imageSmoothingQuality = 'high';
  await Promise.all(['800 100px Frank', '700 50px Frank', '500 40px Frank', '400 40px Rubik', '600 40px Rubik'].map(q => document.fonts.load(q, 'אב12'))).catch(() => {}); if (d === 'shelf' || d === 'poster') await tones(l).catch(() => {});
  const g = x.createRadialGradient(W * .85, -80, 60, C, H * .5, H * .85); P.bg.forEach((q, i) => g.addColorStop(i / 2, q)); x.fillStyle = g; x.fillRect(0, 0, W, H); x.strokeStyle = P.line; x.lineWidth = 1.5; x.strokeRect(34, 34, W - 68, H - 68);
  const T = (s, px, py, z, { w = 700, ff = 'Frank', col = P.ink, max = W - 2 * M, al = 'right', min = .55 } = {}) => { s = String(s); x.direction = 'rtl'; x.textAlign = al; x.textBaseline = 'alphabetic'; x.fillStyle = col; let k = z; x.font = `${w} ${k}px ${ff}`; while (x.measureText(s).width > max && k > z * min) { k -= Math.max(.5, z * .03); x.font = `${w} ${k}px ${ff}`; } while (x.measureText(s).width > max && s.length > 2) s = s.replace(/…$/, '').slice(0, -1) + '…'; x.fillText(s, px, py); return x.measureText(s).width; };
  const pic = async (b, px, py, w, h) => {
    const im = await shImage(b), r = Math.max(3, w / 40); x.save(); x.shadowColor = 'rgba(8,4,24,.42)'; x.shadowBlur = w * .09 * scale; x.shadowOffsetY = w * .035 * scale; x.fillStyle = '#222'; x.beginPath(); x.roundRect(px, py, w, h, r); x.fill(); x.shadowColor = 'transparent'; x.clip();
    if (im) { const k = Math.max(w / im.width, h / im.height); x.drawImage(im, px + (w - im.width * k) / 2, py + (h - im.height * k) / 2, im.width * k, im.height * k); }
    else { const s = spineOf(b); x.fillStyle = s.c; x.fillRect(px, py, w, h); x.strokeStyle = GOLD; x.lineWidth = w * .008; x.strokeRect(px + w * .07, py + w * .07, w * .86, h - w * .14); x.font = `700 ${w * .135}px Frank`; const ls = ['']; for (const q of b.title.split(' ')) { if (ls.at(-1) && x.measureText(ls.at(-1) + ' ' + q).width > w * .74) ls.push(q); else ls[ls.length - 1] = (ls.at(-1) + ' ' + q).trim(); } ls.slice(0, 5).forEach((q, i) => T(q, px + w / 2, py + h * .28 + i * w * .165, w * .135, { al: 'center', max: w * .78, col: s.ink })); T(b.author, px + w / 2, py + h * .87, w * .078, { al: 'center', max: w * .74, ff: 'Rubik', w: 400, col: s.ink }); }
    const e = x.createLinearGradient(px + w, 0, px + w * .9, 0); e.addColorStop(0, 'rgba(0,0,0,.05)'); e.addColorStop(.55, 'rgba(0,0,0,.2)'); e.addColorStop(.75, 'rgba(255,255,255,.14)'); e.addColorStop(1, 'transparent'); x.fillStyle = e; x.fillRect(px + w * .9, py, w * .1, h); x.restore();
  };
  const n = all.length, pg = all.reduce((a, b) => a + (b.pages || 0), 0), goal = key === 'all' ? 0 : key.length === 7 ? goalM(key) : goalOf(key), hit = goal && n >= goal, R = W - M, sub = [`${nf(pg)} עמודים`, hit && 'היעד הושג'].filter(Boolean).join('  ·  ');
  // כותרת דקה: המקום שייך לספרים
  const head = () => { const big = key === 'all' ? shName(key) : key.length === 7 ? shName(key) : `${key} שלי בספרים`; T(big, R, 150, 68, { w: 800, max: 640 }); if (page) T(`${page.i} מתוך ${page.of}`, M, 146, 32, { al: 'left', ff: 'Rubik', w: 400, col: P.soft, max: 260 }); else { const w = T(nf(n), M, 158, 96, { al: 'left', w: 800, col: P.gold, max: 260 }); T(n === 1 ? 'ספר' : 'ספרים', M + w + 14, 156, 38, { al: 'left', max: 160 }); } T(sub, R, 206, 31, { ff: 'Rubik', w: 400, col: P.soft }); return 262; };
  const foot = () => { x.fillStyle = P.gold; T('המדף שלי', R, H - 68, 34, { max: 400 }); T(level().name, M, H - 68, 28, { al: 'left', ff: 'Rubik', w: 400, col: P.soft, max: 420 }); return H - 124; };
  if (d === 'poster') {
    const top = f === 'story', Y = top ? 0 : -70; T(key === 'all' ? 'כל הספרים שלי' : key.length === 7 ? shName(key) : `השנה שלי בספרים, ${key}`, C, 190 + Y, 50, { al: 'center', col: P.soft }); T(nf(n), C, (top ? 560 : 440) + Y, top ? 400 : 300, { al: 'center', w: 800, col: P.gold }); T(n === 1 ? 'ספר שסיימתי' : 'ספרים שסיימתי', C, (top ? 660 : 520) + Y, 64, { al: 'center' }); if (sub) T(sub, C, (top ? 726 : 576) + Y, 34, { al: 'center', ff: 'Rubik', w: 400, col: P.soft });
    const best = [...new Map([...l].sort((a, b) => (b.rating || 0) - (a.rating || 0) || b.pages - a.pages).map(b => [b.id, b])).values()].slice(0, 3), w1 = top ? 296 : 230, w2 = top ? 238 : 186, y0 = (top ? 806 : 632) + Y, pos = [[C - w1 / 2, y0, w1], [C + w1 / 2 + 34, y0 + (w1 - w2) * 1.5, w2], [C - w1 / 2 - 34 - w2, y0 + (w1 - w2) * 1.5, w2]]; for (const [i, b] of best.entries()) await pic(b, pos[i][0], pos[i][1], pos[i][2], pos[i][2] * 1.5);
    const G = topOf(l, b => b.genre), au = topOf(l, b => b.author), rt = l.filter(b => b.rating), rows = [["הז'אנר המוביל", G[0]], ['הסופר שחזרתי אליו', au[1] > 1 ? au[0] : ''], ['דירוג ממוצע', rt.length ? (rt.reduce((a, b) => a + b.rating, 0) / rt.length).toFixed(1) : '']].filter(r => r[1]), yy = y0 + w1 * 1.5 + 84, cw = (W - 2 * M) / rows.length; rows.forEach(([k, v], i) => { const cx = R - cw * (i + .5); T(v, cx, yy + 2, 42, { al: 'center', max: cw - 30 }); T(k, cx, yy + 46, 26, { al: 'center', ff: 'Rubik', w: 400, col: P.soft, max: cw - 20 }); });
    const base = H - 150, room = W - 2 * M - 20, tot = l.reduce((a, b) => a + spineOf(b).w, 0), k = Math.min(top ? 2.15 : 1.25, room / tot); let px = R - 10; for (const b of l) px -= paintSpine(x, b, px - spineOf(b).w * k, base, k); paintPlank(x, M, base, W - 2 * M, 13, P.gold); foot();
  } else if (d === 'shelf') {
    // מדף שממלא את העמוד: הגובה הגדול ביותר שבו כל הספרים נכנסים
    const y0 = head() + 6, y1 = foot() - 6, room = W - 2 * M - 24, gap = 46; let k = 4.6, rows; for (; k > .3; k -= .04) { rows = [[]]; let w = 0; for (const b of l) { const q = spineOf(b).w * k; if (w + q > room && rows.at(-1).length) { rows.push([]); w = 0; } rows.at(-1).push(b); w += q; } if (rows.length * (112 * k + gap) <= y1 - y0) break; }
    const min = f === 'story' ? 4 : 2, rn = Math.max(rows.length, Math.min(min, Math.floor((y1 - y0) / (112 * k + gap)))), step = (y1 - y0) / rn; for (let i = 0; i < rn; i++) { const base = y0 + step * (i + 1) - 24; x.fillStyle = P.hole; x.fillRect(M, base - step + 38, W - 2 * M, step - 38); let px = R - 12; for (const b of rows[i] || []) px -= paintSpine(x, b, px - spineOf(b).w * k, base, k); paintPlank(x, M - 10, base, W - 2 * M + 20, 16, P.gold); }
  } else if (d === 'covers') {
    const y0 = head() + 10, y1 = foot() - 14, lab = page ? 62 : 0, m = l.length; let best = { w: 0 }; for (let cols = 1; cols <= 14; cols++) { const gp = Math.max(12, 30 - cols * 2), rows = Math.ceil(m / cols), w = Math.min((W - 2 * M - (cols - 1) * gp) / cols, ((y1 - y0 - (rows - 1) * gp) / rows - lab) / 1.5); if (w > best.w) best = { w, cols, rows, gp }; }
    const { w, cols, rows, gp } = best, hh = w * 1.5 + lab, tot = rows * hh + (rows - 1) * gp, gy = rows > 1 ? Math.min(gp + (y1 - y0 - tot) / (rows - 1), gp * 2.4) : 0, sy = y0 + (y1 - y0 - rows * hh - (rows - 1) * gy) / 2;
    for (const [i, b] of l.entries()) { const r = Math.floor(i / cols), inRow = r === rows - 1 ? m - r * cols : cols, rw = inRow * w + (inRow - 1) * gp, px = C + rw / 2 - (i % cols + 1) * w - (i % cols) * gp, py = sy + r * (hh + gy); await pic(b, px, py, w, w * 1.5); if (lab) { T(b.title, px + w / 2, py + w * 1.5 + 34, 27, { al: 'center', max: w }); T(b.author, px + w / 2, py + w * 1.5 + 60, 20, { al: 'center', max: w, ff: 'Rubik', w: 400, col: P.soft }); } }
  } else if (l.length <= (f === 'story' ? 28 : 18)) {
    // רשימה קצרה: שורה גדולה לכל ספר, והחודש בצד
    const y0 = head() + 34, y1 = foot() - 6, lh = Math.min(104, (y1 - y0) / l.length), z = Math.min(46, lh * .56); let mo = '', y = y0 + Math.max(0, (y1 - y0 - lh * l.length) / 2) * .4;
    for (const b of l) { const k = (b.finish || '').slice(0, 7), two = lh > 74, w = T(mainTitle(b.title), R, y + (two ? lh * .4 : lh * .62), z, { max: 690, min: .7 }); T(b.author, two ? R : R - w - 18, y + (two ? lh * .74 : lh * .6), z * .6, { ff: 'Rubik', w: 400, col: P.soft, max: two ? 690 : 700 - w }); if (k && k !== mo && key.length !== 7) T(key === 'all' ? k.slice(0, 4) : mName(k), M, y + (two ? lh * .5 : lh * .62), z * .72, { al: 'left', col: P.gold, max: 170 }); mo = k; y += lh; x.fillStyle = P.line; x.globalAlpha = .5; x.fillRect(M, y - 1, W - 2 * M, 1); x.globalAlpha = 1; }
  } else {
    const y0 = head() + 40, y1 = foot() - 10, items = []; let mo = ''; for (const b of l) { const k = (b.finish || '').slice(0, 7); if (key.length !== 7 && k !== mo) { mo = k; items.push({ h: k ? key === 'all' ? k.slice(0, 4) : mName(k) : 'בלי תאריך', k: key === 'all' ? k.slice(0, 4) : k }); } items.push({ b }); }
    const clean = items.filter((q, i) => !q.h || key !== 'all' || items.findIndex(z => z.k === q.k) === i); let cols = 1, lh; for (;; cols++) { lh = (y1 - y0) / Math.ceil(clean.length / cols + (cols > 1 ? 1 : 0)); if (lh >= (cols === 1 ? 50 : 38) || cols === 4) break; } lh = Math.min(lh, 74); const cg = 48, cw = (W - 2 * M - (cols - 1) * cg) / cols; let col = 0, y = y0;
    for (const [i, q] of clean.entries()) {
      if (y + (q.h ? lh : 0) > y1 + 2 && col < cols - 1) { col++; y = y0; } const px = R - col * (cw + cg);
      if (q.h) { T(q.h, px, y + lh * .16, lh * .5, { col: P.gold, w: 800, max: cw }); x.fillStyle = P.line; x.fillRect(px - cw, y + lh * .34, cw, 1.2); }
      else { const z = lh * .52, w = T(mainTitle(q.b.title), px, y + lh * .18, z, { max: cw * (cols > 2 ? .98 : .64), min: .75 }); if (cols < 3) { const s = q.b.rating ? '★ ' + q.b.rating : ''; T(q.b.author, px - w - 16, y + lh * .16, z * .66, { ff: 'Rubik', w: 400, col: P.soft, max: cw - w - 24 - (s ? 70 : 0), min: .8 }); if (s && cols === 1) T(s, px - cw, y + lh * .16, z * .62, { al: 'left', ff: 'Rubik', w: 400, col: P.gold, max: 80 }); } }
      y += lh;
    }
  }
  return c;
}
const shBlob = async (o, scale, page, name) => { const c = await shDraw(o, scale, page), b = await new Promise((ok, no) => c.toBlob(q => q ? ok(q) : no(Error('card')), 'image/jpeg', .94)); c.width = 0; return new File([b], `my-shelf-${o.key}${name}.jpg`, { type: 'image/jpeg' }); };
// אלבום: פוסטר, ואחריו תשעה ספרים בכל תמונה עם השם והסופר
const SHA = 9;
async function shFiles() {
  const { key, d, p, f } = shr; if (d !== 'album') return [await shBlob({ key, d, p, f }, 2, null, '')];
  const l = shList(key), per = Math.max(SHA, Math.ceil(l.length / 9)), of = Math.ceil(l.length / per), out = [await shBlob({ key, d: 'poster', p, f }, 2, null, '-0')]; for (let i = 0; i < of; i++) out.push(await shBlob({ key, d: 'covers', p, f }, 2, { i: i + 1, of, l: l.slice(i * per, (i + 1) * per) }, '-' + (i + 1))); return out;
}
const shOpts = () => { const n = shList(shr.key).length; return [...Object.entries(SHD), ...(n > SHA ? [['album', ['אלבום', `${Math.ceil(n / Math.max(SHA, Math.ceil(n / 9))) + 1} תמונות, עם שם וסופר מתחת לכל כריכה`]]] : [])]; };
async function cardSheet(key) {
  if (!shList(key).length) return toast('עוד אין כאן ספרים לשתף'); shr = { ...shr, key, files: [] }; if (!shOpts().some(([k]) => k === shr.d)) shr.d = 'shelf';
  sheet('שיתוף', `<div class="shp" id="shp" role="group" aria-label="עיצוב">${shOpts().map(([k, [t, s]]) => `<button data-act="shd" data-v="${k}" aria-pressed="${k === shr.d}" aria-label="${t}: ${s}"><canvas width="8" height="${shr.f === 'story' ? 14 : 10}"></canvas><b>${t}</b></button>`).join('')}</div><p class="sub" id="shs" style="text-align:center;min-height:42px"></p>
   <div class="row between" style="margin-top:6px"><div class="sws" role="group" aria-label="צבע">${Object.entries(SHP).map(([k, P]) => `<button data-act="shc" data-v="${k}" aria-pressed="${k === shr.p}" aria-label="${P.n}" style="--a:${P.bg[1]};--b:${P.gold}"></button>`).join('')}</div><div class="seg" style="margin:0;min-width:172px">${Object.entries(SHF).map(([k, [t]]) => `<button data-act="shf" data-v="${k}" aria-pressed="${k === shr.f}">${t}</button>`).join('')}</div></div>
   <div class="row" style="margin-top:18px"><button class="btn p g" data-act="cardshare">${ic('share')}שיתוף</button><button class="btn" data-act="cardsave">${ic('down')}שמירה</button></div><p class="sub" style="margin-top:12px;text-align:center">בוואטסאפ כדאי לבחור HD לפני השליחה, כדי שאפשר יהיה להתקרב לכל ספר.</p>`, { full: true, close: shFree });
  const el = $('#shp'); el.addEventListener('scroll', () => { clearTimeout(el.t); el.t = setTimeout(() => { if (!el.isConnected) return; const m = el.getBoundingClientRect(), mid = m.left + m.width / 2, b = [...el.children].sort((p, q) => Math.abs(p.getBoundingClientRect().left + p.offsetWidth / 2 - mid) - Math.abs(q.getBoundingClientRect().left + q.offsetWidth / 2 - mid))[0]; if (b.dataset.v !== shr.d) shMark(b.dataset.v); }, 90); }, { passive: true });
  shMark(shr.d); shCenter('auto'); await shPaint();
}
function shMark(v) { shr.d = v; $$('#shp button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === v)); $('#shs').textContent = shOpts().find(([k]) => k === v)[1][1]; }
const shCenter = (behavior = 'smooth') => { const el = $('#shp'), b = $('[aria-pressed=true]', el), m = el.getBoundingClientRect(), r = b.getBoundingClientRect(); el.scrollTo({ left: el.scrollLeft + r.left + r.width / 2 - m.left - m.width / 2, behavior: calm() ? 'auto' : behavior }); };
async function shPaint() {
  const my = ++shr.busy, l = shList(shr.key); for (const b of $$('#shp button').sort((a, c) => (c.dataset.v === shr.d) - (a.dataset.v === shr.d))) {
    const v = b.dataset.v, c = await shDraw({ ...shr, d: v === 'album' ? 'covers' : v }, .72, v === 'album' ? { i: 1, of: Math.ceil(l.length / SHA), l: l.slice(0, SHA) } : null); if (my !== shr.busy || !$('#shp')) return; $('canvas', b).replaceWith(c);
  }
}
const shGet = async () => { const k = [shr.key, shr.d, shr.p, shr.f].join(); if (shr.fk !== k) { toast('מכין באיכות מלאה…'); shr.files = await shFiles(); shr.fk = k; $('#toast').classList.remove('on'); } return shr.files; };
const shareActions = {
  shd: d => { shMark(d.v); shCenter(); }, shc: d => { shr.p = d.v; $$('.sws button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === d.v)); return shPaint(); }, shf: (d, el) => { shr.f = d.v; $$('button', el.parentNode).forEach(b => b.setAttribute('aria-pressed', b === el)); return shPaint(); },
  cardshare: async (d, el) => {
    el.disabled = true; try {
      const f = await shGet(); if (NA && f.length > 1 || !navigator.canShare?.({ files: f })) { f.forEach(download); return toast(f.length > 1 ? 'התמונות נשמרו בהורדות' : 'התמונה נשמרה בהורדות'); }
      try { await navigator.share({ files: f }); } catch (e) { if (e.name === 'NotAllowedError') toast('התמונה מוכנה. לחיצה נוספת תפתח את השיתוף'); else if (e.name !== 'AbortError') toast('השיתוף לא הצליח. אפשר לשמור את התמונה'); }
    } finally { el.disabled = false; }
  },
  cardsave: async (d, el) => { el.disabled = true; try { const f = await shGet(); f.forEach(download); toast(f.length > 1 ? `${f.length} תמונות נשמרו בהורדות` : 'התמונה נשמרה בהורדות'); } finally { el.disabled = false; } }
};
