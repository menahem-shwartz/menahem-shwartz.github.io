/* הרגעים הגדולים: ספר שהסתיים, יעד שהושג, ועיטור חדש. ואותה הצגה גם לפי בקשה, כדי להראות לאחרים.
   השפה אחת בכולם: אולם חשוך, אור חם, הכריכות האמיתיות ומספר בזהב. בלי קונפטי. */
'use strict';
// ההנפשות האלה הן תגובה למשהו שהמשתמש עשה, ולכן הן נשלטות מההגדרות ולא מ"הפחתת תנועה" של הטלפון
const fx = () => S.set.fx !== 'off';
const E_OUT = 'cubic-bezier(.16,.84,.3,1)', E_IO = 'cubic-bezier(.65,.02,.2,1)', E_IN = 'cubic-bezier(.5,0,.85,.4)';

/* ---------- אבק זהב ---------- */
function motes(cv, n = 34) {
  const x = cv.getContext('2d'), D = Math.min(2, devicePixelRatio || 1), L = []; let W, H, raf = 0, last = performance.now(), on = true; const size = () => { W = cv.clientWidth; H = cv.clientHeight; cv.width = W * D; cv.height = H * D; }; size();
  const R = (a, b) => a + Math.random() * (b - a), air = y => ({ k: 0, x: R(0, W), y: y ?? H + 10, vx: R(-7, 7), vy: R(-26, -9), r: R(.6, 2.1), a: R(.15, .6), p: R(0, 6) }); for (let i = 0; i < n; i++) L.push(air(R(0, H)));
  const f = t => {
    if (!on || !cv.isConnected) return; const dt = Math.min(.05, (t - last) / 1000); last = t; x.setTransform(D, 0, 0, D, 0, 0); x.clearRect(0, 0, W, H);
    for (let i = L.length - 1; i >= 0; i--) {
      const m = L[i]; m.x += m.vx * dt; m.y += m.vy * dt; m.p += dt * 2.2; if (!m.k) { if (m.y < -10) L[i] = air(); x.globalAlpha = m.a * (.55 + .45 * Math.sin(m.p)); x.fillStyle = '#F0D79A'; x.beginPath(); x.arc(m.x, m.y, m.r, 0, 7); x.fill(); continue; }
      m.life -= dt; if (m.life <= 0) { L.splice(i, 1); continue; } m.vy += m.g * dt; m.vx *= 1 - m.d * dt; m.vy *= 1 - m.d * dt; x.globalAlpha = Math.min(1, m.life * 1.6); x.fillStyle = m.c;
      if (m.k === 1) { x.beginPath(); x.arc(m.x, m.y, m.r * Math.min(1, m.life + .3), 0, 7); x.fill(); } else { x.save(); x.translate(m.x, m.y); x.rotate(m.p * m.s); x.scale(1, Math.cos(m.p * 3)); x.fillRect(-m.r, -m.r * .45, m.r * 2, m.r * .9); x.restore(); }
    }
    x.globalAlpha = 1; raf = requestAnimationFrame(f);
  }; raf = requestAnimationFrame(f);
  return {
    burst(px, py, q = 40, v = 190) { for (let i = 0; i < q; i++) { const a = R(0, 6.28), s = R(.2, 1) * v; L.push({ k: 1, x: px, y: py, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 30, r: R(.8, 2.6), g: 70, d: 1.9, life: R(.6, 1.5), p: 0, c: ['#F0D79A', '#CFA550', '#FFF3CF'][i % 3] }); } },
    rain(q = 90) { for (let i = 0; i < q; i++) L.push({ k: 2, x: R(0, W), y: R(-H * .7, -10), vx: R(-22, 22), vy: R(60, 170), r: R(3, 6.5), g: 34, d: .5, life: R(3, 5.2), p: R(0, 6), s: R(-1.6, 1.6), c: ['#F0D79A', '#CFA550', '#FFF3CF', '#A799D6', '#B98A34'][i % 5] }); },
    stop() { on = false; cancelAnimationFrame(raf); }
  };
}
const LIGHT = '<div class="beam" aria-hidden="true"></div>';
// מונה מתגלגל: כל ספרה היא גלגל שמסתובב, והעשרות זזות רק כשהאחדות עוברות את התשע.
// set(v) מקבל גם ערך באמצע הדרך, ולכן הגלגל נעצר לרגע על כל מספר
function odo(e, to) {
  const L = String(Math.max(1, Math.round(to))).length; e.classList.add('odo'); e.setAttribute('aria-label', nf(to)); e.innerHTML = Array.from({ length: L }, () => `<i><u>${'01234567890'.split('').map(d => `<s>${d}</s>`).join('')}</u></i>`).join(''); const W = $$('i', e), U = $$('u', e);
  return v => { const n = Math.floor(v), f = v - n, r = f < .35 ? 0 : (q => q * q * (3 - 2 * q))((f - .35) / .65); for (let k = 0; k < L; k++) { const p = 10 ** k, w = Math.floor(n / p), at = w % 10 + (n % p === p - 1 ? r : 0), i = L - 1 - k, on = k === 0 ? 1 : Math.min(1, w + (n % p === p - 1 ? r : 0)); U[i].style.transform = `translateY(${-at / 11 * 100}%)`; W[i].style.width = on * .6 + 'em'; W[i].style.opacity = on; } };
}
// from עד to: מתחיל מהר ונוחת לאט, מספר אחרי מספר, ובסוף פעימת אור
function countUp(e, to, ms = 1900 + Math.min(60, to) * 34, from = 0) {
  const set = odo(e, to), t0 = performance.now(); set(from); const f = t => { if (!e.isConnected) return; const p = Math.min(1, (t - t0) / ms); set(p < 1 ? from + (to - from) * (1 - (1 - p) ** 2.6) : to); if (p < 1) requestAnimationFrame(f); else strike(e); }; requestAnimationFrame(f);
}
// מספר גדול שנפתח כמו כספת: כל הגלגלים מסתובבים, וננעלים אחד אחרי השני מהאלפים ועד האחדות.
// עובד גם להוספה: מ-from ל-to זזים רק הגלגלים שצריך
function wheels(e, from, to, ms, T) {
  const L = String(to).length, a = String(from).padStart(L, '0'), b = String(to), f0 = Math.max(0, [...b].findIndex((d, i) => d !== a[i])); e.classList.add('odo', 'whl'); e.setAttribute('aria-label', nf(to)); e.innerHTML = '';
  for (let i = 0; i < L; i++) {
    if (i && (L - i) % 3 === 0) e.insertAdjacentHTML('beforeend', '<q>,</q>'); const n = (+b[i] - +a[i] + 10) % 10 + (i > f0 || i === f0 && +b[i] === +a[i] && from !== to ? 10 * Math.min(3, i - f0) : 0), w = document.createElement('i'); w.innerHTML = `<u>${Array.from({ length: n + 1 }, (_, k) => `<s>${(+a[i] + k) % 10}</s>`).join('')}</u>`; e.append(w); if (!n) continue;
    const dur = ms * (.42 + .58 * (i - f0 + 1) / (L - f0)), k = [{ transform: 'translateY(0)' }, { transform: `translateY(${-n / (n + 1) * 100}%)` }], o = { duration: dur, easing: 'cubic-bezier(.3,.12,.12,1)', fill: 'both' }, an = T ? T.go(w.firstChild, k, o) : w.firstChild.animate(k, o);
    an.finished.then(() => { if (!e.isConnected || T?.fast) return; w.animate([{ filter: 'brightness(1)' }, { filter: 'brightness(1.7)' }, { filter: 'brightness(1)' }], { duration: 520, easing: 'ease-out' }); buzz(i === L - 1 ? [20, 40, 30] : 9); }).catch(() => {});
  }
}
// "7,391 עמודים" בשורה אחת עם הגלגלים
const pagesUp = (e, to, ms, from = 0) => { e.innerHTML = '<b class="pn"></b> עמודים'; wheels(e.firstChild, from, to, ms); setTimeout(() => { if (e.isConnected) e.textContent = `${nf(to)} עמודים`; }, ms + 600); };
const strike = e => { e.animate([{ transform: 'none', filter: 'brightness(1)' }, { transform: 'scale(1.13)', filter: 'brightness(1.5) drop-shadow(0 0 22px rgba(240,215,154,.8))', offset: .3 }, { transform: 'none', filter: 'brightness(1)' }], { duration: 900, easing: E_OUT }); buzz(14); };
// במה מלאה. כל ההנפשות נבנות עליה, ונגיעה במסך מדלגת לסוף
function openStage(cls, label, html) {
  const el = document.createElement('dialog'); el.className = 'fin ' + cls; el.setAttribute('aria-label', label); el.innerHTML = `<canvas class="fcv" aria-hidden="true"></canvas>${LIGHT}${html}`; $('#toast').classList.remove('on'); document.body.append(el); el.showModal(); $('.fbtn button:last-child', el)?.focus({ preventScroll: true, focusVisible: false });
  const an = [], T = { el, an, done: false, fast: false, mo: fx() ? motes($('.fcv', el)) : { burst() {}, rain() {}, stop() {} } };
  T.go = (e, k, o) => { const a = e.animate(k, { fill: 'both', ...o }); an.push(a); if (T.fast) a.finish(); return a; };
  T.at = (ms, f) => { const c = T.go(el, [{ outlineOffset: '0px' }, { outlineOffset: '0px' }], { duration: Math.max(1, ms) }); c.finished.then(() => { if (el.isConnected) f(); }).catch(() => {}); };
  T.end = () => { if (T.done) return; T.done = true; el.classList.add('end'); };
  T.wait = ms => new Promise(ok => T.at(ms, ok));
  T.skip = () => { T.fast = true; for (const a of [...an]) try { a.finish(); } catch { /* הסתיימה */ } };
  T.close = then => { T.mo.stop(); shFree(); for (const a of an) a.cancel(); el.close(); el.remove(); render(); then?.(); };
  el.addEventListener('cancel', e => { e.preventDefault(); T.close(); });
  el.addEventListener('click', e => { e.stopPropagation(); if (!T.done) return T.skip(); const b = e.target.closest('[data-x]'); if (b) T.close(T.on?.[b.dataset.x]); });
  if (fx()) T.go($('.beam', el), [{ opacity: 0, transform: 'scaleX(.35)' }, { opacity: 1, transform: 'none' }], { duration: 2200, easing: E_OUT });
  return T;
}

/* ---------- ספר שהסתיים ---------- */
// הספר עולה וזורח, נפתח ומדפדף עד המילה "סוף", נסגר, מסתובב סיבוב שלם וקופץ למקום שחיכה לו במדף, עם הכריכה קדימה
async function finishShow(id) {
  const b = book(id), y = yearOf(b); if (!b || !/^\d{4}$/.test(y)) return false; await Promise.all([tones([b]).catch(() => {}), document.fonts.load('700 20px Plex', 'אב').catch(() => {})]);
  const l = yearShelf(y).reverse(), at = l.findIndex(x => x.id === id), n = l.length, s = spineOf(b), now = y === today().slice(0, 4), later = S.books.some(x => x.status === 'later'), days = b.start && b.finish ? dayGap(b.start, b.finish) + 1 : 0, NL = 8, pgs = l.reduce((a, q) => a + (q.pages || 0), 0);
  const cap = k => now ? yearCap(k, y) : `<div class="cap"><span class="cn"><b>${nf(k)}</b><span>${k === 1 ? 'ספר' : 'ספרים'}<br>ב-${y}</span></span></div>`;
  const T = openStage('bk', 'הספר נכנס למדף', `<div class="ftxt"><span>סיימת לקרוא</span><b>${esc(b.title)}</b></div>
   <div class="fshelf"><div class="cvs">${l.map(coverBtn).join('')}</div><span class="plank"><i></i></span><div id="fcap">${cap(n - 1)}</div>${pgs ? `<p class="fpg num">${nf(pgs - (b.pages || 0))} עמודים</p>` : ''}</div>
   <div class="fbk"><div class="halo"></div><div class="f3"><div class="fback" style="background:${s.c}"></div><div class="fblock"><div class="fend"><b>סוף</b>${b.pages ? `<span>${nf(b.pages)} עמודים</span>` : ''}${days > 1 ? `<span>ב-${nf(days)} ימים</span>` : ''}${b.rating ? `<em>${'★'.repeat(b.rating)}${b.rating % 1 ? '½' : ''}</em>` : ''}</div></div><div class="fedge"></div>${'<div class="leaf"><i></i><i class="r"></i></div>'.repeat(NL)}
     <div class="fcover"><div class="ff">${cover(b)}<i class="sheen"></i></div><div class="fins" style="background:${s.c}"></div></div><div class="fs sp s${s.s}" style="${spineCss(s)}">${spineB(b, s)}</div></div></div>
   <div class="fbtn">${later && now ? '<button class="btn gold" data-x="next">מה לקרוא עכשיו?</button>' : ''}<button class="btn" data-x="done">סיום</button></div>`), { el, go } = T; T.on = { next: () => A.pick() };
  const slot = $$('.fshelf .cvb', el)[at], sc = $('.fshelf .cvs', el), bk = $('.fbk', el), f3 = $('.f3', el), W = bk.offsetWidth, H = bk.offsetHeight, th = Math.min(54, Math.max(24, s.w / s.h * H * .7));
  const q = sc.getBoundingClientRect(), r0 = slot.getBoundingClientRect(); sc.scrollLeft += r0.left + r0.width / 2 - q.left - q.width / 2;
  const r = slot.getBoundingClientRect(), z = bk.getBoundingClientRect(), dx = r.left + r.width / 2 - z.left - W / 2, dy = r.top + r.height / 2 - z.top - H / 2, mag = 1500 / (1500 - th / 2), sx = r.width / W / mag, sy = r.height / H / mag;
  f3.style.cssText = `--th:${th}px;--bw:${W}px`; $('.fs', el).style.cssText += `;width:${th}px;height:${H}px;--k:${H / s.h}`;
  const land = () => { slot.style.visibility = ''; bk.style.visibility = 'hidden'; $('#fcap', el).innerHTML = cap(n); if (fx() && !T.fast) { countUp($('.cn b', el), n, 1100, n - 1); if (pgs) pagesUp($('.fpg', el), pgs, 3000, pgs - (b.pages || 0)); } else if (pgs) $('.fpg', el).textContent = `${nf(pgs)} עמודים`; };
  slot.style.visibility = 'hidden'; if (!fx()) { land(); T.end(); return true; }
  const D = 9000, K = (t, st, e) => ({ offset: t / D, ...st, ...(e ? { easing: e } : {}) }), all = (e, k) => go(e, k, { duration: D }), P = (x, y1, rx, ry, k) => ({ transform: `perspective(1500px) translateX(${x}px) translateY(${y1}px) rotateX(${rx}deg) rotateY(${ry}deg) scale(${k})` });
  // הגוף כולו
  all(f3, [K(0, P(0, innerHeight * .75, 26, 34, .62), E_OUT), K(1500, P(0, 0, 3, -13, 1), 'ease-in-out'), K(2350, P(0, -6, 2, 7, 1.03), E_IO), K(3400, P(-W * .46, 0, 14, 5, .98), 'ease-in-out'), K(5200, P(-W * .46, -5, 11, -3, 1), E_IO), K(6080, P(0, 0, 2, -11, 1), 'ease-in-out'), K(6150, P(0, 0, 1, -13, 1), 'cubic-bezier(.55,.05,.3,1)'), K(7750, P(0, 0, 0, -360, 1)), K(D, P(0, 0, 0, -360, 1))]);
  const cov = $('.fcover', el), turn = a => ({ transform: `translateZ(calc(var(--th)/2)) rotateY(${a}deg)` });
  all(cov, [K(0, turn(0)), K(2450, turn(0), E_IO), K(3350, turn(171), 'linear'), K(5330, turn(171), E_IO), K(6080, turn(0)), K(D, turn(0))]);
  $$('.leaf', el).forEach((p, i) => { const zed = `translateZ(calc(var(--th)/2 - ${1 + i * .35}px))`, a = 168 - i * 1.7, st = v => ({ transform: `${zed} rotateY(${v}deg)` }), o = 2850 + i * 165, c = 4850 + (NL - 1 - i) * 42; all(p, [K(0, st(0)), K(o, st(0), 'cubic-bezier(.45,.05,.35,1)'), K(o + 720, st(a), 'linear'), K(c, st(a), 'cubic-bezier(.5,.05,.3,1)'), K(c + 470, st(0)), K(D, st(0))]); });
  // הכתוביות, הזוהר והברק
  all($('.halo', el), [K(0, { opacity: 0, transform: 'scale(.3)' }, E_OUT), K(1500, { opacity: 1, transform: 'scale(1)' }, 'ease-in-out'), K(2300, { opacity: .75, transform: 'scale(1.22)' }, 'ease-in-out'), K(6200, { opacity: .7, transform: 'scale(1)' }, 'ease-in'), K(7100, { opacity: 0, transform: 'scale(.5)' }), K(D, { opacity: 0, transform: 'scale(.5)' })]);
  go($('.sheen', el), [{ transform: 'translateX(150%) skewX(-18deg)' }, { transform: 'translateX(-220%) skewX(-18deg)' }], { duration: 1000, delay: 1250, easing: 'ease-in-out' });
  go($('.ftxt', el), [{ opacity: 0, transform: 'translateY(18px)' }, { opacity: 1, transform: 'none' }], { duration: 900, delay: 900, easing: E_OUT }); $$('.fend>*', el).forEach((e, i) => go(e, [{ opacity: 0, transform: 'translateY(9px)' }, { opacity: 1, transform: 'none' }], { duration: 520, delay: 3850 + i * 190, easing: E_OUT }));
  go($('.fshelf', el), [{ opacity: 0, transform: 'translateY(46px)' }, { opacity: 1, transform: 'none' }], { duration: 900, delay: 5850, easing: E_OUT }); go(slot, [{ width: '0px' }, { width: r.width + 'px' }], { duration: 760, delay: 6650, easing: E_IO });
  // הקפיצה: עלייה קטנה, קשת אל מעל המקום, נחיתה והתייצבות
  const B = (px, py, k, rot = 0) => ({ transform: `translate(${px}px,${py}px) rotate(${rot}deg) scale(${1 + (sx - 1) * k},${1 + (sy - 1) * k})` }), up = -Math.max(26, H * .13);
  const fly = all(bk, [K(0, B(0, 0, 0)), K(6900, B(0, 0, 0), 'cubic-bezier(.3,0,.4,1)'), K(7420, B(dx * .18, up, .3, 2), 'cubic-bezier(.45,.05,.5,1)'), K(8020, B(dx, dy - r.height * .62, 1, -2.5), E_IN), K(8330, B(dx, dy, 1), 'cubic-bezier(.2,.7,.4,1)'), K(8500, B(dx, dy - 10, 1, .8), 'cubic-bezier(.6,0,.8,.4)'), K(8680, B(dx, dy, 1)), K(D, B(dx, dy, 1))]);
  [-1, 1].forEach(d => { for (let i = 1; i < 4; i++) { const e = $$('.fshelf .cvb', el)[at + d * i]; if (e) go(e, [{ transform: 'none' }, { transform: `translateX(${-d * (7 - i * 1.8)}px) rotate(${-d * (2.2 - i * .6)}deg)`, offset: .35, easing: 'cubic-bezier(.3,.6,.4,1)' }, { transform: 'none' }], { duration: 620, delay: 8310 + i * 22, fill: 'none' }); } });
  T.at(1350, () => { if (!T.done) T.mo.burst(innerWidth / 2, z.top + H / 2, 46, 230); }); T.at(8330, () => { T.mo.burst(r.left + r.width / 2, r.bottom - 6, 54, 170); buzz([16, 40, 10]); });
  fly.finished.then(() => { land(); T.end(); $('.plank i', el).animate([{ transform: 'scaleX(0)', opacity: 1 }, { transform: 'scaleX(1)', opacity: 1, offset: .6 }, { transform: 'scaleX(1)', opacity: 0 }], { duration: 1300, easing: E_OUT }); }).catch(() => {});
  return true;
}

/* ---------- יעדים והישגים ---------- */
// המסך נבנה לפי מה שהושג: שנה, חודש, או עיטור. מה שהושג באותו רגע ופחות גדול מוצג בשורה קטנה
function celebrate(l) {
  const rank = h => h.goal && h.share?.length === 4 ? 0 : h.goal && h.share ? 1 : h.goal ? 2 : h.lv ? 3 : 4; l = [...l].sort((a, b) => rank(a) - rank(b)); const a = l[0], kind = rank(a), rest = l.slice(1), key = kind < 2 && !a.pg ? a.share : '';
  if (key) return reel(key, a, rest); const md = medal(a.b || { t: 1, top: true, tiers: [a.goal ? '✓' : level().i + 1] });
  const T = openStage('md', a.t, `<div class="chm"><div class="halo"></div><svg class="forge" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="48" pathLength="1"/></svg><div class="coin">${md}<i class="glint"></i></div></div><div class="cht"><span>${a.goal ? 'היעד הושג' : a.lv ? 'דרגה חדשה' : 'עיטור חדש'}</span><b>${esc(a.t.replace('דרגה חדשה: ', ''))}</b><p>${esc(a.s)}</p>${also(rest)}</div><div class="fbtn"><button class="btn gold" data-x="all">לכל ההישגים</button><button class="btn" data-x="done">סיום</button></div>`), { el, go } = T; T.on = { all: () => A.allbadges() };
  if (!fx()) return T.end();
  // קו של אור חורט את הטבעת, ואז העיטור מתגלה בחצי סיבוב אחד איטי
  go($('.forge circle', el), [{ strokeDashoffset: 1, opacity: 1 }, { strokeDashoffset: 0, opacity: 1 }], { duration: 1300, delay: 250, easing: E_IO }); go($('.forge', el), [{ opacity: 1 }, { opacity: 0 }], { duration: 700, delay: 2100 });
  go($('.coin', el), [{ transform: 'perspective(900px) rotateY(-96deg) scale(.94)', opacity: 0 }, { opacity: 1, offset: .15 }, { transform: 'perspective(900px) rotateY(0) scale(1)', opacity: 1 }], { duration: 1500, delay: 1250, easing: E_OUT }); go($('.halo', el), [{ opacity: 0, transform: 'scale(.3)' }, { opacity: 1, transform: 'scale(1)' }], { duration: 1600, delay: 1300, easing: E_OUT });
  go($('.glint', el), [{ transform: 'translateX(160%) skewX(-18deg)' }, { transform: 'translateX(-260%) skewX(-18deg)' }], { duration: 1100, delay: 2350, easing: 'ease-in-out' }); riseText(T, $('.cht', el), 1900); const pm = /^([\d,]+) עמודים/.exec(a.s || ''); if (pm) T.at(2050, () => { if (!T.fast) { const e = $('.cht p', el), to = +pm[1].replace(/,/g, ''), tail = a.s.slice(pm[0].length); e.innerHTML = `<span class="num"></span>${esc(tail)}`; pagesUp(e.firstChild, to, 3000); } }); T.at(1550, () => buzz([14, 60, 22])); T.at(2500, () => { const c = $('.coin', el).getBoundingClientRect(); T.mo.burst(c.left + c.width / 2, c.top + c.height / 2, 34, 200); }); T.at(pm ? 5000 : 3200, T.end);
}
const also = r => r.length ? `<div class="alsos">${r.slice(0, 3).map(x => `<span>${esc(x.t)}</span>`).join('')}</div>` : '';
const riseText = (T, e, d) => [...e.children].forEach((c, i) => T.go(c, [{ opacity: 0, transform: 'translateY(20px)' }, { opacity: 1, transform: 'none' }], { duration: 700, delay: d + i * 130, easing: E_OUT }));

/* ---------- ההצגה של חודש או שנה ---------- */
// שנה: טיסה דרך מסדרון של כל הכריכות לפי הסדר, עם מונה שרץ, ובסוף הן נאספות לארון אחד.
// חודש (או שנה עם מעט ספרים): כל ספר מגיע אל האור לרגע, ונכנס למקומו על המדף.
// a: היעד שהושג. בלעדיו זו הצגה לפי בקשה
async function reel(key, a = null, rest = []) {
  const yr = key.length === 4, l = shList(key), n = l.length; if (!n) return toast('עוד אין כאן ספרים להציג');
  const nm = yr ? key : mName(key), pg = l.reduce((q, b) => q + (b.pages || 0), 0), g = perGoal(key), left = g - n, now = today().startsWith(key), facts = [g && (left < 0 ? `${left === -1 ? 'ספר אחד' : nf(-left)} מעבר ליעד` : !left ? 'היעד הושג' : now ? `עוד ${left === 1 ? 'ספר אחד' : nf(left)} ליעד` : '')].filter(Boolean).join(' · ');
  const T = openStage('rl', a?.t || `${nm}: ${count(n, 'ספר אחד', 'ספרים')}`, `<div class="rint"><span>${a ? 'היעד הושג' : yr ? 'השנה שלי בספרים' : 'החודש שלי בספרים'}</span><b>${nm}</b></div><div class="cam" aria-hidden="true"><div class="wld"></div></div><div class="fog"></div>
   <div class="rmid"><b class="num">0</b><span></span><em class="num"></em></div><div class="rhead"><b class="num">${nf(n)}</b><div><b>${n === 1 ? 'ספר' : 'ספרים'} ${yr ? `ב-${key}` : `ב${nm}`}</b><span>${pg ? `<em class="num">${nf(pg)} עמודים</em>` : ''}${facts ? `<em>${pg ? ' · ' : ''}${facts}</em>` : ''}</span></div></div><div class="rpg"><div class="halo"></div><span>${n === 1 ? 'ספר אחד, ובו' : `${nf(n)} ספרים, ובהם`}</span><b></b><span>עמודים</span></div><div class="rwall"></div><div class="rcap"><b></b><span></span></div><i class="sweep"></i>${also(rest)}
   <div class="fbtn"><button class="btn gold" data-x="share">${ic('share')}שיתוף</button><button class="btn" data-x="done">סיום</button></div>`), { el, go } = T; T.on = { share: () => cardSheet(key) };
  const fly = yr && n > 7, wall = $('.rwall', el), W = wall.clientWidth, H = wall.clientHeight, gap = n > 40 ? 6 : n > 15 ? 8 : 12, pad = n > 40 ? 12 : n > 15 ? 22 : 34, F = fitRows(n, W - 16, H, gap, pad, yr ? 118 : 150), intro = $('.rint', el), head = $('.rhead', el);
  // בזמן שהכותרת מופיעה, הכריכות מוכנות ברקע
  if (fx()) { riseText(T, intro, 200); } else intro.style.opacity = 0;
  const size = Math.max(F.w, Math.min(innerWidth * (fly ? .44 : .5), 210) * (n > 80 ? .6 : 1)), [cv] = await Promise.all([Promise.all(l.map(b => coverCanvas(b, size))), fx() ? T.wait(1700) : 0]); if (!el.isConnected) return;
  const step = Math.min(H / F.rows, F.w * 1.5 + pad), top = (H - step * F.rows) / 2, pos = l.map((_, i) => { const r = Math.floor(i / F.cols), c = i % F.cols, inR = F.rows === 1 ? n : F.cols; return [W / 2 + (inR * (F.w + gap) - gap) / 2 - (c + 1) * F.w - c * gap, top + step * (r + 1) - pad * .42 - F.w * 1.5]; });
  wall.innerHTML = Array.from({ length: F.rows }, (_, r) => `<span class="plank" style="top:${(top + step * (r + 1) - pad * .42).toFixed(1)}px;height:${Math.max(3.5, pad * .22).toFixed(1)}px"></span>`).join('') + '<i class="veil"></i>'; const planks = $$('.plank', wall);
  const place = i => { const c = cv[i], [x, y] = pos[i]; c.className = 'rc'; c.style.cssText = `left:${x.toFixed(1)}px;top:${y.toFixed(1)}px;width:${F.w.toFixed(1)}px;height:${(F.w * 1.5).toFixed(1)}px`; wall.append(c); return c; };
  const wr = wall.getBoundingClientRect(), box = { left: wr.left, right: wr.right, width: wr.width, top: wr.top + pos[0][1], bottom: wr.top + top + step * F.rows, height: 0 }; box.height = box.bottom - box.top;
  const view = wallView(T, { l, cv, w: F.w, box, at: pos.map(([x, y]) => [x + wr.left, y + wr.top]), planks: Array.from({ length: F.rows }, (_, r) => ({ y: wr.top + top + step * (r + 1) - pad * .42, h: Math.max(3.5, pad * .22) })) });
  if (!fx()) { wall.remove(); view.still(); view.zoom(); el.classList.add('still'); return T.end(); }
  const out = go(intro, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(1.5)' }], { duration: 650, easing: 'ease-in' }), mid = $('.rmid', el), num = $('b', mid), lab = $('span', mid);
  planks.forEach((p, i) => go(p, [{ transform: 'scaleX(0)', opacity: 0 }, { transform: 'scaleX(1)', opacity: 1 }], { duration: 900, delay: fly ? 1e6 : 250 + i * 110, easing: E_OUT })); if (fly) wall.hidden = true;
  // הרגע של העמודים: הבמה מתרוקנת, והמספר ננעל ספרה אחרי ספרה
  const vault = async () => {
    if (!pg) return; const v = $('.rpg', el), t = yr ? 4600 : 3600; $('b', v).style.fontSize = `min(25vw, ${(86 / (String(pg).length * .6 + (pg > 999 ? .28 : 0))).toFixed(1)}vw, 150px)`; go(v, [{ opacity: 0, transform: 'scale(.82)' }, { opacity: 1, transform: 'none' }], { duration: 900, easing: E_OUT }); go($('.halo', v), [{ opacity: 0, transform: 'scale(.25)' }, { opacity: .85, transform: 'scale(1)' }], { duration: t + 500, easing: 'cubic-bezier(.6,0,.4,1)' }); wheels($('b', v), 0, pg, t, T);
    await T.wait(t); if (!el.isConnected) return; if (!T.fast) { strike($('b', v)); T.mo.burst(innerWidth / 2, innerHeight * .45, 60, 300); } await T.wait(1500); if (!el.isConnected) return; go(v, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: `translateY(${-innerHeight * .3}px) scale(.35)` }], { duration: 800, easing: E_IO }); await T.wait(450);
  };
  if (fly) {
    // ---- הטיסה. מעל 72 ספרים נבחר מדגם שווה, והמונה סופר את כולם
    const m = Math.min(n, 72), pick = Array.from({ length: m }, (_, i) => Math.round(i * (n - 1) / (m - 1))), wld = $('.wld', el), Z = m > 30 ? 92 : 130, w = Math.min(innerWidth * .44, 210, innerHeight * .24), far = 700, end = far + m * Z - 90, X = Math.min(innerWidth * .5 + w * .06, 430)
      // המסלול מחולק לקטעים. בכל קטע המבט מחליק לאורך קיר אחד, ולכן רוב הספרים של אותו קטע תלויים שם
      , nf0 = m < 10 ? 1 : m < 24 ? 2 : m <= 60 ? 3 : 4, mids = Array.from({ length: nf0 }, (_, q) => Math.round(m * (q + .78) / (nf0 + .35))), cut = mids.map(c => c - 4), wallAt = i => { let q = -1; for (const c of cut) if (i >= c) q++; return q % 2 ? -1 : 1; }, sides = [], rows = [], cn = { 1: 0, [-1]: 0 };
    for (let i = 0; i < m; i++) { const s = i % 4 === 3 ? -wallAt(i) : wallAt(i); sides.push(s); rows.push(cn[s]++ % 2 ? 1 : -1); } const side = i => sides[i], row = i => rows[i];
    pick.forEach((k, i) => { const c = cv[k]; c.className = 'fc'; c.style.cssText = `width:${w}px;height:${w * 1.5}px;margin:${-w * .75}px 0 0 ${-w / 2}px;transform:translate3d(${side(i) * X}px,${row(i) * w * .82}px,${-far - i * Z}px) rotateY(${-side(i) * 62}deg)`; wld.append(c); });
    // כמה תחנות בדרך: המבט פונה פעם ימינה ופעם שמאלה, ומתעכב על הספר שקיבל שם את הדירוג הגבוה ביותר
    const EYE = 620, d0 = X * 1.65, stops = mids.map(c => [0, 1, -1, 2, -2, 3].map(v => c + v).filter(i => i > 1 && i < m - 1 && side(i) === wallAt(c)).sort((a, b) => (l[pick[b]].rating || 0) - (l[pick[a]].rating || 0) || Math.abs(a - c) - Math.abs(b - c))[0]).filter(i => i !== undefined);
    const sm = v => { v = Math.min(1, Math.max(0, v)); return v * v * (3 - 2 * v); }, look = z => { let W = 0, yaw = 0, tilt = 0, sum = 0, w1 = wallAt(-1);
      // ההחלקה: הזווית עוברת ברכות מצד לצד בגבולות הקטעים, ומתיישרת בהתחלה ובסוף
      let sway = w1; for (const c of cut) sway += (wallAt(c) - wallAt(c - 1)) * sm((z - (far + (c - 2.5) * Z + EYE - d0)) / (3.2 * Z)); const G = sm((z - 260) / 620) * sm((end - 120 - z) / 640), glide = sway * 33 / 57.3 * G; for (const i of stops) { const u = (z - (far + i * Z + EYE - d0)) / X, k = u < 0 ? sm((u + 1.75) / 1.35) : 1 - sm((u - .1) / 1.05); if (k <= 0) continue; const d = Math.max(30, d0 - u * X); W = Math.max(W, k); yaw += side(i) * Math.atan(X / d) * k; sum += k; tilt -= Math.atan(row(i) * w * .82 / Math.hypot(X, d)) * k * .92; cv[pick[i]].classList.add('hot'); } sum = Math.min(1, sum); yaw += glide * (1 - sum); return { W, G: Math.max(W, G * Math.min(1, Math.abs(sway) * 1.2)), yaw: yaw * 57.3, tilt: tilt * 57.3 }; };
    // הספרים שמתמקדים בהם מקבלים כריכה חדה יותר
    for (const i of stops) { const o = cv[pick[i]]; coverCanvas(l[pick[i]], w * 1.75).then(c => { if (o.parentNode !== wld) return; c.className = o.className; c.style.cssText = o.style.cssText; o.replaceWith(c); }).catch(() => {}); }
    // המהירות תלויה במקום: יציאה רכה, האטה ליד כל תחנה, ועצירה רכה. מזה נבנית טבלה של זמן מול מרחק
    const NS = 900, tb = [0]; let free = 0; for (let q = 1; q <= NS; q++) { const z = (q - .5) / NS * end, v = Math.min(1, .14 + z / 420, .1 + (end - z) / 520), { W, G } = look(z); free += 1 / v; tb.push(tb[q - 1] + 1 / (v * (1 - .84 * W * W) * (1 - .16 * G))); }
    const ms = (2800 + m * 70) * tb[NS] / free, zAt = p => { const t = p * tb[NS]; let a = 0, b = NS; while (b - a > 1) { const c = a + b >> 1; if (tb[c] <= t) a = c; else b = c; } return (a + (t - tb[a]) / (tb[b] - tb[a])) / NS * end; }, KF = Math.round(ms / 50), fr = Array.from({ length: KF + 1 }, (_, i) => { const z = zAt(i / KF); return { z, ...look(z) }; });
    const cam = go(wld, fr.map(f => ({ transform: `translateZ(${EYE}px) rotateX(${f.tilt.toFixed(3)}deg) rotateY(${f.yaw.toFixed(3)}deg) translate3d(0,0,${(f.z - EYE).toFixed(2)}px)` })), { duration: ms }), low = innerHeight * .345, em = $('em', mid);
    go(mid, fr.map(f => ({ transform: `translateY(${(low * f.G).toFixed(1)}px) scale(${(1 - .27 * f.G).toFixed(3)})` })), { duration: ms }); go($('.fog', el), fr.map((f, i) => ({ opacity: Math.min(1, i / 10) * (1 - .97 * f.G) })), { duration: ms }); go(mid, [{ opacity: 0 }, { opacity: 1 }], { duration: 700, delay: 250 }); go($('.cam', el), [{ opacity: 0 }, { opacity: 1 }], { duration: 700 });
    const set = odo(num, n); let was = ''; const tick = () => { if (!el.isConnected || !wld.isConnected) return; const p = cam.effect.getComputedTiming().progress ?? 1, z = zAt(Math.min(1, p)), u = Math.max(0, Math.min(m, (z - far + 420) / Z + 1)), i = Math.floor(u), q = i >= m ? n : i ? pick[i - 1] + 1 + (pick[i] - pick[i - 1]) * (u - i) : u, k = i >= m ? n : i ? pick[i - 1] + 1 : 0; set(q); const mo = k ? MONF[+l[k - 1].finish.slice(5, 7) - 1] : MONF[+l[0].finish.slice(5, 7) - 1]; if (mo !== was) { was = mo; lab.textContent = mo; const mp = l.filter(b => MONF[+b.finish.slice(5, 7) - 1] === mo).reduce((v, b) => v + (b.pages || 0), 0); em.textContent = mp ? `${nf(mp)} עמודים` : ''; if (!T.fast) lab.animate([{ opacity: .1, transform: 'translateY(7px)' }, { opacity: 1, transform: 'none' }], { duration: 300, easing: 'ease-out' }); } if (p < 1) requestAnimationFrame(tick); }; tick();
    await T.wait(ms - 260); if (!el.isConnected) return; set(n); if (!T.fast) strike(num); go($('.cam', el), [{ opacity: 1 }, { opacity: 0 }], { duration: 750, easing: 'ease-in' }); go($('.fog', el), [{ opacity: 1 }, { opacity: 0 }], { duration: 500 }); await T.wait(1000); if (!el.isConnected) return; wld.remove();
    // ---- כל הכריכות מגיעות מאחורי הצופה ומתיישבות בארון
    go(mid, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: `translateY(${-innerHeight * .2}px) scale(.6)` }], { duration: 700, easing: E_IO }); await T.wait(560); await vault(); if (!el.isConnected) return; await view.play();
  } else {
    // ---- ספר אחר ספר
    const cap = $('.rcap', el), D = n <= 4 ? 2100 : n <= 8 ? 1550 : Math.max(560, 12500 / n), w = Math.min(innerWidth * .5, 210, innerHeight * .27), cx = innerWidth / 2 - wr.left - w / 2, cy = innerHeight * .44 - wr.top - w * .75; const hn = $('b', head), set = odo(hn, n), roll = (a, z) => { const t0 = performance.now(), f = t => { if (!el.isConnected || T.fast) return; const p = Math.min(1, (t - t0) / 750); set(a + (z - a) * p); if (p < 1) requestAnimationFrame(f); }; f(t0); }; set(0); const gem = $('div span', head); gem.style.opacity = 0; go(head, [{ opacity: 0 }, { opacity: 1 }], { duration: 700 }); const veil = go($('.veil', el), [{ opacity: 0 }, { opacity: 1 }], { duration: 500 }); await T.wait(450);
    for (let i = 0; i < n; i++) {
      if (!el.isConnected) return; const c = place(i), k = w / F.w, ox = cx - pos[i][0] + (w - F.w) / 2, oy = cy - pos[i][1] + (w - F.w) * .75, at = (x, y, s, ry) => `perspective(1100px) translate(${x}px,${y}px) scale(${s}) rotateY(${ry}deg)`; c.style.zIndex = 5 + i;
      go(c, [{ transform: at(ox, oy + 40, k * .35, 75), opacity: 0, easing: E_OUT }, { transform: at(ox, oy, k, -6), opacity: 1, offset: .36, easing: 'linear' }, { transform: at(ox, oy, k * 1.03, 5), opacity: 1, offset: .64, easing: E_IO }, { transform: at(0, 0, 1, 0), opacity: 1 }], { duration: D * 1.35 });
      $('b', cap).textContent = l[i].title; $('span', cap).textContent = l[i].author || ''; go(cap, [{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none', offset: .25 }, { opacity: 1, offset: .75 }, { opacity: 0 }], { duration: D }); T.at(D * .3, () => roll(i, i + 1)); if (i) cv[i - 1].style.zIndex = 1; await T.wait(D);
    }
    await T.wait(D * .35); if (!el.isConnected) return; set(n); if (!T.fast) strike(hn); if (pg) { go(wall, [{ opacity: 1 }, { opacity: .13 }], { duration: 500 }); await T.wait(700); await vault(); if (!el.isConnected) return; go(wall, [{ opacity: .13 }, { opacity: 1 }], { duration: 900 }); } go(gem, [{ opacity: 0 }, { opacity: 1 }], { duration: 800, delay: 300 }); cv.forEach(c => { c.style.zIndex = 1; }); veil.cancel(); go($('.veil', el), [{ opacity: 1 }, { opacity: 0 }], { duration: 900 });
  }
  if (!el.isConnected) return;
  // ---- הסיום: הכותרת, ואור שעובר על כל הארון
  if (fly) go(head, [{ opacity: 0, transform: 'translateY(16px)' }, { opacity: 1, transform: 'none' }], { duration: 800, easing: E_OUT }); go($('.sweep', el), [{ transform: 'translateX(130%) skewX(-16deg)' }, { transform: 'translateX(-230%) skewX(-16deg)' }], { duration: 1700, delay: 250, easing: 'ease-in-out' });
  const wb = box; T.at(300, () => { if (!T.fast) for (const f of [.2, .5, .8]) T.mo.burst(wb.left + wb.width * f, wb.top + wb.height * .5, 22, 210); }); await T.wait(900); if (!el.isConnected) return; if (!fly) { await T.wait(700); view.still(); } wall.remove(); out.cancel(); intro.style.opacity = 0; await T.wait(1100); if (!el.isConnected) return; view.zoom(); T.end();
}

/* ---------- היעד היומי: רגע קצר שלא עוצר את הקריאה ---------- */
function dayPop() {
  const n = daySum(today()), g = S.set.goalDay, st = streak(), e = document.createElement('button'); $('.dpop')?.remove(); e.className = 'dpop'; e.setAttribute('role', 'status');
  e.innerHTML = `<canvas aria-hidden="true"></canvas><span class="dr">${ring(g, g, 29, 6)}<svg class="ck" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12.500l4 4 8-9" pathLength="1"/></svg></span><span><b>היעד של היום הושג</b><span>${nf(n)} ${unit()}${st > 1 ? ` · ${nf(st)} ימים ברצף` : ''}</span></span>`; document.body.append(e); buzz([12, 40, 12]);
  const bye = () => { if (e.dataset.x) return; e.dataset.x = 1; if (!fx()) return e.remove(); e.animate([{ transform: 'translate(-50%,0)', opacity: 1 }, { transform: 'translate(-50%,-140%)', opacity: 0 }], { duration: 420, easing: 'ease-in', fill: 'both' }).finished.then(() => e.remove(), () => e.remove()); }; e.onclick = bye; setTimeout(bye, 4200); if (!fx()) return;
  e.animate([{ transform: 'translate(-50%,-150%)' }, { transform: 'translate(-50%,8px)', offset: .7 }, { transform: 'translate(-50%,0)' }], { duration: 720, easing: E_OUT }); const c = 2 * Math.PI * 29; $('.fg', e).animate([{ strokeDasharray: `0 ${c}` }, { strokeDasharray: `${c} ${c}` }], { duration: 1050, delay: 450, fill: 'both', easing: E_IO }); $('.ck path', e).animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: 380, delay: 1450, fill: 'both', easing: 'ease-out' });
  $('.dr', e).animate([{ transform: 'scale(1)' }, { transform: 'scale(1.22)' }, { transform: 'scale(1)' }], { duration: 480, delay: 1420, easing: 'ease-out' }); const m = motes($('canvas', e), 0); setTimeout(() => { if (!e.isConnected) return; const q = $('.dr', e).getBoundingClientRect(), z = e.getBoundingClientRect(); m.burst(q.left + q.width / 2 - z.left, q.top + q.height / 2 - z.top, 34, 150); }, 1480);
}
