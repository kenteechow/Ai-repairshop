/* p_space（v1.7.0）：舖位空間、工位、展示櫃、等候區、貨架同倉容量、迷你倉、搬舖。
   面積同租金係示範估算（香港 2026 年大約水平），唔係真實放租盤。 */
const FIXT = {
  bench: { n: '師傅工位', ft: 22, cost: 3000, d: '每個師傅（連你）一張工作枱' },
  desk: { n: '前台位', ft: 18, cost: 2500, d: '每個前台一個位' },
  cab: { n: '展示櫃', ft: 12, cost: 4000, d: '擺配件同二手機：多一個，配件收入同二手機賣得快啲' },
  seat: { n: '等候椅（兩位）', ft: 10, cost: 1200, d: '客人等陣有位坐；唔夠位客人體驗會跌' },
  rack: { n: '貨架', ft: 8, cost: 800, d: '每個 12 格倉位，放零件同二手貨' }
};
const FXO = ['bench', 'desk', 'cab', 'seat', 'rack'];
const LOCS = {
  mall70: { n: '深水埗電腦商場格仔舖', ft: 70, rent: 12000, walk: 62, util: 1500, ins: 300, dim: [4.2, 4], area: 'ssp', d: '人流靠商場，舖細租平' },
  up250: { n: '屋邨商場樓上舖', ft: 250, rent: 28000, walk: 104, util: 3000, ins: 600, dim: [7, 6], area: 'est', d: '街坊熟客多，人流普通' },
  street400: { n: '深水埗街舖（地舖）', ft: 400, rent: 58000, walk: 175, util: 4500, ins: 900, dim: [8.5, 7], area: 'ssp', d: '人流最多，租最貴' },
  mall600: { n: '旺角商場舖', ft: 600, rent: 55000, walk: 150, util: 6000, ins: 1200, dim: [10.5, 8], area: 'mk', d: '大舖，人流多，租貴' },
  ind800: { n: '觀塘工廈單位', ft: 800, rent: 20000, walk: 28, util: 3500, ins: 800, dim: [11, 9], area: 'kt', d: '平、大、可以做倉同企業單；冇乜行街客（工廈做零售要留意用途限制）' }
};
const LOC0 = { solo: 'mall70', community: 'up250', old: 'mall600', allai: 'up250' };
/* 租金係估算：參考香港迷你倉預繳半年平均月租（16 呎約 $720–800、35 呎約 $1,580–1,710、70 呎約 $3,090–3,330），大倉每呎平少少 */
const MINI = [{ n: '唔租', cap: 0, rent: 0 }, { n: '細迷你倉（約 25 呎）', cap: 40, rent: 900 }, { n: '大迷你倉（約 50 呎）', cap: 80, rent: 1500 }, { n: '特大迷你倉（約 100 呎）', cap: 160, rent: 4000 }, { n: '最大迷你倉（約 150 呎）', cap: 240, rent: 5600 }];
const RACKCAP = 12, LAYUSE = 0.7;   /* 七成面積可以擺嘢，其餘係通道同門口 */
function ensureLay() {
  if (G.lay) return G.lay;
  const sc = G.sc, adm = G.s.staff.filter(p => p.role === 'admin').length;
  const base = { solo: { cab: 1, seat: 0, rack: 1 }, community: { cab: 2, seat: 2, rack: 4 }, old: { cab: 4, seat: 4, rack: 8 }, allai: { cab: 2, seat: 2, rack: 4 } }[sc] || { cab: 1, seat: 1, rack: 2 };
  G.lay = Object.assign({ loc: LOC0[sc] || 'up250', bench: workers().length, desk: Math.min(adm, sc === 'old' ? 3 : 1), mini: 0 }, base);
  return G.lay;
}
function layLoc() { return LOCS[ensureLay().loc]; }
function layUsed(L) { L = L || ensureLay(); return FXO.reduce((a, k) => a + (L[k] || 0) * FIXT[k].ft, 0); }
function layCap(loc) { return Math.floor(LOCS[loc || ensureLay().loc].ft * LAYUSE); }
/* 每件貨佔幾多格 */
function skuSz(id) {
  if (/^lcd/.test(id) || id === 'psu' || id === 'gpu') return 1.2; if (/^kb/.test(id)) return 0.6; if (/^sh[ACD]_/.test(id)) return 1; if (/^shB_/.test(id)) return 0.4;
  if (/^lbatt|^ltpad|tabscr/.test(id)) return 0.4; if (/^lspk|^lhinge|ipscr|anscr|tabbatt|backgl/.test(id)) return 0.2; return 0.1;
}
const DEVSZ = { phone: 0.5, tablet: 1, laptop: 2, pc: 4 };
function itemSz(it) { return it.bld ? 4 : DEVSZ[it.kind] || 1; }
function storeCap() { const L = ensureLay(); return L.rack * RACKCAP + MINI[L.mini || 0].cap; }
/* v1.9.1 倉位分三樣：
   - 而家實際有幾多貨（storePhys）：零件存貨、放售中二手機、翻新緊嘅機。
   - 在途（storeIn）：落咗單未到，未佔實位。
   - 預計到貨時要幾多位（storeUsed／storeProj）：每款零件到第一批貨嗰日，按近四週用量估計舊貨用咗幾多，再加晒在途貨。入貨同減倉位都睇呢個數。
   在途貨唔會同已到貨重複計：貨到嗰下由在途轉入存貨。 */
function storeOther() { let u = 0; (G.shelf || []).forEach(it => { if (it.st === 'list') u += itemSz(it); }); G.tickets.forEach(t => { if ((t.cat === 'sale' || t.cat === 'resale') && t.st !== 'done' && t.st !== 'gone') u += t.build ? 4 : DEVSZ[t.kind] || 1; else if (t.nc && t.st === 'ready') u += 0.5; }); return u; }   /* 冇人取嘅機每部半格 */
function storePhys() { ensureStock(); let u = storeOther(); SKUS.forEach(k => { u += (G.stock[k.id].q || 0) * skuSz(k.id); }); return u; }
function storeIn() { return (G.orders || []).reduce((a, o) => a + (o.tid ? 0 : o.qty * skuSz(o.id)), 0); }
function skuRate(id) { const H = (G.demH || []).slice(-4); return H.length ? H.reduce((a, h) => a + (h[id] || 0), 0) / H.length : 0; }
function leadDays() { const S = typeof rlSup === 'function' ? rlSup() : null; return S ? S.lead[0] : 1; }
function openPerWeek() { let n = 0; for (let d = 0; d < 7; d++) if (isOpenDay(d)) n++; return Math.max(1, n); }
function storeProj(xid, xq, xd) {
  ensureStock(); let u = storeOther(); const pd = openPerWeek();
  SKUS.forEach(k => { const id = k.id, q = G.stock[id].q || 0; let oq = 0, first = 1e9;
    (G.orders || []).forEach(o => { if (o.tid || o.id !== id) return; oq += o.qty; first = Math.min(first, Math.max(0, o.day - G.day)); });
    if (id === xid) { oq += xq; first = Math.min(first, xd); }
    const use = oq ? Math.min(q, skuRate(id) * 0.8 * first / pd) : 0;
    u += (q - use + oq) * skuSz(id); });
  return u;
}
function storeUsed() { return storeProj(); }
function roomFor(sz) { return storeUsed() + sz <= storeCap() + 0.001; }
function roomForSku(id, qty) { return storeProj(id, qty, leadDays()) <= storeCap() + 0.001; }
function fullMsg() { return '倉滿（' + storeUsed().toFixed(0) + ' / ' + storeCap() + ' 格）：先清啲貨、加貨架或者租迷你倉。'; }
/* 入貨要有位：包住原本嘅入貨函數 */
const orderStock0 = orderStock;
orderStock = function (id, qty, auto) { if (!roomForSku(id, qty)) { let fit = 0; while (fit < qty && roomForSku(id, fit + 1)) fit++; G._buyWhy = '倉位唔夠：' + SKU[id].name + ' ×' + qty + ' 要 ' + (qty * skuSz(id)).toFixed(1) + ' 格；而家有貨 ' + storePhys().toFixed(0) + ' 格、在途 ' + storeIn().toFixed(0) + ' 格，按用量估到貨時約 ' + storeUsed().toFixed(0) + ' / ' + storeCap() + ' 格' + (fit > 0 ? '，最多再入 ' + fit + ' 件' : '') + '。先清啲貨、加貨架或者租迷你倉。'; if (!auto && typeof toast === 'function') toast(G._buyWhy); G.fullW = G.s.week; return false; } return orderStock0(id, qty, auto); };
/* v1.9.0 入貨掣：而家入唔入得到、點解（畀介面用） */
function buyBlock(id, qty) { const c = (typeof skuBuyCost === 'function' ? skuBuyCost(id) : skuCost(id)) * qty; if (!roomForSku(id, qty)) return '倉位唔夠（要 ' + (qty * skuSz(id)).toFixed(1) + ' 格，到貨時估計剩 ' + Math.max(0, storeCap() - storeUsed()).toFixed(1) + ' 格）'; if (cashNow() < c) return '現金唔夠（要 ' + fmt$(Math.round(c)) + '）'; return ''; }
const buyLot0 = buyLot, buyBuild0 = buyBuild;
buyLot = function (k) { if (!roomFor(5 * DEVSZ[k])) { G.fullW = G.s.week; return fullMsg(); } return buyLot0(k); };
buyBuild = function (id) { if (!roomFor(4)) { G.fullW = G.s.week; return fullMsg(); } return buyBuild0(id); };
/* 請人要有位 */
const hire0 = hire;
hire = function (i) {
  const c = G.cands[i]; if (!c || c.taken) return; const L = ensureLay();
  if (c.role === 'admin') { const n = G.s.staff.filter(p => p.role === 'admin').length + G.pending.filter(p => p.role === 'admin').length; if (n >= L.desk) { toast('冇前台位：去「設備同舖位 → 舖位規劃」加前台位，或者搬大舖。'); return; } }
  else { const n = workers().length + G.pending.filter(p => p.role !== 'admin').length; if (n >= L.bench) { toast('冇師傅工位：去「設備同舖位 → 舖位規劃」加工位，或者搬大舖。'); return; } }
  return hire0(i);
};
/* 每週：等候位夠唔夠、展示櫃、迷你倉租、舖位租金同人流（寫入引擎 s.loc） */
function seatNeed() { const h = G.wk || {}; return Math.ceil((h.arrive || 0) / (G.days || 6) / 9 * 1.2); }
function spaceWeek() {
  const L = ensureLay(), lc = LOCS[L.loc], s = G.s;
  s.loc = { rent: lc.rent, walk: lc.walk, util: lc.util, ins: lc.ins };
  const short = Math.max(0, seatNeed() - L.seat * 2); s.crowd = Math.min(6, short * 1.5);
  s.dispF = L.cab <= 0 ? 0.85 : 1 + 0.08 * Math.min(3, L.cab - 1);
  if (L.mini && G.s.week > 0) oneOff(s, -MINI[L.mini].rent / WPM, '迷你倉租金');
  { const P = miniPlan(), W = miniWho(); s.miniH = P.h; s.miniTo = W.to; s.miniId = W.id; }
  { const ph = storePhys(), c = storeCap(); if (ph > c + 0.5) { s.crowd = Math.min(12, (s.crowd || 0) + Math.min(6, (ph - c) * 0.25)); glog('倉存', '倉位爆咗：而家有 ' + ph.toFixed(0) + ' / ' + c + ' 格貨，多出嚟嘅堆喺舖面同通道，客人體驗扣分。要清貨、折價、加貨架或者租迷你倉。', 1); } else if (storeUsed() > c + 0.5) glog('倉存', '倉位就快唔夠：在途貨到齊之後估計 ' + storeUsed().toFixed(0) + ' / ' + c + ' 格，暫時入唔到新貨。', 1); }
}
const startWeek0 = startWeek;
startWeek = function () { if (G && G.s) spaceWeek(); return startWeek0(); };
/* 加減設施 */
function layAdd(k, n) {
  const L = ensureLay(), F = FIXT[k]; if (!F) return '';
  if (n > 0) { if (layUsed() + F.ft > layCap()) return '舖位唔夠位（用咗 ' + layUsed() + ' / ' + layCap() + ' 呎）。'; if (cashNow() < F.cost) return '現金唔夠。'; oneOff(G.s, -F.cost, '舖位添置' + F.n); L[k]++; glog('財務', '添置' + F.n + '，' + fmt$(F.cost) + '。'); return '加咗一個' + F.n + '。'; }
  if (L[k] <= 0) return '';
  if (k === 'bench' && L.bench - 1 < workers().length) return '工位唔夠人坐：要先減人或者轉做前台。';
  if (k === 'desk' && L.desk - 1 < G.s.staff.filter(p => p.role === 'admin').length) return '前台位唔夠人坐。';
  if (k === 'rack' && (L.rack - 1) * RACKCAP + MINI[L.mini].cap < storeUsed()) return '拎走呢個貨架就放唔落啲貨，先清貨。';
  L[k]--; return '拆走一個' + F.n + '（舊傢俬冇錢回）。';
}
function setMini(i) {
  const L = ensureLay(); i = +i; if (i === L.mini) return '';
  if (i < L.mini && L.rack * RACKCAP + MINI[i].cap < storeUsed()) return '迷你倉啲貨放唔返入舖，先清貨。';
  L.mini = i; glog('倉存', i ? '租咗' + MINI[i].n + '，每月 ' + fmt$(MINI[i].rent) + '（估算）。' : '退咗迷你倉。', 1); return i ? '租咗' + MINI[i].n + '。' : '退咗迷你倉。';
}
/* 搬舖：裝修、搬運、按金差、停一個星期、遠嘅話少咗啲熟客 */
function moveCost(to) { const L = ensureLay(), a = LOCS[L.loc], b = LOCS[to]; return { fit: b.ft * 250, mv: 8000, dep: Math.max(0, (b.rent - a.rent) * 2), tot: b.ft * 250 + 8000 + Math.max(0, (b.rent - a.rent) * 2), back: Math.max(0, (a.rent - b.rent) * 2) }; }
function moveFit(to) { const L = Object.assign({}, ensureLay()), cap = layCap(to); for (const k of ['rack', 'seat', 'cab']) while (layUsed(L) > cap && L[k] > (k === 'rack' ? 1 : 0)) L[k]--; return layUsed(L) <= cap ? L : null; }
function moveTo(to) {
  const L = ensureLay(); if (!LOCS[to] || to === L.loc) return ''; const c = moveCost(to), nl = moveFit(to);
  if (!nl) return '新舖放唔落你而家嘅工位同前台位。';
  if (nl.rack * RACKCAP + MINI[nl.mini].cap < storeUsed()) return '搬去新舖之後倉位唔夠，先清貨或者租迷你倉。';
  if (cashNow() < c.tot) return '現金唔夠（要 ' + fmt$(c.tot) + '）。';
  const far = LOCS[to].area !== LOCS[L.loc].area;
  oneOff(G.s, -c.fit, '搬舖裝修：' + LOCS[to].n); oneOff(G.s, -c.mv, '搬舖搬運'); if (c.dep) oneOff(G.s, -c.dep, '搬舖按金差額'); if (c.back) oneOff(G.s, c.back, '搬舖退回按金差額');
  Object.assign(L, nl, { loc: to }); addEff('demand', 0.5, 1); if (far) G.s.base = Math.round(G.s.base * 0.85);
  G.moves = (G.moves || 0) + 1; glog('財務', '搬咗去' + LOCS[to].n + '（' + LOCS[to].ft + ' 呎）。裝修同搬運 ' + fmt$(c.fit + c.mv) + (c.dep ? '，按金多畀 ' + fmt$(c.dep) : '') + '。下個星期半停業' + (far ? '，部分熟客跟唔到過嚟' : '') + '。', 1);
  return '搬咗去' + LOCS[to].n + '。';
}
function spaceHTML() {
  const L = ensureLay(), lc = LOCS[L.loc], used = layUsed(), cap = layCap(), sn = seatNeed();
  let o = '<div class="kcs">' + kcard('舖位', lc.ft + ' 呎', lc.n) + kcard('擺設用咗', used + ' / ' + cap + ' 呎', '七成面積可以擺嘢', used > cap ? 'bad' : '') + kcard('租金', fmt$(lc.rent) + '／月', '估算') + kcard('倉位', storeUsed().toFixed(0) + ' / ' + storeCap() + ' 格', '貨架 ' + L.rack + ' 個' + (L.mini ? ' + 迷你倉' : ''), storeUsed() > storeCap() ? 'bad' : '') + kcard('等候位', L.seat * 2 + ' 位', '繁忙時要約 ' + sn + ' 位', L.seat * 2 < sn ? 'bad' : '') + '</div>';
  o += '<div class="lbar">' + FXO.map(k => { const v = (L[k] || 0) * FIXT[k].ft; return v ? '<i class="fx-' + k + '" style="width:' + (100 * v / Math.max(cap, used)).toFixed(1) + '%" title="' + FIXT[k].n + ' ' + v + ' 呎">' + FIXT[k].n.replace(/（.*）/, '') + '</i>' : ''; }).join('') + '</div><p class="hint">條上面係擺設用咗嘅面積（每種顏色一類），淨低嘅係空位。</p>';
  const need = { bench: workers().length + G.pending.filter(p => p.role !== 'admin').length, desk: G.s.staff.filter(p => p.role === 'admin').length + G.pending.filter(p => p.role === 'admin').length };
  o += FXO.map(k => { const F = FIXT[k], n = L[k] || 0; return '<div class="trow"><div><b>' + F.n + ' × ' + n + (need[k] !== undefined ? ' <span class="chip' + (need[k] >= n ? ' warn' : '') + '">用緊 ' + need[k] + '</span>' : '') + '</b><span>' + F.d + ' · 每個 ' + F.ft + ' 呎 · 添置 ' + fmt$(F.cost) + '</span></div><div class="tr"><button class="pill" data-act="layAdd" data-v="' + k + ':-1"' + (n ? '' : ' disabled') + '>減</button><button class="pill pri" data-act="layAdd" data-v="' + k + ':1"' + (used + F.ft <= cap && cashNow() >= F.cost ? '' : ' disabled') + '>加</button></div></div>'; }).join('');
  o += '<h4>迷你倉</h4><div class="minig">' + MINI.map((m, i) => '<button data-act="setMini" data-v="' + i + '" aria-pressed="' + (L.mini === i) + '"><b>' + m.n.replace(/（.*）/, '') + '</b><i>' + (m.rent ? (m.n.match(/（(.*)）/) || ['', ''])[1] + ' · +' + m.cap + ' 格' : '淨用舖頭貨架') + '</i><em class="num">' + (m.rent ? fmt$(m.rent) + '／月' : '$0') + '</em></button>').join('') + '</div><p class="hint">迷你倉租金係估算：參考香港迷你倉預繳半年平均月租（16 呎約 $720–800、35 呎約 $1,580–1,710、70 呎約 $3,090–3,330），100 呎同 150 呎按每呎約 $37–40 推算；每週扣。用網上入貨（五至十日到）要多備貨，大倉先頂得住。迷你倉喺舖頭附近（行路或者搭一兩個站），貨要人去攞。</p>' + (L.mini ? '<div class="prow"><span class="hint">去迷你倉攞貨派畀邊個，喺「員工 → 迷你倉攞貨」設定。</span><button class="pill" data-act="goto" data-v="staff:chores">去設定</button></div>' : '');
  return o + '<p class="hint">請人要有工位或者前台位；倉位滿咗唔可以入貨。舖細想擴充，就要搬舖（隔籬分頁）。</p>';
}
function moveHTML() {
  const L = ensureLay();
  return '<p class="hint">搬舖要畀裝修（每呎約 $250）、搬運 $8,000、多兩個月租嘅按金差額（搬細會退返），新舖第一個星期半停業；搬去另一區，約一成半熟客跟唔到過嚟。數字全部係估算。</p>' + Object.keys(LOCS).map(k => {
    const l = LOCS[k], cur = k === L.loc, c = moveCost(k), fit = moveFit(k);
    return '<div class="trow' + (cur ? ' me' : '') + '"><div><b>' + l.n + ' · ' + l.ft + ' 呎' + (cur ? ' <span class="chip">而家喺度</span>' : '') + '</b><span>租 ' + fmt$(l.rent) + '／月 · 行街客約 ' + l.walk + ' 個／週 · 可擺 ' + layCap(k) + ' 呎 · ' + l.d + '</span>' + (cur ? '' : '<span>搬過去要：裝修 ' + fmt$(c.fit) + ' · 搬運 ' + fmt$(c.mv) + (c.dep ? ' · 按金差 ' + fmt$(c.dep) : '') + (c.back ? ' · 退按金 ' + fmt$(c.back) : '') + (fit ? '' : ' · <b class="neg">放唔落而家嘅工位</b>') + '</span>') + '</div><div class="tr">' + (cur ? '' : '<button class="pill pri" data-act="moveTo" data-v="' + k + '"' + (fit && cashNow() >= c.tot ? '' : ' disabled') + '>搬 · ' + fmt$(c.tot) + '</button>') + '</div></div>';
  }).join('');
}
/* 面板：設備面板加「舖位規劃」「搬舖」 */
PDEF.tools.t = '設備同舖位';
const PDEF_TOOLS0 = PDEF.tools.subs;
PDEF.tools.subs = () => PDEF_TOOLS0().concat([['space', '舖位規劃', ensureLay() && layLoc().ft + ' 呎'], ['move', '搬舖', '']]);
const PBODY_TOOLS0 = PBODY.tools;
PBODY.tools = function () { return PANEL.sub === 'space' ? spaceHTML() : PANEL.sub === 'move' ? moveHTML() : PBODY_TOOLS0(); };
ACT.layAdd = v => { const p = v.split(':'), m = layAdd(p[0], +p[1]); if (m) toast(m); };
ACT.setMini = v => { const m = setMini(v); if (m) toast(m); };
ACT.moveTo = v => { const m = moveTo(v); if (m) toast(m); };
/* 零件倉同二手頁頂：倉位條 */
/* v1.7.6 去迷你倉攞貨：分出工作時間，玩家揀派畀邊個。
   每次來回連搵貨約 35 分鐘（估算）；用料按上週要零件嘅單數 × 放喺迷你倉嘅比例；
   「零件同庫存」AI L2 起預先列好取貨單、一次攞齊（每次攞 6 件，冇就 4 件）。 */
const MINI_TRIP = 0.6;
function miniShare() { const L = ensureLay(); if (!L.mini) return 0; const u = storePhys(), shop = L.rack * RACKCAP; return u > 0 ? clamp((u - shop) / u, 0, 1) : 0; }
function miniPlan() {
  const L = ensureLay(), o = { share: 0, items: 0, per: 4, trips: 0, h: 0 }; if (!L.mini) return o;
  let days = 0; for (let d = 0; d < 7; d++) if (isOpenDay(d)) days++;
  o.share = miniShare(); o.items = (G.lastNeed || 0) * o.share; o.per = G.s.ai.parts.lvl >= 2 ? 6 : 4;
  o.trips = o.items > 0.3 ? Math.min(days * 2, Math.max(1, Math.ceil(o.items / o.per))) : 0; o.h = o.trips * MINI_TRIP; return o;
}
function miniWho() {
  const w = G.miniWho || 'auto', st = G.s.staff, fd = st.find(p => p.role === 'admin');
  if (w === 'owner') return { to: 'owner', name: '你', id: 'owner' };
  const p = w !== 'auto' && st.find(x => x.name === w);
  if (p) return { to: p.role === 'admin' ? 'adm' : 'tech', name: p.name, id: p.name };
  return fd ? { to: 'adm', name: '前台（' + fd.name + '）', id: fd.name, auto: 1 } : { to: 'owner', name: '你', id: 'owner', auto: 1 };
}
function miniHTML() {
  const L = ensureLay(); if (!L.mini) return '';
  const P = miniPlan(), W = miniWho(), cur = G.miniWho || 'auto';
  let o = '<div class="pabox"><div class="pah"><b>去迷你倉攞貨</b><span class="tag">每週約 ' + P.trips + ' 次 · ' + P.h.toFixed(1) + ' 小時</span></div>';
  o += '<p class="hint">上週 ' + Math.round(G.lastNeed || 0) + ' 張單要零件，約 ' + Math.round(P.share * 100) + '% 嘅貨放喺迷你倉 → 約 ' + P.items.toFixed(1) + ' 件要去攞，每次攞 ' + P.per + ' 件' + (P.per > 4 ? '（零件 AI L2 預先列好取貨單，一次攞齊）' : '（零件 AI 升 L2 可以預先列取貨單，少行幾轉）') + '。每次來回連搵貨約 35 分鐘（估算）。</p>';
  o += '<div class="prow"><span>派畀</span><span class="seg"><button data-act="miniWho" data-v="auto" aria-pressed="' + (cur === 'auto') + '">自動（前台先）</button><button data-act="miniWho" data-v="owner" aria-pressed="' + (cur === 'owner') + '">你</button>' + G.s.staff.map(p => '<button data-act="miniWho" data-v="' + p.name + '" aria-pressed="' + (cur === p.name) + '">' + p.name + (p.role === 'admin' ? '（前台）' : '（師傅）') + '</button>').join('') + '</span></div>';
  return o + '<p class="hint">而家由 ' + W.name + ' 去。' + (W.to === 'tech' ? '師傅去攞貨，嗰幾個鐘就冇得維修，完成單數會少啲。' : W.to === 'owner' ? '你去攞貨，嗰幾個鐘冇得維修。' : '計入行政工時，前台做唔晒就由你頂。') + '下星期一生效。</p></div>';
}
function capHTML() {
  const u = storeUsed(), ph = storePhys(), ii = storeIn(), c = storeCap(), p = c ? u / c : 1, L = ensureLay(), pp = c ? Math.min(1, ph / c) : 1;
  return '<div class="capbar' + (p > 1 ? ' over' : p > 0.85 ? ' warn' : '') + '"><span>倉位</span><span class="pb cap2" title="深色：而家有嘅貨；淺色：在途貨到咗之後（已扣按近四週用量會用咗嘅舊貨）"><i style="width:' + (pp * 100).toFixed(0) + '%"></i>' + (u > ph + 0.05 ? '<i class="oo" style="left:' + (pp * 100).toFixed(0) + '%;width:' + Math.max(0, Math.min(100, p * 100) - pp * 100).toFixed(0) + '%"></i>' : '') + '</span><b class="num">' + ph.toFixed(0) + (ii > 0.05 ? ' → ' + u.toFixed(0) : '') + ' / ' + c + ' 格</b><span class="hint">' + (ii > 0.05 ? '而家有貨 ' + ph.toFixed(0) + ' 格，在途 ' + ii.toFixed(0) + ' 格，到貨時估計 ' + u.toFixed(0) + ' 格。' : '') + '貨架 ' + L.rack + ' 個' + (L.mini ? '，' + MINI[L.mini].n : '') + (p > 0.85 ? '。就快滿：清貨、折價、加貨架或者租迷你倉' : '') + (L.mini ? '。去迷你倉攞貨每週約 ' + miniPlan().h.toFixed(1) + ' 小時，' + miniWho().name + '去' : '') + '</span><button class="pill" data-act="goto" data-v="tools:space">倉位設定</button></div>';
}
const PBODY_STOCK0 = PBODY.stock;
PBODY.stock = function () { return (PANEL.sub === 'inv' || PANEL.sub === 'sale' ? capHTML() : '') + PBODY_STOCK0(); };
/* 零件平賣：清走慢貨，收返一半入貨價 */
ACT.dumpSku = v => { const s = G.stock[v]; if (!s || s.q <= 0) return; s.q--; const r = Math.round(skuCost(v) * 0.5); oneOff(G.s, r, '零件平賣清倉：' + SKU[v].name); toast('平賣咗一件' + SKU[v].name + '，收返 ' + fmt$(r) + '。'); };
/* 面板闊啲，設定掣可以換行 */
PDEF.tools.wide = 1; PDEF.stock.wide = 1;

ACT.miniWho = v => { G.miniWho = v; };
const stockWeek0b = stockWeek;
stockWeek = function () { G.lastNeed = G.wkNeed || 0; return stockWeek0b(); };
/* v1.9.2 舊存檔：前台培訓做咗全職師傅而師傅工位唔夠（「用緊」多過工位），轉返做前台兼簡單維修 */
function fixMigrate() {
  if (!G || !G.s || G._fixMig) return; G._fixMig = 1; const L = ensureLay(); let over = workers().length - L.bench; if (over <= 0) return;
  const conv = (G.staffLog || []).filter(x => x.k === '培訓轉做師傅').map(x => x.n);
  G.s.staff.forEach(p => { if (over > 0 && p.role === 'tech' && !p.board && conv.indexOf(p.name) >= 0) { p.role = 'admin'; p.fix = 1; over--; glog('人手', p.name + ' 師傅工位唔夠，返去前台坐，兼做簡單維修（換電、換 mon、清灰、重灌）。', 1); } });
}

/* v1.9.11 去迷你倉攞貨派畀邊個，搬去員工面板（之前喺設備同舖位入面，好難搵） */
{
  const subs0 = PDEF.staff.subs;
  PDEF.staff.subs = () => subs0().concat([['chores', '迷你倉攞貨', ensureLay().mini ? miniPlan().h.toFixed(1) + ' 小時／週' : '']]);
  const body0 = PBODY.staff;
  PBODY.staff = function () {
    if (PANEL.sub !== 'chores') return body0.apply(this, arguments);
    if (!ensureLay().mini) return '<p class="hint">未租迷你倉，零件同貨全部放喺舖頭貨架，唔使派人去攞。倉位唔夠可以喺「設備同舖位 → 舖位規劃」租迷你倉。</p><button class="pill" data-act="goto" data-v="tools:space">去舖位規劃</button>';
    return miniHTML();
  };
}
