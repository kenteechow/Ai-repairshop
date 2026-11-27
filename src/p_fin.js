/* p_fin（v1.6.3）：每月經營狀況、收支細項、現金流曲線。數字全部由引擎每週記錄（G.s.hist）計，示範估算。
   一次性收支（建置費、入貨、賣機、賠償、稅等）每週由 oneOff 分類入 hist.ooBy。 */
const REVN = { repair: '維修', check: '檢查費（唔整都收）', retail: '配件零售', resale: '回收翻新', b2b: '企業合約', remote: '遙距支援' };
const COSTN = { cogs: '零件成本', ret: '保養返修', wage: '員工人工', mpf: '強積金', owner: '老闆底薪', rent: '租金', util: '水電上網', ai: 'AI 月費', aiErr: 'AI 出錯損失', ins: '保險', mk: '宣傳', card: '收款手續費', misc: '雜項', rma: '壞件退貨（退返嘅錢）' };
const OON = { queue: '排隊太長，客人唔整', quote: '報價後客人唔整', pickup: '取機、追客同過保養收費', owner: '老闆注資／提款', space: '舖位、裝修同迷你倉', sale: '自己賣機', extra: '加急、加做、大單', scam: '套路多收', inX: '其他收入', aiBuild: 'AI 建置費', stock: '入貨（扣返用咗嘅存貨）', equip: '設備同升級', staff: '招聘、培訓、遣散', tax: '利得稅同核數', loss: '賠償、退款同讓利', event: '事件開支（宣傳、加班等）', outX: '其他一次性' };
/* 一次性類別名：入貨淨額係正數即係用咗現有存貨，現金冇出 */
function ooName(k, v) { return k === 'stock' && v > 0 ? '用現有存貨（現金冇出）' : OON[k] || k; }
function monIdx(w) { return Math.floor((w - 1) / 52) * 12 + Math.min(11, Math.floor(((w - 1) % 52) / WPM)); }
function monName(m) { return (m >= 12 ? '第 ' + (Math.floor(m / 12) + 1) + ' 年 ' : '') + ((m % 12) + 1) + ' 月'; }
function addTo(o, k, v) { o[k] = (o[k] || 0) + (v || 0); }
/* 將每週記錄按月份加埋 */
function finMonths(s) {
  const out = []; let c = null;
  (s.hist || []).forEach(h => {
    if (h.dead || !h.w) return; const m = monIdx(h.w);
    if (!c || c.m !== m) { c = { m: m, w0: h.w, w1: h.w, n: 0, rev: 0, revBy: {}, cost: 0, costBy: {}, oo: 0, ooBy: {}, jobs: 0, inq: 0, cogs: 0, cash0: h.cash - h.profit - (h.oneoff || 0), cash: h.cash, rep: h.rep, staff: h.staffN }; out.push(c); }
    c.w1 = h.w; c.n++; c.rev += h.rev; c.cost += h.costSum; c.oo += h.oneoff || 0; c.jobs += h.done; c.inq += h.inq; c.cash = h.cash; c.rep = h.rep; c.staff = h.staffN;
    const rb = h.revBy || { repair: h.rev }; for (const k in rb) addTo(c.revBy, k, rb[k]);
    for (const k in h.cost || {}) addTo(c.costBy, k, h.cost[k]);
    const ob = h.ooBy || (h.oneoff ? { [h.oneoff > 0 ? 'inX' : 'outX']: h.oneoff } : {}); for (const k in ob) addTo(c.ooBy, k, ob[k]);
    c.cogs += (h.cost || {}).cogs || 0;
  });
  out.forEach(c => { c.op = c.rev - c.cost; c.own = c.ooBy.owner || 0; delete c.ooBy.owner; c.oo -= c.own; c.net = c.op + c.oo;   /* v1.9.17 盈虧同一次性唔計老闆注資同分紅（只係舖頭同小金庫之間轉錢），另外記喺 c.own */ c.ooIn = Object.values(c.ooBy).filter(v => v > 0).reduce((a, b) => a + b, 0); c.ooOut = c.oo - c.ooIn; });
  return out;
}
/* 圖表用嘅金額刻度 */
function kfmt(v) { const a = Math.abs(v), sg = v < 0 ? '-' : ''; return a >= 1e6 ? sg + '$' + (a / 1e6).toFixed(a >= 1e7 ? 0 : 1) + 'M' : a >= 1000 ? sg + '$' + Math.round(a / 1000) + 'k' : sg + '$' + Math.round(a); }
function niceTicks(lo, hi, n) {
  if (hi - lo < 1) { hi = lo + 1; } const raw = (hi - lo) / (n || 4), p = Math.pow(10, Math.floor(Math.log10(raw))), st = [1, 2, 2.5, 5, 10].map(x => x * p).find(x => x >= raw) || raw;
  const t = []; for (let v = Math.floor(lo / st) * st; v <= hi + st * 0.001; v += st) t.push(Math.round(v)); if (t[t.length - 1] < hi) t.push(t[t.length - 1] + st); return t;
}
const CW = 760, CH = 230, CL = 64, CR = 16, CT = 14, CB = 28;
function yAxis(t, Y) { return t.map(v => '<line x1="' + CL + '" x2="' + (CW - CR) + '" y1="' + Y(v).toFixed(1) + '" y2="' + Y(v).toFixed(1) + '" class="' + (v === 0 ? 'zl' : 'gl') + '"/><text x="' + (CL - 6) + '" y="' + (Y(v) + 4).toFixed(1) + '" class="yl">' + kfmt(v) + '</text>').join(''); }
function xLabels(L, X, f) { const step = Math.max(1, Math.ceil(L.length / 10)); return L.map((d, i) => i % step === 0 || i === L.length - 1 ? '<text x="' + X(i).toFixed(1) + '" y="' + (CH - 8) + '" class="xl">' + f(d) + '</text>' : '').join(''); }
/* 現金結餘曲線：你 vs 隔籬舖，加結業線 */
function finCashChart(H, S, opt) {
  opt = opt || {}; const dz = opt.dead !== false;
  const vals = H.map(h => h.cash).concat(S.map(h => h.cash)).concat(dz ? [0, -50000] : [0]), lo = Math.min(...vals), hi = Math.max(...vals), t = niceTicks(lo, hi, 4);
  const y0 = t[0], y1 = t[t.length - 1], n = H.length, X = i => CL + (n > 1 ? i / (n - 1) : 0.5) * (CW - CL - CR), Y = v => CT + (1 - (v - y0) / (y1 - y0)) * (CH - CT - CB);
  const path = L => L.map((h, i) => (i ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(h.cash).toFixed(1)).join(' ');
  const last = H[n - 1], dead = Y(-50000);
  let o = '<svg viewBox="0 0 ' + CW + ' ' + CH + '" class="fch" role="img" aria-label="每週現金結餘">' + yAxis(t, Y) +
    (dz ? '<line x1="' + CL + '" x2="' + (CW - CR) + '" y1="' + dead.toFixed(1) + '" y2="' + dead.toFixed(1) + '" class="dline"/><text x="' + (CW - CR) + '" y="' + (dead - 4).toFixed(1) + '" class="dlt">結業線 -$50k</text>' : '') +
    (S.length === n ? '<path d="' + path(S) + '" class="ln2"/>' : '') + '<path d="' + path(H) + '" class="ln1"/>' +
    '<circle cx="' + X(n - 1).toFixed(1) + '" cy="' + Y(last.cash).toFixed(1) + '" r="4" class="pt1"/><text x="' + (X(n - 1) - 6).toFixed(1) + '" y="' + (Y(last.cash) - 8).toFixed(1) + '" class="vl">' + kfmt(last.cash) + '</text>' +
    xLabels(H, X, h => '第' + h.w + '週');
  const bw = (CW - CL - CR) / Math.max(1, n);
  H.forEach((h, i) => { const sh = S[i], wn = h.profit + (h.oneoff || 0); o += '<rect x="' + (X(i) - bw / 2).toFixed(1) + '" y="' + CT + '" width="' + bw.toFixed(1) + '" height="' + (CH - CT - CB) + '" class="hit" data-tip="第 ' + h.w + ' 週（' + monName(monIdx(h.w)) + '）｜' + (opt.label || '你') + '：' + fmt$(h.cash) + (h.profit !== undefined ? '｜本週淨現金流：' + (wn >= 0 ? '+' : '') + fmt$(wn) : '') + (sh ? '｜隔籬舖：' + fmt$(sh.cash) : '') + '"/>'; });
  return o + '</svg>';
}
/* 每週（或者每月）流入流出：入向上、出向下，淨額用點 */
function finFlowChart(L, lab, sel) {
  const ins = L.map(d => d.in), outs = L.map(d => -d.out), nets = L.map(d => d.in - d.out), t = niceTicks(Math.min(0, ...outs, ...nets), Math.max(0, ...ins, ...nets), 4);
  const y0 = t[0], y1 = t[t.length - 1], n = L.length, bw = (CW - CL - CR) / Math.max(1, n), X = i => CL + bw * (i + 0.5), Y = v => CT + (1 - (v - y0) / (y1 - y0)) * (CH - CT - CB), w = Math.max(2, Math.min(28, bw * 0.62));
  let o = '<svg viewBox="0 0 ' + CW + ' ' + CH + '" class="fch" role="img" aria-label="流入流出">' + yAxis(t, Y);
  L.forEach((d, i) => {
    const x = X(i) - w / 2, on = sel === i ? ' on' : '';
    o += '<rect x="' + x.toFixed(1) + '" y="' + Y(d.in).toFixed(1) + '" width="' + w.toFixed(1) + '" height="' + Math.max(0, Y(0) - Y(d.in) - 1).toFixed(1) + '" rx="2" class="bin' + on + '"/>' +
      '<rect x="' + x.toFixed(1) + '" y="' + (Y(0) + 1).toFixed(1) + '" width="' + w.toFixed(1) + '" height="' + Math.max(0, Y(-d.out) - Y(0) - 1).toFixed(1) + '" rx="2" class="bout' + on + '"/>';
  });
  o += '<path d="' + nets.map((v, i) => (i ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(v).toFixed(1)).join(' ') + '" class="lnn"/>' + nets.map((v, i) => '<circle cx="' + X(i).toFixed(1) + '" cy="' + Y(v).toFixed(1) + '" r="' + (sel === i ? 5 : 3) + '" class="ptn' + (v < 0 ? ' neg' : '') + '"/>').join('');
  o += xLabels(L, X, lab);
  L.forEach((d, i) => { const nv = d.in - d.out; o += '<rect x="' + (X(i) - bw / 2).toFixed(1) + '" y="' + CT + '" width="' + bw.toFixed(1) + '" height="' + (CH - CT - CB) + '" class="hit"' + (d.act ? ' data-act="' + d.act + '" data-v="' + i + '"' : '') + ' data-tip="' + lab(d) + '｜流入：' + fmt$(d.in) + '｜流出：' + fmt$(d.out) + '｜淨額：' + (nv >= 0 ? '+' : '') + fmt$(nv) + '"/>'; });
  return o + '</svg>';
}
const FLEG = '<div class="fleg"><span class="k-in">流入（收入）</span><span class="k-out">流出（開支）</span><span class="k-net">淨額</span></div>';
/* 細項條：金額同佔比 */
function brk(rows, tot, cls) {
  rows = rows.filter(r => Math.abs(r[1]) >= 1).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])); const mx = Math.max(1, ...rows.map(r => Math.abs(r[1])));
  return rows.length ? rows.map(r => '<div class="brow"><span class="bn">' + r[0] + (r[2] ? ' <i class="oo">一次性</i>' : '') + '</span>' + hb(Math.abs(r[1]), mx, cls) + '<em class="num">' + fmt$(Math.abs(r[1])) + '</em><em class="num pc">' + (tot > 0 ? Math.round(100 * Math.abs(r[1]) / tot) : 0) + '%</em></div>').join('') : '<p class="empty">冇</p>';
}
function dpc(a, b, lab, inv) { if (b == null || Math.abs(b) < 1) return ''; const p = (a - b) / Math.abs(b) * 100, good = inv ? p <= 0 : p >= 0; return '<span class="dl ' + (good ? 'up' : 'dn') + '">' + (p >= 0 ? '+' : '') + p.toFixed(0) + '% ' + (lab || '對上月') + '</span>'; }
function finState(c, prev, H) {
  const L4 = H.slice(-4), wk = L4.reduce((a, h) => a + h.profit + (h.oneoff || 0), 0) / Math.max(1, L4.length), cash = H.length ? H[H.length - 1].cash : 0;
  const big = Object.keys(c.costBy).filter(k => c.costBy[k] > 0).sort((a, b) => c.costBy[b] - c.costBy[a])[0];
  let cls = 'good', head = '有錢賺';
  if (c.op < 0) { cls = 'bad'; head = '經營蝕緊錢'; } else if (c.net < 0) { cls = 'warn'; head = '經營有賺，但一次性開支拖低咗'; } else if (c.rev > 0 && c.net / c.rev < 0.05) { cls = 'warn'; head = '有賺但好薄'; }
  const L = [];
  if (big) L.push('最大開支係' + COSTN[big] + '，佔收入 ' + Math.round(100 * c.costBy[big] / Math.max(1, c.rev)) + '%');
  if (c.rev > 0) L.push('毛利率（扣零件）' + Math.round(100 * (c.rev - c.cogs) / c.rev) + '%，經營利潤率 ' + Math.round(100 * c.op / c.rev) + '%');
  if (wk < 0) { const left = (cash + 50000) / -wk; L.push('近四週平均每週淨現金流 ' + fmt$(wk) + (left > 0 ? '，照咁落去約 ' + (left / WPM).toFixed(1) + ' 個月跌穿結業線' : '，已經喺結業線附近')); }
  else L.push('近四週平均每週淨現金流 +' + fmt$(wk) + '，每月現金約增加 ' + fmt$(wk * WPM));
  if (prev) { const a = c.rev / c.n, b = prev.rev / prev.n; L.push('每週平均收入' + (a >= b ? '多過' : '少過') + '上個月 ' + fmt$(Math.abs(a - b)) + (c.n < prev.n ? '（今個月未完，按已過嘅週計）' : '')); }
  return '<div class="fstate ' + cls + '"><b>' + head + '</b><ul>' + L.map(x => '<li>' + x + '</li>').join('') + '</ul></div>';
}
function finMonthHTML() {
  const M = finMonths(G.s), S = finMonths(G.sh); if (!M.length) return '<p class="empty">做完第一個星期先有數。</p>';
  const cw = G.s.week, sel = G.finM != null && G.finM < M.length ? G.finM : M.length - 1, c = M[sel], p = sel > 0 ? M[sel - 1] : null, sh = S.find(x => x.m === c.m), live = sel === M.length - 1 && monIdx(cw + 1) === c.m;
  let o = '<div class="fsel">' + M.map((m, i) => '<button class="pill" data-act="finM" data-v="' + i + '" aria-pressed="' + (i === sel) + '">' + monName(m.m) + (i === M.length - 1 && monIdx(cw + 1) === m.m ? '（未完）' : '') + '</button>').slice(-14).join('') + '</div>';
  o += '<p class="hint">' + monName(c.m) + '：第 ' + c.w0 + ' 至 ' + c.w1 + ' 週（' + c.n + ' 週）' + (live ? '，今個月未完，本週數字係預計' : '') + '。</p>' + finState(c, p, G.s.hist.filter(h => h.w <= c.w1));
  /* 月份週數唔同（例如今個月未完），用每週平均比較 */
  const D = (k, inv) => !p ? '' : p.n === c.n ? dpc(c[k], p[k], '', inv) : dpc(c[k] / c.n, p[k] / p.n, '週均對上月', inv);
  o += '<div class="kcs">' + kcard('收入', fmt$(c.rev), D('rev')) + kcard('經營開支', fmt$(c.cost), D('cost', 1)) + kcard('經營盈虧', fmt$(c.op), D('op'), c.op < 0 ? 'bad' : '') +
    kcard('一次性淨額', fmt$(c.oo), '入 ' + fmt$(c.ooIn) + '，出 ' + fmt$(-c.ooOut), c.oo < 0 ? 'bad' : '') + kcard('本月盈虧', fmt$(c.net), D('net'), c.net < 0 ? 'bad' : '') + kcard('月底現金', fmt$(c.cash), '月頭 ' + fmt$(c.cash0) + (c.own < 0 ? '；分紅轉去小金庫 ' + fmt$(-c.own) : c.own > 0 ? '；老闆注資 ' + fmt$(c.own) : '')) +
    kcard('完成單數', Math.round(c.jobs) + ' 單', '查詢 ' + Math.round(c.inq) + ' 個') + kcard('平均每單', fmt$((c.revBy.repair || 0) / Math.max(1, c.jobs)), '淨維修收入') + kcard('隔籬舖盈虧', sh ? fmt$(sh.net) : '—', '唔用 AI 嘅對照店') + '</div>';
  const inRows = Object.keys(c.revBy).map(k => [REVN[k] || k, c.revBy[k]]).concat(Object.keys(c.ooBy).filter(k => c.ooBy[k] > 0).map(k => [ooName(k, c.ooBy[k]), c.ooBy[k], 1]));
  const outRows = Object.keys(c.costBy).filter(k => c.costBy[k] > 0).map(k => [COSTN[k] || k, c.costBy[k]]).concat(Object.keys(c.ooBy).filter(k => c.ooBy[k] < 0).map(k => [ooName(k, c.ooBy[k]), c.ooBy[k], 1]));
  const tin = inRows.reduce((a, r) => a + Math.abs(r[1]), 0), tout = outRows.reduce((a, r) => a + Math.abs(r[1]), 0), rma = c.costBy.rma || 0;
  o += '<div class="fcols"><div><h4>收入細項 <span class="num">' + fmt$(tin) + '</span></h4>' + brk(inRows, tin, 'ai') + '</div><div><h4>開支細項 <span class="num">' + fmt$(tout) + '</span></h4>' + brk(outRows, tout, 'out') + (rma < -1 ? '<p class="hint">壞件退貨追返 ' + fmt$(-rma) + '，已經喺開支扣減。</p>' : '') + '</div></div>';
  const ML = M.map((m, i) => ({ m: m.m, in: m.rev + m.ooIn, out: m.cost - m.ooOut, act: 'finM' }));
  o += '<h4>每月收支（撳一個月睇細項）</h4>' + finFlowChart(ML, d => monName(d.m), sel) + FLEG;
  o += '<div class="tw"><table class="ftab"><tr><th>月份</th><th>收入</th><th>經營開支</th><th>一次性</th><th>盈虧</th><th>月底現金</th><th>單數</th><th>隔籬舖盈虧</th></tr>' + M.map((m, i) => { const s2 = S.find(x => x.m === m.m); return '<tr' + (i === sel ? ' class="me"' : '') + '><td>' + monName(m.m) + '</td><td>' + fmt$(m.rev) + '</td><td>' + fmt$(m.cost) + '</td><td>' + fmt$(m.oo) + '</td><td class="' + (m.net < 0 ? 'neg' : '') + '">' + fmt$(m.net) + '</td><td>' + fmt$(m.cash) + '</td><td>' + Math.round(m.jobs) + '</td><td>' + (s2 ? fmt$(s2.net) : '—') + '</td></tr>'; }).reverse().join('') + '</table></div>';
  return o + '<p class="hint">按引擎每週結果加埋（示範估算）。「一次性」包括 AI 建置費、入貨、賣機、設備、招聘遣散、賠償讓利、事件開支、稅；遊戲入面當週發生嘅一次性收支會喺下個星期一入帳，所以月尾嗰幾日嘅會計入下個月。每月以 52 週除 12 計。</p>';
}
function finCashHTML() {
  const all = G.s.hist.filter(h => h.w && !h.dead), sAll = G.sh.hist.filter(h => h.w && !h.dead); if (!all.length) return '<p class="empty">做完第一個星期先有數。</p>';
  const R = G.cfR || 26, H = R === 'all' ? all : all.slice(-R), S = sAll.slice(-H.length), now = cashNow();
  const low = H.reduce((a, h) => h.cash < a.cash ? h : a, H[0]), L4 = all.slice(-4), wk = L4.reduce((a, h) => a + h.profit + (h.oneoff || 0), 0) / L4.length;
  let o = '<div class="fsel">' + [[12, '近 12 週'], [26, '近 26 週'], ['all', '全部']].map(r => '<button class="pill" data-act="cfR" data-v="' + r[0] + '" aria-pressed="' + (String(R) === String(r[0])) + '">' + r[1] + '</button>').join('') + '</div>';
  o += '<div class="kcs">' + kcard('而家現金', fmt$(now), '包未入帳嘅一次性') + kcard('期內最低', fmt$(low.cash), '第 ' + low.w + ' 週', low.cash < 0 ? 'bad' : '') + kcard('近四週每週淨流', (wk >= 0 ? '+' : '') + fmt$(wk), '每月約 ' + (wk >= 0 ? '+' : '') + fmt$(wk * WPM), wk < 0 ? 'bad' : '') +
    kcard(wk < 0 ? '可以撐' : '離結業線', wk < 0 ? ((now + 50000) / -wk / WPM).toFixed(1) + ' 個月' : fmt$(now + 50000), wk < 0 ? '跌穿 -$50,000 就結業' : '現金高過結業線幾多', wk < 0 ? 'bad' : '') + kcard('隔籬舖現金', S.length ? fmt$(S[S.length - 1].cash) : '—', '唔用 AI 嘅對照店') + '</div>';
  o += '<h4>現金結餘（每週尾）</h4>' + finCashChart(H, S) + '<div class="fleg"><span class="k-me">你間舖</span><span class="k-sh">隔籬舖（唔用 AI）</span><span class="k-dead">結業線</span></div>';
  o += '<h4>每週現金流入流出</h4>' + finFlowChart(H.map(h => ({ w: h.w, in: h.rev + Object.values(h.ooBy || {}).filter(v => v > 0).reduce((a, b) => a + b, 0) + (h.ooBy ? 0 : Math.max(0, h.oneoff || 0)), out: h.costSum - Object.values(h.ooBy || {}).filter(v => v < 0).reduce((a, b) => a + b, 0) - (h.ooBy ? 0 : Math.min(0, h.oneoff || 0)) })), d => '第' + d.w + '週') + FLEG;
  const w0 = H[0].w, big = (G.s.log || []).filter(l => l.amt && l.w >= w0 - 1 && Math.abs(l.amt) >= 300 && !/^入貨：/.test(l.t)).sort((a, b) => Math.abs(b.amt) - Math.abs(a.amt)).slice(0, 10);
  o += '<h4>期內大額一次性收支</h4>' + (big.length ? '<div class="tw"><table class="ftab"><tr><th>週</th><th>項目</th><th>類別</th><th>金額</th></tr>' + big.sort((a, b) => b.w - a.w).map(l => '<tr><td>第 ' + l.w + ' 週</td><td>' + l.t + '</td><td>' + ooName(ooCat(l.amt, l.t), l.amt) + '</td><td class="' + (l.amt < 0 ? 'neg' : '') + '">' + fmt$(l.amt) + '</td></tr>').join('') + '</table></div>' : '<p class="empty">冇（入貨唔列，喺零件倉睇）</p>');
  return o + '<p class="hint">現金係每個星期尾嘅結餘（引擎一開週就計好成個星期，所以最後一點係本週預計）。曲線撳住滑鼠可以睇每週數字。示範估算。</p>';
}
PDEF.money.wide = 1;
const PDEF_MONEY0 = PDEF.money.subs;
PDEF.money.subs = () => { const L = PDEF_MONEY0().map(s => s[0] === 'month' ? ['month', '每月經營', ''] : s); L.splice(2, 0, ['cash', '現金流', '']); return L; };
const PBODY_MONEY0 = PBODY.money;
PBODY.money = function () { if (PANEL.sub === 'month') return finMonthHTML(); if (PANEL.sub === 'cash') return finCashHTML(); return PBODY_MONEY0(); };
ACT.finM = v => { G.finM = +v; };
ACT.cfR = v => { G.cfR = v === 'all' ? 'all' : +v; };
/* 圖表提示：任何有 data-tip 嘅元素，滑鼠移過就顯示 */
(function () {
  let tip = null;
  const show = (e, t) => { if (!tip) { tip = document.createElement('div'); tip.id = 'ftip'; document.body.appendChild(tip); } tip.innerHTML = t.split('｜').map((x, i) => i ? '<span>' + x + '</span>' : '<b>' + x + '</b>').join(''); tip.style.display = 'block'; const r = tip.getBoundingClientRect(); let x = e.clientX + 14, y = e.clientY + 14; if (x + r.width > innerWidth - 8) x = e.clientX - r.width - 14; if (y + r.height > innerHeight - 8) y = e.clientY - r.height - 14; tip.style.left = x + 'px'; tip.style.top = y + 'px'; };
  document.addEventListener('mousemove', e => { const el = e.target.closest && e.target.closest('[data-tip]'); if (el) show(e, el.getAttribute('data-tip')); else if (tip) tip.style.display = 'none'; });
})();
