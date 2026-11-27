/* =====================================================================
   v1.9.5 營業時間、排班、士氣（p_real.js 之後載入）
   - 營業時間（G.hrs = {o, c}，鐘數）：玩家改，下個星期一生效（G.hrsN）。
   - 排班：老闆 G.ownSh、每個員工 p.sh = {s 上班, e 落班, dw 每週返幾日}。
     每日做 e − s 個鐘，6 個鐘或以上扣 1 個鐘食飯。p.h＝排班時數（引擎當可用鐘數），p.h0＝合約時數（月薪按佢計，超過計加班錢）。
   - 客量：按每個鐘嘅人流權重（HW，估算）計，營業時間內「有人返工」嘅鐘先接到客；同 11:00–20:00、星期一至六比較。
   - 水電：按每週營業鐘數同 54 個鐘比。
   - 士氣：排得太長、返 6／7 日、做到好夜、加班，士氣慢慢跌；士氣低做嘢慢、口碑跌、有人辭職。
   全部數字係遊戲設定或者估算。
   ===================================================================== */
/* 每個鐘嘅人流權重（8:00 至 22:00），平日食晏同放工多，週末下晝多（估算） */
const HW = { wd: [0.15, 0.3, 0.45, 0.5, 0.8, 1.2, 0.8, 0.7, 0.8, 1.0, 1.5, 1.6, 1.2, 0.7, 0.3], we: [0.15, 0.35, 0.5, 0.6, 1.0, 1.3, 1.4, 1.4, 1.3, 1.2, 1.2, 1.0, 0.8, 0.5, 0.2] };
const HR_MIN = 8, HR_MAX = 23;
function hw(d, h) { return (HW[d % 7 >= 5 ? 'we' : 'wd'][h - HR_MIN]) || 0; }
function applyHours() { const H = G.hrs || (G.hrs = { o: 11, c: 20 }); OPEN = H.o * 60; CLOSE = H.c * 60; }
function openDays() { const a = []; for (let d = 0; d < 7; d++) if (isOpenDay(d)) a.push(d); return a; }
function shPeople() { return ['owner'].concat(G.s.staff.map(p => p.name)); }
function shDaily(sh) { const d = sh.e - sh.s; return Math.max(0, d - (d >= 6 ? 1 : 0)); }
function shHours(sh) { return shDaily(sh) * sh.dw; }
function defShift(h, owner, idx) {   /* 預設更：老闆照開局鐘數；員工一個早更一個晚更咁錯開，盡量冇營業時間冇人 */
  const H = G.hrs || { o: 11, c: 20 }, O = openDays().length, open = H.c - H.o;
  if (owner) { const dw = Math.min(O, 6), per = Math.round(h / dw), span = per + 1; const st = span >= open + 1 ? H.o - 1 : Math.max(HR_MIN, H.c - span); return { s: st, e: Math.min(HR_MAX, st + span), dw: dw }; }
  const dw = h >= 36 ? Math.min(O, 6) : Math.min(O, Math.max(1, Math.ceil(h / 8)));
  const per = Math.max(3, Math.round(h / dw)), span = per + (per >= 5 ? 1 : 0);
  if ((idx || 0) % 2) { const e = Math.min(HR_MAX, Math.max(H.c, H.o + span)); return { s: e - span, e: e, dw: dw }; }
  return { s: H.o, e: Math.min(HR_MAX, H.o + span), dw: dw };
}
function ensureShifts() {
  if (!G || !G.s) return; if (!G.hrs) G.hrs = { o: 11, c: 20 };
  if (!G.ownSh) G.ownSh = defShift(SCEN[G.sc].owner.h, 1);
  G.s.staff.forEach((p, i) => { if (!p.h0) p.h0 = p.h; if (!p.sh) p.sh = defShift(p.h0, 0, i); });
}
function shiftOf(id) { if (!G || !G.s) return null; ensureShifts(); if (id === 'owner') return G.ownSh; const p = G.s.staff.find(x => x.name === id); return p ? p.sh : null; }
/* 邊幾日返工：開舖日數多過返工日數嘅，輪流放（每人錯開） */
function workDays(id) {
  const O = openDays(), sh = shiftOf(id); if (!sh) return O;
  if (sh.wd) { const L = O.filter(d => sh.wd[d]); return L.length ? L : O.slice(0, 1); }   /* v1.9.16 自己揀咗星期幾返工 */
  const n = Math.min(O.length, sh.dw); if (n >= O.length) return O;
  const i = Math.max(0, shPeople().indexOf(id)), off = O.length - n, st = (i * 2 + 1) % O.length, rest = {};
  for (let k = 0; k < off; k++) rest[O[(st + k) % O.length]] = 1;
  return O.filter(d => !rest[d]);
}
function worksDay(id, day) { return workDays(id).indexOf(day % 7) >= 0; }
function onShift(id) { if (!isOpenDay(G.day) || !worksDay(id, G.day)) return false; const sh = shiftOf(id); if (!sh) return G.t >= OPEN && G.t < CLOSE; return G.t >= sh.s * 60 && G.t < sh.e * 60; }
function dutyAt(d, h) { return shPeople().filter(id => { const sh = shiftOf(id); return sh && workDays(id).indexOf(d) >= 0 && h >= sh.s && h < sh.e; }).length; }
/* 客量系數：有人睇舖嘅營業鐘數人流 ÷ 標準（11:00–20:00、星期一至六），開長咗唔係成比例加（0.6 次方） */
function coverRaw() {
  const H = G.hrs; let B = 0, C = 0, gap = 0;
  for (let d = 0; d < 7; d++) for (let h = HR_MIN; h < HR_MAX; h++) { const w = hw(d, h); if (d !== 6 && h >= 11 && h < 20) B += w; if (isOpenDay(d) && h >= H.o && h < H.c) { if (dutyAt(d, h) > 0) C += w; else gap += w; } }
  return { B: B, C: C, gap: gap };
}
function coverF() { const r = coverRaw(); return Math.pow(Math.max(0.05, r.C / Math.max(0.01, r.B)), 0.6); }
function openHrsWeek() { return (G.hrs.c - G.hrs.o) * openDays().length; }
/* 冇人睇舖嘅鐘（攞平日同週末各一日做例） */
function gapHours() { const a = []; [0, 5, 6].forEach(d => { if (!isOpenDay(d)) return; for (let h = G.hrs.o; h < G.hrs.c; h++) if (!dutyAt(d, h)) a.push([d, h]); }); return a; }

/* ---------- 士氣：排班辛苦程度 ---------- */
function shStrain(p) {
  const sh = p.sh; if (!sh) return 0; const h = shHours(sh);
  return Math.max(0, h - 48) * 1.0 + (sh.dw >= 7 ? 4 : sh.dw >= 6 ? 1.5 : 0) + (sh.e >= 22 ? 2 : sh.e >= 21 ? 1 : 0) + (sh.s <= 8 ? 1 : 0) + (p.h0 && h > p.h0 ? 0.5 * (h - p.h0) : 0) - (h <= 40 ? 1 : 0);
}
function moraleTarget() { const L = G.s.staff; if (!L.length) return 70; ensureShifts(); const a = L.reduce((x, p) => x + shStrain(p), 0) / L.length; return clamp(72 - 2 * a, 20, 85); }
function moraleF() { const m = G.morale === undefined ? 70 : G.morale; return m < 55 ? 0.85 + 0.15 * m / 55 : 1; }
moraleWeek = function () {
  if (!G.s.staff.length) return; G.morale = G.morale === undefined ? 70 : G.morale; const T = moraleTarget(); G.morale += (T - G.morale) * 0.15;
  if (T < 55) glog('人手', '排班太辛苦（士氣目標 ' + T.toFixed(0) + '）：' + G.s.staff.filter(p => shStrain(p) > 4).map(p => p.name).join('、') + ' 做得好攰。', 0);
  if (G.morale < 50) G.s.rep = clamp(G.s.rep - 0.1, 5, 98);
  if (G.morale < 40 && gr() < 0.25) { const L = G.s.staff.filter(p => !(p.train > 0)).sort((a, b) => shStrain(b) - shStrain(a)); if (L.length) { const p = L[0]; dismissQuiet(p.name); staffLog(p.name, '自己辭職'); G.s.rep = clamp(G.s.rep - 0.3, 5, 98); glog('人手', p.name + ' 頂唔順咁長嘅更，辭職走咗。', 1); } }
};

/* ---------- 每星期一：套用營業時間同排班 ---------- */
function shApply() {
  if (G.hrsN) { G.hrs = G.hrsN; delete G.hrsN; } if (G.openWN) { G.openW = G.openWN; delete G.openWN; G.days = G.openW.filter(x => x).length; } applyHours(); ensureShifts();
  shPeople().forEach(id => { const sh = shiftOf(id); if (sh && sh.wd) sh.dw = workDays(id).length; });
  G.s.staff.forEach(p => { p.h = shHours(p.sh); });
  G.s.ownerH = shHours(G.ownSh); G.s.hrsF = coverF(); G.s.hrsU = openHrsWeek() / 54;
}
const startWeek0s = startWeek;
startWeek = function () { if (G && G.s && !G.demo) shApply(); return startWeek0s.apply(this, arguments); };
const loadGame0s = loadGame;
loadGame = function () { const r = loadGame0s.apply(this, arguments); if (r && G && G.s) { applyHours(); ensureShifts(); } return r; };
const newGame0s = newGame;
newGame = function () { OPEN = 11 * 60; CLOSE = 20 * 60; return newGame0s.apply(this, arguments); };
/* 客人只會喺營業時間、而且有人返工嘅鐘入舖 */
rlArrive = function (d) {
  const L = []; for (let h = OPEN / 60; h < CLOSE / 60; h++) L.push([h, dutyAt(d % 7, h) ? hw(d, h) : 0]);
  let s = L.reduce((a, x) => a + x[1], 0); if (s <= 0) { L.forEach(x => { x[1] = hw(d, x[0]); }); s = L.reduce((a, x) => a + x[1], 0); }
  let q = gr() * s; for (const x of L) { q -= x[1]; if (q <= 0) return x[0] * 60 + 5 + gr() * 50; } return OPEN + 5;
};
/* 未返工、收咗工都當唔喺度 */
const offNow0s = offNow;
offNow = function (id) { const o = offNow0s(id); if (o) return o; if (!G.s || G.demo) return ''; const sh = shiftOf(id); if (!sh || !isOpenDay(G.day)) return ''; return G.t < sh.s * 60 ? '未返工' : G.t >= sh.e * 60 ? '收咗工' : ''; };
/* 減鐘：合約時數同排班一齊減 */
const cutHours0s = cutHours;
cutHours = function (name) { const p = G.s.staff.find(x => x.name === name); const h0 = p ? p.h : 0; cutHours0s(name); if (p && p.h !== h0) { p.h0 = p.h; ensureShifts(); p.sh.dw = Math.max(1, Math.min(p.sh.dw, Math.ceil(p.h / Math.max(1, shDaily(p.sh))))); } };

/* ---------- 介面：員工 → 排班同營業時間 ---------- */
const WDN = ['一', '二', '三', '四', '五', '六', '日'];
function shiftHTML() {
  ensureShifts(); const H = G.hrsN || G.hrs, pend = !!G.hrsN, r = coverRaw(), F = coverF();
  const stp = (act, v, lab, dis1, dis2) => '<span class="shs"><button class="mini" data-act="' + act + '" data-v="' + v + ':-1"' + (dis1 ? ' disabled' : '') + '>−</button><b class="num">' + lab + '</b><button class="mini" data-act="' + act + '" data-v="' + v + ':1"' + (dis2 ? ' disabled' : '') + '>+</button></span>';
  let o = '<h4>營業時間</h4><div class="shgrid"><div><span>開舖</span>' + stp('hrsO', 'o', H.o + ':00', H.o <= HR_MIN, H.o >= H.c - 6) + '</div><div><span>收舖</span>' + stp('hrsO', 'c', H.c + ':00', H.c <= H.o + 6, H.c >= HR_MAX) + '</div><div><span>營業日</span>' + openDaysHTML() + '</div></div>';
  o += '<p class="hint">' + (pend ? '新營業時間下個星期一生效。' : '改咗之後下個星期一生效。') + '每週營業 ' + ((H.c - H.o) * openDays().length) + ' 個鐘（標準 54）；按人流估計新客 ×' + F.toFixed(2) + '（' + H.o + ':00 前同 ' + H.c + ':00 後嘅客唔會嚟，冇人返工嗰啲鐘都接唔到客）；水電 ×' + (openHrsWeek() / 54).toFixed(2) + '。人流權重係估算：平日食晏同 6 至 8 點最多人，週末下晝多。</p>';
  /* 每個鐘有幾多人返工（平日、星期六） */
  o += '<h4>邊個鐘有人睇舖</h4><div class="shcov">' + [0, 5].concat(isOpenDay(6) ? [6] : []).map(d => '<div class="shrow"><span>星期' + WDN[d] + '</span>' + (function () { let x = ''; for (let h = HR_MIN; h < HR_MAX; h++) { const op = h >= H.o && h < H.c, n = dutyAt(d, h); x += '<i class="' + (!op ? 'cl' : n ? 'on n' + Math.min(3, n) : 'gap') + '" title="' + h + ':00 ' + (!op ? '未開舖' : n + ' 人返工') + '">' + (op && !n ? '!' : n || '') + '</i>'; } return x; })() + '</div>').join('') + '<div class="shrow shax"><span></span>' + (function () { let x = ''; for (let h = HR_MIN; h < HR_MAX; h++) x += '<i>' + (h % 2 ? '' : h) + '</i>'; return x; })() + '</div></div>';
  if (r.gap > 0.01) o += '<p class="hint neg">有啲營業時間冇人返工（紅色「!」），嗰啲鐘嘅客會走，新客少咗。</p>';
  /* 每個人嘅更 */
  const T = moraleTarget(), M = G.morale === undefined ? 70 : G.morale;
  o += '<h4>排班</h4><div class="shtab">';
  shPeople().forEach(id => {
    const p = id === 'owner' ? null : G.s.staff.find(x => x.name === id), sh = shiftOf(id), hrs = shHours(sh), ot = p && p.h0 && hrs > p.h0 ? hrs - p.h0 : 0, st = p ? shStrain(Object.assign({}, p, { h: hrs })) : 0;
    const role = !p ? '老闆' : p.role === 'tech' ? (p.board ? '板級師傅' : '維修師傅') : p.role === 'onsite' ? '上門' : p.fix ? '前台兼維修' : '前台';
    const wd = workDays(id).map(d => WDN[d]).join('');
    o += '<div class="shr"><div class="shn"><b>' + (p ? p.name : '你') + '</b><em>' + role + ' · 星期' + wd + '</em><span class="num">每週 ' + hrs + ' 個鐘' + (p && p.h0 ? '（合約 ' + p.h0 + (ot ? '，加班 ' + ot + ' 個鐘約 ' + fmt$(Math.round(p.pay ? p.pay * ot / p.h0 : 0)) + '／月' : '') + '）' : (hrs > 60 ? '（好長，小心身體）' : '')) + '</span><span class="tag ' + (st > 4 ? 'neg' : st > 1.5 ? 'warn' : 'pos') + '">' + (!p ? '老闆' : st > 4 ? '好辛苦' : st > 1.5 ? '有啲攰' : '正常') + '</span></div>' +
      '<div class="shc"><span class="shp"><label>上班</label>' + stp('shS', id, sh.s + ':00', sh.s <= 7, sh.s >= sh.e - 3) + '</span><span class="shp"><label>落班</label>' + stp('shE', id, sh.e + ':00', sh.e <= sh.s + 3, sh.e >= HR_MAX) + '</span><span class="shp shwd"><label>返工日</label>' + wdHTML(id) + '<em>' + workDays(id).length + ' 日' + (id !== 'owner' && workDays(id).length >= 7 ? '，冇休息日（《僱傭條例》每 7 日要有 1 日）' : '') + '</em></span></div></div>';
      '<span class="num">' + hrs + ' 個鐘' + (p && p.h0 ? '<em>合約 ' + p.h0 + (ot ? ' · 加班 ' + ot + '（約 ' + fmt$(Math.round(p.pay ? p.pay * ot / p.h0 : 0)) + '／月）' : '') + '</em>' : '<em>' + (hrs > 60 ? '好長，小心身體' : '') + '</em>') + '</span><span class="' + (st > 4 ? 'neg' : st > 1.5 ? 'warn' : 'pos') + '">' + (!p ? '—' : st > 4 ? '好辛苦' : st > 1.5 ? '有啲攰' : '正常') + '</span></div>';
  });
  o += '</div><p class="hint">每日做（落班 − 上班）個鐘，6 個鐘或以上扣 1 個鐘食飯。可以早過開舖返、遲過收舖走（做埋手尾），但客人只會喺營業時間嚟。月薪員工排多過合約時數，按時薪計加班錢；時薪員工按排班時數出糧。改排班即刻影響邊個喺度，引擎嘅人手鐘數下個星期一更新。</p>';
  o += '<h4>士氣</h4><div class="shm"><b class="num">' + M.toFixed(0) + '</b><span class="pb"><i style="width:' + clamp(M, 0, 100).toFixed(0) + '%"></i></span><span>照而家排班，士氣會慢慢行去 <b>' + T.toFixed(0) + '</b></span></div><p class="hint">一星期做多過 48 個鐘、返 6 日（7 日更辛苦）、做到 21:00 後、8:00 或之前返、加班，都會令士氣跌；做 40 個鐘或以下會升。士氣低過 55 做嘢慢少少，低過 50 口碑慢慢跌，低過 40 最辛苦嗰個有機會辭職。數字係遊戲設定。</p>';
  return o;
}
ACT.hrsO = v => { const p = v.split(':'), H = Object.assign({}, G.hrsN || G.hrs); H[p[0]] = clamp(H[p[0]] + +p[1], HR_MIN, HR_MAX); if (H.c - H.o < 6) return; G.hrsN = H; if (H.o === G.hrs.o && H.c === G.hrs.c) delete G.hrsN; };
ACT.shS = v => { const i = v.lastIndexOf(':'), id = v.slice(0, i), d = +v.slice(i + 1), sh = shiftOf(id); if (!sh) return; sh.s = clamp(sh.s + d, 7, sh.e - 3); shTouch(id); };
ACT.shE = v => { const i = v.lastIndexOf(':'), id = v.slice(0, i), d = +v.slice(i + 1), sh = shiftOf(id); if (!sh) return; sh.e = clamp(sh.e + d, sh.s + 3, HR_MAX); shTouch(id); };
ACT.shD = v => { const i = v.lastIndexOf(':'), id = v.slice(0, i), d = +v.slice(i + 1), sh = shiftOf(id); if (!sh) return; sh.dw = clamp(sh.dw + d, 1, openDays().length); shTouch(id); };
function shTouch(id) { if (G.abs) { if (!worksDay(id, G.day)) G.abs[id] = '休息日'; else if (G.abs[id] === '休息日') delete G.abs[id]; } }   /* 休息日即刻跟新排班 */
(function () {
  const subs0 = PDEF.staff.subs; PDEF.staff.subs = () => { const a = subs0(); a.splice(1, 0, ['shift', '排班同營業時間', (G.hrsN || G.hrs || { o: 11, c: 20 }).o + '–' + (G.hrsN || G.hrs || { o: 11, c: 20 }).c]); return a; };
  const body0 = PBODY.staff; PBODY.staff = function () { if (PANEL.sub === 'shift') return shiftHTML(); return body0.apply(this, arguments); };
})();

/* v1.9.16 營業日：星期一至日逐日揀；每個人揀星期幾返工 */
function openW() { return G.openW || [0, 1, 2, 3, 4, 5, 6].map(d => d < 6 || G.days === 7 ? 1 : 0); }
function openDaysHTML() {
  const W = G.openWN || openW(), n = W.filter(x => x).length;
  return '<span class="seg wdseg">' + WDN.map((x, d) => '<button data-act="openDay" data-v="' + d + '" aria-pressed="' + !!W[d] + '">' + x + '</button>').join('') + '</span><em class="wdn">' + n + ' 日' + (G.openWN ? '（下星期一生效）' : '') + '</em>';
}
ACT.openDay = v => { const d = +v, W = (G.openWN || openW()).slice(); W[d] = W[d] ? 0 : 1; if (!W.some(x => x)) return; G.openWN = W; const C = openW(); if (W.every((x, i) => !!x === !!C[i])) delete G.openWN; };
function wdHTML(id) {
  const O = openDays(), wd = workDays(id);
  return '<span class="seg wdseg sm">' + WDN.map((x, d) => '<button data-act="shWd" data-v="' + id + ':' + d + '" aria-pressed="' + (wd.indexOf(d) >= 0) + '"' + (O.indexOf(d) < 0 ? ' disabled title="唔開舖"' : '') + '>' + x + '</button>').join('') + '</span>';
}
ACT.shWd = v => {
  const i = v.lastIndexOf(':'), id = v.slice(0, i), d = +v.slice(i + 1), sh = shiftOf(id); if (!sh) return;
  if (!sh.wd) { const L = workDays(id); sh.wd = [0, 1, 2, 3, 4, 5, 6].map(x => L.indexOf(x) >= 0 ? 1 : 0); }
  sh.wd[d] = sh.wd[d] ? 0 : 1; if (!openDays().some(x => sh.wd[x])) { sh.wd[d] = 1; return; }
  sh.dw = workDays(id).length; shTouch(id);
};
