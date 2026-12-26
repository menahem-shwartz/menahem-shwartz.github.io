/* נתונים, יעדים, הישגים, השוואה לעולם, כרטיסי שיתוף והצעות לציטוטים. */
'use strict';
/* ---------- יעדים ---------- */
const doneMonth = ym => allDone().filter(b => (b.finish || '').startsWith(ym));
const logSum = (pre, k = 'pages') => S.sessions.reduce((a, s) => a + (s.date.startsWith(pre) ? s[k] || 0 : 0), 0);
// היעד של שנה שעברה נשמר בנפרד, כדי ששינוי של היעד השנה לא ישנה את ההיסטוריה
const goalOf = y => y === today().slice(0, 4) ? S.set.goalYear : int(S.set.goalsBy?.[y]);
// לכל חודש יעד משלו: goalsM לספרים, goalsMP לעמודים
const goalM = (ym, k = 'goalsM') => int(S.set[k]?.[ym]);
const mName = ym => MONF[+ym.slice(5, 7) - 1];
function pace(y, n, goal) {
  if (!goal || y !== today().slice(0, 4)) return ''; if (n >= goal) return 'היעד הושג';
  const day = Math.round((new Date(today()) - new Date(y + '-01-01')) / 864e5) + 1, d = n - Math.floor(goal * day / 365);
  return d > 0 ? `${count(d, 'ספר אחד', 'ספרים')} לפני הקצב` : d === 0 ? 'בדיוק בקצב' : `${count(-d, 'ספר אחד', 'ספרים')} להשלמת הקצב`;
}
const ring = (n, g, r = 29, w = 9) => { const c = 2 * Math.PI * r, p = g ? Math.min(1, n / g) : 0; return `<svg class="ring" viewBox="0 0 68 68" aria-hidden="true"><circle cx="34" cy="34" r="${r}" class="tr" style="stroke-width:${w}"/><circle cx="34" cy="34" r="${r}" class="fg" style="stroke-width:${w}" stroke-linecap="round" stroke-dasharray="${p * c} ${c}" transform="rotate(-90 34 34)" ${p ? '' : 'opacity="0"'}/></svg>`; };
function goalCards() {
  const n = daySum(today()), g = S.set.goalDay || 1, st = streak(), ym = today().slice(0, 7), m = doneMonth(ym).length, mg = goalM(ym);
  const card = (r, a, b) => `<button class="gc" data-act="goals" data-v="${ym}">${r}<span><b>${a}</b><span class="sub">${b}</span></span></button>`;
  return `<div class="gcs">${card(ring(n, g), `${nf(n)}/${nf(g)} ${unit()}`, n >= g ? 'היעד היומי הושג' : st > 1 ? `היום · ${nf(st)} ימים ברצף` : 'היעד היומי')}${mg ? card(ring(m, mg), `${nf(m)}/${nf(mg)} ספרים`, m >= mg ? `היעד של ${mName(ym)} הושג` : `ב${mName(ym)}`) : card(ring(0, 0), 'יעד חודשי', `לקבוע יעד ל${mName(ym)}`)}</div>`;
}
let gmCur = '', gmDraft = {};
const addM = (ym, n) => { const d = new Date(+ym.slice(0, 4), +ym.slice(5, 7) - 1 + n, 1); return d.getFullYear() + '-' + p2(d.getMonth() + 1); };
const gmKeep = f => { gmDraft[gmCur] = [int(f.goalMonth.value), int(f.goalMonthP.value)]; };
function gmPick(sel) { const f = sel.form; gmKeep(f); gmCur = sel.value; const [a, b] = gmDraft[gmCur] || [goalM(gmCur), goalM(gmCur, 'goalsMP')]; f.goalMonth.value = a || ''; f.goalMonthP.value = b || ''; $('#gmhint').textContent = gmHint(gmCur); }
const gmHint = ym => { const n = doneMonth(ym).length, now = today().slice(0, 7); return ym > now ? 'החודש הזה עוד לא התחיל.' : `${ym === now ? 'עד עכשיו' : 'בחודש הזה'}: ${count(n, 'ספר אחד', 'ספרים')}, ${nf(logSum(ym))} עמודים ביומן.`; };
function goalsSheet(ym) {
  const now = today().slice(0, 7); gmCur = /^\d{4}-\d\d$/.test(ym || '') ? ym : now; gmDraft = {}; const ms = [...Array(25)].map((_, i) => addM(now, 12 - i)); if (!ms.includes(gmCur)) ms.push(gmCur);
  const s = S.set, num = 'type="number" inputmode="numeric" min="0"', done = allDone().filter(b => b.finish), yrs = [...new Set(done.map(yearOf))], avg = yrs.length ? done.length / yrs.length : 0;
  const can = 'Notification' in window && 'serviceWorker' in navigator && !NA, on = s.notify && can && Notification.permission === 'granted';
  sheet('היעדים שלי', `<form data-form="goals"><h3>יעד חודשי</h3><p class="sub">לכל חודש יעד משלו. שינוי של חודש אחד לא משנה את האחרים.</p><label class="l">חודש<select class="f" id="gmsel">${ms.map(m => `<option value="${m}" ${m === gmCur ? 'selected' : ''}>${mName(m)} ${m.slice(0, 4)}${goalM(m) ? ` (יעד: ${nf(goalM(m))})` : ''}</option>`).join('')}</select></label><div class="two">${fld('goalMonth', 'ספרים', goalM(gmCur) || '', num + ' placeholder="בלי יעד"')}${fld('goalMonthP', 'עמודים ביומן', goalM(gmCur, 'goalsMP') || '', num + ' placeholder="בלי יעד"')}</div><p class="sub" id="gmhint" style="margin-top:8px" aria-live="polite">${gmHint(gmCur)}</p>
   <h3>יעד שנתי</h3>${fld('goalYear', `ספרים ב-${today().slice(0, 4)}`, s.goalYear, 'type="number" inputmode="numeric" min="1" required')}
   ${avg ? `<p class="sub" style="margin-top:8px">הממוצע שלך: ${avg.toFixed(0)} ספרים בשנה, ${(avg / 12).toFixed(1)} בחודש.</p>` : ''}
   <h3>קצב קריאה</h3><div class="two">${fld('goalDay', 'ביום', s.goalDay, 'type="number" inputmode="numeric" min="1" required')}<label class="l">נמדד ב<select class="f" name="goalType"><option value="pages">עמודים</option><option value="minutes" ${s.goalType === 'minutes' ? 'selected' : ''}>דקות</option></select></label></div>
   <button class="btn p" style="width:100%;margin-top:18px">שמירה</button></form>
   <h3 style="margin-top:26px">התראות</h3><p class="sub" style="margin:4px 0 10px">${on ? 'פעילות. תקבל תזכורת כשהיעד היומי, הרצף או היעד החודשי בסכנה.' : 'כשתגיע ליעד או להישג, האפליקציה תחגוג איתך ברגע שזה קורה. אפשר לקבל גם תזכורות כשהיא סגורה.'}</p>
   ${DEMO ? '' : NA ? '<p class="note">תזכורות כשהאפליקציה סגורה עוד לא נתמכות בגרסת האנדרואיד המותקנת.</p>' : `<button class="btn" style="width:100%" data-act="notify">${on ? 'כיבוי התזכורות' : 'הפעלת תזכורות'}</button>`}`);
}
async function toggleNotify() {
  if (S.set.notify && window.Notification?.permission === 'granted') { await saveSet({ notify: 0 }); try { (await navigator.serviceWorker.ready).periodicSync?.unregister('goals'); } catch { /* לא נרשם */ } goalsSheet(); return toast('התזכורות כובו'); }
  const reg = 'serviceWorker' in navigator && await Promise.race([navigator.serviceWorker.ready, new Promise(r => setTimeout(r, 3000))]);
  if (!reg?.periodicSync || !installed()) return toast(installed() ? 'הדפדפן הזה לא תומך בתזכורות ברקע' : 'תזכורות ברקע עובדות רק אחרי שמתקינים את האפליקציה מ-Chrome');
  if (await Notification.requestPermission() !== 'granted') return toast('אין הרשאה להתראות. אפשר לאשר אותה בהגדרות הטלפון');
  try { await reg.periodicSync.register('goals', { minInterval: 20 * 36e5 }); } catch { return toast('הטלפון לא אישר תזכורות ברקע. אפשר לנסות שוב אחרי כמה ימי שימוש'); }
  await saveSet({ notify: 1 }); await saveAlerts(); goalsSheet(); toast('התזכורות פעילות');
}
// תמונת מצב קטנה, שממנה ה-service worker מחליט אם יש על מה להזכיר
const saveAlerts = () => { const t = today(), ym = t.slice(0, 7), last = S.sessions.reduce((a, s) => s.date > a ? s.date : a, ''); return tx('kv', 'readwrite', x => { x.objectStore('kv').put({ on: !!S.set.notify, day: t, n: daySum(t), g: S.set.goalDay, unit: unit(), streak: streak(), last, ym, m: doneMonth(ym).length, mg: goalM(ym), month: mName(ym) }, 'alerts'); }); };

/* ---------- דרגות והישגים ---------- */
const LEVELS = [[0, 'בראשית הדרך'], [1000, 'קורא'], [5000, 'קורא קבוע'], [15000, 'קורא מסור'], [30000, 'אוהב ספר'], [60000, 'בן בית בספרייה'], [100000, 'ביבליופיל'], [150000, 'איש ספר'], [250000, 'אוצר הספרייה'], [400000, 'שומר הספרייה']];
const donePages = () => allDone().reduce((a, b) => a + (b.pages || 0), 0);
function level(p = donePages()) { let i = 0; while (i + 1 < LEVELS.length && p >= LEVELS[i + 1][0]) i++; const next = LEVELS[i + 1]; return { i, name: LEVELS[i][1], p, next, part: next ? (p - LEVELS[i][0]) / (next[0] - LEVELS[i][0]) : 1 }; }
const topOf = (l, f) => { const o = {}; for (const x of l) { const k = f(x); if (k) o[k] = (o[k] || 0) + 1; } return Object.entries(o).sort((a, b) => b[1] - a[1])[0] || ['', 0]; };
const runs = () => { const days = [...new Set(S.sessions.filter(s => s.pages || s.minutes).map(s => s.date))].sort(); let run = 0, best = 0, prev = ''; for (const d of days) { run = prev && addDays(prev, 1) === d ? run + 1 : 1; best = Math.max(best, run); prev = d; } return best; };
const topDay = () => { const o = {}; S.sessions.forEach(s => { o[s.date] = (o[s.date] || 0) + s.pages; }); return Object.entries(o).sort((a, b) => b[1] - a[1])[0] || ['', 0]; };
// [מזהה, שם, יחידה, מדרגות, חישוב]
const BADGES = [
  ['books', 'בונה ספרייה', 'ספרים שסיימת', [1, 10, 50, 100, 250, 500, 1000], d => d.length],
  ['pages', 'אלפי עמודים', 'עמודים שקראת', [1000, 10000, 50000, 100000, 250000], d => d.reduce((a, b) => a + (b.pages || 0), 0)],
  ['year', 'שנת קריאה', 'ספרים בשנה אחת', [12, 24, 52, 100], d => topOf(d, yearOf)[1]],
  ['month', 'חודש פורה', 'ספרים בחודש אחד', [3, 5, 10], d => topOf(d, b => (b.finish || '').slice(0, 7))[1]],
  ['streak', 'התמדה', 'ימי קריאה ברצף', [3, 7, 30, 100, 365], () => runs()],
  ['day', 'יום של קריאה', 'עמודים ביום אחד', [50, 100, 200, 400], () => topDay()[1]],
  ['long', 'רחב יריעה', 'עמודים בספר הכי ארוך', [500, 800, 1200], d => d.reduce((a, b) => Math.max(a, b.pages || 0), 0)],
  ['genres', 'אופקים רחבים', "ז'אנרים שונים", [5, 10, 15, 20], d => new Set(d.flatMap(genresOf)).size],
  ['author', 'נאמן לסופר', 'ספרים של סופר אחד', [3, 5, 10, 20], d => topOf(d, b => norm(b.author))[1]],
  ['again', 'קריאה חוזרת', 'קריאות חוזרות', [1, 5, 10], d => d.filter(b => b.nth > 1).length],
  ['quotes', 'אוסף הציטוטים', 'ציטוטים ששמרת', [1, 10, 50], () => S.quotes.length],
  ['goals', 'עומד ביעדים', 'יעדים ואתגרים שהושגו', [1, 6, 12, 24], () => (S.set.wins?.goals || []).length]
];
const badgeState = () => { const d = allDone(); return BADGES.map(([id, name, what, tiers, f]) => { const v = f(d), t = tiers.filter(x => v >= x).length; return { id, name, what, tiers, v, t, next: tiers[t] || 0, top: t === tiers.length }; }); };
const short = n => typeof n === 'string' ? n : n >= 1000 ? nf(Math.floor(n / 1000)) + 'K' : nf(n);
// "ספר אחד" ולא "1 ספרים"
const ONE = { books: 'ספר ראשון שסיימת', again: 'קריאה חוזרת ראשונה', quotes: 'ציטוט ראשון ששמרת', goals: 'יעד ראשון שהושג' };
const tierName = (b, t) => t === 1 && ONE[b.id] || `${nf(t)} ${b.what}`;
// עיטור: דיסקית כהה במסגרת ארד, כסף, זהב, ובמדרגה העליונה זהב כפול. הנקודות למטה הן המדרגות
const METAL = [null, ['#E0AE86', '#8C5530', '#C98F64'], ['#F1F1F4', '#8B8F9C', '#C9CCD6'], ['#F3DC9C', '#A67A22', '#DDB65C'], ['#F8E7B4', '#A67A22', '#E6C26B']];
const tierOf = b => !b.t ? 0 : b.top ? 4 : Math.min(3, Math.ceil(b.t / (b.tiers.length - 1) * 3));
let medalN = 0;
function medal(b) {
  const k = tierOf(b), txt = short(b.t ? b.tiers[b.t - 1] : b.tiers[0]), id = 'md' + ++medalN, size = txt.length > 3 ? 21 : txt.length > 2 ? 25 : 30, L = b.tiers.length, dot = (i, on, c) => { const a = (90 + (L - 1) * 7 - i * 14) * Math.PI / 180; return `<circle cx="${(50 + Math.cos(a) * 33.500).toFixed(1)}" cy="${(50 + Math.sin(a) * 33.500).toFixed(1)}" r="1.900" fill="${c}" opacity="${on ? 1 : .28}"/>`; };
  if (!k) return `<svg class="medal" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="46" fill="none" stroke="var(--line)" stroke-width="2"/><circle cx="50" cy="50" r="40" fill="none" stroke="var(--line)" stroke-width="1"/><text x="50" y="${50 + size * .34}" text-anchor="middle" font-size="${size}" fill="var(--sub)" opacity=".75">${txt}</text></svg>`;
  const [a, z, m] = METAL[k];
  return `<svg class="medal" viewBox="0 0 100 100" aria-hidden="true"><defs><linearGradient id="${id}" x1=".15" y1="0" x2=".85" y2="1"><stop offset="0" stop-color="${a}"/><stop offset=".5" stop-color="${z}"/><stop offset=".72" stop-color="${m}"/><stop offset="1" stop-color="${z}"/></linearGradient></defs><circle cx="50" cy="50" r="48" fill="url(#${id})"/><circle cx="50" cy="50" r="42.500" fill="#1E1244"/><circle cx="50" cy="50" r="39.500" fill="none" stroke="url(#${id})" stroke-width="${k === 4 ? 2 : .9}"/><text x="50" y="${47 + size * .34}" text-anchor="middle" font-size="${size}" fill="${m}">${txt}</text>${L > 1 ? b.tiers.map((_, i) => dot(i, i < b.t, m)).join('') : ''}</svg>`;
}
// מתי הושגה כל מדרגה, בהישגים שאפשר לחשב להם תאריך מהספרים
function tierDate(b, t) {
  const l = allDone().filter(x => x.finish).sort((p, q) => p.finish.localeCompare(q.finish)); if (l.length !== allDone().length) return '';
  if (b.id === 'books') return l[t - 1]?.finish || ''; if (b.id === 'long') return l.find(x => x.pages >= t)?.finish || '';
  if (b.id === 'pages') { let n = 0; for (const x of l) if ((n += x.pages || 0) >= t) return x.finish; }
  if (b.id === 'genres') { const g = new Set(); for (const x of l) { genresOf(x).forEach(y => g.add(y)); if (g.size >= t) return x.finish; } } return '';
}
function badgeGrid() {
  const l = badgeState(), got = l.reduce((a, b) => a + b.t, 0), all = l.reduce((a, b) => a + b.tiers.length, 0), won = l.filter(b => b.t).sort((p, q) => tierOf(q) - tierOf(p)), lock = l.filter(b => !b.t);
  const near = l.filter(b => !b.top && b.v).sort((p, q) => q.v / q.next - p.v / p.next).slice(0, 2), cell = b => `<button data-act="badge" data-v="${b.id}" class="${b.t ? '' : 'lock'}">${medal(b)}<b>${b.name}</b><span class="sub">${b.top ? 'הושלם' : b.t ? `הבא: ${nf(b.next)}` : `${nf(b.v)} מתוך ${nf(b.next)}`}</span></button>`;
  return `${near.length ? `<h2>הכי קרוב אליך</h2>${near.map(b => `<button class="nx" data-act="badge" data-v="${b.id}">${medal({ ...b, t: b.t + 1, top: b.t + 1 === b.tiers.length })}<span><b>${b.name}</b><span class="bar" style="display:block"><i style="width:${b.v / b.next * 100}%"></i></span><span class="sub num">עוד ${nf(b.next - b.v)} ל-${nf(b.next)} ${b.what}</span></span></button>`).join('')}` : ''}
   <div class="row between" style="margin-top:28px"><h2 style="margin:0">העיטורים שלי</h2><span class="sub num">${got} מתוך ${all}</span></div>${won.length ? `<div class="bgs">${won.map(cell).join('')}</div>` : '<p class="sub" style="margin-top:10px">העיטור הראשון מחכה לספר הראשון שתסיים.</p>'}${lock.length ? `<h3 style="margin-top:22px">עוד לא הושגו</h3><div class="bgs">${lock.map(cell).join('')}</div>` : ''}`;
}
function badgeSheet(id) {
  const b = badgeState().find(x => x.id === id);
  sheet(b.name, `<div class="win">${medal(b)}<p><b class="num">${nf(b.v)}</b> ${b.what}</p></div><div class="card list">${b.tiers.map(t => { const d = b.v >= t ? tierDate(b, t) : ''; return `<div class="row between" style="min-height:48px;border-bottom:1px solid var(--line)"><span class="num">${tierName(b, t)}</span><span class="sub num">${b.v >= t ? d ? fmt(d) : 'הושג' : 'עוד ' + nf(t - b.v)}</span></div>`; }).join('')}</div>`);
}
function levelCard() {
  const l = level();
  return `<div class="lv"><div class="row between"><span>דרגה ${l.i + 1}</span><span class="num">${nf(l.p)} עמודים</span></div><b>${l.name}</b><div class="bar"><i style="width:${l.part * 100}%"></i></div><span>${l.next ? `עוד ${nf(l.next[0] - l.p)} עמודים לדרגת "${l.next[1]}"` : 'הגעת לדרגה הגבוהה ביותר'}</span></div>`;
}
/* חגיגה: מה חדש מאז הפעם האחרונה. בפעם הראשונה, ואחרי ייבוא גדול, רק רושמים בשקט */
let winT = 0;
const winSoon = () => { clearTimeout(winT); winT = setTimeout(() => checkWins().catch(console.error), 500); };
async function checkWins() {
  if (!db || !$('#sheet').hidden || $('dialog[open]') || J && !J.done) return; if (S.set.notify) saveAlerts();
  const d = allDone(), w = S.set.wins, bs = badgeState(), lv = level().i, t = today(), ym = t.slice(0, 7), y = t.slice(0, 4), hit = [];
  const goals = [[S.set.goalYear, d.filter(b => yearOf(b) === y).length, y, `היעד של ${y} הושג`, `${nf(S.set.goalYear)} ספרים בשנה`, y], [goalM(ym), d.filter(b => (b.finish || '').startsWith(ym)).length, ym, `היעד של ${mName(ym)} הושג`, count(goalM(ym), 'ספר אחד בחודש', 'ספרים בחודש'), ym], [goalM(ym, 'goalsMP'), logSum(ym), ym + 'p', `יעד העמודים של ${mName(ym)} הושג`, `${nf(goalM(ym, 'goalsMP'))} עמודים בחודש`, ym], ...(S.set.chal || []).filter(c => t >= c.from).map(c => [c.n, chalN(c), 'c' + c.id, 'האתגר הושלם', chalName(c), ''])].filter(g => g[0] > 0 && g[1] >= g[0]);
  const next = { n: d.length, level: Math.max(lv, w?.level || 0), badges: { ...(w?.badges || {}) }, goals: [...(w?.goals || [])], day: w?.day || '' };
  for (const g of goals) if (!next.goals.includes(g[2])) { next.goals.push(g[2]); hit.push({ t: g[3], s: g[4], share: g[5], goal: 1 }); }
  for (const b of bs) if (b.id !== 'goals' && b.t > (next.badges[b.id] || 0)) { next.badges[b.id] = b.t; hit.push({ t: b.name, s: tierName(b, b.tiers[b.t - 1]), b }); }
  if (lv > (w?.level || 0)) hit.push({ t: `דרגה חדשה: ${LEVELS[lv][1]}`, s: `${nf(LEVELS[lv][0])} עמודים`, lv: 1 });
  const dayHit = daySum(t) >= S.set.goalDay && next.day !== t; if (dayHit) next.day = t;
  if (w && JSON.stringify(w) === JSON.stringify(next)) return; await saveSet({ wins: next });
  if (!w || d.length - w.n > 5) return; if (hit.length) return celebrate(hit); if (dayHit) toast('היעד היומי הושג');
}
function celebrate(l) {
  $('#toast').classList.remove('on'); const a = l[0], share = l.find(x => x.share)?.share;
  sheet(a.goal ? a.share ? 'יעד הושג' : 'אתגר הושלם' : a.lv ? 'דרגה חדשה' : 'עיטור חדש', `<div class="win"><div class="hl" aria-hidden="true"></div>${medal(a.b || { t: 1, top: true, tiers: [a.goal ? '✓' : level().i + 1] })}</div>${l.map(x => `<p style="text-align:center;margin-bottom:12px"><b class="bt">${esc(x.t)}</b><span class="sub">${esc(x.s)}</span></p>`).join('')}${share ? `<button class="btn p" style="width:100%" data-act="sharecard" data-v="${share}">${ic('share')}שיתוף</button>` : ''}<button class="btn" style="width:100%;margin-top:10px" data-act="allbadges">לכל ההישגים</button>`); buzz(30);
}

/* ---------- עוגה ---------- */
// parts: [תווית, ערך, צבע, פעולה]. לחיצה על פרוסה מציגה אותה במרכז
function donut(parts, mid, name) {
  const tot = parts.reduce((a, p) => a + p[1], 0) || 1, R = 42, c = 2 * Math.PI * R, gap = parts.length > 1 ? 1.6 : 0; let at = 0;
  const arcs = parts.map(([l, n, col]) => { const len = n / tot * c, s = `<circle cx="60" cy="60" r="${R}" stroke="${col}" stroke-dasharray="${Math.max(.6, len - gap)} ${c}" stroke-dashoffset="${-at}" data-act="slice" data-l="${esc(l)}" data-n="${Math.round(n / tot * 100)}%"><title>${esc(l)}: ${nf(n)}</title></circle>`; at += len; return s; }).join('');
  return `<div class="donut"><div class="dn"><svg viewBox="0 0 120 120" role="img" aria-label="${esc(name + ': ' + parts.map(p => p[0] + ' ' + Math.round(p[1] / tot * 100) + '%').join(', '))}"><g transform="rotate(-90 60 60)">${arcs}</g></svg><div class="mid"><b class="num">${mid[0]}</b><span>${mid[1]}</span></div></div>
   <div class="lg">${parts.map(([l, n, col, act]) => `<${act ? `button ${act}` : 'div'} class="lgi"><i style="background:${col}"></i><span>${esc(l)}</span><b class="num">${Math.round(n / tot * 100)}%</b></${act ? 'button' : 'div'}>`).join('')}</div></div>`;
}
const CAT = i => `var(--c${i})`;
// חמשת המובילים בתקופה שמוצגת. ז'אנר שמוביל גם בכל השנים שומר תמיד על הצבע שלו
const genreTop = (of, list) => { const cnt = l => { const m = {}; l.forEach(b => of(b).forEach(g => { m[g] = (m[g] || 0) + 1; })); return Object.entries(m).sort((a, b) => b[1] - a[1]).map(x => x[0]); }, home = cnt(allDone()).slice(0, 5), top = cnt(list).slice(0, 5), out = Array(5).fill('');
  top.forEach(g => { const i = home.indexOf(g); if (i >= 0) out[i] = g; }); top.forEach(g => { if (!out.includes(g)) out[out.indexOf('')] = g; }); return out; };

/* ---------- מסך הנתונים ---------- */
const MON = ['ינו', 'פבר', 'מרץ', 'אפר', 'מאי', 'יוני', 'יולי', 'אוג', 'ספט', 'אוק', 'נוב', 'דצמ'];
const barsHtml = (r, line = 0, act = '') => { const m = Math.max(1, line, ...r.map(x => Math.max(x[1], x[3] || 0))); return `<div class="bars${act ? ' tap' : ''}" ${act ? 'role="group"' : 'role="img"'} aria-label="${esc(r.map(x => x[0] + ': ' + x[1]).join(', '))}">${line ? `<em style="bottom:calc(17px + ${line / m * .78} * (100% - 17px))"><span>יעד ${nf(line)}</span></em>` : ''}${r.map(([l, v, k, g]) => { const t = act && k ? 'button' : 'div'; return `<${t} class="b${v ? '' : ' z'}" ${act && k ? `data-act="${act}" data-v="${k}" aria-label="${esc(l)}: ${nf(v)}${g ? `, יעד ${nf(g)}` : ''}"` : ''}>${g ? `<s style="bottom:calc(17px + ${g / m * .78} * (100% - 17px))"></s>` : ''}<span class="num">${v ? nf(v) : ''}</span><i style="height:calc(${v / m * .78} * (100% - 17px))"></i><u>${l}</u></${t}>`; }).join('')}</div>`; };
const STABS = [['act', 'סקירה'], ['genres', "ז'אנרים"], ['recs', 'הישגים'], ['world', 'מול העולם']];
let stTab = 'act';
const statYears = () => [...new Set([today().slice(0, 4), ...allDone().map(yearOf), ...S.sessions.map(s => s.date.slice(0, 4))].filter(y => /^\d{4}$/.test(y)))].sort();
const statYear = () => { const l = statYears(), Y = today().slice(0, 4); if (year === 'all' || year && l.includes(year)) return year; return doneIn(Y).length || S.sessions.some(s => s.date.startsWith(Y)) ? Y : allDone().map(yearOf).filter(Boolean).sort().at(-1) || Y; };
function stepper(y, all = true) {
  const l = statYears(), i = l.indexOf(y), b = (v, a, s) => `<button class="icon" data-act="styear" data-v="${v || ''}" aria-label="${a}" ${v ? '' : 'disabled'}>${s}</button>`;
  return `<div class="stp">${b(y === 'all' ? '' : l[i - 1], 'השנה הקודמת', '›')}<select id="ysel" aria-label="בחירת שנה">${all ? `<option value="all" ${y === 'all' ? 'selected' : ''}>כל השנים</option>` : ''}${l.slice().reverse().map(x => `<option ${x === y ? 'selected' : ''}>${x}</option>`).join('')}</select>${b(y === 'all' ? '' : l[i + 1], 'השנה הבאה', '‹')}</div>`;
}
function monthBars(t) {
  const ym = t.slice(0, 7), last = new Date(+t.slice(0, 4), +t.slice(5, 7), 0).getDate(), out = [];
  for (let a = 1; a <= last; a += 7) { const z = Math.min(a + 6, last); let n = 0; for (let d = a; d <= z; d++) n += daySum(ym + '-' + p2(d)); out.push([a === z ? '' + a : a + '-' + z, n]); }
  return out;
}
function stats() {
  const y = statYear(), none = t => `<div class="empty"><p class="sub">${t}</p><button class="btn p" data-act="add">${ic('plus')}הוספת ספר</button></div>`, any = allDone().length;
  return topbar('נתונים') + `<div class="tabs" role="group" aria-label="סוג הנתונים">${STABS.map(([k, l]) => `<button data-act="sttab" data-v="${k}" aria-pressed="${stTab === k}">${l}</button>`).join('')}</div>` + {
    act: () => any || S.sessions.length ? overview(y) : none('כשתתחיל לקרוא, הנתונים יופיעו כאן.'),
    genres: () => any ? stepper(y) + (genreStats(doneIn(y), statYears()) || `<div class="empty"><p class="sub">לא הסתיימו ספרים ב-${y}.</p></div>`) : none("כשתסיים ספר, הז'אנרים יופיעו כאן."),
    recs: () => levelCard() + chalCards() + badgeGrid() + records(allDone(), statYears()) + authors(allDone()),
    world: () => world(y === 'all' ? today().slice(0, 4) : y)
  }[stTab]();
}
function overview(y) {
  const T = today(), Y = T.slice(0, 4), dy = doneIn(y), n = dy.length, all = y === 'all', goal = all ? 0 : goalOf(y), py = String(y - 1), pg = dy.reduce((a, b) => a + (b.pages || 0), 0), rated = dy.filter(b => b.rating), prev = all ? 0 : doneIn(py).filter(b => y !== Y || b.finish.slice(5) <= T.slice(5)).length, dif = n - prev;
  const days = new Set(S.sessions.filter(s => all || s.date.startsWith(y)).map(s => s.date)).size, longest = [...dy].sort((a, b) => b.pages - a.pages)[0], len = [["עד 200 עמ'", b => b.pages <= 200], ['201 עד 400', b => b.pages > 200 && b.pages <= 400], ['מעל 400', b => b.pages > 400]].map(([l, f], i) => [l, dy.filter(b => b.pages && f(b)).length, CAT([3, 1, 2][i])]).filter(x => x[1]);
  const tile = (v, l) => `<div class="card"><b class="num">${v}</b><span class="sub">${l}</span></div>`;
  return stepper(y) + `<div class="yh"><div class="row between"><div><b class="num">${nf(n)}</b><span>${n === 1 ? 'ספר שסיימתי' : 'ספרים שסיימתי'}</span></div>${goal ? `<button class="yr2" data-act="goals" aria-label="${nf(n)} מתוך יעד של ${nf(goal)}">${ring(n, goal, 28, 8)}<span class="num">${Math.round(n / goal * 100)}%</span></button>` : ''}</div>
    ${goal ? `<p>${n >= goal ? `היעד של ${nf(goal)} הושג` : `עוד ${nf(goal - n)} ליעד של ${nf(goal)}`}${pace(y, n, goal) && n < goal ? ` · ${pace(y, n, goal)}` : ''}</p>` : ''}${prev ? `<p>${dif ? `${nf(Math.abs(dif))} ${dif > 0 ? 'יותר' : 'פחות'} מאשר` : 'בדיוק כמו'} ${y === Y ? 'בתאריך הזה ' : ''}ב-${py}</p>` : ''}
    <div class="row wrap" style="margin-top:14px">${n > 1 ? `<button class="btn s" data-act="yearbooks" data-v="${y}">${ic('shelf')}כל ${nf(n)} הספרים</button>` : ''}${n ? `<button class="btn s" data-act="sharecard" data-v="${y}">${ic('share')}${all ? 'שיתוף' : `שיתוף ${y}`}</button>` : ''}${!all && n >= 3 ? `<button class="btn s" data-act="story" data-v="${y}">${ic('play')}סיכום מונפש</button>` : ''}${y === Y ? '<button class="btn s" data-act="goals">יעדים</button>' : ''}</div></div>
   <div class="tiles" style="margin-top:12px">${tile(nf(pg), 'עמודים בספרים שסיימתי')}${tile(n ? nf(Math.round(pg / n)) : '–', 'עמודים בספר בממוצע')}${tile(rated.length ? (rated.reduce((a, b) => a + b.rating, 0) / rated.length).toFixed(1) : '–', 'דירוג ממוצע')}${tile(nf(days), 'ימי קריאה ביומן')}</div>
   ${brief(y, dy)}${all ? '' : `<h2>לפי חודש</h2><div class="card"><p class="sub">לחיצה על חודש פותחת את הסיכום שלו.${MON.some((_, i) => goalM(y + '-' + p2(i + 1))) ? ' הקו הזהוב הוא היעד של אותו חודש.' : ''}</p>${barsHtml(MON.map((m, i) => { const k = y + '-' + p2(i + 1); return [m, dy.filter(b => b.finish.startsWith(k)).length, k <= T.slice(0, 7) ? k : '', goalM(k)]; }), 0, 'month')}</div>`}
   ${statYears().length > 1 && allDone().length ? `<h2>לפי שנה</h2><div class="card">${barsHtml(statYears().slice(-8).map(x => [x, doneIn(x).length, x]), 0, 'styear')}</div>` : ''}
   ${len.length ? `<h2>אורך הספרים</h2><div class="card">${donut(len, [nf(n), 'ספרים'], 'אורך הספרים')}${longest?.pages ? `<p class="sub" style="margin-top:12px">הארוך ביותר: <b>${esc(longest.title)}</b>, ${nf(longest.pages)} עמודים</p>` : ''}</div>` : ''}
   ${n ? `<div class="row between" style="margin-top:28px"><h2 style="margin:0">${all ? 'הספרים האחרונים' : 'הספרים של ' + y}</h2>${n > 1 ? `<button class="btn s" data-act="yearbooks" data-v="${y}">הצגת כל ה-${nf(n)}</button>` : ''}</div><div class="strip">${[...dy].sort((a, b) => (b.finish || '').localeCompare(a.finish || '')).slice(0, 60).map(b => `<button data-act="book" data-id="${b.id}" aria-label="${esc(b.title)}">${cover(b)}</button>`).join('')}</div>` : ''}
   ${y === Y ? activity() : ''}${calendar()}`;
}
// השנה בכמה משפטים, רק כשיש מה לומר
function brief(y, dy) {
  if (dy.length < 4) return ''; const out = [], m = topOf(dy, b => (b.finish || '').slice(0, 7)), g = topOf(dy, b => b.genre), a = topOf(dy, b => b.author), days = b => b.start && b.finish ? Math.round((new Date(b.finish) - new Date(b.start)) / 864e5) + 1 : 0;
  if (m[1] > 1) out.push(`החודש הפורה ביותר: <b>${mName(m[0])}${y === 'all' ? ' ' + m[0].slice(0, 4) : ''}</b>, ${nf(m[1])} ספרים.`);
  if (g[1] > 1) { const was = y === 'all' ? '' : topOf(doneIn(String(y - 1)), b => b.genre)[0]; out.push(`הז'אנר המוביל: <b>${esc(g[0])}</b>, ${Math.round(g[1] / dy.length * 100)}% מהספרים.${was && was !== g[0] ? ` ב-${y - 1} הוביל ${esc(was)}.` : ''}`); }
  if (a[1] > 1) out.push(`הסופר שחזרת אליו: <b>${esc(a[0])}</b>, ${nf(a[1])} ספרים.`);
  const f = dy.filter(b => b.pages >= 100 && days(b) > 1).sort((p, q) => q.pages / days(q) - p.pages / days(p))[0]; if (f) out.push(`נקרא בנשימה אחת: <b>${esc(f.title)}</b>, ${nf(f.pages)} עמודים ב-${nf(days(f))} ימים.`);
  return out.length > 1 ? `<h2>${y === 'all' ? 'במבט כולל' : 'השנה בקצרה'}</h2><div class="card brief">${out.map(t => `<p>${t}</p>`).join('')}</div>` : '';
}
function monthSheet(ym) {
  const l = doneMonth(ym).sort((a, b) => a.finish.localeCompare(b.finish)), pg = l.reduce((a, b) => a + (b.pages || 0), 0), read = logSum(ym), days = new Set(S.sessions.filter(s => s.date.startsWith(ym)).map(s => s.date)).size, g = goalM(ym), gp = goalM(ym, 'goalsMP');
  sheet(mName(ym) + ' ' + ym.slice(0, 4), `<div class="tiles">${[[nf(l.length), g ? `ספרים, מתוך יעד של ${nf(g)}${l.length >= g ? ' ✓' : ''}` : 'ספרים שסיימתי'], [nf(pg), 'עמודים בספרים האלה'], [nf(read), gp ? `עמודים ביומן, מתוך יעד של ${nf(gp)}` : 'עמודים ביומן'], [nf(days), 'ימי קריאה']].map(([v, t]) => `<div class="card"><b class="num">${v}</b><span class="sub">${t}</span></div>`).join('')}</div><button class="btn s" style="margin-top:12px" data-act="goals" data-v="${ym}">${g || gp ? 'שינוי היעד של' : 'קביעת יעד ל'}${g || gp ? ' ' : ''}${mName(ym)}</button>
   ${l.length ? `<div class="picks" style="margin-top:18px">${l.map(b => `<button data-act="book" data-id="${b.id}" aria-label="${esc(b.title)}">${cover(b)}</button>`).join('')}</div>` : '<p class="sub" style="margin-top:16px">לא הסתיימו ספרים בחודש הזה.</p>'}${l.length || read ? `<button class="btn p" style="width:100%;margin-top:18px" data-act="sharecard" data-v="${ym}">${ic('share')}שיתוף החודש</button>` : ''}`, { key: 'month', again: () => monthSheet(ym) });
}
function activity() {
  const t = today(), Y = t.slice(0, 4); if (!S.sessions.length) return ''; let r, cap;
  if (range === 'week') { cap = '7 הימים האחרונים'; r = [...Array(7)].map((_, i) => { const d = addDays(t, i - 6); return ['אבגדהוש'[new Date(d + 'T12:00').getDay()], daySum(d)]; }); }
  else if (range === 'month') { cap = MONF[+t.slice(5, 7) - 1] + ' ' + Y; r = monthBars(t); }
  else { cap = 'שנת ' + Y; r = MON.map((m, i) => [m, S.sessions.reduce((a, s) => a + (s.date.startsWith(Y + '-' + p2(i + 1)) ? metric(s) : 0), 0)]); }
  return `<h2>קצב הקריאה</h2><div class="card"><div class="seg">${[['week', 'שבוע'], ['month', 'חודש'], ['year', 'שנה']].map(([k, l]) => `<button data-act="range" data-v="${k}" aria-pressed="${range === k}">${l}</button>`).join('')}</div>
    <div class="row between"><b id="rsum">${nf(r.reduce((a, x) => a + x[1], 0))} ${unit()}</b><span class="sub">${cap}</span></div>${barsHtml(r, range === 'week' ? S.set.goalDay : 0)}<p class="sub" style="margin-top:10px">רצף קריאה: <b>${count(streak(), 'יום אחד', 'ימים')}</b></p></div>`;
}
function genreStats(dy, years) {
  if (!dy.length) return '';
  const w = b => gby === 'books' ? 1 : b.pages, of = b => gmode === 'main' ? [b.genre].filter(Boolean) : genresOf(b), m = {}; dy.forEach(b => { const g = of(b); for (const x of g.length ? g : [NOG]) m[x] = (m[x] || 0) + w(b); });
  const l = Object.entries(m).filter(x => x[1]).sort((a, b) => b[1] - a[1]), tot = dy.reduce((a, b) => a + w(b), 0) || 1, mx = l[0]?.[1] || 1, ys = years.slice(-6), all = {}, top = genreTop(b => [b.genre].filter(Boolean), dy), pie = {};
  dy.forEach(b => { const i = top.indexOf(b.genre), k = i < 0 ? 'שאר הז׳אנרים' : b.genre; pie[k] = (pie[k] || 0) + w(b); });
  const parts = [...top.map((g, i) => [g, pie[g] || 0, CAT(i + 1), `data-act="genre" data-v="${esc(g)}" data-n="1"`]).sort((p, q) => q[1] - p[1]), ['שאר הז׳אנרים', pie['שאר הז׳אנרים'] || 0, CAT(0)]].filter(x => x[1]);
  allDone().forEach(b => of(b).forEach(g => { const o = all[g] ||= { n: 0 }; o[yearOf(b)] = (o[yearOf(b)] || 0) + 1; o.n++; }));
  const rows = Object.entries(all).filter(x => ys.some(y => x[1][y])).sort((a, b) => ys.reduce((n, y) => n + (b[1][y] || 0) - (a[1][y] || 0), 0)), peak = Math.max(1, ...Object.values(all).flatMap(o => ys.map(y => o[y] || 0)));
  return `<div class="card"><div class="seg">${[['books', 'לפי ספרים'], ['pages', 'לפי עמודים']].map(([k, t]) => `<button data-act="gby" data-v="${k}" aria-pressed="${gby === k}">${t}</button>`).join('')}</div>${donut(parts, gby === 'books' ? [nf(dy.length), 'ספרים'] : [short(tot), 'עמודים'], "ז'אנרים")}</div>
   <h2>כל הז'אנרים</h2><div class="card"><div class="seg">${[['main', "ז'אנר ראשי"], ['all', "כולל נוספים"]].map(([k, t]) => `<button data-act="gmode" data-v="${k}" aria-pressed="${gmode === k}">${t}</button>`).join('')}</div>
   ${gmode === 'main' ? '' : `<p class="sub" style="margin-bottom:6px">ספר נספר בכל ז'אנר שלו, ולכן הסכום יכול לעבור 100%.</p>`}
   ${l.map(([g, n]) => `<button class="gr" data-act="genre" data-v="${esc(g)}"><span class="row between"><span>${esc(g)}</span><span class="sub num">${nf(n)} · ${Math.round(n / tot * 100)}%</span></span><span class="gb"><i style="width:${n / mx * 100}%"></i></span></button>`).join('')}</div>
   ${ys.length > 1 ? `<h2>ז'אנרים לפי שנה</h2><div class="card scroll"><table class="gt"><tr><th>ספרים</th>${ys.map(y => `<th>${y}</th>`).join('')}</tr>${rows.slice(0, 8).map(([g, o]) => `<tr><th>${esc(g)}</th>${ys.map(y => { const v = o[y] || 0; return `<td class="num" style="background:rgba(120,96,200,${v ? (.1 + v / peak * .45).toFixed(2) : 0})">${v || ''}</td>`; }).join('')}</tr>`).join('')}</table>${rows.length > 8 ? `<details class="gd"><summary>עוד ${rows.length - 8} ז'אנרים</summary><table class="gt">${rows.slice(8).map(([g, o]) => `<tr><th>${esc(g)}</th>${ys.map(y => { const v = o[y] || 0; return `<td class="num" style="background:rgba(120,96,200,${v ? (.1 + v / peak * .45).toFixed(2) : 0})">${v || ''}</td>`; }).join('')}</tr>`).join('')}</table></details>` : ''}</div>` : ''}`;
}
function records(done, years) {
  if (done.length < 5) return ''; const by = years.map(y => [y, doneIn(y).length]).sort((a, b) => b[1] - a[1])[0], m = topOf(done, b => (b.finish || '').slice(0, 7)), p = topDay(), rt = done.filter(b => b.rating), cell = (v, l, w) => `<div class="card"><b class="num">${v}</b><span class="sub">${l}${w ? '<br>' + w : ''}</span></div>`;
  return `<h2>השיאים שלי</h2><div class="tiles">${cell(nf(m[1]), 'ספרים בחודש', m[0] && MON[+m[0].slice(5) - 1] + ' ' + m[0].slice(0, 4))}${cell(nf(by[1]), 'ספרים בשנה', by[0])}${cell(nf(p[1]), 'עמודים ביום', fmt(p[0]))}${cell(nf(runs()), 'ימים ברצף', '')}</div>
   ${rt.length ? `<h2>הדירוגים שלי</h2><div class="card">${[5, 4, 3, 2, 1].map(n => { const c = rt.filter(b => Math.floor(b.rating) === n).length; return `<div class="gr"><span class="row between"><span style="color:var(--star)">${'★'.repeat(n)}</span><span class="sub num">${c}</span></span><span class="gb"><i style="width:${c / rt.length * 100}%"></i></span></div>`; }).join('')}</div>` : ''}`;
}

/* ---------- מול העולם ----------
   סקר: YouGov, דצמבר 2025, 2,203 אזרחים בוגרים בארה"ב. ספרים וסופרים: Open Library, בזיהוי דרך ויקינתונים. */
const SURVEY = { url: 'https://yougov.com/en-us/articles/53804-most-americans-didnt-read-many-books-in-2025', avg: 8, median: 2, bins: [[0, 0, 40, 'אף ספר'], [1, 4, 27, '1 עד 4'], [5, 9, 13, '5 עד 9'], [10, 19, 9, '10 עד 19'], [20, 49, 6, '20 עד 49'], [50, 1e9, 4, '50 ומעלה']], genres: [['מתח ובלש', 35], ['היסטוריה', 30], ['ביוגרפיה וזיכרונות', 27], ['מדע בדיוני ופנטזיה', 23]] };
let W = null, wRun = null;
const saveW = () => tx('kv', 'readwrite', t => { t.objectStore('kv').put(W, 'world'); });
const loadW = async () => { W = await tx('kv', 'readonly', t => t.objectStore('kv').get('world')) || { books: {}, authors: {} }; };
const wAuthors = () => { const o = {}; allDone().forEach(b => { if (b.author) o[b.author] = (o[b.author] || 0) + 1; }); return Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, 5); };
const stale = x => !x || Date.now() - x.at > 60 * 864e5; const staleA = x => stale(x) || x.v !== 2;
const wLine = (x, mine) => [x.n ? count(x.n, 'קורא אחד', 'קוראים') : '', x.rc >= 5 ? `★ ${x.r.toFixed(1)}` : '', mine ? `שלי ★ ${mine}` : '', x.langs ? count(x.langs, 'ויקיפדיה בשפה אחת', 'שפות בוויקיפדיה') : ''].filter(Boolean).join(' · ');
function world(y) {
  if (!W) { loadW().then(() => tab === 'stats' && render()); return stepper(y, false); }
  const dy = doneIn(y), n = dy.length, B = SURVEY.bins, at = B.findIndex(b => n >= b[0] && n <= b[1]), top = B.slice(at).reduce((a, b) => a + b[2], 0), src = `<a class="src" href="${SURVEY.url}" target="_blank" rel="noopener">מקור: סקר YouGov, דצמבר 2025, 2,203 מבוגרים בארה"ב</a>`;
  const uniq = [...new Map(dy.map(b => [b.id, b])).values()], got = uniq.filter(b => W.books[b.id]?.n || W.books[b.id]?.langs).map(b => ({ b, x: W.books[b.id] })).sort((p, q) => (q.x.n || 0) - (p.x.n || 0)), miss = uniq.filter(b => stale(W.books[b.id])), rate = got.filter(g => g.x.rc >= 5 && g.b.rating).map(g => ({ ...g, d: g.b.rating - g.x.r })).sort((p, q) => Math.abs(q.d) - Math.abs(p.d))[0], rare = got.filter(g => g.x.n).at(-1), au = wAuthors(), checked = uniq.length - miss.length;
  const row = (g, note) => `<button class="li" data-act="book" data-id="${g.b.id}"><span style="width:40px;flex:none">${cover(g.b)}</span><span style="flex:1;min-width:0">${note ? `<span class="sub">${note}</span><br>` : ''}<b>${esc(g.b.title)}</b><br><span class="sub">${wLine(g.x, g.b.rating)}</span></span></button>`;
  return stepper(y, false) + `<div class="yh"><div><b class="num">${nf(n)}</b><span>${n === 1 ? 'ספר' : 'ספרים'} ב-${y}</span></div><p>${!n ? '40% מהמבוגרים בסקר לא קראו אף ספר בשנה. ספר אחד כבר שם אותך בצד השני.' : `${top < 30 ? 'רק ' : ''}${top}% מהמבוגרים בסקר קראו ${n >= 50 ? '50 ספרים או יותר' : count(B[at][0], 'ספר אחד או יותר', 'ספרים או יותר')} בשנה.`}</p>${n > SURVEY.avg ? `<p>פי ${(n / SURVEY.avg).toFixed(1)} מהממוצע, ${nf(SURVEY.avg)} ספרים. החציון הוא ${nf(SURVEY.median)}.</p>` : `<p>הממוצע הוא ${nf(SURVEY.avg)} ספרים, והחציון ${nf(SURVEY.median)}.</p>`}</div>
   <div class="card" style="margin-top:12px">${B.map((b, i) => `<div class="gr${i === at ? ' me' : ''}"><span class="row between"><span>${b[3]}${i === at ? ' <em>כאן אני</em>' : ''}</span><span class="sub num">${b[2]}%</span></span><span class="gb"><i style="width:${b[2] / 40 * 100}%"></i></span></div>`).join('')}<p class="sub" style="margin-top:8px">אין סקר אמין שמכסה את כל העולם, ולכן ההשוואה היא לסקר ארצי בארה"ב.</p>${src}</div>
   <h2>ז'אנרים</h2><div class="card list">${SURVEY.genres.map(([g, p]) => { const c = dy.filter(b => genresOf(b).includes(g)).length; return `<button class="li between" data-act="genre" data-v="${g}" data-y="${y}" data-m="all"><span><b>${g}</b><br><span class="sub">${p}% מהקוראים בסקר קראו לפחות אחד</span></span><span class="num" style="font-weight:600;flex:none">${c ? 'אצלי ' + nf(c) : 'עוד לא'}</span></button>`; }).join('')}</div>
   <h2>הספרים והסופרים שלי בעולם</h2>${wRun ? `<div class="card"><p id="wt">${wRun.t}</p><div class="bar"><i id="wb" style="width:${wRun.p}%"></i></div></div>` : miss.length || au.some(([a]) => staleA(W.authors[a])) ? `<div class="note"><p>כמה אנשים סימנו כל ספר ב-Open Library, ומה הדירוג שנתנו לו.${checked ? ` נבדקו ${checked} מתוך ${uniq.length} ספרים.` : ''}</p><button class="btn p" style="width:100%;margin-top:12px" data-act="world" data-v="${y}">בדיקת הספרים של ${y}</button></div>` : ''}
   ${got.length ? `<div class="card list" style="margin-top:12px">${got[0].x.n ? row(got[0], 'הכי נפוץ') : ''}${rare && rare !== got[0] ? row(rare, 'הכי נדיר') : ''}${rate && Math.abs(rate.d) >= .5 ? row(rate, rate.d > 0 ? 'אהבת יותר מכולם' : 'אהבת פחות מכולם') : ''}</div><details class="gd"><summary>כל הספרים שנמצאו (${got.length})</summary><div class="card list">${got.map(g => row(g)).join('')}</div></details>` : checked && !wRun ? '<p class="sub" style="margin-top:12px">הספרים שנבדקו לא נמצאו במאגר. הוא חלש בספרות עברית חדשה.</p>' : ''}
   ${au.some(([a]) => W.authors[a]?.n) ? `<h2>הסופרים שקראתי הכי הרבה</h2><div class="card list">${au.filter(([a]) => W.authors[a]?.n).map(([a, c]) => `<button class="li" data-act="author" data-v="${esc(a)}"><span style="flex:1"><b>${esc(a)}</b><br><span class="sub">${wLine(W.authors[a])}</span></span><span class="sub">${count(c, 'ספר אחד', 'ספרים')} אצלי</span></button>`).join('')}</div>` : ''}
   ${got.length ? '<p class="sub" style="margin-top:12px">"קוראים" הם משתמשי Open Library שסימנו את הספר, לא כל מי שקרא אותו. הנתונים מ-Open Library ומוויקינתונים.</p>' : ''}`;
}
const WD = 'https://www.wikidata.org/w/api.php?format=json&origin=*&', OLB = 'https://openlibrary.org';
const wdFind = async q => ((await getJSON(WD + 'action=wbsearchentities&language=he&uselang=he&type=item&limit=7&search=' + encodeURIComponent(q))).search || []).map(x => x.id);
const wdGet = async (ids, props) => ids.length ? Object.values((await getJSON(WD + `action=wbgetentities&languages=he|en&props=${props}&ids=${ids.join('|')}`)).entities || {}) : [];
const vals = (e, p) => (e.claims?.[p] || []).map(c => c.mainsnak?.datavalue?.value).filter(Boolean).map(v => v.id || v);
const wikis = e => Object.keys(e.sitelinks || {}).filter(k => /^[a-z_]+wiki$/.test(k) && !/^(commons|species|wikidata|meta)/.test(k)).length;
const names = e => [...Object.values(e.labels || {}).map(x => x.value), ...Object.values(e.aliases || {}).flat().map(x => x.value)];
const mainTitle = t => String(t).split(/\s*[:|(]|\s+[–-]\s+/)[0].trim() || t;
async function worldBook(b) {
  const out = { at: Date.now(), n: 0, r: 0, rc: 0, langs: 0 }; if (!b.author) return out; let id = '';
  const es = (await wdGet(await wdFind(mainTitle(b.title)), 'claims|sitelinks')).filter(e => vals(e, 'P50').length);
  if (es.length) { const who = await wdGet([...new Set(es.flatMap(e => vals(e, 'P50')))].slice(0, 20), 'labels|aliases'), ok = new Set(who.filter(w => names(w).some(n => sameAuthor(n, b.author))).map(w => w.id)), e = es.find(e => vals(e, 'P50').some(a => ok.has(a))); if (e) { out.langs = wikis(e); id = vals(e, 'P648').find(x => /^OL\d+W$/.test(x)) || ''; } }
  if (!id) { const d = await getJSON(`${OLB}/search.json?q=${encodeURIComponent(mainTitle(b.title))}&limit=5&fields=key,title,author_name,readinglog_count,ratings_average,ratings_count`), x = (d.docs || []).filter(x => norm(x.title) === norm(mainTitle(b.title)) && (x.author_name || []).some(a => sameAuthor(a, b.author))).sort((p, q) => (q.readinglog_count || 0) - (p.readinglog_count || 0))[0]; if (x) Object.assign(out, { n: x.readinglog_count || 0, r: x.ratings_average || 0, rc: x.ratings_count || 0 }); return out; }
  const [s, r] = await Promise.all([getJSON(`${OLB}/works/${id}/bookshelves.json`), getJSON(`${OLB}/works/${id}/ratings.json`)]);
  return Object.assign(out, { n: Object.values(s.counts || {}).reduce((a, v) => a + int(v), 0), r: Number(r.summary?.average) || 0, rc: int(r.summary?.count) });
}
// המאגר מכיר סופרים זרים רק בשמם הלועזי, ולכן קודם מזהים את הסופר בוויקינתונים ומשם לוקחים את המזהה שלו
async function worldAuthor(a) {
  const one = a.split(',')[0].trim(), n1 = norm(one), out = { at: Date.now(), v: 2, n: 0, r: 0, rc: 0, langs: 0 }, ol = async q => (await getJSON(`${OLB}/search/authors.json?limit=20&q=${encodeURIComponent(q)}`)).docs || [];
  const exact = e => names(e).some(n => norm(n) === n1), id = e => vals(e, 'P648').find(x => /^OL\d+A$/.test(x));
  const e = (await wdGet(await wdFind(one), 'claims|sitelinks|labels|aliases')).filter(e => id(e) && (exact(e) || names(e).some(n => n1.split(' ').every(w => norm(n).split(' ').includes(w))))).sort((p, q) => wikis(q) - wikis(p))[0]; let x;
  if (e) { out.langs = wikis(e); for (const q of [...new Set([e.labels?.en?.value, ...(e.aliases?.en || []).slice(0, 2).map(z => z.value)].filter(Boolean))]) { x = (await ol(q)).find(d => d.key === id(e)); if (x) break; } }
  x ||= (await ol(one)).filter(d => [d.name, ...(d.alternate_names || [])].some(n => norm(n) === n1)).sort((p, q) => (q.readinglog_count || 0) - (p.readinglog_count || 0))[0];
  return x ? Object.assign(out, { n: x.readinglog_count || 0, r: Number(x.ratings_average) || 0, rc: int(x.ratings_count) }) : out;
}
async function worldGo(y) {
  if (wRun) return; const bs = [...new Map(doneIn(y).map(b => [b.id, b])).values()].filter(b => stale(W.books[b.id])), as = wAuthors().map(x => x[0]).filter(a => staleA(W.authors[a])), jobs = [...as.map(a => ['authors', a, a, () => worldAuthor(a)]), ...bs.map(b => ['books', b.id, b.title, () => worldBook(b)])]; let bad = 0, row = 0;
  wRun = { t: 'מתחילים…', p: 0 }; render();
  try {
    for (const [i, [k, id, name, f]] of jobs.entries()) {
      Object.assign(wRun, { t: `${i + 1} מתוך ${jobs.length}: ${name}`, p: (i + 1) / jobs.length * 100 }); if ($('#wt')) { $('#wt').textContent = wRun.t; $('#wb').style.width = wRun.p + '%'; }
      try { W[k][id] = await f(); row = 0; if (i % 5 === 4) await saveW(); } catch { bad++; if (++row >= 3) break; } await napJ(350);
    }
  } finally { wRun = null; await saveW(); if (tab === 'stats' && $('#sheet').hidden) render(); }
  if (bad) toast(row >= 3 ? 'המאגר לא עונה כרגע. מה שנמצא נשמר' : 'חלק מהספרים לא נבדקו. אפשר לנסות שוב');
}

/* ---------- כרטיס לשיתוף ---------- */
let cardFile = null;
async function drawCard(key) {
  const all = key === 'all', mon = key.length === 7, l = mon ? doneMonth(key) : doneIn(key), W0 = 1080, c = document.createElement('canvas'), x = c.getContext('2d'); c.width = W0;
  // כל הספרים נכנסים: יותר ספרים נותנים כריכות קטנות יותר וכרטיס גבוה יותר
  const top = [...new Map([...l].sort((a, b) => (b.rating || 0) - (a.rating || 0) || (b.finish || '').localeCompare(a.finish || '')).map(b => [b.id, b])).values()], gap = top.length > 15 ? 14 : 20; let cols = 5, cw, ch, rowsN;
  for (;; cols++) { cw = (920 - (cols - 1) * gap) / cols; ch = cw * 1.5; rowsN = Math.max(1, Math.ceil(top.length / cols)); if (rowsN * (ch + gap) - gap <= 660 || cols === 12) break; }
  while (rowsN * (ch + gap) - gap > 660) rowsN--; const more = Math.max(0, top.length - rowsN * cols), pick = more ? top.slice(0, rowsN * cols - 1) : top, D = Math.round(Math.max(0, rowsN * (ch + gap) - gap - 252)), H = 1350 + D; c.height = H;
  if (!all && !more) pick.sort((a, b) => (a.finish || '').localeCompare(b.finish || ''));
  await Promise.all(['800 100px Frank', '700 50px Frank', '400 40px Rubik', '600 40px Rubik'].map(f => document.fonts.load(f, 'אב12'))).catch(() => {});
  const g = x.createLinearGradient(0, 0, W0, H); g.addColorStop(0, '#3E2A8C'); g.addColorStop(.5, '#251659'); g.addColorStop(1, '#150C33'); x.fillStyle = g; x.fillRect(0, 0, W0, H); x.direction = 'rtl'; x.textAlign = 'right'; x.textBaseline = 'alphabetic';
  x.strokeStyle = 'rgba(207,165,80,.55)'; x.lineWidth = 2; x.strokeRect(34, 34, W0 - 68, H - 68);
  const R = W0 - 80, tx1 = (s, px, py, f, col = '#fff', max = 920) => { x.font = f; x.fillStyle = col; let t = String(s); while (x.measureText(t).width > max && t.length > 2) t = t.replace(/…?$/, '').slice(0, -1) + '…'; x.fillText(t, px, py); };
  const rr = (a, b, w, h, r) => { x.beginPath(); x.roundRect(a, b, w, h, r); };
  tx1(all ? 'כל הספרים שלי' : mon ? `${mName(key)} ${key.slice(0, 4)} שלי בספרים` : `${key} שלי בספרים`, R, 140, '700 62px Frank', '#fff');
  tx1(nf(l.length), R, 400, '800 270px Frank', '#CFA550'); x.font = '800 270px Frank'; const nw = x.measureText(nf(l.length)).width; tx1(l.length === 1 ? 'ספר' : 'ספרים', R - nw - 30, 400, '700 80px Frank');
  const goal = mon ? goalM(key) : all ? 0 : goalOf(key), pg = l.reduce((a, b) => a + (b.pages || 0), 0), G = topOf(l, b => b.genre), au = topOf(l, b => b.author), rt = l.filter(b => b.rating);
  if (goal && l.length >= goal) { x.font = '600 38px Rubik'; const t = 'היעד הושג', w = x.measureText(t).width + 56; x.fillStyle = '#CFA550'; rr(80, 320, w, 72, 20); x.fill(); x.fillStyle = '#1C1140'; x.fillText(t, 80 + w - 28, 369); }
  // הכריכות. ספר בלי כריכה שמורה מקבל כריכה מצוירת
  for (const [i, b] of pick.entries()) {
    const px = R - cw - i % cols * (cw + gap), py = 470 + Math.floor(i / cols) * (ch + gap); x.save(); rr(px, py, cw, ch, Math.max(5, cw / 17)); x.clip(); let im = null; if (b.cover) im = await createImageBitmap(b.cover).catch(() => null);
    if (im) { const k = Math.max(cw / im.width, ch / im.height); x.drawImage(im, px + (cw - im.width * k) / 2, py + (ch - im.height * k) / 2, im.width * k, im.height * k); }
    else { x.fillStyle = HUES[[...(b.title || '?')].reduce((a, z) => a + z.codePointAt(0), 0) % HUES.length]; x.fillRect(px, py, cw, ch); x.textAlign = 'center'; const ws = b.title.split(' '), ls = ['']; const fs = Math.max(13, Math.round(cw * .16)), ft = `700 ${fs}px Frank`; x.font = ft; for (const w of ws) { if (x.measureText(ls.at(-1) + ' ' + w).width > cw * .86 && ls.at(-1)) ls.push(w); else ls[ls.length - 1] = (ls.at(-1) + ' ' + w).trim(); } ls.slice(0, 5).forEach((s, j) => tx1(s, px + cw / 2, py + fs * 1.85 + j * fs * 1.22, ft, '#fff', cw * .9)); x.textAlign = 'right'; }
    x.restore();
  }
  if (more) { const i = pick.length, px = R - cw - i % cols * (cw + gap), py = 470 + Math.floor(i / cols) * (ch + gap); x.strokeStyle = 'rgba(207,165,80,.7)'; x.lineWidth = 2; rr(px, py, cw, ch, 6); x.stroke(); x.textAlign = 'center'; tx1('+' + nf(more + 1), px + cw / 2, py + ch / 2 + cw * .13, `700 ${Math.round(cw * .36)}px Frank`, '#CFA550', cw * .9); x.textAlign = 'right'; }
  const rows = [['עמודים', nf(pg)], ["הז'אנר המוביל", G[0]], ['הסופר המוביל', au[1] > 1 ? `${au[0]}, ${nf(au[1])} ספרים` : ''], ['דירוג ממוצע', rt.length ? (rt.reduce((a, b) => a + b.rating, 0) / rt.length).toFixed(1) + ' ★' : '']].filter(r => r[1]).slice(0, 4);
  rows.forEach(([k, v], i) => { const py = 805 + D + i * 68; tx1(k, R, py, '400 38px Rubik', '#CFC4E4', 330); tx1(v, R - 340, py, '600 40px Rubik', '#fff', 570); });
  const sp = [...l].sort((a, b) => (a.finish || '').localeCompare(b.finish || '')).slice(-60), n = Math.max(sp.length, 12), sw = Math.min(46, 900 / n - 4); let p = -1, sx = R - 10;
  for (const b of sp) { let k = [...b.title].reduce((a, z) => a + z.codePointAt(0), 0) % 5; if (k === p) k = (k + 1) % 5; p = k; const h = 60 + Math.min(1, (b.pages || 200) / 650) * 70; x.fillStyle = SPINE[k]; x.fillRect(sx - sw, 1220 + D - h, sw, h); sx -= sw + 4; }
  x.fillStyle = '#CFA550'; rr(80, 1220 + D, W0 - 160, 12, 4); x.fill(); tx1('המדף שלי', R, 1295 + D, '700 44px Frank'); x.textAlign = 'left'; tx1(level().name, 80, 1293 + D, '400 36px Rubik', '#CFC4E4', 500);
  return new Promise((ok, no) => c.toBlob(b => b ? ok(new File([b], `my-shelf-${key}.png`, { type: 'image/png' })) : no(Error('card')), 'image/png'));
}
async function cardSheet(key) {
  cardFile = await drawCard(key); const u = URL.createObjectURL(cardFile);
  sheet('כרטיס לשיתוף', `<img src="${u}" alt="סיכום הקריאה שלי" style="width:100%;max-width:340px;display:block;margin:0 auto;border-radius:18px"><div class="row" style="margin-top:16px"><button class="btn p g" data-act="cardshare">${ic('share')}שיתוף</button><button class="btn" data-act="cardsave">${ic('down')}שמירה</button></div>`, { close: () => URL.revokeObjectURL(u) });
}

/* ---------- הצעות לציטוטים מוויקיציטוט ---------- */
const wikiClean = s => s.replace(/<ref[^>]*\/>|<ref[\s\S]*?<\/ref>|<[^>]+>/g, '').replace(/\{\{[^{}]*\}\}/g, '').replace(/\[\[(?:קובץ|תמונה|File|Image):[^\]]*\]\]/gi, '').replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, '$1').replace(/\[https?:\S+\s*([^\]]*)\]/g, '$1').replace(/'{2,}/g, '').replace(/&nbsp;/g, ' ').replace(/&quot;/g, '"').replace(/\s+/g, ' ').trim();
function wikiQuotes(text) {
  const out = []; let h = '', skip = false, lv = 0;
  for (const line of text.split('\n')) {
    const m = /^(=+)\s*(.*?)\s*=+\s*$/.exec(line);
    if (m) { if (skip && m[1].length > lv) continue; h = m[1].length > 2 && h ? h : wikiClean(m[2]); lv = m[1].length; skip = /נאמר על|נכתב על|קישורים|ראו גם|הערות|לקריאה|על הספר/.test(m[2]); continue; }
    if (skip || !/^\*+/.test(line)) continue;
    const t = wikiClean(line.replace(/^\*+\s*/, '')).split(/\s+~\s*/)[0].replace(/^["“”„]+|["“”„]+$/g, '').replace(/["“”][.]$/, '').trim(); if (t.length >= 15 && t.length <= 420) out.push({ h, t });
  }
  return out;
}
async function findQuotes(b) {
  const T = mainTitle(b.title), A = String(b.author || '').split(',')[0].trim(), d = await getJSON('https://he.wikiquote.org/w/api.php?action=query&format=json&formatversion=2&origin=*&redirects=1&prop=revisions&rvslots=main&rvprop=content&titles=' + encodeURIComponent([...new Set([T, T + ' (ספר)', A].filter(Boolean))].join('|')));
  const pg = (d.query?.pages || []).filter(p => !p.missing && p.revisions).map(p => ({ title: p.title, text: p.revisions[0].slots.main.content })), last = norm(A).split(' ').at(-1), nt = norm(T);
  const isA = p => A && (norm(p.title) === norm(A) || (d.query.redirects || []).some(r => r.from === A && r.to === p.title)), own = pg.filter(p => !isA(p) && (!last || norm(p.text).includes(last))).flatMap(p => wikiQuotes(p.text).map(q => ({ ...q, from: p.title }))), au = pg.filter(isA).flatMap(p => wikiQuotes(p.text).map(q => ({ ...q, from: p.title })));
  const uniq = l => { const s = new Set(); return l.filter(q => { const k = norm(q.t); if (s.has(k)) return false; s.add(k); return true; }); }, inBook = q => { const h = norm(q.h); return h === nt || h.startsWith(nt + ' '); }, book1 = uniq([...own, ...au.filter(inBook)]), set = new Set(book1.map(q => norm(q.t)));
  return { book: book1.slice(0, 40), author: uniq(au.filter(q => !inBook(q) && !set.has(norm(q.t)) && !/\(\d{4}\)/.test(q.h))).slice(0, 30), a: A };
}
let ideas = [];
async function ideasSheet(id) {
  const bs = [...S.books].filter(b => b.status !== 'later').sort((a, b) => (a.status !== 'reading') - (b.status !== 'reading') || (b.finish || '').localeCompare(a.finish || '')), b = book(id) || book(cur) || bs[0]; if (!b) return toast('קודם מוסיפים ספר'); if (!bs.includes(b)) bs.unshift(b);
  sheet('הצעות לציטוטים', `<label class="l" style="margin-top:0">ספר<select class="f" id="idsel">${bs.map(x => `<option value="${x.id}" ${x.id === b.id ? 'selected' : ''}>${esc(x.title)}</option>`).join('')}</select></label><div id="idl" aria-live="polite"><p class="sub" style="padding:22px 0;text-align:center">מחפש בוויקיציטוט…</p></div>`, { full: true, key: 'ideas', again: () => ideasSheet(b.id) });
  let r; try { r = await findQuotes(b); } catch { r = null; } if ($('#idsel')?.value !== b.id) return;
  ideas = r ? [...r.book.map(q => ({ ...q, bookId: b.id })), ...r.author.map(q => ({ ...q, bookId: '', by: r.a }))] : [];
  const have = new Set(S.quotes.map(q => norm(q.text))), one = (q, i) => `<div class="card q"><p>${esc(q.t)}</p><div class="row between"><span class="sub">${q.by ? esc(q.by) : ''}</span>${have.has(norm(q.t)) ? '<span class="sub">שמור ✓</span>' : `<button class="btn s" data-act="ideasave" data-i="${i}">שמירה</button>`}</div></div>`, k = r?.book.length || 0;
  $('#idl').innerHTML = !r ? '<p class="note">אין חיבור לוויקיציטוט כרגע. אפשר לנסות שוב בעוד רגע.</p>' : ideas.length ? (k ? `<h2>מתוך הספר</h2>${ideas.slice(0, k).map((q, i) => one(q, i)).join('')}` : '<p class="note">אין ציטוטים מהספר הזה בוויקיציטוט, אבל יש ציטוטים אחרים של הסופר.</p>') + (ideas.length > k ? `<h2>עוד של ${esc(r.a)}</h2>${ideas.slice(k).map((q, i) => one(q, i + k)).join('')}` : '') + '<p class="sub">הציטוטים מוויקיציטוט העברי, ברישיון CC BY-SA. מתנדבים אוספים אותם, אז כדאי להשוות לספר.</p>' : '<p class="note">לא נמצאו ציטוטים לספר הזה או לסופר בוויקיציטוט. בספרים מוכרים הסיכוי גבוה יותר.</p>';
}

const insightActions = {
  goals: d => goalsSheet(d.v), yearbooks: d => openDrill(true, d.v === 'all' ? { y: 'all' } : { y: d.v }), notify: toggleNotify, badge: d => badgeSheet(d.v), month: d => monthSheet(d.v), sharecard: d => cardSheet(d.v), world: d => worldGo(d.v), ideas: d => ideasSheet(d.book),
  allbadges: () => { closeSheet(); stTab = 'recs'; if (tab === 'stats') { render(); scrollTo(0, 0); } else { scrolls.stats = 0; go('stats'); } },
  styear: d => { if (!d.v) return; year = d.v; calM = ''; render(); },
  slice: (d, el) => { const w = el.closest('.donut'); $('.mid b', w).textContent = d.n; $('.mid span', w).textContent = d.l; $$('circle', w).forEach(c => c.classList.toggle('off', c !== el)); },
  cardshare: async () => { try { if (navigator.canShare?.({ files: [cardFile] })) await navigator.share({ files: [cardFile] }); else { download(cardFile); toast('התמונה נשמרה בהורדות'); } } catch (e) { if (e.name !== 'AbortError') toast('השיתוף לא הצליח. אפשר לשמור את התמונה'); } },
  cardsave: () => { download(cardFile); toast('התמונה נשמרה בהורדות'); },
  ideasave: async (d, el) => { const q = ideas[+d.i]; await put('quotes', { id: uid(), text: q.t, bookId: q.bookId, page: '', date: today(), src: 'ויקיציטוט', ...(q.by ? { bookTitle: q.by } : {}) }); el.outerHTML = '<span class="sub">שמור ✓</span>'; toast('הציטוט נשמר'); }
};
const insightForms = {
  async goals(v, form) { gmDraft[gmCur] = [int(v.goalMonth), int(v.goalMonthP)]; const gmSave = () => { const o = { goalsM: { ...(S.set.goalsM || {}) }, goalsMP: { ...(S.set.goalsMP || {}) } }; for (const [m, [a, b]] of Object.entries(gmDraft)) { o.goalsM[m] = a; o.goalsMP[m] = b; } return o; }; const y = today().slice(0, 4), g = int(v.goalYear) || 1; await saveSet({ goalYear: g, ...gmSave(), goalDay: int(v.goalDay) || 1, goalType: v.goalType, goalsBy: { ...(S.set.goalsBy || {}), [y]: g } }); settle(); toast('נשמר'); }
};
