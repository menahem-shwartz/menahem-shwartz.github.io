/* הקשרים בין הספרים: דף לכל סופר, ז'אנר, נושא וסדרה, בכל השנים ובכל המצבים, ומכל ספר קישורים לספרים שקשורים אליו.
   כל דף הוא גיליון במסלול (trail), ולכן אפשר לעבור מספר לסופר, משם לספר אחר, ולחזור צעד צעד */
'use strict';
// "טולסטוי, לב" הופך ל"לב טולסטוי", ושני סופרים שמופרדים בפסיק הם שני סופרים
function lnAuthors(b) {
  const a = String(b.author || '').trim(); if (!a) return []; const p = a.split(/\s*[,;&/]\s*/).filter(Boolean); if (p.length < 2) return [a];
  if (p.length === 2 && /,/.test(a) && p.every(x => !/\s/.test(x))) return [`${p[1]} ${p[0]}`]; return p.every(x => /\s/.test(x)) ? [...new Set(p)] : [a];
}
// אותו סופר: אותו שם, או אותו שם משפחה ושם פרטי זהה או ראשי תיבות שלו ("ל. טולסטוי")
const lnSame = (a, b) => { const x = norm(a), y = norm(b); if (!x || !y) return false; if (x === y) return true; const p = x.split(' '), q = y.split(' '); if (p.length < 2 || q.length < 2 || p.at(-1) !== q.at(-1)) return false; const f = p[0], g = q[0]; return f === g || (f.length === 1 || g.length === 1) && f[0] === g[0]; };
const lnTopics = b => { const off = new Set(S.set.topicsOff || []); return topicsOf(b).filter(t => !off.has(t)); };
const LN = {
  author: { one: 'סופר', many: 'סופרים', of: lnAuthors, has: (b, v) => lnAuthors(b).some(a => lnSame(a, v)) },
  genre: { one: "ז'אנר", many: "ז'אנרים", of: b => genresOf(b), has: (b, v) => genresOf(b).includes(v) },
  topic: { one: 'נושא', many: 'נושאים', of: lnTopics, has: (b, v) => topicsOf(b).includes(v) },
  series: { one: 'סדרה', many: 'סדרות', of: b => b.series ? [b.series] : [], has: (b, v) => norm(b.series) === norm(v) }
};
// קבוצות לפי סוג, מהגדולה לקטנה: [{ n: שם, l: ספרים }]. כל ספר נספר פעם אחת
function lnGroups(k, list) {
  const out = [], by = new Map(), seen = new Set(), last = new Map(), ln = x => norm(x).split(' ').at(-1);
  for (const b of list) { if (seen.has(b.id)) continue; seen.add(b.id); for (const v of LN[k].of(b)) { const key = norm(v) || v; let g = by.get(key); if (!g) { const w = ln(v); if (k === 'author') g = (last.get(w) || []).find(x => lnSame(x.n, v)); if (!g) { out.push(g = { n: v, l: [], s: new Set() }); if (k === 'author') (last.get(w) || last.set(w, []).get(w)).push(g); } by.set(key, g); } if (v.length > g.n.length && k === 'author') g.n = v; if (!g.s.has(b.id)) { g.s.add(b.id); g.l.push(b); } } }
  return out.sort((a, b) => b.l.length - a.l.length || a.n.localeCompare(b.n, 'he'));
}
const lnAct = (k, v, y = '') => `data-act="link" data-k="${k}" data-v="${esc(v)}"${y ? ` data-y="${y}"` : ''}`;
const lnSay = l => { const c = s => l.filter(b => b.status === s).length, d = l.filter(b => readsOf(b).length).length; return [d && count(d, 'קראתי אחד', 'קראתי').replace(/^(\S+) קראתי$/, 'קראתי $1'), c('reading') && count(c('reading'), 'אחד בקריאה', 'בקריאה'), c('later') && count(c('later'), 'אחד ברשימה', 'ברשימה')].filter(Boolean).join(' · ') || count(l.length, 'ספר אחד', 'ספרים'); };
const lnChips = (k, gs, skip = '', max = 8) => { const l = gs.filter(g => g.n !== skip && g.n !== 'אחר').slice(0, max); return l.length ? `<div class="chips wrap lnc">${l.map(g => `<button ${lnAct(k, g.n)}>${esc(g.n)} <span class="num">${nf(g.l.length)}</span></button>`).join('')}</div>` : ''; };
const lnRow = (k, g, note = '') => `<button class="li vg" ${lnAct(k, g.n)}>${vzFan(vzNew(g.l))}<span class="vmt"><b>${esc(g.n)}</b><span class="sub">${note || lnSay(g.l)}</span></span></button>`;
const lnCell = (b, s) => `<button data-act="book" data-id="${b.id}">${cover(b)}<div class="t">${esc(b.title)}</div><div class="sub">${s}</div></button>`;
const lnGrid = (l, f) => { const g = a => `<div class="grid lng">${a.map(b => lnCell(b, f(b))).join('')}</div>`, N = l.length > 12 ? 9 : 12; return g(l.slice(0, N)) + (l.length > N ? `<details class="gd"><summary>עוד ${nf(l.length - N)} ספרים</summary>${g(l.slice(N))}</details>` : ''); };

/* ---------- הדף ---------- */
function linkSheet(k, v, y = '') {
  const L = LN[k], all = S.books.filter(b => L.has(b, v)), at = s => all.filter(b => b.status === s), ids = new Set(all.map(b => b.id)), reads = allDone().filter(b => ids.has(b.id)).sort((a, b) => (b.finish || '').localeCompare(a.finish || '')), done = [...new Map(reads.map(b => [b.id, b])).values()];
  if (k === 'author') { const g = lnGroups('author', all).find(x => lnSame(x.n, v)); if (g) v = g.n; }
  const ys = [...new Set(reads.map(yearOf).filter(q => /^\d{4}$/.test(q)))].sort(), sel = ys.includes(y) ? y : '', show = sel ? reads.filter(b => yearOf(b) === sel) : done, rt = done.filter(b => b.rating), pg = done.reduce((a, b) => a + (b.pages || 0), 0), by = k === 'author' ? '' : 'author';
  const qs = S.quotes.filter(q => ids.has(q.bookId) || k === 'author' && lnSame(quoteOf(q).author, v)).sort((a, b) => (b.fav ? 1 : 0) - (a.fav ? 1 : 0)), side = k === 'genre' && done.length ? done.filter(b => b.genre !== v).length : 0, tone = all[0] ? spineOf(vzNew(all)[0]).c : 'var(--v)';
  const sub = b => by ? esc(b.author) : [b.rating ? '★ ' + b.rating : '', !sel && yearOf(b)].filter(Boolean).join(' · '), part = (t, l, f = sub) => l.length ? `<h2>${t} <span class="sub">${count(l.length, 'ספר אחד', 'ספרים')}</span></h2>${lnGrid(l, f)}` : '';
  const near = k === 'author' ? lnNear(v, all) : lnGroups('author', all).slice(0, 6), G = k === 'genre' ? lnGroups('genre', all) : lnGroups('genre', all), T = lnGroups('topic', all);
  const fan = vzNew([...done, ...all]).filter((b, i, a) => a.findIndex(x => x.id === b.id) === i).slice(0, 5);
  sheet(L.one, `<div class="bkh lnh" style="--c:${tone}">${fan.length ? '<div class="ssf big" aria-hidden="true">' : '<div hidden>'}${fan.map((b, i) => `<span style="--i:${i - (fan.length - 1) / 2}">${cover(b)}</span>`).join('')}</div><h1>${esc(v)}</h1><p class="sub">${all.length ? lnSay(all) : 'עוד אין ספרים כאלה על המדף שלך'}</p>${done.length ? `<p class="sub num">${[pg && nf(pg) + ' עמודים', rt.length && `★ ${(rt.reduce((a, b) => a + b.rating, 0) / rt.length).toFixed(1)} בממוצע`].filter(Boolean).join(' · ')}</p>` : ''}</div>
   ${part('קורא עכשיו', at('reading'))}
   ${ys.length > 1 ? `<div class="card vpk lny" style="margin-top:22px"><div class="row between"><b>לאורך השנים</b>${sel ? `<button class="lnk" data-act="lky" data-k="${k}" data-v="${esc(v)}" data-y="">כל השנים</button>` : ''}</div>${vzPiles(ys.slice(-10).map(q => [q, reads.filter(b => yearOf(b) === q).reverse(), q]), 'lky').replace(/data-act="lky" data-v="(\d+)"/g, (m, q) => `data-act="lky" data-k="${k}" data-v="${esc(v)}" data-y="${q}" aria-pressed="${q === sel}"`)}</div>` : ''}
   ${part(sel ? `קראתי ב-${sel}` : 'קראתי', show)}${side && !sel ? `<p class="sub" style="margin-top:12px">${side === 1 ? 'באחד הספרים' : `ב-${nf(side)} מהם`} ${esc(v)} הוא ז'אנר נוסף, לא הראשי.</p>` : ''}
   ${part('ברשימה לקריאה', at('later'), b => by ? esc(b.author) : b.pages ? nf(b.pages) + ' עמודים' : '')}
   ${rcLinkBox(k, v)}
   ${part('ננטשו', at('dropped'))}
   ${qs.length ? `<h2>ציטוטים <span class="sub">${nf(qs.length)}</span></h2>${qs.slice(0, 2).map(q => quoteCard(q)).join('')}${qs.length > 2 ? `<details class="gd"><summary>עוד ${count(qs.length - 2, 'ציטוט אחד', 'ציטוטים')}</summary>${qs.slice(2, 40).map(q => quoteCard(q)).join('')}</details>` : ''}` : ''}
   ${near.length ? `<h2>${k === 'author' ? 'סופרים קרובים' : 'הסופרים'}</h2><div class="card list vm">${near.map(g => lnRow('author', g, g.why)).join('')}</div>` : ''}
   ${lnChips('topic', T, k === 'topic' ? v : '') && `<h2>${k === 'topic' ? 'נושאים קרובים' : 'נושאים'}</h2>${lnChips('topic', T, k === 'topic' ? v : '')}`}
   ${lnChips('genre', G, k === 'genre' ? v : '') && `<h2>${k === 'genre' ? "ז'אנרים קרובים" : "ז'אנרים"}</h2>${lnChips('genre', G, k === 'genre' ? v : '')}`}
   ${k === 'author' ? `<button class="btn" style="width:100%;margin-top:24px" data-act="lkadd" data-v="${esc(v)}">${ic('plus')}חיפוש ספרים נוספים</button>` : k === 'topic' ? `<button class="btn" style="width:100%;margin-top:24px" data-act="topicedit" data-v="${esc(v)}" data-y="all">עריכת הנושא</button>` : k === 'series' ? `<button class="btn" style="width:100%;margin-top:24px" data-act="series">כל הסדרות והכרכים החסרים</button>` : ''}`, { full: true, key: `ln:${k}:${norm(v) || v}`, again: () => linkSheet(k, v, sel) }); rcLinkLoad(k, v).catch(e => console.warn('rc', e));
}
// סופרים קרובים: כאלה שהספרים שלהם חולקים איתו נושאים וז'אנרים. נושא נדיר שווה יותר
function lnNear(v, mine) {
  const T = new Set(mine.flatMap(lnTopics)), G = new Set(mine.flatMap(genresOf).filter(g => g !== 'אחר')); if (!T.size && !G.size) return []; const tn = Object.fromEntries(lnGroups('topic', S.books).map(g => [g.n, g.l.length]));
  return lnGroups('author', S.books).filter(g => !lnSame(g.n, v)).map(g => { const t = [...new Set(g.l.flatMap(lnTopics))].filter(x => T.has(x)).sort((a, b) => tn[a] - tn[b]), q = topOf(g.l.filter(b => G.has(b.genre)), b => b.genre); return { ...g, s: t.reduce((a, x) => a + 2 + 4 / tn[x], 0) + (q[1] ? 1 + Math.min(1, q[1] / 4) : 0), why: [...t.slice(0, 2), !t.length && q[0]].filter(Boolean).join(' · ') }; }).filter(g => g.s > 0).sort((a, b) => b.s - a.s).slice(0, 5);
}

/* ---------- מתוך הספר ---------- */
// שורת הקישורים מתחת לשם הספר
const lnOfBook = b => { const l = [...(b.series ? [['series', b.series, b.series + (b.vol ? ', כרך ' + b.vol : '')]] : []), ...genresOf(b).map(g => ['genre', g, g]), ...lnTopics(b).filter(t => !genresOf(b).includes(t)).slice(0, 4).map(t => ['topic', t, t])]; return l.length ? `<div class="chips wrap lnc lnb">${l.map(([k, v, t]) => `<button ${lnAct(k, v)}>${esc(t)}</button>`).join('')}</div>` : ''; };
const lnByline = b => lnAuthors(b).map(a => `<button class="lna" ${lnAct('author', a)}>${esc(a)}</button>`).join('<span>, </span>');
const lnStrip = (t, l, f, act = '') => l.length ? `<div class="row between" style="margin-top:22px"><h3 style="margin:0">${t}</h3>${act ? `<button class="lnk" ${act}>הכול</button>` : ''}</div><div class="strip lns">${l.slice(0, 12).map(b => `<button data-act="book" data-id="${b.id}" aria-label="${esc(b.title)}">${cover(b)}<span class="sub">${f(b)}</span></button>`).join('')}</div>` : '';
const lnState = b => b.status === 'done' ? b.rating ? '★ ' + b.rating : 'קראתי' : b.status === 'later' ? 'לקרוא' : STB[b.status];
function lnAlike(b) {
  const T = new Set(lnTopics(b)), G = genresOf(b).filter(g => g !== 'אחר'), me = lnAuthors(b), tn = {}, seen = { [norm(b.author) + '|' + norm(b.title)]: 1 }; for (const x of S.books) for (const t of lnTopics(x)) if (T.has(t)) tn[t] = (tn[t] || 0) + 1;
  return S.books.filter(o => o.id !== b.id && !lnAuthors(o).some(a => me.some(m => lnSame(a, m))) && !(b.series && norm(o.series) === norm(b.series))).map(o => { const t = lnTopics(o).filter(x => T.has(x)).sort((p, q) => tn[p] - tn[q]), g = genresOf(o).filter(x => G.includes(x)); return { o, why: t[0] || (g[0] ? o.author || g[0] : ''), s: t.reduce((a, x) => a + 2 + 5 / tn[x], 0) + g.length * .7 + (b.genre && o.genre === b.genre ? 1.1 : 0) + (o.rating || 0) * .05 }; }).filter(x => x.why && x.s > 1).sort((p, q) => q.s - p.s).filter(x => { const a = norm(x.o.author), t = a + '|' + norm(x.o.title); if (seen[t] || a && seen[a] > 1) return false; seen[t] = 1; seen[a] = (seen[a] || 0) + 1; return true; }).slice(0, 12);
}
function lnBox(b) {
  const me = lnAuthors(b), auth = me[0] ? vzNew(S.books.filter(o => o.id !== b.id && lnAuthors(o).some(a => me.some(m => lnSame(a, m))))) : [], ser = b.series ? S.books.filter(o => o.id !== b.id && norm(o.series) === norm(b.series)).sort((p, q) => (p.vol || 99) - (q.vol || 99)) : [], al = lnAlike(b), why = new Map(al.map(x => [x.o.id, x.why]));
  const line = b.status === 'done' && b.finish ? allDone().filter(x => x.finish).sort((p, q) => p.finish.localeCompare(q.finish)) : [], i = line.findIndex(x => x.id === b.id && x.finish === b.finish), nb = i < 0 ? [] : [['לפניו', line[i - 1]], ['אחריו', line[i + 1]]].filter(x => x[1] && x[1].id !== b.id);
  const h = lnStrip('באותה סדרה', ser, o => [o.vol && 'כרך ' + o.vol, lnState(o)].filter(Boolean).join(' · '), b.series && lnAct('series', b.series)) + lnStrip(`עוד של ${esc(me[0] || '')}`, auth.filter(o => !ser.includes(o)), lnState, me[0] && lnAct('author', me[0])) + lnStrip('דומים לו', al.map(x => x.o), o => esc(why.get(o.id))) + (nb.length ? `<h3 style="margin:18px 0 8px">מה קראתי סביבו</h3><div class="lnn">${nb.map(([t, o]) => `<button class="card" data-act="book" data-id="${o.id}"><span class="mc0">${cover(o)}</span><span><span class="sub">${t}</span><b>${esc(o.title)}</b></span></button>`).join('')}</div>` : '');
  return h ? `<section class="lnx"><h2>קשור לספר הזה</h2>${h}</section>` : '';
}

/* ---------- האינדקס ---------- */
let lnN = 30, lnW = '';
function linkIndex(k = 'author') {
  if (lnW !== k) { lnW = k; lnN = 30; } const g = lnGroups(k, S.books), no = k === 'author' ? S.books.filter(b => !b.author).length : k === 'genre' ? S.books.filter(b => !genresOf(b).length).length : 0;
  sheet('הספרים שלי לפי', `<div class="tabs" role="group" aria-label="לפי מה">${Object.entries(LN).map(([q, l]) => `<button data-act="lkix" data-v="${q}" aria-pressed="${q === k}">${l.many}</button>`).join('')}</div>
   ${g.length ? `<p class="sub" style="margin:14px 2px 8px">${nf(g.length)} ${LN[k].many}, בכל השנים ובכל המדפים</p><div class="card list vm">${g.slice(0, lnN).map(x => lnRow(k, x)).join('')}</div>${g.length > lnN ? `<button class="btn" style="width:100%;margin-top:12px" data-act="lkmore" data-v="${k}">עוד ${nf(g.length - lnN)}</button>` : ''}` : `<div class="empty"><p class="sub">${k === 'topic' ? 'הנושאים נאספים ברקע מהקטלוג של הספרייה הלאומית.' : `עוד אין ${LN[k].many} על המדף.`}</p></div>`}
   ${no ? `<p class="sub" style="margin-top:12px">${count(no, `ספר אחד בלי ${LN[k].one}`, `ספרים בלי ${LN[k].one}`)}.</p>` : ''}${k === 'series' ? '<button class="btn" style="width:100%;margin-top:14px" data-act="series">הכרכים החסרים וחיפוש סדרות</button>' : ''}`, { full: true, key: 'lnix', again: () => linkIndex(k) });
}
// בחיפוש במדף: סופר, ז'אנר, נושא או סדרה ששמם מתאים למה שהוקלד
const lnFind = q => { const n = norm(q); if (n.length < 2) return ''; const l = Object.keys(LN).flatMap(k => lnGroups(k, S.books).filter(g => ` ${norm(g.n)}`.includes(' ' + n)).slice(0, 3).map(g => [k, g])).slice(0, 5); return l.length ? `<div class="chips wrap lnc" style="margin-top:12px">${l.map(([k, g]) => `<button ${lnAct(k, g.n)}><span class="sub">${LN[k].one}</span> ${esc(g.n)} <span class="num">${nf(g.l.length)}</span></button>`).join('')}</div>` : ''; };
const lnYsel = () => { const y = $('#ysel')?.value || ''; return y === 'all' ? '' : y; };
const linkActions = {
  link: d => linkSheet(d.k, d.v, d.y || ''), lky: d => linkSheet(d.k, d.v, d.y), lkix: d => linkIndex(d.v), lkmore: d => { lnN += 60; linkIndex(d.v); }, lkadd: d => addSheet(d.v, 'later'),
  author: d => linkSheet('author', d.v, lnYsel()), topic: d => linkSheet('topic', d.v, d.y === 'all' ? '' : d.y), topicedit: d => topicSheet(d.v, d.y),
  genre: d => d.v === NOG ? openDrill(true, { g: d.v, gm: !d.m && (d.n || gmode === 'main'), y: d.y || $('#ysel')?.value || '' }) : linkSheet('genre', d.v, lnYsel())
};
