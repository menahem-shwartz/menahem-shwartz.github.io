/* הרגעים הגדולים: ספר שהסתיים, ויעד יומי, חודשי או שנתי שהושג. */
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
const RAYS = '<div class="rays" aria-hidden="true"></div>';
// במה מלאה. כל ההנפשות נבנות עליה, ונגיעה במסך מדלגת לסוף
function openStage(cls, label, html) {
  const el = document.createElement('dialog'); el.className = 'fin ' + cls; el.setAttribute('aria-label', label); el.innerHTML = `<canvas class="fcv" aria-hidden="true"></canvas>${RAYS}${html}`; $('#toast').classList.remove('on'); document.body.append(el); el.showModal(); $('.fbtn button:last-child', el)?.focus({ preventScroll: true, focusVisible: false });
  const an = [], T = { el, an, timers: [], done: false, mo: fx() ? motes($('.fcv', el)) : { burst() {}, rain() {}, stop() {} } };
  T.go = (e, k, o) => { const a = e.animate(k, { fill: 'both', ...o }); an.push(a); return a; };
  T.at = (ms, f) => { const c = T.go(el, [{ outlineOffset: '0px' }, { outlineOffset: '0px' }], { duration: Math.max(1, ms) }); c.finished.then(() => { if (el.isConnected) f(); }).catch(() => {}); };
  T.end = () => { if (T.done) return; T.done = true; el.classList.add('end'); };
  T.skip = () => { for (const a of [...an]) try { a.finish(); } catch { /* הסתיימה */ } };
  T.close = then => { T.mo.stop(); for (const a of an) a.cancel(); el.close(); el.remove(); shelfAt = null; shelfN = 0; render(); then?.(); };
  el.addEventListener('cancel', e => { e.preventDefault(); T.close(); });
  el.addEventListener('click', e => { e.stopPropagation(); if (!T.done) return T.skip(); const b = e.target.closest('[data-x]'); if (b) T.close(T.on?.[b.dataset.x]); });
  if (fx()) { T.go($('.rays', el), [{ opacity: 0, transform: 'translate(-50%,-50%) rotate(0) scale(.7)' }, { opacity: 1, transform: 'translate(-50%,-50%) rotate(14deg) scale(1)' }], { duration: 2200, easing: 'ease-out' }).finished.then(() => el.isConnected && $('.rays', el).animate([{ transform: 'translate(-50%,-50%) rotate(14deg)' }, { transform: 'translate(-50%,-50%) rotate(374deg)' }], { duration: 90000, iterations: Infinity })).catch(() => {}); }
  return T;
}

/* ---------- ספר שהסתיים ---------- */
// הספר עולה וזורח, נפתח ומדפדף עד המילה "סוף", נסגר, מסתובב אל השדרה וקופץ למקומו במדף
async function finishShow(id) {
  const b = book(id), y = yearOf(b); if (!b || !/^\d{4}$/.test(y)) return false; await Promise.all([tones([b]).catch(() => {}), document.fonts.load('700 20px Plex', 'אב').catch(() => {})]);
  const l = yearShelf(y), at = l.findLastIndex(x => x.id === id), n = l.length, s = spineOf(b), now = y === today().slice(0, 4), later = S.books.some(x => x.status === 'later'), days = b.start && b.finish ? dayGap(b.start, b.finish) + 1 : 0, NL = 8;
  const cap = k => now ? yearCap(k, y) : `<div class="cap"><span class="cn"><b>${nf(k)}</b><span>${k === 1 ? 'ספר' : 'ספרים'}<br>ב-${y}</span></span></div>`;
  const T = openStage('bk', 'הספר נכנס למדף', `<div class="ftxt"><span>סיימת לקרוא</span><b>${esc(b.title)}</b></div>
   <div class="fshelf"><div class="case"><div class="spines">${l.map(spineBtn).join('')}</div></div><span class="plank"><i></i></span><div id="fcap">${cap(n - 1)}</div></div>
   <div class="fbk"><div class="halo"></div><div class="f3"><div class="fback" style="background:${s.c}"></div><div class="fblock"><div class="fend"><b>סוף</b>${b.pages ? `<span>${nf(b.pages)} עמודים</span>` : ''}${days > 1 ? `<span>ב-${nf(days)} ימים</span>` : ''}${b.rating ? `<em>${'★'.repeat(b.rating)}${b.rating % 1 ? '½' : ''}</em>` : ''}</div></div><div class="fedge"></div>${'<div class="leaf"><i></i><i class="r"></i></div>'.repeat(NL)}
     <div class="fcover"><div class="ff">${cover(b)}<i class="sheen"></i></div><div class="fins" style="background:${s.c}"></div></div><div class="fs sp s${s.s}" style="${spineCss(s)}">${spineB(b, s)}</div></div></div>
   <div class="fbtn">${later && now ? '<button class="btn gold" data-x="next">מה לקרוא עכשיו?</button>' : ''}<button class="btn" data-x="done">סיום</button></div>`), { el, go } = T; T.on = { next: () => A.pick() };
  const slot = $$('.fshelf .sp', el)[at], sc = $('.fshelf .spines', el), bk = $('.fbk', el), f3 = $('.f3', el), W = bk.offsetWidth, H = bk.offsetHeight, th = Math.min(54, Math.max(24, s.w / s.h * H * .7));
  const q = sc.getBoundingClientRect(), r0 = slot.getBoundingClientRect(); sc.scrollLeft += r0.left + r0.width / 2 - q.left - q.width / 2;
  const r = slot.getBoundingClientRect(), z = bk.getBoundingClientRect(), dx = r.left + r.width / 2 - z.left - W / 2, dy = r.top + r.height / 2 - z.top - H / 2, mag = 1500 / (1500 - W / 2), sx = r.width / th / mag, sy = r.height / H / mag;
  f3.style.cssText = `--th:${th}px;--bw:${W}px`; $('.fs', el).style.cssText += `;width:${th}px;height:${H}px;--k:${H / s.h}`;
  const land = () => { slot.style.visibility = ''; bk.style.visibility = 'hidden'; $('#fcap', el).innerHTML = cap(n); };
  slot.style.visibility = 'hidden'; if (!fx()) { land(); T.end(); return true; }
  const D = 9000, K = (t, st, e) => ({ offset: t / D, ...st, ...(e ? { easing: e } : {}) }), all = (e, k) => go(e, k, { duration: D }), P = (x, y1, rx, ry, k) => ({ transform: `perspective(1500px) translateX(${x}px) translateY(${y1}px) rotateX(${rx}deg) rotateY(${ry}deg) scale(${k})` });
  // הגוף כולו
  all(f3, [K(0, P(0, innerHeight * .75, 26, 34, .62), E_OUT), K(1500, P(0, 0, 3, -13, 1), 'ease-in-out'), K(2350, P(0, -6, 2, 7, 1.03), E_IO), K(3400, P(-W * .46, 0, 14, 5, .98), 'ease-in-out'), K(5200, P(-W * .46, -5, 11, -3, 1), E_IO), K(6080, P(0, 0, 2, -11, 1), 'ease-in-out'), K(6250, P(0, 0, 1, -13, 1), E_IO), K(7200, P(0, 0, 0, -90, 1)), K(D, P(0, 0, 0, -90, 1))]);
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
  const fly = all(bk, [K(0, B(0, 0, 0)), K(7050, B(0, 0, 0), 'cubic-bezier(.3,0,.4,1)'), K(7400, B(dx * .18, up, .3, 2), 'cubic-bezier(.45,.05,.5,1)'), K(8020, B(dx, dy - r.height * .62, 1, -2.5), E_IN), K(8330, B(dx, dy, 1), 'cubic-bezier(.2,.7,.4,1)'), K(8500, B(dx, dy - 10, 1, .8), 'cubic-bezier(.6,0,.8,.4)'), K(8680, B(dx, dy, 1)), K(D, B(dx, dy, 1))]);
  [-1, 1].forEach(d => { for (let i = 1; i < 4; i++) { const e = $$('.fshelf .sp', el)[at + d * i]; if (e) go(e, [{ transform: 'none' }, { transform: `translateX(${-d * (6 - i * 1.6)}px) rotate(${-d * (2.4 - i * .6)}deg)`, offset: .35, easing: 'cubic-bezier(.3,.6,.4,1)' }, { transform: 'none' }], { duration: 620, delay: 8310 + i * 22, fill: 'none' }); } });
  T.at(1350, () => { if (!T.done) T.mo.burst(innerWidth / 2, z.top + H / 2, 46, 230); }); T.at(8330, () => { T.mo.burst(r.left + r.width / 2, r.bottom - 6, 54, 170); buzz([16, 40, 10]); });
  fly.finished.then(() => { land(); T.end(); $('.plank i', el).animate([{ transform: 'scaleX(0)', opacity: 1 }, { transform: 'scaleX(1)', opacity: 1, offset: .6 }, { transform: 'scaleX(1)', opacity: 0 }], { duration: 1300, easing: E_OUT }); $('.cn b', el).animate([{ transform: 'scale(1.5)', opacity: .2 }, { transform: 'none', opacity: 1 }], { duration: 620, easing: E_OUT }); }).catch(() => {});
  return true;
}

/* ---------- יעדים והישגים ---------- */
// המסך נבנה לפי מה שהושג: שנה, חודש, או עיטור. מה שהושג באותו רגע ופחות גדול מוצג בשורה קטנה
function celebrate(l) {
  const rank = h => h.goal && h.share?.length === 4 ? 0 : h.goal && h.share ? 1 : h.goal ? 2 : h.lv ? 3 : 4; l = [...l].sort((a, b) => rank(a) - rank(b)); const a = l[0], kind = rank(a), rest = l.slice(1), key = kind < 2 && !a.pg ? a.share : '';
  if (key) return goalShow(key, a, rest); const md = medal(a.b || { t: 1, top: true, tiers: [a.goal ? '✓' : level().i + 1] });
  const T = openStage('md', a.t, `<div class="chm"><div class="halo"></div><div class="coin">${md}</div></div><div class="cht"><span>${a.goal ? 'כל הכבוד' : a.lv ? 'עלית דרגה' : 'עיטור חדש'}</span><b>${esc(a.t.replace('דרגה חדשה: ', ''))}</b><p>${esc(a.s)}</p>${also(rest)}</div><div class="fbtn"><button class="btn gold" data-x="all">לכל ההישגים</button><button class="btn" data-x="done">סיום</button></div>`), { el, go } = T; T.on = { all: () => A.allbadges() };
  if (!fx()) return T.end(); coinIn(T, $('.coin', el), 200); riseText(T, $('.cht', el), 1500); T.at(1500, () => { const c = $('.coin', el).getBoundingClientRect(); T.mo.burst(c.left + c.width / 2, c.top + c.height / 2, 70, 260); buzz([20, 50, 20]); }); T.at(2700, T.end);
}
const also = r => r.length ? `<div class="alsos">${r.slice(0, 3).map(x => `<span>${esc(x.t)}</span>`).join('')}</div>` : '';
// העיטור מגיע מרחוק, מסתובב כמו מטבע ונעצר
const coinIn = (T, e, d) => { T.go(e, [{ transform: 'perspective(900px) translateY(60px) rotateY(-900deg) scale(.1)', opacity: 0 }, { opacity: 1, offset: .2 }, { transform: 'perspective(900px) translateY(0) rotateY(0) scale(1.14)', opacity: 1, offset: .82 }, { transform: 'perspective(900px) rotateY(0) scale(1)', opacity: 1 }], { duration: 1500, delay: d, easing: E_OUT }); T.go($('.halo', T.el), [{ opacity: 0, transform: 'scale(.2)' }, { opacity: 1, transform: 'scale(1)' }], { duration: 1300, delay: d + 500, easing: E_OUT }); };
const riseText = (T, e, d) => [...e.children].forEach((c, i) => T.go(c, [{ opacity: 0, transform: 'translateY(20px)' }, { opacity: 1, transform: 'none' }], { duration: 700, delay: d + i * 130, easing: E_OUT }));
async function goalShow(key, a, rest) {
  const yr = key.length === 4, l = yr ? yearShelf(key) : doneMonth(key).sort((p, q) => p.finish.localeCompare(q.finish)), n = l.length, g = perGoal(key), nm = yr ? key : mName(key); if (yr) await tones(l).catch(() => {});
  const T = openStage(yr ? 'yr' : 'mo', a.t, `<div class="cht"><span>${yr ? 'השנה שלך' : 'החודש שלך'}</span><b>היעד של ${nm} הושג</b></div>
   <div class="gcount"><b class="num">0</b><span>${n > g ? `ספרים, ${n - g === 1 ? 'אחד' : nf(n - g)} מעבר ליעד` : n === 1 ? 'ספר' : 'ספרים'}</span></div>${yr ? '<canvas class="wall" aria-hidden="true"></canvas>' : `<div class="fan" aria-hidden="true">${l.slice(-9).map(b => `<div>${cover(b)}</div>`).join('')}</div>`}
   <div class="gbar"><i></i></div><div class="gseal"><div class="halo"></div><div class="coin">${medal({ t: yr ? 1 : 3, top: yr, tiers: yr ? [g] : [g, g, g, g] })}</div></div>${also(rest)}
   <div class="fbtn"><button class="btn gold" data-x="share">${ic('share')}שיתוף ${yr ? 'השנה' : 'החודש'}</button><button class="btn" data-x="done">סיום</button></div>`), { el, go } = T; T.on = { share: () => cardSheet(key) };
  const num = $('.gcount b', el), wall = yr ? wallOf($('.wall', el), l) : null, F = $$('.fan>div', el), m = F.length, build = yr ? Math.min(4200, 1500 + n * 55) : 700 + m * 210, t0 = 600, count1 = p => { num.textContent = nf(Math.round(n * p)); };
  F.forEach((e, i) => { const c = i - (m - 1) / 2, w = e.offsetWidth, gap = Math.min(w * .62, (innerWidth - 40 - w) / Math.max(1, m - 1)); e.style.cssText = `--e:${(-c * gap).toFixed(1)}px;--y:${(c * c * 1.9).toFixed(1)}px;--a:${(-c * 4.6).toFixed(1)}deg;z-index:${i}`; });
  const seal = () => { const c = $('.gseal', el).getBoundingClientRect(); T.mo.burst(c.left + c.width / 2, c.top + c.height / 2, yr ? 90 : 60, yr ? 330 : 240); T.mo.rain(yr ? 150 : 46); buzz(yr ? [30, 60, 30, 60, 60] : [24, 60, 24]); if (yr) setTimeout(() => el.isConnected && T.mo.rain(120), 1500); };
  if (!fx()) { count1(1); wall?.(1); return T.end(); }
  riseText(T, $('.cht', el), 150); go($('.gcount', el), [{ opacity: 0 }, { opacity: 1 }], { duration: 500, delay: 350 });
  F.forEach((e, i) => { const d = i % 2 ? 1 : -1, fin = 'translate(calc(-50% + var(--e)),var(--y)) rotate(var(--a))'; go(e, [{ opacity: 0, transform: `translate(calc(-50% + ${d * innerWidth * .7}px),-190px) rotate(${d * 38}deg) scale(1.3)` }, { opacity: 1, offset: .3 }, { opacity: 1, transform: fin }], { duration: 900, delay: t0 + i * 210, easing: E_OUT }); });
  go($('.gbar', el), [{ opacity: 0 }, { opacity: 1 }], { duration: 400, delay: 400 }); const bar = go($('.gbar i', el), [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: build, delay: t0, easing: 'cubic-bezier(.4,.1,.4,1)' });
  const tick = () => { if (!el.isConnected) return; const p = Math.min(1, bar.effect.getComputedTiming().progress ?? (T.done ? 1 : 0)); count1(p); wall?.(p); if (p < 1) requestAnimationFrame(tick); }; tick(); bar.finished.then(() => { count1(1); wall?.(1); }).catch(() => {});
  const s0 = t0 + build - 350; coinIn(T, $('.coin', el), s0); T.at(s0 + 1150, seal); T.at(s0 + 2100, T.end);
}
// קיר של מדפים לשנה שלמה. p בין 0 ל-1: כמה מהספרים כבר נחתו
function wallOf(cv, l) {
  const D = Math.min(2, devicePixelRatio || 1), W = cv.clientWidth, H = cv.clientHeight, x = cv.getContext('2d'), n = l.length; cv.width = W * D; cv.height = H * D; let k = 1, rows; for (; k > .1; k -= .02) { rows = [[]]; let w = 0; for (const b of l) { const q = spineOf(b).w * k; if (w + q > W - 24 && rows.at(-1).length) { rows.push([]); w = 0; } rows.at(-1).push(b); w += q; } if (rows.length * (SH * k + 14) <= H) break; }
  const step = Math.min(H / rows.length, SH * k + 26), y0 = (H - step * rows.length) / 2, P = []; rows.forEach((row, r) => { let px = W / 2 + row.reduce((a, b) => a + spineOf(b).w * k, 0) / 2; for (const b of row) { const s = spineOf(b), w = s.w * k, h = s.h * k, c = document.createElement('canvas'); c.width = Math.ceil(w * D); c.height = Math.ceil(h * D); const q = c.getContext('2d'); q.scale(D, D); paintSpine(q, b, 0, h, k); px -= w; P.push({ c, px, py: y0 + step * (r + 1) - 9 - h, w, h }); } });
  return p => { x.setTransform(D, 0, 0, D, 0, 0); x.clearRect(0, 0, W, H); P.forEach((s, i) => { const t = Math.min(1, Math.max(0, (p * (n + 5) - i) / 5)), e = t < .72 ? (t / .72) ** 2 : 1 - Math.sin((t - .72) / .28 * Math.PI) * .045; if (t <= 0) return; x.globalAlpha = Math.min(1, t * 2.4); x.drawImage(s.c, s.px, s.py - (1 - e) * 170, s.w, s.h); }); x.globalAlpha = 1; rows.forEach((_, r) => paintPlank(x, 6, y0 + step * (r + 1) - 9, W - 12, 6)); };
}

/* ---------- היעד היומי: רגע קצר שלא עוצר את הקריאה ---------- */
function dayPop() {
  const n = daySum(today()), g = S.set.goalDay, st = streak(), e = document.createElement('button'); $('.dpop')?.remove(); e.className = 'dpop'; e.setAttribute('role', 'status');
  e.innerHTML = `<canvas aria-hidden="true"></canvas><span class="dr">${ring(g, g, 29, 6)}<svg class="ck" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12.500l4 4 8-9" pathLength="1"/></svg></span><span><b>היעד של היום הושג</b><span>${nf(n)} ${unit()}${st > 1 ? ` · ${nf(st)} ימים ברצף` : ''}</span></span>`; document.body.append(e); buzz([12, 40, 12]);
  const bye = () => { if (e.dataset.x) return; e.dataset.x = 1; if (!fx()) return e.remove(); e.animate([{ transform: 'translate(-50%,0)', opacity: 1 }, { transform: 'translate(-50%,-140%)', opacity: 0 }], { duration: 420, easing: 'ease-in', fill: 'both' }).finished.then(() => e.remove(), () => e.remove()); }; e.onclick = bye; setTimeout(bye, 4200); if (!fx()) return;
  e.animate([{ transform: 'translate(-50%,-150%)' }, { transform: 'translate(-50%,8px)', offset: .7 }, { transform: 'translate(-50%,0)' }], { duration: 720, easing: E_OUT }); const c = 2 * Math.PI * 29; $('.fg', e).animate([{ strokeDasharray: `0 ${c}` }, { strokeDasharray: `${c} ${c}` }], { duration: 1050, delay: 450, fill: 'both', easing: E_IO }); $('.ck path', e).animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: 380, delay: 1450, fill: 'both', easing: 'ease-out' });
  $('.dr', e).animate([{ transform: 'scale(1)' }, { transform: 'scale(1.22)' }, { transform: 'scale(1)' }], { duration: 480, delay: 1420, easing: 'ease-out' }); const m = motes($('canvas', e), 0); setTimeout(() => { if (!e.isConnected) return; const q = $('.dr', e).getBoundingClientRect(), z = e.getBoundingClientRect(); m.burst(q.left + q.width / 2 - z.left, q.top + q.height / 2 - z.top, 34, 150); }, 1480);
}
