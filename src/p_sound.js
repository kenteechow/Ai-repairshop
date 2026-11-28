/* p_sound（v1.8.4）：音效同背景音樂。檔案喺 sound/（用戶提供，WAV 轉咗 MP3 慳位）。
   觸發時機跟用戶畀嘅表：按掣先響（重繪唔響）、顧客入舖低音量、新工單同入舖錯開、取機收錢先響收錢聲、
   維修枱逐個動作、致命失誤用 Failure、普通扣分用 Error。背景音樂兩首輪流循環。
   瀏覽器規定要玩家撳過一下先可以出聲，所以第一下點擊先開始播。 */
const SND_DIR = 'sound/';
const SND = {
  click: ['UI_Click_01', 'UI_Click_01_Copy02', 'UI_Click_01_Copy03'], confirm: ['UI_Confirm_01'], error: ['UI_Error_01'],
  enter: ['Shop_CustomerEnter_01'], order: ['Shop_OrderReceived_01'], cash: ['Shop_CashReceived_01'],
  pickup: ['Repair_Pickup_01'], putdown: ['Repair_Putdown_01'], unscrew: ['Repair_ScrewRemove_Manual_01'], tighten: ['Repair_ScrewTighten_Manual_01'], unscrewE: ['Repair_ScrewRemove_01'], tightenE: ['Repair_ScrewTighten_01'],
  open: ['Repair_CoverOpen_01'], close: ['Repair_CoverClose_01'], connect: ['Repair_Connect_01'], unplug: ['Repair_Unplug_01'],
  brush: ['Repair_Brush_01'], air: ['Repair_AirBlow_01'], heat: ['Repair_HeatGun_01'], solder: ['Repair_Solder_01'], beep: ['Repair_Multimeter_01'],
  power: ['Repair_PowerOn_01'], success: ['Repair_Success_01'], failure: ['Repair_Failure_01']
};
const SNDVOL = { click: 0.45, confirm: 0.6, error: 0.6, enter: 0.3, order: 0.45, cash: 0.6, air: 0.35, heat: 0.55, brush: 0.6 };
const SNDGAP = { enter: 900, order: 900, cash: 700, unscrew: 120, tighten: 120, unscrewE: 120, tightenE: 120, click: 60 };
const BGM = ['bgm_sunny_1', 'bgm_sunny_2'];
function sndPref() { if (!window.SNDP) { try { window.SNDP = JSON.parse(localStorage.getItem('hos_snd') || 'null'); } catch (e) { } window.SNDP = Object.assign({ sfx: 1, music: 1, mv: 0.35, sv: 0.8 }, window.SNDP || {}); } return window.SNDP; }
function sndSave() { try { localStorage.setItem('hos_snd', JSON.stringify(sndPref())); } catch (e) { } }
const SNDC = {}, SNDT = {}; let SNDOK = false, BGMA = null, BGMI = 0;
function sndUrl(n) { return SND_DIR + n + '.mp3'; }
function sfx(k, delay) {
  const P = sndPref(); if (!P.sfx || !SNDOK || !SND[k] || window.NOSND) return;
  if (delay) { setTimeout(() => sfx(k), delay); return; }
  const now = performance.now(); if (now - (SNDT[k] || 0) < (SNDGAP[k] || 80)) return; SNDT[k] = now;
  (window.SFXLOG = window.SFXLOG || []).push(k); if (SFXLOG.length > 80) SFXLOG.shift();
  const L = SND[k], n = L[Math.floor(Math.random() * L.length)];
  try { const base = SNDC[n] || (SNDC[n] = new Audio(sndUrl(n))); const a = base.paused ? base : base.cloneNode(); a.volume = clamp((SNDVOL[k] || 0.7) * P.sv, 0, 1); a.currentTime = 0; const p = a.play(); if (p && p.catch) p.catch(() => { }); } catch (e) { }
}
/* 店舖聲：示範封面背景（G.demo）、落手做期間、快進 10 倍以上唔出 */
function sfxShop(k, d) { if (typeof G === 'undefined' || !G || G.demo || MODE !== 'game' || (B && B.on) || G.speed >= 10) return; sfx(k, d); }
function bgmTick() {
  const P = sndPref(); if (!SNDOK) return;
  if (!P.music || window.NOSND) { if (BGMA && !BGMA.paused) BGMA.pause(); return; }
  if (!BGMA) { BGMA = new Audio(sndUrl(BGM[BGMI])); BGMA.addEventListener('ended', () => { BGMI = (BGMI + 1) % BGM.length; BGMA.src = sndUrl(BGM[BGMI]); BGMA.play().catch(() => { }); }); }
  /* 落手做時壓低、暫停時壓低 */
  const duck = (typeof B !== 'undefined' && B && B.on) ? 0.45 : (typeof G !== 'undefined' && G && G.paused && MODE === 'game') ? 0.6 : 1, tgt = P.mv * duck;
  BGMA.volume = clamp(BGMA.volume + (tgt - BGMA.volume) * 0.15, 0, 1);
  if (BGMA.paused) BGMA.play().catch(() => { });
}
function sndUnlock() { if (SNDOK) return; SNDOK = true; BGMA = null; bgmTick(); }
document.addEventListener('pointerdown', sndUnlock, { capture: true });
document.addEventListener('keydown', sndUnlock, { capture: true });
setInterval(bgmTick, 200);

/* ---------- 介面：按掣 ---------- */
const SND_CONFIRM = /^(start|cont|introOk|tutStart|showGo|evDo|deploy|advDep|hire|buy|buyEq|buyUp|buyLot|buyBuild|restockAll|skAll|layAdd|moveGo|moveTo|purseMove|hagDo|retrain|mresume|save)$/;
document.addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (!b || b.disabled || !ACT[b.dataset.act]) return;
  sfx(SND_CONFIRM.test(b.dataset.act) ? 'confirm' : 'click');
}, { capture: true });
const SND_ERR = /唔夠|唔可以|入唔到|放唔落|冇位|滿咗|倉滿|做唔到|未有|未部署|未解鎖|要先|先要|讀唔到/;
const toast0s = toast;
toast = function (t) { if (SND_ERR.test(String(t))) sfx('error'); return toast0s(t); };

/* ---------- 店舖 ---------- */
const spawnCust0s = spawnCust;
spawnCust = function (t, pickup) {
  const r = spawnCust0s(t, pickup); sfxShop('enter');
  if (pickup && t && t.price > 0) sfxShop('cash', 1400);   /* 取機入帳：等客人行到櫃枱先響 */
  return r;
};
const assign0s = assign;
assign = function (t) {
  const was = t.st; assign0s(t);
  if (!t.sndQ && (t.st === 'queue' || t.st === 'quote') && !t.biz && !t.back) { t.sndQ = 1; sfxShop('order', 1000); }   /* 同入舖聲錯開一秒 */
};

/* ---------- 維修枱 ---------- */
const bact0s = bact;
bact = function (str) {
  String(str).split(',').forEach(a => {
    const p = a.split(':'), k = p[0];
    if (k === 'tray' || k === 'swap') sfx('putdown', 350);
    else if (k === 'home' || k === 'become' || k === 'to' || k === 'flip') sfx('pickup');
    else if (k === 'open') sfx('open'); else if (k === 'close') sfx('close');
    else if (k === 'tilt') sfx('unplug'); else if (k === 'flat') sfx('connect');
    else if (k === 'show' && p[1] === 'psuon') sfx('power');
    else if (k === 'read') { const v = String((B.P.reads || {})[p[1]] || ''), st = B.cur(), tool = (st && st.tool) || B.tool; if (tool === 'mmo' && /^0(\.\d+)?\s*Ω|短路|通/.test(v)) sfx('beep'); }
  });
  return bact0s(str);
};
const screwDone0s = screwDone;
/* v1.8.5 手動螺絲批用手動起子聲；有電動螺絲批（G.own.edrv）先用電動聲 */
screwDone = function (sid, mode, how) { const e = G && G.own && G.own.edrv ? 'E' : ''; sfx((mode === 'un' ? 'unscrew' : 'tighten') + e); return screwDone0s(sid, mode, how); };
const barRelease0s = barRelease;
barRelease = function () {
  const st = B.cur(), v = B.barV, ok = st && v >= st.green[0];
  if (ok && st.fx === 'dust') { sfx('brush'); sfx('air', 180); }
  return barRelease0s();
};
const benchErr0s = benchErr;
benchErr = function (msg, pen, fatal) { sfx(fatal ? 'failure' : 'error'); return benchErr0s(msg, pen, fatal); };
const benchFinish0s = benchFinish;
benchFinish = function () { if (!B.fatal) sfx('success'); return benchFinish0s(); };
const chkOne0s = chkOne;
chkOne = function (i) { if (B.chk && !B.chk.done.some(x => x) && !B.sndPow) { B.sndPow = 1; sfx('power'); } return chkOne0s(i); };
/* 逐格睇：揀工具（拎起）、熱風開始吹、烙鐵開始拖（每步一次） */
let SNDB = { tool: null, i: -1, heat: -1, sold: -1 };
setInterval(() => {
  if (typeof B === 'undefined' || !B || !B.on) { SNDB.tool = null; return; }
  if (SNDB.tool !== null && B.tool !== SNDB.tool && B.tool !== 'hand') sfx('pickup'); SNDB.tool = B.tool;
  const st = B.cur && B.cur(); if (!st) return;
  const heating = (st.k === 'heat' && B.ht && B.ht.hold) || (st.k === 'bar' && B.bar && st.fx === 'heat');
  if (heating && SNDB.heat !== B.i) { SNDB.heat = B.i; sfx('heat'); }
  const soldering = (st.k === 'slide' && B.sl && B.sl.hold && (B.tool === 'iron')) || (B.bar && st.tool === 'iron');
  if (soldering && SNDB.sold !== B.i) { SNDB.sold = B.i; sfx('solder'); }
}, 90);

/* ---------- 設定 ---------- */
function sndHTML() {
  const P = sndPref(), seg = (k, cur, L) => '<span class="seg">' + L.map(x => '<button data-act="sndSet" data-v="' + k + ':' + x[0] + '" aria-pressed="' + (String(cur) === String(x[0])) + '">' + x[1] + '</button>').join('') + '</span>',
    sl = (k, v, lab) => '<label class="sndsl"><input type="range" min="0" max="100" step="1" value="' + Math.round(v * 100) + '" data-snd="' + k + '" aria-label="' + lab + '"><b>' + Math.round(v * 100) + '%</b></label>';
  return '<h3>聲音</h3><div class="prow"><span>背景音樂</span>' + seg('music', P.music, [[1, '開'], [0, '關']]) + sl('mv', P.mv, '背景音樂音量') + '</div>' +
    '<div class="prow"><span>音效</span>' + seg('sfx', P.sfx, [[1, '開'], [0, '關']]) + sl('sv', P.sv, '音效音量') + '</div><p class="hint">拉條棒調音量。背景音樂：Sunny Afternoon Repair 兩首輪流播；落手做同暫停時會細聲啲。</p>';
}
/* v1.9.20 音量條：拉嘅時候即時生效，放手存低，音效放手試聽一下 */
document.addEventListener('input', e => { const el = e.target; if (!el || !el.dataset || !el.dataset.snd) return; const P = sndPref(), v = clamp(+el.value / 100, 0, 1); P[el.dataset.snd] = v; const b = el.parentNode && el.parentNode.querySelector('b'); if (b) b.textContent = Math.round(v * 100) + '%'; });
document.addEventListener('change', e => { const el = e.target; if (!el || !el.dataset || !el.dataset.snd) return; sndSave(); if (el.dataset.snd === 'sv') sfx('click'); });
ACT.sndSet = v => { const p = v.split(':'), P = sndPref(); P[p[0]] = +p[1]; sndSave(); if (p[0] === 'music' && !+p[1] && BGMA) BGMA.pause(); ACT.settings(); };
const settings0s = ACT.settings;
ACT.settings = function () { settings0s(); const m = document.querySelector('#modal .mbox, #modal'); if (m) { const d = document.createElement('div'); d.className = 'sndbox'; d.innerHTML = sndHTML(); (document.querySelector('#modal .mbox') || m).appendChild(d); } };

/* 主選單右上角：聲音快捷開關 */
const titleRender0s = titleRender;
titleRender = function () { titleRender0s(); const b = document.querySelector('#title .tbrand'); if (b) { const P = sndPref(), on = P.music || P.sfx; b.insertAdjacentHTML('beforeend', '<button class="tsnd" data-act="sndQuick" aria-pressed="' + !!on + '">' + (on ? '聲音：開' : '聲音：關') + '</button>'); } };
ACT.sndQuick = () => { const P = sndPref(), on = P.music || P.sfx; P.music = P.sfx = on ? 0 : 1; sndSave(); if (!P.music && BGMA) BGMA.pause(); titleRender(); };

/* =====================================================================
   v1.8.5 收錢彈數字：客人喺櫃枱畀錢，櫃枱上面彈出綠色「+$金額」，
   參考原神傷害數字：先放大彈出、少少回彈、向上飄、淡出；位置有少少隨機，連續收錢唔會疊埋。
   用 DOM 疊喺 3D 畫面上面，每格畫面跟櫃枱位置投影（鏡頭郁都跟住）。
   ===================================================================== */
const POPS = [];
function cashPop(amt) {
  if (!amt) return; popAt('+' + fmt$(Math.round(amt)), 'cashpop' + (amt >= 2000 ? ' big' : ''), 0);
}
/* v1.9.14 通用彈字：收錢（綠）、新工單（黃）；ox 係櫃枱上面左右偏移，費事兩種疊埋 */
function popAt(tx, cls, ox, oy) {
  if (typeof W3 === 'undefined' || !W3.ok || !W3.counter || MODE !== 'game' || (B && B.on) || (G && G.demo)) return;
  let L = document.getElementById('poplayer'); if (!L) { L = document.createElement('div'); L.id = 'poplayer'; document.body.appendChild(L); }
  if (POPS.length >= 8) { const o = POPS.shift(); o.el.remove(); }
  const el = document.createElement('div'); el.className = cls; el.dataset.t = tx; el.innerHTML = '<span>' + tx + '</span>'; L.appendChild(el);
  POPS.push({ el: el, t0: performance.now(), dx: (ox || 0) + (Math.random() - 0.5) * 0.8, dz: (Math.random() - 0.5) * 0.4, dy: (oy || 0) + POPS.length * 0.12 });
  if (POPS.length === 1) requestAnimationFrame(popTick);
}
function tkPop() { popAt('工單 +1', 'cashpop tkpop', -1.3, 0.35); }
const _pv = typeof THREE !== 'undefined' ? new THREE.Vector3() : null;
function popTick() {
  const now = performance.now(), cv = W3.r && W3.r.domElement, R = cv ? cv.getBoundingClientRect() : null;
  for (let i = POPS.length - 1; i >= 0; i--) {
    const p = POPS[i], t = (now - p.t0) / 1000, D = 1.6;
    if (t > D || !R || MODE !== 'game') { p.el.remove(); POPS.splice(i, 1); continue; }
    _pv.set(W3.counter.x + p.dx, 1.75 + p.dy + t * 0.9, W3.counter.z + p.dz); if (W3.shop) W3.shop.localToWorld(_pv); _pv.project(W3.cam);
    const x = R.left + (_pv.x + 1) / 2 * R.width, y = R.top + (1 - _pv.y) / 2 * R.height;
    /* 彈出：0 → 1.45 倍（0.12 秒）→ 回彈 1.0（0.3 秒）；之後慢慢縮細淡出 */
    const s = t < 0.12 ? 0.3 + t / 0.12 * 1.15 : t < 0.3 ? 1.45 - (t - 0.12) / 0.18 * 0.45 : 1 - (t - 0.3) * 0.08, a = t < 1.0 ? 1 : Math.max(0, 1 - (t - 1.0) / (D - 1.0));
    p.el.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px) translate(-50%,-50%) scale(' + s.toFixed(3) + ')'; p.el.style.opacity = a.toFixed(3);
    p.el.style.visibility = _pv.z < 1 ? 'visible' : 'hidden';
  }
  if (POPS.length) requestAnimationFrame(popTick);
}
const spawnCust1s = spawnCust;
spawnCust = function (t, pickup) { const r = spawnCust1s(t, pickup); if (pickup && t && t.price > 0 && G && G.speed < 30) setTimeout(() => cashPop(t.price), 1400);
  if (!pickup && t && !t.noCust && t.st !== 'gone' && G && G.speed < 30) setTimeout(() => tkPop(), 1200);   /* v1.9.14 客人開單：櫃枱彈黃色「工單 +1」 */
  return r; };
