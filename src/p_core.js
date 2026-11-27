/* p_core: 遊戲狀態 G、時鐘、工單、員工、存檔。金錢以店層引擎 shopStep 嘅週結果為準，工單係將週結果拆開逐張顯示。 */
let G = null, MODE = 'title', PANEL = null;
let OPEN = 11 * 60, CLOSE = 20 * 60;   /* v1.9.5 玩家可以改營業時間（p_shift.js applyHours） */
const SAVE_KEY = 'hosrepair_v030';
const WD = ['一', '二', '三', '四', '五', '六', '日'];
const SUR = '陳李張黃何梁林周鄭吳劉葉蔡曾馮鄧'.split('');
const HON = ['生', '太', '小姐', '生', '婆婆', '伯', '同學'];
/* 所有機名都係虛構牌子，同現實品牌無關。曉光＝側開屏手機同鋁殼手提；北極星／紙鳶／燕鷗＝後蓋開手機 */
const DEVN = {
  phoneBasic: ['曉光 13', '曉光 15', '曉光 12', '北極星 S5', '曉光 14 Pro', '紙鳶 Note 7', '曉光 Mini 3', '曉光 8', '燕鷗 6'],
  phoneSmall: ['曉光 11', '北極星 A3', '曉光 13', '燕鷗 6'],
  tablet: ['曉光 Pad 9', '曉光 Pad Air', '北極星 Tab 8'],
  lapBasic: ['公文包 B14', '曉光 Book Air', '山嵐 Vista 15', '烈焰 Blaze 5', '蘭亭 Pavi 14'],
  pc: ['自砌桌面機', '寫字樓細機箱', '打機桌面機'],
  soft: ['楓葉 Idea 手提', '舊雪松手提', '桌面機'],
  data: ['極地外置硬碟 2TB', '海港硬碟 1TB', 'USB 手指 64GB', '固態硬碟 1TB', '相機 SD 卡 128GB', '手機 TF 卡 64GB'],
  board: ['烈焰手提（唔著機）', '公文包 B14（唔著機）', '曉光 Book Air（唔著機）', '曉光 12（入水唔開機）', '北極星 S5（唔叉電）'],
  bga: ['打機手提（花屏）', '公文包手提（開機冇反應）', '曉光 Book Air（開機冇反應）'],
  onsite: ['寫字樓電腦', '長者屋企電腦', '舖頭收銀機']
};
/* 細分服務：[代號, 名, 比例]；代號喺 PROCS 有就可以落手做 */
const SUBS = {
  phoneBasic: [['battery', '換電池', 0.4], ['screen', '換 mon', 0.35], ['backglass', '換後蓋（玻璃碎）', 0.25]],
  phoneSmall: [['pcam', '換後鏡頭', 0.3], ['pear', '換聽筒', 0.2], ['port', '換尾插', 0.15], ['water', '進水清洗', 0.35]],
  tablet: [['tscreen', '換 mon', 0.5], ['tbatt', '換電池', 0.3], ['tport', '換尾插', 0.2]],
  lapBasic: [['clean', '清灰換散熱膏', 0.14], ['lbatt', '換電池', 0.08], ['lssd', '換／升級 SSD', 0.07], ['lram', '換／加記憶體', 0.06], ['lapkb', '鍵盤失效（排線）', 0.05], ['lapkbx', '換鍵盤', 0.05], ['lapscreen', '換顯示屏', 0.09], ['ltpad', '換觸控板', 0.03], ['lspk', '換喇叭', 0.03], ['lusba', '換 USB-A 口', 0.03], ['lusbc', '換 USB-C 充電口', 0.04], ['ljack', '換 3.5mm 耳機口', 0.02], ['lwifi', '換 WiFi 網卡', 0.03], ['lhinge', '換轉軸', 0.04], ['lpwr', '換開機鍵', 0.02], ['shA', '換 A 殼', 0.02], ['shB', '換 B 殼', 0.02], ['shC', '換 C 殼', 0.02], ['lapshell', '換 D 殼', 0.04], ['combo', '多項維修', 0.12]],
  pc: [['build', '砌機', 0.35], ['pcdiag', '唔著機排查', 0.35], ['pcgpu', '換顯示卡', 0.15], ['pcpsu', '換火牛', 0.15]],
  board: [['bdiag', '唔著機：板級診斷同維修', 1]],
  bga: [['bgafix', '換 BGA 晶片（顯示晶片／CPU）', 1]],
  /* 第四欄係收費同工時倍數（示範估算）：壞軌要成隻複製最耐；磁頭壞只收檢測費再轉介 */
  data: [['drbad', '硬碟壞軌救援', 0.2, 1.35], ['drdel', '硬碟誤刪／格式化救援', 0.2, 1.05], ['drhead', '硬碟磁頭壞（只收檢查費，轉介）', 0.1, 0.45], ['drssd', '固態硬碟救援', 0.12, 1.17], ['drusb', 'USB 手指救援', 0.18, 0.88], ['drsd', 'SD 卡救援', 0.1, 0.88], ['drtf', 'TF 卡救援', 0.1, 0.88]]
};
const SIZE = { resale: 'phone', sale: 'pc', remote: 'laptop', b2b: 'laptop', phoneBasic: 'phone', phoneSmall: 'phone', tablet: 'tablet', lapBasic: 'laptop', pc: 'pc', soft: 'laptop', data: 'drive', board: 'laptop', bga: 'laptop', onsite: 'pc' };

function gr() { G.seed = (G.seed + 0x6D2B79F5) | 0; let r = Math.imul(G.seed ^ (G.seed >>> 15), 1 | G.seed); r ^= r + Math.imul(r ^ (r >>> 7), 61 | r); return ((r ^ (r >>> 14)) >>> 0) / 4294967296; }
function pick(a) { return a[Math.floor(gr() * a.length)]; }
function hhmm(t) { const m = Math.floor(clamp(t, 0, 1439)); return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); }
function isOpenDay(d) { const W = G.openW; return W ? !!W[d % 7] : (G.days === 7 || d % 7 !== 6); }   /* v1.9.16 G.openW：星期一至日邊幾日開 */
function dateStr() { const w = Math.max(1, G.s.week); return '第 ' + (Math.floor((w - 1) / 52) + 1) + ' 年 ' + (Math.min(11, Math.floor(((w - 1) % 52) / WPM)) + 1) + ' 月 · 第 ' + w + ' 週 · 星期' + WD[G.day % 7]; }

function glog(cat, txt, big) { G.log.unshift({ d: G.day, t: G.t, w: G.s.week, cat: cat, txt: txt }); if (G.log.length > 300) G.log.pop(); G.unread++; if (big && !G.demo && typeof toast === 'function') toast(txt); }

function newGame(scId, demo) {
  const sc = SCEN[scId];
  G = {
    v: VERSION, sc: scId, demo: !!demo, seed: demo ? 12345 : (Date.now() & 0x7fffffff),
    s: newShop(scId, { staffing: 'keep' }), sh: newShop(scId, { staffing: 'hire' }),
    day: 0, t: OPEN - 40, speed: demo ? 3 : 1, paused: false, lock: false, days: 6, skip: true,
    tickets: [], tid: 1, wst: {}, log: [], unread: 0, wk: null, shwk: null, months: [], macc: null, mIdx: 0,
    today: { rev: 0, n: 0 }, cands: [], pending: [], xp: {}, own: { edrv: false, mat: false }, slog: 0, over: false, intro: !demo
  };
  DEPTS.forEach(d => { G.sh.ai[d.id].lvl = 0; G.sh.ai[d.id].prev = 0; });
  if (scId === 'allai') G.sh.staff.push({ name: 'Yan', role: 'admin', h: 24, rate: 65 });
  startWeek(); if (!demo) { G.goal = { id: scId, st: 0, streak: 0 }; popPush('goal'); }
  glog('日結', sc.name + '開張。' + sc.place + '，本錢 ' + fmt$(sc.cash) + '。');
  G.unread = 0;
}

/* ---------- 人手 ---------- */
function workers() {
  const sc = SCEN[G.sc], a = [];
  if (sc.owner.repair > 0) a.push({ id: 'owner', name: '你', board: sc.owner.repair >= 1, h: (G.s.ownerH || sc.owner.h) * sc.owner.repair });
  G.s.staff.forEach(p => { if (p.role !== 'admin') a.push({ id: p.name, name: p.name, board: !!p.board, onsite: p.role === 'onsite', h: p.h }); });
  return a;
}
function loadOf(id) { let m = 0; G.tickets.forEach(t => { if (t.who === id && (t.st === 'queue' || t.st === 'work' || t.st === 'wait')) m += t.st === 'work' ? t.left : t.mins; }); return m; }
function weekMins(id) { let m = 0; const d0 = G.day - G.day % 7; G.tickets.forEach(t => { if (t.who === id && t.day >= d0) m += t.mins; }); return m; }
/* v1.9.2 前台兼維修：坐喺前台，有空先做簡單單（換電、換 mon、清灰、重灌），唔佔師傅工位 */
const FIXOK = { phoneBasic: 1, phoneSmall: 1, tablet: 1, lapBasic: 1, soft: 1 };
function fixers() { return G.s.staff.filter(p => p.role === 'admin' && p.fix && !(p.train > 0)).map(p => ({ id: p.name, name: p.name, fix: 1, h: p.h })); }
function tkWorkers() { return workers().concat(fixers()); }
function assign(t) {
  let ws = tkWorkers(); if (!ws.length) { t.who = 'owner'; return; }
  { const av = ws.filter(w => !(typeof isAbsent === 'function' && isAbsent(w.id))); if (av.length) ws = av; }   /* v1.7.7 病假、休息日嘅人唔派單 */
  let pool = ws;
  const sv = SVC.find(c => c.id === t.cat);
  if (t.cat === 'onsite' || t.cat === 'b2b') { const o = ws.filter(w => w.onsite); if (o.length) pool = o; }
  else if (sv && sv.hard) { const b = ws.filter(w => w.board); if (b.length) pool = b; }
  else { const n = ws.filter(w => !w.onsite && (!w.fix || (FIXOK[t.cat] && !t.biz))); if (n.length) pool = n; }
  { const ok = pool.filter(w => !w.fix || (FIXOK[t.cat] && !t.biz)); if (ok.length) pool = ok; const live = pool.filter(w => !w.fix || wRate(w.id) >= 0.02); if (live.length) pool = live; }   /* v1.9.2 前台冇空就唔派 */
  let best = pool[0], bv = 1e9; pool.forEach(w => { const v = loadOf(w.id) / Math.max(1, w.h * wRate(w.id)); if (v < bv) { bv = v; best = w; } });
  t.who = best.id;
}
function genCands() {
  const first = ['阿豪', '子軒', 'Ivan', '嘉欣', '阿樂', 'Mandy', '志強', 'Carmen', '阿文', '詠琪'];
  G.cands = [0, 1, 2].map(i => {
    const role = i === 2 ? 'admin' : 'tech', board = role === 'tech' && gr() < 0.3, yrs = 1 + Math.floor(gr() * 9);
    const c = { name: pick(first) + (10 + Math.floor(gr() * 89)), role: role, h: 44, yrs: yrs, board: board ? 1 : 0 };
    if (role === 'tech') { c.pay = Math.round((18000 + yrs * 900 + (board ? 5500 : 0)) / 500) * 500; c.cv = (board ? '識板級維修，用過熱風槍同顯微鏡' : '手機同電腦換件') + '，' + yrs + ' 年經驗'; }
    else if (gr() < 0.5) { c.h = 24; c.rate = 65 + Math.floor(gr() * 3) * 5; c.cv = '兼職前台，每週 24 小時，' + yrs + ' 年零售經驗'; }
    else { c.pay = 15500 + Math.floor(gr() * 4) * 500; c.cv = '全職前台，識用試算表，' + yrs + ' 年經驗'; }
    return persona(c);
  });
}
function hire(i) {
  const c = G.cands[i]; if (!c || c.taken) return;
  c.taken = 1; G.pending.push({ name: c.name, role: c.role, h: c.h, pay: c.pay, rate: c.rate, board: c.board, att: c.att, spec: c.spec, ramp: c.role === 'admin' ? 0 : DEPT.coach.ramp[lvlOf(G.s, 'coach')] });
  oneOff(G.s, -2000, '招聘開支：' + c.name); glog('人手', '已請 ' + c.name + '（' + (c.role === 'tech' ? '師傅' : '前台') + '），下星期一返工。招聘開支 $2,000。', 1);
}
function dismiss(name) {
  const i = G.s.staff.findIndex(p => p.name === name); if (i < 0) return;
  const p = G.s.staff.splice(i, 1)[0], m = p.pay || Math.round(p.h * p.rate * WPM);
  oneOff(G.s, -m, p.name + ' 離職：一個月代通知金'); staffLog(p.name, '請走'); G.morale = clamp((G.morale === undefined ? 70 : G.morale) - (G.promise ? 30 : 15), 0, 100); G.s.rep = clamp(G.s.rep - (G.promise ? 1 : 0.3), 5, 98); if (G.promise) glog('人手', '你之前承諾過唔裁人。伙記覺得俾你呃咗，士氣大跌，街坊都知。', 1);
  G.tickets.forEach(t => { if (t.who === name && (t.st === 'queue' || t.st === 'work' || t.st === 'wait')) { if (t.st === 'work') t.st = 'queue'; assign(t); } });
  delete G.wst[name];
  glog('人手', p.name + ' 已離職，付一個月代通知金 ' + fmt$(m) + '。手上嘅單已經轉派。', 1);
}

/* ---------- 每週 ---------- */
function startWeek() {
  stockWeek(); lifeWeekBefore();
  G.pending.forEach(p => { G.s.staff.push(p); glog('人手', p.name + ' 今日返工。'); }); G.pending = [];
  const d = 0.88 + 0.24 * gr();
  TKMODE = true; try { shopStep(G.s, { d: d, r: gr }); } finally { TKMODE = false; } if (typeof shMirror === 'function') shMirror(); shopStep(G.sh, { d: d, r: gr });
  G.wk = G.s.hist[G.s.hist.length - 1]; G.shwk = G.sh.hist[G.sh.hist.length - 1];
  for (; G.slog < G.s.log.length; G.slog++) { const l = G.s.log[G.slog]; if (/上線|結業|核數|利得稅/.test(l.t)) glog(/上線/.test(l.t) ? 'AI' : '財務', l.t + (l.amt ? ' ' + fmt$(l.amt) : ''), 1); }
  const w = G.s.week, mi = Math.floor((w - 1) / 52) * 12 + Math.min(11, Math.floor(((w - 1) % 52) / WPM));
  if (G.macc && mi !== G.mIdx) { G.months.push(G.macc); glog('財務', '第 ' + (G.mIdx + 1) + ' 個月月結：收入 ' + fmt$(G.macc.rev) + '，盈虧 ' + fmt$(G.macc.net) + '。', 1); G.macc = null; }
  G.mIdx = mi;
  if (!G.macc) G.macc = { m: mi, rev: 0, cost: 0, net: 0, jobs: 0, cat: {} };
  const h = G.wk; G.macc.rev += h.rev; G.macc.cost += h.costSum; G.macc.net += h.profit + (h.oneoff || 0); G.macc.jobs += h.done;
  for (const k in h.cost) G.macc.cat[k] = (G.macc.cat[k] || 0) + h.cost[k];
  if (h.oneoff) G.macc.cat.oneoff = (G.macc.cat.oneoff || 0) - h.oneoff;
  if (h.errs) glog('AI', '上星期 AI 出錯 ' + h.errs + ' 次' + (G.s.review ? '，審核時發現咗大部分。' : '，冇人審核，直接出咗畀客。'));
  const tid0 = G.tid; genTickets(h); genCands(); lifeWeekAfter(G.tickets.filter(t => t.id >= tid0));
  if (G.s.dead) { G.over = true; glog('財務', '現金斷流，間舖要結業。', 1); }
}
/* v1.8.9 每張單要幾耐：維修本身（板級新設備未熟手慢啲）加診斷（有 AI 診斷快啲），同引擎計師傅鐘一樣 */
function tkHrs(c, h) { const k = h && h.tk; if (!k) return c.hrs; return c.hrs * (c.hard ? k.hardF / k.novice : 1) + (c.hard ? 0.5 * k.th : 0.15) * k.diagF; }
/* 每個人每分鐘做到幾多分鐘維修：扣咗行政、迷你倉、俾人打斷之後嘅鐘數 ÷ 營業時數 */
function wRate(id) { const k = G.wk && G.wk.tk; if (!k) return 1; const mf = id !== 'owner' && typeof moraleF === 'function' ? moraleF(id) * (typeof pplSpeed === 'function' ? pplSpeed(id) : 1) : 1;   /* v1.9.5 速度按佢自己排班時數計；士氣低做得慢 */
  if (id === 'owner') return clamp(k.own / Math.max(1, k.oH || G.s.ownerH || SCEN[G.sc].owner.h), 0, 1.15); const p = G.s.staff.find(x => x.name === id); if (!p) return 1;
  if (p.role === 'admin') return k.fixH ? clamp((k.fix || 0) * effH(p) / k.fixH / Math.max(1, p.h) * mf, 0, 1) : 0; return clamp(effH(p) / Math.max(1, p.h) * k.techF * mf, 0, 1.15); }
/* v1.8.9 自己手上冇單排緊，就幫手做其他人排緊隊嘅單（要做得嚟嗰類） */
function tkSteal(w) { const t = G.tickets.filter(x => x.st === 'queue' && x.who !== w.id && (!x.biz || (typeof ordMode === 'function' && x.who === 'owner' && ordMode('owner') !== 'corp' && !w.fix)) && tkCan(w, x)).sort(typeof tkSortW === 'function' ? tkSortW(w.id) : (a, b) => a.day - b.day || a.at - b.at)[0];   /* v1.9.15 老闆散客優先：師傅得閒會幫手做老闆手上嘅商單 */ if (t) t.who = w.id; return t || null; }
function tkCan(w, t) { if (w.fix) return !!FIXOK[t.cat] && !t.biz; const sv = SVC.find(c => c.id === t.cat); if (t.cat === 'onsite' || t.cat === 'b2b') return !!w.onsite; if (sv && sv.hard) return !!w.board; return !w.onsite; }
/* 做唔切：排隊未開工超過兩個營業日，客人攞返部機走（之前已入帳嘅收入退返，冇用到嘅零件成本扣返） */
function tkWalk() {
  let n = 0, amt = 0;
  G.tickets.forEach(t => { if (t.st !== 'queue' || t.biz || t.back || !(t.price > 0)) return; let w = 0; for (let d = t.day + 1; d <= G.day; d++) if (isOpenDay(d)) w++;
    const lim = t.told ? (t.wd || 0) + 2 : 2;   /* v1.9.11 入舖時講明咗要等幾耐、客人肯等嘅，等多兩日先會走，走都冇咁嬲 */
    if (w >= lim || (!t.told && w === 1 && gr() < 0.2)) { const c = SVC.find(x => x.id === t.cat), a = Math.round(t.price * (1 - (c ? c.cogs * 0.85 : 0))); t.st = 'gone'; t.pd = G.day; n++; amt += a; oneOff(G.s, -a, '做唔切走單：#' + t.id + ' ' + t.dev); G.s.rep = clamp(G.s.rep - (t.told ? 0.05 : 0.15), 5, 98); const L = G.walkLog = G.walkLog || []; L.push({ w: G.s.week, a: a }); if (L.length > 300) L.shift(); } });
  if (n) glog('維修', '做唔切：' + n + ' 個客等咗兩日都未開工，攞返部機走咗，少收 ' + fmt$(amt) + '。要加人、用 AI 慳行政時間，或者減少派畀自己嘅雜務。', 1);
  return n;
}
function genTickets(h) {
  const d0 = G.day, wts = [1, 1, 1, 1, 1.2, 1.5, 1.3].map((w, i) => (G.openW ? G.openW[i] : (i < 6 || G.days === 7)) ? w : 0), wsum = wts.reduce((a, b) => a + b, 0);
  SVC.forEach(c => {
    const x = h.cat[c.id] || 0; let n = Math.floor(x) + (gr() < x - Math.floor(x) ? 1 : 0); const i0 = G.tickets.length;
    for (; n > 0; n--) {
      let r = gr() * wsum, dd = 0; while (r > wts[dd]) { r -= wts[dd]; dd++; }
      let sub = null, sname = c.name;
      if (SUBS[c.id]) { const q = gr(); let acc = 0; for (const o of SUBS[c.id]) { acc += o[2]; if (q <= acc) { sub = o[0]; sname = o[1]; break; } } if (!sub) { sub = SUBS[c.id][0][0]; sname = SUBS[c.id][0][1]; } }
      /* 多項維修：跌過或者壓過嘅機，一次過換幾樣（屏、鍵盤、ABCD 殼），每樣用唔同零件 */
      let jobs = sub ? [sub] : [], mul = 1;
      if (sub === 'combo') { const pool = ['lapscreen', 'shA', 'shB', 'lapkbx', 'shC', 'lapshell'], k = 2 + Math.floor(gr() * 3), st = Math.floor(gr() * 3); jobs = pool.filter((x, i) => i >= st && i < st + k); if (jobs.length < 2) jobs = ['lapscreen', 'shA', 'shB']; sname = jobs.map(x => JOBN[x]).join('＋'); mul = 0.5 + 0.5 * jobs.length; }
      /* 板級同資料救援單帶住一個故障／情況，落手做跟佢行 */
      if (LAPP[sub]) mul = (LAPP[sub][0] + LAPP[sub][1]) / c.price;
      const DRX = { drusb: /USB/, drssd: /固態/, drsd: /SD/, drtf: /TF/ }, dpool = c.id !== 'data' ? DEVN[c.id] : DEVN.data.filter(x => DRX[sub] ? DRX[sub].test(x) : !/USB|固態|SD|TF/.test(x));
      if (c.id === 'data') { const o = SUBS.data.find(x => x[0] === sub); if (o && o[3]) mul = o[3]; }
      const dv = pick(dpool.length ? dpool : DEVN[c.id]), rf = L => L[Math.floor(gr() * L.length)], bdOf = d => /曉光 \d|北極星|燕鷗|紙鳶/.test(d) ? 'pb1' : /Book/.test(d) ? 'mb2' : 'mb1';
      if (sub === 'lapkbx') { const kt = kbType(dv); if (kt === 'top') { sname = '換鍵盤（C 面拆）'; mul = (LAPP.lapkbt[0] + LAPP.lapkbt[1]) / c.price; } else if (kt === 'rivet') { sname = '換鍵盤（熱熔柱）'; mul = (LAPP.lapkbr[0] + LAPP.lapkbr[1]) / c.price; } }
      const fault = sub === 'bdiag' ? rf(faultsOf(bdOf(dv)).filter(k => FAULTS[k].fix !== 'bga')) : sub === 'bgafix' ? rf(faultsOf(bdOf(dv)).filter(k => FAULTS[k].fix === 'bga')) : sub === 'pcdiag' ? rf(faultsOf('mb3')) : null;
      G.tickets.push({ fault: fault, jobs: jobs, mul: mul, id: G.tid++, cat: c.id, sub: sub, svc: sname, dev: dv, cust: pick(SUR) + pick(HON), day: d0 + dd, at: OPEN + 5 + gr() * (CLOSE - OPEN - 50), mins: Math.round(tkHrs(c, h) * 60 * (0.8 + 0.4 * gr()) * mul), price: Math.round(c.price * G.s.pm * (0.7 + 0.6 * gr()) * mul / 10) * 10, st: 'due', who: null, left: 0 }); { const nt = G.tickets[G.tickets.length - 1], hh = nt.id * 37 % 100; nt.ct = hh < 18 ? 'rush' : hh < 36 ? 'savvy' : hh < 52 ? 'naive' : ''; }
    }
    /* 對數：呢個類別今個星期嘅工單總額，校到等於「單數 × 類別價 × 定價倍率」，即係引擎計入帳嘅數 */
    const L = G.tickets.slice(i0), sum = L.reduce((q, t) => q + t.price, 0), tgt = L.length * c.price * G.s.pm; if (sum > 0) { let acc = 0; L.forEach((t, i) => { t.price = i === L.length - 1 ? Math.max(10, Math.round(tgt - acc)) : Math.round(t.price * tgt / sum / 10) * 10; acc += t.price; }); }
  });
  G.tickets = G.tickets.filter(t => !((t.st === 'done' || t.st === 'gone') && t.pd < G.day - 14));
}

/* ---------- 每分鐘 ---------- */
/* 講價：客人要求減一成。減＝少收一成、口碑微升；送嘢＝成本 $30，七成客收貨；唔減＝三成半機會走單 */
function haggle(t, how) {
  if (!t.hag || t.hag !== 1) return ''; t.hag = 2; let msg;
  if (how === 'cut') { const d = Math.round(t.price * 0.1 / 10) * 10; t.price -= d; oneOff(G.s, -d, '講價減一成：#' + t.id + ' ' + t.dev); G.s.rep = clamp(G.s.rep + 0.1, 5, 98); msg = '減咗 ' + fmt$(d) + '，客人滿意。'; }
  else if (how === 'gift') { oneOff(G.s, -30, '講價送配件：#' + t.id); if (gr() < (typeof hagGift === 'function' ? hagGift(t) : 0.7)) msg = '送咗保護貼同清潔，客人收貨，照原價。'; else { const d = Math.round(t.price * 0.05 / 10) * 10; t.price -= d; oneOff(G.s, -d, '講價再減少少：#' + t.id); msg = '客人仲係要減，最後減多 ' + fmt$(d) + '。'; } }
  else if (how === 'ai') { const lv = G.s.ai.reply.lvl, q = gr(), walk = lv >= 3 ? 0.08 : 0.15, full = lv >= 3 ? 0.6 : 0.5;
    if (q < full) msg = 'AI 幾秒內覆咗：解釋用咩零件、保養幾耐。客人接受原價。';
    else if (q < 1 - walk) { const d = Math.round(t.price * 0.05 / 10) * 10; t.price -= d; oneOff(G.s, -d, 'AI 回覆講價，減半成：#' + t.id); msg = 'AI 按你設定嘅底線減咗 ' + fmt$(d) + '，客人收貨。'; }
    else { oneOff(G.s, -t.price, '講價唔成走單：#' + t.id + ' ' + t.dev); G.s.rep = clamp(G.s.rep - 0.2, 5, 98); msg = 'AI 覆得啱但生硬，睇唔到客人已經唔耐煩。客人攞返部機走咗。'; const st = G.wst[t.who]; if (st && st.cur === t.id) st.cur = 0; t.st = 'done'; t.pd = G.day; t.price = 0; t.svc += '（走單）'; } }
  else if (gr() < (typeof hagWalk === 'function' ? hagWalk(t) : 0.35)) { oneOff(G.s, -t.price, '講價唔成走單：#' + t.id + ' ' + t.dev); G.s.rep = clamp(G.s.rep - 0.2, 5, 98); msg = '客人話「隔籬平啲」，攞返部機走咗。呢單冇咗。'; const st = G.wst[t.who]; if (st && st.cur === t.id) st.cur = 0; t.st = 'done'; t.pd = G.day; t.price = 0; t.svc += '（走單）'; }
  else msg = '客人諗咗一陣，照原價整。';
  glog('維修', '#' + t.id + ' ' + t.cust + ' 講價：' + msg, how === 'no'); return msg;
}
/* 保養期內返修：交機前冇試出嘅問題、或者手工太差，客人取機後返轉頭，免費再做一次 */
function redoTicket(t) {
  t.redo = 0; let d = G.day + 1 + Math.floor(gr() * 3); while (!isOpenDay(d)) d++;
  G.tickets.push(Object.assign({}, t, { id: G.tid++, st: 'due', day: d, at: OPEN + 10 + gr() * 200, price: 0, back: 1, svc: '保養返修：' + t.svc, who: null, left: 0, hdone: 0, part: 0, got: null, asked: 0, scam: 'no', scamDone: 1, hag: 0, pd: 0, pt: 0 }));
  G.s.rep = clamp(G.s.rep - 0.5, 5, 98); glog('維修', '#' + t.id + ' ' + t.cust + ' 取機後發現仲有問題，保養期內返嚟要求免費返修。口碑 -0.5。', 1);
}
function finishTicket(t) {
  if (t.biz) { t.redo = 0; return bizDone(t); }   /* v1.5 新生意單：唔使等客人取機 */
  t.st = 'ready'; scamSettle(t); regDone(t); if (t.hag === 1) t.hag = 2;
  if (t.ct === 'rush' && t.price > 0 && !t.rushDone) { t.rushDone = 1; if (G.day <= t.day) { const tip = Math.round(t.price * 0.1 / 10) * 10; oneOff(G.s, tip, '加急費：#' + t.id + ' ' + t.dev); G.s.rep = clamp(G.s.rep + 0.1, 5, 98); glog('維修', '#' + t.id + ' ' + t.cust + ' 趕時間，即日整好，多畀 ' + fmt$(tip) + ' 加急費。口碑 +0.1。', 0); } else if (t.prom != null && G.day <= t.prom) glog('維修', '#' + t.id + ' ' + t.cust + ' 趕時間，照講好嘅時間整好（聽日拎），客人接受。', 0); else { G.s.rep = clamp(G.s.rep - 0.2, 5, 98); glog('維修', '#' + t.id + ' ' + t.cust + ' 趕時間，' + (t.prom != null ? '過咗講好嘅時間' : '拖咗過夜') + '先整好，唔高興。口碑 -0.2。', 1); } }
  else if (t.reg && t.price > 0 && G.day <= t.day && !t.biz) G.s.rep = clamp(G.s.rep + 0.05, 5, 98);   /* v1.9.8 熟客即日整好 */
  if (G.t < CLOSE - 60 && gr() < 0.6) { t.pd = G.day; t.pt = Math.min(CLOSE - 5, G.t + 30 + gr() * 120); }
  else { let d = G.day + 1; while (!isOpenDay(d)) d++; t.pd = d; t.pt = OPEN + 5 + gr() * 300; }
}
function tick(dm) {
  G.t += dm; stockTick();
  const open = isOpenDay(G.day) && G.t >= OPEN && G.t < CLOSE;
  for (const t of G.tickets) {
    if (t.st === 'due' && t.day <= G.day && (t.day < G.day || G.t >= t.at) && open) { t.st = 'queue'; assign(t); if (t.st !== 'gone' && t.price > 0 && !t.back && !t.biz && !G.demo && gr() < clamp(0.1 + (G.s.pm - 1) * 0.8, 0.04, 0.35) * (CTYPE[t.ct] ? CTYPE[t.ct].hag : 1)) { t.hag = 1; if (typeof hagAuto !== 'function' || !hagAuto(t)) (G.hagQ = G.hagQ || []).push(t.id); } regArrive(t); if (typeof spawnCust === 'function') spawnCust(t, 0); }
    else if (t.st === 'ready' && open && (G.day > t.pd || (G.day === t.pd && G.t >= t.pt))) { t.st = 'done'; t.pd = G.day; G.today.rev += t.price; G.today.n++; if (typeof tkReview === 'function') tkReview(t); if (t.redo) redoTicket(t); if (typeof spawnCust === 'function') spawnCust(t, 1); }
  }
  tkWorkers().forEach(w => {
    if (!(typeof onShift === 'function' ? onShift(w.id) : open)) return;   /* v1.9.5 按排班返工（可以早過開舖、遲過收舖） */
    if (typeof offNow === 'function' && offNow(w.id)) return;   /* v1.7.7 食飯、病假、休息日：手上嘅單停 */
    const st = G.wst[w.id] || (G.wst[w.id] = { cur: 0 });
    let t = st.cur ? G.tickets.find(x => x.id === st.cur) : null;
    if (t && t.st !== 'work') { st.cur = 0; t = null; }
    if (!t && w.fix && wRate(w.id) < 0.02) return;   /* v1.9.2 前台做行政都做唔切，就唔接維修 */
    if (!t) { t = (typeof tkPick === 'function' ? tkPick(w.id) : G.tickets.find(x => x.st === 'queue' && x.who === w.id)) || tkSteal(w); if (t && takePart(t)) { st.cur = t.id; t.st = 'work'; t.left = t.mins * (typeof speedMul === 'function' ? speedMul(w.id, t) : 1); } }
    else { t.left -= dm * wRate(w.id); if (t.left <= 0) { finishTicket(t); st.cur = 0; } }
  });
  if (G.t >= 1440) endDay();
}
function endDay() {
  if (isOpenDay(G.day) && !G.demo) tkWalk();
  if (isOpenDay(G.day)) glog('日結', '星期' + WD[G.day % 7] + '收工：取機 ' + G.today.n + ' 單，收 ' + fmt$(G.today.rev) + '。排隊中 ' + G.tickets.filter(t => t.st === 'queue' || t.st === 'work').length + ' 單，待取 ' + G.tickets.filter(t => t.st === 'ready').length + ' 部。');
  G.day++; G.t -= 1440; G.today = { rev: 0, n: 0 };
  if (G.day % 7 === 0) startWeek();
  if (!G.demo) saveGame();
}
function openDaysDone() { let n = 0, tot = 0; const d0 = G.day - G.day % 7; for (let d = d0; d < d0 + 7; d++) { if (!isOpenDay(d)) continue; tot++; if (d < G.day || (d === G.day && G.t >= CLOSE)) n++; } return n / Math.max(1, tot); }
/* 畫面顯示嘅現金：只喺收工時更新；一次性收支即時反映 */
function cashNow() { return G.s.cash - G.wk.profit * (1 - openDaysDone()) + G.s.oneoff; }
function isClosedNow() { return !isOpenDay(G.day) || G.t < OPEN - 45 || G.t > CLOSE + 45; }

/* ---------- 主循環：只可以有一個 ---------- */
let RAF = 0, LAST = 0, HUDT = 0;
const FLOW = 1;   /* 每秒行幾多遊戲分鐘 */
function startLoop() { if (RAF) cancelAnimationFrame(RAF); LAST = performance.now(); RAF = requestAnimationFrame(clockLoop); }
function clockLoop(ts) {
  RAF = requestAnimationFrame(clockLoop);
  const dt = Math.min(0.1, (ts - LAST) / 1000); LAST = ts;
  if (typeof B !== 'undefined' && B && B.on) { benchUpdate(dt); return; }
  if (G && MODE !== 'sandbox') {
    const run = !G.paused && !G.lock && !G.over && !(G.intro && !G.demo);
    if (run) {
      /* 店舖畫面可以快進（1×＝每秒 12 分鐘）；落手做期間 G.lock，時間唔行 */
      let rate = 12 * (G.speed || 1); if (G.skip && isClosedNow()) rate = Math.max(rate, 12 * 45);
      let dm = rate * dt; while (dm > 0) { const s = Math.min(1, dm); tick(s); dm -= s; }
    }
    if (typeof update3D === 'function') update3D(dt, run);
    /* 個鐘每一格畫面都更新，一分鐘一分鐘咁行；其餘 HUD 每 0.25 秒更新一次 */
    const ck = document.getElementById('clock'); if (ck) { const tx = hhmm(G.t); if (ck.textContent !== tx) ck.textContent = tx; }
    HUDT += dt; if (HUDT > 0.25) { HUDT = 0; if (typeof popTry === 'function' && !(G.hagQ && G.hagQ.length)) popTry(); if (G.hagQ && G.hagQ.length && MODE === 'game' && !G.demo && !window.NOPOP && typeof ACT !== 'undefined' && !document.getElementById('modal').className) { const id = G.hagQ.shift(), ht = G.tickets.find(x => x.id === id); if (ht && ht.hag === 1) { G.hagWas = G.paused; G.paused = true; ACT.hag(id); } } if (typeof renderGameUI === 'function') renderGameUI(); }
  }
}
/* 跳去下次開舖前半個鐘（唔係快進：中間每一分鐘照樣逐分鐘計） */
function jumpToOpen() { let g = 0; do { tick(1); } while (!(isOpenDay(G.day) && G.t >= OPEN - 30 && G.t < OPEN - 28) && !G.over && g++ < 30000); }
/* 測試用：直接推時間 */
function advance(days) { const end = G.day + days; let guard = 0; while (G.day < end && !G.over && guard++ < 1e6) tick(5); }

/* ---------- 存檔 ---------- */
function saveGame() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(G)); } catch (e) { /* 冇存檔都照玩 */ } }
function loadGame() { try { const j = localStorage.getItem(SAVE_KEY); if (!j) return false; const g = JSON.parse(j); if (!g || !g.s || !g.wk) return false; G = g; [G.s, G.sh].forEach(s => s && DEPTS.forEach(d => { if (!s.ai[d.id]) s.ai[d.id] = { lvl: 0, prev: 0, since: -99, p: null }; })); G.paused = true; G.lock = false; return true; } catch (e) { return false; } }
function hasSave() { try { return !!localStorage.getItem(SAVE_KEY); } catch (e) { return false; } }
