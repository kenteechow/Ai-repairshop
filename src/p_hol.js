/* =====================================================================
   v1.9.12 公眾假期同法定假日、節日事件、員工嘅事（p_people.js 之後載入）
   - 假期日子參考政府憲報 2026 年公眾假期（農曆新年沿用 p_real.js 第 6 週嗰套）。
     遊戲日曆簡化：每年 364 日，第 0 日當一月一日，星期幾同真日曆唔一樣。
   - 法定假日（《僱傭條例》，2026 年 15 日）：叫員工返工要喺前後 60 日內補返一日假（唔可以用錢代替），
     遊戲當多咗一日人工（折算）。耶穌受難節同翌日係公眾假期但唔係法定假日。
   - 三個做法（員工 → 排班同營業時間）：照開、員工放假你自己開、全店休息。
   全部效果數字係遊戲設定或者估算。
   ===================================================================== */
const HOLS = [[1, 1, '一月一日', 1], [4, 3, '耶穌受難節', 0], [4, 4, '耶穌受難節翌日', 0], [4, 6, '清明節翌日', 1], [4, 7, '復活節星期一翌日', 1],
  [5, 1, '勞動節', 1], [5, 25, '佛誕翌日', 1], [6, 19, '端午節', 1], [7, 1, '香港特別行政區成立紀念日', 1], [9, 26, '中秋節翌日', 1],
  [10, 1, '國慶日', 1], [10, 19, '重陽節翌日', 1], [12, 25, '聖誕節', 1], [12, 26, '聖誕節後第一個周日', 1]].map(x => ({ doy: Math.round((Date.UTC(2026, x[0] - 1, x[1]) - Date.UTC(2026, 0, 1)) / 864e5), m: x[0], dd: x[1], n: x[2], stat: x[3] }));
/* 第 0 至 6 日唔當假期：openDays() 用 0 至 6 代表星期一至日 */
const CNYN = ['農曆年初一', '農曆年初二', '農曆年初三'];
function holOf(d) { if (d < 7) return null; const c = typeof rlCnyIdx === 'function' ? rlCnyIdx(d) : -1; if (c >= 0) return { n: CNYN[c], stat: 1, cny: 1, m: 2, dd: 17 + c }; const y = d % 364; return HOLS.find(h => h.doy === y) || null; }
function holPol() { return G.holPol || 'open'; }
const isOpenDay0h = isOpenDay;
isOpenDay = function (d) { if (holOf(d) && G && holPol() === 'close') return false; return isOpenDay0h(d); };
/* 員工放假、你自己開：員工當日唔返工 */
const onShift0h = onShift;
onShift = function (id) { if (id !== 'owner' && G && G.s && holOf(G.day) && holPol() === 'staffoff') return false; return onShift0h(id); };
function dayWage(p) { return p.pay ? p.pay / 26 : (p.rate || 60) * Math.max(4, shDaily(p.sh || { s: 11, e: 20 })); }
/* 每日開舖前：假期安排同員工請假 */
const rlAbsRoll0h = rlAbsRoll;
rlAbsRoll = function () {
  const fresh = G.absD !== G.day; rlAbsRoll0h(); if (!fresh || !G.s || G.demo) return;
  /* 婚假、事假（事件批咗嘅） */
  const LV = G.leave || {}; Object.keys(LV).forEach(n => { if (LV[n] < G.day) delete LV[n]; else if (G.s.staff.some(p => p.name === n)) G.abs[n] = '請假'; });
  const H = holOf(G.day); if (!H || !isOpenDay0h(G.day)) { reAssignAbs(); return; }   /* 本身唔開（星期幾唔開、新年休息）就唔使理 */
  const pol = holPol(), L = G.s.staff, work = L.filter(p => worksDay(p.name, G.day) && !G.abs[p.name]);
  if (pol === 'close') { L.forEach(p => { p.mood = clamp(p.mood + 2, 0, 100); }); glog('節日', '今日' + H.n + '，全店休息。' + (H.stat ? '法定假日，員工照收假日工資。' : ''), 0); }
  else if (pol === 'staffoff') { L.forEach(p => { G.abs[p.name] = '公眾假期'; p.mood = clamp(p.mood + 1, 0, 100); }); glog('節日', '今日' + H.n + '，員工放假，你自己一個睇舖。' + (H.stat ? '員工照收假日工資。' : ''), 0); }
  else {
    let cost = 0; work.forEach(p => { p.mood = clamp(p.mood - (H.stat ? 2 : 1), 0, 100); if (H.stat) cost += dayWage(p); });
    if (cost) oneOff(G.s, -Math.round(cost), '法定假日返工：之後要補假（' + H.n + '）');
    glog('節日', '今日' + H.n + '，照開。' + (work.length ? (H.stat ? work.map(p => p.name).join('、') + ' 返工，要喺 60 日內補返一日假（法例唔可以用錢代替），折算人工約 ' + fmt$(Math.round(cost)) + '。' : '唔係法定假日，員工照返工，有啲人唔多開心。') : ''), 0);
  }
  reAssignAbs();
};
function reAssignAbs() { if (!G.abs) return; G.tickets.forEach(t => { if (t.st === 'queue' && G.abs[t.who]) assign(t); }); }
/* 每個星期一：本週有幾日假期，客量點變 */
const startWeek0h = startWeek;
startWeek = function () {
  if (G && G.s && !G.demo) {
    const nw = G.s.week + 1, d0 = (nw - 1) * 7, hs = [];
    for (let d = d0; d < d0 + 7; d++) { const H = holOf(d); if (H && !H.cny && isOpenDay0h(d)) hs.push(H); }
    if (hs.length) {
      const pol = holPol(), f = pol === 'close' ? 1 - hs.length / 6 : 1 + hs.length * (pol === 'staffoff' ? 0.02 : 0.04);
      addEff('demand', f, 1); glog('節日', '今個星期有假期：' + hs.map(h => h.n + (h.stat ? '（法定假日）' : '（公眾假期）')).join('、') + '。' + (pol === 'close' ? '全店休息，少咗生意。' : '放假多人得閒行街，' + (pol === 'staffoff' ? '你一個人開，' : '') + '客會多少少。'), 0);
    }
  }
  return startWeek0h.apply(this, arguments);
};
/* 左上角日期加假期名 */
const dateStr0h = dateStr;
dateStr = function () { const s = dateStr0h(), H = G && holOf(G.day); return H ? s + ' · ' + H.n : s; };
/* 未來嘅假期 */
function holNext(n) { const a = []; for (let d = G.day; d < G.day + 140 && a.length < n; d++) { const H = holOf(d); if (H) a.push([d, H]); } return a; }
function holHTML() {
  const pol = holPol(), b = (v, t) => '<button data-act="holPol" data-v="' + v + '" aria-pressed="' + (pol === v) + '">' + t + '</button>';
  return '<h4>公眾假期</h4><div class="prow"><span>假期當日</span><span class="seg">' + b('open', '照開') + b('staffoff', '員工放假，你自己開') + b('close', '全店休息') + '</span></div>' +
    '<p class="hint">照開：假期人多，客多約 4%；但法定假日返工嘅員工要喺 60 日內補返一日假（法例唔可以用錢代替），遊戲當多咗一日人工，士氣 −2。員工放假：員工照收假日工資、士氣 +1，你一個人頂（排緊嘅單會派返畀你）。全店休息：冇生意，員工士氣 +2。耶穌受難節同翌日係公眾假期，唔係法定假日。日子參考政府公布嘅 2026 年公眾假期；遊戲日曆簡化，星期幾同真日曆唔一樣。客量變化係估算。</p>' +
    '<div class="prow"><span>農曆新年</span><span class="seg">' + [['close3', '休年初一至三'], ['close1', '淨係休年初一'], ['hol', '跟上面做法']].map(x => '<button data-act="cnyPol" data-v="' + x[0] + '" aria-pressed="' + ((G.cnyPol || 'close3') === x[0]) + '">' + x[1] + '</button>').join('') + '</span></div><p class="hint">年初一至三係法定假日。好多街舖休三日；開嘅日子照「假期當日」做法（返工嘅員工要補假）。新年頭幾日客少，年廿幾客多。</p>' +
    '<div class="holl">' + holNext(6).map(x => '<span class="' + (x[1].stat ? 'st' : '') + '"><b>' + x[1].m + '月' + x[1].dd + '日</b>' + x[1].n + '<em>' + (x[0] === G.day ? '今日' : '第 ' + (Math.floor(x[0] / 7) + 1) + ' 週星期' + WD[x[0] % 7]) + (x[1].stat ? ' · 法定' : ' · 公眾') + '</em></span>').join('') + '</div>';
}
ACT.holPol = v => { G.holPol = v; };
ACT.cnyPol = v => { G.cnyPol = v; };
{
  const sh0 = shiftHTML;
  shiftHTML = function () { const h = sh0.apply(this, arguments), i = h.indexOf('<h4>邊個鐘有人睇舖</h4>'); return i >= 0 ? h.slice(0, i) + holHTML() + h.slice(i) : h + holHTML(); };
}

/* =====================================================================
   節日同其他事件（每個最少三個版本）
   ===================================================================== */
function doyNow() { return G.day % 364; }
function nearHol(names, before, after) { const y = doyNow(); return HOLS.some(h => names.indexOf(h.n) >= 0 && y >= h.doy - before && y <= h.doy + after); }
function someStaff(f) { const L = G.s.staff.filter(f || (() => true)); return L.length ? L[Math.floor(gr() * L.length)] : null; }
function moodAll(d) { G.s.staff.forEach(p => { p.mood = clamp(p.mood + d, 0, 100); }); }
const HEV = [
  { id: 'h_rain', w: () => { const m = doyNow() / 30.4; return m >= 4 && m < 9 ? 1.2 : 0.2; }, cond: () => rlGap('h_rain', 6),
    v: ['天文台朝早七點掛黑色暴雨警告，港鐵有站水浸，伙記話返唔到工。', '紅雨轉黑雨，舖頭門口條渠開始倒灌，街上冇乜人。', '黑雨警告生效，有個師傅喺巴士站困咗成個鐘。'],
    c: [['等雨停先返，冇扣人工', () => { addEff('demand', 0.94, 1); moodAll(3); return '大家安全返到嚟，覺得你識做。勞工處指引都話唔應該因為黑雨遲到扣人工。今個星期少咗少少客。'; }],
      ['叫伙記盡快返工，遲到扣錢', () => { moodAll(-6); G.s.staff.forEach(p => relAdd('owner', p.name, -5)); return '有人冒雨返嚟，濕晒好嬲。士氣同關係跌咗。'; }],
      ['停半日，喺門口放沙包', () => { oneOff(G.s, -300, '黑雨：沙包同清潔'); addEff('demand', 0.9, 1); moodAll(2); return '水冇入到舖，部機冇事。少咗半日生意。'; }]] },
  { id: 'h_xmas', w: () => nearHol(['聖誕節'], 21, 0) ? 2.5 : 0, cond: () => rlGap('h_xmas', 40),
    v: ['聖誕前好多人買新手機送禮，舊機拎嚟問清資料同賣畀你。', '公司派聖誕禮物，有客想將收到嘅平板換屏貼同加保護殼。', '聖誕前夕，商場人多到逼爆，好多人順手入嚟換電池。'],
    c: [['推「聖誕套裝」：換電加保護貼同殼', () => { addEff('demand', 1.08, 2); return '套裝賣得唔錯，未來兩個星期客多咗。'; }],
      ['延長營業一個鐘，員工加班', () => { addEff('demand', 1.12, 1); moodAll(-3); oneOff(G.s, -800, '聖誕加班'); return '多咗客，但伙記攰咗。'; }],
      ['照常，唔特別做', () => '冇特別影響。']] },
  { id: 'h_travel', w: () => nearHol(['復活節星期一翌日', '一月一日'], -3, 10) ? 2 : 0, cond: () => rlGap('h_travel', 20),
    v: ['長假完，好多人旅行返嚟：喺沙灘跌咗落水、喺機場跌爛屏。', '放完假，有幾個客話喺日本叫唔到人整，返嚟即刻搵你。', '長假後一個星期，進水同爛屏嘅單明顯多咗。'],
    c: [['即場加開「旅行後急救」優先處理', () => { addEff('demand', 1.1, 1); moodAll(-2); return '急單多咗，生意好咗，大家忙啲。'; }],
      ['照排隊做', () => { addEff('demand', 1.04, 1); return '客多少少，排隊長咗。'; }],
      ['叫客交低部機，約後日取', () => { addEff('demand', 1.06, 1); return '客人肯等，你排得鬆啲。'; }]] },
  { id: 'h_mooncake', w: () => nearHol(['中秋節翌日'], 10, 0) ? 2 : 0, cond: () => rlGap('h_mooncake', 40),
    v: ['中秋前，伙記問今年有冇月餅同早收。', '有熟客送咗一盒月餅嚟多謝你整好佢部機。伙記問中秋可唔可以早一個鐘收工。', '中秋節前一日，街坊都趕住返屋企食飯，伙記問可唔可以早收。'],
    c: [['每人送一盒月餅，中秋早一個鐘收', () => { oneOff(G.s, -120 * Math.max(1, G.s.staff.length), '中秋月餅'); moodAll(5); addEff('demand', 0.98, 1); return '大家好開心，士氣升。'; }],
      ['送月餅，照常收工', () => { oneOff(G.s, -120 * Math.max(1, G.s.staff.length), '中秋月餅'); moodAll(2); return '伙記收到月餅，有少少開心。'; }],
      ['照常，冇嘢', () => { moodAll(-2); return '伙記冇講乜，但有啲失望。'; }]] },
  { id: 'h_cny', w: () => (G.s.week - 1) % 52 === 3 || (G.s.week - 1) % 52 === 4 ? 2 : 0, cond: () => rlGap('h_cny', 40),
    v: ['就快過年，伙記問今年有冇年終獎同開工利是。', '年尾埋數，伙記私下傾開邊間舖派幾多雙糧。', '新年前，業主同供應商都派咗利是，伙記望住你。'],
    c: [['每人派半個月人工做年終獎', () => { const c = G.s.staff.reduce((a, p) => a + (p.pay || p.rate * p.h * 4.33) * 0.5, 0); oneOff(G.s, -Math.round(c), '年終獎'); moodAll(10); G.s.staff.forEach(p => relAdd('owner', p.name, 8)); return '大家好開心，士氣大升，同你關係都好咗。'; }],
      ['開工利是每人 $200', () => { oneOff(G.s, -200 * Math.max(1, G.s.staff.length), '開工利是'); moodAll(3); return '意頭到，大家都開心。'; }],
      ['今年生意麻麻，唔派', () => { moodAll(-6); G.s.staff.forEach(p => relAdd('owner', p.name, -6)); return '冇人出聲，但士氣跌咗，有人開始睇招聘網。'; }]] },
  { id: 'h_flu', w: () => { const y = doyNow(); return y < 70 || (y > 180 && y < 240) ? 1 : 0.2; }, cond: () => rlGap('h_flu', 15),
    v: ['衞生防護中心話進入流感高峰期，有伙記開始咳。', '學校爆流感，有客人帶住小朋友嚟，成舖都係咳聲。', '有個師傅話屋企人全部發燒，佢都有啲頭痛。'],
    c: [['買口罩同消毒，唔舒服即刻休息', () => { oneOff(G.s, -400, '流感：口罩同消毒'); G.flu = { until: G.day + 21, f: 1.5 }; moodAll(2); return '之後三個星期病假多少少，但冇成舖中招。'; }],
      ['照常返工', () => { G.flu = { until: G.day + 21, f: 3 }; return '之後三個星期病假多咗好多。'; }],
      ['有病就留喺屋企，唔使醫生紙都照計病假', () => { G.flu = { until: G.day + 21, f: 2 }; moodAll(4); return '大家覺得你體諒，病咗唔會硬撐返嚟傳染人。'; }]] },
  { id: 'h_wed', w: () => G.s.staff.length ? 0.6 : 0, cond: () => rlGap('h_wed', 16),
    v: ['結婚，想請一個星期假去蜜月。', '要搬屋，想請三日假。', '屋企長輩入院，想請幾日假照顧。'],
    tt: true,
    c: [['批，人手自己調', () => { const p = G.hevP; if (!p) return '冇事。'; const n = G.hevV === 0 ? 6 : 3; G.leave = G.leave || {}; G.leave[p.name] = G.day + n; p.mood = clamp(p.mood + 10, 0, 100); relAdd('owner', p.name, 10); return p.name + ' 好感激，放 ' + n + ' 日。佢嘅單會派畀其他人。'; }],
      ['批，再封 $500 人情', () => { const p = G.hevP; if (!p) return '冇事。'; const n = G.hevV === 0 ? 6 : 3; G.leave = G.leave || {}; G.leave[p.name] = G.day + n; oneOff(G.s, -500, '員工人情'); p.mood = clamp(p.mood + 15, 0, 100); relAdd('owner', p.name, 16); moodAll(1); return p.name + ' 好感動，其他人都覺得你好老闆。'; }],
      ['而家太忙，叫佢遲啲先請', () => { const p = G.hevP; if (!p) return '冇事。'; p.mood = clamp(p.mood - 15, 0, 100); relAdd('owner', p.name, -15); return p.name + ' 好唔開心，同你關係差咗好多。'; }]] },
  { id: 'h_bday', w: () => G.s.staff.length ? 0.6 : 0, cond: () => rlGap('h_bday', 10),
    v: ['今日生日，其他伙記問使唔使夾錢買蛋糕。', '今日生日，佢自己冇講，係前台見到身份證先知。', '今日生日，熟客陳伯仲記得，帶咗盒蛋撻嚟。'], tt: true,
    c: [['舖頭出錢買蛋糕，收工一齊食', () => { const p = G.hevP; oneOff(G.s, -250, '員工生日蛋糕'); moodAll(2); if (p) { p.mood = clamp(p.mood + 6, 0, 100); relAdd('owner', p.name, 5); G.s.staff.forEach(x => { if (x !== p) relAdd(x.name, p.name, 3); }); } return '大家食蛋糕講笑，關係好咗。'; }],
      ['畀佢早一個鐘收工', () => { const p = G.hevP; if (p) { p.mood = clamp(p.mood + 4, 0, 100); relAdd('owner', p.name, 4); } return '佢好開心早走。'; }],
      ['照常，講句生日快樂', () => { const p = G.hevP; if (p) p.mood = clamp(p.mood + 1, 0, 100); return '佢多謝你記得。'; }]] },
  { id: 'h_fair', w: () => 0.6, cond: () => rlGap('h_fair', 12),
    v: ['附近屋邨搞街坊嘉年華，主辦問你要唔要擺攤做免費手機檢查。', '商場週末搞「科技日」，邀請你擺攤教長者用手機。', '區議員辦事處搞「長者數碼日」，問你可唔可以派人教長者清手機空間。'],
    c: [['擺攤，派一個師傅去（$1,500 攤位同物資）', () => { oneOff(G.s, -1500, '街坊活動擺攤'); addEff('demand', 1.07, 3); const p = someStaff(x => x.role !== 'admin'); if (p) p.mood = clamp(p.mood + (hasTr(p, 'warm') ? 6 : hasTr(p, 'loner') ? -4 : 1), 0, 100); return '多咗街坊認識你，未來三個星期新客多咗。' + (p ? p.name + (hasTr(p, 'warm') ? ' 好鍾意同街坊傾偈。' : '') : ''); }],
      ['你自己去', () => { addEff('demand', 1.05, 3); addEff('demand', 0.97, 1); return '你走開咗一日，舖頭慢少少，但之後新客多咗。'; }],
      ['唔參加', () => '冇影響。']] },
  { id: 'h_media', w: () => G.s.week > 12 ? 0.4 : 0, cond: () => rlGap('h_media', 30),
    v: ['電視台做手機維修收費專題，想入你舖影師傅換屏，問收費點計。', '消費者雜誌做格價，問你換電池同換屏幾錢、用咩零件。', '網媒拍「電腦舖點樣呃人」短片，想搵間老實舖做對比。'],
    c: [['接受，講明零件等級同收費', () => { const sc = G.scam ? G.scam.n : 0; if (sc > 2) { G.s.rep = clamp(G.s.rep - 2, 5, 98); return '記者查到你之前有客投訴收費。報道出咗，口碑 −2。'; } G.s.rep = clamp(G.s.rep + 1.2, 5, 98); addEff('demand', 1.06, 3); return '報道話你明碼實價，口碑 +1.2，之後幾個星期多咗新客。'; }],
      ['婉拒', () => '冇影響。'],
      ['只講價錢，唔畀入舖影', () => { G.s.rep = clamp(G.s.rep + 0.3, 5, 98); return '報道有提你間舖嘅價錢。口碑 +0.3。'; }]] },
  { id: 'h_byop', w: () => 0.7, cond: () => rlGap('h_byop', 10),
    v: ['客人喺網上買咗塊屏，拎埋嚟叫你淨係收工錢幫佢換。', '客人自己買咗粒電池，叫你幫佢裝，話「你哋零件貴」。', '客人網購咗條排線，叫你裝，仲問可唔可以保養。'],
    c: [['照裝，收工錢，講明零件唔保養', () => { oneOff(G.s, 250, '客人自攜零件：工錢'); if (gr() < 0.25) { G.s.rep = clamp(G.s.rep - 0.3, 5, 98); return '裝咗，但零件係次貨，兩星期後壞咗，客人怪你。口碑 −0.3。記得留紀錄講明唔包零件。'; } return '收咗工錢，客人滿意。'; }],
      ['唔接，解釋原因', () => { G.s.rep = clamp(G.s.rep - 0.05, 5, 98); return '客人有啲唔開心走咗。'; }],
      ['接，但工錢加三成、要簽免責', () => { oneOff(G.s, 330, '客人自攜零件：工錢（加三成）'); return '客人肯簽，你有保障。'; }]] }
];
HEV.forEach(E => EVENTS.push({ id: E.id, once: 0, cond: () => E.cond() && E.w() > 0, w: E.w,
  t: () => { const i = rlV(E.id, E.v.length); G.hevV = i; if (E.tt) { const k = G.evVar[E.id]; if (!k.p || !G.s.staff.some(p => p.name === k.p)) { const p = someStaff(); k.p = p ? p.name : ''; } G.hevP = G.s.staff.find(p => p.name === k.p) || null; return (G.hevP ? G.hevP.name : '有個伙記') + E.v[i]; } return E.v[i]; },
  c: E.c }));
/* 流感期病假多 */
const pplSick0h = pplSick;
pplSick = function (id) { const f = pplSick0h(id); return G.flu && G.flu.until >= G.day ? f * G.flu.f : f; };
