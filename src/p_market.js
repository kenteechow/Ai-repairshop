/* p_market（v1.7.0）：二手機同散裝機嘅市場事件、自動入貨、折價。
   - 市場事件（新遊戲、AI 模型、中小企資助、開學、新手機、企業批量）令某類貨好賣一段時間；熱潮過咗會淡三個星期，買多咗賣唔切就要折價。
   - 自動入貨：回收 AI L2 起，按你定嘅目標補貨；L3 再跟事件自動加減。
   - 折價：策略（慢／中／快）或者逐件減價、清貨、拆零件。所有機率同金額係示範估算。 */
const MKT = [
  { id: 'game', n: '新遊戲《星海裂變》推出', d: '打機散裝機同手提電腦多人搵', mul: { game: 2.5, laptop: 1.3 }, wk: [4, 6] },
  { id: 'aimodel', n: '新開源 AI 模型可以喺自己電腦行', d: '有顯示卡嘅打機機同桌面機好搶手', mul: { game: 2.2, pc: 1.6 }, wk: [3, 5] },
  { id: 'sme', n: '中小企數碼化資助開咗新一期', d: '小公司添置文書機同手提電腦', mul: { office: 2.5, laptop: 1.5, pc: 1.4 }, wk: [4, 6] },
  { id: 'school', n: '開學前換機潮', d: '學生搵平價手提電腦同平板', mul: { laptop: 1.8, tablet: 1.8 }, wk: [3, 4] },
  { id: 'phone', n: '新手機推出', d: '好多人賣舊機換新：二手手機入貨平一成半，但賣價都跌一成', mul: { phone: 1.3 }, price: { phone: 0.9 }, buy: { phone: 0.85 }, wk: [3, 5] },
  { id: 'corp', n: '有公司洽談一次過買文書機', d: '佢哋要一批文書散裝機，三個星期內交貨', bulk: { key: 'office', n: [6, 10], price: 0.93 }, wk: [3, 3] }
];
const MKTK = { phone: '二手手機', laptop: '二手手提電腦', tablet: '二手平板', pc: '二手桌面機', office: '文書散裝機', game: '打機散裝機' };
function itKey(it) { return it.bld ? (/打機/.test(it.n) ? 'game' : 'office') : it.kind; }
function tkKey(t) { return t.build || t.kind; }
function ensureMkt() { return G.mkt || (G.mkt = { cur: null, hang: null, bulk: null, last: null }); }
function mktEv() { const M = ensureMkt(); return M.cur ? MKT.find(e => e.id === M.cur.id) : null; }
function mktMul(it) { const M = ensureMkt(), e = mktEv(), k = itKey(it); let m = e && e.mul && e.mul[k] ? e.mul[k] : 1; if (M.hang && M.hang.keys.indexOf(k) >= 0) m *= 0.6; return m; }
function mktPrice(it) { const e = mktEv(), k = itKey(it); return e && e.price && e.price[k] ? e.price[k] : 1; }
function mktBuy(k) { const e = mktEv(); return e && e.buy && e.buy[k] ? e.buy[k] : 1; }
function cabMul() { const L = typeof ensureLay === 'function' ? ensureLay() : null; return !L ? 1 : L.cab <= 0 ? 0.85 : 1 + 0.06 * Math.min(3, L.cab - 1); }
function saleRatio(it, pm) { return it.clr ? it.clr / Math.max(1, it.mk) : pm * (it.disc || 1); }
function clrPrice(it) { return Math.round(Math.max(it.mk * 0.55, it.cost || 0) / 10) * 10; }
/* 折價策略 */
const MDP = [['slow', '慢：放八週後每週跌 3%'], ['mid', '中：四週減一成、八週減兩成'], ['fast', '快：三週減一成、六週清貨價']];
function mdApply(it, age) {
  const p = G.mdPol || 'slow';
  if (p === 'slow') { if (age > 8) it.mk = Math.round(it.mk * 0.97); return; }
  if (p === 'mid') { const d = age >= 8 ? 0.8 : age >= 4 ? 0.9 : 1; if (d < (it.disc || 1)) it.disc = d; return; }
  if (age >= 6 && !it.clr) it.clr = clrPrice(it); else if (age >= 3 && (it.disc || 1) > 0.9) it.disc = 0.9;
}
/* 每週開頭：事件開始、完結、熱潮後淡市 */
function marketWeek() {
  const M = ensureMkt(), w = G.s.week + 1;
  if (M.hang && w > M.hang.end) M.hang = null;
  if (M.cur && w > M.cur.end) { const e = MKT.find(x => x.id === M.cur.id); if (e.mul) M.hang = { keys: Object.keys(e.mul), end: w + 2, id: e.id }; glog('財務', '市場：「' + e.n + '」熱潮過咗' + (e.mul ? '，之後三個星期' + Object.keys(e.mul).map(k => MKTK[k]).join('、') + '會淡啲' : '') + '。', 1); M.cur = null; M.offer = null; }
  if (M.bulk && w > M.bulk.end) { const b = M.bulk; if (b.got < b.n) { G.s.rep = clamp(G.s.rep - 1, 5, 98); glog('財務', '企業批量單只交到 ' + b.got + ' / ' + b.n + ' 部，客戶唔滿意，口碑 -1。', 1); } else { G.s.rep = clamp(G.s.rep + 0.5, 5, 98); glog('財務', '企業批量單 ' + b.n + ' 部全部交齊，口碑 +0.5。', 1); } M.bulk = null; }
  if (!M.cur && !G.demo && w >= 5 && gr() < 0.12) {
    const L = MKT.filter(e => e.id !== M.last), e = L[Math.floor(gr() * L.length)], d = e.wk[0] + Math.floor(gr() * (e.wk[1] - e.wk[0] + 1));
    M.cur = { id: e.id, end: w + d - 1, start: w }; M.last = e.id;
    if (e.bulk) M.offer = { key: e.bulk.key, n: e.bulk.n[0] + Math.floor(gr() * (e.bulk.n[1] - e.bulk.n[0] + 1)), price: Math.round(BUILDS.find(b => b.id === e.bulk.key).sell * e.bulk.price / 10) * 10, end: w + d - 1 };
    glog('財務', '市場：' + e.n + '。' + e.d + '（約 ' + d + ' 個星期）。', 1); popPush('mkt', e.id);
  }
}
/* 每週貨架之後：企業批量交貨、自動入貨 */
function mktAfter() {
  const M = ensureMkt(), S0 = sstat();
  if (M.bulk) { (G.shelf || []).filter(it => it.st === 'list' && !it.eng && itKey(it) === M.bulk.key).forEach(it => { if (M.bulk.got >= M.bulk.n) return; it.st = 'sold'; it.sw = G.s.week; it.price = M.bulk.price; M.bulk.got++; oneOff(G.s, it.price, '售出：企業批量 ' + it.n); S0.sold++; S0.got += it.price; S0.wkGot += it.price; S0.wkSold++; }); }
  autoBuy();
}
const shelfWeek0 = shelfWeek;
shelfWeek = function () { shelfWeek0(); mktAfter(); };
const startWeek2 = startWeek;
startWeek = function () { if (G && G.s && G.s.week > 0) marketWeek(); return startWeek2(); };
/* 自動入貨 */
function ensureSA() { return G.saleAuto || (G.saleAuto = { on: false, tgt: { phone: 0, laptop: 0, tablet: 0, pc: 0, office: 0, game: 0 } }); }
function haveKey(k) { return (G.shelf || []).filter(it => it.st === 'list' && !it.eng && itKey(it) === k).length + G.tickets.filter(t => t.cat === 'sale' && t.st !== 'done' && tkKey(t) === k).length; }
function autoTgt(k) {
  const A = ensureSA(), t = A.tgt[k] || 0, M = ensureMkt(), e = mktEv(); if (!t || lvlOf(G.s, 'resale') < 3) return t;
  if (e && e.mul && e.mul[k]) return Math.ceil(t * Math.min(2, e.mul[k]));
  if (M.bulk && M.bulk.key === k) return t + (M.bulk.n - M.bulk.got);
  if (M.hang && M.hang.keys.indexOf(k) >= 0) return Math.floor(t / 2);
  return t;
}
function autoBuy() {
  const A = ensureSA(); if (!A.on || lvlOf(G.s, 'resale') < 2) return 0; const done = [];
  Object.keys(A.tgt).forEach(k => {
    const need = autoTgt(k) - haveKey(k); if (need <= 0) return;
    if (SALEK[k]) { const cost = Math.round(SALEK[k].buy * mktBuy(k)) * 5 + SALEK[k].parts * 5; if (cashNow() - cost < 50000) return; const r = buyLot(k); if (/入咗/.test(r)) done.push(MKTK[k] + ' 5 部'); else if (/倉滿/.test(r)) done.push(MKTK[k] + '（倉滿入唔到）'); }
    else { const b = BUILDS.find(x => x.id === k); let n = 0; for (let i = 0; i < Math.min(2, need); i++) { if (cashNow() - b.parts < 50000) break; const r = buyBuild(k); if (/零件/.test(r) && !/倉滿/.test(r)) n++; else break; } if (n) done.push(b.n + ' ' + n + ' 套'); }
  });
  if (done.length) glog('財務', 'AI 自動入貨：' + done.join('、') + '。', 1);
  return done.length;
}
/* 彈窗：市場事件 */
POPR.mkt = id => {
  const e = MKT.find(x => x.id === id), M = ensureMkt(); if (!e) return '';
  const rl = lvlOf(G.s, 'resale'), A = ensureSA(), of = M.offer;
  let h = '<h2>市場：' + e.n + '</h2><p>' + e.d + '。' + (e.mul ? '大約維持 ' + (M.cur && M.cur.id === id ? M.cur.end - M.cur.start + 1 : e.wk[0]) + ' 個星期；熱潮過咗之後三個星期，呢幾類貨會淡過平時。' : '') + '</p>';
  if (e.mul) h += '<p class="hint">受影響：' + Object.keys(e.mul).map(k => MKTK[k] + ' × ' + e.mul[k]).join('、') + (e.price ? '；賣價 ' + Object.keys(e.price).map(k => MKTK[k] + ' × ' + e.price[k]).join('、') : '') + '。可以趁機多入貨，但入多咗熱潮過咗賣唔切，就要折價。' + (rl >= 3 && A.on ? '回收 AI L3 自動入貨開咗：AI 會自動調高目標，熱潮過咗再調低。' : rl >= 2 ? '回收 AI L2 可以開自動入貨（固定目標）；L3 先會跟事件自動加減。' : '') + '</p>';
  if (of) h += '<p>佢哋想要 ' + of.n + ' 部文書散裝機，每部 ' + fmt$(of.price) + '（市價約 ' + fmt$(BUILDS.find(b => b.id === 'office').sell) + '），第 ' + of.end + ' 週之前交。交唔齊口碑 -1；交齊口碑 +0.5。每部零件 ' + fmt$(BUILDS.find(b => b.id === 'office').parts) + '，要自己砌（落手做或者交畀師傅）。</p><div class="mbtns"><button class="pill pri" data-act="mktBulk" data-v="1">接單</button><button class="pill" data-act="mktBulk" data-v="0">唔接</button></div>';
  else h += '<div class="mbtns"><button class="pill pri" data-act="mktGo">去二手同散裝機</button><button class="pill" data-act="popOk">知道</button></div>';
  return h;
};
ACT.mktBulk = v => { const M = ensureMkt(); if (v === '1' && M.offer) { M.bulk = Object.assign({ got: 0 }, M.offer); glog('財務', '接咗企業批量單：' + M.bulk.n + ' 部文書散裝機，每部 ' + fmt$(M.bulk.price) + '，第 ' + M.bulk.end + ' 週前交。上架嘅文書機會自動交貨。', 1); } M.offer = null; ACT.popOk(); };
ACT.mktGo = () => { ACT.popOk(); openPanel('stock', 'sale'); };
ACT.saleAuto = v => { const A = ensureSA(); if (v === 'on') A.on = !A.on; else { const p = v.split(':'); A.tgt[p[0]] = +p[1]; } };
ACT.mdPol = v => { G.mdPol = v; };
ACT.mkd = v => {
  const p = v.split(':'), it = (G.shelf || []).find(x => x.id === +p[0]); if (!it || it.st !== 'list') return;
  if (p[1] === 'd10') { it.disc = Math.round((it.disc || 1) * 0.9 * 100) / 100; toast(it.n + ' 減一成。'); }
  else if (p[1] === 'clr') { it.clr = clrPrice(it); toast(it.n + ' 清貨價 ' + fmt$(it.clr) + '。'); }
  else if (p[1] === 'undo') { it.disc = 1; it.clr = 0; }
  else if (p[1] === 'scrap') { const r = it.eng ? 0 : Math.round((it.cost || 0) * 0.2 / 10) * 10; it.st = 'gone'; G.shelf = G.shelf.filter(x => x !== it); if (r) oneOff(G.s, r, '二手貨拆零件回收：' + it.n); toast('拆咗做零件' + (r ? '，收返 ' + fmt$(r) : '') + '，騰出倉位。'); }
  it.price = it.clr || Math.round(it.mk * (G.salePM || 1) * (lvlOf(G.s, 'resale') >= 3 ? 1.03 : 1) * (it.disc || 1) * mktPrice(it) / 10) * 10;
};
function mktBanner() {
  const M = ensureMkt(), e = mktEv(); let o = '';
  if (e) o += '<div class="mktb on"><b>市場熱潮：' + e.n + '</b><span>' + e.d + '。' + (e.mul ? Object.keys(e.mul).map(k => MKTK[k] + ' × ' + e.mul[k]).join('、') + '。' : '') + '第 ' + M.cur.end + ' 週完。</span></div>';
  if (M.hang) o += '<div class="mktb hang"><b>熱潮過後淡市</b><span>' + M.hang.keys.map(k => MKTK[k]).join('、') + '需求 × 0.6，到第 ' + M.hang.end + ' 週。貨太多可以折價。</span></div>';
  if (M.bulk) o += '<div class="mktb on"><b>企業批量單</b><span>文書散裝機 ' + M.bulk.got + ' / ' + M.bulk.n + ' 部已交，每部 ' + fmt$(M.bulk.price) + '，第 ' + M.bulk.end + ' 週前交齊。</span></div>';
  return o || '<p class="hint">而家冇特別市況。新遊戲、AI 模型、中小企資助、開學、新手機推出、企業洽談，會令某類貨好賣一陣。</p>';
}
saleHTML = function () {
  const L = G.shelf || [], pm = G.salePM || 1, rl = lvlOf(G.s, 'resale'), A = ensureSA(), pol = G.mdPol || 'slow';
  const sg = '<span class="seg">' + [[0.95, '市價 95%'], [1, '市價'], [1.1, '市價 110%']].map(o => '<button data-act="salePM" data-v="' + o[0] + '" aria-pressed="' + (pm === o[0]) + '">' + o[1] + '</button>').join('') + '</span>';
  const ls = L.filter(x => x.st === 'list'), ref = G.tickets.filter(t => (t.cat === 'sale' || t.cat === 'resale') && t.st !== 'done');
  let o = mktBanner() + '<h4>入二手貨（一批五部）</h4><p class="hint">翻新零件每部：手機 $120、手提電腦 $180、平板 $100、桌面機 $150。一成機會有部係壞機（回收 L2 以上 AI 查序號，減到半成）。佔倉：手機半格、平板一格、手提電腦兩格、桌面機同散裝機四格。</p><div class="mcol">' +
    Object.keys(SALEK).map(k => { const K = SALEK[k], b = Math.round(K.buy * mktBuy(k)); return '<button class="pill" data-act="buyLot" data-v="' + k + '">' + K.n + ' × 5 · 入貨 ' + fmt$(b * 5) + (b < K.buy ? '（平咗）' : '') + ' · 每部賣約 ' + fmt$(Math.round(K.sell * mktPrice({ kind: k }))) + '</button>'; }).join('') + '</div>' +
    '<h4>網上買零件砌機賣</h4><div class="mcol">' + BUILDS.map(b => '<button class="pill" data-act="buyBuild" data-v="' + b.id + '">' + b.n + ' · 零件 ' + fmt$(b.parts) + ' · 市價約 ' + fmt$(b.sell) + '</button>').join('') + '</div>' +
    '<div class="prow"><span>放售價</span>' + sg + '</div><p class="hint">賣平啲快好多；貴一成要等耐好多。' + (rl >= 2 ? 'AI 寫放售文同查序號，賣得快啲。' : '') + (rl >= 3 ? 'AI 跟市價調價，幾個平台同步。' : '') + '多一個展示櫃，二手機賣得快少少。</p>';
  o += '<h4>自動入貨</h4>' + (rl < 2 ? '<p class="hint">部署「二手回收同翻新轉售」L2 先可以自動入貨（固定目標）；L3 會跟市場事件自動加減，熱潮過咗自動收細。</p>' :
    '<div class="prow"><span>自動入貨</span><span class="seg"><button data-act="saleAuto" data-v="on" aria-pressed="' + A.on + '">' + (A.on ? '開咗' : '關咗') + '</button></span><span class="hint">每週補到目標（放售加翻新中）；會留 $50,000 現金，倉滿就入唔到。' + (rl >= 3 ? 'L3：熱潮時目標自動加，淡市自動減半。' : '') + '</span></div>' +
    '<div class="hagt">' + Object.keys(MKTK).map(k => '<div class="hagr"><b>' + MKTK[k] + '</b><span class="seg">' + (SALEK[k] ? [0, 3, 5, 10] : [0, 1, 2, 3]).map(n => '<button data-act="saleAuto" data-v="' + k + ':' + n + '" aria-pressed="' + ((A.tgt[k] || 0) === n) + '">' + (n ? '保持 ' + n + ' 部' : '唔自動') + '</button>').join('') + '</span><span class="hint">而家 ' + haveKey(k) + ' 部' + (A.on && autoTgt(k) !== (A.tgt[k] || 0) ? '，AI 目標 ' + autoTgt(k) : '') + '</span></div>').join('') + '</div>');
  o += '<h4>折價</h4><div class="prow"><span class="seg">' + MDP.map(m => '<button data-act="mdPol" data-v="' + m[0] + '" aria-pressed="' + (pol === m[0]) + '">' + m[1] + '</button>').join('') + '</span></div><p class="hint">清貨價大約係入貨成本（冇成本嘅回收機用市價五成半）。貨放得耐會佔倉；拆零件就即刻騰位，只收返入貨價兩成。</p>';
  o += '<h4>貨架（' + ls.length + ' 部放售中，' + ref.length + ' 部翻新中）</h4>' +
    (L.length ? '<div class="tw"><table class="shelft"><tr><th>貨品</th><th>入貨</th><th>放售價</th><th>狀態</th><th></th></tr>' + L.slice().reverse().map(it => {
      const lst = it.st === 'list', age = G.s.week - it.wk, pr = it.price || Math.round(it.mk * pm);
      return '<tr><td>' + it.n + (it.eng ? ' <span class="chip">客人賣畀你</span>' : '') + (lst && mktMul(it) > 1 ? ' <span class="chip ai">熱賣</span>' : lst && mktMul(it) < 1 ? ' <span class="chip warn">淡市</span>' : '') + '</td><td>' + (it.eng ? '計入回收' : fmt$(it.cost)) + '</td><td>' + fmt$(pr) + (it.clr ? ' <span class="chip bad">清貨</span>' : it.disc && it.disc < 1 ? ' <span class="chip warn">' + Math.round(it.disc * 100) + '%</span>' : '') + (!it.eng && lst && pr < it.cost ? ' <span class="neg">蝕</span>' : '') + '</td><td>' + (lst ? '放售中（' + age + ' 週）' : it.ret ? '已售，有退貨' : '已售') + '</td><td>' +
        (lst ? '<button class="pill" data-act="mkd" data-v="' + it.id + ':d10">減一成</button><button class="pill" data-act="mkd" data-v="' + it.id + ':clr">清貨</button><button class="pill" data-act="mkd" data-v="' + it.id + ':scrap">拆零件</button>' + (it.disc < 1 || it.clr ? '<button class="pill" data-act="mkd" data-v="' + it.id + ':undo">還原</button>' : '') : '') + '</td></tr>';
    }).join('') + '</table></div>' : '<p class="hint">貨架未有嘢。</p>') + '<p class="hint">「客人賣畀你」嘅回收機，收入已經喺每週經營數字（回收崗位）計咗；自己入貨同砌機嘅，賣出先入帳。</p>';
  return o;
};
