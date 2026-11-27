/* p_biz.js（v1.5）：員工性格、競爭對手、AI 顧問、新生意工單、二手機同散裝機售賣、AI 嘅一日、示範模式。
   數字全部係示範估算（見 docs/GAME_DATA.md）。全域變數，喺 p_life.js 之後載入。 */

/* =====================================================================
   一、員工性格：擅長邊類單、對 AI 嘅態度
   ===================================================================== */
const SPECN = { phone: '手機', laptop: '手提電腦', board: '板級', pc: '桌面機', front: '待客' };
const SPECCAT = { phone: ['phoneBasic', 'phoneSmall', 'tablet'], laptop: ['lapBasic', 'soft', 'b2b'], board: ['board', 'bga', 'data'], pc: ['pc', 'onsite', 'sale'] };
const ATT = {
  resist: { n: '抗拒 AI', adopt: 1.6, dm: -6, q: ['「我做咗十幾年，唔使部電腦教我做嘢。」', '「AI 寫嘅報價我唔信，我自己再計過一次。」'] },
  curious: { n: '好奇', adopt: 0.8, dm: 2, q: ['「呢個 AI 識唔識幫我搵電路圖？」', '「我試咗佢寫嘅回覆，幾似樣喎。」'] },
  worried: { n: '驚被取代', adopt: 1.2, dm: -7, q: ['「老闆，用咗 AI 之後仲使唔使我？」', '「AI 做埋我啲嘢，我驚下個月冇工開。」'] },
  fan: { n: 'AI 迷', adopt: 0.5, dm: 4, q: ['「我屋企都用緊，等我教大家用！」', '「不如連排更都交畀 AI？」'] }
};
function hashN(s) { let h = 7; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) % 100003; return h; }
function persona(p) {
  if (!p.att) { const h = hashN(p.name); p.att = ['resist', 'curious', 'worried', 'fan', 'curious', 'worried'][h % 6]; }
  if (!p.spec) { const h = hashN(p.name + 's'); p.spec = p.role === 'admin' ? 'front' : p.board ? 'board' : ['phone', 'laptop', 'pc', 'phone'][h % 4]; }
  if (p.mood === undefined) p.mood = 70;
  return p;
}
/* 全店對 AI 嘅接受程度：引擎 learnTax 用（抗拒嘅人多，學習期長啲、慢啲） */
function adoptF() { const L = G.s.staff.map(persona); return L.length ? L.reduce((a, p) => a + ATT[p.att].adopt, 0) / L.length : 1; }
function specOf(id) { const p = G.s.staff.find(x => x.name === id); return p ? persona(p).spec : null; }
/* 擅長嗰類單快一成半 */
function speedMul(id, t) { const sp = specOf(id); return sp && SPECCAT[sp] && SPECCAT[sp].indexOf(t.cat) >= 0 ? 0.85 : 1; }
function personaChip(p) { persona(p); const A = ATT[p.att]; return '<div class="pchips"><span class="chip">擅長' + SPECN[p.spec] + '</span><span class="chip ' + (p.att === 'resist' || p.att === 'worried' ? 'warnc' : 'okc') + '">' + A.n + '</span><span class="chip">心情 ' + Math.round(p.mood) + '</span></div>'; }
/* 部署 AI 嗰陣，受影響嘅員工會有反應 */
const ADMIN_D = ['reply', 'intake', 'sched', 'books', 'care', 'social', 'promo', 'hours'];
function aiReact(id, lvl) {
  if (!G.s.staff.length || !DEPT[id]) return;
  const admin = ADMIN_D.indexOf(id) >= 0;
  G.s.staff.forEach(p => {
    persona(p); const A = ATT[p.att], hit = admin ? p.role === 'admin' : p.role !== 'admin';
    let dm = A.dm * (hit ? 1 : 0.4); if (p.att === 'worried' && G.promise) dm = 1;
    p.mood = clamp(p.mood + dm, 0, 100); G.morale = clamp((G.morale === undefined ? 70 : G.morale) + dm * 0.4, 0, 100);
    if (hit) glog('人手', p.name + '（' + A.n + '）知道要部署「' + DEPT[id].name + '」L' + lvl + '：' + A.q[lvl % 2]);
  });
}
/* 同員工傾偈：每人每四星期一次 */
function talk(name) {
  const p = G.s.staff.find(x => x.name === name); if (!p) return ''; persona(p);
  if (p.talkW && G.s.week - p.talkW < 4) return '你上次同 ' + p.name + ' 傾咗唔夠四個星期，畀啲時間佢。';
  p.talkW = G.s.week; let msg;
  if (p.att === 'resist') { if (lvlOf(G.s, 'coach') >= 1 && gr() < 0.45) { p.att = 'curious'; p.mood = clamp(p.mood + 6, 0, 100); msg = '你畀佢睇培訓助手入面嘅 SOP 同短片，佢話：「原來係幫我記嘢，唔係教我做嘢。」佢由抗拒變咗好奇。'; } else { p.mood = clamp(p.mood + 3, 0, 100); msg = '佢聽完話：「得，我試下，但最後我自己睇過先算。」佢仲係抗拒，但冇咁反感。（有培訓助手會易傾啲）'; } }
  else if (p.att === 'worried') { if (G.promise) { p.mood = clamp(p.mood + 12, 0, 100); msg = '你重申唔會裁人，會安排佢學新嘢。佢放心咗好多。'; } else { p.mood = clamp(p.mood + 5, 0, 100); msg = '佢問你會唔會裁人，你冇正面答。佢心情好少少，但仲擔心。（喺「伙記問會唔會被 AI 取代」事件承諾唔裁人會好好多）'; } }
  else if (p.att === 'curious') { p.mood = clamp(p.mood + 5, 0, 100); if (gr() < 0.3) { p.att = 'fan'; msg = '佢試咗幾個 AI 工具，愈玩愈上手，變咗 AI 迷。'; } else msg = '佢問咗你好多 AI 嘅問題，你叫佢試用。'; }
  else { p.mood = clamp(p.mood + 3, 0, 100); msg = G.s.review ? '佢提議將更多嘢交畀 AI。你提佢記得 AI 寫嘅嘢要人睇過先出。' : '佢提議連審核都唔使做，全部交畀 AI。你要小心：而家冇人審核，AI 出錯多好多。'; }
  staffLog(p.name, '同老闆傾偈'); glog('人手', '同 ' + p.name + ' 傾偈：' + msg); return msg;
}
/* 每週：心情慢慢返去 70；驚被取代又心情差嘅人有機會辭職 */
function personaWeek() {
  G.s.staff.forEach(persona);
  const adminL = ['reply', 'intake'].reduce((a, k) => a + lvlOf(G.s, k), 0);
  G.s.staff.slice().forEach(p => {
    p.mood += (70 - p.mood) * 0.1;
    if (p.att === 'worried' && adminL >= 3 && p.role === 'admin' && !G.promise) p.mood -= 2;
    if (p.att === 'worried' && p.mood < 35 && gr() < 0.18) { dismissQuiet(p.name); staffLog(p.name, '擔心被 AI 取代，自己辭職'); glog('人手', p.name + ' 擔心被 AI 取代，遞咗信辭職。', 1); }
  });
  G.s.adoptF = adoptF();
}

/* =====================================================================
   二、競爭對手：附近開咗間連鎖快修店
   ===================================================================== */
function compInit() { if (G.comp) return G.comp; const at = G.sc === 'community' ? 4 : G.sc === 'solo' ? 14 : 10; return G.comp = { n: '快修通', at: at, on: 0, price: 0.95, ai: 0, ads: 0, rep: 62, hit: 0, acts: [] }; }
/* 對手搶走嘅客量比例：佢平啲、有 AI、賣廣告、口碑好過你就搶多啲 */
function compPressure() { const c = G.comp; if (!c || !c.on) return 0; return clamp(0.04 + (1 - c.price) * 0.5 + c.ai * 0.015 + (c.ads > 0 ? 0.03 : 0) + (c.rep - G.s.rep) * 0.002 - (c.hit || 0), 0, 0.2); }
const CACT = { cut: '減價', ai: '開 AI', poach: '挖角', ads: '賣廣告', scandal: '出事' };
function compWeek() {
  const c = compInit(); if (c.ads > 0) c.ads--; c.hit = Math.max(0, (c.hit || 0) - 0.004);
  if (!c.on) { if (G.s.week >= c.at) { c.on = G.s.week; c.acts.push({ w: G.s.week, k: 'open' }); glog('財務', '附近開咗間連鎖快修店「' + c.n + '」，價錢平你半成。', 1); popPush('event', 'c_open'); } return; }
  if ((G.s.week - c.on) % 4 || G.s.week === c.on) return;
  const tech = G.s.staff.some(p => p.role === 'tech'), L = [['cut', c.price > 0.82 ? 1 : 0], ['ai', c.ai < 3 ? 1 : 0], ['poach', tech ? 0.7 : 0], ['ads', 0.8], ['scandal', 0.4]].filter(x => x[1] > 0), tot = L.reduce((a, x) => a + x[1], 0);
  let q = gr() * tot, k = L[0][0]; for (const x of L) { q -= x[1]; if (q <= 0) { k = x[0]; break; } }
  if (k === 'cut') c.price = Math.max(0.8, c.price - 0.05); else if (k === 'ai') c.ai++; else if (k === 'ads') c.ads = 3; else if (k === 'scandal') c.rep = Math.max(30, c.rep - 10);
  c.acts.push({ w: G.s.week, k: k }); popPush('event', 'c_' + k);
}
const CEV = [
  { id: 'c_open', t: () => '街口開咗間連鎖快修店「' + compInit().n + '」，門口大字寫住「換屏 9 折、即場 30 分鐘」。',
    c: [['照做自己，唔理佢', () => '你冇郁。佢頭幾個星期會搶走部分新客，之後睇你同佢點鬥。'],
      ['睇佢價錢同服務，揀自己強項（老闆親自去睇）', () => { compInit().hit += 0.01; return '你發現佢主打快，但唔做板級同資料救援，保養得 30 日。你可以喺呢啲位同佢分開。'; }],
      ['即刻全線減價一成', () => { G.s.pm = Math.max(0.9, Math.round((G.s.pm - 0.1) * 100) / 100); return '收費水平調低咗。新客冇咁易走，但每單賺少咗。（可以喺財務 → 營運選擇改返）'; }]] },
  { id: 'c_cut', t: () => '「' + compInit().n + '」再減價，而家平過你差唔多 ' + Math.round((1 - compInit().price) * 100) + '%。',
    c: [['跟減半成', () => { G.s.pm = Math.max(0.9, Math.round((G.s.pm - 0.05) * 100) / 100); return '收費水平減咗半成。客量保住，利潤薄咗。'; }],
      ['唔跟價，主打零件品質同保養', () => {   /* v1.9.9 結果按你真係用緊嘅零件等級、保養期同保養跟進講 */
        const A = G.s.grade === 'A', gn = A ? '原裝' : G.s.grade === 'C' ? '拆機件' : '副廠', care = lvlOf(G.s, 'care') >= 1, wr = G.warr || 90, longW = wr >= 180;
        if (A && (care || longW)) { compInit().hit += 0.015; return '你用原裝零件，保養 ' + wr + ' 日' + (care ? '、有保養跟進' : '') + '，識貨嘅客留低咗。'; }
        if (A) { compInit().hit += 0.01; return '你用原裝零件，識貨嘅客留低咗大部分；保養只有 ' + wr + ' 日、冇保養跟進，講服力弱少少。'; }
        if (care || longW) { compInit().hit += 0.008; return '你用嘅係' + gn + '零件，冇得講原裝；但保養 ' + wr + ' 日' + (care ? '、有保養跟進' : '') + '，部分客覺得有保障，留低咗。（零件揀原裝效果會更好）'; }
        return '你用緊' + gn + '零件、保養得 ' + wr + ' 日、又冇保養跟進，主打品質客人唔信。（零件等級揀原裝、延長保養期或者部署保養跟進先有用）'; }],
      ['用 AI 即時覆查詢搶客（要查詢同報價 L2）', () => { if (lvlOf(G.s, 'reply') < 2) return '你未部署查詢同報價 L2，夜晚冇人覆，客人都問咗佢。'; compInit().hit += 0.02; return '客人半夜問價，你嘅 AI 即覆，佢要等聽朝。快過佢就唔使鬥平。'; }]] },
  { id: 'c_ai', t: () => '「' + compInit().n + '」開咗 24 小時 AI 報價同網上預約。',
    c: [['跟住部署 AI（去 AI 面板睇顧問建議）', () => '你決定睇 AI 顧問點講先。記住：佢有 AI 唔代表你要買晒，揀啱瓶頸先抵。'],
      ['主打人情味：熟客老闆親自跟（要保養跟進 L1）', () => { if (lvlOf(G.s, 'care') < 1) return '你冇保養跟進，講人情味都冇人記得你。'; compInit().hit += 0.015; G.s.rep = clamp(G.s.rep + 0.3, 5, 98); return '熟客話：「佢個機械人覆得快，但你記得我部機上次整乜。」口碑 +0.3。'; }],
      ['唔理', () => '你冇郁。佢多咗啲新客。']] },
  { id: 'c_poach', t: () => { const p = G.s.staff.find(x => x.role === 'tech') || { name: '你嘅師傅' }; return '「' + compInit().n + '」出高一成人工，想挖 ' + p.name + ' 過去。'; },
    c: [['加人工一成留佢', () => { const p = G.s.staff.find(x => x.role === 'tech'); if (!p) return '冇師傅可以挖。'; p.pay = Math.round((p.pay || 24000) * 1.1 / 100) * 100; p.mood = clamp(persona(p).mood + 10, 0, 100); return p.name + ' 留低，每月人工加到 ' + fmt$(p.pay) + '。'; }],
      ['唔加，同佢傾吓前途', () => { const p = G.s.staff.find(x => x.role === 'tech'); if (!p) return '冇師傅可以挖。'; persona(p); const risk = p.att === 'fan' && compInit().ai >= 2 ? 0.6 : p.mood > 70 ? 0.2 : 0.45; if (gr() < risk) { dismissQuiet(p.name); staffLog(p.name, '俾對手挖走'); return p.name + ' 最後都過咗去。' + (p.att === 'fan' ? '佢話嗰邊 AI 工具多啲。' : '') + '要搵人頂。'; } p.mood = clamp(p.mood + 4, 0, 100); return p.name + ' 決定留低，話鍾意你間舖做板級、有嘢學。'; }],
      ['送佢讀板級課程（$12,000）', () => { const p = G.s.staff.find(x => x.role === 'tech'); if (!p) return '冇師傅可以挖。'; if (p.board) { p.mood = clamp(persona(p).mood + 6, 0, 100); return p.name + ' 本身已經識板級，佢多謝你，但都想要人工。心情好咗少少。'; } oneOff(G.s, -12000, '板級課程（留人）'); p.board = 1; p.spec = 'board'; p.mood = clamp(persona(p).mood + 12, 0, 100); return p.name + ' 好開心，留低學板級。'; }]] },
  { id: 'c_ads', t: () => '「' + compInit().n + '」喺 Facebook 同巴士站賣大廣告，三個星期。',
    c: [['自己都賣廣告（$3,000）', () => { oneOff(G.s, -3000, '對手賣廣告：自己跟住賣'); addEff('demand', 1.05, 3); return '三個星期客量撐住，但使咗錢。'; }],
      ['叫熟客介紹朋友，送保護貼（$600）', () => { oneOff(G.s, -600, '熟客介紹送保護貼'); compInit().hit += 0.01; return '熟客介紹咗幾個朋友嚟。平啲，但效果細啲。'; }],
      ['唔理，等佢燒錢', () => '佢廣告期間你少咗啲新客。']] },
  { id: 'c_scandal', t: () => '有客人喺網上爆「' + compInit().n + '」偷換舊零件，好多人轉發。',
    c: [['趁機出帖講明「零件來源寫清楚、明碼實價」（要社交媒體 L1）', () => { if (lvlOf(G.s, 'social') < 1) return '你冇打理社交媒體，冇地方講。'; addEff('demand', 1.06, 3); return '帖文講明你用' + (G.s.grade === 'A' ? '原裝' : G.s.grade === 'C' ? '拆機件' : '副廠') + '零件、單據照寫，反應唔錯，三個星期多咗新客。'; }],
      ['唔落井下石，做好自己', () => { G.s.rep = clamp(G.s.rep + 0.2, 5, 98); return '有行家話你厚道。口碑 +0.2。'; }],
      ['檢查自己有冇做同類套路', () => { const n = G.scam ? G.scam.n : 0; return n ? '你自己都用過 ' + n + ' 次套路。小心，下一個被爆嘅可能係你。' : '你冇用過套路，可以安心。'; }]] }
];
CEV.forEach(e => EVENTS.push(Object.assign({ once: 0, cond: () => false, w: () => 0 }, e)));
function compHTML() {
  const c = compInit();
  if (!c.on) return '<p class="hint">暫時附近未有連鎖對手。大約第 ' + c.at + ' 週會有一間開張。</p>';
  const p = compPressure();
  return '<table><tr><th>對手</th><th>' + c.n + '（連鎖快修）</th></tr><tr><td>開張</td><td>第 ' + c.on + ' 週</td></tr><tr><td>價錢</td><td>大約係你嘅 ' + Math.round(c.price / G.s.pm * 100) + '%</td></tr><tr><td>AI</td><td>' + ['冇', '自動回覆', '24 小時報價同預約', '全自動排單同報價'][c.ai] + '</td></tr><tr><td>廣告</td><td>' + (c.ads > 0 ? '賣緊（仲有 ' + c.ads + ' 週）' : '冇') + '</td></tr><tr><td>口碑</td><td>' + Math.round(c.rep) + '（你：' + Math.round(G.s.rep) + '）</td></tr><tr class="me"><td>搶走你嘅新客</td><td>約 ' + Math.round(p * 100) + '%</td></tr></table>' +
    '<p class="hint">佢每四個星期會做一件事（減價、開 AI、挖角、賣廣告，或者出事）。你口碑好過佢、回覆快過佢、做佢唔做嘅嘢（板級、資料救援、長保養），被搶嘅客就少。</p>' +
    '<h4>佢做過嘅嘢</h4>' + c.acts.slice().reverse().map(a => '<div class="lrow"><span class="num">第 ' + a.w + ' 週</span><span class="chip">' + (a.k === 'open' ? '開張' : CACT[a.k]) + '</span></div>').join('');
}

/* =====================================================================
   三、AI 顧問：睇你間舖嘅瓶頸，試行 12 週，推介最抵嘅升級
   ===================================================================== */
function adviseRun(s0, id, lvl) {
  const s = JSON.parse(JSON.stringify(s0)); s.cash += 1e7; s.oneoff = 0; s.ooBy = {};
  if (id && !deployAI(s, id, lvl)) return null;
  const c0 = s.cash, r = RNG(4242); let tail = 0;
  for (let i = 0; i < 12; i++) { shopStep(s, { d: 1, r: r }); if (i >= 8) tail += s.hist[s.hist.length - 1].profit; }
  return { net: s.cash - c0, tail: tail / 4 };
}
function adviseWhy(id, h) {
  const adm = (h.adm || {})[id] || 0, u = Math.round((h.util || 0) * 100);
  const W = {
    reply: '前台每週要用約 ' + adm.toFixed(1) + ' 個鐘覆查詢，客人等得耐會走',
    intake: '收機開單每週約 ' + adm.toFixed(1) + ' 個鐘，資料唔齊會令師傅白做',
    diag: '師傅時間用咗 ' + u + '%，診斷快啲就接得多單',
    parts: '等零件嘅單會拖長交機時間',
    sched: '排單同上門路線每週約 ' + adm.toFixed(1) + ' 個鐘',
    care: '保養跟進做得少，回頭客流失',
    books: '帳目每週約 ' + adm.toFixed(1) + ' 個鐘',
    social: u < 85 ? '師傅時間得 ' + u + '% 用到，有位接多啲新客' : '新客多咗會排長隊，要睇人手',
    resale: u < 85 ? '師傅有空檔，可以做回收翻新' : '師傅已經好忙，回收會搶維修時間',
    b2b: u < 80 ? '師傅有空檔，合約收入穩定' : '師傅好忙，合約做唔切會違約',
    retail: '每週到店約 ' + Math.round(h.arrive || 0) + ' 人，順手推配件',
    remote: '軟件問題可以唔使搬機嚟舖',
    promo: u < 75 ? '排期空，淡市優惠拉客' : '排期已經滿，可以收加急費',
    rma: '零件成本每週約 ' + fmt$(Math.round(h.cost ? h.cost.cogs : 0)) + '，壞件退貨可以追返錢',
    coach: G.s.staff.some(p => p.train > 0 || p.ramp > 0) ? '有人培訓緊或者新人未上手' : '而家冇人培訓，效果細',
    hours: '水電每月約 ' + fmt$(Math.round((h.cost ? h.cost.util : 0) * WPM))
  };
  return W[id] || '';
}
function advise() {
  if (!G.wk) return [];
  if (G.advW === G.s.week && G.adv) return G.adv;
  const base = adviseRun(G.s, null), out = [];
  /* v1.6.2：每個崗位試晒而家以上每一級（可以直接跳 L3），揀 12 週淨增最多嗰級做建議 */
  DEPTS.forEach(d => { const a = G.s.ai[d.id]; if (!a) return; const cur = a.p ? a.p.lvl : a.lvl; if (cur >= 3) return; const opts = [];
    for (let l = cur + 1; l <= 3; l++) { const r = adviseRun(G.s, d.id, l); if (r) opts.push({ lvl: l, net: r.net - base.net, mo: (r.tail - base.tail) * WPM, cost: buildCost(d.id, cur, l), fee: d.levels[l - 1].fee, wk: d.levels[l - 1].wk + (l - cur - 1) }); }
    if (!opts.length) return; const b = opts.reduce((x, y) => y.net > x.net ? y : x), lm = opts.reduce((x, y) => y.mo > x.mo ? y : x);
    out.push({ id: d.id, lvl: b.lvl, net: b.net, mo: b.mo, cost: b.cost, cur: cur, opts: opts, longLvl: lm.lvl, why: adviseWhy(d.id, G.wk) }); });
  out.sort((x, y) => y.net - x.net);
  G.advW = G.s.week; G.adv = out; return out;
}
/* 顧問每一級一個掣：撳即刻部署（可以直接跳級） */
function advOpt(x, o) {
  const can = cashNow() >= o.cost, tags = (o.lvl === x.lvl ? '<em class="best">12 週最抵</em>' : '') + (o.lvl === x.longLvl && o.lvl !== x.lvl ? '<em class="long">長遠最抵</em>' : '');
  return '<button class="advopt' + (o.lvl === x.lvl ? ' best' : '') + '" data-act="deploy" data-v="' + x.id + ':' + o.lvl + '"' + (can ? '' : ' disabled') + ' title="' + DEPT[x.id].levels[o.lvl - 1].title + '"><span class="ot"><b>部署 L' + o.lvl + '</b>' + tags + '</span>' +
    '<span class="num ' + (o.net >= 0 ? 'up' : 'dn') + '">12 週 ' + (o.net >= 0 ? '+' : '') + fmt$(Math.round(o.net)) + '</span><span class="num">之後每月 ' + (o.mo >= 0 ? '+' : '') + fmt$(Math.round(o.mo)) + '</span>' +
    '<span class="hint">建置 ' + fmt$(o.cost) + (o.fee ? ' · 月費 ' + fmt$(o.fee) : ' · 冇月費') + ' · ' + o.wk + ' 週上線' + (can ? '' : ' · 現金唔夠') + '</span></button>';
}
function adviseHTML() {
  const L = advise(); if (!L.length) return '';
  const top = L.filter(x => x.net > 0).slice(0, 3), worst = L.filter(x => x.net < 0).slice(-2).reverse();
  return '<div class="advbox"><h4>AI 顧問建議（按你間舖而家嘅數字試行 12 個星期，估算）</h4>' +
    (top.length ? top.map((x, i) => '<div class="advrow"><div class="advh"><b>' + (i + 1) + '. ' + DEPT[x.id].seal + ' ' + DEPT[x.id].name + '</b><span class="hint">而家 L' + x.cur + ' · ' + x.why + '</span><button class="pill" data-act="sub" data-v="' + x.id + '">睇詳情</button></div><div class="advopts">' + x.opts.map(o => advOpt(x, o)).join('') + '</div></div>').join('') : '<p class="hint">而家再加 AI 未必抵：試行 12 週都係蝕。先搞掂人手或者客源。</p>') +
    (worst.length ? '<p class="hint">唔建議而家做：' + worst.map(x => DEPT[x.id].name + ' L' + x.lvl + '（12 週 ' + fmt$(Math.round(x.net)) + '）').join('、') + '</p>' : '') +
    '<p class="hint">每個崗位都可以直接揀 L1、L2 或者 L3，唔使逐級升：跳級嘅建置費等於包埋下面幾級，部署時間按目標級計（每跳一級多一週打底）。12 週太短，貴嘅級數未回本，所以另外標「長遠最抵」（睇每月盈利）。顧問用同一套經營模擬計，冇隨機事件，亦唔知你之後點揀；建議只係參考，最後由你決定。</p></div>';
}

/* =====================================================================
   四、新生意工單：回收、遙距、合約保養、售賣翻新同砌機
   ===================================================================== */
const SALEK = {   /* 二手貨（示範估算，港幣）：入貨價、翻新零件、市價 */
  phone: { n: '二手手機', buy: 900, parts: 120, sell: 1450, dev: () => pick(DEVN.phoneBasic) },
  laptop: { n: '二手手提電腦', buy: 1100, parts: 180, sell: 1900, dev: () => pick(['公文包 B14', '蘭亭 Pavi 14', '曉光 Book Air']) },
  tablet: { n: '二手平板', buy: 700, parts: 100, sell: 1150, dev: () => pick(DEVN.tablet) },
  pc: { n: '二手桌面機', buy: 800, parts: 150, sell: 1400, dev: () => pick(['寫字樓細機箱', '自砌桌面機']) }
};
/* v1.9.2 客人賣畀你嘅機：收機價（大約係批發入貨價六成，乘回收 AI 估價系數）加翻新零件；同引擎回收成本一致（平均約 $550 + $120），係估算 */
function rcCost(k) { const K = SALEK[k] || SALEK.phone; return Math.round(K.buy * 0.6 * lv(G.s, 'resale', DEPT.resale.over) + K.parts); }
const BUILDS = [   /* 自己網上買零件砌機賣（示範估算） */
  { id: 'office', n: '文書散裝機', parts: 2600, sell: 3500, dev: '寫字樓細機箱（散裝）' },
  { id: 'game', n: '打機散裝機', parts: 7800, sell: 9600, dev: '自砌打機桌面機（散裝）' }
];
const RCP = { phone: 'rcphone', laptop: 'rclap', tablet: 'rctab', pc: 'rcpc' };
const B2BN = ['德仁補習社', '海景會計師行', '聖保羅幼稚園', '大成貿易', '明記物流', '樂齡中心'];
function bizTicket(o) {
  const dd = Math.floor(gr() * 6);
  G.tickets.push(Object.assign({ fault: null, mul: 1, id: G.tid++, cust: pick(SUR) + pick(HON), day: G.day + dd, at: OPEN + 20 + gr() * (CLOSE - OPEN - 80), st: 'due', who: null, left: 0, biz: 1, price: 0 }, o));
  return G.tickets[G.tickets.length - 1];
}
function rnd(x) { return Math.floor(x) + (gr() < x - Math.floor(x) ? 1 : 0); }
function bizTickets(h) {
  if (!h) return;
  const kinds = [['phone', 0.55], ['laptop', 0.25], ['tablet', 0.15], ['pc', 0.05]];
  for (let n = rnd(h.resN || 0); n > 0; n--) { let q = gr(), k = 'phone'; for (const x of kinds) { q -= x[1]; if (q <= 0) { k = x[0]; break; } } bizTicket({ cat: 'resale', sub: RCP[k], jobs: [RCP[k]], svc: '回收：檢查、清數據、翻新', dev: SALEK[k].dev(), mins: RCMIN[k], kind: k }); }
  for (let n = rnd(h.remN || 0); n > 0; n--) bizTicket({ cat: 'remote', sub: 'rmt', jobs: [], svc: '遙距軟件支援（師傅遙距處理，唔使落手做）', dev: pick(['公文包 B14', '蘭亭 Pavi 14', '楓葉 Idea 手提', '桌面機']), mins: 35, price: Math.round(DEPT.remote.price * G.s.pm / 10) * 10, noCust: 1 });
  for (let n = h.b2bN || 0; n > 0; n--) bizTicket({ cat: 'b2b', sub: 'clean', jobs: ['clean'], svc: '合約客定期保養（上門清灰）', dev: pick(['公文包 B14', '蘭亭 Pavi 14']), mins: 60, noCust: 1, cust: pick(B2BN) });
}
/* 工單做完：回收同翻新嘅機擺上貨架 */
function bizDone(t) {
  t.st = 'done'; t.pd = G.day;
  if (t.cat === 'resale' || t.cat === 'sale') {
    const k = t.kind || 'pc', sc = t.hsc;
    if (t.build) { const b = BUILDS.find(x => x.id === t.build); shelfAdd({ kind: 'pc', n: b.n, cost: b.parts, mk: b.sell, eng: 0, q: sc, bld: 1 }); }
    else shelfAdd({ kind: k, n: SALEK[k].n + ' · ' + t.dev, cost: t.cat === 'sale' ? SALEK[k].buy + SALEK[k].parts : rcCost(k), mk: SALEK[k].sell, eng: t.cat === 'resale' ? 1 : 0, q: sc, doa: t.doa });
  }
}
function sstat() { return G.saleStat || (G.saleStat = { lots: 0, builds: 0, spent: 0, got: 0, sold: 0, ret: 0, wkGot: 0, wkSold: 0 }); }
function shelfAdd(o) { (G.shelf = G.shelf || []).push(Object.assign({ id: (G.shelfN = (G.shelfN || 0) + 1), wk: G.s.week, st: 'list' }, o)); }
/* 入二手貨：一批五部，翻新之後先放售 */
function buyLot(k) {
  const K = SALEK[k], cost = Math.round(K.buy * (typeof mktBuy === 'function' ? mktBuy(k) : 1)) * 5; if (cashNow() < cost) return '現金唔夠。';
  oneOff(G.s, -cost, '入二手貨：' + K.n + ' 五部'); const S0 = sstat(); S0.lots++; S0.spent += cost + K.parts * 5;
  for (let i = 0; i < 5; i++) { const t = bizTicket({ cat: 'sale', sub: RCP[k], jobs: [RCP[k]], svc: '翻新二手貨', dev: K.dev(), mins: RCMIN[k], kind: k, noCust: 1, day: G.day + 1, at: OPEN + 10 }); t.doa = gr() < (lvlOf(G.s, 'resale') >= 2 ? 0.05 : 0.1) ? 1 : 0; oneOff(G.s, -K.parts, '翻新零件：' + K.n); }
  glog('財務', '入咗五部' + K.n + '，' + fmt$(cost) + '，聽日到。每部要翻新先放售。', 1); return '入咗五部' + K.n + '，聽日到，會開五張翻新單。';
}
function buyBuild(id) {
  const b = BUILDS.find(x => x.id === id); if (cashNow() < b.parts) return '現金唔夠。';
  oneOff(G.s, -b.parts, '網上買散裝機零件：' + b.n); const S0 = sstat(); S0.builds++; S0.spent += b.parts;
  bizTicket({ cat: 'sale', sub: 'build', jobs: ['build'], svc: '砌' + b.n + '（自己賣）', dev: b.dev, mins: 120, kind: 'pc', build: id, noCust: 1, day: G.day + 2, at: OPEN + 10 });
  glog('財務', '網上買咗一套' + b.n + '零件，' + fmt$(b.parts) + '，兩日後到。', 1); return '零件兩日後到，會開一張砌機單。';
}
/* 貨架每週：有機會賣出；放耐咗市價會跌；賣出後有機會保養退貨 */
function shelfWeek() {
  const L = G.shelf || [], pm = G.salePM || 1, rl = lvlOf(G.s, 'resale'), soc = lvlOf(G.s, 'social');
  let sold = 0, amt = 0; const S0 = sstat();
  L.forEach(it => {
    if (it.st !== 'list') { if (it.st === 'sold' && !it.ret && G.s.week - it.sw <= 4 && gr() < (it.doa ? 0.5 : it.q >= 80 ? 0.03 : 0.07) / 4) { it.ret = 1; if (!it.eng) S0.ret++; if (!it.eng) oneOff(G.s, -Math.round(it.price * 0.3), '二手機保養退貨：' + it.n); G.s.rep = clamp(G.s.rep - 0.2, 5, 98); glog('財務', it.n + ' 賣咗之後有問題，客人拎返嚟，' + (it.eng ? '' : '退咗三成錢，') + '口碑 -0.2。'); } return; }
    const age = G.s.week - it.wk; if (typeof mdApply === 'function') mdApply(it, age); else if (age > 8) it.mk = Math.round(it.mk * 0.97);
    it.price = it.clr || Math.round(it.mk * pm * (rl >= 3 ? 1.03 : 1) * (it.disc || 1) * (typeof mktPrice === 'function' ? mktPrice(it) : 1) / 10) * 10;
    const p = clamp((it.n.indexOf('打機') >= 0 ? 0.12 : 0.2) * Math.pow(1 / (typeof saleRatio === 'function' ? saleRatio(it, pm) : pm), 6) * (typeof mktMul === 'function' ? mktMul(it) * cabMul() : 1) * (rl >= 2 ? 1.2 : 1) * (rl >= 3 ? 1.25 : 1) * (soc >= 1 ? 1.1 : 1) * (0.6 + G.s.rep / 200) * (it.eng ? 1.6 : 1), 0.02, 0.9);
    if (gr() < p) { it.st = 'sold'; it.sw = G.s.week; sold++; if (!it.eng) { oneOff(G.s, it.price, '售出：' + it.n); amt += it.price; S0.sold++; S0.got += it.price; } }
  });
  S0.wkGot = amt; S0.wkSold = L.filter(x => x.st === 'sold' && !x.eng && x.sw === G.s.week).length;
  G.shelf = L.filter(it => !(it.st === 'sold' && G.s.week - it.sw > 12));
  if (sold) glog('財務', '上星期貨架賣出 ' + sold + ' 部' + (amt ? '，收 ' + fmt$(amt) : '') + '。');
}
function saleHTML() {
  const L = G.shelf || [], pm = G.salePM || 1, rl = lvlOf(G.s, 'resale');
  const sg = '<span class="seg">' + [[0.95, '市價 95%'], [1, '市價'], [1.1, '市價 110%']].map(o => '<button data-act="salePM" data-v="' + o[0] + '" aria-pressed="' + (pm === o[0]) + '">' + o[1] + '</button>').join('') + '</span>';
  const ls = L.filter(x => x.st === 'list'), ref = G.tickets.filter(t => (t.cat === 'sale' || t.cat === 'resale') && t.st !== 'done');
  return '<p class="hint">賣二手手機、手提電腦、平板、桌面機，或者自己網上買零件砌機賣。入貨要翻新（落手做或者交畀師傅），翻新完先擺上貨架。數字係示範估算。</p>' +
    '<h4>入二手貨（一批五部）</h4><p class="hint">翻新零件每部：手機 $120、手提電腦 $180、平板 $100、桌面機 $150。一成機會有部係壞機（回收 L2 以上 AI 查序號，減到半成）。</p><div class="mcol">' + Object.keys(SALEK).map(k => { const K = SALEK[k]; return '<button class="pill" data-act="buyLot" data-v="' + k + '">' + K.n + ' × 5 · 入貨 ' + fmt$(K.buy * 5) + ' · 每部賣約 ' + fmt$(K.sell) + '</button>'; }).join('') + '</div>' +
    '<h4>網上買零件砌機賣</h4><div class="mcol">' + BUILDS.map(b => '<button class="pill" data-act="buyBuild" data-v="' + b.id + '">' + b.n + ' · 零件 ' + fmt$(b.parts) + ' · 市價約 ' + fmt$(b.sell) + '</button>').join('') + '</div>' +
    '<div class="prow"><span>放售價</span>' + sg + '</div><p class="hint">賣平啲快好多；貴一成要等耐好多。' + (rl >= 2 ? 'AI 寫放售文同查序號，賣得快啲。' : '') + (rl >= 3 ? 'AI 跟市價調價，幾個平台同步。' : '') + (rl < 2 ? '部署「二手回收同翻新轉售」L2 以上，AI 會幫手寫放售文同調價。' : '') + '放咗八個星期仲未賣，市價每週跌 3%。</p>' +
    '<h4>貨架（' + ls.length + ' 部放售中，' + ref.length + ' 部翻新中）</h4>' +
    (L.length ? '<div class="tw"><table><tr><th>貨品</th><th>入貨</th><th>放售價</th><th>狀態</th></tr>' + L.slice().reverse().map(it => '<tr><td>' + it.n + (it.eng ? ' <span class="chip">客人賣畀你</span>' : '') + '</td><td>' + (it.eng ? '計入回收' : fmt$(it.cost)) + '</td><td>' + fmt$(it.price || Math.round(it.mk * pm)) + '</td><td>' + (it.st === 'list' ? '放售中（' + (G.s.week - it.wk) + ' 週）' : it.ret ? '已售，有退貨' : '已售') + '</td></tr>').join('') + '</table></div>' : '<p class="hint">貨架未有嘢。</p>') +
    '<p class="hint">「客人賣畀你」嘅回收機，收入已經喺每週經營數字（回收崗位）計咗；自己入貨同砌機嘅，賣出先入帳。</p>';
}

/* 落手做程序：回收檢查（四類機）同遙距支援 */
function mainPart(m) { return m.kind === 'android' ? 'back' : m.kind === 'phone' || m.kind === 'tablet' ? 'lid' : m.kind === 'laptop' ? 'cover' : m.kind === 'pc' ? 'panel' : 'bezel'; }
/* v1.6.1 評級題同交機測試按機種分：桌面機冇電池，要睇硬碟健康同散熱 */
const GRADEQ = {
  phone: () => ST.q('花痕幾條、屏冇裂、電池健康 82%，評幾級？', ['B 級：功能正常有花', 'A 級：當全新咁去賣', 'C 級：當零件機咁賣'], '功能正常但有使用痕跡係 B 級。當全新賣係呃人；當零件機就蝕咗。電池健康低過 80% 一般要講明或者換電池。'),
  tablet: () => ST.q('邊框有花、屏冇裂、電池健康 85%，評幾級？', ['B 級：功能正常有花', 'A 級：當全新咁去賣', 'C 級：當零件機咁賣'], '功能正常但有使用痕跡係 B 級。平板電池大，健康低過 80% 要講明或者換。'),
  laptop: () => ST.q('C 面有油光、鍵盤正常、電池循環 420 次，評幾級？', ['B 級：功能正常有花', 'A 級：當全新咁去賣', 'C 級：當零件機咁賣'], '功能正常但有使用痕跡係 B 級。手提電腦電池循環次數高要講明，或者換新電池先賣。'),
  pc: () => ST.q('機箱有花、開機正常、硬碟健康 92%、風扇有塵，評幾級？', ['B 級：清塵後正常用', 'A 級：當全新咁去賣', 'C 級：當零件機咁賣'], '桌面機冇電池，要睇硬碟健康（SMART）、風扇同散熱、各個接口。功能正常有使用痕跡係 B 級，清咗塵先賣。')
};
const RCCHK = { phone: ['開關機', '電池健康', '鏡頭同喇叭', '叉電', '帳戶已登出', '資料已清除'], tablet: ['開關機', '電池健康', '觸控', '叉電', '帳戶已登出', '資料已清除'], laptop: ['開關機', '電池健康', '鍵盤同觸控板', '叉電', '帳戶已登出', '資料已清除'], pc: ['開關機', '硬碟健康', '風扇同散熱', 'USB 同網口', '系統已重裝', '資料已清除'] };
function rcProc(m, kind) {
  const P = mainPart(m), pc = kind === 'pc' || kind === 'laptop';
  return { tools: ['hand', 'ipa'], traps: [], chk: RCCHK[kind], steps: [
    ST.q('有人想賣部機畀你，第一樣要做咩？', ['核對證件叫佢登出帳戶', '即刻開機睇下有乜相片', '先報個價再慢慢傾'], '收二手要核對賣家證件、寫低買賣記錄，叫佢喺你面前登出雲端帳戶（例如「尋找我的裝置」）。唔好睇客人私人資料。'),
    ST.c(P, 'hand', 'flag:rcLook', '檢查外觀：撳部機，睇有冇花、裂、凹位，螺絲有冇被拆過'),
    ST.q('序號查到報失，或者帳戶仲鎖住，點做？', ['唔收，叫佢處理好再嚟', '照收咗再自己諗辦法解', '平價收咗拆零件嚟賣'], '報失機係賊贓，收咗可能犯法兼要充公；鎖住帳戶嘅機開唔到，冇得賣。'),
    ST.bar(P, 'ipa', '用酒精棉清潔機身、接口同按鍵', { fx: 'none', green: [0.5, 0.8], speed: 0.4, under: '仲有污漬，繼續抹', over: { msg: '酒精倒太多，流咗入喇叭孔', pen: 6 } }),
    ST.q(pc ? '清數據要點做先夠？' : '清數據要點做先夠？', pc ? ['覆寫硬碟再重裝系統', '刪晒桌面啲檔案就得', '清空晒回收筒就夠'] : ['登出帳戶再原廠重設', '刪晒相同 App 就得', '格式化相簿就夠'], pc ? '刪除同清回收筒都可以用工具救返。要用覆寫工具清成隻硬碟（SSD 用安全清除），再重裝系統。' : '要先登出帳戶，再原廠重設；淨係刪相，資料仲可以救返，下個買家會見到前主人嘅嘢。'),
    ST.bar(P, 'hand', pc ? '執行硬碟覆寫同重裝系統，等進度條去到綠色範圍' : '執行原廠重設，等進度條去到綠色範圍', { fx: 'none', green: [0.62, 0.9], speed: 0.35, under: '仲未完成，唔好中途斷電', over: { msg: '等太耐冇理，部機自動熄咗要重做', pen: 5 } }),
    GRADEQ[kind](),
    ST.q('同型號近期成交價約 $1,500，收機出幾多？', ['約 $700 留翻新保養', '出 $1,400 搶生意', '出 $300 欺佢唔識'], '要預留翻新零件、30 日保養、賣唔出嘅風險同合理利潤，大約成交價五成左右。壓價壓到明顯過份係套路，客人會投訴。')
  ] };
}
/* v1.6.1 用戶話遙距支援唔使放入落手做：遙距單由師傅自動處理，冇程序 */
PROCS.rcphone = { name: '回收手機：檢查同清數據', std: RCMIN.phone, value: 3000, models: ['ip14', 'ipse', 'and1'], make: m => rcProc(m, 'phone') };
PROCS.rctab = { name: '回收平板：檢查同清數據', std: RCMIN.tablet, value: 3000, models: ['tab10'], make: m => rcProc(m, 'tablet') };
PROCS.rclap = { name: '回收手提電腦：檢查同清數據', std: RCMIN.laptop, value: 5000, models: ['tp14', 'gm15', 'ub13'], make: m => rcProc(m, 'laptop') };
PROCS.rcpc = { name: '回收桌面機：檢查同清數據', std: RCMIN.pc, value: 5000, models: ['atx', 'itx'], flags: { built: 1 }, make: m => rcProc(m, 'pc') };
CHK.biz = ['開關機', '電池健康', '鏡頭同喇叭', '叉電', '帳戶已登出', '資料已清除'];
Object.assign(WAGE, { rcphone: 150, rctab: 150, rclap: 200, rcpc: 200 });

/* =====================================================================
   五、AI 嘅一日：按今日工單排一條時間線，邊樣 AI 做、邊樣人做、邊度出錯
   ===================================================================== */
function aidayDay() { let d = G.day; if (!isOpenDay(d) || G.t < OPEN + 60) { d--; while (d > 0 && !isOpenDay(d)) d--; } return d; }
function aidayHTML() {
  const D = aidayDay(), s = G.s, T = G.tickets.filter(t => t.day === D && !t.biz).sort((a, b) => a.at - b.at), rl = lvlOf(s, 'reply'), il = lvlOf(s, 'intake'), pl = lvlOf(s, 'parts'), dl = lvlOf(s, 'diag');
  if (!T.length) return '<p class="hint">嗰日冇工單。行多一日先睇。</p>';
  const ev = [], who = (a, txt) => ({ a: a, txt: txt });
  const hm = m => hhmm(Math.max(0, Math.min(1439, Math.round(m))));
  T.forEach(t => {
    const q = t.at - 40 - (t.id * 17 % 90);
    ev.push([q, rl >= 2 ? who('a', '客人 WhatsApp 問「' + t.svc + '」幾錢 → AI 即時報價' + (s.review ? '，你掃一眼先發' : '')) : rl === 1 ? who('m', '客人問價 → 自動回覆話「收到」，你 ' + (20 + t.id % 40) + ' 分鐘後先覆') : who('h', '客人問價 → 你得閒先覆，佢等咗 ' + (40 + t.id % 80) + ' 分鐘')]);
    if (t.aiq) ev.push([q + 2, who('x', 'AI 報錯價：報低咗一成半，你要包底')]);
    ev.push([t.at, il >= 2 ? who('m', t.cust + ' 到店，平板影機、AI 填好收機單同同意書，你核對') : who('h', t.cust + ' 到店，你手寫收機單（' + t.dev + '）')]);
    if (t.part || t.wrongPart) ev.push([t.at + 8, pl >= 2 ? who('a', 'AI 查料：' + (t.wrongPart ? '訂錯咗料號，遲多一日' : '有貨，已經預留')) : who('h', '你自己查零件有冇貨' + (t.wrongPart ? '，訂錯料號' : ''))]);
    if (t.cat === 'board' || t.cat === 'bga') ev.push([t.at + 30, dl >= 1 ? who('m', '師傅量讀數，診斷助手建議下一步量邊度') : who('h', '師傅自己量讀數、翻筆記')]);
    ev.push([t.at + 45 + (t.id * 7 % 60), who('h', (t.who === 'owner' ? '你' : (t.who || '師傅')) + ' 落手修：' + t.svc + '（AI 做唔到）')]);
  });
  if (rl >= 2) ev.push([CLOSE + 150, who('a', '收咗工，AI 覆咗 ' + Math.max(1, Math.round((G.wk ? G.wk.inq : 30) * 0.04)) + ' 個夜晚查詢（你瞓緊覺）')]);
  if (lvlOf(s, 'books') >= 2) ev.push([CLOSE + 30, who('a', 'AI 對好今日嘅數同收據，你睇一眼確認')]);
  ev.sort((a, b) => a[0] - b[0]);
  const cnt = { a: 0, m: 0, h: 0, x: 0 }; ev.forEach(e => cnt[e[1].a]++);
  const lab = { a: 'AI 做', m: '人＋AI', h: '人做', x: 'AI 出錯' };
  return '<p class="hint">' + (D === G.day ? '今日' : '第 ' + (Math.floor(D / 7) + 1) + ' 週星期' + WD[D % 7]) + '：' + T.length + ' 張工單。時間係按工單估算嘅示意。</p>' +
    '<div class="aisum">' + ['a', 'm', 'h', 'x'].map(k => '<span class="aid ' + k + '">' + lab[k] + ' ' + cnt[k] + '</span>').join('') + '</div>' +
    '<div class="aiday">' + ev.map(e => '<div class="aidr ' + e[1].a + '"><span class="num">' + hm(e[0]) + '</span><span class="aid ' + e[1].a + '">' + lab[e[1].a] + '</span><p>' + e[1].txt + '</p></div>').join('') + '</div>';
}

/* =====================================================================
   六、示範模式：自動行劇本，關鍵位停低出字幕，方便錄片
   ===================================================================== */
const dep = (id, l) => { G.s.cash += 0; if (lvlOf(G.s, id) < l && !G.s.ai[id].p) { deployAI(G.s, id, l); aiReact(id, l); } };
const SHOWS = {
  street: { n: '街坊舖用一年 AI', sc: 'community', steps: [
    { w: 1, cap: () => '呢間係觀塘一間街坊電腦舖：老闆、一個師傅、一個兼職前台。每日有幾十個 WhatsApp 問價，老闆收工仲要覆。' },
    { w: 2, act: () => dep('reply', 1), cap: () => '第 2 週：先用 WhatsApp Business 自動回覆同常用答案。唔使錢，但仲係人覆。' },
    { w: 4, cap: () => '第 4 週：街口開咗連鎖快修店，平半成。新客開始少咗。' },
    { w: 6, act: () => { dep('reply', 2); dep('intake', 2); }, cap: () => '第 6 週：查詢同收機開單升 L2。AI 24 小時報價、平板影機填單，人手睇過先發。前台慳咗大約一半時間。' },
    { w: 9, cap: () => 'AI 唔係冇代價：頭兩個星期學習期反而慢咗；偶然報錯價要包底。財務 → AI 帳單逐項列晒。' },
    { w: 12, act: () => { dep('social', 2); dep('parts', 2); }, cap: () => '第 12 週：社交媒體同零件庫存 L2。AI 由工單草擬帖文，新客開始返嚟。' },
    { w: 18, act: () => { dep('resale', 2); dep('remote', 1); }, cap: () => '第 18 週：開始做二手回收同遙距支援。新生意要搶師傅時間，要睇人手夠唔夠。' },
    { w: 26, cap: () => '半年：現金 ' + fmt$(Math.round(cashNow())) + '。對面「唔用 AI」嘅對照店：' + fmt$(Math.round(G.sh.cash)) + '。' },
    { w: 30, act: () => { dep('diag', 2); }, cap: () => '第 30 週：診斷助手 L2。AI 建議下一步量邊度，但落手修、判斷、同客講，都係師傅。' },
    { w: 40, cap: () => '前台嘅工時少咗，老闆揀咗培訓佢做師傅，而唔係請走佢。「啲人點」先係 AI 重構最難嘅一步。' },
    { w: 52, cap: () => '一年：現金 ' + fmt$(Math.round(cashNow())) + '，對照店 ' + fmt$(Math.round(G.sh.cash)) + '。AI 慳嘅係覆客、開單、查料；換屏、量電壓、同客人傾，仍然要人。', end: 1 }
  ] },
  old: { n: '老店轉型（揀錯會死）', sc: 'old', steps: [
    { w: 1, cap: () => '開咗二十年嘅老店：七個人、租金貴、單量多但利潤薄。唔變，大概一年內會結業。' },
    { w: 2, act: () => { dep('reply', 2); dep('intake', 2); dep('sched', 2); }, cap: () => '第 2 週：一次過上三個 AI 崗位。建置費一下子使咗好多，頭幾個星期仲要學習期。' },
    { w: 8, cap: () => '員工反應唔一：有人好奇，有人驚被取代。睇吓日誌入面佢哋講咩。' },
    { w: 12, act: () => { dep('books', 2); dep('rma', 2); dep('hours', 2); }, cap: () => '第 12 週：帳目、退貨追蹤、營業時間。慳成本嘅崗位，每樣慳得唔多，但加埋有用。' },
    { w: 20, cap: () => '行政工時大減。老闆要決定：培訓、減鐘、定請走？呢個示範揀咗培訓。' },
    { w: 26, cap: () => '半年：現金 ' + fmt$(Math.round(cashNow())) + '；唔改嘅對照店：' + fmt$(Math.round(G.sh.cash)) + (G.sh.dead ? '（已經結業）' : '') + '。', end: 0 },
    { w: 52, cap: () => '一年：現金 ' + fmt$(Math.round(cashNow())) + '。老店唔係靠 AI 取代人，而係靠 AI 令同一班人做多啲、錯少啲。', end: 1 }
  ] },
  solo: { n: '一人檔：AI 顧問帶路', sc: 'solo', steps: [
    { w: 1, cap: () => '一個人嘅維修檔：老闆又修又覆客又記數。時間係最大嘅樽頸。' },
    { w: 3, act: () => { const a = advise().filter(x => x.net > 0).slice(0, 2); a.forEach(x => dep(x.id, x.lvl)); G.showNote = a.map(x => DEPT[x.id].name + ' L' + x.lvl).join('、'); }, cap: () => '第 3 週：照 AI 顧問建議部署：' + (G.showNote || '暫時冇建議') + '。' },
    { w: 12, act: () => { const a = advise().filter(x => x.net > 0).slice(0, 2); a.forEach(x => dep(x.id, x.lvl)); G.showNote = a.map(x => DEPT[x.id].name + ' L' + x.lvl).join('、'); }, cap: () => '第 12 週：再問顧問：' + (G.showNote || '冇再抵嘅升級') + '。一人檔接企業合約會搶走自己修機嘅時間，顧問唔會亂推。' },
    { w: 26, cap: () => '半年：現金 ' + fmt$(Math.round(cashNow())) + '，對照店 ' + fmt$(Math.round(G.sh.cash)) + '。', end: 1 }
  ] }
};
let SHOWT = 0;
function showStart(k) {
  const S = SHOWS[k]; if (!S) return;
  window.NOPOP = true; startGame(S.sc); modal(''); G.intro = false; G.show = { k: k, i: 0, w0: G.s.week }; G.billPop = false;
  showCap('示範模式：「' + S.n + '」。每三秒行一個星期，關鍵位會停低。撳「停」可以隨時退出。');
  clearInterval(SHOWT); SHOWT = setInterval(showTick, 3000);
}
function showTick() {
  if (!G || !G.show || G.over) return showStop();
  if (G.showHold && Date.now() < G.showHold) return;
  const S = SHOWS[G.show.k];
  advance(7);
  while (G.show.i < S.steps.length && S.steps[G.show.i].w <= G.s.week) {
    const st = S.steps[G.show.i++]; if (st.act) st.act(); showCap(st.cap()); G.showHold = Date.now() + 6500;
    if (st.end) { setTimeout(showStop, 7000); break; }
  }
  renderGameUI();
}
function showCap(t) { const el = document.getElementById('showcap') || Object.assign(document.createElement('div'), { id: 'showcap' }); if (!el.parentNode) document.body.appendChild(el); el.innerHTML = '<p>' + t + '</p><button class="pill" data-act="showStop">停</button>'; el.className = 'on'; }
function showStop() { clearInterval(SHOWT); SHOWT = 0; if (G) G.show = null; window.NOPOP = false; const el = document.getElementById('showcap'); if (el) el.className = ''; }
function showMenuHTML() { return '<h2>示範模式</h2><p>揀一個劇本，遊戲會自動行，關鍵位停低出字幕。錄低畫面就可以剪片。每三秒行一個星期。</p><div class="mcol">' + Object.keys(SHOWS).map(k => '<button class="pill" data-act="showGo" data-v="' + k + '">' + SHOWS[k].n + '</button>').join('') + '</div><div class="mbtns"><button class="pill" data-act="popOk">返回</button></div>'; }

/* 每週鈎：由 p_life.js lifeWeekAfter 叫 */
function bizWeek(newT) { if (G.demo) return; personaWeek(); compWeek(); shelfWeek(); bizTickets(G.wk); }
