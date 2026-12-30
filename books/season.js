/* סוף שנה וסוף חודש: כרטיס זמני במסך הבית, שמזמין לראות את מה שנגמר ולבחור יעד להמשך.
   שנה: מ-28 בדצמבר עד 14 בינואר. חודש: היום האחרון שלו וחמשת הימים שאחריו. הכרטיס נעלם אחרי שצפו ובחרו, או בלחיצה על X.
   S.set.mom = { k: התקופה, s: נצפתה, x: נסגר }. S.set.gyOk = השנה האחרונה שהיעד שלה נבחר ביד */
'use strict';
const ssState = k => S.set.mom?.k === k ? S.set.mom : { k };
const ssNext = k => k.length === 4 ? String(+k + 1) : addM(k, 1);
const ssChosen = k => k.length === 4 ? S.set.gyOk === k : goalM(k) > 0;
function season() {
  const t = today(), md = t.slice(5), Y = +t.slice(0, 4), ym = t.slice(0, 7), y = md >= '12-28' ? String(Y) : md <= '01-14' ? String(Y - 1) : '', enough = (k, min) => shList(k).length >= min, open = k => { const s = ssState(k); return s.x || s.s && ssChosen(ssNext(k)) ? '' : k; };
  if (y && enough(y, 3)) return open(y);
  const d = +t.slice(8), k = d <= 5 ? addM(ym, -1) : addDays(t, 1).slice(0, 7) !== ym ? ym : ''; return k && enough(k, 2) ? open(k) : '';
}
const ssSet = o => { const k = season(); return k ? saveSet({ mom: { ...ssState(k), ...o } }) : Promise.resolve(); };
function seasonCard() {
  const k = season(); if (!k) return ''; const l = shList(k), yr = k.length === 4, n = l.length, pg = l.reduce((a, b) => a + (b.pages || 0), 0), nx = ssNext(k), over = !today().startsWith(k), nm = yr ? k : mName(k), seen = ssState(k).s, to = `יעד ${yr ? 'ל-' + nx : 'ל' + mName(nx)}`, pick = [...new Map([...l].sort((a, b) => (b.rating || 0) - (a.rating || 0) || (b.finish || '').localeCompare(a.finish || '')).map(b => [b.id, b])).values()].slice(0, 3);
  return `<section class="ssn" aria-label="סיכום ${nm}"><button class="icon" data-act="ssx" aria-label="סגירה">${ic('x')}</button><div class="ssh"><div class="ssf" aria-hidden="true">${pick.map((b, i) => `<span style="--i:${i - (pick.length - 1) / 2}">${cover(b)}</span>`).join('')}</div>
   <div><h2>${over ? `${nm} מאחוריך` : yr ? `${nm} כמעט נגמרה` : `${nm} נגמר היום`}</h2><p class="num">${count(n, 'ספר אחד', 'ספרים')}${pg ? `<br>${nf(pg)} עמודים` : ''}</p></div></div>
   <div class="row wrap">${seen ? '' : `<button class="btn gold g" data-act="ssgo" data-v="${k}">${ic('play')}להציג את ${nm}</button>`}${ssChosen(nx) ? '' : `<button class="btn ${seen ? 'gold ' : ''}g" data-act="gpick" data-v="${nx}">${to}</button>`}</div></section>`;
}
const seasonActions = { ssx: async () => { await ssSet({ x: 1 }); render(); }, ssgo: d => reel(d.v) };
