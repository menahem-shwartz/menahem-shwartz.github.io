/* מה לקרוא עכשיו, סדרות ואתגרים אישיים. */
'use strict';
/* ---------- מה לקרוא עכשיו ---------- */
// קצב אמיתי: עמודים ביום ב-60 הימים האחרונים, ואם אין יומן אז לפי הספרים שהסתיימו בשנה האחרונה
function pagesPerDay() {
  const from = addDays(today(), -59), n = S.sessions.reduce((a, s) => a + (s.date >= from ? s.pages : 0), 0); if (n >= 100) return n / 60;
  const y = addDays(today(), -365), p = allDone().reduce((a, b) => a + (b.finish >= y ? b.pages || 0 : 0), 0); return p >= 300 ? p / 365 : 0;
}
const daysText = d => d < 14 ? count(Math.max(1, Math.round(d)), 'יום אחד', 'ימים') : d < 60 ? `${Math.round(d / 7)} שבועות` : `${Math.round(d / 30)} חודשים`;
function pickScore(b, x) {
  const why = []; let s = 0; const aff = (m, k) => { const r = m[k]; return r ? (r.s / r.n - x.avg) * r.n / (r.n + 2) : 0; };
  if (b.series && b.vol) { const sb = S.books.filter(o => norm(o.series) === norm(b.series) && o.vol && o.vol < b.vol); if (b.vol > 1 && sb.some(o => o.vol === b.vol - 1 && o.status === 'done')) { s += 2.5; why.push([2.5, `הכרך הבא בסדרה "${b.series}", אחרי הכרך שסיימת`]); } else if (sb.some(o => o.status !== 'done')) { s -= 4; } }
  const a = aff(x.author, norm(b.author)), an = x.author[norm(b.author)]; if (an) { s += a * 1.6; if (a > .15) why.push([a * 1.6, `הציון הממוצע שלך לספרים של ${b.author}: ${(an.s / an.n).toFixed(1)}`]); }
  const g = genresOf(b).map(k => [aff(x.genre, k), k]).sort((p, q) => q[0] - p[0])[0]; if (g) { s += g[0]; if (g[0] > .1) why.push([g[0], `הציון הממוצע שלך לז'אנר ${g[1]}: ${(x.genre[g[1]].s / x.genre[g[1]].n).toFixed(1)}`]); }
  if (b.genre && x.last.length === 2) { if (x.last.every(k => k === b.genre)) s -= .5; else if (!x.last.includes(b.genre)) { s += .25; why.push([.25, `שינוי אווירה אחרי ${x.last[0]}`]); } }
  const wait = Math.max(0, (Date.now() - new Date(b.added || today())) / 864e5); s += Math.min(.5, wait / 730); if (wait > 180) why.push([.2, `מחכה על המדף כבר ${daysText(wait)}`]);
  if (x.last5 > 450 && b.pages && b.pages < 250) { s += .3; why.push([.3, 'ספר קצר אחרי כמה ספרים ארוכים']); }
  return { s, why: why.sort((p, q) => q[0] - p[0]).slice(0, 2).map(w => w[1]) };
}
const LENS = { all: ['כל אורך', () => true], s: ['קצר', b => b.pages && b.pages <= 250], m: ['בינוני', b => b.pages > 250 && b.pages <= 450], l: ['ארוך', b => b.pages > 450] };
let pk = { len: 'all', g: '', seen: [] };
function pickNext() {
  const done = allDone(), rated = done.filter(b => b.rating), m = f => rated.reduce((o, b) => { for (const k of f(b)) if (k) { const r = o[k] ||= { s: 0, n: 0 }; r.s += b.rating; r.n++; } return o; }, {}), rec = done.filter(b => b.finish).sort((a, b) => b.finish.localeCompare(a.finish));
  const x = { avg: rated.reduce((a, b) => a + b.rating, 0) / (rated.length || 1), author: m(b => [norm(b.author)]), genre: m(genresOf), last: rec.slice(0, 2).map(b => b.genre).filter(Boolean), last5: rec.slice(0, 3).reduce((a, b) => a + (b.pages || 0), 0) / Math.max(1, Math.min(3, rec.length)) };
  return S.books.filter(b => b.status === 'later' && LENS[pk.len][1](b) && (!pk.g || genresOf(b).includes(pk.g))).map(b => ({ b, ...pickScore(b, x) })).sort((p, q) => q.s - p.s);
}
function pickSheet() {
  const later = S.books.filter(b => b.status === 'later'); if (!later.length) return sheet('מה לקרוא עכשיו?', `<p>ההצעות מגיעות מרשימת "לקרוא" שלך, והיא עוד ריקה. אפשר להוסיף אליה ספרים שמעניינים אותך.</p><button class="btn p" style="width:100%;margin-top:16px" data-act="add" data-st="later">${ic('plus')}הוספת ספר לרשימה</button>`);
  const all = pickNext(); let l = all.filter(p => !pk.seen.includes(p.b.id)); if (!l.length && all.length) { pk.seen = []; l = all; } const p = l[0], v = pagesPerDay(), gs = [...new Set(later.flatMap(genresOf))].sort((a, b) => a.localeCompare(b, 'he')), ch = (k, val, on, t) => `<button data-act="pk" data-k="${k}" data-v="${esc(val)}" aria-pressed="${on}">${esc(t)}</button>`;
  sheet('מה לקרוא עכשיו?', `<div class="chips">${Object.entries(LENS).map(([k, [t]]) => ch('len', k, pk.len === k, t)).join('')}</div>${gs.length > 1 ? `<label class="l">ז'אנר<select class="f" id="pkg"><option value="">כל הז'אנרים</option>${gs.map(g => `<option ${g === pk.g ? 'selected' : ''}>${esc(g)}</option>`).join('')}</select></label>` : ''}
   ${p ? `<div class="pk"><div class="pkc">${cover(p.b)}</div><b class="bt">${esc(p.b.title)}</b><p>${esc(p.b.author)}</p><p class="sub">${[p.b.pages && nf(p.b.pages) + ' עמודים', p.b.pages && v >= 1 && `בערך ${daysText(p.b.pages / v)} בקצב שלך`].filter(Boolean).join(' · ')}</p>${p.why.length ? `<div class="card brief">${p.why.map(w => `<p>${esc(w)}</p>`).join('')}</div>` : ''}</div>
   <button class="btn p" style="width:100%" data-act="startread" data-id="${p.b.id}">להתחיל לקרוא</button><div class="row" style="margin-top:10px">${all.length > 1 ? `<button class="btn g" data-act="pk" data-k="seen" data-v="${p.b.id}">הצעה אחרת</button>` : ''}<button class="btn g" data-act="book" data-id="${p.b.id}">פרטי הספר</button></div>` : '<p class="note" style="margin-top:16px">אין ברשימה שלך ספר כזה. אפשר לשנות את האורך או את הז\'אנר.</p>'}`, { key: 'pick', again: pickSheet });
}

/* ---------- סדרות ---------- */
const HEN = { ראשון: 1, שני: 2, שלישי: 3, רביעי: 4, חמישי: 5, שישי: 6, שביעי: 7, א: 1, ב: 2, ג: 3, ד: 4, ה: 5, ו: 6, ז: 7, ח: 8, ט: 9, י: 10 };
function titleVol(t) {
  let m = /^(.+?)[\s,:–\-(]+(?:כרך|חלק|ספר)\s+(\d{1,2}|[א-ת]+)['׳"]?(?=$|[\s:,.)–-])/.exec(t); if (m && (HEN[m[2]] || +m[2])) return [m[1].trim(), HEN[m[2]] || +m[2]];
  m = /^(.{3,}?)\s+(\d{1,2})(?:\s*[:–-]\s*.+)?$/.exec(t); return m ? [m[1].replace(/[\s:,–-]+$/, ''), +m[2]] : null;
}
const seriesMap = () => { const m = new Map(); for (const b of S.books) if (b.series) { const k = norm(b.series); m.has(k) || m.set(k, { k, name: b.series, l: [] }); m.get(k).l.push(b); } return [...m.values()].map(s => ({ ...s, l: s.l.sort((a, b) => (a.vol || 99) - (b.vol || 99)) })).sort((a, b) => b.l.length - a.l.length || a.name.localeCompare(b.name, 'he')); };
// הכרכים לפי הסדר: מה שיש על המדף, ומה שידוע שחסר
function seriesRows(s) {
  const parts = W?.series?.[s.k]?.parts || [], used = new Set(), rows = parts.map((p, i) => { const vol = p.vol || i + 1, b = s.l.find(b => !used.has(b.id) && (b.vol === vol || norm(mainTitle(b.title)) === norm(p.t) || norm(b.title) === norm(p.t))); if (b) used.add(b.id); return { vol, t: b?.title || p.t, b }; });
  const own = s.l.filter(b => !used.has(b.id)).map(b => ({ vol: b.vol, t: b.title, b })); let out = [...rows, ...own]; if (!parts.length) { const have = new Set(s.l.map(b => b.vol)), mx = Math.max(0, ...have); for (let v = 1; v < mx; v++) if (!have.has(v)) out.push({ vol: v, t: '', b: null }); }
  return out.sort((a, b) => (a.vol || 99) - (b.vol || 99));
}
function seriesSheet() {
  if (!W) return loadW().then(seriesSheet); const l = seriesMap(), left = S.books.filter(b => !b.series && b.author && !W.sx?.[b.id]).length;
  sheet('סדרות', `${l.map(s => { const r = seriesRows(s), done = r.filter(x => x.b?.status === 'done').length, next = r.find(x => x.b?.status !== 'done' && x.b?.status !== 'dropped'), known = !!W.series?.[s.k]?.parts?.length;
    return `<div class="card sr"><div class="row between"><b>${esc(s.name)}</b><span class="sub num">${known || r.length > 1 ? `${done} מתוך ${r.length}` : count(done, 'נקרא אחד', 'נקראו')}</span></div><div class="strip">${r.map(x => x.b ? `<button data-act="book" data-id="${x.b.id}" class="${x.b.status === 'done' ? '' : 'todo'}" aria-label="${esc(x.b.title)}">${cover(x.b)}<span class="sub">${x.vol ? 'כרך ' + x.vol : ''}${x.b.status === 'done' ? ' ✓' : ''}</span></button>` : `<button data-act="seradd" data-v="${esc(x.t || s.name + ' ' + x.vol)}" aria-label="${esc(`חסר: ${x.t || 'כרך ' + x.vol}. הוספה`)}"><span class="gap">${esc(x.t || '?')}</span><span class="sub">כרך ${x.vol}</span></button>`).join('')}</div>
     <div class="row between" style="margin-top:10px"><span class="sub" style="flex:1">${next ? next.b ? next.b.status === 'reading' ? 'בקריאה עכשיו' : `הבא: ${esc(next.b.title)}` : `חסר לך: ${esc(next.t || 'כרך ' + next.vol)}` : known ? 'הסדרה הושלמה' : ''}</span>${known ? '' : `<button class="btn s" data-act="serparts" data-v="${esc(s.k)}">מה חסר לי?</button>`}</div></div>`; }).join('') || '<p class="sub">עוד אין סדרות על המדף. אפשר לחפש אותן אוטומטית, או להוסיף שם סדרה ומספר כרך בדף של כל ספר.</p>'}
   <div id="serrun"><button class="btn${l.length ? '' : ' p'}" style="width:100%;margin-top:16px" data-act="serscan">${ic('find')}חיפוש סדרות במדף</button>${left && left < S.books.length ? `<p class="sub" style="margin-top:8px">${count(left, 'ספר אחד עוד לא נבדק', 'ספרים עוד לא נבדקו')}</p>` : ''}</div>`, { full: true, key: 'series', again: seriesSheet, close: () => { serStop = true; } });
}
const heb = e => e?.labels?.he?.value || e?.labels?.en?.value || '';
// מאתר את הספר בוויקינתונים ומחזיר את הסדרה שלו ואת מספר הכרך
async function wdSeries(b) {
  const es = (await wdGet(await wdFind(mainTitle(b.title)), 'claims')).filter(e => vals(e, 'P50').length && vals(e, 'P179').length); if (!es.length) return null;
  const who = await wdGet([...new Set(es.flatMap(e => vals(e, 'P50')))].slice(0, 20), 'labels|aliases'), e = es.find(e => who.some(w => vals(e, 'P50').includes(w.id) && names(w).some(n => sameAuthor(n, b.author)))); if (!e) return null;
  const c = e.claims.P179[0], q = c.mainsnak?.datavalue?.value?.id; return q ? { q, vol: int(c.qualifiers?.P1545?.[0]?.datavalue?.value) } : null;
}
async function serParts(q) {
  const [s] = await wdGet([q], 'claims|labels'), ids = vals(s, 'P527').slice(0, 50), es = await wdGet(ids, 'claims|labels'), by = Object.fromEntries(es.map(e => [e.id, e]));
  const parts = ids.map((id, i) => { const e = by[id], c = (e?.claims?.P179 || []).find(c => c.mainsnak?.datavalue?.value?.id === q), n = c?.qualifiers?.P1545?.[0]?.datavalue?.value; return e && vals(e, 'P50').length && heb(e) && (n == null || /^\d+$/.test(n)) ? { t: heb(e), vol: int(n) || i + 1 } : null; }).filter(Boolean); return { name: heb(s), parts };
}
let serStop = false, serHits = [];
async function seriesScan() {
  serStop = false; serHits = []; const box = {}, free = S.books.filter(b => !b.series), add = (k, name, b, vol, src) => { const g = box[k] ||= { name, l: [], src }; if (!g.l.some(x => x.b.id === b.id)) g.l.push({ b, vol }); };
  for (const b of free) { const t = titleVol(b.title); if (t) add('t' + norm(t[0]) + norm(b.author).split(' ').at(-1), t[0], b, t[1], ''); } for (const k of Object.keys(box)) if (box[k].l.length < 2) delete box[k];
  const inBox = new Set(Object.values(box).flatMap(g => g.l.map(x => x.b.id))), todo = free.filter(b => b.author && !inBox.has(b.id) && !W.sx?.[b.id]); W.sx ||= {}; W.series ||= {}; let bad = 0; const el = $('#serrun');
  if (todo.length) el.innerHTML = `<div class="card" style="margin-top:16px"><p id="sert">מתחילים…</p><div class="bar"><i id="serb"></i></div><button class="btn s" style="margin-top:12px" data-act="serstop">עצירה והצגת מה שנמצא</button></div>`;
  for (const [i, b] of todo.entries()) {
    if (serStop) break; if ($('#sert')) { $('#sert').textContent = `${i + 1} מתוך ${todo.length}: ${b.title}`; $('#serb').style.width = (i + 1) / todo.length * 100 + '%'; }
    try { const r = await wdSeries(b); W.sx[b.id] = 1; bad = 0; if (r) add('q' + r.q, r.q, b, r.vol, r.q); if (i % 10 === 9) await saveW(); } catch { if (++bad >= 3) break; } await napJ(200);
  }
  for (const g of Object.values(box)) if (g.src) try { const p = await serParts(g.src); if (!p.name) { g.l = []; continue; } g.name = p.name; if (p.parts.length > 1) g.parts = p.parts; } catch { g.l.forEach(x => delete W.sx[x.b.id]); g.l = []; } await saveW();
  serHits = Object.values(box).filter(g => g.l.length); if (!$('#serrun')) { if (serHits.length) { serHits.flatMap(g => g.l).forEach(x => delete W.sx[x.b.id]); saveW(); } return; }
  if (!serHits.length) { seriesSheet(); return toast(bad >= 3 ? 'המאגר לא עונה כרגע. אפשר לנסות שוב' : 'לא נמצאו סדרות חדשות'); }
  sheet('סדרות שנמצאו', `<p class="sub">מה שמסומן יישמר. שום דבר אחר בספרים לא ישתנה.</p><form data-form="series">${serHits.map((g, i) => `<label class="sf"><input type="checkbox" name="g${i}" checked><span><b>${esc(g.name)}</b><br><span class="sub">${g.l.sort((a, b) => (a.vol || 99) - (b.vol || 99)).map(x => `${esc(x.b.title)}${x.vol ? ` (${x.vol})` : ''}`).join(', ')}</span></span></label>`).join('')}<button class="btn p" style="width:100%;margin-top:18px">שמירה</button></form>`, { full: true });
}
async function serPartsGo(k) {
  const s = seriesMap().find(s => s.k === k); if (!s) return; toast('בודק…'); let q = '';
  try { for (const b of s.l.slice(0, 4)) { const r = await wdSeries(b); if (r) { q = r.q; break; } } const p = q ? await serParts(q) : null; if (!p || p.parts.length < 2) return toast('לא נמצא מידע על הסדרה הזאת. אפשר להוסיף כרכים ידנית'); (W.series ||= {})[k] = { at: Date.now(), parts: p.parts }; await saveW(); if ($('.sr')) seriesSheet(); } catch { toast('אין חיבור למאגר כרגע'); }
}

/* ---------- אתגרים אישיים ---------- */
const CHT = { genre: ["ספרים בז'אנר", 'val'], author: ['ספרים של סופר', 'val'], newauthor: ['סופרים חדשים'], long: ['ספרים ארוכים, 500 עמודים ומעלה'], genres: ["ז'אנרים שונים"], books: ['ספרים'], pages: ['עמודים'] };
const chalName = c => ({ genre: `${nf(c.n)} ספרים: ${c.val}`, author: `${nf(c.n)} ספרים של ${c.val}`, newauthor: count(c.n, 'סופר חדש אחד', 'סופרים חדשים'), long: `${nf(c.n)} ספרים של 500 עמודים ומעלה`, genres: `${nf(c.n)} ז'אנרים שונים`, books: count(c.n, 'ספר אחד', 'ספרים'), pages: `${nf(c.n)} עמודים` })[c.type];
function chalBooks(c) {
  const all = allDone().filter(b => b.finish).sort((a, b) => a.finish.localeCompare(b.finish)), l = all.filter(b => b.finish >= c.from && b.finish <= c.to);
  if (c.type === 'genre') return l.filter(b => genresOf(b).includes(c.val)); if (c.type === 'author') return l.filter(b => norm(b.author) === norm(c.val)); if (c.type === 'long') return l.filter(b => b.pages >= 500);
  if (c.type === 'newauthor') { const seen = new Set(all.filter(b => b.finish < c.from).map(b => norm(b.author))); return l.filter(b => { const k = norm(b.author); if (!k || seen.has(k)) return false; seen.add(k); return true; }); }
  if (c.type === 'genres') { const seen = new Set(); return l.filter(b => b.genre && !seen.has(b.genre) && seen.add(b.genre)); } return l;
}
const chalN = c => c.type === 'pages' ? chalBooks(c).reduce((a, b) => a + (b.pages || 0), 0) : chalBooks(c).length;
const dayGap = (a, b) => Math.round((new Date(b) - new Date(a)) / 864e5);
const chalWhen = (c, n) => { const t = today(); return n >= c.n ? 'הושלם' : t < c.from ? `מתחיל ב-${fmt(c.from)}` : t > c.to ? 'הזמן נגמר' : `נשארו ${count(dayGap(t, c.to) + 1, 'יום אחד', 'ימים')}`; };
function chalCards() {
  const l = S.set.chal || [], t = today(), live = l.filter(c => c.to >= t), old = l.filter(c => c.to < t), row = c => { const n = chalN(c); return `<button class="nx" data-act="chal" data-v="${c.id}">${medal({ t: n >= c.n ? 1 : 0, top: n >= c.n, tiers: [n >= c.n ? '✓' : nf(c.n)] })}<span><b>${esc(chalName(c))}</b><span class="bar" style="display:block"><i style="width:${Math.min(100, n / c.n * 100)}%"></i></span><span class="sub num">${nf(n)} מתוך ${nf(c.n)} · ${chalWhen(c, n)}</span></span></button>`; };
  return `<div class="row between" style="margin-top:28px"><h2 style="margin:0">האתגרים שלי</h2><button class="btn s" data-act="chalnew">אתגר חדש</button></div>${live.map(row).join('') || '<p class="sub" style="margin-top:8px">יעד עם אופי: חמש קלאסיקות, סופרים חדשים, או כמה ספרים ארוכים.</p>'}${old.length ? `<details class="gd"><summary>אתגרים שהסתיימו (${old.length})</summary>${old.map(row).join('')}</details>` : ''}`;
}
const PRE = [['genre', 'קלאסיקה', 5], ['newauthor', '', 10], ['long', '', 3], ['genres', '', 10], ['genre', 'ספרות ישראלית', 6]];
function chalNew(p = {}) {
  const t = today(), Y = +t.slice(0, 4), late = t.slice(5) >= '12-01', me = monthEnd(t), type = p.type || 'genre', per = p.per || (late ? 'next' : 'year'), au = [...new Set(S.books.map(b => b.author).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'he'));
  sheet('אתגר חדש', `<p class="sub">אפשר להתחיל מרעיון:</p><div class="chips">${PRE.map(([ty, v, n], i) => `<button data-act="chalpre" data-v="${i}" aria-pressed="${p.i === i}">${esc(chalName({ type: ty, val: v, n }))}</button>`).join('')}</div>
   <form data-form="chal"><label class="l">סוג<select class="f" name="type" id="chty">${Object.entries(CHT).map(([k, [l]]) => `<option value="${k}" ${k === type ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
   <label class="l" data-for="genre" ${type === 'genre' ? '' : 'hidden'}>ז'אנר<select class="f" name="genre">${genreOpts(p.val || 'קלאסיקה', '')}</select></label><label class="l" data-for="author" ${type === 'author' ? '' : 'hidden'}>סופר<input class="f" name="author" list="chau" value="${type === 'author' ? esc(p.val || '') : ''}"><datalist id="chau">${au.map(a => `<option value="${esc(a)}">`).join('')}</datalist></label>
   <div class="two">${fld('n', 'כמה', p.n || 5, 'type="number" inputmode="numeric" min="1" required')}<label class="l">תקופה<select class="f" name="per">${[['month', mName(t.slice(0, 7)) + ' ' + Y], ['year', 'שנת ' + Y], ['next', 'שנת ' + (Y + 1)], ['90', '90 הימים הקרובים']].map(([k, l]) => `<option value="${k}" ${k === per ? 'selected' : ''}>${l}</option>`).join('')}</select></label></div><button class="btn p" style="width:100%;margin-top:18px">יצירת האתגר</button></form>`);
}
const monthEnd = t => t.slice(0, 8) + p2(new Date(+t.slice(0, 4), +t.slice(5, 7), 0).getDate());
function chalSheet(id) {
  const c = (S.set.chal || []).find(c => c.id === id); if (!c) return; const l = chalBooks(c), n = chalN(c), t = today(), left = c.n - n, days = dayGap(t > c.from ? t : c.from, c.to) + 1;
  sheet(chalName(c), `<div class="win">${medal({ t: n >= c.n ? 1 : 0, top: n >= c.n, tiers: [n >= c.n ? '✓' : nf(c.n)] })}<p><b class="num">${nf(n)}</b> מתוך ${nf(c.n)}</p></div><p class="sub" style="text-align:center">${fmt(c.from)} עד ${fmt(c.to)} · ${chalWhen(c, n)}</p>${left > 0 && days > 0 && t >= c.from && c.type !== 'pages' ? `<p class="note" style="margin-top:14px">כדי להספיק: ספר אחד כל ${daysText(days / left)}.</p>` : ''}
   ${l.length ? `<h3 style="margin-top:20px">הספרים שנספרו</h3><div class="picks" style="margin-top:10px">${l.slice(-30).map(b => `<button data-act="book" data-id="${b.id}" aria-label="${esc(b.title)}">${cover(b)}</button>`).join('')}</div>` : ''}<button class="btn bad" style="width:100%;margin-top:20px" data-act="chaldel" data-v="${id}">מחיקת האתגר</button>`, { key: 'chal' + id, again: () => chalSheet(id) });
}
const saveChal = l => saveSet({ chal: l, goalYear: S.set.goalYear });

const planActions = {
  story: d => story(d.v), pick: () => { pk = { len: 'all', g: '', seen: [] }; pickSheet(); }, pk: d => { if (d.k === 'seen') pk.seen.push(d.v); else { pk[d.k] = d.v; pk.seen = []; } pickSheet(); },
  series: seriesSheet, serscan: seriesScan, serstop: () => { serStop = true; }, serparts: d => serPartsGo(d.v), seradd: d => addSheet(d.v, 'later'),
  chalnew: () => chalNew(), chalpre: d => { const [type, val, n] = PRE[+d.v]; chalNew({ type, val, n, i: +d.v }); }, chal: d => chalSheet(d.v),
  chaldel: async d => { if (!await ask('האתגר יימחק. הספרים עצמם לא ישתנו.', { title: 'למחוק את האתגר?', ok: 'מחיקה', bad: true })) return; await saveChal((S.set.chal || []).filter(c => c.id !== d.v)); closeSheet(); toast('האתגר נמחק'); }
};
const planForms = {
  async series(v) {
    const l = serHits.filter((_, i) => v['g' + i]); for (const g of l) { for (const { b, vol } of g.l) { const o = book(b.id); if (o) await put('books', { ...o, series: g.name, vol: vol || 0 }); } if (g.parts) (W.series ||= {})[norm(g.name)] = { at: Date.now(), parts: g.parts }; }
    await saveW(); serHits = []; seriesSheet(); toast(l.length ? count(l.length, 'סדרה אחת נשמרה', 'סדרות נשמרו') : 'לא נשמר דבר');
  },
  async chal(v) {
    const t = today(), Y = +t.slice(0, 4), val = v.type === 'genre' ? v.genre : v.type === 'author' ? v.author.trim() : ''; if (CHT[v.type][1] && !val) { toast(v.type === 'author' ? 'צריך לכתוב שם סופר' : "צריך לבחור ז'אנר"); return false; }
    const [from, to] = v.per === 'month' ? [t.slice(0, 8) + '01', monthEnd(t)] : v.per === 'next' ? [Y + 1 + '-01-01', Y + 1 + '-12-31'] : v.per === '90' ? [t, addDays(t, 89)] : [Y + '-01-01', Y + '-12-31'];
    await saveChal([...(S.set.chal || []), { id: uid(), type: v.type, val, n: Math.max(1, int(v.n)), from, to }]); settle(); toast('האתגר נוצר');
  }
};
