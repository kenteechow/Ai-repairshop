/* =====================================================================
   v1.9.13 企業批量單：接咗之後喺遊戲畫面左邊出一個面板（p_aidown.js 之後載入）
   - 講明喺邊度採購（零件倉 → 二手同散裝機 → 入貨 → 網上買零件砌機「文書散裝機」），一撳落齊單。
   - 進度：已交、已上架等星期一交、砌緊、零件運送中、仲未落單；限期同仲有幾多日。
   交貨規則跟 p_market.js：每個星期一，貨架上嘅文書散裝機自動交畀客；第（限期）週開始之後就截數。
   ===================================================================== */
function bulkState() {
  const M = ensureMkt(), b = M.bulk; if (!b) return null;
  const B = BUILDS.find(x => x.id === b.key) || BUILDS[0];
  const shelf = (G.shelf || []).filter(it => it.st === 'list' && !it.eng && itKey(it) === b.key).length;
  const T = G.tickets.filter(t => t.cat === 'sale' && t.build === b.key && t.st !== 'done' && t.st !== 'gone');
  const ship = T.filter(t => t.st === 'due' && t.day > G.day).length, build = T.length - ship;
  const left = Math.max(0, b.n - b.got), onShelf = Math.min(left, shelf), inBuild = Math.min(left - onShelf, build), inShip = Math.min(left - onShelf - inBuild, ship);
  const need = Math.max(0, left - onShelf - inBuild - inShip), lastDay = (b.end - 1) * 7 - 1, daysLeft = lastDay - G.day + 1;
  return { b: b, B: B, left: left, onShelf: onShelf, inBuild: inBuild, inShip: inShip, need: need, daysLeft: daysLeft, lastWeek: b.end - 1, profit: b.price - B.parts };
}
function bulkHudHTML() {
  const S = bulkState(); if (!S) return '';
  const b = S.b, n = b.n, seg = (v, c, t) => v ? '<i class="' + c + '" style="width:' + (100 * v / n).toFixed(1) + '%" title="' + t + ' ' + v + ' 部"></i>' : '';
  const late = S.need && S.daysLeft < 3, done = !S.left;
  let o = '<div class="glass bulkp' + (G.bulkMin ? ' min' : '') + '"><div class="bkh"><b>企業批量單</b><span class="num">' + b.got + ' / ' + n + ' 部</span><button class="mini" data-act="corpMin">' + (G.bulkMin ? '展開' : '收埋') + '</button></div>';
  o += '<div class="bkbar">' + seg(b.got, 'got', '已交') + seg(S.onShelf, 'shelf', '已上架') + seg(S.inBuild, 'build', '砌緊') + seg(S.inShip, 'ship', '零件運送中') + '</div>';
  if (G.bulkMin) return o + '</div>';
  o += '<p class="bksub">' + S.B.n + ' · 每部 ' + fmt$(b.price) + '（零件 ' + fmt$(S.B.parts) + '，每部賺約 ' + fmt$(S.profit) + '）</p>';
  o += '<div class="bkl"><span><i class="got"></i>已交 ' + b.got + '</span><span><i class="shelf"></i>上架等交貨 ' + S.onShelf + '</span><span><i class="build"></i>砌緊／排隊砌 ' + S.inBuild + '</span><span><i class="ship"></i>零件運送中 ' + S.inShip + '</span><span class="' + (S.need ? 'warn' : '') + '"><i></i>未落單 ' + S.need + '</span></div>';
  o += '<p class="bkt' + (late ? ' neg' : '') + '">' + (done ? '已經交齊，等第 ' + b.end + ' 週結算（口碑 +0.5）。' : '要喺第 ' + S.lastWeek + ' 週完之前砌好上架（逢星期一自動交貨），仲有 ' + Math.max(0, S.daysLeft) + ' 日。' + (late ? '零件兩日先到，再要砌，未落單嗰啲好可能趕唔切。' : '')) + '交唔齊口碑 −1。</p>';
  {   /* v1.9.15 工作次序：老闆預設散客優先；趕交貨可以改商單優先 */
    const T = G.tickets.filter(t => t.biz && t.build === b.key && (t.st === 'queue' || t.st === 'work')), own = T.filter(t => t.who === 'owner').length;
    o += '<div class="bko"><span>你嘅次序</span>' + ordSeg('own', ordMode('owner')) + '</div><p class="bkt">' + (T.length ? '砌機單 ' + T.length + ' 張：你手上 ' + own + ' 張，師傅 ' + (T.length - own) + ' 張。' : '') + (ordMode('owner') === 'corp' ? '而家你先做商單，散客要等。' : '你先做散客單，冇散客先砌機。' + (late || (S.inBuild && S.daysLeft <= 3) ? '<b>限期就到，可以揀「商單優先」趕貨。</b>' : '')) + '</p>';
  }
  if (S.need) {
    const cash = cashNow(), can = Math.max(0, Math.min(S.need, Math.floor(cash / S.B.parts)));
    o += '<p class="bkw">喺邊度採購：<b>零件倉 → 二手同散裝機 → 入貨 →「網上買零件砌機」' + S.B.n + '</b>。每套零件 ' + fmt$(S.B.parts) + '，兩日後到，到咗會開一張砌機單（師傅砌，或者你落手做）。</p>';
    o += '<div class="bkb"><button class="pill pri" data-act="corpBuy"' + (can ? '' : ' disabled') + '>落單買 ' + (can || S.need) + ' 套零件 · ' + fmt$((can || S.need) * S.B.parts) + '</button><button class="pill" data-act="corpGo">去入貨頁</button></div>' + (can < S.need ? '<p class="bkt neg">現金只夠買 ' + can + ' 套。</p>' : '');
  } else if (!done) o += '<div class="bkb"><button class="pill" data-act="corpGo">去二手同散裝機</button></div>';
  return o + '</div>';
}
ACT.corpMin = () => { G.bulkMin = !G.bulkMin; };
ACT.corpGo = () => { G.saleTab = bulkState() && bulkState().need ? 'buy' : 'shelf'; openPanel('stock', 'sale'); };
ACT.corpBuy = () => {
  const S = bulkState(); if (!S || !S.need) return; let k = 0;
  let why = '';
  for (let i = 0; i < S.need; i++) { const n0 = G.tickets.length, m = buyBuild(S.B.id); if (G.tickets.length === n0) { why = m || '現金唔夠。'; break; } k++; }   /* 現金唔夠或者倉滿就停，講真原因 */
  toast((k ? '落咗單買 ' + k + ' 套' + S.B.n + '零件，兩日後到，到咗會開砌機單。' : '') + (why ? (k ? '其餘：' : '') + why : ''));
};
{
  const r0 = renderGameUI;
  renderGameUI = function () {
    const r = r0.apply(this, arguments);
    let el = document.getElementById('hud-bulk');
    if (!el) { el = document.createElement('div'); el.id = 'hud-bulk'; document.body.appendChild(el); }
    const h = MODE === 'game' && G && G.s && !G.demo ? bulkHudHTML() : '';
    setHTML('hud-bulk', h);
    if (h) { const tl = document.getElementById('hud-tl'), rc = tl && tl.getBoundingClientRect(); el.style.top = ((rc && rc.bottom) || 190) + 8 + 'px'; }
    return r;
  };
}
