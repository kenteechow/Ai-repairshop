/* p_ui: HUD、面板、彈窗、主選單、點擊分派。3D 係全畫面，其他嘢浮喺上面。 */
const UIC = {};
function setHTML(id, h) { if (UIC[id] === h) return; UIC[id] = h; const e = document.getElementById(id); if (e) e.innerHTML = h; }
function lvbar(l) { return '<span class="lvbar">' + [1, 2, 3].map(i => '<i class="' + (l >= i ? 'on' : '') + '"></i>').join('') + '</span>'; }
/* v1.7.4 左下角工時：行政唔再獨立一行，攤入前台同老闆（前台先做，做唔晒由你頂）。
   條棒：藍色＝維修單，紫色＝行政；行政按本週營業時間過咗幾多按比例計 */
function weekOpenFrac() { let n = 0, tot = 0; const d0 = G.day - G.day % 7, L = CLOSE - OPEN; for (let d = d0; d < d0 + 7; d++) { if (!isOpenDay(d)) continue; tot += L; if (d < G.day) n += L; else if (d === G.day) n += clamp(G.t - OPEN, 0, L); } return n / Math.max(1, tot); }
function admSplit(h) {
  const fd = G.s.staff.filter(p => p.role === 'admin'), fh = fd.reduce((a, p) => a + p.h, 0), load = h.admLoad || 0, front = Math.min(load, h.admCap || 0), o = {};
  fd.forEach(p => { o[p.name] = fh ? front * p.h / fh : 0; }); o.owner = Math.max(0, load - front); return o;
}
function pbar2(a, b, cap, m) { m = m || 0; const c = Math.max(1, cap), t = (a + b + m) / c, pa = clamp(a / c, 0, 1), pb = clamp(b / c, 0, 1 - pa), pm = clamp(m / c, 0, 1 - pa - pb); return '<span class="pb pb2' + (t >= 0.95 ? ' full' : '') + '"><i style="width:' + (pa * 100).toFixed(1) + '%"></i><i class="adm" style="width:' + (pb * 100).toFixed(1) + '%"></i>' + (pm > 0 ? '<i class="mini" style="width:' + (pm * 100).toFixed(1) + '%"></i>' : '') + '</span>'; }
function rlOff(id) { return typeof offNow === 'function' && isOpenDay(G.day) && G.t >= OPEN && G.t < CLOSE ? offNow(id) : ''; }
function hudHours(h, sc) {
  /* v1.7.6 加第三段：去迷你倉攞貨（琥珀色）；v1.8.9 派畀前台都分開顯示 */
  const A = admSplit(h), f = weekOpenFrac(), mH = (h.miniH || 0) * f, mTo = h.miniTo || '', mId = G.s.miniId;
  const row = (nm, sub, rep, adm, mini, cap, tip) => '<button class="hrow" data-act="panel" data-v="staff" title="' + tip + '"><span>' + nm + (sub ? '<small>' + sub + '</small>' : '') + '</span>' + pbar2(rep, adm, cap, mini) + '<i class="num">' + (rep + adm + mini).toFixed(0) + ' / ' + cap.toFixed(0) + '</i></button>';
  let o = '<div class="glass hudbox hours">';
  { const rep = weekMins('owner') / 60, adm = A.owner * f, mi = mTo === 'owner' ? mH : 0; o += row('你', rlOff('owner') || '老闆', rep, adm, mi, (G.s.ownerH || sc.owner.h), '本週維修 ' + rep.toFixed(0) + ' 小時；行政 ' + adm.toFixed(0) + ' 小時（全週預計 ' + A.owner.toFixed(0) + '，前台做唔晒先由你頂）' + (mi ? '；去迷你倉 ' + mi.toFixed(1) + ' 小時' : '')); }
  /* v1.8.9 派畀前台嘅迷你倉時間由行政入面拆返出嚟，用琥珀色顯示（按前台時數攤，最多到佢嘅行政份額） */
  const fd = G.s.staff.filter(p => p.role === 'admin'), fh = fd.reduce((a, p) => a + p.h, 0);
  G.s.staff.forEach(p => { if (p.role === 'admin') { const all = (A[p.name] || 0) * f, mi = mTo === 'adm' && fh ? Math.min(all, mH * p.h / fh) : 0, adm = all - mi; o += row(p.name, rlOff(p.name) || (p.fix ? '前台兼維修' : '前台'), p.fix ? weekMins(p.name) / 60 : 0, adm, mi, p.h, '本週行政 ' + adm.toFixed(0) + ' 小時' + (mi ? '；去迷你倉 ' + mi.toFixed(1) + ' 小時' : '') + '（全週預計 ' + (A[p.name] || 0).toFixed(0) + (mTo === 'adm' && h.miniH ? '，包括去迷你倉 ' + (h.miniH * p.h / fh).toFixed(1) + ' 小時' : '') + '）'); } else { const rep = weekMins(p.name) / 60, mi = mTo === 'tech' && mId === p.name ? mH : 0; o += row(p.name, rlOff(p.name), rep, 0, mi, p.h, '本週維修 ' + rep.toFixed(0) + ' 小時' + (mi ? '；去迷你倉 ' + mi.toFixed(1) + ' 小時' : '')); } });
  return o + '<div class="hleg"><span><i></i>維修</span><span><i class="adm"></i>行政</span>' + (h.miniH ? '<span><i class="mini"></i>迷你倉</span>' : '') + '<button class="lk" data-act="panel" data-v="ai">本週行政共 ' + (h.admLoad || 0).toFixed(0) + ' 小時 · AI 可以慳</button></div></div>';
}
function pbar(v) { const p = clamp(v, 0, 1.2); return '<span class="pb"><i class="' + (p >= 0.95 ? 'red' : p >= 0.75 ? 'yel' : '') + '" style="width:' + Math.min(100, p * 100) + '%"></i></span>'; }
const STN = { due: '未到', queue: '排隊', wait: '等零件', work: '維修中', ready: '待取', done: '已取', gone: '做唔切走咗' };
let TOASTT = 0;
function toast(t) { const e = document.getElementById('toast'); if (!e) return; e.textContent = t; e.className = 'glass show'; clearTimeout(TOASTT); TOASTT = setTimeout(() => { e.className = 'glass'; }, 3800); }
/* 落手做之前嘅安全聲明：每次都要玩家確認。高風險項目（焊接、BGA、火牛）次次彈；其他項目每次開遊戲第一次做先彈 */
let HANDP = null; const WARNED = {};
function handWarn(pid) {
  const cat = procCat(pid), w = [], solder = ['hotair', 'bga', 'jumper', 'lusbc'].indexOf(pid) >= 0, P = PROCS[pid];
  if (pid === 'bga') w.push('BGA 返修台同熱風槍工作溫度超過 200°C，會燙傷、會引致火警。晶片同主板一次加熱失誤就報廢。');
  if (solder) w.push('熱風槍同烙鐵超過 300°C。助焊劑同焊錫嘅煙要抽走，唔好吸入；含鉛焊錫掂完要洗手。附近唔可以有易燃物。');
  if (pid === 'lapkbx' || pid === 'shC' || pid === 'lapc') w.push('熱熔膠柱款鍵盤要用烙鐵，溫度過二百度，會燙傷同熔穿外殼。');
  if (cat === 'phone' || cat === 'tablet' || ['lbatt', 'ltpad', 'clean', 'lapkb', 'lapshell'].indexOf(pid) >= 0 || /^l/.test(pid)) w.push('鋰電池俾刺穿、屈曲或者過熱會起火甚至爆炸。真機要先斷電，身邊要有防火沙或者防火袋，唔可以用金屬工具撬電池。');
  if (cat === 'phone' || cat === 'tablet' || ['lapscreen', 'shA', 'shB', 'laplid'].indexOf(pid) >= 0) w.push('螢幕同玻璃後蓋會爆裂，碎片好利，要戴護目鏡同手套。熱風筒加熱都會燙傷。');
  if (pid === 'pcpsu') w.push('火牛入面嘅電容拔咗電之後仲有高壓，可以致命。任何情況都唔好拆開火牛外殼。');
  if (cat === 'pc' || cat === 'board') w.push('通電測試有觸電同短路風險。可調電源極性或者電壓設錯，會即刻燒壞主板。');
  if (cat === 'laptop' || cat === 'pc' || cat === 'board') w.push('靜電會打壞晶片而且未必即時發現。真機要戴防靜電手環、喺防靜電墊上面做。');
  if (cat === 'data') w.push('資料救援操作錯誤會令資料永久冇咗。唔可以向原碟寫入任何嘢；硬碟唔可以喺無塵環境以外拆開。客人資料屬私隱，唔可以翻閱或者外洩。');
  if (/刀片|手術刀/.test(JSON.stringify((P && P.tools) || [])) || ['battery', 'screen', 'backglass', 'tscreen', 'tbatt', 'tport', 'jumper', 'lapkbx'].indexOf(pid) >= 0) w.push('刀片同撬片受力會彈開，好易割親手。');
  if (pid === 'rmt') w.push('遙距連線一定要客人喺電腦前面、清楚同意；唔可以複製或者翻閱客人檔案，完咗即刻斷開、刪走權限。');
  else if (cat === 'biz') w.push('收二手機要核對賣家證件、保留買賣記錄；報失或者鎖住帳戶嘅機唔可以收。舊機電池可能已經發脹，機身變形要即刻停手，放入防火袋。');
  w.push('自己拆機一般會令原廠保養失效，整壞咗要自己承擔。');
  return w;
}
function handGo(pid, t, mid, jobs) {
  const always = ['bga', 'hotair', 'jumper', 'lusbc', 'pcpsu'].indexOf(pid) >= 0;
  if (window.NOPOP || (WARNED[pid] && !always)) return benchStart(pid, t, mid, jobs);
  HANDP = [pid, t, mid, jobs];
  modal('<h2>開始之前請確認：' + PROCS[pid].name + '</h2><p class="warn"><b>此為虛擬演示，非真實作業環境。請勿在沒有相關資質的人士陪同下，照住喺真機上面操作。</b></p><p>遊戲入面嘅步驟、溫度、讀數同時間都係簡化同示意。真實做呢個項目有以下風險：</p><ul class="warnl">' + handWarn(pid).map(x => '<li>' + x + '</li>').join('') + '</ul><div class="mbtns"><button class="pill pri" data-act="warnOk">我明白，呢個只係虛擬演示，開始</button><button class="pill" data-act="warnNo">返回</button></div>' + (always ? '<p class="hint">呢個係高風險項目，每次開始都會再確認。</p>' : '<p class="hint">同一個項目，今次開遊戲之後唔會再問。</p>'));
}
function modal(h) { const e = document.getElementById('modal'); e.innerHTML = h ? '<div class="mbox glass">' + h + '</div>' : ''; e.className = h ? 'show' : ''; }

/* ---------- HUD ---------- */
/* ===== 新手引導：用一張加記憶體嘅單，帶玩家行一次接單、落手做、測試、交機 ===== */
const TUT = [
  { t: '歡迎。呢個引導會用一張最簡單嘅單（加記憶體）帶你行一次：接單、落手做、交機前測試、收錢。大約五分鐘。', btn: '開始' },
  { t: '有客人拎咗部手提電腦嚟加記憶體。撳畫面下面嘅「工單」。', ok: () => PANEL && PANEL.id === 'tickets' },
  { t: '搵到「引導客人」嗰張單，撳「落手做」。會先彈安全聲明，睇完撳確認。', ok: () => B && B.on },
  { t: '跟住底部提示逐步做。右下角「點解咁做」講原因；左下角會話你做啱定做錯。唔識就撳「提示」。最後一步係交機前逐項測試。', ok: () => B && B.on && !!B.result },
  { t: '做完會見到分數，同埋呢類工作 AI 幫到乜、做唔到乜。撳「返回店舖」。', ok: () => !(B && B.on) },
  { t: '部機整好，等客人嚟取機先收錢。可以撳左上角 10× 快進，睇住右上角「今日收」。', ok: () => { const t = G.tickets.find(x => x.tut); return !t || t.st === 'done'; } },
  { t: '完成。之後可以試：「工單」入面嘅價目表同練習枱；「AI」面板部署助手；板級維修入面撳「電路圖」同「問 AI」；有客講價或者想用套路嘅時候，會有彈窗畀你揀。', btn: '完成引導' }
];
function tutBegin() { G.tut = { i: 0 }; tutRender(); }
function tutNext() {
  const T = G.tut; if (!T) return;
  if (T.i === 0) { if (G.stock && G.stock.ram) G.stock.ram.q = Math.max(1, G.stock.ram.q); G.tickets.push({ id: G.tid++, cat: 'lapBasic', sub: 'lram', svc: '換／加記憶體', dev: '公文包 B14', cust: '引導客人', day: G.day, at: G.t, mins: 20, price: Math.round(400 * G.s.pm / 10) * 10, st: 'queue', who: 'owner', left: 0, jobs: ['lram'], mul: 1, tut: 1, scam: 'no', ct: '' }); }
  T.i++; if (T.i >= TUT.length) G.tut = null; UIC.panel = null; tutRender(); if (MODE === 'game' && !(B && B.on)) renderGameUI();
}
function tutRender() {
  let e = document.getElementById('tut'); if (!e) { e = document.createElement('div'); e.id = 'tut'; document.body.appendChild(e); }
  const T = G && G.tut; if (!T || MODE !== 'game') { if (e.innerHTML) e.innerHTML = ''; e.className = ''; return; }
  while (TUT[T.i] && TUT[T.i].ok && TUT[T.i].ok()) T.i++;
  const s = TUT[T.i]; if (!s) { G.tut = null; e.innerHTML = ''; e.className = ''; return; }
  const h = '<div class="tutb glass"><div class="th"><b>新手引導 ' + (T.i + 1) + ' / ' + TUT.length + '</b><button class="pill" data-act="tutEnd">跳過</button></div><p>' + s.t + '</p>' + (s.btn ? '<button class="pill pri" data-act="tutGo">' + s.btn + '</button>' : '') + '</div>';
  if (e.dataset.h !== h) { e.dataset.h = h; e.innerHTML = h; } e.className = B && B.on ? 'inb' : '';
}
function renderGameUI() {
  if (typeof fixMigrate === 'function' && MODE === 'game') fixMigrate();
  if (typeof tutRender === 'function') tutRender();
  if (MODE !== 'game' || !G) return;
  const sc = SCEN[G.sc], h = G.wk, s = G.s;
  setHTML('hud-tl', '<div class="glass hudbox"><div class="shop"><b>HOS 維修</b><span>' + sc.name + '</span></div><div class="date">' + dateStr() + '</div><div class="clockrow"><span id="clock" class="num"></span><span class="chip">' + (isOpenDay(G.day) && G.t >= OPEN && G.t < CLOSE ? '營業中' : '已收工') + '</span></div>' + goalChip() +
    '<div class="seg">' + [[0, '暫停'], [1, '1×'], [3, '3×'], [10, '10×'], [30, '30×']].map(o => '<button data-act="speed" data-v="' + o[0] + '" aria-pressed="' + (o[0] === 0 ? G.paused : (!G.paused && G.speed === o[0])) + '">' + o[1] + '</button>').join('') + '<button data-act="jump">跳去下次開舖</button></div></div>');
  const ck = document.getElementById('clock'); if (ck) ck.textContent = hhmm(G.t);
  const wkT = G.tickets.filter(t => t.day >= G.day - G.day % 7), wkDone = wkT.filter(t => t.st === 'ready' || t.st === 'done').length, mp = h.profit * WPM;
  const kpi = (k, v, d) => '<div class="kpi"><span>' + k + '</span><b class="num">' + v + '</b>' + (d ? '<i>' + d + '</i>' : '') + '</div>';
  setHTML('hud-tr', '<div class="glass hudbox kpis">' + kpi('現金', fmt$(cashNow()), '今日收 ' + fmt$(G.today.rev)) + kpi('本週工單', wkT.length + ' 張', '做完 ' + wkDone + ' · 待取 ' + G.tickets.filter(t => t.st === 'ready').length) + kpi('口碑', s.rep.toFixed(0), '體驗 ' + h.exp.toFixed(0)) + kpi('人手', (s.staff.length + 1) + ' 人', '連你') + kpi('每月盈虧預計', '<span class="' + (mp >= 0 ? 'up' : 'down') + '">' + fmtK(mp) + '</span>', '') + '</div>');
  setHTML('hud-bl', hudHours(h, sc));
  setHTML('hud-vis', '<div class="glass visbar" title="自己舖頭樓上點顯示；隔籬大廈擋住鏡頭先會自動透明"><span>樓上</span><span class="seg">' + [['show', '顯示'], ['auto', '自動'], ['fade', '半透明'], ['hide', '收起']].map(o => '<button data-act="upVis" data-v="' + o[0] + '" aria-pressed="' + ((G.upVis || 'hide') === o[0]) + '">' + o[1] + '</button>').join('') + '</span><span>招牌同右牆</span><span class="seg"><button data-act="showFront" data-v="1" aria-pressed="' + !!G.showFront + '">顯示</button><button data-act="showFront" data-v="0" aria-pressed="' + !G.showFront + '">收起</button></span></div>');
  /* 落手做快捷掣：派咗畀你、又有程序嘅單，直接喺畫面撳就開工 */
  const hl = PANEL ? [] : G.tickets.filter(canHand).sort((a, b) => (b.st === 'work' ? 1 : 0) - (a.st === 'work' ? 1 : 0)).slice(0, 3);
  setHTML('hud-hand', hl.length ? '<div class="glass handbar"><span class="hl">等你落手做</span>' + hl.map(t => '<button class="pill pri" data-act="hand" data-v="' + t.id + '"><b>' + t.svc + '</b><small>#' + t.id + ' ' + t.dev + '</small></button>').join('') + '</div>' : '');
  const qn = G.tickets.filter(t => t.st === 'queue' || t.st === 'work').length, cn = G.cands.filter(c => !c.taken).length;
  setHTML('dock', '<div class="glass dockbar">' + [['tickets', '單', '工單', qn || ''], ['ai', '智', 'AI', ''], ['biz', '生', '生意', typeof bzCtx === 'function' && G.wk && bzStreams(bzCtx()).some(x => x.st === 'stuck') ? '有卡住' : ''], ['staff', '人', '員工', cn ? cn + ' 份 CV' : ''], ['money', '數', '財務', ''], ['stock', '倉', '零件倉', stockLow().length ? stockLow().length + ' 款低' : ''], ['tools', '具', '設備', Object.keys(eqOf(s)).filter(k => eqOf(s)[k]).length + ' 件'], ['log', '誌', '日誌', G.unread || '']].map(d => '<button data-act="panel" data-v="' + d[0] + '" aria-pressed="' + (PANEL && PANEL.id === d[0]) + '"><span class="seal">' + d[1] + '</span>' + d[2] + (d[3] !== '' ? '<small>' + d[3] + '</small>' : '') + '</button>').join('') + '<button data-act="settings"><span class="seal">設</span>設定</button></div>');
  renderPanel();
  if (G.over && !UIC.overShown) { UIC.overShown = 1; modal('<h2>現金斷流，要結業</h2><p>現金跌穿 -$50,000，供應商同業主都唔再賒數。你可以返主選單再開過，或者去沙盒試下唔同做法。</p><div class="mbtns"><button class="pill pri" data-act="toTitle">返回主選單</button></div>'); }
}

/* ---------- 面板 ---------- */
const PDEF = {
  tickets: { t: '工單', subs: () => [['now', '排隊同維修中', G.tickets.filter(t => t.st === 'queue' || t.st === 'work').length], ['ready', '待取', G.tickets.filter(t => t.st === 'ready').length], ['week', '本週全部', ''], ['price', '價目表', ''], ['practice', '練習枱', ''], ['regs', '熟客', Object.keys(G.regs || {}).length || '']] },
  ai: { t: 'AI 部署', wide: 1, subs: () => [['all', '總覽', ''], ['day', 'AI 嘅一日', '']].concat(DEPTS.map(d => [d.id, d.seal + ' ' + d.name, G.s.ai[d.id].p ? '部署中' : G.s.ai[d.id].lvl ? 'L' + G.s.ai[d.id].lvl : ''])) },
  staff: { t: '員工', subs: () => [['team', '團隊', G.s.staff.length + 1], ['hire', '請人', G.cands.filter(c => !c.taken).length + ' 份 CV']] },
  money: { t: '財務', subs: () => [['week', '本週', ''], ['month', '每月', G.months.length || ''], ['ai', 'AI 帳單', (G.bills || []).length || ''], ['year', '年結', ''], ['next', '隔籬舖', ''], ['comp', '對手', G.comp && G.comp.on ? '開咗' : ''], ['ops', '營運選擇', '']] },
  tools: { t: '設備同熟練度', subs: () => [['tier', '維修設備', Object.keys(eqOf(G.s)).length + '/' + EQUIP.length], ['bench', '落手做升級', '']] },
  stock: { t: '零件倉', subs: () => [['inv', '存貨', stockLow().length ? stockLow().length + ' 款低' : ''], ['orders', '在途', G.orders.length || ''], ['use', '本週用量', ''], ['sale', '二手同散裝機', (G.shelf || []).filter(x => x.st === 'list').length || '']] },
  log: { t: '日誌', subs: () => [['全部', '全部', '']].concat(['日結', 'AI', '人手', '財務', '倉存', '維修'].map(c => [c, c, ''])) }
};
function openPanel(id, sub) { PANEL = { id: id, sub: sub || PDEF[id].subs()[0][0] }; if (id === 'log') G.unread = 0; UIC.panel = null; renderGameUI(); }
function renderPanel() {
  const e = document.getElementById('panel'); if (!PANEL) { if (UIC.panel !== '') { UIC.panel = ''; e.className = ''; e.innerHTML = ''; } return; }
  const d = PDEF[PANEL.id], subs = d.subs();
  const h = '<div class="phead"><h2>' + d.t + '</h2><button class="pill" data-act="close">關閉</button></div><nav class="psubs">' + subs.map(s => '<button class="pill" data-act="sub" data-v="' + s[0] + '" aria-pressed="' + !!(PANEL.sub === s[0] || (PANEL.id === 'ai' && DEPT[PANEL.sub] && (DEPT[PANEL.sub].kind || 'save') === s[0])) + '">' + s[1] + (s[2] !== '' ? '<small>' + s[2] + '</small>' : '') + '</button>').join('') + '</nav><div class="pbody">' + PBODY[PANEL.id]() + '</div>';
  if (UIC.panel !== h) { const old = e.querySelector('.pbody'), st = old ? old.scrollTop : 0; UIC.panel = h; e.className = 'glass show' + (d.wide ? ' wide' : ''); e.innerHTML = h; const nb = e.querySelector('.pbody'); if (nb) nb.scrollTop = st; }
}
/* 一張單有邊幾段可以落手做：屏嗰邊（換屏、A 殼、B 殼一次過）、機底（D 殼）、其他單項程序 */
function handPlan(t) {
  const jobs = t.jobs && t.jobs.length ? t.jobs : (t.sub ? [t.sub] : []), out = [], lid = jobs.filter(j => j === 'lapscreen' || j === 'shA' || j === 'shB');
  if (lid.length) out.push({ pid: lid.length === 1 ? lid[0] : 'laplid', mid: modelFor('laplid', t.dev) || 'lcd14', jobs: lid });
  /* 板級單：先診斷，再按故障用熱風槍或者 BGA 台修 */
  if (t.fault && FAULTS[t.fault]) { const F = FAULTS[t.fault], e = eqOf(G.s), can = F.fix === 'hotair' ? e.station : F.fix === 'bga' ? e.bga : F.fix === 'jumper' ? e.station && e.scope : 0; out.push({ pid: 'bdiag', mid: F.board, jobs: [t.fault] }); if (F.fix && can) out.push({ pid: F.fix, mid: F.board, jobs: [t.fault] }); return out; }
  /* 機底大工程：換 C 殼或者鍵盤要搬主板，D 殼順便一齊換 */
  const bot = jobs.filter(j => j === 'shC' || j === 'lapkbx' || j === 'lapshell'), big = bot.some(j => j !== 'lapshell'), ktop = bot.length === 1 && bot[0] === 'lapkbx' && kbType(t.dev) === 'top';
  if (ktop) out.push({ pid: 'lapkbt', mid: 'lcd14' });
  else if (big) out.push({ pid: bot.length === 1 ? bot[0] : 'lapc', mid: modelFor('lapc', t.dev), jobs: bot });
  jobs.forEach(j => { if (lid.indexOf(j) >= 0 || (big && bot.indexOf(j) >= 0) || !PROCS[j]) return; const mid = modelFor(j, t.dev); if (mid) out.push(j === 'datarec' && t.fault ? { pid: j, mid: mid, jobs: [t.fault] } : { pid: j, mid: mid }); });
  return out;
}
function handNext(t) { const n = handPlan(t)[t.hdone || 0]; if (n) return n; const x = t.x2; return x && x.st === 'yes' && !x.done ? { pid: x.job, mid: modelFor(x.job, t.dev) } : null; }
function canHand(t) { return t.who === 'owner' && (t.st === 'queue' || t.st === 'work') && !!handNext(t); }
function ticketRow(t) {
  const w = t.who === 'owner' ? '你' : (t.who || '未派');
  return '<div class="trow"><div><b>#' + t.id + ' ' + t.dev + '</b><span>' + t.svc + ' · ' + t.cust + ' · ' + w + (t.jobs && t.jobs.length > 1 ? ' · 要 ' + skusFor(t).length + ' 件零件' + (t.hdone ? ' · 落手做咗 ' + t.hdone + ' 段' : '') : '') + '</span></div><div class="tr"><span class="chip st-' + t.st + '">' + (t.pass ? '聽完要等唔整' : STN[t.st]) + (t.st === 'work' ? ' 剩 ' + Math.ceil(t.left) + ' 分' : '') + '</span><span class="num">' + fmt$(t.price) + '</span>' + (t.reg ? '<span class="chip reg">熟客</span>' : '') + (t.aiq ? '<span class="chip st-wait" title="AI 報錯價，已經包底">AI 報錯價</span>' : '') + (CTYPE[t.ct] ? '<span class="chip">' + CTYPE[t.ct].n + '</span>' : '') + '<button class="pill" data-act="seg" data-v="' + t.id + '">工時</button>' + (t.hag === 1 ? '<button class="pill pri" data-act="hag" data-v="' + t.id + '">客人講價</button>' : '') + ((t.st === 'queue' || t.st === 'work' || t.st === 'wait') && t.scam === undefined ? '<button class="pill" data-act="scam" data-v="' + t.id + '">套路</button>' : t.scam && t.scam !== 'no' ? '<span class="chip st-wait">用咗套路</span>' : '') + (canHand(t) ? '<button class="pill pri" data-act="hand" data-v="' + t.id + '">落手做</button>' : '') + '</div></div>';
}
/* AI 總覽右邊嗰格：慳時間嘅崗位顯示工時，多賺同慳成本嘅顯示每週金額 */
function aiCol(d, a, h) {
  if (d.id === 'diag') return '師傅檢查時間';
  if (d.id === 'social') return a.lvl ? '新客 +' + Math.round(100 * (h.socInq || 0) / Math.max(1, h.inq - (h.socInq || 0))) + '%' : '冇人打理';
  if (d.id === 'coach') return '培訓 ' + DEPT.coach.weeks[a.lvl] + ' 週';
  if (d.kind === 'earn') return a.lvl ? '每週 +' + fmt$(Math.round((h.earn || {})[d.id] || 0)) : '冇做';
  if (d.kind === 'cut') return a.lvl ? '每週慳 ' + fmt$(Math.round((h.cut || {})[d.id] || 0)) : '未做';
  return (h.adm0[d.id] || 0).toFixed(1) + ' → ' + (h.adm[d.id] || 0).toFixed(1) + ' 小時';
}
const PBODY = {
  tickets() {
    const sub = PANEL.sub;
    if (sub === 'practice') { const ks = Object.keys(PROCS), cat = PANEL.pcat || 'phone', pm = G.s.pm, strip = n => n === '砌桌面電腦' ? '砌機' : n.replace(/^(手機|平板|手提電腦)/, '');
      return '<p class="hint">練習枱唔影響口碑同收入，做得好一樣計熟練度。做完按分數加熟練度（60 分 +0.5、80 分 +1、95 分 +2），升級之後你自己做嗰類單快 4% 一級（最多 Lv5 快兩成）；熟練度 3 解鎖一鍵全取同一鍵裝返。工錢係淨人工、唔連零件，已經乘咗你嘅定價倍率（示範估算）。</p>' + chalHTML() + '<div class="seg pcat">' + PCATS.map(c => { const L = ks.filter(k => procCat(k) === c[0]); return '<button data-act="pcat" data-v="' + c[0] + '" aria-pressed="' + (cat === c[0]) + '">' + c[1] + ' ' + L.length + '</button>'; }).join('') + '</div>' + ks.filter(k => procCat(k) === cat).sort((a, b) => PROCS[a].std - PROCS[b].std).map(k => { const p = PROCS[k], w = Math.round(procWage(k) * pm / 10) * 10; return '<div class="prac"><div><b>' + strip(p.name) + '</b><span>行內標準約 ' + p.std + ' 分鐘 · 工錢約 ' + fmt$(w) + (k === 'lapkbx' ? '（熱熔柱款約 ' + fmt$(Math.round(LAPP.lapkbr[0] * pm / 10) * 10) + '）' : '') + ' · 折合每小時約 ' + fmt$(Math.round(w / p.std * 60 / 10) * 10) + ' · ' + (typeof profTag === 'function' ? profTag(k) : '熟練度 ' + Math.min(3, G.xp[k] || 0) + '/3') + (G.best && G.best[k] ? ' · 最佳 ' + G.best[k].sc + ' 分、' + G.best[k].mins + ' 分鐘 ' + '★'.repeat(G.best[k].st) + '☆'.repeat(3 - G.best[k].st) : '') + '</span></div><div class="pm">' + p.models.map(m => '<button class="pill" data-act="practice" data-v="' + k + ':' + m + '">' + MODELS[m].name + '</button>').join('') + '</div></div>'; }).join(''); }
    if (sub === 'regs') return regsHTML();
    if (sub === 'price') { const pm = G.s.pm / catMul('lapBasic'), dk = G.s.pm / catMul('data'), row = (n, a, b) => '<tr><td>' + n + '</td><td>' + fmt$(Math.round(a * pm / 10) * 10) + '</td><td>' + (b ? fmt$(Math.round(b * pm / 10) * 10) : '—') + '</td><td><b>' + fmt$(Math.round((a + b) * pm / 10) * 10) + '</b></td></tr>', base = SVC.find(c => c.id === 'data').price;
      return '<p class="hint">每個項目收費唔同：工錢睇拆幾深、幾易整壞，零件按機款另計。以下係示範估算（未經市場核實），已經乘咗你而家嘅定價倍率 ' + G.s.pm.toFixed(2) + '，並且校到同經營引擎嘅類別平均價一致，所以工單總額同每星期入帳對得上。換鍵盤按機款分三種做法，價錢差好遠。</p><h4>手提電腦</h4><table class="ptab"><tr><th>項目</th><th>工錢</th><th>零件約</th><th>合共約</th></tr>' + SUBS.lapBasic.filter(o => LAPP[o[0]]).map(o => row(o[0] === 'lapkbx' ? '換鍵盤（底板螺絲，要拆晒機底）' : o[1], LAPP[o[0]][0], LAPP[o[0]][1])).join('') + row('換鍵盤（C 面拆）', LAPP.lapkbt[0], LAPP.lapkbt[1]) + row('換鍵盤（熱熔柱，要剷要熨）', LAPP.lapkbr[0], LAPP.lapkbr[1]) + '</table><h4>資料救援</h4><table class="ptab"><tr><th>項目</th><th colspan="3">約</th></tr>' + SUBS.data.map(o => '<tr><td>' + o[1] + '</td><td colspan="3"><b>' + fmt$(Math.round(base * o[3] * dk / 10) * 10) + '</b></td></tr>').join('') + '</table><h4>手機、平板、桌面電腦、板級維修（淨工錢，零件另計）</h4><table class="ptab"><tr><th>項目</th><th colspan="3">工錢約</th></tr>' + Object.keys(PROCS).filter(k => ['phone', 'tablet', 'pc', 'board'].indexOf(procCat(k)) >= 0).map(k => '<tr><td>' + PROCS[k].name + '</td><td colspan="3"><b>' + fmt$(Math.round(procWage(k) * pm / 10) * 10) + '</b></td></tr>').join('') + '</table>'; }
    const d0 = G.day - G.day % 7; let l = G.tickets.filter(t => sub === 'now' ? (t.st === 'queue' || t.st === 'work' || t.st === 'wait') : sub === 'ready' ? t.st === 'ready' : t.day >= d0);
    if (sub === 'now') l.sort((a, b) => (canHand(b) ? 1 : 0) - (canHand(a) ? 1 : 0));
    const hint = sub === 'now' ? '<p class="hint">派咗畀你、又有程序嘅單可以落手做（畫面下面都有掣，唔使入嚟呢度）：手機換電池、換 mon、換後蓋、換後鏡頭、換聽筒、進水清洗，平板換 mon，手提電腦清灰、鍵盤排線、顯示屏、A／B／D 殼（多項維修會一段段做），板級診斷再用熱風槍或者 BGA 台修，資料救援，同埋砌機。落手做期間時間會停。</p>' : sub === 'ready' ? '<p class="hint">客人嚟取機先收到錢。</p>' : '<p class="hint">本週共 ' + l.length + ' 張單，由引擎嘅週結果拆出嚟。</p>';
    return hint + (l.length ? l.slice(0, 60).map(ticketRow).join('') : '<p class="empty">暫時冇單。</p>');
  },
  ai() {
    const s = G.s, h = G.wk;
    if (PANEL.sub === 'day') return aidayHTML();
    if (PANEL.sub === 'all') {
      let fee = 0; DEPTS.forEach(d => { if (s.ai[d.id].lvl) fee += d.levels[s.ai[d.id].lvl - 1].fee; });
      return adviseHTML() + '<div class="prow"><span>AI 輸出有人審核</span><span class="seg"><button data-act="review" data-v="1" aria-pressed="' + s.review + '">有</button><button data-act="review" data-v="0" aria-pressed="' + !s.review + '">冇</button></span><span class="hint">月費合共約 ' + fmt$(fee) + ' · 上週出錯 ' + h.errs + ' 次</span></div><div class="ailist">' +
        DEPTS.map((d, di) => { const a = s.ai[d.id], isD = d.id === 'diag', k0 = d.kind || 'save', hd = di === 0 || (DEPTS[di - 1].kind || 'save') !== k0 ? '<h4 class="aigrp">' + { save: '慳時間：日常工序', earn: '多賺錢：新客同新生意', cut: '慳成本' }[k0] + '</h4>' : ''; return hd + '<button class="airow" data-act="sub" data-v="' + d.id + '"><span class="seal">' + d.seal + '</span><span class="nm"><b>' + d.name + '</b><i>' + d.who + '</i></span>' + lvbar(a.lvl) + '<span class="num hrs">' + aiCol(d, a, h) + '</span><span class="chip">' + (a.p ? '第 ' + a.p.ready + ' 週上線' : a.lvl < 3 ? '升 L' + (a.lvl + 1) : '已到頂') + '</span><span class="fx">' + d.effect[a.lvl] + (a.lvl < 3 ? ' → ' + d.effect[a.lvl + 1] : '') + '</span></button>'; }).join('') + '</div><p class="hint">工時係本週估算。新一級上線後磨合四週，效率由一半慢慢升到足額。AI 做唔到：拆機、量度、落風槍、同客人當面解釋。</p>';
    }
    const d = DEPT[PANEL.sub], a = s.ai[d.id], cur = a.p ? a.p.lvl : a.lvl, cash = cashNow();
    return '<p>' + d.desc + ' 工作量：' + d.load + '。' + (a.p ? '<span class="chip">L' + a.p.lvl + ' 部署中，第 ' + a.p.ready + ' 週上線</span>' : '') + '</p><div class="lvcols">' + d.levels.map((l, i) => {
      const lv = i + 1, cost = lv > cur ? buildCost(d.id, cur, lv) : 0, can = lv > cur && cash >= cost;
      return '<div class="lvc' + (a.lvl === lv ? ' now' : '') + '"><h4>L' + lv + ' · ' + l.title + '</h4><dl><dt>流程</dt><dd>' + l.flow + '</dd><dt>工具</dt><dd>' + l.tools.join('、') + '</dd><dt>人把關</dt><dd>' + l.guard + '</dd><dt>對客人</dt><dd>' + d.effect[lv] + '</dd><dt>月費</dt><dd class="num">' + (l.fee ? '約 ' + fmt$(l.fee) : '冇') + '</dd></dl><ol>' + l.steps.map(x => '<li>' + x + '</li>').join('') + '</ol>' +
        (lv <= cur ? '<span class="chip">' + (a.lvl >= lv ? '已上線' : '部署中') + '</span>' : '<button class="pill pri" data-act="deploy" data-v="' + d.id + ':' + lv + '"' + (can ? '' : ' disabled') + '>部署 · ' + fmt$(cost) + '</button>' + (can ? '' : '<span class="hint">現金唔夠</span>')) + '</div>';
    }).join('') + '</div><p class="hint">建置費、月費同部署週數係示範估算。</p>';
  },
  staff() {
    const sc = SCEN[G.sc];
    if (PANEL.sub === 'hire') return '<p class="hint">請咗之後下星期一返工，招聘開支 $2,000。每星期一換一批 CV。</p>' + G.cands.map((c, i) => '<div class="trow"><div><b>' + c.name + ' · ' + (c.role === 'tech' ? (c.board ? '板級師傅' : '維修師傅') : '前台') + '</b>' + personaChip(c) + '<span>' + c.cv + '</span></div><div class="tr"><span class="num">' + (c.pay ? fmt$(c.pay) + '／月' : '$' + c.rate + '／小時') + '</span>' + (c.taken ? '<span class="chip">已請</span>' : '<button class="pill pri" data-act="hire" data-v="' + i + '">請</button>') + '</div></div>').join('') + (G.pending.length ? '<p class="hint">下星期返工：' + G.pending.map(p => p.name).join('、') + '</p>' : '');
    let o = '<div class="trow"><div><b>你（老闆）</b><span>每週 ' + (G.s.ownerH || sc.owner.h) + ' 小時 · 底薪 ' + fmt$(OWNER_PAY) + '／月 · 行政做唔晒由你頂</span></div><div class="tr">' + pbar(weekMins('owner') / 60 / Math.max(1, sc.owner.h * sc.owner.repair)) + '</div></div>';
    G.s.staff.forEach(p => { const m = p.pay || Math.round(p.h * p.rate * WPM); o += '<div class="trow"><div><b>' + p.name + ' · ' + (p.role === 'tech' ? (p.board ? '板級師傅' : '維修師傅') : p.role === 'onsite' ? '上門' : p.fix ? '前台兼簡單維修' : '前台') + '</b>' + personaChip(p) + '<span>每週 ' + p.h + ' 小時 · ' + fmt$(m) + '／月 · 強積金 ' + fmt$(mpfEmployer(m)) + '</span></div><div class="tr">' + (p.role === 'admin' && !p.fix ? '' : pbar(weekMins(p.name) / 60 / p.h)) + '<button class="pill" data-act="talk" data-v="' + p.name + '">傾偈</button>' + (p.train > 0 ? '<span class="chip st-work">培訓中，剩 ' + p.train + ' 週</span>' : (p.role !== 'tech' || !p.board ? '<button class="pill" data-act="retrain" data-v="' + p.name + '" title="' + (p.role === 'tech' ? '$12,000，六個星期' : p.role === 'admin' && !p.fix ? '$8,000：留喺前台，有空做換電、換 mon、清灰、重灌；唔使師傅工位' : '$8,000：轉全職師傅，要有空師傅工位') + '">' + (p.role === 'tech' ? '培訓做板級' : p.role === 'admin' && !p.fix ? '培訓兼做簡單維修' : '培訓做全職師傅') + '</button>' : '') + (p.h > 20 ? '<button class="pill" data-act="cutHrs" data-v="' + p.name + '">減鐘</button>' : '')) + '<button class="pill" data-act="askDismiss" data-v="' + p.name + '">請走</button></div></div>'; });
    const mo = G.morale === undefined ? 70 : G.morale, h = G.wk, sv = h ? h.admLoad0 - h.admLoad : 0;
    return o + (G.s.staff.length ? '<div class="prow"><span>士氣</span>' + pbar(mo / 100) + '<span class="num">' + Math.round(mo) + '</span><span class="hint">' + (mo < 40 ? '好低：有人可能辭職，口碑都會跌' : mo < 55 ? '偏低：口碑慢慢跌' : '正常') + '</span></div>' : '') + (sv > 2 ? '<p class="hint">AI 而家每星期幫你慳大約 ' + sv.toFixed(0) + ' 個行政鐘，約等於 ' + (sv / 24).toFixed(1) + ' 個兼職前台。慳出嚟嘅人手有三條路：<b>轉型培訓</b>（做 AI 做唔到嘅維修，貴但留住人同口碑）、<b>減鐘</b>（即時慳少少，士氣跌）、<b>請走</b>（慳最多，要畀代通知金，士氣同口碑跌；承諾過唔裁人就跌更多）。</p>' : '') + '<p class="hint">請走要畀一個月代通知金。培訓六個星期，期間一半時間做嘢。每週要有一日休息，7 日營業只可以由你自己頂。</p>';
  },
  money() {
    const h = G.wk, s = G.s, sub = PANEL.sub;
    const CN = { cogs: '零件', ret: '保養返修', wage: '員工人工', mpf: '強積金', owner: '老闆底薪', rent: '租金', util: '水電上網', ai: 'AI 月費', aiErr: 'AI 出錯損失', ins: '保險', mk: '宣傳', card: '收款手續費', misc: '雜項', rma: '壞件退貨（退返嘅錢）', oneoff: '一次性開支' };
    if (sub === 'ai') { const L = G.bills || []; if (!L.length) return '<p class="hint">未部署 AI，或者未夠一個星期。部署之後每個星期一會出一張 AI 帳單，計 AI 慳咗幾多工時、使咗幾多錢。</p>'; const b = L[L.length - 1], tot = L.reduce((a, x) => a + x.net, 0); return '<div class="prow"><span>每星期一自動彈帳單</span>' + '<span class="seg"><button data-act="billPop" data-v="true" aria-pressed="' + (G.billPop !== false) + '">彈</button><button data-act="billPop" data-v="false" aria-pressed="' + (G.billPop === false) + '">唔彈</button></span>' + '</div><h4>最新：第 ' + b.w + ' 週</h4>' + billHTML(b, 1) + '<h4>每週淨效益</h4><div class="tw"><table><tr><th>週</th><th>慳咗</th><th>使咗</th><th>淨效益</th></tr>' + L.slice(-12).reverse().map(x => '<tr><td>第 ' + x.w + ' 週' + (x.learn.length ? '（學習期）' : '') + '</td><td>' + fmt$(Math.round(x.gain)) + '</td><td>' + fmt$(Math.round(x.cost)) + '</td><td class="' + (x.net >= 0 ? 'pos' : 'neg') + '">' + fmt$(Math.round(x.net)) + '</td></tr>').join('') + '</table></div><p class="hint">累計淨效益 ' + fmt$(Math.round(tot)) + '（' + L.length + ' 個星期）。</p>'; }
    if (sub === 'year') return yearHTML(yearData(), '年結（最近 52 週，到而家）');
    if (sub === 'comp') return compHTML();
    if (sub === 'week') return '<table><tr><th>本週預計</th><th>金額</th></tr><tr><td>收入</td><td>' + fmt$(h.rev) + '</td></tr>' + Object.keys(h.cost).map(k => '<tr><td>' + CN[k] + '</td><td>-' + fmt$(h.cost[k]).replace('-', '') + '</td></tr>').join('') + '<tr class="me"><td>本週盈虧</td><td>' + fmt$(h.profit) + '</td></tr></table><p class="hint">現金只喺每日收工時更新。未入帳嘅一次性收支：' + fmt$(s.oneoff) + '。</p>';
    if (sub === 'month') { const ms = G.months.concat(G.macc ? [G.macc] : []); return '<div class="tw"><table><tr><th>月份</th><th>收入</th><th>開支</th><th>盈虧</th><th>單數</th></tr>' + ms.map((m, i) => '<tr><td>第 ' + (m.m + 1) + ' 個月' + (i === ms.length - 1 ? '（未完）' : '') + '</td><td>' + fmt$(m.rev) + '</td><td>' + fmt$(m.cost) + '</td><td>' + fmt$(m.net) + '</td><td>' + m.jobs.toFixed(0) + '</td></tr>').join('') + '</table></div><p class="hint">盈虧已計一次性開支（建置費、工具、代通知金、稅）。</p>'; }
    if (sub === 'next') { const o = G.shwk, t = G.sh; const row = (k, a, b) => '<tr><td>' + k + '</td><td>' + a + '</td><td>' + b + '</td></tr>'; return '<p class="hint">隔籬舖同你一樣嘅舖位同客源，唔用 AI，做唔切就請人。人工、強積金、老闆底薪同一口徑計。</p><table><tr><th></th><th>你</th><th>隔籬舖</th></tr>' + row('現金', fmt$(s.cash), t.dead ? '第 ' + t.dead + ' 週結業' : fmt$(t.cash)) + row('本週收入', fmt$(h.rev), fmt$(o.rev)) + row('本週開支', fmt$(h.costSum), fmt$(o.costSum)) + row('本週完成單', h.done.toFixed(0), o.done.toFixed(0)) + row('每週行政工時', h.admLoad.toFixed(0), o.admLoad.toFixed(0)) + row('人手（唔計老闆）', s.staff.length, t.staff.length) + row('口碑', s.rep.toFixed(0), t.rep.toFixed(0)) + row('客人體驗分', h.exp.toFixed(0), o.exp.toFixed(0)) + row('回覆等候', h.wait.toFixed(1) + ' 小時', o.wait.toFixed(1) + ' 小時') + '</table>'; }
    const sg = (act, val, opts) => '<span class="seg">' + opts.map(o => '<button data-act="' + act + '" data-v="' + o[0] + '" aria-pressed="' + (String(val) === String(o[0])) + '">' + o[1] + '</button>').join('') + '</span>';
    return '<div class="prow"><span>收費水平</span>' + sg('pm', Math.round(s.pm * 100), [[90, '90%'], [100, '100%'], [110, '110%'], [120, '120%']]) + '</div><p class="hint">加價每單賺多啲，但報價後走嘅客會多。</p>' +
      '<div class="prow"><span>零件等級</span>' + sg('grade', s.grade, [['C', '拆機件'], ['B', '副廠'], ['A', '原裝品質']]) + '</div><p class="hint">原裝品質最貴、返修最少。副廠平啲，保養期返修多一倍有多。拆機件最平，返修再多一截。唔係原裝就要同客人講明；講成原裝收原裝價，就係「副廠當原裝」嗰個套路。</p>' +
      '<div class="prow"><span>整唔好</span>' + sg('nffee', s.nffee, [[false, '收檢查費 $' + CHECK_FEE], [true, '唔收錢']]) + '</div><p class="hint">唔收錢查詢多啲，但板級單整唔好就白做。</p>' +
      '<div class="prow"><span>營業日</span>' + (typeof openDaysHTML === 'function' ? openDaysHTML() : sg('days', G.days, [[6, '6 日，星期日休息'], [7, '7 日']])) + '</div><div class="prow"><span>收工後</span>' + sg('skip', G.skip, [[true, '快轉到開舖'], [false, '照常行']]) + '</div><p class="hint">以上改動下星期一生效。落手做期間時間會停，唔受快進影響。</p>';
  },
  tools() {
    const s = G.s, cash = cashNow();
    if (PANEL.sub === 'bench') return [['edrv', '電動螺絲批', 600, '撳住螺絲就自動扭，鎖緊時自動停喺啱嘅力度。'], ['mat', '分格磁墊', 200, '拆落嚟嘅螺絲自動記位，裝返時唔使自己記長短。']].map(u => '<div class="trow"><div><b>' + u[1] + '</b><span>' + u[3] + '</span></div><div class="tr">' + (G.own[u[0]] ? '<span class="chip">已有</span>' : '<button class="pill pri" data-act="buyUp" data-v="' + u[0] + ':' + u[2] + '"' + (cash >= u[2] ? '' : ' disabled') + '>買 · ' + fmt$(u[2]) + '</button>') + '</div></div>').join('') + '<h3>熟練度</h3>' + Object.keys(PROCS).map(k => '<div class="trow"><div><b>' + PROCS[k].name + '</b><span>80 分以上做滿三次解鎖一鍵全取</span></div><div class="tr">' + (benchUnlocked(k) ? '<span class="chip">已解鎖一鍵</span>' : '<span class="num">' + (G.xp[k] || 0) + ' / 3</span>') + '</div></div>').join('');
    const e = eqOf(s), users = id => SVC.filter(c => (c.need || []).indexOf(id) >= 0).map(c => c.name).join('、');
    return '<p class="hint">設備逐件買，買咗邊件就接到邊類單。價錢係示範估算。板級設備（熱風槍焊台、顯微鏡、BGA 台）頭八週未熟手，會慢啲、失敗多啲。</p>' +
      EQUIP.map(q => '<div class="trow"><div><b>' + q.name + '</b><span>' + q.desc + (users(q.id) ? ' 用得著嘅單：' + users(q.id) + '。' : '') + '</span></div><div class="tr">' + (e[q.id] ? '<span class="chip">已有</span>' : '<button class="pill pri" data-act="buyEq" data-v="' + q.id + '"' + (cash >= q.cost ? '' : ' disabled') + '>買 · ' + fmt$(q.cost) + '</button>') + '</div></div>').join('') +
      '<h3>而家接到邊類單</h3>' + SVC.map(c => { const ms = eqMissing(s, c); return '<div class="trow"><div><b>' + c.name + '</b><span>' + (ms.length ? '仲爭：' + ms.map(k => EQ[k].name).join('、') : '設備齊' + (c.hard ? '（仲要有板級師傅）' : c.onsite ? '（仲要有人可以出外）' : '')) + '</span></div><div class="tr"><span class="chip' + (ms.length ? ' st-wait' : '') + '">' + (ms.length ? '接唔到' : '接得') + '</span></div></div>'; }).join('');
  },
  stock() {
    const sub = PANEL.sub, lv = G.s.ai.parts.lvl, cash = cashNow();
    if (sub === 'sale') return saleHTML();
    if (sub === 'orders') return G.orders.length ? '<p class="hint">供應商喺深水埗，落單之後下個營業日開舖後送到。</p>' + G.orders.map(o => '<div class="trow"><div><b>' + SKU[o.id].name + ' ×' + o.qty + '</b><span>' + (o.tid ? '幫 #' + o.tid + ' 號單訂（張單等緊零件）' : '補貨入倉，已畀錢') + '</span></div><div class="tr"><span class="chip">' + (o.day - G.day <= 1 ? '聽日' : '星期' + WD[o.day % 7]) + '到</span></div></div>').join('') : '<p class="empty">冇在途嘅貨。</p>';
    if (sub === 'use') { const w = G.tickets.filter(t => t.st === 'wait'); return '<table><tr><th>零件</th><th>本週用咗</th><th>存量</th></tr>' + SKUS.filter(k => !k.lap || G.stock[k.id].used || G.stock[k.id].q).map(k => '<tr><td>' + k.name + '</td><td>' + G.stock[k.id].used + '</td><td>' + G.stock[k.id].q + '</td></tr>').join('') + '</table><h3>等緊零件嘅單（' + w.length + '）</h3>' + (w.length ? w.map(ticketRow).join('') : '<p class="empty">冇單等零件。</p>') + '<p class="hint">本週到目前為止：' + G.wkNeed + ' 張單要用零件，' + G.wkHad + ' 張有現貨。</p>'; }
    const rc = restockCost(), wait = G.tickets.filter(t => t.st === 'wait').length;
    let o = '<div class="skpis"><div><span>存貨總值</span><b class="num">' + fmt$(stockValue()) + '</b></div><div><span>等緊零件嘅單</span><b class="num">' + wait + '</b></div><div><span>上週有現貨</span><b class="num">' + (G.lastCover === null || G.lastCover === undefined ? '未有數' : Math.round(G.lastCover * 100) + '%') + '</b></div></div>';
    o += partsAIBox();
    o += '<div class="prow"><button class="pill pri" data-act="restock"' + (rc > 0 && cash >= rc ? '' : ' disabled') + '>全部補到安全量 · ' + fmt$(rc) + '</button>' + (rc > cash ? '<span class="hint">現金唔夠</span>' : rc === 0 ? '<span class="hint">已經夠貨</span>' : '') + '</div>';
    SKUS.filter(k => !k.lap).forEach(k => { const s = G.stock[k.id], par = skuPar(k.id), oo = onOrder(k.id), c = skuCost(k.id), low = s.q + oo < par * 0.5; o += '<div class="trow"><div><b>' + k.name + (low ? ' <span class="chip bad">低</span>' : '') + '</b><span>安全量 ' + par + ' · 單價 ' + fmt$(c) + (oo ? ' · 在途 ' + oo : '') + '</span></div><div class="tr"><span class="sq"><span class="pb"><i class="' + (low ? 'red' : '') + '" style="width:' + Math.min(100, s.q / par * 100) + '%"></i></span><b class="num">' + s.q + '</b></span><button class="pill" data-act="buy" data-v="' + k.id + ':1"' + (cash >= c ? '' : ' disabled') + '>入 1</button><button class="pill" data-act="buy" data-v="' + k.id + ':5"' + (cash >= c * 5 ? '' : ' disabled') + '>入 5</button></div></div>'; });
    o += '<h3>手提電腦專用零件（按機款）</h3><p class="hint">顯示屏、鍵盤、ABCD 四塊殼每款機都唔同，只有部分通用（睇名）。' + (lv >= 3 && G.autoStock !== false ? 'AI 按近四週需求自動備常用款（每週平均 × 1.5，最多 4 件；四週少過 2 件唔備，費事變滯銷貨）；其餘接到單先訂。' : lv >= 2 && G.autoStock !== false ? '預約單 AI 會預先訂；行入嚟嘅客接到單先訂，下個營業日到。' : '平時唔備貨，接到單先訂，下個營業日到；想快可以自己入定。') + '</p>';
    SKUS.filter(k => k.lap).forEach(k => { const s = G.stock[k.id], oo = onOrder(k.id), c = skuCost(k.id), need = G.tickets.filter(t => t.st !== 'done' && t.st !== 'ready' && !t.part && t.cat === 'lapBasic' && skusFor(t).indexOf(k.id) >= 0 && !(t.got || {})[k.id]).length; const d4 = lapDem4(k.id), ap = lapPar(k.id), pre = G.orders.filter(x => x.id === k.id && x.pre).length, waitN = G.tickets.filter(t => t.st === 'wait' && skusFor(t).indexOf(k.id) >= 0 && !(t.got || {})[k.id]).length; if (!s.q && !oo && !need && !d4 && !pre) return; o += '<div class="trow"><div><b>' + k.name + (waitN ? ' <span class="chip bad">有單等緊 ' + waitN + ' 張</span>' : need > s.q + oo ? ' <span class="chip warn">遲啲有單要</span>' : '') + (ap ? ' <span class="chip ai">AI 備貨 ' + ap + ' 件</span>' : '') + (pre ? ' <span class="chip ai">已預訂 ' + pre + ' 件</span>' : '') + (s.q && !d4 && lv >= 3 ? ' <span class="chip">四週冇人用</span>' : '') + '</b><span>單價 ' + fmt$(c) + ' · 近四週要 ' + d4 + ' 件 · 未完成嘅單要 ' + need + ' 件' + (oo ? ' · 在途 ' + oo : '') + '</span></div><div class="tr"><b class="num">' + s.q + '</b><button class="pill" data-act="buy" data-v="' + k.id + ':1"' + (cash >= c ? '' : ' disabled') + '>入 1</button></div></div>'; });
    o += '<details><summary>全部手提電腦專用零件價目（' + SKUS.filter(k => k.lap).length + ' 款）</summary><table>' + SKUS.filter(k => k.lap).map(k => '<tr><td>' + k.name + '</td><td class="num">' + fmt$(skuCost(k.id)) + '</td><td><button class="pill" data-act="buy" data-v="' + k.id + ':1">入 1</button></td></tr>').join('') + '</table></details>';
    return o + '<p class="hint">入貨即時畀錢，下個營業日到。冇貨嘅單要等一日零件，客人等得耐會走。用存貨嗰陣唔會再計多一次零件錢。零件等級（副廠／原裝品質）喺財務嘅營運選擇度改，會影響電池同螢幕入貨價。單價同安全量係示範估算。</p>';
  },
  log() { const f = PANEL.sub, l = G.log.filter(x => f === '全部' || x.cat === f).slice(0, 80); return l.length ? l.map(x => '<div class="lrow"><span class="num">第 ' + Math.max(1, x.w) + ' 週 星期' + WD[x.d % 7] + ' ' + hhmm(x.t) + '</span><span class="chip">' + x.cat + '</span><p>' + x.txt + '</p></div>').join('') : '<p class="empty">未有記錄。</p>'; }
};

/* ---------- 主選單 ---------- */
function showTitle() {
  MODE = 'title'; PANEL = null; modal(''); document.body.className = 'm-title';
  if (!G || !G.demo) { newGame('community', true); UIC.overShown = 0; }
  document.getElementById('title').innerHTML = '<div class="tbox glass"><h1>AI 重構手機電腦維修店</h1><p class="sub">HOS LAB 經營模擬 · v' + VERSION + ' · 香港</p><p>邊啲工作可以交畀 AI、要幾錢、邊度一定要人落手。揀一個開局：</p><div class="tcards">' +
    Object.keys(SCEN).map(k => { const s = SCEN[k]; return '<button class="tcard" data-act="start" data-v="' + k + '"><b>' + s.name + '</b><span>' + s.place + '</span><i>本錢 ' + fmt$(s.cash) + ' · ' + (s.staff.length + 1) + ' 人</i></button>'; }).join('') + '</div><div class="mbtns">' + (hasSave() ? '<button class="pill pri" data-act="cont">繼續上次</button>' : '') + '<button class="pill" data-act="showMenu">示範模式（自動行，方便錄片）</button><button class="pill" data-act="sandbox">沙盒模擬器（唔玩遊戲，直接試數）</button></div></div>';
}
function startGame(sc) {
  newGame(sc); enterGame();
  const s = SCEN[sc];
  modal('<h2>' + s.name + '</h2><p class="hint">' + s.place + ' · 本錢 ' + fmt$(s.cash) + '</p><p>' + s.story + '</p><ul class="help"><li>左鍵拖動移畫面，右鍵旋轉，滾輪縮放；WASD 移動，Q／E 旋轉。</li><li>空白鍵暫停，1 至 4 揀速度。</li><li>撳底下「工單」，派咗畀你嘅單可以落手做；亦可以去練習枱。</li><li>金錢每日收工先更新；AI、請人、營運改動下星期一生效。</li></ul><div class="mbtns"><button class="pill pri" data-act="tutStart">新手引導（約五分鐘）</button><button class="pill" data-act="introOk">直接開舖</button></div>');
}
function enterGame() { MODE = 'game'; document.body.className = 'm-game'; document.getElementById('title').innerHTML = ''; for (const k in UIC) delete UIC[k]; if (W3.ok) { W3.figs.forEach(f => W3.scene.remove(f.g)); W3.figs = []; W3.key = ''; } renderGameUI(); }

/* ---------- 點擊分派 ---------- */
const ACT = {
  upVis(v) { G.upVis = v; },
  showFront(v) { G.showFront = v === '1'; },
  speed(v) { if (+v === 0) G.paused = !G.paused; else { G.paused = false; G.speed = +v; } },
  panel(v) { if (PANEL && PANEL.id === v) PANEL = null; else return openPanel(v); },
  sub(v) { if (!PANEL) return; if (PANEL.id !== 'ai' && DEPT[v] && !PDEF[PANEL.id].subs().some(x => x[0] === v)) return; PANEL.sub = v; },
  close() { PANEL = null; },
  hand(v) { const t = G.tickets.find(x => x.id === +v); if (!t || !canHand(t)) return; const ms = partsMissing(t); if (!takePart(t)) { const st = G.wst.owner; if (st && st.cur === t.id) st.cur = 0; toast('倉入面冇：' + ms.map(id => SKU[id].name).join('、') + '。已經幫客訂，下個營業日到。'); return; } const n = handNext(t); handGo(n.pid, t, n.mid, n.jobs); },
  bNext() { const t = B.ticket; modal(''); benchExit(); const n = t && handNext(t); if (n) handGo(n.pid, t, n.mid, n.jobs); else { UIC.panel = null; renderGameUI(); } },
  jump() { jumpToOpen(); },
  buy(v) { const p = v.split(':'); G._buyWhy = ''; if (!orderStock(p[0], +p[1])) toast(G._buyWhy || '入唔到貨'); },
  restock() { const n = restockAll(0); if (G._restockFail) toast((n ? '補咗 ' + n + ' 款，' : '') + G._restockFail + ' 款入唔到：' + (G._buyWhy || '')); else if (!n) toast('全部已經夠目標，唔使補。'); },
  practice(v) { const p = v.split(':'); handGo(p[0], null, p[1]); },
  warnOk() { const a = HANDP; HANDP = null; modal(''); if (a) { WARNED[a[0]] = 1; benchStart(a[0], a[1], a[2], a[3]); } }, warnNo() { HANDP = null; modal(''); UIC.panel = null; renderGameUI(); },
  hagLater() { modal(''); if (G.hagWas !== undefined) { G.paused = G.hagWas; G.hagWas = undefined; } },
  autoStock(v) { G.autoStock = v === '1'; glog('倉存', '機款零件 AI 自動備貨：' + (G.autoStock ? '開' : '關') + '。'); },
  deploy(v) { const p = v.split(':'), d = DEPT[p[0]]; const ok = deployAI(G.s, p[0], +p[1]); if (ok) { aiReact(p[0], +p[1]); G.advW = -1; } if (ok) glog('AI', d.name + ' 落單部署 L' + p[1] + '，第 ' + G.s.ai[p[0]].p.ready + ' 週上線。建置費 ' + fmt$(buildCost(p[0], G.s.ai[p[0]].lvl, +p[1])) + '。', 1); },
  review(v) { G.s.review = v === '1'; glog('AI', G.s.review ? 'AI 輸出改為有人審核。' : 'AI 輸出改為冇人審核：慳工時，但出錯會直接去到客人度。', 1); },
  hire(v) { hire(+v); },
  askDismiss(v) { const p = G.s.staff.find(x => x.name === v); if (!p) return; const m = p.pay || Math.round(p.h * p.rate * WPM); modal('<h2>請走 ' + p.name + '？</h2><p>要即時畀一個月代通知金 ' + fmt$(m) + '。佢手上嘅單會轉派畀其他人。</p><div class="mbtns"><button class="pill" data-act="mclose">唔請走</button><button class="pill pri" data-act="dismiss" data-v="' + v + '">確定請走</button></div>'); },
  dismiss(v) { dismiss(v); modal(''); },
  buyEq(v) { if (buyEquip(G.s, v)) glog('財務', '添置設備：' + EQ[v].name + '。下星期一開始接到相關嘅單。', 1); },
  buyUp(v) { const p = v.split(':'); if (G.own[p[0]]) return; G.own[p[0]] = true; oneOff(G.s, -(+p[1]), '落手做升級'); glog('財務', '買咗' + (p[0] === 'edrv' ? '電動螺絲批' : '分格磁墊') + '，' + fmt$(+p[1]) + '。', 1); },
  pm(v) { G.s.pm = +v / 100; }, grade(v) { G.s.grade = v; }, nffee(v) { G.s.nffee = v === 'true'; }, days(v) { G.days = +v; }, skip(v) { G.skip = v === 'true'; },
  settings() { if (MODE !== 'game') { modal('<h2>設定</h2><div class="mcol"><button class="pill pri" data-act="mclose">關閉</button></div><p class="hint">設定會記喺呢部機嘅瀏覽器。撳 Esc 關閉。</p>'); return; }   /* v1.9.19 主選單都開到設定 */
    if (B && B.on) { modal('<h2>設定</h2><div class="mcol"><button class="pill pri" data-act="mclose">繼續落手做</button><button class="pill" data-act="bQuit">放棄呢次落手做</button></div><p class="hint">落手做期間遊戲時間已經停咗。撳 Esc 關閉。</p>'); return; } G.paused = true; modal('<h2>設定</h2><div class="mcol"><button class="pill pri" data-act="mresume">繼續</button><button class="pill" data-act="save">存檔</button><button class="pill" data-act="resetCam">重設視角</button><button class="pill" data-act="toTitle">返回主選單</button></div><p class="hint">每日收工會自動存檔。鏡頭：左鍵拖、右鍵轉、滾輪縮放。</p>'); },
  mresume() { G.paused = false; modal(''); }, mclose() { modal(''); },
  save() { saveGame(); toast('已存檔'); },
  resetCam() { const d = shopDim(); W3.c = { tx: 0, tz: -d[1] / 2 + 1.2, yaw: 0.32, pitch: 0.78, dist: 15 + d[0] }; modal(''); G.paused = false; },
  toTitle() { if (B && B.on) benchExit(); if (G && !G.demo && !G.over) saveGame(); G = null; showTitle(); },
  start(v) { startGame(v); },
  cont() { if (loadGame()) { enterGame(); toast('已讀取存檔，撳空白鍵繼續'); } else toast('讀唔到存檔'); },
  sandbox() { MODE = 'sandbox'; document.body.className = 'm-sandbox'; document.getElementById('title').innerHTML = ''; sbRender(); },
  introOk() { G.intro = false; modal(''); },
  talk(v) { toast(talk(v)); delete UIC.panel; renderGameUI(); },
  salePM(v) { G.salePM = +v; delete UIC.panel; renderGameUI(); },
  buyLot(v) { toast(buyLot(v)); delete UIC.panel; renderGameUI(); },
  buyBuild(v) { toast(buyBuild(v)); delete UIC.panel; renderGameUI(); },
  showMenu() { modal(showMenuHTML()); },
  showGo(v) { modal(''); showStart(v); },
  showStop() { showStop(); toast('示範模式已停，你可以繼續自己玩'); },
  bTool(v) { B.tool = v; benchUI(); }, bHint() { benchHint(); }, bOne() { if (benchUnlocked(B.id)) benchAuto(); }, bLen(v) { B.len = v; benchUI(); }, bChoice(v) { benchChoice(+v); }, bProbe() { benchProbeDone(); }, bSch() { B.sch = B.sch ? null : { sel: null }; benchUI(); }, bSchSel(v) { if (B.sch) { B.sch.sel = +v; benchUI(); } }, bHeat(v) { if (!B.ht) return; if (v[0] === 't') B.ht.set = B.htSet = +v.slice(1); else B.ht.air = B.htAir = +v.slice(1); benchUI(); }, hag(v) { const t = G.tickets.find(x => x.id === +v); if (!t || t.hag !== 1) return; modal('<h2>#' + t.id + ' ' + t.cust + '：「' + fmt$(t.price) + '？隔籬舖平一成喎，計平啲啦。」</h2><p>' + t.dev + '，' + t.svc + '。' + (CTYPE[t.ct] ? '呢位客人：' + CTYPE[t.ct].n + '。' : '') + '定價倍率越高，越多客講價。你唔理佢，開工之後就當照原價。</p><div class="mcol"><button class="pill pri" data-act="hagDo" data-v="' + t.id + ':cut">減一成（少收 ' + fmt$(Math.round(t.price * 0.1 / 10) * 10) + '，口碑 +0.1）</button><button class="pill" data-act="hagDo" data-v="' + t.id + ':gift">唔減價，送保護貼同清潔（成本 $30，約' + Math.round(hagGift(t) * 100) + '% 客收貨）</button><button class="pill" data-act="hagDo" data-v="' + t.id + ':no">唔減（約 ' + Math.round(hagWalk(t) * 100) + '% 機會走單）</button>' + (G.s.ai.reply.lvl >= 2 ? '<button class="pill" data-act="hagDo" data-v="' + t.id + ':ai">交畀 AI 回覆（幾秒覆；約' + (G.s.ai.reply.lvl >= 3 ? '六成' : '五成') + '原價成交，少數會走單）</button>' : '<p class="hint">部署咗「查詢同報價」AI 第 2 級，就可以交畀 AI 回覆。</p>') + '<button class="pill" data-act="hagLater">遲啲先答（喺工單度撳「客人講價」；開工之後當照原價）</button></div>'); },
  hagDo(v) { const p = v.split(':'), t = G.tickets.find(x => x.id === +p[0]); const m = t ? haggle(t, p[1]) : ''; modal(m ? '<h2>講價結果</h2><p>' + m + '</p><div class="mbtns"><button class="pill pri" data-act="hagLater">知道</button></div>' : ''); if (!m && G.hagWas !== undefined) { G.paused = G.hagWas; G.hagWas = undefined; } UIC.panel = null; renderGameUI(); },
  bChk(v) { if (B.cur().k === 'check') { chkOne(+v); benchUI(); } }, bChkAll() { if (B.cur().k === 'check') { chkAll(); benchUI(); } }, bChkGo() { if (B.cur().k === 'check') chkGo(); },
  bWhyT() { B.whyMin = !B.whyMin; benchUI(); }, bFbT() { B.fbMin = !B.fbMin; benchUI(); },
  popOk() { popDone(); UIC.panel = null; renderGameUI(); }, billOff() { G.billPop = false; popDone(); }, billPop(v) { G.billPop = v === 'true'; UIC.panel = null; renderGameUI(); }, evDo(v) { evDo(v); }, goal() { const h = POPR.goal(); if (h) modal(h.replace('data-act="popOk">開始', 'data-act="mclose">知道')); },
  seg(v) { const t = G.tickets.find(x => x.id === +v); if (t) modal(segHTML(t)); }, retrain(v) { retrain(v); UIC.panel = null; renderGameUI(); }, cutHrs(v) { const p = G.s.staff.find(x => x.name === v); if (!p) return; modal('<h2>' + p.name + ' 減鐘？</h2><p>由每週 ' + p.h + ' 小時減到 ' + Math.round(p.h * 0.6) + ' 小時，人工跟住減四成。士氣會跌。</p><div class="mbtns"><button class="pill" data-act="mclose">唔減</button><button class="pill pri" data-act="cutDo" data-v="' + v + '">確定減鐘</button></div>'); }, cutDo(v) { cutHours(v); modal(''); UIC.panel = null; renderGameUI(); },
  pcat(v) { PANEL.pcat = v; UIC.panel = null; renderGameUI(); }, scam(v) { const t = G.tickets.find(x => x.id === +v); if (!t) return; const L = scamsFor(t), S = G.scam || { n: 0, hit: 0, no: 0 };
    modal('<h2>#' + t.id + ' ' + t.dev + '：' + t.svc + '</h2><p>電腦城有唔少舖頭靠以下手法多收錢。你可以揀做，亦可以照實做。今次報價 ' + fmt$(t.price) + '。' + (CTYPE[t.ct] ? '呢位客人「' + CTYPE[t.ct].n + '」' + (t.ct === 'savvy' ? '，好易睇穿。' : t.ct === 'naive' ? '，唔易發現——但呃佢最唔應該。' : '。') : '') + '</p>' + L.map(s => '<div class="scam"><div><b>' + s.n + '</b><span>' + s.d + '</span><span class="law">涉及：' + s.law + '</span></div><div class="tr"><span class="num">+' + fmt$(scamAdd(s, t)) + '</span><span class="hint">被揭發機率約 ' + Math.round(scamRisk(s, t) * 100) + '%</span><button class="pill" data-act="scamDo" data-v="' + t.id + ':' + s.id + '">照做</button></div></div>').join('') +
      '<p class="hint">後果：冇被揭發都會慢慢蝕口碑；被揭發要退款兼賠償，口碑 -2；每被揭發三次，會被海關按《商品說明條例》檢控（遊戲入面簡化為罰款 $30,000、口碑 -6）。現實入面，條例涵蓋服務，虛假商品說明、誤導性遺漏、具威嚇性的營業行為、餌誘式廣告宣傳、先誘後轉銷售行為都係罪行，最高罰款五十萬同監禁五年。</p><p class="hint">你嘅記錄：用過套路 ' + S.n + ' 次，被揭發 ' + S.hit + ' 次，照實做 ' + S.no + ' 次。</p><div class="mbtns"><button class="pill pri" data-act="scamDo" data-v="' + t.id + ':">照實做（口碑 +0.1）</button><button class="pill" data-act="scamX">遲啲先決定</button></div>'); },
  scamDo(v) { const p = v.split(':'), t = G.tickets.find(x => x.id === +p[0]); if (t && t.scam === undefined) scamDo(t, p[1] || null); modal(''); delete UIC.panel; renderGameUI(); }, scamX() { modal(''); },
  bFbX() { B.fbHide = true; benchUI(); }, bFbAll() { B.fbAll = !B.fbAll; benchUI(); }, bSlideSkip() { if (B.cur().k === 'slide') { B.mins += 1; benchNext(); } },
  bQuit() { modal('<h2>放棄呢次維修？</h2><p>部機會留返喺工單度，之後可以再做，或者等時間過咗自動完成。</p><div class="mbtns"><button class="pill" data-act="mclose">繼續整</button><button class="pill pri" data-act="bEnd">放棄</button></div>'); },
  bEnd() { if (B && B.x2 && B.x2.st === 'ask') x2Decide('no'); modal(''); benchExit(); UIC.panel = null; renderGameUI(); },
  bAi() { aiDiag(); }, bX2(v) { x2Decide(v); },
  tutStart() { G.intro = false; modal(''); tutBegin(); }, tutGo() { tutNext(); }, tutEnd() { G.tut = null; tutRender(); }
};
document.addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (!b || b.disabled) return;
  const f = ACT[b.dataset.act]; if (!f) return;
  f(b.dataset.v); if (MODE === 'game' && !(B && B.on)) { UIC.panel = UIC.panel === '' ? '' : null; renderGameUI(); }
});
document.addEventListener('keydown', e => {
  if (MODE === 'title' && e.key === 'Escape') { if (document.getElementById('modal').className) modal(''); else ACT.settings(); return; }
  if (MODE !== 'game' || !G) return;
  if (B && B.on) { if (e.key === 'Escape') { if (document.getElementById('modal').className) modal(''); else ACT.settings(); return; } const n = parseInt(e.key, 10); if (n >= 1 && n <= B.P.tools.length) { B.tool = B.P.tools[n - 1]; benchUI(); } return; }
  if (e.code === 'Space') { e.preventDefault(); G.paused = !G.paused; }
  else if (e.key >= '1' && e.key <= '4') { G.paused = false; G.speed = [1, 3, 10, 30][+e.key - 1]; }
  else if (e.key === 'Escape') { if (document.getElementById('modal').className) { if (!G.intro && !G.over) { modal(''); G.paused = false; } } else if (PANEL) PANEL = null; else ACT.settings(); }
  else return;
  renderGameUI();
});
