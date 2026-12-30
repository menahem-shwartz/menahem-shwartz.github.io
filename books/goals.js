/* היעדים: דף לכל חודש ולכל שנה, בחירת יעד, והיעד היומי. */
'use strict';
// גובה הערימה וסך העמודים תלויים במספרי העמודים של הספרים. אם חסרים או שלא נבדקו, אומרים את זה ומציעים להשלים
const pgGap = k => { const l = shList(k), a = l.filter(b => !b.pages).length, u = l.filter(b => b.pages && !b.pagesOk).length, row = (act, t, s, e) => `<button class="hpk" data-act="${act}"><span><span>${s}</span><b>${t}</b></span><em>${e}</em></button>`; return l.length < 4 ? '' : a ? row('fill', `ל${a === 1 ? 'ספר אחד' : `-${nf(a)} ספרים`} חסר מספר עמודים`, 'סך העמודים וגובה הערימה יוצאים נמוכים', 'השלמה') : u ? row('pages', u === 1 ? 'ספר אחד עוד לא נבדק' : `${nf(u)} ספרים עוד לא נבדקו`, 'מספרי העמודים מול הקטלוג', 'בדיקה') : ''; };

let gy = ''; // השנה שבוחרים לה יעד
const goalY = y => y === today().slice(0, 4) ? S.set.goalYear : int(S.set.goalsBy?.[y]);
// מה היה עד היום: ממוצע השנים המלאות, השיא, ואורך ספר ממוצע
function goalPast(mon) {
  const Y = today().slice(0, 4), d = allDone().filter(b => b.finish), m = {}; for (const b of d) { const k = mon ? b.finish.slice(0, 7) : yearOf(b); m[k] = (m[k] || 0) + 1; }
  const cur1 = mon ? today().slice(0, 7) : Y, full = Object.entries(m).filter(([k]) => k !== cur1), all = Object.values(m), months = full.length && mon ? Math.max(1, (new Date(today()) - new Date(d.map(b => b.finish).sort()[0])) / 2629.8e6) : full.length;
  return { avg: full.length ? full.reduce((a, x) => a + x[1], 0) / months : all[0] || 0, best: Math.max(0, ...all), len: d.length ? d.reduce((a, b) => a + (b.pages || 0), 0) / Math.max(1, d.filter(b => b.pages).length) : 300 };
}
function goalTier(v, p) {
  if (!p.best) return v >= 24 ? ['מסע גדול', 3] : v >= 12 ? ['ספר בחודש ויותר', 2] : ['התחלה טובה', 1];
  return v > p.best * 1.4 ? ['מסע גדול', 4] : v > p.best ? ['שיא אישי חדש', 3] : v > p.avg * 1.12 ? ['מתיחה', 2] : v >= p.avg * .85 ? ['בקצב שלי', 1] : ['בנחת', 1];
}
const tierMedal = (k, t) => medal(k === 4 ? { t: 1, top: true, tiers: [t] } : { t: k, top: false, tiers: [t, t, t, t] });
// גלגל בחירה אופקי: הבחירה היא במרכז, והמספר הגדול מעליו מתעדכן תוך כדי גלילה
const TK = 14;
const wheel = (max, marks) => `<div class="whl"><div class="whs" id="whs" tabindex="-1" aria-hidden="true"><div class="wht">${Array.from({ length: max + 1 }, (_, i) => `<i class="${i % 10 ? i % 5 ? '' : 'm' : 'l'}">${i % 10 ? '' : `<u>${i}</u>`}</i>`).join('')}${marks.filter(m => m[0] > 0 && m[0] <= max).map(([v, t]) => `<em style="inset-inline-start:${v * TK}px">${t}</em>`).join('')}</div></div><b class="whn"></b></div>`;
function wheelOn(v, max, on) {
  const el = $('#whs'), inp = $('#gv'); let cur1 = -1, lock = 0; const at = () => Math.min(max, Math.max(0, Math.round(Math.abs(el.scrollLeft) / TK)));
  const set = (n, move, smooth) => { n = Math.min(max, Math.max(0, n)); if (move) { lock = Date.now() + (smooth ? 700 : 60); el.scrollTo({ left: -n * TK, behavior: smooth && !calm() ? 'smooth' : 'auto' }); } if (n === cur1) return; cur1 = n; if (document.activeElement !== inp) inp.value = n; on(n); };
  el.addEventListener('scroll', () => { if (Date.now() < lock || !el.isConnected) return; const n = at(); if (n !== cur1) { set(n); buzz(4); } }, { passive: true });
  inp.addEventListener('input', () => set(int(inp.value), true)); inp.addEventListener('focus', () => inp.select()); inp.addEventListener('keydown', e => { if (e.key === 'Enter') inp.blur(); }); inp.addEventListener('blur', () => { inp.value = cur1; });
  set(v, true); return { set, get: () => cur1 };
}
let whl = null, gsave = null;
const stage = (eyebrow, max, marks, extra = '') => `<section class="gst"><div class="gmd" id="gmd" aria-hidden="true"></div><p class="gey">${eyebrow}</p><div class="gnum"><button class="icon" data-act="gstep" data-n="-1" aria-label="פחות">−</button><label><span class="vh">מספר ספרים</span><input id="gv" type="text" inputmode="numeric" pattern="[0-9]*" maxlength="3" autocomplete="off"></label><button class="icon" data-act="gstep" data-n="1" aria-label="יותר">+</button></div><p class="gun" id="gun">ספרים</p>${wheel(max, marks)}<p class="gti" id="gti"></p><p class="gwh" id="gwh" aria-live="polite"></p>${extra}<button class="btn gold" id="gok" data-act="gok">לקבל את האתגר</button></section>`;
/* ---------- דף של תקופה אחת: חודש או שנה ---------- */
// key הוא 2026 או 2026-12. רואים רק את התקופה הזאת: כמה, מתוך כמה, ואילו ספרים
let perKey = '';
const addM = (ym, n) => { const d = new Date(+ym.slice(0, 4), +ym.slice(5, 7) - 1 + n, 1); return d.getFullYear() + '-' + p2(d.getMonth() + 1); };
const perGoal = k => k.length === 7 ? goalM(k) : goalY(k);
const perName = k => k.length === 7 ? `${mName(k)} ${k.slice(0, 4)}` : k;
function perStep(k, d) {
  const T = today(), Y = +T.slice(0, 4), first = allDone().map(b => b.finish).filter(Boolean).sort()[0] || T;
  if (k.length === 4) { const v = +k + d; return v < +first.slice(0, 4) || v > Y + 1 ? '' : String(v); }
  const v = addM(k, d); return v < first.slice(0, 7) && v < T.slice(0, 7) || v > `${Y + 1}-12` ? '' : v;
}
function periodSheet(k = today().slice(0, 7), back) {
  perKey = k; const mon = k.length === 7, l = (mon ? doneMonth(k) : doneIn(k)).sort((a, b) => a.finish.localeCompare(b.finish)), n = l.length, pg = l.reduce((q, b) => q + (b.pages || 0), 0), g = perGoal(k), T = today(), now = T.startsWith(k), future = k > T.slice(0, k.length), left = g - n, nm = mon ? mName(k) : k, P = perStep(k, -1), N = perStep(k, 1);
  if (!mon && n > 2) setTimeout(() => aboutYear(k), 300);
  if (!mon && n > 7 && fx()) setTimeout(() => hallWarm().catch(() => {}), 1200); // הספרייה של הצגת השנה יורדת מראש
  const last = mon ? `${k}-${p2(new Date(+k.slice(0, 4), +k.slice(5, 7), 0).getDate())}` : k + '-12-31', days = dayGap(T, last) + 1;
  const say = !g ? '' : left < 0 ? `${count(-left, 'ספר אחד', 'ספרים')} מעבר ליעד` : !left ? 'היעד הושג' : now ? `${left === 1 ? 'נשאר ספר אחד' : `נשארו ${nf(left)} ספרים`}, ${count(days, 'יום אחד', 'ימים')} עד הסוף` : future ? 'עוד לא התחיל' : `חסרו ${count(left, 'ספר אחד', 'ספרים')}`;
  const nav = (v, t, s) => `<button class="icon" data-act="goals" data-v="${v}" aria-label="${t}" ${v ? '' : 'disabled'}>${s}</button>`;
  const cols = innerWidth >= 960 ? 7 : 4, holes = left > 0 && (now || future) ? Math.min(left, mon ? 12 : cols + (cols - n % cols) % cols) : 0, cells = [...l.map(coverBtn), ...Array(holes).fill('<i class="slot" aria-hidden="true"></i>')], rows = []; for (let i = 0; i < cells.length; i += cols) rows.push(`<div class="cvr" style="--n:${cols}">${cells.slice(i, i + cols).join('')}</div><span class="plank"></span>`);
  const el = sheet(perName(k), `<div class="ptop"><div class="seg" role="group" aria-label="תקופה">${[[mon ? k : (k === T.slice(0, 4) ? T.slice(0, 7) : k + '-01'), 'חודש', mon], [k.slice(0, 4), 'שנה', !mon]].map(([v, t, on]) => `<button data-act="goals" data-v="${v}" aria-pressed="${on}">${t}</button>`).join('')}</div></div>
   <div class="pnav">${nav(P, 'הקודם', '›')}<h1>${perName(k)}</h1>${nav(N, 'הבא', '‹')}</div>
   ${g ? `<div class="pgo"><p><b class="num">${nf(n)}</b><span>מתוך ${count(g, 'ספר אחד', 'ספרים')}</span></p><button class="btn s" data-act="gpick" data-v="${k}">עדכון היעד</button></div><div class="bar"><i style="width:${Math.min(100, n / g * 100)}%"></i></div><p class="psay"><span>${say}</span>${pg ? `<span class="num" id="ppg">${nf(pg)} עמודים</span>` : ''}</p>`
    : `<div class="pask"><p><b>${n ? `${count(n, 'ספר אחד', 'ספרים')} ${now ? 'עד עכשיו' : 'בלי יעד'}` : `היעד של ${nm} עוד לא נבחר`}</b><span>${future || now ? 'כמה ספרים תרצה לסיים?' : 'לא נקבע יעד לתקופה הזאת.'}</span></p><button class="btn gold" data-act="gpick" data-v="${k}">לבחור יעד</button></div>`}
   <div class="prs">${rows.join('')}</div>
   ${mon ? '' : pgGap(k)}
   ${n > 7 && !mon && fx() ? `<button class="hpk" data-act="hallpick"><img src="lib/hall/${hallKey()}/thumb.webp" alt="" width="54" height="72"><span><span>הספרייה של ההצגה</span><b>${HALLS[hallKey()].n}</b></span><em>החלפה</em></button>` : ''}
   ${n ? `<div class="pfoot"><button class="btn gold" data-act="reel" data-v="${k}">${ic('play')}הצגה</button><button class="btn" data-act="sharecard" data-v="${k}">${ic('share')}תמונה</button>${filmCan() && fx() ? `<button class="btn" data-act="film" data-v="${k}">${ic('share')}סרטון</button>` : ''}</div>` : ''}`, { full: true, key: 'per', again: () => periodSheet(perKey, true) });
  el.classList.add('per'); el.scrollTop = 0; statusBar(); if (back || !fx()) return;
  // הספרים נכנסים למדף אחד אחרי השני, והמספר רץ איתם
  // והמסך יורד איתם, מדף אחרי מדף. נגיעה עוצרת את הגלילה ומשאירה את המשתמש במקום שבחר
  const bk = $$('.cvr .cvb', el), stp = Math.min(95, Math.max(38, 7500 / Math.max(1, bk.length))), t0 = performance.now() + 200; bk.forEach((e, i) => e.animate([{ opacity: 0, transform: 'translateY(-34px) scale(1.06)' }, { opacity: 1, transform: 'translateY(0)', offset: .75 }, { transform: 'translateY(-3px)', offset: .87 }, { opacity: 1, transform: 'none' }], { duration: 560, delay: 200 + i * stp, easing: E_OUT, fill: 'backwards' }));
  if (bk.length > cols) { let on = true, y = 0, v = 0, pt = 0; const off = () => { on = false; }, tops = bk.map(e => e.parentNode.offsetTop + e.parentNode.offsetHeight), ft = ($('.pfoot', el)?.offsetHeight || 90) + 26, room = el.clientHeight - ft; for (const k of ['pointerdown', 'wheel', 'touchstart', 'keydown']) el.addEventListener(k, off, { once: true, passive: true });
    const run = now => { if (!on || !el.isConnected || !$('.cvr', el)) return; const u = (now - t0) / stp, i = Math.max(0, Math.min(bk.length - 1, u)), a = Math.floor(i), z = tops[a] + (tops[Math.min(bk.length - 1, a + cols)] - tops[a]) * Math.min(1, ((a % cols) + i - a) / cols), to = u > bk.length + 5 ? el.scrollHeight - el.clientHeight : Math.max(0, Math.min(el.scrollHeight - el.clientHeight, z - room)), dt = Math.min(50, now - (pt || now)) / 1000; pt = now; const f = 26 * (to - y) - 10.2 * v; v += f * dt; y = Math.max(0, y + v * dt); if (y > .5) el.scrollTop = y; if (u < bk.length + 8 || Math.abs(to - y) > .6) requestAnimationFrame(run); }; requestAnimationFrame(run); }
  const b = $('.pgo b', el), bar = $('.per .bar i') || $('.bar i', el); if (b && n) { countUp(b, n); if ($('#ppg')) pagesUp($('#ppg'), pg, 3600); } if (bar) bar.animate([{ width: 0 }, {}], { duration: 1900 + Math.min(60, n) * 34, easing: E_OUT });
}
// בחירת היעד של תקופה אחת
const goalPick = k => k.length === 7 ? goalMonth(k) : goalYearPick(k);
function goalYearPick(y) {
  const Y = today().slice(0, 4); gy = y; const p = goalPast(), now = gy === Y, n = doneIn(gy).length, was = goalY(gy), max = Math.max(150, Math.ceil(p.best * 2 / 10) * 10, was), avg = Math.round(p.avg);
  const pre = p.best >= 3 ? [['בקצב שלי', Math.max(1, avg)], ['מתיחה', Math.max(avg + 1, Math.round((avg * 1.2 + p.best) / 2))], ['שיא חדש', p.best + 1]] : [['ספר בחודש', 12], ['שניים בחודש', 24], ['ספר בשבוע', 52]], uniq = pre.filter((x, i) => pre.findIndex(z => z[1] === x[1]) === i);
  sheet(`היעד של ${gy}`, `${stage(`האתגר שלי ל-${gy}`, max, p.best >= 3 ? [[avg, 'הממוצע'], ...(p.best - avg > 5 ? [[p.best, 'השיא']] : [])] : [])}
   <div class="gpr" role="group" aria-label="הצעות ליעד">${uniq.map(([t, v], i) => `<button data-act="gpre" data-v="${v}">${medal({ t: i + 1, top: false, tiers: [v, v, v, v] })}<b>${t}</b></button>`).join('')}</div>`, { key: 'gy' + gy, again: () => goalYearPick(y) });
  const day = Math.round((new Date(gy + '-12-31') - new Date(now ? today() : gy + '-01-01')) / 864e5) + 1;
  whl = wheelOn(was || uniq[1]?.[1] || uniq[0][1], max, v => {
    const [t, k] = goalTier(v, p), left = v - n, ok = v > 0 && v === was; $('#gti').textContent = v ? t : ''; $('#gmd').innerHTML = v ? tierMedal(k, v) : '';
    $('#gwh').textContent = !v ? 'גוללים לצדדים כדי לבחור' : now ? left <= 0 ? `כבר סיימת ${nf(n)}. היעד הזה מאחוריך` : `סיימת ${nf(n)}. ${left === 1 ? 'נשאר ספר אחד' : `נשארו ${nf(left)} ספרים`}, ${count(day, 'יום אחד', 'ימים')} עד סוף השנה` : `ספר כל ${count(Math.max(1, Math.round(day / v)), 'יום', 'ימים')}, בערך ${nf(Math.round(v * p.len / day))} עמודים ביום`;
    okState(ok, v);
  });
  gsave = async v => { await saveSet({ gyOk: gy, goalYear: now ? v : S.set.goalYear, goalsBy: { ...(S.set.goalsBy || {}), [gy]: v } }); return `האתגר ל-${gy}: ${count(v, 'ספר אחד', 'ספרים')}`; };
}
// היעד היומי והתזכורות
function dailySheet() {
  const s = S.set, can = 'Notification' in window && 'serviceWorker' in navigator && !NA, on = s.notify && can && Notification.permission === 'granted';
  sheet('היעד היומי', `<div class="card"><div class="row between"><button class="icon rnd" data-act="gday" data-n="-5" aria-label="פחות">−</button><span style="text-align:center"><b class="gdn num" id="gdn">${nf(s.goalDay)}</b><span class="sub" id="gdu">${unit()} ביום</span></span><button class="icon rnd" data-act="gday" data-n="5" aria-label="יותר">+</button></div><div class="seg" style="margin:14px 0 0">${[['pages', 'עמודים'], ['minutes', 'דקות']].map(([k, t]) => `<button data-act="gtype" data-v="${k}" aria-pressed="${s.goalType === k}">${t}</button>`).join('')}</div></div>
   <h2>תזכורות</h2><p class="sub" style="margin:4px 0 10px">${on ? 'פעילות. תקבל תזכורת כשהיעד היומי, הרצף או היעד החודשי בסכנה.' : 'כשתגיע ליעד, האפליקציה תחגוג איתך ברגע שזה קורה. אפשר לקבל גם תזכורות כשהיא סגורה.'}</p>
   ${DEMO ? '' : NA ? '<p class="note">תזכורות כשהאפליקציה סגורה עוד לא נתמכות בגרסת האנדרואיד המותקנת.</p>' : `<button class="btn" style="width:100%" data-act="notify">${on ? 'כיבוי התזכורות' : 'הפעלת תזכורות'}</button>`}`, { key: 'daily', again: dailySheet });
}
const okState = (ok, v) => { const b = $('#gok'); $('#gun').textContent = v === 1 ? 'ספר' : 'ספרים'; b.disabled = !v && !$('#gmp') || ok; b.textContent = ok ? 'זה היעד שלך' : 'לקבל את האתגר'; };
function goalMonth(ym) {
  const p = goalPast(true), g = goalM(ym), gp = goalM(ym, 'goalsMP'), n = doneMonth(ym).length, now = today().slice(0, 7), max = Math.max(30, p.best * 2, g), last = new Date(+ym.slice(0, 4), +ym.slice(5, 7), 0).getDate(), left = ym === now ? last - +today().slice(8) + 1 : last;
  sheet(`${mName(ym)} ${ym.slice(0, 4)}`, stage(`היעד שלי ל${mName(ym)}`, max, p.best > 1 ? [[p.best, 'השיא']] : [], `<label class="gpg">עמודים ביומן, לא חובה<input id="gmp" type="number" inputmode="numeric" min="0" value="${gp || ''}" placeholder="בלי יעד"></label>`) + (g || gp ? `<button class="btn bad" style="width:100%;margin-top:8px" data-act="gmclear" data-v="${ym}">ביטול היעד של ${mName(ym)}</button>` : ''), { key: 'gm' + ym, again: () => goalMonth(ym) });
  const draw = v => { const [t, k] = goalTier(v, p); $('#gti').textContent = v ? t : ''; $('#gmd').innerHTML = v ? tierMedal(k, v) : ''; $('#gwh').textContent = ym < now ? `בחודש הזה סיימת ${count(n, 'ספר אחד', 'ספרים')}` : !v ? 'גוללים לצדדים כדי לבחור' : v <= n ? `כבר סיימת ${nf(n)}. היעד הזה מאחוריך` : ym === now ? `סיימת ${nf(n)}, ${left === 1 ? 'נשאר יום אחד' : `נשארו ${nf(left)} ימים`}` : `ספר כל ${count(Math.max(1, Math.round(last / v)), 'יום', 'ימים')}`; okState(v === g && int($('#gmp').value) === gp && v + gp > 0, v); };
  whl = wheelOn(g || Math.max(1, Math.round(p.avg)), max, draw); $('#gmp').addEventListener('input', () => draw(whl.get()));
  gsave = async v => { await saveSet({ goalYear: S.set.goalYear, goalsM: { ...(S.set.goalsM || {}), [ym]: v }, goalsMP: { ...(S.set.goalsMP || {}), [ym]: int($('#gmp')?.value) } }); return `היעד ל${mName(ym)}: ${count(v, 'ספר אחד', 'ספרים')}`; };
}
// הרגע שבו היעד מתקבל: העיטור נחתם במרכז הבמה
async function goalAccept() {
  const st = $('.gst'), v = whl.get(), msg = await gsave(v), pk = $('#gmp') ? here.key.slice(2) : gy, n0 = (pk.length === 7 ? doneMonth(pk) : doneIn(pk)).length, w = S.set.wins;
  // יעד שכבר הושג ברגע הבחירה לא נחגג, ויעד שהועלה יכול להיחגג שוב
  if (w) await saveSet({ wins: { ...w, goals: [...(w.goals || []).filter(k => k !== pk), ...(v && n0 >= v ? [pk] : [])] } });
  const md = $('#gmd'); dirty = false; okState(true, v); buzz([14, 60, 30]); $('#gwh').textContent = msg;
  if (fx()) {
    const r = document.createElement('i'); r.className = 'gbr'; md.append(r); r.animate([{ transform: 'scale(.6)', opacity: .9 }, { transform: 'scale(3.4)', opacity: 0 }], { duration: 1100, delay: 260, fill: 'both', easing: 'cubic-bezier(.16,.84,.3,1)' }).finished.then(() => r.remove());
    md.firstElementChild.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.75) rotate(-9deg)', offset: .32, easing: 'cubic-bezier(.5,0,.9,.4)' }, { transform: 'scale(.93) rotate(0)', offset: .52 }, { transform: 'scale(1)' }], { duration: 900, easing: 'ease-out' }); st.animate([{ boxShadow: 'inset 0 0 0 1px rgba(207,165,80,.4)' }, { boxShadow: 'inset 0 0 0 2px rgba(207,165,80,1), 0 0 44px rgba(207,165,80,.35)', offset: .45 }, { boxShadow: 'inset 0 0 0 1px rgba(207,165,80,.4)' }], { duration: 1500 });
  }
  setTimeout(() => { if (st.isConnected) settleGoal(); }, fx() ? 1300 : 400);
}
const settleGoal = () => /^(per|month)$/.test(trail.at(-1)?.key) ? up() : closeSheet();
const goalActions = {
  goals: d => periodSheet(/^\d{4}(-\d\d)?$/.test(d.v || '') ? d.v : today().slice(0, 4)), gpick: d => goalPick(d.v), daily: () => dailySheet(), gstep: d => { whl.set(whl.get() + +d.n, true); buzz(6); }, gpre: d => { whl.set(+d.v, true, true); buzz(8); }, gok: goalAccept,
  gmclear: async d => { await saveSet({ goalYear: S.set.goalYear, goalsM: { ...S.set.goalsM, [d.v]: 0 }, goalsMP: { ...S.set.goalsMP, [d.v]: 0 } }); settleGoal(); toast('היעד בוטל'); },
  gday: async d => { const v = Math.max(5, S.set.goalDay + +d.n); await saveSet({ goalYear: S.set.goalYear, goalDay: v }); $('#gdn').textContent = nf(v); buzz(5); },
  gtype: async (d, el) => { await saveSet({ goalYear: S.set.goalYear, goalType: d.v }); $$('button', el.parentNode).forEach(b => b.setAttribute('aria-pressed', b === el)); $('#gdu').textContent = unit() + ' ביום'; }
};
