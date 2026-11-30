/* p_real（v1.7.7）：真實營運細節。全部數字係示範估算，見 docs/KNOWN_ISSUES.md。
   一、報價後等客人覆（有人唔整，只收檢查費）
   二、冇人取機（追客、按金、60 日後處理）
   三、保養期（30／90／180 日；過期收錢；爭拗彈窗）
   四、客人資料私隱事件
   五、零件入貨渠道（深水埗、網上、原廠／授權）同假貨
   六、收二手機查失竊同帳戶鎖
   七、人流時段、週末、農曆新年休息
   八、員工食飯、休息日、病假
   九、AI 出事事件
   同類事件都有幾個版本（rlV 隨機揀），唔會次次一樣。 */

/* ---------- 共用 ---------- */
function rlNow() { return G.day * 1440 + G.t; }
function rlV(id, n) { const k = G.evVar = G.evVar || {}; if (!k[id] || k[id].w !== G.s.week) k[id] = { w: G.s.week, i: Math.floor(gr() * n) }; return k[id].i; }
function rlGap(id, wk) { const l = (G.evLast || {})[id]; return l == null || G.s.week - l >= wk; }
function rlLv(id) { return G.s.ai[id] ? G.s.ai[id].lvl : 0; }
STN.quote = '等客覆報價'; STN.declined = '客唔整';

/* =====================================================================
   一、報價後等客人覆
   ===================================================================== */
const QWHY = ['話要問吓屋企人先', '話上網睇吓新機幾錢先', '話隔籬報平 $200，諗吓', '話等出糧先整', '話部機好舊，未知抵唔抵', '話公司報銷，要問吓老闆'];
const QNO = ['覆話換新機算，唔整喇', '覆話太貴，去咗隔籬', '冇覆，打過去先話唔整', '話部機唔要喇，淨係想救相（已經同步咗雲端）', '話屋企人送咗部新嘅'];
const QYES = ['覆 OK，照報價整', '覆話盡快整', '問清楚保養幾耐之後話整', '討價還價唔成，最後都話整'];
function rlQuoteP(t) {
  if (t.back || t.biz || t.tut || G.demo || t.price <= 0 || t.cat === 'onsite' || t.cat === 'b2b') return 0;
  let p = 0.1 + (t.price > 800 ? 0.15 : 0) + (t.price > 1500 ? 0.1 : 0) + ((SVC.find(c => c.id === t.cat) || {}).hard ? 0.1 : 0);
  return clamp(p, 0, 0.45);
}
function rlAcceptP(t) {
  let a = 0.7 - (t.price > 1500 ? 0.1 : 0) - (t.ct === 'savvy' ? 0.06 : 0) + (t.reg ? 0.12 : 0);
  if (rlLv('reply') >= 2) a += 0.06; if (rlLv('care') >= 2) a += 0.04;   /* AI 即時解釋報價、跟進 */
  if (G.dep === 'part') a -= 0.04; if (G.warr === 180) a += 0.04; else if (G.warr === 30) a -= 0.03;
  return clamp(a, 0.35, 0.92);
}
const assign0r = assign;
assign = function (t) {
  assign0r(t);
  if (t.st === 'queue' && !t.qd) { t.qd = 1; if (gr() < rlQuoteP(t)) {
    const fast = rlLv('reply') >= 2 ? 0.45 : 1, wait = (120 + gr() * 1500) * fast;
    t.st = 'quote'; t.qUntil = rlNow() + wait; t.qWhy = pick(QWHY);
    glog('維修', '#' + t.id + ' ' + t.cust + '：檢查完報價 ' + fmt$(t.price) + '，客人' + t.qWhy + '。' + (fast < 1 ? 'AI 已經 WhatsApp 咗報價明細同保養條款。' : ''));
  } }
};
function rlQuoteTick() {
  const now = rlNow();
  G.tickets.forEach(t => {
    if (t.st !== 'quote' || now < t.qUntil) return;
    if (gr() < rlAcceptP(t)) { t.st = 'queue'; glog('維修', '#' + t.id + ' ' + t.cust + ' ' + pick(QYES) + '。'); return; }
    const fee = Math.min(CHECK_FEE, t.price); oneOff(G.s, -(t.price - fee), '報價後客人唔整：#' + t.id + ' ' + t.dev + '（只收檢查費）');
    t.price = fee; t.decl = 1; t.svc = '只收檢查費（客人唔整）'; t.st = 'ready'; t.pd = G.day; t.pt = Math.min(CLOSE - 5, G.t + 60); if (!isOpenDay(G.day) || G.t > CLOSE - 60) { t.pd = nextOpenDay(G.day); t.pt = OPEN + 30; }
    G.qStat = G.qStat || { no: 0, yes: 0 }; G.qStat.no++;
    glog('維修', '#' + t.id + ' ' + t.cust + ' ' + pick(QNO) + '。收返檢查費 ' + fmt$(fee) + '，部機原裝還返。', 1);
  });
}

/* =====================================================================
   二、冇人取機
   ===================================================================== */
const NCWHY = ['去咗旅行', '唔記得咗', '換咗新機，舊機唔要', '電話打唔通', '話好忙遲啲嚟', '搬咗屋'];
function rlNoShowP(t) { if (t.back || t.biz || t.decl || G.demo || t.price <= 0) return 0; let p = 0.03 + (t.price > 2000 ? 0.02 : 0); if (G.dep === 'part') p *= 0.5; return p; }
const finishTicket0r = finishTicket;
finishTicket = function (t) {
  const r = finishTicket0r(t);
  if (t.st === 'ready' && !t.biz) {
    t.wEnd = G.day + (G.warr || 90);
    if (!t.nc && gr() < rlNoShowP(t)) { const dep = G.dep === 'part' ? Math.round(t.price * 0.3 / 10) * 10 : 0; t.nc = 1; t.ncDay = G.day; t.ncDep = dep; t.ncWhy = pick(NCWHY); t.pd = G.day + 9999; oneOff(G.s, -(t.price - dep), '客人未取機未畀錢：#' + t.id + (dep ? '（已收按金 ' + fmt$(dep) + '）' : '')); }
    /* 遲啲先壞：假貨同拆機件易啲壞 */
    let pl = 0.035 + (t.fake ? 0.12 : 0) + (G.s.grade === 'C' ? 0.04 : G.s.grade === 'A' ? -0.015 : 0);
    if (!t.back && t.price > 0 && gr() < pl) (G.lateQ = G.lateQ || []).push({ day: G.day + 7 + Math.floor(gr() * 170), dev: t.dev, cust: t.cust, svc: t.svc, cat: t.cat, sub: t.sub, jobs: t.jobs, price: t.price, wEnd: t.wEnd, mins: t.mins, fake: t.fake });
    if (t.fake && !t.redo && gr() < 0.45) { t.redo = 1; t.rc = 'fake'; }
  }
  return r;
};
function rlNoShowWeek() {
  G.tickets.forEach(t => {
    if (!t.nc || t.st !== 'ready') return; const age = G.day - t.ncDay;
    const ai = rlLv('care') >= 2, pBack = (ai ? 0.4 : 0.28) * (age < 30 ? 1 : 0.5);
    if (age >= 7 && !t.ncR1) { t.ncR1 = 1; if (!ai) oneOff(G.s, -40, '追客取機（前台打電話、WhatsApp）'); glog('維修', '#' + t.id + ' ' + t.cust + ' 部機放咗一個星期冇人取，' + (ai ? 'AI 自動 WhatsApp 提醒咗。' : '前台打咗電話提佢。')); }
    if (gr() < pBack) { t.nc = 0; t.pd = G.day; t.pt = OPEN + 60 + gr() * 300; oneOff(G.s, t.price - (t.ncDep || 0), '客人遲咗取機，補返錢：#' + t.id); glog('維修', '#' + t.id + ' ' + t.cust + ' 終於嚟取機（' + t.ncWhy + '），放咗 ' + age + ' 日。'); }
  });
}
/* 冇人取嘅機都佔倉位 */
/* v1.9.1 冇人取嘅機（每部半格）已經計入 p_space.js storeOther，唔再喺度包 */
const NCDEV = ['屏幕碎咗嘅舊手機', '換咗電池嘅手提電腦', '修好嘅平板', '換咗尾插嘅手機', '清完灰嘅打機手提'];
EVENTS.push({ id: 'nocol', once: 0, cond: () => G.tickets.some(t => t.nc && t.st === 'ready' && G.day - t.ncDay >= 60), w: () => 4,
  t: () => { const t = G.tickets.find(x => x.nc && x.st === 'ready' && G.day - x.ncDay >= 60); return t ? '#' + t.id + ' ' + t.cust + ' 部' + t.dev + '（' + NCDEV[rlV('nocol', NCDEV.length)] + '）放咗 ' + (G.day - t.ncDay) + ' 日，打過幾次電話都冇人聽。舖頭張單背面印住「60 日唔取當棄置」。點處理？' : '冇人取嘅機已經有人取咗。'; },
  c: [['按單上條款處理：拆零件做後備料', () => rlNcDo('parts')], ['清晒資料，當二手機賣', () => rlNcDo('sell')], ['再留多陣，唔想得失客', () => rlNcDo('keep')]] });
function rlNcDo(how) {
  const t = G.tickets.find(x => x.nc && x.st === 'ready' && G.day - x.ncDay >= 60); if (!t) return '已經有人取咗。';
  if (how === 'keep') { t.ncDay = G.day - 30; return '留多一個月。佔住倉位，但唔會有人話你吞咗佢部機。'; }
  t.st = 'done'; t.nc = 0; t.price = 0;
  if (how === 'parts') { const v = 80 + Math.round(gr() * 220); oneOff(G.s, v, '冇人取嘅機拆零件：#' + t.id); return '拆咗零件，當後備料值約 ' + fmt$(v) + '。' + (t.ncDep ? '按金 ' + fmt$(t.ncDep) + ' 冇得退。' : ''); }
  const v = 300 + Math.round(gr() * 700), risk = gr() < 0.15;
  oneOff(G.s, v, '冇人取嘅機當二手賣：#' + t.id); if (risk) { G.s.rep = clamp(G.s.rep - 1, 5, 98); return '賣咗 ' + fmt$(v) + '。點知兩個月後原主返嚟搵部機，喺 Facebook 群組話你偷佢部機。口碑 -1。'; }
  return '清晒資料，賣咗 ' + fmt$(v) + '。記得留低清資料紀錄。';
}

/* =====================================================================
   三、保養期同遲啲先壞
   ===================================================================== */
const LATEWHY = ['同一個位又唔得', '用咗兩個月電池又跌得好快', '屏幕有一條線', '充電又時有時冇', '鍵盤有幾粒又冇反應'];
const DISP = [
  ['客人話同一個問題，但機身有明顯跌過嘅花痕', '跌過'], ['客人話同一個問題，但部機入過水（防水貼變咗紅色）', '入過水'], ['客人話同一個問題，但螺絲有被人拆過嘅痕', '自己拆過'], ['客人話保養期內，但單據遺失咗，淨係得 WhatsApp 對話', '冇單據']];
function rlLateWeek() {
  const L = G.lateQ || []; G.lateQ = L.filter(x => x.day > G.day);
  L.filter(x => x.day <= G.day).forEach(x => {
    const inW = x.day <= x.wEnd, same = gr() < 0.7;
    if (inW && same) { rlBack(x, 0, '保養返修（' + pick(LATEWHY) + '）'); G.s.rep = clamp(G.s.rep - 0.2, 5, 98); glog('維修', x.cust + ' 部' + x.dev + ' ' + pick(LATEWHY) + '，喺保養期內，免費返修。'); return; }
    if (inW) { rlDisp(x); return; }
    rlBack(x, Math.round(x.price * 0.6 / 10) * 10, '過咗保養：' + x.svc); if (gr() < 0.3) G.s.rep = clamp(G.s.rep - 0.2, 5, 98);
    glog('維修', x.cust + ' 部' + x.dev + ' ' + pick(LATEWHY) + '。保養（' + (G.warr || 90) + ' 日）已經過咗，報價收費再整。');
  });
}
function rlBack(x, price, svc) {
  let d = G.day; while (!isOpenDay(d)) d++;
  G.tickets.push({ fault: null, jobs: x.jobs || [], mul: 1, id: G.tid++, cat: x.cat, sub: x.sub, svc: svc, dev: x.dev, cust: x.cust, day: d, at: OPEN + 30 + gr() * 300, mins: Math.round((x.mins || 60) * 0.7), price: price, back: price ? 0 : 1, st: 'due', who: null, left: 0, hdone: 0, part: price ? 0 : 1, got: null, asked: 0, scam: 'no', scamDone: 1, hag: 0, pd: 0, pt: 0, qd: 1 });
  if (price) oneOff(G.s, price, '過保養返嚟收費：' + x.dev);
}
/* v1.9.11 保養期內爭議（似係客人自己整壞）：按經營策略自動處理，揀「每次問我」先彈窗 */
const WPOL = [['ask', '每次問我'], ['free', '照保'], ['half', '收半價'], ['full', '照收']];
function rlDisp(x) {
  const pol = G.wPol || 'half'; G.wDisp = x;
  if (pol === 'ask' || G.demo) { popPush('event', 'wdisp'); return; }
  const E = EVENTS.find(e => e.id === 'wdisp'), D = DISP[rlV('wdisp', DISP.length)], i = { free: 0, half: 1, full: 2 }[pol], res = E.c[i][1]();
  const L = G.wdLog = G.wdLog || []; L.push({ w: G.s.week, p: pol, bad: /負評/.test(res) ? 1 : 0 }); if (L.length > 200) L.shift();
  glog('維修', x.cust + ' 部' + x.dev + ' 返嚟，仲喺保養期內，' + D[0].replace(/^客人話/, '話') + '。按經營策略「' + WPOL.find(p => p[0] === pol)[1] + '」：' + res, /負評/.test(res) ? 1 : 0);
  G.wDisp = null;
}
EVENTS.push({ id: 'wdisp', once: 0, cond: () => false, w: () => 0,
  t: () => { const x = G.wDisp || { cust: '客人', dev: '手機' }, D = DISP[rlV('wdisp', DISP.length)]; return x.cust + ' 拎部' + x.dev + ' 返嚟，仲喺 ' + (G.warr || 90) + ' 日保養期內。' + D[0] + '。照保定收錢？'; },
  c: [['照保，免費整', () => { const x = G.wDisp; if (x) rlBack(x, 0, '保養返修（照保）'); G.s.rep = clamp(G.s.rep + 0.3, 5, 98); return '免費整咗。客人好開心，喺 Google 留咗好評。口碑 +0.3。'; }],
    ['講明唔包，收半價', () => { const x = G.wDisp; if (x) rlBack(x, Math.round(x.price * 0.5 / 10) * 10, '保養爭議：收半價'); return '客人勉強接受。'; }],
    ['唔包，照原價收', () => { const x = G.wDisp; if (!x) return '客人冇再嚟。'; if (gr() < 0.45) { G.s.rep = clamp(G.s.rep - 0.8, 5, 98); return '客人拎走部機，喺連登同 Google 寫負評。口碑 -0.8。'; } rlBack(x, Math.round(x.price * 0.8 / 10) * 10, '保養爭議：照收'); return '客人睇完花痕相片冇再爭，照價整。'; }]] });

/* =====================================================================
   四、客人資料私隱
   ===================================================================== */
const PRIV = [
  { id: 'privPhoto', w: () => 0.8, v: ['師傅測試相機嗰陣開咗客人相簿，客人喺 CCTV 見到，好嬲。', '前台幫客人轉資料，順手睇咗客人 WhatsApp 對話，被隔籬客人見到。', '員工將客人部機入面嘅搞笑相截圖放咗上自己 IG Story。'],
    c: [['即刻道歉、內部警告，訂明「唔開相簿、唔睇對話」守則', () => { oneOff(G.s, -300, '私隱事件：補償客人'); G.s.rep = clamp(G.s.rep - 0.3, 5, 98); return '客人收貨。守則貼咗喺工作枱。口碑 -0.3。'; }],
      ['收機開單加一欄：客人簽同意先可以開機測試（收機 AI L2 可以自動出同意書）', () => { if (rlLv('intake') >= 2) { G.s.rep = clamp(G.s.rep + 0.2, 5, 98); return 'AI 開單時自動叫客人喺平板簽同意書，記錄存檔。口碑 +0.2。'; } oneOff(G.s, -200, '印同意書'); G.s.rep = clamp(G.s.rep - 0.2, 5, 98); return '印咗紙本同意書，前台每單多 2 分鐘。口碑 -0.2。'; }],
      ['唔當一回事', () => { G.s.rep = clamp(G.s.rep - 1.5, 5, 98); return '客人投訴去私隱專員公署，仲喺 Facebook 群組出帖。口碑 -1.5。'; }]] },
  { id: 'privPass', w: () => 0.7, v: ['客人唔肯畀開機密碼，但要你換屏後試觸控。', '客人將開機密碼寫喺張紙貼住部機，前台成日人行過。', '客人要求你幫佢登入 iCloud 先試 Face ID，但唔想你知密碼。'],
    c: [['請客人喺場自己解鎖，或者用訪客模式測試', () => { oneOff(G.s, -50, '客人喺場測試多花時間'); return '客人喺場解鎖測試，多花 10 分鐘，但冇人可以話你睇咗佢啲嘢。'; }],
      ['叫客人寫低密碼，做完當面銷毀', () => { if (gr() < 0.2) { G.s.rep = clamp(G.s.rep - 0.5, 5, 98); return '張紙唔見咗，客人好擔心，要即刻改晒密碼。口碑 -0.5。'; } return '照做，做完當面撕咗。'; }],
      ['唔試功能，直接交機', () => { if (gr() < 0.35) { G.s.rep = clamp(G.s.rep - 0.4, 5, 98); return '客人返到屋企先發現觸控有一忽唔靈，返嚟投訴。口碑 -0.4。'; } return '好彩冇問題。'; }]] },
  { id: 'privWipe', w: () => (rlLv('resale') >= 1 || (G.shelf || []).length ? 0.7 : 0), v: ['你賣出嘅二手手機，新買家話入面仲有前機主嘅相。', '回收返嚟嘅手提電腦，硬碟仲有前機主公司嘅報稅檔案。', '翻新平板嘅 Google 帳戶未登出，前機主收到「新裝置登入」通知，打嚟問。'],
    c: [['即刻聯絡雙方道歉，用軟件逐部重新清除，留紀錄', () => { oneOff(G.s, -500, '私隱事件：重新清除同補償'); G.s.rep = clamp(G.s.rep - 0.5, 5, 98); return '花咗半日逐部重做。之後每部都有清除紀錄。口碑 -0.5。'; }],
      ['加一步：清完要第二個人覆核（回收 AI L2 自動出清除報告）', () => { if (rlLv('resale') >= 2) return 'AI 自動對 IMEI 出清除報告，人手抽查。之後冇再出事。'; addEff('cogs', 1.01, 8); return '多咗一步人手覆核，成本少少增加。'; }],
      ['叫買家自己 reset 就算', () => { G.s.rep = clamp(G.s.rep - 2, 5, 98); return '前機主報咗警，仲上咗報紙。口碑 -2。'; }]] },
  { id: 'privAI', w: () => (rlLv('intake') >= 2 || rlLv('reply') >= 2 ? 0.8 : 0), v: ['AI 開單系統將客人身份證相同地址存咗喺雲端，冇設定刪除期限。', 'AI 回覆客人時，引用咗另一個客人嘅維修紀錄（同名同姓）。', '員工將客人 WhatsApp 對話成段貼入 AI 寫報價，入面有客人信用卡尾號。'],
    c: [['即刻改設定：唔收身份證、對話 30 日自動刪除', () => { oneOff(G.s, -800, 'AI 私隱設定同顧問費'); return '同供應商改咗設定，請人睇咗一次私隱政策。之後少咗風險。'; }],
      ['開會教員工：個人資料唔好貼入 AI', () => { oneOff(G.s, -200, '私隱培訓'); return '貼咗守則。私隱專員公署有 AI 個人資料保障指引，可以參考。'; }],
      ['唔理，冇人知', () => { if (gr() < 0.4) { G.s.rep = clamp(G.s.rep - 2, 5, 98); return '客人收到唔關佢事嘅維修紀錄，投訴到私隱專員公署。口碑 -2。'; } return '暫時冇事。'; }]] }
];
PRIV.forEach(P => EVENTS.push({ id: P.id, once: 0, cond: () => rlGap(P.id, 10), w: P.w, t: () => P.v[rlV(P.id, P.v.length)], c: P.c }));

/* =====================================================================
   五、零件入貨渠道
   ===================================================================== */
const SUP = {
  ssp: { n: '深水埗批發', f: 1, lead: [1, 1], fake: 0.03, d: '同價、聽日到，間中有翻新貨當新貨' },
  online: { n: '網上（內地網店）', f: 0.72, lead: [5, 10], fake: 0.09, d: '平三成，五至十日到，假貨同次貨多啲' },
  oem: { n: '原廠／授權', f: 1.45, lead: [3, 4], fake: 0, d: '貴四成半，三四日到，正貨' }
};
function rlSup() { return SUP[G.sup || 'ssp']; }
function rlPhoneDrop() { const m = (G.s.week - 1) % 52; return m >= 36 && m <= 42; }   /* 新 iPhone 推出後幾個星期，舊款手機零件跌價 */
function rlSupF(id) { let f = rlSup().f * (G.supUp && G.supUp.until > G.s.week && G.supUp.k === (G.sup || 'ssp') ? G.supUp.f : 1); if (rlPhoneDrop() && /手機|iPhone|屏|電池/.test(SKU[id].name) && !SKU[id].lap && G.sup !== 'oem') f *= 0.88; return f; }
const skuCost0r = skuCost;
skuCost = function (id) { return skuCost0r(id) * (G._supF ? rlSupF(id) : 1); };
/* v1.9.0 真正落單價（連渠道加減價），介面同補貨總數都用呢個 */
function skuBuyCost(id) { const f = G._supF; G._supF = 1; try { return skuCost(id); } finally { G._supF = f; } }
const orderStock0r = orderStock;
orderStock = function (id, qty, auto) {
  const S = rlSup(), n = G.orders.length; G._supF = 1; let r; try { r = orderStock0r(id, qty, true); } finally { G._supF = 0; }
  if (r && G.orders.length > n) { const o = G.orders[G.orders.length - 1]; let d = G.day, k = S.lead[0] + Math.floor(gr() * (S.lead[1] - S.lead[0] + 1)) + (G.supOut && G.supOut.until > G.s.week && G.supOut.k === (G.sup || 'ssp') ? 2 : 0); while (k > 0) { d = nextOpenDay(d); k--; } o.day = d; o.sup = G.sup || 'ssp';
    if (!auto) glog('倉存', '向' + S.n + '落單：' + SKU[id].name + ' ×' + qty + '，' + (d - G.day) + ' 日後到。'); }
  return r;
};
const stockTick0r = stockTick;
stockTick = function () {
  const before = G.orders.filter(o => !o.tid && o.day <= G.day); stockTick0r();
  before.forEach(o => { if (G.orders.indexOf(o) >= 0) return; const fr = (SUP[o.sup || 'ssp'] || SUP.ssp).fake * (G.supFake && G.supFake.until > G.s.week ? 2 : 1); let b = 0; for (let i = 0; i < o.qty; i++) if (gr() < fr) b++; if (b) { const s = G.stock[o.id]; s.bad = (s.bad || 0) + b; } });
  rlQuoteTick(); rlShiftTick();
};
const takePart0r = takePart;
takePart = function (t) {
  const ids = skusFor(t), q0 = {}; ids.forEach(id => { q0[id] = G.stock[id] ? G.stock[id].q : 0; });
  const r = takePart0r(t);
  ids.forEach(id => { const s = G.stock[id]; if (!s || !s.bad || s.q >= q0[id]) return; if (gr() < s.bad / Math.max(1, q0[id])) { s.bad--; t.fake = 1; } });
  return r;
};
const SUPEV = [
  { id: 'supOut', v: () => ['深水埗相熟批發商話 ' + pick(['屏幕', '電池', '尾插']) + ' 斷貨，要等兩三日。', '大陸工廠停工，批發商成批貨遲到。', '黑雨，批發商唔送貨。'],
    c: [['等佢，照用原本渠道', () => { G.supOut = { k: G.sup || 'ssp', until: G.s.week + 2 }; return '兩個星期內入貨遲兩日。'; }], ['臨時轉原廠／授權（貴啲但有貨）', () => { G.sup = 'oem'; return '轉咗原廠入貨，記得遲啲轉返。'; }]] },
  { id: 'supFake', v: () => ['行內話最近有一批「原裝拆機」電池其實係翻新貨，電量虛標。', '有師傅喺群組貼相：某網店嘅屏幕排線用錯料，裝咗幾日就黑屏。', '客人投訴新換嘅尾插唔認快充，拆開先知係次貨。'],
    c: [['入貨逐件試（多啲工時，但少啲返修）', () => { oneOff(G.s, -400, '入貨逐件測試'); return '花咗時間逐件試，揀走次貨。'; }], ['轉原廠／授權入貨', () => { G.sup = 'oem'; return '轉咗原廠，貴啲但安心。'; }], ['照入，出事先算', () => { G.supFake = { until: G.s.week + 6 }; return '之後六個星期，入到假貨嘅機會加倍。'; }]] },
  { id: 'supUp', v: () => ['原廠零件加價一成半。', '人民幣升咗，網店貨貴咗一成。', '批發商話運費同人工貴咗，全線加價一成。'],
    c: [['接受', () => { G.supUp = { k: G.sup || 'ssp', f: 1.12, until: G.s.week + 12 }; return '而家個渠道貴咗約一成（三個月）。'; }], ['轉另一個渠道', () => { G.sup = (G.sup || 'ssp') === 'ssp' ? 'online' : 'ssp'; return '轉咗去' + rlSup().n + '。'; }]] }
];
SUPEV.forEach(E => EVENTS.push({ id: E.id, once: 0, cond: () => rlGap(E.id, 8), w: () => 0.6, t: () => { const L = E.v(); return L[rlV(E.id, L.length)]; }, c: E.c }));

/* =====================================================================
   六、收二手機查失竊、帳戶鎖
   ===================================================================== */
const IMEI = { none: { n: '唔查', min: 0, catch: 0, f: 1.6 }, quick: { n: '快查（帳戶鎖）', min: 5, catch: 0.6, f: 1 }, full: { n: '全查（帳戶鎖＋失竊＋黑名單）', min: 15, catch: 0.9, f: 0.4 } };
function rlImei() { const I = IMEI[G.imei || 'quick'], ai = rlLv('resale') >= 2; return { n: I.n, min: ai && I.min ? 2 : I.min, catch: ai && I.min ? 0.95 : I.catch, f: ai && I.min ? Math.min(I.f, 0.3) : I.f, ai: ai && I.min }; }
const bizTickets0r = bizTickets;
bizTickets = function (h) { const n = G.tickets.length; bizTickets0r(h); const I = rlImei(); G.tickets.slice(n).forEach(t => { if (t.cat === 'resale') t.mins += I.min; }); };
const buyLot0r = buyLot;
buyLot = function (k) {
  const n = G.tickets.length, r = buyLot0r(k), I = rlImei(), L = G.tickets.slice(n).filter(t => t.cat === 'sale');
  L.forEach(t => { t.mins += I.min; if (gr() < 0.06) { if (gr() < I.catch) { t.st = 'done'; t.pd = G.day; t.locked = 2; const v = (SALEK[t.kind] || {}).buy || 900; oneOff(G.s, v, '查到帳戶鎖，退返畀賣家：' + t.dev); glog('二手', '入貨查到 ' + t.dev + ' 有帳戶鎖，退返畀賣家，攞返錢。'); } else t.locked = 1; } });
  return r;
};
const bizDone0r = bizDone;
bizDone = function (t) {
  if (t.locked === 1) { t.st = 'done'; t.pd = G.day; G.s.rep = clamp(G.s.rep - 0.3, 5, 98); glog('二手', pick(['翻新到一半先發現 ', '清資料時先見到 ', '開機先彈出 ']) + t.dev + ' 有帳戶鎖，賣唔到，只可以當零件。' + (IMEI[G.imei || 'quick'].min ? '' : '入貨時冇查。'), 1); return; }
  return bizDone0r(t);
};

/* =====================================================================
   七、人流時段、週末、農曆新年
   ===================================================================== */
const HOURW = { wd: [0.5, 0.8, 1.2, 0.8, 0.7, 0.8, 1.0, 1.5, 1.6], we: [0.6, 1.0, 1.3, 1.4, 1.4, 1.3, 1.2, 1.2, 1.0] };
function rlArrive(d) { const W = HOURW[d % 7 >= 5 ? 'we' : 'wd'], s = W.reduce((a, b) => a + b, 0); let q = gr() * s, h = 0; while (q > W[h] && h < W.length - 1) { q -= W[h]; h++; } return OPEN + h * 60 + 5 + gr() * 50; }
const genTickets0r = genTickets;
genTickets = function (h) { const n = G.tid; genTickets0r(h); G.tickets.forEach(t => { if (t.id >= n && !t.biz && t.st === 'due') { if (!isOpenDay(t.day)) t.day = nextOpenDay(t.day); t.at = Math.min(CLOSE - 20, rlArrive(t.day)); } }); };   /* 休息日嘅客人等開舖先嚟 */
function rlCnyWeek(w) { return (w - 1) % 52 === 5; }
function rlCnyIdx(d) { return d >= 7 && rlCnyWeek(Math.floor(d / 7) + 1) && d % 7 <= 2 ? d % 7 : -1; }   /* 年初一至三：0、1、2 */
function rlCnyDay(d) { const i = rlCnyIdx(d); if (i < 0 || !G) return false; const p = G.cnyPol || 'close3'; return p === 'close3' || (p === 'close1' && i === 0); }   /* v1.9.16 農曆新年休幾日（經營策略：休三日／淨休年初一／跟公眾假期） */
function rlCnyClosed() { const p = (G && G.cnyPol) || 'close3'; return p === 'close3' ? 3 : p === 'close1' ? 1 : (typeof holPol === 'function' && holPol() === 'close' ? 3 : 0); }
const isOpenDay0r = isOpenDay;
isOpenDay = function (d) { return !rlCnyDay(d) && isOpenDay0r(d); };

/* =====================================================================
   八、員工食飯、休息日、病假
   ===================================================================== */
const SICK = ['發燒，請咗病假', '腸胃炎，請咗病假', '屋企人入院，請咗事假', '小朋友病咗要照顧，請咗事假', '喉嚨痛冇聲，請咗病假'];
function rlIds() { return workers().map(w => w.id).concat(G.s.staff.filter(p => p.role === 'admin').map(p => p.name)); }
function rlAbsRoll() {
  if (G.absD === G.day) return; G.absD = G.day; G.abs = {};
  if (!isOpenDay(G.day) || G.demo) return;
  rlIds().forEach((id, i) => {
    if (typeof worksDay === 'function' ? !worksDay(id, G.day) : (id !== 'owner' && G.days === 7 && (i + 3) % 7 === G.day % 7)) { G.abs[id] = '休息日'; return; }   /* v1.9.5 跟排班 */
    if (gr() < (id === 'owner' ? 0.006 : 0.014) * (typeof pplSick === 'function' ? pplSick(id) : 1)) { const r = pick(SICK); G.abs[id] = /事假/.test(r) ? '事假' : '病假'; glog('人手', (id === 'owner' ? '你' : id) + r + '。佢手上嘅單分畀其他人。', 1); }
  });
  G.tickets.forEach(t => { if (t.st === 'queue' && G.abs[t.who]) { const w0 = t.who; assign0r(t); if (t.who === w0 && workers().length > 1) t.who = (workers().find(w => !G.abs[w.id]) || { id: w0 }).id; } });
}
function rlMeal(id) { const L = rlIds(), i = Math.max(0, L.indexOf(id)); let m = 12 * 60 + 30 + ((i + G.day) % Math.max(1, Math.min(4, L.length))) * 60; const sh = typeof shiftOf === 'function' ? shiftOf(id) : null; if (sh) { if (sh.e - sh.s < 6) return -999; m = clamp(m, sh.s * 60 + 150, sh.e * 60 - 120); } return m; }   /* v1.9.5 食飯時間喺自己更入面；短過 6 個鐘唔使食飯 */   /* 輪流食飯，12:30 起每人一個鐘，唔會一齊走晒 */
function offNow(id) { rlAbsRoll(); if (G.abs && G.abs[id]) return G.abs[id]; const m = rlMeal(id); return G.t >= m && G.t < m + 60 ? '食飯' : ''; }
function isAbsent(id) { rlAbsRoll(); return !!(G.abs && G.abs[id]); }
function rlShiftTick() { rlAbsRoll(); }
const update3D0r = update3D;
update3D = function (dt, run) {
  const r = update3D0r(dt, run);
  if (W3.bench && typeof G !== 'undefined' && G && G.s && MODE === 'game') for (const id in W3.bench) { const b = W3.bench[id]; if (b.fig) b.fig.g.visible = !(isOpenDay(G.day) && G.t >= OPEN && G.t < CLOSE && offNow(id)); }
  return r;
};

/* =====================================================================
   九、AI 出事
   ===================================================================== */
const AIEV = [
  { id: 'aiDown', cond: () => rlLv('reply') >= 2 || rlLv('intake') >= 2 || rlLv('books') >= 2,
    v: () => [pick(['WhatsApp Business 平台', '你用緊嘅 AI 模型服務', '雲端開單系統', '帳目軟件']) + '今日' + pick(['斷咗半日', '成日用唔到', '慢到用唔到，兩日先完全恢復']) + '，AI 覆唔到客、開唔到單。'],
    c: [['即刻轉人手，前台同你頂（要加班）', () => { oneOff(G.s, -600, 'AI 停機：加班人工'); return '人手頂住，客人冇乜感覺，但加咗班。'; }],
      ['喺 WhatsApp 狀態寫「系統維修，稍後覆」', () => { addEff('demand', 0.95, 1); return '有啲客等唔切去咗隔籬，呢個星期少咗半成新客。'; }],
      ['開後備：預先寫好嘅罐頭回覆加人手開單（要有排單 AI L2）', () => { if (rlLv('sched') >= 2) return '排單系統冇受影響，加罐頭回覆，頂得住。'; addEff('demand', 0.96, 1); return '冇後備系統，手忙腳亂，少咗少少客。'; }]] },
  { id: 'aiShot', cond: () => rlLv('reply') >= 2,
    v: () => ['客人將 AI 嘅回覆截圖放上 Facebook 群組：AI ' + pick(['答應咗「即日一定整好」，結果要等零件三日。', '報咗一個舊價錢，平過而家 $300。', '用好生硬嘅語氣覆一位婆婆，佢覺得被當係傻瓜。', '話「我哋係原廠授權」，其實唔係。']) ],
    c: [['公開道歉，照 AI 講咗嘅做（包底）', () => { oneOff(G.s, -350, 'AI 回覆出錯：包底'); G.s.rep = clamp(G.s.rep + 0.2, 5, 98); return '大家覺得你有承擔。口碑 +0.2。'; }],
      ['私訊客人補償，加人手覆核 AI 回覆', () => { oneOff(G.s, -150, 'AI 回覆出錯：補償'); G.s.review = true; return '開咗人手審核，之後 AI 回覆要你批先出。'; }],
      ['唔回應', () => { G.s.rep = clamp(G.s.rep - 1, 5, 98); return '帖文愈傳愈廣。口碑 -1。'; }]] },
  { id: 'aiPrice2', cond: () => DEPTS.some(d => rlLv(d.id) >= 2),
    v: () => [pick(['AI 供應商宣佈改為按用量計費，你嘅用量月費多三成。', 'WhatsApp Business 對話收費調整，每個客人對話貴咗。', '你用緊嘅 AI 模型下個月停用，新模型貴兩成。'])],
    c: [['接受新價', () => { addEff('aifee', 1.2, 12); return '之後三個月 AI 月費約多兩成。'; }],
      ['轉平啲嘅模型（出錯多少少）', () => { addEff('aifee', 0.95, 12); addEff('ret', 1.05, 12); return 'AI 月費冇加，但回覆質素差少少，返修同投訴多咗少少。'; }]] }
];
AIEV.forEach(E => EVENTS.push({ id: E.id, once: 0, cond: () => E.cond() && rlGap(E.id, 8), w: () => 0.8, t: () => { const L = E.v(); return L[rlV(E.id, L.length)]; }, c: E.c }));

/* =====================================================================
   每週：保養、冇人取機、新年、二手查核、AI 跟進
   ===================================================================== */
const startWeek0r = startWeek;
startWeek = function () {
  if (G && G.s && !G.demo) {
    const nw = G.s.week + 1;
    if (rlCnyWeek(nw)) { const k = rlCnyClosed(); addEff('demand', k >= 3 ? 0.55 : k === 1 ? 0.72 : 0.8, 1); glog('節日', '農曆新年：' + (k >= 3 ? '年初一至三休息三日' : k === 1 ? '淨係年初一休息，年初二起開舖' : '照開（跟公眾假期做法）') + '，新年頭幾日行街整機嘅人少，返工後客人慢慢返嚟。休息日照出人工。', 1); }
    else if (rlCnyWeek(nw + 1)) { addEff('demand', 1.15, 1); glog('節日', '年廿幾：好多人趕喺新年前整好部機，查詢多咗。'); }
    G.s.lockF = rlImei().f;
  }
  const r = startWeek0r();
  if (G && G.s && !G.demo) { rlLateWeek(); rlNoShowWeek(); }
  return r;
};

/* =====================================================================
   介面：經營策略頁加「收機同保養」；零件頁加入貨渠道；生意維修頁加人流時段
   ===================================================================== */
function rlDispStat() { const L = (G.wdLog || []).filter(x => x.w > G.s.week - 12); if (!L.length) return '近 12 週未遇過。'; const n = k => L.filter(x => x.p === k).length; return '近 12 週自動處理 ' + L.length + ' 次（照保 ' + n('free') + '、半價 ' + n('half') + '、照收 ' + n('full') + '），' + L.filter(x => x.bad).length + ' 次負評。'; }
function realPolicyHTML() {
  const seg = (k, cur, L) => '<span class="seg">' + L.map(x => '<button data-act="rlSet" data-v="' + k + ':' + x[0] + '" aria-pressed="' + (String(cur) === String(x[0])) + '">' + x[1] + '</button>').join('') + '</span>';
  const q = G.qStat || { no: 0 }, nc = G.tickets.filter(t => t.nc && t.st === 'ready').length, I = rlImei();
  return '<h3>收機同保養</h3>' +
    '<div class="prow"><span>按金</span>' + seg('dep', G.dep || 'none', [['none', '唔收'], ['part', '收三成']]) + '<span class="hint">收按金：冇人取機少一半，但少少客人唔鍾意（報價接受率 −4%）。</span></div>' +
    '<div class="prow"><span>保養期</span>' + seg('warr', G.warr || 90, [[30, '30 日'], [90, '90 日'], [180, '180 日']]) + '<span class="hint">長啲：客人放心（接受率 +4%），但保養期內返修要免費做。</span></div>' +
    '<div class="prow"><span>保養期內爭議</span>' + seg('wPol', G.wPol || 'half', WPOL) + '<span class="hint">保養期內返嚟，但似係客人自己整壞（跌過、入水、自己拆過、冇單據）。照保：免費整，口碑 +0.3；收半價：客人多數勉強接受；照收（八成價）：約 45% 客人唔肯，拎走部機寫負評（口碑 −0.8）。揀「每次問我」先彈窗。' + rlDispStat() + '</span></div>' +
    '<div class="prow"><span>收二手機查核</span>' + seg('imei', G.imei || 'quick', [['none', '唔查'], ['quick', '快查'], ['full', '全查']]) + '<span class="hint">' + I.n + '：每部多 ' + I.min + ' 分鐘，查到有鎖機約 ' + Math.round(I.catch * 100) + '%。' + (I.ai ? '回收 AI L2 自動查，只要 2 分鐘。' : '回收 AI 升 L2 可以自動查。') + '</span></div>' +
    '<p class="hint">報價後客人唔整累計 ' + q.no + ' 單（只收檢查費 ' + fmt$(CHECK_FEE) + '）；而家有 ' + nc + ' 部機冇人取（每部佔半格倉位）。' + (rlLv('care') >= 2 ? '保養跟進 AI 會自動 WhatsApp 提醒取機。' : '保養跟進 AI 升 L2 可以自動提醒取機。') + '數字係估算。</p>';
}
const stratHTML0r = stratHTML;
stratHTML = function () { const h = stratHTML0r(), i = h.lastIndexOf('<h3>收費同營運</h3>'); return i >= 0 ? h.slice(0, i) + realPolicyHTML() + h.slice(i) : h + realPolicyHTML(); };
function supHTML() {
  const cur = G.sup || 'ssp';
  return '<div class="prow suprow"><span>入貨渠道</span><span class="seg">' + Object.keys(SUP).map(k => '<button data-act="rlSet" data-v="sup:' + k + '" aria-pressed="' + (cur === k) + '">' + SUP[k].n + '</button>').join('') + '</span><span class="hint">' + rlSup().d + '。' + (rlPhoneDrop() && cur !== 'oem' ? '新 iPhone 推出，舊款手機零件平一成二。' : '') + (G.supOut && G.supOut.until > G.s.week ? '而家斷緊貨，遲兩日。' : '') + ' 幫客人急訂嘅料一律由深水埗聽日到。' + (rlSup().lead[0] > 1 ? '到貨要等，建議目標自動多備約 ' + Math.round((leadPar() - 1) * 100) + '%（手提電腦機款零件除外），倉位要夠。' : '') + '</span></div>';
}
const invHTML0r = invHTML;
invHTML = function () { return supHTML() + invHTML0r(); };
function hourHTML() {   /* v1.9.5 跟營業時間 */
  const o = OPEN / 60, n = Math.max(1, (CLOSE - OPEN) / 60), d0 = G.day - G.day % 7, c = new Array(n).fill(0);
  G.tickets.forEach(t => { if (!t.biz && t.day >= d0 && t.day < d0 + 7) { const h = Math.floor((t.at - OPEN) / 60); if (h >= 0 && h < n) c[h]++; } });
  const mx = Math.max(1, ...c);
  return '<h4>本週客人幾點到</h4><div class="hours7">' + c.map((v, i) => '<div class="h7"><b style="height:' + (v / mx * 100).toFixed(0) + '%" title="' + (o + i) + ':00 至 ' + (o + i + 1) + ':00：' + v + ' 單"></b><span>' + (o + i) + '</span></div>').join('') + '</div><p class="hint">平日食晏同放工（6 至 8 點）最多人，週末下晝多。營業時間 ' + o + ':00 至 ' + (CLOSE / 60) + ':00，可以喺「員工 → 排班同營業時間」改。</p>';
}
const bzRepair0r = bzRepair;
bzRepair = function () { return bzRepair0r.apply(this, arguments) + hourHTML(); };
ACT.rlSet = v => { const p = v.split(':'), k = p[0], x = p[1]; if (k === 'warr') G.warr = +x; else G[k] = x; };

/* =====================================================================
   v1.8.2 示範模式：一年內嘅事件由電腦自己揀，唔再排隊等示範完一次過彈
   - 事件即時由電腦揀（避開「唔理」「唔回應」呢類，否則揀第一個），結果寫日誌，同喺字幕下面細字顯示幾秒
   - AI 帳單、年結、開局目標、結局、市場事件彈窗喺示範期間唔排隊（日誌照有）
   - 停示範嗰陣清走所有排隊彈窗
   ===================================================================== */
const SHOWBAD = /唔理|唔回應|唔當一回事|照入|叫買家自己|唔試功能|冇人知/;
function showPick(e) { const i = e.c.findIndex(c => !SHOWBAD.test(c[0])); return i < 0 ? 0 : i; }
function showEvent(id) {
  const e = EVENTS.find(x => x.id === id); if (!e) return;
  const t = typeof e.t === 'function' ? e.t() : e.t, i = showPick(e); let res = '';
  try { res = e.c[i][1]() || ''; } catch (err) { res = ''; }
  glog('事件', t + ' → 電腦揀咗：' + e.c[i][0] + (res ? '：' + res : ''), 0);
  (G.showEv = G.showEv || []).push({ t: t, c: e.c[i][0], r: res, w: G.s.week }); if (G.showEv.length > 3) G.showEv.shift();
  showEvPaint();
}
function showEvPaint() {
  const q = G.showEv || [], x = q[q.length - 1]; let el = document.getElementById('showev');
  if (!el) { el = document.createElement('div'); el.id = 'showev'; document.body.appendChild(el); }
  if (!x || !G.show) { el.className = ''; return; }
  const cut = s => s.length > 70 ? s.slice(0, 68) + '…' : s;
  el.innerHTML = '<b>第 ' + x.w + ' 週事件</b><span>' + cut(x.t) + '</span><em>電腦揀：' + x.c + (x.r ? '。' + cut(x.r) : '') + '</em>';
  el.className = 'on'; clearTimeout(SHOWEVT); SHOWEVT = setTimeout(() => { el.className = ''; }, 5500);
}
let SHOWEVT = 0;
const popPush0s = popPush;
popPush = function (k, d) {
  if (G && G.show) { if (k === 'event') showEvent(d); return; }
  return popPush0s(k, d);
};
const showStop0s = showStop;
showStop = function () { if (G) { G.popQ = []; G.hagQ = []; G.showEv = []; } showEvPaint(); return showStop0s(); };
/* 示範期間客人講價：策略係「每次問我」都由電腦揀「送保護貼同清潔」，唔排隊 */
const hagPolicy0s = hagPolicy;
hagPolicy = function (t) { const p = hagPolicy0s(t); return p === 'ask' && G && G.show ? 'gift' : p; };

/* =====================================================================
   v1.8.3 進遊戲面板（主選單）重做：左邊一個面板，右邊留畫面睇到舖頭
   - 有存檔：頂部「繼續上次」卡，寫店名、第幾週、現金、口碑
   - 四個開局：一行一個，有色條、難度、人手、本錢、每月租金；撳一下揀，下面顯示背景、目標、限期、AI 起點，再撳「開始」
   - 底部：示範模式、沙盒；一行講明數字係示範估算
   ===================================================================== */
const TDIFF = { solo: ['中', '#b8890c', '一個人做晒所有嘢，時間係最大問題'], community: ['中', '#2a78d6', '有師傅同前台，隔籬會開連鎖店'], old: ['難', '#d0453b', '人手多、蝕緊錢，要決定啲人點'], allai: ['示範', '#7a5bbf', '一開波十六個 AI 崗位全部 L3，睇吓去到幾盡'] };
function saveSum() { try { const g = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); if (!g || !g.s) return null; const sc = SCEN[g.sc] || {}; return { n: sc.name || '上次嗰間舖', w: g.s.week, cash: g.s.cash, rep: g.s.rep }; } catch (e) { return null; } }
showTitle = function () {
  MODE = 'title'; PANEL = null; modal(''); document.body.className = 'm-title';
  if (!G || !G.demo) { newGame('community', true); UIC.overShown = 0; }
  titleRender();
};
function titleRender() {
  const sel = TSEL && SCEN[TSEL] ? TSEL : null, sv = hasSave() && saveSum();
  let o = '<div class="tbox2 glass"><div class="tbrand"><span class="tchip">HOS LAB</span><span class="tver">v' + VERSION + ' · 香港</span></div>';
  o += '<h1>AI 重構<br>手機電腦維修店</h1><p class="tlead">邊啲工作可以交畀 AI、要幾錢、邊度一定要人落手。</p>';
  if (sv) o += '<button class="tcont" data-act="cont"><span><b>繼續上次</b><i>' + sv.n + ' · 第 ' + sv.w + ' 週</i></span><em class="num">' + fmt$(Math.round(sv.cash)) + '<small>口碑 ' + Math.round(sv.rep) + '</small></em></button>';
  o += '<h4 class="tsec">' + (sv ? '或者開新一局' : '揀一個開局') + '</h4><div class="tlist">';
  Object.keys(SCEN).forEach(k => {
    const s = SCEN[k], D = TDIFF[k] || ['', '#888', ''];
    o += '<button class="trow' + (sel === k ? ' on' : '') + '" data-act="tsel" data-v="' + k + '" style="--tc:' + D[1] + '"><i class="tbar"></i><span class="tmain"><b>' + s.name + '</b><small>' + s.place + '</small></span><span class="tmeta"><em class="tdiff">' + D[0] + '</em><small class="num">' + (s.staff.length + 1) + ' 人 · ' + fmt$(s.cash / 1000) + 'k</small></span></button>';
    if (sel === k) o += tdetHTML(k, 'tdet tin');
  });
  o += '</div><div class="tfoot"><button class="pill" data-act="showMenu">示範模式<small>自動行，方便錄片</small></button><button class="pill" data-act="sandbox">沙盒模擬器<small>唔玩遊戲，直接試數</small></button></div>';
  o += '<p class="tnote">遊戲入面嘅價錢、工時同 AI 費用係示範估算；落手做係虛擬演示，唔可以當維修教學。</p></div>';
  if (sel) o += '<div class="tside glass">' + tdetHTML(sel, 'tdet') + '</div>';
  document.getElementById('title').innerHTML = o;
}
function tdetHTML(k, cls) {
  const s = SCEN[k], D = TDIFF[k] || ['', '#888', ''], g = GOALS[k];
  return '<div class="' + cls + '" style="--tc:' + D[1] + '"><h3 class="tsh">' + s.name + ' <em class="tdiff">' + D[0] + '</em></h3><p>' + s.story + '</p><div class="tfacts"><span><small>本錢</small><b class="num">' + fmt$(s.cash) + '</b></span><span><small>月租</small><b class="num">' + fmt$(s.rent) + '</b></span><span><small>口碑</small><b class="num">' + s.rep + '</b></span><span><small>人手</small><b>你' + (s.staff.length ? ' ＋ ' + s.staff.length : '') + '</b></span></div>' +
        (g ? '<div class="tgoal"><small>目標 · ' + g.wk + ' 週內</small><b>' + g.n + '</b></div>' : '') + '<p class="hint">' + D[2] + '。</p><button class="pill pri tgo" data-act="start" data-v="' + k + '">開始呢間舖</button></div>';
}
let TSEL = null;
ACT.tsel = v => { TSEL = TSEL === v ? null : v; titleRender(); };
