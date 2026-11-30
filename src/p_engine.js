/* p_engine: 店層引擎。shopStep(s, nz) 每次推一週；simulate(cfg) 跑一段時間連對照店。
   冇用任何 DOM，可以喺 node 直接跑。 */

/* v1.9.22 交機前測試標準（經營策略）：返修率倍數、每張單多幾分鐘、交機前攔到嘅機會 */
const QCSTD = { fast: { n: '快', ret: 1.25, min: -2, cat: 0 }, std: { n: '標準', ret: 1, min: 0, cat: 0.1 }, strict: { n: '嚴格', ret: 0.8, min: 5, cat: 0.35 } };
const MOD0 = { demand: 1, price: 1, cogs: 1, rent: 1, wage: 1, aifee: 1, noshow: 1, ret: 1 };

function newShop(scId, cfg) {
  cfg = cfg || {};
  const sc = SCEN[scId];
  const s = {
    sc: scId, week: 0, cash: sc.cash, rep: sc.rep, exp: sc.rep, base: sc.base,
    staff: JSON.parse(JSON.stringify(sc.staff)), tier: sc.tier, eq: eqFromTier(sc.tier), tierSince: -99,
    ai: {}, review: cfg.review !== false, grade: cfg.grade || 'B', pm: cfg.pm || 1, nffee: !!cfg.nffee,
    staffing: cfg.staffing || 'keep', dataQ: sc.dataQ, consent: 0.55,
    carry: {}, carryH: 0, adminRatio: 0.8, lastDone: 0,
    lowA: 0, lowT: 0, hiT: 0, hiA: 0, oneoff: 0, ytd: 0, dead: 0,
    mod: Object.assign({}, MOD0, cfg.mod || {}), hist: [], log: []
  };
  DEPTS.forEach(d => { s.ai[d.id] = { lvl: sc.preAI || 0, prev: sc.preAI || 0, since: -99, p: null }; });
  return s;
}

/* 一次性收支一律經呢度，月結先對得上 */
/* v1.6.3：一次性收支按類別記低（ooBy），每週入 hist，月結同現金流用 */
/* v1.8.9 遊戲入面你間舖：唔再按估算產能限制工單數。全部接咗嘅單都開工單，做得幾快由遊戲入面真係做嘅時間決定（做唔切嘅客會走） */
let TKMODE = false;
function ooCat(amt, why) {
  why = why || '';
  if (/部署 L/.test(why)) return 'aiBuild';
  if (/老闆注資|老闆提款/.test(why)) return 'owner';
  if (/迷你倉|搬舖|舖位添置/.test(why)) return 'space';
  if (/入貨|入二手貨|翻新零件|網上買|存貨|平賣|拆零件回收/.test(why)) return 'stock';
  if (/添置設備|落手做升級|設備/.test(why)) return 'equip';
  if (/招聘|代通知金|離職|培訓|課程/.test(why)) return 'staff';
  if (/利得稅|核數/.test(why)) return 'tax';
  if (/售出/.test(why)) return 'sale';
  if (/加急|加做|大單/.test(why)) return 'extra';
  if (/套路/.test(why) && amt > 0) return 'scam';
  if (/排隊太長/.test(why)) return 'queue';   /* v1.9.17 細分，年結同每月經營睇得清 */
  if (/報價後客人唔整/.test(why)) return 'quote';
  if (/取機|追客|過保養/.test(why)) return 'pickup';
  if (/賠償|退款|罰款|退貨|走單|講價|包底|充公|檢控|套路/.test(why)) return 'loss';
  if (/宣傳|廣告|活動|加班|發電機|合規|回應|私隱|轉換/.test(why)) return 'event';
  return amt >= 0 ? 'inX' : 'outX';
}
function ooAdd(s, k, amt) { (s.ooBy = s.ooBy || {})[k] = (s.ooBy[k] || 0) + amt; }
function oneOff(s, amt, why) { s.oneoff += amt; ooAdd(s, ooCat(amt, why), amt); s.log.push({ w: s.week, t: why, amt: amt }); }

function buildCost(id, from, to) { let c = 0; for (let l = from + 1; l <= to; l++) c += DEPT[id].levels[l - 1].build; return c; }

function deployAI(s, id, lvl) {
  const a = s.ai[id]; const cur = a.p ? a.p.lvl : a.lvl;
  if (lvl <= cur) return false;
  /* v1.6.2：可以一次過跳去目標級（好似買套餐），部署時間＝目標級週數，每跳過一級多一週打底 */
  const d = DEPT[id], wk = d.levels[lvl - 1].wk + (lvl - cur - 1);
  const bc = buildCost(id, cur, lvl); oneOff(s, -bc, d.name + ' 部署 L' + lvl); (s.builds = s.builds || []).push({ w: s.week, amt: bc, id: id });
  a.p = { lvl: lvl, ready: s.week + wk + (a.p ? a.p.ready - s.week : 0) };
  return true;
}

/* 逐件買設備 */
function buyEquip(s, id) {
  const e = eqOf(s); if (e[id] || !EQ[id]) return false;
  oneOff(s, -EQ[id].cost, '添置設備：' + EQ[id].name); e[id] = 1;
  if (id === 'station' || id === 'scope' || id === 'bga') s.tierSince = s.week;   /* 板級設備頭 8 週未熟手 */
  return true;
}
/* 沙盒用：一次過買齊某個組合 */
function buyTier(s, tier) {
  let any = false; for (let i = 1; i <= tier; i++) EQ_SETS[i].forEach(k => { if (buyEquip(s, k)) any = true; });
  s.tier = Math.max(s.tier, tier); return any;
}

/* 磨合：上線頭 4 週由一半升到足額 */
function aiRamp(s, id) { const a = s.ai[id]; return clamp(0.5 + 0.125 * (s.week - a.since), 0.5, 1); }
/* 按等級取值，磨合期由舊級慢慢過去新級 */
function lv(s, id, arr) { const a = s.ai[id]; return lerp(arr[a.prev], arr[a.lvl], aiRamp(s, id)); }
/* 上線頭兩週員工要學新流程，嗰個崗位嘅工時反而多三成（學習期）；之後先開始慳 */
/* v1.5 員工對 AI 嘅態度（adoptF，1＝一般；抗拒嘅人多就大過 1）影響學習期長短同慢幾多 */
function learnTax(s, id) { const a = s.ai[id], k = s.adoptF || 1; return a.lvl > a.prev && s.week - a.since < Math.round(2 * k) ? 1 + 0.3 * k : 1; }
/* 舊存檔或者沙盒冇呢個崗位就當 L0 */
function lvx(s, id, arr) { return s.ai[id] ? lv(s, id, arr) : arr[0]; }
function lvlOf(s, id) { return s.ai[id] ? s.ai[id].lvl : 0; }
function keepOf(s, id) { const d = DEPT[id]; return lv(s, id, s.review ? d.keep : d.keepN) * learnTax(s, id); }
/* 培訓中嘅員工（p.train 週數）只有一半時間做嘢 */
function effH(p) { return p.h * (p.train > 0 ? 0.5 : 1) * (p.ramp > 0 ? 0.7 : 1); }   /* v1.4 新請師傅頭幾個星期得七成（培訓助手縮短） */

function staffCost(s) {
  let wage = 0, mpf = 0;
  s.staff.forEach(p => { const m = (p.pay ? p.pay : p.h * p.rate * WPM) + (p.pay && p.h0 && p.h > p.h0 ? p.pay * (p.h - p.h0) / p.h0 : 0); wage += m; mpf += mpfEmployer(m); });   /* v1.9.5 月薪員工排多過合約鐘數，按時薪計加班錢 */
  return { wage: wage * s.mod.wage, mpf: mpf * s.mod.wage };
}
function aiFee(s, inq) {
  let f = 0; const usage = 0.7 + 0.3 * inq / 100;
  DEPTS.forEach(d => { const a = s.ai[d.id]; if (a.lvl > 0) f += d.levels[a.lvl - 1].fee; });
  return f * usage * s.mod.aifee;
}

function shopStep(s, nz) {
  nz = nz || { d: 1, r: Math.random };
  const sc = s.loc ? Object.assign({}, SCEN[s.sc], s.loc) : SCEN[s.sc], M = s.mod;   /* v1.7 搬舖：租金、人流跟新舖位 */
  s.week++; const w = s.week;
  if (s.dead) { s.hist.push(Object.assign({}, s.hist[s.hist.length - 1], { w: w, profit: 0, rev: 0, dead: 1 })); return; }

  /* 員工培訓：完成就轉崗 */
  s.staff.forEach(p => { if (p.train > 0) { p.train--; if (!p.train && p.to) { const to = p.to; delete p.to; if (to === 'tech') { p.role = 'tech'; p.board = 0; delete p.fix; p.pay = Math.max(p.pay || 0, 22000); delete p.rate; p.h = 44; p.h0 = 44; delete p.sh; } else if (to === 'fix') { p.fix = 1; if (p.rate) p.rate += 10; else p.pay = (p.pay || 0) + 2000; } else if (to === 'board') p.board = 1; s.log.push({ w: w, t: p.name + ' 完成培訓，' + (to === 'fix' ? '而家喺前台兼做簡單維修' : '轉做' + (to === 'board' ? '板級師傅' : '維修師傅')) }); } } });
  s.staff.forEach(p => { if (p.ramp > 0) p.ramp--; });
  DEPTS.forEach(d => { const a = s.ai[d.id]; if (a.p && w >= a.p.ready) { a.prev = a.lvl; a.lvl = a.p.lvl; a.since = w; a.p = null; s.log.push({ w: w, t: d.name + ' L' + a.lvl + ' 上線，磨合四週' }); } });

  const month = Math.floor(((w - 1) % 52) / WPM);
  const season = SEASON[Math.min(11, month)];
  const dq = s.dataQ;                         /* 資料質素：差就打折 */
  const followRate = lv(s, 'care', DEPT.care.follow) * (s.ai.care.lvl >= 2 ? s.consent / 0.7 : 1);
  const follow = clamp(followRate, 0, 0.95);

  /* 1 查詢 */
  /* 社交媒體：新客增幅 × 客人同意影相率 × 口碑（口碑差，帖出得多都冇用）；L3 留言轉報價要有「查詢同報價」L2 */
  const socB = s.ai.social ? lv(s, 'social', DEPT.social.boost) * clamp(s.consent / 0.7, 0.6, 1.1) * (0.5 + s.rep / 160) * (s.ai.social.lvl >= 3 && s.ai.reply.lvl < 2 ? 0.8 : 1) : 0;
  /* v1.4 淡市推廣同定價：上週排期空（使用率 < 0.75）就出優惠拉客（部分客用優惠價），排滿（> 1）就收加急費 */
  const lu = s.lastUtil === undefined ? 0.8 : s.lastUtil, slow = lu < 0.75, busy = lu > 1.0;
  s.promoRun = slow && lvlOf(s, 'promo') ? (s.promoRun || 0) + 1 : 0;   /* 連續淡市日日有優惠，客人就會等減價先嚟：四週後效果遞減 */
  const promoB = slow ? lvx(s, 'promo', DEPT.promo.boost) * clamp(1 - 0.04 * (s.promoRun - 4), 0.4, 1) : 0, promoD = slow ? lvx(s, 'promo', DEPT.promo.disc) * promoB / (1 + promoB) : 0, promoU = busy ? lvx(s, 'promo', DEPT.promo.up) : 0;
  const priceM = (1 - promoD) * (1 + promoU);
  const fresh0 = sc.walk * season * (0.70 + s.rep / 200) * M.demand * nz.d * (s.nffee ? 1.08 : 1), fresh = fresh0 * (1 + socB) * (1 + promoB) * lvx(s, 'hours', DEPT.hours.walk) * (s.hrsF || 1);   /* v1.9.5 營業時間同有冇人睇舖 */
  const back = s.base * (0.62 / 52) * (0.5 + s.exp / 100) * (1 + 0.3 * follow) * season;
  const inq = fresh + back;

  /* 2 回覆等候（小時）同報價轉化 */
  const w0 = clamp(0.5 + 8 * Math.pow(Math.max(0, s.adminRatio - 0.6), 2), 0.5, 20);
  const wait = lv(s, 'reply', [w0, w0 * 0.7, 0.2 + 0.1 * w0, 0.05 + 0.03 * w0]);
  const convQ = clamp(0.60 * Math.exp(-wait / 14) * (1 - 0.9 * (s.pm - 1)) * (1 - 0.9 * promoU) * (0.78 + s.rep / 450), 0.05, 0.9);
  const booked = inq * convQ;

  /* 3 到店 */
  const ns = clamp(lv(s, 'sched', [0.14, 0.11, 0.07, 0.05]) * M.noshow, 0, 0.5);
  const refill = s.ai.sched.lvl >= 2 ? 0.3 * aiRamp(s, 'sched') : 0;
  const arrive = booked * (1 - ns) + booked * ns * refill;

  /* 4 檢查後同意維修 */
  const accRate = clamp((0.84 + 0.02 * lv(s, 'diag', [0, 1, 2, 3]) * (0.5 + dq / 2)) * (1 - 0.5 * (s.pm - 1)), 0.3, 0.97);
  const accepted = arrive * accRate;

  /* 5 按服務類別分單；冇工具或者冇人識做嘅類別要推走 */
  const hasBoard = s.staff.some(p => p.board && !(p.train > 0)) || sc.owner.repair >= 1;
  const hasOnsite = s.staff.some(p => p.role === 'onsite') || s.staff.length <= 2;
  /* stockCover：上週有幾多成嘅單有現貨（遊戲入面由零件倉計；沙盒冇倉就當一半） */
  const partNeed = lerp(0.25, lv(s, 'parts', [0.25, 0.20, 0.13, 0.08]), 0.4 + 0.6 * dq) * (1.25 - 0.5 * (s.stockCover === undefined ? 0.5 : s.stockCover));
  const novice = clamp((w - s.tierSince) / lvx(s, 'coach', DEPT.coach.learn), 0.6, 1);   /* 新工具頭 8 週未熟手（培訓助手縮短） */
  const jobs = {}; let turned = 0, jobN = 0;
  SVC.forEach(c => {
    let n = accepted * c.w / SVC_W;
    const ok = !eqMissing(s, c).length && (!c.hard || hasBoard) && (!c.onsite || hasOnsite);
    if (!ok) { turned += n; n = 0; }
    if (c.cogs > 0.2) n *= (1 - partNeed * 0.22);   /* 等零件等到走 */
    if (TKMODE) s.carry[c.id] = 0; else n += s.carry[c.id] || 0;
    jobs[c.id] = n; jobN += n;
  });

  /* 5b v1.4 新生意：二手回收、企業合約、遙距支援（佔師傅時間） */
  const RS = DEPT.resale, BB = DEPT.b2b, RM = DEPT.remote, lRS = lvlOf(s, 'resale'), lBB = lvlOf(s, 'b2b'), lRM = lvlOf(s, 'remote');
  const resN = lRS ? arrive * lvx(s, 'resale', RS.rate) : 0;
  if (lBB) {
    s.b2bN = Math.min(s.b2bN || 0, BB.cap[lBB]);
    if ((s.b2bN || 0) < BB.cap[lBB] && nz.r() < BB.win[lBB] * aiRamp(s, 'b2b') * clamp(s.rep / 80, 0.4, 1.2)) { s.b2bN = (s.b2bN || 0) + 1; s.log.push({ w: w, t: '簽咗一份企業／學校保養合約，而家有 ' + s.b2bN + ' 份' }); }
  } else s.b2bN = 0;
  const bbN = s.b2bN || 0, remN = lRM ? inq * lvx(s, 'remote', RM.rate) : 0;
  const lQC = lvlOf(s, 'qc'), lC = lvlOf(s, 'coach'), lRA = lvlOf(s, 'rma'), lPR = lvlOf(s, 'promo'), lHR = lvlOf(s, 'hours');

  /* 6 行政工時（AI 之後） */
  const careH = jobN * lv(s, 'care', DEPT.care.hrs);
  const adm = {
    reply: inq * 0.10 * keepOf(s, 'reply'),
    intake: arrive * 0.13 * keepOf(s, 'intake'),
    parts: (2 + jobN * 0.07) * keepOf(s, 'parts'),
    sched: (1 + jobN * 0.05) * keepOf(s, 'sched'),
    care: careH,
    books: (3 + jobN * 0.025) * keepOf(s, 'books'),
    social: s.ai.social ? lv(s, 'social', DEPT.social.hrs) * learnTax(s, 'social') : 0,
    resale: resN * (lRS ? lv(s, 'resale', RS.listH) : 0), b2b: bbN * (lBB ? lv(s, 'b2b', BB.admH) : 0), remote: remN * (lRM ? lv(s, 'remote', RM.admH) : 0),
    rma: lRA ? lv(s, 'rma', DEPT.rma.hrs) : 0, coach: lC ? lv(s, 'coach', DEPT.coach.hrs) : 0, promo: lPR ? lv(s, 'promo', DEPT.promo.hrs) : 0, hours: lHR ? lv(s, 'hours', DEPT.hours.hrs) : 0,
    qc: lQC ? lv(s, 'qc', DEPT.qc.hrs) : 0, insp: s.inspH || 0,   /* v1.9.22 品質檢查、到貨抽驗 */
    mini: s.miniTo === 'adm' ? s.miniH || 0 : 0   /* v1.7.6 去迷你倉攞貨（派畀前台）*/
  };
  const adm0 = { reply: inq * 0.10, intake: arrive * 0.13, parts: 2 + jobN * 0.07, sched: 1 + jobN * 0.05, care: jobN * DEPT.care.hrs[0], books: 3 + jobN * 0.025, social: s.ai.social ? DEPT.social.hrs0[s.ai.social.lvl] : 0,
    resale: resN * (lRS ? RS.listH[1] : 0), b2b: bbN * BB.admH[1], remote: remN * RM.admH[1], rma: DEPT.rma.hrs0[lRA], coach: DEPT.coach.hrs0[lC], promo: DEPT.promo.hrs0[lPR], hours: DEPT.hours.hrs0[lHR], qc: DEPT.qc.hrs0[lQC], insp: s.inspH || 0, mini: s.miniTo === 'adm' ? s.miniH || 0 : 0 };
  const admLoad = Object.keys(adm).reduce((a, k) => a + adm[k], 0);
  const admLoad0 = Object.keys(adm0).reduce((a, k) => a + adm0[k], 0);

  /* 7 人手：行政先由前台做，做唔晒老闆頂，再唔夠師傅放低手上嘢去做 */
  let admCap = 0, techH = 0, fixH = 0;
  s.staff.forEach(p => { if (p.role === 'admin') { admCap += effH(p); if (p.fix) fixH += effH(p); } else techH += effH(p); });
  admCap *= lvx(s, 'hours', DEPT.hours.cap);   /* 排更對準繁忙時段：前台少啲閒坐 */
  const overflow = Math.max(0, admLoad - admCap);
  const oH = s.ownerH || sc.owner.h;   /* v1.9.5 老闆排班時數 */
  const ownerAdmin = Math.min(overflow, oH * sc.owner.adminShare);
  const techAdmin = overflow - ownerAdmin;
  const interrupt = admLoad > 0 ? 0.10 * Math.min(1, overflow / admLoad) * (s.ai.reply.lvl >= 2 ? 0.4 : 1) : 0;
  const ownerMini = s.miniTo === 'owner' ? s.miniH || 0 : 0, techMini = s.miniTo === 'tech' ? s.miniH || 0 : 0;
  /* v1.9.2 前台兼維修：做完行政剩低嘅鐘，喺前台做簡單維修；成日要招呼客，打七折 */
  const fixSpare = fixH > 0 ? Math.min(fixH, Math.max(0, admCap - admLoad)) * 0.7 : 0;
  const techCap = Math.max(1, (techH + fixSpare + Math.max(0, oH - ownerAdmin - ownerMini) * sc.owner.repair - techAdmin * 1.3 - techMini) * (1 - interrupt));
  s.adminRatio = admLoad / Math.max(1, admCap + oH * 0.35 + techH * 0.1);

  /* 8 維修工時 */
  const diagF = lerp(1, lv(s, 'diag', [1, 0.85, 0.65, 0.50]), 0.4 + 0.6 * dq);
  const hardF = lerp(1, lv(s, 'diag', [1, 0.92, 0.80, 0.70]), 0.4 + 0.6 * dq);
  let needH = s.carryH, needH0 = s.carryH;   /* needH0：同一批單如果冇 AI 診斷要幾多師傅鐘（AI 帳單用） */
  SVC.forEach(c => { needH += jobs[c.id] * (c.hrs * (c.hard ? hardF / novice : 1) + (c.hard ? 0.5 * (eqOf(s).thermal ? 0.8 : 1) : 0.15) * diagF); needH0 += jobs[c.id] * (c.hrs * (c.hard ? 1 / novice : 1) + (c.hard ? 0.5 * (eqOf(s).thermal ? 0.8 : 1) : 0.15)); });
  const exH = resN * RC_H + bbN * (lBB ? lv(s, 'b2b', BB.techH) : 0) + remN * (lRM ? lv(s, 'remote', RM.techH) : 0);
  needH += exH; needH0 += resN * RC_H + bbN * BB.techH[1] + remN * RM.techH[1];
  const f = Math.min(1, techCap / Math.max(1, needH));
  const util = Math.min(1.5, needH / techCap);

  /* 9 完成、收入、成本 */
  const gradeCost = s.grade === 'A' ? 1.10 : s.grade === 'C' ? 0.62 : 0.85;
  const gradeRet = s.grade === 'A' ? 0.035 : s.grade === 'C' ? 0.14 : 0.08;
  const failRate = lerp(0.22, lv(s, 'diag', [0.22, 0.19, 0.15, 0.12]), 0.4 + 0.6 * dq) / novice * lvx(s, 'coach', DEPT.coach.fail);
  const supF = lRA >= 3 ? 0.98 : 1;   /* 退貨 L3 揀返壞貨少嘅供應商 */
  let rev = 0, cogs = 0, done = 0, lost = 0; const cat = {};
  SVC.forEach(c => {
    const n = jobs[c.id]; const fin = TKMODE ? n : n * f; const left = n - fin;
    s.carry[c.id] = left * 0.5; lost += left * 0.5; done += fin; cat[c.id] = fin;
    const paid = c.hard ? fin * (1 - failRate) : fin;
    const failed = fin - paid;
    rev += paid * c.price * s.pm * M.price * priceM + failed * (s.nffee ? 0 : CHECK_FEE);
    cogs += paid * c.price * c.cogs * gradeCost * M.cogs * supF;
  });
  s.carryH = 0;
  const checkRev = (arrive - accepted) * (s.nffee ? 0 : CHECK_FEE);
  const svcCogs = cogs;
  const rUp = lvx(s, 'retail', DEPT.retail.up), retailRev = arrive * 45 * rUp * (s.dispF || 1), retailCogs = (arrive * 27 + arrive * 45 * (rUp - 1) * 0.55) * (s.dispF || 1);
  rev += checkRev + retailRev; cogs += retailCogs;
  /* v1.4 新生意入帳：回收轉售（做得切先賣到）、企業合約（做唔切要退一成半月費）、遙距 */
  const resDone = resN * f, resRev = resDone * 1150 * lvx(s, 'resale', RS.sell), resCogs = lRS ? resDone * (550 * lv(s, 'resale', RS.over) + 120 + 550 * lv(s, 'resale', RS.lock) * (s.lockF || 1)) : 0;
  const bbRev = bbN * BB.fee * 12 / 52 * (f < 0.85 ? 0.85 : 1), remRev = lRM ? remN * f * (1 - lv(s, 'remote', RM.fail)) * RM.price * s.pm : 0;
  rev += resRev + bbRev + remRev; cogs += resCogs;
  const earn = { social: 0, resale: resRev - resCogs, b2b: bbRev, retail: arrive * 45 * (rUp - 1) * 0.45, remote: remRev, promo: 0 };

  /* 10 保養期返修：上週做完嘅單，部分返轉頭 */
  const misdiag = lerp(0.05, lv(s, 'diag', [0.05, 0.042, 0.03, 0.022]), 0.4 + 0.6 * dq) + (s.review ? 0 : 0.012 * s.ai.diag.lvl);
  const qcS = QCSTD[s.qcStd] || QCSTD.std, qcF = lvx(s, 'qc', DEPT.qc.ret), retK = M.ret * qcS.ret * qcF;
  const retRate = (gradeRet + misdiag) * retK;
  const returns = s.lastDone * retRate;
  const retPart = s.lastDone * gradeRet * retK, retDiag = s.lastDone * misdiag * retK, qcAvoid = s.lastDone * (gradeRet + misdiag) * M.ret * qcS.ret * (1 - qcF);
  s.carryH = Math.max(0, s.carryH + returns * 0.6 + done * (qcS.min + lvx(s, 'qc', DEPT.qc.min)) / 60);   /* v1.9.22 測試時間計入下星期師傅工時 */
  const retCost = returns * 110 * gradeCost;
  s.lastDone = done;

  if (bbN) { let lose = 0; for (let i = 0; i < bbN; i++) if (nz.r() < (f < 0.85 ? 0.05 : 0.008)) lose++; if (lose) { s.b2bN = bbN - lose; s.log.push({ w: w, t: '有 ' + lose + ' 份企業合約唔續' + (f < 0.85 ? '（做唔切，違約）' : '') }); } }

  /* 11 AI 出錯 */
  let errs = 0, errCost = 0;
  DEPTS.forEach(d => {
    const a = s.ai[d.id]; if (a.lvl < 2) return;
    const lam = (s.review ? 0.05 : 0.35) * (a.lvl - 1) * (2 - dq) * (d.errW || 1) * (aiRamp(s, d.id) < 1 ? 1.5 : 1);
    const n = Math.floor(lam) + (nz.r() < lam - Math.floor(lam) ? 1 : 0);
    errs += n; errCost += n * 350;
  });

  /* 12 客人體驗分同口碑 */
  const turn = 0.5 + 6 * (1 - f) + partNeed * 3;
  const reviews = done * follow * 0.25;
  const expHit = lvx(s, 'retail', DEPT.retail.expHit) * (s.review ? 0.5 : 1) + (lPR >= 3 && !s.review ? 1.5 : 0);
  const exp = clamp(90 - expHit - (s.crowd || 0) - Math.min(28, wait * 3.2) - Math.min(18, (turn - 0.5) * 5) - Math.min(20, retRate * 130) - Math.min(15, errs * 3.5) + follow * 8 + Math.min(4, reviews * 0.15), 0, 100);
  s.exp = exp;
  s.rep = clamp(s.rep + (exp - s.rep) * 0.05 + Math.min(0.5, reviews * 0.02) - errs * 0.15, 5, 98);
  s.base = s.base * (1 - 0.004) + done * 0.55 * (fresh / Math.max(1, inq));
  s.dataQ = clamp(s.dataQ + 0.012 * s.ai.intake.lvl, 0, 0.45 + 0.17 * s.ai.intake.lvl);
  s.consent = clamp(s.consent + 0.01 * s.ai.intake.lvl, 0.4, 0.5 + 0.13 * s.ai.intake.lvl);

  /* 13 每週開支 */
  const sc_ = staffCost(s);
  const cost = {
    cogs: cogs, ret: retCost, wage: sc_.wage / WPM, mpf: sc_.mpf / WPM, owner: OWNER_PAY / WPM,
    rent: sc.rent * M.rent / WPM, util: sc.util / WPM * (s.hrsU || 1) * lvx(s, 'hours', DEPT.hours.util), ai: aiFee(s, inq) / WPM, aiErr: errCost,
    ins: sc.ins / WPM, mk: sc.mk / WPM, card: rev * 0.6 * 0.016, misc: rev * 0.02,
    rma: -svcCogs * DEPT.rma.def * (lvx(s, 'rma', DEPT.rma.rec) - DEPT.rma.rec[0])   /* 壞件退得返嘅錢（負數即係慳） */
  };
  let costSum = 0; for (const k in cost) costSum += cost[k];
  const profit = rev - costSum;
  /* 社交媒體帶嚟嘅新客：佔查詢比例 × 完成單收入，扣零件成本當毛利（AI 帳單用，估算） */
  const socInq = fresh0 * socB, socGP = inq > 0 ? (socInq / inq) * (rev - cogs) : 0;
  earn.social = socGP;
  const prInq = fresh0 * (1 + socB) * promoB; earn.promo = (inq > 0 ? (prInq / inq) * (rev - cogs) : 0) + (priceM - 1) * (rev - checkRev - retailRev - resRev - bbRev - remRev);
  const cut = { qc: qcAvoid * (110 * gradeCost + 0.6 * 120), rma: -cost.rma, hours: sc.util / WPM * (s.hrsU || 1) * (1 - lvx(s, 'hours', DEPT.hours.util)) };
  s.lastUtil = util;
  s.ytd += profit;

  /* 14 人手自動調整（沙盒用；遊戲入面由玩家決定） */
  s.lowA = admCap > 0 && admLoad < admCap * 0.5 ? s.lowA + 1 : 0;
  s.lowT = util < 0.55 ? s.lowT + 1 : 0;
  s.hiT = f < 0.85 ? s.hiT + 1 : 0;
  s.hiA = s.adminRatio > 1.05 ? s.hiA + 1 : 0;
  if (s.staffing === 'adjust' || s.staffing === 'hire') {
    if (s.hiT >= 4 && s.cash > 60000) { s.staff.push({ name: '新師傅', role: 'tech', h: 44, pay: 24000, ramp: DEPT.coach.ramp[lvlOf(s, 'coach')] }); oneOff(s, -3000, '請師傅：招聘開支'); s.hiT = 0; }
    else if (s.staffing === 'hire' && s.hiA >= 4 && s.cash > 60000) { s.staff.push({ name: '兼職前台', role: 'admin', h: 24, rate: 65 }); oneOff(s, -1000, '請兼職前台'); s.hiA = 0; }
  }
  if (s.staffing === 'adjust') {
    if (s.lowA >= 4) {
      let i = -1, m = 1e9; s.staff.forEach((p, k) => { const c = p.pay || p.h * p.rate * WPM; if (p.role === 'admin' && c < m) { m = c; i = k; } });
      if (i >= 0) { const p = s.staff.splice(i, 1)[0]; oneOff(s, -(p.pay || p.h * p.rate * WPM), p.name + ' 離職：一個月代通知金'); s.lowA = 0; }
    } else if (s.lowT >= 6) {
      let i = -1, m = 1e9; s.staff.forEach((p, k) => { if (p.role !== 'admin' && !p.board && p.pay < m) { m = p.pay; i = k; } });
      if (i >= 0 && s.staff.filter(p => p.role !== 'admin').length > 1) { const p = s.staff.splice(i, 1)[0]; oneOff(s, -p.pay, p.name + ' 離職：一個月代通知金'); s.lowT = 0; }
    }
  }

  /* 15 年結：核數同利得稅 */
  if (w % 52 === 0) { oneOff(s, -AUDIT_FEE, '年度核數'); if (s.ytd > 0) oneOff(s, -s.ytd * TAX_RATE, '利得稅'); s.ytd = 0; }

  const oo = s.oneoff, ooBy = s.ooBy || {}; s.oneoff = 0; s.ooBy = {};
  s.cash += profit + oo;
  if (s.cash < -50000) { s.dead = w; s.log.push({ w: w, t: '現金斷流，結業' }); }

  s.hist.push({
    w: w, cash: s.cash, rev: rev, profit: profit, oneoff: oo, cost: cost, costSum: costSum,
    inq: inq, booked: booked, arrive: arrive, accepted: accepted, done: done, turned: turned, lost: lost, returns: returns, retPart: retPart, retDiag: retDiag, qcAvoid: qcAvoid,
    wait: wait, turn: turn, exp: exp, rep: s.rep, util: util, f: f, errs: errs, follow: follow, retRate: retRate,
    admLoad: admLoad, admLoad0: admLoad0, adm: adm, adm0: adm0, admCap: admCap, techCap: techCap, needH: needH, needH0: needH0,
    staffN: s.staff.length, base: s.base, dataQ: s.dataQ, cat: cat, socInq: socInq, socGP: socGP, earn: earn, cut: cut, resN: resDone, b2bN: s.b2bN || 0, remN: remN * f, slow: slow, busy: busy,
    tk: { oH: oH, own: Math.max(0, oH - ownerAdmin - ownerMini) * sc.owner.repair * (1 - interrupt), fix: fixSpare * (1 - interrupt), fixH: fixH, techF: techH > 0 ? Math.max(0, techH - techAdmin * 1.3 - techMini) / techH * (1 - interrupt) : 1, diagF: diagF, hardF: hardF, novice: novice, th: eqOf(s).thermal ? 0.8 : 1 },
    miniH: s.miniH || 0, miniTo: s.miniTo || '', revBy: { repair: rev - checkRev - retailRev - resRev - bbRev - remRev, check: checkRev, retail: retailRev, resale: resRev, b2b: bbRev, remote: remRev }, exH: exH, ooBy: ooBy, cogsBy: { repair: svcCogs, retail: retailCogs, used: resCogs }
  });
}

/* cfg: {sc, weeks, seed, ai:{id:lvl}, review, grade, pm, nffee, tier, staffing, mod, noShadow} */
function simulate(cfg) {
  const weeks = cfg.weeks || 52;
  const s = newShop(cfg.sc, cfg);
  const sh = cfg.noShadow ? null : newShop(cfg.sc, { staffing: 'hire', mod: cfg.mod, grade: 'B' });
  if (sh) { DEPTS.forEach(d => { sh.ai[d.id].lvl = 0; sh.ai[d.id].prev = 0; }); if (cfg.sc === 'allai') sh.staff.push({ name: 'Yan', role: 'admin', h: 24, rate: 65 }); }
  if (cfg.pre) for (const id in cfg.pre) { s.ai[id].lvl = cfg.pre[id]; s.ai[id].prev = cfg.pre[id]; }
  if (cfg.tier) buyTier(s, cfg.tier);
  if (cfg.ai) for (const id in cfg.ai) deployAI(s, id, cfg.ai[id]);
  const r1 = RNG(cfg.seed || 7), r2 = RNG((cfg.seed || 7) + 1000), r3 = RNG((cfg.seed || 7) + 2000);
  for (let i = 0; i < weeks; i++) {
    const d = 0.88 + 0.24 * r1();
    shopStep(s, { d: d, r: r2 });
    if (sh) shopStep(sh, { d: d, r: r3 });
  }
  return { s: s, sh: sh, sum: summarize(s), shSum: sh ? summarize(sh) : null };
}

function summarize(s) {
  const h = s.hist, n = h.length; let profit = 0, rev = 0, exp = 0, done = 0, adm = 0, adm0 = 0, errs = 0, wait = 0, ai = 0, oneoff = 0;
  h.forEach(r => { profit += r.profit; rev += r.rev; exp += r.exp; done += r.done; adm += r.admLoad; adm0 += r.admLoad0; errs += r.errs; wait += r.wait; ai += r.cost ? r.cost.ai : 0; oneoff += r.oneoff || 0; });
  const alive = h.filter(r => !r.dead).length || 1;
  return {
    cash: s.cash, profit: profit, net: profit + oneoff, rev: rev, exp: exp / n, jobs: done / alive, adm: adm / alive, adm0: adm0 / alive,
    errs: errs, wait: wait / n, aiMonthly: ai / alive * WPM, dead: s.dead, staffN: s.staff.length, rep: s.rep, minCash: Math.min.apply(null, h.map(r => r.cash))
  };
}
