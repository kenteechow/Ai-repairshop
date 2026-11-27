/* =====================================================================
   v1.9.8 快單優先、講好取機時間、即日整好加口碑、好評 95 折（p_shift.js 之後載入）
   - 排隊次序：趕時間嘅客先做，跟住熟客，之後先到先做（tkPrio、tkPick；tkSteal 都跟）。
   - 趕時間嘅客一入舖就估今日做唔做得切（前面排緊嘅單 + 呢張單 ÷ 師傅速度，對比佢落班／收舖時間）：
     做唔切就同客講好「聽日拎」（t.prom），照講好時間整好唔扣口碑；即日整好口碑 +0.1；過咗講好時間先扣。
   - 熟客即日整好口碑 +0.05（喺 p_core.js finishTicket）。
   - 「留好評 95 折」（經營策略）：普通客（唔係熟客）準時取機，約三成五會留好評，每個好評口碑 +0.05（口碑越高加得越少），收費減 5%。
   全部係遊戲設定。
   ===================================================================== */
function tkPrio(t) { return t.ct === 'rush' ? 0 : t.reg ? 1 : 2; }
/* v1.9.15 散客單同商單（冇客人喺度等嘅單：企業批量砌機、自己砌機、回收翻新、合約保養、遙距）嘅次序
   cust：散客優先，做緊嗰張商單做完先轉去散客，冇散客先做返商單；alt：一張散客一張商單交替；corp：商單優先（趕交貨）。
   老闆預設散客優先，師傅預設交替。 */
const ORDM = [['cust', '散客優先'], ['alt', '交替做'], ['corp', '商單優先']];
function ordMode(wid) { return wid === 'owner' ? (G.ordOwn || 'cust') : (G.ordStaff || 'alt'); }
function tkPrioW(t, wid) { const m = ordMode(wid); if (t.biz) return m === 'corp' ? -1 : m === 'cust' ? 3 : 2; return tkPrio(t); }
function tkSortW(wid) { return (a, b) => tkPrioW(a, wid) - tkPrioW(b, wid) || (a.biz && b.biz ? bizUrg(a) - bizUrg(b) : 0) || a.day - b.day || a.at - b.at; }
function bizUrg(t) { const M = typeof ensureMkt === 'function' ? ensureMkt() : null; return M && M.bulk && t.build === M.bulk.key ? -1 : 0; }   /* 商單之間：企業批量單先 */
function tkPick(wid) {
  const L = G.tickets.filter(x => x.st === 'queue' && x.who === wid); if (!L.length) return null;
  const m = ordMode(wid), st = G.wst[wid] = G.wst[wid] || {};
  let P = L;
  if (m === 'alt') { const C = L.filter(x => !x.biz), Bz = L.filter(x => x.biz); P = st.lastBiz ? (C.length ? C : Bz) : (Bz.length && C.every(x => x.ct !== 'rush') ? Bz : C.length ? C : Bz); }
  P.sort(tkSortW(wid)); const t = P[0]; st.lastBiz = t.biz ? 1 : 0; return t;
}
/* 今日仲做唔做得切：師傅今日仲有幾多分鐘（落班或者收舖前 20 分鐘，取較早）vs 前面排緊同級或者更急嘅單 */
function tkCanToday(t) {
  const w = t.who; if (!w) return false; const rate = Math.max(0.05, wRate(w));
  const sh = typeof shiftOf === 'function' ? shiftOf(w) : null, end = Math.min(sh ? sh.e * 60 : CLOSE, CLOSE - 20), left = end - G.t;
  if (left <= 0) return false;
  const st = G.wst[w], cur = st && st.cur ? G.tickets.find(x => x.id === st.cur) : null;
  let ahead = cur && cur.st === 'work' ? Math.max(0, cur.left) : 0;
  G.tickets.forEach(x => { if (x !== t && x.st === 'queue' && x.who === w && tkPrioW(x, w) <= tkPrioW(t, w)) ahead += x.mins; });
  const meal = typeof rlMeal === 'function' ? rlMeal(w) : -999, mealLeft = meal > G.t && meal < end ? 60 : 0;
  const parts = typeof skusFor === 'function' ? skusFor(t).every(id => G.stock[id] && G.stock[id].q > 0) : true;
  return parts && (ahead + t.mins) / rate * 1.3 + mealLeft <= left;   /* 保守估：多計三成時間、計埋食飯、要有齊零件 */
}
const assign0c = assign;
function tkPromise(t) {
  if (!(t && t.ct === 'rush' && t.prom == null && !t.biz && !t.back && t.price > 0 && t.st === 'queue' && !G.demo)) return;
  if (tkCanToday(t)) { t.prom = G.day; return; }
  let d = G.day + 1; while (!isOpenDay(d)) d++; if (typeof skusFor === 'function' && !skusFor(t).every(id => G.stock[id] && G.stock[id].q > 0)) { d++; while (!isOpenDay(d)) d++; } t.prom = d; glog('維修', '#' + t.id + ' ' + t.cust + ' 趕時間，但今日排唔切，同佢講好星期' + WD[d % 7] + '拎機（' + (d - G.day > 1 ? '要等零件' : '聽日') + '），佢接受。', 0);
}
assign = function (t) {
  const r = assign0c.apply(this, arguments);
  if (t && t.biz && t.who === 'owner' && ordMode('owner') !== 'corp') {   /* v1.9.15 老闆散客優先：商單盡量派畀師傅 */
    const alt = tkWorkers().filter(w => w.id !== 'owner' && !w.fix && !(typeof isAbsent === 'function' && isAbsent(w.id)) && tkCan(w, t));
    if (alt.length) { let b = alt[0], bv = 1e9; alt.forEach(w => { const v = loadOf(w.id) / Math.max(1, w.h * wRate(w.id)); if (v < bv) { bv = v; b = w; } }); t.who = b.id; }
  }
  if (!qwTell(t)) tkPromise(t);
  return r;
};
/* v1.9.11 排隊太長先講明：每個師傅手上超過 N 張（預設 3 張）就同新客講要等幾耐，客人自己決定整唔整 */
function qwLim() { const v = G.qWarn == null ? 3 : +G.qWarn; return v > 0 ? v : 0; }
function qwLoad() {
  const ws = tkWorkers().filter(w => !(typeof isAbsent === 'function' && isAbsent(w.id))), nW = ws.reduce((a, w) => a + (w.fix ? 0.5 : 1), 0) || 1;
  const pend = G.tickets.filter(x => (x.st === 'queue' || x.st === 'work') && !x.biz);
  const ahead = pend.reduce((a, x) => a + (x.st === 'work' ? Math.max(0, x.left || 0) : (x.mins || 0)), 0);
  const rate = ws.reduce((a, w) => a + Math.max(0.05, wRate(w.id)), 0) || 0.5;
  return { nW: nW, n: pend.length, ratio: pend.length / nW, ahead: ahead, rate: rate };
}
function qwEst(L) {   /* 估要幾多個營業日先輪到做完：今日剩低嘅鐘先，之後每日按全店速度 */
  const today = Math.max(0, CLOSE - G.t) * L.rate, day = (CLOSE - OPEN - 60) * L.rate;
  if (L.ahead <= today) return { d: 0, h: Math.max(1, Math.ceil(L.ahead / L.rate / 60)) };
  return { d: Math.max(1, Math.ceil((L.ahead - today) / Math.max(60, day))), h: 0 };
}
function qwAccept(t, d) {
  let p = [0.95, 0.8, 0.62, 0.48][Math.min(d, 3)] - Math.max(0, d - 3) * 0.06;
  if (t.ct === 'rush' && d >= 1) p *= 0.55;
  if (t.reg) p += 0.12;
  const sv = SVC.find(c => c.id === t.cat); if (sv && (sv.hard || t.cat === 'data')) p += 0.1;   /* 板級、資料救援周圍都要等，肯等多啲 */
  return clamp(p, 0.15, 0.98);
}
function qwTell(t) {
  if (!t || t.qw || t.st !== 'queue' || t.biz || t.back || !(t.price > 0) || G.demo) return false;
  t.qw = 1; const lim = qwLim(); if (!lim) return false;
  const L = qwLoad(); if (L.ratio <= lim) return false;
  const E = qwEst(L), say = E.d ? '要大約 ' + E.d + ' 個營業日' : '要等大約 ' + E.h + ' 個鐘', ok = gr() < qwAccept(t, E.d);
  const Q = G.qwLog = G.qwLog || []; Q.push({ w: G.s.week, ok: ok ? 1 : 0, d: E.d, a: 0 }); if (Q.length > 300) Q.shift();
  if (!ok) {
    const c = SVC.find(x => x.id === t.cat), a = Math.round(t.price * (1 - (c ? c.cogs * 0.85 : 0)));
    t.st = 'gone'; t.told = 1; t.pass = 1; t.pd = G.day; Q[Q.length - 1].a = a;
    oneOff(G.s, -a, '排隊太長，客人聽完唔整：#' + t.id + ' ' + t.dev);
    glog('維修', '#' + t.id + ' ' + t.cust + '：而家每個師傅排緊約 ' + L.ratio.toFixed(1) + ' 張單，同佢講明' + say + '。佢話' + pick(['急用，去第二間睇下', '等唔到咁耐，遲啲先算', '唔該你講明，佢去隔籬問下']) + '，冇整（冇扣口碑）。', 0);
    return true;
  }
  t.told = 1; t.wd = E.d;
  if (t.ct === 'rush') { let d = G.day, k = E.d; while (k > 0) { d++; if (isOpenDay(d)) k--; } t.prom = d; }
  glog('維修', '#' + t.id + ' ' + t.cust + '：同佢講明而家排緊好多單，' + say + '，佢話' + pick(['得，唔急', '冇所謂，整好通知我', '咁我遲啲先嚟拎']) + '。', 0);
  return true;
}

/* v1.9.10 趕時間嘅客要等自己覆報價：佢覆咗照做先講好取機時間（之前冇講好，會當遲咗扣口碑） */
if (typeof rlQuoteTick === 'function') {
  const rlQuoteTick0c = rlQuoteTick;
  rlQuoteTick = function () {
    const qs = G.tickets.filter(t => t.st === 'quote');
    const r = rlQuoteTick0c.apply(this, arguments);
    qs.forEach(t => { if (t.st === 'queue') tkPromise(t); });
    return r;
  };
}
/* 好評 95 折 */
function tkReview(t) {
  if (!G.revDisc || t.reg || t.biz || t.back || !(t.price > 0) || G.demo) return;
  const late = t.ct === 'rush' && G.day > t.day && !(t.prom != null && t.pd <= t.prom);
  if (gr() >= (late ? 0.1 : 0.35)) return;
  const d = Math.round(t.price * 0.05); oneOff(G.s, -d, '好評 95 折：#' + t.id + ' ' + t.dev); G.s.rep = clamp(G.s.rep + 0.05 * (1 - G.s.rep / 110), 5, 98);
  const R = G.revLog = G.revLog || []; R.push({ w: G.s.week, d: d }); if (R.length > 400) R.shift();
}
const stratHTML0c = stratHTML;
stratHTML = function () {
  const R = (G.revLog || []).filter(x => x.w > G.s.week - 4), n = R.length, amt = R.reduce((a, x) => a + x.d, 0);
  const h = stratHTML0c.apply(this, arguments), at = h.indexOf('<h3>收費同營運</h3>'), add = '<h3>客人留好評</h3><div class="prow"><span>留好評 95 折</span><span class="seg"><button data-act="revDisc" data-v="1" aria-pressed="' + !!G.revDisc + '">開</button><button data-act="revDisc" data-v="0" aria-pressed="' + !G.revDisc + '">關</button></span></div>' +
    '<p class="hint">普通客（唔係熟客）取機嗰陣，叫佢喺 Google 地圖留評價就減 5%。準時取機約三成五人會留（趕時間又拖咗嘅得一成），每個好評口碑 +0.05，口碑越高加得越少。近四週：' + n + ' 個好評、讓咗 ' + fmt$(amt) + '。數字係遊戲設定。</p>' +
    qwHTML() + '<h3>排隊次序</h3>' + ordHTML() + '<p class="hint">散客之間：趕時間嘅客先做，跟住熟客，之後先到先做。趕時間嘅客入舖時估今日做唔做得切：做唔切就講好聽日拎（照時間整好唔扣口碑）；即日整好口碑 +0.1。熟客即日整好口碑 +0.05。</p>';
  return at >= 0 ? h.slice(0, at) + add + h.slice(at) : h + add;
};
ACT.revDisc = v => { G.revDisc = v === '1'; };

function qwHTML() {
  const lim = qwLim(), L = qwLoad(), Q = (G.qwLog || []).filter(x => x.w > G.s.week - 4), ok = Q.filter(x => x.ok).length, no = Q.length - ok, amt = Q.reduce((a, x) => a + x.a, 0);
  const W = (G.walkLog || []).filter(x => x.w > G.s.week - 4), wa = W.reduce((a, x) => a + x.a, 0);
  const b = (v, n) => '<button data-act="rlSet" data-v="qWarn:' + v + '" aria-pressed="' + (lim === v) + '">' + n + '</button>';
  return '<h3>排隊太長先講明</h3><div class="prow"><span>新客入舖時</span><span class="seg">' + b(0, '唔講') + b(3, '每個師傅超過 3 張就講') + b(5, '超過 5 張先講') + '</span></div>' +
    '<p class="hint">開咗之後，排隊單數超過設定，前台會同新客講大約要等幾耐（今日剩低幾個鐘加每日全店速度估），客人自己決定整唔整。肯等嘅客會等多兩日先走，走都只係口碑 −0.05（冇講嘅 −0.15）；唔整嘅即刻拎返部機走，唔扣口碑，但少咗嗰單生意。趕時間嘅客聽到要等過夜，多數唔整；熟客同板級、資料救援客肯等啲。' +
    '而家排緊 ' + L.n + ' 張、' + (L.nW % 1 ? L.nW.toFixed(1) : L.nW) + ' 個人做（前台兼維修當半個），即係每人約 ' + L.ratio.toFixed(1) + ' 張。近四週：講咗 ' + Q.length + ' 次，' + ok + ' 個肯等、' + no + ' 個唔整（少收 ' + fmt$(amt) + '）；做唔切等到走咗 ' + W.length + ' 個（退咗 ' + fmt$(wa) + '）。比率同反應係遊戲設定。</p>';
}

function ordSeg(k, cur) { return '<span class="seg">' + ORDM.map(x => '<button data-act="ordSet" data-v="' + k + ':' + x[0] + '" aria-pressed="' + (cur === x[0]) + '">' + x[1] + '</button>').join('') + '</span>'; }
function ordHTML() {
  const nb = G.tickets.filter(t => t.biz && (t.st === 'queue' || t.st === 'work')), no = nb.filter(t => t.who === 'owner').length;
  return '<div class="prow"><span>你（老闆）</span>' + ordSeg('own', ordMode('owner')) + '</div><div class="prow"><span>師傅</span>' + ordSeg('staff', G.ordStaff || 'alt') + '</div>' +
    '<p class="hint">商單係冇客人喺度等嘅單：企業批量砌機、自己砌機、回收翻新、合約保養、遙距。散客優先：做緊嗰張商單做完先轉去散客，冇散客先做返商單；交替做：一張散客一張商單（有趕時間嘅客照先做）；商單優先：趕交貨用，散客要等。你揀散客優先或者交替嗰陣，新商單會盡量派畀師傅。而家排緊 ' + nb.length + ' 張商單，' + no + ' 張喺你手上。</p>';
}
ACT.ordSet = v => { const p = v.split(':'); if (p[0] === 'own') G.ordOwn = p[1]; else G.ordStaff = p[1]; };
