/* p_panels（v1.6.1）：AI 面板分組重做（總覽、顧問、三組子頁、詳情）同新「生意」面板（每條收入線嘅流程圖）。
   數字全部取自上週經營引擎結果 G.wk（示範估算）。 */
const AIG = {
  save: { n: '慳時間', d: '日常工序交畀 AI：前台同師傅少做行政，接多啲單' },
  earn: { n: '多賺錢', d: '新客、新生意同新收入線' },
  cut: { n: '慳成本', d: '退貨追數、培訓、排更同水電' }
};
const AIRX = /Claude|ChatGPT|Gemini|Copilot|Whisper|AI|NinjaOne/;
function kindOf(d) { return d.kind || 'save'; }
/* 呢一級有冇真係用到 AI 工具（L1 好多時只係普通軟件） */
function aiReal(id) { const d = DEPT[id], a = G.s.ai[id]; if (!a || !a.lvl) return false; const l = d.levels[a.lvl - 1]; return AIRX.test(l.tools.join(' ') + l.title); }
function aiFeeSum() { let f = 0; DEPTS.forEach(d => { const a = G.s.ai[d.id]; if (a && a.lvl) f += d.levels[a.lvl - 1].fee; }); return f; }
function kcard(k, v, d, cls) { return '<div class="kc' + (cls ? ' ' + cls : '') + '"><span>' + k + '</span><b class="num">' + v + '</b>' + (d ? '<i>' + d + '</i>' : '') + '</div>'; }
function hb(v, max, cls) { const p = max > 0 ? clamp(v / max, 0, 1) : 0; return '<span class="hb' + (cls ? ' ' + cls : '') + '"><i style="width:' + (p * 100).toFixed(1) + '%"></i></span>'; }
function r0(x) { return Math.round(x || 0); }
function sum(o) { return Object.keys(o || {}).reduce((a, k) => a + (o[k] || 0), 0); }

/* ---------- AI 面板 ---------- */
PDEF.ai.subs = () => {
  const cnt = k => DEPTS.filter(d => kindOf(d) === k && G.s.ai[d.id].lvl).length + '/' + DEPTS.filter(d => kindOf(d) === k).length;
  return [['all', '總覽', ''], ['advice', '顧問', ''], ['save', AIG.save.n, cnt('save')], ['earn', AIG.earn.n, cnt('earn')], ['cut', AIG.cut.n, cnt('cut')], ['day', 'AI 嘅一日', '']];
};
const PBODY_AI0 = PBODY.ai;
function aiValue(d, h) {   /* 每個崗位嘅「效果」：慳時間睇工時，賺錢同慳成本睇每週金額 */
  const a = G.s.ai[d.id];
  if (kindOf(d) === 'save') return { h0: (h.adm0 || {})[d.id] || 0, h1: (h.adm || {})[d.id] || 0 };
  if (kindOf(d) === 'earn') return { m: a.lvl ? (h.earn || {})[d.id] || 0 : 0 };
  return { m: a.lvl ? (h.cut || {})[d.id] || 0 : 0 };
}
function aiState(d) { const a = G.s.ai[d.id]; return a.p ? ['dep', 'L' + a.p.lvl + ' 部署中，第 ' + a.p.ready + ' 週上線'] : !a.lvl ? ['off', '未用'] : aiReal(d.id) ? ['ai', 'AI L' + a.lvl] : ['tool', '工具 L' + a.lvl]; }
function aiCard(d, h, mx) {
  const a = G.s.ai[d.id], st = aiState(d), v = aiValue(d, h), nl = a.lvl + 1, cash = cashNow(), k = kindOf(d);
  let viz = '';
  if (k === 'save') viz = d.id === 'diag' ? '<div class="vz"><span>師傅鐘</span>' + hb(h.needH0 || 0, mx.t) + '<em class="num">冇 AI ' + (h.needH0 || 0).toFixed(0) + '</em></div><div class="vz"><span></span>' + hb(h.needH || 0, mx.t, 'ai') + '<em class="num">而家 ' + (h.needH || 0).toFixed(0) + ' 小時／週</em></div>'
    : '<div class="vz"><span>冇 AI</span>' + hb(v.h0, mx.h) + '<em class="num">' + v.h0.toFixed(1) + '</em></div><div class="vz"><span>而家</span>' + hb(v.h1, mx.h, 'ai') + '<em class="num">' + v.h1.toFixed(1) + ' 小時／週</em></div>';
  else viz = '<div class="vz"><span>' + (k === 'earn' ? '每週多賺' : '每週慳') + '</span>' + hb(v.m, mx.m, 'ai') + '<em class="num">' + (a.lvl ? fmt$(r0(v.m)) : '未做') + '</em></div>' + (d.id === 'social' && a.lvl ? '<div class="vz"><span>新客</span><em class="num">+' + r0(100 * (h.socInq || 0) / Math.max(1, h.inq - (h.socInq || 0))) + '%</em></div>' : '') + (d.id === 'coach' ? '<div class="vz"><span>培訓期</span><em class="num">' + DEPT.coach.weeks[a.lvl] + ' 週</em></div>' : '');
  const cur = a.p ? a.p.lvl : a.lvl, lvBtns = [1, 2, 3].filter(l => l > cur).map(l => { const c = buildCost(d.id, cur, l), f = d.levels[l - 1].fee; return '<button class="pill' + (l === 3 || l === cur + 1 ? ' pri' : '') + '" data-act="deploy" data-v="' + d.id + ':' + l + '"' + (cash >= c ? '' : ' disabled') + ' title="' + d.levels[l - 1].title + (f ? '，月費約 ' + fmt$(f) : '，冇月費') + '">' + (cur ? '升' : '用') + ' L' + l + ' · ' + fmt$(c) + '</button>'; }).join('');
  return '<div class="aic st-' + st[0] + '"><div class="aih"><span class="seal">' + d.seal + '</span><span class="nm"><b>' + d.name + '</b><i>' + d.who + '</i></span>' + lvbar(a.lvl) + '<span class="tag">' + st[1] + '</span></div>' + viz +
    '<p class="fx">' + d.effect[a.lvl] + (a.lvl < 3 ? ' <b>→</b> ' + d.effect[nl] : '') + '</p><div class="aib"><button class="pill" data-act="sub" data-v="' + d.id + '">詳情同步驟</button>' +
    (cur >= 3 ? '<span class="chip">已到頂</span>' : '') + '</div>' + (cur < 3 ? '<div class="lvb">' + lvBtns + '</div>' : '') + '</div>';
}
function reviewRow() { const s = G.s, h = G.wk; return '<div class="prow"><span>AI 輸出有人審核</span><span class="seg"><button data-act="review" data-v="1" aria-pressed="' + s.review + '">有</button><button data-act="review" data-v="0" aria-pressed="' + !s.review + '">冇</button></span><span class="hint">上週出錯 ' + h.errs + ' 次。冇人審核慳多啲鐘，但出錯多好多。</span></div>'; }
function aiOverview() {
  const h = G.wk, s = G.s, admS = (h.admLoad0 || 0) - (h.admLoad || 0), techS = (h.needH0 || 0) - (h.needH || 0), er = sum(h.earn), ct = sum(h.cut), on = DEPTS.filter(d => s.ai[d.id].lvl).length;
  let o = '<div class="kcs">' + kcard('AI 月費合共', fmt$(aiFeeSum()), on + ' / ' + DEPTS.length + ' 個崗位有用') + kcard('行政鐘慳咗', admS.toFixed(0) + ' 小時', '每週，約 ' + (admS / 24).toFixed(1) + ' 個兼職前台') + kcard('師傅鐘慳咗', techS.toFixed(0) + ' 小時', '每週，診斷助手') + kcard('多賺', fmt$(r0(er)), '每週，新客同新生意') + kcard('慳成本', fmt$(r0(ct)), '每週') + kcard('上週出錯', h.errs + ' 次', s.review ? '有人審核' : '冇人審核', h.errs > 3 ? 'bad' : '') + '</div>';
  const capA = (h.admCap || 0) + (G.s.ownerH || SCEN[G.sc].owner.h) * SCEN[G.sc].owner.adminShare, mxA = Math.max(h.admLoad0 || 0, capA, 1), mxT = Math.max(h.needH0 || 0, h.techCap || 0, 1);
  o += '<h4>工時：冇 AI 對比而家（每週）</h4><div class="cmp">' +
    '<div class="vz"><span>行政 · 冇 AI</span>' + hb(h.admLoad0, mxA) + '<em class="num">' + (h.admLoad0 || 0).toFixed(0) + ' 小時</em></div>' +
    '<div class="vz"><span>行政 · 而家</span>' + hb(h.admLoad, mxA, 'ai') + '<em class="num">' + (h.admLoad || 0).toFixed(0) + ' 小時（人手可做 ' + capA.toFixed(0) + '）</em></div>' +
    '<div class="vz"><span>師傅 · 冇 AI</span>' + hb(h.needH0, mxT) + '<em class="num">' + (h.needH0 || 0).toFixed(0) + ' 小時</em></div>' +
    '<div class="vz"><span>師傅 · 而家</span>' + hb(h.needH, mxT, 'ai') + '<em class="num">' + (h.needH || 0).toFixed(0) + ' 小時（人手可做 ' + (h.techCap || 0).toFixed(0) + '）</em></div></div>';
  o += '<div class="gcards">' + ['save', 'earn', 'cut'].map(k => {
    const L = DEPTS.filter(d => kindOf(d) === k), n = L.filter(d => s.ai[d.id].lvl).length, fee = L.reduce((a, d) => a + (s.ai[d.id].lvl ? d.levels[s.ai[d.id].lvl - 1].fee : 0), 0);
    const val = k === 'save' ? admS.toFixed(0) + ' 小時／週' : fmt$(r0(sum(L.reduce((a, d) => { a[d.id] = ((k === 'earn' ? h.earn : h.cut) || {})[d.id] || 0; return a; }, {})))) + '／週';
    return '<button class="gcard" data-act="sub" data-v="' + k + '"><b>' + AIG[k].n + '</b><span class="hint">' + AIG[k].d + '</span><span class="gv num">' + val + '</span><span class="hint">' + n + ' / ' + L.length + ' 個有用 · 月費 ' + fmt$(fee) + '</span><span class="gl">' + L.map(d => { const st = aiState(d)[0]; return '<i class="st-' + st + '" title="' + d.name + '">' + d.seal + '</i>'; }).join('') + '</span></button>';
  }).join('') + '</div><p class="hint">字粒顏色：藍色係有用 AI，綠色係普通工具（未算 AI），橙色係部署中，灰色係未用。撳入去睇每個崗位。</p>';
  const top = advise().filter(x => x.net > 0)[0];
  if (top) o += '<div class="advbox"><div class="advh"><b>顧問第一推介：' + DEPT[top.id].name + '（而家 L' + top.cur + '）</b><button class="pill" data-act="sub" data-v="advice">睇全部建議</button></div><div class="advopts">' + top.opts.map(x => advOpt(top, x)).join('') + '</div></div>';
  return o + reviewRow();
}
function aiGroup(k) {
  const h = G.wk, L = DEPTS.filter(d => kindOf(d) === k);
  const mx = { h: Math.max(1, ...L.map(d => (h.adm0 || {})[d.id] || 0)), t: Math.max(1, h.needH0 || 0), m: Math.max(1, ...L.map(d => aiValue(d, h).m || 0)) };
  return '<p class="hint">' + AIG[k].d + '。可以直接揀 L2 或者 L3，唔使逐級升。L1 多數係普通軟件（標「工具」），L2 起先係真正用 AI。工時同金額係本週估算；新一級上線後磨合四週，效果慢慢升到足。</p><div class="aicards">' + L.map(d => aiCard(d, h, mx)).join('') + '</div>';
}
function aiAdvice() {
  const L = advise();
  if (!L.length) return '<p class="empty">全部崗位已到頂或者部署緊。</p>';
  const mx = Math.max(1, ...L.map(x => Math.abs(x.net)));
  return adviseHTML() + '<h4>每個選擇試行 12 週嘅淨效益（估算）</h4><div class="divg">' + L.map(x => {
    const p = Math.abs(x.net) / mx * 50;
    return '<button class="dvr" data-act="sub" data-v="' + x.id + '"><span class="dn">' + DEPT[x.id].seal + ' ' + DEPT[x.id].name + ' → L' + x.lvl + '</span><span class="dbar"><i class="' + (x.net >= 0 ? 'pos' : 'neg') + '" style="' + (x.net >= 0 ? 'left:50%' : 'right:50%') + ';width:' + p.toFixed(1) + '%"></i></span><em class="num">' + (x.net >= 0 ? '+' : '') + fmt$(r0(x.net)) + '</em></button>';
  }).join('') + '</div><p class="hint">每個崗位顯示 12 週最抵嗰一級。中線右邊係賺，左邊係蝕。建置費已計埋。撳一行睇崗位詳情。</p>';
}
PBODY.ai = function () {
  const sub = PANEL.sub;
  if (sub === 'all') return aiOverview();
  if (sub === 'advice') return aiAdvice();
  if (AIG[sub]) return aiGroup(sub);
  if (sub === 'day') return aidayHTML();
  const d = DEPT[sub];
  return '<div class="prow"><button class="pill" data-act="sub" data-v="' + kindOf(d) + '">← 返回' + AIG[kindOf(d)].n + '</button><b>' + d.seal + ' ' + d.name + '</b>' + lvbar(G.s.ai[d.id].lvl) + '</div>' + PBODY_AI0();
};

/* ---------- 生意面板 ---------- */
function bzA(id) { const a = G.s.ai[id]; return a ? a.lvl : 0; }
function bzNode(n, o) { return Object.assign({ n: n }, o); }
/* 一條流程：自動標示最耗時嗰步 */
function bzFlow(nodes, loose) {
  let mi = -1, mh = 0; nodes.forEach((x, i) => { if (x.h != null && x.h > mh && x.st !== 'off') { mh = x.h; mi = i; } });
  return '<div class="flow">' + nodes.map((x, i) => {
    const dep = x.dep ? DEPT[x.dep] : null, a = x.dep ? bzA(x.dep) : 0;
    let st = x.st || (x.stuck ? 'stuck' : a && aiReal(x.dep) ? 'ai' : 'ok'), tag = st === 'off' ? '未開始' : st === 'stuck' ? '卡住' : st === 'ai' ? 'AI L' + a : a ? '工具 L' + a : '人手';
    return (i ? (loose ? '<span class="gap"></span>' : '<span class="arw" aria-hidden="true"></span>') : '') + '<div class="pn st-' + st + (i === mi && mh > 0.5 ? ' slow' : '') + '"><div class="pt"><b>' + x.n + '</b><span class="tag">' + tag + '</span></div>' +
      (x.v ? '<span class="v num">' + x.v + '</span>' : '') + (x.h != null ? '<span class="h num">' + x.h.toFixed(1) + ' 小時／週</span>' : '') + (i === mi && mh > 0.5 ? '<span class="sl">最耗時</span>' : '') +
      (x.stuck ? '<i class="why">' + x.stuck + '</i>' : x.note ? '<i>' + x.note + '</i>' : '') + (dep && x.st !== 'off' ? '<small>' + dep.seal + ' ' + dep.name + '</small>' : '') + '</div>';
  }).join('') + '</div>';
}
const BZLEG = '<div class="bzleg"><span class="st-ok">人手／工具：做到</span><span class="st-ai">AI 協助</span><span class="st-stuck">卡住</span><span class="st-off">未開始</span><span class="slow">最耗時</span></div>';
function bzCtx() {
  const h = G.wk, s = G.s, sc = SCEN[G.sc], A = h.adm || {}, rb = h.revBy || {}, S = sstat(), f = h.f || 1;
  const capA = (h.admCap || 0) + (G.s.ownerH || sc.owner.h) * sc.owner.adminShare, admStuck = (h.admLoad || 0) > capA + 0.5;
  const bbT = (h.b2bN || 0) * (bzA('b2b') ? lv(s, 'b2b', DEPT.b2b.techH) : 0), rmT = (h.remN || 0) * (bzA('remote') ? lv(s, 'remote', DEPT.remote.techH) : 0), rsT = (h.resN || 0) * 0.9;
  const shelf = G.shelf || [], listed = shelf.filter(x => x.st === 'list'), stale = listed.filter(x => s.week - x.wk > 8).length;
  const pend = G.tickets.filter(t => t.cat === 'sale' && t.st !== 'done');
  return { h: h, s: s, A: A, rb: rb, S: S, f: f, capA: capA, admStuck: admStuck, bbT: bbT, rmT: rmT, rsT: rsT, listed: listed, stale: stale, pend: pend, cover: G.lastCover };
}
function bzStreams(c) {
  const h = c.h, A = c.A, rb = c.rb, repT = Math.max(0, (h.needH || 0) - (h.exH || 0)), repA = ['reply', 'intake', 'parts', 'sched', 'care', 'books'].reduce((a, k) => a + (A[k] || 0), 0);
  const aiL = ids => ids.filter(id => bzA(id)).map(id => DEPT[id].seal + (aiReal(id) ? ' AI' : ' 工具') + ' L' + bzA(id));
  const repStuck = c.admStuck ? '前台做唔切，師傅要頂行政' : c.f < 0.9 ? '師傅做唔切，有單要拖' : c.cover != null && c.cover < 0.85 ? '有單等零件' : '';
  const L = [
    { id: 'repair', n: '維修（連檢查費）', rev: (rb.repair || 0) + (rb.check || 0), hrs: repT + repA, on: 1, stuck: repStuck, ai: aiL(['reply', 'intake', 'diag', 'parts', 'sched', 'care', 'books', 'social', 'promo']),
      next: repStuck ? (c.admStuck ? '部署查詢同報價／收機開單 AI，或者請前台' : c.f < 0.9 ? '請師傅，或者升診斷助手' : '去零件倉入貨，或者部署查料 AI') : '主力收入，做好口碑' },
    { id: 'used', n: '回收翻新', rev: rb.resale || 0, hrs: c.rsT + (A.resale || 0), on: bzA('resale'), stuck: bzA('resale') && c.f < 0.9 ? '師傅忙，回收機排唔到翻新' : '', ai: aiL(['resale']), next: bzA('resale') ? '回收機做完會擺上貨架' : '去 AI → 多賺錢 開「二手回收同翻新轉售」' },
    { id: 'used', n: '自己入貨同砌機賣', rev: c.S.wkGot || 0, hrs: null, on: c.S.lots + c.S.builds > 0, stuck: c.stale ? c.stale + ' 部放咗超過八週未賣' : '', ai: aiL(['resale']).filter(x => /AI/.test(x)), next: c.S.lots + c.S.builds ? '貨架 ' + c.listed.length + ' 部放售、' + c.pend.length + ' 部翻新或砌緊' : '零件倉 → 二手同散裝機 入第一批貨' },
    { id: 'b2b', n: '企業合約', rev: rb.b2b || 0, hrs: c.bbT + (A.b2b || 0), on: bzA('b2b'), stuck: bzA('b2b') && h.b2bN && c.f < 0.85 ? '師傅做唔切，合約客會唔續' : '', ai: aiL(['b2b']), next: bzA('b2b') ? (h.b2bN ? '而家 ' + h.b2bN + ' 份合約，上限 ' + DEPT.b2b.cap[bzA('b2b')] + ' 份' : '搵緊第一個客，口碑高啲易啲簽') : '去 AI → 多賺錢 開「企業同學校保養合約」' },
    { id: 'remote', n: '遙距支援', rev: rb.remote || 0, hrs: c.rmT + (A.remote || 0), on: bzA('remote'), stuck: bzA('remote') && c.f < 0.9 ? '師傅忙，遙距單排唔切' : '', ai: aiL(['remote']), next: bzA('remote') ? '每週約 ' + (h.remN || 0).toFixed(1) + ' 單' : '去 AI → 多賺錢 開「遙距軟件支援」' },
    { id: 'retail', n: '配件零售', rev: rb.retail || 0, hrs: A.retail || 0, on: 1, stuck: '', ai: aiL(['retail']), next: bzA('retail') ? '跟住到店人數升跌' : '部署「櫃枱配件推介」可以順手賣多啲' }
  ];
  L.forEach(x => { x.st = !x.on ? 'off' : x.stuck ? 'stuck' : 'on'; });
  return L;
}
PDEF.biz = { t: '生意模式', wide: 1, subs: () => { const c = bzCtx(); return [['map', '總覽', ''], ['repair', '維修', c.admStuck || c.f < 0.9 ? '卡住' : ''], ['used', '二手同散裝機', c.listed.length || ''], ['b2b', '企業合約', c.h.b2bN || ''], ['remote', '遙距支援', ''], ['retail', '配件零售', ''], ['cost', '成本面', '']]; } };
function bzMap() {
  const c = bzCtx(), L = bzStreams(c), tot = L.reduce((a, x) => a + x.rev, 0), mx = Math.max(1, ...L.map(x => x.rev)), on = L.filter(x => x.on).length, stk = L.filter(x => x.st === 'stuck').length;
  const best = L.filter(x => x.hrs > 0.5 && x.rev > 0).sort((a, b) => b.rev / b.hrs - a.rev / a.hrs)[0];
  let o = '<div class="kcs">' + kcard('上週總收入', fmt$(r0(tot)), '全部收入線') + kcard('收入線', on + ' / ' + L.length, '有開') + kcard('卡住', stk + ' 條', stk ? '睇紅色' : '冇', stk ? 'bad' : '') + (best ? kcard('每個鐘收入最高', best.n, '約 ' + fmt$(r0(best.rev / best.hrs)) + '／小時，未扣入貨同零件') : '') + '</div>';
  o += '<h4>收入來源（上週）</h4><div class="rbars">' + L.slice().sort((a, b) => b.rev - a.rev).map(x => '<button class="rb st-' + x.st + '" data-act="sub" data-v="' + x.id + '"><span class="rn">' + x.n + '</span>' + hb(x.rev, mx, x.st === 'off' ? 'off' : 'ai') + '<em class="num">' + (x.on ? fmt$(r0(x.rev)) + ' · ' + (tot > 0 ? r0(100 * x.rev / tot) : 0) + '%' : '未開始') + '</em></button>').join('') + '</div>';
  o += '<h4>每條收入線</h4><div class="scards">' + L.map(x => '<button class="sc st-' + x.st + '" data-act="sub" data-v="' + x.id + '"><div class="pt"><b>' + x.n + '</b><span class="tag">' + (x.st === 'off' ? '未開始' : x.st === 'stuck' ? '卡住' : '進行中') + '</span></div>' +
    '<span class="num">' + (x.on ? fmt$(r0(x.rev)) + '／週' : '—') + (x.hrs != null && x.on ? ' · ' + x.hrs.toFixed(0) + ' 小時' + (x.hrs > 0.5 ? ' · 每鐘 ' + fmt$(r0(x.rev / x.hrs)) : '') : '') + '</span>' +
    (x.ai.length ? '<span class="ais">' + x.ai.map(a => '<i class="' + (/AI/.test(a) ? 'ai' : '') + '">' + a + '</i>').join('') + '</span>' : '<span class="hint">冇用 AI</span>') +
    (x.stuck ? '<i class="why">' + x.stuck + '</i>' : '') + '<span class="nx">下一步：' + x.next + '</span></button>').join('') + '</div>' + BZLEG + '<p class="hint">工時係師傅加行政嘅估算；自己入貨同砌機嘅落手時間喺工單入面計，呢度唔重複。全部數字係示範估算。</p>';
  return o;
}
function bzRepair() {
  const c = bzCtx(), h = c.h, A = c.A, rb = c.rb, s = c.s, repT = Math.max(0, (h.needH || 0) - (h.exH || 0)), soc = bzA('social'), pr = bzA('promo');
  const nodes = [
    bzNode('宣傳拉客', { dep: 'social', v: soc ? '新客 +' + r0(100 * (h.socInq || 0) / Math.max(1, h.inq - (h.socInq || 0))) + '%' : '靠行過同熟客', h: A.social || 0, note: pr ? '淡市推廣 ' + (aiReal('promo') ? 'AI' : '工具') + ' L' + pr : '' }),
    bzNode('查詢', { dep: 'reply', v: r0(h.inq) + ' 個', h: A.reply, note: '冇落單 ' + r0((h.inq || 0) - (h.booked || 0)) + ' 個' }),
    bzNode('報價預約', { dep: 'sched', v: r0(h.booked) + ' 個預約', h: A.sched }),
    bzNode('到店開單', { dep: 'intake', v: r0(h.arrive) + ' 部', h: A.intake, stuck: c.admStuck ? '行政 ' + (h.admLoad || 0).toFixed(0) + ' 小時，人手只夠 ' + c.capA.toFixed(0) : '' }),
    bzNode('診斷', { dep: 'diag', v: r0(h.accepted) + ' 部接單', note: (h.needH0 || 0) - (h.needH || 0) > 0.5 ? 'AI 慳師傅 ' + ((h.needH0 || 0) - (h.needH || 0)).toFixed(0) + ' 小時' : '唔接單收檢查費 ' + fmt$(r0(rb.check)) }),
    bzNode('查料訂料', { dep: 'parts', v: c.cover != null ? '有料率 ' + r0(c.cover * 100) + '%' : '', h: A.parts, stuck: c.cover != null && c.cover < 0.85 ? '有單等零件' : '' }),
    bzNode('維修', { v: r0(h.done) + ' 部完成', h: repT, stuck: c.f < 0.9 ? '師傅做唔切，約 ' + r0(h.lost) + ' 單拖落下週' : '' }),
    bzNode('交機收錢', { v: fmt$(r0((rb.repair || 0) + (rb.check || 0))), note: '返修率 ' + ((h.retRate || 0) * 100).toFixed(0) + '%' }),
    bzNode('保養跟進', { dep: 'care', h: A.care }),
    bzNode('帳目', { dep: 'books', h: A.books })
  ];
  return '<p class="hint">一部機由客人搵你到收錢嘅每一步（上週數字，估算）。每格寫住邊個崗位負責；撳 AI 面板可以升級。</p>' + bzFlow(nodes) + BZLEG + '<div class="prow"><button class="pill" data-act="goto" data-v="ai:save">去 AI → 慳時間</button><button class="pill" data-act="goto" data-v="tickets:now">睇工單</button></div>';
}
function bzUsed() {
  const c = bzCtx(), h = c.h, S = c.S, rl = bzA('resale'), off = rl ? '' : 'off', sh = G.shelf || [];
  const eng = sh.filter(x => x.eng), own = sh.filter(x => !x.eng && !x.bld), bld = sh.filter(x => x.bld);
  const pL = c.pend.filter(t => !t.build).length, pB = c.pend.filter(t => t.build).length, rc = G.tickets.filter(t => t.cat === 'resale' && t.st !== 'done').length;
  const lst = L => L.filter(x => x.st === 'list').length, sold = L => L.filter(x => x.st === 'sold').length;
  let o = '<h4>一、客人賣機畀你（回收）</h4>' + bzFlow([
    bzNode('客人想賣機', { dep: 'resale', st: off, v: rl ? (h.resN || 0).toFixed(1) + ' 部／週' : '' }),
    bzNode('估價查鎖', { dep: 'resale', st: off, h: rl ? c.A.resale || 0 : null, note: rl >= 2 ? 'AI 睇相同查序號' : rl ? '人手睇機' : '' }),
    bzNode('清資料翻新', { st: off, v: rc ? rc + ' 張單' : '', h: rl ? c.rsT : null, stuck: rl && c.f < 0.9 ? '師傅忙' : '' }),
    bzNode('上架', { dep: 'resale', st: off, v: lst(eng) + ' 部放售' }),
    bzNode('賣出', { st: off, v: fmt$(r0(c.rb.resale)) + '／週', note: '回收收入按引擎計' })
  ]);
  const so = S.lots ? '' : 'off', sb = S.builds ? '' : 'off';
  o += '<h4>二、自己入二手貨</h4>' + bzFlow([
    bzNode('入貨（一批五部）', { st: so, v: S.lots + ' 批' }),
    bzNode('翻新評級', { st: so, v: pL + ' 部翻新中', note: '落手做或者交師傅' }),
    bzNode('上架', { dep: 'resale', st: so, v: lst(own) + ' 部放售', stuck: own.filter(x => x.st === 'list' && c.s.week - x.wk > 8).length ? '有貨放咗八週以上，市價開始跌' : '' }),
    bzNode('賣出', { st: so, v: sold(own) + ' 部（近 12 週）' }),
    bzNode('售後', { st: so, v: '退貨 ' + S.ret + ' 部' })
  ]);
  o += '<h4>三、網上買零件砌散裝機</h4>' + bzFlow([
    bzNode('網上買零件', { st: sb, v: S.builds + ' 套' }),
    bzNode('砌機測試', { st: sb, v: pB + ' 部砌緊', note: '落手做「砌機」' }),
    bzNode('上架', { st: sb, v: lst(bld) + ' 部放售' }),
    bzNode('賣出', { st: sb, v: sold(bld) + ' 部（近 12 週）' })
  ]);
  const net = S.got - S.spent;
  o += '<div class="kcs">' + kcard('入貨同零件累計', fmt$(S.spent), '自己入貨同砌機') + kcard('賣出累計', fmt$(S.got), S.sold + ' 部') + kcard('暫時淨額', fmt$(net), net < 0 ? '貨仲喺架上' : '已經回本', net < 0 ? 'bad' : '') + kcard('上週賣出', S.wkSold + ' 部', fmt$(S.wkGot)) + '</div>' + BZLEG +
    '<div class="prow"><button class="pill" data-act="goto" data-v="stock:sale">去入貨同睇貨架</button>' + (rl < 2 ? '<button class="pill" data-act="goto" data-v="resale">升回收 AI</button>' : '') + '</div>';
  return o;
}
function bzB2B() {
  const c = bzCtx(), h = c.h, l = bzA('b2b'), off = l ? '' : 'off', cap = DEPT.b2b.cap[l] || 0;
  return '<p class="hint">簽附近公司、學校、補習社嘅電腦保養月費合約。每份約 ' + fmt$(DEPT.b2b.fee) + '／月（估算），師傅每週要上門。</p>' + bzFlow([
    bzNode('搵客', { dep: 'b2b', st: off, note: l ? '每週簽約機會約 ' + r0(DEPT.b2b.win[l] * 100) + '%（口碑影響）' : '' }),
    bzNode('簽約', { dep: 'b2b', st: off, v: (h.b2bN || 0) + ' / ' + cap + ' 份', note: l && (h.b2bN || 0) >= cap ? '到上限，升級先簽到多啲' : '' }),
    bzNode('清單同月報', { dep: 'b2b', st: off, h: l ? c.A.b2b || 0 : null }),
    bzNode('每週保養', { st: off, h: l ? c.bbT : null, stuck: l && h.b2bN && c.f < 0.85 ? '師傅做唔切，會違約' : '' }),
    bzNode('收月費', { st: off, v: fmt$(r0(c.rb.b2b)) + '／週' })
  ]) + BZLEG + '<div class="prow"><button class="pill" data-act="goto" data-v="b2b">' + (l ? '睇企業合約 AI' : '開企業合約') + '</button></div>';
}
function bzRemote() {
  const c = bzCtx(), h = c.h, l = bzA('remote'), off = l ? '' : 'off', R = DEPT.remote;
  return '<p class="hint">中毒、慢、裝軟件呢類問題，唔使搬機嚟舖。每單約 ' + fmt$(r0(R.price * c.s.pm)) + '（估算）。師傅喺電腦前面處理，所以冇落手做模擬。</p>' + bzFlow([
    bzNode('客人查詢', { dep: 'reply', st: off, v: l ? (h.remN || 0).toFixed(1) + ' 單／週' : '' }),
    bzNode('分流', { dep: 'remote', st: off, h: l ? c.A.remote || 0 : null, note: l >= 2 ? 'AI 判斷係咪軟件問題' : l ? '師傅電話問' : '' }),
    bzNode('遙距處理', { st: off, h: l ? c.rmT : null, note: l ? '整唔掂約 ' + r0(lv(c.s, 'remote', R.fail) * 100) + '%，要叫客人拎嚟' : '', stuck: l && c.f < 0.9 ? '師傅忙' : '' }),
    bzNode('收費', { st: off, v: fmt$(r0(c.rb.remote)) + '／週' })
  ]) + BZLEG + '<div class="prow"><button class="pill" data-act="goto" data-v="remote">' + (l ? '睇遙距支援 AI' : '開遙距支援') + '</button></div>';
}
function bzRetail() {
  const c = bzCtx(), h = c.h, l = bzA('retail');
  return '<p class="hint">客人到店順手買保護貼、叉電線、保護殼。毛利約四成（估算）。</p>' + bzFlow([
    bzNode('客人到店', { v: r0(h.arrive) + ' 人' }),
    bzNode('推介', { dep: 'retail', note: l >= 2 ? '報價自動附配套' : l ? '收銀機提示' : '前台記得先講' }),
    bzNode('成交', { v: fmt$(r0(c.rb.retail)) + '／週' })
  ]) + BZLEG + '<div class="prow"><button class="pill" data-act="goto" data-v="retail">睇配件推介 AI</button></div>';
}
function bzCost() {
  const h = G.wk, C = h.cost || {}, CN = { cogs: '零件', ret: '保養返修', wage: '員工人工', mpf: '強積金', owner: '老闆底薪', rent: '租金', util: '水電上網', ai: 'AI 月費', aiErr: 'AI 出錯損失', ins: '保險', mk: '宣傳', card: '收款手續費', misc: '雜項', rma: '壞件退貨', oneoff: '一次性' };
  const ks = Object.keys(C).filter(k => Math.abs(C[k]) > 1).sort((a, b) => Math.abs(C[b]) - Math.abs(C[a])), mx = Math.max(1, ...ks.map(k => Math.abs(C[k])));
  const L = DEPTS.filter(d => kindOf(d) === 'cut');
  return '<h4>上週成本（估算）</h4><div class="rbars">' + ks.map(k => '<div class="rb"><span class="rn">' + (CN[k] || k) + (k === 'ai' || k === 'aiErr' ? ' <i class="aitag">AI</i>' : '') + '</span>' + hb(Math.abs(C[k]), mx, k === 'ai' || k === 'aiErr' ? 'ai' : C[k] < 0 ? 'good' : 'out') + '<em class="num">' + (C[k] < 0 ? '-' : '') + fmt$(r0(Math.abs(C[k]))) + '</em></div>').join('') + '</div><h4>慳成本嘅 AI</h4>' + bzFlow(L.map(d => bzNode(d.name, { dep: d.id, st: bzA(d.id) ? '' : 'off', v: bzA(d.id) ? '每週慳 ' + fmt$(r0((h.cut || {})[d.id])) : '', h: bzA(d.id) ? (h.adm || {})[d.id] || 0 : null })), 1) + '<p class="hint">三樣各自獨立，唔使跟次序。</p>' + BZLEG + '<div class="prow"><button class="pill" data-act="goto" data-v="ai:cut">去 AI → 慳成本</button></div>';
}
PBODY.biz = function () {
  if (!G.wk) return '<p class="empty">做完第一個星期先有數。</p>';
  const s = PANEL.sub;
  return s === 'repair' ? bzRepair() : s === 'used' ? bzUsed() : s === 'b2b' ? bzB2B() : s === 'remote' ? bzRemote() : s === 'retail' ? bzRetail() : s === 'cost' ? bzCost() : bzMap();
};
/* 跨面板跳轉：goto「面板:子頁」，或者淨係崗位 id（去 AI 詳情） */
ACT.goto = function (v) { if (DEPT[v]) return openPanel('ai', v); const p = v.split(':'); openPanel(p[0], p[1]); };
