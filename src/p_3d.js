/* p_3d: 街景、店內、人物、車、日夜、鏡頭。three.js r128。1 單位約等於 1 米。
   座標：馬路沿 x 軸；我哋間舖喺 z<0，門口向 +z；行人路 z 0–3，馬路 z 3–11。 */
const W3 = { poles: [], ok: false, figs: [], cars: [], peds: [], lamps: [], key: '' };
const GEO = {}, MAT = {};
function geoBox() { return GEO.box || (GEO.box = new THREE.BoxGeometry(1, 1, 1)); }
function mat(col, opt) { const k = col + JSON.stringify(opt || 0); return MAT[k] || (MAT[k] = new THREE.MeshLambertMaterial(Object.assign({ color: col }, opt || {}))); }
function box(par, w, h, d, col, x, y, z, opt) { const m = new THREE.Mesh(geoBox(), typeof col === 'object' ? col : mat(col, opt)); m.scale.set(w, h, d); m.position.set(x, y + h / 2, z); par.add(m); return m; }

function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t; }
function signTex(txt, bg, fg) { return canvasTex(256, 64, (g, w, h) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = fg; g.font = 'bold 40px "Noto Sans HK","PingFang HK","Microsoft JhengHei",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, w / 2, h / 2 + 2, w - 16); }); }
/* v1.6 大廈外牆：一格＝8 米闊（4 隻窗）、4 層（12 米）高，減少重複感。每層底有一條色帶，牆身有紙皮石紋；窗有淺色窗框、藍玻璃，有啲有窗簾、冷氣機、花槽。
   lit＝夜晚發光層：同一個 seed，日夜嘅窗位一樣 */
function windowTex(wall, seed, lit, band) {
  const r = RNG(seed);
  return canvasTex(256, 384, (g) => {
    if (lit) { g.fillStyle = '#000'; g.fillRect(0, 0, 256, 384); }
    else { g.fillStyle = wall; g.fillRect(0, 0, 256, 384); g.fillStyle = 'rgba(0,0,0,.05)'; for (let x = 0; x < 256; x += 6) g.fillRect(x, 0, 1, 384); for (let y = 0; y < 384; y += 6) g.fillRect(0, y, 256, 1); }
    for (let f = 0; f < 4; f++) {
      const y0 = f * 96;
      if (!lit) { g.fillStyle = band || '#9aa0a6'; g.fillRect(0, y0 + 84, 256, 12); g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(0, y0 + 84, 256, 2); }
      for (let i = 0; i < 4; i++) {
        const x = 8 + i * 64, on = r(), k = r(), cc = r();
        if (lit) { if (on < 0.32) { g.fillStyle = k < 0.5 ? '#ffe7b0' : '#eef2ff'; g.fillRect(x + 4, y0 + 14, 40, 56); if (k < 0.3) { g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(x + 4, y0 + 14, 18, 56); } } continue; }
        g.fillStyle = '#eceae6'; g.fillRect(x, y0 + 10, 48, 64); g.fillStyle = '#4f6f92'; g.fillRect(x + 4, y0 + 14, 40, 56);
        g.fillStyle = 'rgba(255,255,255,.28)'; g.beginPath(); g.moveTo(x + 4, y0 + 14); g.lineTo(x + 26, y0 + 14); g.lineTo(x + 4, y0 + 40); g.fill();
        g.fillStyle = '#eceae6'; g.fillRect(x + 22, y0 + 14, 3, 56); g.fillRect(x + 4, y0 + 40, 40, 3);
        if (k < 0.3) { g.fillStyle = ['#e9e2cf', '#d6e4ea', '#efe0e0'][Math.floor(cc * 3)]; g.fillRect(x + 4, y0 + 14, 18, 56); }
        if (k > 0.72) { g.fillStyle = '#d7d9db'; g.fillRect(x + 8, y0 + 74, 30, 9); g.fillStyle = '#9aa0a6'; for (let q = 0; q < 5; q++) g.fillRect(x + 11 + q * 5, y0 + 76, 2, 5); }
        else if (k > 0.55 && k < 0.63) { g.fillStyle = '#5f9a55'; g.fillRect(x + 6, y0 + 66, 36, 6); g.fillStyle = '#e06a7a'; g.fillRect(x + 10, y0 + 64, 4, 3); g.fillRect(x + 28, y0 + 64, 4, 3); }
      }
    }
  });
}
const FACADE = ['#cfc8bb', '#bcc0c3', '#d8cdb6', '#aeb8c0', '#d2c6ae', '#c4b9ab', '#dcd8d0', '#b9b3a8'];
const BANDS = ['#c0392b', '#2f6f8f', '#3f7f5f', '#d8c9a3', '#8a8f96', '#b5552f', '#e0dcd2'];
const FTX = {};
/* 一幢樓嘅物料：前面（同側面）有窗，屋頂灰色 */
function bldMats(wall, band, seed, w, h, d) {
  const mk = (rep, sd) => { const tx = windowTex(wall, sd, false, band), te = windowTex(wall, sd, true, band); tx.wrapS = tx.wrapT = te.wrapS = te.wrapT = THREE.RepeatWrapping; tx.repeat.set(rep, h / 12); te.repeat.set(rep, h / 12); const m = new THREE.MeshLambertMaterial({ map: tx, emissiveMap: te, emissive: 0xffffff, emissiveIntensity: 0 }); W3.lamps.push(m); return m; };
  const fr = mk(Math.max(0.5, Math.round(w / 2) / 4), seed), sd = mk(Math.max(0.5, Math.round(d / 2) / 4), seed + 5), rf = new THREE.MeshLambertMaterial({ color: 0xa7a39b });
  return [sd, sd, rf, rf, fr, fr];
}
/* 屋頂：女兒牆、水缸、樓梯屋 */
function roofBits(g0, x, y, z, w, d, r) {
  const g = new THREE.Group(); g0.add(g);
  const pc = '#b9b4ab'; box(g, w, 0.5, 0.15, pc, x, y, z - d / 2 + 0.08); box(g, w, 0.5, 0.15, pc, x, y, z + d / 2 - 0.08); box(g, 0.15, 0.5, d, pc, x - w / 2 + 0.08, y, z); box(g, 0.15, 0.5, d, pc, x + w / 2 - 0.08, y, z);
  if (r() < 0.7) box(g, 1.6, 1.4, 1.6, '#d6d6d2', x - w / 4, y, z + (r() - 0.5) * d * 0.4);
  if (r() < 0.6) box(g, 1.8, 2.2, 2.2, '#bdb6aa', x + w / 4, y, z - d / 4);
  return g;
}
/* v1.6.1 鏡頭入咗大廈、或者大廈擋住要睇嘅位：嗰幢樓變半透明，屋頂設備收埋 */
function bldReg(list, m, roof) { list.push({ m: m, roof: roof, box: new THREE.Box3().setFromObject(m), fade: 0 }); }
const _ray = new THREE.Ray(), _tp = new THREE.Vector3(), _hit = new THREE.Vector3();
function bldFade() {
  const cam = W3.cam.position, c = W3.cv || W3.c; _tp.set(c.tx, 0.8, c.tz); const dist = cam.distanceTo(_tp); _ray.origin.copy(cam); _ray.direction.copy(_tp).sub(cam).normalize();
  const mode = (typeof G !== 'undefined' && G && G.upVis) || 'hide';
  /* v1.7.5 招牌同右邊前面嗰段牆：預設收起（G.showFront 開返） */
  const cut = !(typeof G !== 'undefined' && G && G.showFront); if (W3.cutObjs && W3.cutSt !== cut) { W3.cutSt = cut; W3.cutObjs.forEach(o => { o.visible = !cut; }); (W3.cutLow || []).forEach(o => { o.visible = cut; }); }
  (W3.bldS || []).concat(W3.bldN || [], W3.bldB || []).forEach(b => {
    let f; if (b.own && mode === 'hide') f = 2; else if (b.own && mode === 'fade') f = 1; else if (b.own && mode === 'show') f = 0;  /* v1.7.6 掣只管自己樓上；隔籬照舊擋住先透明 */
    else { const inside = b.box.containsPoint(cam), hit = _ray.intersectBox(b.box, _hit), occ = hit && cam.distanceTo(_hit) < dist - 0.3; f = inside || occ ? (b.back ? 2 : 1) : 0; }
    if (f === b.fade) return; b.fade = f;
    b.m.visible = f !== 2;
    b.m.material.forEach(mm => { mm.transparent = f === 1; mm.opacity = f === 1 ? 0.22 : 1; mm.depthWrite = f !== 1; mm.needsUpdate = true; });
    if (b.roof) b.roof.visible = f === 0;
  });
}
function shopfrontTex(col, seed) { const r = RNG(seed); return canvasTex(128, 64, (g) => { g.fillStyle = col; g.fillRect(0, 0, 128, 64); g.fillStyle = '#4a3a30'; g.fillRect(8, 10, 70, 54); g.fillStyle = 'rgba(255,214,150,.22)'; g.fillRect(8, 10, 70, 54); g.fillStyle = '#5b463a'; g.fillRect(86, 14, 34, 50); g.fillStyle = '#e9d3b4'; g.fillRect(8, 8, 70, 3); g.fillStyle = 'rgba(255,240,210,.18)'; for (let i = 0; i < 5; i++) g.fillRect(12 + r() * 60, 14 + r() * 40, 6, 10); }); }

function init3D() {
  if (!window.THREE) return false;
  const cv = document.getElementById('cv');
  let r; try { r = new THREE.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' }); } catch (e) { return false; }
  r.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
  W3.r = r; W3.scene = new THREE.Scene(); W3.cam = new THREE.PerspectiveCamera(42, 1, 0.3, 400);
  W3.scene.fog = new THREE.Fog(0xdfe6ec, 70, 150);
  W3.hemi = new THREE.HemisphereLight(0xffffff, 0x8a8f96, 0.75); W3.scene.add(W3.hemi);
  W3.sun = new THREE.DirectionalLight(0xfffaf2, 0.9); W3.sun.position.set(26, 34, 30); W3.scene.add(W3.sun);
  W3.fill = new THREE.DirectionalLight(0xe8eef5, 0.25); W3.fill.position.set(-20, 30, -40); W3.scene.add(W3.fill);   /* v1.2 補光：對面街舖面背光 */
  /* v1.7.1 陰影：太陽（夜晚係月光）照住舖頭附近 60 米 */
  W3.sun.castShadow = true; W3.sun.shadow.mapSize.set(2048, 2048); { const sc = W3.sun.shadow.camera; sc.left = -32; sc.right = 32; sc.top = 32; sc.bottom = -32; sc.near = 1; sc.far = 160; sc.updateProjectionMatrix(); }
  W3.sun.shadow.bias = -0.0008; W3.sun.target.position.set(0, 0, 4); W3.scene.add(W3.sun.target); r.shadowMap.autoUpdate = false;
  W3.c = { tx: 0, tz: -1.5, yaw: 0.45, pitch: 0.82, dist: 17 };
  buildStreet(); streetMark(); shadowize(W3.street); W3.peds.forEach(p => shadowize(p.g)); bindCam(cv);
  window.addEventListener('resize', resize3D); resize3D();
  W3.ok = true; return true;
}
function resize3D() { if (!W3.r) return; const w = window.innerWidth, h = window.innerHeight; W3.r.setSize(w, h, false); W3.cam.aspect = w / h; W3.cam.updateProjectionMatrix(); if (typeof B !== 'undefined' && B && B.cam) { B.cam.aspect = w / h; B.cam.updateProjectionMatrix(); } }

/* ---------- 街 ---------- */
const NEIGH = [['茶餐廳', '#b23a2e'], ['藥房', '#2f7d4f'], ['五金', '#375a8c'], ['找換店', '#b8862b'], ['士多', '#8a4b2a'], ['髮型屋', '#6a3f86'], ['文具', '#2b7f86'], ['涼茶', '#5b3a28'], ['車仔麵', '#a8452f'], ['電器', '#34507a'], ['洗衣', '#3f6f95'], ['雜貨', '#7b6a2e']];
function buildStreet() {
  const S = W3.scene, g = new THREE.Group(); S.add(g); W3.street = g;
  box(g, 260, 0.1, 260, '#7b7a75', 0, -0.12, 0);
  box(g, 200, 0.06, 8, '#4a4c50', 0, -0.03, 7);
  const pv = canvasTex(64, 64, (c) => { c.fillStyle = '#cdb8a6'; c.fillRect(0, 0, 64, 64); c.fillStyle = '#c0a996'; c.fillRect(0, 0, 32, 32); c.fillRect(32, 32, 32, 32); c.strokeStyle = '#e2d5c8'; c.strokeRect(0, 0, 64, 64); c.beginPath(); c.moveTo(32, 0); c.lineTo(32, 64); c.moveTo(0, 32); c.lineTo(64, 32); c.stroke(); }); pv.wrapS = pv.wrapT = THREE.RepeatWrapping; pv.repeat.set(100, 1.5);
  const pvm = new THREE.MeshLambertMaterial({ map: pv }); box(g, 200, 0.2, 3, pvm, 0, -0.02, 1.5); box(g, 200, 0.2, 3.2, pvm, 0, -0.02, 12.6);
  [3.25, 3.5, 10.5, 10.75].forEach(z => box(g, 200, 0.02, 0.1, '#d6b01c', 0, 0.035, z));
  for (let x = -96; x < 100; x += 6) { if (Math.abs(x + 10.8) < 4.6) continue; box(g, 2.4, 0.02, 0.12, '#d9dbd8', x, 0.035, 7); }
  zebra(g, -13.3, -8.3);
  /* 對面唐樓 */
  const rr = RNG(77); let x = -98;
  while (x < 98) {
    const w = 7 + Math.floor(rr() * 5), h = 3 * (5 + Math.floor(rr() * 9)), wall = pick2(rr, FACADE), band = pick2(rr, BANDS), sd = Math.floor(rr() * 999); rr();
    const b = new THREE.Mesh(geoBox(), bldMats(wall, band, sd, w - 0.3, h, 10)); b.scale.set(w - 0.3, h, 10); b.position.set(x + w / 2, h / 2 + 3.6, 19.2); g.add(b);
    bldReg(W3.bldS = W3.bldS || [], b, roofBits(g, x + w / 2, h + 3.6, 19.2, w - 0.3, 10, RNG(sd)));
    const nb = NEIGH[Math.floor(rr() * NEIGH.length)];
    const sf = shopFace(nb, w - 0.3, Math.floor(rr() * 99)); sf.position.set(x + w / 2, 0, 14.2); sf.rotation.y = Math.PI; g.add(sf);
    x += w;
  }
  /* v1.7.4 後排大廈：兩排舖後面再起一排，鏡頭點轉都唔會見到地圖外 */
  backRow(g, -15.6, 12, 501); backRow(g, 30.4, 12, 777);
  /* 街燈（v1.7.1 重做）：底座、燈柱、彎臂伸出馬路、扁燈頭；夜晚燈頭下面有光池 */
  for (let lx = -90; lx <= 90; lx += 18) [2.7, 11.3].forEach((z, k) => streetLamp(g, lx + k * 9, z, k ? -1 : 1));
  /* 行道樹：低多邊形 */
  for (let tx2 = -84; tx2 <= 84; tx2 += 14) { if (Math.abs(tx2) < 10) continue; box(g, 0.22, 1.6, 0.22, '#7a5236', tx2, 0.1, 2.75); poly(g, GEOs('ico'), tx2 % 28 ? '#86b26a' : '#a3c06a', tx2, 2.3, 2.75, 0.95, 0.85, 0.95, 0, tx2, 0); poly(g, GEOs('ico'), '#6f9c58', tx2 + 0.35, 2.0, 2.6, 0.55, 0.5, 0.55, 0.4, 0, 0); box(g, 0.9, 0.12, 0.9, '#8a6a52', tx2, 0.08, 2.75); }
  /* v1.6 石壆、路邊鐵欄同交通燈（參考用戶畀嘅圖） */
  box(g, 200, 0.24, 0.18, '#a9a7a2', 0, -0.02, 2.95); box(g, 200, 0.24, 0.18, '#a9a7a2', 0, -0.02, 11.05);
  { const rm = mat('#c3c7cc'), post = new THREE.InstancedMesh(geoBox(), rm, 400), q = new THREE.Object3D(); let n = 0;
    [2.85, 11.15].forEach(z => { const segs = [[-96, -15], [-6, 96]]; segs.forEach(sg => { const L = sg[1] - sg[0], cx = (sg[0] + sg[1]) / 2; box(g, L, 0.06, 0.06, rm, cx, 1.02, z); box(g, L, 0.05, 0.05, rm, cx, 0.6, z); for (let x = sg[0]; x <= sg[1] && n < 400; x += 1.5) { q.position.set(x, 0.18 + 0.45, z); q.scale.set(0.07, 0.9, 0.07); q.updateMatrix(); post.setMatrixAt(n++, q.matrix); } }); });
    post.count = n; g.add(post); }
  buildSignals(g);   /* v1.7.8 交通燈：車燈對住車、行人燈對住對面，跟周期轉燈 */
  /* 巴士站牌 */
  box(g, 0.1, 2.6, 0.1, '#888', 14, 0.1, 2.6); box(g, 0.7, 0.7, 0.06, '#c22', 14, 2.2, 2.6);
  /* 車：靠左行，向 +x 嘅行近我哋嗰條線 */
  /* v1.7.6 車重做：的士（紅身銀頂、車頂 TAXI 牌）、私家車、小巴（米色車身綠頂） */
  const KIND = ['taxi', 'car', 'mini', 'car', 'taxi', 'car'], cols = ['#c0392b', '#f1e6d6', '#6f8fa8', '#e2b04a', '#c0392b', '#d98a6a'];
  for (let i = 0; i < 6; i++) {
    const dir = i % 2 ? -1 : 1, c = makeCar(KIND[i], cols[i]);
    c.rotation.y = dir > 0 ? 0 : Math.PI; c.position.set(-90 + i * 31, 0, dir > 0 ? 5 : 9); const vm = KIND[i] === 'mini' ? 10 : 11 + (i % 3) * 0.8; c.userData = { dir: dir, v: vm, vmax: vm, half: KIND[i] === 'mini' ? 2.7 : 2.15, kind: KIND[i] }; g.add(c); W3.cars.push(c);
  }
  /* 路人 */
  for (let i = 0; i < 8; i++) { const f = makeFig(pick2(rr, CLOTH)); f.g.position.set(-60 + rr() * 120, 0.08, i % 2 ? 12.2 + rr() : 2.2 + rr() * 0.5); f.dir = rr() < 0.5 ? 1 : -1; f.v = 1.1 + rr() * 0.5; W3.scene.add(f.g); W3.peds.push(f); }
}
function backRow(g, z, d, seed) {
  const r = RNG(seed), C = W3.bkC = W3.bkC || {};
  for (let x = -104; x < 104; x += 8) {
    const h = 6 * (4 + Math.floor(r() * 5)), fi = Math.floor(r() * FACADE.length), bi = Math.floor(r() * BANDS.length), key = fi + ':' + bi + ':' + h;
    const base = C[key] || (C[key] = bldMats(FACADE[fi], BANDS[bi], 900 + fi * 13 + bi + h, 7.8, h, d)), mm = base.map(m => { const c = m.clone(); if (m.emissiveMap) W3.lamps.push(c); return c; });
    const b = new THREE.Mesh(geoBox(), mm); b.scale.set(7.8, h, d); b.position.set(x + 4, h / 2, z); g.add(b);
    bldReg(W3.bldB = W3.bldB || [], b, null); W3.bldB[W3.bldB.length - 1].back = true;
  }
}
function streetMark() { W3.nStreetLamps = W3.lamps.length; W3.streetPoles = (W3.poles || []).slice(); }
function pick2(r, a) { return a[Math.floor(r() * a.length)]; }

/* ---------- 人物：v1.1 低多邊形 Q 版（大頭、多面頭髮、有眼神光同面紅）---------- */
const WARMW = ['#e8c3a8', '#d9a88f', '#efd6b3', '#cdb49a', '#e3b9a5', '#d8c7a8', '#c9a58c'];
const CLOTH = ['#5f86b0', '#c46a52', '#6f9c6a', '#8a6fae', '#d9a441', '#e58fa0', '#6a9fa6', '#b9826a', '#f1e6d6'];
const HAIRS = ['#2b2320', '#3a2a22', '#5a3a2a', '#1f1c22', '#7a4f33', '#2b2320', '#8d8a8a'];
function GEOs(k) {
  if (GEO[k]) return GEO[k];
  if (k === 'ico') return GEO[k] = new THREE.IcosahedronGeometry(1, 0);
  if (k === 'dod') return GEO[k] = new THREE.DodecahedronGeometry(1, 0);
  if (k === 'cone4') return GEO[k] = new THREE.ConeGeometry(1, 1, 4);
  if (k === 'cyl6') return GEO[k] = new THREE.CylinderGeometry(0.62, 1, 1, 6);
  if (k === 'pot') return GEO[k] = new THREE.CylinderGeometry(1, 0.75, 1, 7);
  if (k === 'cyl8') return GEO[k] = new THREE.CylinderGeometry(1, 1, 1, 8);
  if (k === 'tor') return GEO[k] = new THREE.TorusGeometry(1, 0.25, 6, 12);
  if (k === 'rhead') {   /* v1.8.0 圓角頭：方塊分 4 格再將角位推成圓（半徑 0.24），平面著色保留削面感；正面仍然係第 5 組面，貼圖照用 */
    const gm = new THREE.BoxGeometry(1, 1, 1, 4, 4, 4), P = gm.attributes.position, v = new THREE.Vector3(), q = new THREE.Vector3(), R = 0.24, I = 0.5 - R;
    for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); q.set(clamp(v.x, -I, I), clamp(v.y, -I, I), clamp(v.z, -I, I)); const d = v.clone().sub(q); if (d.lengthSq() > 1e-9) { d.setLength(R); v.copy(q).add(d); } if (v.y < 0) { v.x *= 1 - 0.1 * (-v.y * 2); } P.setXYZ(i, v.x, v.y, v.z); }
    gm.computeVertexNormals(); return GEO[k] = gm; }
  if (k === 'skirt') return GEO[k] = new THREE.CylinderGeometry(0.62, 1.15, 1, 12);   /* v1.7.9 百褶裙：12 邊 A 字，平面著色似摺 */
}
function poly(par, geo, col, x, y, z, sx, sy, sz, rx, ry, rz) { const m = new THREE.Mesh(geo, typeof col === 'object' ? col : mat(col)); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.rotation.set(rx || 0, ry || 0, rz || 0); par.add(m); return m; }
const FACE = {};
/* v1.7.9 人物重做：參考用戶畀嘅低多邊形 Q 版角色（大頭約佔全身四成、削面頭髮、大眼有反光、粗框眼鏡、
   大蝴蝶結、恤衫領同煲呔、皮帶扣、百褶裙中間一條色帶、間條襪、厚底鞋）。全部用基本幾何體砌，唔用外部模型。 */
function faceTex(eye, glasses, skin, male) {
  const k = 'v2' + eye + (glasses ? 'g' : '') + skin + (male ? 'm' : ''); if (FACE[k]) return FACE[k];
  return FACE[k] = canvasTex(256, 256, (g) => {
    g.fillStyle = skin; g.fillRect(0, 0, 256, 256);
    [[58, 196], [198, 196]].forEach(p => { const gr = g.createRadialGradient(p[0], p[1], 2, p[0], p[1], 26); gr.addColorStop(0, male ? 'rgba(220,130,120,.18)' : 'rgba(236,120,130,.55)'); gr.addColorStop(1, 'rgba(236,120,130,0)'); g.fillStyle = gr; g.fillRect(p[0] - 30, p[1] - 30, 60, 60); });
    const rr = (x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
    [[84, 160, -1], [172, 160, 1]].forEach(p => {
      const x = p[0], y = p[1];
      if (male) {   /* 男仔：眼細啲、冇睫毛尾、粗眉 */
        g.fillStyle = '#ffffff'; rr(x - 19, y - 18, 38, 40, 13); g.fill(); g.fillStyle = eye; rr(x - 14, y - 16, 28, 36, 11); g.fill(); g.fillStyle = 'rgba(20,10,14,.85)'; g.beginPath(); g.ellipse(x, y + 2, 7, 10, 0, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.ellipse(x - 5, y - 6, 5, 6, -0.3, 0, 7); g.fill();
        g.strokeStyle = '#1a1215'; g.lineCap = 'round'; g.lineWidth = 6; g.beginPath(); g.moveTo(x - 22, y - 16); g.lineTo(x + 22, y - 18); g.stroke(); g.lineWidth = 9; g.beginPath(); g.moveTo(x - 22, y - 42); g.lineTo(x + 22, y - 44 + p[2] * 2); g.stroke(); return; }
      g.fillStyle = '#ffffff'; rr(x - 22, y - 30, 44, 58, 16); g.fill();
      const ig = g.createLinearGradient(0, y - 30, 0, y + 28); ig.addColorStop(0, '#1d1418'); ig.addColorStop(0.45, eye); ig.addColorStop(1, '#f3c6cc'); g.fillStyle = ig; rr(x - 18, y - 28, 36, 56, 14); g.fill();
      g.fillStyle = 'rgba(20,10,14,.85)'; g.beginPath(); g.ellipse(x, y - 4, 8, 13, 0, 0, 7); g.fill();
      g.fillStyle = '#fff'; g.beginPath(); g.ellipse(x - 7, y - 14, 7, 9, -0.3, 0, 7); g.fill(); g.beginPath(); g.arc(x + 8, y + 14, 3.5, 0, 7); g.fill();
      g.strokeStyle = '#1a1215'; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - 26, y - 24); g.quadraticCurveTo(x, y - 40, x + 26, y - 26); g.stroke();
      g.lineWidth = 5; g.beginPath(); g.moveTo(x + p[2] * 24, y - 26); g.lineTo(x + p[2] * 34, y - 34); g.stroke();
    });
    g.strokeStyle = '#a5585a'; g.lineWidth = 3; g.beginPath(); g.moveTo(121, 214); g.quadraticCurveTo(128, 218, 135, 214); g.stroke();
    if (glasses) { g.strokeStyle = '#111013'; g.lineWidth = 9; rr(50, 122, 68, 66, 8); g.stroke(); rr(138, 122, 68, 66, 8); g.stroke(); g.lineWidth = 7; g.beginPath(); g.moveTo(118, 146); g.lineTo(138, 146); g.moveTo(50, 140); g.lineTo(0, 134); g.moveTo(206, 140); g.lineTo(256, 134); g.stroke(); }
  });
}
let FIGN = 0; const HEADM = {};
/* 一撮頭髮：方塊髮束加尖尾，似參考圖嘅削面劉海 */
function strand(par, col, x, y, z, w, len, rz) { const s = new THREE.Group(); s.position.set(x, y, z); s.rotation.set(0.12, 0, rz); par.add(s); box(s, w, len * 0.7, 0.08, col, 0, -len * 0.7, 0); poly(s, GEOs('cone4'), col, 0, -len * 0.85, 0, w * 0.72, len * 0.3, 0.06, Math.PI, Math.PI / 4, 0); return s; }
function shard(par, col, x, y, z, w, len, d, rz, rx) { return poly(par, GEOs('cone4'), col, x, y, z, w, len, d, Math.PI + (rx || 0), Math.PI / 4, rz || 0); }
/* o：{ hair, hair2（髮內層色）, style: short|long|bun|pony|bald|spiky, eye, glasses, ribbon, skirt, stripe, belt, tie, legs, socks, sockStripe, shoe, skin, earring } */
function makeFig(shirt, apron, o) {
  const r = RNG(1013 + (FIGN++) * 7919); o = o || {};
  const g = new THREE.Group(), skin = o.skin || pick2(r, ['#f6d6bd', '#f2cba6', '#e8bb92', '#f9dfca']);
  const hair = o.hair || pick2(r, HAIRS), style = o.style || pick2(r, ['short', 'short', 'long', 'bun', 'pony', 'spiky']);
  const skirt = o.skirt !== undefined ? o.skirt : (style === 'long' || style === 'pony' || style === 'bun') && r() < 0.55 ? pick2(r, ['#2f2a30', '#6b5a86', '#b65e4e', '#4f6585']) : null;
  const legs = o.legs || (skirt ? skin : pick2(r, ['#344156', '#4a3c34', '#55596a', '#2b313b', '#7e6a52']));
  const socks = o.socks || (skirt ? '#f3efe8' : null), shoe = o.shoe || pick2(r, ['#211c20', '#3a2a24', '#f1ede6', '#2b3240']);
  const f = { g: g, ph: 0, face: 0, tface: 0 };
  /* 腳：厚底鞋、間條襪 */
  f.lleg = legPivot(g, -0.095, legs, socks, o.sockStripe, shoe); f.rleg = legPivot(g, 0.095, legs, socks, o.sockStripe, shoe);
  /* 身：恤衫、領、煲呔 */
  box(g, 0.4, 0.33, 0.25, shirt, 0, 0.4, 0);
  const col = shirt === '#f2ede6' || shirt === '#f1e6d6' || shirt === '#d7d9dc' ? '#ffffff' : '#f4efe6';
  [-1, 1].forEach(sd => { const c = box(g, 0.11, 0.05, 0.02, col, sd * 0.055, 0.68, 0.13); c.rotation.z = sd * -0.55; });   /* 恤衫領：兩塊平領向下斜 */
  if (o.tie) { box(g, 0.05, 0.05, 0.03, o.tie, 0, 0.66, 0.135); [-1, 1].forEach(sd => poly(g, GEOs('cone4'), o.tie, sd * 0.055, 0.665, 0.135, 0.05, 0.09, 0.02, 0, Math.PI / 4, sd * Math.PI / 2)); [-1, 1].forEach(sd => box(g, 0.025, 0.1, 0.015, o.tie, sd * 0.02, 0.56, 0.135).rotation.z = sd * 0.25); }
  if (skirt) {
    poly(g, GEOs('skirt'), skirt, 0, 0.34, 0, 0.27, 0.28, 0.23);
    if (o.stripe) box(g, 0.08, 0.27, 0.02, o.stripe, 0, 0.21, 0.27).rotation.x = -0.36;
  }
  if (o.belt || skirt) { const bc = o.belt || '#2a2428'; box(g, 0.42, 0.05, 0.27, bc, 0, 0.47, 0); box(g, 0.07, 0.05, 0.015, '#e9e9ec', 0, 0.47, 0.14); if (o.belt) { const ring = poly(g, GEOs('tor'), '#e9e9ec', 0.06, 0.38, 0.14, 0.03, 0.03, 0.03); box(g, 0.012, 0.06, 0.01, '#e9e9ec', 0.06, 0.41, 0.14); } }
  if (apron) { box(g, 0.36, 0.42, 0.02, apron, 0, 0.18, 0.14); box(g, 0.14, 0.07, 0.005, '#f1e6d6', 0.08, 0.36, 0.152); box(g, 0.02, 0.2, 0.01, apron, -0.12, 0.6, 0.135); box(g, 0.02, 0.2, 0.01, apron, 0.12, 0.6, 0.135); }
  f.larm = armPivot(g, -0.255, shirt, skin, o.tie ? '#1c181b' : null); f.rarm = armPivot(g, 0.255, shirt, skin, o.tie ? '#1c181b' : null);
  /* 頭：大頭、正面貼圖 */
  box(g, 0.1, 0.05, 0.1, skin, 0, 0.72, 0);
  const fm = new THREE.MeshLambertMaterial({ map: faceTex(o.eye || pick2(r, ['#6a3e2c', '#3a2a22', '#4a5a7a', '#5a4a3a']), o.glasses, skin, o.male), flatShading: true }), sm = HEADM[skin] || (HEADM[skin] = new THREE.MeshLambertMaterial({ color: skin, flatShading: true }));
  const head = new THREE.Mesh(GEOs('rhead'), [sm, sm, sm, sm, fm, sm]); head.scale.set(0.66, 0.6, 0.56); head.position.set(0, 1.04, 0); g.add(head);
  [-1, 1].forEach(sd => box(g, 0.05, 0.1, 0.08, skin, sd * 0.33, 0.92, -0.02));
  if (o.earring) [-1, 1].forEach(sd => { poly(g, GEOs('tor'), o.earring, sd * 0.35, 0.82, 0, 0.032, 0.032, 0.032, 0, Math.PI / 2, 0); box(g, 0.01, 0.04, 0.01, o.earring, sd * 0.35, 0.85, 0); });
  /* 頭髮：削面髮頂、一撮撮劉海、兩邊長鬢、後面髮量 */
  const h2 = o.hair2 || hair;
  if (style !== 'bald') {
    poly(g, GEOs('dod'), hair, 0, 1.31, -0.03, 0.44, 0.3, 0.41, 0, r() * 0.5, 0);
    [[-0.24, 1.27, 0.08], [0.24, 1.27, 0.08], [0, 1.36, -0.16], [-0.22, 1.2, -0.2], [0.22, 1.2, -0.2], [-0.33, 1.12, 0.02], [0.33, 1.12, 0.02]].forEach((q, i) => poly(g, GEOs('ico'), hair, q[0], q[1], q[2], 0.18, 0.16, 0.18, r(), r(), r()));
    box(g, 0.66, 0.1, 0.08, hair, 0, 1.22, 0.255);   /* 劉海根，唔露頭皮 */
    [[-0.26, 0.24, 0.22, 0.13], [-0.14, 0.2, 0.1, 0.14], [-0.01, 0.25, -0.04, 0.15], [0.13, 0.19, -0.12, 0.14], [0.26, 0.23, -0.24, 0.13]].forEach(q => strand(g, hair, q[0], 1.27, 0.285, q[3], q[1], q[2]));
    const long = style === 'long', sideL = long ? 0.62 : style === 'spiky' || o.male ? 0.2 : 0.36;
    [-1, 1].forEach(sd => { shard(g, hair, sd * 0.31, 1.12 - sideL / 2 + 0.06, 0.16, 0.08, sideL, 0.07, sd * 0.06); shard(g, h2, sd * 0.32, 1.1 - sideL / 2, 0.0, 0.07, sideL * 0.9, 0.12, sd * 0.04); box(g, 0.08, 0.36, 0.32, hair, sd * 0.31, 0.98, -0.06); });
    box(g, 0.62, long ? 0.78 : 0.4, 0.16, hair, 0, long ? 0.46 : 0.86, -0.25);
    if (long) { [-1, 1].forEach(sd => { shard(g, hair, sd * 0.2, 0.42, -0.3, 0.14, 0.32, 0.08, sd * 0.1); if (o.hair2) box(g, 0.08, 0.6, 0.06, o.hair2, sd * 0.22, 0.4, -0.2); }); }
    if (style === 'bun') poly(g, GEOs('ico'), hair, 0, 1.45, -0.14, 0.15, 0.14, 0.15);
    if (style === 'pony') { poly(g, GEOs('ico'), hair, 0, 1.14, -0.33, 0.12, 0.12, 0.11); shard(g, hair, 0, 0.88, -0.38, 0.12, 0.44, 0.1, 0, 0.15); }
    if (style === 'spiky') [-0.18, 0, 0.18].forEach((x, i) => poly(g, GEOs('cone4'), hair, x, 1.46, -0.04 - i * 0.03, 0.08, 0.2, 0.08, -0.2, Math.PI / 4, -x * 1.5));
  } else { box(g, 0.66, 0.16, 0.46, '#9a9696', 0, 0.98, -0.06); poly(g, GEOs('dod'), skin, 0, 1.3, -0.02, 0.33, 0.12, 0.29); }
  if (o.ribbon) {   /* 大蝴蝶結（左上）同髮夾 */
    const bw = new THREE.Group(); bw.position.set(-0.08, 1.48, -0.04); bw.rotation.z = 0.12; g.add(bw);
    box(bw, 0.1, 0.1, 0.1, o.ribbon, 0, -0.05, 0);
    [-1, 1].forEach(sd => { poly(bw, GEOs('cone4'), o.ribbon, sd * 0.2, 0.03, 0, 0.2, 0.38, 0.11, 0, Math.PI / 4, sd * (Math.PI / 2 - 0.22)); poly(bw, GEOs('cone4'), o.ribbon, sd * 0.1, -0.14, 0.03, 0.06, 0.2, 0.04, Math.PI, Math.PI / 4, sd * 0.4); });
    box(g, 0.13, 0.035, 0.02, o.ribbon, 0.12, 1.24, 0.3).rotation.z = -0.15;
  }
  return f;
}
function legPivot(g, x, col, socks, stripe, shoe) {
  const p = new THREE.Group(); p.position.set(x, 0.4, 0); g.add(p);
  box(p, 0.13, 0.29, 0.15, socks || col, 0, -0.29, 0);
  if (socks && col !== socks) box(p, 0.135, 0.08, 0.155, col, 0, -0.08, 0);
  if (stripe) [-0.2, -0.13].forEach(y => box(p, 0.137, 0.025, 0.157, stripe, 0, y, 0));
  box(p, 0.19, 0.1, 0.26, shoe || '#211c20', 0, -0.4, 0.03); box(p, 0.195, 0.022, 0.265, '#c8304e', 0, -0.39, 0.03); box(p, 0.17, 0.04, 0.12, shoe || '#211c20', 0, -0.31, 0.08);
  return p;
}
function armPivot(g, x, col, skin, cuff) {
  const p = new THREE.Group(); p.position.set(x, 0.7, 0); g.add(p);
  box(p, 0.12, 0.24, 0.14, col, 0, -0.24, 0);
  if (cuff) { box(p, 0.125, 0.04, 0.145, '#ffffff', 0, -0.25, 0); box(p, 0.02, 0.02, 0.01, cuff, 0, -0.23, 0.075); }
  box(p, 0.12, 0.1, 0.12, skin, 0, -0.35, 0); poly(p, GEOs('dod'), skin, 0, -0.3, 0, 0.065, 0.06, 0.065);
  return p;
}
/* 店主（v1.8.1 用戶要求改做普通男性）：短黑髮、深藍 Polo 恤、深色長褲、波鞋、維修圍裙。
   舊版參考角色造型仍然可以用 refGirlFig() 叫出嚟。 */
function ownerFig() { return makeFig('#3f5f7d', '#5a4636', { male: 1, hair: '#1f1b20', style: 'short', eye: '#4a3328', skirt: null, legs: '#2b313b', shoe: '#e8e4dc', skin: '#f2cba6' }); }
function refGirlFig() { return makeFig('#f2ede6', null, { hair: '#1f1b20', hair2: '#c8304e', style: 'long', eye: '#b02a3c', glasses: 1, ribbon: '#c8304e', skirt: '#222024', stripe: '#c8304e', belt: '#1c181b', tie: '#1c181b', legs: '#f6dcc8', socks: '#f3efe8', sockStripe: '#1c181b', shoe: '#1c181b', skin: '#f6dcc8', earring: '#e9e9ec' }); }
function figWalk(f, dist) { f.ph += dist * 5.2; const s = Math.sin(f.ph) * 0.6; f.lleg.rotation.x = s; f.rleg.rotation.x = -s; f.larm.rotation.x = -s * 0.8; f.rarm.rotation.x = s * 0.8; }
function figStand(f) { f.lleg.rotation.x *= 0.8; f.rleg.rotation.x *= 0.8; f.larm.rotation.x *= 0.8; f.rarm.rotation.x *= 0.8; }
function figFace(f, dx, dz, dt) { f.tface = Math.atan2(dx, dz); let d = f.tface - f.face; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; f.face += d * Math.min(1, dt * 8); f.g.rotation.y = f.face; }

/* ---------- v1.2 鄰舖門面：每類舖有自己嘅基本外觀同擺設 ----------
   本地座標：門口 z=0，舖內 z<0（深 3 米），行人路 z>0（擺出街嘅嘢只放 0 至 0.9，客人行 z≈1.4）。
   對面街嘅舖用同一個函數，個 group 轉 180 度。 */
const SFT = {};
function sfTex(k, w, h, draw) { return SFT[k] || (SFT[k] = canvasTex(w, h, draw)); }
function cyl(par, r, h, col, x, y, z) { return poly(par, GEOs('cyl8'), col, x, y + h / 2, z, r, h, r); }
function glassM() { return MAT.glass || (MAT.glass = new THREE.MeshLambertMaterial({ color: 0xd8eef2, transparent: true, opacity: 0.28, depthWrite: false })); }
function goodsTex(cols, seed) {
  return sfTex('gd' + cols.join('') + seed, 256, 256, (g) => {
    const r = RNG(seed + 5); g.fillStyle = '#e9dcc4'; g.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 64) { let x = 4; while (x < 250) { const bw = 10 + r() * 22, bh = 26 + r() * 30; g.fillStyle = pick2(r, cols); g.fillRect(x, y + 58 - bh, bw, bh); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(x + 2, y + 62 - bh, bw - 4, 4); x += bw + 2; } g.fillStyle = '#a8865e'; g.fillRect(0, y + 58, 256, 6); }
    g.fillStyle = '#a8865e'; g.fillRect(0, 0, 4, 256); g.fillRect(252, 0, 4, 256);
  });
}
/* 貨架：一個盒，正面係貨品貼圖（慳 mesh） */
function goods(g, x, z, w, h, cols, seed, d) { const gm = new THREE.MeshLambertMaterial({ map: goodsTex(cols, seed % 4) }), wd = mat('#a8865e'); const m = new THREE.Mesh(geoBox(), [wd, wd, wd, wd, gm, wd]); m.scale.set(w, h, d || 0.4); m.position.set(x, 0.12 + h / 2, z); g.add(m); return m; }
function texBox(g, w, h, d, side, front, x, y, z) { const s = mat(side), f = new THREE.MeshLambertMaterial({ map: front }); const m = new THREE.Mesh(geoBox(), [s, s, s, s, f, s]); m.scale.set(w, h, d); m.position.set(x, y + h / 2, z); g.add(m); return m; }
function plane(g, w, h, tex, x, y, z, basic) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), basic ? new THREE.MeshBasicMaterial({ map: tex }) : new THREE.MeshLambertMaterial({ map: tex })); m.position.set(x, y, z); g.add(m); return m; }
function txtTex(k, lines, bg, fg, w, h, size) { return sfTex(k, w || 256, h || 128, (c, W, H) => { c.fillStyle = bg; c.fillRect(0, 0, W, H); c.fillStyle = fg; c.font = 'bold ' + (size || 22) + 'px "Noto Sans HK","PingFang HK","Microsoft JhengHei",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; lines.forEach((t, i) => c.fillText(t, W / 2, H * (i + 0.5) / lines.length, W - 10)); }); }
function table(g, x, z, top) { box(g, 0.7, 0.05, 0.7, top || '#ece4d4', x, 0.8, z); box(g, 0.08, 0.68, 0.08, '#6b6b6b', x, 0.12, z); }
function stool(g, x, z, c) { cyl(g, 0.15, 0.45, c || '#c0392b', x, 0.12, z); }
const SHOPIN = { '茶餐廳': '#f3e2b8', '藥房': '#f6f6f0', '五金': '#d9cbb0', '找換店': '#efe6d0', '士多': '#f0e0c0', '髮型屋': '#f4e8f0', '文具': '#f2ead8', '涼茶': '#e8d2b0', '車仔麵': '#f3dfc0', '電器': '#eef0f2', '洗衣': '#eaf2f4', '雜貨': '#e6d6b4' };
const SHOPB = {
  '茶餐廳': (g, w) => {
    plane(g, Math.min(w - 1, 4), 0.5, sfTex('menu', 512, 64, (c, W, H) => { c.fillStyle = '#f3e2b8'; c.fillRect(0, 0, W, H); ['奶茶', '菠蘿油', '餐蛋麵', '凍檸茶', '西多士', '公仔麵', '常餐'].forEach((t, i) => { c.fillStyle = i % 2 ? '#f6d24a' : '#f7e9a8'; c.fillRect(6 + i * 72, 4, 66, 56); c.fillStyle = '#b8282a'; c.font = 'bold 18px "Noto Sans HK",sans-serif'; c.textAlign = 'center'; c.fillText(t, 39 + i * 72, 38); }); }), 0, 2.2, -2.88);
    table(g, -w / 4, -1.7); table(g, w / 4, -1.7); [-1, 1].forEach(s => { stool(g, -w / 4 + s * 0.5, -1.7); stool(g, w / 4 + s * 0.5, -1.7); });
    box(g, 1.2, 1.0, 0.5, '#b5713f', w / 2 - 1.0, 0.12, -2.6); cyl(g, 0.16, 0.42, '#c9ccd0', w / 2 - 1.2, 1.12, -2.6); cyl(g, 0.16, 0.42, '#c9ccd0', w / 2 - 0.8, 1.12, -2.6);
    box(g, 0.9, 0.5, 0.5, '#b5713f', -w / 2 + 0.8, 0.12, -0.45); box(g, 0.9, 0.45, 0.5, glassM(), -w / 2 + 0.8, 0.62, -0.45);
    for (let i = 0; i < 4; i++) poly(g, GEOs('dod'), '#e2a640', -w / 2 + 0.5 + i * 0.2, 0.72, -0.45, 0.08, 0.05, 0.08);
  },
  '藥房': (g, w, r) => {
    goods(g, 0, -2.75, w - 0.6, 2.2, ['#e74c3c', '#3498db', '#f1c40f', '#2ecc71', '#ffffff', '#e67e22', '#9b59b6'], 1);
    box(g, w - 1.2, 0.5, 0.5, '#f1e6d6', 0, 0.12, -0.6); box(g, w - 1.2, 0.45, 0.5, glassM(), 0, 0.62, -0.6);
    const cm = mat('#2fbf5a', { emissive: 0x2fbf5a, emissiveIntensity: 0.5 }); box(g, 0.1, 0.7, 0.7, '#ffffff', w / 2 - 0.3, 2.0, 0.4); box(g, 0.14, 0.16, 0.5, cm, w / 2 - 0.3, 2.27, 0.4); box(g, 0.14, 0.5, 0.16, cm, w / 2 - 0.3, 2.1, 0.4);
    box(g, 0.5, 0.4, 0.4, '#f2f2f2', -w / 2 + 0.6, 0.18, 0.4); box(g, 0.5, 0.4, 0.4, '#a7d3f2', -w / 2 + 0.6, 0.58, 0.4);
  },
  '五金': (g, w) => {
    goods(g, 0, -2.75, w - 0.6, 2.4, ['#7f8c8d', '#c0392b', '#f1c40f', '#2c3e50', '#bdc3c7', '#e67e22'], 2);
    box(g, 1.2, 0.9, 0.5, '#8a6a52', -w / 2 + 1.0, 0.12, -1.0);
    ['#c0392b', '#2e86c1', '#f1c40f'].forEach((c, i) => cyl(g, 0.17, 0.32, c, -w / 2 + 0.55 + i * 0.4, 0.18, 0.45));
    cyl(g, 0.15, 0.3, '#2e86c1', -w / 2 + 0.75, 0.5, 0.45);
    const lx = w / 2 - 0.55; [-0.2, 0.2].forEach(dx => box(g, 0.05, 2.0, 0.05, '#c9ccd0', lx + dx, 0.18, 0.35).rotation.x = -0.12); for (let k = 0; k < 5; k++) box(g, 0.42, 0.04, 0.05, '#c9ccd0', lx, 0.45 + k * 0.38, 0.32 - k * 0.045);
    const hs = new THREE.Mesh(GEOs('tor'), mat('#3f9b4f')); hs.scale.set(0.22, 0.22, 0.22); hs.rotation.x = Math.PI / 2; hs.position.set(0.3, 0.25, 0.5); g.add(hs);
  },
  '找換店': (g, w) => {
    box(g, w - 0.6, 0.9, 0.4, '#8a6a52', 0, 0.12, -0.4); box(g, w - 0.6, 1.8, 0.06, glassM(), 0, 1.02, -0.4);
    plane(g, Math.min(2.6, w - 1), 1.3, sfTex('rate', 256, 160, (c, W, H) => { c.fillStyle = '#111'; c.fillRect(0, 0, W, H); c.font = 'bold 15px monospace'; c.fillStyle = '#ffd24a'; c.fillText('貨幣    買入    賣出', 12, 18); [['USD', '7.76', '7.82'], ['RMB', '1.07', '1.09'], ['JPY', '0.050', '0.053'], ['EUR', '8.31', '8.52'], ['GBP', '9.70', '9.98'], ['TWD', '0.237', '0.249'], ['THB', '0.21', '0.23']].forEach((row, i) => { c.fillStyle = '#ff5b4a'; c.fillText(row[0], 12, 40 + i * 17); c.fillStyle = '#7dff8a'; c.fillText(row[1], 92, 40 + i * 17); c.fillText(row[2], 172, 40 + i * 17); }); }), 0, 1.85, -2.88, true);
    box(g, 0.8, 0.9, 0.5, '#5b463a', -w / 2 + 0.8, 0.12, -2.4);
  },
  '士多': (g, w) => {
    const ft = sfTex('fridge', 128, 256, (c, W, H) => { const r = RNG(4); c.fillStyle = '#dfe9ee'; c.fillRect(0, 0, W, H); for (let y = 0; y < 5; y++) { for (let x = 0; x < 6; x++) { c.fillStyle = pick2(r, ['#e74c3c', '#27ae60', '#f39c12', '#2980b9', '#ecf0f1', '#8e44ad']); c.fillRect(8 + x * 19, 10 + y * 48, 12, 38); } c.fillStyle = '#9aa7ad'; c.fillRect(0, 50 + y * 48, W, 3); } c.strokeStyle = '#7a868c'; c.lineWidth = 6; c.strokeRect(0, 0, W, H); });
    [-0.5, 0.5].forEach(dx => texBox(g, 0.9, 2.0, 0.6, '#f4f4f4', ft, dx, 0.12, -2.6));
    goods(g, -w / 2 + 0.6, -1.6, 0.5, 1.6, ['#e74c3c', '#f1c40f', '#3498db', '#e67e22'], 3, 1.6).rotation.y = Math.PI / 2;
    goods(g, w / 2 - 0.9, 0.35, 1.0, 1.2, ['#f1c40f', '#e74c3c', '#27ae60', '#e67e22', '#ffffff'], 0, 0.35);
    box(g, 0.7, 0.55, 0.45, '#2e7d4f', -w / 2 + 0.75, 0.18, 0.4); box(g, 0.66, 0.05, 0.4, '#f2efe6', -w / 2 + 0.75, 0.73, 0.4);
  },
  '髮型屋': (g, w) => {
    const pt = sfTex('pole', 64, 128, (c, W, H) => { c.fillStyle = '#fff'; c.fillRect(0, 0, W, H); for (let i = -4; i < 10; i++) { c.fillStyle = i % 2 ? '#d33' : '#2a5fb0'; c.beginPath(); c.moveTo(0, i * 24); c.lineTo(W, i * 24 + 40); c.lineTo(W, i * 24 + 52); c.lineTo(0, i * 24 + 12); c.fill(); } });
    const pm = new THREE.Mesh(GEOs('cyl8'), new THREE.MeshLambertMaterial({ map: pt })); pm.scale.set(0.1, 0.8, 0.1); pm.position.set(w / 2 - 0.125, 2.0, 0.22); g.add(pm); [1.66, 2.34].forEach(y => box(g, 0.04, 0.04, 0.14, '#9aa1a6', w / 2 - 0.125, y, 0.07)); W3.poles = (W3.poles || []).concat(pm);
    poly(g, GEOs('dod'), '#c9ccd0', w / 2 - 0.125, 2.43, 0.22, 0.11, 0.08, 0.11); poly(g, GEOs('dod'), '#c9ccd0', w / 2 - 0.125, 1.57, 0.22, 0.11, 0.08, 0.11);
    const n = Math.max(1, Math.min(3, Math.floor((w - 1) / 1.4)));
    for (let i = 0; i < n; i++) { const x = -((n - 1) * 1.3) / 2 + i * 1.3; box(g, 0.8, 1.0, 0.03, '#cfe3ea', x, 1.1, -2.92); box(g, 0.9, 0.08, 0.35, '#f1e6d6', x, 0.95, -2.75); box(g, 0.5, 0.45, 0.5, '#2a2428', x, 0.4, -1.9); box(g, 0.5, 0.6, 0.1, '#2a2428', x, 0.85, -1.62); cyl(g, 0.05, 0.28, '#c9ccd0', x, 0.12, -1.9); }
    box(g, 0.9, 1.0, 0.45, '#e5d0dc', -w / 2 + 0.7, 0.12, -0.6);
  },
  '文具': (g, w) => {
    goods(g, 0, -2.75, w - 0.6, 2.2, ['#e74c3c', '#3498db', '#f1c40f', '#2ecc71', '#e84393', '#ffffff', '#8e44ad'], 0);
    goods(g, -w / 2 + 0.6, -1.4, 0.5, 1.7, ['#3498db', '#f1c40f', '#e84393', '#ffffff'], 2, 1.6).rotation.y = Math.PI / 2;
    box(g, 1.0, 0.8, 0.45, '#b5713f', w / 2 - 0.9, 0.18, 0.4); for (let i = 0; i < 5; i++) box(g, 0.16, 0.02, 0.22, ['#e74c3c', '#3498db', '#f1c40f', '#2ecc71', '#e84393'][i], w / 2 - 1.28 + i * 0.19, 0.98, 0.4);
  },
  '涼茶': (g, w) => {
    box(g, w - 0.8, 1.0, 0.55, '#5b3a28', 0, 0.12, -0.4); box(g, w - 0.7, 0.05, 0.62, '#e8d2b0', 0, 1.12, -0.4);
    const n = Math.min(3, Math.floor((w - 1) / 0.7)); for (let i = 0; i < n; i++) { const x = -((n - 1) * 0.6) / 2 + i * 0.6; cyl(g, 0.21, 0.5, '#c9973f', x, 1.17, -0.5); poly(g, GEOs('dod'), '#c9973f', x, 1.68, -0.5, 0.18, 0.1, 0.18); box(g, 0.04, 0.04, 0.12, '#8a6a2a', x, 1.25, -0.27); }
    for (let i = 0; i < 4; i++) cyl(g, 0.07, 0.05, '#3a2a22', w / 2 - 0.9 + i * 0.17, 1.17, -0.25);
    plane(g, Math.min(w - 1, 2.4), 0.8, txtTex('ltc', ['廿四味  五花茶', '火麻仁  龜苓膏'], '#b8282a', '#ffe9a8', 256, 96, 24), 0, 2.0, -2.88);
  },
  '車仔麵': (g, w) => {
    box(g, Math.min(2.2, w - 1), 0.95, 0.65, '#c9ccd0', -w / 2 + 1.4, 0.12, -0.45);
    { const ft = sfTex('food', 256, 64, (c) => { const cs = ['#f2c94c', '#8b5a2b', '#e74c3c', '#27ae60', '#f5f5f5', '#d35400', '#a0522d', '#f2c94c']; for (let i = 0; i < 8; i++) { c.fillStyle = '#9aa1a6'; c.fillRect(i * 32, 0, 32, 64); c.fillStyle = cs[i]; c.fillRect(i * 32 + 3, 4, 26, 56); } }), sm = mat('#c9ccd0'); const m = new THREE.Mesh(geoBox(), [sm, sm, new THREE.MeshLambertMaterial({ map: ft }), sm, sm, sm]); m.scale.set(Math.min(2.1, w - 1.1), 0.04, 0.55); m.position.set(-w / 2 + 1.4, 1.09, -0.45); g.add(m); }
    table(g, w / 4, -1.9, '#f2efe6'); [-1, 1].forEach(s => stool(g, w / 4 + s * 0.5, -1.9, '#2e86c1'));
    plane(g, Math.min(w - 1, 3), 0.5, txtTex('cjm', ['油麵 · 魚蛋 · 豬皮 · 蘿蔔 · 咖喱', '任揀三餸 $38'], '#f6d24a', '#8a2a1a', 384, 96, 22), 0, 2.2, -2.88);
  },
  '電器': (g, w) => {
    const n = Math.max(1, Math.min(3, Math.floor((w - 0.8) / 1.25)));
    for (let i = 0; i < n; i++) { const x = -((n - 1) * 1.2) / 2 + i * 1.2; box(g, 1.05, 0.62, 0.06, '#151515', x, 1.6, -2.88); const sm = new THREE.MeshBasicMaterial({ color: [0x6fb7e8, 0x8fd18a, 0xf2b46a][i % 3] }); const s = new THREE.Mesh(new THREE.PlaneGeometry(0.97, 0.54), sm); s.position.set(x, 1.91, -2.81); g.add(s); }
    box(g, 0.65, 1.7, 0.6, '#f4f4f4', -w / 2 + 0.6, 0.12, -1.6); box(g, 0.6, 0.85, 0.6, '#f4f4f4', w / 2 - 0.6, 0.12, -1.6); box(g, 0.02, 1.2, 0.04, '#9aa1a6', -w / 2 + 0.88, 0.7, -1.29);
    [[0, 0], [0.55, 0], [0.25, 0.45]].forEach(p => box(g, 0.5, 0.45, 0.4, '#c9a06a', w / 2 - 1.3 + p[0], 0.18 + p[1], 0.4));
  },
  '洗衣': (g, w) => {
    const wt = sfTex('wash', 64, 64, (c) => { c.fillStyle = '#f4f4f4'; c.fillRect(0, 0, 64, 64); c.fillStyle = '#9aa1a6'; c.beginPath(); c.arc(32, 36, 22, 0, 7); c.fill(); c.fillStyle = '#6f8fa8'; c.beginPath(); c.arc(32, 36, 16, 0, 7); c.fill(); c.fillStyle = '#c9ccd0'; c.fillRect(6, 4, 52, 6); });
    const n = Math.max(2, Math.floor((w - 0.6) / 0.66)); for (let i = 0; i < n; i++) { const x = -((n - 1) * 0.65) / 2 + i * 0.65; texBox(g, 0.6, 0.8, 0.6, '#f4f4f4', wt, x, 0.12, -2.6); texBox(g, 0.6, 0.75, 0.6, '#f4f4f4', wt, x, 0.92, -2.6); }
    box(g, w - 1.2, 0.04, 0.04, '#9aa1a6', 0, 2.35, -1.3); for (let i = 0; i < 5; i++) box(g, 0.34, 0.55, 0.04, ['#e58fa0', '#5f86b0', '#f1e6d6', '#6f9c6a', '#d9a441'][i], -w / 2 + 1.0 + i * 0.45, 1.8, -1.3);
    box(g, 1.2, 1.0, 0.5, '#b5713f', 0, 0.12, -0.5);
  },
  '雜貨': (g, w) => {
    goods(g, 0, -2.75, w - 0.6, 2.2, ['#c0392b', '#f1c40f', '#27ae60', '#e67e22', '#ecf0f1', '#8e5a2b'], 3);
    for (let i = 0; i < 3; i++) { poly(g, GEOs('dod'), '#e8d8b0', -w / 2 + 0.45 + i * 0.5, 0.42, 0.45, 0.24, 0.26, 0.2); }
    [['#e74c3c', 0], ['#f39c12', 1], ['#7fae68', 2]].forEach(p => { const x = w / 2 - 1.5 + p[1] * 0.5; cyl(g, 0.22, 0.25, '#8a6a42', x, 0.18, 0.45); for (let k = 0; k < 4; k++) poly(g, GEOs('ico'), p[0], x - 0.08 + (k % 2) * 0.16, 0.48, 0.38 + (k >> 1) * 0.14, 0.08, 0.08, 0.08); });
    box(g, 1.0, 0.9, 0.5, '#8a6a52', -w / 2 + 0.9, 0.12, -1.4);
  }
};
function shopFace(nb, w, seed) {
  const g = new THREE.Group(), r = RNG(seed), name = nb[0], D = 3, inCol = SHOPIN[name] || '#efe2cc';
  const im = new THREE.MeshLambertMaterial({ color: inCol, emissive: new THREE.Color(inCol).multiplyScalar(0.5), emissiveIntensity: 0 }); W3.lamps.push(im);
  box(g, w, 0.18, D, '#c9b49a', 0, 0, -D / 2);
  box(g, w - 0.5, 3.0, 0.1, im, 0, 0.1, -D);
  [-1, 1].forEach(s => box(g, 0.1, 3.0, D, im, s * (w / 2 - 0.32), 0.1, -D / 2));
  box(g, w, 0.1, D, '#efe4d2', 0, 3.0, -D / 2);
  [-1, 1].forEach(s => box(g, 0.25, 2.97, 0.4, '#9a968e', s * (w / 2 - 0.125), 0, -0.2));
  box(g, w, 0.62, 0.42, '#b0aca4', 0, 2.98, -0.2);
  plane(g, Math.min(w - 0.8, 4.6), 0.54, signTex(name, nb[1], '#fff'), 0, 3.29, 0.045, true);
  (SHOPB[name] || (() => {}))(g, w, r);
  g.userData.shop = name;
  return g;
}

/* ---------- 店舖：冇屋頂冇前牆，望得到入面 ---------- */
const SHOPDIM = { solo: [4.2, 4], community: [7, 6], old: [10.5, 8], allai: [7, 6] };
/* v1.7 搬舖之後跟新舖位尺寸 */
/* v1.7.5 影相腳架環形燈：三支腳由地下斜上去中間個扣（約 0.9 米高），中間一支伸縮杆，頂有環形燈同手機夾，面向收機櫃枱 */
function ringLight(g, x, z, fx, fz) {
  const F = 0.12, hub = new THREE.Vector3(x, F + 0.9, z), up = new THREE.Vector3(0, 1, 0), legM = mat('#2e2a2c');
  const rod = (a, b, r) => { const m = new THREE.Mesh(GEOs('cyl8'), legM), L = a.distanceTo(b); m.scale.set(r, L, r); m.position.copy(a).add(b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(up, b.clone().sub(a).normalize()); g.add(m); return m; };
  for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.5, foot = new THREE.Vector3(x + Math.cos(a) * 0.26, F, z + Math.sin(a) * 0.26); rod(foot, hub, 0.018); box(g, 0.05, 0.02, 0.05, '#1c1a1b', foot.x, F, foot.z); }
  box(g, 0.07, 0.08, 0.07, '#1c1a1b', x, hub.y - 0.04, z);
  const top = new THREE.Vector3(x, F + 1.62, z); rod(new THREE.Vector3(x, F + 0.35, z), top, 0.014);
  const yaw = Math.atan2(fx - x, fz - z), head = new THREE.Group(); head.position.set(x, F + 1.72, z); head.rotation.y = yaw; g.add(head);
  const rl = new THREE.Mesh(GEOs('tor'), new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0xfff4e0, emissiveIntensity: 0.6 })); rl.scale.set(0.15, 0.15, 0.15); head.add(rl);
  const ph = new THREE.Mesh(geoBox(), mat('#15181c')); ph.scale.set(0.075, 0.14, 0.012); ph.position.set(0, 0, 0.02); head.add(ph);
  const cl = new THREE.Mesh(geoBox(), legM); cl.scale.set(0.02, 0.1, 0.02); cl.position.set(0, -0.12, 0); head.add(cl);
  return head;
}
/* v1.7.4 後巷：石屎地、坑渠、垃圾桶、水喉、冷氣機滴水 */
function alley(g, x, aw) {
  box(g, aw - 0.02, 0.06, 8.98, '#8f8b84', x, 0.017, -4.5); box(g, 0.25, 0.006, 8.9, '#5d5a55', x, 0.081, -4.5);
  for (let z = -1; z > -9; z -= 1.2) box(g, 0.22, 0.004, 0.03, '#3c3a37', x, 0.091, z);
  [[0.55, -6.2, '#3f6b4a'], [0.5, -7.4, '#5a5e64']].forEach(b => { box(g, 0.6, 0.9, 0.6, b[2], x + b[0] - 0.05, 0.05, b[1]); box(g, 0.64, 0.06, 0.64, '#2c2f33', x + b[0] - 0.05, 0.97, b[1]); });
  box(g, 0.5, 0.35, 0.4, '#b89a72', x - 0.7, 0.05, -5.4); box(g, 0.42, 0.3, 0.36, '#c9ad83', x - 0.68, 0.4, -5.4);
}
function shopDim() { return G && G.lay && typeof LOCS !== 'undefined' && LOCS[G.lay.loc] ? LOCS[G.lay.loc].dim : SHOPDIM[G.sc]; }
function buildShop() {
  if (W3.shop) W3.scene.remove(W3.shop);
  const g = new THREE.Group(); W3.shop = g; W3.scene.add(g);
  if (W3.nStreetLamps !== undefined) { W3.lamps.length = W3.nStreetLamps; W3.poles = W3.streetPoles.slice(); }
  W3.bldN = [];
  const dm = shopDim(), w = dm[0], d = dm[1], sc = SCEN[G.sc];
  /* v1.1 溫馨：木地板、杏色牆配木牆裙、木招牌 */
  box(g, w, 0.12, d, new THREE.MeshLambertMaterial({ map: floorTex(w, d) }), 0, 0, -d / 2);
  const wb = new THREE.MeshLambertMaterial({ map: wallTex(w, '#f3d3b8') }), wsd = new THREE.MeshLambertMaterial({ map: wallTex(d, '#efcaae') }), wc = mat('#e9c2a4');
  const bw0 = new THREE.Mesh(geoBox(), [wc, wc, wc, wc, wb, wc]); bw0.scale.set(w, 3.2, 0.15); bw0.position.set(0, 1.7, -d); g.add(bw0);
  { const sw = new THREE.Mesh(geoBox(), [wsd, wsd, wc, wc, wc, wc]); sw.scale.set(0.15, 3.2, d); sw.position.set(-w / 2, 1.7, -d / 2); g.add(sw); }
  W3.cutObjs = []; W3.cutLow = []; W3.cutSt = null;
  /* v1.7.4 右邊係後巷：右牆只留前面一段掛配件板，其餘切到腰高（似模擬人生剖面），由巷望得入舖 */
  { const Lf = Math.min(d - 0.5, (w > 5 ? 1.35 : 0.85) + 0.55), wsd2 = new THREE.MeshLambertMaterial({ map: wallTex(Lf, '#efcaae') });
    const sf2 = new THREE.Mesh(geoBox(), [wsd2, wsd2, wc, wc, wc, wc]); sf2.scale.set(0.15, 3.2, Lf); sf2.position.set(w / 2, 1.7, -Lf / 2); g.add(sf2); W3.cutObjs.push(sf2);
    /* v1.7.5 前面嗰段牆收起時換成腰高矮牆，同後面一樣 */
    W3.cutLow.push(box(g, 0.15, 0.95, Lf, wc, w / 2, 0.1, -Lf / 2), box(g, 0.24, 0.06, Lf, '#9a5a34', w / 2, 1.05, -Lf / 2));
    box(g, 0.15, 0.95, d - Lf, wc, w / 2, 0.1, -Lf - (d - Lf) / 2); box(g, 0.24, 0.06, d - Lf, '#9a5a34', w / 2, 1.05, -Lf - (d - Lf) / 2); }
  box(g, w, 0.12, 0.04, '#9a5a34', 0, 0.12, -d + 0.09); [-1, 1].forEach(sd => box(g, 0.04, 0.12, d, '#9a5a34', sd * (w / 2 - 0.09), 0.12, -d / 2));
  /* v1.7.6 左牆窗口拎走（用戶要求），改為掛 AI 牌同價目；冇窗光斑 */
  const wz = -d * 0.42, ww = 0; W3.winGlow = null; W3.sunPatch = null;
  /* v1.2 招牌燈箱（夜晚會着）、捲閘箱、直立招牌、門柱 */
  const st = repSignTex(sc.name), sm = new THREE.MeshLambertMaterial({ map: st, emissiveMap: st, emissive: 0xffffff, emissiveIntensity: 0 }); W3.lamps.push(sm);
  const beam = new THREE.Mesh(geoBox(), [mat('#b8384a'), mat('#b8384a'), mat('#b8384a'), mat('#b8384a'), sm, sm]); beam.scale.set(w + 0.3, 0.75, 0.25); beam.position.set(0, 3.58, 0); g.add(beam);
  W3.cutObjs.push(beam, box(g, w + 0.3, 0.05, 0.3, '#8a2a36', 0, 3.17, 0), box(g, w - 0.3, 0.24, 0.32, '#a89c8c', 0, 2.95, -0.1), box(g, w - 0.3, 0.04, 0.05, '#7a6e62', 0, 2.95, 0.085));
  [-1, 1].forEach(sd => box(g, 0.18, 3.22, 0.3, '#e9dccb', sd * (w / 2 - 0.05), 0.1, -0.1));
  { const vt = vSignTex(), vm = new THREE.MeshLambertMaterial({ map: vt, emissiveMap: vt, emissive: 0xffffff, emissiveIntensity: 0 }), rm = mat('#b8384a'); W3.lamps.push(vm); const vs = new THREE.Mesh(geoBox(), [vm, vm, rm, rm, rm, rm]); vs.scale.set(0.12, 1.5, 0.62); vs.position.set(w / 2 - 0.05, 2.25, 0.5); g.add(vs); W3.cutObjs.push(vs, box(g, 0.05, 0.05, 0.75, '#5b4a40', w / 2 - 0.05, 3.02, 0.42)); }
  /* 兩邊鄰舖同樓上 */
  const rr = RNG(31); let lx = -w / 2, rx = w / 2;
  /* v1.7.4 右手邊第一格改做後巷（原本藥房嗰棟拎走），一路排到街尾；遠嘅舖只用簡單門面 */
  { const aw = 2.4, ax = rx + aw / 2; rx += aw; alley(g, ax, aw); }
  for (let i = 0; lx > -104 || rx < 104; i++) {
    const nw = 5.5 + Math.floor(rr() * 3), left = (i % 2 === 0 && lx > -104) || rx >= 104, cx = left ? lx - nw / 2 : rx + nw / 2; if (left) lx -= nw; else rx += nw;
    const nb = NEIGH[(i + (i >= 1 ? 1 : 0)) % NEIGH.length], h = 3 * (4 + Math.floor(rr() * 7)), wall = pick2(rr, FACADE), band = BANDS[(i * 3) % BANDS.length];
    pick2(rr, [0, 1]);
    if (i < 12) { const sf = shopFace(nb, nw - 0.1, i * 13 + 3); sf.position.set(cx, 0, 0); g.add(sf); }
    else { const fm = new THREE.MeshLambertMaterial({ map: shopfrontTex(pick2(rr, ['#8a7f73', '#6f7a83', '#7d6b5d', '#5f6b62']), i) }), sm2 = mat('#b9b2a6'); const gf = new THREE.Mesh(geoBox(), [sm2, sm2, sm2, sm2, fm, sm2]); gf.scale.set(nw - 0.1, 3.6, 9); gf.position.set(cx, 1.8, -4.5); g.add(gf); }
    const up = new THREE.Mesh(geoBox(), bldMats(wall, band, i * 7 + 1, nw - 0.1, h, 9)); up.scale.set(nw - 0.1, h, 9); up.position.set(cx, 3.6 + h / 2, -4.5); g.add(up);
    bldReg(W3.bldN, up, roofBits(g, cx, 3.6 + h, -4.5, nw - 0.1, 9, RNG(i * 7 + 3)));
    if (Math.abs(cx) < w / 2 + 10) W3.bldN[W3.bldN.length - 1].near = true;
  }
  /* v1.7.4 自己樓上：舖頭本身都喺唐樓地舖，樓上用右下角「樓上」掣決定顯示、半透明定收起 */
  { const oh = 18, od = Math.max(9, d + 0.6), own = new THREE.Mesh(geoBox(), bldMats('#d8d0c2', '#b8384a', 4242, w + 0.3, oh, od)); own.scale.set(w + 0.3, oh, od); own.position.set(0, 3.98 + oh / 2, -od / 2); g.add(own);
    bldReg(W3.bldN, own, roofBits(g, 0, 3.98 + oh, -od / 2, w + 0.3, od, RNG(4243))); Object.assign(W3.bldN[W3.bldN.length - 1], { near: true, own: true }); }
  if (9 - d > 0.3) box(g, w + 0.3, 3.9, 9 - d - 0.1, '#c4bdb2', 0, 0.05, -d - 0.05 - (9 - d - 0.1) / 2);   /* v1.7.6 舖後面係同棟大廈嘅地下（後樓梯），只到二樓底；拎走咗之前 14 米高嘅灰牆 */
  /* 收機櫃枱 */
  W3.counter = { x: -w / 2 + 1.25, z: -1.3 };
  { const cx0 = W3.counter.x, cz0 = W3.counter.z; box(g, 1.9, 0.5, 0.6, '#b5713f', cx0, 0.12, cz0); box(g, 1.86, 0.02, 0.5, '#f6efe4', cx0, 0.64, cz0);
    const pc = ['#2a2428', '#f1e6d6', '#5f86b0', '#e58fa0', '#2a2428', '#c9ccd0', '#6f9c6a']; for (let i = 0; i < 7; i++) { box(g, 0.13, 0.02, 0.24, pc[i], cx0 - 0.78 + i * 0.26, 0.66, cz0 + 0.02); box(g, 0.1, 0.004, 0.2, i % 2 ? '#3a4a5a' : '#1c2430', cx0 - 0.78 + i * 0.26, 0.68, cz0 + 0.02); }
    for (let i = 0; i < 4; i++) box(g, 0.2, 0.1, 0.12, ['#ffffff', '#f6d24a', '#ffffff', '#d98a6a'][i], cx0 - 0.6 + i * 0.4, 0.66, cz0 - 0.18);
    box(g, 1.9, 0.5, 0.6, glassM(), cx0, 0.62, cz0); box(g, 2.0, 0.05, 0.7, glassM(), cx0, 1.12, cz0);
    [[0, 0.33, 2.0, 0.04], [0, -0.33, 2.0, 0.04]].forEach(e => box(g, e[2], 0.06, e[3], '#9a5a34', cx0 + e[0], 1.11, cz0 + e[1])); [-1, 1].forEach(sd => box(g, 0.05, 0.56, 0.6, '#9a5a34', cx0 + sd * 0.97, 0.62, cz0));
    box(g, 1.86, 0.015, 0.02, '#fff1d0', cx0, 1.08, cz0 + 0.28, { emissive: 0xffe0a0, emissiveIntensity: 0.6 }); }
  plant(g, W3.counter.x - 0.8, 1.18, W3.counter.z + 0.12, 0.35);
  { const pw = w > 5 ? 1.35 : 0.85, pg = plane(g, pw, 1.15, pegTex(), w / 2 - 0.115, 1.95, -0.32 - pw / 2); pg.rotation.y = -Math.PI / 2; W3.cutObjs.push(pg, box(g, 0.25, 0.04, pw, '#b5713f', w / 2 - 0.2, 1.3, -0.32 - pw / 2));
    for (let i = 0; i < 4; i++) W3.cutObjs.push(box(g, 0.18, 0.14, 0.12, ['#f1e6d6', '#5f86b0', '#ffffff', '#e58fa0'][i], w / 2 - 0.2, 1.34, -0.42 - i * (pw - 0.2) / 3)); }
  { const fw = Math.min(1.25, -(wz + ww / 2) - 0.45), pt = priceTex(), pm = new THREE.MeshLambertMaterial({ map: pt, emissiveMap: pt, emissive: 0xffffff, emissiveIntensity: 0 }); W3.lamps.push(pm); const pb = new THREE.Mesh(new THREE.PlaneGeometry(fw, 0.95), pm); pb.position.set(-w / 2 + 0.12, 2.05, -0.32 - fw / 2); pb.rotation.y = Math.PI / 2; g.add(pb); box(g, 0.02, 1.03, fw + 0.08, '#b8384a', -w / 2 + 0.08, 1.535, -0.32 - fw / 2); }
  { const ab = new THREE.Group(), at = txtTex('aboard', ['即日取機', '換屏 · 換電池', '手機 · 電腦'], '#2b2a2a', '#fff3dc', 128, 160, 20), am = new THREE.MeshLambertMaterial({ map: at }), fr = mat('#9a5a34');
    [-1, 1].forEach(sd => { const p2 = new THREE.Mesh(geoBox(), [fr, fr, fr, fr, am, am]); p2.scale.set(0.5, 0.75, 0.03); p2.position.set(0, 0.37, sd * 0.1); p2.rotation.x = -sd * 0.18; ab.add(p2); });
    ab.position.set(w / 2 - 0.9, 0.18, 0.75); ab.rotation.y = -0.4; g.add(ab); }
  box(g, 0.34, 0.26, 0.04, '#3a2f2c', W3.counter.x + 0.5, 1.2, W3.counter.z - 0.1);
  /* 工作枱：沿後牆，一人一張；工具級數越高枱面越多嘢 */
  const ws = workers(); W3.bench = {};
  const n = Math.max(1, ws.length), span = w - 1.2, bw = Math.min(1.6, span / n - 0.15);
  ws.forEach((wk, i) => {
    const bx = -span / 2 + (i + 0.5) * span / n, bz = -d + 0.55;
    box(g, bw, 0.06, 0.75, '#c98a55', bx, 0.88, bz); [-1, 1].forEach(sx2 => [-1, 1].forEach(sz2 => box(g, 0.07, 0.76, 0.07, '#9a5a34', bx + sx2 * (bw / 2 - 0.06), 0.12, bz + sz2 * 0.3))); box(g, bw - 0.14, 0.32, 0.6, '#b5713f', bx - 0.0, 0.5, bz - 0.04); box(g, bw - 0.2, 0.02, 0.5, '#6f9c86', bx, 0.94, bz);
    lampPend(g, bx, bz + 0.05);
    { const tb = plane(g, 0.62, 0.42, toolBoardTex(), bx - 0.15, 1.5, -d + 0.11); tb.userData.tools = 1; }
    box(g, 0.05, 0.5, 0.05, '#5b4a40', bx - bw / 2 + 0.12, 0.96, bz - 0.25); box(g, 0.3, 0.05, 0.12, '#f2e9b0', bx - bw / 2 + 0.25, 1.46, bz - 0.2, { emissive: 0xffe9a0, emissiveIntensity: 0.6 });
    if (eqOf(G.s).psu) box(g, 0.22, 0.14, 0.18, '#2a2f36', bx + bw / 2 - 0.2, 0.96, bz - 0.22);
    if (eqOf(G.s).thermal) box(g, 0.1, 0.16, 0.06, '#d35400', bx + bw / 2 - 0.45, 0.96, bz - 0.22);
    if (eqOf(G.s).station) { box(g, 0.2, 0.2, 0.2, '#34495e', bx + 0.1, 0.96, bz - 0.25); box(g, 0.04, 0.3, 0.04, '#bbb', bx + 0.25, 0.96, bz - 0.25); }
    if (eqOf(G.s).bga) box(g, 0.45, 0.4, 0.4, '#5d6d7e', bx - 0.15, 0.96, bz - 0.15);
    const dev = new THREE.Group(); dev.position.set(bx, 0.97, bz + 0.05); g.add(dev);
    const col = ['#5f86b0', '#6f9c6a', '#c46a52', '#8a6fae'][i % 4];
    const f = wk.id === 'owner' ? ownerFig() : makeFig(col, '#8a5a3c'); f.g.position.set(bx, 0.12, bz + 0.72); f.g.rotation.y = Math.PI; f.face = Math.PI; g.add(f.g);
    W3.bench[wk.id] = { x: bx, z: bz, dev: dev, fig: f, cur: -1 };
  });
  /* 前台 */
  W3.adminFigs = [];
  G.s.staff.filter(p => p.role === 'admin').slice(0, 3).forEach((p, i) => { const f = makeFig('#e58fa0', null, { style: 'pony' }); f.g.position.set(W3.counter.x - 0.15 + i * 0.55, 0.12, W3.counter.z - 0.75); g.add(f.g); W3.adminFigs.push(f); });
  /* v1.7 等候椅（左牆）同多出嚟嘅展示櫃（右邊門口） */
  if (G.lay) {
    const ns = Math.min(8, G.lay.seat * 2); for (let i = 0; i < ns; i++) { const cz = -2.35 - i * 0.5; if (cz < -d + 2.25) break;  /* v1.7.6 由前台身後開始排，唔再撞前台同零件櫃 */ box(g, 0.42, 0.06, 0.42, '#6f9c86', -w / 2 + 0.4, 0.5, cz); box(g, 0.42, 0.45, 0.06, '#6f9c86', -w / 2 + 0.2, 0.75, cz); [-1, 1].forEach(a => box(g, 0.04, 0.38, 0.04, '#5b4a40', -w / 2 + 0.4 + a * 0.16, 0.12, cz)); }
    const nc = Math.min(2, Math.max(0, G.lay.cab - 1)); W3.cabN = nc; for (let i = 0; i < nc; i++) { const cz = -1.05 - i * 0.6; box(g, 0.5, 0.55, 0.55, '#b5713f', w / 2 - 0.35, 0.12, cz); box(g, 0.5, 0.45, 0.55, glassM(), w / 2 - 0.35, 0.67, cz); for (let j = 0; j < 3; j++) box(g, 0.1, 0.03, 0.18, ['#2f3640', '#5f86b0', '#e58fa0'][j], w / 2 - 0.35, 0.7, cz - 0.15 + j * 0.15); }
  }
  /* 待取機架同零件櫃 */
  /* v1.7.6 待取機架：右牆切咗腰高，改做企地架（有四支柱），排喺展示櫃後面、師傅枱前面 */
  const sx = w / 2 - 0.3; W3.shelf = []; const shF = -0.75 - (G.lay ? W3.cabN || 0 : 0) * 0.6 - 0.15, shL = Math.max(1.2, Math.min(3.2, shF + d - 1.05)), shC = shF - shL / 2;
  [-1, 1].forEach(a => [-1, 1].forEach(b => box(g, 0.05, 1.95, 0.05, '#9a5a34', sx + a * 0.18, 0.12, shC + b * (shL / 2 - 0.03))));
  for (let k = 0; k < 3; k++) box(g, 0.4, 0.05, shL, '#b5713f', sx, 0.7 + k * 0.6, shC);
  for (let k = 0; k < 18; k++) { const m = box(g, 0.26, 0.1 + (k % 3) * 0.06, 0.2, ['#3a3236', '#d98a6a', '#f1e6d6'][k % 3], sx, 0.76 + (k % 3) * 0.6, shC - shL / 2 + shL / 12 + Math.floor(k / 3) * shL / 6); m.visible = false; W3.shelf.push(m); }
  box(g, 0.5, 1.9, 1.1, '#c98a55', -w / 2 + 0.4, 0.12, -d + 1.4); for (let k = 0; k < 4; k++) box(g, 0.02, 0.36, 0.95, '#e2b885', -w / 2 + 0.66, 0.3 + k * 0.44, -d + 1.4);
  /* 溫馨擺設：門口地氈、盆栽、掛鐘、海報、雀仔吊燈 */
  box(g, Math.min(2.2, w - 2.2), 0.015, 1.1, '#d9826a', 0.3, 0.12, -0.75); box(g, Math.min(2.0, w - 2.4), 0.017, 0.9, '#f0c9a0', 0.3, 0.12, -0.75); box(g, Math.min(1.8, w - 2.6), 0.019, 0.7, '#d9826a', 0.3, 0.12, -0.75);
  plant(g, w / 2 - 0.45, 0.12, -0.45, 1); if (w > 5) plant(g, -w / 2 + 0.45, 0.12, -d + 0.45, 0.85);
  { const ck = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.05, 12), [mat('#9a5a34'), new THREE.MeshLambertMaterial({ map: clockTex() }), mat('#9a5a34')]); ck.rotation.x = Math.PI / 2; ck.position.set(-w / 2 + 1.1, 2.55, -d + 0.1); g.add(ck); }
  /* v1.7.6 「維修價目」海報拎走（同價目燈箱重複） */
  /* v1.0 舖頭跟 AI 部署、口碑變：櫃枱平板、AI 查詢螢幕、標籤機、排單電視、QR 牌、獎牌；門口排隊 */
  const A = G.s.ai, cx = W3.counter.x, cz = W3.counter.z, glow = (c, i) => ({ emissive: c, emissiveIntensity: i });
  if (A.intake.lvl >= 1) { box(g, 0.32, 0.02, 0.22, '#15181c', cx - 0.45, 1.18, cz + 0.05); box(g, 0.28, 0.005, 0.18, '#7fc4ff', cx - 0.45, 1.2, cz + 0.05, glow(0x4aa8ff, 0.7)); }
  if (A.reply.lvl >= 2) { box(g, 0.5, 0.34, 0.04, '#111', cx + 0.1, 1.18, cz - 0.24); box(g, 0.44, 0.28, 0.01, '#bfe3ff', cx + 0.1, 1.21, cz - 0.215, glow(0x4aa8ff, 0.8)); const sg = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.32), new THREE.MeshBasicMaterial({ map: signTex('AI 查詢 24 小時', '#123a5c', '#bfe3ff') })); sg.position.set(-w / 2 + 0.09, 2.62, Math.max(-d + 1.0, -2.6)); sg.rotation.y = Math.PI / 2; g.add(sg); }  /* v1.7.6 搬去左牆，唔再俾掛鐘遮 */
  if (A.care.lvl >= 2) { box(g, 0.14, 0.2, 0.02, '#f4f4f0', cx + 0.75, 1.15, cz + 0.15); box(g, 0.09, 0.09, 0.005, '#222', cx + 0.75, 1.24, cz + 0.162); }
  if (A.parts.lvl >= 2) { box(g, 0.24, 0.16, 0.2, '#d9dde1', -w / 2 + 0.4, 2.02, -d + 1.4); box(g, 0.1, 0.02, 0.01, '#3ddc84', -w / 2 + 0.4, 2.12, -d + 1.29, glow(0x3ddc84, 1)); }
  if (A.sched.lvl >= 2) { box(g, 1.1, 0.62, 0.04, '#0d0f12', w / 2 - 1.4, 1.75, -d + 0.1); box(g, 1.02, 0.54, 0.01, '#9ad7b4', w / 2 - 1.4, 1.79, -d + 0.125, glow(0x3ddc84, 0.6)); }
  if (A.diag.lvl >= 2 && W3.bench.owner) { const b = W3.bench.owner; box(g, 0.34, 0.24, 0.03, '#111', b.x + 0.45, 0.97, b.z - 0.28); box(g, 0.3, 0.2, 0.01, '#ffd9a0', b.x + 0.45, 0.99, b.z - 0.26, glow(0xffa040, 0.6)); }
  /* v1.3 社交媒體：L1 起有影相腳架環形燈；L3 櫃枱前面有「睇維修短片」QR 牌 */
  if (A.social && A.social.lvl >= 1) ringLight(g, -w / 2 + 0.45, -0.62, W3.counter.x, W3.counter.z);
  if (A.social && A.social.lvl >= 3) { plane(g, 0.56, 0.34, txtTex('socqr', ['睇維修短片', '掃 QR 追蹤'], '#fff6e6', '#b8384a', 160, 96, 22), cx + 0.45, 0.4, cz + 0.335); box(g, 0.14, 0.14, 0.01, '#15181c', cx - 0.05, 0.33, cz + 0.33); box(g, 0.1, 0.1, 0.012, '#f4f4f0', cx - 0.05, 0.35, cz + 0.342); }
  /* v1.4 新生意擺設：二手機玻璃櫃、遙距支援螢幕同耳筒、配件轉架、企業客戶牌 */
  const LV = id => A[id] ? A[id].lvl : 0;
  if (LV('resale') >= 1) { const rx = w / 2 - 0.45, rz = -2.0 - (w > 5 ? 1.2 : 0.5); if (w > 5) { box(g, 0.5, 0.9, 0.7, '#b5713f', rx, 0.12, rz); box(g, 0.5, 0.45, 0.7, glassM(), rx, 1.02, rz); for (let i = 0; i < 3; i++) box(g, 0.02, 0.16, 0.08, ['#2a2428', '#f1e6d6', '#5f86b0'][i], rx - 0.05, 1.04, rz - 0.2 + i * 0.2).rotation.z = 0.25; const tg = plane(g, 0.42, 0.14, txtTex('used', ['二手機 · 有保養'], '#b8384a', '#fff', 160, 48, 20), rx - 0.26, 0.8, rz); tg.rotation.y = -Math.PI / 2; } }
  if (LV('remote') >= 1 && W3.bench.owner) { const b = W3.bench.owner; box(g, 0.42, 0.28, 0.03, '#111', b.x - 0.35, 0.97, b.z - 0.3); box(g, 0.38, 0.24, 0.01, '#9ad7ff', b.x - 0.35, 1.0, b.z - 0.28, glow(0x4aa8ff, 0.6)); const hs = new THREE.Mesh(GEOs('tor'), mat('#2a2428')); hs.scale.set(0.07, 0.07, 0.07); hs.position.set(b.x - 0.05, 0.98, b.z - 0.15); g.add(hs); }
  if (LV('retail') >= 1) { const rx = cx + 1.25, rz = cz + 0.1; if (rx < w / 2 - 0.6) { cyl(g, 0.03, 1.4, '#9aa1a6', rx, 0.12, rz); for (let k = 0; k < 3; k++) for (let j = 0; j < 4; j++) { const it = box(g, 0.1, 0.16, 0.02, ['#e58fa0', '#5f86b0', '#f1e6d6', '#6f9c6a'][(j + k) % 4], rx + Math.sin(j * 1.57) * 0.12, 0.6 + k * 0.28, rz + Math.cos(j * 1.57) * 0.12); it.rotation.y = j * 1.57; } } }
  if (LV('b2b') >= 1) { plane(g, 0.7, 0.3, txtTex('b2bs', ['企業 · 學校保養合約'], '#2a5fb0', '#fff', 224, 64, 20), 0.6, 2.62, -d + 0.11); }
  if (G.s.rep >= 75) { box(g, 0.5, 0.4, 0.04, '#c9a227', -w / 2 + 2.6, 1.9, -d + 0.1, { emissive: 0x403000, emissiveIntensity: 0.4 }); box(g, 0.36, 0.26, 0.01, '#f4e7b8', -w / 2 + 2.6, 1.97, -d + 0.125); }
  W3.qFigs = []; for (let i = 0; i < 5; i++) { const f = makeFig(['#3b6ea5', '#a5533b', '#4f8a5b', '#7a5aa0', '#c9a23f'][i]); f.g.position.set(cx + 0.35 + i * 0.6, 0.12, 0.35); f.g.rotation.y = -Math.PI / 2; f.face = -Math.PI / 2; f.g.visible = false; g.add(f.g); W3.qFigs.push(f); }
  W3.shopLight = new THREE.PointLight(0xfff2e0, 0.3, 18, 2); W3.shopLight.position.set(0, 3, -d / 2); g.add(W3.shopLight);
  /* v1.7.1 夜晚舖頭燈光灑出行人路 */
  W3.shopPools = []; lightPool(g, 0, 0.1, 1.0, w + 3, 3.6, 0xffe2b8, 0.38, W3.shopPools); lightPool(g, 0, 0.1, -d / 2, w * 0.9, d * 0.9, 0xfff0d8, 0.16, W3.shopPools); shadowize(g);
  W3.c.dist = 15 + w; W3.c.tz = -d / 2 + 1.2; W3.c.tx = 0; W3.c.yaw = 0.32; W3.c.pitch = 0.78;
  W3.key = shopKey();
}
/* v1.1 溫馨貼圖同擺設 */
const TEXC = {};
function floorTex(w, d) { const k = 'fl' + w + 'x' + d; if (TEXC[k]) return TEXC[k]; const r = RNG(41); const t = canvasTex(256, 256, (g) => { const cs = ['#c98a55', '#bd7d4a', '#d39662', '#b8743f', '#c48550']; for (let y = 0; y < 256; y += 32) { let x = -Math.floor(r() * 120); while (x < 256) { const L = 90 + r() * 110; g.fillStyle = pick2(r, cs); g.fillRect(x, y, L, 32); g.fillStyle = 'rgba(90,45,20,.14)'; for (let i = 0; i < 3; i++) g.fillRect(x + 6, y + 6 + i * 9 + r() * 4, L - 12, 1); g.fillStyle = '#8a5230'; g.fillRect(x, y, 2, 32); x += L; } g.fillStyle = '#8a5230'; g.fillRect(0, y + 30, 256, 2); } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(w / 2.2, d / 2.2); return TEXC[k] = t; }
function wallTex(len, col) { const k = 'wl' + len + col; if (TEXC[k]) return TEXC[k]; const t = canvasTex(128, 128, (g) => { g.fillStyle = col; g.fillRect(0, 0, 128, 128); g.fillStyle = 'rgba(255,255,255,.06)'; for (let i = 0; i < 128; i += 16) g.fillRect(i, 0, 8, 85); g.fillStyle = '#c98a55'; g.fillRect(0, 85, 128, 43); g.fillStyle = '#b5713f'; g.fillRect(0, 85, 128, 5); g.strokeStyle = '#a8643a'; g.lineWidth = 2; for (let i = 0; i < 128; i += 32) g.strokeRect(i + 5, 95, 22, 27); }); t.wrapS = THREE.RepeatWrapping; t.repeat.set(Math.max(1, Math.round(len / 1.3)), 1); return TEXC[k] = t; }
function winTex() { return TEXC.win || (TEXC.win = canvasTex(128, 96, (g) => { const r = RNG(8); g.fillStyle = '#f7e2a0'; g.fillRect(0, 0, 128, 96); for (let i = 0; i < 26; i++) { g.fillStyle = pick2(r, ['#e9c75a', '#d9b545', '#f0d677', '#c9a63f', '#b8c46a']); g.beginPath(); const x = r() * 128, y = 20 + r() * 76, s2 = 10 + r() * 16; g.moveTo(x, y - s2); g.lineTo(x + s2, y); g.lineTo(x + s2 * 0.4, y + s2); g.lineTo(x - s2 * 0.8, y + s2 * 0.5); g.closePath(); g.fill(); } g.fillStyle = '#a8643a'; g.fillRect(61, 0, 6, 96); g.fillRect(0, 45, 128, 6); })); }
function patchTex() { return TEXC.patch || (TEXC.patch = canvasTex(128, 128, (g) => { g.fillStyle = '#000'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#fff'; g.fillRect(8, 8, 52, 52); g.fillRect(68, 8, 52, 52); g.fillRect(8, 68, 52, 52); g.fillRect(68, 68, 52, 52); })); }
function clockTex() { return TEXC.clock || (TEXC.clock = canvasTex(64, 64, (g) => { g.fillStyle = '#fff6e6'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#5b4a40'; for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; g.fillRect(32 + Math.cos(a) * 24 - 1.5, 32 + Math.sin(a) * 24 - 1.5, 3, 3); } g.strokeStyle = '#3a2f2c'; g.lineWidth = 3; g.beginPath(); g.moveTo(32, 32); g.lineTo(32, 14); g.moveTo(32, 32); g.lineTo(44, 38); g.stroke(); })); }
function posterTex() { return TEXC.poster || (TEXC.poster = canvasTex(96, 128, (g) => { g.fillStyle = '#fff3dc'; g.fillRect(0, 0, 96, 128); g.fillStyle = '#d9826a'; g.fillRect(0, 0, 96, 30); g.fillStyle = '#fff'; g.font = 'bold 15px "Noto Sans HK",sans-serif'; g.textAlign = 'center'; g.fillText('維修價目', 48, 21); g.fillStyle = '#5b4a40'; g.font = '11px "Noto Sans HK",sans-serif'; ['換屏', '換電池', '入水', '清塵', '資料救援'].forEach((t, i) => { g.textAlign = 'left'; g.fillText(t, 10, 50 + i * 16); g.fillRect(60, 46 + i * 16, 26, 2); }); })); }
function repSignTex(sub) { return TEXC['rs' + sub] || (TEXC['rs' + sub] = canvasTex(512, 96, (c, W, H) => { c.fillStyle = '#fff6e6'; c.fillRect(0, 0, W, H); c.fillStyle = '#b8282a'; c.font = 'bold 46px "Noto Sans HK","PingFang HK",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('HOS 手機電腦維修', W / 2, 36, W - 20); c.fillStyle = '#2a5fb0'; c.font = 'bold 20px "Noto Sans HK",sans-serif'; c.fillText('換屏 · 換電池 · 主板維修 · 資料救援 · ' + sub, W / 2, 78, W - 20); })); }
function vSignTex() { return TEXC.vs || (TEXC.vs = canvasTex(64, 160, (c, W, H) => { c.fillStyle = '#fff6e6'; c.fillRect(0, 0, W, H); c.fillStyle = '#b8282a'; c.font = 'bold 30px "Noto Sans HK",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; ['手', '機', '維', '修'].forEach((t, i) => c.fillText(t, W / 2, 22 + i * 38)); })); }
function priceTex() { return TEXC.price || (TEXC.price = canvasTex(192, 160, (c, W, H) => { c.fillStyle = '#fff6e6'; c.fillRect(0, 0, W, H); c.fillStyle = '#b8282a'; c.fillRect(0, 0, W, 26); c.fillStyle = '#fff'; c.font = 'bold 17px "Noto Sans HK",sans-serif'; c.textAlign = 'center'; c.fillText('參考收費', W / 2, 19); c.font = '14px "Noto Sans HK",sans-serif'; [['手提換電池', '$680'], ['手提換鍵盤', '$650 起'], ['換屏', '$950 起'], ['主板維修', '$700 起'], ['資料救援', '$300 起'], ['檢查費', '$200']].forEach((r, i) => { c.fillStyle = '#3a2f2c'; c.textAlign = 'left'; c.fillText(r[0], 10, 46 + i * 19); c.textAlign = 'right'; c.fillStyle = '#b8282a'; c.fillText(r[1], W - 10, 46 + i * 19); }); })); }
function pegTex() { return TEXC.peg || (TEXC.peg = canvasTex(192, 160, (c, W, H) => { const r = RNG(21); c.fillStyle = '#e9d6b4'; c.fillRect(0, 0, W, H); c.fillStyle = '#c9b08a'; for (let x = 6; x < W; x += 12) for (let y = 6; y < H; y += 12) c.fillRect(x, y, 2, 2); c.fillStyle = '#b8282a'; c.fillRect(0, 0, W, 18); c.fillStyle = '#fff'; c.font = 'bold 13px "Noto Sans HK",sans-serif'; c.textAlign = 'center'; c.fillText('手機配件 · 保護貼 · 充電線', W / 2, 13); for (let row = 0; row < 3; row++) for (let i = 0; i < 6; i++) { const x = 8 + i * 30, y = 26 + row * 44; c.fillStyle = '#8a7a6a'; c.fillRect(x + 11, y, 2, 6); const k = (row * 6 + i) % 4; if (k === 0) { c.fillStyle = pick2(r, ['#e58fa0', '#5f86b0', '#2a2428', '#f1e6d6', '#6f9c6a']); c.fillRect(x + 3, y + 6, 18, 32); c.fillStyle = '#222'; c.fillRect(x + 5, y + 8, 6, 6); } else if (k === 1) { c.fillStyle = '#fff'; c.fillRect(x + 1, y + 6, 22, 30); c.fillStyle = '#2a5fb0'; c.fillRect(x + 1, y + 6, 22, 7); c.strokeStyle = '#999'; c.beginPath(); c.arc(x + 12, y + 26, 6, 0, 7); c.stroke(); } else if (k === 2) { c.fillStyle = 'rgba(210,235,245,.9)'; c.fillRect(x + 2, y + 6, 20, 32); c.fillStyle = '#b8282a'; c.fillRect(x + 2, y + 6, 20, 5); } else { c.fillStyle = '#f6efe4'; c.fillRect(x + 2, y + 6, 20, 26); c.fillStyle = '#333'; c.beginPath(); c.arc(x + 8, y + 22, 3, 0, 7); c.arc(x + 16, y + 22, 3, 0, 7); c.fill(); } } })); }
function toolBoardTex() { return TEXC.tb || (TEXC.tb = canvasTex(128, 96, (c, W, H) => { c.fillStyle = '#d9c3a0'; c.fillRect(0, 0, W, H); c.fillStyle = '#b89d78'; for (let x = 5; x < W; x += 10) for (let y = 5; y < H; y += 10) c.fillRect(x, y, 2, 2); const cs = ['#d33', '#2a5fb0', '#f1c40f', '#27ae60', '#e67e22', '#8e44ad']; for (let i = 0; i < 6; i++) { const x = 10 + i * 12; c.fillStyle = cs[i]; c.fillRect(x, 10, 7, 22); c.fillStyle = '#c9ccd0'; c.fillRect(x + 2, 32, 3, 22); } c.fillStyle = '#9aa1a6'; c.fillRect(86, 10, 3, 34); c.fillRect(92, 10, 3, 34); c.fillStyle = '#2a2428'; c.fillRect(102, 10, 16, 6); c.fillRect(104, 16, 4, 28); c.fillStyle = '#e67e22'; c.fillRect(10, 64, 30, 8); c.fillStyle = '#2a2428'; c.fillRect(50, 60, 26, 18); c.fillStyle = '#f1c40f'; c.fillRect(53, 63, 20, 8); c.fillStyle = '#5f86b0'; c.fillRect(86, 62, 30, 6); c.fillRect(86, 72, 30, 6); })); }
function plant(g, x, y, z, k) { poly(g, GEOs('pot'), '#c96f4a', x, y + 0.14 * k, z, 0.14 * k, 0.28 * k, 0.14 * k); box(g, 0.24 * k, 0.03, 0.24 * k, '#5b3a28', x, y + 0.27 * k, z); poly(g, GEOs('ico'), '#7fae68', x, y + 0.5 * k, z, 0.26 * k, 0.3 * k, 0.26 * k, 0.3, 0.5, 0); poly(g, GEOs('ico'), '#6a9c58', x + 0.1 * k, y + 0.72 * k, z - 0.04 * k, 0.17 * k, 0.2 * k, 0.17 * k, 0.1, 1.2, 0.3); poly(g, GEOs('ico'), '#93bf74', x - 0.12 * k, y + 0.62 * k, z + 0.06 * k, 0.13 * k, 0.16 * k, 0.13 * k); }
function lampPend(g, x, z) { box(g, 0.015, 1.25, 0.015, '#3a2f2c', x, 2.0, z); const sh = poly(g, GEOs('cone4'), '#e2b885', x, 1.92, z, 0.22, 0.2, 0.22, 0, Math.PI / 4, 0); const bm = new THREE.MeshLambertMaterial({ color: 0xfff1d0, emissive: 0xffc070, emissiveIntensity: 0.3 }); poly(g, GEOs('ico'), bm, x, 1.8, z, 0.06, 0.06, 0.06); W3.lamps.push(bm); }
function shopKey() { return G.sc + '|' + workers().map(w => w.id).join(',') + '|' + G.s.staff.filter(p => p.role === 'admin').length + '|' + Object.keys(eqOf(G.s)).join('') + '|' + DEPTS.map(d => G.s.ai[d.id].lvl).join('') + '|' + (G.s.rep >= 75 ? 1 : 0) + '|' + (G.lay ? G.lay.loc + G.lay.seat + G.lay.cab : ''); }
function devMesh(par, size) {
  while (par.children.length) par.remove(par.children[0]);
  if (size === 'phone') box(par, 0.2, 0.03, 0.36, '#1b2026', 0, 0, 0);
  else if (size === 'tablet') box(par, 0.42, 0.03, 0.56, '#2a3138', 0, 0, 0);
  else if (size === 'laptop') { box(par, 0.62, 0.04, 0.44, '#9aa3ab', 0, 0, 0); box(par, 0.62, 0.42, 0.03, '#2a3138', 0, 0.02, -0.22); }
  else if (size === 'pc') box(par, 0.34, 0.6, 0.6, '#22272d', 0, 0, -0.05);
  else if (size === 'drive') box(par, 0.22, 0.05, 0.3, '#444c55', 0, 0, 0);
}

/* ---------- 客人出入 ---------- */
function spawnCust(t, pickup) {
  if (t.noCust) return;
  if (!W3.ok || !W3.shop || W3.figs.length > 14) return;
  const f = makeFig(pick2(Math.random, ['#3b6ea5', '#a5533b', '#4f8a5b', '#7a5aa0', '#c9a23f', '#d7d9dc', '#b0476a']));
  const side = Math.random() < 0.5 ? -1 : 1, c = W3.counter;
  f.g.position.set(side * 24, 0.08, 1.4); f.path = [[c.x + 0.4, 1.4], [c.x + 0.4, -0.2], [c.x + 0.1, c.z + 0.75], 'wait', [c.x + 0.4, 1.4], [-side * 26, 1.4]]; f.wait = 2.2; f.v = 1.35;
  if (!pickup) { f.item = new THREE.Group(); f.item.position.set(0.3, 0.55, 0.2); f.item.scale.set(0.8, 0.8, 0.8); devMesh(f.item, SIZE[t.cat]); f.g.add(f.item); }
  f.pickup = pickup; f.size = SIZE[t.cat];
  W3.scene.add(f.g); W3.figs.push(f);
}

/* ---------- 每幀 ---------- */
function daylight(t) { const up = clamp((t - 330) / 90, 0, 1), dn = clamp((1140 - t) / 90, 0, 1); const v = Math.min(up, dn); return v * v * (3 - 2 * v); }
function update3D(dt, run) {
  if (!W3.ok) return;
  if (!W3.shop || W3.key !== shopKey()) buildShop();
  if (W3.qFigs) { const open = isOpenDay(G.day) && G.t >= OPEN && G.t < CLOSE, q = open ? Math.min(5, Math.ceil(G.tickets.filter(t => t.st === 'queue').length / 2)) : 0; W3.qFigs.forEach((f, i) => { f.g.visible = i < q; }); }
  const sp = run ? Math.min(4, Math.sqrt(G.speed)) : 0, f = daylight(G.t), night = 1 - f;
  /* 日夜 */
  const sky = new THREE.Color(0x101624).lerp(new THREE.Color(0xdfe6ec), f); W3.scene.background = sky; W3.scene.fog.color = sky;
  W3.sun.intensity = 0.12 + 0.66 * f; W3.sun.color.setHex(f > 0.3 ? 0xfffaf2 : 0x9fb4d8); W3.hemi.intensity = 0.16 + 0.36 * f; W3.shopLight.intensity = 0.3 + 0.9 * night; W3.fill.intensity = 0.05 + 0.25 * f; if (W3.sunPatch) W3.sunPatch.opacity = 0.25 * f; if (W3.winGlow) W3.winGlow.color.setHex(f > 0.5 ? 0xffe7a8 : 0x3a3550);
  W3.poles.forEach(p => p.rotation.y += dt * 1.5 * (run ? 1 : 0.3));
  if (G && G.show) W3.c.yaw += dt * 0.08;   /* v1.5 示範模式：鏡頭慢慢轉 */
  W3.lamps.forEach(m => m.emissiveIntensity = night > 0.5 ? (night - 0.5) * 2 : 0); (W3.plights || []).forEach(p => p.intensity = night > 0.5 ? (night - 0.5) * 1.6 : 0);
  { const nl = night > 0.45 ? Math.min(1, (night - 0.45) * 2.2) : 0; (W3.pools || []).concat(W3.shopPools || []).forEach(p => { p.m.opacity = p.op * nl; p.mesh.visible = nl > 0.01; }); }
  W3.shF = (W3.shF || 0) + 1; W3.sun.castShadow = f > 0.2; if (W3.shF % 3 === 0) W3.r.shadowMap.needsUpdate = true;
  /* 車同路人 */
  trafficStep(dt * sp, dt, sp);   /* v1.7.8 交通規則：燈號、停車線、跟車距離、讓行人、小巴站 */
  /* 客人 */
  for (let i = W3.figs.length - 1; i >= 0; i--) {
    const c = W3.figs[i], tgt = c.path[0];
    if (!tgt) { W3.scene.remove(c.g); W3.figs.splice(i, 1); continue; }
    if (tgt === 'wait') { figStand(c); figFace(c, 0, -1, dt); c.wait -= dt * (sp || 0); if (c.wait <= 0) { c.path.shift(); if (c.pickup) { c.item = new THREE.Group(); c.item.position.set(0.3, 0.55, 0.2); c.item.scale.set(0.8, 0.8, 0.8); devMesh(c.item, c.size); c.g.add(c.item); } else if (c.item) { c.g.remove(c.item); c.item = null; } } continue; }
    const dx = tgt[0] - c.g.position.x, dz = tgt[1] - c.g.position.z, L = Math.hypot(dx, dz), step = c.v * dt * sp;
    if (L < Math.max(0.05, step)) { c.g.position.x = tgt[0]; c.g.position.z = tgt[1]; c.path.shift(); }
    else if (step > 0) { c.g.position.x += dx / L * step; c.g.position.z += dz / L * step; figWalk(c, step); figFace(c, dx, dz, dt); }
    else figStand(c);
    c.g.position.y = c.g.position.z < 0 ? 0.12 : 0.08;
  }
  /* 師傅同枱面上部機 */
  const open = isOpenDay(G.day) && G.t >= OPEN - 20 && G.t < CLOSE + 20;
  for (const id in W3.bench) {
    const b = W3.bench[id], st = G.wst[id], cur = st && st.cur ? st.cur : 0;
    b.fig.g.visible = open;
    if (cur !== b.cur) { b.cur = cur; const t = cur ? G.tickets.find(x => x.id === cur) : null; if (t) devMesh(b.dev, SIZE[t.cat]); else while (b.dev.children.length) b.dev.remove(b.dev.children[0]); }
    if (cur && run) { b.fig.ph += dt * 6 * sp; b.fig.larm.rotation.x = -1.1 + Math.sin(b.fig.ph) * 0.15; b.fig.rarm.rotation.x = -1.1 + Math.cos(b.fig.ph * 1.3) * 0.15; } else if (!cur) { b.fig.larm.rotation.x *= 0.9; b.fig.rarm.rotation.x *= 0.9; }
  }
  W3.adminFigs.forEach(a => a.g.visible = open);
  const rdy = G.tickets.filter(t => t.st === 'ready').length; W3.shelf.forEach((m, i) => m.visible = i < rdy);
  /* 鏡頭 */
  camKeys(dt); clampCam(); const c = camSmooth(dt), cp = Math.cos(c.pitch);
  W3.cam.position.set(c.tx + c.dist * Math.sin(c.yaw) * cp, c.dist * Math.sin(c.pitch), c.tz + c.dist * Math.cos(c.yaw) * cp); W3.cam.lookAt(c.tx, 0.8, c.tz);
  bldFade();
  W3.r.render(W3.scene, W3.cam);
}

/* ---------- 鏡頭：左鍵拖移、右鍵旋轉、滾輪縮放、WASD／QE／RF ---------- */
const KEYS = {};
function bindCam(cv) {
  let drag = null;
  cv.addEventListener('contextmenu', e => e.preventDefault());
  cv.addEventListener('pointerdown', e => { if (MODE !== 'game' || (B && B.on)) return; drag = { x: e.clientX, y: e.clientY, b: e.button }; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', e => {
    if (!drag || MODE !== 'game' || (B && B.on)) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y, c = W3.c; drag.x = e.clientX; drag.y = e.clientY;
    if (drag.b === 2) { c.yaw -= dx * 0.006; c.pitch = clamp(c.pitch + dy * 0.005, 0.12, 1.45); clampCam(); }
    else { const k = c.dist * 0.0016; c.tx -= (dx * Math.cos(c.yaw) + dy * Math.sin(c.yaw)) * k; c.tz -= (-dx * Math.sin(c.yaw) + dy * Math.cos(c.yaw)) * k; clampCam(); }
  });
  cv.addEventListener('pointerup', () => { drag = null; });
  cv.addEventListener('pointercancel', () => { drag = null; });
  cv.addEventListener('wheel', e => { if (MODE !== 'game') return; e.preventDefault(); if (B && B.on) { benchWheel(e.deltaY, e); return; } W3.c.dist = W3.c.dist * (e.deltaY > 0 ? 1.12 : 0.89); clampCam(); }, { passive: false });
  window.addEventListener('keydown', e => { KEYS[e.key.toLowerCase()] = 1; }); window.addEventListener('keyup', e => { KEYS[e.key.toLowerCase()] = 0; });
}
/* v1.7.4 仿城市天際線：輸入只改「目標」W3.c，畫面用 W3.cv 慢慢追（有緩衝）；
   鏡頭範圍、最遠距離、俯角下限跟距離變，拉遠一定望落街，望唔到地圖外 */
const CAMLIM = { x: 34, z0: -7, z1: 12, d0: 5, d1: 36 };
function camPMin(d) { return Math.max(0.16 + clamp((d - CAMLIM.d0) / (CAMLIM.d1 - CAMLIM.d0), 0, 1) * 0.5, Math.asin(Math.min(1, 1.5 / d))); }
function clampCam() { const c = W3.c; c.dist = clamp(c.dist, CAMLIM.d0, CAMLIM.d1); c.tx = clamp(c.tx, -CAMLIM.x, CAMLIM.x); c.tz = clamp(c.tz, CAMLIM.z0, CAMLIM.z1); c.pitch = clamp(c.pitch, camPMin(c.dist), 1.45); }
function camSmooth(dt) {
  const g = W3.c; if (!W3.cv) W3.cv = Object.assign({}, g); const v = W3.cv, k = 1 - Math.exp(-Math.min(0.1, dt) * 9);
  let dy = g.yaw - v.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
  v.tx += (g.tx - v.tx) * k; v.tz += (g.tz - v.tz) * k; v.yaw += dy * k; v.pitch += (g.pitch - v.pitch) * k; v.dist += (g.dist - v.dist) * k;
  return v;
}
function camKeys(dt) {
  if (MODE !== 'game') return; const c = W3.c, v = c.dist * 0.7 * dt; let fx = 0, fz = 0;
  if (KEYS.w) fz -= 1; if (KEYS.s) fz += 1; if (KEYS.a) fx -= 1; if (KEYS.d) fx += 1;
  c.tx += (fx * Math.cos(c.yaw) + fz * Math.sin(c.yaw)) * v; c.tz += (-fx * Math.sin(c.yaw) + fz * Math.cos(c.yaw)) * v;
  if (KEYS.q) c.yaw += dt; if (KEYS.e) c.yaw -= dt; if (KEYS.r) c.dist *= 1 - dt; if (KEYS.f) c.dist *= 1 + dt; if (KEYS.t) c.pitch += dt * 0.8; if (KEYS.g) c.pitch -= dt * 0.8; clampCam();
}

/* ---------- v1.7.1 夜景光影、街燈、斑馬線 ---------- */
function poolTex() { return MAT.poolT || (MAT.poolT = canvasTex(128, 128, (c, w, h) => { const r = c.createRadialGradient(64, 64, 0, 64, 64, 64); [[0, 0.62], [0.15, 0.56], [0.3, 0.42], [0.45, 0.27], [0.6, 0.14], [0.75, 0.06], [0.9, 0.015], [1, 0]].forEach(q => r.addColorStop(q[0], 'rgba(255,255,255,' + q[1] + ')')); c.fillStyle = r; c.fillRect(0, 0, w, h); })); }
function beamTex() { return MAT.beamT || (MAT.beamT = canvasTex(256, 128, (c, w, h) => { c.filter = 'blur(10px)'; const L = c.createLinearGradient(0, 0, w, 0); L.addColorStop(0, 'rgba(255,255,255,0.55)'); L.addColorStop(0.35, 'rgba(255,255,255,0.32)'); L.addColorStop(0.75, 'rgba(255,255,255,0.08)'); L.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = L; c.beginPath(); c.moveTo(0, h * 0.38); c.lineTo(w, 0); c.lineTo(w, h); c.lineTo(0, h * 0.62); c.closePath(); c.fill(); c.filter = 'none'; c.globalCompositeOperation = 'destination-in'; const V = c.createLinearGradient(0, 0, 0, h); V.addColorStop(0, 'rgba(0,0,0,0)'); V.addColorStop(0.25, 'rgba(0,0,0,1)'); V.addColorStop(0.75, 'rgba(0,0,0,1)'); V.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = V; c.fillRect(0, 0, w, h); })); }
/* 地上一片光（加法混色，夜晚先見） */
function lightPool(g, x, y, z, sx, sz, col, op, list, tex) {
  const m = new THREE.MeshBasicMaterial({ map: tex || poolTex(), color: col, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
  const p = new THREE.Mesh(new THREE.PlaneGeometry(sx, sz), m); p.rotation.x = -Math.PI / 2; p.position.set(x, y, z); p.renderOrder = 2; p.visible = false; g.add(p);
  (list || (W3.pools = W3.pools || [])).push({ m: m, op: op, mesh: p }); return p;
}
/* 香港街燈：灰色燈柱、底座、彎臂伸出馬路、扁身燈頭（底面發光） */
function streetLamp(g, x, z, sd) {
  const col = '#6b6e72', dk = '#4a4e54';
  box(g, 0.36, 0.55, 0.36, dk, x, 0.08, z); box(g, 0.02, 0.32, 0.14, '#5b5f64', x + 0.19, 0.95, z);
  cyl(g, 0.09, 5.2, col, x, 0.6, z); cyl(g, 0.065, 0.7, col, x, 5.8, z);
  const arm = box(g, 0.07, 0.07, 1.9, col, x, 6.15, z + sd * 0.95); arm.rotation.x = sd * 0.08;
  const br = box(g, 0.05, 0.05, 0.9, col, x, 5.75, z + sd * 0.38); br.rotation.x = -sd * 0.62;
  box(g, 0.44, 0.13, 0.95, dk, x, 6.12, z + sd * 1.95);
  const lm = new THREE.MeshLambertMaterial({ color: 0xd8d4c8, emissive: 0xffe2b0, emissiveIntensity: 0 }); W3.lamps.push(lm); box(g, 0.34, 0.03, 0.8, lm, x, 6.085, z + sd * 1.95);
  if (Math.abs(x) < 30) { const pl = new THREE.PointLight(0xfff0d8, 0, 14, 2); pl.position.set(x, 5.9, z + sd * 1.95); g.add(pl); (W3.plights || (W3.plights = [])).push(pl); }
  W3.pools = W3.pools || []; lightPool(g, x, 0.1, z + sd * 1.9, 12, 10, 0xffd9a8, 0.72, W3.pools); lightPool(g, x, 0.11, z + sd * 1.9, 5.5, 5, 0xffe8c8, 0.22, W3.pools);
}
/* 車頭燈光束同車尾燈 */
function makeCar(kind, col) {
  const c = new THREE.Group(), mini = kind === 'mini', L = mini ? 5.4 : 4.3, W = mini ? 1.9 : 1.72, half = L / 2, body = kind === 'taxi' ? '#c0392b' : mini ? '#efe6cf' : col;
  const glass = mat('#2a3a4a', { emissive: 0x0a1420, emissiveIntensity: 0.2 }), dark = '#24262a', trim = '#d9d9d6';
  /* 車身：下半同保險槓 */
  box(c, L - 0.2, 0.5, W, body, 0, 0.32, 0); box(c, 0.18, 0.28, W - 0.04, dark, half - 0.09, 0.26, 0); box(c, 0.18, 0.28, W - 0.04, dark, -half + 0.09, 0.26, 0);
  box(c, L - 0.5, 0.06, W + 0.02, dark, 0, 0.24, 0);
  if (mini) {
    /* 小巴：高車廂、成排窗、綠色車頂、車頭擋風玻璃 */
    /* v1.7.8 車身前面 x = half - 0.3；擋風玻璃凸出車頭 3.5 厘米，唔同車身同一平面 */
    box(c, L - 0.4, 1.1, W - 0.06, body, -0.1, 0.82, 0); box(c, L - 0.75, 0.5, W - 0.02, glass, -0.075, 1.2, 0);
    for (let x = -half + 0.9; x < half - 0.6; x += 0.75) box(c, 0.08, 0.52, W, body, x, 1.19, 0);
    box(c, 0.04, 0.62, W - 0.3, glass, half - 0.285, 1.2, 0); box(c, 0.05, 0.05, W - 0.26, dark, half - 0.28, 1.83, 0); box(c, 0.05, 0.05, W - 0.26, dark, half - 0.28, 1.15, 0);
    box(c, 0.02, 0.4, 0.03, dark, half - 0.26, 1.35, 0.15); box(c, 0.02, 0.4, 0.03, dark, half - 0.26, 1.35, -0.25);
    box(c, L - 0.4, 0.14, W - 0.04, '#2e8b57', -0.1, 1.92, 0); box(c, 0.6, 0.22, 0.9, '#f4f1e8', half - 0.9, 2.06, 0);
  } else {
    /* 私家車／的士：斜少少嘅車廂，四邊玻璃，A、B、C 柱 */
    /* v1.7.8 車廂改為梯形（擋風玻璃同後窗斜），一件玻璃，柱同車頂唔同玻璃面重疊 */
    const cx = -0.25, cl = 2.1, ch = 0.55, y0 = 0.82, gw = W - 0.24, rc = kind === 'taxi' ? '#c9ccd0' : body;
    const P = [[-cl / 2, 0], [cl / 2 + 0.12, 0], [cl / 2 - 0.36, ch], [-cl / 2 + 0.26, ch]], sh = new THREE.Shape(); sh.moveTo(P[0][0], P[0][1]); P.slice(1).forEach(q => sh.lineTo(q[0], q[1])); sh.closePath();
    const gg = new THREE.ExtrudeGeometry(sh, { depth: gw, bevelEnabled: false }); gg.translate(0, 0, -gw / 2); const gm = new THREE.Mesh(gg, glass); gm.position.set(cx, y0, 0); c.add(gm);
    const tl = (P[2][0] + P[3][0]) / 2; box(c, P[2][0] - P[3][0] + 0.04, 0.06, W - 0.16, rc, cx + tl, y0 + ch, 0);
    box(c, 0.09, ch, W - 0.16, rc, cx + 0.02, y0, 0);   /* B 柱：兩邊凸出玻璃 4 厘米 */
    [[P[1], P[2]], [P[0], P[3]]].forEach(e => { const a = e[0], b = e[1], dx = b[0] - a[0], len = Math.hypot(dx, ch), ang = Math.atan2(ch, dx); [-1, 1].forEach(sd => { const m = new THREE.Mesh(geoBox(), mat(rc)); m.scale.set(len, 0.07, 0.05); m.rotation.z = ang; m.position.set(cx + (a[0] + b[0]) / 2, y0 + ch / 2, sd * (gw / 2 + 0.01)); c.add(m); }); });
    [-1, 1].forEach(sd => box(c, 0.12, 0.08, 0.14, dark, cx + cl / 2 - 0.05, 0.9, sd * (W / 2 + 0.05)));
    if (kind === 'taxi') { box(c, 0.5, 0.16, 0.2, '#f4f1e8', cx, y0 + ch + 0.07, 0); box(c, 0.52, 0.04, 0.22, '#c0392b', cx, y0 + ch + 0.23, 0); }
  }
  /* 輪：圓柱加輪轂 */
  const wr = mini ? 0.36 : 0.33, wx = half - (mini ? 0.95 : 0.8);
  [-1, 1].forEach(sx => [-1, 1].forEach(sz => { const t = new THREE.Mesh(GEOs('cyl8'), mat('#1e1e20')); t.scale.set(wr, 0.24, wr); t.rotation.x = Math.PI / 2; t.position.set(sx * wx, wr, sz * (W / 2 - 0.08)); c.add(t);
    const hb = new THREE.Mesh(GEOs('cyl8'), mat(trim)); hb.scale.set(wr * 0.55, 0.02, wr * 0.55); hb.rotation.x = Math.PI / 2; hb.position.set(sx * wx, wr, sz * (W / 2 + 0.05)); c.add(hb); }));
  /* 車頭燈、水箱罩、車牌（香港：前白後黃） */
  const hl = new THREE.MeshLambertMaterial({ color: 0xffffee, emissive: 0xffffcc, emissiveIntensity: 0 }); W3.lamps.push(hl);
  [-1, 1].forEach(sd => box(c, 0.06, 0.14, 0.32, hl, half + 0.01, 0.52, sd * (W / 2 - 0.26)));
  box(c, 0.05, 0.12, 0.6, '#3a3d42', half + 0.01, 0.5, 0); box(c, 0.04, 0.12, 0.42, '#f7f7f2', half + 0.03, 0.27, 0); box(c, 0.04, 0.12, 0.42, '#f2c230', -half - 0.03, 0.4, 0);
  carLights(c, half);
  return c;
}
function carLights(c, half) {
  half = half || 2;
  const tl = new THREE.MeshLambertMaterial({ color: 0x8a1c1c, emissive: 0xff2a1a, emissiveIntensity: 0 }); W3.lamps.push(tl); box(c, 0.06, 0.16, 0.3, tl, -half - 0.02, 0.5, 0.6); box(c, 0.06, 0.16, 0.3, tl, -half - 0.02, 0.5, -0.6);
  W3.pools = W3.pools || []; lightPool(c, half + 3.6, 0.06, 0, 7.2, 3.6, 0xffeccc, 0.55, W3.pools, beamTex());
}
/* =====================================================================
   v1.7.8 交通規則模擬（香港，靠左行）
   燈號周期（秒，跟遊戲速度）：車綠 14 → 車黃 3 → 全紅 1.5 → 行人綠 8 → 行人綠閃 3 → 全紅 1.5 → 車紅黃 1.5（香港綠燈前有紅加黃）
   車：最高 50 公里限速內（私家車、的士約 40 至 46 公里，小巴 36 公里）；紅燈同黃燈喺停車線前停（黃燈太近停唔切就過）；
   跟前車保持兩秒距離；行人仲喺斑馬線上，綠燈都要等；小巴喺站停 5 秒落客上客。
   行人：行到過路處有一半機會過馬路，喺石壆等綠色公仔先行，綠燈閃唔再開始過。
   ===================================================================== */
const SIG = { cyc: [['G', 'R', 14], ['A', 'R', 3], ['R', 'R', 1.5], ['R', 'G', 8], ['R', 'F', 3], ['R', 'R', 1.5], ['RA', 'R', 1.5]], x0: -13.3, x1: -8.3, stopE: -14.7, stopW: -6.9, busX: 14 };
function sigState() { const T = SIG.cyc.reduce((a, c) => a + c[2], 0); let t = (W3.sigT || 0) % T; for (const c of SIG.cyc) { if (t < c[2]) return { car: c[0], ped: c[1], left: c[2] - t }; t -= c[2]; } return { car: 'G', ped: 'R', left: 1 }; }
function pedSignTex(green) { return canvasTex(48, 48, (c, w, h) => { c.fillStyle = '#111'; c.fillRect(0, 0, w, h); c.fillStyle = green ? '#3fe07a' : '#ff3b2f'; c.beginPath(); c.arc(24, 9, 5, 0, 7); c.fill(); if (green) { c.fillRect(20, 15, 8, 14); c.save(); c.translate(24, 29); c.rotate(0.45); c.fillRect(-3, 0, 6, 14); c.restore(); c.save(); c.translate(24, 29); c.rotate(-0.45); c.fillRect(-3, 0, 6, 14); c.restore(); c.save(); c.translate(24, 17); c.rotate(0.7); c.fillRect(-2, 0, 4, 11); c.restore(); } else { c.fillRect(19, 15, 10, 16); c.fillRect(19, 31, 4, 14); c.fillRect(25, 31, 4, 14); c.fillRect(15, 16, 3, 12); c.fillRect(30, 16, 3, 12); } }); }
function buildSignals(g) {
  W3.sig = { car: [], ped: [] };
  const lamp = (col) => new THREE.MeshLambertMaterial({ color: col, emissive: new THREE.Color(col), emissiveIntensity: 0 });
  /* [x, z, 車燈朝向（車行方向嘅反方向）, 行人燈朝向] */
  [[-15.3, 2.7, Math.PI / 2 * -1, 0], [-5.7, 11.3, Math.PI / 2, Math.PI], [-15.3, 11.3, Math.PI / 2, Math.PI], [-5.7, 2.7, -Math.PI / 2, 0]].forEach(p => {
    const pole = new THREE.Group(); pole.position.set(p[0], 0.18, p[1]); g.add(pole); box(pole, 0.12, 3.0, 0.12, '#3a3d42', 0, 0, 0);
    const ch = new THREE.Group(); ch.position.set(0, 2.3, 0); ch.rotation.y = p[2]; pole.add(ch); box(ch, 0.32, 0.95, 0.24, '#1e2023', 0, 0, 0.12);
    const L = { R: lamp('#ff3b2f'), A: lamp('#ffb020'), G: lamp('#3fe07a') }; [['R', 0.74], ['A', 0.47], ['G', 0.2]].forEach(q => { box(ch, 0.2, 0.2, 0.03, L[q[0]], 0, q[1], 0.255); box(ch, 0.26, 0.04, 0.12, '#1e2023', 0, q[1] + 0.22, 0.3); });
    W3.sig.car.push(L);
    const ph = new THREE.Group(); ph.position.set(0, 1.85, 0); ph.rotation.y = p[3]; pole.add(ph); box(ph, 0.3, 0.62, 0.2, '#1e2023', 0, 0, 0.12);
    const pm = { R: new THREE.MeshLambertMaterial({ map: pedSignTex(0), emissiveMap: pedSignTex(0), emissive: 0xffffff, emissiveIntensity: 0, color: 0x555555 }), G: new THREE.MeshLambertMaterial({ map: pedSignTex(1), emissiveMap: pedSignTex(1), emissive: 0xffffff, emissiveIntensity: 0, color: 0x555555 }) };
    box(ph, 0.24, 0.24, 0.02, pm.R, 0, 0.32, 0.225); box(ph, 0.24, 0.24, 0.02, pm.G, 0, 0.05, 0.225); W3.sig.ped.push(pm);
    box(pole, 0.22, 0.32, 0.16, '#e3b62a', 0, 1.05, p[1] < 7 ? 0.12 : -0.12);   /* 行人掣（黃色） */
  });
}
function sigPaint(st) {
  if (!W3.sig) return; const k = st.car + st.ped + (st.ped === 'F' ? Math.floor(W3.sigT * 3) % 2 : '');
  if (k === W3.sigK) return; W3.sigK = k;
  W3.sig.car.forEach(L => { const on = { R: /R/.test(st.car), A: /A/.test(st.car), G: st.car === 'G' }; for (const c in L) { L[c].emissiveIntensity = on[c] ? 1.1 : 0; L[c].color.setHex(on[c] ? L[c].emissive.getHex() : 0x2a2a2a); } });
  W3.sig.ped.forEach(m => { const g = st.ped === 'G' || (st.ped === 'F' && Math.floor(W3.sigT * 3) % 2 === 0), r = st.ped === 'R'; m.G.emissiveIntensity = g ? 1 : 0; m.G.color.setHex(g ? 0xffffff : 0x444444); m.R.emissiveIntensity = r ? 1 : 0; m.R.color.setHex(r ? 0xffffff : 0x444444); });
}
function lapX(a, b) { let d = b - a; if (d > 96) d -= 192; if (d < -96) d += 192; return d; }
function pedOnLane(z0, z1) { return W3.peds.some(p => p.mode === 'cross' && p.g.position.z > z0 && p.g.position.z < z1); }
function trafficStep(dts, dt, sp) {
  W3.sigT = (W3.sigT || 0) + dts; const st = sigState(); sigPaint(st);
  W3.cars.forEach(c => {
    const u = c.userData, d = u.dir, x = c.position.x, front = x + d * (u.half || 2), vmax = u.vmax || 8;
    let tgt = vmax;
    /* 前車：同一條線，保持兩秒距離 */
    let gap = 1e9, best = 1e9; W3.cars.forEach(o => { if (o === c || o.userData.dir !== d) return; const dx = lapX(x, o.position.x) * d; if (dx > 0 && dx < best) { best = dx; gap = dx - (o.userData.half || 2) - (u.half || 2); } });
    if (gap < 1e8) tgt = Math.min(tgt, Math.max(0, (gap - 2.5) / 2));
    /* 停車線 */
    const sl = d > 0 ? SIG.stopE : SIG.stopW, s = (sl - front) * d;
    if (s > -0.5 && s < 40) {
      const stopNeeded = st.car === 'R' || st.car === 'RA' || (st.car === 'A' && s > (u.v * u.v) / (2 * 3.5)) || pedOnLane(d > 0 ? 3 : 7, d > 0 ? 7 : 11);
      if (stopNeeded && s > 0) tgt = Math.min(tgt, Math.sqrt(2 * 3 * Math.max(0, s - 0.6)));
      else if (stopNeeded && s > -0.5) tgt = 0;
    }
    /* 小巴站 */
    if (u.kind === 'mini' && d > 0) { const sb = (SIG.busX - front); if (u.bus > 0) { tgt = 0; u.bus -= dts; if (u.bus <= 0) u.busDone = 1; } else if (!u.busDone && sb > 0 && sb < 25) { tgt = Math.min(tgt, Math.sqrt(2 * 2.5 * Math.max(0, sb - 0.3))); if (sb < 0.6 && u.v < 0.3) u.bus = 5; } if (sb < -10) u.busDone = 0; }
    /* 加速 2 m/s²、減速最多 5 m/s² */
    u.v += clamp(tgt - u.v, -5 * dts, 2 * dts); if (u.v < 0) u.v = 0;
    c.position.x += d * u.v * dts; if (c.position.x > 96) c.position.x -= 192; if (c.position.x < -96) c.position.x += 192;
  });
  W3.peds.forEach(p => {
    const P = p.g.position, near = P.z < 7 ? 2.6 : 12.4, far = P.z < 7 ? 12.4 : 2.6;
    if (!p.mode) p.mode = 'walk';
    if (p.mode === 'walk') {
      const dx = p.dir * p.v * dts; P.x += dx; if (P.x > 70) P.x = -70; if (P.x < -70) P.x = 70;
      if (P.x > SIG.x0 + 1 && P.x < SIG.x1 - 1 && !(p.cool > 0) && (p.pick == null)) p.pick = Math.random() < 0.5;
      if (p.pick && P.x > SIG.x0 + 1.2 && P.x < SIG.x1 - 1.2) { p.mode = 'wait'; p.tz = far; P.z = near; }
      if (!(P.x > SIG.x0 && P.x < SIG.x1)) p.pick = null;
      p.cool = (p.cool || 0) - dts;
      if (sp) { figWalk(p, Math.abs(dx)); figFace(p, p.dir, 0, dt); } else figStand(p);
    } else if (p.mode === 'wait') {
      figStand(p); figFace(p, 0, p.tz > P.z ? 1 : -1, dt);
      if (st.ped === 'G' && st.left > 1) p.mode = 'cross';
    } else {
      const dz = Math.sign(p.tz - P.z) * p.v * 1.1 * dts; P.z += dz;
      if (sp) { figWalk(p, Math.abs(dz)); figFace(p, 0, Math.sign(dz) || 1, dt); }
      if (Math.abs(p.tz - P.z) < 0.15) { P.z = p.tz + (p.tz > 7 ? Math.random() * 0.6 : -Math.random() * 0.4); p.mode = 'walk'; p.cool = 15; p.pick = null; p.dir = Math.random() < 0.5 ? 1 : -1; }
    }
  });
}
/* 斑馬線：黃色長條順住車行方向、一條條排橫過馬路；兩邊停車線；近行人路寫「望右 LOOK RIGHT」 */
function zebra(g, x0, x1) {
  const cx = (x0 + x1) / 2, L = x1 - x0;
  for (let zz = 4.35; zz <= 9.3; zz += 0.85) box(g, L, 0.02, 0.45, '#d9b21e', cx, 0.036, zz + 0.225);
  box(g, 0.28, 0.02, 3.3, '#e8e9e6', x0 - 1.4, 0.036, 5.3); box(g, 0.28, 0.02, 3.3, '#e8e9e6', x1 + 1.4, 0.036, 8.7);
  const t = canvasTex(256, 128, (c, w, h) => { c.fillStyle = '#f2f2ee'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = 'bold 54px "Noto Sans HK","PingFang HK","Microsoft JhengHei",sans-serif'; c.fillText('望右', w / 2, 40); c.font = 'bold 30px Arial,sans-serif'; c.fillText('LOOK RIGHT', w / 2, 98); });
  const tm = new THREE.MeshLambertMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  [[3.85, Math.PI], [10.15, 0]].forEach(p => { const m = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.1), tm); m.rotation.set(-Math.PI / 2, 0, p[1]); m.position.set(cx, 0.045, p[0]); m.renderOrder = 1; g.add(m); });
}
/* 陰影：實心嘅嘢投影，地面同嘢都收影；透明同發光面唔處理 */
function shadowize(root) {
  root.traverse(o => {
    if (!o.isMesh) return; const mt = Array.isArray(o.material) ? o.material[0] : o.material;
    if (mt && (mt.transparent || mt.blending === THREE.AdditiveBlending || mt.isMeshBasicMaterial)) { o.castShadow = o.receiveShadow = false; return; }
    /* 大廈同大幅牆唔投影（唔係成條街都喺陰影入面），只係人、車、燈柱、樹、欄杆、傢俬投影 */
    o.receiveShadow = true; const sc = o.scale, big = Math.max(sc.x, sc.y, sc.z) > 5.5; o.castShadow = !big && (o.isInstancedMesh || o.geometry.type !== 'BoxGeometry' || sc.y > 0.2);
  });
}
