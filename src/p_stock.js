/* p_stock: 零件倉。存貨係遊戲層嘅嘢，金錢點同引擎對數：
   - 入貨即時用 oneOff 畀錢（現金先出）。
   - 引擎每週照計零件成本（當係即買即用）；所以用咗一件存貨，就喺 G.s.oneoff 加返件貨嘅成本，唔會計兩次。
   - 冇貨嘅單要等零件（聽日到）；每週「有貨比率」寫入 G.s.stockCover，引擎用嚟調整「等零件等到走」嘅客。 */
const SKUS = [
  { id: 'ipbatt', name: '曉光手機電池', cost: 130, par: 8, grade: 1 },
  { id: 'ipscr', name: '曉光手機螢幕', cost: 380, par: 6, grade: 1 },
  { id: 'anbatt', name: '其他牌子手機電池', cost: 110, par: 4, grade: 1 },
  { id: 'anscr', name: '其他牌子手機螢幕', cost: 460, par: 3, grade: 1 },
  { id: 'flex', name: '尾插、鏡頭、聽筒排線', cost: 70, par: 5 },
  { id: 'backgl', name: '手機後蓋玻璃', cost: 120, par: 3 },
  { id: 'tabscr', name: '平板螢幕', cost: 430, par: 2, grade: 1 },
  { id: 'tabbatt', name: '平板電池', cost: 180, par: 2, grade: 1 },
  { id: 'ssd', name: 'SSD 512GB', cost: 290, par: 3 },
  { id: 'ram', name: 'RAM 8GB', cost: 170, par: 3 },
  { id: 'paste', name: '散熱膏同防水膠', cost: 25, par: 10 }
];
/* 手提電腦專用零件：按機款分，唔備貨（par 0），有單先訂。部分顯示屏同鍵盤幾款機通用 */
const LAPS = {
  b14: { n: '公文包 B14', lcd: 'lcd14', kb: 'kbA', f: 1 },
  pavi: { n: '蘭亭 Pavi 14', lcd: 'lcd14', kb: 'kbA', f: 0.9 },
  vista: { n: '山嵐 Vista 15', lcd: 'lcd156', kb: 'kb15', f: 1 },
  blaze: { n: '烈焰 Blaze 5', lcd: 'lcd156g', kb: 'kbBlaze', f: 1.25 },
  book: { n: '曉光 Book Air', lcd: 'lcd133', kb: 'kbBook', f: 1.7 }
};
function lapSeries(dev) { return /Book/.test(dev) ? 'book' : /Blaze|烈焰/.test(dev) ? 'blaze' : /Vista/.test(dev) ? 'vista' : /Pavi/.test(dev) ? 'pavi' : 'b14'; }
SKUS.push(
  { id: 'lcd14', name: '顯示屏 14 吋 30 針（公文包 B14、蘭亭 Pavi 14 通用）', cost: 520, par: 0, lap: 1 },
  { id: 'lcd156', name: '顯示屏 15.6 吋 30 針（山嵐 Vista 15）', cost: 560, par: 0, lap: 1 },
  { id: 'lcd156g', name: '顯示屏 15.6 吋 144Hz 40 針（烈焰 Blaze 5）', cost: 780, par: 0, lap: 1 },
  { id: 'lcd133', name: '顯示屏 13.3 吋（曉光 Book Air）', cost: 1150, par: 0, lap: 1 },
  { id: 'kbA', name: '鍵盤 A 款（公文包 B14、蘭亭 Pavi 14 通用）', cost: 220, par: 0, lap: 1 },
  { id: 'kb15', name: '鍵盤 15 吋連數字鍵（山嵐 Vista 15）', cost: 240, par: 0, lap: 1 },
  { id: 'kbBlaze', name: '背光鍵盤（烈焰 Blaze 5）', cost: 380, par: 0, lap: 1 },
  { id: 'kbBook', name: '鍵盤（曉光 Book Air）', cost: 520, par: 0, lap: 1 });
Object.keys(LAPS).forEach(k => [['A', 320, '屏背'], ['B', 90, '屏框'], ['C', 480, '鍵盤面'], ['D', 260, '機底']].forEach(x => SKUS.push({ id: 'sh' + x[0] + '_' + k, name: LAPS[k].n + ' ' + x[0] + ' 殼（' + x[2] + '）', cost: Math.round(x[1] * LAPS[k].f / 10) * 10, par: 0, lap: 1 })));
/* v0.8 手提電腦零件維修、平板、桌面機用嘅零件。按機款分嘅唔備貨（有單先訂）；通用嘅有少量安全量 */
SKUS.push({ id: 'lwifi', name: 'WiFi 網卡 M.2 2230', cost: 120, par: 2 }, { id: 'lusbc', name: 'USB-C 母座（焊接用）', cost: 15, par: 6 }, { id: 'liob', name: '手提電腦接口細板（USB-A＋耳機口，按機款訂）', cost: 110, par: 0, lap: 1 }, { id: 'lpwr', name: '手提電腦開機鍵細板（按機款訂）', cost: 90, par: 0, lap: 1 },
  { id: 'psu', name: '桌面機火牛 650W', cost: 420, par: 1 }, { id: 'gpu', name: '桌面機顯示卡（按客人要求訂）', cost: 1800, par: 0, lap: 1 });
Object.keys(LAPS).forEach(k => [['lbatt', 380, '電池', 1], ['ltpad', 260, '觸控板', 0], ['lspk', 130, '喇叭', 0], ['lhinge', 190, '轉軸', 0]].forEach(x => SKUS.push({ id: x[0] + '_' + k, name: LAPS[k].n + ' ' + x[2], cost: Math.round(x[1] * LAPS[k].f / 10) * 10, par: 0, lap: 1, grade: x[3] })));
const SKU = {}; SKUS.forEach(k => SKU[k.id] = k);
/* v1.9.1 建議安全量要夠頂到下一批貨到：網上（五至十日到）比深水埗（聽日到）多備，乘 (1 + (最快到貨日數 − 1) ÷ 6) */
function leadPar() { const S = typeof rlSup === 'function' ? rlSup() : null; return S ? 1 + (S.lead[0] - 1) / 6 : 1; }
function skuPar(id) { return SKU[id].lap ? lapPar(id) : Math.ceil(SKU[id].par * (G.s && G.s.loc ? G.s.loc.walk : SCEN[G.sc].walk) / 62 * leadPar()); }
/* v1.6.4 手提電腦機款零件自動備貨：
   - 零件崗位 L2：AI 睇預約（未來三個營業日），未有貨嘅機款零件即刻幫張單訂，客人到之前到貨。
   - 零件崗位 L3：再按近四週需求，常用嘅機款零件自動保持少量存貨（每週平均 × 1.5，最多 4 件；四週少過 2 件唔備）。
   玩家可以喺零件倉關（G.autoStock = false）。顯示卡按客人要求訂，唔自動備。 */
function lapDem4(id) { return (G.demH || []).slice(-4).reduce((a, w) => a + (w[id] || 0), 0); }
function lapPar(id) { if (id === 'gpu' || G.autoStock === false || !G.s || lvlOf(G.s, 'parts') < 3) return 0; const d = lapDem4(id); return d < 2 ? 0 : Math.min(4, Math.ceil(d / 4 * 1.5)); }
function isBooked(t) { const h = G.wk || {}, sh = clamp((h.booked || 0) / Math.max(1, h.arrive || 1), 0.3, 0.9); return (t.id * 2654435761 % 1000) / 1000 < sh; }
/* L2：預約單預先訂料（唔使畀錢，同其他幫單訂嘅零件一樣，成本由引擎計） */
function preOrder() {
  if (G.autoStock === false || lvlOf(G.s, 'parts') < 2) return 0;
  const free = {}, lim = nextOpenDay(nextOpenDay(nextOpenDay(G.day))); let n = 0;
  G.tickets.filter(t => t.st === 'due' && t.day > G.day && t.day <= lim && !t.preo && !t.part && !t.biz && isBooked(t)).sort((a, b) => a.day - b.day).forEach(t => {
    const ids = skusFor(t).filter(id => SKU[id].lap && id !== 'gpu'); if (!ids.length) return; t.preo = 1; t.got = t.got || {};
    ids.forEach(id => { if (free[id] === undefined) free[id] = G.stock[id].q + onOrder(id) ; if (free[id] > 0) { free[id]--; return; }
      if (G.orders.some(o => o.tid === t.id && o.id === id)) return; const d1 = nextOpenDay(G.day), bad = (t.id * 7919 % 100) < 1;
      G.orders.push({ id: id, qty: 1, day: bad ? nextOpenDay(d1) : d1, tid: t.id, pre: 1 }); n++; });
  });
  if (n) glog('倉存', '零件崗位 AI 睇預約：預先幫 ' + n + ' 件機款零件落單，客人到之前到貨。');
  return n;
}
/* 零件等級：A 原裝品質（貴六成）、B 副廠、C 拆機件（平四成半，返修最多） */
function skuCost(id) { return Math.round(SKU[id].cost * (SKU[id].grade ? (G.s.grade === 'A' ? 1.6 : G.s.grade === 'C' ? 0.55 : 1) : 1)); }
/* 一張單要用邊幾件零件（多項維修會有幾件） */
function skusFor(t) {
  const ip = /曉光/.test(t.dev), L = lapSeries(t.dev), out = [];
  (t.jobs && t.jobs.length ? t.jobs : [t.sub]).forEach(j => {
    const id = j === 'battery' ? (ip ? 'ipbatt' : 'anbatt') : j === 'screen' ? (ip ? 'ipscr' : 'anscr') : j === 'backglass' ? 'backgl' : j === 'water' || j === 'clean' ? 'paste'
      : j === 'lapscreen' ? LAPS[L].lcd : j === 'lapkbx' ? LAPS[L].kb : j === 'shA' || j === 'shB' || j === 'shC' ? 'sh' + j[2] + '_' + L : j === 'lapshell' ? 'shD_' + L
      : j === 'part' ? (t.id % 2 ? 'ssd' : 'ram') : j === 'lssd' ? 'ssd' : j === 'lram' ? 'ram' : j === 'lwifi' ? 'lwifi' : j === 'lusbc' ? 'lusbc' : j === 'lusba' || j === 'ljack' ? 'liob' : j === 'lpwr' ? 'lpwr' : j === 'lbatt' || j === 'ltpad' || j === 'lspk' || j === 'lhinge' ? j + '_' + L : j === 'pcpsu' ? 'psu' : j === 'pcgpu' ? 'gpu' : j === 'tport' ? 'flex' : j === 'tbatt' ? 'tabbatt' : t.cat === 'tablet' ? 'tabscr' : t.cat === 'phoneSmall' ? 'flex' : null;
    if (id && out.indexOf(id) < 0) out.push(id);
  });
  return out;
}
function skuFor(t) { return skusFor(t)[0] || null; }
function partsMissing(t) { const g = t.got || {}; return t.part ? [] : skusFor(t).filter(id => !g[id] && G.stock[id].q <= 0); }
function ensureStock() {
  /* 舊存檔冇新加嘅貨品，要補返 */
  const q0 = k => k.par ? Math.max(1, Math.round(skuPar(k.id) * 0.6)) : 0;
  if (G.stock) { SKUS.forEach(k => { if (!G.stock[k.id]) G.stock[k.id] = { q: q0(k), used: 0 }; }); return; }
  G.stock = {}; SKUS.forEach(k => { G.stock[k.id] = { q: q0(k), used: 0 }; });
  G.orders = []; G.wkNeed = 0; G.wkHad = 0; G.stockDay = -1;
}
function nextOpenDay(d) { d++; while (!isOpenDay(d)) d++; return d; }
function onOrder(id) { return G.orders.filter(o => o.id === id && !o.tid).reduce((a, o) => a + o.qty, 0); }
function stockLow() { return SKUS.filter(k => k.par && G.stock[k.id].q + onOrder(k.id) < skuPar(k.id) * 0.5); }
function stockValue() { return SKUS.reduce((a, k) => a + G.stock[k.id].q * skuCost(k.id), 0); }
function orderStock(id, qty, auto) {
  const cost = qty * skuCost(id); if (qty <= 0) return false; if (cashNow() < cost) { G._buyWhy = '現金唔夠：' + SKU[id].name + ' ×' + qty + ' 要 ' + fmt$(Math.round(cost)) + '，手頭得 ' + fmt$(Math.round(cashNow())) + '。'; return false; }
  oneOff(G.s, -cost, '入貨：' + SKU[id].name + ' ×' + qty);
  G.orders.push({ id: id, qty: qty, day: nextOpenDay(G.day) });
  if (!auto) glog('倉存', '落單入貨：' + SKU[id].name + ' ×' + qty + '，' + fmt$(cost) + '，下個營業日到。');
  return true;
}
function restockCost() { return SKUS.reduce((a, k) => a + Math.max(0, skuPar(k.id) - G.stock[k.id].q - onOrder(k.id)) * (typeof skuBuyCost === 'function' ? skuBuyCost(k.id) : skuCost(k.id)), 0); }
function restockAll(auto) { let n = 0, c = 0, fail = 0; G._buyWhy = ''; SKUS.forEach(k => { const q = skuPar(k.id) - G.stock[k.id].q - onOrder(k.id); if (q <= 0) return; const c0 = typeof skuBuyCost === 'function' ? skuBuyCost(k.id) : skuCost(k.id); if (orderStock(k.id, q, 1)) { n++; c += q * c0; } else fail++; }); G._restockFail = fail; if (n) glog('倉存', (auto ? '零件崗位 L3 自動補貨：' : '補貨到安全量：') + n + ' 款，共 ' + fmt$(c) + '，下個營業日到。', !auto); return n; }
/* 開工前攞零件。有貨回傳 true；冇貨就幫客訂一件，張單變「等零件」 */
function takePart(t) {
  const ids = skusFor(t); if (!ids.length || (t.part && !t.preo)) return true;
  if (!t.asked) { t.asked = 1; G.wkNeed++; t.inStock = ids.every(id => (t.got || {})[id] || G.stock[id].q > 0); if (t.inStock) G.wkHad++; G.dem = G.dem || {}; ids.forEach(id => { G.dem[id] = (G.dem[id] || 0) + 1; }); }
  if (t.part) return true;
  t.got = t.got || {}; let miss = 0;
  ids.forEach(id => {
    if (t.got[id]) return; const s = G.stock[id];
    if (s.q > 0) { s.q--; s.used++; t.got[id] = 1; G.s.oneoff += skuCost(id); ooAdd(G.s, 'stock', skuCost(id)); }
    else { miss++; if (!G.orders.some(o => o.tid === t.id && o.id === id)) {
      /* 按機款訂嘅零件容易訂錯料號：人手查約 8%，部署咗「零件同庫存」AI 第 2 級約 1%。訂錯要遲多一個營業日 */
      const bad = SKU[id].lap && (t.id * 7919 % 100) < (G.s.ai.parts.lvl >= 2 ? 1 : 8), d1 = nextOpenDay(G.day);
      if (bad && !t.wrongPart) { t.wrongPart = 1; glog('庫存', '#' + t.id + ' ' + t.dev + '：' + SKU[id].name + ' 訂錯料號，要退換，遲多一個營業日。' + (G.s.ai.parts.lvl >= 2 ? '' : '部署「零件同庫存」AI 可以自動對機款同料號。'), 1); }
      G.orders.push({ id: id, qty: 1, day: bad ? nextOpenDay(d1) : d1, tid: t.id }); } }
  });
  if (!miss) { t.part = 1; return true; }
  t.st = 'wait'; return false;
}
function stockTick() {
  ensureStock();
  for (let i = G.orders.length - 1; i >= 0; i--) {
    const o = G.orders[i]; if (o.day > G.day || G.t < OPEN + 20) continue;
    G.orders.splice(i, 1);
    if (o.tid) { const t = G.tickets.find(x => x.id === o.tid); if (t) { t.got = t.got || {}; t.got[o.id] = 1; if (!G.orders.some(x => x.tid === t.id)) { t.part = 1; if (t.st === 'wait') t.st = 'queue'; } } }
    else G.stock[o.id].q += o.qty;
  }
  if (G.stockDay !== G.day && G.t >= OPEN) {
    G.stockDay = G.day; const lv = G.s.ai.parts.lvl, low = stockLow();
    if (lv >= 2) preOrder();
    if (lv >= 3) restockAll(1);
    else if (lv >= 2 && low.length) glog('倉存', '零件崗位提示：' + low.length + ' 款零件低過安全量一半（' + low.slice(0, 3).map(k => k.name).join('、') + '）。去零件倉落單。', 1);
  }
}
function stockWeek() { ensureStock(); (G.demH = G.demH || []).push(G.dem || {}); if (G.demH.length > 8) G.demH.shift(); G.dem = {}; G.s.stockCover = G.wkNeed > 3 ? G.wkHad / G.wkNeed : 0.5; G.lastCover = G.wkNeed > 3 ? G.wkHad / G.wkNeed : null; G.wkNeed = 0; G.wkHad = 0; SKUS.forEach(k => G.stock[k.id].used = 0); }
/* v1.7.2 零件倉頂：講清楚邊級「零件同庫存」AI 做到咩自動補貨，直接有升級掣 */
function partsAIBox() {
  const d = DEPT.parts, a = G.s.ai.parts, lv = a.lvl, pl = a.p ? a.p.lvl : 0, on = G.autoStock !== false;
  const F = [[2, '低過安全量每朝提你'], [2, '預約單要用嘅手提電腦機款零件，客人到之前預先訂'], [3, '每朝自動補到安全量（唔使撳）'], [3, '常用機款零件按近四週用量自動備少量']];
  let o = '<div class="pabox"><div class="pah"><b>自動補貨要靠 AI 崗位「' + d.seal + ' ' + d.name + '」</b><span class="tag">' + (lv ? (aiReal('parts') ? 'AI L' : '工具 L') + lv : '未用') + (pl ? ' · L' + pl + ' 部署中' : '') + '</span></div><ul>' +
    F.map(f => { const ok = lv >= f[0]; return '<li class="' + (ok ? 'ok' : 'no') + '"><i>' + (ok ? '已有' : 'L' + f[0]) + '</i>' + f[1] + '</li>'; }).join('') + '</ul><div class="pab">';
  const cur = Math.max(lv, pl);
  [2, 3].filter(l => l > cur).forEach(l => { const c = buildCost('parts', cur, l); o += '<button class="pill' + (l === 3 ? ' pri' : '') + '" data-act="deploy" data-v="parts:' + l + '"' + (cashNow() >= c ? '' : ' disabled') + '>升「' + d.name + '」L' + l + ' · ' + fmt$(c) + '</button>'; });
  o += '<button class="pill" data-act="goto" data-v="parts">睇崗位詳情</button>';
  if (lv >= 2) o += '<span class="seg"><button data-act="autoStock" data-v="1" aria-pressed="' + on + '">機款零件自動備貨：開</button><button data-act="autoStock" data-v="0" aria-pressed="' + !on + '">關</button></span>';
  return o + '</div>' + (pl ? '<p class="hint">L' + pl + ' 第 ' + a.p.ready + ' 週上線。</p>' : '') + '</div>';
}
