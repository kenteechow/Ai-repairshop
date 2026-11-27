/* p_sandbox: 沙盒模擬器介面。唔玩遊戲都可以直接試數。 */
const U = { sc: 'solo', ai: {}, review: true, grade: 'B', pm: 1, nffee: false, tier: 0, staffing: 'adjust', seed: 7, tab: 'overview', role: 'reply' };
DEPTS.forEach(d => U.ai[d.id] = 2);
let OUT = null;

function esc(t) { return String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
function cfgOf(over) {
  const c = { sc: U.sc, review: U.review, grade: U.grade, pm: U.pm, nffee: U.nffee, staffing: U.staffing, seed: U.seed, tier: U.tier > SCEN[U.sc].tier ? U.tier : 0 };
  const ai = Object.assign({}, U.ai);
  if (U.sc === 'allai') c.pre = ai; else c.ai = ai;
  return Object.assign(c, over || {});
}
function aiAll(l) { const o = {}; DEPTS.forEach(d => o[d.id] = l); return o; }
function withAI(ai, extra) { const o = Object.assign({ noShadow: true }, extra || {}); if (U.sc === 'allai') { o.pre = ai; o.ai = null; } else { o.ai = ai; o.pre = null; } return cfgOf(o); }

function compute() {
  const main = simulate(cfgOf());
  /* 商業模式比較 */
  const models = [
    { n: '你而家嘅設定', me: 1, r: main.sum },
    { n: '全人手，唔用 AI', r: simulate(withAI(aiAll(0))).sum },
    { n: '只做查詢報價 L2', r: simulate(withAI(Object.assign(aiAll(0), { reply: 2 }))).sum },
    { n: '全部 L1', r: simulate(withAI(aiAll(1))).sum },
    { n: '全部 L2，有人審核', r: simulate(withAI(aiAll(2), { review: true })).sum },
    { n: '全部 L3，有人審核', r: simulate(withAI(aiAll(3), { review: true })).sum },
    { n: '全部 L3，冇人審核', r: simulate(withAI(aiAll(3), { review: false })).sum }
  ];
  /* 敏感度：每項 ±20% */
  const names = { demand: '查詢量', price: '平均收費', cogs: '零件成本', wage: '員工人工', rent: '租金', ret: '返修率', noshow: '約咗唔嚟', aifee: 'AI 月費' };
  const torn = Object.keys(names).map(k => {
    const lo = simulate(cfgOf({ noShadow: true, mod: { [k]: 0.8 } })).sum.cash - main.sum.cash;
    const hi = simulate(cfgOf({ noShadow: true, mod: { [k]: 1.2 } })).sum.cash - main.sum.cash;
    return { k: k, name: names[k], lo: lo, hi: hi, span: Math.max(Math.abs(lo), Math.abs(hi)) };
  }).sort((a, b) => b.span - a.span);
  /* 蒙地卡羅：150 次，連結構性唔確定 */
  const rr = RNG(U.seed * 31 + 5), mc = [];
  for (let i = 0; i < 150; i++) {
    const mod = { demand: 0.85 + 0.3 * rr(), cogs: 0.92 + 0.16 * rr(), ret: 0.7 + 0.7 * rr(), noshow: 0.8 + 0.5 * rr() };
    const r = simulate(cfgOf({ noShadow: true, seed: 100 + i, mod: mod })).sum;
    mc.push({ cash: r.cash, dead: r.dead ? 1 : 0 });
  }
  OUT = { main: main, models: models, torn: torn, mc: mc };
}

/* ---------- 圖表 ---------- */
function niceStep(range, n) { const raw = range / n, p = Math.pow(10, Math.floor(Math.log10(raw))), m = raw / p; return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 5 ? 5 : 10) * p; }

function cashChart(a, b) {
  const W = 640, H = 270, L = 52, Rr = 86, T = 12, B = 26, n = a.length;
  const all = a.concat(b).concat([0]); let lo = Math.min.apply(null, all), hi = Math.max.apply(null, all);
  const st = niceStep(hi - lo || 1, 4); lo = Math.floor(lo / st) * st; hi = Math.ceil(hi / st) * st;
  const x = i => L + (W - L - Rr) * i / (n - 1), y = v => T + (H - T - B) * (1 - (v - lo) / (hi - lo));
  let g = '';
  for (let v = lo; v <= hi + 1; v += st) g += '<line x1="' + L + '" x2="' + (W - Rr) + '" y1="' + y(v) + '" y2="' + y(v) + '" stroke="var(--' + (v === 0 ? 'axis' : 'line') + ')" stroke-width="1"/><text x="' + (L - 8) + '" y="' + (y(v) + 4) + '" text-anchor="end">' + fmtK(v) + '</text>';
  for (let m = 0; m < 12; m += 2) { const i = Math.round(m * WPM); g += '<text x="' + x(i) + '" y="' + (H - 6) + '" text-anchor="middle">第 ' + (m + 1) + ' 月</text>'; }
  const path = v => v.map((c, i) => (i ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(c).toFixed(1)).join('');
  const ya = y(a[n - 1]); let yb = y(b[n - 1]); if (Math.abs(ya - yb) < 26) yb = ya + (yb >= ya ? 26 : -26);
  const end = (v, yy, col, name) => '<circle cx="' + x(n - 1) + '" cy="' + y(v[n - 1]) + '" r="4" fill="var(--' + col + ')" stroke="var(--panel)" stroke-width="2"/><text class="ink" x="' + (x(n - 1) + 9) + '" y="' + (yy - 1) + '">' + name + '</text><text class="ink2" x="' + (x(n - 1) + 9) + '" y="' + (yy + 12) + '">' + fmtK(v[n - 1]) + '</text>';
  return '<svg viewBox="0 0 ' + W + ' ' + H + '" id="cashsvg" role="img" aria-label="12 個月現金走勢">' + g +
    '<path d="' + path(b) + '" fill="none" stroke="var(--s2)" stroke-width="2" stroke-linejoin="round"/>' +
    '<path d="' + path(a) + '" fill="none" stroke="var(--s1)" stroke-width="2" stroke-linejoin="round"/>' +
    end(b, yb, 's2', '隔籬舖') + end(a, ya, 's1', '你間舖') +
    '<line id="cx" y1="' + T + '" y2="' + (H - B) + '" stroke="var(--axis)" stroke-width="1" style="display:none"/>' +
    '<rect id="cashhit" x="' + L + '" y="' + T + '" width="' + (W - L - Rr) + '" height="' + (H - T - B) + '" fill="transparent"/></svg>';
}

function funnelChart(me, sh) {
  const st = [['inq', '查詢'], ['booked', '預約'], ['arrive', '到店'], ['accepted', '同意維修'], ['done', '完成']];
  const W = 420, rowH = 44, L = 64, Rr = 40, mx = Math.max(me.inq, sh.inq);
  let g = '';
  st.forEach((s, i) => {
    const y0 = i * rowH + 4, wa = (W - L - Rr) * me[s[0]] / mx, wb = (W - L - Rr) * sh[s[0]] / mx;
    g += '<text class="ink2" x="' + (L - 8) + '" y="' + (y0 + 21) + '" text-anchor="end">' + s[1] + '</text>' +
      '<rect data-tip="你間舖 · ' + s[1] + '\n每週 ' + me[s[0]].toFixed(0) + '" x="' + L + '" y="' + y0 + '" width="' + wa + '" height="14" rx="4" fill="var(--s1)"/>' +
      '<rect data-tip="隔籬舖 · ' + s[1] + '\n每週 ' + sh[s[0]].toFixed(0) + '" x="' + L + '" y="' + (y0 + 16) + '" width="' + wb + '" height="14" rx="4" fill="var(--s2)"/>' +
      '<text class="ink" x="' + (L + wa + 6) + '" y="' + (y0 + 11) + '">' + me[s[0]].toFixed(0) + '</text><text x="' + (L + wb + 6) + '" y="' + (y0 + 27) + '">' + sh[s[0]].toFixed(0) + '</text>';
  });
  return '<svg viewBox="0 0 ' + W + ' ' + (st.length * rowH) + '" role="img" aria-label="顧客漏斗">' + g + '</svg>';
}

function tornadoChart(t) {
  const W = 640, rowH = 30, L = 92, Rr = 16, mid = L + (W - L - Rr) / 2, mx = Math.max.apply(null, t.map(d => d.span)) || 1, half = (W - L - Rr) / 2 - 58;
  let g = '<line x1="' + mid + '" x2="' + mid + '" y1="0" y2="' + (t.length * rowH) + '" stroke="var(--axis)"/>';
  t.forEach((d, i) => {
    const y0 = i * rowH + 6;
    g += '<text class="ink2" x="' + (L - 10) + '" y="' + (y0 + 13) + '" text-anchor="end">' + d.name + '</text>';
    [['lo', '少兩成'], ['hi', '多兩成']].forEach(p => {
      const v = d[p[0]], w = half * Math.abs(v) / mx, pos = v >= 0;
      g += '<rect data-tip="' + d.name + p[1] + '\n年尾現金 ' + (pos ? '+' : '') + fmt$(v) + '" x="' + (pos ? mid + 1 : mid - 1 - w) + '" y="' + (p[0] === 'lo' ? y0 : y0 + 9) + '" width="' + Math.max(1, w) + '" height="8" rx="3" fill="var(--' + (pos ? 's1' : 'neg') + ')"/>';
    });
    const big = Math.abs(d.hi) >= Math.abs(d.lo) ? d.hi : d.lo;
    g += '<text class="ink" x="' + (big >= 0 ? mid + half * Math.abs(big) / mx + 7 : mid - half * Math.abs(big) / mx - 7) + '" y="' + (y0 + 13) + '" text-anchor="' + (big >= 0 ? 'start' : 'end') + '">' + (big >= 0 ? '+' : '') + fmtK(big) + '</text>';
  });
  return '<svg class="narrow" viewBox="0 0 ' + W + ' ' + (t.length * rowH + 4) + '" role="img" aria-label="敏感度">' + g + '</svg>';
}

function histChart(mc) {
  const v = mc.map(d => d.cash).sort((a, b) => a - b), W = 640, H = 210, L = 16, Rr = 16, T = 22, B = 26;
  let lo = v[0], hi = v[v.length - 1]; const st = niceStep(hi - lo || 1, 22); lo = Math.floor(lo / st) * st; hi = Math.ceil(hi / st) * st + (hi % st === 0 ? st : 0);
  const nb = Math.max(1, Math.round((hi - lo) / st)), bins = new Array(nb).fill(0); v.forEach(c => bins[Math.min(nb - 1, Math.floor((c - lo) / st))]++);
  const mx = Math.max.apply(null, bins), bw = (W - L - Rr) / nb, x = c => L + (W - L - Rr) * (c - lo) / (hi - lo);
  let g = '<line x1="' + L + '" x2="' + (W - Rr) + '" y1="' + (H - B) + '" y2="' + (H - B) + '" stroke="var(--axis)"/>';
  bins.forEach((c, i) => {
    const h = (H - T - B) * c / mx, a = lo + i * st;
    if (c) g += '<rect data-tip="年尾現金 ' + fmtK(a) + ' 至 ' + fmtK(a + st) + '\n150 次入面有 ' + c + ' 次" x="' + (L + i * bw + 1) + '" y="' + (H - B - h) + '" width="' + (bw - 2) + '" height="' + h + '" rx="4" fill="var(--' + (a + st <= 0 ? 'neg' : 's1') + ')"/>';
  });
  const every = Math.ceil(nb / 7);
  for (let i = 0; i <= nb; i += every) g += '<text x="' + (L + i * bw) + '" y="' + (H - 8) + '" text-anchor="middle">' + fmtK(lo + i * st) + '</text>';
  const q = p => v[Math.floor((v.length - 1) * p)];
  [[0.1, '差嘅一成'], [0.5, '中位'], [0.9, '好嘅一成']].forEach(p => { const xx = x(q(p[0])); g += '<line x1="' + xx + '" x2="' + xx + '" y1="' + (T - 4) + '" y2="' + (H - B) + '" stroke="var(--ink2)" stroke-dasharray="3 3"/><text class="ink2" x="' + xx + '" y="' + (T - 9) + '" text-anchor="' + (p[0] < 0.3 ? 'end' : p[0] > 0.7 ? 'start' : 'middle') + '">' + p[1] + ' ' + fmtK(q(p[0])) + '</text>'; });
  return '<svg class="narrow" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="年尾現金分佈">' + g + '</svg>';
}

/* ---------- 版面 ---------- */
function avgLast(h, k, n) { const a = h.slice(-n); return a.reduce((s, r) => s + (typeof k === 'function' ? k(r) : r[k]), 0) / a.length; }
function seg(name, val, opts, dis) { return '<span class="seg" role="group">' + opts.map(o => '<button data-set="' + name + '" data-v="' + o[0] + '" aria-pressed="' + (String(val) === String(o[0])) + '"' + (dis ? ' disabled' : '') + '>' + o[1] + '</button>').join('') + '</span>'; }
function delta(v, base, f, goodUp) { const d = v - base; if (Math.abs(d) < 1e-9) return '同隔籬舖一樣'; const good = (d > 0) === (goodUp !== false); return '<span class="' + (good ? 'up' : 'down') + '">' + (d > 0 ? '多 ' : '少 ') + f(Math.abs(d)) + '</span>，對比隔籬舖'; }

function sideHTML() {
  const sc = SCEN[U.sc];
  let h = '<div class="grp"><h3>開局</h3><div class="scs">' + Object.keys(SCEN).map(k => '<button class="pill" data-set="sc" data-v="' + k + '" aria-pressed="' + (U.sc === k) + '">' + SCEN[k].name + '</button>').join('') + '</div></div>';
  h += '<div class="grp"><h3>每個崗位用到邊一級 AI</h3><div class="presets">' + [[0, '全部無'], [1, '全 L1'], [2, '全 L2'], [3, '全 L3']].map(p => '<button class="pill" data-all="' + p[0] + '">' + p[1] + '</button>').join('') + '</div>';
  DEPTS.forEach(d => { h += '<div class="row"><span class="seal">' + d.seal + '</span><span class="lab">' + d.name + '</span>' + seg('ai.' + d.id, U.ai[d.id], [[0, '無'], [1, 'L1'], [2, 'L2'], [3, 'L3']]) + '</div>'; });
  h += '<p class="hint">' + (U.sc === 'allai' ? '示範店一開波已經部署好，冇建置費同磨合期。' : '第 1 週落單部署，要等部署週數，上線後磨合四週。') + '</p></div>';
  h += '<div class="grp"><h3>營運選擇</h3>' +
    '<div class="row"><span class="lab">AI 輸出有人審核</span>' + seg('review', U.review, [[true, '有'], [false, '冇']]) + '</div>' +
    '<div class="row"><span class="lab">零件等級</span>' + seg('grade', U.grade, [['B', '副廠'], ['A', '原裝品質']]) + '</div>' +
    '<div class="row"><span class="lab">整唔好唔收錢</span>' + seg('nffee', U.nffee, [[false, '收檢查費'], [true, '唔收']]) + '</div>' +
    '<div class="row"><span class="lab">人手</span>' + seg('staffing', U.staffing, [['keep', '唔變'], ['adjust', '跟工作量']]) + '</div>' +
    '<div class="row"><span class="lab">設備</span>' + seg('tier', Math.max(U.tier, sc.tier), [1, 2, 3, 4, 5].map(t => [t, EQ_SET_NAMES[t]]), false) + '</div>' +
    '<p class="hint">' + '遊戲入面設備係逐件買；呢度用組合方便試數' + (Math.max(U.tier, sc.tier) >= 4 ? '。呢個組合可以接板級單' : '。呢個組合板級單要推走') + '</p>' +
    '<label class="row" for="pm"><span class="lab">收費水平</span><span class="num">' + Math.round(U.pm * 100) + '%</span></label><input id="pm" type="range" min="85" max="120" step="5" value="' + Math.round(U.pm * 100) + '">' +
    '</div>';
  h += '<div class="grp"><div class="row"><span class="lab hint">每週客量有隨機上落</span><button class="pill" data-reseed="1">重抽一次</button></div></div>';
  return h;
}

function overviewHTML() {
  const m = OUT.main, s = m.sum, t = m.shSum, sc = SCEN[U.sc], h = m.s.hist, hs = m.sh.hist;
  const me = {}, sh = {}; ['inq', 'booked', 'arrive', 'accepted', 'done'].forEach(k => { me[k] = avgLast(h, k, 4); sh[k] = avgLast(hs, k, 4); });
  const tile = (k, v, d) => '<div class="tile"><div class="k">' + k + '</div><div class="v num">' + v + '</div><div class="d">' + d + '</div></div>';
  const build = -m.s.log.filter(l => l.amt && /部署|工具/.test(l.t)).reduce((a, l) => a + l.amt, 0);
  let o = '<div class="card story"><b>' + sc.name + '</b><span>' + sc.place + '</span><span>本錢 ' + fmt$(sc.cash) + '</span><p>' + sc.story + '</p></div>';
  o += '<div class="tiles">' +
    tile('年尾現金', (s.dead ? '第 ' + s.dead + ' 週結業' : fmtK(s.cash)), t.dead ? '隔籬舖第 ' + t.dead + ' 週結業' : delta(s.cash, t.cash, fmtK)) +
    tile('12 個月盈虧', fmtK(s.net), '已扣老闆底薪每月 ' + fmt$(OWNER_PAY) + '、建置費同稅') +
    tile('客人體驗分', s.exp.toFixed(0) + '<small style="font-size:13px;font-weight:400;color:var(--mute)"> / 100</small>', delta(s.exp, t.exp, v => v.toFixed(0) + ' 分')) +
    tile('每週行政工時', s.adm.toFixed(0) + ' 小時', '冇 AI 要 ' + s.adm0.toFixed(0) + ' 小時；AI 月費約 ' + fmt$(s.aiMonthly)) + '</div>';
  o += '<div class="two"><div class="card"><h2>12 個月現金</h2><p class="sub">隔籬舖同你一樣嘅舖位同客源，但唔用 AI，做唔切就請人。' + (build ? '你第 1 週畀咗 ' + fmt$(build) + ' 建置費同工具錢。' : '') + '</p>' +
    '<div class="legend"><span><i style="background:var(--s1)"></i>你間舖</span><span><i style="background:var(--s2)"></i>隔籬舖（唔用 AI）</span></div>' + cashChart(h.map(r => r.cash), hs.map(r => r.cash)) +
    '<details><summary>逐月數字</summary><div class="tw"><table><tr><th>月份</th><th>你：收入</th><th>你：盈虧</th><th>你：月尾現金</th><th>隔籬：月尾現金</th></tr>' +
    Array.from({ length: 12 }, (_, i) => { const a = Math.round(i * WPM), b = Math.round((i + 1) * WPM), sl = h.slice(a, b); return '<tr><td>第 ' + (i + 1) + ' 月</td><td>' + fmt$(sl.reduce((x, r) => x + r.rev, 0)) + '</td><td>' + fmt$(sl.reduce((x, r) => x + r.profit + (r.oneoff || 0), 0)) + '</td><td>' + fmt$(h[b - 1].cash) + '</td><td>' + fmt$(hs[b - 1].cash) + '</td></tr>'; }).join('') + '</table></div></details></div>' +
    '<div class="card"><h2>顧客漏斗</h2><p class="sub">最後四週平均，每週人數。</p><div class="legend"><span><i style="background:var(--s1)"></i>你間舖</span><span><i style="background:var(--s2)"></i>隔籬舖</span></div>' + funnelChart(me, sh) +
    '<p class="hint">回覆等候：你 ' + avgLast(h, 'wait', 4).toFixed(1) + ' 小時，隔籬 ' + avgLast(hs, 'wait', 4).toFixed(1) + ' 小時。年尾人手（唔計老闆）：你 ' + s.staffN + ' 人，隔籬 ' + t.staffN + ' 人。</p></div></div>';
  const grp = {}, lg = [];
  m.s.log.forEach(l => {
    const kind = /部署 L/.test(l.t) ? '落單部署 AI' : /上線/.test(l.t) ? 'AI 上線，開始磨合四週' : null;
    if (!kind) { lg.push({ w: l.w, t: l.t, amt: l.amt }); return; }
    const k = l.w + kind; if (!grp[k]) { grp[k] = { w: l.w, t: kind, n: 0, amt: 0 }; lg.push(grp[k]); }
    grp[k].n++; grp[k].amt += l.amt || 0;
  });
  lg.forEach(l => { if (l.n) l.t += '（' + l.n + ' 個崗位）'; });
  lg.splice(8);
  if (lg.length) o += '<div class="card"><h2>呢一年發生咗咩</h2><div class="tw"><table><tr><th>週</th><th>事件</th><th>金額</th></tr>' + lg.map(l => '<tr><td>第 ' + Math.max(1, l.w) + ' 週</td><td style="text-align:left">' + esc(l.t) + '</td><td>' + (l.amt ? fmt$(l.amt) : '') + '</td></tr>').join('') + '</table></div></div>';
  return o;
}

function rolesHTML() {
  const m = OUT.main, h = m.s.hist;
  let o = '<div class="card"><h2>八個崗位</h2><p class="sub">工時係最後四週平均。診斷助手慳嘅係師傅檢查時間，唔計入行政工時。數字唔可以全部歸因於 AI，客量同人手都有變。</p><div class="rolelist">';
  DEPTS.forEach(d => {
    const a = m.s.ai[d.id], b0 = d.id === 'diag' ? null : avgLast(h, r => r.adm0[d.id], 4), b1 = d.id === 'diag' ? null : avgLast(h, r => r.adm[d.id], 4);
    o += '<button class="role" data-role="' + d.id + '" aria-pressed="' + (U.role === d.id) + '"><span class="seal">' + d.seal + '</span><span><b>' + d.name + '</b><br><span class="hint who">原本：' + d.who + '</span></span>' +
      '<span class="lvbar" aria-label="L' + a.lvl + '">' + [1, 2, 3].map(i => '<i class="' + (a.lvl >= i ? 'on' : '') + '"></i>').join('') + '</span>' +
      '<span class="hrs">' + (b0 === null ? '師傅檢查時間' : b0.toFixed(1) + ' → ' + b1.toFixed(1) + ' 小時／週') + '</span>' +
      '<span class="eff">' + d.effect[a.lvl] + (a.lvl < 3 ? '<br>升下一級：' + d.effect[a.lvl + 1] : '') + '</span><span class="chip">' + (a.lvl ? 'L' + a.lvl : '未用') + '</span></button>';
  });
  o += '</div></div>';
  const d = DEPT[U.role], cur = m.s.ai[d.id].lvl;
  o += '<div class="card"><h2><span class="seal">' + d.seal + '</span> ' + d.name + '</h2><p class="sub">' + d.desc + ' 工作量：' + d.load + '。</p><div class="lvcols">' + d.levels.map((l, i) =>
    '<div class="lvc' + (cur === i + 1 ? ' now' : '') + '"><h4>L' + (i + 1) + ' · ' + l.title + (cur === i + 1 ? ' <span class="chip">而家</span>' : '') + '</h4><dl><dt>流程</dt><dd>' + l.flow + '</dd><dt>工具</dt><dd>' + l.tools.join('、') + '</dd><dt>人把關</dt><dd>' + l.guard + '</dd><dt>對客人</dt><dd>' + d.effect[i + 1] + '</dd><dt>建置</dt><dd class="num">' + fmt$(l.build) + ' · ' + l.wk + ' 週</dd><dt>月費</dt><dd class="num">' + (l.fee ? '約 ' + fmt$(l.fee) + '，跟用量升跌' : '冇') + '</dd></dl><ol>' + l.steps.map(x => '<li>' + x + '</li>').join('') + '</ol>' +
    '<button class="pill" data-set="ai.' + d.id + '" data-v="' + (i + 1) + '" aria-pressed="' + (U.ai[d.id] === i + 1) + '">' + (U.ai[d.id] === i + 1 ? '已揀呢級' : '改用 L' + (i + 1)) + '</button></div>').join('') + '</div>' +
    '<p class="hint">建置費、月費同部署週數係示範估算。AI 做唔到：拆機、量度、落風槍、同客人當面解釋。</p></div>';
  return o;
}

function riskHTML() {
  const mc = OUT.mc, dead = mc.filter(d => d.dead).length, base = OUT.models[1].r;
  let o = '<div class="card"><h2>幾種做法比較</h2><p class="sub">同一個開局、同一批客量，只改 AI 用法。其他營運選擇跟左邊。</p><div class="tw"><table><tr><th>做法</th><th>年尾現金</th><th>12 個月盈虧</th><th>每週完成單</th><th>體驗分</th><th>每週行政工時</th><th>AI 出錯</th><th>年尾人手</th></tr>' +
    OUT.models.map(x => { const r = x.r; return '<tr class="' + (x.me ? 'me' : '') + '"><td>' + x.n + '</td><td>' + (r.dead ? '<span class="chip bad">第 ' + r.dead + ' 週結業</span>' : fmt$(r.cash)) + '</td><td>' + fmt$(r.net) + '</td><td>' + r.jobs.toFixed(0) + '</td><td>' + r.exp.toFixed(0) + '</td><td>' + r.adm.toFixed(0) + '</td><td>' + r.errs + ' 次</td><td>' + r.staffN + ' 人</td></tr>'; }).join('') + '</table></div>' +
    '<p class="hint">冇人審核慳多啲工時，但 AI 出錯多幾倍：報錯價要照做、訂錯零件、亂發訊息畀客，每次都扣體驗分同口碑。</p></div>';
  o += '<div class="card"><h2>邊個數字最影響年尾現金</h2><p class="sub">每項單獨加減兩成，睇年尾現金變幾多。每項上面一條係少兩成，下面一條係多兩成。</p><div class="legend"><span><i style="background:var(--s1)"></i>現金多咗</span><span><i style="background:var(--neg)"></i>現金少咗</span></div>' + tornadoChart(OUT.torn) + '</div>';
  o += '<div class="card"><h2>行 150 次，年尾現金會落喺邊</h2><p class="sub">每次客量、零件成本、返修率、約咗唔嚟嘅比例都隨機抽。' + (dead ? '<span class="chip bad">150 次有 ' + dead + ' 次現金斷流結業</span>' : '150 次都冇結業。') + '</p>' + histChart(mc) + '</div>';
  return o;
}

function srcHTML() {
  return '<div class="card"><h2>數據來源</h2><ul class="src">' +
    '<li>手機原廠官方換電池 $779 至 $928、換屏 $2,579 至 $3,249：unwire.hk，2025 年 9 月。</li>' +
    '<li>坊間換電池舊機 $200 至 $450、新機 $500 至 $720：ezone.hk，2026 年 11 月。</li>' +
    '<li>坊間換屏副廠同原裝品質差價：heaterhk.net 價目表。</li>' +
    '<li>法定最低工資時薪 $' + MIN_WAGE + '：2026 年 5 月 1 日起。</li>' +
    '<li>強積金僱主供款 5%，入息下限 $7,100，每月上限 $1,500：積金局，2026 年。</li>' +
    '<li>入門手機維修員月薪約 $12,000 至 $20,000：招聘平台廣告，2026 年。</li>' +
    '<li>利得稅非法團業務首 200 萬 7.5%：稅務局兩級制。</li></ul></div>' +
    '<div class="card"><h2>示範估算，未有可靠來源</h2><ul class="src">' +
    '<li>舖租：格仔舖 $12,000、樓上舖 $28,000、旺角商場舖 $55,000。</li>' +
    '<li>每週查詢量、各類維修比例、熟客名單人數。熟客名單係模擬名單，唔係某段時間實際到店人數。</li>' +
    '<li>電腦維修同資料救援收費、零件成本比例、副廠返修率 8%、原裝品質 3.5%。</li>' +
    '<li>熟手師傅 $22,000 至 $25,000、板級師傅 $30,000。</li>' +
    '<li>所有 AI 建置費、月費、部署週數、慳到嘅工時比例、出錯機會。</li>' +
    '<li>回覆等候同查詢流失嘅關係、體驗分公式。</li></ul></div>' +
    '<div class="card"><h2>模型點計</h2><ul class="src">' +
    '<li>每週一步：查詢 → 預約 → 到店 → 同意維修 → 完成，每步人數唔會多過上一步。</li>' +
    '<li>行政工先由前台做，做唔晒老闆頂，再唔夠師傅要放低手上嘢去做，仲會因為被打斷而慢咗。</li>' +
    '<li>AI 上線頭四週效率由一半升到足額；舊資料差，診斷同訂貨效果打折；客人未同意就唔可以自動跟進。</li>' +
    '<li>老闆底薪每月 $' + OWNER_PAY.toLocaleString('en-US') + ' 已計入開支。隔籬舖用同一口徑，員工人工同強積金照計。</li>' +
    '<li>現金跌穿 -$50,000 當結業。年尾扣核數費同利得稅。</li>' +
    '<li>沙盒唔接駁任何外部 AI 服務，全部係模擬。</li></ul></div>';
}

function sbRender() {
  compute();
  const s = OUT.main.sum, lv = DEPTS.reduce((a, d) => a + OUT.main.s.ai[d.id].lvl, 0), dead = OUT.mc.filter(d => d.dead).length;
  const tabs = [['overview', '總覽', s.dead ? '結業' : fmtK(s.cash)], ['roles', 'AI 崗位', lv ? '共 ' + lv + ' 級' : '未用'], ['risk', '比較同風險', dead ? dead + ' 次結業' : '穩'], ['src', '數據同假設', '']];
  const body = U.tab === 'roles' ? rolesHTML() : U.tab === 'risk' ? riskHTML() : U.tab === 'src' ? srcHTML() : overviewHTML();
  document.getElementById('app').innerHTML =
    '<header class="top"><button class="pill" data-act="toTitle">返回主選單</button><h1>AI 重構維修店 · 沙盒模擬器</h1><span class="ver">v' + VERSION + ' · 香港 · 模擬數字</span><p>唔使玩遊戲，直接試：一間手機電腦維修店，邊啲工作交畀 AI、要幾錢、一年後現金差幾多。</p></header>' +
    '<div class="wrap"><aside class="side">' + sideHTML() + '</aside><main class="main"><nav class="tabs">' + tabs.map(t => '<button class="pill" data-tab="' + t[0] + '" aria-pressed="' + (U.tab === t[0]) + '">' + t[1] + (t[2] ? '<small>' + t[2] + '</small>' : '') + '</button>').join('') + '</nav>' + body + '</main></div>';
}

/* ---------- 事件：統一一個 handler，用 data-* 分派 ---------- */
document.addEventListener('click', e => {
  if (MODE !== 'sandbox') return;
  const b = e.target.closest('button'); if (!b || b.disabled) return;
  const d = b.dataset;
  if (d.tab) U.tab = d.tab;
  else if (d.role) U.role = d.role;
  else if (d.all !== undefined) DEPTS.forEach(x => U.ai[x.id] = +d.all);
  else if (d.reseed) U.seed = U.seed % 97 + 1;
  else if (d.set) {
    const v = d.v;
    if (d.set.indexOf('ai.') === 0) U.ai[d.set.slice(3)] = +v;
    else if (d.set === 'sc') { U.sc = v; U.tier = 0; if (v === 'allai') DEPTS.forEach(x => U.ai[x.id] = 3); }
    else if (d.set === 'review' || d.set === 'nffee') U[d.set] = v === 'true';
    else if (d.set === 'tier') U.tier = Math.max(+v, SCEN[U.sc].tier);
    else U[d.set] = v;
  } else return;
  const side = document.querySelector('.side'), st = side ? side.scrollTop : 0;
  sbRender();
  const s2 = document.querySelector('.side'); if (s2) s2.scrollTop = st;
});
document.addEventListener('change', e => { if (MODE === 'sandbox' && e.target.id === 'pm') { U.pm = +e.target.value / 100; sbRender(); } });
document.addEventListener('input', e => { if (e.target.id === 'pm') e.target.previousElementSibling.lastElementChild.textContent = e.target.value + '%'; });
document.addEventListener('mousemove', e => {
  if (MODE !== 'sandbox') return;
  const tip = document.getElementById('tip'); let txt = '';
  const hit = e.target.closest ? e.target.closest('[data-tip]') : null;
  const cx = document.getElementById('cx');
  if (hit) txt = hit.getAttribute('data-tip');
  else if (e.target.id === 'cashhit' && OUT) {
    const r = e.target.getBoundingClientRect(), h = OUT.main.s.hist, hs = OUT.main.sh.hist;
    const i = clamp(Math.round((e.clientX - r.left) / r.width * (h.length - 1)), 0, h.length - 1);
    const svg = document.getElementById('cashsvg'), vb = svg.viewBox.baseVal, x0 = +e.target.getAttribute('x'), w0 = +e.target.getAttribute('width');
    const xx = x0 + w0 * i / (h.length - 1); cx.setAttribute('x1', xx); cx.setAttribute('x2', xx); cx.style.display = '';
    txt = '第 ' + (i + 1) + ' 週\n你間舖 ' + fmt$(h[i].cash) + '\n隔籬舖 ' + fmt$(hs[i].cash);
  }
  if (cx && e.target.id !== 'cashhit') cx.style.display = 'none';
  if (txt) { tip.textContent = txt; tip.style.display = 'block'; tip.style.left = Math.min(window.innerWidth - 270, e.clientX + 14) + 'px'; tip.style.top = (e.clientY + 14) + 'px'; }
  else tip.style.display = 'none';
});
function fromHash() { const t = (location.hash || '').slice(1); if (['overview', 'roles', 'risk', 'src'].indexOf(t) >= 0) U.tab = t; }
