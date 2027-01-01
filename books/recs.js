/* מה הלאה: המלצות לפי מה שקראת ולפי איך שעברת מספר לספר.
   המועמדים: רשימת היסוד (canon.js), רשימת "לקרוא", וספרים של סופרים אהובים מהקטלוג של הספרייה הלאומית.
   הלמידה: לכל מעבר "סיימתי א', המשכתי ל-ב'" נספרים הנושאים, הז'אנרים והסופרים של שניהם, והמשקלים מכוונים כך שהמנוע ינחש נכון את המעברים שכבר היו.
   הכול מחושב בטלפון. מהרשת מגיעים רק כריכות, תקצירים וספרים נוספים, והם נשמרים ב-kv תחת 'recs' */
'use strict';
const RCFIC = new Set(['ספרות ישראלית', 'ספרות מתורגמת', 'קלאסיקה', 'מתח ובלש', 'מדע בדיוני ופנטזיה', 'שירה ומחזות', 'ילדים ונוער', 'רומן היסטורי', 'סיפורים קצרים ונובלות', 'הומור וסאטירה']);
const rcB = t => norm(t).split(' ').map(w => w.length > 2 ? w[0] + w.slice(1).replace(/[אוי]/g, '') : w).join(' '), rcA = a => { const w = rcB(a).split(' ').filter(Boolean); return w.length ? w.at(-1) + (w.length > 1 ? ' ' + w[0][0] : '') : ''; }, rcT = t => rcB(mainTitle(t)).replace(/^ה(?=\S{2})/, ''), rcId = (t, a) => rcT(t) + '|' + rcA(a);
let RC = null, rcLoad = null; const rcReg = new Map();
const loadRC = () => rcLoad ||= tx('kv', 'readonly', t => t.objectStore('kv').get('recs')).then(x => { RC = { cv: {}, by: {}, nw: {}, ab: {}, ...(x || {}) }; }).catch(() => { RC = { cv: {}, by: {}, nw: {}, ab: {} }; });
const saveRC = () => tx('kv', 'readwrite', t => { t.objectStore('kv').put(RC, 'recs'); }).catch(() => {});
const rcYes = (() => { let c = null; return () => c ||= (() => { // פענוח רשימת היסוד
  const il = new Set(), out = []; let tp = '', g = '', i = 0, n = 0, block = [];
  const L = CANON_RAW.split('\n'); let inIl = false; for (const l of L) if (l[0] === '#') inIl = l.endsWith(';ספרות ישראלית'); else if (inIl) il.add(rcA(l.split('|')[1])); ['אהרן אפלפלד', 'אמיל חביבי', 'רון לשם', 'אלי עמיר', 'סמי מיכאל', 'י. ח. ברנר', 'ק. צטניק', 'יוכי ברנדס'].forEach(a => il.add(rcA(a)));
  const done = () => block.forEach((b, k) => { b.q = 1 - k / Math.max(6, block.length) * .6; });
  for (const l of L) { if (l[0] === '#') { done(); block = []; [tp, g] = l.slice(1).split(';'); continue; }
    const [t, a, p, y, f = '', x = ''] = l.split('|'), fic = f.includes('f'), gg = fic && !RCFIC.has(g) ? il.has(rcA(a)) ? 'ספרות ישראלית' : 'ספרות מתורגמת' : GENRES.includes(g) ? g : 'אחר';
    const b = { id: rcId(t, a), title: t, author: a, pages: int(p), year: int(y), genre: gg, genres: [...(fic && gg !== g && GENRES.includes(g) && g !== 'היסטוריה' ? [g] : []), ...(f.includes('h') ? ['רומן היסטורי'] : [])], tp: [...(tp === '-' ? [] : [tp]), ...x.split(',').filter(Boolean).map(k => TOPICS[+k][0])], en: f.includes('e'), canon: 1 }; block.push(b); out.push(b); }
  done(); return out; })(); })();

/* ---------- תגיות ומצב ---------- */
const rcW = t => ({ T: 1, G: .4, A: 1.25, K: .15 })[t[0]], rcName = t => t.slice(2);
function rcTags(b) {
  if (b.tags_) return b.tags_; const g = [b.genre, ...(b.genres || [])].filter(x => x && x !== 'אחר'), T = b.tp || topicsOf(b), l = [...new Set([...T.map(x => 'T:' + x), ...g.map(x => 'G:' + x), ...lnAuthors(b).map(a => 'A:' + rcA(a)), ...(g[0] ? ['K:' + (RCFIC.has(g[0]) ? 'f' : 'n')] : [])])];
  if (b.canon || b.live) b.tags_ = l; return l;
}
/* הידע גדל עם הקורא, והסולם גדל איתו:
   - הציון נמדד מול הממוצע והפיזור של הקורא עצמו, לא מול מספר קבוע. עד שיש מספיק דירוגים נשענים על ממוצע סביר
   - לכל תגית שני זיכרונות: קצר (כ-30 ספרים) וארוך (כ-230). שניהם מתעדכנים בספר אחד בלי לחשב מחדש את כל ההיסטוריה
   - החיבה מחולקת בכמות הידע, ולכן היא אומרת "איזה חלק מהקריאה, וכמה נהנית" גם אחרי 5 ספרים וגם אחרי 2,000 */
const RCS1 = .977, RCS2 = .997;
const rcBase = seq => { const r = seq.map(b => b.rating).filter(Boolean), n = r.length, m = (r.reduce((a, b) => a + b, 0) + 3.8 * 5) / (n + 5), v = (r.reduce((a, b) => a + (b - m) ** 2, 0) + .8 * 5) / (n + 5); return { m, d: Math.max(.5, Math.sqrt(v)) }; };
const rcNew = (base = { m: 3.8, d: .9 }) => ({ base, n: 0, a: {}, b: {}, ga: 1, gb: 1, na: 0, nb: 0, cnt: {}, uq: {}, had: new Set(), sum: {}, rn: {}, tr: {}, out: {}, last: [], pages: [] });
const rcLike = (s, b) => b.rating ? Math.max(-1.6, Math.min(1.6, (b.rating - s.base.m) / s.base.d)) + .3 : .35;
const rcBump = (s, k, v) => { s.a[k] = (s.a[k] || 0) + v / s.ga; s.b[k] = (s.b[k] || 0) + v / s.gb; };
const rcShort = (s, k) => Math.tanh((s.a[k] || 0) * s.ga / (1.2 + .1 * s.na)), rcLong = (s, k) => Math.tanh((s.b[k] || 0) * s.gb / (k[0] === 'A' ? .8 + .004 * s.nb : 1.2 + .1 * s.nb)), rcAff = (s, k) => k[0] === 'A' ? rcLong(s, k) : Math.max(-1, .55 * rcShort(s, k) + .45 * rcLong(s, k) - .55 * (s.low?.[k] || 0));
// הוספת ספר למצב. מעבר מספר לספר נרשם רק כשהסדר ידוע (b.ord). l: כמה הספר מושך להמשך שלו. ספר שלא אהבת כמעט לא מושך
function rcPush(s, b) {
  const t = b.t_, r = rcLike(s, b), p = b.ord && s.last[0]; s.ga *= RCS1; s.gb *= RCS2; s.na = s.na * RCS1 + 1; s.nb = s.nb * RCS2 + 1;
  for (const k of t) { rcBump(s, k, r); s.cnt[k] = (s.cnt[k] || 0) + 1; if (!s.had.has(k + b.id)) { s.had.add(k + b.id); s.uq[k] = (s.uq[k] || 0) + 1; } if (b.rating) { s.sum[k] = (s.sum[k] || 0) + b.rating; s.rn[k] = (s.rn[k] || 0) + 1; } }
  if (p) for (const a of p.t_) if (a[0] !== 'K') { const o = s.tr[a] ||= {}; s.out[a] = (s.out[a] || 0) + 1; for (const k of t) o[k] = (o[k] || 0) + 1; }
  if (b.ord) s.last = [{ ...b, l: Math.max(0, Math.min(1.2, .8 + .6 * r)) }, ...s.last].slice(0, 6); s.n++; if (b.pages) s.pages.push(b.pages);
}
const rcMed = l => { const a = l.slice(-25).sort((x, y) => x - y); return a.length ? a[a.length >> 1] : 0; }, rcDec = [1, .55, .3, .15];
// המאפיינים של מועמד: המשך של הספרים האחרונים, מעבר מוכר, טעם, סופר אהוב, אורך
function rcFeat(s, c, t = rcTags(c)) {
  const ok = k => 1 + Math.min(0, rcAff(s, k)); // נושא שדורג נמוך שוב ושוב לא יוצע כהמשך, גם אם היה בספר האחרון
  let sim = 0; s.last.slice(0, 4).forEach((b, i) => { let v = 0; for (const k of t) if (b.t_.includes(k)) v += rcW(k) * ok(k); sim += Math.min(1.6, v) * rcDec[i] * (b.l ?? 1); });
  let lift = 0, m = 0; if (s.last[0]) for (const k of t) { if (k[0] === 'K' || !s.cnt[k]) continue; /* על מה שעוד לא נקרא אין מה ללמוד מהמעברים */ const pb = ((s.cnt[k] || 0) + .5) / (s.n + 8); let best = 0; for (const a of s.last[0].t_) if (s.out[a]) { const o = s.tr[a]?.[k] || 0, e = s.out[a] * pb, m = Math.max(o, e), q = Math.log((o + 4 * pb) / (s.out[a] + 4) / pb) * m / (m + 3); /* מעבר שקרה פעם אחת הוא עוד לא דפוס */ if (Math.abs(q) > Math.abs(best)) best = q; } lift += (best > 0 ? best * ok(k) : best) * rcW(k); m += rcW(k); }
  // טעם: נושא מדויק קובע יותר מז'אנר רחב, וגם מה שלא אהבת נספר
  let tw = 0, tv = 0; const hasT = t.some(k => k[0] === 'T'); for (const k of t) if (k[0] !== 'A') { const q = k[0] === 'T' ? 1 : k[0] === 'G' ? hasT ? .35 : 1 : .15; tw += q; tv += q * rcAff(s, k); }
  const ta = tw ? tv / tw * (hasT ? 1 : .85) : 0, au = Math.max(0, ...t.filter(k => k[0] === 'A').map(k => rcAff(s, k))), md = rcMed(s.pages);
  return [Math.min(2, sim), m ? Math.max(-1.5, Math.min(1.5, lift / m)) : 0, ta, au, c.pages && md ? -Math.min(1.5, Math.abs(Math.log(c.pages / md))) : -.3];
}
const RCP = [1, .7, 1.3, .7, .25], RCLO = [0, 0, .6, .2, 0];
/* מכוון את עצמו על העבר: לכל מעבר לספר שהקורא נהנה ממנו, הספר שנבחר מול 12 אחרים, שלו ומרשימת היסוד.
   לומדים על 90 המעברים האחרונים, כך שהמשקלים הולכים עם הקורא כשהוא משתנה. שלושת הרבעים הראשונים ללמידה והרבע האחרון למבחן:
   מה שלא שיפר את הניחוש על ספרים שהמנוע לא ראה, לא נכנס. עם מעט מעברים נשארים קרוב לברירת המחדל */
function rcLearn(seq) {
  const cn = rcYes(), s = rcNew(rcBase(seq)), N = seq.length, from = N - 90, ev = []; let x = 7; const rnd = n => (x = (x * 1103515245 + 12345) & 0x7fffffff) % n;
  seq.forEach((b, i) => { if (i >= from && s.n > 4 && b.ord && s.last[0] && rcLike(s, b) >= 0) { const neg = []; for (let k = 0; k < 12; k++) { const o = k % 3 ? seq[rnd(N)] : cn[rnd(cn.length)]; if (o.id !== b.id && !s.last.some(q => q.id === o.id)) neg.push(rcFeat(s, o, o.t_ || rcTags(o))); } if (neg.length) ev.push([rcFeat(s, b, b.t_), neg]); } rcPush(s, b); });
  const res = { w: [...RCP], ev: ev.length }; if (ev.length < 8) return res;
  const dot = (f, w) => f.reduce((a, v, k) => a + v * w[k], 0), loss = (l, w) => l.reduce((a, [p, n]) => a + n.reduce((z, q) => z + Math.log(1 + Math.exp(dot(q, w) - dot(p, w))), 0) / n.length, 0) / l.length;
  const fit = l => { const w = [...RCP]; for (let r = 0; r < 12; r++) for (const [p, n] of l) for (const q of n) { const e = 1 / (1 + Math.exp(dot(p, w) - dot(q, w))); for (let k = 0; k < w.length; k++) w[k] += .012 * (e * (p[k] - q[k]) - .02 * (w[k] - RCP[k])); } return w.map((v, k) => Math.max(RCLO[k], Math.min(3, v))); }, mix = (w, a) => RCP.map((v, k) => v + (w[k] - v) * a);
  const cutAt = Math.ceil(ev.length * .75), tr = fit(ev.slice(0, cutAt)), te = ev.slice(cutAt), best = [0, .5, 1].map(a => [loss(te, mix(tr, a)), a]).sort((a, b) => a[0] - b[0])[0][1];
  if (best) res.w = mix(fit(ev), best * ev.length / (ev.length + 15)); return res;
}
// כמה ספרים נשארים ברצף באותו נושא, ולאן עוברים ממנו
function rcHabits(seq) {
  let runs = [], run = 1; for (let i = 1; i < seq.length; i++) { const a = seq[i - 1].t_.filter(k => k[0] === 'T'); if (a.length && seq[i].t_.some(k => a.includes(k))) run++; else { if (a.length) runs.push(run); run = 1; } }
  const now = run; return { avg: runs.length > 3 ? runs.reduce((a, b) => a + b, 0) / runs.length : 0, long: runs.filter(r => r > 1).length, now };
}

/* ---------- ההמלצות ---------- */
/* למה לא. rcNo: ספרים שלא יוצעו שוב. rcWhy: מה נלמד מזה
   low: תחום שמעניין פחות. long: ספרים שנדחו רק בגלל האורך, עם מספר העמודים. wait: "לא עכשיו", עד תאריך */
const rcWy = () => ({ low: {}, long: {}, wait: {}, ...(S.set.rcWhy || {}) }), rcNo = () => new Set([...(S.set.rcNo || []).map(x => x.replace(/^[cl]:/, '')), ...Object.entries(rcWy().wait).filter(([, d]) => d > today()).map(x => x[0])]);
const rcWhyIn = w => { const o = (x, f) => Object.fromEntries(Object.entries(x && typeof x === 'object' ? x : {}).slice(0, 300).map(([k, v]) => [String(k), f(v)])); return { low: o(w?.low, v => Math.min(2, int(v))), long: o(w?.long, int), wait: o(w?.wait, String) }; };
const rcLim = () => { const l = Object.values(rcWy().long).filter(Boolean); return l.length ? Math.max(250, Math.min(...l)) : 0; };
// כל מה שכבר על המדף, בכל מהדורה וכתיב, וגם לפי השם באנגלית
function rcOwn() {
  const m = new Map(), en = new Set(), by = new Map(); for (const b of S.books) { const au = rcA(lnAuthors(b)[0] || ''); if (au) (by.get(au) || by.set(au, []).get(au)).push(rcT(b.title)); const k = rcT(b.title); (m.get(k) || m.set(k, []).get(k)).push(b); const e = W?.books?.[b.id]?.en; if (e) en.add(norm(mainTitle(e))); if (/^[a-z]/i.test(b.title)) en.add(norm(mainTitle(b.title))); }
  return c => { if (c.en && en.has(norm(mainTitle(c.title)))) return true; const l = m.get(rcT(c.title)); if (l?.some(b => !norm(b.author) || sameAuthor(b.author, c.author) || rcA(b.author) === rcA(c.author) || rcB(c.title).length > 11)) return true; const t = rcT(c.title); return t.length > 2 && !!by.get(rcA(c.author))?.some(x => x.startsWith(t + ' ') || x.length > 2 && t.startsWith(x + ' ')); };
}
let rcC = null, rcSeed = 0; const rcShown = new Set(); // מה שכבר הוצג ב"הצעות אחרות", עד סגירת האפליקציה
function rcState() {
  const line = allDone().filter(b => b.title).sort((a, b) => (a.finish || '0').localeCompare(b.finish || '0')), rd = S.books.filter(b => b.status === 'reading').sort((a, b) => (a.start || '').localeCompare(b.start || '')), sig = [line.length, line.at(-1)?.id, line.at(-1)?.finish, rd.map(b => b.id).join(), S.books.length, Object.keys(AB).length, line.reduce((a, b) => a + (b.rating || 0), 0), (S.set.rcNo || []).length, JSON.stringify(S.set.rcWhy || 0), JSON.stringify(S.set.rcSeed || 0), JSON.stringify(S.set.topics || 0).length, S.books.reduce((a, b) => (a * 31 + (b.status || '').length * 7 + genresOf(b).join().length + (b.author || '').length) | 0, 7), today(), rcSeed, Object.keys(RC?.by || {}).length].join('~'); if (rcC?.sig === sig) return rcC;
  // סדר אמיתי יש רק לספר עם תאריך, ורק אם לא הוזנו הרבה ספרים באותו תאריך (ייבוא, "אי שם ב-2019")
  const day = {}; line.forEach(b => { day[b.finish] = (day[b.finish] || 0) + 1; }); const seq = line.map(b => ({ id: b.id, title: b.title, author: b.author, rating: b.rating, pages: b.pages, finish: b.finish, genre: b.genre, ord: !!b.finish && day[b.finish] < 4, t_: rcTags(b) })), L = rcLearn(seq), s = rcNew(rcBase(seq)); seq.forEach(b => rcPush(s, b));
  // הנושאים שנבחרו ביד נחלשים בהדרגה ככל שיש ספרים, ונעלמים אחרי שמונה
  const sd = S.set.rcSeed, sw = Math.max(0, 1 - seq.length / 8); if (sd?.length && sw) { const t = sd.map(x => (GENRES.includes(x) ? 'G:' : 'T:') + x); s.seed = new Set(t); s.sw = sw; t.forEach(k => rcBump(s, k, 1.6 * sw)); s.last = [...s.last, { id: '', title: '', t_: t }].slice(0, 6); }
  for (const b of S.books) if (b.status === 'later') for (const k of rcTags(b)) rcBump(s, k, .25); for (const b of S.books) if (b.status === 'dropped') for (const k of rcTags(b)) if (k[0] !== 'K') rcBump(s, k, k[0] === 'A' ? -1 : -.5);
  rd.forEach(b => { s.last = [{ id: b.id, title: b.title, author: b.author, t_: rcTags(b) }, ...s.last].slice(0, 6); });
  // מה שנדחה מוריד קצת את הנושא שלו, רק אחרי שתי דחיות
  s.low = rcWy().low; const lg = rcWy().long, no = new Set((S.set.rcNo || []).filter(x => !(x in lg))), dn = {}; rcYes().forEach(c => { if (no.has(c.id)) rcTags(c).forEach(k => { dn[k] = (dn[k] || 0) + 1; }); }); for (const k in dn) if (dn[k] > 1 && k[0] !== 'K') rcBump(s, k, -.4 * dn[k]);
  return rcC = { sig, s, L, seq, hab: rcHabits(seq), cold: !seq.length && !rd.length && !sd?.length && !S.books.length };
}
const rcRnd = k => { let h = 2166136261; for (const c of k + today().slice(0, 7) + Math.ceil(+today().slice(8) / 7) + rcSeed) h = Math.imul(h ^ c.codePointAt(0), 16777619); return ((h >>> 0) % 1000) / 1000; };
function rcPool() {
  const own = rcOwn(), no = rcNo(), seen = new Set(), out = []; const add = c => { if (seen.has(c.id) || no.has(c.id) || rcShown.has(c.id)) return; seen.add(c.id); out.push(c); };
  const canon = rcYes(), cq = new Map(canon.map(c => [c.id, c])); for (const b of S.books) if (b.status === 'later' && !rcShown.has(b.id)) { const c = cq.get(rcId(b.title, b.author)); out.push({ id: b.id, own: b.id, title: b.title, author: b.author, pages: b.pages, genre: b.genre, genres: b.genres, tp: [...new Set([...topicsOf(b), ...(c?.tp || [])])], series: b.series, vol: b.vol, q: Math.max(.55, c?.q || 0), b }); }
  canon.forEach(c => { if (!own(c)) add(c); }); for (const a in RC?.by || {}) for (const c of RC.by[a].l) if (c.q > .4 && !own(c)) add(c); for (const v in RC?.nw || {}) for (const c of RC.nw[v].l) if (c.genre && !own(c)) add(c); return out;
}
const rcAgo = d => { const n = Math.round((Date.now() - new Date(d)) / 864e5); return n < 45 ? '' : n < 365 ? `לפני ${nf(Math.round(n / 30))} חודשים` : n < 730 ? 'לפני יותר משנה' : `לפני ${nf(Math.round(n / 365))} שנים`; };
// הנושא הראשי של ספר, או הז'אנר אם אין לו נושא. "כמעט לא נגעת בו" הוא עד אחוז אחד מהקריאה, כי למי שקרא 1,000 ספרים גם 5 זה כמעט כלום
const rcHead = c => c.tp?.[0] ? 'T:' + c.tp[0] : 'G:' + c.genre, rcRare = (s, k) => (s.uq[k] || 0) <= Math.max(1, s.n * .01);
function rcWhy(x, c, kind) {
  const { s, seq } = x, t = rcTags(c), out = [], add = (v, m) => out.push([v, m]), av = k => s.rn[k] > 1 ? s.sum[k] / s.rn[k] : 0, hi = k => av(k) >= 3 && av(k) >= Math.min(4.8, s.base.m + .2), q = b => `"${mainTitle(b.title)}"`, nn = n => n === 2 ? 'שני ספרים' : nf(n) + ' ספרים';
  if (c.own && c.series && c.vol > 1 && S.books.some(o => norm(o.series) === norm(c.series) && o.vol === c.vol - 1 && o.status === 'done')) add(5, `הכרך הבא בסדרה "${c.series}"`);
  const au = t.find(k => k[0] === 'A' && s.cnt[k]); if (au) add(3, `עוד של ${c.author}${hi(au) ? `. הציון הממוצע שלך: ${av(au).toFixed(1)}` : `, אחרי ${count(s.uq[au], 'ספר אחד', 'ספרים')} שכבר קראת`}`);
  if (kind === 'go') for (const [i, b] of s.last.slice(0, 3).entries()) { const k = b.title && t.find(k => k[0] === 'T' && b.t_.includes(k)); if (k) { add(2.6 - i * .5, `גם הוא על ${rcName(k)}, כמו ${q(b)}`); break; } }
  if (kind === 'go' && s.last[0]) { let bst = null; for (const a of s.last[0].t_) if (a[0] === 'T') for (const k of t) if (k[0] === 'T' && k !== a && (s.tr[a]?.[k] || 0) > 1 && (!bst || s.tr[a][k] > bst[0])) bst = [s.tr[a][k], a, k]; if (bst) add(2.2, `${nf(bst[0])} פעמים המשכת מ${rcName(bst[1])} ל${rcName(bst[2])}`); }
  const lv = t.filter(k => k[0] === 'T' && s.uq[k] > 1).sort((a, b) => rcLong(s, b) - rcLong(s, a))[0];
  if (kind === 'near' && lv) { const l = seq.filter(b => b.t_.includes(lv)).at(-1), ago = l?.finish && rcAgo(l.finish); add(3, `${nn(s.uq[lv])} קראת על ${rcName(lv)}${ago ? `, האחרון ${ago}` : ''}`); }
  if (kind === 'far') { const nw = rcHead(c), u = s.uq[nw] || 0, on = nw[0] === 'T' ? 'על ' + rcName(nw) : `בז'אנר ${rcName(nw)}`; if (rcRare(s, nw)) add(3, !u ? `עוד לא קראת ${nw[0] === 'T' ? '' : 'ספר '}${on}` : u === 1 ? `רק ספר אחד קראת ${on}` : `רק ${nf(u)} מתוך ${nf(seq.length)} הספרים שקראת הם ${on}`); if (lv) add(2, `יש בו גם ${rcName(lv)}, שקראת עליו ${nn(s.uq[lv])}`); }
  if (kind === 'go' && lv) add(1.5, `${nn(s.uq[lv])} קראת על ${rcName(lv)}${hi(lv) ? `, בציון ממוצע ${av(lv).toFixed(1)}` : ''}`);
  const sd = (S.set.rcSeed || []).find(k => c.tp?.includes(k) || c.genre === k); if (sd && !out.length) add(1, `בחרת ב${sd}`);
  if (c.canon && c.q >= .7) add(1.2, c.tp?.[0] && !RCFIC.has(c.genre) ? `מספרי המפתח על ${c.tp[0]}` : `מספרי המפתח ב${c.genre}`); if (c.own) add(.5, 'כבר ברשימה שלך'); if (c.live) add(.6, 'מהקטלוג של הספרייה הלאומית');
  const gs = t.find(k => k[0] === 'G' && s.uq[k] > 2); if (!out.length && gs) add(.4, `${nf(s.uq[gs])} ספרים קראת ב${rcName(gs)}`); return out.sort((a, b) => b[0] - a[0]).slice(0, 2).map(w => w[1]);
}
function rcGet() {
  const x = rcState(); if (x.res) return x.res; const { s, L } = x, pool = rcPool(), kid = (s.cnt['G:ילדים ונוער'] || 0) > 1, lim = rcLim();
  // בלי היסטוריה מובילים הספרים המוכרים. ככל שיש יותר, הטעם האישי מחליף אותם
  const qw = .6 + 1.2 * 12 / (s.n + 12), sc = pool.filter(c => kid || c.own || c.genre !== 'ילדים ונוער').map(c => { const f = rcFeat(s, c); if (c.q > .85) f[4] *= .35; /* ספר מפתח ארוך הוא עדיין ספר מפתח */ return { c, f, v: f.reduce((a, v, k) => a + v * L.w[k], 0) + c.q * qw + (c.own ? .35 : 0) + (s.seed && rcTags(c).some(k => s.seed.has(k)) ? s.sw : 0) - (c.en ? .55 : 0) - (lim && !c.own && c.pages >= lim ? .9 : 0) + rcRnd(c.id) * .22 }; }).sort((a, b) => b.v - a.v);
  // עד שני ספרים מאותו תחום. מי שרוב הקריאה שלו בתחום אחד יקבל גם שלושה
  const cap = o => s.seed?.size === 1 && s.n < 3 || s.n > 4 && (s.cnt[rcHead(o.c)] || 0) / s.n > .5 ? 3 : 2, take = (l, n, used) => { const out = []; for (const o of l) { if (out.length >= n) break; const a = rcA(o.c.author); if (used.a.has(a) || o.c.en && used.en || out.filter(z => rcHead(z.c) === rcHead(o.c) || z.c.tp?.some(t => o.c.tp?.includes(t))).length >= cap(o)) continue; used.a.add(a); if (o.c.en) used.en = 1; out.push(o); } return out; }, used = { a: new Set(), en: 0 };
  // המשך טבעי צריך קשר אמיתי: נושא מהספרים האחרונים, או תחום וסופר שתופסים מקום של ממש. אם אין מספיק כאלה, משלימים מהשאר
  const T = o => rcTags(o.c).filter(k => k[0] === 'T'), now = new Set(s.last.slice(0, 3).flatMap(b => b.t_)), rec = new Set(s.last.slice(0, 5).flatMap(b => b.t_.filter(k => k[0] === 'T')));
  const tie = o => !s.n && !s.seed || o.c.own && o.c.vol > 1 || rcTags(o.c).some(k => s.seed?.has(k) || k[0] === 'A' && rcLong(s, k) > .1 || k[0] === 'T' && (now.has(k) && rcAff(s, k) > 0 || rcAff(s, k) > .2) || k[0] === 'G' && !o.c.own && (rcAff(s, k) > .35 || now.has(k) && s.cnt[k] / s.n > .25)), sg = [...sc.filter(tie), ...sc.filter(o => !tie(o))];
  const go = take(sg, 3, used), fresh = sc.filter(o => !go.includes(o) && !rcTags(o.c).some(k => rec.has(k)) && !go.some(g => g.c.tp?.some(t => o.c.tp?.includes(t))));
  // אהבת ועזבת: חזק בזיכרון הארוך, חלש בקצר
  const gone = k => !s.low?.[k] && s.uq[k] > 1 && rcLong(s, k) > .04 ? rcLong(s, k) - .5 * Math.max(0, rcShort(s, k)) : 0, near = take(fresh.map(o => [o, Math.max(0, ...T(o).map(gone))]).filter(([, g]) => g > 0).map(([o, g]) => ({ ...o, v: g * 2 + o.c.q + Math.max(0, o.f[1]) * .5 - (o.c.en ? .6 : 0) + rcRnd('n' + o.c.id) * .5 })).sort((a, b) => b.v - a.v), 1, used);
  // הפתעה: תחום שכמעט לא נגעת בו, ועדיף עם חוט אחד למשהו שאהבת
  const far = take(fresh.filter(o => o.c.q >= .55 && !o.c.own && !near.includes(o) && o.c.genre !== 'אחר' && o.c.tp?.[0] !== 'הורות ומשפחה' && rcRare(s, rcHead(o.c)) && rcAff(s, rcHead(o.c)) >= 0 && !rcTags(o.c).some(k => s.low?.[k]) && !(lim && o.c.pages >= lim)).map(o => { const br = Math.max(0, ...rcTags(o.c).filter(k => k !== rcHead(o.c) && 'TG'.includes(k[0])).map(k => rcLong(s, k))), kd = rcLong(s, 'K:' + (RCFIC.has(o.c.genre) ? 'f' : 'n')); return { ...o, v: o.c.q * 1.2 + br * .8 + kd * .3 - (o.c.en ? .6 : 0) + rcRnd('f' + o.c.id) * .9 }; }).sort((a, b) => b.v - a.v), 1, used);
  const pack = (l, k) => l.map(o => { rcReg.set(o.c.id, o.c); return { c: o.c, k, why: rcWhy(x, o.c, k) }; }); return x.res = { go: pack(go, 'go'), near: pack(near, 'near'), far: pack(far, 'far') };
}
// ספרי מפתח שעוד לא נקראו, לדף של נושא, ז'אנר או סופר
function rcKey(k, v, n = 6) { const own = rcOwn(), no = rcNo(), l = rcYes().filter(c => !no.has(c.id) && (k === 'topic' ? c.tp.includes(v) : k === 'genre' ? c.genre === v || c.genres.includes(v) : k === 'author' && lnSame(c.author, v)) && !own(c)).sort((a, b) => (b.q - (b.en ? .25 : 0) + (k === 'topic' && b.tp[0] === v ? .15 : 0)) - (a.q - (a.en ? .25 : 0) + (k === 'topic' && a.tp[0] === v ? .15 : 0))); l.forEach(c => rcReg.set(c.id, c)); return l.slice(0, n); }

/* ---------- מהרשת ---------- */
const RECS = () => LOOK().replace(/book-lookup$/, 'book-recs');
const rcTp = (t, about) => { const A = about.join(' ; '); return TRX.filter(x => { if (GEO.has(x.n)) return false; x.en.lastIndex = x.he.lastIndex = 0; return x.en.test(A) || x.he.test(hebFix(t)); }).map(x => x.n).slice(0, 4); };
// הז'אנר שמתאים לנושא, לפי רשימת היסוד
const rcTG = (() => { let m; return () => m ||= Object.fromEntries(rcYes().filter(c => c.tp[0] && !RCFIC.has(c.genre) && c.genre !== 'אחר').reverse().map(c => [c.tp[0], c.genre])); })();
const rcLive = (b, q) => { const tp = rcTp(b.title, b.about || []); return { id: rcId(b.title, b.author), title: b.title, author: b.author, pages: b.pages, year: b.year, genre: b.lit ? (b.about || []).some(x => /Hebrew fiction(?!.*Transl)|Israeli fiction/i.test(x)) ? 'ספרות ישראלית' : 'ספרות מתורגמת' : rcTG()[tp[0]] || '', genres: [], tp, q, live: 1, isbn: b.isbn }; };
// ספרים של סופר שנמצאים בקטלוג בעברית, ונמכרים היום או יצאו ביותר ממהדורה אחת
async function rcBy(a) {
  await loadRC(); const k = rcA(a), h = RC.by[k]; if (h && Date.now() - h.at < 60 * 864e5) return h.l; if (DEMO || !LOOK() || !navigator.onLine) return h?.l || [];
  const d = await getJSON(RECS() + '?by=' + encodeURIComponent(a), 40000), l = (d.books || []).filter(b => b.title && !/ ; |^דיגיטלי/.test(b.title) && lnSame(b.author || a, a)).map(b => rcLive({ ...b, author: a }, .3 + Math.min(4, b.n) * .07 + (b.sale ? .12 : 0))); RC.by[k] = { at: Date.now(), l }; await saveRC(); return l;
}
const RCS = { 'שואה ונאציזם': 'Holocaust Jewish', 'מלחמת העולם השנייה': 'World War 1939-1945 Campaigns', 'מלחמת העולם הראשונה': 'World War 1914-1918', 'המלחמה הקרה': 'Cold War', 'רוסיה וברית המועצות': 'Soviet Union History', 'סין': 'China History', 'יפן': 'Japan History', 'איראן': 'Iran History', 'העולם הערבי': 'Arab countries History', 'האסלאם': 'Islam', 'הסכסוך הישראלי-פלסטיני': 'Arab-Israeli conflict', 'הציונות וראשית המדינה': 'Zionism History', 'מוסד, שב״כ וריגול': 'Intelligence service Israel', 'פוליטיקה ישראלית': 'Israel Politics and government', 'יהדות ותנ״ך': 'Judaism', 'אנטישמיות': 'Antisemitism', 'קפיטליזם וכלכלה': 'Economics', 'בינה מלאכותית ומחשבים': 'Artificial intelligence', 'פסיכולוגיה והמוח': 'Psychology', 'פילוסופיה': 'Philosophy', 'חלל ופיזיקה': 'Physics', 'אבולוציה וטבע': 'Evolution', 'נשים ופמיניזם': 'Feminism', 'העולם העתיק': 'History Ancient', 'ימי הביניים': 'Middle Ages', 'תולדות האנושות': 'Civilization History', 'גרמניה': 'Germany History', 'ארצות הברית': 'United States History', 'דיקטטורה וטוטליטריות': 'Totalitarianism', 'מנהיגים וכוח': 'Heads of state Biography', 'מלחמות ישראל': 'Israel Defense Forces', 'הודו': 'India History', 'קוריאה': 'Korea History', 'בריטניה': 'Great Britain History', 'צרפת': 'France History', 'איטליה': 'Italy History', 'ספרד': 'Spain History', 'פולין': 'Poland History', 'טורקיה': 'Turkey History', 'אפריקה': 'Africa History', 'אמריקה הלטינית': 'Latin America History', 'נצרות והכנסייה': 'Christianity', 'החברה החרדית': 'Ultra-Orthodox Jews', 'קומוניזם': 'Communism', 'יזמות והייטק': 'Entrepreneurship', 'רפואה ומגפות': 'Medicine History', 'מוזיקה': 'Music History', 'אמנות': 'Art History', 'קולנוע ובמה': 'Motion pictures', 'ספורט': 'Sports', 'הרים, ים והרפתקאות': 'Voyages and travels', 'כתיבה וספרים': 'Authorship', 'אוכל ובישול': 'Cooking', 'הורות ומשפחה': 'Parenting', 'התפתחות אישית': 'Self-actualization', 'אובדן ואבל': 'Grief', 'להט״ב': 'Gay people',
  // ז'אנרים: לקורא ספרות אין נושא, והוא זה שמסיים ראשון את רשימת היסוד
  'מתח ובלש': 'Detective and mystery stories', 'מדע בדיוני ופנטזיה': 'Fantasy fiction;Science fiction', 'רומן היסטורי': 'Historical fiction', 'ספרות ישראלית': 'Israeli fiction', 'ספרות מתורגמת': 'American fiction Translations into Hebrew;French fiction Translations into Hebrew', 'שירה ומחזות': 'Hebrew poetry', 'סיפורים קצרים ונובלות': 'Short stories', 'הומור וסאטירה': 'Humorous stories'};
const rcAge = b => b.year >= +today().slice(0, 4) - 2, rcKidB = b => /juvenile|children's stories|young adult|comics|graphic novels|history and criticism|criticism and interpretation|in literature|erotic|sadomasochism/i.test((b.about || []).join());
async function rcFresh(v) {
  await loadRC(); const h = RC.nw[v]; if (h?.v === 3 && Date.now() - h.at < (h.l.length ? 30 : 2) * 864e5) return h.l; if (!RCS[v] || DEMO || !LOOK() || !navigator.onLine) return h?.l || [];
  const gen = GENRES.includes(v) && !TOPICS.some(t => t[0] === v), raw = []; for (const q of RCS[v].split(';')) raw.push(...((await getJSON(RECS() + '?s=' + encodeURIComponent(q), 40000)).books || []));
  const l = [...new Map(raw.filter(b => b.sale && b.author && !/ ; |^דיגיטלי/.test(b.title) && !/^(עורכ|ערכ|עיבוד|עבוד|מוגש)/.test(b.author) && !rcKidB(b) && !(gen && !b.lit && !/poetry|short stories|drama/i.test((b.about || []).join())) && !(gen && /-- biography/i.test((b.about || []).join()))).map(b => { const c = rcLive(b, .25 + Math.min(4, b.n) * .06 + (rcAge(b) ? .05 : 0)); return gen ? { ...c, genres: c.genre && c.genre !== v ? [c.genre] : [], genre: v } : { ...c, tp: [...new Set([v, ...c.tp])], genre: c.genre || rcTG()[v] || '' }; }).map(c => [c.id, c])).values()]; RC.nw[v] = { at: Date.now(), v: 3, l }; await saveRC(); return l;
}
// כריכה: בעברית מחנויות הספרים, באנגלית מ-Open Library. פעם אחת לכל ספר
async function rcCoverOf(c) {
  const k0 = wlUrl(c); if (k0) return k0; const h = RC.cv[c.id]; if (h && (h.u || Date.now() - h.at < 30 * 864e5)) return h.u; let u = '';
  if (c.en) { const i = ((await getJSON(`https://openlibrary.org/search.json?title=${encodeURIComponent(mainTitle(c.title))}&author=${encodeURIComponent(c.author)}&limit=3&fields=cover_i`)).docs || []).find(x => x.cover_i)?.cover_i; if (i) u = `https://covers.openlibrary.org/b/id/${i}-L.jpg`; }
  else if (LOOK()) { const d = await getJSON(LOOK() + '?covers=' + encodeURIComponent([c.title, c.author].map(x => String(x || '').replace(/\|/g, ' ')).join('|')), 45000); u = safeUrl((d.books || []).find(x => x.cover)?.cover); if (!u && d.down?.length) return ''; }
  RC.cv[c.id] = { u, at: Date.now() }; await saveRC(); return u;
}
// שלוש בקשות במקביל לכל היותר. תקלה ברשת לא נשמרת, וכריכה שהמסך שלה נסגר לא נטענת
const rcWait = []; let rcRun = 0;
async function rcPump() {
  if (rcRun > 2) return; rcRun++; try { await loadRC(); for (let e; e = rcWait.shift();) { const c = rcReg.get(e.dataset.rid); if (!c || !e.isConnected) continue; try { const u = await rcCoverOf(c); if (u) $$(`[data-rid="${CSS.escape(c.id)}"] .cover`).forEach(q => { if (!q.querySelector('img')) q.insertAdjacentHTML('beforeend', `<img src="${esc(u)}" alt="" style="position:relative" onerror="this.remove()">`); }); } catch (x) { console.warn('rc cover', x); } } } finally { rcRun--; }
}
function rcCovers(root) { if (DEMO || !root || !navigator.onLine) return; const l = $$('[data-rcv]', root); l.forEach(e => e.removeAttribute('data-rcv')); rcWait.push(...l); for (let i = 0; i < Math.min(3, l.length); i++) rcPump(); }
// ברקע: המאגר גדל לפי הקורא. ספרים של הסופרים שאהבת במיוחד, ועוד ספרים בתחומים שרשימת היסוד שלהם עומדת להיגמר לך
async function rcWarm() {
  await loadRC(); if (DEMO || !LOOK() || !navigator.onLine) return; const { s } = rcState(), nm = new Map(allDone().map(b => [rcA(lnAuthors(b)[0] || ''), lnAuthors(b)[0]])), stale = (h, d) => !h || Date.now() - h.at > d * 864e5, by = (p, f) => Object.keys(s.b).filter(k => p.includes(k[0]) && f(k)).sort((a, b) => rcAff(s, b) - rcAff(s, a));
  const own = rcOwn(), left = {}; rcYes().forEach(c => { if (!c.en && !own(c)) rcTags(c).forEach(k => { left[k] = (left[k] || 0) + 1; }); });
  const jobs = [...by('TG', k => RCS[rcName(k)] && rcAff(s, k) > .12 && (left[k] || 0) < 15 && (stale(RC.nw[rcName(k)], 30) || RC.nw[rcName(k)].v !== 3)).slice(0, 2).map(k => () => rcFresh(rcName(k))), ...by('A', k => rcAff(s, k) > .35 && nm.get(rcName(k)) && stale(RC.by[rcName(k)], 60)).slice(0, 3).map(k => () => rcBy(nm.get(rcName(k))))];
  for (const j of jobs) { try { await j(); } catch { return; } await napJ(1500); }
}

/* ---------- המסכים ---------- */
const rcUrl = c => RC?.cv[c.id]?.u || wlUrl(c), rcCov = c => c.own ? cover(c.b) : cover(c, rcUrl(c)), rcAct = c => c.own ? `data-act="book" data-id="${c.own}"` : `data-act="rcbook" data-v="${esc(c.id)}"`, rcAt = c => c.own ? '' : ` data-rid="${esc(c.id)}"${rcUrl(c) ? '' : ` data-rcv="${esc(c.id)}"`}`;
const rcMeta = c => [c.pages && nf(c.pages) + ' עמודים', c.en && 'באנגלית', c.own && 'ברשימה שלך'].filter(Boolean).join(' · ');
const rcThumb = (c, s) => `<button ${rcAct(c)}${rcAt(c)} aria-label="${esc(c.title)}, ${esc(c.author)}">${rcCov(c)}<span class="sub">${s}</span></button>`;
// במסך הבית: המשך טבעי ושינוי כיוון בשורה אחת
const rcHome = () => `<section id="rchm">${rcHomeIn()}</section>`, rcRepaint = () => { const e = $('#rchm'); if (e) e.innerHTML = rcHomeIn(); };
function rcHomeIn() {
  const r = rcGet(), l = [...r.go, ...r.near, ...r.far]; if (rcState().cold || !l.length) return `<div class="row between nxt"><h2>מה הלאה</h2></div><button class="card rch" data-act="recs"><span><b>לא יודעים מה לקרוא?</b><span class="sub">בוחרים שלושה נושאים ומקבלים המלצות</span></span>${ic('chev')}</button>`; setTimeout(() => rcCovers($('.rcs')), 300);
  return `<div class="row between nxt"><h2>מה הלאה</h2><button class="lnk" data-act="recs">למה דווקא אלה?</button></div><div class="strip rcs">${l.map(({ c, k }, i) => `${i && k !== 'go' && l[i - 1].k === 'go' ? '<i class="rcd"></i>' : ''}${rcThumb(c, `<b>${{ go: 'המשך', near: 'שינוי כיוון', far: 'הפתעה' }[k]}</b>${esc(mainTitle(c.title))}`)}`).join('')}</div>`;
}
const rcCard = ({ c, why, k }) => `<article class="card rcc ${k}"${rcAt(c)}><button class="rcm" ${rcAct(c)}>${rcCov(c)}<span class="rct"><b class="bt"><bdi>${esc(mainTitle(c.title))}</bdi></b><span>${esc(c.author)}</span><span class="sub">${rcMeta(c)}</span></span></button>${why.length ? `<ul>${why.map(w => `<li>${esc(w)}</li>`).join('')}</ul>` : ''}
  <div class="row">${c.own ? `<button class="btn p g" data-act="startread" data-id="${c.own}">להתחיל לקרוא</button>` : `<button class="btn p g" data-act="rcadd" data-v="${esc(c.id)}">${ic('plus')}לרשימה</button><button class="btn" data-act="rchad" data-v="${esc(c.id)}">קראתי</button><button class="btn" data-act="rcno" data-v="${esc(c.id)}">לא בשבילי</button>`}</div></article>`;
function rcHabit(x) {
  const { s, hab } = x, l = s.last[0], t = l?.t_.find(k => k[0] === 'T'), out = []; if (x.seq.length < 8) return '';
  if (hab.avg) out.push(hab.avg < 1.35 ? 'בדרך כלל הנושא מתחלף בכל ספר.' : `בדרך כלל הקריאה נשארת בנושא ${hab.avg < 1.8 ? 'ספר או שניים' : `בערך ${nf(Math.round(hab.avg))} ספרים`}.`);
  if (t && s.tr[t]) { const n = Object.entries(s.tr[t]).filter(([k, v]) => k[0] === 'T' && k !== t && v > 1).sort((a, b) => b[1] - a[1])[0]; if (n) out.push(`אחרי ${rcName(t)} המשכת הכי הרבה ל${rcName(n[0])}.`); } return out.join(' ');
}
const rcChips = act => { const on = S.set.rcSeed || [], l = ['ספרות ישראלית', 'ספרות מתורגמת', 'מתח ובלש', 'מדע בדיוני ופנטזיה', 'קלאסיקה', 'שירה ומחזות', 'תולדות האנושות', 'פסיכולוגיה והמוח', 'התפתחות אישית', 'קפיטליזם וכלכלה', 'חלל ופיזיקה', 'אבולוציה וטבע', 'פילוסופיה', 'מנהיגים וכוח', 'נשים ופמיניזם', 'יהדות ותנ״ך', 'הציונות וראשית המדינה', 'שואה ונאציזם', 'מלחמת העולם השנייה', 'העולם העתיק', 'אמנות', 'מוזיקה', 'ספורט', 'הרים, ים והרפתקאות']; return `<div class="chips wrap rcse">${l.map(t => `<button data-act="${act}" data-v="${esc(t)}" aria-pressed="${on.includes(t)}">${esc(t)}</button>`).join('')}</div>`; }, rcSeedUi = () => `<p>מה מעניין אותך? אפשר לבחור עד שלושה. ככל שיתווספו ספרים שקראת, ההמלצות יתבססו עליהם.</p>${rcChips('rcseed')}<button class="btn" style="width:100%;margin-top:14px" data-act="wlwall">לסמן ספרים שכבר קראתי</button>`;
function recSheet() {
  if (!RC) return loadRC().then(recSheet); const x = rcState(), r = rcGet(), none = !x.seq.length && !S.books.some(b => b.status === 'reading'), pickd = S.set.rcSeed?.length, last = x.s.last.find(b => b.title), lb = last && book(last.id), later = S.books.filter(b => b.status === 'later').length, hb = rcHabit(x);
  sheet('מה הלאה', `${none ? rcSeedUi() : ''}${lb ? `<div class="rcl"><span class="mc0">${cover(lb)}</span><span><span class="sub">${lb.status === 'reading' ? 'הספר שבקריאה' : 'הספר האחרון'}</span><b>${esc(mainTitle(lb.title))}</b></span></div>${hb ? `<p class="sub">${esc(hb)}</p>` : ''}` : ''}
   ${none && !pickd && !later ? '' : `${r.go.length ? `<h2>המשך טבעי</h2>${r.go.map(rcCard).join('')}` : ''}${r.near.length || r.far.length ? `<h2>שינוי כיוון</h2>${r.near.map(o => `<p class="rck">תחום שאהבת ועזבת</p>${rcCard(o)}`).join('')}${r.far.map(o => `<p class="rck">הפתעה: משהו שכמעט לא נגעת בו</p>${rcCard(o)}`).join('')}` : ''}
   <button class="btn" style="width:100%;margin-top:18px" data-act="rcmore">הצעות אחרות</button>${later ? `<button class="btn" style="width:100%;margin-top:10px" data-act="pklist">לבחור רק מהרשימה שלי (${nf(later)})</button>` : ''}
   ${!none && x.seq.length < 8 ? `<details class="gd"><summary>נושאים שמעניינים אותי</summary>${rcSeedUi()}</details>` : ''}${rcNo().size || Object.keys(rcWy().low).length ? `<button class="btn" style="width:100%;margin-top:10px" data-act="rcundo">לאפס את מה שדחיתי (${nf(rcNo().size)})</button>${Object.keys(rcWy().low).length || rcLim() ? `<p class="sub" style="margin-top:8px">${[Object.keys(rcWy().low).length && 'פחות: ' + Object.keys(rcWy().low).map(rcName).join(', '), rcLim() && `עדיפות לספרים של פחות מ-${nf(rcLim())} עמודים`].filter(Boolean).map(esc).join('. ')}.</p>` : ''}` : ''}<p class="sub" style="margin-top:18px">ההמלצות מחושבות בטלפון, לפי ${x.seq.length > 1 ? `${nf(x.seq.length)} הספרים שקראת והסדר ביניהם` : x.seq.length ? 'הספר שקראת' : 'הנושאים שבחרת'}. "באנגלית": לא נמצא תרגום בקטלוג של הספרייה הלאומית.</p>`}`, { full: true, key: 'recs', again: recSheet });
  rcCovers($('#sheet'));
}
// דף של ספר שעוד לא על המדף
function recBook(id) {
  const c = rcReg.get(id) || rcYes().find(x => x.id === id); if (!c) return; rcReg.set(id, c); const x = rcState(), all = Object.values(x.res || {}).flat().find(o => o.c.id === id), why = all?.why || rcWhy(x, c, 'go'), a = RC?.ab[id];
  sheet('ספר מומלץ', `<div class="bkh" style="--c:${spineOf({ id, title: c.title, pages: c.pages }).c}"><span class="bkc"${rcAt(c)}>${rcCov(c)}</span><h1><bdi>${esc(c.title)}</bdi></h1><p>${lnByline(c)}</p><p class="sub">${rcMeta(c)}</p>${lnChipsOf(c)}</div>
   <div class="row wrap" style="margin:18px 0 20px"><button class="btn p g" data-act="rcadd" data-v="${esc(id)}">${ic('plus')}לרשימה</button><button class="btn" data-act="rcstart" data-v="${esc(id)}">להתחיל לקרוא</button></div>
   ${why.length ? `<div class="card brief">${why.map(w => `<p>${esc(w)}</p>`).join('')}</div>` : ''}<section id="rcab">${rcAbout(c, a)}</section>
   <div class="row" style="margin-top:20px"><button class="btn g" data-act="rchad" data-v="${esc(id)}">כבר קראתי</button><button class="btn g" data-act="rcno" data-v="${esc(id)}">לא בשבילי</button></div>`, { full: true, key: 'rc:' + id, again: () => recBook(id) });
  rcCovers($('#sheet')); if (!a || Date.now() - a.at > 90 * 864e5) rcAbLoad(c).catch(e => console.warn('rc', e));
}
const lnChipsOf = c => { const l = [...(c.genre && c.genre !== 'אחר' ? [['genre', c.genre]] : []), ...(c.tp || []).slice(0, 4).map(t => ['topic', t])]; return l.length ? `<div class="chips wrap lnc lnb">${l.map(([k, v]) => `<button ${lnAct(k, v)}>${esc(v)}</button>`).join('')}</div>` : ''; };
const rcAbout = (c, a) => `${a?.r ? `<p class="rcr"><b>★ ${a.r.toFixed(1)}</b> <span class="sub">${count(a.rc, 'דירוג אחד', 'דירוגים')}${a.n ? `, ${nf(a.n)} קוראים` : ''} ב-Open Library</span></p>` : ''}${a?.t ? `<h2>על הספר</h2><p class="rcb">${esc(a.t)}</p><p class="sub">${a.src}</p>` : a ? '' : '<p class="sub">מחפש תקציר ודירוג…</p>'}<div class="row abl"><span class="sub">מה אומרים קוראים</span>${siteLinks(c)}</div>`;
async function rcAbLoad(c) {
  const put = a => { const e = $('#rcab'); if (e && here?.key === 'rc:' + c.id) e.innerHTML = rcAbout(c, a); }; if (DEMO || !navigator.onLine) return put({}); await loadRC(); if (!W) await loadW();
  const a = { at: Date.now(), t: '', src: '', r: 0, rc: 0, n: 0 }, [p, q] = await Promise.allSettled([c.en ? getJSON(`https://openlibrary.org/search.json?title=${encodeURIComponent(mainTitle(c.title))}&author=${encodeURIComponent(c.author)}&limit=1&fields=ratings_average,ratings_count,readinglog_count`).then(d => { const o = d.docs?.[0] || {}; return { r: o.ratings_average || 0, rc: o.ratings_count || 0, n: o.readinglog_count || 0 }; }) : worldBook(c), c.en ? null : getJSON(ABOUT() + '?b=' + encodeURIComponent([c.title, c.author].map(x => x.replace(/[|\n]/g, ' ')).join('|')), 40000)]);
  if (p.status === 'fulfilled' && p.value) { const w = p.value; if (w.rc >= 3) Object.assign(a, { r: w.r, rc: w.rc, n: w.n }); const t = blurbTidy(w.w); if (t.length >= 60) Object.assign(a, { t, src: 'מוויקיפדיה' }); } if (q.status === 'fulfilled' && q.value) { const t = blurbTidy(q.value.results?.[0]?.note); if (t.length >= 60) Object.assign(a, { t, src: 'מהקטלוג של הספרייה הלאומית' }); }
  if (p.status === 'fulfilled' || q.status === 'fulfilled') { RC.ab[c.id] = a; await saveRC(); } put(a);
}
// בדפים של נושא, ז'אנר וסופר
function rcLinkBox(k, v) { const l = rcKey(k, v, 9); return `<section id="rclk">${l.length ? `<h2>${k === 'author' ? 'עוד ספרים' : 'ספרי מפתח שעוד לא קראת'}</h2><div class="strip rcs">${l.map(c => rcThumb(c, `${k === 'author' ? '' : `<b>${esc(c.author)}</b>`}${esc(mainTitle(c.title))}${c.en ? ' (אנגלית)' : ''}`)).join('')}</div>` : ''}</section><section id="rcnw"></section>`; }
async function rcLinkLoad(k, v) {
  rcCovers($('#rclk')); const key = `ln:${k}:${norm(v) || v}`, ok = () => here?.key === key && $('#rcnw'); if (k !== 'author' && !RCS[v]) return; const have = new Set(rcKey(k, v, 9).map(c => rcB(mainTitle(c.title)))), own = rcOwn(), no = rcNo(), l = (await (k === 'author' ? rcBy(v) : rcFresh(v))).filter(c => (k === 'author' || rcAge(c)) && !own(c) && !no.has(c.id) && !have.has(rcB(mainTitle(c.title)))).slice(0, 10); if (!l.length || !ok()) return; l.forEach(c => rcReg.set(c.id, c));
  $('#rcnw').innerHTML = `<h2>${k === 'author' ? have.size ? 'ועוד בקטלוג' : 'עוד ספרים' : 'יצאו לאחרונה'}</h2><p class="sub">${k === 'author' ? 'מהדורות בעברית, מהקטלוג של הספרייה הלאומית.' : 'ספרים חדשים בתחום, מהקטלוג של הספרייה הלאומית. עוד אין עליהם דירוג.'}</p><div class="strip rcs">${l.map(c => rcThumb(c, `${k === 'author' ? '' : `<b>${esc(c.author)}</b>`}${esc(mainTitle(c.title))}`)).join('')}</div>`; rcCovers($('#rcnw'));
}

/* ---------- פעולות ---------- */
const rcBusy = new Set();
async function rcTake(id, st) {
  const c = rcReg.get(id); if (!c || rcBusy.has(id)) return null; rcBusy.add(id); setTimeout(() => rcBusy.delete(id), 1500);
  const h = dup(c); if (h) { if (st === 'reading' && h.status !== 'reading') await put('books', { ...h, status: 'reading', start: today(), page: 0, touched: new Date().toISOString() }); rcC = null; return book(h.id); } const cv = rcUrl(c), b = newBook({ title: c.title, author: c.author, pages: c.pages || 0, isbn: c.isbn || '', genre: c.genre === 'אחר' ? '' : c.genre || '', genres: c.genres || [], coverUrl: cv, status: st, start: st === 'reading' ? today() : '', touched: new Date().toISOString() });
  await put('books', b); rcC = null; if (cv) saveCoverLater(b.id); else if (!c.en && !DEMO) srcCovers(b).then(async l => { const u = safeUrl(l.find(x => x.cover)?.cover); if (u && book(b.id)) { await put('books', { ...book(b.id), coverUrl: u }); saveCoverLater(b.id); } }).catch(() => {}); return b;
}
const rcBack = () => { rcC = null; if (here?.key?.startsWith('rc:')) { render(); up(); } else if (here?.key === 'recs') recSheet(); else render(); };
const rcSeedSet = async v => { const o = S.set.rcSeed || [], on = o.includes(v); if (!on && o.length > 2) return toast('אפשר לבחור עד שלושה'); await saveSet({ rcSeed: on ? o.filter(x => x !== v) : [...o, v] }); rcC = null; };
// "לא בשבילי": שאלה אחת קצרה, וכל תשובה מלמדת דבר אחר
const pickOne = (title, sub, opts) => new Promise(res => {
  const d = document.createElement('dialog'); d.className = 'pk1'; d.setAttribute('aria-label', title); d.innerHTML = `<h2>${esc(title)}</h2><p class="sub"><bdi>${esc(sub)}</bdi></p>${opts.map(([v, t, s]) => `<button class="pko" data-r="${v}"><b>${esc(t)}</b><span class="sub">${esc(s)}</span></button>`).join('')}<button class="btn" data-r="">ביטול</button>`;
  d.addEventListener('click', e => { const b = e.target.closest('[data-r]'); if (b || e.target === d) d.close(b ? b.dataset.r : ''); }); d.addEventListener('close', () => { d.remove(); res(d.returnValue || ''); }); document.body.append(d); d.showModal();
});
async function rcAsk(id) {
  const c = rcReg.get(id); if (!c) return; const h = rcHead(c), nm = rcName(h), w = rcWy();
  const r = await pickOne('למה לא?', mainTitle(c.title), [['had', 'כבר קראתי', 'הספר יעבור למדף'], ['wait', 'לא עכשיו', 'יוכל לחזור בעוד שלושה חודשים'], ...(nm && nm !== 'אחר' ? [['low', `פחות מעניין אותי: ${nm}`, 'יוצעו פחות ספרים כאלה']] : []), ...(c.pages >= 300 ? [['long', `ארוך מדי, ${nf(c.pages)} עמודים`, 'יוצעו ספרים קצרים יותר']] : []), ['no', 'פשוט לא הספר הזה', 'לא יוצע שוב']]);
  if (!r) return; if (r === 'had') return recActions.rchad({ v: id });
  if (r === 'wait') await saveSet({ rcWhy: { ...w, wait: { ...w.wait, [id]: addDays(today(), 90) } } });
  else { if (r === 'low') await saveSet({ rcWhy: { ...w, low: { ...w.low, [h]: Math.min(2, (w.low[h] || 0) + 1) } } }); if (r === 'long') await saveSet({ rcWhy: { ...w, long: { ...w.long, [id]: c.pages } } }); await rcHide(id); }
  toast({ wait: 'בסדר, אולי בהמשך', low: `נרשם. פחות ${nm}`, long: 'נרשם. קצרים יותר', no: 'לא יוצע שוב' }[r]); rcBack();
}
const rcHide = id => saveSet({ rcNo: [...new Set([...(S.set.rcNo || []), id])].slice(-500) });
const recActions = {
  recs: () => recSheet(), pick: () => recSheet(), pklist: () => { pk = { len: 'all', g: '', seen: [] }; pickSheet(); }, rcbook: d => recBook(d.v), rcmore: () => { Object.values(rcGet()).flat().forEach(o => rcShown.add(o.c.id)); rcSeed++; rcC = null; if (Object.values(rcGet()).flat().length < 4) { rcShown.clear(); rcC = null; } recSheet(); $('#sheet').firstChild.scrollTop = 0; },
  rcadd: async d => { const b = await rcTake(d.v, 'later'); if (!b) return; toast('נוסף לרשימה: ' + mainTitle(b.title)); rcBack(); }, rcstart: async d => { const b = await rcTake(d.v, 'reading'); if (!b) return; cur = b.id; tab = 'home'; closeSheet(); render(); scrollTo(0, 0); toast('קריאה מהנה'); },
  rchad: async d => { const b = await rcTake(d.v, 'done'); if (b) finishSheet(b.id); }, rcundo: async () => { await saveSet({ rcNo: [], rcWhy: {} }); rcC = null; recSheet(); toast('הכול אופס. הספרים שנדחו יכולים להופיע שוב'); }, rcno: d => rcAsk(d.v),
  rcseed: async d => { await rcSeedSet(d.v); recSheet(); }
};
