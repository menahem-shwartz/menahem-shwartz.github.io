/* מסכי הנתונים, מצוירים מהספרים עצמם: ערימות לפי חודש, הרגעים של התקופה, ז'אנרים וסופרים עם כריכות, ומאה הקוראים של הסקר */
'use strict';
// מניפה קטנה של כריכות
const vzFan = (l, k = 3) => `<span class="vf" aria-hidden="true">${[...new Map(l.map(b => [b.id, b])).values()].slice(0, k).map(b => `<span>${cover(b)}</span>`).join('')}</span>`;
const vzNew = l => [...l].sort((a, b) => (b.finish || '').localeCompare(a.finish || ''));
/* כל ספר הוא כריכה בערימה של החודש שלו. cols: [תווית, ספרים, מפתח ללחיצה, יעד].
   הספר הראשון למטה, ואם הערימה גבוהה הכריכות חופפות יותר. מעל 24 ספרים מציגים מדגם באותו גובה */
function vzPiles(cols, act) {
  const H = 168, W = cols.length > 8 ? 25 : Math.min(46, 300 / cols.length), ch = W * 1.5, top = Math.max(1, ...cols.map(c => Math.max(c[1].length, c[3] || 0))), st = Math.min(ch * .74, (H - ch) / Math.max(1, top - 1)), hh = ch + st * (Math.max(1, ...cols.map(c => c[1].length)) - 1);
  return `<div class="vp" style="--h:${Math.ceil(hh + 20)}px;--w:${W}px">${cols.map(([l, bs, k, g]) => {
    const n = bs.length, m = Math.min(24, n), pick = Array.from({ length: m }, (_, i) => bs[m < 2 ? 0 : Math.round(i * (n - 1) / (m - 1))]), at = i => m < 2 ? 0 : i * st * (n - 1) / (m - 1), t = k ? 'button' : 'div', hi = n ? at(m - 1) + ch : 0;
    return `<${t} class="vpc${k ? '' : ' no'}" ${k ? `data-act="${act}" data-v="${k}" aria-label="${esc(l)}: ${count(n, 'ספר אחד', 'ספרים')}${g ? `, יעד ${nf(g)}` : ''}"` : ''}><span class="vps">${pick.map((b, i) => `<span style="bottom:${at(i).toFixed(1)}px;z-index:${m - i}">${cover(b)}</span>`).join('')}${n ? `<b class="num${g && n >= g ? ' ok' : ''}" style="bottom:${(hi + 3).toFixed(1)}px">${nf(n)}</b>` : ''}</span><u>${l}</u></${t}>`; }).join('')}</div>`;
}
const vzMonths = (y, dy) => { const now = today().slice(0, 7); return vzPiles(MON.map((m, i) => { const k = y + '-' + p2(i + 1); return [m, dy.filter(b => (b.finish || '').startsWith(k)).sort((a, b) => a.finish.localeCompare(b.finish)), k <= now ? k : '', goalM(k)]; }), 'month'); };
const vzYears = () => vzPiles(statYears().slice(-8).map(y => [y, doneIn(y).sort((a, b) => (a.finish || '').localeCompare(b.finish || '')), y]), 'styear');

/* ---------- הרגעים של התקופה ---------- */
function vzMoments(y, dy) {
  if (dy.length < 4) return ''; const out = [], used = new Set(), days = b => b.start && b.finish ? Math.round((new Date(b.finish) - new Date(b.start)) / 864e5) + 1 : 0;
  const one = (l, b, s) => { if (!b || used.has(b.id)) return; used.add(b.id); out.push([l, b.title, s, [b], `data-act="book" data-id="${b.id}"`]); };
  const g = topOf(dy, b => b.genre), a = topOf(dy, b => b.author), m = {}; dy.forEach(b => { const k = (b.finish || '').slice(0, 7); if (k) m[k] = (m[k] || 0) + 1; }); const ms = Object.entries(m).sort((p, q) => q[1] - p[1]);
  if (g[1] > 1) out.push(["הז'אנר המוביל", g[0], `${nf(g[1])} ספרים, ${Math.round(g[1] / dy.length * 100)}%`, vzNew(dy.filter(b => b.genre === g[0])), `data-act="genre" data-v="${esc(g[0])}" data-n="1"`]);
  if (a[1] > 1) out.push(['הסופר שחזרת אליו', a[0], `${nf(a[1])} ספרים`, vzNew(dy.filter(b => b.author === a[0])), `data-act="author" data-v="${esc(a[0])}"`]);
  if (ms[0]?.[1] > 1 && ms[0][1] !== ms[1]?.[1]) out.push(['החודש הפורה ביותר', mName(ms[0][0]) + (y === 'all' ? ' ' + ms[0][0].slice(0, 4) : ''), `${nf(ms[0][1])} ספרים`, vzNew(dy.filter(b => (b.finish || '').startsWith(ms[0][0]))), `data-act="month" data-v="${ms[0][0]}"`]);
  const L = [...dy].sort((p, q) => q.pages - p.pages)[0]; if (L?.pages) one('הארוך ביותר', L, `${nf(L.pages)} עמודים`);
  const f = dy.filter(b => b.pages >= 100 && days(b) > 1 && b.pages / days(b) >= 40 && !used.has(b.id)).sort((p, q) => q.pages / days(q) - p.pages / days(p))[0]; if (f) one('נקרא בנשימה אחת', f, `${nf(f.pages)} עמודים ב-${nf(days(f))} ימים`);
  return out.length ? `<h2>${y === 'all' ? 'במבט כולל' : 'הרגעים של ' + y}</h2><div class="card list vm">${out.map(([l, t, s, bs, act]) => `<button class="li" ${act}>${vzFan(bs)}<span class="vmt"><span class="sub">${l}</span><b>${esc(t)}</b><span class="sub">${s}</span></span></button>`).join('')}</div>` : '';
}

/* ---------- ז'אנרים ---------- */
const vzRow = (g, bs, n, share, col, act) => `<button class="li vg" ${act}>${vzFan(vzNew(bs))}<span class="vmt"><b>${col ? `<i style="background:${col}"></i>` : ''}${esc(g)}</b><span class="sub num">${n}</span></span><span class="num vgp">${share}%</span></button>`;
function vzGenres(dy) {
  if (!dy.length) return ''; const main = gmode === 'main', w = b => gby === 'books' ? 1 : b.pages || 0, of = b => main ? [b.genre].filter(Boolean) : genresOf(b), m = {};
  for (const b of dy) { const g = of(b); for (const x of g.length ? g : [NOG]) { const o = m[x] ||= { n: 0, l: [] }; o.n += w(b); o.l.push(b); } }
  const tot = dy.reduce((a, b) => a + w(b), 0) || 1, l = Object.entries(m).filter(x => x[1].n).sort((a, b) => b[1].n - a[1].n), top = genreTop(b => [b.genre].filter(Boolean), dy), col = g => { const i = top.indexOf(g); return CAT(i < 0 ? 0 : i + 1); }, pc = n => Math.round(n / tot * 100);
  const say = o => gby === 'books' ? count(o.n, 'ספר אחד', 'ספרים') : nf(o.n) + ' עמודים', row = ([g, o]) => vzRow(g, o.l, say(o), pc(o.n), main ? col(g) : '', `data-act="genre" data-v="${esc(g)}"`), seg = l.filter(([g]) => top.includes(g)), rest = l.filter(([g]) => !top.includes(g)).reduce((a, x) => a + x[1].n, 0);
  return `<div class="card"><div class="seg">${[['books', 'לפי ספרים'], ['pages', 'לפי עמודים']].map(([k, t]) => `<button data-act="gby" data-v="${k}" aria-pressed="${gby === k}">${t}</button>`).join('')}</div>
    ${main ? `<div class="vb" aria-hidden="true">${seg.map(([g, o]) => `<i style="flex:${o.n};background:${col(g)}"></i>`).join('')}${rest ? `<i style="flex:${rest};background:${CAT(0)}"></i>` : ''}</div>` : `<p class="sub">ספר נספר בכל ז'אנר שלו, ולכן הסכום יכול לעבור 100%.</p>`}
    <div class="list">${l.slice(0, 6).map(row).join('')}</div>${l.length > 6 ? `<details class="gd" data-k="vg"${folds.has('vg') ? ' open' : ''}><summary>עוד ${count(l.length - 6, "ז'אנר אחד", "ז'אנרים")}</summary><div class="list">${l.slice(6).map(row).join('')}</div></details>` : ''}
    <button class="lnk" data-act="gmode" data-v="${main ? 'all' : 'main'}">${main ? "לספור גם ז'אנרים נוספים" : "לספור רק ז'אנר ראשי"}</button></div>`;
}
function vzGenreYears(years) {
  const ys = years.slice(-6), all = {}; if (ys.length < 2) return '';
  allDone().forEach(b => (gmode === 'main' ? [b.genre].filter(Boolean) : genresOf(b)).forEach(g => { const o = all[g] ||= {}; o[yearOf(b)] = (o[yearOf(b)] || 0) + 1; }));
  const sum = o => ys.reduce((n, y) => n + (o[y] || 0), 0), rows = Object.entries(all).filter(x => sum(x[1])).sort((a, b) => sum(b[1]) - sum(a[1])).slice(0, 14), peak = Math.max(1, ...rows.flatMap(x => ys.map(y => x[1][y] || 0)));
  return rows.length ? `<div class="folds">${flap('gy', "ז'אנרים לפי שנה", `${ys[0]} עד ${ys.at(-1)}`, `<div class="scroll"><table class="gt"><tr><th>ספרים</th>${ys.map(y => `<th>${y}</th>`).join('')}</tr>${rows.map(([g, o]) => `<tr><th>${esc(g)}</th>${ys.map(y => { const v = o[y] || 0; return `<td class="num" style="background:rgba(120,96,200,${v ? (.1 + v / peak * .45).toFixed(2) : 0})">${v || ''}</td>`; }).join('')}</tr>`).join('')}</table></div>`)}</div>` : '';
}
function vzAuthors(dy) {
  const l = lnGroups('author', dy).map(g => [g.n, g.l]), back = l.filter(x => x[1].length > 1).slice(0, 8), show = back.length ? back : l.slice(0, 4);
  return l.length > 1 ? `<div class="row between" style="margin-top:28px"><h2 style="margin:0">סופרים</h2><button class="lnk" data-act="lkix" data-v="author">כל הסופרים</button></div><p class="sub">${nf(l.length)} סופרים${back.length ? `, ${count(l.filter(x => x[1].length > 1).length, 'אחד מהם', 'מהם')} עם יותר מספר אחד` : ''}</p><div class="card list vm">${show.map(([a, bs]) => `<button class="li vg" data-act="author" data-v="${esc(a)}">${vzFan(vzNew(bs))}<span class="vmt"><b>${esc(a)}</b><span class="sub">${count(bs.length, 'ספר אחד', 'ספרים')}</span></span></button>`).join('')}</div>` : '';
}
// הדירוגים: כל דירוג עם הספרים שקיבלו אותו
function vzRates(dy) {
  const r = dy.filter(b => b.rating); return [5, 4, 3, 2, 1].map(n => { const l = vzNew(r.filter(b => Math.floor(b.rating) === n)); return l.length ? `<div class="vr"><div class="row between"><span class="vrs" aria-label="${n} כוכבים">${'★'.repeat(n)}</span><span class="sub num">${count(l.length, 'ספר אחד', 'ספרים')}</span></div><div class="vrl">${l.slice(0, 30).map(b => `<button data-act="book" data-id="${b.id}" aria-label="${esc(b.title)}">${cover(b)}</button>`).join('')}</div></div>` : ''; }).join('');
}
// מאה קוראים: כמה מתוך מאה קראו לפחות כמוך
const vzHundred = top => `<div class="v100" role="img" aria-label="${top} מתוך 100 מבוגרים בסקר">${Array.from({ length: 100 }, (_, i) => `<i${i < top ? ' class="on"' : ''}></i>`).join('')}</div>`;
function vzWorld(y, n) {
  const B = SURVEY.bins, at = B.findIndex(b => n >= b[0] && n <= b[1]), top = B.slice(at).reduce((a, b) => a + b[2], 0);
  return `<h2>מתוך מאה אנשים</h2><div class="card"><p>${top < 30 ? 'רק ' : ''}<b>${top}</b> קראו ${n >= 50 ? '50 ספרים או יותר' : count(B[at][0], 'ספר אחד או יותר', 'ספרים או יותר')} בשנה, כמוך.</p>${vzHundred(top)}<a class="src" href="${SURVEY.url}" target="_blank" rel="noopener">סקר YouGov בארה"ב, דצמבר 2025. הממוצע שם: ${nf(SURVEY.avg)} ספרים</a></div>`;
}
