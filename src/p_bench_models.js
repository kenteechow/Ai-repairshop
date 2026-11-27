/* p_bench_models: 落手做用嘅 3D 模型。low poly（圓角擠出、平面著色）加 canvas 貼圖。單位：厘米。
   全部零件經 bpart / bscrew / bflex / bmark 登記，p_bench.js 嘅邏輯先認得。
   機型參數喺 MODELS；每個 build 函數一開始要設 B.S（螺絲比例）、B.matO、B.matStep、B.camPos、B.camLook、B.shadowR。 */
let B = null;
const TOOLS = { hand: '徒手', ph: '十字批', p5: '五角批', y0: '三角批', t5: '星形批 T5', pick: '撬片', suck: '吸盤', spud: '塑膠撬棒', twz: '金屬鑷子', heat: '熱風筒', brush: '毛刷氣吹', alc: '酒精棉', paste: '散熱膏', ipa: '純酒精', flat: '平頭撬片', tape: '膠紙', card: '塑料薄卡', blade: '刀片', knife: '手術刀', uv: 'UV 綠油固化燈', clip: '短接線', mm: '萬用錶（電壓檔）', mmo: '萬用錶（阻值檔）', stencil: '植錫網錫球', psu: '可調電源', thermal: '熱成像儀', flux: '助焊劑', hotair: '熱風槍', iron: '烙鐵吸錫線', bgast: 'BGA 返修台', vac: '真空吸筆' };
const DRIVERS = ['ph', 'p5', 'y0', 't5'];
const METAL = ['twz', 'ph', 'p5', 'y0', 't5'];

/* ---------- 貼圖（全部用 canvas 畫，有快取） ---------- */
const TEX = {};
function tex(key, w, h, draw) { return TEX[key] || (TEX[key] = canvasTex(w, h, draw)); }
function texRep(key, base, rx, ry) { if (TEX[key]) return TEX[key]; const t = base.clone(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.needsUpdate = true; return (TEX[key] = t); }
function pcbTex(key, base, trace, seed) {
  return tex('pcb' + key, 256, 256, g => {
    const r = RNG(seed); g.fillStyle = base; g.fillRect(0, 0, 256, 256); g.strokeStyle = trace; g.lineWidth = 2;
    for (let i = 0; i < 46; i++) { let x = r() * 256, y = r() * 256; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 3; k++) { if (r() < 0.5) x += (r() - 0.5) * 120; else y += (r() - 0.5) * 120; g.lineTo(x, y); } g.stroke(); g.fillStyle = trace; g.beginPath(); g.arc(x, y, 3, 0, 7); g.fill(); }
    for (let i = 0; i < 14; i++) { const x = r() * 230, y = r() * 230, w = 10 + r() * 26, h = 8 + r() * 20; g.fillStyle = '#15171a'; g.fillRect(x, y, w, h); g.fillStyle = '#9aa0a6'; for (let p = x + 1; p < x + w - 1; p += 4) { g.fillRect(p, y - 2, 2, 2); g.fillRect(p, y + h, 2, 2); } }
    g.fillStyle = '#c9a227'; for (let i = 0; i < 60; i++) g.fillRect(r() * 252, r() * 252, 3, 2);
    g.fillStyle = 'rgba(255,255,255,.75)'; g.font = '7px sans-serif'; for (let i = 0; i < 16; i++) g.fillText(['U', 'C', 'R', 'L', 'Q'][Math.floor(r() * 5)] + Math.floor(r() * 99), r() * 236, r() * 250);
  });
}
function battTex(key, accent, l1, l2) {
  return tex('batt' + key, 256, 512, g => {
    g.fillStyle = '#17191c'; g.fillRect(0, 0, 256, 512); g.fillStyle = '#24272b'; g.fillRect(14, 14, 228, 484);
    g.fillStyle = accent; g.fillRect(14, 14, 228, 26);
    g.fillStyle = '#e9e9e6'; g.font = 'bold 22px sans-serif'; g.fillText('Li-ion Polymer', 28, 78); g.font = '18px sans-serif'; g.fillText(l1, 28, 108); g.fillText(l2, 28, 134);
    g.font = '12px sans-serif'; g.fillStyle = '#a9aba8'; ['警告：切勿刺穿、屈曲或者加熱', '更換時請勿用金屬工具撬起', '舊電池請交回收點'].forEach((t, i) => g.fillText(t, 28, 170 + i * 18));
    g.strokeStyle = '#e9e9e6'; g.lineWidth = 3; g.beginPath(); g.moveTo(52, 300); g.lineTo(84, 244); g.lineTo(116, 300); g.closePath(); g.stroke(); g.fillStyle = '#e9e9e6'; g.fillRect(82, 262, 4, 20); g.fillRect(82, 287, 4, 4);
    g.strokeRect(150, 248, 44, 52); g.beginPath(); g.moveTo(144, 242); g.lineTo(200, 306); g.moveTo(200, 242); g.lineTo(144, 306); g.stroke();
    for (let x = 28; x < 228; x += 3 + (x * 7 % 5)) g.fillRect(x, 420, 1 + (x % 3), 44);
  });
}
function glassTex(key, crack, home) {
  return tex('glass' + key, 256, 512, g => {
    const gr = g.createLinearGradient(0, 0, 256, 512); gr.addColorStop(0, '#0d1524'); gr.addColorStop(0.5, '#05070b'); gr.addColorStop(1, '#0b1220'); g.fillStyle = gr; g.fillRect(0, 0, 256, 512);
    g.fillStyle = 'rgba(255,255,255,.07)'; g.beginPath(); g.moveTo(40, 0); g.lineTo(120, 0); g.lineTo(0, 300); g.lineTo(0, 150); g.fill();
    g.fillStyle = '#000'; g.fillRect(92, 14, 72, 12); g.fillStyle = '#1b2433'; g.beginPath(); g.arc(178, 20, 5, 0, 7); g.fill();
    if (home) { g.strokeStyle = '#3a4250'; g.lineWidth = 4; g.beginPath(); g.arc(128, 470, 24, 0, 7); g.stroke(); }
    if (crack) { const r = RNG(9); g.strokeStyle = 'rgba(235,240,248,.85)'; const cx = 96, cy = 330; for (let i = 0; i < 11; i++) { let a = i * 0.57 + r() * 0.3, x = cx, y = cy; g.lineWidth = 1 + r() * 1.6; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 6; k++) { a += (r() - 0.5) * 0.5; x += Math.cos(a) * (18 + r() * 34); y += Math.sin(a) * (18 + r() * 34); g.lineTo(x, y); } g.stroke(); } g.lineWidth = 1; [22, 46, 80].forEach(rr => { g.beginPath(); g.arc(cx, cy, rr, r() * 6, r() * 6 + 2.4); g.stroke(); }); }
  });
}
function aluTex(key, col) { return tex('alu' + key, 256, 256, g => { const r = RNG(5); g.fillStyle = col; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 520; i++) { g.fillStyle = 'rgba(' + (r() < 0.5 ? '255,255,255' : '0,0,0') + ',' + (0.02 + r() * 0.05) + ')'; g.fillRect(0, r() * 256, 256, 1); } }); }
function matTex() { return tex('esd', 256, 256, g => { const r = RNG(3); g.fillStyle = '#46705f'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 2600; i++) { g.fillStyle = 'rgba(' + (r() < 0.5 ? '255,255,255' : '0,0,0') + ',' + r() * 0.05 + ')'; g.fillRect(r() * 256, r() * 256, 2, 2); } g.strokeStyle = 'rgba(255,255,255,.07)'; g.lineWidth = 1; for (let i = 0; i <= 256; i += 32) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 256); g.moveTo(0, i); g.lineTo(256, i); g.stroke(); } g.strokeStyle = 'rgba(255,255,255,.14)'; g.lineWidth = 2; g.strokeRect(0, 0, 256, 256); }); }
function deskTex() { return tex('desk', 256, 256, g => { const r = RNG(12); const cs = ['#9c6232', '#a86c3a', '#93592c', '#a2673a']; for (let y = 0; y < 256; y += 64) { g.fillStyle = cs[(y / 64) % 4]; g.fillRect(0, y, 256, 64); for (let i = 0; i < 9; i++) { g.fillStyle = 'rgba(90,45,20,' + (0.06 + r() * 0.08) + ')'; g.fillRect(0, y + 4 + r() * 56, 256, 1 + r() * 2); } g.fillStyle = '#7a4a2a'; g.fillRect(0, y + 62, 256, 2); } }); }
function cellTex(sorted) { return tex('cell' + sorted, 64, 64, g => { g.fillStyle = '#3a312c'; g.fillRect(0, 0, 64, 64); if (sorted) { g.strokeStyle = '#d7dbdf'; g.lineWidth = 3; g.strokeRect(3, 3, 58, 58); } else { g.fillStyle = '#4e433c'; for (let x = 8; x < 64; x += 16) for (let y = 8; y < 64; y += 16) { g.beginPath(); g.arc(x, y, 2, 0, 7); g.fill(); } } }); }
function screwTex(drive) {
  return tex('scr' + drive, 64, 64, g => {
    const gr = g.createRadialGradient(24, 22, 4, 32, 32, 32); gr.addColorStop(0, '#f4f6f8'); gr.addColorStop(1, '#8e959c'); g.fillStyle = gr; g.beginPath(); g.arc(32, 32, 32, 0, 7); g.fill();
    g.strokeStyle = '#14171a'; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath();
    const n = drive === 'ph' ? 4 : drive === 'p5' ? 5 : drive === 'y0' ? 3 : 6, L = drive === 't5' ? 15 : 19;
    for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + i * 2 * Math.PI / n; g.moveTo(32, 32); g.lineTo(32 + Math.cos(a) * L, 32 + Math.sin(a) * L); } g.stroke();
    if (drive === 'p5' || drive === 't5') { g.fillStyle = '#14171a'; g.beginPath(); g.arc(32, 32, 9, 0, 7); g.fill(); }
  });
}
function pinTex(key, cols, rows, body, pin) { return tex('pin' + key, 128, 64, g => { g.fillStyle = body; g.fillRect(0, 0, 128, 64); g.fillStyle = pin; const cw = 120 / cols, rh = 56 / rows; for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) g.fillRect(4 + i * cw + cw * 0.2, 4 + j * rh + rh * 0.2, cw * 0.6, rh * 0.6); }); }
function flexTex() { return tex('flex', 64, 64, g => { g.fillStyle = '#c9811b'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#8a5510'; for (let y = 6; y < 64; y += 8) g.fillRect(0, y, 64, 3); g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(0, 0, 64, 3); }); }
function ramTex() { return tex('ram', 256, 64, g => { g.fillStyle = '#1e5c2c'; g.fillRect(0, 0, 256, 64); g.fillStyle = '#121416'; for (let i = 0; i < 8; i++) g.fillRect(10 + i * 30, 10, 22, 30); g.fillStyle = '#f2f2ee'; g.fillRect(96, 14, 64, 22); g.fillStyle = '#222'; g.font = 'bold 11px sans-serif'; g.fillText('DDR 16GB', 100, 30); g.fillStyle = '#c9a227'; for (let x = 6; x < 250; x += 4) g.fillRect(x, 52, 2, 12); }); }
function ssdTex() { return tex('ssd', 256, 64, g => { g.fillStyle = '#101214'; g.fillRect(0, 0, 256, 64); g.fillStyle = '#eceae4'; g.fillRect(40, 8, 150, 48); g.fillStyle = '#1a1a1a'; g.font = 'bold 16px sans-serif'; g.fillText('NVMe SSD 1TB', 50, 30); g.font = '10px sans-serif'; g.fillText('M.2 2280  3.3V 2.5A', 50, 46); g.fillStyle = '#c9a227'; for (let y = 4; y < 60; y += 4) g.fillRect(0, y, 10, 2); }); }
function finTex() { return tex('fin', 64, 64, g => { g.fillStyle = '#aab1b8'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#5c646c'; for (let x = 2; x < 64; x += 6) g.fillRect(x, 0, 2, 64); }); }
function dustTex() { return tex('dust', 128, 128, g => { const r = RNG(11); for (let i = 0; i < 900; i++) { g.fillStyle = 'rgba(' + (150 + r() * 40) + ',' + (140 + r() * 30) + ',' + (120 + r() * 30) + ',' + (0.3 + r() * 0.6) + ')'; g.beginPath(); g.arc(r() * 128, r() * 128, 2 + r() * 6, 0, 7); g.fill(); } }); }
function labelTex(key, bg, fg, lines, size) { return tex('lab' + key, 256, 128, g => { g.fillStyle = bg; g.fillRect(0, 0, 256, 128); g.fillStyle = fg; g.font = 'bold ' + (size || 30) + 'px sans-serif'; g.textAlign = 'center'; lines.forEach((t, i) => g.fillText(t, 128, 128 / (lines.length + 1) * (i + 1) + 10, 240)); }); }
function coilTex() { return tex('coil', 256, 256, g => { g.fillStyle = '#17191c'; g.fillRect(0, 0, 256, 256); g.strokeStyle = '#b06a2c'; g.lineWidth = 4; for (let r = 30; r < 100; r += 8) { g.beginPath(); g.arc(128, 150, r, 0, 7); g.stroke(); } g.fillStyle = '#9aa0a6'; g.fillRect(20, 14, 216, 30); g.fillStyle = '#17191c'; g.font = '12px sans-serif'; g.fillText('NFC / WPC', 96, 34); }); }
function backTex(key, c1, c2) { return tex('back' + key, 256, 512, g => { const gr = g.createLinearGradient(0, 0, 256, 512); gr.addColorStop(0, c1); gr.addColorStop(1, c2); g.fillStyle = gr; g.fillRect(0, 0, 256, 512); g.fillStyle = 'rgba(255,255,255,.1)'; g.beginPath(); g.moveTo(170, 0); g.lineTo(256, 0); g.lineTo(256, 512); g.lineTo(40, 512); g.fill(); g.fillStyle = 'rgba(255,255,255,.5)'; g.font = 'bold 20px sans-serif'; g.textAlign = 'center'; g.fillText('POLARIS', 128, 400); }); }
function crackTex() { return tex('crk', 256, 512, g => { const q = RNG(9); g.clearRect(0, 0, 256, 512); g.strokeStyle = 'rgba(235,240,245,.9)'; for (let i = 0; i < 16; i++) { let x = 70, y = 350; g.lineWidth = 1 + q() * 2; g.beginPath(); g.moveTo(x, y); const a = i * 0.39 + q() * 0.2; for (let k = 0; k < 6; k++) { x += Math.cos(a + (q() - 0.5) * 0.7) * 50; y += Math.sin(a + (q() - 0.5) * 0.7) * 60; g.lineTo(x, y); } g.stroke(); } g.fillStyle = 'rgba(10,12,14,.75)'; g.beginPath(); g.arc(70, 350, 13, 0, 7); g.fill(); }); }
function corrTex() { return tex('corr', 128, 256, g => { const q = RNG(12); g.clearRect(0, 0, 128, 256); for (let i = 0; i < 70; i++) { g.fillStyle = q() > 0.45 ? 'rgba(84,170,120,' + (0.5 + q() * 0.4) + ')' : 'rgba(236,238,230,' + (0.5 + q() * 0.4) + ')'; g.beginPath(); g.arc(q() * 128, q() * 256, 3 + q() * 10, 0, 7); g.fill(); } }); }
function kbTex() { return tex('kb', 512, 224, g => { g.fillStyle = '#17191c'; g.fillRect(0, 0, 512, 224); for (let r = 0; r < 6; r++) { const n = r === 5 ? 9 : 14, w = 512 / n; for (let i = 0; i < n; i++) { const sp = r === 5 && i === 4; g.fillStyle = '#2b2f35'; g.fillRect(i * w + 3, r * 37 + 4, (sp ? w * 4 : w) - 6, 30); if (sp) i += 3; } } g.fillStyle = '#c0392b'; g.beginPath(); g.arc(256, 113, 6, 0, 7); g.fill(); }); }
function lcdTex(bad) { return tex('lcd' + (bad ? 1 : 0), 512, 320, g => { const gr = g.createLinearGradient(0, 0, 512, 320); gr.addColorStop(0, '#2a6fb0'); gr.addColorStop(1, '#173a63'); g.fillStyle = gr; g.fillRect(0, 0, 512, 320); g.fillStyle = 'rgba(255,255,255,.85)'; for (let i = 0; i < 5; i++) g.fillRect(24, 24 + i * 44, 26, 26); g.fillStyle = 'rgba(10,14,20,.8)'; g.fillRect(0, 296, 512, 24); if (bad) { ['#ff3df0', '#3dff7a', '#ffffff', '#35c8ff', '#ff3df0', '#ffe14a'].forEach((c, i) => { g.fillStyle = c; g.fillRect(150 + i * 47 + (i % 2) * 9, 0, 2 + (i % 3), 320); }); g.fillStyle = '#05060a'; g.beginPath(); g.ellipse(430, 70, 95, 60, 0.5, 0, 7); g.fill(); g.fillStyle = 'rgba(120,60,160,.6)'; g.beginPath(); g.ellipse(420, 84, 120, 78, 0.5, 0, 7); g.fill(); g.fillStyle = '#05060a'; g.beginPath(); g.ellipse(436, 66, 80, 46, 0.5, 0, 7); g.fill(); } }); }

/* ---------- 基本形狀 ---------- */
/* 冇環境貼圖，金屬度太高會變黑，所以一律打折 */
function bmat(col, o) { const p = Object.assign({ color: col, roughness: 0.75, metalness: 0, flatShading: true }, o || {}); p.metalness *= 0.4; return new THREE.MeshStandardMaterial(p); }
function shade(m) { m.castShadow = true; m.receiveShadow = true; return m; }
function bb(par, w, h, d, col, x, y, z, opt) { const m = shade(new THREE.Mesh(geoBox(), bmat(col, opt))); m.scale.set(w, h, d); m.position.set(x, y, z); par.add(m); return m; }
function bcyl(par, r, h, seg, col, x, y, z, opt) { const m = shade(new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, seg), bmat(col, opt))); m.position.set(x, y, z); par.add(m); return m; }
function rrShape(w, d, r) { const s = new THREE.Shape(), x = -w / 2, y = -d / 2; r = Math.min(r, w / 2 - 0.01, d / 2 - 0.01); s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + d - r); s.quadraticCurveTo(x + w, y + d, x + w - r, y + d); s.lineTo(x + r, y + d); s.quadraticCurveTo(x, y + d, x, y + d - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s; }
/* 圓角板；hole>0 就係一個框（邊厚 hole） */
function rb(par, w, h, d, r, col, x, y, z, opt, hole) {
  const s = rrShape(w, d, r); if (hole) s.holes.push(rrShape(w - 2 * hole, d - 2 * hole, Math.max(0.05, r - hole)));
  const g = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: 3 }); g.rotateX(Math.PI / 2); g.translate(0, h / 2, 0);
  const m = shade(new THREE.Mesh(g, bmat(col, opt))); m.position.set(x, y, z); par.add(m); return m;
}
/* 平放嘅貼圖面 */
function decal(par, w, d, t, x, y, z, o) { o = o || {}; const g = new THREE.PlaneGeometry(w, d); g.rotateX(o.down ? Math.PI / 2 : -Math.PI / 2); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: t, roughness: o.rough === undefined ? 0.7 : o.rough, metalness: o.metal || 0, transparent: !!o.tr, opacity: o.op === undefined ? 1 : o.op, depthWrite: !o.tr })); m.position.set(x, y, z); if (o.ry) m.rotation.y = o.ry; m.receiveShadow = true; par.add(m); return m; }
/* 沿住幾點行嘅線材 */
function bpath(par, pts, w, h, col) { const g = new THREE.Group(); for (let i = 0; i < pts.length - 1; i++) { const a = new THREE.Vector3(pts[i][0], pts[i][1], pts[i][2]), b = new THREE.Vector3(pts[i + 1][0], pts[i + 1][1], pts[i + 1][2]), m = shade(new THREE.Mesh(geoBox(), bmat(col))); m.scale.set(w, h, a.distanceTo(b) + w * 0.5); m.position.copy(a).add(b).multiplyScalar(0.5); m.lookAt(b); g.add(m); } par.add(g); return g; }

/* ---------- 登記零件 ---------- */
function bpart(id, obj, o) { o = o || {}; obj.traverse(m => { m.userData.pid = id; }); B.parts[id] = { o: obj, home: obj.position.clone(), hr: obj.rotation.z, tray: o.tray ? new THREE.Vector3(o.tray[0], o.tray[1], o.tray[2]) : null, alt: o.alt ? new THREE.Vector3(o.alt[0], o.alt[1], o.alt[2]) : null, cover: o.cover || null }; B.st[id] = 'home'; if (o.start === 'tray') { obj.position.copy(B.parts[id].tray); B.st[id] = 'tray'; } obj.traverse(m => { if (m.isMesh) B.pickables.push(m); }); return obj; }
function bdec(id, m, hidden) { B.dec[id] = m; if (hidden) m.visible = false; return m; }
/* 螺絲：頭有批頭紋、有螺桿（長短睇得出）；孔有銅環，長螺絲位多一個外環 */
function bscrew(id, x, y, z, o) {
  o = o || {}; const S = B.S, long = o.len === '長', g = new THREE.Group(); if (o.axis === 'z') z += 0.07 * S; else y += 0.07 * S; g.position.set(x, y, z);
  const spin = new THREE.Group(), head = shade(new THREE.Mesh(new THREE.CylinderGeometry(0.25 * S, 0.2 * S, 0.12 * S, 10), bmat('#c9ced4', { metalness: 0.6, roughness: 0.35 }))); spin.add(head);
  const cap = new THREE.Mesh(new THREE.CircleGeometry(0.23 * S, 12), new THREE.MeshStandardMaterial({ map: screwTex(o.drive || 'ph'), metalness: 0.3, roughness: 0.45 })); cap.rotation.x = -Math.PI / 2; cap.position.y = 0.063 * S; spin.add(cap);
  const sl = (long ? 1.1 : o.len === '短' ? 0.45 : 0.7) * S, shaft = shade(new THREE.Mesh(new THREE.CylinderGeometry(0.09 * S, 0.075 * S, sl, 6), bmat('#7f858b', { metalness: 0.5, roughness: 0.5 }))); shaft.position.y = -0.06 * S - sl / 2; spin.add(shaft);
  const tilt = new THREE.Group(); tilt.add(spin); if (o.axis === 'z') tilt.rotation.x = Math.PI / 2; g.add(tilt);
  const hd = new THREE.Group(), own = o.on ? B.parts[o.on] : null; if (own) hd.position.set(x - own.home.x, y - own.home.y, z - own.home.z); else hd.position.set(x, y, z); if (o.axis === 'z') hd.rotation.x = Math.PI / 2;
  bcyl(hd, 0.37 * S, 0.06 * S, 10, '#b08d3c', 0, -0.09 * S, 0, { metalness: 0.7, roughness: 0.35 }); bcyl(hd, 0.16 * S, 0.065 * S, 8, '#060707', 0, -0.088 * S, 0);
  if (long) { const rg = new THREE.Mesh(new THREE.RingGeometry(0.47 * S, 0.62 * S, 16), new THREE.MeshStandardMaterial({ color: '#f4f6f8', metalness: 0.1, roughness: 0.5, side: THREE.DoubleSide })); rg.rotation.x = -Math.PI / 2; rg.position.y = -0.055 * S; hd.add(rg); }
  (own ? own.o : B.root).add(hd);
  const hit = new THREE.Mesh(new THREE.SphereGeometry(0.66 * S, 8, 6), new THREE.MeshBasicMaterial({ visible: false })); hit.position.set(x, y, z); hit.userData.sid = id; B.root.add(hit); B.pickables.push(hit);
  B.root.add(g);
  const s = B.screws[id] = { g: g, hit: hit, hole: hd, spin: spin, home: new THREE.Vector3(x, y, z), axis: o.axis || 'y', len: o.len || null, cover: o.cover || null, out: false, slot: B.matSlot(Object.keys(B.screws).length), prog: 0 };
  if (o.start === 'mat') { s.out = true; g.position.copy(s.slot); g.rotation.z = Math.PI / 2; }
}
function bmark(id, x, y, z) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.42 * B.S, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffc83d })); m.position.set(x, y, z); m.visible = false; m.userData.eid = id; B.root.add(m); B.marks[id] = m; B.pickables.push(m); }
/* 次序數字：深色圓底、唔做深度測試。只喺拆／裝嗰粒螺絲（sid）嘅步驟先出現（numSync），唔會隔住外殼透出嚟 */
function numSync() { if (!B || !B.nums) return; const st = B.done ? null : B.cur(), on = st && (st.k === 'screws' || st.k === 'drive') ? st.ids : []; B.nums.forEach(n => { n.visible = on.indexOf(n.userData.sid) >= 0; }); }
function bnum(txt, x, y, z, sid) { const t = tex('numb' + txt, 64, 64, (g) => { g.fillStyle = 'rgba(14,17,21,.88)'; g.beginPath(); g.arc(32, 32, 29, 0, 7); g.fill(); g.strokeStyle = '#ffe28a'; g.lineWidth = 3; g.stroke(); g.fillStyle = '#ffe28a'; g.font = 'bold 42px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, 32, 35); }); const m = new THREE.Mesh(new THREE.PlaneGeometry(1.15 * B.S, 1.15 * B.S), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, depthTest: false })); m.renderOrder = 9; m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); m.userData.sid = sid; m.visible = false; (B.nums = B.nums || []).push(m); B.root.add(m); return m; }
/* 排線／電線：由 far 行去 sock 個插座。type 'flex' 係橙色軟排線加黑色扣頭；'wire' 係幾條膠皮線加白色插頭。
   成條線喺 far 嗰邊做支點，拔起時扣頭向上翹。 */
function bflex(id, sock, far, o) {
  o = o || {}; const S = B.S, w = o.w || 0.9, g = new THREE.Group(), dx = sock[0] - far[0], dz = sock[2] - far[1], L = Math.hypot(dx, dz), hl = (o.hl || 0.55) * S;
  g.position.set(far[0], sock[1], far[1]); g.rotation.y = Math.atan2(-dz, dx);
  if (o.type === 'wire') {
    const cols = o.colors || ['#c0392b', '#c0392b', '#161616', '#161616'], t = w / cols.length;
    cols.forEach((c, i) => bb(g, L - hl * 0.5, t * 0.8, t * 0.8, c, (L - hl * 0.5) / 2, 0.02 * S, -w / 2 + t * (i + 0.5)));
    bb(g, hl, 0.32 * S, w + 0.25 * S, '#eeeeea', L - hl / 2, 0.05 * S, 0); decal(g, hl * 0.8, w, pinTex('w' + cols.length, 1, cols.length, '#eeeeea', '#2a2a2a'), L - hl / 2, 0.215 * S, 0);
  } else {
    bb(g, L - hl * 0.6, 0.035 * S, w * 0.82, '#c9811b', (L - hl * 0.6) / 2, 0, 0); decal(g, L - hl * 0.6, w * 0.82, texRep('flex' + Math.round(L * 3), flexTex(), Math.max(1, L / w), 1), (L - hl * 0.6) / 2, 0.02 * S, 0);
    bb(g, hl, 0.16 * S, w, '#111315', L - hl / 2, 0.05 * S, 0); decal(g, hl * 0.9, w * 0.9, pinTex('f', 12, 2, '#111315', '#c9a227'), L - hl / 2, 0.135 * S, 0); bb(g, hl * 0.2, 0.17 * S, w * 1.04, '#aeb4ba', L - hl * 0.95, 0.05 * S, 0, { metalness: 0.6, roughness: 0.4 });
  }
  /* 板上個插座，拔咗先見到 */
  const sk = new THREE.Group(); sk.position.set(sock[0], sock[1] - 0.05 * S, sock[2]); sk.rotation.y = g.rotation.y; bb(sk, hl * 1.15, 0.08 * S, w * 1.12, '#8d949b', 0, 0, 0, { metalness: 0.5, roughness: 0.4 }); bb(sk, hl * 0.8, 0.09 * S, w * 0.8, '#3a2f12', 0, 0, 0); B.root.add(sk); bdec('sock_' + id, sk);
  B.root.add(g); return bpart(id, g, { cover: o.cover });
}
/* 枱墊、磁墊、零件盤。n = 螺絲總數 */
function benchBase(n, trays) {
  const S = B.S, st = B.matStep, rows = Math.max(1, Math.ceil(n / 4)), o = B.matO, w = 4 * st, d = rows * st;
  rb(B.root, w + st * 0.3, 0.12 * S, d + st * 0.3, 0.3 * S, '#4a3a30', o.x + 1.5 * st, 0.06 * S, o.z + (rows - 1) * st / 2);
  decal(B.root, w, d, texRep('cell' + G.own.mat + rows, cellTex(G.own.mat ? 1 : 0), 4, rows), o.x + 1.5 * st, 0.125 * S, o.z + (rows - 1) * st / 2);
  /* 零件盤：[x, z, 闊, 深, 類別]。new 新零件（綠）、old 舊零件（紅）、keep 拆落嚟等陣裝返（灰）。新舊分開放，唔會撈亂 */
  const TL = { new: ['新零件', '#1f7a45', '#2e9e5b'], old: ['舊零件 · 唔再用', '#8a2f2f', '#b84a4a'], keep: ['拆落嚟 · 等陣裝返', '#3d4650', '#5a6672'] };
  (trays || []).forEach(t => { const L = TL[t[4] || 'keep'], lh = 1.7 * S; rb(B.root, t[2], 0.1 * S, t[3], 0.5 * S, '#4a3a30', t[0], 0.05 * S, t[1]); rb(B.root, t[2], 0.3 * S, t[3], 0.5 * S, L[2], t[0], 0.15 * S, t[1], null, 0.25 * S); decal(B.root, Math.min(t[2], lh * 7), lh, labelTex('tray' + t[4], L[1], '#ffffff', [L[0]], 64), t[0], 0.02, t[1] - t[3] / 2 - lh * 0.6); });
}

/* ---------- 機型 ---------- */
const MODELS = {
  ip14: { kind: 'phone', name: '側開屏手機 · 直邊全面屏', W: 7.15, D: 14.67, tabs: 3, brTool: 'y0', br: [[0.95, 1.65, '短'], [2.85, 1.6, '短'], [1.9, -0.75, '長']], body: '#3b4048', cap: ['3.87V  12.7Wh', '3279 mAh'] },
  ipse: { kind: 'phone', name: '側開屏手機 · 有實體主鍵', W: 6.73, D: 13.84, tabs: 2, brTool: 'ph', br: [[0.95, 1.65, '短'], [2.7, 1.6, '長'], [0.95, -0.7, '短'], [2.7, -0.7, '長']], body: '#b9bec4', home: 1, cap: ['3.82V  7.82Wh', '2018 mAh'] },
  and1: { kind: 'android', name: '後蓋開手機 · 玻璃後蓋', W: 7.5, D: 16.2, body: '#2a3440', cap: ['3.88V  19.4Wh', '5000 mAh'] },
  tp14: { kind: 'laptop', name: '商務 14 吋 · 單風扇', W: 32, D: 22, ct: 'ph', it: 'ph', body: '#3a3f45', pcb: ['#1d4a39', '#2c6a52'], cs: [[-14, -9.8, '長'], [-5, -9.8, '長'], [5, -9.8, '長'], [14, -9.8, '長'], [-15, 0, '短'], [15, 0, '短'], [-14, 9.8, '短'], [14, 9.8, '短']], fans: [[-9, -4.5]], chips: [['cpu', 4, -4.5]], hs: [[1.7, -6.8], [6.3, -2.2], [6.3, -6.8], [1.7, -2.2]], batt: 'wire' },
  gm15: { kind: 'laptop', name: '打機 15.6 吋 · 雙風扇', W: 36, D: 25, ct: 'ph', it: 'ph', body: '#1c1e22', pcb: ['#101214', '#3a3f46'], cs: [[-16, -11.3, '長'], [-8, -11.3, '長'], [0, -11.3, '長'], [8, -11.3, '長'], [16, -11.3, '長'], [-17, 0, '短'], [17, 0, '短'], [-16, 11.3, '短'], [-5.5, 11.3, '短'], [5.5, 11.3, '短'], [16, 11.3, '短']], fans: [[-12.5, -6], [12.5, -6]], chips: [['cpu', -3.2, -5.5], ['gpu', 4.6, -5.5]], hs: [[-5.5, -7.8], [-0.9, -3.2], [-0.9, -7.8], [-5.5, -3.2], [2.3, -7.8], [6.9, -7.8], [4.6, -3.2]], batt: 'wire' },
  ub13: { kind: 'laptop', name: '超薄 13 吋 · 鋁殼', W: 30, D: 21, ct: 'p5', it: 't5', body: '#c3c7cb', pcb: ['#15171a', '#3c424a'], alu: 1, cs: [[-13, -9.3, '長'], [13, -9.3, '長'], [-4.5, -9.3, '短'], [4.5, -9.3, '短'], [-14, -1, '短'], [14, -1, '短'], [-13, 9.3, '短'], [-4.5, 9.3, '短'], [4.5, 9.3, '短'], [13, 9.3, '短']], fans: [[-8, -4.5]], chips: [['cpu', 3.4, -4.5]], hs: [[1.1, -6.8], [5.7, -2.2], [5.7, -6.8], [1.1, -2.2]], batt: 'flex' },
  tab10: { kind: 'tablet', name: '10 吋平板 · 膠框貼屏', W: 17, D: 24.5, body: '#8f959b', cap: ['3.82V  28.6Wh', '7500 mAh'] },
  lcd14: { kind: 'lapopen', name: '14 吋手提電腦 · 打開換屏', W: 32, D: 22, body: '#3a3f45' },
  lcd13: { kind: 'lapopen', name: '13 吋薄邊框手提電腦 · 屏框同顯示屏都係用膠黐', W: 30, D: 20, body: '#b9bdc3', glue: 1 },
  mb1: { kind: 'board', name: '手提電腦主板 · 火牛入電、有獨立顯示晶片', W: 30, D: 20 },
  mb2: { kind: 'board', name: '輕薄手提主板 · USB-C PD 入電', W: 26, D: 14 },
  mb3: { kind: 'board', name: '桌面機主板 · ATX 火牛', W: 30, D: 22 },
  pb1: { kind: 'board', name: '手機主板（放大）· 電池座供電', W: 24, D: 14 },
  hdd1: { kind: 'drive', name: '複製機同讀卡器 · 硬碟／SSD／USB 手指／SD／TF 卡', W: 10, D: 14.6 },
  atx: { kind: 'pc', name: 'ATX 中塔 · 四條 RAM 槽', cw: 44, cd: 46, bd: [-6, -4, 24, 30], sock: [-8, -12], cool: [8, 5, 5, 'tower'], k: [[-13.2, -15.6], [-2.8, -8.4], [-2.8, -15.6], [-13.2, -8.4]], slots: [['slotA1', 0.6], ['slotA2', 2.2], ['slotB1', 3.8], ['slotB2', 5.4]], slotZ: -10, use: ['slotA2', 'slotB2'], m2: [-8, -1, 0], m1: [-8, 3.3], pcie: [-9, 6.5], gpu: [-6, 6.5, 24], gs: [[-19.6, 5.6], [-19.6, 7.6]], s24: [5.4, -1], s8: [-14, -18], fp: [3, 10.3], psu: [13, 5, 14.5, 15, 8, 14], tray: [-34, 0, 16, 44], tp: { cpu: [-36, 0.4, -15], cooler: [-33, 2.7, -6], ram1: [-37.5, 1.7, 6], ram2: [-31.5, 1.7, 6], ssd: [-35, 0.4, 17], gpu: [-12, 5.3, -31], panel: [0, 0.4, -54] }, mat: [27, -12], cam: [[-4, 68, 50], [-4, 0, 4]] },
  itx: { kind: 'pc', name: 'ITX 細機箱 · 兩條 RAM 槽', cw: 32, cd: 36, bd: [-5, -6, 17, 17], sock: [-6, -9], cool: [7, 3, 7, 'low'], k: [[-9.3, -12.4], [-2.7, -5.6], [-2.7, -12.4], [-9.3, -5.6]],   /* v1.8.5 安裝孔收細（±3.3），離開背板接口，唔再俾佢遮 */ slots: [['slot1', 0.8], ['slot2', 2.4]], slotZ: -8, use: ['slot1', 'slot2'], m2: [-7, -1.9, 1], m1: [-2.7, -1.9], pcie: [-8.5, 1.6], gpu: [-5.5, 1.6, 17], gs: [[0, 0.8], [0, 2.8]], s24: [3.0, -3.5], s8: [-5.5, -14.2], fp: [1.5, 2.1], psu: [9.5, 4.2, 11.5, 12.5, 6.5, 10], tray: [-26, 0, 16, 40], tp: { cpu: [-27, 0.4, -13], cooler: [-25, 2, -5], ram1: [-29.5, 1.7, 6], ram2: [-23.5, 1.7, 6], ssd: [-26, 0.4, 16], gpu: [-8, 5.3, -27], panel: [0, 0.4, -44] }, mat: [20, -10], cam: [[-4, 56, 42], [-4, 0, 3]] }
};

function battery3D(par, w, h, d, m, isNew) { const g = new THREE.Group(); rb(g, w, h, d, 0.22, '#0f1113', 0, 0, 0); decal(g, w * 0.86, d * 0.9, battTex((isNew ? 'n' : 'o') + m.cap[1], isNew ? '#2e9e5b' : '#6b7178', m.cap[0], m.cap[1]), 0, h / 2 + 0.006, 0); par.add(g); return g; }

/* 側開屏手機：螢幕向右揭開 */
function buildPhone(m, P) {
  const r = B.root, W = m.W, D = m.D; B.S = 0.6; B.matO = new THREE.Vector3(1.6, 0.07, D / 2 + 2.6); B.matStep = 1.15; B.camPos = [-6.2, 30, 23]; B.camLook = [-6.2, 0, 3.0]; B.shadowR = 30;
  const NX = -W / 2 - 5.6, OX = NX - 9.6;   /* 新零件盤、舊零件盤嘅中心 */
  benchBase(4 + m.br.length + (P.crack ? 3 + (m.home ? 2 : 0) : 0), [[NX, 0.5, 8.8, 16.8, 'new'], [OX, 0.5, 8.8, 16.8, 'old']]);
  rb(r, W, 0.45, D, 1.0, m.body, 0, 0.225, 0, { metalness: 0.5, roughness: 0.4 }); rb(r, W, 0.7, D, 1.0, m.body, 0, 0.8, 0, { metalness: 0.5, roughness: 0.4 }, 0.3);
  rb(r, W - 0.6, 0.02, D - 0.6, 0.75, '#16191c', 0, 0.46, 0);
  /* 主板、屏蔽罩、鏡頭、喇叭、震動馬達 */
  rb(r, 2.5, 0.22, 8.8, 0.2, '#0f2a44', 1.85, 0.58, -2.0); decal(r, 2.4, 8.7, pcbTex('ph' + m.W, '#0f2a44', '#2f6fa8', 21), 1.85, 0.695, -2.0);
  const mbd = new THREE.Group(); mbd.position.set(1.85, 0.76, -4.1); rb(mbd, 1.6, 0.12, 1.9, 0.12, '#b9bfc5', 0, 0, 0.7, { metalness: 0.7, roughness: 0.3 }); rb(mbd, 1.3, 0.12, 1.1, 0.1, '#b9bfc5', -0.15, 0, -0.9, { metalness: 0.7, roughness: 0.3 }); r.add(mbd); bpart('board', mbd, { cover: 'lid' }); bdec('oldpaste_board', decal(mbd, 2.4, 5.2, corrTex(), 0, 0.07, 0.3, { tr: 1 }), !P.water);
  /* 機身頂嘅前置鏡頭同感應器位：開咗蓋要用膠紙貼住防塵 */
  { const fc = new THREE.Group(); rb(fc, 1.5, 0.2, 0.7, 0.2, '#101214', 0, 0.1, 0); bcyl(fc, 0.2, 0.22, 8, '#1d3a66', -0.35, 0.11, 0, { metalness: 0.3 }); bcyl(fc, 0.12, 0.22, 8, '#3a1d1d', 0.3, 0.11, 0); hitPad(fc, 2.2, 1.6); fc.position.set(-1.7, 0.6, -D / 2 + 0.9); r.add(fc); bpart('fcam', fc, { cover: 'lid' }); const tp = bb(fc, 2.3, 0.03, 1.2, '#e8d9a0', 0, 0.24, 0, { roughness: 0.6 }); tp.material.transparent = true; tp.material.opacity = 0.8; bdec('tapeon', tp, true); }
  /* 後鏡頭模組：有保護蓋（兩粒螺絲）同排線，可以成個換 */
  const mkCam = () => { const g = new THREE.Group(); rb(g, 2.0, 0.5, 2.0, 0.4, '#101214', 0, 0, 0); [-0.45, 0.45].forEach(o => { bcyl(g, 0.42, 0.52, 10, '#05070a', o, 0.01, -o * 0.6, { metalness: 0.3, roughness: 0.15 }); bcyl(g, 0.2, 0.53, 8, '#1d3a66', o, 0.015, -o * 0.6); }); return g; };
  const cz = -D / 2 + 1.5, cam = mkCam(); cam.position.set(1.95, 0.72, cz); r.add(cam); bpart('cam', cam, { tray: [OX, 0.6, -6.2], alt: [NX, 0.6, -6.2], cover: 'cambr' });
  if (P.cam) { const nc = mkCam(); nc.position.set(NX, 0.6, -6.2); r.add(nc); bdec('newcam', nc); const oc = mkCam(); oc.position.set(OX, 0.6, -6.2); r.add(oc); bdec('oldcam', oc, true); }
  bflex('conn_cam', [-0.3, 0.74, cz], [0.95, cz], { w: 0.8, cover: 'cambr' });
  const cbr = new THREE.Group(); cbr.position.set(1.95, 1.0, cz); rb(cbr, 2.4, 0.07, 2.4, 0.3, '#aeb4ba', 0, 0, 0, { metalness: 0.75, roughness: 0.3 }, 0.42); bb(cbr, 1.6, 0.07, 1.0, '#aeb4ba', -1.9, 0, 0, { metalness: 0.75, roughness: 0.3 }); r.add(cbr); bpart('cambr', cbr, { tray: [-5.2, 0.2, D / 2 + 3.2], cover: 'lid' });
  [[-0.98, -0.98], [0.98, 0.98]].forEach((c, i) => bscrew('cb' + (i + 1), 1.95 + c[0], 1.036, cz + c[1], { cover: 'lid', drive: m.brTool, on: 'cambr' }));
  rb(r, 2.9, 0.38, 1.7, 0.2, '#16181b', -1.6, 0.66, D / 2 - 1.3); decal(r, 2.5, 1.3, pinTex('spk', 14, 6, '#16181b', '#3b4148'), -1.6, 0.855, D / 2 - 1.3);
  rb(r, 1.7, 0.4, 1.5, 0.2, '#6c737b', 1.7, 0.67, D / 2 - 1.35, { metalness: 0.6, roughness: 0.4 }); decal(r, 1.5, 0.6, labelTex('tap', '#6c737b', '#22262a', ['VIBE'], 44), 1.7, 0.875, D / 2 - 1.35);
  rb(r, 1.1, 0.26, 0.5, 0.1, '#0a0a0a', 0, 0.3, D / 2 - 0.2);
  /* 電池同底膠拉帶 */
  const bz = 0.6, bat = battery3D(r, 3.7, 0.34, 9.0, m, false); bat.position.set(-1.35, 0.64, bz); bpart('battery', bat, { tray: [OX, 0.4, 0.5], alt: [NX, 0.4, 0.5], cover: 'lid' });
  const nb = battery3D(r, 3.7, 0.34, 9.0, m, true); nb.position.set(NX, 0.4, 0.5); bdec('newbatt', nb, !!(P.crack || P.cam || P.water));
  const ob = battery3D(r, 3.7, 0.34, 9.0, m, false); ob.position.set(OX, 0.4, 0.5); bdec('oldbatt', ob, true);
  const nbl = decal(bat, 3.7 * 0.86, 9.0 * 0.9, battTex('n' + m.cap[1], '#2e9e5b', m.cap[0], m.cap[1]), 0, 0.18, 0); bdec('lab_new', nbl, true);
  /* 電池底膠拉帶：白色膠帶摺上嚟貼喺電池面，尾段係橙色拉手，有箭嘴指住拉嘅方向 */
  const tabT = tex('pulltab', 64, 128, g => { g.fillStyle = '#f6f6f2'; g.fillRect(0, 0, 64, 128); g.fillStyle = '#ff7a1a'; g.fillRect(0, 70, 64, 58); g.fillStyle = '#1a1a1a'; g.beginPath(); g.moveTo(32, 122); g.lineTo(10, 92); g.lineTo(24, 92); g.lineTo(24, 76); g.lineTo(40, 76); g.lineTo(40, 92); g.lineTo(54, 92); g.closePath(); g.fill(); g.fillStyle = '#9a9a94'; for (let y = 8; y < 64; y += 10) g.fillRect(6, y, 52, 2); });
  for (let i = 0; i < m.tabs; i++) { const t = new THREE.Group(); t.position.set(-1.35 + (i - (m.tabs - 1) / 2) * 1.15, 0.835, bz + 3.6); bb(t, 0.9, 0.05, 1.7, '#f6f6f2', 0, 0, 0); decal(t, 0.9, 1.7, tabT, 0, 0.028, 0); r.add(t); bpart('tab' + (i + 1), t, { cover: 'lid' }); }
  /* 三條排線：電池、顯示、觸控；上面有保護蓋 */
  bflex('conn_batt', [1.25, 0.74, 1.2], [0.2, 1.2], { w: 0.85, cover: 'bracket' });
  bflex('conn_disp', [2.2, 0.74, 0.5], [W / 2 - 0.25, 0.5], { w: 0.75, cover: 'bracket' });
  bflex('conn_digi', [2.2, 0.74, -0.3], [W / 2 - 0.25, -0.3], { w: 0.75, cover: 'bracket' });
  const br = new THREE.Group(); br.position.set(1.9, 0.98, 0.45); rb(br, 2.5, 0.07, 2.9, 0.25, '#aeb4ba', 0, 0, 0, { metalness: 0.75, roughness: 0.3 }); bb(br, 1.6, 0.075, 0.08, '#8a9096', 0, 0, 0.2); bb(br, 0.08, 0.075, 1.6, '#8a9096', -0.4, 0, -0.2); r.add(br); bpart('bracket', br, { tray: [-2.3, 0.2, D / 2 + 3.2], cover: 'lid' });
  m.br.forEach((s, i) => bscrew('b' + (i + 1), s[0], 1.016, s[1], { len: s[2], cover: 'lid', drive: m.brTool, on: 'bracket' }));
  /* 螢幕：支點喺右邊 */
  const piv = new THREE.Group(); piv.position.set(W / 2, 1.15, 0);
  const glass = rb(piv, W, 0.2, D, 1.0, '#090c11', -W / 2, 0.1, 0, { roughness: 0.2, metalness: 0.2 }); decal(piv, W - 0.3, D - 0.3, glassTex('c' + (P.crack ? 1 : 0) + (m.home ? 'h' : ''), P.crack, m.home), -W / 2, 0.202, 0, { rough: 0.15 });
  decal(piv, W - 0.5, D - 0.5, aluTex('lidb', '#8f959b'), -W / 2, -0.002, 0, { down: 1, metal: 0.5 });
  const cup = new THREE.Group(); cup.position.set(-W / 2, 0.21, 4.2); bcyl(cup, 1.6, 0.25, 12, '#d35400', 0, 0.12, 0); bcyl(cup, 0.5, 0.9, 8, '#2b2b2b', 0, 0.6, 0); bb(cup, 2.6, 0.25, 0.4, '#2b2b2b', 0, 1.05, 0); piv.add(cup); bdec('cup', cup, true);
  r.add(piv); bpart('lid', piv, { tray: [OX + W / 2, 0.36, 0.5], alt: [NX + W / 2, 0.36, 0.5] }); B.lidGlass = glass;
  if (P.crack) {
    /* 新舊螢幕都係面向下擺（背面向上），因為要喺背面拆裝聽筒組件同指紋主鍵 */
    const mkL = (x, ck) => { const g = new THREE.Group(); g.position.set(x, 0.42, 0.5); rb(g, W, 0.2, D, 1.0, '#090c11', 0, 0, 0, { roughness: 0.2 }); decal(g, W - 0.3, D - 0.3, glassTex('c' + ck + (m.home ? 'h' : ''), !!ck, m.home), 0, 0.102, 0, { rough: 0.15 }); decal(g, W - 0.5, D - 0.5, aluTex('lidb', '#8f959b'), 0, -0.102, 0, { down: 1, metal: 0.5 }); g.rotation.x = Math.PI; r.add(g); return g; };
    bdec('newlid', mkL(NX, 0)); bdec('oldlid', mkL(OX, 1), true);
    const ez = 0.5 + D / 2 - 1.2, em = new THREE.Group(); em.position.set(OX, 0.57, ez); bb(em, 2.8, 0.14, 0.8, '#1a1c1f', 0, 0, 0); decal(em, 1.6, 0.5, pinTex('spk', 14, 6, '#16181b', '#3b4148'), -0.3, 0.072, 0); bb(em, 0.9, 0.04, 1.7, '#c9811b', 0.8, -0.03, -1.1); bcyl(em, 0.16, 0.15, 8, '#1d3a66', 1.0, 0.01, 0, { metalness: 0.3 }); r.add(em); bpart('earmod', em, { tray: [NX, 0.57, ez] }); em.visible = false;
    [[-1.15, 0], [1.25, 0.05], [0.8, -1.7]].forEach((c, i) => { bscrew('em' + (i + 1), OX + c[0], 0.642, ez + c[1], { drive: m.brTool, on: 'earmod' }); B.screws['em' + (i + 1)].g.visible = false; });
    if (m.home) { const hz = 0.5 - D / 2 + 1.3, hb = new THREE.Group(); hb.position.set(OX, 0.57, hz); bcyl(hb, 0.72, 0.12, 14, '#d9dcdf', 0, 0, 0, { metalness: 0.6, roughness: 0.3 }); bb(hb, 0.7, 0.04, 1.8, '#c9811b', 0, -0.03, 1.2); rb(hb, 2.2, 0.06, 1.1, 0.2, '#aeb4ba', 0, 0.08, 0, { metalness: 0.75, roughness: 0.3 }); r.add(hb); bpart('homebtn', hb, { tray: [NX, 0.57, hz] }); hb.visible = false; [-0.85, 0.85].forEach((x, i) => { bscrew('hb' + (i + 1), OX + x, 0.682, hz, { drive: 'ph', on: 'homebtn' }); B.screws['hb' + (i + 1)].g.visible = false; }); } bdec('newglass', decal(piv, W - 0.3, D - 0.3, glassTex('c0' + (m.home ? 'h' : ''), false, m.home), -W / 2, 0.204, 0, { rough: 0.15 }), true); }
  bscrew('p1', -0.8, 0.3, D / 2, { axis: 'z', drive: 'p5' }); bscrew('p2', 0.8, 0.3, D / 2, { axis: 'z', drive: 'p5' });
  bmark('e1', 0, 1.42, D / 2 - 0.1); bmark('e2', -W / 2 + 0.1, 1.42, 3.2); bmark('e3', -W / 2 + 0.1, 1.42, -3.2); bmark('e4', 0, 1.42, -D / 2 + 0.1);
}

/* 後蓋開手機：機背向上，由後蓋入 */
function buildAndroid(m, P) {
  const r = B.root, W = m.W, D = m.D, bg = P.back; B.S = 0.6; B.matO = new THREE.Vector3(-1.7, 0.07, D / 2 + 2.2); B.matStep = 1.15; B.camPos = bg ? [4.5, 35, 27] : [-0.5, 29, 22.5]; B.camLook = bg ? [4.5, 0, 2.6] : [-0.5, 0, 2.6]; B.shadowR = bg ? 36 : 28;
  benchBase(9, bg ? [[-11.6, 0, 10.4, 18, 'keep'], [10, 0, 9.6, 18.4, 'new'], [20.6, 0, 9.6, 18.4, 'old']] : [[-11.6, 0, 10.4, 18, 'keep'], [8.8, 5.2, 8.6, 9.6, 'new'], [8.8, -6.6, 8.6, 9.6, 'old']]);
  rb(r, W, 0.4, D, 1.1, '#0b0d10', 0, 0.2, 0); rb(r, W, 0.68, D, 1.1, m.body, 0, 0.74, 0, { metalness: 0.5, roughness: 0.4 }, 0.32); rb(r, W - 0.64, 0.02, D - 0.64, 0.8, '#15181b', 0, 0.41, 0);
  rb(r, 6.6, 0.2, 4.7, 0.2, '#0f2a44', 0, 0.52, -5.2); decal(r, 6.5, 4.6, pcbTex('an', '#0f2a44', '#2f6fa8', 33), 0, 0.625, -5.2);
  rb(r, 6.6, 0.18, 1.5, 0.2, '#0f2a44', 0, 0.51, D / 2 - 1.2); decal(r, 6.5, 1.4, pcbTex('an2', '#0f2a44', '#2f6fa8', 34), 0, 0.605, D / 2 - 1.2); rb(r, 1.0, 0.3, 0.5, 0.1, '#9aa0a6', 0, 0.6, D / 2 - 0.55, { metalness: 0.7 });
  rb(r, 2.6, 0.5, 3.2, 0.4, '#101214', -2.0, 0.72, -6.0); [[-2.0, -6.9], [-2.0, -5.7], [-2.0, -4.9]].forEach((c, i) => bcyl(r, 0.46 - i * 0.06, 0.52, 10, '#05070a', c[0], 0.74, c[1], { metalness: 0.3, roughness: 0.15 }));
  const bat = battery3D(r, 5.6, 0.36, 8.2, m, false); bat.position.set(0, 0.62, 1.6); bpart('battery', bat, { tray: [8.8, 0.4, -6.6], alt: [8.8, 0.4, 5.2], cover: 'back' }); const ob = battery3D(r, 5.6, 0.36, 8.2, m, false); ob.position.set(8.8, 0.4, -6.6); bdec('oldbatt', ob, true);
  bdec('lab_new', decal(bat, 5.6 * 0.86, 8.2 * 0.9, battTex('n' + m.cap[1], '#2e9e5b', m.cap[0], m.cap[1]), 0, 0.19, 0), true);
  const nb = battery3D(r, 5.6, 0.36, 8.2, m, true); nb.position.set(8.8, 0.4, 5.2); bdec('newbatt', nb, !!(bg || P.ear));
  /* 聽筒：喺機頂，上保護板冚住，彈片接觸，夾起就換得 */
  const mkEar = () => { const g = new THREE.Group(); rb(g, 1.8, 0.3, 0.8, 0.15, '#2a2d31', 0, 0, 0); decal(g, 1.4, 0.5, pinTex('spk', 14, 6, '#16181b', '#3b4148'), 0, 0.152, 0); [-0.6, 0.6].forEach(x => bb(g, 0.25, 0.05, 0.3, '#c9a227', x, -0.1, 0.5, { metalness: 0.8 })); return g; };
  const ear = mkEar(); ear.position.set(2.2, 0.76, -7.05); r.add(ear); bpart('ear', ear, { tray: [8.8, 0.5, -6.6], alt: [8.8, 0.5, 5.2], cover: 'plate' });
  if (P.ear) { const ne = mkEar(); ne.position.set(8.8, 0.5, 5.2); r.add(ne); bdec('newear', ne); const oe = mkEar(); oe.position.set(8.8, 0.5, -6.6); r.add(oe); bdec('oldear', oe, true); }
  if (bg) { const nf = new THREE.Group(); nf.position.set(20.6, 0.47, 2.6); bb(nf, 3.4, 0.03, 3.4, '#17191c', 0, 0, 0); decal(nf, 3.3, 3.3, coilTex(), 0, 0.02, 0); bb(nf, 0.5, 0.03, 1.2, '#c9811b', 1.2, 0, -2.2); r.add(nf); bpart('nfc', nf, { tray: [10, 0.47, 2.6] }); nf.visible = false; }
  const tab = new THREE.Group(); tab.position.set(1.7, 0.815, 3.4); bb(tab, 1.3, 0.03, 2.4, '#2e9e5b', 0, 0, 0); decal(tab, 1.2, 0.8, labelTex('pull', '#2e9e5b', '#ffffff', ['PULL'], 60), 0, 0.02, 0.5); r.add(tab); bpart('tab1', tab, { cover: 'back' });
  bflex('conn_batt', [-1.0, 0.68, -3.5], [-1.0, -2.45], { w: 1.0, cover: 'plate' });
  const pl = new THREE.Group(); pl.position.set(0, 0.92, -5.0); rb(pl, 6.9, 0.1, 5.3, 0.4, '#17191c', 0, 0, 0); decal(pl, 6.6, 5.0, coilTex(), 0, 0.052, 0); r.add(pl); bpart('plate', pl, { tray: [-11.6, 0.56, -5], cover: 'back' });
  [[-3, -7.2, '短'], [0, -7.3, '長'], [3, -7.2, '短'], [-3.1, -5, '短'], [3.1, -5, '短'], [-3, -2.8, '短'], [0, -2.75, '短'], [3, -2.8, '短'], [1.6, -6.1, '長']].forEach((s, i) => bscrew('a' + (i + 1), s[0], 0.976, s[1], { len: s[2], cover: 'back', drive: 'ph', on: 'plate' }));
  const bk = new THREE.Group(); bk.position.set(0, 1.18, 0); const cov = rb(bk, W, 0.18, D, 1.1, '#1f3b63', 0, 0, 0, { roughness: 0.25, metalness: 0.2 }); decal(bk, W - 0.3, D - 0.3, backTex('a', '#2a5fa0', '#14233c'), 0, 0.092, 0, { rough: 0.2 });
  rb(bk, 2.8, 0.14, 3.6, 0.5, '#0d0f12', -2.0, 0.16, -6.0); [[-2.0, -6.9], [-2.0, -5.7], [-2.0, -4.9]].forEach((c, i) => bcyl(bk, 0.5 - i * 0.06, 0.06, 10, '#1d3a66', c[0], 0.25, c[1], { metalness: 0.4, roughness: 0.1 }));
  const cup = new THREE.Group(); cup.position.set(0, 0.1, 4.2); bcyl(cup, 1.6, 0.25, 12, '#d35400', 0, 0.12, 0); bcyl(cup, 0.5, 0.9, 8, '#2b2b2b', 0, 0.6, 0); bb(cup, 2.6, 0.25, 0.4, '#2b2b2b', 0, 1.05, 0); bk.add(cup); bdec('cup', cup, true);
  bdec('backcrack', decal(bk, W - 0.3, D - 0.3, crackTex(), 0, 0.096, 0, { tr: 1 }), !bg);
  r.add(bk); bpart('back', bk, bg ? { tray: [20.6, 0.35, 0], alt: [10, 0.35, 0] } : { tray: [-11.6, 0.35, 0] }); B.lidGlass = cov;
  if (bg) [['newback', 10, 0], ['oldback', 20.6, 1]].forEach(a => { const g = new THREE.Group(); g.position.set(a[1], 0.35, 0); rb(g, W, 0.18, D, 1.1, '#1f3b63', 0, 0, 0, { roughness: 0.25, metalness: 0.2 }); decal(g, W - 0.3, D - 0.3, backTex('a', '#2a5fa0', '#14233c'), 0, 0.092, 0, { rough: 0.2 }); rb(g, 2.8, 0.14, 3.6, 0.5, '#0d0f12', -2.0, 0.16, -6.0); if (a[2]) { decal(g, W - 0.3, D - 0.3, crackTex(), 0, 0.096, 0, { tr: 1 }); g.rotation.x = Math.PI; g.position.y = 0.3; } r.add(g); bdec(a[0], g, !!a[2]); });
  bmark('e1', 0, 1.4, D / 2 - 0.1); bmark('e2', -W / 2 + 0.1, 1.4, 3.5); bmark('e3', W / 2 - 0.1, 1.4, -3.5); bmark('e4', 0, 1.4, -D / 2 + 0.1);
}

function fan3D(par, id) {
  const g = new THREE.Group(); rb(g, 7, 0.8, 7, 1.2, '#1f2226', 0, 0, 0); bcyl(g, 2.9, 0.82, 14, '#0c0d0f', 0, 0.01, 0);
  for (let i = 0; i < 11; i++) { const a = i * 2 * Math.PI / 11, bl = bb(g, 0.28, 0.5, 1.9, '#3c4148', Math.cos(a) * 1.75, 0.2, Math.sin(a) * 1.75); bl.rotation.y = -a + 0.9; }
  bcyl(g, 1.0, 0.7, 10, '#2a2e33', 0, 0.12, 0); decal(g, 1.5, 1.5, labelTex('fan', '#d8dadc', '#1a1a1a', ['DC 5V', '0.5A'], 40), 0, 0.48, 0);
  bdec('dust_' + id, decal(g, 6, 6, dustTex(), 0, 0.5, 0, { tr: 1, op: 0.95 })); par.add(g); return g;
}
/* 手提電腦：底殼向上 */
function buildLaptop(m, P) {
  const r = B.root, W = m.W, D = m.D, k = W / 32, cs = P.cs, lp = P.lp || null, RV = m.kbfix === 'rivet', jb = P.jobs || [], sh = P.shell || (cs && jb.indexOf('lapshell') >= 0), zC = cs ? -2 * D - 8 : -D - 5, zD = cs ? -3 * D - 15 : -D - 5; B.S = 1.5; B.matO = new THREE.Vector3(W / 2 + 4.5, 0.1, 2.5); B.matStep = 2.7;
  /* 零件維修（lp）：右邊多一對新／舊零件盤，鏡頭拉闊 */
  const tw = lp === 'lbatt' ? W * 0.72 + 3 : 14, NT = [W / 2 + 17 + tw / 2, -7.5], OT = [W / 2 + 17 + tw / 2, 6];
  B.camPos = lp ? [tw / 2 + 5, (72 + tw * 1.1) * k, 36 * k] : cs ? [0, (sh ? 182 : 156) * k, (sh ? 52 : 58) * k] : sh ? [-3, 84 * k, 34 * k] : [-3, 58 * k, 33 * k]; B.camLook = lp ? [tw / 2 + 5, 0, -3] : cs ? [0, 0, sh ? -40 : -27] : sh ? [-3, 0, -14] : [-3, 0, -4.5]; B.shadowR = (lp ? 62 + tw : cs ? (sh ? 190 : 165) : sh ? 66 : 52) * k;
  const nS = m.cs.length + m.fans.length * 3 + m.hs.length + (cs ? 18 : 0) + (lp ? 8 : 0), fy = 1.0;
  benchBase(nS, [[-W / 2 - 9, 2, 15, D + 8, 'keep']].concat(sh ? [[-W / 2 - 2, zD, W + 2, D + 2, 'old'], [W / 2 + 2, zD, W + 2, D + 2, 'new']] : [], cs ? [[-W / 2 - 2, zC, W + 2, D + 2, 'old'], [W / 2 + 2, zC, W + 2, D + 2, 'new']] : [], lp ? [[NT[0], NT[1], tw, 11, 'new'], [OT[0], OT[1], tw, 11, 'old']] : []));
  const metal = m.alu ? { metalness: 0.7, roughness: 0.35 } : { metalness: 0.1, roughness: 0.7 };
  /* C 殼（鍵盤面，由底望入去係個盤）同鍵盤底板 */
  const mkC = ck => { const g = new THREE.Group(); rb(g, W, 0.4, D, 1.4, m.body, 0, 0.2, 0, metal); rb(g, W, 2.1, D, 1.4, m.body, 0, 1.45, 0, metal, 0.55); rb(g, 9.5, 0.03, 6, 0.3, '#3a3f45', 0, 0.41, D * 0.3); if (ck) decal(g, 12, 14, crackTex(), -W / 2 + 7, 0.42, D / 2 - 7.5, { tr: 1 }); return g; };
  const mkK = () => { const g = new THREE.Group(); rb(g, W - 5, 0.05, D * 0.5, 0.3, '#767c83', 0, 0, 0, { metalness: 0.7, roughness: 0.4 }); for (let i = 0; i < 5; i++) bb(g, W - 7, 0.052, 0.12, '#565b61', 0, 0, -D * 0.2 + i * D * 0.1); if (RV) for (let i = 0; i < 9; i++) for (let j = 0; j < 4; j++) bcyl(g, 0.16, 0.07, 8, '#0c0d0f', (i - 4) * (W - 8) / 8, 0.03, (j - 1.5) * D * 0.13); return g; };
  const fr = mkC(false); r.add(fr);
  if (cs) {
    const C = jb.indexOf('shC') >= 0, K = jb.indexOf('lapkbx') >= 0, kz = -D * 0.17, kb = mkK(); kb.position.set(0, 0.43, kz); r.add(kb); bpart('kbd', kb, { tray: [-W / 2 - 2, 0.7, zC + kz], alt: [W / 2 + 2, 0.7, zC + kz], cover: 'guts' });
    /* 熱熔柱款：冇螺絲，改成六組膠柱位（撬點 rv1–rv6），要剷同要熨 */
    [[-1, -1], [0, -1], [1, -1], [-1, 1], [0, 1], [1, 1]].forEach((c, i) => { if (RV) bmark('rv' + (i + 1), c[0] * (W / 2 - 3.6), 0.75, kz + c[1] * D * 0.215); else bscrew('kp' + (i + 1), c[0] * (W / 2 - 3.6), 0.458, kz + c[1] * D * 0.215, { cover: 'guts', drive: 'ph', on: 'kbd' }); });
    if (K) { const nk = mkK(); nk.position.set(W / 2 + 2, 0.7, zC + kz); r.add(nk); bdec('newkbd', nk); const ok = mkK(); ok.position.set(-W / 2 - 2, 0.7, zC + kz); r.add(ok); bdec('oldkbd', ok, true); }
    if (C) { bdec('cshellcrack', decal(fr, 12, 14, crackTex(), -W / 2 + 7, 0.42, D / 2 - 7.5, { tr: 1 })); bpart('cshell', fr, { tray: [-W / 2 - 2, 0, zC], alt: [W / 2 + 2, 0, zC], cover: 'guts' }); const nc = mkC(false); nc.position.set(W / 2 + 2, 0, zC); r.add(nc); bdec('newcshell', nc); const oc = mkC(true); oc.position.set(-W / 2 - 2, 0, zC); r.add(oc); bdec('oldcshell', oc, true); }
  }
  const i0 = r.children.length;
  rb(r, W - 2, 0.12, D * 0.6, 0.4, m.pcb[0], 0, 0.46, -D * 0.18); decal(r, W - 2.2, D * 0.6 - 0.2, pcbTex('lp' + m.W, m.pcb[0], m.pcb[1], 40 + m.W), 0, 0.525, -D * 0.18);
  [-1, 1].forEach((s, i) => { if (!cs && !(lp === 'lhinge' && s > 0)) rb(fr, 3, 1.2, 1.6, 0.3, '#9aa0a6', s * (W / 2 - 3), 1.0, -D / 2 + 1.5, { metalness: 0.7, roughness: 0.3 }); const sp = new THREE.Group(); rb(sp, 4.5, 0.9, 2.2, 0.5, '#101214', 0, 0, 0); decal(sp, 3.6, 1.4, pinTex('spk', 14, 6, '#16181b', '#3b4148'), 0, 0.455, 0); sp.position.set(s * (W / 2 - 4.5), 0.85, D / 2 - 2); r.add(sp); bpart('spk' + (i + 1), sp, { tray: [-W / 2 - 12 + i * 6, 0.5, 14], cover: 'cover' }); });
  /* v1.9.4 喇叭線：喇叭沿機邊行線，插頭插落主板前邊（拆喇叭要先拔） */
  if (cs || lp === 'lspk') [-1, 1].forEach((s, i) => bflex('conn_spk' + (i + 1), [s * (W / 2 - 2.3), 0.66, D * 0.12 - 1.0], [s * (W / 2 - 1.7), D / 2 - 3.2], { type: 'wire', w: 0.5, hl: 0.32, colors: ['#c0392b', '#161616'], cover: 'cover' }));
  const bw = W * 0.72, bd = D * 0.3, bzc = D * 0.29, lb = new THREE.Group(); rb(lb, bw, 0.7, bd, 0.5, '#131517', 0, 0, 0); decal(lb, bw * 0.5, bd * 0.7, labelTex('lb' + m.W, '#e4e4e0', '#1a1a1a', ['Li-ion 11.55V', '57Wh  4950mAh'], 26), -bw * 0.2, 0.355, 0); [-0.17, 0.17].forEach(o => bb(lb, 0.06, 0.02, bd * 0.9, '#2a2d31', bw * o + bw * 0.15, 0.355, 0)); [-1, 1].forEach(q => rb(lb, 1.6, 0.2, 1.6, 0.4, '#1f2226', q * (bw / 2 - 1.2), -0.2, -bd / 2 - 0.5)); lb.position.set(0, 0.76, bzc); r.add(lb); bpart('lbatt', lb, { tray: [0, 0.5, D / 2 + 4 + bd / 2], cover: 'cover' });
  if (cs || lp) [-1, 1].forEach((q, i) => bscrew('lb' + (i + 1), q * (bw / 2 - 1.2), 0.67, bzc - bd / 2 - 0.5, { cover: 'cover', drive: 'ph', on: 'lbatt' }));
  const rx = W / 2 - 7, lr = new THREE.Group(); rb(lr, 7.2, 0.3, 3.1, 0.2, '#1e5c2c', 0, 0, 0); decal(lr, 7, 2.9, ramTex(), 0, 0.155, 0); lr.position.set(rx, 0.68, 0.4); r.add(lr); bpart('lram', lr, { tray: [-W / 2 - 9, 0.5, 9.6], cover: 'cover' });
  const sx = -W / 2 + 6.5, ls = new THREE.Group(); rb(ls, 8, 0.2, 2.2, 0.15, '#101214', 0, 0, 0); decal(ls, 7.8, 2.0, ssdTex(), 0, 0.105, 0); ls.position.set(sx, 0.62, 1.0); r.add(ls); bpart('lssd', ls, { tray: [-W / 2 - 9, 0.4, -11.6], cover: 'cover' });
  if (cs || lp) bscrew('ss1', sx + 3.6, 0.725, 1.0, { cover: 'cover', drive: 'ph', on: 'lssd' });
  if (m.batt === 'flex') bflex('conn_batt', [0, 0.66, bzc - bd / 2 - 1.6], [0, bzc - bd / 2 - 0.1], { w: 2.4, hl: 0.6, cover: 'cover' });
  else bflex('conn_batt', [0, 0.66, bzc - bd / 2 - 1.8], [0, bzc - bd / 2 - 0.1], { type: 'wire', w: 2.0, hl: 0.6, colors: ['#c0392b', '#c0392b', '#c0392b', '#f1f1ee', '#161616', '#161616', '#161616'], cover: 'cover' });
  bflex('conn_kb', [-2.9, 0.66, bzc - bd / 2 - 1.9], [-2.9, bzc - bd / 2 - 0.1], { w: 1.6, hl: 0.5, cover: 'cover' });
  /* 晶片 */
  m.chips.forEach(c => {
    const g = new THREE.Group(); g.position.set(c[1], 0.62, c[2]); rb(g, 3.6, 0.2, 3.6, 0.2, '#2d6a4f', 0, 0, 0); bb(g, 2.3, 0.14, 2.3, '#8d949b', 0, 0.17, 0, { metalness: 0.8, roughness: 0.25 });
    bdec('oldpaste_' + c[0], decal(g, 2.6, 2.6, tex('oldp', 64, 64, x => { const q = RNG(4); x.fillStyle = '#b9b8ac'; x.fillRect(0, 0, 64, 64); for (let i = 0; i < 90; i++) { x.fillStyle = 'rgba(90,88,78,' + q() * 0.5 + ')'; x.fillRect(q() * 64, q() * 64, 2 + q() * 6, 1 + q() * 3); } }), 0, 0.245, 0, { tr: 1 }));
    const np = shade(new THREE.Mesh(new THREE.SphereGeometry(0.5, 8, 6), bmat('#eeeeea', { flatShading: false }))); np.position.y = 0.27; np.scale.set(0.01, 0.01, 0.01); g.add(np); bdec('newpaste_' + c[0], np);
    r.add(g); bpart(c[0], g, { cover: 'heatsink' });
  });
  /* 散熱器：每粒晶片一塊銅板，熱管駁去風扇出風口嘅鰭片 */
  const c0 = m.chips[0], hs = new THREE.Group(); hs.position.set(c0[1], 1.08, c0[2]); const cu = { metalness: 0.8, roughness: 0.3 };
  m.chips.forEach(c => { rb(hs, 5.6, 0.26, 5.6, 0.5, '#b87333', c[1] - c0[1], 0, c[2] - c0[2], cu); });
  m.fans.forEach((f, i) => { const fx = f[0] - c0[1], fz = -D / 2 + 1.7 - c0[2]; rb(hs, 6.4, 0.9, 1.6, 0.15, '#aab1b8', fx, 0.2, fz, { metalness: 0.6, roughness: 0.4 }); decal(hs, 6.2, 1.5, texRep('fin8', finTex(), 4, 1), fx, 0.655, fz); const c = m.chips[Math.min(i, m.chips.length - 1)]; bpath(hs, [[c[1] - c0[1], 0.2, c[2] - c0[2] - 1.5], [c[1] - c0[1], 0.2, fz + 1.2], [fx, 0.2, fz + 1.2], [fx, 0.3, fz]], 0.9, 0.22, '#c07a3a'); });
  r.add(hs); bpart('heatsink', hs, { tray: cs ? [-W - 18.5 + c0[1], 1.0, -D / 2 - 9] : [c0[1], 1.0, -D - 3], cover: 'cover' });
  m.hs.forEach((h, i) => { bscrew('h' + (i + 1), h[0], 1.212, h[1], { cover: 'cover', drive: m.it, on: 'heatsink' }); const zc = m.hs.reduce((q, v) => q + v[1], 0) / m.hs.length, n = bnum(String(i + 1), h[0], 1.3, h[1] + (h[1] > zc ? 1.75 : -1.75), 'h' + (i + 1)); B.root.remove(n); n.position.sub(hs.position); hs.add(n); });
  /* 風扇 */
  m.fans.forEach((f, i) => {
    const id = 'fan' + (i + 1), g = fan3D(r, id); g.position.set(f[0], fy, f[1]); bpart(id, g, { tray: [-W / 2 - 9, 0.7, -6 + i * 9.5], cover: 'cover' });
    [[-3.1, -3.1], [3.1, -3.1], [0, 3.6]].forEach((o, j) => bscrew('f' + (i + 1) + (j + 1), f[0] + o[0], 1.402, f[1] + o[1], { cover: 'cover', drive: m.it, on: id }));
    [[-3.1, -3.1], [3.1, -3.1], [0, 3.6]].forEach(o => rb(g, 1.3, 0.12, 1.3, 0.4, '#1f2226', o[0], 0.34, o[1]));
    bflex('conn_fan' + (i + 1), [f[0] + 4.6, 0.66, f[1] + 5.2], [f[0] + 3.2, f[1] + 3.7], { type: 'wire', w: 1.0, hl: 0.45, colors: ['#161616', '#c0392b', '#e0b020', '#2c6fb5'], cover: 'cover' });
  });
  /* C 殼模式：主板、電池、喇叭、散熱器、風扇成組搬（零件 guts），先至掂到鍵盤同 C 殼 */
  if (cs) {
    /* 逐樣拆嘅零件（電池、喇叭、SSD、記憶體、風扇、散熱器）同所有螺絲留喺外面；剩低嘅先係主板一組 */
    /* v1.9.4 觸控板排線：觸控板裝喺 C 殼，排線插喺主板，提主板之前要拔 */
    bflex('conn_tp', [2.9, 0.66, bzc - bd / 2 - 1.9], [2.9, bzc - bd / 2 - 0.1], { w: 1.6, hl: 0.5, cover: 'cover' });
    const keep = [B.dec.sock_conn_batt, B.dec.sock_conn_kb]; ['conn_batt', 'conn_kb', 'conn_tp', 'conn_spk1', 'conn_spk2', 'lbatt', 'spk1', 'spk2', 'lram', 'lssd', 'heatsink'].concat(m.fans.map((f, i) => 'fan' + (i + 1)), m.fans.map((f, i) => 'conn_fan' + (i + 1))).forEach(k => keep.push(B.parts[k].o)); m.fans.forEach((f, i) => keep.push(B.dec['sock_conn_fan' + (i + 1)])); Object.keys(B.screws).forEach(k => keep.push(B.screws[k].g, B.screws[k].hit));
    const gt = new THREE.Group(); r.children.slice(i0).forEach(o => { if (keep.indexOf(o) < 0) gt.add(o); }); r.add(gt); bpart('guts', gt, { cover: 'cover' });
    [[-W / 2 + 2.2, 3.0], [W / 2 - 2.2, 3.0], [0.7, -D / 2 + 3.3]].forEach((c, i) => bscrew('mb' + (i + 1), c[0], 0.53, c[1], { cover: 'cover', drive: 'ph', on: 'guts' }));
    /* v1.8.8 顯示屏組件：部機反轉攤開 180 度，屏面向下擱喺機後面。轉軸支架鎖喺 C 殼入面（每邊三粒），屏線（eDP）同 WiFi 天線由轉軸位入機插落主板。換 C 殼要成組拆走，轉軸跟屏走 */
    const lg = new THREE.Group(), LD = D - 0.6, lz = -D / 2 - 0.5 - LD / 2, hm = { metalness: 0.7, roughness: 0.3 };
    rb(lg, W, 0.7, LD, 1.2, m.alu ? '#c3c7cb' : m.body, 0, 0.35, lz, metal); rb(lg, W * 0.16, 0.02, W * 0.16 * 0.62, 0.5, m.alu ? '#e2e5e8' : '#5a6068', 0, 0.71, lz, { metalness: 0.4, roughness: 0.5 });
    /* 轉軸支架貼住兩邊機角，喺散熱鰭片外面 */
    [-1, 1].forEach(s => { const hx = s * (W / 2 - 1.45); bb(lg, 2.6, 0.9, 1.0, '#2a2d31', hx - s * 0.3, 0.45, -D / 2 - 0.25, hm); bb(lg, 1.6, 0.12, 5.0, '#9aa0a6', hx, 0.78, -D / 2 + 2.7, hm); bb(lg, 0.35, 0.5, 5.0, '#8a9096', hx + s * 0.62, 0.55, -D / 2 + 2.7, hm); });
    r.add(lg); bpart('lid', lg, { tray: [0, 0, -5], cover: 'cover' });
    [-1, 1].forEach((s, j) => { const hx = s * (W / 2 - 1.55); [1.1, 2.7, 4.3].forEach((z, i) => bscrew('hn' + (j * 3 + i + 1), hx, 0.84, -D / 2 + z, { cover: 'cover', drive: m.it, on: 'lid' })); });
    /* 屏線同天線喺兩把風扇鰭片中間由轉軸位入機 */
    /* v1.9.4 屏線同天線沿機背後面嗰條窄位行（喺散熱管後面，唔俾散熱器遮住），插頭企高少少 */
    bflex('conn_edp', [-0.6, 1.25, -D / 2 + 1.15], [-4.3, -D / 2 + 1.15], { w: 1.2, hl: 0.5, cover: 'cover' });
    bflex('conn_ant', [4.6, 1.25, -D / 2 + 1.15], [7.8, -D / 2 + 1.15], { type: 'wire', w: 0.5, hl: 0.32, colors: ['#1a1a1a', '#8a8f95'], cover: 'cover' });
  }
  if (lp) {
    const pc = m.pcb[0], sv = { metalness: 0.75, roughness: 0.3 };
    /* WiFi 網卡（M.2 2230）：一粒螺絲、兩條天線扣 */
    const wx = W / 2 - 13.2, wf = new THREE.Group(); rb(wf, 2.8, 0.14, 2.0, 0.12, '#1c5a3a', 0, 0, 0); bb(wf, 1.5, 0.16, 1.3, '#b9bec4', -0.4, 0.1, 0, sv); [-0.45, 0.45].forEach(z => bcyl(wf, 0.16, 0.12, 8, '#d9b23a', 0.9, 0.12, z, { metalness: 0.8 })); hitPad(wf, 3.4, 2.6); wf.position.set(wx, 0.62, -0.5); r.add(wf); bpart('wifi', wf, { cover: 'cover' }); bscrew('ws1', wx + 1.75, 0.7, -0.5, { cover: 'cover', drive: 'ph', on: 'wifi' });
    /* 接口細板：USB-A 同 3.5mm 耳機口，用排線駁主板 */
    const ix = W / 2 - 2.1, io = new THREE.Group(); rb(io, 2.6, 0.12, 4.2, 0.15, pc, 0, 0, 0); bb(io, 1.5, 0.62, 1.5, '#b9bec4', 0.5, 0.36, -1.0, sv); bb(io, 0.5, 0.2, 1.1, '#2c6fb5', 0.9, 0.36, -1.0); const jk = bcyl(io, 0.42, 1.3, 10, '#15171a', 0.55, 0.42, 1.2); jk.rotation.z = Math.PI / 2; hitPad(io, 3.2, 4.8); io.position.set(ix, 0.52, 5.2); r.add(io); bpart('iob', io, { cover: 'cover' }); bscrew('io1', ix - 0.75, 0.62, 6.7, { cover: 'cover', drive: 'ph', on: 'iob' });
    bflex('conn_io', [ix - 0.2, 0.62, 1.9], [ix - 0.2, 3.25], { w: 1.2, hl: 0.45, cover: 'cover' });
    /* 開機鍵細板 */
    /* v1.9.4 開機掣喺 C 殼（鍵盤上面）：細板鎖喺 C 殼底、近轉軸嗰邊，掣頭向住 C 殼（反轉咗睇唔到），一條細排線插主板 */
    const px0 = 2.4, pz = -D / 2 + 1.35, pw = new THREE.Group(); rb(pw, 2.0, 0.12, 1.3, 0.1, pc, 0, 0, 0); bcyl(pw, 0.36, 0.18, 10, '#d0d4d8', 0.35, -0.13, 0, sv); bb(pw, 0.5, 0.08, 0.5, '#e8e8e8', -0.5, 0.09, 0); hitPad(pw, 2.6, 2.0); pw.position.set(px0, 0.66, pz); r.add(pw); bpart('pwr', pw, { cover: 'cover' }); bscrew('pw1', px0 - 0.55, 0.74, pz + 0.3, { cover: 'cover', drive: 'ph', on: 'pwr' });
    if (lp === 'lpwr') bflex('conn_pwr', [px0 + 3.0, 0.7, pz], [px0 + 1.1, pz], { w: 0.8, hl: 0.4, cover: 'cover' });
    /* USB-C 充電口：焊死喺主板邊 */
    const uc = new THREE.Group(); bb(uc, 1.7, 0.5, 2.2, '#c3c8cd', 0, 0.2, 0, sv); bb(uc, 0.25, 0.3, 1.5, '#15171a', -0.78, 0.2, 0); hitPad(uc, 2.4, 2.8); uc.position.set(-W / 2 + 1.55, 0.56, -1.6); r.add(uc); bpart('usbc', uc, { cover: 'cover' });
    /* 觸控板：喺電池下面，四粒螺絲、一條排線 */
    const tpz = D * 0.3, tp = new THREE.Group(); rb(tp, 9.5, 0.08, 6, 0.3, '#2f3439', 0, 0, 0); bb(tp, 1.6, 0.1, 1.0, '#101214', -2.5, 0.06, -1.5); hitPad(tp, 9.5, 6); tp.position.set(0, 0.46, tpz); r.add(tp); bpart('tpad', tp, { cover: 'lbatt' });
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach((c, i) => bscrew('tp' + (i + 1), c[0] * 4.2, 0.5, tpz + c[1] * 2.5, { cover: 'lbatt', drive: 'ph', on: 'tpad' }));
    bflex('conn_tp', [2.9, 0.66, bzc - bd / 2 - 1.9], [2.9, bzc - bd / 2 - 0.1], { w: 1.6, hl: 0.5, cover: 'cover' });
    /* 轉軸（右邊）：機身嗰邊三粒螺絲 */
    if (lp === 'lhinge') { const hx = W / 2 - 3, hz = -D / 2 + 1.5, hg = new THREE.Group(); rb(hg, 3, 1.2, 1.6, 0.3, '#9aa0a6', 0, 0, 0, sv); bb(hg, 3.8, 0.1, 2.6, '#8a9096', 0, -0.42, 1.5, sv); hitPad(hg, 4.2, 4.4); hg.position.set(hx, 1.0, hz); r.add(hg); bpart('hinge', hg, { cover: 'cover' }); [[-1.2, 1.3], [1.2, 1.3], [0, 2.4]].forEach((c, i) => bscrew('hz' + (i + 1), hx + c[0], 0.66, hz + c[1], { cover: 'cover', drive: 'ph', on: 'hinge' })); }
    /* 今次要換嗰件：舊件去紅盤，新件喺綠盤 */
    const SW = { lbatt: ['lbatt'], ltpad: ['tpad'], lspk: ['spk1', 'spk2'], lusba: ['iob'], ljack: ['iob'], lusbc: ['usbc'], lwifi: ['wifi'], lhinge: ['hinge'], lssd: ['lssd'], lram: ['lram'], lpwr: ['pwr'] }[lp] || [];
    SW.forEach((id, i) => { const p = B.parts[id], dx = SW.length > 1 ? (i ? 3.4 : -3.4) : 0, y = Math.max(0.5, p.home.y - 0.15); p.tray = new THREE.Vector3(OT[0] + dx, y, OT[1]); p.alt = new THREE.Vector3(NT[0] + dx, y, NT[1]); const n = p.o.clone(); n.position.copy(p.alt); r.add(n); bdec('new' + id, n); const o = p.o.clone(); o.position.copy(p.tray); r.add(o); bdec('old' + id, o, true); });
  }
  /* 底殼 */
  const cv = new THREE.Group(); cv.position.set(0, 2.6, 0); rb(cv, W, 0.2, D, 1.4, m.alu ? '#c9cdd1' : '#2b2f34', 0, 0, 0, metal); decal(cv, W - 0.4, D - 0.4, aluTex('cv' + m.W, m.alu ? '#c9cdd1' : '#2b2f34'), 0, 0.102, 0, { metal: m.alu ? 0.6 : 0.1, rough: 0.5 });
  [[-W / 2 + 4, D / 2 - 2.2], [W / 2 - 4, D / 2 - 2.2]].forEach(p => rb(cv, 5, 0.25, 0.9, 0.4, '#0d0d0d', p[0], 0.2, p[1])); rb(cv, W - 8, 0.25, 0.9, 0.4, '#0d0d0d', 0, 0.2, -D / 2 + 3.4);
  for (let i = 0; i < 16; i++) bb(cv, 0.35, 0.03, 2.2, '#07080a', -W * 0.3 + i * W * 0.04, 0.105, -D / 2 + 6.2);
  decal(cv, 6, 1.6, labelTex('reg' + m.W, '#d8dadc', '#222', ['MODEL ' + (m.alu ? 'UB13' : m.fans.length > 1 ? 'GM15' : 'TP14'), '19.5V ⎓ 3.33A'], 22), 0, 0.106, 3);
  bdec('covercrack', decal(cv, 11, 16, crackTex(), W / 2 - 6.5, 0.108, D / 2 - 8.5, { tr: 1 }), !sh);
  r.add(cv); bpart('cover', cv, sh ? { tray: [-W / 2 - 2, 0.3, zD], alt: [W / 2 + 2, 0.3, zD] } : { tray: cs ? [-W - 18.5, 0.3, 4] : [0, 0.3, -D - 4] });
  if (sh) [['newcover', W / 2 + 2, 0], ['oldcover', -W / 2 - 2, 1]].forEach(a => { const g = new THREE.Group(); g.position.set(a[1], 0.3, zD); rb(g, W, 0.2, D, 1.4, m.alu ? '#c9cdd1' : '#2b2f34', 0, 0, 0, metal); decal(g, W - 0.4, D - 0.4, aluTex('cv' + m.W, m.alu ? '#c9cdd1' : '#2b2f34'), 0, 0.102, 0, { metal: m.alu ? 0.6 : 0.1, rough: 0.5 }); rb(g, W - 8, 0.25, 0.9, 0.4, '#0d0d0d', 0, 0.2, -D / 2 + 3.4); if (a[2]) decal(g, 11, 16, crackTex(), W / 2 - 6.5, 0.108, D / 2 - 8.5, { tr: 1 }); r.add(g); bdec(a[0], g, !!a[2]); });
  m.cs.forEach((c, i) => bscrew('c' + (i + 1), c[0], 2.706, c[1], { len: c[2], drive: m.ct, on: 'cover' }));
  bmark('l1', -W / 2, 2.7, 5); bmark('l2', W / 2, 2.7, 5); bmark('l3', -W / 4, 2.7, D / 2); bmark('l4', W / 4, 2.7, D / 2);
}

/* 桌面電腦：機箱打橫放，側板向上 */
function buildPC(m, P) {
  const r = B.root, cw = m.cw, cd = m.cd, bx = m.bd[0], bz = m.bd[1], bw = m.bd[2], bdp = m.bd[3]; B.S = 2.2; B.matO = new THREE.Vector3(m.mat[0], 0.1, m.mat[1]); B.matStep = 3.7; B.camPos = m.cam[0]; B.camLook = m.cam[1]; B.shadowR = cw * 1.7;
  /* 已經砌好嘅機（P.built）：零件全部喺位、線插晒，用嚟做換顯示卡、換火牛。右邊加新舊零件盤，鏡頭拉闊 */
  const BT = !!(P && P.built), TXR = cw / 2 + 36, ZN = -10, ZO = 14;
  if (BT) { B.camPos = [m.cam[0][0] + 16, m.cam[0][1] * 1.3, m.cam[0][2] * 1.3]; B.camLook = [m.cam[1][0] + 16, m.cam[1][1], m.cam[1][2]]; B.shadowR = cw * 2.4; }
  benchBase(BT ? 13 : 9, BT ? [[TXR, ZN, 32, 20, 'new'], [TXR, ZO, 32, 20, 'old']] : [m.tray.concat(['new'])]);
  rb(r, cw, 1, cd, 1.2, '#3a4048', 0, 0.5, 0, { metalness: 0.4, roughness: 0.5 }); /* 機箱圍邊要高過顯示卡同電源線，側板先冚得平（唔擋滑鼠點擊） */
  { const wall = rb(r, cw, 12.05, cd, 1.2, '#4a515a', 0, 7.025, 0, { metalness: 0.4, roughness: 0.5 }, 0.5); if (wall) wall.traverse(o => { o.raycast = () => {}; }); }
  for (let i = 0; i < 7; i++) bb(r, 0.3, 3.2, 0.9, '#0c0d0f', -cw / 2 + 0.25, 3.6, -cd * 0.3 + i * 1.6);
  rb(r, bw, 0.4, bdp, 0.5, '#0e1012', bx, 1.2, bz); decal(r, bw - 0.4, bdp - 0.4, pcbTex('mb' + cw, '#171b20', '#56606b', 50 + cw), bx, 1.405, bz);
  const sx = m.sock[0], sz = m.sock[1];
  /* 供電散熱片、背板接口、晶片組、電池 */
  rb(r, 1.8, 0.9, 6, 0.3, '#5d656e', sx - 5.9, 1.85, sz, { metalness: 0.6, roughness: 0.4 }); for (let i = 0; i < 5; i++) bb(r, 1.9, 0.5, 0.2, '#2a2e33', sx - 5.9, 2.1, sz - 2.4 + i * 1.2);
  rb(r, 4, 3.6, bdp * 0.42, 0.3, '#b4bac0', bx - bw / 2 + 1.2, 3.2, bz - bdp * 0.26, { metalness: 0.7, roughness: 0.3 });
  rb(r, 4.5, 0.9, 4.5, 0.5, '#454c54', bx + bw / 2 - 5, 1.85, bz + bdp / 2 - 5, { metalness: 0.5, roughness: 0.5 }); bcyl(r, 1.0, 0.3, 12, '#c9ced4', bx + bw / 2 - 9.5, 1.55, bz + bdp / 2 - 2.2, { metalness: 0.8, roughness: 0.2 });
  const sk = new THREE.Group(); sk.position.set(sx, 1.55, sz); rb(sk, 5.2, 0.3, 5.2, 0.3, '#cfd3d6', 0, 0, 0, { metalness: 0.7, roughness: 0.3 }, 0.6); decal(sk, 4, 4, pinTex('lga', 22, 22, '#2b2f34', '#c9a227'), 0, 0.02, 0); r.add(sk); bpart('socket', sk);
  const lev = new THREE.Group(); lev.position.set(sx + 2.9, 1.75, sz + 2.8); bb(lev, 0.3, 0.3, 5.8, '#c2c7cc', 0, 0, -2.8, { metalness: 0.8, roughness: 0.3 }); bb(lev, 1.1, 0.3, 0.3, '#c2c7cc', 0.4, 0, -5.6, { metalness: 0.8, roughness: 0.3 }); r.add(lev); bpart('lever', lev);
  const cpu = new THREE.Group(); cpu.position.set(sx, 1.85, sz); rb(cpu, 4, 0.14, 4, 0.2, '#2d6a4f', 0, -0.08, 0); rb(cpu, 3.3, 0.22, 3.3, 0.5, '#c8ccd0', 0, 0.05, 0, { metalness: 0.8, roughness: 0.25 }); decal(cpu, 2.6, 1.4, labelTex('cpu', '#c8ccd0', '#3a3f45', ['8 核', '3.6GHz'], 34), 0, 0.165, 0, { metal: 0.6 });
  const tri = new THREE.Mesh(new THREE.CircleGeometry(0.45, 3), new THREE.MeshBasicMaterial({ color: 0xd4af37 })); tri.rotation.x = -Math.PI / 2; tri.position.set(-1.7, 0.0, 1.7); cpu.add(tri);
  const np = shade(new THREE.Mesh(new THREE.SphereGeometry(0.7, 8, 6), bmat('#eeeeea', { flatShading: false }))); np.position.y = 0.2; np.scale.set(0.01, 0.01, 0.01); cpu.add(np); bdec('newpaste_cpu', np); r.add(cpu); bpart('cpu', cpu, { tray: m.tp.cpu, start: BT ? null : 'tray' });
  /* 散熱器 */
  const co = new THREE.Group(), cz = m.cool; co.position.set(sx, 2.0 + cz[1] / 2, sz);
  if (cz[3] === 'tower') { rb(co, cz[0], cz[1], cz[2], 0.3, '#aab1b8', 0, 0, 0, { metalness: 0.6, roughness: 0.4 }); for (let i = 0; i < 7; i++) bb(co, cz[0] + 0.1, 0.1, cz[2] + 0.05, '#6c747c', 0, -cz[1] / 2 + 0.5 + i * (cz[1] - 1) / 6, 0); rb(co, cz[0], cz[1], 1, 0.4, '#17191c', 0, 0, cz[2] / 2 + 0.5); const f = bcyl(co, cz[1] * 0.45, 0.2, 12, '#0b0c0e', 0, 0, cz[2] / 2 + 1.0); f.rotation.x = Math.PI / 2; [-2.4, -0.8, 0.8, 2.4].forEach(x => bcyl(co, 0.35, 0.2, 8, '#b87333', x, cz[1] / 2 + 0.05, 0, { metalness: 0.8 })); }
  else { rb(co, cz[0], cz[1] * 0.55, cz[2], 0.5, '#aab1b8', 0, -cz[1] * 0.22, 0, { metalness: 0.6, roughness: 0.4 }); decal(co, cz[0] - 0.4, cz[2] - 0.4, texRep('fin12', finTex(), 6, 1), 0, cz[1] * 0.06, 0); rb(co, cz[0], cz[1] * 0.4, cz[2], 1.2, '#17191c', 0, cz[1] * 0.3, 0, null, 0.6); bcyl(co, cz[0] * 0.4, cz[1] * 0.3, 12, '#0b0c0e', 0, cz[1] * 0.28, 0); for (let i = 0; i < 9; i++) { const a = i * 0.7, bl = bb(co, 0.4, 0.2, cz[0] * 0.3, '#2c3138', Math.cos(a) * cz[0] * 0.2, cz[1] * 0.45, Math.sin(a) * cz[0] * 0.2); bl.rotation.y = -a + 0.9; } }
  /* 四隻安裝腳伸出散熱器外面，螺絲喺腳面，由上面望落去唔會俾嘢擋住 */
  const ey = 2.6 - co.position.y; m.k.forEach(k => { const ex = k[0] - sx, ez = k[1] - sz; rb(co, 1.9, 0.3, 1.9, 0.6, '#c2c7cc', ex, ey, ez, { metalness: 0.7, roughness: 0.35 }); const arm = bb(co, Math.hypot(ex, ez) * 0.55, 0.26, 0.9, '#c2c7cc', ex * 0.72, ey, ez * 0.72, { metalness: 0.7, roughness: 0.35 }); arm.rotation.y = -Math.atan2(ez, ex); });
  r.add(co); bpart('cooler', co, { tray: m.tp.cooler, start: BT ? null : 'tray' });
  m.k.forEach((k, i) => { bscrew('k' + (i + 1), k[0], 2.76, k[1], { start: BT ? null : 'mat', on: 'cooler' }); const lx = m.cool[3] === 'low' ? (k[0] > sx ? 0.9 : 0.4) : (k[0] > sx ? 1.0 : -1.0), n = bnum(String(i + 1), k[0] + lx, 2.9, k[1] + (k[1] > sz ? 1.75 : -1.75), 'k' + (i + 1));   /* 細機：左邊數字唔好擺向背板 */ B.root.remove(n); n.position.sub(B.parts.cooler.home); co.add(n); });
  /* RAM */
  m.slots.forEach(s => { const g = new THREE.Group(); g.position.set(s[1], 1.65, m.slotZ); bb(g, 0.7, 0.5, 13, '#30343a', 0, 0, 0); bb(g, 0.24, 0.52, 12.4, '#0a0b0c', 0, 0.01, 0); [-6.6, 6.6].forEach(z => bb(g, 0.8, 1.0, 0.5, '#d8dadc', 0, 0.3, z)); r.add(g); bpart(s[0], g); });
  ['ram1', 'ram2'].forEach((id, i) => { const x = m.slots.find(s => s[0] === m.use[i])[1], g = new THREE.Group(); g.position.set(x, 3.9, m.slotZ); bb(g, 0.4, 3, 12.6, '#1e5c2c', 0, 0, 0); [-1, 1].forEach(sd => { const d = decal(g, 12.4, 2.9, ramTex(), sd * 0.21, 0, 0); d.rotation.set(0, 0, 0); d.geometry.rotateX(Math.PI / 2); d.rotation.y = sd * Math.PI / 2; }); rb(g, 0.7, 2.2, 12.8, 0.1, '#22262b', 0, 0.5, 0, { metalness: 0.5, roughness: 0.4 }); bb(g, 0.74, 0.3, 12.8, '#c0392b', 0, 1.3, 0); r.add(g); bpart(id, g, { tray: m.tp[id], start: BT ? null : 'tray' }); });
  /* M.2 */
  const mr = m.m2[2] ? Math.PI / 2 : 0, ms = new THREE.Group(); ms.position.set(m.m2[0], 1.5, m.m2[1]); ms.rotation.y = mr; bb(ms, 2.4, 0.2, 8.4, '#30363d', 0, 0, 0); bb(ms, 2.6, 0.5, 0.8, '#17191c', 0, 0.15, -4.2); r.add(ms);
  const ssd = new THREE.Group(); ssd.position.set(m.m2[0], 1.72, m.m2[1]); ssd.rotation.y = mr; bb(ssd, 2.2, 0.2, 8, '#101214', 0, 0, 0); const sd = decal(ssd, 8, 2.2, ssdTex(), 0, 0.105, 0); sd.rotation.y = mr ? -Math.PI / 2 : Math.PI / 2; r.add(ssd); bpart('ssd', ssd, { tray: m.tp.ssd, start: BT ? null : 'tray' });
  bscrew('m1', m.m1[0], 1.83, m.m1[1], { start: BT ? null : 'mat' });
  /* 顯示卡 */
  const gl = m.gpu[2]; bb(r, 9.5, 0.5, 0.8, '#30343a', m.pcie[0], 1.65, m.pcie[1]); bb(r, 9.3, 0.52, 0.3, '#0a0b0c', m.pcie[0], 1.66, m.pcie[1]);
  const gpu = new THREE.Group(); gpu.position.set(m.gpu[0], 6.9, m.gpu[1]); rb(gpu, gl, 10, 3.2, 0.6, '#22262b', 0, 0, 0.2, { metalness: 0.3, roughness: 0.5 }); bb(gpu, gl, 9.6, 0.25, '#0e1012', 0, 0, -1.55); bb(gpu, gl - 2, 0.6, 3.3, '#c0392b', 0, 4.4, 0.2);
  [-gl * 0.24, gl * 0.2].forEach(x => { const f = bcyl(gpu, 3.7, 0.3, 14, '#0b0c0e', x, -0.3, 1.9); f.rotation.x = Math.PI / 2; const h = bcyl(gpu, 1.1, 0.35, 10, '#3a4047', x, -0.3, 1.95); h.rotation.x = Math.PI / 2; for (let i = 0; i < 9; i++) { const a = i * 0.7, bl = bb(gpu, 0.5, 2.4, 0.12, '#2a2f35', x + Math.cos(a) * 2.2, -0.3 + Math.sin(a) * 2.2, 2.08); bl.rotation.z = a + 0.6; } });
  bb(gpu, 0.3, 10.6, 3.8, '#b4bac0', -gl / 2 - 0.15, -0.05, 0.2, { metalness: 0.7, roughness: 0.3 }); bb(gpu, 1.9, 0.15, 3.8, '#b4bac0', -gl / 2 - 0.95, 5.25, 0.2, { metalness: 0.7, roughness: 0.3 }); r.add(gpu); bpart('gpu', gpu, { tray: m.tp.gpu, start: BT ? null : 'tray' });
  const gsx = m.gpu[0] - gl / 2 - 1.1; rb(r, 1.7, 11, 4.8, 0.3, '#8a9199', gsx, 6.5, m.gpu[1] + 0.2, { metalness: 0.6, roughness: 0.4 }); m.gs.forEach((g, i) => bscrew('g' + (i + 1), gsx, 12.26, g[1], { start: BT ? null : 'mat' }));
  /* 插座同電線 */
  const s24 = new THREE.Group(); s24.position.set(m.s24[0], 1.9, m.s24[1]); bb(s24, 1.3, 1.0, 5.6, '#e9e9e4', 0, 0, 0); const d24 = decal(s24, 5.2, 1.0, pinTex('24', 12, 2, '#e9e9e4', '#1a1a1a'), 0, 0.51, 0); d24.rotation.y = Math.PI / 2; r.add(s24); bpart('s24', s24);
  const s8 = new THREE.Group(); s8.position.set(m.s8[0], 1.9, m.s8[1]); bb(s8, 3, 1.0, 1.3, '#e9e9e4', 0, 0, 0); decal(s8, 2.7, 1.0, pinTex('8', 4, 2, '#e9e9e4', '#1a1a1a'), 0, 0.51, 0); r.add(s8); bpart('s8', s8);
  const fp = new THREE.Group(); fp.position.set(m.fp[0], 1.7, m.fp[1]); bb(fp, 3, 0.5, 0.8, '#17191c', 0, 0, 0); for (let i = 0; i < 9; i++) bb(fp, 0.12, 0.7, 0.12, '#d4af37', -1.2 + i * 0.3, 0.3, i % 2 ? 0.18 : -0.18, { metalness: 0.8 }); r.add(fp); bpart('fp', fp);
  const gx = m.gpu[0] + gl / 2 - 4.5, sg = new THREE.Group(); sg.position.set(gx, 12.3, m.gpu[1]); bb(sg, 3.2, 0.9, 1.5, '#17191c', 0, 0, 0); decal(sg, 2.9, 1.2, pinTex('8', 4, 2, '#17191c', '#c9a227'), 0, 0.46, 0); r.add(sg); bpart('sgpu', sg); sg.visible = BT;
  const ps = m.psu, PG = BT ? new THREE.Group() : r; rb(PG, ps[3], ps[4], ps[5], 0.6, '#23272c', ps[0], ps[1], ps[2], { metalness: 0.4, roughness: 0.5 }); bcyl(PG, Math.min(ps[3], ps[5]) * 0.38, 0.2, 14, '#0a0b0c', ps[0], ps[1] + ps[4] / 2 + 0.05, ps[2]); decal(PG, ps[3] * 0.5, 2, labelTex('psu' + cw, '#d8dadc', '#1a1a1a', ['650W', '金牌'], 30), ps[0] - ps[3] / 2 + ps[3] * 0.3, ps[1] + ps[4] / 2 + 0.02, ps[2] + ps[5] / 2 - 1.4);
  const pl = ps[0] - ps[3] / 2, wl = -cw / 2 + 1.6;
  bdec('cab24', bpath(r, [[pl, 3, ps[2] - 2], [m.s24[0] + 2.6, 3, ps[2] - 2], [m.s24[0] + 2.6, 2.8, m.s24[1]], [m.s24[0] + 0.3, 2.7, m.s24[1]]], 2.2, 0.9, '#111214'), !BT);
  bdec('cab8', bpath(r, [[pl, 2.2, ps[2] + 2], [wl, 2.2, ps[2] + 2], [wl, 2.2, m.s8[1]], [m.s8[0], 2.8, m.s8[1]]], 1.2, 0.9, '#111214'), !BT);
  bdec('cabG', bpath(r, [[pl + 1, ps[1] + ps[4] / 2 - 1, ps[2] - ps[5] / 2], [gx, 12.7, m.gpu[1] + 4], [gx, 12.7, m.gpu[1]]], 1.3, 0.9, '#111214'), !BT);
  bdec('cabF', bpath(r, [[m.fp[0] + 2, 1.6, cd / 2 - 1.5], [m.fp[0] + 2, 1.8, m.fp[1] + 1.5], [m.fp[0], 2.2, m.fp[1]]], 0.5, 0.35, '#c0392b'), !BT);
  const pan = new THREE.Group(); pan.position.set(0, 13.3, 0); rb(pan, cw, 0.5, cd, 1.2, '#7c8792', 0, 0, 0, { transparent: true, opacity: 0.28, roughness: 0.1 }); rb(pan, cw, 0.55, cd, 1.2, '#24282d', 0, 0, 0, null, 1.6); r.add(pan); bpart('panel', pan, { tray: m.tp.panel, start: BT ? null : 'tray' });
  bscrew('t1', -cw / 2 + 1.2, 13.58, -cd * 0.3, { start: BT ? null : 'mat', on: 'panel' }); bscrew('t2', -cw / 2 + 1.2, 13.58, cd * 0.3, { start: BT ? null : 'mat', on: 'panel' });
  if (BT) {
    r.add(PG); bpart('psu', PG);
    const swp = (id, off) => { const p = B.parts[id]; p.tray = new THREE.Vector3(off[0], off[1], off[2] + (ZO - ZN)); p.alt = new THREE.Vector3(off[0], off[1], off[2]); const n = p.o.clone(); n.position.copy(p.alt); r.add(n); bdec('new' + id, n); const o = p.o.clone(); o.position.copy(p.tray); r.add(o); bdec('old' + id, o, true); };
    if (P.pc === 'psu') { [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach((c, i) => bscrew('q' + (i + 1), ps[0] + c[0] * (ps[3] / 2 - 1.2), ps[1] + ps[4] / 2 + 0.03, ps[2] + c[1] * (ps[5] / 2 - 1.2), { drive: 'ph', on: 'psu' })); swp('psu', [TXR - ps[0], -ps[1] + ps[4] / 2 + 0.4, ZN - ps[2]]); }
    if (P.pc === 'gpu') swp('gpu', [TXR, 5.4, ZN]);
  }
}
/* 平板：螢幕向上，由右邊做支點揭開；排線喺右邊 */
function buildTablet(m, P) {
  const r = B.root, W = m.W, D = m.D; B.S = 0.8; B.matO = new THREE.Vector3(-5, 0.09, D / 2 + 3.6); B.matStep = 1.6; B.camPos = [-16, 66, 46]; B.camLook = [-16, 0, 2]; B.shadowR = 62;
  const NX = -W / 2 - 11.5, OX = NX - 21;
  benchBase(5, [[NX, 0, W + 3, D + 3, 'new'], [OX, 0, W + 3, D + 3, 'old']]);
  rb(r, W, 0.5, D, 1.2, m.body, 0, 0.25, 0, { metalness: 0.6, roughness: 0.4 }); rb(r, W, 0.8, D, 1.2, m.body, 0, 0.9, 0, { metalness: 0.6, roughness: 0.4 }, 0.4); rb(r, W - 0.8, 0.02, D - 0.8, 0.9, '#15181b', 0, 0.51, 0);
  /* 電池（兩粒電芯當一件）同尾插小板：P.tb 係 'batt' 或者 'port' 先變成可以換嘅零件 */
  const TB = P.tb, bg = new THREE.Group(); [-4.4, 1.4].forEach(x => { const c = battery3D(bg, 5.4, 0.36, 15, m, false); c.position.set(x, 0.7, 1.5); }); r.add(bg);
  if (TB === 'batt') { bpart('tbat', bg, { cover: 'lid', tray: [OX + 1.5, -0.25, -1.5], alt: [NX + 1.5, -0.25, -1.5] }); const nb = bg.clone(); nb.position.set(NX + 1.5, -0.25, -1.5); r.add(nb); bdec('newtbat', nb); const ob = bg.clone(); ob.position.set(OX + 1.5, -0.25, -1.5); r.add(ob); bdec('oldtbat', ob, true); }
  if (TB === 'port') { const mkP = () => { const g = new THREE.Group(); rb(g, 2.8, 0.14, 2.0, 0.15, '#0f2a44', 0, 0, 0); bb(g, 1.3, 0.42, 0.9, '#b9bfc5', 0, 0.2, 0.6, { metalness: 0.7, roughness: 0.3 }); return g; };
    const pt = mkP(); hitPad(pt, 3.4, 2.6); pt.position.set(-1.5, 0.62, D / 2 - 1.6); r.add(pt); bpart('tport', pt, { cover: 'lid', tray: [OX, 0.4, 0], alt: [NX, 0.4, 0] }); const np = mkP(); np.position.set(NX, 0.4, 0); r.add(np); bdec('newtport', np); const op = mkP(); op.position.set(OX, 0.4, 0); r.add(op); bdec('oldtport', op, true);
    [-2.6, -0.4].forEach((x, i) => bscrew('tq' + (i + 1), x, 0.72, D / 2 - 2.3, { cover: 'lid', drive: 'ph', on: 'tport' })); }
  rb(r, 3.0, 0.22, D - 5, 0.2, '#0f2a44', W / 2 - 2.3, 0.62, 0); decal(r, 2.9, D - 5.1, pcbTex('tb', '#0f2a44', '#2f6fa8', 61), W / 2 - 2.3, 0.735, 0);
  rb(r, 1.8, 0.14, 2.6, 0.12, '#b9bfc5', W / 2 - 2.3, 0.8, -5.5, { metalness: 0.7, roughness: 0.3 }); rb(r, 1.6, 0.5, 1.6, 0.4, '#101214', W / 2 - 2.2, 0.72, -D / 2 + 2); bcyl(r, 0.5, 0.52, 10, '#05070a', W / 2 - 2.2, 0.74, -D / 2 + 2, { metalness: 0.3, roughness: 0.15 });
  [-1, 1].forEach(s => { rb(r, 4.6, 0.4, 1.4, 0.2, '#16181b', s * 4.5 - 1.5, 0.7, D / 2 - 1.5); decal(r, 4.2, 1.0, pinTex('spk', 14, 6, '#16181b', '#3b4148'), s * 4.5 - 1.5, 0.905, D / 2 - 1.5); });
  bflex('conn_batt', [W / 2 - 2.0, 0.74, 2.4], [4.1, 2.4], { w: 1.1, cover: 'bracket' });
  bflex('conn_disp', [W / 2 - 2.6, 0.74, 0.6], [W / 2 - 0.3, 0.6], { w: 1.2, cover: 'bracket' });
  const br = new THREE.Group(); br.position.set(W / 2 - 2.3, 0.99, 1.5); rb(br, 2.8, 0.07, 3.6, 0.25, '#aeb4ba', 0, 0, 0, { metalness: 0.75, roughness: 0.3 }); bb(br, 1.8, 0.075, 0.08, '#8a9096', 0, 0, 0.3); r.add(br); bpart('bracket', br, { tray: [3, 0.2, D / 2 + 4.6], cover: 'lid' });
  [[W / 2 - 3.3, 0.1], [W / 2 - 1.3, 2.9], [W / 2 - 3.3, 2.9]].forEach((s, i) => bscrew('b' + (i + 1), s[0], 1.026, s[1], { cover: 'lid', drive: 'ph', on: 'bracket' }));
  const piv = new THREE.Group(); piv.position.set(W / 2, 1.3, 0);
  const glass = rb(piv, W, 0.25, D, 1.2, '#f2f3f4', -W / 2, 0.125, 0, { roughness: 0.3 }); const gd = k => decal(piv, W - 1.6, D - 2.4, glassTex('c' + k, !!k, false), -W / 2, 0.253 + k * 0.002, 0, { rough: 0.15 }); gd(P.crack ? 1 : 0);
  decal(piv, W - 0.6, D - 0.6, aluTex('lidb', '#8f959b'), -W / 2, -0.002, 0, { down: 1, metal: 0.5 });
  const cup = new THREE.Group(); cup.position.set(-W / 2, 0.26, 6); bcyl(cup, 2.0, 0.3, 12, '#d35400', 0, 0.15, 0); bcyl(cup, 0.6, 1.1, 8, '#2b2b2b', 0, 0.75, 0); bb(cup, 3.2, 0.3, 0.5, '#2b2b2b', 0, 1.3, 0); piv.add(cup); bdec('cup', cup, true);
  r.add(piv); bpart('lid', piv, { tray: [OX + W / 2, 0.4, 0], alt: [NX + W / 2, 0.4, 0] }); B.lidGlass = glass;
  [['newlid', NX, 0], ['oldlid', OX, 1]].forEach(a => { const g = new THREE.Group(); g.position.set(a[1], 0.4, 0); rb(g, W, 0.25, D, 1.2, '#f2f3f4', 0, 0, 0, { roughness: 0.3 }); decal(g, W - 1.6, D - 2.4, glassTex('c' + a[2], !!a[2], false), 0, 0.128, 0, { rough: 0.15 }); r.add(g); bdec(a[0], g, !!a[2] || !P.crack); });
  const ng = decal(piv, W - 1.6, D - 2.4, glassTex('c0', false, false), -W / 2, 0.257, 0, { rough: 0.15 }); bdec('newglass', ng, true);
  bmark('e1', 0, 1.66, D / 2 - 0.15); bmark('e2', -W / 2 + 0.15, 1.66, 5); bmark('e3', -W / 2 + 0.15, 1.66, -5); bmark('e4', 0, 1.66, -D / 2 + 0.15);
}
/* 打開 180 度平放嘅手提電腦：前面係鍵盤，後面係螢幕。換顯示屏、A 殼（屏背）、B 殼（屏框）用；P.jobs 決定有邊幾樣新舊零件 */
function buildLapOpen(m, P) {
  const r = B.root, W = m.W, D = m.D, GL = !!m.glue, PW = W - (GL ? 1.7 : 3), PD = D - (GL ? 2.2 : 3.4), TX = -W - 6, jobs = P.jobs || ['lapscreen'], J = k => jobs.indexOf(k) >= 0, scr = J('lapscreen'), A = J('shA'), Bz = J('shB');
  const two = scr && (A || Bz), CX = scr ? TX - W - 4 : TX, zN = -D * 0.56, zO = D * 0.56, mt = { metalness: 0.1, roughness: 0.7 };
  B.S = 1.5; B.matO = new THREE.Vector3(W / 2 + 5, 0.1, 5); B.matStep = 2.7; B.camPos = two ? [-30, 118, 60] : [-13, 88, 46]; B.camLook = two ? [-30, 0, -9] : [-13, 0, -9]; B.shadowR = two ? 104 : 78;
  const trays = [[TX, zN, W + 1.5, D + 0.6, 'new'], [TX, zO, W + 1.5, D + 0.6, 'old']]; if (two) trays.push([CX, zN, W + 1.5, D + 0.6, 'new'], [CX, zO, W + 1.5, D + 0.6, 'old']); if (!Bz) trays.push([0, -D * 1.68, W + 2, D + 2, 'keep']);
  benchBase(4 + (A ? 4 : 0), trays);
  const KT = J('lapkbt');
  rb(r, W, 1.0, D, 1.4, m.body, 0, 0.5, D / 2, mt); if (!KT) decal(r, W - 3, D * 0.5, kbTex(), 0, 1.006, D * 0.32);
  /* C 面拆鍵盤：成塊鍵盤係一件零件，頂邊四個彈扣，下面一條排線 */
  if (KT) { bb(r, W - 3.2, 0.02, D * 0.5 - 0.2, '#0c0d0f', 0, 1.0, D * 0.32); const mkT = () => { const g = new THREE.Group(); rb(g, W - 3, 0.14, D * 0.5, 0.3, '#17191c', 0, 0, 0); decal(g, W - 3.2, D * 0.5 - 0.2, kbTex(), 0, 0.075, 0); decal(g, W - 3.4, D * 0.5 - 0.4, aluTex('kbb', '#8d949b'), 0, -0.075, 0, { down: 1, metal: 0.5 }); return g; };
    const kt = mkT(); kt.position.set(0, 1.09, D * 0.32); r.add(kt); bpart('kbtop', kt, { tray: [TX, 0.4, zO], alt: [TX, 0.4, zN] }); const nk = mkT(); nk.position.set(TX, 0.4, zN); r.add(nk); bdec('newkbtop', nk); const ok = mkT(); ok.position.set(TX, 0.4, zO); r.add(ok); bdec('oldkbtop', ok, true);
    bflex('conn_kbt', [0, 1.06, D * 0.47], [0, D * 0.36], { w: 2.0, hl: 0.55 }); B.parts.conn_kbt.o.visible = false; B.dec.sock_conn_kbt.visible = false;
    [-0.33, -0.11, 0.11, 0.33].forEach((q, i) => bmark('k' + (i + 1), q * W, 1.35, D * 0.07 + 0.3)); } rb(r, 9, 0.02, 5.6, 0.4, '#2c3035', 0, 1.0, D * 0.78);
  [-1, 1].forEach(s => { bb(r, 4.2, 1.3, 1.3, '#1c1e22', s * (W / 2 - 4.5), 0.75, 0); bb(r, 4.4, 0.08, 1.7, '#8a9096', s * (W / 2 - 4.5), 0.55, -1.2, { metalness: 0.7, roughness: 0.3 }); });
  /* A 殼（屏背殼） */
  const mkA = ck => { const g = new THREE.Group(); rb(g, W, 0.5, D, 1.4, m.body, 0, 0.25, 0, mt); rb(g, W, 0.5, D, 1.4, m.body, 0, 0.75, 0, mt, 0.5); if (ck) decal(g, 12, 16, crackTex(), -W / 2 + 7.5, 0.508, -1, { tr: 1 }); return g; };
  const as = mkA(false); as.position.set(0, 0, -D / 2); r.add(as);
  if (A) { bdec('ashellcrack', decal(as, 12, 16, crackTex(), -W / 2 + 7.5, 0.508, -1, { tr: 1 })); bpart('ashell', as, { tray: [CX, 0, zO], alt: [CX, 0, zN], cover: 'panel' }); const na = mkA(false); na.position.set(CX, 0, zN); r.add(na); bdec('newashell', na); const oa = mkA(true); oa.position.set(CX, 0, zO); r.add(oa); bdec('oldashell', oa, true); }
  /* 鏡頭同 WiFi 天線組件：黐喺 A 殼頂 */
  const wf = new THREE.Group(); wf.position.set(0, 0.58, -D + 1.15); bb(wf, 10, 0.12, 0.5, '#2a2d31', 0, 0, 0); bcyl(wf, 0.16, 0.14, 8, '#1d3a66', 0, 0.01, 0, { metalness: 0.3 }); [-8, 8].forEach(x => { bb(wf, 2.6, 0.06, 0.6, '#c9a227', x, 0, 0, { metalness: 0.8 }); bb(wf, 5.4, 0.05, 0.14, '#111', x * 0.66, 0, 0.2); }); r.add(wf); if (A) bpart('wifi', wf, { cover: 'bezel' });
  if (A) [[-1, -1], [-1, 1], [1, -1], [1, 1]].forEach((c, i) => bscrew('hg' + (i + 1), c[0] * (W / 2 - 4.5) + c[1] * 1.4, 0.6, -1.2, { cover: 'panel', drive: 'ph' }));
  /* 顯示屏 */
  const mk = bad => { const g = new THREE.Group(); rb(g, PW, 0.3, PD, 0.3, '#1a1c1f', 0, 0, 0, { metalness: 0.6, roughness: 0.4 }); decal(g, PW - 0.8, PD - 0.8, lcdTex(bad), 0, 0.152, 0, { rough: 0.2 }); decal(g, PW - 0.5, PD - 0.5, aluTex('pnb', '#9aa0a6'), 0, -0.152, 0, { down: 1, metal: 0.5 }); decal(g, 7, 2.4, labelTex(GL ? 'pnl13' : 'pnl', '#e4e4e0', '#1a1a1a', [GL ? '13.3" FHD IPS' : '14.0" FHD IPS', GL ? '30 PIN eDP 無屏耳' : '30 PIN eDP'], 24), 5, -0.156, 0, { down: 1 }); if (!GL) [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(c => bb(g, 1.1, 0.1, 1.7, '#aeb4ba', c[0] * (PW / 2 + 0.4), 0.1, c[1] * (PD / 2 - 1.6), { metalness: 0.7, roughness: 0.3 })); return g; };
  const pn = mk(false); pn.position.set(0, 0.65, -D / 2); bdec('panelbad', decal(pn, PW - 0.8, PD - 0.8, lcdTex(true), 0, 0.156, 0, { rough: 0.2 }), !scr); r.add(pn); bpart('panel', pn, { tray: [TX, 0.4, zO], alt: [TX, 0.4, zN], cover: 'bezel' });
  if (scr) { const np = mk(false); np.position.set(TX, 0.4, zN); r.add(np); bdec('newpanel', np); const op = mk(true); op.position.set(TX, 0.4, zO); r.add(op); bdec('oldpanel', op, true); }
  /* 屏耳螺絲孔喺 A 殼上面：A 殼拎走，啲孔要跟住走 */
  if (!GL) [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach((c, i) => bscrew('s' + (i + 1), c[0] * (PW / 2 + 0.45), 0.8, -D / 2 + c[1] * (PD / 2 - 1.6), A ? { cover: 'bezel', drive: 'ph', on: 'ashell' } : { cover: 'bezel', drive: 'ph' }));
  /* 薄邊框：冇屏耳冇螺絲，顯示屏底下用兩條拉膠黐住 A 殼，膠尾喺屏底邊伸出嚟 */
  if (GL) [-1, 1].forEach((sx, i) => { const t = new THREE.Group(); t.position.set(sx * PW * 0.28, 0.58, -D / 2 + PD / 2 + 0.55); bb(t, 1.6, 0.05, 1.3, '#f6f6f2', 0, 0, 0); bb(t, 1.6, 0.052, 0.3, '#d63a2f', 0, 0, 0.45); hitPad(t, 2.6, 2.2); r.add(t); bpart('strip' + (i + 1), t, { cover: 'bezel' }); });
  if (GL) B.edge = { w: W - 1.5, d: D - 1.5, y: 1.3, cx: 0, cz: -D / 2, danger: 'bottom', k: 0.75, deep: '屏框好窄，撬片入得太深，頂裂咗塊顯示屏', dmsg: '下邊插得太深，割親屏線同鏡頭線' };
  /* B 殼（屏框） */
  const mkB = ck => { const g = new THREE.Group(); rb(g, W - 0.6, 0.14, D - 0.6, 1.2, '#15171a', 0, 0, 0, null, GL ? 1.0 : 2.0); bcyl(g, 0.22, 0.15, 8, '#05070a', 0, 0.01, -D / 2 + 1.3); if (ck) decal(g, 9, 2, crackTex(), W / 2 - 6, 0.075, D / 2 - 1.3, { tr: 1 }); return g; }, by = A ? 1.03 : 0.3;
  const bz = mkB(false); bz.position.set(0, 1.03, -D / 2); r.add(bz);
  if (Bz) { bdec('bezelcrack', decal(bz, 9, 2, crackTex(), W / 2 - 6, 0.075, D / 2 - 1.3, { tr: 1 })); bpart('bezel', bz, { tray: [CX, by, zO], alt: [CX, by, zN] }); const nb = mkB(false); nb.position.set(CX, by, zN); r.add(nb); bdec('newbezel', nb); const ob = mkB(true); ob.position.set(CX, by, zO); r.add(ob); bdec('oldbezel', ob, true); }
  else bpart('bezel', bz, { tray: [0, 0.3, -D * 1.68] });
  bflex('conn_edp', [-6, 1.42, 3.6], [-6, 0.6], { w: 2.2, hl: 0.6, cover: 'bezel' }); B.parts.conn_edp.o.visible = false; B.dec.sock_conn_edp.visible = false;
  bmark('e1', 0, 1.3, -D + 0.9); bmark('e2', -W / 2 + 0.9, 1.3, -D / 2); bmark('e3', W / 2 - 0.9, 1.3, -D / 2); bmark('e4', 0, 1.3, -1.4);
}
/* 細零件加一個睇唔見嘅大啲點擊範圍 */
function hitPad(g, w, d) { const m = new THREE.Mesh(geoBox(), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })); m.scale.set(w, 0.5, d); m.position.y = 0.2; g.add(m); return g; }
/* ===== 主板規格 =====
   供電次序同網名參考常見公開電路圖嘅通用寫法（ADP+、B+、+3VALW、+5VALW、VCORE、5VSB、PS_ON#、VBUS、VBAT、VDD_MAIN…），
   但位置、零件編號、讀數都係示意，唔對應任何一款真實主板。
   comps: id → [外形, x, z, 絲印]；tps: id → [x, z, 絲印]；probe: 讀數代號 → [儀器, 零件 id]；norm: 正常讀數；ok: 修好之後嘅讀數 */
const BOARDS = {
  mb1: { W: 30, D: 20, pcb: ['#0f3a2c', '#2f8a66'], jack: [-13.4, -7.4, 'DC IN', 'dc'], psu: [['--.-- V', '-.-- A'], ['19.00 V', 'CC 2.00 A']],
    comps: { cap: ['cap', -5.8, -4.6, 'PC12'], mos: ['mos', -9.6, -7.2, 'PQ1'], ic3v: ['ic', -10.2, -0.6, 'PU3'], cpu: ['bga6', 0, -3.2, 'CPU'], gpu: ['bga5', 8, -3.2, 'GPU'], ram: ['ram', 3.5, 6.2, 'DIMM'] },
    tps: { tp_in: [-13.4, -4.3, 'ADP+'], tp_bp: [-7.6, -7.6, 'B+'], tp_3v: [-8.0, 1.6, '+3VALW'], tp_5v: [-12.6, 3.6, '+5VALW'], tp_ddr: [9.5, 3.2, '+1.2V'], tp_vc: [-3.6, -7.9, 'VCORE'] },
    deco: [['coil', -7.6, -3.2], ['coil', -12.4, -1.2], ['coil', -3.6, 0.4], ['slot', 3.5, 4.3]], warm: 'cpu',
    probe: { in: ['mm', 'tp_in'], bp: ['mm', 'tp_bp'], ohm: ['mmo', 'tp_bp'], v3: ['mm', 'tp_3v'], v5: ['mm', 'tp_5v'], ddr: ['mm', 'tp_ddr'], vc: ['mm', 'tp_vc'], amp: ['psu', 'jack'] },
    rn: { in: '火牛入電 ADP+', bp: 'B+ 主電', ohm: 'B+ 對地阻值', v3: '+3VALW 待機電', v5: '+5VALW 待機電', ddr: '記憶體供電 +1.2V', vc: 'CPU 核心電壓', amp: '可調電源電流' },
    norm: { in: '19.2 V（火牛正常）', bp: '19.1 V（正常）', ohm: '約 4.5 kΩ（正常，冇短路）', v3: '3.3 V（正常）', v5: '5.0 V（正常）', ddr: '1.2 V（正常）', vc: '1.0 V（有出）', amp: '升到 1.10 A 之後穩定', hot: '溫度分佈正常，冇異常熱點' },
    ok: { ohm2: '約 4.5 kΩ（正常）', amp2: '升到 1.10 A 之後穩定，有畫面入到系統', vc2: '1.0 V（正常）' }, verify: [['tp_bp', 'mmo', 'ohm2'], ['jack', 'psu', 'amp2']], nx: ['hotair', 'bga', 'ram'],
    q0: ['客話部手提電腦突然唔著，落手之前做咩？', ['問清楚出事經過', '即刻拆機量電壓', '直接報價換主板'], '入過水、跌過、用過副廠火牛，定係用用吓熄咗，方向完全唔同。問清楚可以慳一半時間。'] },
  mb2: { W: 26, D: 14, pcb: ['#12324a', '#3a86b8'], jack: [-11.2, -4.2, 'USB-C', 'usbc'], psu: [['PD 誘騙線', '--.-- V'], ['20.00 V', 'CC 2.00 A']],
    comps: { pd: ['ic', -7.2, -1.6, 'PD 晶片'], mos: ['mos', -8.4, -4.9, 'PQ2'], cap: ['cap', -3.6, -4.4, 'PC8'], cpu: ['bga6', 3.2, -0.6, 'CPU'] },
    tps: { tp_in: [-11.2, -1.6, 'VBUS'], tp_bp: [-5.4, -5.2, 'VSYS'], tp_3v: [-7.2, 2.6, '+3VALW'], tp_vc: [-1.4, -4.9, 'VCORE'] },
    deco: [['coil', -4.2, 1.2], ['coil', -1.0, 3.6], ['chip', 9.4, -3.2], ['chip', 9.4, 1.2]], warm: 'cpu',
    probe: { in: ['mm', 'tp_in'], bp: ['mm', 'tp_bp'], ohm: ['mmo', 'tp_bp'], v3: ['mm', 'tp_3v'], vc: ['mm', 'tp_vc'], amp: ['psu', 'jack'] },
    info: { in: ['', 'USB-C 一插入先得 5V。PD 晶片要同叉電器「傾掂」（協商）之後，先會升到 20V。', '睇協商有冇成功，係 USB-C 入電機款嘅第一步。', 'PD 晶片壞、Type-C 座嘅 CC 腳甩焊，或者條線、叉電器唔支援。', '20V＝協商成功；停喺 5V＝冇協商——但要留意，PD 晶片見到後面有短路都會唔肯升壓，所以要連埋對地阻值一齊睇。'] },
    rn: { in: 'Type-C 入電 VBUS', bp: 'VSYS 主電', ohm: 'VSYS 對地阻值', v3: '+3VALW 待機電', vc: 'CPU 核心電壓', amp: '可調電源電流' },
    norm: { in: '20.0 V（PD 協商成功）', bp: '19.9 V（正常）', ohm: '約 3.8 kΩ（正常，冇短路）', v3: '3.3 V（正常）', vc: '0.9 V（有出）', amp: '升到 0.90 A 之後穩定', hot: '溫度分佈正常，冇異常熱點' },
    ok: { ohm2: '約 3.8 kΩ（正常）', amp2: '協商到 20 V，升到 0.90 A 穩定，有畫面', vc2: '0.9 V（正常）' }, verify: [['tp_bp', 'mmo', 'ohm2'], ['jack', 'psu', 'amp2']], nx: ['hotair', 'bga', 'ram'],
    q0: ['輕薄本插住 USB-C 叉電器都冇反應，先做咩？', ['換條線同叉電器試', '即刻拆機量塊主板', '直接報價換塊主板'], 'USB-C 入電要叉電器、條線、部機三方協商。先排除線同叉電器，先至拆機。'] },
  mb3: { W: 30, D: 22, pcb: ['#1b1d21', '#5a6068'], jack: [-12.6, 2.0, 'ATX 24P', 'atx'], psu: [['ATX 火牛', '待機'], ['ATX 火牛', '風扇轉緊']],
    comps: { vmos: ['mos', -6.6, -6.4, 'PQ12'], cmos: ['coin', 8.4, 6.2, 'BAT1'], ram: ['ram', 7.0, -3.0, 'DIMM'], cpu: ['lga', -1.6, -2.6, 'CPU 座'] },
    tps: { tp_sb: [-12.6, 6.4, '5VSB'], tp_12: [-10.4, -8.6, '12V CPU'], tp_bat: [11.2, 6.2, 'VBAT'], tp_vc: [-1.6, -8.4, 'VCORE'] },
    deco: [['coil', -4.4, -8.6], ['coil', -8.8, -3.6], ['slot', 7.0, -4.9], ['slot', 7.0, -0.2], ['chip', 3.6, 6.0]], warm: 'vmos',
    probe: { sb: ['mm', 'tp_sb'], jump: ['clip', 'jack'], v12: ['mm', 'tp_12'], ohm: ['mmo', 'tp_12'], bat: ['mm', 'tp_bat'], vc: ['mm', 'tp_vc'] },
    rn: { sb: '待機電 5VSB（紫線）', jump: '短接綠線 PS_ON', v12: 'CPU 12V', ohm: 'CPU 12V 對地阻值', bat: '主板電池', vc: 'CPU 核心電壓' },
    norm: { sb: '5.0 V（待機電正常）', jump: '火牛風扇轉，主板著燈', v12: '12.1 V（正常）', ohm: '約 300 Ω（正常，冇短路）', bat: '3.1 V（正常）', vc: '1.2 V（有出）', hot: 'CPU 供電位微暖，正常' },
    ok: { ohm2: '約 300 Ω（正常）', amp2: '短接綠線：起到機，有畫面，入到系統' }, verify: [['tp_12', 'mmo', 'ohm2'], ['jack', 'clip', 'amp2']], nx: ['psu', 'hotair', 'cmos', 'ram'],
    q0: ['桌面機撳掣冇反應，最先睇咩？', ['插蘇拖板同火牛開關', '即刻成塊主板拆出嚟', '重新安裝一次個系統'], '一半「唔著機」係拖板、電源線或者火牛背面個開關。由外面睇入去。'] },
  pb1: { W: 24, D: 14, pcb: ['#101820', '#2f6fa8'], jack: [-10.4, -4.2, '電池座', 'batt'], psu: [['--.-- V', '-.-- A'], ['4.00 V', 'CC 2.00 A']], jump: [9.6, 2.6],
    comps: { cap: ['cap', -3.2, -3.0, 'C2301'], chg: ['ic', -6.4, 2.4, '充電 IC'], pmic: ['ic', -0.6, 2.8, 'PMIC'], cpu: ['bga5', 4.6, -1.8, 'CPU'] },
    tps: { tp_vbus: [-10.4, 4.8, 'VBUS'], tp_vbat: [-7.4, -5.0, 'VBAT'], tp_main: [-1.0, -5.2, 'VDD_MAIN'], tp_18: [2.4, 4.8, '1V8'], tp_key: [9.6, -1.4, 'PWR_KEY'] },
    deco: [['coil', -3.6, 0.2], ['chip', 8.6, -4.6], ['usb', -10.4, 2.2]], warm: 'cpu',
    probe: { vbus: ['mm', 'tp_vbus'], vbat: ['mm', 'tp_vbat'], main: ['mm', 'tp_main'], ohm: ['mmo', 'tp_main'], v18: ['mm', 'tp_18'], key: ['mmo', 'tp_key'], amp: ['psu', 'jack'] },
    rn: { vbus: '尾插入電 VBUS', vbat: '電池電壓 VBAT', main: '主供電 VDD_MAIN', ohm: 'VDD_MAIN 對地阻值', v18: 'PMIC 1.8V', key: '開機線阻值', amp: '可調電源電流（夾電池座）' },
    norm: { vbus: '5.0 V（叉電器嘅電到到板）', vbat: '3.9 V（正常）', main: '3.9 V（正常）', ohm: '約 300 Ω（正常，冇短路）', v18: '1.8 V（撳開機後有出）', key: '約 100 kΩ（線路通）', amp: '撳開機掣：升到 0.25 A 再跳動，正常開機', hot: '溫度分佈正常，冇異常熱點' },
    ok: { ohm2: '約 300 Ω（正常）', amp2: '撳開機掣：升到 0.25 A 再跳動，開到機；插叉電器有 1.2 A 入電', key2: '約 100 kΩ（線路通返）' }, verify: [['tp_main', 'mmo', 'ohm2'], ['jack', 'psu', 'amp2']], nx: ['hotair', 'jumper', 'port'],
    q0: ['手機入過水，客話唔開機。第一步？', ['拆開先斷電池', '插叉電器試下', '用風筒吹乾佢'], '入水機最怕帶電腐蝕。未斷電就叉電，短路位會燒得更深。'] }
};
/* 細零件加一個睇唔見嘅大啲點擊範圍 */
/* 主板（板級診斷、熱風槍換件、BGA 換晶片、飛線）。規格喺 BOARDS[P.mid]；P.jobs[0] 係故障代號，決定邊粒零件有新舊件 */
function buildBoard(m, P) {
  const r = B.root, S = BOARDS[P.mid] || BOARDS.mb1, W = S.W, D = S.D, f = (P.jobs || [])[0], F = (typeof FAULTS !== 'undefined' && FAULTS[f]) || {}, tg = F.part, NX = -W / 2 - 8, Y = 0.62, kk = Math.max(W / 30, D / 20);
  B.S = 1.0; B.matO = new THREE.Vector3(W / 2 + 4, 0.1, 4); B.matStep = 1.8; B.camPos = [-3, 38 * kk, 25 * kk]; B.camLook = [-3, 0, 0.5]; B.shadowR = 44;
  benchBase(4, [[NX, -5, 11, 9, 'new'], [NX, 5.5, 11, 9, 'old']]);
  const pcb = new THREE.Group(); rb(pcb, W, 0.3, D, 0.8, S.pcb[0], 0, 0.45, 0); decal(pcb, W - 0.3, D - 0.3, pcbTex('bd' + P.mid, S.pcb[0], S.pcb[1], 77 + W), 0, 0.605, 0); r.add(pcb); bpart('pcb', pcb, {});
  const lab = (t, x, z) => decal(r, Math.max(1.5, t.length * 0.5 + 0.5), 0.8, labelTex('s' + t, S.pcb[0], '#e9f5ee', [t], 44), x, 0.612, z);
  const chip = (w, d, h, col, pins) => { const g = new THREE.Group(); rb(g, w, h, d, 0.12, col, 0, h / 2, 0, { roughness: 0.5 }); if (pins) [-1, 1].forEach(q => bb(g, w * 0.86, 0.06, 0.16, '#c9ced3', 0, 0.04, q * (d / 2 + 0.07), { metalness: 0.8 })); return g; };
  const bga = n => { const g = chip(n, n, 0.3, '#1f6b4a'); rb(g, n * 0.64, 0.2, n * 0.64, 0.2, '#b8bec4', 0, 0.4, 0, { metalness: 0.7, roughness: 0.25 }); bb(g, 0.5, 0.02, 0.5, '#e8c15a', -n / 2 + 0.5, 0.31, -n / 2 + 0.5); return g; };
  const MK = { cap: () => chip(1.0, 0.55, 0.4, '#b08a5a'), mos: () => chip(1.3, 1.3, 0.35, '#15171a', 1), ic: () => chip(1.7, 1.7, 0.35, '#1b1d21', 1), bga5: () => bga(5), bga6: () => bga(6),
    ram: () => { const g = new THREE.Group(); rb(g, 7.6, 0.22, 3.0, 0.15, '#1f7a3a', 0, 0.35, 0); decal(g, 7.4, 2.8, ramTex(), 0, 0.47, 0); return g; },
    coin: () => { const g = new THREE.Group(); bcyl(g, 1.1, 0.3, 16, '#c9ced3', 0, 0.2, 0, { metalness: 0.85, roughness: 0.25 }); bcyl(g, 1.3, 0.12, 16, '#22252a', 0, 0.06, 0); return g; },
    lga: () => { const g = new THREE.Group(); rb(g, 5.6, 0.4, 5.6, 0.2, '#d9dcdf', 0, 0.2, 0, { metalness: 0.7, roughness: 0.3 }); rb(g, 4.2, 0.1, 4.2, 0.1, '#8d949b', 0, 0.42, 0, { metalness: 0.8, roughness: 0.25 }); return g; } };
  const HALF = { cap: 0.3, mos: 0.65, ic: 0.85, bga5: 2.5, bga6: 3, ram: 1.5, coin: 1.3, lga: 2.8 };
  const hot = (id, x, z, rad, c1) => { const t = tex('hot' + c1, 64, 64, g => { const gr = g.createRadialGradient(32, 32, 2, 32, 32, 31); gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.3, c1); gr.addColorStop(1, 'rgba(255,60,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); }); const q = new THREE.Mesh(new THREE.PlaneGeometry(rad * 2, rad * 2), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, depthTest: false })); q.rotation.x = -Math.PI / 2; q.position.set(x, 1.75, z); q.renderOrder = 8; r.add(q); bdec(id, q, true); };
  /* 每粒零件底下都有銀色焊盤：BGA 係一格格圓點，其他係兩排長方焊盤。零件拎走就睇到 */
  const padTex = (kind, h) => tex('pad' + kind, 128, 128, x => { x.clearRect(0, 0, 128, 128); x.fillStyle = '#d6dadf'; if (/^bga/.test(kind)) { const n = h > 2.6 ? 12 : 10, st = 128 / (n + 1); for (let i = 1; i <= n; i++) for (let j = 1; j <= n; j++) { x.beginPath(); x.arc(i * st, j * st, st * 0.3, 0, 7); x.fill(); } } else if (kind === 'cap') { x.fillRect(8, 34, 40, 60); x.fillRect(80, 34, 40, 60); } else { const n = kind === 'ic' ? 7 : 4; for (let i = 0; i < n; i++) { const p = 10 + i * (108 / n); x.fillRect(p, 4, 108 / n * 0.55, 26); x.fillRect(p, 98, 108 / n * 0.55, 26); } if (kind === 'mos') x.fillRect(30, 40, 68, 46); } });
  Object.keys(S.comps).forEach(k => { const c = S.comps[k], g = MK[c[0]](), big = HALF[c[0]] > 1; if (c[0] !== 'ram') { const hf = HALF[c[0]] || 0.8, pd = decal(r, hf * 2, hf * 2, padTex(c[0], hf), c[1], Y + 0.012, c[2], { tr: 1, metal: 0.1, rough: 0.35 }); pd.material.emissive = new THREE.Color(0x3a3d40); pd.renderOrder = 1; } g.position.set(c[1], Y, c[2]); if (!big) hitPad(g, 1.8, 1.6); r.add(g); bpart(k, g, { tray: [NX, 0.3, 5.5], alt: [NX, 0.3, -5] });
    lab(c[3], c[1], c[2] + HALF[c[0]] + 0.65); hot('hot_' + k, c[1], c[2], big ? HALF[c[0]] * 1.35 : 1.8, k === S.warm ? '#ff7a1a' : '#ffe14a');
    if (k === tg) { const tp = B.parts[k], n = MK[c[0]](); n.position.copy(tp.alt); r.add(n); bdec('new_' + k, n); const o = MK[c[0]](); o.position.copy(tp.tray); r.add(o); bdec('old_' + k, o, true); } });
  (S.deco || []).forEach(d => { if (d[0] === 'coil') rb(r, 1.8, 0.9, 1.8, 0.3, '#3a3d42', d[1], Y + 0.45, d[2]); else if (d[0] === 'slot') rb(r, 8.2, 0.5, 0.9, 0.1, '#16181b', d[1], Y + 0.25, d[2]); else if (d[0] === 'usb') rb(r, 2.4, 0.7, 2.0, 0.2, '#c9ced3', d[1], Y + 0.35, d[2], { metalness: 0.8, roughness: 0.3 }); else bb(r, 2.2, 0.3, 2.2, '#15171a', d[1], Y + 0.15, d[2]); });
  /* 入電位（零件 id 一律叫 jack）：火牛座、USB-C、ATX 24 針、手機電池座 */
  const jk = new THREE.Group(), jt = S.jack[3]; if (jt === 'dc') { rb(jk, 2.2, 1.3, 2.4, 0.2, '#22252a', 0, 0.65, 0); bcyl(jk, 0.45, 0.4, 10, '#c9ced3', -1.0, 0.7, 0, { metalness: 0.8 }).rotation.z = Math.PI / 2; } else if (jt === 'usbc') rb(jk, 2.6, 0.8, 2.0, 0.35, '#c9ced3', 0, 0.4, 0, { metalness: 0.8, roughness: 0.3 }); else if (jt === 'atx') { rb(jk, 2.0, 1.2, 7.2, 0.15, '#eeeeea', 0, 0.6, 0); decal(jk, 1.6, 6.8, pinTex('atx', 2, 12, '#eeeeea', '#3a3d42'), 0, 1.21, 0); } else { rb(jk, 2.6, 0.5, 1.4, 0.15, '#1b1d21', 0, 0.25, 0); for (let i = 0; i < 4; i++) bb(jk, 0.3, 0.06, 1.0, '#e8c15a', -0.9 + i * 0.6, 0.52, 0, { metalness: 0.9 }); }
  jk.position.set(S.jack[0], Y, S.jack[1]); r.add(jk); bpart('jack', jk, {}); lab(S.jack[2], S.jack[0], S.jack[1] + (jt === 'atx' ? 4.4 : 1.9));
  Object.keys(S.tps).forEach(k => { const t = S.tps[k], g = new THREE.Group(); bcyl(g, 0.36, 0.08, 10, '#e8c15a', 0, 0.04, 0, { metalness: 0.9, roughness: 0.2 }); hitPad(g, 1.6, 1.6); g.position.set(t[0], Y, t[1]); r.add(g); bpart(k, g, {}); lab(t[2], t[0], t[1] + 0.95); });
  /* 斷線位同飛線（手機板） */
  if (S.jump) { const tr = new THREE.Group(); bb(tr, 0.12, 0.02, 4.0, '#c98a3a', 0, 0.01, 0); decal(tr, 1.8, 2.2, corrTex(), 0, 0.03, 0, { tr: 1 }); hitPad(tr, 2.2, 4.4); tr.position.set(S.jump[0], Y, S.jump[1]); r.add(tr); bpart('trace', tr, {}); lab('斷線位', S.jump[0], S.jump[1] + 2.7);
    bmark('j1', S.jump[0], Y + 0.3, S.jump[1] - 1.9); bmark('j2', S.jump[0], Y + 0.3, S.jump[1] + 1.9);
    if (F.fix === 'jumper') { const wi = new THREE.Group(); bb(wi, 0.14, 0.08, 3.8, '#e0703a', 0, 0.08, 0, { metalness: 0.6 }); [-1.9, 1.9].forEach(z => bcyl(wi, 0.2, 0.1, 8, '#d9dcdf', 0, 0.08, z, { metalness: 0.9 })); hitPad(wi, 1.6, 4.2); wi.position.set(S.jump[0] + 0.5, Y, S.jump[1]); r.add(wi); bpart('wire', wi, { tray: [NX, 0.3, -5], start: 'tray' }); const uv = decal(r, 1.6, 4.4, tex('uvm', 32, 64, g => { g.fillStyle = 'rgba(40,150,90,.85)'; g.fillRect(0, 0, 32, 64); }), S.jump[0] + 0.25, Y + 0.2, S.jump[1], { tr: 1 }); bdec('uvmask', uv, true); } }
  /* 儀器（擺設） */
  const ps = new THREE.Group(); rb(ps, 9, 4.5, 6, 0.4, '#d9dcdf', 0, 2.25, 0); ps.position.set(6, 0, -D / 2 - 6); r.add(ps); const dis = decal(ps, 5.2, 2.2, labelTex('p0' + P.mid, '#0b1410', '#2a3a30', S.psu[0], 34), -1.2, 2.6, 3.02); dis.rotation.x = Math.PI / 2; const don = decal(ps, 5.2, 2.2, labelTex('p1' + P.mid, '#0b1410', '#49f08a', S.psu[1], 34), -1.2, 2.6, 3.03); don.rotation.x = Math.PI / 2; bdec('psuon', don, true);
  /* 電源線：紅黑兩條，由電源面板拉去入電位，通電嗰陣先出現（裝飾 psuwire，跟 psuon 一齊顯示） */
  { const wg = new THREE.Group(), jx = S.jack[0], jz = S.jack[1], sx = 3.6, sz = -D / 2 - 2.9;
    [['#d63a2f', -0.35], ['#16181b', 0.35]].forEach(c => { const cv = new THREE.CatmullRomCurve3([new THREE.Vector3(sx + c[1], 1.3, sz), new THREE.Vector3(sx + c[1], 0.25, sz + 1.6), new THREE.Vector3((sx + jx) / 2, 0.2, -D / 2 - 1.2), new THREE.Vector3(jx + c[1] * 1.2, 0.5, -D / 2 - 0.6), new THREE.Vector3(jx + c[1], 2.3, jz - 0.4 + (jz > 0 ? 0 : 0)), new THREE.Vector3(jx + c[1], Y + 1.1, jz)]);
      const tb = shade(new THREE.Mesh(new THREE.TubeGeometry(cv, 40, 0.13, 6, false), bmat(c[0]))); wg.add(tb); bb(wg, 0.5, 0.9, 0.5, c[0], jx + c[1], Y + 0.85, jz); bcyl(wg, 0.22, 0.4, 8, c[0], sx + c[1], 1.3, sz + 0.1).rotation.x = Math.PI / 2; });
    r.add(wg); bdec('psuwire', wg, true); }
  const mmd = new THREE.Group(); rb(mmd, 3.4, 1.0, 6, 0.5, '#e0a51b', 0, 0.5, 0); rb(mmd, 2.6, 0.1, 1.6, 0.2, '#b9c7b0', 0, 1.02, -1.6); bcyl(mmd, 0.9, 0.2, 14, '#22252a', 0, 1.05, 0.9); mmd.position.set(W / 2 + 5, 0, -6); r.add(mmd);
  const ov = new THREE.Mesh(new THREE.PlaneGeometry(W, D), new THREE.MeshBasicMaterial({ color: 0x0a1a5c, transparent: true, opacity: 0.55, depthWrite: false })); ov.rotation.x = -Math.PI / 2; ov.position.y = 1.7; r.add(ov); bdec('thermo', ov, true);
  const tc = S.comps[tg] || (S.jump && F.fix === 'jumper' ? ['x', S.jump[0], S.jump[1]] : S.comps[Object.keys(S.comps)[0]]), kr = (HALF[tc[0]] || 1) > 1 ? HALF[tc[0]] + 1.1 : 1.9, kp = new THREE.Group();
  [[-1, 0], [1, 0], [0, -1], [0, 1]].forEach(d => bb(kp, d[0] ? 0.9 : kr * 2, 0.04, d[0] ? kr * 2 : 0.9, '#c98a1b', tc[1] + d[0] * kr, Y + 0.5, tc[2] + d[1] * kr, { roughness: 0.4 })); r.add(kp); bdec('kapton', kp, true);
  const sn = new THREE.Group(); rb(sn, 7.6, 0.06, 7.6, 0.3, '#c9ced3', 0, 0, 0, { metalness: 0.8, roughness: 0.3 }); decal(sn, 5.6, 5.6, pinTex('stn', 16, 16, '#c9ced3', '#3a3d42'), 0, 0.032, 0); sn.position.set(W / 2 + 16, 1.62, 3); r.add(sn); bdec('stencil', sn, true);
  /* 植錫台：喺塊板右邊另一個工位。鋁座＋定位槽＋四個壓扣，隔籬有錫球樽同耐熱墊 */
  { const jg = new THREE.Group(), JX = W / 2 + 16, JZ = 3; rb(jg, 16, 0.2, 14, 0.8, '#3b4046', 1.5, 0.1, 0, { roughness: 0.9 }); rb(jg, 10, 1.0, 10, 0.6, '#8d959d', 0, 0.7, 0, { metalness: 0.7, roughness: 0.35 }); rb(jg, 7.2, 0.12, 7.2, 0.3, '#22262b', 0, 1.22, 0);
    [[-4.2, -4.2], [4.2, -4.2], [4.2, 4.2], [-4.2, 4.2]].forEach(c => { bcyl(jg, 0.45, 0.5, 10, '#c9ced3', c[0], 1.45, c[1], { metalness: 0.8, roughness: 0.3 }); });
    bcyl(jg, 1.3, 2.2, 14, '#d9dde1', 7.6, 1.3, -3.6, { transparent: true, opacity: 0.55, roughness: 0.1 }); bcyl(jg, 1.2, 0.9, 14, '#b9bec4', 7.6, 0.65, -3.6, { metalness: 0.9, roughness: 0.25 }); bcyl(jg, 1.35, 0.4, 14, '#1b1d20', 7.6, 2.5, -3.6);
    decal(jg, 6, 1.4, labelTex('jig', '#3b4046', '#e6e9ec', ['植錫台'], 40), 1.5, 0.21, 6.1); jg.position.set(JX, 0, JZ); r.add(jg); }
}
/* 資料救援：來源硬碟、複製機、目標硬碟 */
function buildDrive(m, P) {
  const r = B.root, W = m.W, D = m.D; B.S = 1.0; B.matO = new THREE.Vector3(18, 0.1, 6); B.matStep = 1.8; B.camPos = [-1, 50, 36]; B.camLook = [-1, 0, 3]; B.shadowR = 48;
  benchBase(4, [[-17, -5, 13, 17, 'new'], [15, -9, 13, 17, 'keep']]);
  const mkD = (col, lines) => { const g = new THREE.Group(); rb(g, W, 2.4, D, 0.5, '#b9bec4', 0, 1.2, 0, { metalness: 0.7, roughness: 0.35 }); decal(g, W - 1.2, D * 0.5, labelTex('hd' + col, col, '#16181b', lines, 26), 0, 2.41, -1.5); bcyl(g, 0.5, 0.05, 10, '#8a9096', 0, 2.42, 4.2, { metalness: 0.8 }); return g; };
  const dock = new THREE.Group(); rb(dock, 26, 1.6, 12, 0.6, '#2a2d31', 0, 0.8, 0); [-6.2, 6.2].forEach(x => rb(dock, 11, 0.2, 2.0, 0.2, '#0b0c0e', x, 1.62, -4.4)); const d0 = decal(dock, 8, 2.2, labelTex('dk0', '#0b1410', '#2a3a30', ['SRC → DST', '待機'], 30), 0, 1.62, 4.2); const d1 = decal(dock, 8, 2.2, labelTex('dk1', '#0b1410', '#49f08a', ['SRC → DST', '運作中'], 30), 0, 1.63, 4.2); bdec('dockon', d1, true); dock.position.set(-1, 0, 10); r.add(dock); bpart('dock', dock, {});
  decal(dock, 4, 1.1, labelTex('src', '#16181b', '#ffd27a', ['來源'], 44), -6.2, 1.63, -2.4); decal(dock, 4, 1.1, labelTex('dst', '#16181b', '#9be7b0', ['目標'], 44), 6.2, 1.63, -2.4);
  /* 來源裝置按情況變：硬碟、SSD、USB 手指、SD 卡、TF 卡（零件 id 一律叫 hdd） */
  const sc = (P.jobs || [])[0], card = (w, h, d, col, lines) => { const g = new THREE.Group(); rb(g, w, h, d, Math.min(w, d) * 0.12, col, 0, h / 2, 0); if (lines) decal(g, w * 0.86, d * 0.6, labelTex('sc' + sc, '#e9e4d6', '#16181b', lines, 30), 0, h + 0.01, -d * 0.08); return hitPad(g, Math.max(3, w), Math.max(4, d)); };
  const hd = sc === 'ssd' ? (() => { const g = card(7, 0.7, 10, '#1b1d21', ['SSD 1TB', '客人原碟']); bb(g, 3, 0.3, 0.5, '#e8c15a', -1.2, 0.2, 5.1, { metalness: 0.9 }); return g; })()
    : sc === 'usb' ? (() => { const g = card(2.2, 0.9, 5.2, '#c0392b', null); rb(g, 1.5, 0.6, 1.8, 0.1, '#c9ced3', 0, 0.45, 3.4, { metalness: 0.85, roughness: 0.25 }); decal(g, 1.9, 2.4, labelTex('scusb', '#e9e4d6', '#16181b', ['USB', '64GB'], 44), 0, 0.91, -0.8); return g; })()
    : sc === 'sd' ? (() => { const g = card(3.2, 0.25, 4.2, '#1f4f8f', ['SD 128GB', '相機卡']); bb(g, 0.2, 0.26, 0.7, '#e8e8e4', -1.6, 0.13, -0.6); return g; })()
    : sc === 'tf' ? (() => { const g = card(1.5, 0.12, 2.0, '#15171a', null); decal(g, 1.3, 1.0, labelTex('sctf', '#15171a', '#e9e4d6', ['TF 64G'], 46), 0, 0.13, -0.3); const ck = decal(g, 1.5, 0.5, crackTex(), 0, 0.135, 0.5, { tr: 1 }); return g; })()
    : mkD('#e9e4d6', ['HDD 2TB', '客人原碟']);
  hd.position.set(-7.2, 0.1, -3.4); r.add(hd); bpart('hdd', hd, { tray: [15, 0.2, -9], start: 'tray' });
  const tg = mkD('#d6e9dc', ['HDD 4TB', '舖頭目標碟']); tg.position.set(5.2, 0.1, -3.4); r.add(tg); bpart('tgt', tg, { tray: [-17, 0.2, -5], start: 'tray' });
}
Object.keys(MODELS).forEach(k => MODELS[k].id = k);
/* 沿邊劃開／清膠／貼膠用嘅邊界：中心喺原點；danger 係有排線嗰邊，要淺啲 */
function setEdge(m) { B.edge = m.kind === 'phone' ? { w: m.W, d: m.D, y: 1.25, danger: 'right' } : m.kind === 'android' ? { w: m.W, d: m.D, y: 1.3, danger: 'top' } : m.kind === 'tablet' ? { w: m.W, d: m.D, y: 1.6, danger: 'right' } : null; }
function buildDevice(m, P) { setEdge(m); ({ board: buildBoard, drive: buildDrive, phone: buildPhone, android: buildAndroid, laptop: buildLaptop, tablet: buildTablet, lapopen: buildLapOpen, pc: buildPC })[m.kind](m, P); }
