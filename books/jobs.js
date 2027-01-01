/* תהליכים ארוכים: חיפוש כריכות, בדיקת עמודים והורדת כריכות בשחזור.
   המיקום נשמר אחרי כל צעד, כך שסגירת המסך, יציאה מהאפליקציה או כיבוי שלה לא מאבדים כלום. */
'use strict';
let J = null, jobOn = false, jobHid = false, jobLock = null;
const saveJ = () => tx('kv', 'readwrite', t => { J ? t.objectStore('kv').put(J, 'job') : t.objectStore('kv').delete('job'); });
const loadJ = async () => { J = await tx('kv', 'readonly', t => t.objectStore('kv').get('job')) || null; };
const napJ = ms => new Promise(r => setTimeout(r, ms));
// באפליקציית אנדרואיד התהליך ממשיך גם כשהיא ברקע, בזכות ההתראה
const away = () => document.hidden && !NA;
const ready = () => navigator.onLine && !away() ? Promise.resolve() : new Promise(r => { const f = () => { if (navigator.onLine && !away()) { removeEventListener('online', f); document.removeEventListener('visibilitychange', f); r(); } }; addEventListener('online', f); document.addEventListener('visibilitychange', f); });
document.addEventListener('visibilitychange', () => { if (document.hidden) jobHid = !NA; else if (J && !J.done) { keepAwake(); runJob(); } });
// המסך לא נכבה באמצע תהליך
async function keepAwake() { if (NA) return NA.awake(!!J && !J.done); try { if (J && !J.done && !document.hidden) jobLock = await navigator.wakeLock?.request('screen'); } catch { /* לא חובה */ } }

const JOBS = {
  fill: { name: 'חיפוש כריכות ופרטים', size: 1, empty: false, async step(ids) { const b = book(ids[0]); if (!b) return true; const r = await fillOne(b); if (r.found === false && jobHid) return false; if (r.ok) J.ok++; if (r.left) J.left.push(b.id); await napJ(250); return true; } },
  pages: { name: 'בדיקת מספרי עמודים', size: 8, async step(ids) { const l = ids.map(book).filter(Boolean), r = l.length ? await pagesBatch(l) : []; if (!r) return false; J.rows.push(...r.filter(x => x.id)); J.bad += l.length - r.filter(x => x.id).length; return true; } },
  genres: { name: "בדיקת ז'אנרים", size: 10, async step(ids) { const l = ids.map(book).filter(b => b && !abOf(b)); if (l.length && !await aboutFetch(l, 400)) return false; return true; } },
  covers: { name: 'החזרת הכריכות', size: 24, async step(ids) { await coversBatch(ids); if ($('#sheet').hidden && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName)) render(); return true; } }
};
async function startJob(type, ids, extra = {}) {
  if (J && !J.done && J.type !== type && type !== 'covers') { toast('קודם צריך לסיים או לעצור את התהליך שכבר רץ'); return jobSheet(); }
  if (!(J && !J.done && J.type === type)) { J = { type, ids, i: 0, ok: 0, bad: 0, left: [], rows: [], done: false, ...extra }; await saveJ(); }
  runJob();
}
async function runJob() {
  if (jobOn || !J || J.done || J.hold) return; jobOn = true; keepAwake(); paintJob();
  try {
    while (J && !J.done && J.i < J.ids.length) {
      const me = J, k = JOBS[me.type]; let tries = 0, good = false;
      while (!good && J === me) {
        await ready(); jobHid = false;
        try { good = await k.step(me.ids.slice(me.i, me.i + k.size)); } catch (e) { console.warn('job', e); good = false; }
        // תקלה: מנסים שוב, ואחרי כמה פעמים ממשיכים הלאה או עוצרים ומחכים
        if (!good && J === me && !(jobHid && tries < 6) && ++tries >= 3) { if (me.type === 'covers') { await napJ(20000); tries = 0; } else { if (me.type === 'pages') me.bad += k.size; good = true; } }
        if (!good) await napJ(jobHid ? 300 : 1500 * tries + 300);
      }
      if (J !== me) break;
      me.i = Math.min(me.ids.length, me.i + k.size); await saveJ(); paintJob();
    }
    if (J && J.i >= J.ids.length && !J.done) await endJob();
  } finally { jobOn = false; NA?.awake(false); jobLock?.release?.().catch(() => {}); jobLock = null; if (J && !J.done) setTimeout(runJob, 50); }
}
async function endJob() {
  const watching = !!$('#jobs');
  if (J.type === 'covers') { J = null; await saveJ(); if (watching) closeSheet(); render(); paintJob(); toast('כל הכריכות חזרו'); if (C.dirty) cloudRun(); return; }
  J.done = true; await saveJ(); buzz(20); paintJob(); if (watching) jobResult(); else toast(JOBS[J.type].name + ' הסתיים');
}
const jobText = () => J.done ? 'הסתיים' : `${nf(Math.min(J.i + 1, J.ids.length))} מתוך ${nf(J.ids.length)}`;
function paintJob() {
  if (NA) { if (J && !J.done && !J.hold) NA.job(JOBS[J.type].name + ': ' + jobText(), Math.round(J.i / J.ids.length * 100)); else NA.jobEnd(); }
  let el = $('#job'); if (!J) { el?.remove(); return; }
  if (!el) { el = document.createElement('button'); el.id = 'job'; el.dataset.act = 'job'; document.body.append(el); }
  el.innerHTML = `<span>${JOBS[J.type].name}</span><span class="num">${J.done ? 'הסתיים. להצגה' : jobText()}</span><i style="width:${J.done ? 100 : J.i / J.ids.length * 100}%"></i>`;
  if ($('#jobs')) { $('#fb').style.width = J.i / J.ids.length * 100 + '%'; $('#fs').textContent = jobText() + (J.type === 'fill' && !J.done ? ': ' + (book(J.ids[J.i])?.title || '') : ''); }
}
function jobSheet() {
  if (!J) return; if (J.done) return jobResult();
  sheet(JOBS[J.type].name, `<div id="jobs"><div class="bar"><i id="fb" style="width:0"></i></div><p class="sub" id="fs"></p><p style="margin-top:14px">אפשר לסגור את המסך הזה ולהמשיך להשתמש באפליקציה. אם היא נסגרת, התהליך ימשיך מאותו מקום בפתיחה הבאה.</p></div><button class="btn p" style="width:100%;margin-top:18px" data-act="close">להמשיך ברקע</button>${J.type === 'covers' ? '' : '<button class="btn" style="width:100%;margin-top:10px" data-act="jobstop">עצירה</button>'}`); paintJob();
}
async function clearJob() { J = null; await saveJ(); paintJob(); }
function jobResult() {
  if (J.type === 'genres') return genresReview();
  if (J.type === 'pages') { pagesRun = { rows: J.rows, bad: J.bad }; return pagesReview(pagesRun); }
  const left = J.left.filter(id => { const b = book(id); return b && (b.coverTemp || !b.cover && !b.coverUrl); });
  sheet('השלמת פרטים', `<p id="fs">הושלמו פרטים ל-${count(J.ok, 'ספר אחד', 'ספרים')}.</p><div id="fr">${left.length ? `<h2>צריך לבחור כריכה (${left.length})</h2><div class="grid">${left.map(id => `<button data-act="coverpick" data-id="${id}">${cover(book(id))}</button>`).join('')}</div>` : ''}</div><button class="btn p" style="width:100%;margin-top:18px" data-act="jobdone" id="fx">סיום</button>`, { full: true });
}
const jobActions = { job: jobSheet, jobstop: async () => { const t = J?.type; await clearJob(); closeSheet(); if (t === 'fill') render(); toast('נעצר. מה שכבר הושלם נשמר'); }, jobdone: async () => { await clearJob(); closeSheet(); } };
