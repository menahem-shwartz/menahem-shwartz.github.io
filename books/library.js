/* הספרייה: הצגת השנה בתוך ספרייה ישנה. החומרים (עץ, גבי ספרים, קמרון, חלון) צולמו מראש בתאורה מלאה ונשמרים ב-lib/hall,
   וכאן מרכיבים מהם חלל אמיתי שהמצלמה נוסעת בו. שלוש סצנות: מסדרון, ארונות של נושאים, והקיר הגדול.
   בלי WebGL, או כשהקבצים לא ירדו, ההצגה חוזרת למסדרון הפשוט שב-cheer.js. */
'use strict';
const HALL = 'books-hall-1', HALL_IMG = ['bay_a', 'bay_b', 'bay_full', 'pil', 'floor', 'vault', 'end', 'cell', 'cell0', 'side', 'cornice', 'base', 'plaque'];
const hallP = {};
const hallGet = async u => { const c = await caches.open(HALL).catch(() => null), h = await c?.match(u); if (h) return h.blob(); const r = await fetch(u); if (!r.ok) throw Error('hall ' + r.status); c?.put(u, r.clone()).catch(() => {}); return r.blob(); };
function hallLoad(names = HALL_IMG) {
  return hallP[names[0]] ||= (async () => {
    const g = document.createElement('canvas').getContext('webgl2'); if (!g) throw Error('no webgl'); g.getExtension('WEBGL_lose_context')?.loseContext();
    const [js, ...im] = await Promise.all([hallGet('lib/hall/three.js'), ...names.map(n => hallGet(`lib/hall/${n}.webp`))]);
    if (!window.THREE3) { const u = URL.createObjectURL(new Blob([js], { type: 'text/javascript' })); try { await script(u); } finally { URL.revokeObjectURL(u); } }
    const I = {}; await Promise.all(im.map(async (b, i) => { I[names[i]] = await createImageBitmap(b, { imageOrientation: 'flipY' }); })); return I;
  })().finally(() => { delete hallP[names[0]]; });
}
const hallWarm = async (names = HALL_IMG) => { if (!('caches' in window) || navigator.connection?.saveData) return; for (const u of ['lib/hall/three.js', ...names.map(n => `lib/hall/${n}.webp`)]) await hallGet(u); };
const hsm = v => { v = Math.min(1, Math.max(0, v)); return v * v * v * (v * (6 * v - 15) + 10); }, hbell = u => Math.abs(u) >= 1 ? 0 : .5 + .5 * Math.cos(Math.PI * u), hmix = (a, b, k) => a + (b - a) * k;

/* ---------- החלל ---------- */
function hallStage(T, I) {
  const Q = window.THREE3, VW = innerWidth, VH = innerHeight, cv = document.createElement('canvas'); cv.className = 'hall'; cv.setAttribute('aria-hidden', 'true'); ($('.cam', T.el) || $('.ftxt', T.el)).after(cv);
  const R = new Q.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' }); let pr = Math.min(2, devicePixelRatio || 1); R.setPixelRatio(pr); R.setSize(VW, VH, false); R.setClearColor(0x0d0603);
  const asp = VW / VH, fov = asp < 1 ? Math.min(82, 2 * Math.atan(Math.tan(.384) / asp) * 180 / Math.PI) : 58, C = new Q.PerspectiveCamera(fov, asp, .05, 60), S = new Q.Scene(); S.fog = new Q.Fog(0x2a170a, 5, 27);
  const an = Math.min(8, R.capabilities.getMaxAnisotropy()), tex = (src, o = {}) => { const t = new Q.Texture(src); t.colorSpace = Q.SRGBColorSpace; t.anisotropy = an; t.minFilter = Q.LinearMipmapLinearFilter; t.generateMipmaps = true; if (src instanceof ImageBitmap) t.flipY = false; Object.assign(t, o); t.needsUpdate = true; return t; };
  const TX = {}; for (const k in I) TX[k] = tex(I[k], k === 'side' ? { wrapT: Q.MirroredRepeatWrapping } : k === 'floor' ? { wrapT: Q.RepeatWrapping } : k === 'vault' ? { wrapT: Q.RepeatWrapping } : {});
  // כל החומרים שמתעמעמים יחד כשספר יוצא לקדמת הבמה
  const dim = [], mat = (map, base = 1, o = {}) => { const m = new Q.MeshBasicMaterial({ map, ...o }); m.userData.b = base; m.color.setScalar(base); dim.push(m); return m; }, setDim = k => { for (const m of dim) m.color.setScalar(m.userData.b * k); };
  const M = {}, mt = (k, b = 1, o) => M[k + b] ||= mat(TX[k], b, o), PG = {}, plane = (w, h) => PG[w + '_' + h] ||= new Q.PlaneGeometry(w, h);
  const soft = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.18, 'rgba(255,255,255,.55)'); g.addColorStop(.5, 'rgba(255,255,255,.13)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return tex(c); })();
  const glow = (col, s, a) => { const m = new Q.SpriteMaterial({ map: soft, color: col, transparent: true, opacity: a, blending: Q.AdditiveBlending, depthWrite: false, fog: false }), q = new Q.Sprite(m); q.scale.set(s, s, 1); return q; };
  const bulbM = new Q.MeshBasicMaterial({ color: 0xffe6b4, fog: false }), bulbG = new Q.SphereGeometry(.07, 18, 14), brassM = mat(null, 1); brassM.userData.b = .4; brassM.color.setRGB(.5, .3, .1);
  const lamp = (g, x, y, z, s = 1) => { const b = new Q.Mesh(bulbG, bulbM); b.position.set(x, y, z); b.scale.setScalar(s); const w = glow(0xffa347, 1.15 * s, .62); w.position.set(x, y, z); g.add(b, w); return w; };
  const add = (g, geo, m, x, y, z, ry = 0) => { const q = new Q.Mesh(geo, m); q.position.set(x, y, z); q.rotation.y = ry; g.add(q); return q; };
  const seen = new Map(), coverT = c => { let t = seen.get(c); if (!t) seen.set(c, t = tex(c)); return t; }, freeze = () => { for (const [c, t] of seen) if (c.width > 300) { t.dispose(); seen.delete(c); } }, shadeM = new Q.MeshBasicMaterial({ map: soft, color: 0, transparent: true, opacity: .8, depthWrite: false });
  // ספר אמיתי: כריכה מלפנים, ודפים ושדרה בצדדים
  const pagesM = mat(null, 1); pagesM.userData.b = .62; pagesM.color.setRGB(.62, .55, .42);
  const book3 = (t, w, th = .035) => { const f = new Q.MeshBasicMaterial({ map: t, transparent: true }), e = new Q.MeshBasicMaterial({ color: 0xb9a684, transparent: true }), d = new Q.MeshBasicMaterial({ color: 0x2b1c12, transparent: true }), q = new Q.Mesh(new Q.BoxGeometry(w, w * 1.5, th), [d, e, e, e, f, d]); q.userData = { f, e, d }; return q; };
  const tint = (q, k, op = 1) => { const u = q.userData; u.f.color.setScalar(k); u.e.color.setRGB(.72 * k, .65 * k, .52 * k); u.d.color.setRGB(.17 * k, .11 * k, .07 * k); for (const m of [u.f, u.e, u.d]) m.opacity = op; };
  const floor = (g, z0, z1, w = 3) => { const L = z0 - z1, geo = new Q.PlaneGeometry(w, L), uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) { uv.setY(i, uv.getY(i) * L / 1.7); if (w !== 3) uv.setX(i, .5 + (uv.getX(i) - .5) * w / 3); } const m = mat(TX.floor, .92, { transparent: true, opacity: .8 }), q = new Q.Mesh(geo, m); q.rotation.x = -Math.PI / 2; q.position.set(0, 0, (z0 + z1) / 2); q.renderOrder = -1; g.add(q); return q; };
  let used = 0, slow = 0, last = 0; const draw = now => { if (last) { const d = now - last; if (d < 200) { used++; if (d > 27) slow++; } if (used === 45) { if (slow > 22 && pr > 1) { pr = Math.max(1, pr * .72); R.setPixelRatio(pr); R.setSize(VW, VH, false); } used = slow = 0; } } last = now; R.render(S, C); };
  // מעבר מסך אמיתי: התמונה האחרונה נשארת מעל ונמוגה לתוך הסצנה הבאה
  const dissolve = ms => { const c = document.createElement('canvas'); c.width = cv.width; c.height = cv.height; R.render(S, C); c.getContext('2d').drawImage(cv, 0, 0); c.className = 'hall'; cv.after(c); const a = T.go(c, [{ opacity: 1 }, { opacity: 0 }], { duration: ms, easing: 'ease-in-out' }); a.finished.then(() => c.remove(), () => c.remove()); };
  const free = () => { S.traverse(o => { o.geometry?.dispose?.(); for (const m of [].concat(o.material || [])) { m.map?.dispose?.(); m.dispose?.(); } }); for (const k in TX) TX[k].dispose(); R.dispose(); R.forceContextLoss(); };
  return { Q, R, C, S, VW, VH, asp, cv, TX, tex, mat, mt, plane, add, lamp, glow, coverT, shadeM, book3, tint, floor, setDim, draw, dissolve, free, freeze, fov, resetPerf: () => { last = 0; } };
}

/* ---------- ארון תצוגה בכל גודל: נושא אחד, או כל השנה ---------- */
const CW = .40, CH = .56, BKW = .325;
function hallCabinet(H, { cols, rows, covers, title = '' }) {
  const { Q, S } = H, G = new Q.Group(), W = cols * CW, h = rows * CH, y0 = .62, top = title ? .36 : 0, cells = []; S.add(G);
  // הרקע: מדפים ישנים משני הצדדים ומעל
  const back = H.mat(H.TX.bay_full, .34), wide = Math.ceil((W + 6) / 1.7 / 2); for (let i = -wide; i <= wide; i++) for (let k = 0; k < Math.ceil((h + 3.5) / 5.4); k++) H.add(G, H.plane(1.7, 5.4), back, i * 1.7, 2.7 + k * 5.4, -.32);
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const i = r * cols + c, m = new Q.MeshBasicMaterial({ map: covers[i] ? H.TX.cell : H.TX.cell0 }), x = W / 2 - (c + .5) * CW, y = y0 + h - (r + .5) * CH, q = H.add(G, H.plane(CW, CH), m, x, y, 0); let b = null; if (covers[i]) { b = H.book3(covers[i], BKW, .03); b.position.set(x, y - CH / 2 + .036 + BKW * .75, .1); b.rotation.x = -.05; G.add(b); } cells.push({ m, b, x, y, i, k: -1 });
  }
  const side = H.mat(null, 1); side.map = H.TX.side.clone(); side.map.repeat.set(1, (h + top) / 1.12); side.map.needsUpdate = true; for (const s of [-1, 1]) { H.add(G, new Q.BoxGeometry(.24, h + top, .34), [side, side, side, side, side, side], s * (W / 2 + .12), y0 + (h + top) / 2, .06); }
  if (top) { H.add(G, new Q.PlaneGeometry(W, top), H.mt('base', .62), 0, y0 + h + top / 2, .12); const c = document.createElement('canvas'); c.width = 912; c.height = 192; const x = c.getContext('2d'); x.save(); x.translate(0, 192); x.scale(1, -1); x.drawImage(H.TX.plaque.image, 0, 0, 912, 192); x.restore(); x.direction = 'rtl'; x.textAlign = 'center'; x.textBaseline = 'middle'; let z = 104; do { x.font = `500 ${z}px QBook`; z -= 3; } while (x.measureText(title).width > 800 && z > 40); x.fillStyle = 'rgba(255,240,200,.55)'; x.fillText(title, 456, 104); x.fillStyle = '#2A1605'; x.fillText(title, 456, 101); const pw = Math.min(W * .94, 1.24), pm = H.mat(H.tex(c), 1, { transparent: true }); H.add(G, new Q.PlaneGeometry(pw, pw * 192 / 912), pm, 0, y0 + h + top / 2, .15); }
  const cw = W + .74; H.add(G, new Q.PlaneGeometry(cw, .36), H.mt('cornice', 1, { transparent: true }), 0, y0 + h + top + .17, .28); H.add(G, new Q.PlaneGeometry(W + .62, .66), H.mt('base', 1, { transparent: true }), 0, .33, .27);
  const lx = W / 2 + .3, ly = y0 + h * .56, L = [-1, 1].map(s => H.lamp(G, s * lx, ly, .5, 1.25));
  // השתקפות ברצפה, ועליה הרצפה עצמה
  const mir = new Q.Group(); mir.scale.y = -1; H.add(mir, new Q.PlaneGeometry(W + .62, .66), H.mt('base', 1, { transparent: true }), 0, .33, .27); for (const c of cells) if (c.y < y0 + 1.7) H.add(mir, H.plane(CW, CH), c.m, c.x, c.y, 0); for (const s of [-1, 1]) { const g = H.glow(0xffa347, 1.5, .4); g.position.set(s * lx, ly, .5); mir.add(g); } G.add(mir); H.floor(G, 9, -.32, 9);
  // הנורות נדלקות תא אחר תא. k: 0 כבוי, 1 דולק
  const light = (c, k) => { k = Math.round(k * 100) / 100; if (c.k === k) return; c.k = k; c.m.color.setScalar(.13 + .87 * k); if (c.b) H.tint(c.b, .1 + .9 * k); };
  return { G, W, h, y0, top, cells, light, lamps: L, mid: y0 + (h + top) / 2, H: y0 + h + top + .35 };
}

/* ---------- הסרט ---------- */
async function hallFilm(T, I, X) {
  const { el, go } = T, { key, l, n, cv, pg, g, mid, num, lab, em, cap, vault, wr } = X, H = hallStage(T, I), { Q, C, S, VW, VH } = H; el.classList.add('lib'); let run = true, frame = null; const loop = now => { if (!run || !el.isConnected) { if (run) { run = false; H.free(); } return; } frame?.(now); H.draw(now); requestAnimationFrame(loop); };
  // סצנה: פונקציה שמקבלת זמן במילישניות. נגיעה במסך מדלגת לסוף
  const scene = (ms, f) => new Promise(ok => { const t0 = performance.now(); let done = false; frame = now => { const t = T.fast ? ms : Math.min(ms, now - t0); f(t); if (t >= ms && !done) { done = true; ok(); } }; if (T.fast) { f(ms); ok(); } });
  const hero = c => H.coverT(c), dn = `translateY(${VH * .345}px) scale(.73)`; $('.cam', el).hidden = true; $('.fog', el).hidden = true; T.at(1, () => {}); go(H.cv, [{ opacity: 0 }, { opacity: 1 }], { duration: 1500, easing: 'ease-out' });

  // ---- 1. המסדרון. הספרים של השנה עומדים עם הכריכה קדימה, לפי הסדר
  const m = Math.min(n, 84), pick = Array.from({ length: m }, (_, i) => Math.round(i * (n - 1) / Math.max(1, m - 1))), XX = 1.5, BW = 1.7, per = 12, nb = Math.ceil(m / per), b0 = -2, b1 = nb + 2, A = new Q.Group(), EY = 1.92; S.add(A);
  const half = new Q.Group(), mir = new Q.Group(), zc = b => -(b + .5) * BW; mir.scale.y = -1; A.add(half, mir);
  for (const G of [half, mir]) for (let b = b0; b < b1; b++) for (const s of [-1, 1]) { const k = b < 0 || b >= nb ? 'bay_full' : (b + (s > 0 ? 1 : 0)) % 2 ? 'bay_b' : 'bay_a'; H.add(G, H.plane(BW, 5.4), H.mt(k, .92), s * XX, 2.7, zc(b), -s * Math.PI / 2); }
  const pil = new Q.BoxGeometry(.2, 5.4, .17), pf = H.mt('pil', 1), pd = H.mt('pil', .8); for (let b = b0; b <= b1; b++) for (const s of [-1, 1]) { H.add(half, pil, s > 0 ? [pd, pf, pd, pd, pd, pd] : [pf, pd, pd, pd, pd, pd], s * (XX - .1), 2.7, -b * BW); H.lamp(half, s * (XX - .34), 3.02, -b * BW); if (b >= -1) { const q = H.glow(0xffa347, 1.0, .5); q.position.set(s * (XX - .34), 3.02, -b * BW); mir.add(q); } }
  { const N = 28, L = (b1 - b0) * BW, p = [], uv = [], ix = []; for (let j = 0; j < 2; j++) for (let i = 0; i <= N; i++) { const a = Math.PI * i / N, x = XX * Math.cos(a), z = -b0 * BW - j * L; p.push(x, 5.36 + .72 * XX * Math.sin(a), z); uv.push(.5 + x / 3, j * L / BW + .5); } for (let i = 0; i < N; i++) ix.push(i, i + 1, N + 1 + i, i + 1, N + 2 + i, N + 1 + i); const q = new Q.BufferGeometry(); q.setAttribute('position', new Q.BufferAttribute(new Float32Array(p), 3)); q.setAttribute('uv', new Q.BufferAttribute(new Float32Array(uv), 2)); q.setIndex(ix); half.add(new Q.Mesh(q, H.mat(H.TX.vault, .92, { side: Q.DoubleSide }))); }
  const zE = -b1 * BW, endM = H.mat(H.TX.end, 1, { fog: false }); H.add(half, H.plane(3, 6.8), endM, 0, 3.4, zE); H.add(mir, H.plane(3, 6.8), endM, 0, 3.4, zE); const sun = H.glow(0xffc46e, 7, .5); sun.position.set(0, 3.5, zE + .3); A.add(sun); H.floor(A, -b0 * BW, zE);
  const slot = i => { const b = Math.floor(i / per), k = i % per, c = Math.floor(k / 4), s = k % 2 ? -1 : 1, r = Math.floor(k / 2) % 2; return { s, x: s * (XX - .07), y: (r ? 1.34 : 2.10) + .335, z: -(b * BW + .35 + c * .5) }; }, bw = .44, books = [];
  pick.forEach((k, i) => { const p = slot(i), q = H.book3(H.coverT(cv[k]), bw); q.position.set(p.x, p.y, p.z); q.rotation.set(0, -p.s * (Math.PI / 2 - .16), 0); const sh = H.add(A, H.plane(bw * 1.6, bw * 2.1), H.shadeM, p.s * (XX - .012), p.y - .02, p.z, -p.s * Math.PI / 2); sh.renderOrder = 1; A.add(q); books.push(q); });
  const heroes = reelReasons({ l, pick, key, g, n, topics: false, most: m < 20 ? 2 : m < 45 ? 3 : 4 }), z0 = 2.5, z1 = zE + 4.6, end = z0 - z1, wz = i => z0 - slot(i).z;
  for (const h of heroes) { h.d = Math.max(.35, wz(h.i) - 3.7); h.b = books[h.i]; h.p0 = h.b.position.clone(); h.q0 = h.b.quaternion.clone(); coverCanvas(l[pick[h.i]], 330).then(c => { if (el.isConnected && !T.fast) { h.b.userData.f.map = H.coverT(c); h.b.userData.f.needsUpdate = true; } }).catch(() => {}); }
  const vel = d => { let q = 0; for (const h of heroes) q = Math.max(q, hbell((d - h.d - 1.0) / 2.3)); return (.24 + .76 * hsm(d / 2.4)) * (1 - .66 * q) * (1 + 1.3 * hsm((d - end + 4.5) / 4.2)); };
  const NS = 1200, tb = [0]; for (let q = 1; q <= NS; q++) tb.push(tb[q - 1] + end / NS / (.00148 * vel((q - .5) / NS * end))); { const k = Math.max(1, (heroes.length * 4500 + 3600) / tb[NS]); for (let q = 0; q <= NS; q++) tb[q] *= k; } const ms = tb[NS], dAt = t => { if (t >= ms) return end; let a = 0, b = NS; while (b - a > 1) { const c = a + b >> 1; if (tb[c] <= t) a = c; else b = c; } return (a + (t - tb[a]) / (tb[b] - tb[a])) / NS * end; }, tAt = d => tb[Math.min(NS, Math.max(0, Math.round(d / end * NS)))];
  const UP = 1450, HOLD = 1750, DN = 1200, turn = Math.max(8200, ms / 2), HD = (() => { const hh = Math.min(.385, .6 * 1.5 * VW / VH); return bw * 1.5 / hh / 2 / Math.tan(H.fov * Math.PI / 360); })(), v = new Q.Vector3(), qt = C.quaternion.clone(), ax = new Q.Vector3(0, 1, 0), hal = H.glow(0xffc069, 2.1, 0); S.add(hal); hal.renderOrder = 2;
  // ספר אחד בכל פעם: הבא יוצא רק כשהקודם כבר עזב, ורק אם עוד לא עברנו אותו
  for (let i = 0, t = -1e9; i < heroes.length; i++) { const h = heroes[i]; h.t = Math.max(tAt(h.d), t + UP + HOLD + DN * .55); if (h.t > ms - UP - HOLD - 700 || wz(h.i) - dAt(h.t) < .9) heroes.splice(i--, 1); else t = h.t; }
  for (const h of heroes) { h.b.renderOrder = 3; T.at(h.t + UP * .72, () => { if (T.fast || !el.isConnected) return; $('b', cap).textContent = h.t1; $('span', cap).textContent = h.s || ''; buzz(8); go(cap, [{ opacity: 0, transform: 'translateY(12px)' }, { opacity: 1, transform: 'none', offset: .24, easing: 'linear' }, { opacity: 1, transform: 'none', offset: .78 }, { opacity: 0, transform: 'translateY(-6px)' }], { duration: UP * .28 + HOLD + 350, easing: 'ease-out' }); }); }
  cap.classList.add('hc'); go(mid, [{ opacity: 0, transform: dn }, { opacity: 1, transform: dn }], { duration: 900, delay: 600 }); const set = odo(num, n); let was = '';
  // המונה עוצר בדיוק על המספר של הספר שיצא מהמדף, וממשיך כשהוא עוזב
  const KF = [[600, 0], ...heroes.flatMap(h => [[h.t + UP * .8, h.i + 1], [h.t + UP + HOLD * .85, h.i + 1]]), [ms - 1300, m]], cAt = t => { let k = 1; while (k < KF.length - 1 && KF[k][0] < t) k++; const [a, x] = KF[k - 1], [b, y] = KF[k], e = Math.min(1, Math.max(0, (t - a) / Math.max(1, b - a))); return x + (y - x) * (e * e * (3 - 2 * e) * .6 + e * .4); };
  const count1 = t => { const u = cAt(t), i = Math.floor(u), q = i >= m ? n : i ? pick[i - 1] + 1 + (pick[i] - pick[i - 1]) * (u - i) : u, f = Math.floor(q), k = i >= m ? n : i ? pick[i - 1] + 1 : 0; set(Math.min(n, f + Math.max(0, (q - f - .6) / .4))); const mo = MONF[+l[Math.max(0, k - 1)].finish.slice(5, 7) - 1]; if (mo !== was) { was = mo; lab.textContent = mo; const mp = l.filter(b => MONF[+b.finish.slice(5, 7) - 1] === mo).reduce((a, b) => a + (b.pages || 0), 0); em.textContent = mp ? `${nf(mp)} עמודים` : ''; if (!T.fast) lab.animate([{ opacity: .1, transform: 'translateY(7px)' }, { opacity: 1, transform: 'none' }], { duration: 500, easing: 'ease-out' }); } };
  T.at(ms - 900, () => { if (!T.fast) go($('.dawn', el), [{ opacity: 0, easing: 'cubic-bezier(.5,0,.8,.5)' }, { opacity: 1, offset: .36 }, { opacity: 1, offset: .44, easing: 'cubic-bezier(.2,.4,.3,1)' }, { opacity: 0 }], { duration: 2650 }); });
  requestAnimationFrame(loop);
  await scene(ms, t => {
    const d = dAt(t), e = hsm(t / 2600) * hsm((ms - 700 - t) / 2400), a = t / turn * 2 * Math.PI; C.position.set(.17 * Math.sin(a - .5) * e, EY + .05 * Math.sin(a * .8) * e, z0 - d); C.rotation.set((.045 + .03 * Math.sin(a * .63 + .8)) * e, -.3 * Math.sin(a) * e, .026 * Math.cos(a) * e, 'YXZ'); C.updateMatrixWorld(); sun.material.opacity = .42 + .5 * (d / end) ** 3; let W = 0; hal.material.opacity = 0;
    for (const h of heroes) {
      const u = t - h.t; if (u <= 0 || u >= UP + HOLD + DN) { h.b.visible = u <= 0; continue; } const k = hsm(u / UP), o = u < UP + HOLD ? 0 : (q => q * q * (3 - 2 * q))((u - UP - HOLD) / DN); W = Math.max(W, k * (1 - o)); v.set(h.b.position.x && slot(h.i).s * o * HD * .95, .085 * HD + o * .08, -HD * (1 - .25 * o)); C.localToWorld(v); h.b.position.lerpVectors(h.p0, v, k); qt.setFromAxisAngle(ax, .2 * Math.cos(Math.PI * Math.min(1, u / (UP + HOLD))) * slot(h.i).s - slot(h.i).s * o * .5).premultiply(C.quaternion); h.b.quaternion.slerpQuaternions(h.q0, qt, k); H.tint(h.b, 1, 1 - hsm((o - .5) / .45)); v.set(0, .085 * HD, -HD * 1.12); C.localToWorld(v); hal.position.copy(v); hal.material.opacity = .5 * k * (1 - o);
    }
    H.setDim(1 - .42 * W); for (let i = 0; i < books.length; i++) if (!heroes.some(h => h.i === i)) books[i].userData.f.color.setScalar(.94 * (1 - .42 * W)); count1(t);
  });
  if (!el.isConnected) return null; set(n); H.setDim(1); S.remove(A, hal); H.freeze(); buzz([18, 60, 34]);

  // ---- 2. ארונות הנושאים. הנורות נדלקות, תא אחר תא
  const GG = Object.entries(l.reduce((o, b) => { if (b.genre && b.genre !== 'אחר') o[b.genre] = (o[b.genre] || 0) + 1; return o; }, {})).filter(q => q[1] >= 3).sort((a, b) => b[1] - a[1]).slice(0, 3), ids = l.map((_, i) => i); let cabs = [];
  const camFit = (W, h, box) => { const t = Math.tan(H.fov * Math.PI / 360); return Math.max(W / (2 * t * H.asp) * VW / box.w, h / (2 * t) * VH / box.h); };
  mid.style.visibility = 'hidden';
  for (const [k, [name, cnt]] of GG.entries()) {
    if (!el.isConnected) return null; if (T.fast) break; const L = ids.filter(i => l[i].genre === name).sort((a, b) => (l[b].rating || 0) - (l[a].rating || 0) || a - b), sh = L.slice(0, 9), cols = [2, 4].includes(sh.length) ? 2 : 3, rows = Math.ceil(sh.length / cols), old = cabs[0], cb = hallCabinet(H, { cols, rows, covers: sh.map(i => H.coverT(cv[i])), title: name }); if (old) { H.dissolve(1100); S.remove(old.G); } cabs = [cb]; H.resetPerf();
    const D = camFit(cb.W + .95, cb.H - .1, { w: VW, h: VH * .74 }), pp = L.reduce((a, i) => a + (l[i].pages || 0), 0), s = k % 2 ? -1 : 1, D2 = k ? 4500 : 5200; cb.cells.forEach(c => cb.light(c, 0));
    T.at(k ? 700 : 1000, () => { if (T.fast || !el.isConnected) return; $('b', cap).textContent = k ? 'עוד נושא שחזרת אליו' : 'הנושא של השנה'; const e = $('span', cap); e.innerHTML = `<b class="num hn">0</b> ספרים${pp ? ` · ${nf(pp)} עמודים` : ''}`; countUp($('.hn', e), cnt, 1500); cap.classList.add('ct'); go(cap, [{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none', offset: .16, easing: 'linear' }, { opacity: 1, transform: 'none', offset: .88 }, { opacity: 0, transform: 'none' }], { duration: D2 - (k ? 900 : 1200), easing: 'ease-out' }); });
    await scene(D2, t => { const e = hsm(t / D2 * .62 + .19), u = (e - .13) / .74; C.position.set(s * hmix(.5, -.12, u), hmix(cb.mid - .25, cb.mid - .02, u), hmix(D * 1.26, D * .97, u)); C.lookAt(s * hmix(.06, -.02, u), cb.mid - .12 * D * .3, 0); cb.cells.forEach((c, i) => { const r = Math.floor(i / cols), q = hsm((t - (k ? 550 : 850) - (r * .9 + i % cols) * 210) / 620); cb.light(c, q); }); const f = .75 + .25 * hsm(t / 1500); cb.lamps.forEach(w => { w.material.opacity = .62 * f + .03 * Math.sin(t / 170); }); });
  }
  if (!el.isConnected) return null; cap.classList.remove('hc', 'ct'); cap.style.opacity = 0;

  // ---- רגע העמודים, מעל ספרייה מעומעמת
  if (!T.fast) { if (!cabs.length) { cabs = [hallCabinet(H, { cols: 3, rows: 3, covers: ids.slice(0, 9).map(i => H.coverT(cv[i])) })]; const c = cabs[0]; C.position.set(0, c.mid, camFit(c.W + .9, c.H, { w: VW, h: VH * .74 })); C.lookAt(0, c.mid, 0); } go(H.cv, [{ filter: 'brightness(1)' }, { filter: 'brightness(.2)' }], { duration: 900 }); const c0 = cabs[0], z = C.position.z; let t0 = performance.now(); frame = now => { C.position.z = z * (1 + .16 * hsm((now - t0) / 9000)); }; await T.wait(350); await vault(); if (!el.isConnected) return null; go(H.cv, [{ filter: 'brightness(.2)' }, { filter: 'brightness(1)' }], { duration: 900 }); }

  // ---- 3. הקיר הגדול: מתחילים קרוב לספר אחד, ומתרחקים עד שרואים את כל השנה
  const bx = { x: wr.left, y: wr.top, w: wr.width, h: wr.height }, best = (() => { let o = null; for (let c = 2; c <= Math.min(n, 26); c++) { const r = Math.ceil(n / c), D = camFit(c * CW + .56, r * CH + 1.3, { w: bx.w, h: bx.h }), q = D * (1 + .45 * (c * r - n) / c); if (!o || q < o.q - 1e-6) o = { c, r, D, q }; } return o; })(), gap = best.c * best.r - n >> 1, wall = hallCabinet(H, { cols: best.c, rows: best.r, covers: (a => [...a.slice(0, best.c * (best.r - 1)), ...Array(gap).fill(null), ...a.slice(best.c * (best.r - 1))])(ids.map(i => H.coverT(cv[i]))) }); if (cabs[0]) { if (!T.fast) H.dissolve(1200); S.remove(cabs[0].G); } H.resetPerf(); mid.style.opacity = 0;
  const offY = VH / 2 - (bx.y + bx.h / 2), cy = (wall.H - .02) / 2, st = wall.cells[Math.floor(Math.min(n - 1, best.c * Math.floor(best.r * .45) + best.c / 2))], D3 = 6200, far = Math.max(...wall.cells.map(c => Math.hypot(c.x - st.x, c.y - st.y))); wall.cells.forEach(c => { wall.light(c, 0); });
  S.fog.near = best.D + 2; S.fog.far = best.D + 26;
  const crane = t => { const e = hsm(t / D3), z = Math.exp(hmix(Math.log(.98), Math.log(best.D), e)), u = Math.min(1, (z - .98) / (best.D - .98)); C.setViewOffset(VW, VH, 0, offY * hsm(t / D3), VW, VH); C.position.set(hmix(st.x, 0, u) + .25 * Math.sin(Math.PI * e) * (1 - u), hmix(st.y, cy, u), z + .1); C.rotation.set(0, 0, 0); const reach = far * hsm((t - 500) / (D3 * .82)) * 1.35; for (const c of wall.cells) { const d = Math.hypot(c.x - st.x, c.y - st.y); wall.light(c, c === st ? hsm(t / 700) : hsm((reach - d) / .55 + .1)); } };
  await scene(D3, crane); if (!el.isConnected) return null; run = false;
  // תמונה אחת מפורטת של הסצנה הסופית, שאפשר להתקרב בתוכה. מכאן אין יותר תלת-ממד שרץ ברקע
  await new Promise(requestAnimationFrame); crane(D3); const dp = Math.min(3, devicePixelRatio || 1), k = Math.min(dp * 1.9, 4000 / VW, 4000 / VH, Math.sqrt(1.1e7 / (VW * VH))); H.R.setPixelRatio(k); H.R.setSize(VW, VH, false); H.R.render(S, C); const snap = document.createElement('canvas'); snap.width = H.cv.width; snap.height = H.cv.height; snap.getContext('2d').drawImage(H.cv, 0, 0); snap.className = 'wcv'; H.cv.replaceWith(snap);
  C.updateMatrixWorld(); const px = (x, y, z) => { v.set(x, y, z).project(C); return [(v.x + 1) / 2 * VW, (1 - v.y) / 2 * VH]; }, at = [], hb = BKW * 1.5; let w = 0; for (const c of wall.cells) if (c.b) { const p = c.b.position, a = px(p.x - BKW / 2, p.y + hb / 2, p.z + .015), b = px(p.x + BKW / 2, p.y - hb / 2, p.z + .015); w = b[0] - a[0]; at.push(a); }
  const tl = px(-wall.W / 2 - .37, wall.H, .28), br = px(wall.W / 2 + .37, 0, .28), box = { left: tl[0], right: br[0], width: br[0] - tl[0], top: tl[1], bottom: br[1], height: br[1] - tl[1] }; H.free();
  return { view: wallView(T, { l, cv, w, at, planks: [], box, snap, k0: k }), box };
}
