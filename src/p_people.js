/* =====================================================================
   v1.9.12 每個人嘅士氣、特質、關係（p_cust.js 之後載入）
   - 士氣：每人一個數（用返 p.mood），每週向自己嘅目標行：排班辛苦程度、特質、同同事同老闆嘅關係。
     全店士氣 G.morale＝大家平均；事件改 G.morale 會平均分落每個人（morSync）。
   - 特質：每人兩個，各自影響唔同範疇（速度、質素、客人、出勤、士氣、人際、去留、學習、作息）。
     新請嘅人一開始唔知，做兩至六個星期先慢慢睇得出（效果一開始已經生效）。
   - 關係：每兩個人一個數（−50 至 +50），同老闆都有。同更做得多會熟；開心果、獨行俠、口直會影響。
     好朋友同更做嘢快啲；唔妥嘅同更會嗌交；同老闆關係差容易辭職。
   全部數字係遊戲設定。
   ===================================================================== */
const TRAITS = {
  quick:   { n: '手快', a: '速度', d: '維修快一成', g: 1 },
  slow:    { n: '慢手慢腳', a: '速度', d: '維修慢 8%' },
  careful: { n: '細心', a: '質素', d: '經手嘅單返修少四成', g: 1 },
  sloppy:  { n: '粗心', a: '質素', d: '經手嘅單多啲返修' },
  warm:    { n: '好招呼', a: '客人', d: '客人鍾意，口碑每週慢慢加', g: 1 },
  blunt:   { n: '口直', a: '客人', d: '間中講嘢得罪客（口碑 −0.3），同事關係都升得慢' },
  punct:   { n: '準時可靠', a: '出勤', d: '病假少一半，唔會遲到', g: 1 },
  late:    { n: '成日遲到', a: '出勤', d: '約兩成日子遲 15 至 40 分鐘返工' },
  sickly:  { n: '體弱', a: '出勤', d: '病假多一倍' },
  sunny:   { n: '樂天', a: '士氣', d: '士氣目標 +8', g: 1 },
  moody:   { n: '易灰心', a: '士氣', d: '士氣目標 −6，跌起上嚟快啲' },
  joker:   { n: '開心果', a: '人際', d: '同更嘅人關係升得快，其他人士氣 +2', g: 1 },
  loner:   { n: '獨行俠', a: '人際', d: '關係升得慢，唔會幫其他人做排緊嘅單' },
  loyal:   { n: '忠心', a: '去留', d: '辭職機會少七成', g: 1 },
  hunting: { n: '騎牛搵馬', a: '去留', d: '辭職機會多一倍半' },
  learner: { n: '鍾意學嘢', a: '學習', d: '轉型培訓快兩個星期', g: 1 },
  owl:     { n: '夜貓', a: '作息', d: '夜更唔覺辛苦，10 點前返工就好辛苦' },
  lark:    { n: '早鳥', a: '作息', d: '早更唔覺辛苦，做到 8 點後就好辛苦' }
};
const TR_X = [['quick', 'slow'], ['careful', 'sloppy'], ['warm', 'blunt'], ['punct', 'late'], ['punct', 'sickly'], ['sunny', 'moody'], ['joker', 'loner'], ['loyal', 'hunting'], ['owl', 'lark']];
function trPick() {
  const K = Object.keys(TRAITS), a = [];
  while (a.length < 2) { const k = K[Math.floor(gr() * K.length)]; if (a.indexOf(k) >= 0 || TR_X.some(x => x.indexOf(k) >= 0 && x.some(y => y !== k && a.indexOf(y) >= 0))) continue; a.push(k); }
  return a;
}
/* 補齊每個人嘅資料：舊員工（冇入職週）當做咗好耐，特質已知 */
function ppl(p) {
  persona(p);
  if (!p.tr) p.tr = trPick();
  if (p.hw === undefined) p.hw = -99;
  if (!p.trW) { const h = hashN(p.name + 't'); p.trW = [p.hw + 2 + h % 2, p.hw + 4 + h % 3]; }
  return p;
}
function hasTr(p, k) { return !!(p && p.tr && p.tr.indexOf(k) >= 0); }
/* 未睇得出嘅特質，喺士氣拆解只寫「未知性格」，唔好劇透 */
function trL(p, k) { const i = p.tr.indexOf(k); return i >= 0 && trSeen(p, i) ? TRAITS[k].n : '未知性格'; }
function trSeen(p, i) { return G.s.week >= p.trW[i]; }
function pplOf(id) { if (id === 'owner') return null; const p = G.s.staff.find(x => x.name === id); return p ? ppl(p) : null; }

/* ---------- 關係 ---------- */
function relK(a, b) { return a < b ? a + '|' + b : b + '|' + a; }
function rel(a, b) {
  const R = G.rel = G.rel || {}, k = relK(a, b);
  if (R[k] === undefined) { const h = hashN(k); R[k] = a === 'owner' || b === 'owner' ? 6 + h % 10 : h % 17 - 5; }
  return R[k];
}
function relAdd(a, b, d) { const R = G.rel = G.rel || {}, k = relK(a, b); rel(a, b); R[k] = clamp(R[k] + d, -50, 50); }
/* 兩個人夾唔夾（固定，−0.6 至 1.2）：大部分同更做耐會熟，少數愈做愈唔妥 */
function relChem(a, b) { return (hashN(relK(a, b) + 'c') % 19) / 10 - 0.6; }
function relLab(v) { return v >= 25 ? ['好朋友', 'pos'] : v >= 8 ? ['合得嚟', 'pos'] : v > -8 ? ['普通', ''] : v > -25 ? ['唔啱傾', 'warn'] : ['唔妥', 'neg']; }
/* 兩個人每週一齊返工幾多個鐘 */
function ovH(a, b) {
  const A = shiftOf(a), B = shiftOf(b); if (!A || !B) return 0;
  const h = Math.max(0, Math.min(A.e, B.e) - Math.max(A.s, B.s)); if (!h) return 0;
  const wb = workDays(b); return h * workDays(a).filter(d => wb.indexOf(d) >= 0).length;
}

/* ---------- 士氣 ---------- */
/* 事件、培訓、減鐘、請人走改 G.morale：差額平均分落每個人；之後 G.morale＝大家平均 */
function morSync() {
  if (!G || !G.s) return; const L = G.s.staff; L.forEach(ppl); if (!L.length) return;
  if (G._mL !== undefined && G.morale !== undefined && Math.abs(G.morale - G._mL) > 1e-6) { const d = G.morale - G._mL; L.forEach(p => { p.mood = clamp(p.mood + d, 0, 100); }); }
  G.morale = L.reduce((a, p) => a + p.mood, 0) / L.length; G._mL = G.morale;
}
const shStrain0p = shStrain;
shStrain = function (p) {
  let s = shStrain0p(p); const sh = p && p.sh; if (!sh) return s;
  if (hasTr(p, 'owl')) s += (sh.s < 10 ? 2 : 0) - (sh.e >= 22 ? 2 : sh.e >= 21 ? 1 : 0);
  if (hasTr(p, 'lark')) s += (sh.e > 20 ? 1.5 : 0) - (sh.s <= 8 ? 1 : 0);
  return Math.max(0, s);
};
function morParts(p) {
  ppl(p); const others = G.s.staff.filter(x => x !== p), P = [['排班', 72 - 2 * shStrain(p) - 72]];
  if (hasTr(p, 'sunny')) P.push([trL(p, 'sunny'), 8]); if (hasTr(p, 'moody')) P.push([trL(p, 'moody'), -6]);
  if (others.length) { const w = others.map(x => Math.max(0.2, ovH(p.name, x.name) / 40)), tw = w.reduce((a, x) => a + x, 0), av = others.reduce((a, x, i) => a + rel(p.name, x.name) * w[i], 0) / tw; P.push(['同事', clamp(av / 5, -8, 8)]); }
  P.push(['同你', clamp(rel('owner', p.name) / 8, -5, 5)]);
  const jk = others.filter(x => hasTr(x, 'joker')); if (jk.length) P.push([jk.every(x => ppl(x) && trSeen(x, x.tr.indexOf('joker'))) ? '開心果同事' : '同事性格', 2 * jk.length]);
  if (p.att === 'worried' && !G.promise && ['reply', 'intake'].reduce((a, k) => a + lvlOf(G.s, k), 0) >= 3 && p.role === 'admin') P.push(['驚被 AI 取代', -6]);
  return P;
}
function morTarget(p) { return clamp(72 + morParts(p).reduce((a, x) => a + x[1], 0), 15, 92); }
moraleTarget = function () { const L = G.s.staff; if (!L.length) return 70; ensureShifts(); return L.reduce((a, p) => a + morTarget(p), 0) / L.length; };
function moodOf(id) { const p = pplOf(id); return p ? p.mood : 70; }
moraleF = function (id) { morSync(); const m = id && id !== 'owner' ? moodOf(id) : (G.morale === undefined ? 70 : G.morale); return m < 55 ? 0.85 + 0.15 * m / 55 : 1; };
/* 速度：特質、好朋友同更、唔妥同更（每日計一次） */
function pplSpeed(id) {
  const p = pplOf(id); if (!p) return 1; const C = G._spd = G._spd && G._spd.d === G.day && G._spd.w === G.s.week ? G._spd : { d: G.day, w: G.s.week, m: {} };
  if (C.m[id] !== undefined) return C.m[id];
  let f = hasTr(p, 'quick') ? 1.1 : hasTr(p, 'slow') ? 0.92 : 1;
  const co = ['owner'].concat(G.s.staff.map(x => x.name)).filter(x => x !== id && ovH(id, x) > 0);
  if (co.some(x => rel(id, x) >= 25)) f *= 1.03; if (co.some(x => rel(id, x) <= -25)) f *= 0.96;
  return C.m[id] = f;
}
/* 部署 AI 嘅反應：aiReact 已經逐個人改心情，唔好再經全店數加多一次 */
const aiReact0p = aiReact;
aiReact = function () { morSync(); const r = aiReact0p.apply(this, arguments); G.morale = G._mL; morSync(); return r; };
/* 舊版每週心情返去 70、驚被取代辭職：改由 moraleWeek 逐個人計 */
personaWeek = function () { G.s.staff.forEach(ppl); G.s.adoptF = adoptF(); };

moraleWeek = function () {
  morSync(); const L = G.s.staff; if (!L.length) return; ensureShifts();
  /* 1. 關係 */
  for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) {
    const a = L[i], b = L[j], ov = ovH(a.name, b.name) / 40;
    let d = ov > 0 ? 2.2 * Math.min(1.2, ov) * relChem(a.name, b.name) : -0.3 * Math.sign(rel(a.name, b.name));
    if (d > 0 && (hasTr(a, 'loner') || hasTr(b, 'loner'))) d *= 0.4;
    if (ov > 0 && (hasTr(a, 'joker') || hasTr(b, 'joker'))) d += 1.5;
    if (ov > 0 && (hasTr(a, 'blunt') || hasTr(b, 'blunt'))) d -= 1.2;
    if (a.mood < 45 && b.mood < 45) d -= 1;
    relAdd(a.name, b.name, d + (gr() - 0.5) * 2.5);
  }
  L.forEach(p => {
    let d = ovH('owner', p.name) > 0 ? 0.4 : 0;
    if (p.h0 && p.h > p.h0 + 2) d -= 1; if (shStrain(p) > 4) d -= 1; if (hasTr(p, 'blunt')) d -= 0.3;
    relAdd('owner', p.name, d + (gr() - 0.5) * 1.5);
  });
  /* 嗌交：唔妥嘅兩個人同更 */
  for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) {
    const a = L[i], b = L[j]; if (rel(a.name, b.name) > -25 || !ovH(a.name, b.name) || gr() > 0.2) continue;
    a.mood = clamp(a.mood - 5, 0, 100); b.mood = clamp(b.mood - 5, 0, 100); relAdd(a.name, b.name, -2);
    const front = a.role === 'admin' || b.role === 'admin'; if (front) G.s.rep = clamp(G.s.rep - 0.1, 5, 98);
    glog('人手', a.name + ' 同 ' + b.name + ' 喺舖頭嗌交（' + pick(['為咗邊個執枱', '為咗邊個接嗰張急單', '為咗冷氣開幾度', '為咗工具用完唔放返']) + '）' + (front ? '，客人喺櫃枱聽到。口碑 −0.1。' : '。') + '可以將佢哋排去唔同更。', 1);
  }
  /* 2. 士氣向目標行 */
  L.forEach(p => { const T = morTarget(p), k = hasTr(p, 'moody') && T < p.mood ? 0.25 : 0.15; p.mood = clamp(p.mood + (T - p.mood) * k, 0, 100); });
  /* 3. 特質慢慢睇得出 */
  L.forEach(p => [0, 1].forEach(i => { if (G.s.week === p.trW[i]) { const T = TRAITS[p.tr[i]]; glog('人手', p.name + ' 做咗 ' + (G.s.week - p.hw) + ' 個星期，你發覺佢「' + T.n + '」（' + T.a + '）：' + T.d + '。', 0); } }));
  /* 4. 對客人嘅影響 */
  let fr = 0; L.forEach(p => {
    if (p.role === 'admin' && p.mood < 50) fr++;
    if (hasTr(p, 'warm')) G.s.rep = clamp(G.s.rep + (p.role === 'admin' ? 0.03 : 0.02), 5, 98);
    if (hasTr(p, 'blunt') && gr() < 0.08) { G.s.rep = clamp(G.s.rep - 0.3, 5, 98); glog('人手', p.name + ' 同客人講嘢太直（' + pick(['「你自己跌爛嘅，唔關我事」', '「呢部咁舊，整嚟做乜」', '「你睇唔明就唔好問咁多」']) + '），客人唔開心。口碑 −0.3。', 1); }
  });
  if (fr) G.s.rep = clamp(G.s.rep - 0.1 * Math.min(2, fr), 5, 98);
  /* 5. 辭職：每週最多一個 */
  const adm = ['reply', 'intake'].reduce((a, k) => a + lvlOf(G.s, k), 0);
  const Q = L.filter(p => !(p.train > 0)).map(p => {
    let q = p.mood < 40 ? 0.04 + (40 - p.mood) * 0.006 : hasTr(p, 'hunting') ? 0.006 : 0;
    if (hasTr(p, 'loyal')) q *= 0.3; if (hasTr(p, 'hunting')) q *= 2.5;
    const r = rel('owner', p.name); if (r < -15) q *= 1.8; else if (r > 20) q *= 0.5;
    if (p.att === 'worried' && adm >= 3 && !G.promise) q *= 1.5;
    return [p, q];
  }).filter(x => x[1] > 0 && gr() < x[1]);
  if (Q.length) {
    const p = Q[0][0], r = rel('owner', p.name), why = hasTr(p, 'hunting') && p.mood >= 40 ? '搵到第二份工' : r < -15 ? '同你唔夾' : p.att === 'worried' && adm >= 3 ? '擔心被 AI 取代' : shStrain(p) > 4 ? '頂唔順咁長嘅更' : '做得唔開心';
    dismissQuiet(p.name); staffLog(p.name, '自己辭職（' + why + '）'); G.s.rep = clamp(G.s.rep - 0.3, 5, 98);
    glog('人手', p.name + ' ' + why + '，遞信辭職（士氣 ' + Math.round(p.mood) + '）。', 1);
  }
  const lowT = L.filter(p => shStrain(p) > 4); if (lowT.length) glog('人手', '排班太辛苦：' + lowT.map(p => p.name).join('、') + ' 做得好攰。', 0);
  G._mL = undefined; morSync();
};

/* ---------- 特質嘅其他效果 ---------- */
/* 質素：粗心、士氣低嘅師傅多啲返修；細心少啲 */
const finishTicket0p = finishTicket;
finishTicket = function (t) {
  const who = t && t.who, r = finishTicket0p.apply(this, arguments), p = who ? pplOf(who) : null;
  if (p && t.price > 0 && !t.back && !t.biz) {
    if (!t.redo && gr() < (hasTr(p, 'sloppy') ? 0.05 : 0) + (p.role !== 'admin' && p.mood < 45 ? 0.03 : 0)) { t.redo = 1; t.rc = hasTr(p, 'sloppy') ? 'sloppy' : 'mood'; }
    if (t.redo && hasTr(p, 'careful') && gr() < 0.4) t.redo = 0;
  }
  return r;
};
/* 人際：獨行俠唔幫手 */
const tkSteal0p = tkSteal;
tkSteal = function (w) { const p = pplOf(w.id); if (p && hasTr(p, 'loner')) return null; return tkSteal0p.apply(this, arguments); };
/* 學習：轉型培訓快兩週；老闆關係 +6 */
const retrain0p = retrain;
retrain = function (name) { const p = G.s.staff.find(x => x.name === name), t0 = p ? p.train : 0; const r = retrain0p.apply(this, arguments); if (p && p.train > 0 && !(t0 > 0)) { relAdd('owner', name, 6); if (hasTr(ppl(p), 'learner')) p.train = Math.max(2, p.train - 2); } return r; };
const cutHours0p = cutHours;
cutHours = function (name) { const r = cutHours0p.apply(this, arguments); if (G.s.staff.some(x => x.name === name)) relAdd('owner', name, -12); return r; };
const dismiss0p = dismiss;
dismiss = function (name) { const had = G.s.staff.some(x => x.name === name), r = dismiss0p.apply(this, arguments); if (had) G.s.staff.forEach(p => relAdd('owner', p.name, G.promise ? -10 : -4)); return r; };
const talk0p = talk;
talk = function (name) { const p = G.s.staff.find(x => x.name === name), w0 = p ? p.talkW : 0, r = talk0p.apply(this, arguments); if (p && p.talkW !== w0) relAdd('owner', name, 6); return r; };
/* 出勤：遲到（每日擲一次） */
function pplLate() {
  if (G.lateD === G.day) return; G.lateD = G.day; G.lateM = {};
  if (!isOpenDay(G.day) || G.demo) return;
  G.s.staff.forEach(p => { ppl(p); if (hasTr(p, 'late') && !(G.abs && G.abs[p.name]) && worksDay(p.name, G.day) && gr() < 0.2) { const m = 15 + Math.floor(gr() * 26); G.lateM[p.name] = m; glog('人手', p.name + ' 今日遲咗 ' + m + ' 分鐘返工（' + pick(['巴士塞車', '瞓過龍', '話港鐵壞車', '冇講原因']) + '）。', 0); } });
}
const onShift0p = onShift;
onShift = function (id) { const r = onShift0p(id); if (!r || id === 'owner' || !G.s) return r; pplLate(); const m = G.lateM && G.lateM[id], sh = shiftOf(id); return !(m && sh && G.t < sh.s * 60 + m); };
const offNow0p = offNow;
offNow = function (id) { const o = offNow0p(id); if (o || id === 'owner' || !G.s || G.demo) return o; pplLate(); const m = G.lateM && G.lateM[id], sh = shiftOf(id); return m && sh && G.t >= sh.s * 60 && G.t < sh.s * 60 + m ? '遲到' : ''; };
/* 請人：CV 已經有特質（未知），入職週記低 */
const genCands0p = genCands;
genCands = function () { const r = genCands0p.apply(this, arguments); (G.cands || []).forEach(c => { if (!c.tr) c.tr = trPick(); }); return r; };
const hire0p = hire;
hire = function (i) { const c = G.cands[i], n = G.pending.length, r = hire0p.apply(this, arguments); if (c && G.pending.length > n) { const p = G.pending[G.pending.length - 1]; p.tr = c.tr || trPick(); p.hw = G.s.week + 1; p.mood = 72; delete p.trW; } return r; };

/* ---------- 3D：唔喺更嘅人唔喺舖頭 ---------- */
const update3D0p = update3D;
update3D = function (dt, run) {
  const r = update3D0p(dt, run);
  if (typeof G !== 'undefined' && G && G.s && MODE === 'game' && W3.bench) {
    const here = id => onShift(id) && !offNow(id);
    for (const id in W3.bench) { const b = W3.bench[id]; if (b.fig) b.fig.g.visible = here(id); }
    if (W3.adminFigs) { const A = G.s.staff.filter(p => p.role === 'admin').slice(0, 3); W3.adminFigs.forEach((f, i) => { f.g.visible = !!A[i] && here(A[i].name); }); }
  }
  return r;
};

/* ---------- 介面 ---------- */
function moodTag(m) { return m < 40 ? ['好低', 'neg'] : m < 55 ? ['偏低', 'warn'] : m >= 75 ? ['好', 'pos'] : ['正常', '']; }
function trChips(p, cand) {
  return p.tr.map((k, i) => {
    const T = TRAITS[k];
    if (cand || !trSeen(p, i)) return '<span class="trc unk" title="新人要請返嚟做一段時間先睇得出">特質 ？' + (cand ? '' : ' · 再做 ' + Math.max(1, p.trW[i] - G.s.week) + ' 週先知') + '</span>';
    return '<span class="trc ' + (T.g ? 'g' : 'b') + '" title="' + T.d + '"><em>' + T.a + '</em>' + T.n + '</span>';
  }).join('');
}
function relChips(p) {
  const L = [['owner', '你']].concat(G.s.staff.filter(x => x !== p).map(x => [x.name, x.name]));
  return '<div class="relr"><span>關係</span>' + L.map(x => { const v = rel(p.name, x[0]), l = relLab(v); return '<span class="rel ' + l[1] + '" title="' + Math.round(v) + '">同' + x[1] + ' ' + l[0] + '</span>'; }).join('') + '</div>';
}
personaChip = function (p) {
  const cand = !G.s.staff.some(x => x === p) && !G.pending.some(x => x === p);
  if (cand) { persona(p); if (!p.tr) p.tr = trPick(); return '<div class="pchips"><span class="chip">擅長' + SPECN[p.spec] + '</span><span class="chip ' + (p.att === 'resist' || p.att === 'worried' ? 'warnc' : 'okc') + '">' + ATT[p.att].n + '</span>' + trChips(p, 1) + '</div><span class="hint">特質面試睇唔出，請返嚟做兩至六個星期先知。</span>'; }
  if (G.pending.some(x => x === p)) return '';
  ppl(p); morSync(); const m = p.mood, t = moodTag(m), T = morTarget(p), A = ATT[p.att];
  return '<div class="pchips"><span class="chip">擅長' + SPECN[p.spec] + '</span><span class="chip ' + (p.att === 'resist' || p.att === 'worried' ? 'warnc' : 'okc') + '">' + A.n + '</span>' + trChips(p) + '</div>' +
    '<div class="moodr"><span>士氣</span><span class="pb"><i class="' + (m < 40 ? 'red' : m < 55 ? 'yel' : '') + '" style="width:' + clamp(m, 0, 100).toFixed(0) + '%"></i></span><b class="num">' + Math.round(m) + '</b><span class="tag ' + t[1] + '">' + t[0] + '</span><span class="hint">會行去 ' + Math.round(T) + '（' + morParts(p).filter(x => Math.abs(x[1]) >= 0.5).map(x => x[0] + ' ' + (x[1] > 0 ? '+' : '') + Math.round(x[1])).join('、') + '）</span></div>' + relChips(p);
};
const MOOD_HELP = '<p class="hint">士氣係每個人自己一個數，影響唔同範疇：<b>速度</b>（低過 55 做嘢慢，最多慢 15%）；<b>去留</b>（低過 40 有機會辭職，同你關係差、騎牛搵馬更易走）；<b>客人</b>（前台士氣低過 50 口碑慢慢跌）；<b>質素</b>（師傅士氣低過 45 多啲返修）。會行去邊度睇排班、特質、同同事同你嘅關係。關係：同更做得耐會熟；好朋友同更做嘢快 3%，唔妥嘅同更做嘢慢 4% 兼會嗌交；同你傾偈、培訓會好啲，減鐘、加班、請走人會差啲。特質新人要做兩至六個星期先睇得出。數字係遊戲設定。</p>';
{
  const body0 = PBODY.staff;
  PBODY.staff = function () {
    const h = body0.apply(this, arguments); if (PANEL.sub !== 'team') return h;
    morSync(); const L = G.s.staff, M = G.morale === undefined ? 70 : G.morale;
    return h.replace(/<div class="prow"><span>士氣<\/span>[\s\S]*?<\/div>/, L.length ? '<div class="prow"><span>全店平均士氣</span>' + pbar(M / 100) + '<span class="num">' + Math.round(M) + '</span><span class="hint">最低：' + L.slice().sort((a, b) => a.mood - b.mood).slice(0, 1).map(p => p.name + ' ' + Math.round(p.mood)).join('') + '</span></div>' + MOOD_HELP : '');
  };
}
/* 排班頁嘅士氣段：逐個人 */
{
  const sh0 = shiftHTML;
  shiftHTML = function () {
    const h = sh0.apply(this, arguments), i = h.indexOf('<h4>士氣</h4>'); if (i < 0) return h; morSync();
    const L = G.s.staff;
    return h.slice(0, i) + '<h4>士氣</h4>' + (L.length ? '<div class="shm2">' + L.map(p => { const t = moodTag(p.mood); return '<div><b>' + p.name + '</b><span class="pb"><i class="' + (p.mood < 40 ? 'red' : p.mood < 55 ? 'yel' : '') + '" style="width:' + clamp(p.mood, 0, 100).toFixed(0) + '%"></i></span><span class="num">' + Math.round(p.mood) + ' → ' + Math.round(morTarget(p)) + '</span><span class="tag ' + t[1] + '">' + t[0] + '</span></div>'; }).join('') + '</div>' : '<p class="hint">未有員工。</p>') +
      '<p class="hint">「→」係照而家排班、特質同關係，士氣會慢慢行去嘅數。一星期做多過 48 個鐘、返 6 日（7 日更辛苦）、做到好夜、好早返、加班都會扣；夜貓、早鳥對早更夜更感受唔同。每個人士氣嘅影響喺「團隊」頁有講。數字係遊戲設定。</p>';
  };
}
/* 出勤：病假（p_real.js rlAbsRoll 用） */
function pplSick(id) { const p = id === 'owner' || !G.s ? null : G.s.staff.find(x => x.name === id); if (!p || !p.tr) return 1; return hasTr(p, 'punct') ? 0.5 : hasTr(p, 'sickly') ? 2 : 1; }
