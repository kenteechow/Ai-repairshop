/* =====================================================================
   v1.9.21 零件倉「捨棄」：入多咗貨可以撤回或者清走
   用戶原話：「再在零件倉那裏，設置一個捨棄的按鈕，防止不小心入太多貨」
   四個做法（全部係遊戲設定嘅估算）：
   - 取消未到嘅貨：在途單（唔包幫客訂、預約預訂）退返九成（一成係取消手續費）
   - 退返供應商：到貨 7 日內、未用嘅貨，退返八成（兩成退貨費同運費）
   - 平賣：收返入貨價一半（同舊「平賣」一樣）
   - 直接棄置：冇錢收返，即刻騰位
   錢點計：入貨嗰陣已經 oneOff 畀咗錢（用一件先回撥成本），所以捨棄只係收返退款，唔使再扣。
   ===================================================================== */
const DROP_CANCEL = 0.9, DROP_RETURN = 0.8, DROP_SELL = 0.5, DROP_DAYS = 7;
function dropEnsure() { G.recv = G.recv || []; }
/* 記低每張單畀咗幾多錢一件，同埋幾時到貨 */
const orderStock0d = orderStock;
orderStock = function (id, qty, auto) {
  const n = G.orders.length, r = orderStock0d(id, qty, auto);
  if (r && G.orders.length > n) { const o = G.orders[G.orders.length - 1]; if (!o.tid && o.pc == null) { o.pc = skuBuyCost(id); o.at = G.day; } if (!auto && !o.tid) toast('落咗單：' + SKU[id].name + ' ×' + qty + '。入多咗可以撳嗰行嘅「捨棄」取消（未到貨退九成）。'); }
  return r;
};
const stockTick0d = stockTick;
stockTick = function () {
  const before = G.orders.filter(o => !o.tid); stockTick0d(); dropEnsure();
  before.forEach(o => { if (G.orders.indexOf(o) >= 0) return; G.recv.push({ id: o.id, qty: o.qty, left: o.qty, day: G.day, pc: o.pc != null ? o.pc : skuBuyCost(o.id) }); });
  G.recv = G.recv.filter(x => G.day - x.day <= 30 && x.left > 0);
};
function dropOrders(id) { return G.orders.filter(o => o.id === id && !o.tid && !o.pre); }
function dropCanCancel(id) { return dropOrders(id).reduce((a, o) => a + o.qty, 0); }
function dropRecent(id) { dropEnsure(); return G.recv.filter(x => x.id === id && G.day - x.day <= DROP_DAYS && x.left > 0); }
function dropCanReturn(id) { const s = G.stock[id]; return Math.min(s ? s.q : 0, dropRecent(id).reduce((a, x) => a + x.left, 0)); }
/* 預覽每個做法捨棄 q 件收返幾多錢 */
function dropValue(id, how, q) {
  if (how === 'cancel') { let left = q, v = 0; dropOrders(id).slice().reverse().forEach(o => { const k = Math.min(left, o.qty); v += k * (o.pc != null ? o.pc : skuBuyCost(id)) * DROP_CANCEL; left -= k; }); return Math.round(v); }
  if (how === 'return') { let left = q, v = 0; dropRecent(id).slice().reverse().forEach(x => { const k = Math.min(left, x.left); v += k * x.pc * DROP_RETURN; left -= k; }); return Math.round(v); }
  if (how === 'sell') return Math.round(q * skuCost(id) * DROP_SELL);
  return 0;
}
function dropMax(id, how) { const s = G.stock[id]; return how === 'cancel' ? dropCanCancel(id) : how === 'return' ? dropCanReturn(id) : (s ? s.q : 0); }
/* 由倉入面拎走 q 件：棄置同退貨先拎次貨，平賣先拎好貨 */
function dropTake(id, q, badFirst) { const s = G.stock[id]; s.bad = s.bad || 0; const nb = badFirst ? Math.min(s.bad, q) : Math.max(0, q - (s.q - s.bad)); s.q -= q; s.bad = Math.max(0, Math.min(s.q, s.bad - nb)); }
function dropDo(id, how, q) {
  q = Math.min(q, dropMax(id, how)); if (q <= 0) return 0; const nm = SKU[id].name, v = dropValue(id, how, q);
  if (how === 'cancel') {
    let left = q; for (let i = G.orders.length - 1; i >= 0 && left > 0; i--) { const o = G.orders[i]; if (o.id !== id || o.tid || o.pre) continue; const k = Math.min(left, o.qty); o.qty -= k; left -= k; if (!o.qty) G.orders.splice(i, 1); }
    if (v) oneOff(G.s, v, '入貨退款（取消未到嘅單）：' + nm + ' ×' + q);
    glog('倉存', '取消咗未到嘅貨：' + nm + ' ×' + q + '，退返 ' + fmt$(v) + '（扣一成手續費）。');
  } else if (how === 'return') {
    let left = q; dropRecent(id).slice().reverse().forEach(x => { const k = Math.min(left, x.left); x.left -= k; left -= k; }); dropTake(id, q, true);
    if (v) oneOff(G.s, v, '入貨退款（退返供應商）：' + nm + ' ×' + q);
    glog('倉存', '退返供應商：' + nm + ' ×' + q + '，收返 ' + fmt$(v) + '（扣兩成退貨費）。');
  } else if (how === 'sell') {
    dropTake(id, q, false); if (v) oneOff(G.s, v, '零件平賣清倉：' + nm + ' ×' + q);
    glog('倉存', '平賣咗 ' + nm + ' ×' + q + '，收返 ' + fmt$(v) + '。');
  } else {
    dropTake(id, q, true); glog('倉存', '棄置咗 ' + nm + ' ×' + q + '，冇錢收返。');
  }
  return q;
}
const DROPH = [
  ['cancel', '取消未到嘅貨', '未到貨嘅單（唔包幫客訂嘅料），退返九成。'],
  ['return', '退返供應商', '到貨 ' + DROP_DAYS + ' 日內、未用嘅貨，退返八成。'],
  ['sell', '平賣', '賣畀同行或者回收，收返入貨價一半。'],
  ['bin', '直接棄置', '冇錢收返，即刻騰出倉位。']
];
function dropHTML(id) {
  const s = G.stock[id], par = skuPar(id), oo = onOrder(id), extra = Math.max(0, s.q + oo - par), c = skuBuyCost(id);
  let h = '<h2>捨棄：' + SKU[id].name + '</h2><div class="kcs">' + kcard('倉入面', s.q + ' 件', s.bad ? '其中 ' + s.bad + ' 件次貨' : '') + kcard('未到貨', oo + ' 件', dropCanCancel(id) < oo ? '幫客訂嘅唔計' : '') + kcard('目標', par + ' 件', '') + kcard('多過目標', extra + ' 件', '', extra ? 'bad' : '') + '</div>';
  h += '<div class="dropl">' + DROPH.map(d => {
    const mx = dropMax(id, d[0]), Q = [1, 5].filter(q => q <= mx); if (extra > 0 && extra <= mx && Q.indexOf(extra) < 0) Q.push(extra); if (mx > 0 && Q.indexOf(mx) < 0) Q.push(mx);
    const why = mx ? '' : d[0] === 'cancel' ? '冇未到嘅貨' : d[0] === 'return' ? '冇 ' + DROP_DAYS + ' 日內到嘅貨' : '倉入面冇貨';
    return '<div class="dropr' + (mx ? '' : ' off') + '"><div><b>' + d[1] + '</b><small>' + d[2] + (mx ? ' 最多 ' + mx + ' 件。' : '') + '</small></div><div class="dropb">' +
      (mx ? Q.map(q => '<button class="mini' + (d[0] === 'bin' ? ' warnb' : '') + '" data-act="dropDo" data-v="' + id + ':' + d[0] + ':' + q + '" title="' + (d[0] === 'bin' ? '冇錢收返' : '收返 ' + fmt$(dropValue(id, d[0], q))) + '">' + (q === extra && extra !== mx ? '減到目標 ' : q === mx && q > 5 ? '全部 ' : '') + q + ' 件' + (d[0] === 'bin' ? '' : ' · ' + fmt$(dropValue(id, d[0], q))) + '</button>').join('') : '<span class="hint">' + why + '</span>') + '</div></div>';
  }).join('') + '</div>';
  h += '<p class="hint">入貨價每件約 ' + fmt$(Math.round(c)) + '。退款同手續費比例係遊戲估算；真實要睇供應商條款。撳錯入多咗貨，先揀「取消未到嘅貨」最抵。</p><div class="mcol"><button class="pill" data-act="mclose">完成</button></div>';
  return h;
}
ACT.dropSku = v => { modal(dropHTML(v)); };
ACT.dropDo = v => { const p = v.split(':'), n = dropDo(p[0], p[1], +p[2]); if (n) toast((DROPH.find(d => d[0] === p[1]) || [0, ''])[1] + '：' + SKU[p[0]].name + ' ×' + n + '。'); if (UIC) delete UIC.panel; modal(dropHTML(p[0])); };
/* 零件表每行加「捨棄」掣（有貨或者有未到貨先撳得） */
const skuRow0d = skuRow;
skuRow = function (k, cash) {
  const r = skuRow0d(k, cash), s = G.stock[k.id], can = s.q > 0 || dropCanCancel(k.id) > 0;
  const b = '<button class="mini dropbtn" data-act="dropSku" data-v="' + k.id + '"' + (can ? '' : ' disabled') + ' title="' + (can ? '取消未到嘅貨、退貨、平賣或者棄置' : '冇貨可以捨棄') + '">捨棄</button>';
  const i = r.lastIndexOf('</td></tr>'); return i < 0 ? r : r.slice(0, i) + b + r.slice(i);
};
const invHTML0d = invHTML;
invHTML = function () { return invHTML0d().replace('<th>入貨</th>', () => '<th>入貨／捨棄</th>'); };
