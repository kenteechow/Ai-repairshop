/* p_life.js：經營層嘅「日常」——AI 帳單、工時拆解、AI 代價、人手安排、年結、開局目標同結局、香港隨機事件、熟客、每日挑戰。
   喺 p_core.js、p_prices.js 之後載入；只會喺執行期用到 p_ui.js 嘅 modal、ACT。所有金額、機率都係遊戲設定（示範估算）。 */

/* ---------- 彈窗排隊：每週一嘅帳單、事件、年結、結局排隊逐個彈，彈住嗰陣時間暫停 ---------- */
function popPush(k, d) { if (G.demo) return; (G.popQ = G.popQ || []).push({ k: k, d: d }); }
function popTry() {
  if (!G || G.demo || window.NOPOP || MODE !== 'game' || G.intro || !G.popQ || !G.popQ.length) return;
  if (document.getElementById('modal').className) return;
  while (G.popQ.length) { const p = G.popQ.shift(), h = POPR[p.k] && POPR[p.k](p.d); if (h) { G.popWas = G.paused; G.paused = true; G.popCur = p; modal(h); return; } }
}
function popDone() { modal(''); G.popCur = null; if (G.popWas !== undefined) { G.paused = G.popWas; G.popWas = undefined; } }

/* =====================================================================
   一、AI 帳單：每星期一計返上星期 AI 慳咗幾多、使咗幾多
   ===================================================================== */
const ADMIN_RATE = 70, TECH_RATE = 120;   /* 一個行政鐘、一個師傅鐘值幾錢（按前台時薪 $65、師傅月薪約 $24,000 加強積金估算） */
function aiAny() { return DEPTS.some(d => G.s.ai[d.id].lvl > 0 || G.s.ai[d.id].p); }
/* 遊戲層嘅 AI 損失（報錯價包底、AI 講價走單等），累積到下次出帳單 */
function aiLoss(k, amt, note) { const W = G.aiW || (G.aiW = {}); const x = W[k] || (W[k] = { amt: 0, n: 0, note: note }); x.amt += amt || 0; x.n++; }
const AILN = { quote: 'AI 報錯價，要包底', haggle: 'AI 回覆講價，客人走單', bot: '客人唔鍾意同機械人傾', diag: 'AI 診斷講錯，退款' };
function aiBill() {
  const h = G.wk, sh = G.shwk, s = G.s; if (!h || !aiAny()) return null;
  const dA = h.admLoad0 - h.admLoad, dT = Math.max(0, (h.needH0 || h.needH) - h.needH);
  const amort = (s.builds || []).filter(b => b.w > s.week - 26).reduce((a, b) => a + b.amt / 26, 0);
  const W = G.aiW || {}, lossG = Object.keys(W).reduce((a, k) => a + W[k].amt, 0);
  const soc = h.socGP || 0, E = h.earn || (soc ? { social: soc } : {}), C = h.cut || {};
  const earnS = Object.keys(E).reduce((a, k) => a + (lvlOf(s, k) ? E[k] : 0), 0), cutS = Object.keys(C).reduce((a, k) => a + (lvlOf(s, k) ? C[k] : 0), 0);
  const gain = dA * ADMIN_RATE + dT * TECH_RATE + earnS + cutS, cost = h.cost.ai + h.cost.aiErr + amort + lossG;
  const learn = DEPTS.filter(d => { const a = s.ai[d.id]; return a.lvl > a.prev && s.week - a.since < 2; }).map(d => d.name);
  return { w: s.week, dA: dA, dT: dT, soc: soc, socInq: h.socInq || 0, earn: E, cut: C, h: h, gain: gain, fee: h.cost.ai, err: h.cost.aiErr, errN: h.errs, amort: amort, loss: W, lossG: lossG, cost: cost, net: gain - cost, me: h.profit, sh: sh ? sh.profit : null, learn: learn, wait: h.wait, wait0: sh ? sh.wait : null };
}
/* v1.4 多賺同慳成本嘅行：只列已部署嘅崗位 */
const EARNN = { social: n => '社交媒體帶嚟約 ' + n.socInq.toFixed(1) + ' 個新查詢（毛利）', resale: n => '二手回收轉售 ' + (n.resN || 0).toFixed(1) + ' 部（毛利）', b2b: n => '企業保養合約 ' + (n.b2bN || 0) + ' 份（月費攤落呢週）', retail: () => '配件推介多賣咗（毛利）', remote: n => '遙距支援 ' + (n.remN || 0).toFixed(1) + ' 單', promo: n => n.slow ? '淡市優惠拉客（扣埋優惠）' : n.busy ? '旺市加急費' : '推廣同定價（呢週冇觸發）' };
const CUTN = { qc: () => '少咗保養返修（零件同返工工時估值）', rma: () => '壞件退貨追返嘅錢', hours: () => '慳咗嘅電費' };
function billEarn(b, r, m) {
  const E = b.earn || {}, C = b.cut || {}, h = Object.assign({ socInq: b.socInq || 0 }, b.h || {});
  const ek = Object.keys(E).filter(k => lvlOf(G.s, k) && EARNN[k]), ck = Object.keys(C).filter(k => lvlOf(G.s, k) && CUTN[k]);
  return (ek.length ? '<tr><th colspan="2">AI 幫你多賺咗（估算）</th></tr>' + ek.map(k => r(EARNN[k](h), m(E[k]))).join('') : '') +
    (ck.length ? '<tr><th colspan="2">AI 幫你慳咗嘅成本</th></tr>' + ck.map(k => r(CUTN[k](h), m(C[k]))).join('') : '');
}
function billHTML(b, full) {
  const r = (n, v, cls) => '<tr' + (cls ? ' class="' + cls + '"' : '') + '><td>' + n + '</td><td class="num">' + v + '</td></tr>', m = v => (v >= 0 ? '+' : '−') + fmt$(Math.abs(Math.round(v))).replace('-', '');
  let o = '<table class="bill"><tr><th colspan="2">AI 幫你慳咗</th></tr>' +
    r('行政工時 ' + b.dA.toFixed(1) + ' 個鐘 × $' + ADMIN_RATE, m(b.dA * ADMIN_RATE)) +
    r('師傅診斷工時 ' + b.dT.toFixed(1) + ' 個鐘 × $' + TECH_RATE, m(b.dT * TECH_RATE)) +
    billEarn(b, r, m) +
    '<tr><th colspan="2">AI 使咗你</th></tr>' + r('月費（攤落呢個星期）', m(-b.fee)) + r('建置費（攤 26 個星期）', m(-b.amort)) +
    r('AI 出錯 ' + b.errN + ' 次（覆錯客、開錯單）', m(-b.err)) +
    Object.keys(b.loss).map(k => r((AILN[k] || k) + ' ' + b.loss[k].n + ' 次', k === 'bot' ? '口碑 −' + ((G.s.ai.reply.lvl - 1) * 0.1 * (G.s.ai.care.lvl >= 2 ? 0.5 : 1)).toFixed(2) : m(-b.loss[k].amt))).join('') +
    r('<b>淨效益</b>', '<b>' + m(b.net) + '</b>', b.net >= 0 ? 'good' : 'bad') + '</table>';
  if (b.learn.length) o += '<p class="hint warnc">學習期：' + b.learn.join('、') + ' 啱啱上線，員工未熟新流程，頭兩個星期嗰個崗位反而慢咗。呢段時間淨效益係負數好正常。</p>';
  if (b.sh !== null) o += '<p class="hint">對照：同一間舖唔用 AI（人手唔夠就請人），上星期盈利約 ' + fmt$(Math.round(b.sh)) + '；你嘅係 ' + fmt$(Math.round(b.me)) + '（未計建置費）。客人等回覆：你 ' + b.wait.toFixed(1) + ' 個鐘，對照店 ' + b.wait0.toFixed(1) + ' 個鐘。</p>';
  if (full) o += '<p class="hint">工時用時薪換算做錢，係「如果唔用 AI 要額外請人或者自己做」嘅成本，唔係真係收到嘅現金。慳出嚟嘅時間要變成錢，要靠接多啲單、做高利潤項目，或者減人手。</p>';
  return o;
}

/* =====================================================================
   二、每張單嘅工時拆解：九段，邊段人做、邊段 AI 做
   ===================================================================== */
const SEGS = [['接單', 'reply', 6], ['報價', 'reply', 5], ['開單', 'intake', 8], ['診斷', 'diag', 15], ['查料', 'parts', 6], ['維修', null, 0], ['測試', null, 5], ['交機', 'intake', 4], ['跟進', 'care', 4]];
function segOf(t, withAI) {
  const s = G.s, c = SVC.find(x => x.id === t.cat) || { cogs: 0.3 };
  return SEGS.map(q => {
    const n = q[0], d = q[1]; let base = q[2];
    if (n === '維修') base = t.mins || 30; else if (n === '診斷') base = t.cat === 'board' || t.cat === 'bga' ? 40 : t.cat === 'data' ? 25 : 12; else if (n === '查料' && c.cogs <= 0.2) base = 1;
    const lvl = d && withAI ? s.ai[d].lvl : 0, k = !d ? 1 : d === 'diag' ? [1, 0.85, 0.65, 0.5][lvl] : d === 'care' ? [1, 0.6, 0.35, 0.2][lvl] : (DEPT[d].keep || [1, 0.8, 0.5, 0.3])[lvl];
    return { n: n, m: base * k, m0: base, d: d, who: !d || !lvl ? 'h' : k <= 0.35 ? 'a' : 'm' };
  });
}
function segBar(S, tot) {
  const W = S.reduce((a, x) => a + x.m, 0); return '<div class="sbar">' + S.map(x => '<span class="sg ' + x.who + '" style="width:' + (x.m / tot * 100).toFixed(2) + '%" title="' + x.n + ' ' + Math.round(x.m) + ' 分鐘">' + (x.m / tot > 0.07 ? x.n : '') + '</span>').join('') + '</div><span class="num">' + Math.round(W) + ' 分鐘</span>';
}
function segHTML(t) {
  const A = segOf(t, true), H = segOf(t, false), tot = H.reduce((a, x) => a + x.m, 0), ta = A.reduce((a, x) => a + x.m, 0);
  return '<h2>#' + t.id + ' ' + t.dev + '：' + t.svc + '</h2><p>一張單由客人第一次查詢到交機後跟進，分九段。下面兩條係同一張單：上面係你而家嘅做法，下面係完全唔用 AI。</p>' +
    '<div class="segrow"><b>而家</b>' + segBar(A, tot) + '</div><div class="segrow"><b>冇 AI</b>' + segBar(H, tot) + '</div>' +
    '<p class="seglg"><span class="sg h"></span>人做　<span class="sg m"></span>人做＋AI 幫手　<span class="sg a"></span>主要 AI 做</p>' +
    '<table class="bill">' + A.map((x, i) => '<tr><td>' + x.n + '</td><td>' + (x.who === 'h' ? '人' : x.who === 'm' ? '人＋AI' : 'AI，人覆核') + '</td><td class="num">' + Math.round(x.m) + ' 分</td><td class="num">' + (H[i].m - x.m > 0.5 ? '慳 ' + Math.round(H[i].m - x.m) : '—') + '</td></tr>').join('') +
    '<tr class="good"><td colspan="2"><b>合共</b></td><td class="num"><b>' + Math.round(ta) + ' 分</b></td><td class="num"><b>慳 ' + Math.round(tot - ta) + '</b></td></tr></table>' +
    '<p class="hint">「維修」同「測試」AI 做唔到，永遠係人做；慳到嘅主要係前後嗰幾段行政。分鐘數係按工單類型同 AI 等級估算（示範）。</p><div class="mbtns"><button class="pill pri" data-act="mclose">知道</button></div>';
}

/* =====================================================================
   三、AI 嘅代價（遊戲層）：報錯價包底、客人唔鍾意同機械人傾
   ===================================================================== */
function aiWeekCosts(newT) {
  const s = G.s, rl = s.ai.reply.lvl;
  if (rl >= 2) newT.forEach(t => { if (t.price > 0 && gr() < (s.review ? 0.025 : 0.07)) { const d = Math.round(t.price * 0.15 / 10) * 10; t.aiq = 1; oneOff(s, -d, 'AI 報錯價包底：#' + t.id); aiLoss('quote', d); } });
  if (rl >= 2) { const d = (rl - 1) * 0.1 * (s.ai.care.lvl >= 2 ? 0.5 : 1); s.rep = clamp(s.rep - d, 5, 98); aiLoss('bot', 0); }
}

/* =====================================================================
   四、人手安排：轉型培訓、減鐘、請走；士氣
   ===================================================================== */
function staffLog(name, what) { (G.staffLog = G.staffLog || []).push({ w: G.s.week, n: name, k: what }); }
function retrain(name) {
  const p = G.s.staff.find(x => x.name === name); if (!p || p.train > 0) return;
  const to = p.role === 'admin' ? (p.fix ? 'tech' : 'fix') : p.role === 'onsite' ? 'tech' : !p.board ? 'board' : null; if (!to) return;
  /* v1.9.2 轉全職師傅要有空師傅工位；前台兼維修唔使 */
  if (to === 'tech' && typeof ensureLay === 'function' && workers().length + 1 > ensureLay().bench) { toast('冇空嘅師傅工位：去「設備同舖位 → 舖位規劃」加工位，或者揀「培訓兼做簡單維修」留喺前台。'); return; }
  const fee = to === 'board' ? 12000 : 8000; oneOff(G.s, -fee, p.name + ' 轉型培訓'); p.train = DEPT.coach.weeks[lvlOf(G.s, 'coach')]; p.to = to;
  G.morale = clamp((G.morale || 70) + 8, 0, 100); staffLog(p.name, to === 'tech' ? '培訓轉做師傅' : to === 'fix' ? '培訓兼做簡單維修' : '培訓轉做板級師傅');
  glog('人手', p.name + ' 開始培訓（' + fmt$(fee) + '），' + p.train + ' 個星期後' + (to === 'fix' ? '留喺前台，有空就做簡單維修（換電、換 mon、清灰、重灌），唔使師傅工位' : '轉做' + (to === 'tech' ? '維修師傅' : '板級師傅')) + '。培訓期間只有一半時間做嘢。', 1);
}
function cutHours(name) {
  const p = G.s.staff.find(x => x.name === name); if (!p || p.h <= 20) return;
  p.h = Math.round(p.h * 0.6); if (p.pay) p.pay = Math.round(p.pay * 0.6 / 100) * 100;
  G.morale = clamp((G.morale || 70) - 8, 0, 100); staffLog(p.name, '減鐘到每週 ' + p.h + ' 小時');
  glog('人手', p.name + ' 減鐘到每週 ' + p.h + ' 小時，人工跟住減。其他伙記開始擔心。', 1);
}
function moraleWeek() {
  if (!G.s.staff.length) return; G.morale = G.morale === undefined ? 70 : G.morale; G.morale += (70 - G.morale) * 0.08;
  if (G.morale < 50) G.s.rep = clamp(G.s.rep - 0.1, 5, 98);
  if (G.morale < 40 && gr() < 0.25) { const L = G.s.staff.filter(p => !(p.train > 0)); if (L.length) { const p = L[Math.floor(gr() * L.length)]; dismissQuiet(p.name); staffLog(p.name, '自己辭職'); G.s.rep = clamp(G.s.rep - 0.3, 5, 98); glog('人手', p.name + ' 覺得做落去冇前途，自己辭職。士氣太低。', 1); } }
}
function dismissQuiet(name) { const i = G.s.staff.findIndex(p => p.name === name); if (i < 0) return; G.s.staff.splice(i, 1); G.tickets.forEach(t => { if (t.who === name && (t.st === 'queue' || t.st === 'work' || t.st === 'wait')) { if (t.st === 'work') t.st = 'queue'; assign(t); } }); delete G.wst[name]; }

/* =====================================================================
   五、年結報告
   ===================================================================== */
/* v1.9.17 老闆注資同分紅只係舖頭同小金庫之間轉錢，唔當盈虧 */
function ownFlow(r) { return (r.ooBy && r.ooBy.owner) || 0; }
function yearData(upto) {
  const s = G.s, w1 = upto || s.week, w0 = Math.max(1, w1 - 51), H = s.hist.filter(r => r.w >= w0 && r.w <= w1 && !r.dead), S = G.sh.hist.filter(r => r.w >= w0 && r.w <= w1 && !r.dead);
  const sum = (A, f) => A.reduce((a, r) => a + f(r), 0), B = (G.bills || []).filter(b => b.w >= w0 && b.w <= w1), rb = {}, cb = {}, mo = {};
  H.forEach(r => { const R = r.revBy || { repair: r.rev }; for (const k in R) rb[k] = (rb[k] || 0) + R[k]; for (const k in r.cost || {}) cb[k] = (cb[k] || 0) + r.cost[k]; const m = monIdx(r.w), M = mo[m] || (mo[m] = { m: m, me: 0, sh: 0 }); M.me += r.profit + (r.oneoff || 0) - ownFlow(r); M.rme = r.rep; M.n = (M.n || 0) + 1; });
  S.forEach(r => { const M = mo[monIdx(r.w)]; if (M) { M.sh += r.profit + (r.oneoff || 0); M.rsh = r.rep; } });
  return { w0: w0, w1: w1, n: H.length, jobs: sum(H, r => r.done), rev: sum(H, r => r.rev), net: sum(H, r => r.profit + (r.oneoff || 0) - ownFlow(r)), shNet: sum(S, r => r.profit + (r.oneoff || 0)), ownT: sum(H, ownFlow), shRev: sum(S, r => r.rev), shRep: G.sh.rep, rw: H.map(r => [r.w, r.rep]), rsw: S.map(r => [r.w, r.rep]), shDead: G.sh.dead, ob: (() => { const o = {}; H.forEach(r => { for (const k in r.ooBy || {}) if (k !== 'owner') o[k] = (o[k] || 0) + r.ooBy[k]; }); return o; })(), shOp: sum(S, r => r.profit), shOo: sum(S, r => r.oneoff || 0), op: sum(H, r => r.profit),
    admS: sum(H, r => r.admLoad0 - r.admLoad), techS: sum(H, r => Math.max(0, (r.needH0 || r.needH) - r.needH)), aiCost: sum(B, b => b.cost), aiNet: sum(B, b => b.net), aiFee: sum(H, r => r.cost.ai),
    rb: rb, cb: cb, mo: Object.values(mo).sort((x, y) => x.m - y.m),
    staff: (G.staffLog || []).filter(x => x.w >= w0 && x.w <= w1), scam: G.scam || { n: 0, hit: 0, no: 0 }, regs: Object.keys(G.regs || {}).map(k => Object.assign({ id: k }, G.regs[k])), rep: s.rep };
}
/* v1.7.5 年結重做：數字卡、收入同開支圓餅圖、每月盈虧對照、AI 慳咗幾多、人同熟客用標籤。
   類別色按固定次序（已跑配色檢查，深淺色都過），每塊都有文字標籤，唔靠顏色分。 */
/* v1.9.17 折線圖：兩條線（你、對照店），有零線、軸標、滑鼠提示 */
function yLines(S, o) {
  const pts = S.flatMap(x => x.v); if (!pts.length) return '<p class="hint">未有數據。</p>';
  const W = 680, Hh = 200, T = 14, Bm = 26, Lm = 52, Rm = 10, xs = [...new Set(pts.map(p => p[0]))].sort((a, b) => a - b), vs = pts.map(p => p[1]).concat(o.zero ? [0] : []);
  let lo = Math.min(...vs), hi = Math.max(...vs); if (hi - lo < 1e-6) { hi += 1; lo -= 1; } const pad = (hi - lo) * 0.08; hi += pad; lo -= o.zero && lo >= 0 ? 0 : pad;
  const X = x => xs.length < 2 ? (Lm + W - Rm) / 2 : Lm + (xs.indexOf(x)) / (xs.length - 1) * (W - Lm - Rm), Y = v => T + (hi - v) / (hi - lo) * (Hh - T - Bm);
  let g = '<svg class="ylc" viewBox="0 0 ' + W + ' ' + Hh + '" role="img" aria-label="折線圖">';
  [hi, (hi + lo) / 2, lo].forEach(v => { g += '<line x1="' + Lm + '" x2="' + (W - Rm) + '" y1="' + Y(v).toFixed(1) + '" y2="' + Y(v).toFixed(1) + '" class="gl"/><text x="' + (Lm - 6) + '" y="' + (Y(v) + 4).toFixed(1) + '" class="yl">' + o.f(v) + '</text>'; });
  if (o.zero && lo < 0 && hi > 0) g += '<line x1="' + Lm + '" x2="' + (W - Rm) + '" y1="' + Y(0).toFixed(1) + '" y2="' + Y(0).toFixed(1) + '" class="zl"/>';
  xs.forEach((x, i) => { if (i % (o.every || 1) === 0 || i === xs.length - 1) g += '<text x="' + X(x).toFixed(1) + '" y="' + (Hh - 8) + '" class="xl">' + o.x(x) + '</text>'; });
  S.forEach(s => { if (!s.v.length) return; g += '<polyline fill="none" stroke="' + s.c + '" stroke-width="2"' + (s.dash ? ' stroke-dasharray="6 4"' : '') + ' points="' + s.v.map(p => X(p[0]).toFixed(1) + ',' + Y(p[1]).toFixed(1)).join(' ') + '"/>';
    if (s.v.length <= 26) s.v.forEach(p => { g += '<circle cx="' + X(p[0]).toFixed(1) + '" cy="' + Y(p[1]).toFixed(1) + '" r="3.5" fill="' + s.c + '" stroke="var(--panel)" stroke-width="2" data-tip="' + s.n + '｜' + o.tip(p[0], p[1]) + '"/>'; }); });
  return g + '</svg><div class="fleg">' + S.map(s => '<span><i class="ll' + (s.dash ? ' d' : '') + '" style="border-color:' + s.c + '"></i>' + s.n + '</span>').join('') + '</div>';
}
/* v1.9.17 點計：盈虧、對比唔用 AI、AI 帳單淨效益 */
function yHow(Y) {
  return '<details class="yhow"><summary>呢幾個數點計？</summary><ul>' +
    '<li><b>盈虧 ' + fmt$(Math.round(Y.net)) + '</b>：呢段時間每週（收入 − 經營開支）加埋一次性收支（入貨、AI 建置費、設備、賠償、套路被揭發等）。唔計老闆注資同每月分紅' + (Y.ownT ? '（期間轉咗 ' + fmt$(Math.round(-Y.ownT)) + ' 入小金庫）' : '') + '，因為嗰啲只係舖頭同小金庫之間轉錢。</li>' +
    '<li><b>對比唔用 AI ' + fmt$(Math.round(Y.net - Y.shNet)) + '</b>：你嘅盈虧減「對照店」嘅盈虧。對照店係同一間舖、同一個舖位同客源、同樣開局人手同本錢，但唔用任何 AI，做唔切就請人。v1.9.17 起佢跟你用同一套收費、零件等級、營業時間、迷你倉同設備，亦遇到同樣嘅節日、事件同對手；但佢唔使畀 AI 月費同建置費，亦冇你自己入二手貨、套路呢啲一次性收支。之前嘅星期仲係舊算法（佢用預設策略），所以舊數會有偏差。</li>' +
    '<li><b>點解會差咁遠</b>：經營盈虧（收入減經營開支）你 ' + fmt$(Math.round(Y.op)) + '、對照店 ' + fmt$(Math.round(Y.shOp)) + '；一次性收支你 ' + fmt$(Math.round(Y.net - Y.op)) + '、對照店 ' + fmt$(Math.round(Y.shOo)) + '。你嘅一次性收支主要係：' + (Object.keys(Y.ob).filter(k => Math.abs(Y.ob[k]) >= 1).sort((a, b) => Math.abs(Y.ob[b]) - Math.abs(Y.ob[a])).slice(0, 5).map(k => (typeof ooName === 'function' ? ooName(k, Y.ob[k]) : k) + ' ' + fmt$(Math.round(Y.ob[k]))).join('、') || '冇') + '。對照店用經營引擎計：做唔切嘅客喺引擎入面直接當「接唔到」（唔會變成排隊太長唔整、走單退錢）；報價後唔整 v1.9.17 起按收入比例照扣；講價讓利、入貨存貨、套路就冇。所以就算你冇用 AI，兩間都會有差距。入貨係買咗存貨（仲喺倉），唔係蝕咗。</li>' +
    '<li><b>AI 帳單淨效益 ' + fmt$(Math.round(Y.aiNet)) + '</b>：每週 AI 帳單加埋。慳咗嘅行政鐘 × $' + ADMIN_RATE + '、師傅診斷鐘 × $' + TECH_RATE + '，加 AI 幫你多賺同慳咗嘅錢；減 AI 月費、AI 出錯損失、建置費（攤 26 週）同遊戲入面 AI 搞錯嘅損失。慳咗嘅鐘係「唔使請人做」嘅價值，唔係現金：如果慳出嚟嘅時間冇用嚟接多啲單、亦冇減人，呢部分唔會變錢，所以可以係負數，同盈虧唔對數。</li></ul></details>';
}
const YCOL = ['#2a78d6', '#2f9e6e', '#d06a2a', '#7a5bbf', '#b8890c', '#c2577a'];
const YREV = [['repair', '維修'], ['check', '檢查費'], ['resale', '回收翻新'], ['b2b', '企業合約'], ['remote', '遙距支援'], ['retail', '配件零售']];
const YCOST = [['labor', '人工', ['wage', 'mpf', 'owner'], 2], ['parts', '零件同返修', ['cogs', 'ret', 'rma'], 4], ['place', '租金水電保險', ['rent', 'util', 'ins'], 3], ['ai', 'AI 月費同出錯', ['ai', 'aiErr'], 0], ['other', '宣傳同其他', null, 5]];
function donut(items, mid, sub) {
  const L = items.filter(x => x.v > 0), tot = L.reduce((a, x) => a + x.v, 0), R = 54, C = 2 * Math.PI * R;
  let o = '<svg class="ydn" viewBox="0 0 140 140" role="img" aria-label="' + mid + '"><circle cx="70" cy="70" r="' + R + '" class="ydn0"/>', acc = 0;
  L.forEach(x => { const f = x.v / tot, len = Math.max(0, f * C - (L.length > 1 ? 2 : 0)); o += '<circle cx="70" cy="70" r="' + R + '" stroke="' + x.c + '" stroke-dasharray="' + len.toFixed(2) + ' ' + (C - len).toFixed(2) + '" stroke-dashoffset="' + (-acc * C).toFixed(2) + '" transform="rotate(-90 70 70)" data-tip="' + x.n + '：' + fmt$(Math.round(x.v)) + '（' + Math.round(f * 100) + '%）"/>'; acc += f; });
  o += '<text x="70" y="67" class="ydm">' + mid + '</text><text x="70" y="85" class="yds">' + sub + '</text></svg>';
  return '<div class="ypie">' + o + '<ul class="yleg">' + L.sort((a, b) => b.v - a.v).map(x => '<li><i style="background:' + x.c + '"></i><span>' + x.n + '</span><b class="num">' + Math.round(x.v / tot * 100) + '%</b><em class="num">' + fmt$(Math.round(x.v)) + '</em></li>').join('') + '</ul></div>';
}
function yMonths(M) {
  if (!M.length) return '<p class="hint">未有數據。</p>';
  const W = 680, Hh = 190, T = 12, Bm = 24, Lm = 50, vals = M.map(x => x.me).concat(M.map(x => x.sh), [0]), lo = Math.min(...vals), hi = Math.max(...vals), sp = hi - lo || 1, Y = v => T + (hi - v) / sp * (Hh - T - Bm), bw = (W - Lm - 8) / M.length;
  let o = '<svg class="ymo" viewBox="0 0 ' + W + ' ' + Hh + '" role="img" aria-label="每月盈虧"><line x1="' + Lm + '" x2="' + (W - 4) + '" y1="' + Y(0).toFixed(1) + '" y2="' + Y(0).toFixed(1) + '" class="zl"/>';
  [hi, 0, lo].forEach((v, j) => { if (v || j === 1) o += '<text x="' + (Lm - 6) + '" y="' + (Y(v) + 4).toFixed(1) + '" class="yl">' + kfmt(v) + '</text>'; });
  M.forEach((x, i) => { const cx = Lm + bw * (i + 0.5), y0 = Y(0), y1 = Y(x.me), h = Math.abs(y1 - y0), bwi = Math.max(3, bw * 0.56);
    o += '<rect x="' + (cx - bwi / 2).toFixed(1) + '" y="' + Math.min(y0, y1).toFixed(1) + '" width="' + bwi.toFixed(1) + '" height="' + Math.max(1, h).toFixed(1) + '" rx="2" class="' + (x.me >= 0 ? 'yp' : 'yn') + '" data-tip="' + monName(x.m) + '：你 ' + fmt$(Math.round(x.me)) + '，對照店 ' + fmt$(Math.round(x.sh)) + '"/>';
    o += '<circle cx="' + cx.toFixed(1) + '" cy="' + Y(x.sh).toFixed(1) + '" r="4" class="ysh"/>';
    if (M.length <= 14) o += '<text x="' + cx.toFixed(1) + '" y="' + (Hh - 6) + '" class="xl">' + ((x.m % 12) + 1) + '月</text>'; });
  return o + '</svg><div class="fleg"><span><i class="yp"></i>你賺錢嘅月</span><span><i class="yn"></i>你蝕錢嘅月</span><span><i class="ysh"></i>唔用 AI 嘅對照店</span></div>';
}
function yearHTML(Y, title) {
  const kept = G.s.staff, fired = Y.staff.filter(x => /請走|辭職/.test(x.k)), tr = Y.staff.filter(x => /培訓/.test(x.k)), diff = Y.net - Y.shNet;
  let o = '<div class="yr"><h2>' + title + '</h2><p class="hint">第 ' + Y.w0 + ' 至 ' + Y.w1 + ' 週，共 ' + Y.n + ' 個星期。盈虧計埋一次性開支。</p>';
  o += '<div class="kcs">' + kcard('完成單數', Math.round(Y.jobs).toLocaleString(), '每週平均 ' + Math.round(Y.jobs / Math.max(1, Y.n))) + kcard('收入', fmt$(Math.round(Y.rev)), Y.n >= 52 ? '全年' : Y.n + ' 個星期') + kcard('盈虧', fmt$(Math.round(Y.net)), '', Y.net < 0 ? 'bad' : '') +
    kcard('對比唔用 AI', (diff >= 0 ? '+' : '') + fmt$(Math.round(diff)), '對照店 ' + fmt$(Math.round(Y.shNet)), diff < 0 ? 'bad' : '') + kcard('AI 帳單淨效益', fmt$(Math.round(Y.aiNet)), 'AI 月費 ' + fmt$(Math.round(Y.aiFee)), Y.aiNet < 0 ? 'bad' : '') + kcard('口碑', Y.rep.toFixed(0), '對照店 ' + (Y.shDead ? '已結業' : Y.shRep.toFixed(0)), Y.rep < Y.shRep ? 'bad' : '') + '</div>' + yHow(Y);
  const ri = YREV.map((r, i) => ({ n: r[1], v: Y.rb[r[0]] || 0, c: YCOL[i] })), used = {};
  const ci = YCOST.map(g => { let v = 0; if (g[2]) g[2].forEach(k => { v += Y.cb[k] || 0; used[k] = 1; }); return { k: g[0], n: g[1], v: v, c: YCOL[g[3]] }; });
  ci[4].v = Object.keys(Y.cb).filter(k => !used[k]).reduce((a, k) => a + Math.max(0, Y.cb[k]), 0);
  const ct = ci.reduce((a, x) => a + x.v, 0);
  o += '<div class="ygrid"><section class="ycard"><h4>收入由邊度嚟</h4>' + donut(ri, kfmt(Y.rev), Y.n >= 52 ? '全年收入' : Y.n + ' 週收入') + '</section>';
  o += '<section class="ycard"><h4>錢用咗去邊</h4>' + donut(ci, kfmt(ct), '經營開支') + '<p class="hint">唔計一次性開支（入貨、AI 建置費、設備等）。</p></section>';
  o += '<section class="ycard ywide"><h4>每月淨利潤：你對比唔用 AI 嘅對照店</h4>' + yLines([{ n: '你', c: '#2a78d6', v: Y.mo.map(x => [x.m, x.me]) }, { n: '對照店（唔用 AI）', c: '#d06a2a', v: Y.mo.map(x => [x.m, x.sh]), dash: 1 }], { x: m => ((m % 12) + 1) + '月', f: kfmt, zero: 1, tip: (m, v) => monName(m) + '：' + fmt$(Math.round(v)) }) + '<p class="hint">每月淨利潤＝收入 − 經營開支 ± 一次性收支（入貨、AI 建置費、設備、賠償等），唔計老闆注資同分紅。月份係 52 週除 12；未完嘅月份計到而家。</p></section>';
  o += '<section class="ycard ywide"><h4>口碑：你對比對照店</h4>' + yLines([{ n: '你', c: '#2a78d6', v: Y.rw }, { n: '對照店（唔用 AI）', c: '#d06a2a', v: Y.rsw, dash: 1 }], { x: w => '第' + w + '週', f: v => v.toFixed(1), tip: (w, v) => '第 ' + w + ' 週：' + v.toFixed(1), every: Math.max(1, Math.ceil(Y.rw.length / 8)) }) + '<p class="hint">口碑每個星期一記一次。對照店冇你遇到嘅大部分事件（熟客、套路、落手做成績等），只跟引擎嘅客人體驗變。</p></section>';
  const fte = Y.admS / 44 / Math.max(1, Y.n), mx = Math.max(Y.admS, Y.techS, 1);
  o += '<section class="ycard"><h4>AI 慳咗幾多時間</h4><div class="yhb"><span>行政</span><b><i style="width:' + (Y.admS / mx * 100).toFixed(1) + '%"></i></b><em class="num">' + Math.round(Y.admS) + ' 個鐘</em></div><div class="yhb"><span>師傅診斷</span><b><i class="t" style="width:' + (Y.techS / mx * 100).toFixed(1) + '%"></i></b><em class="num">' + Math.round(Y.techS) + ' 個鐘</em></div><p class="hint">行政慳咗約等於 ' + fte.toFixed(1) + ' 個全職前台（每週 44 小時）。</p></section>';
  const lv = DEPTS.map(d => { const a = G.s.ai[d.id], l = a ? a.lvl : 0; return '<span class="yai l' + l + (l && !aiReal(d.id) ? ' tool' : '') + '" title="' + d.name + '"><b>' + (l ? 'L' + l : '未用') + '</b>' + d.name + '</span>'; }).join('');
  o += '<section class="ycard"><h4>AI 部署（十六個崗位）</h4><div class="yais">' + lv + '</div><div class="fleg"><span><i class="lg-ai"></i>AI</span><span><i class="lg-tool"></i>普通工具</span><span><i class="lg-off"></i>未用</span></div></section></div>';
  o += '<h4>人</h4><div class="ychips"><span class="ych me">你 · 老闆</span>' + kept.map(p => '<span class="ych">' + p.name + ' · ' + (p.role === 'admin' ? '前台' : p.role === 'onsite' ? '上門師傅' : p.board ? '板級師傅' : '師傅') + '</span>').join('') + tr.map(x => '<span class="ych up">' + x.n + ' · ' + x.k + '</span>').join('') + fired.map(x => '<span class="ych out">' + x.n + ' · ' + x.k + '</span>').join('') + '</div>' + (fired.length ? '' : '<p class="hint">今年冇人離開。</p>');
  o += '<h4>始終要人做嘅</h4><div class="ychips">' + ['拆機', '量度', '焊接', '當面解釋點解貴', '判斷客人講真定假', '決定部機抵唔抵整'].map(t => '<span class="ych hum">' + t + '</span>').join('') + '</div>';
  o += '<h4>手法同口碑</h4><div class="kcs">' + kcard('照實做', Y.scam.no + ' 次', '') + kcard('用過套路', Y.scam.n + ' 次', '', Y.scam.n ? 'bad' : '') + kcard('被揭發', Y.scam.hit + ' 次', '', Y.scam.hit ? 'bad' : '') + '</div><div class="yrep"><b style="width:' + clamp(Y.rep, 0, 100) + '%"></b><span class="num">口碑 ' + Y.rep.toFixed(0) + '</span></div>';
  if (Y.regs.length) o += '<h4>熟客</h4><div class="ychips">' + Y.regs.map(r => { const R = REGS.find(x => x.id === r.id); if (!R) return ''; const t = clamp(Math.round(r.trust || 0), -2, 5), st = r.gone ? 'out' : t >= 4 ? 'up' : ''; return '<span class="ych reg ' + st + '">' + R.n + '<small>' + (r.gone ? '唔再嚟' : t >= 4 ? '介紹咗朋友' : '信任 ' + t) + '</small><em>' + [1, 2, 3, 4, 5].map(k => '<i' + (k <= t ? ' class="on"' : '') + '></i>').join('') + '</em></span>'; }).join('') + '</div>';
  return o + '</div>';
}

/* =====================================================================
   六、開局目標同結局
   ===================================================================== */
function soloGoalCash() { const D = (G.purse && G.purse.divs) || []; return cashNow() + D.reduce((a, x) => a + (x.amt || 0), 0); }
const GOALS = {
  solo: { n: '半年內舖頭現金加分紅去到 $200,000', d: '你用晒積蓄開檔（$15 萬）。半年內舖頭現金加埋分咗入小金庫嘅錢要有 $20 萬，先夠錢搬去大啲、有櫥窗嘅舖。', wk: 26,   /* v1.9.16 由 $25 萬降到 $20 萬，計埋分紅 */
    prog: () => '現金加分紅 ' + fmt$(Math.round(soloGoalCash() / 1000)) + 'k / $200k', ok: () => soloGoalCash() >= 200000, early: 1 },
  community: { n: '隔籬開咗連鎖店：一年後口碑 65 以上、現金唔少過 $350,000', d: '第四個星期，商場地下開咗間連鎖維修店，價錢平、廣告多。你要守住街坊。', wk: 52,
    prog: () => '口碑 ' + G.s.rep.toFixed(0) + ' / 65 · 現金 ' + fmt$(Math.round(cashNow() / 1000)) + 'k', ok: () => G.s.rep >= 65 && cashNow() >= 350000 },
  old: { n: '一年內轉虧為盈：連續 8 個星期賺錢', d: '老店每個月都蝕緊。一年內要做到連續 8 個星期有錢賺，否則家族會決定賣舖。', wk: 52,
    prog: () => '連續賺錢 ' + ((G.goal && G.goal.streak) || 0) + ' / 8 週', ok: () => G.goal && G.goal.streak >= 8, early: 1 },
  allai: { n: '示範：一年後盈利要拋離冇 AI 嘅對照店', d: '全 AI 示範店。一年之後，同一間舖唔用 AI 嘅盈利對比要有明顯差距，先講得通「AI 重構」。', wk: 52,
    prog: () => { const Y = yearData(); return '你 ' + fmt$(Math.round(Y.net / 1000)) + 'k · 對照 ' + fmt$(Math.round(Y.shNet / 1000)) + 'k'; }, ok: () => { const Y = yearData(); return Y.net > Y.shNet + 30000; } }
};
function goalWeek() {
  const g = G.goal || (G.goal = { id: G.sc, st: 0, streak: 0 }), D = GOALS[g.id]; if (!D || g.st) return;
  const h = G.wk; if (h) g.streak = h.profit + (h.oneoff || 0) > 0 ? g.streak + 1 : 0;
  if (G.sc === 'community' && G.s.week === 4) { addEff('demand', 0.88, 0); glog('事件', '商場地下開咗間連鎖維修店，價錢平、廣告多。你嘅新客少咗。', 1); }
  if ((D.early && D.ok()) || G.s.week >= D.wk) { g.st = D.ok() ? 1 : -1; popPush('end', g.st); }
}
function endHTML(st) {
  const D = GOALS[G.goal.id], Y = yearData(), fired = (G.staffLog || []).filter(x => /請走|辭職/.test(x.k)).length, tr = (G.staffLog || []).filter(x => /培訓/.test(x.k)).length, ai = DEPTS.reduce((a, d) => a + G.s.ai[d.id].lvl, 0);
  const tone = st > 0 ? (fired === 0 && tr > 0 ? '你冇炒過一個人，仲將伙記培訓做更值錢嘅工作。AI 接走行政，人去做 AI 做唔到嘅嘢。' : fired === 0 ? '你冇炒過人就做到。' : '你做到目標，代價係 ' + fired + ' 個伙記離開。間舖活落嚟，但佢哋未必。')
    : (ai === 0 ? '你一直冇用 AI。唔係錯，但對手用緊。' : G.scam && G.scam.hit ? '套路蝕咗口碑，客人唔再信你。' : '差少少。睇下 AI 帳單邊個崗位淨效益係負數。');
  return '<h2>' + (st > 0 ? '目標完成' : '時間到，目標未完成') + '：' + D.n + '</h2><p>' + tone + '</p>' + yearHTML(Y, '到而家為止') + '<div class="mbtns"><button class="pill pri" data-act="popOk">繼續經營（自由模式）</button></div>';
}

/* =====================================================================
   七、香港隨機事件：每星期約四成機會一件，要揀點應對
   ===================================================================== */
function addEff(k, v, weeks) { (G.eff = G.eff || []).push({ k: k, v: v, until: weeks ? G.s.week + weeks : 0 }); }
function effApply() { G.eff = (G.eff || []).filter(e => !e.until || e.until > G.s.week); G.s.mod = Object.assign({}, MOD0); G.eff.forEach(e => { G.s.mod[e.k] = (G.s.mod[e.k] || 1) * e.v; }); if (typeof compPressure === 'function') G.s.mod.demand = (G.s.mod.demand || 1) * (1 - compPressure()); }
const anyStaff = r => G.s.staff.filter(p => !r || p.role === r);
const EVENTS = [
  { id: 'typhoon', once: 0, w: () => { const m = (G.s.week - 1) % 52 / WPM; return m >= 5 && m < 10 ? 1.5 : 0.3; }, t: '天文台話今晚掛八號風球，最快聽朝先除。',
    c: [['聽日停工一日，叫伙記留喺屋企', () => { addEff('demand', 0.85, 1); G.morale = clamp((G.morale || 70) + 3, 0, 100); return '停咗一日，少咗單，但伙記覺得你識做。'; }],
      ['聽日照開，叫伙記照返工', () => { G.s.rep = clamp(G.s.rep - 1, 5, 98); G.morale = clamp((G.morale || 70) - 12, 0, 100); return '有街坊影到你叫伙記風球返工，放咗上網。口碑 -1，士氣跌。'; }],
      ['停工，但 WhatsApp 照接查詢（要部署查詢 AI）', () => { addEff('demand', G.s.ai.reply.lvl ? 0.93 : 0.85, 1); return G.s.ai.reply.lvl ? 'AI 喺停工期間照覆客、約時間，少咗嘅單唔多。' : '冇 AI 覆客，查詢積晒喺度，同停工差唔多。'; }]] },
  { id: 'iphone', once: 1, w: () => (G.s.week - 1) % 52 >= 34 && (G.s.week - 1) % 52 < 40 ? 3 : 0.4, t: '新 iPhone 今日開賣。好多人唔換新機，改為攞舊機嚟換電池、換 mon。',
    c: [['出「換電池送保護貼」優惠（宣傳 $2,000）', () => { oneOff(G.s, -2000, '新機推出優惠宣傳'); addEff('demand', 1.25, 2); return '兩個星期查詢多咗兩成半。'; }], ['照舊', () => { addEff('demand', 1.1, 2); return '自然多咗一成生意。'; }]] },
  { id: 'school', once: 0, w: () => { const m = (G.s.week - 1) % 52 / WPM; return m >= 6.5 && m < 8 ? 3 : 0.2; }, t: '開學前，學生同家長拎手提電腦嚟清灰、換電池、裝軟件。',
    c: [['學生證九五折，搶多啲單', () => { addEff('price', 0.95, 3); addEff('demand', 1.25, 3); return '三個星期多咗兩成半單，每單少收半成。'; }], ['照舊', () => { addEff('demand', 1.12, 3); return '自然多咗一成。'; }]] },
  { id: 'rent', once: 1, w: () => G.s.week >= 20 ? 1 : 0, t: '業主話續約要加租一成。',
    c: [['接受', () => { addEff('rent', 1.1, 0); return '租金加一成。'; }], ['同業主講價', () => { if (gr() < 0.5) { addEff('rent', 1.05, 0); return '講返一半，加半成。'; } addEff('rent', 1.1, 0); return '業主唔肯減，照加一成。'; }],
      ['叫 AI 整理附近舖租數據再講價（要部署帳目 AI L2）', () => { const ok = G.s.ai.books.lvl >= 2 && gr() < 0.75; addEff('rent', ok ? 1.04 : 1.1, 0); return ok ? '你攞住數據講，業主只加 4%。' : (G.s.ai.books.lvl >= 2 ? '數據有用，但業主照加一成。' : '你冇部署帳目 AI，冇數據，照加一成。'); }]] },
  { id: 'aifee', once: 1, cond: () => aiAny(), w: () => 1, t: 'AI 工具供應商宣佈下個月起加價三成。',
    c: [['接受', () => { addEff('aifee', 1.3, 0); return 'AI 月費加三成。'; }], ['轉用平啲嘅工具（遷移費 $3,000）', () => { oneOff(G.s, -3000, '轉換 AI 工具'); G.morale = clamp((G.morale || 70) - 4, 0, 100); G.s.dataQ = clamp(G.s.dataQ - 0.08, 0, 1); return '月費冇加，但轉工具要重新設定，資料質素跌咗少少，伙記又要再學。'; }],
      ['將最貴嗰個崗位降一級', () => { let best = null, bf = 0; DEPTS.forEach(d => { const a = G.s.ai[d.id]; if (a.lvl) { const f = d.levels[a.lvl - 1].fee; if (f > bf) { bf = f; best = d; } } }); if (!best) return '冇崗位可以降。'; const a = G.s.ai[best.id]; a.lvl--; a.prev = a.lvl; addEff('aifee', 1.3, 0); return best.name + ' 降到 L' + a.lvl + '，月費慳返啲，但嗰個崗位又要多啲人手。'; }]] },
  { id: 'rival', once: 1, w: () => 0.6, t: '隔籬嗰間維修舖用套路呃客，俾海關拉咗，上咗新聞。',
    c: [['趁機賣廣告「明碼實價、唔整唔收錢」（$1,500）', () => { oneOff(G.s, -1500, '明碼實價廣告'); addEff('demand', 1.25, 4); return '四個星期多咗兩成半新客。' + (G.scam && G.scam.n ? '不過你自己都用過套路，小心。' : ''); }], ['照舊', () => { addEff('demand', 1.12, 4); return '佢啲客自然流咗啲過嚟。'; }]] },
  { id: 'complain', once: 0, cond: () => G.s.week > 4, w: () => (G.s.rep < 58 ? 1.2 : 0.3) + (G.scam && G.scam.hit ? 1 : 0), t: '有客人喺 Facebook 屋邨群組話你整機慢、態度差，好多人 like。',
    c: [['公開回覆道歉，送佢一次免費檢查（$1,000）', () => { oneOff(G.s, -1000, '回應網上投訴'); G.s.rep = clamp(G.s.rep + 1, 5, 98); return '大部分人覺得你有誠意。口碑 +1。'; }], ['唔理', () => { G.s.rep = clamp(G.s.rep - 2, 5, 98); return '帖文越傳越遠。口碑 -2。'; }],
      ['叫 AI 寫回覆（要部署查詢或者社交媒體 AI）', () => { const so = G.s.ai.social && G.s.ai.social.lvl >= 2; if (!G.s.ai.reply.lvl && !so) { G.s.rep = clamp(G.s.rep - 2, 5, 98); return '你冇部署 AI，最後冇回。口碑 -2。'; } if (gr() < (so ? 0.75 : 0.6)) { G.s.rep = clamp(G.s.rep + 0.5, 5, 98); return 'AI 寫得得體，你改咗兩句先出。口碑 +0.5。'; } G.s.rep = clamp(G.s.rep - 1.5, 5, 98); aiLoss('bot', 0); return 'AI 回覆好似罐頭，有人截圖話「連道歉都係機械人寫」。口碑 -1.5。'; }]] },
  /* v1.3 社交媒體事件 */
  { id: 'postpriv', once: 0, cond: () => G.s.ai.social && G.s.ai.social.lvl >= 1 && G.s.week > 3, w: () => (G.s.review ? 0.35 : 1.0) * (G.s.consent < 0.6 ? 1.5 : 1), t: '有客人留言：「你哋個帖影到我部機鎖機畫面，見到我個名同相，我冇話過畀你影！」',
    c: [['即刻刪帖、私訊道歉，送一張保護貼', () => { oneOff(G.s, -80, '私隱投訴：送保護貼'); G.s.rep = clamp(G.s.rep - 0.3, 5, 98); return '客人收貨。口碑 -0.3。之後收機單要寫清楚「同意影相」。'; }],
      ['唔刪，話「冇影到你個樣」', () => { G.s.rep = clamp(G.s.rep - 2.5, 5, 98); if (gr() < 0.3) { oneOff(G.s, -3000, '私隱投訴：律師信'); return '客人截圖去屋邨群組兼寄律師信。口碑 -2.5，律師費 $3,000。'; } return '客人截圖去屋邨群組。口碑 -2.5。'; }],
      ['刪帖，之後所有相交 AI 自動遮屏幕同序號（要社交媒體 L2）', () => { if (G.s.ai.social.lvl < 2) { G.s.rep = clamp(G.s.rep - 0.5, 5, 98); return '你未部署 L2，冇得自動遮，淨係刪咗帖。口碑 -0.5。'; } G.s.consent = clamp(G.s.consent + 0.05, 0.4, 0.95); return '刪咗帖兼改流程。之後出帖前 AI 先遮私隱，人手再睇一次。客人肯畀你影嘅比例都高咗。'; }]] },
  { id: 'viral', once: 0, cond: () => G.s.ai.social && G.s.ai.social.lvl >= 2 && G.s.rep > 60, w: () => 0.25 * G.s.ai.social.lvl, t: '你條「三十秒換屏」短片突然多人睇，私訊爆晒，好多人問聽日有冇位。',
    c: [['照常做，排唔到就叫人遲啲', () => { addEff('demand', 1.12, 2); return '兩個星期多咗新客，但排期長咗，有啲人等唔切。'; }],
      ['叫師傅週末加班兩日（$2,400）', () => { oneOff(G.s, -2400, '短片爆紅：週末加班'); addEff('demand', 1.18, 2); G.morale = clamp((G.morale || 70) - 4, 0, 100); return '多咗新客兼接得切，但伙記有啲攰。士氣 -4。'; }],
      ['趁機出「留言送保護貼」活動（$1,500）', () => { oneOff(G.s, -1500, '短片爆紅：送保護貼活動'); addEff('demand', 1.15, 3); return '三個星期新客多咗，好多人留言追蹤。'; }]] },
  /* v1.4 新生意事件 */
  { id: 'stolen', once: 0, cond: () => lvlOf(G.s, 'resale') >= 1 && G.s.week > 2, w: () => [0, 0.9, 0.4, 0.3][lvlOf(G.s, 'resale')], t: '有個後生仔想賣部幾乎全新嘅手機畀你，開價好平，但話「單唔見咗」，部機仲登入緊別人個帳戶。',
    c: [['唔收，叫佢帶單同解鎖先再嚟', () => '佢走咗。之後隔籬舖話有警察上嚟查一部報失手機。你避過一劫。'],
      ['照收，平價嘛', () => { if (gr() < 0.6) { oneOff(G.s, -900, '收咗報失手機，充公兼白付'); G.s.rep = clamp(G.s.rep - 1.5, 5, 98); return '部機係報失機，警察上嚟取走，$900 白付，口碑 -1.5。收二手機一定要查來源。'; } oneOff(G.s, 1100, '轉售來歷不明手機'); return '今次冇事，轉手賺咗 $1,100。但呢種生意遲早出事。'; }],
      ['叫 AI 查序號同帳戶狀態再決定（要回收 L2）', () => { if (lvlOf(G.s, 'resale') < 2) return '你未部署 L2，冇得自動查。你最後唔收。'; return 'AI 查到部機報咗失，你即刻拒收。AI 幫到手，但決定收唔收、要唔要報警，都係你。'; }]] },
  { id: 'b2burgent', once: 0, cond: () => (G.s.b2bN || 0) >= 1, w: () => 0.6, t: '有份保養合約嘅補習社打嚟：「全部電腦開唔到機，下晝有堂，可唔可以即刻上嚟？」',
    c: [['老闆親自即刻上門（舖頭停兩個鐘）', () => { addEff('demand', 0.97, 1); G.s.rep = clamp(G.s.rep + 0.5, 5, 98); return '原來係總掣跳咗加一部交換器壞。客人好滿意，續約機會高。口碑 +0.5。'; }],
      ['叫佢等聽日', () => { G.s.b2bN = Math.max(0, (G.s.b2bN || 1) - 1); G.s.rep = clamp(G.s.rep - 1, 5, 98); return '補習社話合約寫明四個鐘內處理，唔續約。口碑 -1。'; }],
      ['先遙距睇（要企業合約 L3 或者遙距支援）', () => { if (lvlOf(G.s, 'b2b') < 3 && !lvlOf(G.s, 'remote')) return '你冇遙距工具，最後都係要上門，遲咗一個鐘。'; G.s.rep = clamp(G.s.rep + 0.3, 5, 98); return '遙距睇到係網絡問題，教佢重開交換器就搞掂，唔使出門。口碑 +0.3。'; }]] },
  { id: 'raise', once: 0, cond: () => anyStaff('tech').length > 0 && !(G.evLast && G.evLast.raise > G.s.week - 26), w: () => 0.7, t: () => anyStaff('tech')[0].name + ' 話隔籬舖出多三千，問你加唔加人工。',
    c: [['加 8%', () => { const p = anyStaff('tech')[0]; p.pay = Math.round(p.pay * 1.08 / 100) * 100; G.morale = clamp((G.morale || 70) + 10, 0, 100); return p.name + ' 留低，人工 ' + fmt$(p.pay) + '。士氣升。'; }],
      ['唔加', () => { const p = anyStaff('tech')[0]; if (gr() < 0.35) { dismissQuiet(p.name); staffLog(p.name, '自己辭職'); return p.name + ' 下個月走咗。要搵人頂。'; } G.morale = clamp((G.morale || 70) - 10, 0, 100); return p.name + ' 冇走，但做嘢冇咁落力。士氣跌。'; }],
      ['唔加人工，出錢送佢讀板級課程（$12,000）', () => { const p = anyStaff('tech')[0]; if (p.board) { G.morale = clamp((G.morale || 70) + 5, 0, 100); return p.name + ' 已經識板級，佢話「咁不如加人工」。士氣微升。'; } retrain(p.name); return p.name + ' 好開心，六個星期後識做板級。'; }]] },
  { id: 'privacy', once: 1, cond: () => aiAny(), w: () => 0.8, t: '私隱專員公署發指引：用 AI 處理客人資料，要講明用途同取得同意。',
    c: [['更新私隱政策、收機加同意書（$4,000）', () => { oneOff(G.s, -4000, '私隱合規'); G.s.rep = clamp(G.s.rep + 1, 5, 98); G.s.consent = clamp(G.s.consent + 0.05, 0.4, 0.95); return '做好合規，客人更放心畀資料。口碑 +1。'; }],
      ['暫時唔理', () => { if (gr() < 0.3) { G.s.rep = clamp(G.s.rep - 3, 5, 98); return '有客人發現你將佢部機嘅相同資料畀咗 AI 處理，投訴到上報紙。口碑 -3。'; } return '暫時冇事，但風險仲喺度。'; }]] },
  { id: 'blackout', once: 0, w: () => 0.4, t: '大廈維修，聽日下晝停電半日。',
    c: [['照停，半日唔做', () => { addEff('demand', 0.93, 1); return '少咗半日生意。'; }], ['租發電機照開（$800）', () => { oneOff(G.s, -800, '租發電機'); return '照常營業。'; }]] },
  { id: 'school2', once: 0, cond: () => G.s.week > 3, w: () => 0.5, t: '附近小學想你上門處理三十部電腦嘅重灌同清灰，報價 $9,000，要兩日內做完。',
    c: [['接，全部人加班兩日', () => { oneOff(G.s, 9000, '小學上門大單'); G.morale = clamp((G.morale || 70) - 8, 0, 100); addEff('demand', 0.9, 1); return '收 $9,000。舖頭嗰邊兩日做少咗，伙記好攰。'; }],
      ['接，用 AI 排單同路線（要部署排單 AI L2）', () => { oneOff(G.s, 9000, '小學上門大單'); if (G.s.ai.sched.lvl >= 2) { G.morale = clamp((G.morale || 70) - 2, 0, 100); return 'AI 排好路線同次序，一日半做完。收 $9,000。'; } G.morale = clamp((G.morale || 70) - 8, 0, 100); addEff('demand', 0.9, 1); return '你冇部署排單 AI，最後都係全部人加班。收 $9,000。'; }], ['唔接', () => '冇接。']] },
  { id: 'diagfail', once: 0, cond: () => G.s.ai.diag.lvl >= 1, w: () => G.s.review ? 0.3 : 1, t: '有客投訴：AI 診斷話係電池問題，換完電池都係唔開機，最後發現係主板。',
    c: [['退返電池錢，同客道歉（$450）', () => { oneOff(G.s, -450, 'AI 診斷錯退款'); aiLoss('diag', 450); G.s.rep = clamp(G.s.rep + 0.3, 5, 98); return '客人收貨。'; }], ['堅持係兩個問題，照收', () => { G.s.rep = clamp(G.s.rep - 1.2, 5, 98); return '客人唔服，喺網上寫負評。口碑 -1.2。'; }],
      ['以後 AI 診斷結果一定要師傅覆核', () => { G.s.review = true; oneOff(G.s, -450, 'AI 診斷錯退款'); aiLoss('diag', 450); return '退咗錢，亦開咗「有人審核」。出錯少咗，但每單要多少少時間覆核。'; }]] },
  { id: 'fear', once: 1, cond: () => aiAny() && G.s.staff.length > 0, w: () => 1.2, t: '伙記私下問你：「用咗 AI，係咪遲早炒晒我哋？」',
    c: [['承諾唔裁人，會安排培訓轉型', () => { G.morale = clamp((G.morale || 70) + 15, 0, 100); G.promise = 1; return '士氣升。記住你講過嘅嘢——之後請走人，大家會覺得你呃佢哋。'; }], ['老實講：要睇生意', () => { G.morale = clamp((G.morale || 70) - 6, 0, 100); return '佢哋明白，但開始留意有冇其他工。士氣跌。'; }], ['唔回應', () => { G.morale = clamp((G.morale || 70) - 10, 0, 100); return '伙記之間開始傳「老細想炒人」。士氣跌。'; }]] }
];
function eventWeek() {
  if (G.demo || G.s.week < 2 || gr() > 0.42) return;
  const L = EVENTS.filter(e => !(e.once && (G.evDone || {})[e.id]) && (!e.cond || e.cond()) && e.w() > 0), tot = L.reduce((a, e) => a + e.w(), 0); if (!tot) return;
  let q = gr() * tot, e = L[0]; for (const x of L) { q -= x.w(); if (q <= 0) { e = x; break; } }
  (G.evDone = G.evDone || {})[e.id] = 1; (G.evLast = G.evLast || {})[e.id] = G.s.week; popPush('event', e.id);
}
function evHTML(id, res) {
  const e = EVENTS.find(x => x.id === id), t = typeof e.t === 'function' ? e.t() : e.t;
  if (res !== undefined) return '<h2>事件</h2><p>' + t + '</p><p class="evres">' + res + '</p><div class="mbtns"><button class="pill pri" data-act="popOk">知道</button></div>';
  return '<h2>事件</h2><p>' + t + '</p><div class="mcol">' + e.c.map((c, i) => '<button class="pill' + (i ? '' : ' pri') + '" data-act="evDo" data-v="' + id + ':' + i + '">' + c[0] + '</button>').join('') + '</div>';
}
function evDo(v) { const p = v.split(':'), e = EVENTS.find(x => x.id === p[0]); if (!e) return popDone(); const res = e.c[+p[1]][1](); glog('事件', (typeof e.t === 'function' ? e.t() : e.t) + ' → ' + e.c[+p[1]][0] + '：' + res, 0); modal(evHTML(p[0], res)); }

/* =====================================================================
   八、熟客：有名有性格，記得你點對佢
   ===================================================================== */
const REGS = [
  { id: 'chanbak', n: '陳伯', cat: 'lapBasic', ct: 'naive', dev: '公文包 B14', s: '退休，部手提電腦成日「中毒」，其實多數係開咗太多視窗。', hi: ['後生仔，又係我呀，部電腦又慢咗。', '有你喺度真係安心。', '上次收我咁貴，今次平啲好唔好？'] },
  { id: 'ken', n: '阿 Ken', cat: 'phoneBasic', ct: 'rush', dev: '曉光 14 Pro', s: '大學生，一個學期跌爛兩次手機，趕住返 Lab。', hi: ['老細救命，部機又爆咗，下晝要交功課！', '今次都一樣快手吖嘛？', '上次整完又有問題，今次唔好咁啦。'] },
  { id: 'wongtai', n: '黃太', cat: 'pc', ct: 'savvy', dev: '寫字樓細機箱', s: '茶餐廳老闆娘，收銀機一停就冇得做生意。', hi: ['收銀機唔郁呀，今日晏晝點算！', '你整嘢我放心，熟客價吖。', '我問過隔籬舖，佢哋平好多喎。'] },
  { id: 'jason', n: 'Jason', cat: 'lapBasic', ct: 'savvy', dev: '曉光 Book Air', s: 'IT 人，自己識拆機，但冇工具。會問你用咩零件。', hi: ['我諗係風扇，你幫我確認下。', '你上次嗰份報告寫得好清楚。', '我想睇下換落嚟嘅舊零件。'] },
  { id: 'leung', n: '梁姑娘', cat: 'phoneBasic', ct: 'rush', dev: '北極星 S5', s: '護士，返夜更，手機一定要即日拎返。', hi: ['我放工順路拎，七點前得唔得？', '上次即日整好，幫咗我大忙。', '上次遲咗一日，我差啲搵唔到病房。'] },
  { id: 'ho', n: '何生', cat: 'phoneSmall', ct: 'rush', dev: '曉光 13', s: '地產經紀，手機係佢搵食工具。', hi: ['尾插又鬆咗，我啲客搵唔到我！', '介紹咗兩個同事嚟你度。', '我唔想再等，今日一定要整好。'] },
  { id: 'tingting', n: '婷婷', cat: 'tablet', ct: 'naive', dev: '曉光 Pad 9', s: '中學生，平板係上網課用，媽媽陪住嚟。', hi: ['塊 mon 裂咗……媽咪話唔好太貴。', '上次整完好好用！', '同學話你哋呃人，係咪真㗎？'] },
  { id: 'lee', n: '李老闆', cat: 'onsite', ct: '', dev: '寫字樓電腦', s: '小型寫字樓老闆，十幾部電腦，叫上門。', hi: ['我哋寫字樓打印機又連唔到。', '我考慮同你簽年費保養。', '上次上門遲咗，我啲員工等咗成朝。'] },
  { id: 'cheung', n: '張師奶', cat: 'data', ct: 'naive', dev: '極地外置硬碟 2TB', s: '個硬碟入面有個仔細個嘅相，錢唔係問題。', hi: ['求下你，入面啲相好緊要……', '多謝你救返啲相，我喊咗成晚。', '你上次話救唔到，隔籬救到喎。'] },
  { id: 'fai', n: '阿輝', cat: 'pc', ct: 'savvy', dev: '打機桌面機', s: '打機發燒友，每半年升級一次，對價錢好敏感。', hi: ['我想升顯示卡，火牛頂唔頂到？', '你砌機行線好靚，我放咗上網。', '網購平好多，你點解貴咁多？'] },
  { id: 'so', n: '蘇小姐', cat: 'lapBasic', ct: 'savvy', dev: '蘭亭 Pavi 14', s: '設計師，部手提電腦入面全部係客人檔案。', hi: ['今個星期有 deadline，可唔可以快啲？', '你哋處理資料好小心，我好放心。', '我部機返嚟之後少咗啲檔案。'] },
  { id: 'lau', n: '劉 Sir', cat: 'lapBasic', ct: 'rush', dev: '山嵐 Vista 15', s: '中學老師，開學前一定要搞掂部電腦。', hi: ['開學前搞唔搞得掂？', '我同學校同事講咗你好可靠。', '上次換完鍵盤，中間浮起咗。'] }
];
function regPick(t) {
  if (G.demo || gr() > 0.14) return; const R = G.regs || (G.regs = {});
  const L = REGS.filter(r => r.cat === t.cat && !(R[r.id] && (R[r.id].gone || R[r.id].act))); if (!L.length) return;
  const r = L[Math.floor(gr() * L.length)], st = R[r.id] || (R[r.id] = { trust: 0, n: 0, gone: 0, scam: 0, ref: 0 });
  t.reg = r.id; t.cust = r.n; t.ct = r.ct; st.act = t.id; if ((DEVN[t.cat] || []).indexOf(r.dev) >= 0) t.dev = r.dev;
}
function regArrive(t) { if (!t.reg) return; const r = REGS.find(x => x.id === t.reg), st = G.regs[t.reg]; glog('熟客', r.n + '：「' + r.hi[st.trust < 0 ? 2 : st.n > 0 && st.trust >= 1 ? 1 : 0] + '」', 0); }
function regDone(t) {
  if (!t.reg || t.regDone) return; t.regDone = 1; const r = REGS.find(x => x.id === t.reg), st = G.regs[t.reg]; st.act = 0; st.n++;
  let d = 1; if (t.hsc >= 90) d++; if (t.scam && t.scam !== 'no') { d -= 3; st.scam++; } if (t.redo) d--; if (t.ct === 'rush' && G.day > t.day) d--; st.trust += d;
  if (st.trust >= 4 && !st.ref) { st.ref = 1; G.s.base += 8; glog('熟客', r.n + ' 介紹咗朋友嚟你度。回頭客基數 +8。', 1); }
  if (st.trust <= -2 && !st.gone) { st.gone = 1; G.s.rep = clamp(G.s.rep - 0.5, 5, 98); glog('熟客', r.n + ' 話以後唔再嚟，仲叫身邊人唔好嚟。口碑 -0.5。', 1); }
}
function regsHTML() {
  const R = G.regs || {};
  return '<p class="hint">熟客會重複出現，記得你上次點對佢：整得好、即日交（趕時間嘅客）會加信任；用套路、要返修、拖延會減。信任夠高會介紹朋友嚟；跌到負數就唔再嚟，仲會講你壞話。</p>' +
    REGS.map(r => { const s = R[r.id], tr = s ? s.trust : 0; return '<div class="trow"><div><b>' + r.n + (CTYPE[r.ct] ? ' · ' + CTYPE[r.ct].n : '') + '</b><span>' + r.s + '</span></div><div class="tr">' + (!s ? '<span class="chip">未嚟過</span>' : s.gone ? '<span class="chip st-wait">唔再嚟</span>' : '<span class="chip">嚟咗 ' + s.n + ' 次</span><span class="num trust ' + (tr >= 0 ? 'ok' : 'bad') + '">信任 ' + (tr > 0 ? '+' : '') + tr + '</span>' + (s.ref ? '<span class="chip">介紹咗朋友</span>' : '') + (s.act ? '<span class="chip st-work">而家有單</span>' : '')) + '</div></div>'; }).join('');
}

/* =====================================================================
   九、落手做：個人紀錄、三星、每日挑戰
   ===================================================================== */
const CHALL = [['nohint', '唔用提示'], ['fast', '用時唔超過行內標準八成'], ['clean', '零失誤']];
function dailyChal() { const ks = Object.keys(PROCS).filter(k => k !== 'bdiag'), d = G.day; return { pid: ks[(d * 7919 + 13) % ks.length], c: CHALL[d % 3], done: G.chalDone === d }; }
function chalStars(sc, mins, std) { return sc >= 95 && mins <= std ? 3 : sc >= 80 ? 2 : sc >= 60 ? 1 : 0; }
function recordRun(pid, sc, mins, fatal, hinted, errs) {
  const P = PROCS[pid], best = G.best || (G.best = {}), b = best[pid], st = fatal ? 0 : chalStars(sc, mins, P.std); let out = '';
  const nb = !fatal && (!b || sc > b.sc || (sc === b.sc && mins < b.mins));
  if (nb) best[pid] = { sc: sc, mins: Math.round(mins), st: Math.max(st, b ? b.st : 0) }; else if (b) b.st = Math.max(b.st, st);
  out += '挑戰星 ' + '★'.repeat(st) + '☆'.repeat(3 - st) + (nb ? '（新紀錄）' : b ? '（個人最佳 ' + b.sc + ' 分、' + b.mins + ' 分鐘）' : '') + '。';
  const ch = dailyChal();
  if (!ch.done && ch.pid === pid && !fatal && sc >= 70) {
    const ok = ch.c[0] === 'nohint' ? !hinted : ch.c[0] === 'fast' ? mins <= P.std * 0.8 : errs === 0;
    if (ok) { G.chalDone = G.day; G.s.rep = clamp(G.s.rep + 0.3, 5, 98); G.xp[pid] = (G.xp[pid] || 0) + 1; out += ' 完成今日挑戰（' + ch.c[1] + '）：片段放上網，口碑 +0.3，熟練度 +1。'; }
    else out += ' 今日挑戰未過（要' + ch.c[1] + '）。';
  }
  return out;
}
function chalHTML() {
  const ch = dailyChal(), P = PROCS[ch.pid];
  return '<div class="chal"><div><b>今日挑戰：' + P.name + '</b><span>條件：' + ch.c[1] + '，而且 70 分以上。完成：口碑 +0.3、熟練度 +1。每日換一個。</span></div>' + (ch.done ? '<span class="chip">已完成</span>' : '<button class="pill pri" data-act="practice" data-v="' + ch.pid + ':' + P.models[0] + '">挑戰</button>') + '</div>';
}

/* ---------- 每週一：由 startWeek 叫 ---------- */
function lifeWeekBefore() {   /* shopStep 之前：結上星期帳、套用事件效果 */
  if (G.demo) return effApply();
  const b = G.wk && aiBill(); if (b) { (G.bills = G.bills || []).push(b); if (G.bills.length > 104) G.bills.shift(); if (G.billPop !== false) popPush('bill', G.bills.length - 1); }
  G.aiW = {}; effApply();
}
/* v1.4 每週新生意摘要入日誌 */
function bizLog() {
  const h = G.wk; if (!h) return; const t = [];
  if (lvlOf(G.s, 'resale')) t.push('回收轉售 ' + (h.resN || 0).toFixed(1) + ' 部');
  if (lvlOf(G.s, 'b2b')) t.push('企業合約 ' + (h.b2bN || 0) + ' 份');
  if (lvlOf(G.s, 'remote')) t.push('遙距支援 ' + (h.remN || 0).toFixed(1) + ' 單');
  if (lvlOf(G.s, 'promo') && (h.slow || h.busy)) t.push(h.slow ? '排期空，出咗淡市優惠' : '排期滿，收加急費');
  if (t.length) glog('財務', '上星期新生意：' + t.join('、') + '。', 0);
}
function lifeWeekAfter(newT) {   /* shopStep 同開單之後 */
  if (G.demo) return;
  newT.forEach(regPick); aiWeekCosts(newT); moraleWeek(); goalWeek(); eventWeek(); bizLog(); if (typeof bizWeek === 'function') bizWeek(newT);
  if (G.s.week > 1 && (G.s.week - 1) % 52 === 0) popPush('year', G.s.week - 1);
}
const POPR = {
  bill: i => { const b = G.bills[i]; if (!b) return ''; return '<h2>AI 帳單：第 ' + b.w + ' 週</h2><p>上個星期 AI 幫你慳咗幾多、使咗你幾多。</p>' + billHTML(b) + '<div class="mbtns"><button class="pill pri" data-act="popOk">知道</button><button class="pill" data-act="billOff">唔好每星期自動彈（可以喺財務 → AI 帳單睇）</button></div>'; },
  event: id => evHTML(id),
  year: w => yearHTML(yearData(w), '年結報告：第 ' + Math.ceil(w / 52) + ' 年') + '<div class="mbtns"><button class="pill pri" data-act="popOk">繼續</button></div>',
  end: st => endHTML(st),
  goal: () => { const D = GOALS[G.sc]; return D ? '<h2>開局目標：' + D.n + '</h2><p>' + D.d + '</p><p class="num">' + D.prog() + (G.goal && G.goal.st ? '' : ' · 剩 ' + Math.max(0, D.wk - G.s.week) + ' 個星期') + '</p><div class="mbtns"><button class="pill pri" data-act="popOk">開始</button></div>' : ''; }
};
function goalChip() {
  const D = GOALS[G.sc]; if (!D || G.demo) return ''; const g = G.goal || {}; if (g.st) return '';   /* v1.9.16 完成或者時間到之後唔再顯示 */
  return '<button class="goalchip' + (g.st > 0 ? ' ok' : g.st < 0 ? ' bad' : '') + '" data-act="goal"><b>' + (g.st > 0 ? '目標完成' : g.st < 0 ? '目標未完成' : '目標') + '</b>' + D.prog() + (g.st ? '' : ' · 剩 ' + Math.max(0, D.wk - G.s.week) + ' 週') + '</button>';
}
