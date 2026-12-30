/* הרגעים הגדולים: ספר שהסתיים, יעד שהושג, ועיטור חדש. ואותה הצגה גם לפי בקשה, כדי להראות לאחרים.
   השפה אחת בכולם: אולם חשוך, אור חם, הכריכות האמיתיות ומספר בזהב. בלי קונפטי. */
'use strict';
// ההנפשות האלה הן תגובה למשהו שהמשתמש עשה, ולכן הן נשלטות מההגדרות ולא מ"הפחתת תנועה" של הטלפון
const fx = () => S.set.fx !== 'off';
const E_OUT = 'cubic-bezier(.16,.84,.3,1)', E_IO = 'cubic-bezier(.65,.02,.2,1)', E_IN = 'cubic-bezier(.5,0,.85,.4)';

/* ---------- אבק זהב ---------- */
function motes(cv, n = 34) {
  const x = cv.getContext('2d'), D = Math.min(2, devicePixelRatio || 1), L = []; let W, H, raf = 0, last = performance.now(), on = true, fl = 0, rest = false, clean = false; const size = () => { W = cv.clientWidth; H = cv.clientHeight; cv.width = W * D; cv.height = H * D; }; size();
  const R = (a, b) => a + Math.random() * (b - a), air = y => ({ k: 0, x: R(0, W), y: y ?? H + 10, vx: R(-7, 7), vy: R(-26, -9), r: R(.6, 2.1), a: R(.15, .6), p: R(0, 6) }); for (let i = 0; i < n; i++) L.push(air(R(0, H)));
  const f = t => {
    if (!on || !cv.isConnected) return; const dt = Math.min(.05, (t - last) / 1000); last = t; if (rest) { for (let i = L.length - 1; i >= 0; i--) if (!L[i].k) L.splice(i, 1); if (!L.length) { if (!clean) x.clearRect(0, 0, cv.width, cv.height); clean = true; raf = requestAnimationFrame(f); return; } } clean = false; x.setTransform(D, 0, 0, D, 0, 0); x.clearRect(0, 0, W, H);
    for (let i = L.length - 1; i >= 0; i--) {
      const m = L[i]; m.x += m.vx * dt; m.y += m.vy * dt; m.p += dt * 2.2; if (!m.k) { if (fl > .02) { const g = Math.min(.12, fl * dt * .85); m.x += (m.x - W / 2) * g; m.y += (m.y - H * .46) * g; m.r = Math.min(3.4, m.r * (1 + g * .55)); if (m.x < -8 || m.x > W + 8 || m.y > H + 8 || m.y < -8) { L[i] = Object.assign(air(), { x: W / 2 + R(-W * .3, W * .3), y: H * .46 + R(-H * .2, H * .2), r: R(.5, 1.3) }); } } else if (m.y < -10) L[i] = air(); x.globalAlpha = m.a * (.55 + .45 * Math.sin(m.p)); x.fillStyle = '#F0D79A'; x.beginPath(); x.arc(m.x, m.y, m.r, 0, 7); x.fill(); continue; }
      m.life -= dt; if (m.life <= 0) { L.splice(i, 1); continue; } m.vy += m.g * dt; m.vx *= 1 - m.d * dt; m.vy *= 1 - m.d * dt; x.globalAlpha = Math.min(1, m.life * 1.6); x.fillStyle = m.c;
      if (m.k === 1) { x.beginPath(); x.arc(m.x, m.y, m.r * Math.min(1, m.life + .3), 0, 7); x.fill(); } else { x.save(); x.translate(m.x, m.y); x.rotate(m.p * m.s); x.scale(1, Math.cos(m.p * 3)); x.fillRect(-m.r, -m.r * .45, m.r * 2, m.r * .9); x.restore(); }
    }
    x.globalAlpha = 1; raf = requestAnimationFrame(f);
  }; raf = requestAnimationFrame(f);
  return {
    burst(px, py, q = 40, v = 190) { for (let i = 0; i < q; i++) { const a = R(0, 6.28), s = R(.2, 1) * v; L.push({ k: 1, x: px, y: py, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 30, r: R(.8, 2.6), g: 70, d: 1.9, life: R(.6, 1.5), p: 0, c: ['#F0D79A', '#CFA550', '#FFF3CF'][i % 3] }); } },
    rain(q = 90) { for (let i = 0; i < q; i++) L.push({ k: 2, x: R(0, W), y: R(-H * .7, -10), vx: R(-22, 22), vy: R(60, 170), r: R(3, 6.5), g: 34, d: .5, life: R(3, 5.2), p: R(0, 6), s: R(-1.6, 1.6), c: ['#F0D79A', '#CFA550', '#FFF3CF', '#A799D6', '#B98A34'][i % 5] }); },
    flow(v) { fl = v; }, rest() { rest = true; },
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
  const b = book(id), y = yearOf(b); if (!b || !/^\d{4}$/.test(y)) return false; const [dk] = await Promise.all([deskReady(1500), tones([b]).catch(() => {}), document.fonts.load('700 20px Plex', 'אב').catch(() => {})]);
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
  let DK = false; if (dk) try { const pv = l.filter(x => x.id !== id).slice(at < 7 ? 0 : at - 7).slice(0, 7), [cb, ...pcv] = await Promise.all([b, ...pv].map(x => coverCanvas(x, W * 1.4))); if (!el.isConnected) return true; deskFinish(T, dk, { b, prev: pv, cb, pcv, rect: { x: z.left + W / 2, y: z.top + H / 2, h: H * mag }, land }); DK = true; } catch (e) { hallBad = true; console.error(e); el.classList.remove('lib', 'dsk'); $('.hall', el)?.remove(); }
  const D = 9000, K = (t, st, e) => ({ offset: t / D, ...st, ...(e ? { easing: e } : {}) }), all = (e, k) => go(e, k, { duration: D }), P = (x, y1, rx, ry, k) => ({ transform: `perspective(1500px) translateX(${x}px) translateY(${y1}px) rotateX(${rx}deg) rotateY(${ry}deg) scale(${k})` });
  // הגוף כולו
  all(f3, [K(0, P(0, innerHeight * .75, 26, 34, .62), E_OUT), K(1500, P(0, 0, 3, -13, 1), 'ease-in-out'), K(2350, P(0, -6, 2, 7, 1.03), E_IO), K(3400, P(-W * .46, 0, 14, 5, .98), 'ease-in-out'), K(5200, P(-W * .46, -5, 11, -3, 1), E_IO), ...(DK ? [K(6100, P(0, 0, 0, 0, 1)), K(D, P(0, 0, 0, 0, 1))] : [K(6080, P(0, 0, 2, -11, 1), 'ease-in-out'), K(6150, P(0, 0, 1, -13, 1), 'cubic-bezier(.55,.05,.3,1)'), K(7750, P(0, 0, 0, -360, 1)), K(D, P(0, 0, 0, -360, 1))])]);
  const cov = $('.fcover', el), turn = a => ({ transform: `translateZ(calc(var(--th)/2)) rotateY(${a}deg)` });
  all(cov, [K(0, turn(0)), K(2450, turn(0), E_IO), K(3350, turn(171), 'linear'), K(5330, turn(171), E_IO), K(6080, turn(0)), K(D, turn(0))]);
  $$('.leaf', el).forEach((p, i) => { const zed = `translateZ(calc(var(--th)/2 - ${1 + i * .35}px))`, a = 168 - i * 1.7, st = v => ({ transform: `${zed} rotateY(${v}deg)` }), o = 2850 + i * 165, c = 4850 + (NL - 1 - i) * 42; all(p, [K(0, st(0)), K(o, st(0), 'cubic-bezier(.45,.05,.35,1)'), K(o + 720, st(a), 'linear'), K(c, st(a), 'cubic-bezier(.5,.05,.3,1)'), K(c + 470, st(0)), K(D, st(0))]); });
  // הכתוביות, הזוהר והברק
  all($('.halo', el), [K(0, { opacity: 0, transform: 'scale(.3)' }, E_OUT), K(1500, { opacity: 1, transform: 'scale(1)' }, 'ease-in-out'), K(2300, { opacity: .75, transform: 'scale(1.22)' }, 'ease-in-out'), K(6200, { opacity: .7, transform: 'scale(1)' }, 'ease-in'), K(7100, { opacity: 0, transform: 'scale(.5)' }), K(D, { opacity: 0, transform: 'scale(.5)' })]);
  go($('.sheen', el), [{ transform: 'translateX(150%) skewX(-18deg)' }, { transform: 'translateX(-220%) skewX(-18deg)' }], { duration: 1000, delay: 1250, easing: 'ease-in-out' });
  go($('.ftxt', el), [{ opacity: 0, transform: 'translateY(18px)' }, { opacity: 1, transform: 'none' }], { duration: 900, delay: 900, easing: E_OUT }); $$('.fend>*', el).forEach((e, i) => go(e, [{ opacity: 0, transform: 'translateY(9px)' }, { opacity: 1, transform: 'none' }], { duration: 520, delay: 3850 + i * 190, easing: E_OUT }));
  T.at(1350, () => { if (!T.done) T.mo.burst(innerWidth / 2, z.top + H / 2, 46, 230); }); if (DK) { go($('.fshelf', el), [{ opacity: 0, transform: 'translateY(30px)' }, { opacity: 1, transform: 'none' }], { duration: 900, delay: 7100, easing: E_OUT }); return true; }
  go($('.fshelf', el), [{ opacity: 0, transform: 'translateY(46px)' }, { opacity: 1, transform: 'none' }], { duration: 900, delay: 5850, easing: E_OUT }); go(slot, [{ width: '0px' }, { width: r.width + 'px' }], { duration: 760, delay: 6650, easing: E_IO });
  // הקפיצה: עלייה קטנה, קשת אל מעל המקום, נחיתה והתייצבות
  const B = (px, py, k, rot = 0) => ({ transform: `translate(${px}px,${py}px) rotate(${rot}deg) scale(${1 + (sx - 1) * k},${1 + (sy - 1) * k})` }), up = -Math.max(26, H * .13);
  const fly = all(bk, [K(0, B(0, 0, 0)), K(6900, B(0, 0, 0), 'cubic-bezier(.3,0,.4,1)'), K(7420, B(dx * .18, up, .3, 2), 'cubic-bezier(.45,.05,.5,1)'), K(8020, B(dx, dy - r.height * .62, 1, -2.5), E_IN), K(8330, B(dx, dy, 1), 'cubic-bezier(.2,.7,.4,1)'), K(8500, B(dx, dy - 10, 1, .8), 'cubic-bezier(.6,0,.8,.4)'), K(8680, B(dx, dy, 1)), K(D, B(dx, dy, 1))]);
  [-1, 1].forEach(d => { for (let i = 1; i < 4; i++) { const e = $$('.fshelf .cvb', el)[at + d * i]; if (e) go(e, [{ transform: 'none' }, { transform: `translateX(${-d * (7 - i * 1.8)}px) rotate(${-d * (2.2 - i * .6)}deg)`, offset: .35, easing: 'cubic-bezier(.3,.6,.4,1)' }, { transform: 'none' }], { duration: 620, delay: 8310 + i * 22, fill: 'none' }); } });
  T.at(8330, () => { T.mo.burst(r.left + r.width / 2, r.bottom - 6, 54, 170); buzz([16, 40, 10]); });
  fly.finished.then(() => { land(); T.end(); $('.plank i', el).animate([{ transform: 'scaleX(0)', opacity: 1 }, { transform: 'scaleX(1)', opacity: 1, offset: .6 }, { transform: 'scaleX(1)', opacity: 0 }], { duration: 1300, easing: E_OUT }); }).catch(() => {});
  return true;
}

/* ---------- יעדים והישגים ---------- */
// המסך נבנה לפי מה שהושג: שנה, חודש, או עיטור. מה שהושג באותו רגע ופחות גדול מוצג בשורה קטנה
function celebrate(l) {
  const rank = h => h.goal && h.share?.length === 4 ? 0 : h.goal && h.share ? 1 : h.goal ? 2 : 3; l = [...l].sort((a, b) => rank(a) - rank(b)); const a = l[0], kind = rank(a), rest = l.slice(1), key = kind < 2 && !a.pg ? a.share : '';
  if (key) return reel(key, a, rest); const md = medal(a.b || { t: 1, top: true, tiers: ['✓'] });
  const T = openStage('md', a.t, `<div class="chm"><div class="halo"></div><svg class="forge" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="48" pathLength="1"/></svg><div class="coin">${md}<i class="glint"></i></div></div><div class="cht"><span>${a.goal ? 'היעד הושג' : 'עיטור חדש'}</span><b>${esc(a.t)}</b><p>${esc(a.s)}</p>${also(rest)}</div><div class="fbtn"><button class="btn gold" data-x="all">לכל ההישגים</button><button class="btn" data-x="done">סיום</button></div>`), { el, go } = T; T.on = { all: () => A.allbadges() };
  if (!fx()) return T.end();
  // קו של אור חורט את הטבעת, ואז העיטור מתגלה בחצי סיבוב אחד איטי
  go($('.forge circle', el), [{ strokeDashoffset: 1, opacity: 1 }, { strokeDashoffset: 0, opacity: 1 }], { duration: 1300, delay: 250, easing: E_IO }); go($('.forge', el), [{ opacity: 1 }, { opacity: 0 }], { duration: 700, delay: 2100 });
  go($('.coin', el), [{ transform: 'perspective(900px) rotateY(-96deg) scale(.94)', opacity: 0 }, { opacity: 1, offset: .15 }, { transform: 'perspective(900px) rotateY(0) scale(1)', opacity: 1 }], { duration: 1500, delay: 1250, easing: E_OUT }); go($('.halo', el), [{ opacity: 0, transform: 'scale(.3)' }, { opacity: 1, transform: 'scale(1)' }], { duration: 1600, delay: 1300, easing: E_OUT });
  go($('.glint', el), [{ transform: 'translateX(160%) skewX(-18deg)' }, { transform: 'translateX(-260%) skewX(-18deg)' }], { duration: 1100, delay: 2350, easing: 'ease-in-out' }); riseText(T, $('.cht', el), 1900); const pm = /^([\d,]+) עמודים/.exec(a.s || ''); if (pm) T.at(2050, () => { if (!T.fast) { const e = $('.cht p', el), to = +pm[1].replace(/,/g, ''), tail = a.s.slice(pm[0].length); e.innerHTML = `<span class="num"></span>${esc(tail)}`; pagesUp(e.firstChild, to, 3000); } }); T.at(1550, () => buzz([14, 60, 22])); T.at(2500, () => { const c = $('.coin', el).getBoundingClientRect(); T.mo.burst(c.left + c.width / 2, c.top + c.height / 2, 34, 200); }); T.at(pm ? 5000 : 3200, T.end);
}
const also = r => r.length ? `<div class="alsos">${r.slice(0, 3).map(x => `<span>${esc(x.t)}</span>`).join('')}</div>` : '';
const riseText = (T, e, d) => [...e.children].forEach((c, i) => T.go(c, [{ opacity: 0, transform: 'translateY(20px)' }, { opacity: 1, transform: 'none' }], { duration: 700, delay: d + i * 130, easing: E_OUT }));

// הספרים שיוצאים מהקיר, כל אחד מסיבה אחרת. הסיבות לפי סדר חשיבות, ונבחרות אלה שמתפזרות יפה לאורך הדרך
function reelReasons({ l, pick, key, g, n, topics = true, most: max = 0 }) {
  const m = pick.length, heroes = [{ i: 0, t: `הספר הראשון של ${key}` }], most = max || Math.max(2, Math.min(6, Math.floor(m / 8.5))), room = Math.max(8, Math.floor(m / 7.5)), bk = i => l[pick[i]], idx = pick.map((_, i) => i), free = i => i > 5 && i < m - 5 && heroes.every(h => Math.abs(h.i - i) >= room && bk(h.i).title !== bk(i).title), at = b => pick.findIndex(k => l[k] === b), rate = (a, b) => (bk(b).rating || 0) - (bk(a).rating || 0);
  const add = (cand, t, s = '') => { if (heroes.length >= most) return; const i = cand.find(q => q >= 0 && free(q)); if (i !== undefined) heroes.push({ i, t, s }); }, group = (f, min) => Object.entries(l.reduce((o, b) => { const k = f(b); if (k) o[k] = (o[k] || 0) + 1; return o; }, {})).filter(q => q[1] >= min).sort((a, b) => b[1] - a[1]), of = f => idx.filter(i => f(bk(i))).sort(rate);
  const GG = group(b => b.genre !== 'אחר' && b.genre, 3), AA = group(b => b.author, 2), long = l.reduce((q, b) => (b.pages || 0) > (q?.pages || 0) ? b : q, null), top = GG[0], bin = SURVEY.bins.filter(q => q[0] >= 10 && q[0] <= n).at(-1), MM = group(b => b.finish.slice(5, 7), 3), fast = l.map(b => [b, b.start && b.finish >= b.start && b.pages >= 120 ? Math.round((new Date(b.finish) - new Date(b.start)) / 864e5) + 1 : 99]).filter(q => q[1] <= 4).sort((a, b) => a[1] - b[1] || b[0].pages - a[0].pages)[0];
  if (topics && top) add(of(b => b.genre === top[0]), `הנושא של השנה: ${top[0]}`, `${nf(top[1])} ספרים`); if (long?.pages) add([at(long)], 'הארוך ביותר', `${nf(long.pages)} עמודים`); if (g && n > g) add([at(l[g - 1])], 'כאן הושג היעד', `${nf(g)} ספרים`); if (AA[0]) add(of(b => b.author === AA[0][0]), AA[0][0], `${nf(AA[0][1])} ספרים השנה`);
  const love = idx.filter(i => bk(i).rating >= 4.5).sort((a, b) => rate(a, b) || (bk(b).pages || 0) - (bk(a).pages || 0)); if (love[0] !== undefined) add(love, 'מהאהובים של השנה', '★'.repeat(Math.floor(bk(love[0]).rating))); if (fast) add([at(fast[0])], fast[1] === 1 ? 'נקרא ביום אחד' : `נקרא ב-${fast[1]} ימים`, `${nf(fast[0].pages)} עמודים`);
  if (bin) add([at(l[bin[0] - 1])], `הספר ה-${bin[0]}`, `${SURVEY.bins.slice(SURVEY.bins.indexOf(bin)).reduce((a, q) => a + q[2], 0)}% מהמבוגרים בארה"ב מגיעים לכאן (YouGov)`); if (topics && GG[1]) add(of(b => b.genre === GG[1][0]), GG[1][0], `${nf(GG[1][1])} ספרים השנה`); if (MM[0] && MM[0][1] > (MM[1]?.[1] || 0)) add(of(b => b.finish.slice(5, 7) === MM[0][0]), `${MONF[+MM[0][0] - 1]}, החודש הפורה`, `${nf(MM[0][1])} ספרים`); if (AA[1]) add(of(b => b.author === AA[1][0]), AA[1][0], `${nf(AA[1][1])} ספרים השנה`); if (topics && GG[2]) add(of(b => b.genre === GG[2][0]), GG[2][0], `${nf(GG[2][1])} ספרים השנה`);
  for (const q of heroes) if (q.t === 'מהאהובים של השנה') q.s = '★'.repeat(Math.floor(bk(q.i).rating)) + (bk(q.i).rating % 1 ? '½' : ''); for (const q of heroes) q.t1 = q.t; return heroes.sort((a, b) => a.i - b.i);
}

/* ---------- ההצגה של חודש או שנה ---------- */
// שנה: טיסה דרך מסדרון של כל הכריכות לפי הסדר, עם מונה שרץ, ובסוף הן נאספות לארון אחד.
// חודש (או שנה עם מעט ספרים): כל ספר מגיע אל האור לרגע, ונכנס למקומו על המדף.
// a: היעד שהושג. בלעדיו זו הצגה לפי בקשה
let hallBad = false; const fxHall = (yr, n) => !hallBad && yr && n > 7 && fx() && 'caches' in window ? hallLoad().catch(e => { console.warn(e); return null; }) : null;
async function reel(key, a = null, rest = []) {
  const yr = key.length === 4, l = shList(key), n = l.length; if (!n) return toast('עוד אין כאן ספרים להציג');
  const nm = yr ? key : mName(key), sn = !a && season() === key && !ssChosen(ssNext(key)) ? ssNext(key) : '', pg = l.reduce((q, b) => q + (b.pages || 0), 0), g = perGoal(key), left = g - n, now = today().startsWith(key), facts = [g && (left < 0 ? `${left === -1 ? 'ספר אחד' : nf(-left)} מעבר ליעד` : !left ? 'היעד הושג' : now ? `עוד ${left === 1 ? 'ספר אחד' : nf(left)} ליעד` : '')].filter(Boolean).join(' · ');
  const vid = filmCan() && fx() && !hallBad, hallR = fxHall(yr, n), T = openStage('rl', a?.t || `${nm}: ${count(n, 'ספר אחד', 'ספרים')}`, `<div class="rint"><span>${a ? 'היעד הושג' : yr ? 'השנה שלי בספרים' : 'החודש שלי בספרים'}</span><b>${nm}</b></div><div class="fog"></div><div class="cam" aria-hidden="true"><div class="wld"></div></div><div class="dawn" aria-hidden="true"></div>
   <div class="rmid"><b class="num">0</b><span></span><em class="num"></em></div><div class="rhead"><b class="num">${nf(n)}</b><div><b>${n === 1 ? 'ספר' : 'ספרים'} ${yr ? `ב-${key}` : `ב${nm}`}</b><span>${pg ? `<em class="num">${nf(pg)} עמודים</em>` : ''}${facts ? `<em>${pg ? ' · ' : ''}${facts}</em>` : ''}</span></div></div><div class="rpg"><div class="halo"></div><span>${n === 1 ? 'ספר אחד, ובו' : `${nf(n)} ספרים, ובהם`}</span><b></b><span>עמודים</span></div><div class="rwall"></div><div class="rcap"><b></b><span></span></div><i class="sweep"></i>${also(rest)}
   <div class="fbtn"><button class="btn gold" data-x="${vid ? 'film' : 'share'}">${ic('share')}${vid ? 'שיתוף כסרטון' : 'שיתוף'}</button>${sn ? `<button class="btn" data-x="next">יעד ${sn.length === 4 ? 'ל-' + sn : 'ל' + mName(sn)}</button>` : vid ? '<button class="btn" data-x="share">תמונה</button>' : ''}<button class="btn" data-x="done">סיום</button></div>`), { el, go } = T; if (season() === key) ssSet({ s: 1 }); T.on = { next: () => goalPick(sn), share: () => cardSheet(key), film: () => filmSheet(key) };
  if (yr) { aboutYear(key).catch(() => {}); aboutYear(String(+key - 1)).catch(() => {}); } const snd = hallR ? sndStart(T) : null, fly = yr && n > 7, wall = $('.rwall', el), W = wall.clientWidth, H = wall.clientHeight, gap = n > 40 ? 6 : n > 15 ? 8 : 12, pad = n > 40 ? 12 : n > 15 ? 22 : 34, F = fitRows(n, W - 16, H, gap, pad, yr ? 118 : 150), intro = $('.rint', el), head = $('.rhead', el);
  // בזמן שהכותרת מופיעה, הכריכות מוכנות ברקע
  if (fx()) { riseText(T, intro, 200); } else intro.style.opacity = 0;
  const size = Math.max(F.w, Math.min(innerWidth * (fly ? .44 : .5), 210) * (n > 80 ? .6 : 1)), slowT = hallR && setTimeout(() => { if (el.isConnected) $('.rint span', el).textContent = 'מכין את הספרייה, רק בפעם הראשונה…'; }, 2600), [cv, , hall] = await Promise.all([Promise.all(l.map(b => coverCanvas(b, size))), fx() ? T.wait(1700) : 0, hallR ? Promise.race([hallR, new Promise(ok => setTimeout(ok, 15000, null))]) : deskReady(5000), snd && Promise.race([snd.ready, new Promise(ok => setTimeout(ok, 6000))])]); clearTimeout(slowT); if (!el.isConnected) return;
  const step = Math.min(H / F.rows, F.w * 1.5 + pad), top = (H - step * F.rows) / 2, pos = l.map((_, i) => { const r = Math.floor(i / F.cols), c = i % F.cols, inR = F.rows === 1 ? n : F.cols; return [W / 2 + (inR * (F.w + gap) - gap) / 2 - (c + 1) * F.w - c * gap, top + step * (r + 1) - pad * .42 - F.w * 1.5]; });
  wall.innerHTML = Array.from({ length: F.rows }, (_, r) => `<span class="plank" style="top:${(top + step * (r + 1) - pad * .42).toFixed(1)}px;height:${Math.max(3.5, pad * .22).toFixed(1)}px"></span>`).join('') + '<i class="veil"></i>'; const planks = $$('.plank', wall);
  const place = i => { const c = cv[i], [x, y] = pos[i]; c.className = 'rc'; c.style.cssText = `left:${x.toFixed(1)}px;top:${y.toFixed(1)}px;width:${F.w.toFixed(1)}px;height:${(F.w * 1.5).toFixed(1)}px`; wall.append(c); return c; };
  const wr = wall.getBoundingClientRect(), box0 = { left: wr.left, right: wr.right, width: wr.width, top: wr.top + pos[0][1], bottom: wr.top + top + step * F.rows, height: 0 }; box0.height = box0.bottom - box0.top; let box = box0;
  let view = hall && !T.fast ? null : wallView(T, { l, cv, w: F.w, box, at: pos.map(([x, y]) => [x + wr.left, y + wr.top]), planks: Array.from({ length: F.rows }, (_, r) => ({ y: wr.top + top + step * (r + 1) - pad * .42, h: Math.max(3.5, pad * .22) })) });
  if (!fx()) { wall.remove(); view.still(); view.zoom(); el.classList.add('still'); return T.end(); }
  const out = go(intro, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(1.5)' }], { duration: 650, easing: 'ease-in' }), mid = $('.rmid', el), num = $('b', mid), lab = $('span', mid);
  planks.forEach((p, i) => go(p, [{ transform: 'scaleX(0)', opacity: 0 }, { transform: 'scaleX(1)', opacity: 1 }], { duration: 900, delay: fly ? 1e6 : 250 + i * 110, easing: E_OUT })); if (fly) wall.hidden = true;
  // הרגע של העמודים: הבמה מתרוקנת, והמספר ננעל ספרה אחרי ספרה
  const vault = async () => {
    if (!pg) return; const v = $('.rpg', el), t = yr ? 4600 : 3600; $('b', v).style.fontSize = `min(25vw, ${(86 / (String(pg).length * .6 + (pg > 999 ? .28 : 0))).toFixed(1)}vw, 150px)`; go(v, [{ opacity: 0, transform: 'scale(.82)' }, { opacity: 1, transform: 'none' }], { duration: 900, easing: E_OUT }); go($('.halo', v), [{ opacity: 0, transform: 'scale(.25)' }, { opacity: .85, transform: 'scale(1)' }], { duration: t + 500, easing: 'cubic-bezier(.6,0,.4,1)' }); wheels($('b', v), 0, pg, t, T);
    await T.wait(t); if (!el.isConnected) return; if (!T.fast) { strike($('b', v)); T.mo.burst(innerWidth / 2, innerHeight * (el.classList.contains('tow') ? .2 : .45), 60, 300); } await T.wait(el.classList.contains('tow') ? +el.dataset.hold || 2500 : 1500); if (!el.isConnected) return; go(v, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: `translateY(${-innerHeight * .3}px) scale(.35)` }], { duration: 800, easing: E_IO }); await T.wait(450);
  };
  if (view === null) {
    const H = await (fly ? hallFilm : deskFilm)(T, hall, { snd, head, wall, key, l, n, cv, pg, g, mid, num, lab: lab, em: $('em', mid), cap: $('.rcap', el), vault, wr }).catch(e => { hallBad = true; console.error(e); return null; }); if (!H) { if (el.isConnected) T.close(); return; } view = H.view; box = H.box; wall.remove();
  } else if (fly) {
    // ---- הטיסה. מעל 72 ספרים נבחר מדגם שווה, והמונה סופר את כולם
    // המצלמה נוסעת על מסילה אחת בלי פניות חדות: סחיפה איטית מצד לצד והטיה קלה. כדי לראות ספר מקרוב לא מסובבים אליו
    // את המבט, אלא הוא עצמו יוצא מהקיר, מרחף מול הצופה עם הסיבה שנבחר, וחולף. בסוף מאיצים אל האור שבקצה המסדרון
    const m = Math.min(n, 72), pick = Array.from({ length: m }, (_, i) => Math.round(i * (n - 1) / (m - 1))), wld = $('.wld', el), cap = $('.rcap', el), VW = innerWidth, VH = innerHeight, Z = m > 30 ? 92 : 124, w = Math.min(VW * .44, 210, VH * .24), EYE = 500, far = 560, X = Math.min(VW * .5 + w * .1, 430), end = far + m * Z + EYE - 170, side = i => i % 2 ? -1 : 1, row = i => Math.floor(i / 2) % 2 ? 1 : -1, wallP = i => [side(i) * X, row(i) * w * .82, -far - i * Z];
    $('.cam', el).style.perspective = EYE + 'px'; pick.forEach((k, i) => { const c = cv[k], [x, y, z] = wallP(i); c.className = 'fc'; c.style.cssText = `width:${w}px;height:${w * 1.5}px;margin:${-w * .75}px 0 0 ${-w / 2}px;transform:translate3d(${x}px,${y}px,${z}px) rotateY(${-side(i) * 62}deg)`; wld.append(c); });
    const heroes = reelReasons({ l, pick, key, g, n });
    for (const h of heroes) { h.z = Math.max(60, far + h.i * Z + EYE - 1000); const o = cv[pick[h.i]]; o.classList.add('hot'); h.c = o; }
    // מהירות לפי מקום: יציאה רכה, האטה עגולה סביב כל ספר שיוצא, ותאוצה אחת ארוכה בסוף
    const bell = u => Math.abs(u) >= 1 ? 0 : .5 + .5 * Math.cos(Math.PI * u), sm = v => { v = Math.min(1, Math.max(0, v)); return v * v * v * (v * (6 * v - 15) + 10); }, vel = z => { let v = .22 + .78 * sm(z / 700), q = 0; for (const h of heroes) q = Math.max(q, bell((z - h.z - 430) / 760)); return v * (1 - .64 * q) * (1 + 1.5 * sm((z - end + 1500) / 1400)); };
    const NS = 1400, tb = [0]; for (let q = 1; q <= NS; q++) tb.push(tb[q - 1] + end / NS / (.66 * vel((q - .5) / NS * end))); const ms = tb[NS], zAt = t => { if (t >= ms) return end; let a = 0, b = NS; while (b - a > 1) { const c = a + b >> 1; if (tb[c] <= t) a = c; else b = c; } return (a + (t - tb[a]) / (tb[b] - tb[a])) / NS * end; }, tAt = z => tb[Math.min(NS, Math.max(0, Math.round(z / end * NS)))];
    const per = Math.max(7600, ms / 2.2), rad = Math.PI / 180, pose = t => { const e = sm(t / 2600) * sm((ms - 900 - t) / 2600), a = t / per * 2 * Math.PI, z = zAt(t); return { z, e, yaw: 15 * Math.sin(a) * e, roll: -1.9 * Math.cos(a) * e, tilt: 2.2 * Math.sin(a * .63 + .8) * e, x: 34 * Math.sin(a - .5) * e, y: 16 * Math.sin(a * .8) * e }; };
    const KF = Math.round(ms / 33), fr = Array.from({ length: KF + 1 }, (_, i) => ({ t: i / KF * ms, ...pose(i / KF * ms) })), cam = go(wld, fr.map(f => ({ transform: `translateZ(${EYE}px) rotateZ(${f.roll.toFixed(3)}deg) rotateX(${f.tilt.toFixed(3)}deg) rotateY(${f.yaw.toFixed(3)}deg) translate3d(${(-f.x).toFixed(2)}px,${(-f.y).toFixed(2)}px,${(f.z - EYE).toFixed(2)}px)` })), { duration: ms });
    // נקודת המגוז זזה עם המבט, והאור נשאר עליה
    const glow = $('.fog', el); go(glow, fr.map(f => { const q = sm((f.t - ms + 2300) / 2300); return { transform: `translate(${(-EYE * Math.tan(f.yaw * rad)).toFixed(1)}px,${(EYE * Math.tan(f.tilt * rad)).toFixed(1)}px) scale(${(.72 + .2 * f.t / ms + 1.9 * q * q).toFixed(3)})`, opacity: (sm(f.t / 1200) * (.8 + .2 * q)).toFixed(3) }; }), { duration: ms });
    const hh = Math.min(VH * .385, VW * .6 * 1.5), HD = EYE * w * 1.5 / hh, UP = 1400, HOLD = 1650, DN = 1150;
    for (const h of heroes) {
      const a = tAt(h.z), b = Math.min(ms, a + UP + HOLD + DN), [wx, wy, wz] = wallP(h.i), N = Math.round((b - a) / 33), kf = Array.from({ length: N + 1 }, (_, i) => { const t = a + i / N * (b - a), u = t - a, k = u < UP ? sm(u / UP) : 1, o = u < UP + HOLD ? 0 : ((u - UP - HOLD) / DN) ** 2 * (3 - 2 * (u - UP - HOLD) / DN), rx = side(h.i) * o * VW * 1.15, ry = -o * VH * .1, rd = HD * (1 - .3 * o), f = pose(t), th = f.yaw * rad, ph = f.tilt * rad, fx0 = f.x + rx * Math.cos(th) + rd * Math.cos(ph) * Math.sin(th), fy = f.y + ry - rd * Math.sin(ph) - VH * .012, fz = EYE - f.z + rx * Math.sin(th) - rd * Math.cos(ph) * Math.cos(th), turn = 11 * Math.cos(Math.PI * Math.min(1, u / (UP + HOLD))) * side(h.i), mx = (p, q) => (p + (q - p) * k).toFixed(2); return { transform: `translate3d(${mx(wx, fx0)}px,${mx(wy, fy)}px,${mx(wz, fz)}px) rotateY(${mx(-side(h.i) * 62, -f.yaw + turn - side(h.i) * o * 34)}deg)`, opacity: (1 - sm((o - .55) / .4)).toFixed(3) }; });
      const run = c => { const q = go(c, kf, { duration: b - a, delay: a }); q.currentTime = cam.currentTime; return q; }; run(h.c); coverCanvas(l[pick[h.i]], w * 1.9).then(c => { if (h.c.parentNode !== wld || T.fast) return; c.className = h.c.className; c.style.cssText = h.c.style.cssText; run(c); h.c.replaceWith(c); }).catch(() => {});
      T.at(a + UP * .72, () => { if (T.fast || !el.isConnected) return; $('b', cap).textContent = h.t; $('span', cap).textContent = h.s || ''; buzz(8); go(cap, [{ opacity: 0, transform: 'translateY(12px)' }, { opacity: 1, transform: 'none', offset: .26, easing: 'linear' }, { opacity: 1, transform: 'none', offset: .76 }, { opacity: 0, transform: 'translateY(-6px)' }], { duration: UP * .28 + HOLD + 350, easing: 'ease-out' }); });
    }
    cap.classList.add('hc'); go($('.cam', el), [{ opacity: 0 }, { opacity: 1 }], { duration: 1300, easing: 'ease-out' }); const low = VH * .345, em = $('em', mid), dn = `translateY(${low}px) scale(.73)`; go(mid, [{ opacity: 0, transform: dn }, { opacity: 1, transform: dn }], { duration: 900, delay: 500 });
    const set = odo(num, n); let was = ''; const tick = () => { if (!el.isConnected || !wld.isConnected) return; const p = Math.min(1, cam.effect.getComputedTiming().progress ?? 1), z = zAt(p * ms), u = Math.max(0, Math.min(m, (z - far + 250) / Z + 1)), i = Math.floor(u), q = i >= m ? n : i ? pick[i - 1] + 1 + (pick[i] - pick[i - 1]) * (u - i) : u, k = i >= m ? n : i ? pick[i - 1] + 1 : 0, qf = Math.floor(q); set(qf + Math.max(0, (q - qf - .6) / .4)); T.mo.flow?.(vel(z) * sm(p * ms / 1500)); const mo = MONF[+l[Math.max(0, k - 1)].finish.slice(5, 7) - 1]; if (mo !== was) { was = mo; lab.textContent = mo; const mp = l.filter(b => MONF[+b.finish.slice(5, 7) - 1] === mo).reduce((v, b) => v + (b.pages || 0), 0); em.textContent = mp ? `${nf(mp)} עמודים` : ''; if (!T.fast) lab.animate([{ opacity: .1, transform: 'translateY(7px)' }, { opacity: 1, transform: 'none' }], { duration: 500, easing: 'ease-out' }); } if (p < 1) requestAnimationFrame(tick); }; tick();
    // נכנסים אל האור, והמספר נולד מתוכו
    const dawn = $('.dawn', el); T.at(ms - 950, () => { if (!T.fast) go(dawn, [{ opacity: 0, easing: 'cubic-bezier(.5,0,.8,.5)' }, { opacity: 1, offset: .36 }, { opacity: 1, offset: .44, easing: 'cubic-bezier(.2,.4,.3,1)' }, { opacity: 0 }], { duration: 2650 }); });
    await T.wait(ms + 120); if (!el.isConnected) return; T.mo.flow?.(0); set(n); $('.cam', el).style.visibility = glow.style.visibility = 'hidden'; wld.remove(); go(mid, [{ opacity: 1, transform: 'scale(1.35)' }, { opacity: 1, transform: 'none' }], { duration: 1500, easing: E_OUT }); if (!T.fast) { buzz([18, 60, 34]); T.at(420, () => { if (!T.fast) { strike(num); T.mo.burst(VW / 2, VH * .44, 70, 330); } }); } await T.wait(1900); if (!el.isConnected) return;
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
  const film = !!el.querySelector('.wcv') && el.classList.contains('lib'); if (fly && !film) go(head, [{ opacity: 0, transform: 'translateY(16px)' }, { opacity: 1, transform: 'none' }], { duration: 800, easing: E_OUT }); go($('.sweep', el), [{ transform: 'translateX(130%) skewX(-16deg)' }, { transform: 'translateX(-230%) skewX(-16deg)' }], { duration: 1700, delay: 250, easing: 'ease-in-out' });
  const wb = box; T.at(300, () => { if (!T.fast) for (const f of [.2, .5, .8]) T.mo.burst(wb.left + wb.width * f, wb.top + wb.height * .5, 22, 210); }); await T.wait(900); if (!el.isConnected) return; if (!fly && !film) { await T.wait(700); view.still(); } wall.remove(); out.cancel(); intro.style.opacity = 0; await T.wait(1100); if (!el.isConnected) return; view.zoom(); T.end();
}

/* ---------- היעד היומי: רגע קצר שלא עוצר את הקריאה ---------- */
function dayPop() {
  const n = daySum(today()), g = S.set.goalDay, st = streak(), e = document.createElement('button'); $('.dpop')?.remove(); e.className = 'dpop'; e.setAttribute('role', 'status');
  e.innerHTML = `<canvas aria-hidden="true"></canvas><span class="dr">${ring(g, g, 29, 6)}<svg class="ck" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12.500l4 4 8-9" pathLength="1"/></svg></span><span><b>היעד של היום הושג</b><span>${nf(n)} ${unit()}${st > 1 ? ` · ${nf(st)} ימים ברצף` : ''}</span></span>`; document.body.append(e); buzz([12, 40, 12]);
  const bye = () => { if (e.dataset.x) return; e.dataset.x = 1; if (!fx()) return e.remove(); e.animate([{ transform: 'translate(-50%,0)', opacity: 1 }, { transform: 'translate(-50%,-140%)', opacity: 0 }], { duration: 420, easing: 'ease-in', fill: 'both' }).finished.then(() => e.remove(), () => e.remove()); }; e.onclick = bye; setTimeout(bye, 4200); if (!fx()) return;
  e.animate([{ transform: 'translate(-50%,-150%)' }, { transform: 'translate(-50%,8px)', offset: .7 }, { transform: 'translate(-50%,0)' }], { duration: 720, easing: E_OUT }); const c = 2 * Math.PI * 29; $('.fg', e).animate([{ strokeDasharray: `0 ${c}` }, { strokeDasharray: `${c} ${c}` }], { duration: 1050, delay: 450, fill: 'both', easing: E_IO }); $('.ck path', e).animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: 380, delay: 1450, fill: 'both', easing: 'ease-out' });
  $('.dr', e).animate([{ transform: 'scale(1)' }, { transform: 'scale(1.22)' }, { transform: 'scale(1)' }], { duration: 480, delay: 1420, easing: 'ease-out' }); const m = motes($('canvas', e), 0); setTimeout(() => { if (!e.isConnected) return; const q = $('.dr', e).getBoundingClientRect(), z = e.getBoundingClientRect(); m.burst(q.left + q.width / 2 - z.left, q.top + q.height / 2 - z.top, 34, 150); }, 1480);
}
