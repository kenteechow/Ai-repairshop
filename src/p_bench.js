/* p_bench: 落手做嘅邏輯同介面。模型喺 p_bench_models.js，程序喺 p_bench_procs.js。
   B 係一次落手做嘅全部狀態；時間用 G.lock 鎖住，clockLoop 只行 benchUpdate。 */
/* ---------- 開始同結束 ---------- */
function benchStart(pid, ticket, mid, jobs) {
  if (!W3.ok) { toast('呢部機開唔到 3D，落手做用唔到。'); return; }
  mid = mid || (ticket && modelFor(pid, ticket.dev)) || PROCS[pid].models[0];
  const P = makeProc(pid, mid, jobs); G.lock = true; PANEL = null;
  B = { on: true, id: pid, hintObjs: [], hintT: 0, P: P, i: -1, score: 100, mins: 0, errs: [], tool: 'hand', parts: {}, screws: {}, marks: {}, dec: {}, st: {}, pickables: [], tw: [], turn: null, bar: null, left: [], len: null, ticket: ticket || null, zoom: 1, hint: 0, hints: 0, msg: '', msgT: 0, done: false, fatal: null, order: null };
  B.cur = () => B.P.steps[B.i] || {};
  B.matSlot = n => new THREE.Vector3(B.matO.x + (n % 4) * B.matStep, 0.38 * B.S, B.matO.z + Math.floor(n / 4) * B.matStep);
  B.scene = new THREE.Scene(); B.scene.background = new THREE.Color(0x24282d);
  B.scene.add(new THREE.HemisphereLight(0xffffff, 0x4a4f55, 0.64));
  B.root = new THREE.Group(); B.scene.add(B.root);
  buildDevice(P.m, P);
  /* 枱燈：有陰影，螺絲孔同零件高低先睇得清 */
  const R = B.shadowR, dl = new THREE.DirectionalLight(0xfff8ee, 0.85); dl.position.set(-R * 0.55, R * 1.5, R * 0.6); dl.castShadow = true; dl.shadow.mapSize.set(2048, 2048);
  const sc = dl.shadow.camera; sc.left = -R; sc.right = R; sc.top = R; sc.bottom = -R; sc.near = R * 0.2; sc.far = R * 4; sc.updateProjectionMatrix(); dl.shadow.bias = -0.0006; dl.shadow.normalBias = 0.02 * B.S; B.scene.add(dl); B.scene.add(dl.target);
  const fill = new THREE.DirectionalLight(0xdde8f5, 0.22); fill.position.set(R, R, -R * 0.5); B.scene.add(fill);
  /* v1.1 溫馨：木枱面，上面鋪一張 ESD 防靜電墊（真店都係咁擺） */
  const dk = new THREE.Mesh(new THREE.PlaneGeometry(R * 12, R * 12), new THREE.MeshStandardMaterial({ map: texRep('desk' + Math.round(R) + '_' + B.S, deskTex(), 12 * R / (24 * B.S), 12 * R / (24 * B.S)), roughness: 0.85 })); dk.rotation.x = -Math.PI / 2; dk.position.y = -0.03; dk.receiveShadow = true; B.scene.add(dk);
  const MW = R * 1.7, MD = R * 1.25, mt = new THREE.Mesh(new THREE.PlaneGeometry(MW, MD), new THREE.MeshStandardMaterial({ map: texRep('esd' + Math.round(R) + '_' + B.S, matTex(), MW / (10 * B.S), MD / (10 * B.S)), roughness: 0.9 })); mt.rotation.x = -Math.PI / 2; mt.position.set(B.camLook[0], -0.01, B.camLook[2] + R * 0.15); mt.receiveShadow = true; B.scene.add(mt);
  B.cam = new THREE.PerspectiveCamera(40, window.innerWidth / window.innerHeight, 0.5, 900); B.ray = new THREE.Raycaster(); benchCamInit();
    document.body.classList.add('benching'); benchNext(); benchSay('拖空白位移鏡頭，右鍵拖旋轉，滾輪縮放；WASD、Q、E 都得。'); B.msgT = 6;
}
/* 鏡頭：左鍵拖空白位移動、右鍵拖旋轉、滾輪向游標縮放、WASD／QE／RF */
function benchCamInit() { const p = B.camPos, l = B.camLook, dx = p[0] - l[0], dy = p[1] - l[1], dz = p[2] - l[2], d = Math.hypot(dx, dy, dz) * Math.max(1, 1.55 / B.cam.aspect); B.c = { tx: l[0], tz: l[2], yaw: Math.atan2(dx, dz), pitch: Math.asin(dy / Math.hypot(dx, dy, dz)), dist: d, d0: d }; benchCam(); }
function benchCam() { const c = B.c, cp = Math.cos(c.pitch), R = B.shadowR * 1.4; c.tx = clamp(c.tx, -R, R); c.tz = clamp(c.tz, -R, R); B.cam.position.set(c.tx + c.dist * Math.sin(c.yaw) * cp, c.dist * Math.sin(c.pitch), c.tz + c.dist * Math.cos(c.yaw) * cp); B.cam.lookAt(c.tx, 0, c.tz); }
function benchGround(e) { const r = W3.r.domElement.getBoundingClientRect(), v = new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); B.ray.setFromCamera(v, B.cam); const d = B.ray.ray.direction, o = B.ray.ray.origin; if (d.y >= -0.01) return null; const t = -o.y / d.y; return new THREE.Vector3(o.x + d.x * t, 0, o.z + d.z * t); }
function benchWheel(dy, e) { const c = B.c, g = e ? benchGround(e) : null, nd = clamp(c.dist * (dy > 0 ? 1.12 : 0.89), c.d0 * 0.1, c.d0 * 1.9), k = nd / c.dist; if (g) { c.tx = g.x + (c.tx - g.x) * k; c.tz = g.z + (c.tz - g.z) * k; } c.dist = nd; benchCam(); }
function benchKeys(dt) {
  const c = B.c, v = c.dist * 0.8 * dt; let fx = 0, fz = 0, ch = 0;
  if (KEYS.w) fz -= 1; if (KEYS.s) fz += 1; if (KEYS.a) fx -= 1; if (KEYS.d) fx += 1;
  if (fx || fz) { c.tx += (fx * Math.cos(c.yaw) + fz * Math.sin(c.yaw)) * v; c.tz += (-fx * Math.sin(c.yaw) + fz * Math.cos(c.yaw)) * v; ch = 1; }
  if (KEYS.q) { c.yaw += dt * 1.2; ch = 1; } if (KEYS.e) { c.yaw -= dt * 1.2; ch = 1; }
  if (KEYS.r) { c.dist = Math.max(c.d0 * 0.1, c.dist * (1 - dt)); ch = 1; } if (KEYS.f) { c.dist = Math.min(c.d0 * 1.9, c.dist * (1 + dt)); ch = 1; }
  if (ch) benchCam();
}
function benchUnlocked(pid) { return (G.xp[pid] || 0) >= 3; }
function benchNext() {
  hintClear(); B.hintTool = null;
  B.i++; B.bar = null; B.turn = null; B.len = null; B.barV = 0; if (B.lidGlass) B.lidGlass.material.emissive.setHex(0);
  for (const k in B.marks) B.marks[k].visible = false;
  if (B.i >= B.P.steps.length) { benchFinish(); return; }
  const s = B.cur(); B.left = s.ids ? s.ids.slice() : [];
  if (s.k === 'pry') s.ids.forEach(id => { B.marks[id].visible = true; B.marks[id].material.color.set(0xffc83d); });
  slideEnd(); if (s.k === 'slide') slideInit(s); heatEnd(); if (s.k === 'heat') heatInit(s); B.pf = s.k === 'prof' ? { t: 0, T: 25, hold: false, run: false, inb: 0, pts: [], cool: 0 } : null;
  /* 交機前測試：有機會有一項其實未整好（漏插排線之類），試到先發現 */
  if (s.k === 'check') B.chk = { done: s.items.map(() => 0), bad: Math.random() < 0.2 ? Math.floor(Math.random() * s.items.length) : -1 };
  if (s.k === 'choice') { const o = s.opts.map((t, i) => ({ t: t, ok: i === 0 })); for (let i = o.length - 1; i > 0; i--) { const j = (B.i * 7 + i * 3 + B.P.steps.length) % (i + 1); const x = o[i]; o[i] = o[j]; o[j] = x; } B.opts = o; }
  benchUI();
}
function benchSay(t, bad) { B.msg = t; B.msgBad = !!bad; B.msgT = 3.2; benchUI(); }
/* 做啱／做錯嘅說明放喺左下角獨立面板（B.fb），唔會自動消失：新一條先會頂走舊嗰條，亦可以睇返之前 */
function fbPush(ok, title, html) { (B.fb = B.fb || []).push({ ok: ok, t: title, x: html, i: B.i + 1 }); if (B.fb.length > 30) B.fb.shift(); B.fbHide = false; B.fbAll = false; }
function fbHTML() { const L = B.fb || []; if (!L.length || B.fbHide) return ''; const f = L[L.length - 1], one = x => '<div class="fbi ' + (x.ok ? 'ok' : 'bad') + '"><div class="fh"><b>' + x.t + '</b><span>步驟 ' + x.i + '</span></div><div class="fx">' + x.x + '</div></div>';
  if (B.fbMin) return '<div class="b-fb glass min ' + (f.ok ? 'ok' : 'bad') + '"><div class="ft" data-act="bFbT"><span>' + (f.ok ? '做啱咗' : '做錯咗') + '：' + f.t + '</span><span>展開</span></div></div>';
  return '<div class="b-fb glass ' + (f.ok ? 'ok' : 'bad') + '"><div class="ft"><span data-act="bFbT">' + (f.ok ? '做啱咗' : '做錯咗') + '：點解（撳呢度收埋）</span><button class="pill" data-act="bFbX">閂</button></div>' + one(f) + (L.length > 1 ? '<button class="pill" data-act="bFbAll">' + (B.fbAll ? '收埋之前嘅' : '睇返之前 ' + (L.length - 1) + ' 條') + '</button>' + (B.fbAll ? L.slice(0, -1).reverse().map(one).join('') : '') : '') + '</div>'; }
function benchErr(msg, pen, fatal) { B.score = Math.max(0, B.score - (pen || 0)); B.errs.push({ msg: msg, pen: pen || 0 }); fbPush(0, pen ? '扣 ' + pen + ' 分' : '留意', msg); B.msg = ''; benchUI(); if (fatal) { B.fatal = msg; benchFinish(); } }
function benchFinish() {
  if (B.done) return; B.done = true;
  const fatal = B.fatal, sc = fatal ? 0 : B.score, stars = fatal ? 1 : sc >= 90 ? 5 : sc >= 75 ? 4 : sc >= 55 ? 3 : 2, t = B.ticket;
  const say = fatal ? '客人：我部機你點賠？' : stars === 5 ? '客人：好快手，仲同我講埋保養幾耐。' : stars === 4 ? '客人：整得幾好，下次再搵你。' : stars === 3 ? '客人：用得就得啦。' : '客人：部機好似有啲唔妥，我會返嚟搵你。';
  let fx = '';
  if (t) {
    if (fatal) { const comp = Math.round(B.P.value * 0.6 / 100) * 100; oneOff(G.s, -comp, '整壞客機賠償：' + t.dev); G.s.rep = clamp(G.s.rep - 1.5, 5, 98); t.price = 0; fx = '賠償 ' + fmt$(comp) + '，口碑 -1.5。呢單唔收錢。'; glog('維修', '落手做 ' + t.dev + ' ' + t.svc + '：' + fatal + '。賠償 ' + fmt$(comp) + '。', 1); }
    else { if (B.redo || (sc < 60 && Math.random() < 0.5)) t.redo = 1; const dr = clamp((sc - 70) / 60, -0.6, 0.5); G.s.rep = clamp(G.s.rep + dr, 5, 98); fx = '口碑 ' + (dr >= 0 ? '+' : '') + dr.toFixed(1) + '。'; glog('維修', '落手做 ' + t.dev + ' ' + t.svc + '：' + sc + ' 分，' + stars + ' 星。'); }
    /* 多項維修：一段做完，仲有下一段就唔交機 */
    if (t.x2 && t.x2.st === 'yes' && B.P.pid === t.x2.job) t.x2.done = 1;
    t.hdone = (t.hdone || 0) + 1; const nx = fatal ? null : handNext(t), rest = t.fault ? [] : (t.jobs || []).filter(j => !PROCS[j] || !modelFor(j, t.dev)).map(j => JOBN[j] || j);
    if (nx) { B.next = PROCS[nx.pid].name; fx += ' 呢張單仲有下一段：' + (nx.jobs && JOBN[nx.jobs[0]] ? nx.jobs.map(j => JOBN[j]).join('＋') : PROCS[nx.pid].name) + '。'; }
    else { if (rest.length && t.jobs.length > 1) fx += ' 餘下未有落手做嘅項目（' + rest.join('、') + '）當你照常做完。'; const X = !fatal && !t.biz && !t.x2 && !t.back && !t.fault && !window.NOPOP && X2[t.cat] && (t.jobs || [t.sub]).indexOf(X2[t.cat].job) < 0 && t.sub !== X2[t.cat].job && Math.random() < 0.18 ? X2[t.cat] : null;
      if (X) { t.x2 = { job: X.job, n: X.n, add: Math.round(X.add * G.s.pm / 10) * 10, st: 'ask' }; B.x2 = t.x2; fx += ' 拆開先發現第二個問題，要決定點同客講。'; }
      else { const st = G.wst.owner; if (st && st.cur === t.id) st.cur = 0; finishTicket(t); } }
  } else fx = '練習枱，唔影響口碑。';
  if (!fatal && sc >= 80) { G.xp[B.id] = (G.xp[B.id] || 0) + 1; if (G.xp[B.id] === 3) fx += ' 做熟咗：' + B.P.name + '解鎖一鍵全取。'; else if (G.xp[B.id] < 3) fx += ' 熟練度 ' + G.xp[B.id] + '/3。'; }
  if (t) t.hsc = sc; if (!B.P.noRec) fx += ' ' + recordRun(B.id, sc, B.mins, fatal, B.hinted, B.errs.length);
  B.result = { sc: sc, stars: stars, say: say, fx: fx, fatal: fatal }; benchUI();
}
function benchExit() { document.body.classList.remove('benching'); B.on = false; G.lock = false; const e = document.getElementById('bench'); if (e) e.innerHTML = ''; BUI = ''; if (!G.demo) saveGame(); }

/* ---------- 動作 ---------- */
function bmove(o, pos, rz, cb, rx) { B.tw = B.tw.filter(t => { if (t.o !== o) return true; if (t.cb) t.cb(); return false; }); B.tw.push({ o: o, p0: o.position.clone(), p1: pos ? pos.clone() : o.position.clone(), r0: o.rotation.z, r1: rz === undefined || rz === null ? o.rotation.z : rz, x0: o.rotation.x, x1: rx === undefined ? o.rotation.x : rx, t: 0, cb: cb }); }
function bact(str) {
  str.split(',').forEach(a => {
    const p = a.split(':'), id = p[1], pt = B.parts[id];
    if (p[0] === 'tray') { bmove(pt.o, pt.tray, 0, null, 0); B.st[id] = 'tray'; }
    else if (p[0] === 'home') { bmove(pt.o, pt.home, pt.hr, null, 0); B.st[id] = 'home'; }
    /* cam:x:z:距離 —— 換工位（例如植錫台）；cam:home 返去原位 */
    else if (p[0] === 'cam') { if (!B.c0) B.c0 = { tx: B.c.tx, tz: B.c.tz, dist: B.c.dist }; if (id === 'home') { B.c.tx = B.c0.tx; B.c.tz = B.c0.tz; B.c.dist = B.c0.dist; } else { B.c.tx = +p[1]; B.c.tz = +p[2]; B.c.dist = +p[3] * Math.max(1, 1.55 / B.cam.aspect); B.c.pitch = Math.max(B.c.pitch, 0.9); } if (typeof benchCam === 'function') benchCam(); }
    /* swap:零件:舊件裝飾:新件裝飾:換新外觀 —— 舊件飛去舊零件盤，到咗之後留低舊件裝飾，零件本身變成新零件盤嗰件新嘢 */
    else if (p[0] === 'swap') { B.st[id] = 'tray'; bmove(pt.o, pt.tray, 0, () => { if (B.dec[p[2]]) B.dec[p[2]].visible = true; if (B.dec[p[3]]) B.dec[p[3]].visible = false; if (p[4]) { const hide = p[4][0] === '!', k = hide ? p[4].slice(1) : p[4]; if (B.dec[k]) B.dec[k].visible = !hide; } pt.o.position.copy(pt.alt); pt.o.rotation.set(0, pt.o.rotation.y, 0); }, 0); }
    else if (p[0] === 'to' || p[0] === 'flip') { bmove(pt.o, new THREE.Vector3(+p[2], +p[3], +p[4]), 0, null, p[0] === 'flip' ? Math.PI : 0); B.st[id] = 'mid'; }
    else if (p[0] === 'open') { bmove(pt.o, pt.home, -2.72, null, 0); B.st[id] = 'open'; }
    else if (p[0] === 'close') { bmove(pt.o, pt.home, 0, null, 0); B.st[id] = 'home'; }
    /* become:零件:舊件裝飾:新件裝飾:換新外觀:f —— 即時換身：留低舊件裝飾，零件變成新零件盤嗰件（f＝面向下） */
    else if (p[0] === 'become') { B.tw = B.tw.filter(t => t.o !== pt.o); if (B.dec[p[2]]) B.dec[p[2]].visible = true; if (B.dec[p[3]]) B.dec[p[3]].visible = false; if (B.dec[p[4]]) B.dec[p[4]].visible = true; pt.o.position.copy(pt.alt); pt.o.rotation.set(p[5] ? Math.PI : 0, pt.o.rotation.y, 0); if (p[5]) pt.o.position.y += 0.14; B.st[id] = 'tray'; }
    /* shift:螺絲:dx:dy:dz —— 螺絲孔跟零件搬咗位 */
    else if (p[0] === 'shift') { const s = B.screws[id], d = new THREE.Vector3(+p[2], +p[3], +p[4]); s.home.add(d); s.hit.position.add(d); if (!s.out) s.g.position.copy(s.home); }
    else if (p[0] === 'tilt') { bmove(pt.o, pt.home.clone().add(new THREE.Vector3(0, 0.06 * B.S, 0)), 0.5); B.st[id] = 'up'; }
    else if (p[0] === 'flat') { bmove(pt.o, pt.home, 0); B.st[id] = 'home'; }
    else if (p[0] === 'show' || p[0] === 'hide') { (B.screws[id] ? B.screws[id].g : B.dec[id] || B.parts[id].o).visible = p[0] === 'show'; if (id === 'psuon' && B.dec.psuwire) B.dec.psuwire.visible = p[0] === 'show'; }
    else if (p[0] === 'flag') { B[id] = true; }
    /* read:代號 —— 儀器讀數：記入右邊「讀數」表 */
    else if (p[0] === 'read') { const v = (B.P.reads || {})[id] || '—', st = B.cur(); B.reads = B.reads || []; B.reads.push({ k: readName(id), v: v }); B.lastRead = { key: id, v: v, i: B.i }; B.rd = B.rd || {}; B.rd[id] = v; benchSay((st.tool ? TOOLS[st.tool] : TOOLS[B.tool]) + '：' + v); }
    else if (p[0] === 'jump') { B.tw = B.tw.filter(t => t.o !== pt.o); pt.o.position.copy(pt.alt); pt.o.rotation.z = 0; }
    else if (p[0] === 'lever') { bmove(B.parts.lever.o, null, null, null, id === 'open' ? 0.75 : 0); }
  });
}
function exposed(cover) { return !cover || B.st[cover] !== 'home'; }
function screwDone(sid, mode, how) {
  const s = B.screws[sid], st = B.cur(), ed = G.own.edrv;
  if (mode === 'un') { s.out = true; bmove(s.g, s.slot, Math.PI / 2); if (s.len && st.ids.some(x => B.screws[x].len !== s.len)) benchSay('呢粒係' + s.len + '螺絲' + (G.own.mat ? '，分格磁墊已記低位置' : '，記住佢喺邊個孔')); }
  else { s.out = false; s.g.position.copy(s.home); if (how === 'strip') benchErr('扭過龍，爆咗牙', 10); }
  s.prog = 0; B.mins += ed ? 0.15 : 0.5; B.left = B.left.filter(x => x !== sid); B.turn = null;
  if (!B.left.length && !B.done) benchNext(); else benchUI();
}
function wrongTool(st) { B.wt = (B.wt || 0) + 1; if (DRIVERS.indexOf(st.tool) >= 0 && DRIVERS.indexOf(B.tool) >= 0) { if (B.wt % 2 === 0) benchErr('批頭唔啱，硬扭滑咗牙', 6); else benchSay('批頭唔啱，再硬扭會滑牙', 1); } else benchSay('呢步唔係用' + TOOLS[B.tool], 1); }
function benchPick(e) {
  const r = W3.r.domElement.getBoundingClientRect(), v = new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1);
  B.ray.setFromCamera(v, B.cam); const hits = B.ray.intersectObjects(B.pickables, false), st = B.cur();
  const vis = o => { for (let p = o; p; p = p.parent) if (p.visible === false) return false; return true; };
  for (const h of hits) { const u = h.object.userData; if (u.sid && B.left.indexOf(u.sid) >= 0 && exposed(B.screws[u.sid].cover)) return { sid: u.sid }; if (u.eid && B.left.indexOf(u.eid) >= 0 && vis(h.object)) return { eid: u.eid }; }
  let first = null;
  for (const h of hits) {
    const o = h.object, u = o.userData; if (!u.pid || !vis(o) || !exposed(B.parts[u.pid].cover)) continue;
    if (!first) first = u.pid;
    if ((st.k === 'click' || st.k === 'bar') && st.id === u.pid) { const trapFirst = first !== u.pid && (B.P.traps || []).some(t => t.id === first); return { pid: trapFirst ? first : u.pid }; }
  }
  return first ? { pid: first } : null;
}
function benchDown(e) {
  if (!B || !B.on || B.done) return;
  if (e.button === 2) { B.drag = { x: e.clientX, y: e.clientY, b: 2 }; return; }
  if (e.button !== 0) return;
  const st = B.cur();
  /* 沿邊劃：撳住就開始，唔當移鏡頭 */
  if (st.k === 'prof' && B.pf) { if (B.tool !== st.tool) { benchSay('呢步要用：' + TOOLS[st.tool], 1); B.drag = { x: e.clientX, y: e.clientY, b: 0, h: null, pan: false }; return; } B.pf.hold = true; B.pf.run = true; return; }
  if (st.k === 'heat' && B.ht) { if (B.tool !== st.tool) { benchSay('呢步要用：' + TOOLS[st.tool], 1); B.drag = { x: e.clientX, y: e.clientY, b: 0, h: null, pan: false }; return; } B.ht.hold = true; heatAt(e); return; }
  if (st.k === 'slide' && B.sl) { if (st.tools.indexOf(B.tool) < 0) { benchSay('呢步要用：' + st.tools.map(t => TOOLS[t]).join('、'), 1); B.drag = { x: e.clientX, y: e.clientY, b: 0, h: null, pan: false }; return; } B.sl.hold = true; slideAt(e); return; }
  const h = st.k === 'choice' ? null : benchPick(e);
  /* 要撳住嘅操作（扭螺絲、力度條）即時開始；其他等放手先算，等拖動可以用嚟移鏡頭 */
  if (h && ((h.sid && (st.k === 'screws' || st.k === 'drive')) || (st.k === 'bar' && h.pid === st.id && B.tool === st.tool))) return benchAct(h);
  B.drag = { x: e.clientX, y: e.clientY, b: 0, h: h, pan: false };
}
/* ===== 沿邊劃（slide）：機邊一圈小點，游標行過就完成嗰段；cut 模式入得太深會割親排線 ===== */
function slideInit(s) {
  const E = s.area || B.edge; if (!E) return; const N = s.n || 44, dots = [], hw = E.w / 2, hd = E.d / 2, per = 2 * (E.w + E.d), ox = E.cx || 0, oz = E.cz || 0, col = { cut: 0xffc83d, scrape: 0x1a1a1a, wipe: 0x8fd3ff, stick: 0x777777, wick: 0xd9dde1, paste: 0x55595e }[s.mode];
  for (let i = 0; i < N; i++) { let t = i / N * per, x, z, side; if (t < E.w) { x = -hw + t; z = -hd; side = 'top'; } else if (t < E.w + E.d) { x = hw; z = -hd + (t - E.w); side = 'right'; } else if (t < 2 * E.w + E.d) { x = hw - (t - E.w - E.d); z = hd; side = 'bottom'; } else { x = -hw; z = hd - (t - 2 * E.w - E.d); side = 'left'; }
    const dg = s.mode === 'cut' && side === E.danger, m = new THREE.Mesh(new THREE.SphereGeometry(E.dot || 0.16 * (E.w > 12 ? 1.6 : 1), 8, 6), new THREE.MeshBasicMaterial({ color: dg ? 0xff7a2a : col, depthTest: false })); m.position.set(x + ox, E.y, z + oz); m.renderOrder = 7; m.userData = { side: side, dg: dg }; B.root.add(m); dots.push(m); }
  const cur = new THREE.Mesh(new THREE.SphereGeometry(E.dot ? E.dot * 1.6 : 0.28 * (E.w > 12 ? 1.6 : 1), 10, 8), new THREE.MeshBasicMaterial({ color: 0xffffff, depthTest: false })); cur.renderOrder = 8; cur.visible = false; B.root.add(cur);
  B.sl = { dots: dots, done: dots.map(() => 0), n: 0, cur: cur, hold: false, cool: 0, still: 0, x: 0, z: 0, lx: 0, lz: 0 };
}
const CHKWHY = ['有排線未插到底', '漏咗一粒螺絲，零件鬆咗', '新零件本身係壞貨，要換過另一件（來貨要抽檢）', '有保護膜未撕，擋住咗', '有條線俾外殼夾住'];
function chkOne(i) { const C = B.chk, st = B.cur(); if (!C || C.done[i]) return; B.mins += 0.5; if (i === C.bad) { C.done[i] = 2; B.mins += 6; C.why = C.why || CHKWHY[Math.floor(Math.random() * CHKWHY.length)]; fbPush(1, '測試發現問題', '<p class="q">「' + st.items[i] + '」唔正常。</p><p>拆返開檢查：' + C.why + '。補做咗，多用 6 分鐘。</p><p class="y">好彩交機前試到。呢類問題如果客人返到屋企先發現，就係一張免費返修單。</p>'); } else C.done[i] = 1; }
function chkAll() { B.cur().items.forEach((x, i) => chkOne(i)); }
function chkGo() { const C = B.chk, st = B.cur(), miss = C.done.filter(x => !x).length; if (C.bad >= 0 && !C.done[C.bad]) { B.redo = 1; benchErr('冇試「' + st.items[C.bad] + '」就交機：其實' + (C.why || CHKWHY[Math.floor(Math.random() * CHKWHY.length)]) + '，客人返到屋企先發現，要保養期內免費返修', 15); } else if (miss) benchErr('有 ' + miss + ' 項冇試就交機。今次好彩冇事，但下次未必', miss * 2); benchNext(); }
function slideTick(dt) { const S = B.sl, st = B.cur(); if (!S || !S.hold || st.mode !== 'wick') return; if (Math.hypot(S.x - S.lx, S.z - S.lz) < 0.01) S.still += dt; else S.still = 0; S.lx = S.x; S.lz = S.z; if (S.still > 1.3) { S.still = 0; S.hold = false; benchErr('烙鐵停喺一點太耐，焊盤甩咗', 15); } }
/* ===== 熱風槍（heat）：溫度、風量自己較；撳住打圈吹。模型：零件溫度趨向一個平衡值，取決於設定溫度、風量、風嘴離零件幾遠、有冇定住唔郁 ===== */
const HEAT_SET = [300, 350, 380, 420], HEAT_AIR = ['細', '中', '大'];
function heatInit(s) { const cur = new THREE.Mesh(new THREE.RingGeometry(0.75, 1.05, 24), new THREE.MeshBasicMaterial({ color: 0xffa040, transparent: true, opacity: 0.85, depthTest: false, side: THREE.DoubleSide })); cur.rotation.x = -Math.PI / 2; cur.renderOrder = 8; cur.visible = false; B.root.add(cur);
  B.ht = { T: 25, set: B.htSet || 350, air: B.htAir === undefined ? 1 : B.htAir, hold: false, x: 0, z: 0, px: 0, pz: 0, still: 0, melt: 0, cool: 0, cur: cur, small: !!s.small, low: 0, blow: s.blow }; }
function heatEnd() { if (!B.ht) return; B.root.remove(B.ht.cur); B.ht = null; }
function heatPos() { return B.parts[B.cur().id].o.getWorldPosition(new THREE.Vector3()); }
function heatAt(e) { const H = B.ht, r = W3.r.domElement.getBoundingClientRect(), v = new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1), wp = heatPos(), y = wp.y + 0.6;
  B.ray.setFromCamera(v, B.cam); const o = B.ray.ray.origin, d = B.ray.ray.direction; if (Math.abs(d.y) < 1e-4) return; const k = (y - o.y) / d.y; H.x = o.x + d.x * k; H.z = o.z + d.z * k; H.cur.visible = true; H.cur.position.set(H.x, y, H.z); }
function heatTick(dt) {
  const H = B.ht, st = B.cur(); if (!H || !st || st.k !== 'heat') return; const wp = heatPos(), now = performance.now(); let f = 0;
  if (H.hold) { const d = Math.hypot(H.x - wp.x, H.z - wp.z); f = d < 1.4 ? 1 : d < 5 ? (5 - d) / 3.6 : 0; H.still = Math.hypot(H.x - H.px, H.z - H.pz) < 0.01 ? H.still + dt : Math.max(0, H.still - dt * 2); H.px = H.x; H.pz = H.z; } else { H.still = 0; H.cur.visible = false; }
  const Teq = 25 + f * ((H.set * 0.8 - 25) * [0.9, 1, 1.08][H.air] * (H.small ? 1 : 0.85) + Math.min(H.still, 3) * 22);
  H.T += (Teq - H.T) * Math.min(1, dt * (Teq > H.T ? 0.75 : 0.35));
  if (H.T >= 217 && H.T <= 300) H.melt += dt; else if (H.T < 217) H.melt = Math.max(0, H.melt - dt);
  H.low = H.hold && f > 0.9 && Teq < 217 ? H.low + dt : 0;
  let msg = !H.hold ? (H.T > 60 ? '放咗手，慢慢涼返' : '撳住滑鼠喺零件上面吹') : f < 0.3 ? '吹緊隔籬，熱力去唔到零件' : H.T < 150 ? '預熱緊' : H.T < 217 ? '就快熔' : '錫熔咗，發亮，保持住';
  if (H.low > 4) msg = '呢個設定溫度唔夠，錫熔唔到：加溫度或者風量';
  if (H.still > 1) msg = '定住吹一點，就快過熱：要打圈';
  if (now > H.cool) {
    if (H.small && H.air === 2 && H.T >= 217) { H.cool = now + 3000; benchErr(H.blow || '風量太大，錫一熔，隔籬嘅細零件俾風吹走咗', 12); }
    else if (H.T > 300) { const stl = H.still > 1; H.cool = now + 2500; H.T = 250; H.melt = 0; H.still = 0; benchErr(stl ? '定住吹一點，板面起泡' : '過熱，零件變色、焊盤起泡', 12); }
  }
  if (H.melt >= 1.6) { H.hold = false; B.mins += 1; benchNext(); return; }
  H.cur.material.color.set(H.T > 290 ? 0xff3b30 : H.T >= 217 ? 0x3ddc84 : 0xffa040);
  const e = document.getElementById('b-heat'); if (e) { e.querySelector('i').style.width = Math.min(100, H.T / 4) + '%'; e.querySelector('i').style.background = H.T > 290 ? '#ff5247' : H.T >= 217 ? '#3ddc84' : '#ffa040'; e.nextElementSibling.textContent = Math.round(H.T) + '°C　' + msg; }
}
function heatSide() { const H = B.ht || { set: 350, air: 1 }; return '<h4>熱風槍設定</h4><div class="seg">' + HEAT_SET.map(t => '<button data-act="bHeat" data-v="t' + t + '" aria-pressed="' + (H.set === t) + '">' + t + '°</button>').join('') + '</div><div class="seg" style="margin-top:6px">' + HEAT_AIR.map((a, i) => '<button data-act="bHeat" data-v="a' + i + '" aria-pressed="' + (H.air === i) + '">風量 ' + a + '</button>').join('') + '</div><div id="b-heat" class="b-heat"><i></i><em></em></div><p class="num">25°C</p><p class="hint">綠色區（217 至 300°C）即係錫熔咗。喺綠色區保持一陣就完成。撳住滑鼠喺零件上面打圈；放手或者移開就降溫。</p>'; }
function slideEnd() { if (!B.sl) return; B.sl.dots.forEach(d => B.root.remove(d)); B.root.remove(B.sl.cur); B.sl = null; }
function slideAt(e) {
  const S = B.sl, st = B.cur(), E = st.area || B.edge, r = W3.r.domElement.getBoundingClientRect(), v = new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1);
  B.ray.setFromCamera(v, B.cam); const o = B.ray.ray.origin, d = B.ray.ray.direction; if (Math.abs(d.y) < 1e-4) return; const k = (E.y - o.y) / d.y, x = o.x + d.x * k, z = o.z + d.z * k;
  S.cur.visible = true; S.cur.position.set(x, E.y + 0.05, z); S.x = x; S.z = z;
  const hw = E.w / 2, hd = E.d / 2, din = Math.min(hw - Math.abs(x - (E.cx || 0)), hd - Math.abs(z - (E.cz || 0))), xr = x - (E.cx || 0), zr = z - (E.cz || 0), side = hw - Math.abs(xr) < hd - Math.abs(zr) ? (xr > 0 ? 'right' : 'left') : (zr > 0 ? 'bottom' : 'top'), big = E.k || (E.w > 12 ? 1.6 : 1);
  if (st.mode === 'cut') {
    const lim = ({ pick: 0.9, card: 1.1, blade: 0.5 })[B.tool] * (side === E.danger ? 0.5 : 1) * big, now = performance.now();
    if (din > lim && din < lim + 1.6 * big && now > S.cool) { S.cool = now + 1500; S.hold = false; S.cur.material.color.set(0xff3b30); benchErr(side === E.danger ? (E.dmsg || '插得太深，割親後面條排線') : (E.deep || (B.tool === 'blade' ? '刀片插得太深，刮花咗入面嘅零件' : '插得太深，撬片頂到入面嘅零件')), side === E.danger ? 20 : (E.deep ? 15 : 6)); return; }
    S.cur.material.color.set(din > lim * 0.7 ? 0xffc83d : 0xffffff);
  }
  const reach = E.reach || (E.w > 12 ? 1.9 : 1.2); let ch = false;
  S.dots.forEach((m, i) => { if (S.done[i]) return; if (Math.hypot(m.position.x - x, m.position.z - z) < reach) { S.done[i] = 1; S.n++; ch = true; if (st.mode === 'scrape' || st.mode === 'wipe' || st.mode === 'wick') m.visible = false; else m.material.color.set(st.mode === 'stick' ? 0x111111 : st.mode === 'paste' ? 0xeef1f4 : 0x3ddc84); } });
  if (S.n >= Math.floor(S.dots.length * 0.93)) { B.mins += 1; S.hold = false; benchNext(); } else if (ch) benchUI();
}
/* ===== 右下角「點解咁做」：每一步嘅原因。儀器讀數會解釋嗰個位係做咩、點解量、通常點解壞、讀數點睇 ===== */
const INFO = {
  in: ['火牛入電 ADP+', '火牛嘅 19V 由入電座入板嘅第一個點。', '先確認電有冇入到板。呢度冇電，後面乜都唔使量。', '火牛壞、入電座甩焊或者燒黑、入電保險絲斷。', '應該同火牛標示差唔多。0V 即係火牛或者入電座嘅問題，唔關主板後面事。'],
  bp: ['主電 B+', '經過入電 MOS 同充電晶片之後嘅主電。成塊板所有降壓電路都係由佢攞電。', '分清楚問題喺「入電」定「之後嘅電路」。', '入電 MOS 開路就冇電；B+ 線上任何一粒濾波電容或者降壓 MOS 短路，都會將佢拉低。', '正常接近入電電壓。0V 而冇短路＝電行唔過入電 MOS；得零點幾伏＝有嘢短路拉低。'],
  ohm: ['主電對地阻值', '斷電之後，量主電同地線之間有幾「通」。', '通電之前先知有冇短路，費事一插電就燒多幾粒。', '濾波電容擊穿最常見（老化、受熱、電壓衝擊、入水），其次係降壓 MOS 擊穿。', '手提主板幾千歐、手機幾百歐係正常。幾歐以下就係短路，下一步係搵邊一粒（熱成像、酒精、限流通電）。一定要斷電先量。'],
  v3: ['+3VALW 待機電（3.3V）', '一插電就應該有，供畀 EC（鍵盤控制晶片）同開機電路。', '冇待機電，開機掣撳極都冇人理。', '待機降壓 IC 壞、佢個電感後面短路、或者 EC 冇發出啟動訊號。', '3.3V 正常。主電有但呢度 0V＝待機供電電路有問題。'],
  v5: ['+5VALW 待機電（5V）', '同 3.3V 一齊由待機降壓 IC 出，供 USB 待機同後級降壓晶片嘅驅動。', '同 3.3V 對照，可以分到係成粒 IC 壞，定係其中一路出事。', '同 +3VALW 一樣；淨係 5V 冇，多數係 5V 嗰路負載短路。', '兩路一齊冇＝嗰粒 IC 或者佢嘅開啟訊號；淨係一路冇＝嗰一路。'],
  ddr: ['記憶體供電 +1.2V', '撳開機之後先出，供畀記憶體。', '開機係一路一路電順住次序出（時序）。呢路有，即係時序行到呢度。', '記憶體供電 IC 壞，或者記憶體本身短路。', '1.2V 正常。冇出＝時序停咗喺之前，或者呢路供電壞。'],
  vc: ['CPU 核心電壓 VCORE', '開機時序差唔多最後先出嘅一路，直接供畀 CPU。', '有 VCORE，即係前面嘅供電同時序基本行晒，問題收窄到 CPU、記憶體、顯示晶片或者 BIOS。', 'CPU 供電晶片或者 MOS 壞；CPU 本身短路會將佢拉低。', '約 1V 有出＝供電正常。0V＝時序未行到呢度，或者 CPU 供電電路壞。'],
  amp: ['可調電源電流', '用可調電源代替火牛（或者電池），設定電壓同限流，睇住電流點變。', '電流變化好似心電圖：唔使拆嘢就知部機卡喺邊個階段。限流仲可以保護塊板，短路都唔會燒大。', '（呢個係量度方法，唔係零件。）', '0A＝電冇入到或者冇觸發開機；得 0.01A 左右＝停喺待機；一上電就頂住限流＝短路；升到某個數停住＝卡喺自檢（記憶體或者 CPU）；升上去又跌返、不停重複＝過唔到自檢重啟；穩定升到正常數＝開到機。'],
  hot: ['發熱位（熱成像）', '短路嘅零件會將電變成熱；壞咗嘅晶片會異常發燙或者完全冇溫度。', '最快搵出邊一粒短路，唔使逐粒拆。冇熱成像儀就用酒精或者松香，睇邊度最快乾。', '（呢個係量度方法，唔係零件。）', '一粒細零件單獨發熱＝佢短路；晶片一上電就極熱＝晶片內部壞；應該暖嘅晶片凍冰冰＝佢冇做嘢；全部室溫＝電根本冇去到。'],
  sb: ['待機電 5VSB（紫線）', '火牛一插牆電就應該有，供畀主板嘅開機電路。', '分清楚係火牛壞定主板壞，呢個係第一步。', '火牛入面待機電路嘅電容老化，係桌面機唔著最常見原因之一。', '5V 正常。0V＝火牛壞，唔使再查主板。'],
  jump: ['短接綠線 PS_ON', '綠線落地等於直接叫火牛開機，唔經主板嘅開機電路。', '單獨試火牛起唔起到，同埋睇主板一上電有咩反應。', '（呢個係測試方法。）', '風扇一直轉＝火牛起到；轉一下就停＝有短路，火牛保護跳掣；完全冇反應＝火牛壞。'],
  v12: ['CPU 12V（EPS）', '火牛嘅 12V 經呢個插頭入 CPU 供電電路（VRM），再降到約 1V 畀 CPU。', '起機後 12V 有冇到，同埋有冇俾短路拉低。', 'CPU 供電上管 MOS 擊穿最常見，多數因為過熱或者電容老化。', '12V 正常。一起機就跌到 0＝後面短路，火牛保護。'],
  bat: ['主板電池（CMOS）', '一粒 3V 鈕扣電池，熄機拔電之後保存 BIOS 設定同時鐘。', '部機成日重設時間、每次開機要撳 F1，或者有啲主板直頭卡喺自檢，都關佢事。', '用咗幾年自然冇電。', '3V 左右正常；低過 2.5V 就換。'],
  vbus: ['尾插入電 VBUS', '叉電器嘅 5V 經尾插入到主板嘅點。', '確認電有冇由尾插去到主板。', '尾插入水氧化、焊腳甩、尾插排線斷，全部都喺主板之外。', '5V＝電入到板；0V＝尾插或者排線問題，換尾插小板就得，唔係板級維修。'],
  vbat: ['電池電壓 VBAT', '電池座上面嘅電壓。', '睇電池有冇電，同埋插住叉電嗰陣有冇慢慢升。', '電池老化；或者充電晶片冇將電送去電池。', '3.7 至 4.3V 正常。插住叉電都唔升＝充電電路有問題。'],
  main: ['主供電 VDD_MAIN', '電池經充電晶片出嚟嘅主電，供畀電源管理晶片（PMIC）同所有晶片。', '手機大部分「唔開機」「漏電」都喺呢條線。', '呢條線上面密密麻麻嘅濾波電容，入水之後最易短路。', '同電池電壓差唔多＝正常；俾拉到零點幾伏＝線上有嘢短路。'],
  v18: ['PMIC 1.8V', '電源管理晶片收到開機訊號之後，最先出嘅幾路電之一。', '有 1.8V，即係 PMIC 收到開機訊號並開始行時序。', 'PMIC 壞，或者開機訊號去唔到 PMIC。', '撳開機掣後有 1.8V＝有觸發；一直 0V＝冇觸發，或者前面短路。'],
  key: ['開機線 PWR_KEY', '開機掣去電源管理晶片嘅訊號線。', '撳掣冇反應、但電池同主供電都正常，就要查呢條線通唔通。', '條線好幼，入水腐蝕最易食斷；開機掣排線壞都會。', '有阻值＝條線通；OL（開路）＝斷咗，要搵返兩頭飛線。'],
  smart: ['健康同容量資料', '儲存裝置自己記低嘅健康記錄（壞軌數、重新分配扇區）同容量。', '未開始複製之前，先知佢壞到咩程度、認唔認到正確容量。', '', '壞軌數持續增加＝隨時全壞，要即刻複製；容量顯示 0 或者唔啱＝主控或者韌體問題，唔係普通救援搞得掂。'],
  clone: ['複製結果', '將成個裝置逐個扇區抄去另一隻好碟。', '之後所有掃描同修復都喺複製品做，原裝唔再受力。', '', '100%＝完整；唔夠 100% 嗰啲就係讀唔到嘅壞軌，對應嘅檔案可能損毀。'],
  scan: ['掃描結果', '救援軟件由檔案表或者檔案特徵（例如相片嘅檔頭）搵返檔案。', '知道實際救到幾多，先可以同客報價同交代。', '', '搵到唔等於開到：俾冚寫過或者喺壞軌上面嘅檔案會損毀。'],
  chk: ['初步檢查', '用眼同放大鏡睇接口、金手指、卡身。', '好多「壞咗」只係接觸問題或者物理損傷，一眼睇到，唔使通電亂試。', '', '有裂痕、甩焊、摺痕＝物理損傷，唔好再插。'],
  sound: ['聽聲', '硬碟通電後，摩打轉同磁頭郁都有聲。', '唔使拆開就分到係電路、摩打定磁頭問題。只試一次、幾秒。', '', '正常係順滑嘅轉動聲；咔咔聲＝磁頭搵唔到軌；完全冇聲＝摩打或者電路板。'],
  rsm: ['RSMRST#（待機就緒）', 'EC 話畀南橋知：待機電已經穩定，可以收開機掣。', '佢係開機時序第一個訊號。冇佢，南橋唔會理開機掣。', 'EC 冇供電、EC 嘅程式（BIOS）壞、或者 EC 本身壞。', '3.3V＝正常。0V 而待機電有齊＝問題喺 EC 一帶。'],
  pbtn: ['PWRBTN#（開機掣訊號）', '撳開機掣，EC 收到之後轉發畀南橋嘅一個「跌低再彈返」嘅脈衝。', '確認開機掣個訊號有冇去到南橋。', '開機掣排線壞，或者 EC 冇轉發。', '平時 3.3V，撳掣嗰下跌到 0 再彈返＝正常。撳極都冇變化＝訊號冇到。'],
  slp: ['SLP_S4#／SLP_S3#（南橋應機）', '南橋收到開機掣之後拉高呢兩個訊號，用嚟開記憶體同其餘各路電。', '佢有出，即係南橋肯開機，之後冇電就查各路供電。佢冇出，後面乜都唔會有。', '主板電池（RTC）冇電、32.768kHz 晶振停振、南橋虛焊或者壞。', '撳掣後 3.3V＝正常。0V＝先查主板電池同晶振，再懷疑南橋。'],
  pg: ['VR_ON（叫 CPU 供電開）', '各路電齊晒之後，EC 發呢個訊號叫 CPU 供電晶片出核心電壓。', '分清楚係「CPU 供電壞」定係「未輪到佢開」。', '前面有一路電未齊，EC 就唔會發。', '3.3V 而 VCORE 冇出＝CPU 供電電路壞。0V＝前面仲有一路電未齊。'],
  rst: ['PLTRST#（平台復位）', '時序最後一步：南橋放開復位，CPU 先開始行第一句指令。', '佢放開咗，即係成個上電時序行完。之後仲唔著，就係 CPU、記憶體、BIOS 或者顯示嘅問題。', '前面任何一步未完成，復位都唔會放開。', '3.3V＝時序完成。0V＝仲卡喺時序入面。'],
  refer: ['轉介', '', '舖頭冇無塵工作台同晶片級讀取設備，硬做只會令資料永久冇咗。', '', '']
};
function readInfo(key, v) {
  const k = key.replace(/2$/, ''), S = B.P.m && B.P.m.kind === 'board' ? BOARDS[B.P.mid] : null, I = (S && S.info && S.info[k]) || INFO[k]; if (!I) return '';
  const nm = (S && S.rn && S.rn[k]) || I[0], norm = S && S.norm[k];
  return '<p class="wt">' + nm + '</p>' + (I[1] ? '<p><b>佢係咩：</b>' + I[1] + '</p>' : '') + (I[2] ? '<p><b>點解要量：</b>' + I[2] + '</p>' : '') + (I[3] ? '<p><b>通常點解壞：</b>' + I[3] + '</p>' : '') + (I[4] ? '<p><b>讀數點睇：</b>' + I[4] + '</p>' : '') +
    (v ? '<p class="wr"><b>今次量到：</b>' + v + (norm && /2$/.test(key) === false ? (v === norm ? '。同正常一樣。' : '。正常應該係「' + norm + '」，呢個讀數有問題。') : '') + '</p>' : '');
}
const WHY_BAR = { heat: '膠受熱先會軟。唔夠熱就硬撬會爆屏、扯爛後蓋；太熱會傷螢幕同電池。', twz: '底膠要平拉、慢拉先會成條出嚟；一急就斷，斷咗就要用酒精同撬片。', brush: '灰塵塞住風道同鰭片，熱散唔走，部機就會過熱、降頻、自動熄機。', alc: '舊膏、油同殘膠唔清走，新嘢就貼唔實、導熱差。', paste: '散熱膏用嚟填滿晶片同銅板之間嘅微細空隙。太少有空位，太多會溢出。',
  flux: '助焊劑令錫容易流動、唔氧化，焊點先會圓滑飽滿。', hotair: '熱風令錫熔化。溫度同時間要啱：唔夠就硬夾會扯甩焊盤，過咗會吹走隔籬零件、焗壞晶片。', iron: '舊錫高低不平，新零件會擺唔正，變成虛焊。拖平先再焊。', bgast: 'BGA 嘅錫球喺晶片底，睇唔到亦吹唔到。要成粒晶片連主板均勻加熱到錫熔點以上，所以要跟溫度曲線，唔可以急。',
  ipa: '純酒精可以溶鬆底膠，唔導電，揮發得快，唔會留水漬。', flat: '塑膠平頭撬片受力面闊，唔會好似螺絲批咁刺穿電池。要平入、慢撬。', stencil: '植錫網每個孔對應一粒錫球，令每粒錫球大細同高度一樣，回焊先唔會虛焊或者連錫。', uv: '飛線好幼，一刮就斷。UV 綠油固化之後又絕緣又固定。', knife: '線路上面有一層綠油絕緣，唔刮開就上唔到錫。只刮表面，唔好刮斷銅。', hand: '撳實先黐得牢、卡扣先入位。' };
function stepWhy(st) {
  if (!st) return ''; const P = t => '<p>' + t + '</p>';
  if (st.k === 'probe') { const L = B.lastRead; return L && L.i === B.i ? readInfo(L.key, L.v) : P('自己決定量邊度。建議次序：<b>未通電先用阻值檔</b>量主電對地有冇短路；再用電壓檔由入電開始，順住供電次序一路量落去；之後用可調電源睇電流；最後用熱成像搵發熱位。每量一個位，呢度會解釋嗰個位係做咩、讀數代表咩。' + (BOARDS[B.P.mid] && BOARDS[B.P.mid].seq ? '<br><br><b>電壓齊但唔開機</b>，就要順住開機時序量：RSMRST# → PWRBTN# → SLP_S3# → VR_ON → PLTRST#。邊個訊號冇出，就停喺嗰一步。撳「電路圖」可以睇成條時序。' : '')); }
  if (st.why) return P(st.why);
  if (st.k === 'choice') return P('判斷題：揀完會話你知點解。真實維修入面，呢啲判斷先係最值錢嘅部分，亦係 AI 暫時幫唔到手嘅位。');
  const act = st.act || '', rk = (act.match(/read:(\w+)/) || [])[1];
  if (rk) { const L = B.lastRead; return readInfo(rk, L && L.key === rk && L.i === B.i ? L.v : ''); }
  if (st.k === 'screws') return P('用啱批頭先唔會滑牙。螺絲有長有短，拆落嚟要記位：長螺絲裝錯入短孔，會頂穿主板或者頂凸外殼。' + (st.order ? '多粒螺絲壓住同一塊嘢，要倒次序、對角逐粒鬆，費事塊嘢翹起壓崩晶片。' : ''));
  if (st.k === 'drive') return P('收到啱啱實就停：太鬆會甩，太緊會爆牙。' + (st.order ? '對角次序收，壓力先平均，晶片先唔會崩角。' : '長短螺絲要返返原位。'));
  if (st.k === 'pry') return P('卡扣係膠造，要逐個鬆開。一次過硬扳會斷，個殼以後就合唔實。');
  if (st.k === 'slide' && st.mode === 'paste') return P('植錫網每個孔對應一個焊盤。掃一圈等每個孔都落到一粒錫球（或者填滿錫膏），再掃走多餘嘅。漏一粒，嗰個腳位就係開路。');
  if (st.k === 'slide' && st.label === '刮開綠油') return P('線路上面有一層綠油絕緣，唔刮開就上唔到錫。只刮表面，力度好輕：條銅線得頭髮咁幼，刮深少少就斷埋。');
  if (st.k === 'slide' && st.label === '塗綠油') return P('飛線好幼，裝機一刮就斷。塗一層 UV 綠油蓋住成條線，照燈固化之後又絕緣又固定。');
  if (st.k === 'slide') return P({ cut: '膠軟咗之後，要將四邊嘅膠逐段劃開先揭得起。撬片只可以入少少：螢幕同後蓋後面有排線，插深咗一割就斷，嗰條線斷咗就要換成個組件。', scrape: '舊膠唔清走，新膠貼唔平，合蓋之後會有罅、入塵入水，螢幕亦會慢慢翹起。', wipe: '機框上面有油同殘膠，新膠就黐唔實。純酒精抹完揮發得快，唔留水。', stick: '新膠係防塵防潑水嘅最後一關。要對準、冇皺、成圈撳實；拆過嘅機點都唔及原廠防水，要同客講。', wick: '舊錫高低不平，新零件會擺唔正變虛焊。吸錫線靠烙鐵嘅熱吸走多餘嘅錫；烙鐵停喺一點太耐，焊盤同板之間嘅膠會燒甩，焊盤就甩。' }[st.mode]);
  if (st.k === 'prof') return P('BGA 晶片底有幾百粒錫球，全部要同時熔、同時凝固。溫度曲線分四段：預熱（等塊板均勻受熱，唔會變形）、恆溫（助焊劑做嘢）、回焊（過 217°C 錫熔）、冷卻（要慢，急凍會裂）。升得太急爆板，唔夠熱虛焊，過熱焗壞晶片。');
  if (st.k === 'slide' && st.mode === 'paste') return P('植錫網每個孔對應一個焊盤。掃一圈等每個孔都落到一粒錫球（或者填滿錫膏），再掃走多餘嘅。漏一粒，嗰個腳位就係開路。');
  if (st.k === 'slide' && st.label === '刮開綠油') return P('線路上面有一層綠油絕緣，唔刮開就上唔到錫。只刮表面，力度好輕：條銅線得頭髮咁幼，刮深少少就斷埋。');
  if (st.k === 'slide' && st.label === '塗綠油') return P('飛線好幼，裝機一刮就斷。塗一層 UV 綠油蓋住成條線，照燈固化之後又絕緣又固定。');
  if (st.k === 'check') return P('裝返之後逐項試，係最平嘅保險。漏插一條排線、鎖漏一粒螺絲，喺舖頭發現只係多幾分鐘；客人攞返屋企先發現，就係一張免費返修單加一個差評。');
  if (st.k === 'heat') return P('無鉛錫大約 217°C 先熔。熱風槍通常較 300 至 350°C 起步，零件大先加。風嘴離板大約 5 至 10 毫米、打圈吹，等熱力平均；定住吹一點會過熱。細零件要細風量，風大會連隔籬嘅零件都吹走。');
  if (st.k === 'bar') return P(WHY_BAR[st.tool] || '');
  if (/tilt:conn_batt/.test(act)) return P('拆機第一件事係斷電池。之後郁任何排線、螺絲，都唔會因為帶電而短路。');
  if (/tilt:/.test(act)) return P('排線座好脆。用塑膠工具垂直撬起；用金屬工具會短路，或者撬爛個座。');
  if (/flat:conn_batt/.test(act)) return P('電池一定最後先駁返。其他排線插好晒先有電，費事帶電插拔燒晶片。');
  if (/flat:/.test(act)) return P('排線要撳到入位。未入位會冇顯示、觸控失靈，合咗蓋先發現就要再拆。');
  if (/hide:kapton/.test(act)) return P('等塊板涼返先撕。錫未凝固就郁，零件會移位或者變虛焊。');
  if (/show:stencil/.test(act)) return P('植錫網每個孔對應一粒錫球。對準晶片焊盤先刮錫膏，每粒錫球大細先一樣。');
  if (/hide:stencil/.test(act)) return P('錫球成形、涼咗先起網。熱住起會扯走錫球，要重新植過。');
  if (/show:uvmask/.test(act)) return P('飛線好幼，一刮就斷。蓋一層 UV 綠油，照燈固化之後又絕緣又固定。');
  if (/lever:open/.test(act)) return P('CPU 座嘅針腳好幼。要先鬆開壓桿揭起蓋，CPU 先可以垂直放落去，唔可以推或者磨。');
  if (/lever:/.test(act)) return P('壓桿壓實，CPU 先同底座每一點接觸良好。');
  if (/flag:ant/.test(act)) return P('天線扣係同軸扣，好細好脆。垂直起、垂直落；斜住撬會撬甩卡上面個座，成張卡就報廢。');
  if (/flag:pw/.test(act)) return P('細板排線又薄又短，要先揭起個扣先拉，唔好硬扯。');
  if (/cam:home/.test(act)) return P('植錫係喺晶片上面做，唔係喺主板上面做，所以要另一個工位。植好先攞返去主板回焊。');
  if (/cam:/.test(act)) return P('植錫要將晶片反轉、錫球面向上，固定喺植錫台。喺主板上面做唔到：晶片底向下，網亦冇位擺。');
  if (/show:kapton/.test(act)) return P('高溫膠紙擋住熱風，保護隔籬嘅細零件同膠插座，費事吹走或者熔咗。');
  if (/show:tapeon/.test(act)) return P('開咗蓋，前置鏡頭同感應器冇嘢遮。落一粒塵、印一個指模，裝返之後影相就有黑點、起霧。');
  if (/hide:tapeon/.test(act)) return P('合蓋之前要撕走，唔好封埋入去。');
  if (/show:cup/.test(act)) return P('吸盤拉起一條縫，撬片先有位入。唔好成塊扯起，後面仲有排線。');
  if (/open:/.test(act)) return P('螢幕後面仲有排線連住主板，要好似揭書咁擱穩，唔可以成塊攞走。');
  if (/swap:|become:/.test(act)) return P('舊件放紅盤，同新件分開，費事一陣裝返舊嗰件。換落嚟嘅舊件要畀返客睇。');
  if (/home:/.test(act)) return P(st.tool === 'vac' ? '晶片要對準絲印框同第一腳記號。擺歪少少，回焊時錫球會自己拉正；歪得多就會連錫。' : '對準定位先放落去，唔好夾硬撳。新件由綠盤攞。');
  if (/tray:|to:|flip:/.test(act)) return P('拆落嚟嘅嘢擺定位、擺順次序，裝返嗰陣先唔會漏、唔會調亂。');
  if (/close:/.test(act)) return P('合蓋之前確認冇排線夾住、冇螺絲漏喺入面。');
  if (/hide:psuon|hide:thermo/.test(act)) return P('做完要斷電收線。寫低讀數同判斷，報價同日後返修都有根據。');
  return P(st.k === 'click' ? '跟次序做：呢一步做好，後面嗰步先做得到，亦唔會整親隔籬嘅零件。' : '');
}
function benchAct(h) {
  const st = B.cur(); if (!h || B.done) return;
  if (h.sid && (st.k === 'screws' || st.k === 'drive') && B.left.indexOf(h.sid) >= 0) {
    if (B.tool !== st.tool) return wrongTool(st);
    if (st.order && B.left[0] !== h.sid) return benchErr('次序錯咗，散熱器受力唔平均', 5);
    const s = B.screws[h.sid];
    if (st.k === 'drive' && s.out) {
      const mixed = st.ids.some(x => B.screws[x].len !== s.len);
      if (mixed && !G.own.mat) { if (!B.len) return benchSay('先喺右邊揀用長螺絲定短螺絲', 1); if (B.len !== s.len) { if (B.len === '長' && st.fatalLong) return benchErr(st.fatalLong, 100, 1); benchErr(B.len === '長' ? (st.longPen || '長螺絲扭入短孔') : '短螺絲扭入長孔，鎖唔實', B.len === '長' ? 20 : 5); } }
      s.out = false; s.g.rotation.z = 0; B.tw = B.tw.filter(t => t.o !== s.g); s.g.position.copy(s.home).add(new THREE.Vector3(0, s.axis === 'y' ? 0.5 * B.S : 0, s.axis === 'z' ? 0.5 * B.S : 0));
    }
    const sp = s.home.clone().project(B.cam), r = W3.r.domElement.getBoundingClientRect();
    B.turn = { sid: h.sid, mode: st.k === 'screws' ? 'un' : 'dr', cx: r.left + (sp.x + 1) / 2 * r.width, cy: r.top + (1 - sp.y) / 2 * r.height, a: null, hold: true, auto: G.own.edrv };
    benchUI(); return;
  }
  if (h.eid && st.k === 'pry' && B.left.indexOf(h.eid) >= 0) { if (B.tool !== (st.tool || 'pick')) return wrongTool(st); B.marks[h.eid].material.color.set(0x3ddc84); B.left = B.left.filter(x => x !== h.eid); B.mins += 0.3; if (!B.left.length) benchNext(); else benchUI(); return; }
  const pid = h.pid;
  /* 自由量度：工具加位置決定量到咩 */
  if (st.k === 'probe') {
    if (!pid) return; const pr = B.P.probe, key = Object.keys(pr).find(k => pr[k][0] === B.tool && pr[k][1] === pid); B.got = B.got || {};
    const trap = (B.P.traps || []).find(t => t.id === pid && (!t.tools || t.tools.indexOf(B.tool) >= 0) && t.if(B)); if (trap) return benchErr(trap.msg, trap.pen || 0, trap.fatal);
    if (!key) return benchSay('呢個儀器喺呢度量唔到嘢。萬用錶量金色測試點，可調電源駁入電座，熱成像（或者酒精）掃成塊板。', 1);
    if (pr[key][0] === 'mmo' && B.dec.psuon.visible) return benchErr('帶住電量阻值，讀數唔準，仲有機會燒錶。阻值要斷電先量', 10);
    if (B.got[key]) return benchSay('呢個量過喇：' + B.P.reads[key]);
    B.got[key] = 1; B.mins += 0.8; bact('read:' + key + (pr[key][2] || '')); return;
  }
  if (pid) {
    const trap = (B.P.traps || []).find(t => t.id === pid && (!t.tools || t.tools.indexOf(B.tool) >= 0) && t.if(B));
    const match = (st.k === 'click' || st.k === 'bar') && st.id === pid;
    if (trap && !(match && B.tool === st.tool)) return benchErr(trap.msg, trap.pen || 0, trap.fatal);
    if (match) {
      if (B.tool !== st.tool) return wrongTool(st);
      if (st.k === 'click') { bact(st.act); B.mins += 0.5; benchNext(); }
      else { B.bar = { hold: true }; benchUI(); }
      return;
    }
  }
  benchSay('而家未到呢度。睇返下面嘅步驟。');
}
function benchMove(e) {
  if (!B || !B.on) return; const c = document.getElementById('b-cursor'); B.ptrX = e.clientX + 16; B.ptrY = e.clientY + 18; if (c) { c.style.left = B.ptrX + 'px'; c.style.top = B.ptrY + 'px'; }
  if (B.sl && B.sl.hold) { slideAt(e); return; }
  if (B.ht && B.ht.hold) { heatAt(e); return; }
  const d = B.drag;
  if (d) {
    const dx = e.clientX - d.x, dy = e.clientY - d.y, c = B.c;
    if (d.b === 2) { c.yaw -= dx * 0.006; c.pitch = clamp(c.pitch + dy * 0.005, 0.3, 1.5); d.x = e.clientX; d.y = e.clientY; benchCam(); }
    else { if (!d.pan && Math.hypot(dx, dy) > 6) d.pan = true; if (d.pan) { const k = c.dist * 0.0016; c.tx -= (dx * Math.cos(c.yaw) + dy * Math.sin(c.yaw)) * k; c.tz -= (-dx * Math.sin(c.yaw) + dy * Math.cos(c.yaw)) * k; d.x = e.clientX; d.y = e.clientY; benchCam(); } }
    return;
  }
  const t = B.turn; if (!t || !t.hold || t.auto) return;
  const a = Math.atan2(-(e.clientY - t.cy), e.clientX - t.cx); if (t.a === null) { t.a = a; return; }
  let da = a - t.a; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI; t.a = a;
  const s = B.screws[t.sid], deg = da * 180 / Math.PI; s.spin.rotation.y += da;
  if (t.mode === 'un') { if (deg > 0) s.prog += deg; else if (deg < -4) t.wrong = 1; if (s.prog >= 540) return screwDone(t.sid, 'un'); }
  else { if (deg < 0) s.prog -= deg; else if (deg > 4) t.wrong = 1; if (s.prog >= 720) return screwDone(t.sid, 'dr', 'strip'); }
  screwPose(s, t.mode); benchRing();
}
function screwPose(s, mode) { const k = mode === 'un' ? clamp(s.prog / 540, 0, 1) : 1 - clamp(s.prog / 560, 0, 1), off = 0.5 * B.S * k; s.g.position.copy(s.home); if (s.axis === 'z') s.g.position.z += off; else s.g.position.y += off; }
function benchUp() {
  if (!B || !B.on) return;
  if (B.sl) B.sl.hold = false; if (B.ht) B.ht.hold = false; if (B.pf) B.pf.hold = false;
  const d = B.drag; B.drag = null; if (d && d.b === 0 && !d.pan && d.h) benchAct(d.h);
  const t = B.turn;
  if (t && t.hold) { t.hold = false; const s = B.screws[t.sid]; if (t.mode === 'dr' && !t.auto) { const q = s.prog / 720; if (q >= 0.7) screwDone(t.sid, 'dr'); else if (s.prog > 0) benchSay('未扭實，撳住嗰粒螺絲繼續順時針扭'); } B.turn = B.turn && B.turn.hold === false ? null : B.turn; benchRing(); }
  if (B.bar && B.bar.hold) barRelease();
}
function barRelease() {
  const st = B.cur(), v = B.barV; B.bar = null;
  if (v < st.green[0]) { benchSay(st.under || '未夠，繼續'); return; }
  if (v > st.green[1] && st.over) benchErr(st.over.msg, st.over.pen);
  if (st.fx === 'pull') B.parts[st.id].o.visible = false;
  B.mins += 1.5; if (!B.done) benchNext();
}
function barFx(st, v) {
  if (st.fx === 'heat') B.lidGlass.material.emissive.setRGB(v * 0.5, v * 0.12, 0);
  else if (st.fx === 'dust') B.dec['dust_' + st.id].material.opacity = 0.95 * (1 - v);
  else if (st.fx === 'wipe') B.dec['oldpaste_' + st.id].material.opacity = 1 - v;
  else if (st.fx === 'paste') { const k = 0.3 + v * 2.2; B.dec['newpaste_' + st.id].scale.set(k, k * 0.45, k); }
  else if (st.fx === 'pull') { const o = B.parts[st.id].o; o.scale.z = 0.55 + v * 3; o.position.z = B.parts[st.id].home.z + v * 0.9; }
  else if (st.fx === 'press') { const p = B.parts[st.id]; p.o.position.y = p.home.y - v * 0.75; }
}
/* 做晒而家呢步（一鍵全取用；測試都用） */
function benchAuto() {
  if (!B || B.done) return; const st = B.cur();
  if (st.k === 'screws' || st.k === 'drive') { const ids = B.left.slice(); ids.forEach(id => { const s = B.screws[id]; B.tw = B.tw.filter(t => t.o !== s.g); if (st.k === 'screws') { s.out = true; s.g.position.copy(s.slot); s.g.rotation.z = Math.PI / 2; } else { s.out = false; s.g.position.copy(s.home); s.g.rotation.z = 0; } B.mins += 0.1; }); B.left = []; benchNext(); }
  else if (st.k === 'pry') { B.left = []; B.mins += 0.5; benchNext(); }
  else if (st.k === 'slide' || st.k === 'heat') { B.mins += 1; benchNext(); }
  else if (st.k === 'check') { chkAll(); chkGo(); }
  else if (st.k === 'prof') { B.mins += 4; benchNext(); }
  else if (st.k === 'click') { bact(st.act); benchNext(); }
  else if (st.k === 'bar') { B.barV = (st.green[0] + Math.min(1, st.green[1])) / 2; barFx(st, B.barV); if (st.fx === 'pull') B.parts[st.id].o.visible = false; benchNext(); }
  else if (st.k === 'choice') benchChoice(B.opts.findIndex(o => o.ok));
  else if (st.k === 'probe') { B.got = B.got || {}; const pr = B.P.probe; st.need.slice().sort((a, b) => (pr[a][0] === 'mmo' ? 0 : 1) - (pr[b][0] === 'mmo' ? 0 : 1)).forEach(k => { if (B.got[k]) return; B.got[k] = 1; B.tool = pr[k][0]; bact('read:' + k + (pr[k][2] || '')); }); benchProbeDone(); }
}
function readName(k) { return ((B.P && B.P.rn) || {})[k] || READN[k] || k; }
function benchProbeDone() { const st = B.cur(); if (st.k !== 'probe') return; B.got = B.got || {}; st.need.filter(k => !B.got[k]).forEach(k => benchErr('未量「' + readName(k) + '」就落判斷，證據唔夠', 8)); st.id = null; st.tool = null; benchNext(); }
function benchChoice(i) { const st = B.cur(), o = B.opts[i]; if (!o) return; const right = B.opts.find(x => x.ok), body = '<p class="q">' + st.txt + '</p><p>你揀：' + o.t + '</p>' + (o.ok ? '' : '<p>正確：' + right.t + '</p>') + '<p class="y">' + st.why + '</p>';
  if (!o.ok) { B.score = Math.max(0, B.score - 10); B.errs.push({ msg: '揀錯：' + st.why, pen: 10 }); fbPush(0, '答錯，扣 10 分', body); } else fbPush(1, '答啱', body); B.msg = ''; B.mins += 0.3; if (!B.done) benchNext(); }
function benchHint() {
  B.hinted = 1;
  const st = B.cur(), free = G.s.ai.diag.lvl >= 2; if (!free) { B.hints++; B.score = Math.max(0, B.score - 2); }
  hintOn(); B.hintTool = st.tool || null;
  benchSay((free ? '診斷助手：' : '提示（扣 2 分）：') + '綠色圈住嘅位就係要做嘅地方。' + (st.tool ? '用' + TOOLS[st.tool] + '。' : '') + (st.k === 'screws' ? '撳住螺絲逆時針拖圈。' : st.k === 'drive' ? '撳住螺絲孔順時針拖圈，去到綠色位放手。' : st.k === 'bar' ? '撳住唔放，去到綠色位先放手。' : ''));
}
/* 提示：將而家呢步要操作嘅位反綠（零件發綠光，再加一個綠圈），去到下一步先熄 */
function hintOn() {
  hintClear(); const st = B.cur(); if (st.k === 'probe') { B.got = B.got || {}; const pr = B.P.probe, un = st.need.filter(k => !B.got[k]), nk = un.find(k => pr[k][0] === 'mmo') || un[0]; st.id = nk ? pr[nk][1] : null; st.tool = nk ? pr[nk][0] : null; }
  if (st.k === 'slide' && !st.area) { st.tool = st.tools[0]; st.ids.forEach(id => { B.marks[id].visible = true; B.marks[id].material.color.set(0x3ddc84); }); }
  const ids = (st.k === 'screws' || st.k === 'drive' || st.k === 'pry') ? B.left.slice() : st.id ? [st.id] : [];
  ids.forEach(id => {
    let o = null, c = null, r = 0.75 * B.S;
    if (B.screws[id]) { o = B.screws[id].g; c = B.screws[id].home.clone(); }
    else if (B.marks[id]) { c = B.marks[id].position.clone(); B.marks[id].material.color.set(0x2ee66b); }
    else if (B.parts[id]) { o = B.parts[id].o; const bx = new THREE.Box3().setFromObject(o), sz = bx.getSize(new THREE.Vector3()); c = bx.getCenter(new THREE.Vector3()); c.y = bx.max.y + 0.03 * B.S; r = Math.max(0.6 * B.S, Math.hypot(sz.x, sz.z) * 0.52); }
    if (!c) return;
    const ring = new THREE.Mesh(new THREE.RingGeometry(r, r + 0.14 * B.S + r * 0.05, 32), new THREE.MeshBasicMaterial({ color: 0x2ee66b, transparent: true, opacity: 0.9, depthTest: false, side: THREE.DoubleSide }));
    ring.rotation.x = -Math.PI / 2; ring.position.copy(c); ring.renderOrder = 9; B.scene.add(ring); B.hintObjs.push({ id: id, ring: ring, o: o });
  });
  B.hintT = 0;
}
function hintOff(h) { B.scene.remove(h.ring); if (h.o) h.o.traverse(m => { if (m.isMesh && m.material.emissive) m.material.emissive.setHex(0); }); }
function hintClear() { (B.hintObjs || []).forEach(hintOff); B.hintObjs = []; }

/* ---------- 每幀 ---------- */
function benchUpdate(dt) {
  if (B.ht) heatTick(dt); if (B.sl) slideTick(dt); if (B.pf) profTick(dt);
  for (let i = B.tw.length - 1; i >= 0; i--) { const t = B.tw[i]; t.t = Math.min(1, t.t + dt * 3.2); const k = t.t * t.t * (3 - 2 * t.t); t.o.position.lerpVectors(t.p0, t.p1, k); t.o.position.y += Math.sin(k * Math.PI) * 1.2 * B.S; t.o.rotation.z = lerp(t.r0, t.r1, k); t.o.rotation.x = lerp(t.x0, t.x1, k); if (t.t >= 1) { B.tw.splice(i, 1); if (t.cb) t.cb(); } }
  if (B.hintObjs.length) {
    B.hintT += dt; const pu = 0.5 + 0.5 * Math.sin(B.hintT * 6), st = B.cur(), multi = !!st.ids;
    B.hintObjs = B.hintObjs.filter(h => { if (multi && B.left.indexOf(h.id) < 0) { hintOff(h); return false; } h.ring.material.opacity = 0.4 + 0.55 * pu; if (h.o) h.o.traverse(m => { if (m.isMesh && m.material.emissive) m.material.emissive.setRGB(0, 0.22 + 0.3 * pu, 0.08); }); return true; });
  }
  benchKeys(dt);
  const tn = B.turn;
  if (tn && tn.hold && tn.auto) { const s = B.screws[tn.sid]; s.prog += dt * 1500; s.spin.rotation.y += (tn.mode === 'un' ? 1 : -1) * dt * 26; screwPose(s, tn.mode); if (tn.mode === 'un' ? s.prog >= 540 : s.prog >= 580) screwDone(tn.sid, tn.mode); else benchRing(); }
  if (B.bar && B.bar.hold) { const st = B.cur(); B.barV += st.speed * dt; barFx(st, Math.min(1, B.barV)); if (B.barV >= 1.04) barRelease(); benchBar(); }
  if (B.msgT > 0) { B.msgT -= dt; if (B.msgT <= 0) { B.msg = ''; benchUI(); } }
  W3.r.render(B.scene, B.cam);
}

/* ---------- 介面 ---------- */
let BUI = '';
const READN = { hot: '發熱位', ohm2: '修好後對地阻值', amp2: '修好後起機', vc2: '修好後核心電壓', key2: '修好後開機線阻值', smart: '健康資料', clone: '複製結果', scan: '掃描結果', sound: '聽聲', refer: '轉介', chk: '初步檢查' };
function benchUI() {
  numSync(); if (typeof tutRender === 'function') tutRender();
  const el = document.getElementById('bench'); if (!el || !B) return;
  const P = B.P, st = B.cur(), n = P.steps.length; let h = '';
  if (B.result) {
    const r = B.result;
    h = '<div class="b-result glass"><h2>' + (r.fatal ? '整壞咗' : '完成') + ' · ' + P.name + '</h2><div class="b-score num">' + r.sc + '<small> 分</small> <span class="stars">' + '★'.repeat(r.stars) + '<i>' + '★'.repeat(5 - r.stars) + '</i></span></div><p>' + r.say + '</p><p class="hint">用時約 ' + Math.round(B.mins) + ' 分鐘，行內標準約 ' + P.std + ' 分鐘。' + r.fx + '</p>' +
      (B.errs.length ? '<ul class="b-errs">' + B.errs.map(e => '<li>' + e.msg + (e.pen ? '<b> -' + e.pen + '</b>' : '') + '</li>').join('') + '</ul>' : '<p class="hint">冇出錯。</p>') +
      (B.x2 && B.x2.st === 'ask' ? '<div class="x2"><b>拆開先發現第二個問題</b><p>' + B.x2.n + '。原本張單冇包呢樣。</p><div class="mcol"><button class="pill pri" data-act="bX2" data-v="yes">同客講，報價加做（+' + fmt$(B.x2.add) + '；約六成半客會做）</button><button class="pill" data-act="bX2" data-v="no">唔講，照原本張單交機（之後出事有機會返嚟搵你）</button></div></div>' : B.x2msg ? '<p class="hint">' + B.x2msg + '</p>' : '') + aiNote() +
      '<div class="mbtns"><button class="pill pri" data-act="bEnd">返回店舖</button>' + (B.next ? '<button class="pill pri" data-act="bNext">繼續下一段：' + B.next + '</button>' : '') + '</div></div>';
  } else {
    const t = B.ticket;
    h = '<div class="b-top glass"><b>' + P.name + '</b><span>' + (t ? t.cust + ' · ' + t.dev : '練習枱') + ' · ' + P.mname + '</span><span class="num">步驟 ' + (B.i + 1) + ' / ' + n + '</span><span class="num">' + B.score + ' 分</span><span class="num">約 ' + Math.round(B.mins) + ' 分鐘</span><button class="pill" data-act="bQuit">放棄</button></div>';
    h += '<div class="b-tools glass"><h4>工具</h4>' + P.tools.map((k, i) => '<button class="tool' + (B.hintTool === k ? ' need' : '') + '" data-act="bTool" data-v="' + k + '" aria-pressed="' + (B.tool === k) + '"><kbd>' + (i + 1) + '</kbd>' + TOOLS[k] + '</button>').join('') + '</div>';
    let side = '';
    if ((st.k === 'screws' || st.k === 'drive')) {
      side += '<h4>' + (st.k === 'screws' ? '要鬆嘅螺絲' : '要鎖嘅螺絲') + '</h4><p class="num">剩 ' + B.left.length + ' / ' + st.ids.length + ' 粒</p>';
      const mixed = st.ids.some(x => B.screws[x].len !== B.screws[st.ids[0]].len);
      if (st.k === 'drive' && mixed) side += G.own.mat ? '<p class="hint">分格磁墊已記低每粒位置。</p>' : '<p class="hint">揀螺絲，再撳螺絲孔。雙環嘅孔用長螺絲：</p><div class="lens">' + ['短', '長'].map(l => { const n = B.left.filter(x => B.screws[x].len === l).length, L = l === '長' ? 30 : 13; return '<button data-act="bLen" data-v="' + l + '" aria-pressed="' + (B.len === l) + '"><svg viewBox="0 0 56 24" width="56" height="24" aria-hidden="true"><rect x="4" y="3" width="8" height="18" rx="2" fill="currentColor"/><rect x="12" y="9" width="' + L + '" height="6" fill="currentColor" opacity=".7"/></svg>' + l + '螺絲 · 剩 ' + n + '</button>'; }).join('') + '</div>';
      if (st.k === 'screws' && mixed) side += '<p class="hint">螺絲拆落嚟會打橫放喺磁墊，長短睇得出。' + (G.own.mat ? '' : '邊粒喺邊個孔要自己記：雙環嘅孔係長螺絲位。') + '</p>';
      side += '<p class="hint">' + (G.own.edrv ? '電動螺絲批：撳住螺絲唔放。' : st.k === 'screws' ? '撳住螺絲，逆時針拖圈扭鬆。' : '撳住螺絲孔，順時針拖圈，去到綠色位放手。') + '</p>';
      if (benchUnlocked(B.id)) side += '<button class="pill pri" data-act="bOne">' + (st.k === 'screws' ? '一鍵全取' : '一鍵裝返') + '</button>';
    } else if (st.k === 'slide') side += '<h4>' + (st.label || { cut: '沿邊劃開', scrape: '刮走舊膠', wipe: '抹酒精', stick: '貼新膠', wick: '拖平舊錫', paste: '落錫球' }[st.mode]) + '</h4><p class="num">完成 ' + (B.sl ? Math.round(B.sl.n / B.sl.dots.length * 100) : 0) + '%</p><p class="hint">' + (st.mode === 'cut' ? '撳住滑鼠，貼住機邊行一圈。游標越入，即係插得越深；橙色嗰邊後面有排線，要更淺。刀片最利但最易割親排線，塑料薄卡最安全。' : '撳住滑鼠，沿機邊行一圈。') + '</p>' + (st.skip && benchUnlocked(B.P.pid) ? '<button class="pill" data-act="bSlideSkip">熟手：跳過呢步</button>' : '');
    else if (st.k === 'heat') side += heatSide();
    else if (st.k === 'prof') side += '<h4>返修台溫度曲線</h4><canvas id="b-prof" width="236" height="130"></canvas><p class="num" id="b-proft">未開始</p><p class="hint">綠色帶係目標溫度。<b>撳住滑鼠</b>加熱，<b>放手</b>降溫，令白線留喺綠色帶入面。成條曲線約 13 秒；最少六成時間喺帶入面先算合格。</p>';
    else if (st.k === 'check') side += '<h4>交機前測試</h4>' + st.items.map((x, i) => '<button class="pill chk' + (B.chk.done[i] ? ' on' : '') + '" data-act="bChk" data-v="' + i + '">' + x + '<span>' + (B.chk.done[i] === 2 ? '有問題，已補做' : B.chk.done[i] ? '正常' : '未試') + '</span></button>').join('') + (benchUnlocked(B.P.pid) ? '<button class="pill" data-act="bChkAll">熟手：全部試晒</button>' : '') + '<button class="pill pri" data-act="bChkGo">交機</button><p class="hint">每試一項約半分鐘。冇試嘅項目如果有問題，客人返到屋企先發現，就要保養期內免費返修。</p>';
    else if (st.k === 'pry') side += '<h4>撬開</h4><p class="num">剩 ' + B.left.length + ' 個位</p><p class="hint">用' + TOOLS[st.tool || 'pick'] + '逐個撳黃色點。</p>';
    else if (st.k === 'probe') side += '<h4>自由量度</h4><p class="hint">電壓檔量測試點電壓；阻值檔要斷電先量；可調電源駁入電座睇電流；熱成像掃成塊板。量夠先落判斷，量漏關鍵讀數會扣分。</p><button class="pill pri" data-act="bProbe">量夠喇，落判斷</button>';
    else if (st.k === 'bar') side += '<h4>力度同時間</h4><p class="hint">撳住目標唔放，條棒去到綠色位先放手。</p>';
    if (B.reads && B.reads.length) side += '<h4>讀數記錄</h4><table class="b-reads">' + B.reads.map(x => '<tr><td>' + x.k + '</td><td>' + x.v + '</td></tr>').join('') + '</table>';
    if (side) h += '<div class="b-side glass">' + side + '</div>';
    if (B.whyMin === undefined) B.whyMin = B.fbMin = innerWidth < 760;
    const wy = stepWhy(st); if (wy) h += '<div class="b-why glass' + (B.whyMin ? ' min' : '') + '"><h4 data-act="bWhyT">點解咁做<span>' + (B.whyMin ? '展開' : '收埋') + '</span></h4>' + (B.whyMin ? '' : wy) + '</div>';
    if (st.k === 'choice') h += '<div class="b-choice glass"><h3>' + st.txt + '</h3>' + B.opts.map((o, i) => '<button class="pill" data-act="bChoice" data-v="' + i + '">' + o.t + '</button>').join('') + '</div>';
    h += '<div class="b-msg glass"><div class="b-step"><span class="chip">' + (st.tool ? TOOLS[st.tool] : '判斷') + '</span> ' + st.txt + '</div>' + (B.msg ? '<div class="b-say' + (B.msgBad ? ' bad' : '') + '">' + B.msg + '</div>' : '') + (st.k === 'probe' ? '<button class="pill" data-act="bAi">問 AI</button>' : '') + (B.P.m && B.P.m.kind === 'board' ? '<button class="pill" data-act="bSch">電路圖</button>' : '') + '<button class="pill" data-act="bHint">提示</button></div>';
    h += fbHTML();
    if (B.sch) h += schHTML();
    h += '<div id="b-ring"></div><div id="b-barw"></div><div id="b-cursor" style="left:' + (B.ptrX || -200) + 'px;top:' + (B.ptrY || -200) + 'px">' + TOOLS[B.tool] + '</div>';
  }
  if (h !== BUI) { BUI = h; el.innerHTML = h; benchRing(); benchBar(); }
}
function benchRing() {
  const e = document.getElementById('b-ring'); if (!e) return; const t = B.turn; if (!t || !t.hold) { e.style.display = 'none'; return; }
  const s = B.screws[t.sid], q = t.mode === 'un' ? clamp(s.prog / 540, 0, 1) : clamp(s.prog / 720, 0, 1), C = 2 * Math.PI * 34, col = t.mode === 'dr' ? (q >= 0.7 ? 'var(--good)' : 'var(--s1)') : 'var(--s1)';
  e.style.display = 'block'; e.style.left = (t.cx - 46) + 'px'; e.style.top = (t.cy - 46) + 'px';
  e.innerHTML = '<svg viewBox="0 0 92 92" width="92" height="92"><circle cx="46" cy="46" r="34" fill="none" stroke="rgba(255,255,255,.25)" stroke-width="6"/>' + (t.mode === 'dr' ? '<circle cx="46" cy="46" r="34" fill="none" stroke="var(--good)" stroke-opacity=".45" stroke-width="6" stroke-dasharray="' + (C * 0.3) + ' ' + C + '" stroke-dashoffset="' + (-C * 0.7) + '" transform="rotate(-90 46 46)"/>' : '') + '<circle cx="46" cy="46" r="34" fill="none" stroke="' + col + '" stroke-width="6" stroke-linecap="round" stroke-dasharray="' + (C * q) + ' ' + C + '" transform="rotate(-90 46 46)"/></svg><span>' + (t.auto ? '電批' : t.mode === 'un' ? '逆時針' : '順時針') + '</span>';
}
function benchBar() {
  const e = document.getElementById('b-barw'); if (!e) return; const st = B.cur(); if (st.k !== 'bar' || (!B.bar && !B.barV)) { e.style.display = 'none'; return; }
  e.style.display = 'block'; const g = st.green, v = clamp(B.barV, 0, 1);
  e.innerHTML = '<div class="b-bar"><i class="g" style="left:' + g[0] * 100 + '%;width:' + (Math.min(1, g[1]) - g[0]) * 100 + '%"></i><i class="v" style="width:' + v * 100 + '%"></i></div>';
}
function bindBench(cv) {
  cv.addEventListener('pointerdown', e => { if (B && B.on) benchDown(e); });
  window.addEventListener('pointermove', e => { if (B && B.on) benchMove(e); });
  window.addEventListener('pointerup', () => { if (B && B.on) benchUp(); });
}
