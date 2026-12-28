/* שלוש ספריות להצגת השנה. כל אחת נבנתה וצולמה בנפרד (אבן, עץ, חלון, נברשות), והקבצים שלה יורדים רק כשבוחרים בה.
   כאן: בניית האולם עצמו, והפרקים שמתרחשים בו: הספרים האהובים והמגדל. */
'use strict';
const HW = 2.4, HB = 2.4, HH0 = 6.8;
// rise: גובה הקמרון. hd: גובה הדלת. yr: מקום השנה מעל הדלת. sun: מרכז האור שבחלון. br: כמה החלל בהיר
const HALLS = {
  g: { n: 'הספרייה העתיקה', s: 'קמרונות אבן, אלון כהה ואור נרות', prof: x => .70 * Math.sqrt(Math.max(0, 23.04 - (Math.abs(x) + HW) ** 2)), rise: 2.91, hd: 4.36, yr: [5.42, .56], lx: 1.95, lz: 2.62, fog: 0x17100b, sun: [5.0, 0xffa84e], br: 1.12, fl: .9, lum: 0xff9a3c },
  c: { n: 'אולם הקריאה הגדול', s: 'עמודי שיש, זהב ומהגוני', prof: x => .8 * Math.sqrt(Math.max(0, HW * HW - x * x)), rise: 1.92, hd: 3.5, yr: [4.42, .56], lx: 2.62, lz: 2.35, fog: 0x2a190c, sun: [4.0, 0xffc873], br: .92, fl: .80, lum: 0xffc070 },
  n: { n: 'הספרייה בירושלים', s: 'אבן בהירה, עץ אלון ואור מלמעלה', prof: x => .35 * Math.sqrt(Math.max(0, HW * HW - x * x)), rise: .84, hd: 3.8, yr: [4.98, .62], ink: 1, lx: 1.75, lz: 2.55, fog: 0x3a2c1c, sun: [4.55, 0xffdf9e], br: .80, fl: .84, lum: 0xffd9a0 }
};
const hallKey = () => HALLS[S.set.hall] ? S.set.hall : 'g', HALL_SET = ['bay_a', 'bay_b', 'col', 'rail', 'ceil', 'floor', 'end', 'lum', 'door', 'front', 'cell', 'cell0', 'side', 'cornice', 'base'];
const hallImg = (k = hallKey()) => [...HALL_SET.map(n => `${k}/${n}`), 'plaque', 'lamp'];

// בחירת הספרייה
const hallCards = () => `<div class="hcs" role="group" aria-label="הספרייה של הצגת השנה">${Object.entries(HALLS).map(([k, h]) => `<button data-act="hallset" data-v="${k}" aria-pressed="${k === hallKey()}"><img src="lib/hall/${k}/thumb.webp" alt="" width="240" height="320" loading="lazy"><b>${h.n}</b><span>${h.s}</span></button>`).join('')}</div>`;
const hallSheet = () => sheet('הספרייה', `<p class="sub" style="margin-bottom:14px">כאן מתרחשת הצגת השנה, וגם הסרטון.</p>${hallCards()}<button class="btn p" style="width:100%;margin-top:18px" data-act="close">סיום</button>`, { key: 'hall' });
const hallActions = { hallpick: () => hallSheet(), hallset: async (d, el) => { await saveSet({ hall: d.v }); $$('button', el.parentNode).forEach(b => b.setAttribute('aria-pressed', b === el)); hallWarm().catch(() => {}); } };

/* ---------- האולם: תאים של שתי קומות ספרים, יציע, עמודים, קמרון, נברשות ושולחנות קריאה ---------- */
function hallNave(H, n0, n1, { tables = true, lum = true } = {}) {
  const { Q } = H, st = H.st, G = new Q.Group(), mir = new Q.Group(), DS = { side: Q.DoubleSide }, bays = []; mir.scale.y = -1; G.add(mir);
  const wall = H.plane(HB, HH0), rail = H.plane(HB, 1.3), PR = .40, tr = { ...DS, transparent: true, alphaTest: .4 };
  // עמוד: חתך עגול או מלבני, והצילום נפרס עליו כמו שהוא נראה מלפנים
  const shaft = (() => { const P = H.key === 'n' ? [[-.21, 0, .16], [-.21, .24, .16], [.21, .24, .84], [.21, 0, .84]] : Array.from({ length: 11 }, (_, i) => { const a = Math.PI * (i / 10 - .5); return [.29 * Math.sin(a), .29 * Math.cos(a), .5 + .47 * Math.sin(a)]; }), p = [], u = [], ix = []; P.forEach(([a, b, k]) => { p.push(a, -HH0 / 2, b, a, HH0 / 2, b); u.push(k, 0, k, 1); }); for (let i = 0; i < P.length - 1; i++) ix.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3); const g = new Q.BufferGeometry(); g.setAttribute('position', new Q.BufferAttribute(new Float32Array(p), 3)); g.setAttribute('uv', new Q.BufferAttribute(new Float32Array(u), 2)); g.setIndex(ix); return g; })();
  const vault = (() => { const N = 34, p = [], uv = [], ix = []; for (let j = 0; j < 2; j++) for (let i = 0; i <= N; i++) { const x = -HW + 2 * HW * i / N; p.push(x, HH0 - .02 + st.prof(x), -j * HB); uv.push(.5 + x / (2 * HW), j); } for (let i = 0; i < N; i++) ix.push(i, i + 1, N + 1 + i, i + 1, N + 2 + i, N + 1 + i); const g = new Q.BufferGeometry(); g.setAttribute('position', new Q.BufferAttribute(new Float32Array(p), 3)); g.setAttribute('uv', new Q.BufferAttribute(new Float32Array(uv), 2)); g.setIndex(ix); return g; })();
  const flat = (w, l) => { const g = new Q.PlaneGeometry(w, l); g.rotateX(-Math.PI / 2); return g; }, soff = flat(PR, HB), ttop = flat(.72, 1.75), tside = new Q.PlaneGeometry(1.75, .74), tend = new Q.PlaneGeometry(.72, .74), lam = new Q.PlaneGeometry(.40, .52);
  for (let b = n0; b < n1; b++) {
    const zc = -(b + .5) * HB, B = { b, z: zc, m: [], l: [], g: [] }, own = (map, base, o) => { const m = H.mat(map, base * st.br, o); B.m.push({ m, k: base * st.br }); return m; }, both = f => [-1, 1].flatMap(f), refl = L => L.flatMap(q => [q, [...q, true]]); bays.push(B);
    G.add(new Q.Mesh(H.fuse(refl(both(s => [[wall, s * HW, HH0 / 2, zc, -s * Math.PI / 2]]))), own(H.TX[b % 2 ? 'bay_b' : 'bay_a'], .95, DS)));
    G.add(new Q.Mesh(H.fuse(refl(both(s => [[shaft, s * (HW - .02), HH0 / 2, -b * HB, -s * Math.PI / 2]]))), own(H.TX.col, .92, { ...DS, transparent: true, alphaTest: .5 })));
    const rl = new Q.Mesh(H.fuse(both(s => [[rail, s * (HW - PR), 3.3 + .65, zc, -s * Math.PI / 2]])), own(H.TX.rail, .95, tr)); rl.renderOrder = 1; G.add(rl); G.add(new Q.Mesh(H.fuse(both(s => [[soff, s * (HW - PR / 2), 3.31, zc, 0]])), own(H.TX.base, .34, DS)));
    const vm = new Q.Mesh(vault, own(H.TX.ceil, .95, DS)); vm.position.z = -b * HB; G.add(vm);
    for (const s of [-1, 1]) { B.l.push(H.lamp(G, s * (HW - .46), 2.45, -b * HB, .8)); B.l.push(H.lamp(G, s * (HW - .44), 5.35, -b * HB, .62)); const q = H.glow(st.lum, 1.1, .5); q.position.set(s * (HW - .46), 2.45, -b * HB); B.g.push(q); mir.add(q); }
    if (lum && b % 2 === 0) { const lm = own(H.TX.lum, 1 / st.br, { transparent: true, depthWrite: false }), q = H.add(G, H.plane(1.7, 1.7), lm, 0, 5.75, zc); q.renderOrder = 2; const g = H.glow(st.lum, 2.7, .5); g.position.set(0, 5.35, zc + .1); g.renderOrder = 3; G.add(g); B.g.push(g); }
    if (tables && b >= 0) { const T = both(s => { const x = s * 1.42; return [[tside, x - s * .36, .37, zc, -s * Math.PI / 2], [tend, x, .37, zc + .875, 0]]; }); G.add(new Q.Mesh(H.fuse(refl(T)), own(H.TX.base, .62, DS))); G.add(new Q.Mesh(H.fuse(both(s => [[ttop, s * 1.42, .741, zc, 0]])), own(H.TX.side, .55, DS))); const lp = new Q.Mesh(H.fuse(both(s => [[lam, s * 1.42, .995, zc, 0]])), own(H.TX.lamp, .95 / st.br, { transparent: true, depthWrite: false })); lp.renderOrder = 1; G.add(lp); for (const s of [-1, 1]) { const g = H.glow(0xffbf6a, .62, .42); g.position.set(s * 1.42, 1.0, zc + .05); g.renderOrder = 2; G.add(g); B.g.push(g); } }
  }
  const zE = -n1 * HB, HE = HH0 + st.rise, em = H.mat(H.TX.end, 1, { fog: false }); H.add(G, H.plane(2 * HW, HE), em, 0, HE / 2, zE); H.add(mir, H.plane(2 * HW, HE), em, 0, HE / 2, zE); const sun = H.glow(st.sun[1], 7.5, .45); sun.position.set(0, st.sun[0], zE + .4); G.add(sun); const fl = H.floor(G, -n0 * HB, zE); fl.material.opacity = st.fl;
  // קרני אור שנשפכות מהחלון פנימה, לאורך האולם
  const rays = [-1, 0, 1].map(k => { const q = hallBeam(H, 2.3, 9.5, st.sun[1], .10); q.position.set(k * .85, st.sun[0] - 1.9, zE + 4.0); q.rotation.set(-1.02, 0, k * .10, 'YXZ'); q.renderOrder = 3; G.add(q); return q; });
  const N = 420, dp = new Float32Array(N * 3); for (let i = 0; i < N; i++) { dp[i * 3] = (Math.random() * 2 - 1) * 2; dp[i * 3 + 1] = .3 + Math.random() * 5.6; dp[i * 3 + 2] = hmix(-n0 * HB, zE, Math.random()); } const dg = new Q.BufferGeometry(); dg.setAttribute('position', new Q.BufferAttribute(dp, 3)); const dust = new Q.Points(dg, new Q.PointsMaterial({ map: H.soft, size: .035, color: 0xffd9a0, transparent: true, opacity: .6, blending: Q.AdditiveBlending, depthWrite: false })); dust.frustumCulled = false; dust.renderOrder = 4; G.add(dust);
  // k: פונקציה שמחזירה לכל תא כמה הוא דולק, 0 עד 1
  const light = k => { let av = 0; bays.forEach(B => { const w = k(B); av += w / bays.length; for (const q of B.m) { q.m.userData.b = q.k * (.05 + .95 * w); q.m.color.setScalar(q.m.userData.b); } for (const l of B.l) l.material.opacity = w; for (const g of B.g) g.material.opacity = .5 * w; }); fl.material.userData.b = .92 * st.br * (.2 + .8 * av); fl.material.color.setScalar(fl.material.userData.b); };
  // מסתירים תאים שכבר מאחורי המצלמה, כדי לא לצייר לחינם
  return { G, zE, sun, dust, em, light, bays, rays };
}
// אלומת אור רכה מלמעלה
function hallBeam(H, w, h, col, a) { const c = document.createElement('canvas'); c.width = 128; c.height = 256; const x = c.getContext('2d'), d = x.createImageData(128, 256); for (let j = 0; j < 256; j++) for (let i = 0; i < 128; i++) { const v = j / 255, u = Math.abs(i - 63.5) / 63.5, e = .16 + .84 * v, k = Math.max(0, 1 - (u / e) ** 2) ** 1.6 * (1 - v) ** .8 * Math.min(1, v * 8 + .4), o = (j * 128 + i) * 4; d.data[o] = d.data[o + 1] = d.data[o + 2] = 255; d.data[o + 3] = 255 * k; } x.putImageData(d, 0, 0); const m = new H.Q.MeshBasicMaterial({ map: H.tex(c), color: col, transparent: true, opacity: a, blending: H.Q.AdditiveBlending, depthWrite: false, fog: false, side: H.Q.DoubleSide }), q = new H.Q.Mesh(new H.Q.PlaneGeometry(w, h), m); q.renderOrder = 3; return q; }
// מילה גדולה מזהב, בשורה או בשתיים. מוחזרת עם הגובה האמיתי שלה
function hallWord(H, name, WW, grave, max = 600) {
  const ws = name.split(' '), two = ws.length > 1 && name.length > 9; let cut = 1, bd = 1e9; if (two) for (let i = 1; i < ws.length; i++) { const d = Math.abs(ws.slice(0, i).join(' ').length - ws.slice(i).join(' ').length); if (d < bd) { bd = d; cut = i; } }
  const L = two ? [ws.slice(0, cut).join(' '), ws.slice(cut).join(' ')] : [name], cw = 1600, ch = 760, wc = document.createElement('canvas'); wc.width = cw; wc.height = ch; const x = wc.getContext('2d'); x.direction = 'rtl'; x.textAlign = 'center'; x.textBaseline = 'middle'; let z = two ? 330 : max; do { x.font = `700 ${z}px Plex, sans-serif`; z -= 6; } while (Math.max(...L.map(t => x.measureText(t).width)) > cw * .94 && z > 60);
  const row = (t, i, dy) => x.fillText(t, cw / 2, ch / 2 + dy + (i - (L.length - 1) / 2) * z * 1.12), lay = (t, i) => { const y = ch / 2 + (i - (L.length - 1) / 2) * z * 1.12, gr = x.createLinearGradient(0, y - z * .42, 0, y + z * .42); (grave ? ['#FFFFFF', '#EDE8DF', '#BDB6AA'] : ['#FFF8E0', '#F8DC9A', '#D9A347']).forEach((c, k) => gr.addColorStop([0, .5, 1][k], c)); x.fillStyle = gr; row(t, i, 0); };
  // עובי: שכבות כהות מתחת, כאילו האותיות יצוקות
  x.fillStyle = grave ? '#4A463F' : '#5C3A10'; for (let k = 14; k > 0; k--) L.forEach((t, i) => row(t, i, k)); x.shadowColor = 'rgba(8,3,1,.9)'; x.shadowBlur = 46; L.forEach(lay); x.shadowBlur = 0; L.forEach(lay);
  const w = Math.max(...L.map(t => x.measureText(t).width)) / cw, k = Math.min(1.6, .92 / w), m = new H.Q.MeshBasicMaterial({ map: H.tex(wc), transparent: true, opacity: 0, fog: false, depthWrite: false }), q = new H.Q.Mesh(new H.Q.PlaneGeometry(WW * k, WW * k * ch / cw), m); q.renderOrder = 4; return { q, m, h: WW * k * ch / cw * Math.min(1, L.length * z * 1.16 / ch), W: WW * k };
}
const spot = (H, w, h) => { const q = new H.Q.Mesh(H.plane(w, h), H.shadeM.clone()); q.rotation.x = -Math.PI / 2; q.renderOrder = -1; return q; };

/* ---------- פרק: הספרים האהובים. כל אחד עומד על כן משלו באלומת אור, והמצלמה עוברת ביניהם במעגל ---------- */
function hallLoved(H, bs, D) {
  const { Q, C, asp } = H, G = new Q.Group(), wide = asp > 1, tan = Math.tan(H.fov * Math.PI / 360), n = bs.length, nv = hallNave(H, -3, 5, { tables: false }), Z = -2.6, R = 1.25, ring = new Q.Group(), ph = 1.02, w = .62; G.add(nv.G, ring); ring.position.z = Z;
  const st = 2 * Math.PI / Math.max(5, n), sd = H.mat(H.TX.side, .8), tp = H.mat(H.TX.door, .6), B = bs.map((b, i) => { const a = i * st, g = new Q.Group(), px = Math.sin(a) * R, pz = Math.cos(a) * R; g.position.set(px, 0, pz); g.rotation.y = a; const p = new Q.Mesh(new Q.BoxGeometry(.40, ph, .34), [sd, sd, tp, sd, sd, sd]); p.position.y = ph / 2; g.add(p); const cap = new Q.Mesh(new Q.BoxGeometry(.50, .05, .44), H.mat(H.TX.cornice, .9)); cap.position.y = ph; g.add(cap); const q = H.book3(H.coverT(b.cv), w, .055); q.position.set(0, ph + .04 + w * .75, .02); q.rotation.x = -.10; q.renderOrder = 2; g.add(q); const bm = hallBeam(H, 1.35, 4.6, H.st.lum, 0); bm.position.set(0, ph + 2.2, .12); g.add(bm); const gl = H.glow(H.st.lum, 1.7, 0); gl.position.set(0, ph + .5, -.2); gl.renderOrder = 1; g.add(gl); const s = spot(H, 1.2, 1.1); s.position.y = .004; g.add(s); ring.add(g); return { q, bm, gl, a, t: 0 }; });
  const step = (D - 800) / n, at = i => 150 + i * step, cy = ph + w * .72, d0 = Math.max(.88 / (2 * tan * asp), 1.7) + R;
  B.forEach((b, i) => { b.t = at(i); });
  return { G, at, step, lands: B.map(b => b.t + 350), tick(t) {
    // עוצר ברכות ליד כל ספר וממשיך לבא
    const v = Math.max(0, Math.min(n - 1, (t - 150) / step - .12)), i = Math.floor(v), f = v - i, g = i + hsm(Math.max(0, (f - .42) / .58)), a = .10 * Math.sin(t / 1500), rot = -g * st, out = hsm((t - D + 1300) / 1300), d = hmix(d0, d0 * 1.10, out) + .5 * (1 - hsm(t / 1500)) + .22 * hbell((f - .71) / .3); C.clearViewOffset(); ring.rotation.y = rot; C.position.set(Math.sin(a) * d, cy + .10 * d * .5, Z + Math.cos(a) * d); C.lookAt(Math.sin(a) * R * .6, cy - .10 * d * tan, Z + R); C.updateMatrixWorld(); H.setDim(.40);
    B.forEach((b, k) => { const u = Math.max(0, 1 - Math.abs(g - k) * 1.6), o = hsm(u) * hsm((t - 200) / 900); b.bm.material.opacity = .5 * o; b.gl.material.opacity = .5 * o; H.tint(b.q, .22 + .76 * o); });
  } };
}

/* ---------- המגדל, ולצידו השנים הקודמות ---------- */
// ערימה של שנה אחרת: גוף אחד, וכל ספר בה הוא פס בצבע השדרה ובעובי שלו
function hallPast(H, L, w, k) { const th = L.map(b => .022 + (b.pages || 260) * .00021), h = th.reduce((a, v) => a + v, 0) * k, c = document.createElement('canvas'); c.width = 128; c.height = 1024; const x = c.getContext('2d'); let y = 1024; L.forEach((b, i) => { const q = th[i] * k / h * 1024, sp = spineOf(b), in0 = Math.round((jit(i) + 1) * 3); y -= q; x.fillStyle = sp.c; x.fillRect(in0, y, 122 + jit(i + 5) * 3, Math.max(1, q - .8)); x.fillStyle = 'rgba(255,225,160,.45)'; x.fillRect(in0 + 10, y, 2, q); x.fillRect(in0 + 108, y, 2, q); x.fillStyle = 'rgba(0,0,0,.35)'; x.fillRect(0, y + q - 1.4, 128, 1.4); }); const m = H.mat(H.tex(c), .8, { transparent: true, alphaTest: .4 }); return { h, q: new H.Q.Mesh(new H.Q.BoxGeometry(w * 1.5, h, w), m), m }; }
