/* הארון של סוף ההצגה, על קנבס אחד. במקום עשרות שכבות שהטלפון צריך להזיז יחד, הכול מצויר פעם אחת בכל תמונה.
   אותו קנבס משמש גם להתקרבות בצביטה: בזמן התנועה הוא רק זז, וכשהאצבעות נעצרות מצויר מעליו האזור שרואים, מהכריכות המקוריות. */
'use strict';
function wallView(T, { l, cv, at, w, planks, box }) {
  const el = T.el, D = Math.min(3, devicePixelRatio || 1), VW = innerWidth, VH = innerHeight, n = l.length, h = w * 1.5, M = 14, mk = cls => { const c = document.createElement('canvas'); c.className = cls; c.width = Math.round(VW * D); c.height = Math.round(VH * D); c.setAttribute('aria-hidden', 'true'); return c; };
  const base = mk('wcv'), x = base.getContext('2d'); $('.fog', el).after(base); x.imageSmoothingQuality = 'high';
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
  const zoom = () => {
    let s = 1, tx = 0, ty = 0, top = null, S0 = null, tm = 0, tok = 0, raf = 0, run = 0; const P = new Map(), MAX = Math.max(4, Math.min(9, VW * .8 / w)); el.classList.add('zm');
    const lim = (v, a, b, L) => { const lo = L - 16 - s * b, hi = 16 - s * a; return s * (b - a) < L - 32 ? (L - s * (a + b)) / 2 : Math.min(hi, Math.max(lo, v)); };
    const fit = () => { s = Math.min(MAX, Math.max(1, s)); const b = Math.min(1, (s - 1) / .5), nx = Math.min(0, Math.max(VW - s * VW, tx)), ny = Math.min(0, Math.max(VH - s * VH, ty)); tx = nx + (lim(tx, box.left, box.right, VW) - nx) * b; ty = ny + (lim(ty, box.top, box.bottom, VH) - ny) * b; };
    const show = () => { raf = 0; base.style.transform = `translate3d(${tx}px,${ty}px,0) scale(${s})`; if (top) { const k = s / S0[0]; top.style.transform = `translate3d(${tx - k * S0[1]}px,${ty - k * S0[2]}px,0) scale(${k})`; } el.classList.toggle('zoom', s > 1.04); };
    const draw = () => { raf ||= requestAnimationFrame(show); clearTimeout(tm); tm = setTimeout(sharp, 140); };
    const sharp = async () => {
      if (!el.isConnected) return; const my = ++tok; if (s < 1.12) { top?.remove(); top = null; return; } const z = [s, tx, ty], see = at.map((p, i) => [i, p[0] * s + tx, p[1] * s + ty]).filter(([, a, b]) => a < VW && b < VH && a + w * s > 0 && b + h * s > 0), ims = await Promise.all(see.map(([i]) => shImage(l[i]))); if (my !== tok || !el.isConnected) return;
      const c = mk('wcv wsh'), q = c.getContext('2d'); q.setTransform(D, 0, 0, D, 0, 0); q.imageSmoothingQuality = 'high'; for (const p of planks) paintPlank(q, box.left * s + tx, p.y * s + ty, box.width * s, p.h * s);
      see.forEach(([i, a, b], j) => { shade(q, a, b, s); if (ims[j]) paintCover(q, l[i], ims[j], a, b, w * s); else if (l[i].cover || l[i].coverUrl) q.drawImage(cv[i], a, b, w * s, h * s); else paintCover(q, l[i], null, a, b, w * s); }); const old = top; S0 = z; top = c; base.after(c); show(); c.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160 }).finished.finally(() => old?.remove());
    };
    const to = (s1, px, py) => { const a = [s, tx, ty], t0 = performance.now(), my = ++run, b0 = Math.min(MAX, Math.max(1, s1)); s = b0; tx = px - (px - a[1]) / a[0] * b0; ty = py - (py - a[2]) / a[0] * b0; fit(); const b = [s, tx, ty], f = t => { if (my !== run) return; const e = 1 - (1 - Math.min(1, (t - t0) / 320)) ** 3; [s, tx, ty] = a.map((v, i) => v + (b[i] - v) * e); draw(); if (e < 1) requestAnimationFrame(f); }; [s, tx, ty] = a; requestAnimationFrame(f); };
    const mid = () => { const p = [...P.values()], a = p[0], b = p[1] || a; return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: p[1] ? Math.hypot(a.x - b.x, a.y - b.y) : 0 }; };
    let g = null, tap = null, last = 0, vx = 0, vy = 0, vt = 0;
    const down = e => { if (e.target.closest('button')) return; run++; if (!P.size) { T.mo.stop(); $('.fcv', el).hidden = true; } P.set(e.pointerId, { x: e.clientX, y: e.clientY }); try { el.setPointerCapture(e.pointerId); } catch { /* האצבע כבר הורמה */ } g = mid(); tap = P.size === 1 ? { x: e.clientX, y: e.clientY, t: e.timeStamp } : null; vx = vy = 0; clearTimeout(tm); };
    const move = e => { if (!P.has(e.pointerId)) return; P.set(e.pointerId, { x: e.clientX, y: e.clientY }); const m = mid(), k = g.d && m.d ? Math.min(MAX / s, Math.max(1 / s, m.d / g.d)) : 1; tx = m.x - (g.x - tx) * k; ty = m.y - (g.y - ty) * k; s *= k; const dt = Math.max(1, e.timeStamp - vt); vx = vx * .6 + (m.x - g.x) / dt * .4; vy = vy * .6 + (m.y - g.y) / dt * .4; vt = e.timeStamp; g = m; fit(); draw(); if (tap && Math.hypot(e.clientX - tap.x, e.clientY - tap.y) > 10) tap = null; };
    const up = e => {
      if (!P.delete(e.pointerId)) return; if (P.size) { g = mid(); vx = vy = 0; return; }
      if (tap && e.timeStamp - tap.t < 260) { if (e.timeStamp - last < 320) { last = 0; return to(s > 1.2 ? 1 : 2.8, e.clientX, e.clientY); } last = e.timeStamp; }
      if (s < 1.08) return to(1, VW / 2, VH / 2); if (s > 1 && Math.hypot(vx, vy) > .15 && e.timeStamp - vt < 60) { const my = ++run; let t0 = performance.now(); const f = t => { if (my !== run || P.size) return; const dt = t - t0; t0 = t; tx += vx * dt; ty += vy * dt; const d = Math.exp(-dt / 240); vx *= d; vy *= d; fit(); draw(); if (Math.hypot(vx, vy) > .02) requestAnimationFrame(f); }; requestAnimationFrame(f); } draw();
    };
    el.addEventListener('pointerdown', down); el.addEventListener('pointermove', move); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    el.addEventListener('wheel', e => { e.preventDefault(); run++; const k = Math.min(MAX / s, Math.max(1 / s, Math.exp(-e.deltaY * .0022))); tx = e.clientX - (e.clientX - tx) * k; ty = e.clientY - (e.clientY - ty) * k; s *= k; fit(); draw(); }, { passive: false });
  };
  return { play, still, zoom };
}
