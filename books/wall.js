/* הארון של סוף ההצגה, על קנבס אחד. במקום עשרות שכבות שהטלפון צריך להזיז יחד, הכול מצויר פעם אחת בכל תמונה.
   אותו קנבס משמש גם להתקרבות בצביטה: בזמן התנועה הוא רק זז, וכשהאצבעות נעצרות מצויר מעליו האזור שרואים, מהכריכות המקוריות. */
'use strict';
// snap: תמונה מוכנה של הסצנה כולה (הספרייה), ואז כאן רק מתקרבים בתוכה. k0 הוא הפירוט שלה
function wallView(T, { l, cv, at, w, planks, box, snap = null, k0: sk = 0 }) {
  const el = T.el, D = Math.min(3, devicePixelRatio || 1), VW = innerWidth, VH = innerHeight, n = l.length, h = w * 1.5, M = 14, mk = cls => { const c = document.createElement('canvas'); c.className = cls; c.width = Math.round(VW * D); c.height = Math.round(VH * D); c.setAttribute('aria-hidden', 'true'); return c; };
  const base = snap || mk('wcv'), x = base.getContext('2d'); if (!snap) $('.cam', el).after(base); x.imageSmoothingQuality = 'high';
  const shade = (c, px, py, k) => { c.save(); c.shadowColor = 'rgba(5,2,18,.75)'; c.shadowBlur = 11 * k; c.shadowOffsetY = 6 * k; c.fillStyle = '#160C38'; c.beginPath(); c.roundRect(px + 2 * k, py + 2 * k, w * k - 4 * k, h * k - 4 * k, 2 * k); c.fill(); c.restore(); };
  // כל כריכה בגודל הסופי שלה, עם הצל, מוכנה מראש
  const small = l.map((_, i) => { const c = document.createElement('canvas'); c.width = Math.ceil((w + 2 * M) * D); c.height = Math.ceil((h + 2 * M) * D); const q = c.getContext('2d'); q.imageSmoothingQuality = 'high'; shade(q, M * D, M * D, D); q.drawImage(cv[i], M * D, M * D, w * D, h * D); return c; });
  const eo = t => 1 - (1 - t) ** 3.4, clear = () => { x.setTransform(D, 0, 0, D, 0, 0); x.globalAlpha = 1; x.clearRect(0, 0, VW, VH); };
  const plank = (c, p, k = 1) => paintPlank(c, box.left + box.width * (1 - k) / 2, p.y, box.width * k, p.h);
  const still = () => { clear(); for (const p of planks) plank(x, p); at.forEach(([px, py], i) => x.drawImage(small[i], px - M, py - M, w + 2 * M, h + 2 * M)); };
  // הכריכות מגיעות מאחורי הצופה ומתיישבות אחת אחרי השנייה
  const play = () => new Promise(ok => {
    const gap = Math.min(70, 1900 / n), dur = 1350, all = 200 + n * gap + dur, t0 = performance.now(), cx = VW / 2, cy = box.top + box.height / 2;
    const f = now => {
      if (!el.isConnected) return ok(); const t = now - t0; if (T.fast || t >= all) { still(); return ok(); } clear();
      planks.forEach((p, i) => { const e = eo(Math.min(1, Math.max(0, (t - i * 80) / 900))); if (e > 0) { x.globalAlpha = Math.min(1, e * 1.5); plank(x, p, e); } });
      for (let i = 0; i < n; i++) {
        const u = Math.min(1, Math.max(0, (t - 200 - i * gap) / dur)); if (!u) continue; const e = eo(u), [px, py] = at[i]; if (e > .9995) { x.globalAlpha = 1; x.drawImage(small[i], px - M, py - M, w + 2 * M, h + 2 * M); continue; }
        const r = 1 - e, k = 1 + 2.4 * r, mx = px + w / 2, my = py + h / 2, X = mx + ((mx - cx) * 1.6 + (i % 2 ? -1 : 1) * VW * .55) * r, Y = my + ((my - cy) * 1.4 - 90) * r, sx = Math.cos(r * .85), big = k > 1.5, m = big ? 0 : M; x.globalAlpha = Math.min(1, u * 3.2); x.drawImage(big ? cv[i] : small[i], X - (w / 2 + m) * k * sx, Y - (h / 2 + m) * k, (w + 2 * m) * k * sx, (h + 2 * m) * k);
      }
      requestAnimationFrame(f);
    }; requestAnimationFrame(f);
  });

  /* ---------- התקרבות ---------- */
  // בזמן שהאצבעות על המסך לא מצויר כלום: שכבה אחת זזה, פעם אחת לכל תמונה של המסך.
  // הציור החד קורה רק כשהמסך נח, בפרוסות קצרות, ונעצר מיד כשנוגעים שוב
  const zoom = () => {
    for (const a of T.an) if (a.effect?.target?.closest?.('.sweep,.beam,.fog,.cam,.rint,.rmid,.rpg')) a.cancel(); for (const e of $$('.sweep,.fog,.cam,.rint,.rmid,.rpg,.rcap', el)) e.remove();
    let s = 1, tx = 0, ty = 0, S0 = null, tm = 0, tok = 0, raf = 0, run = 0, soft = base, top = null, k0 = sk || D; const P = new Map(), MAX = Math.max(4, Math.min(9, VW * .8 / w)); el.classList.add('zm'); base.style.willChange = 'transform';
    const later = f => 'requestIdleCallback' in window ? requestIdleCallback(f, { timeout: 90 }) : setTimeout(f, 12);
    // מצייר ספר אחר ספר, עד 5 מילישניות בכל פעם. מחזיר false אם נגעו במסך באמצע
    const slices = (list, my, f) => new Promise(ok => { let i = 0; const go = () => { if (my !== tok || !el.isConnected) return ok(false); const t0 = performance.now(); while (i < list.length && performance.now() - t0 < 5) f(list[i], i++); i < list.length ? later(go) : ok(true); }; later(go); });
    const shadow = (q, px, py, k) => { const m = M * k; q.drawImage(sh0, px - m, py - m, (w + 2 * M) * k, (h + 2 * M) * k); }, sh0 = document.createElement('canvas'); sh0.width = Math.ceil((w + 2 * M) * D); sh0.height = Math.ceil((h + 2 * M) * D); shade(sh0.getContext('2d'), M * D, M * D, D);
    // עותק מפורט של כל הארון, כדי שגם בתוך התנועה עצמה התמונה תהיה חדה
    if (!snap) (async () => {
      const k = Math.min(D * 2.2, 4000 / VW, 4000 / VH, Math.sqrt(1.15e7 / (VW * VH))); if (k < D * 1.25) return; const c = document.createElement('canvas'); c.className = 'wcv'; c.width = Math.round(VW * k); c.height = Math.round(VH * k); const q = c.getContext('2d'); q.scale(k, k); q.imageSmoothingQuality = 'high'; for (const p of planks) plank(q, p); let i = 0;
      const go = () => { if (!el.isConnected) return; if (!P.size) { const t0 = performance.now(); while (i < n && performance.now() - t0 < 5) { const [px, py] = at[i]; shadow(q, px, py, 1); q.drawImage(cv[i], px, py, w, h); i++; } } if (i < n) return later(go); const swap = () => { if (P.size) return setTimeout(swap, 200); c.style.willChange = 'transform'; c.style.transform = soft.style.transform; soft.replaceWith(c); soft = c; k0 = k; base.width = 0; }; swap(); }; later(go);
    })();
    const lim = (a, b, L) => s * (b - a) < L - 32 ? [(L - s * (a + b)) / 2, (L - s * (a + b)) / 2] : [L - 16 - s * b, 16 - s * a];
    // הגבולות: קרוב למצב הרגיל לפי המסך, ובהתקרבות לפי הארון
    const fitted = () => { const s1 = Math.min(MAX, Math.max(1, s)), c = s; s = s1; const b = Math.min(1, (s - 1) / .5), nx = Math.min(0, Math.max(VW - s * VW, tx)), ny = Math.min(0, Math.max(VH - s * VH, ty)), X = lim(box.left, box.right, VW), Y = lim(box.top, box.bottom, VH), r = [s1, nx + (Math.min(X[1], Math.max(X[0], tx)) - nx) * b, ny + (Math.min(Y[1], Math.max(Y[0], ty)) - ny) * b]; s = c; return r; };
    const show = () => { soft.style.transform = `translate3d(${tx}px,${ty}px,0) scale(${s})`; if (top) { const k = s / S0[0]; top.style.transform = `translate3d(${tx - k * S0[1]}px,${ty - k * S0[2]}px,0) scale(${k})`; } if (el.classList.contains('zoom') !== s > 1.04) el.classList.toggle('zoom', s > 1.04); };
    const rest = () => { clearTimeout(tm); tm = setTimeout(sharp, 180); };
    let spare = null; const sharp = async () => {
      if (P.size || !el.isConnected) return; const my = ++tok; if (s * D < k0 * 1.15) { if (top) { spare = top; top.remove(); top = null; } return; }
      const z = [s, tx, ty], see = at.map((p, i) => [i, p[0] * s + tx, p[1] * s + ty]).filter(([, a, b]) => a < VW && b < VH && a + w * s > 0 && b + h * s > 0), ims = []; for (const [i] of see) { ims.push(await shImage(l[i])); if (my !== tok || !el.isConnected) return; }
      const c = spare || mk('wcv wsh'); spare = null; const q = c.getContext('2d'); q.setTransform(1, 0, 0, 1, 0, 0); q.clearRect(0, 0, c.width, c.height); q.setTransform(D, 0, 0, D, 0, 0); q.imageSmoothingQuality = 'high'; for (const p of planks) paintPlank(q, box.left * s + tx, p.y * s + ty, box.width * s, p.h * s);
      if (!await slices(see, my, ([i, a, b], j) => { shadow(q, a, b, z[0]); if (ims[j]) paintCover(q, l[i], ims[j], a, b, w * z[0]); else if (l[i].cover || l[i].coverUrl) q.drawImage(cv[i], a, b, w * z[0], h * z[0]); else paintCover(q, l[i], null, a, b, w * z[0]); })) { spare = c; return; }
      const old = top; S0 = z; top = c; soft.after(c); show(); if (old && old !== c) { old.remove(); spare = old; }
    };
    const glideTo = (b, ms = 300) => { const a = [s, tx, ty], t0 = performance.now(), my = ++run, f = t => { if (my !== run) return; const e = 1 - (1 - Math.min(1, (t - t0) / ms)) ** 3; [s, tx, ty] = a.map((v, i) => v + (b[i] - v) * e); show(); if (e < 1) requestAnimationFrame(f); else rest(); }; requestAnimationFrame(f); };
    const to = (s1, px, py) => { const a = [s, tx, ty]; s = s1; tx = px - (px - a[1]) / a[0] * s1; ty = py - (py - a[2]) / a[0] * s1; const b = fitted(); [s, tx, ty] = a; glideTo(b, 340); };
    const mid = () => { const p = [...P.values()], a = p[0], b = p[1] || a; return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: p[1] ? Math.hypot(a.x - b.x, a.y - b.y) : 0, n: p.length }; };
    let g = null, tap = null, last = 0, vx = 0, vy = 0, vt = 0;
    // שתי האצבעות שולחות עדכונים נפרדים. כאן הם מחושבים יחד, פעם אחת לכל תמונה
    const frame = () => {
      raf = 0; if (!P.size || !g) return; const m = mid(), now = performance.now(); if (m.n !== g.n) { g = m; return; } let k = g.d > 8 && m.d > 8 ? m.d / g.d : 1; if (s * k > MAX && k > 1 || s * k < 1 && k < 1) k = k ** .35; const dx = m.x - g.x, dy = m.y - g.y, f = m.d ? 1 : 0;
      tx = m.x - (g.x - tx) * k; ty = m.y - (g.y - ty) * k; s *= k; if (!f) { const [, X, Y] = fitted(); if ((tx - X) * dx > 0) tx -= dx * .6; if ((ty - Y) * dy > 0) ty -= dy * .6; } const dt = Math.max(1, now - vt); vx = vx * .5 + dx / dt * .5; vy = vy * .5 + dy / dt * .5; vt = now; g = m; show();
    };
    const down = e => { if (e.target.closest('button')) return; run++; tok++; clearTimeout(tm); if (!P.size && !$('.fcv', el).hidden) { T.mo.stop(); $('.fcv', el).hidden = true; } if (P.size > 1) return; P.set(e.pointerId, { x: e.clientX, y: e.clientY }); try { el.setPointerCapture(e.pointerId); } catch { /* האצבע כבר הורמה */ } g = mid(); tap = P.size === 1 ? { x: e.clientX, y: e.clientY, t: e.timeStamp } : null; vx = vy = 0; vt = performance.now(); };
    const move = e => { const p = P.get(e.pointerId); if (!p) return; p.x = e.clientX; p.y = e.clientY; if (tap && Math.hypot(p.x - tap.x, p.y - tap.y) > 10) tap = null; raf ||= requestAnimationFrame(frame); };
    const up = e => {
      if (!P.has(e.pointerId)) return; if (raf) { cancelAnimationFrame(raf); frame(); } P.delete(e.pointerId); if (P.size) { g = mid(); vx = vy = 0; return; }
      if (tap && e.type === 'pointerup' && e.timeStamp - tap.t < 260) { if (e.timeStamp - last < 320) { last = 0; return to(s > 1.2 ? 1 : 2.8, e.clientX, e.clientY); } last = e.timeStamp; }
      if (s < 1.08) return glideTo([1, 0, 0]); const b = fitted(), off = Math.abs(b[0] - s) > .005 || Math.hypot(b[1] - tx, b[2] - ty) > 1; if (off || Math.hypot(vx, vy) < .12 || performance.now() - vt > 70) return off ? glideTo(b) : rest();
      const my = ++run; let t0 = performance.now(); const f = t => { if (my !== run) return; const dt = Math.min(40, t - t0); t0 = t; tx += vx * dt; ty += vy * dt; const d = Math.exp(-dt / 260); vx *= d; vy *= d; [, tx, ty] = fitted(); show(); if (Math.hypot(vx, vy) > .02) requestAnimationFrame(f); else rest(); }; requestAnimationFrame(f);
    };
    el.addEventListener('pointerdown', down); el.addEventListener('pointermove', move); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    el.addEventListener('wheel', e => { e.preventDefault(); run++; tok++; const k = Math.min(MAX / s, Math.max(1 / s, Math.exp(-e.deltaY * .0022))); tx = e.clientX - (e.clientX - tx) * k; ty = e.clientY - (e.clientY - ty) * k; s *= k; [s, tx, ty] = fitted(); show(); rest(); }, { passive: false });
  };
  return { play, still, zoom };
}
