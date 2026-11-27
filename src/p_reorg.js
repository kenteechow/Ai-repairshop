/* p_reorg（v1.7.3）：面板重整。
   - 零件倉存貨頁：分類篩選、一行一款嘅緊湊表、每款可以自訂目標存量（可以高過建議安全量）、補到目標。
   - 二手同散裝機：入面再分「貨架」「入貨」「自動同折價」三格，已售收埋。
   - 財務淨係講錢（本週、每月經營、現金流、小金庫、AI 帳單、年結）；
     經營策略、隔籬舖同對手搬去「生意」；生意「成本面」改做「成本分攤」，每條收入線嘅流程圖每一步都標成本。
   成本分攤係按工時、收入同崗位攤分嘅估算。 */

/* ---------- 零件：目標存量 ---------- */
const skuPar0 = skuPar;
skuPar = function (id) { const t = (G.stockTgt || {})[id]; return t != null ? t : skuPar0(id); };
function skuSug(id) { return skuPar0(id); }
function skuCat(k) { if (k.lap) return 'lap'; if (/^ip|^an|flex|backgl/.test(k.id)) return 'phone'; if (/^tab/.test(k.id)) return 'tablet'; return 'pc'; }
const SKCAT = [['all', '全部'], ['low', '低貨'], ['phone', '手機'], ['tablet', '平板'], ['pc', '電腦通用'], ['lap', '手提電腦機款']];
function lapType(k) { return /顯示屏/.test(k.name) ? '顯示屏' : /鍵盤/.test(k.name) ? '鍵盤' : /[ABCD] 殼/.test(k.name) ? '外殼' : '電池同其他'; }
function skuLow(k) { const s = G.stock[k.id], p = skuPar(k.id); return p > 0 && s.q + onOrder(k.id) < p * 0.5; }
function skuRow(k, cash) {
  const s = G.stock[k.id], par = skuPar(k.id), sug = skuSug(k.id), oo = onOrder(k.id), c = typeof skuBuyCost === 'function' ? skuBuyCost(k.id) : skuCost(k.id), low = skuLow(k), own = (G.stockTgt || {})[k.id] != null;
  const top = Math.max(par, s.q + oo, 1), fill = Math.max(0, par - s.q - oo);
  const waitN = k.lap ? G.tickets.filter(t => t.st === 'wait' && skusFor(t).indexOf(k.id) >= 0 && !(t.got || {})[k.id]).length : 0, pre = G.orders.filter(x => x.id === k.id && x.pre).length;
  const chips = (low ? '<span class="chip bad">低</span>' : '') + (waitN ? '<span class="chip bad">等緊 ' + waitN + '</span>' : '') + (pre ? '<span class="chip ai">預訂 ' + pre + '</span>' : '') + (k.lap && !own && par ? '<span class="chip ai">AI 備貨 ' + par + ' 件</span>' : '');
  return '<tr' + (low || waitN ? ' class="lowr"' : '') + '><td class="nm">' + k.name + ' ' + chips + '</td>' +
    '<td><span class="sbar"><i style="width:' + (100 * s.q / top).toFixed(0) + '%"></i>' + (oo ? '<i class="oo" style="width:' + (100 * oo / top).toFixed(0) + '%"></i>' : '') + (par ? '<b style="left:' + Math.min(100, 100 * par / top).toFixed(0) + '%"></b>' : '') + '</span></td>' +
    '<td class="num">' + s.q + (oo ? '<small>+' + oo + '</small>' : '') + '</td>' +
    '<td class="num sp" title="每件佔 ' + skuSz(k.id) + ' 格' + (oo ? '；在途 ' + (oo * skuSz(k.id)).toFixed(1) + ' 格未計' : '') + '">' + (s.q ? (s.q * skuSz(k.id)).toFixed(1) : '—') + '<small>' + skuSz(k.id) + '/件</small></td>' +   /* v1.9.7 每款零件佔幾多倉位 */
    '<td class="tg"><button class="mini" data-act="skTgt" data-v="' + k.id + ':-1"' + (par > 0 ? '' : ' disabled') + '>−</button><b class="num' + (own ? ' own' : '') + '" title="' + (own ? '你自己定（建議 ' + sug + '）' : '建議') + '">' + par + '</b><button class="mini" data-act="skTgt" data-v="' + k.id + ':1">+</button>' + (own ? '<button class="mini" data-act="skTgt" data-v="' + k.id + ':reset" title="還原建議 ' + sug + '">↺</button>' : '<button class="mini tgph" tabindex="-1" aria-hidden="true" disabled>↺</button>') + '</td>' +   /* v1.9.6 冇還原掣都留位，＋同↺唔會郁位，快速連撳唔會撳錯 */
    '<td class="num">' + fmt$(c) + '</td>' +
    '<td class="bt">' + [1, 5].concat(fill ? [fill] : []).map((q, i) => { const why = typeof buyBlock === 'function' ? buyBlock(k.id, q) : (cash >= c * q ? '' : '現金唔夠'); return '<button class="mini' + (i === 2 ? ' pri' : '') + (why ? ' blk' : '') + '" data-act="buy" data-v="' + k.id + ':' + q + '" title="' + (why || '入 ' + q + ' 件 · ' + fmt$(Math.round(c * q))) + '">' + (i === 2 ? '補 ' : '入 ') + q + '</button>'; }).join('') + '</td></tr>';
}
function invHTML() {
  const cash = cashNow(), f = G.skF || 'all', lf = G.skLapAll, rc = restockCost(), wait = G.tickets.filter(t => t.st === 'wait').length, lv = G.s.ai.parts.lvl;
  let o = '<div class="kcs">' + kcard('存貨總值', fmt$(stockValue()), '') + kcard('等緊零件嘅單', wait + ' 張', '', wait ? 'bad' : '') + kcard('上週有現貨', G.lastCover == null ? '未有數' : Math.round(G.lastCover * 100) + '%', '') + kcard('低貨', SKUS.filter(skuLow).length + ' 款', '') + '</div>';
  o += '<details class="pad"' + (lv >= 3 ? '' : ' open') + '><summary>自動補貨：「' + DEPT.parts.seal + ' ' + DEPT.parts.name + '」' + (lv ? 'L' + lv : '未用') + (lv >= 3 ? '，每朝自動補到目標' : lv >= 2 ? '，提你低貨同預約預訂' : '，要自己落單') + '</summary>' + partsAIBox() + '</details>';
  o += '<div class="prow"><span class="seg">' + SKCAT.map(c => '<button data-act="skF" data-v="' + c[0] + '" aria-pressed="' + (f === c[0]) + '">' + c[1] + (c[0] === 'low' ? ' ' + SKUS.filter(skuLow).length : '') + '</button>').join('') + '</span><button class="pill pri" data-act="restock"' + (rc > 0 && cash >= rc ? '' : ' disabled') + '>全部補到目標 · ' + fmt$(rc) + '</button></div>';
  let L = SKUS.filter(k => f === 'all' ? true : f === 'low' ? skuLow(k) : skuCat(k) === f);
  /* 手提機款零件好多款：平時只列有存貨、有單、有預訂或者有目標嘅 */
  const act = k => !k.lap || lf || G.stock[k.id].q || onOrder(k.id) || skuPar(k.id) || lapDem4(k.id) || G.tickets.some(t => t.st === 'wait' && skusFor(t).indexOf(k.id) >= 0);
  const hidden = L.filter(k => !act(k)).length; L = L.filter(act);
  G._skView = L.map(k => k.id); o += sugHTML() + bulkHTML(L);
  const head = '<tr><th>零件</th><th>存量（線 = 目標）</th><th>有</th><th>佔位（格）</th><th>目標</th><th>單價</th><th>入貨</th></tr>';
  const grp = (t, A) => A.length ? '<tr class="gh"><td colspan="7">' + t + '</td></tr>' + A.map(k => skuRow(k, cash)).join('') : '';
  o += '<div class="tw"><table class="stk">' + head + (f === 'lap' || (f === 'all' && L.some(k => k.lap)) ?
    grp('手機', L.filter(k => skuCat(k) === 'phone')) + grp('平板', L.filter(k => skuCat(k) === 'tablet')) + grp('電腦通用', L.filter(k => skuCat(k) === 'pc')) + ['顯示屏', '鍵盤', '外殼', '電池同其他'].map(t => grp('手提電腦機款 · ' + t, L.filter(k => k.lap && lapType(k) === t))).join('')
    : L.map(k => skuRow(k, cash)).join('')) + '</table></div>';
  if (!L.length) o += '<p class="empty">冇符合嘅零件。</p>';
  if (hidden || lf) o += '<button class="pill" data-act="skLap">' + (lf ? '收埋冇用緊嘅手提機款零件' : '顯示全部手提機款零件（仲有 ' + hidden + ' 款冇存貨冇單）') + '</button>';
  return o + '<p class="hint">「目標」係自動補貨同「全部補到目標」補到幾多件；預設係建議安全量，可以自己加減（例如旺季前多入），撳 ↺ 還原。藍色條係存貨，淺色係在途，直線係目標。入貨即時畀錢，下個營業日到；佔倉位。單價同建議量係示範估算。零件等級喺「生意 → 經營策略」改。</p>';
}
ACT.skF = v => { G.skF = v; };
/* ===== v1.9.7 統一改目標、按用量建議 ===== */
const BULKS = [['view', '而家呢個分類'], ['unused', '近四週冇用過'], ['none', '冇存貨又冇在途'], ['manual', 'AI 唔會備（建議 0）']];
function bulkSet(sc) { return SKUS.filter(k => sc === 'view' ? (G._skView || []).indexOf(k.id) >= 0 : sc === 'unused' ? !skuRate(k.id) && !(G.dem || {})[k.id] : sc === 'none' ? !G.stock[k.id].q && !onOrder(k.id) : skuSug(k.id) === 0); }
function bulkHTML() {
  const sc = G.bulkS || 'view', v = G.bulkV == null ? 1 : G.bulkV, n = bulkSet(sc).length;
  return '<div class="bulk"><b>統一改目標</b><span class="seg">' + BULKS.map(b => '<button data-act="bulkS" data-v="' + b[0] + '" aria-pressed="' + (sc === b[0]) + '">' + b[1] + ' ' + bulkSet(b[0]).length + '</button>').join('') + '</span>' +
    '<span class="shs"><button class="mini" data-act="bulkV" data-v="-1"' + (v <= 0 ? ' disabled' : '') + '>−</button><b class="num">' + v + ' 件</b><button class="mini" data-act="bulkV" data-v="1"' + (v >= 60 ? ' disabled' : '') + '>+</button></span>' +
    '<button class="pill pri" data-act="bulkGo"' + (n ? '' : ' disabled') + '>全部設做 ' + v + ' 件（' + n + ' 款）</button><button class="pill" data-act="bulkReset"' + (n ? '' : ' disabled') + '>還原建議</button></div>';
}
ACT.bulkS = v => { G.bulkS = v; };
ACT.bulkV = v => { G.bulkV = clamp((G.bulkV == null ? 1 : G.bulkV) + +v, 0, 60); };
ACT.bulkGo = () => { const T = G.stockTgt = G.stockTgt || {}, v = G.bulkV == null ? 1 : G.bulkV, L = bulkSet(G.bulkS || 'view'); L.forEach(k => { T[k.id] = v; }); toast(L.length + ' 款零件目標改做 ' + v + ' 件。' + (v > 0 ? '撳「全部補到目標」或者等 AI（L3）補貨。' : '')); };
ACT.bulkReset = () => { const T = G.stockTgt = G.stockTgt || {}, L = bulkSet(G.bulkS || 'view'); L.forEach(k => { delete T[k.id]; }); toast(L.length + ' 款零件目標還原做建議量。'); };
/* 按近四週用量：要頂到下批貨到（到貨日數）再加一星期安全量；用唔切嘅建議加，四週冇用又佔位嘅建議減 */
function sugList() {
  const wk = (G.demH || []).length, lead = typeof leadDays === 'function' ? leadDays() : 1, pd = typeof openPerWeek === 'function' ? openPerWeek() : 6, up = [], down = [];
  if (wk < 2) return { wk: wk, up: up, down: down };
  SKUS.forEach(k => { const r = skuRate(k.id), par = skuPar(k.id), need = r > 0 ? Math.ceil(r * (1 + lead / pd)) : 0, sz = skuSz(k.id);
    if (need > par) up.push({ k: k, r: r, par: par, to: Math.min(60, need) });
    else if (wk >= 4 && r === 0 && par > 0 && !k.lap) down.push({ k: k, r: 0, par: par, to: 0, sp: par * sz }); });
  up.sort((a, b) => (b.to - b.par) * b.r - (a.to - a.par) * a.r); down.sort((a, b) => b.sp - a.sp);
  return { wk: wk, up: up, down: down };
}
function sugHTML() {
  const S = sugList(), lead = typeof leadDays === 'function' ? leadDays() : 1;
  const row = (x, add) => '<div class="sgr"><span>' + x.k.name + '</span><em>' + (add ? '每週用約 ' + x.r.toFixed(1) + ' 件' : '近四週冇用，佔 ' + x.sp.toFixed(1) + ' 格') + '</em><span class="num">' + x.par + ' → <b>' + x.to + '</b></span><button class="mini' + (add ? ' pri' : '') + '" data-act="sugSet" data-v="' + x.k.id + ':' + x.to + '">改</button></div>';
  if (S.wk < 2) return '<details class="pad sgbox"><summary>按用量建議：做多 ' + (2 - S.wk) + ' 個星期先有用量數</summary></details>';
  return '<details class="pad sgbox"' + (S.up.length ? ' open' : '') + '><summary>按用量建議：' + S.up.length + ' 款要多備' + (S.down.length ? '、' + S.down.length + ' 款可以少備' : '') + '</summary>' +
    '<p class="hint">按近四週每週用量計：要頂到下批貨到（而家渠道最快 ' + lead + ' 日）再加一星期安全量。' + (S.wk < 4 ? '得 ' + S.wk + ' 個星期數，參考就好。' : '') + '</p>' +
    (S.up.length ? '<h5>要多備</h5>' + S.up.slice(0, 8).map(x => row(x, 1)).join('') + '<button class="pill pri" data-act="sugAll" data-v="up">全部照建議加（' + S.up.length + ' 款）</button>' : '<p class="hint">而家冇零件用得切目標。</p>') +
    (S.down.length ? '<h5>可以少備（騰倉位）</h5>' + S.down.slice(0, 6).map(x => row(x, 0)).join('') + '<button class="pill" data-act="sugAll" data-v="down">全部照建議減（' + S.down.length + ' 款）</button>' : '') + '</details>';
}
ACT.sugSet = v => { const p = v.split(':'), T = G.stockTgt = G.stockTgt || {}; T[p[0]] = +p[1]; };
ACT.sugAll = v => { const S = sugList(), L = v === 'up' ? S.up : S.down, T = G.stockTgt = G.stockTgt || {}; L.forEach(x => { T[x.k.id] = x.to; }); toast(L.length + ' 款零件目標照用量建議改咗。'); };
ACT.skLap = () => { G.skLapAll = !G.skLapAll; };
ACT.skTgt = v => { const p = v.split(':'), T = G.stockTgt = G.stockTgt || {}; if (p[1] === 'reset') { delete T[p[0]]; return; } const n = Math.max(0, Math.min(60, skuPar(p[0]) + +p[1])); T[p[0]] = n; };

/* ---------- 二手同散裝機：分三格 ---------- */
const saleHTML1 = saleHTML;
const SALETAB = [['shelf', '貨架'], ['buy', '入貨'], ['auto', '自動同折價']];
saleHTML = function () {
  const t = G.saleTab || 'shelf', L = G.shelf || [], ls = L.filter(x => x.st === 'list'), ref = G.tickets.filter(x => (x.cat === 'sale' || x.cat === 'resale') && x.st !== 'done'), S = sstat();
  let o = mktBanner() + '<div class="kcs">' + kcard('放售中', ls.length + ' 部', '貨值約 ' + fmt$(ls.reduce((a, x) => a + (x.price || x.mk), 0))) + kcard('翻新／砌緊', ref.length + ' 部', '') + kcard('上週賣出', S.wkSold + ' 部', fmt$(S.wkGot)) + kcard('累計淨額', fmt$(S.got - S.spent), '賣出減入貨', S.got - S.spent < 0 ? 'bad' : '') + '</div>';
  o += '<div class="subt">' + SALETAB.map(x => '<button data-act="saleTab" data-v="' + x[0] + '" aria-pressed="' + (t === x[0]) + '">' + x[1] + (x[0] === 'shelf' ? ' ' + ls.length : '') + '</button>').join('') + '</div>';
  const full = saleHTML1(), cut = (a, b) => { const i = full.indexOf(a), j = b ? full.indexOf(b) : full.length; return i < 0 ? '' : full.slice(i, j < 0 ? full.length : j); };
  if (t === 'buy') return o + cut('<h4>入二手貨', '<h4>自動入貨');
  if (t === 'auto') return o + cut('<h4>自動入貨', '<h4>貨架');
  /* 貨架：放售中同翻新中；已售收埋做一行總結 */
  const f = G.shelfF || 'list', pm = G.salePM || 1;
  o += '<div class="prow"><span class="seg">' + [['list', '放售中 ' + ls.length], ['ref', '翻新中 ' + ref.length], ['sold', '已售 ' + L.filter(x => x.st === 'sold').length]].map(x => '<button data-act="shelfF" data-v="' + x[0] + '" aria-pressed="' + (f === x[0]) + '">' + x[1] + '</button>').join('') + '</span></div>';
  if (f === 'ref') return o + (ref.length ? '<div class="tw"><table class="stk"><tr><th>單</th><th>貨品</th><th>狀態</th><th>由邊個做</th></tr>' + ref.map(x => '<tr><td>#' + x.id + '</td><td>' + x.dev + '</td><td>' + ({ due: '未開始', queue: '排緊', work: '做緊', wait: '等零件', ready: '做好' }[x.st] || x.st) + '</td><td>' + (x.who === 'owner' ? '你' : x.who ? (G.s.staff.find(p => p.id === x.who) || {}).name || '師傅' : '未派') + '</td></tr>').join('') + '</table></div><p class="hint">翻新同砌機要落手做或者交畀師傅；做完自動上架。</p>' : '<p class="empty">冇嘢翻新緊。</p>');
  const rows = (f === 'sold' ? L.filter(x => x.st === 'sold') : ls).slice().reverse();
  if (!rows.length) return o + '<p class="empty">' + (f === 'sold' ? '未賣過嘢。' : '貨架未有嘢放售：去「入貨」入二手貨或者買零件砌機。') + '</p>';
  o += '<div class="tw"><table class="stk"><tr><th>貨品</th><th>入貨</th><th>放售價</th><th>' + (f === 'sold' ? '賣出' : '放咗') + '</th><th></th></tr>' + rows.map(it => {
    const pr = it.price || Math.round(it.mk * pm), age = G.s.week - it.wk;
    return '<tr><td class="nm">' + it.n + (it.eng ? ' <span class="chip">客人賣</span>' : '') + (f === 'list' && mktMul(it) > 1 ? ' <span class="chip ai">熱賣</span>' : f === 'list' && mktMul(it) < 1 ? ' <span class="chip warn">淡市</span>' : '') + '</td><td class="num"' + (it.eng ? ' title="收機價加翻新零件（估算），已經喺每週回收數計咗"' : '') + '>' + fmt$(it.cost || (it.eng ? rcCost(it.kind) : 0)) + '</td><td class="num">' + fmt$(pr) + (it.clr ? ' <span class="chip bad">清貨</span>' : it.disc && it.disc < 1 ? ' <span class="chip warn">' + Math.round(it.disc * 100) + '%</span>' : '') + (pr < (it.cost || (it.eng ? rcCost(it.kind) : 0)) ? ' <span class="neg">蝕</span>' : '') + '</td><td>' + (f === 'sold' ? '第 ' + it.sw + ' 週' + (it.ret ? '（退貨）' : '') : age + ' 週') + '</td><td class="bt">' +
      (f === 'list' ? '<button class="mini" data-act="mkd" data-v="' + it.id + ':d10">減一成</button><button class="mini" data-act="mkd" data-v="' + it.id + ':clr">清貨</button><button class="mini" data-act="mkd" data-v="' + it.id + ':scrap">拆零件</button>' + (it.disc < 1 || it.clr ? '<button class="mini" data-act="mkd" data-v="' + it.id + ':undo">還原</button>' : '') : '') + '</td></tr>';
  }).join('') + '</table></div>';
  return o + '<p class="hint">「客人賣」嘅入貨＝收機價加翻新零件（估算），呢部分收支已經喺每週經營數字（回收崗位）計咗；自己入貨同砌機嘅，賣出先入帳。</p>';
};
ACT.saleTab = v => { G.saleTab = v; };
ACT.shelfF = v => { G.shelfF = v; };
const PBODY_STOCK1 = PBODY.stock;
PBODY.stock = function () { if (PANEL.sub === 'inv') return capHTML() + invHTML(); return PBODY_STOCK1(); };

/* ---------- 財務同生意分工 ---------- */
const MOVED = ['ops', 'comp', 'next'];
const PDEF_MONEY3 = PDEF.money.subs;
PDEF.money.subs = () => PDEF_MONEY3().filter(s => MOVED.indexOf(s[0]) < 0);
function moneySub(sub) { const ps = PANEL.sub, pi = PANEL.id; PANEL.sub = sub; PANEL.id = 'money'; let h = ''; try { h = PBODY.money(); } finally { PANEL.sub = ps; PANEL.id = pi; } return h; }
const PDEF_BIZ0 = PDEF.biz.subs;
PDEF.biz.subs = () => PDEF_BIZ0().filter(s => s[0] !== 'cost').concat([['alloc', '成本分攤', ''], ['ops', '經營策略', ''], ['rival', '對手同隔籬', G.comp && G.comp.on ? '開咗' : '']]);
const PBODY_BIZ0 = PBODY.biz;
PBODY.biz = function () {
  const s = PANEL.sub;
  if (s === 'ops') return moneySub('ops');
  if (s === 'rival') return '<h3>連鎖對手</h3>' + moneySub('comp') + '<h3>隔籬舖（唔用 AI 嘅對照店）</h3>' + moneySub('next');
  if (s === 'alloc') return G.wk ? allocHTML() : '<p class="empty">做完第一個星期先有數。</p>';
  return PBODY_BIZ0();
};
ACT.hagStrat = () => { modal(''); if (G.hagWas !== undefined) { G.paused = G.hagWas; G.hagWas = undefined; } openPanel('biz', 'ops'); };

/* ---------- 成本分攤：每項成本攤去邊條收入線 ---------- */
const ALLOCK = [['labor', '人工（員工、強積金、老闆）', '#e07b39'], ['parts', '零件同貨（連返修）', '#9c7a4f'], ['place', '租金、水電、保險', '#7a5bbf'], ['ai', 'AI 月費同出錯', '#2a78d6'], ['other', '宣傳、手續費、雜項', '#c2577a']];
const STRM = [['repair', '維修（連檢查費）'], ['used', '回收翻新'], ['b2b', '企業合約'], ['remote', '遙距支援'], ['retail', '配件零售']];
const DSTREAM = { resale: 'used', b2b: 'b2b', remote: 'remote', retail: 'retail', rma: null, coach: null, hours: null };
function bizAlloc(h) {
  h = h || G.wk; const c = bzCtx(), A = h.adm || {}, C = h.cost || {}, rb = h.revBy || { repair: h.rev }, cb = h.cogsBy || { repair: C.cogs * 0.8, retail: (rb.retail || 0) * 0.6, used: (rb.resale || 0) * 0.6 };
  const repA = ['reply', 'intake', 'parts', 'sched', 'care', 'books', 'social', 'promo'].reduce((a, k) => a + (A[k] || 0), 0);
  const hrs = { repair: Math.max(0, (h.needH || 0) - (h.exH || 0)) + repA, used: c.rsT + (A.resale || 0), b2b: c.bbT + (A.b2b || 0), remote: c.rmT + (A.remote || 0), retail: (A.retail || 0) + (h.arrive || 0) * 0.04 };
  const th = Object.values(hrs).reduce((a, b) => a + b, 0) || 1, rev = { repair: (rb.repair || 0) + (rb.check || 0), used: rb.resale || 0, b2b: rb.b2b || 0, remote: rb.remote || 0, retail: rb.retail || 0 }, tr = Object.values(rev).reduce((a, b) => a + b, 0) || 1;
  /* AI 月費：每個崗位歸佢服務嗰條線；退貨、培訓、營業時間按工時攤 */
  const fee = {}; let fsum = 0; DEPTS.forEach(d => { const a = G.s.ai[d.id]; if (!a || !a.lvl) return; const f = d.levels[a.lvl - 1].fee; fsum += f; const k = DSTREAM[d.id] === undefined ? 'repair' : DSTREAM[d.id]; fee[k || '_'] = (fee[k || '_'] || 0) + f; });
  const aiT = (C.ai || 0) + (C.aiErr || 0), labor = (C.wage || 0) + (C.mpf || 0) + (C.owner || 0), place = (C.rent || 0) + (C.util || 0) + (C.ins || 0), other = (C.mk || 0) + (C.card || 0) + (C.misc || 0);
  const out = {}; STRM.forEach(s => { const k = s[0], hs = hrs[k] / th, rs = rev[k] / tr;
    out[k] = { n: s[1], rev: rev[k], hrs: hrs[k], c: { labor: labor * hs, parts: (cb[k] || 0) + (k === 'repair' ? (C.ret || 0) + (C.rma || 0) : 0), place: place * hs, ai: fsum ? aiT * (((fee[k] || 0) + (fee._ || 0) * hs) / fsum) : 0, other: other * rs } };
    const o = out[k]; o.cost = Object.values(o.c).reduce((a, b) => a + b, 0); o.profit = o.rev - o.cost; const dk = { used: 'resale', b2b: 'b2b', remote: 'remote' }[k]; o.on = k === 'repair' || k === 'retail' || (dk && bzA(dk) > 0) || o.rev > 0; });
  return { s: out, rate: labor / th, place: place / th, fee: fee, fsum: fsum, aiT: aiT, other: other, tr: tr, th: th };
}
function allocHTML() {
  const R = bizAlloc(), L = STRM.map(s => R.s[s[0]]).filter(x => x.on), mx = Math.max(1, ...L.map(x => Math.max(x.rev, x.cost))), tot = L.reduce((a, x) => a + x.profit, 0);
  let o = '<p class="hint">上週每項開支按以下方法攤去每條收入線（估算）：人工、舖租水電按工時；零件按實際用料；AI 月費按崗位服務邊條線；宣傳、手續費、雜項按收入。撳收入線名睇嗰條線每一步嘅成本。</p>';
  o += '<div class="kcs">' + kcard('上週總收入', fmt$(R.tr), '') + kcard('上週總利潤', fmt$(tot), '各線加埋', tot < 0 ? 'bad' : '') + kcard('每個工時人工', fmt$(R.rate), '員工、強積金、老闆底薪') + kcard('每個工時舖租水電', fmt$(R.place), '') + '</div>';
  o += '<div class="alc">' + L.map(x => {
    const k = STRM.find(s => R.s[s[0]] === x)[0], m = x.rev > 0 ? x.profit / x.rev : 0;
    return '<button class="alr" data-act="sub" data-v="' + (k === 'used' ? 'used' : k) + '"><span class="an"><b>' + x.n + '</b><i>' + x.hrs.toFixed(0) + ' 小時／週</i></span><span class="ab"><span class="arev" style="width:' + (100 * x.rev / mx).toFixed(1) + '%"><em>收入 ' + fmt$(x.rev) + '</em></span><span class="acost" style="width:' + (100 * x.cost / mx).toFixed(1) + '%">' + ALLOCK.map(a => x.c[a[0]] > 0 ? '<i style="width:' + (100 * x.c[a[0]] / x.cost).toFixed(1) + '%;background:' + a[2] + '" title="' + a[1] + ' ' + fmt$(x.c[a[0]]) + '"></i>' : '').join('') + '</span></span><span class="ap num ' + (x.profit < 0 ? 'neg' : '') + '">' + (x.profit >= 0 ? '+' : '') + fmt$(x.profit) + '<small>利潤率 ' + Math.round(m * 100) + '%</small></span></button>';
  }).join('') + '</div><div class="fleg">' + ALLOCK.map(a => '<span><i style="background:' + a[2] + '"></i>' + a[1] + '</span>').join('') + '</div>';
  o += '<div class="tw"><table class="ftab"><tr><th>成本項目</th>' + L.map(x => '<th>' + x.n.replace(/（.*）/, '') + '</th>').join('') + '</tr>' + '<tr class="me"><td>收入</td>' + L.map(x => '<td>' + fmt$(x.rev) + '</td>').join('') + '</tr>' + ALLOCK.map(a => '<tr><td>' + a[1] + '</td>' + L.map(x => '<td>' + fmt$(x.c[a[0]]) + '</td>').join('') + '</tr>').join('') + '<tr class="me"><td>利潤</td>' + L.map(x => '<td class="' + (x.profit < 0 ? 'neg' : '') + '">' + fmt$(x.profit) + '</td>').join('') + '</tr></table></div>';
  return o + '<p class="hint">自己入二手貨同砌機賣嘅錢係一次性收支，唔喺呢度，喺「二手同散裝機」頁同財務「每月經營」睇。攤分方法係簡化估算，唔等於會計上嘅成本中心。</p>';
}
/* 流程圖每一步加成本：包住 bzFlow，喺有工時或者有直接成本嘅格加「成本」 */
function nodeCost(x, R, stream) {
  const fee = x.dep && G.s.ai[x.dep] && G.s.ai[x.dep].lvl ? DEPT[x.dep].levels[G.s.ai[x.dep].lvl - 1].fee / WPM * (R.fsum ? R.aiT / (R.fsum / WPM) : 1) : 0;
  return (x.h || 0) * (R.rate + R.place) + fee + (x.cx || 0);
}
const bzFlow0 = bzFlow;
bzFlow = function (nodes, loose) {
  const R = bizAlloc();
  const h = G.wk || {}, cb = h.cogsBy || {}, C = h.cost || {};
  const DIRECT = { '維修': (cb.repair || 0) + (C.ret || 0) + (C.rma || 0), '清資料翻新': cb.used || 0, '成交': cb.retail || 0, '交機收錢': (C.card || 0) * ((h.revBy || {}).repair || 0) / Math.max(1, h.rev || 1), '宣傳拉客': C.mk || 0 };
  nodes.forEach(x => { if (x.st === 'off') return; if (DIRECT[x.n] && x.cx == null) x.cx = DIRECT[x.n]; const c = nodeCost(x, R); if (c >= 1) x.note = (x.note ? x.note + '；' : '') + '成本約 ' + fmt$(c) + '／週'; });
  return bzFlow0(nodes, loose);
};
/* 每條線頁頂一行：收入 − 成本 = 利潤 */
function streamSum(k) {
  const x = bizAlloc().s[k]; if (!x || !x.on) return '';
  return '<div class="ssum"><span>上週收入 <b class="num">' + fmt$(x.rev) + '</b></span><span>− 成本 <b class="num">' + fmt$(x.cost) + '</b></span><span>= 利潤 <b class="num ' + (x.profit < 0 ? 'neg' : '') + '">' + fmt$(x.profit) + '</b></span><span class="hint">' + ALLOCK.map(a => a[1].replace(/（.*）/, '') + ' ' + fmt$(x.c[a[0]])).join(' · ') + '</span><button class="pill" data-act="sub" data-v="alloc">點樣攤</button></div>';
}
['bzRepair', 'bzUsed', 'bzB2B', 'bzRemote', 'bzRetail'].forEach((fn, i) => { const f0 = window[fn], k = ['repair', 'used', 'b2b', 'remote', 'retail'][i]; window[fn] = function () { return streamSum(k) + f0(); }; });
