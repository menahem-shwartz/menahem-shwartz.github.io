/* שולחן הקריאה: סיום ספר והצגת החודש. שולחן עץ עם משטח עור ירוק ומנורת בנקאים, והספרים עצמם נערמים עליו.
   אותו מנגנון כמו הספרייה (library.js): החומרים צולמו מראש, והחלל והספרים אמיתיים. אם משהו חסר, חוזרים להצגה הפשוטה. */
'use strict';
const DESK_IMG = ['desk', 'lamp', 'bay_full'];
const deskReady = ms => hallBad || !fx() || !('caches' in window) ? Promise.resolve(null) : Promise.race([hallLoad(DESK_IMG).catch(e => { console.warn(e); return null; }), new Promise(ok => setTimeout(ok, ms, null))]);

function deskStage(T, I) {
  const H = hallStage(T, I), { Q, C, S, VW, VH, asp } = H, wide = asp > 1; T.el.classList.add('lib', 'dsk'); C.fov = wide ? 34 : 44; C.updateProjectionMatrix(); H.fov = C.fov; S.fog.near = 40; S.fog.far = 60; const tan = Math.tan(C.fov * Math.PI / 360), X = new Q.Vector3(1, 0, 0), Y = new Q.Vector3(0, 1, 0), q0 = () => C.quaternion.clone().set(0, 0, 0, 1);
  const top = H.add(S, new Q.PlaneGeometry(3.2, 2.8), H.mat(H.TX.desk, .86), 0, 0, 0); top.rotation.x = -Math.PI / 2; top.renderOrder = -3;
  // הספרייה ברקע, מחוץ למוקד
  const bc = document.createElement('canvas'); bc.width = 72; bc.height = 229; const bx = bc.getContext('2d'); bx.imageSmoothingQuality = 'high'; const b2 = document.createElement('canvas'); b2.width = 288; b2.height = 915; b2.getContext('2d').drawImage(H.TX.bay_full.image, 0, 0, 288, 915); const b3 = document.createElement('canvas'); b3.width = 144; b3.height = 458; const x3 = b3.getContext('2d'); x3.imageSmoothingQuality = 'high'; x3.drawImage(b2, 0, 0, 144, 458); bx.drawImage(b3, 0, 0, 72, 229); const bt = H.tex(bc, { flipY: false }), bm = H.mat(bt, .5); for (let i = -4; i <= 4; i++) H.add(S, H.plane(1.7, 5.4), bm, i * 1.7, 1.75, -3.4).renderOrder = -5;
  const bok = [[-1.0, 1.0, .5], [.9, 1.25, .62], [-.35, 1.75, .42], [1.7, .8, .5], [-1.9, 1.5, .55]].map(([x, y, s]) => { const g = H.glow(0xffa347, s, .5); g.position.set(x, y, -2.9); g.renderOrder = -4; S.add(g); return g; });
  const lm = H.mat(H.TX.lamp, 1, { transparent: true, depthWrite: false }), lz = -.66, lp = H.add(S, new Q.PlaneGeometry(.46, .6), lm, 0, .285, lz); lp.rotation.x = -.244; lp.renderOrder = 0; const ls = H.add(S, new Q.PlaneGeometry(.34, .22), H.shadeM.clone(), 0, .004, lz + .02); ls.rotation.x = -Math.PI / 2; ls.renderOrder = -2;
  const g1 = H.glow(0xffb45e, 1.25, 0), g2 = H.glow(0xffe2ac, .42, 0); g1.position.set(0, .36, lz + .1); g2.position.set(0, .365, lz + .11); g2.scale.set(.5, .13, 1); for (const g of [g1, g2]) { g.renderOrder = 1; S.add(g); }
  const s = { H, top, pow: 1, tan, wide, sh: 1 }; let P = 1, F = 1;
  // עוצמת המנורה, וכמה היא נראית (במבט מלמעלה היא יוצאת מהתמונה)
  s.power = (p, f = 1) => { P = p; F = f; H.setDim(.09 + .91 * p); lm.color.setScalar(.12 + .88 * p); lm.opacity = f; ls.material.opacity = .75 * f; g1.material.opacity = .5 * p * f; g2.material.opacity = .8 * p * f; bok.forEach(g => { g.material.opacity = .42 * (.35 + .65 * p); }); };
  const LYQ = q0(), FLQ = q0().setFromAxisAngle(X, -Math.PI / 2); LYQ.set(-.5, -.5, -.5, .5); s.lie = a => q0().setFromAxisAngle(Y, a).multiply(LYQ); s.flat = () => FLQ.clone();
  s.W = .205;
  s.book = (b, cv) => {
    const w = s.W, th = Math.max(.022, Math.min(.058, .013 + (b.pages || 260) * .00006)), t = H.coverT(cv), q = H.book3(t, w, th), sp = spineOf(b), L = 768, D = Math.round(L * th / (w * 1.5)), c = document.createElement('canvas'); c.width = D; c.height = L; const x = c.getContext('2d'); x.fillStyle = sp.c; x.fillRect(0, 0, D, L); const g = x.createLinearGradient(0, 0, D, 0); g.addColorStop(0, 'rgba(255,255,255,.20)'); g.addColorStop(.3, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(0,0,0,.42)'); x.fillStyle = g; x.fillRect(0, 0, D, L); x.fillStyle = 'rgba(240,206,130,.75)'; for (const p of [.045, .06, .94, .955]) x.fillRect(0, L * p, D, 3);
    x.translate(D / 2, L / 2); x.rotate(-Math.PI / 2); x.direction = 'rtl'; x.textAlign = 'center'; x.textBaseline = 'middle'; let z = Math.min(58, D * .56), nmT = mainTitle(b.title); do { x.font = `700 ${z}px Plex, sans-serif`; z -= 2; } while (x.measureText(nmT).width > L * .82 && z > 22); while (nmT.length > 4 && x.measureText(nmT).width > L * .84) nmT = nmT.replace(/…$/, '').slice(0, -1).trim() + '…'; x.fillStyle = sp.ink; x.fillText(nmT, 0, D * .03);
    const sm = new Q.MeshBasicMaterial({ map: H.tex(c), transparent: true }); q.material[0] = sm; const sh = H.add(S, new Q.PlaneGeometry(1, 1), H.shadeM.clone(), 0, .003, 0); sh.rotation.x = -Math.PI / 2; sh.renderOrder = -1; S.add(q); q.renderOrder = 2; Object.assign(q.userData, { th, sm, sh, w, h: w * 1.5 }); q.visible = sh.visible = false; return q;
  };
  // אור ספר לפי המרחק מהמנורה, וצל על השולחן לפי הגובה
  s.lit = (q, front = 0, lay = 0) => { const p = q.position, d2 = p.x ** 2 + (p.y - .2) ** 2 + (p.z + .3) ** 2, k = (.07 + .93 * P) * hmix(.60 + .5 * Math.exp(-d2 / .5), 1, front), u = q.userData, sc = q.scale.x; H.tint(q, k); u.sm.color.setScalar(k * .98); u.sh.visible = q.visible; const y = Math.max(0, p.y - u.th * sc * .5); u.sh.position.set(p.x, .003, p.z + .012 + y * .12); u.sh.scale.set(hmix(u.h, u.w, lay) * sc * 1.5, hmix(u.w, u.h, lay) * sc * 1.5, 1); u.sh.material.opacity = .85 * Math.exp(-y * 9); };
  // המבט הנמוך: מנורה, ערימה והספרייה מאחור
  s.low = (k = 0, back = 0) => { const z = hmix(1.95, 1.55, k) + back + (wide ? .5 : 0), y = hmix(1.02, .74, k) + back * .3; C.position.set(0, y, z); s.pitch = -Math.atan2(y - hmix(wide ? .2 : .17, .13, k), z + .12); C.rotation.set(s.pitch, 0, 0); };
  let run = true; s.frame = null; const loop = now => { if (!run || !T.el.isConnected) { if (run) { run = false; H.free(); } return; } s.frame?.(now); if (s.gone) return; H.draw(now); requestAnimationFrame(loop); }; s.start = () => requestAnimationFrame(loop); s.stop = () => { run = false; };
  s.scene = (ms, f) => new Promise(ok => { const t0 = performance.now(); let done = false; s.frame = now => { const t = T.fast ? ms : Math.max(0, Math.min(ms, now - t0)); f(t); if (t >= ms && !done) { done = true; ok(); } }; if (T.fast) { f(ms); ok(); } });
  // הדלקת מנורה: הבהוב קצר ואז אור מלא
  s.on = t => t < 260 ? 0 : t < 330 ? .5 : t < 420 ? .12 : hmix(.3, 1, hsm((t - 420) / 900));
  return s;
}
const jit = i => { const v = Math.sin(i * 91.7 + 3.1) * 43758.5; return (v - Math.floor(v)) * 2 - 1; };

/* ---------- הצגת החודש: הספרים נוחתים אחד אחד ליד המנורה, ואז נפרסים על השולחן ---------- */
async function deskFilm(T, I, X) {
  const { el, go } = T, { l, n, cv, pg, head, cap, vault, wr } = X, s = deskStage(T, I), { H, tan } = s, { Q, C, S, VW, VH } = H; $('.cam', el).hidden = true; $('.fog', el).hidden = true; X.wall.hidden = true;
  const np = Math.min(3, Math.ceil(n / 8)), per = Math.ceil(n / np), hy = Array(np).fill(0), back = np > 1 ? (s.wide ? .1 : .5) : 0, B = l.map((b, i) => { const q = s.book(b, cv[i]), k = Math.floor(i / per), px = np === 1 ? 0 : np === 2 ? [.18, -.18][k] : [.35, 0, -.35][k]; q.userData.p = new Q.Vector3(px + jit(i) * .011, hy[k] + q.userData.th / 2 + .001, .06 + jit(i + 40) * .012); q.userData.r = s.lie(jit(i + 9) * .075); hy[k] += q.userData.th + .0008; return q; });
  l.forEach((b, i) => coverCanvas(b, 330).then(c => { if (el.isConnected && !T.fast && n < 26) { B[i].userData.f.map = H.coverT(c); B[i].userData.f.needsUpdate = true; } }).catch(() => {}));
  const D = n <= 4 ? 2500 : n <= 8 ? 1800 : Math.max(620, 14000 / n), S0 = 1500, L = D * 1.42, all = S0 + (n - 1) * D + L + 500, hn = $('b', head), set = odo(hn, n), gem = $('div span', head), hh = Math.min(.40, .56 * 1.5 * VW / VH), HD = s.W * 1.5 / hh / 2 / tan, v = new Q.Vector3(), qa = C.quaternion.clone(), qb = C.quaternion.clone(), AY = new Q.Vector3(0, 1, 0);
  set(0); gem.style.opacity = 0; go(head, [{ opacity: 0 }, { opacity: 1 }], { duration: 800, delay: 1100 }); go(H.cv, [{ opacity: 0 }, { opacity: 1 }], { duration: 700, easing: 'ease-out' }); cap.classList.add('ct', 'dc'); s.power(0); s.start(); T.at(330, () => { if (!T.fast) buzz(10); });
  l.forEach((b, i) => { const t = S0 + i * D; T.at(t + D * .16, () => { if (T.fast || !el.isConnected) return; $('b', cap).textContent = mainTitle(b.title); $('span', cap).textContent = [b.author, b.rating ? '★'.repeat(b.rating) + (b.rating % 1 ? '½' : '') : ''].filter(Boolean).join(' · '); go(cap, [{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none', offset: .22 }, { opacity: 1, offset: .82 }, { opacity: 0 }], { duration: D * .92 }); }); T.at(t + L * .985, () => { if (!T.fast && el.isConnected) buzz(9); }); });
  await s.scene(all, t => {
    s.power(s.on(t)); const e = hsm(t / 2600); s.low(hmix(1.25, .12 + .1 * Math.sin(t / 5200), e), back * e); C.updateMatrixWorld(); let c = 0;
    B.forEach((q, i) => { const u = (t - S0 - i * D) / L, w = q.userData; q.visible = u > 0; if (u <= 0) { s.lit(q); return; } c += hsm((u - .8) / .2); if (u >= 1) { q.position.copy(w.p); q.quaternion.copy(w.r); s.lit(q); return; }
      // נכנס מלמטה, נעצר מול הצופה, ואז נשכב על הערימה
      const a = hsm(u / .34), d = hsm((u - .60) / .40), sd = i % 2 ? 1 : -1; v.set(sd * .22 * (1 - a), hmix(-HD * .8, HD * .045, a), -HD * hmix(.55, 1 - .05 * (u - .34), a)); C.localToWorld(v); q.position.lerpVectors(v, w.p, d); q.position.y += Math.sin(Math.PI * d) * .10; qa.setFromAxisAngle(AY, sd * (hmix(1.1, .16, a) - .32 * hsm((u - .2) / .5))).premultiply(C.quaternion); qb.copy(w.r); q.quaternion.slerpQuaternions(qa, qb, hsm((u - .60) / .36)); s.lit(q, 1 - d); });
    set(Math.min(n, c));
  });
  if (!el.isConnected) return null; set(n); if (!T.fast) strike(hn);
  if (pg && !T.fast) { const t0 = performance.now(); s.frame = now => s.low(.12 + .1 * Math.sin((all + now - t0) / 5200), back); go(H.cv, [{ filter: 'brightness(1)' }, { filter: 'brightness(.2)' }], { duration: 800 }); go(head, [{ opacity: 1 }, { opacity: 0 }], { duration: 400 }); await T.wait(500); await vault(); if (!el.isConnected) return null; go(H.cv, [{ filter: 'brightness(.2)' }, { filter: 'brightness(1)' }], { duration: 900 }); go(head, [{ opacity: 0 }, { opacity: 1 }], { duration: 900 }); }
  gem.style.opacity = ''; go(gem, [{ opacity: 0 }, { opacity: 1 }], { duration: 800, delay: 500 });

  // ---- המצלמה עולה, והספרים נפרסים על השולחן
  const bx = { x: wr.left, y: wr.top, w: wr.width, h: wr.height }, cw = s.W * 1.17, ch = s.W * 1.5 * 1.12, best = (() => { let o = null; for (let c = 1; c <= n; c++) { const r = Math.ceil(n / c), d = Math.max(c * cw / (2 * tan * H.asp) * VW / bx.w, r * ch / (2 * tan) * VH / bx.h), q = d * (1 + .3 * (c * r - n) / c); if (!o || q < o.q - 1e-6) o = { c, r, d, q }; } return o; })();
  const dMax = s.wide ? 1.9 / (2 * tan * H.asp) : 1.12 / (2 * tan * H.asp), dMin = (s.wide ? 1.5 : .60) / (2 * tan * H.asp), k = Math.min(1, dMax / best.d), DT = Math.max(dMin, best.d * k), gz = -.02, offY = VH / 2 - (bx.y + bx.h / 2), low = C.position.clone(), lp = C.rotation.x, G = B.map((q, i) => { const r = Math.floor(i / best.c), c = i % best.c, inR = r === best.r - 1 ? n - best.c * r : best.c; return new Q.Vector3(((inR - 1) / 2 - c) * cw * k, q.userData.th * k / 2 + .001, gz + (r - (best.r - 1) / 2) * ch * k); });
  const from = B.map(q => [q.position.clone(), q.quaternion.clone()]), fl = s.flat(), dt = Math.min(130, 1500 / n), D3 = 2600 + n * dt; if (!T.fast) buzz(8);
  await s.scene(D3, t => {
    const e = hsm(t / 2700); C.setViewOffset(VW, VH, 0, offY * e, VW, VH); C.position.set(0, hmix(low.y, DT, e) + .12 * Math.sin(Math.PI * e), hmix(low.z, gz, e)); C.rotation.set(hmix(lp, -Math.PI / 2, e), 0, 0); s.top.material.userData.b = hmix(.86, .56, e); s.power(1, 1 - hsm((e - .35) / .3));
    B.forEach((q, i) => { const j = n - 1 - i, u = hsm((t - 420 - j * dt) / 1500); q.position.lerpVectors(from[i][0], G[i], u); q.position.y += Math.sin(Math.PI * u) * (.12 + .02 * (j % 3)); q.quaternion.slerpQuaternions(from[i][1], fl, u); q.scale.setScalar(hmix(1, k, u)); s.lit(q, .9 * u, u); });
  });
  if (!el.isConnected) return null; s.stop(); await new Promise(requestAnimationFrame);
  // תמונה מפורטת של הרגע האחרון, שאפשר להתקרב בתוכה
  const dp = Math.min(3, devicePixelRatio || 1), K = Math.min(dp * 1.9, 4000 / VW, 4000 / VH, Math.sqrt(1.1e7 / (VW * VH))); H.R.setPixelRatio(K); H.R.setSize(VW, VH, false); H.R.render(S, C); const snap = document.createElement('canvas'); snap.width = H.cv.width; snap.height = H.cv.height; snap.getContext('2d').drawImage(H.cv, 0, 0); snap.className = 'wcv'; H.cv.replaceWith(snap); C.updateMatrixWorld();
  const px = (x, y, z) => { v.set(x, y, z).project(C); return [(v.x + 1) / 2 * VW, (1 - v.y) / 2 * VH]; }; let w = 0; const at = G.map((p, i) => { const y = p.y + B[i].userData.th * k / 2, hw = s.W * k / 2, a = px(p.x - hw, y, p.z - hw * 1.5), b = px(p.x + hw, y, p.z + hw * 1.5); w = b[0] - a[0]; return a; });
  const x0 = Math.min(...at.map(a => a[0])), x1 = Math.max(...at.map(a => a[0])) + w, y0 = Math.min(...at.map(a => a[1])), y1 = Math.max(...at.map(a => a[1])) + w * 1.5, box = { left: x0, right: x1, width: x1 - x0, top: y0, bottom: y1, height: y1 - y0 }; H.free();
  return { view: wallView(T, { l, cv, w, at, planks: [], box, snap, k0: K }), box };
}

/* ---------- סיום ספר: הספר נסגר לאור המנורה ומצטרף לערימה של השנה ---------- */
function deskFinish(T, I, { b, prev, cb, pcv, rect, land }) {
  const { el, go } = T, s = deskStage(T, I), { H, tan } = s, { Q, C, VW, VH } = H, v = new Q.Vector3(), t0 = performance.now(), HAND = 6120, FLY = 1650; let y = 0; $('.beam', el)?.remove();
  const P = prev.map((x, i) => { const q = s.book(x, pcv[i]); q.position.set(jit(i + 3) * .012, y + q.userData.th / 2 + .001, .06 + jit(i + 40) * .012); q.quaternion.copy(s.lie(jit(i + 9) * .08)); q.userData.y = q.position.y; q.visible = true; y += q.userData.th + .0008; return q; }), bk = s.book(b, cb), w = bk.userData, end = new Q.Vector3(.004, y + w.th / 2 + .001, .06), qe = s.lie(-.05), qf = C.quaternion.clone(), rise = Math.min(.1, y * .4);
  s.power(0); go(H.cv, [{ opacity: 0 }, { opacity: 1 }], { duration: 700, easing: 'ease-out' }); let landed = 0; const cam = t => { s.low(hmix(.0, .1, hsm(t / 6000)) + .72 * hsm((t - HAND - 500) / 2600), 0); C.position.y += rise; C.updateMatrixWorld(); };
  s.start(); s.frame = now => {
    const t = T.fast ? 1e5 : now - t0; s.power(s.on(t)); cam(Math.min(t, 1e5)); const u = Math.min(1, (t - HAND) / FLY), sq = landed ? Math.exp(-(now - landed) / 130) * Math.sin((now - landed) / 38) * .0045 : 0; for (const q of P) { q.position.y = q.userData.y - sq * (q.userData.y / Math.max(.05, y)); s.lit(q); }
    bk.visible = u > 0; if (u > 0) $('.fbk', el).style.visibility = 'hidden'; if (u <= 0) { s.lit(bk); return; } const D = w.h * VH / rect.h / 2 / tan, d = hsm(u); v.set((rect.x / VW - .5) * 2 * tan * H.asp * D, (.5 - rect.y / VH) * 2 * tan * D, -D - w.th / 2); C.localToWorld(v); bk.position.lerpVectors(v, end, d); bk.position.y += Math.sin(Math.PI * Math.min(1, d * 1.02)) * .13 - (u >= 1 ? sq : 0); qf.copy(C.quaternion); bk.quaternion.slerpQuaternions(qf, qe, hsm(u * 1.12 - .06)); s.lit(bk, 1 - d);
    if (u >= 1 && !landed) { landed = now; v.copy(end).project(C); const x = (v.x + 1) / 2 * VW, yy = (1 - v.y) / 2 * VH; if (!T.fast) { T.mo.burst(x, yy + 8, 54, 190); buzz([16, 40, 10]); } land(); T.end(); }
    if (landed && now - landed > 4000) { s.stop(); const c = document.createElement('canvas'); c.width = H.cv.width; c.height = H.cv.height; H.R.render(H.S, C); c.getContext('2d').drawImage(H.cv, 0, 0); c.className = 'hall'; H.cv.replaceWith(c); H.free(); s.gone = 1; }
  };
}
