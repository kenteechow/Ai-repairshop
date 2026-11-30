/* =====================================================================
   v1.9.22 返修原因分析、AI「品質檢查」、交機前測試標準、到貨抽驗、返修單優先
   用戶原話：「客人回來返修是什麽原因，有什麽ai/店鋪策略可以改善嗎」→「加吧」
   - 每張返修單記低原因（t.rc）：漏試、手工、師傅粗心、士氣低、次貨、第二個問題冇講、測試太快、遲啲先壞。
   - 引擎嗰層（每週保養返修）分零件同誤診兩部分，喺 p_engine.js 記 retPart、retDiag、qcAvoid。
   - 交機前測試標準（G.s.qcStd，對照店都跟）：快／標準／嚴格。
   - 「品質檢查」AI 崗位（p_depts.js qc，慳成本組）：減返修、交機前攔截、分析原因。
   - 到貨抽驗（G.inspect）：到貨每件 2 分鐘（L3 治具 1 分鐘），抽到次貨即刻退。
   - 返修單優先（G.redoFirst）：返修單排第一，即日搞掂口碑 +0.2。
   全部比例係遊戲設定嘅估算。
   ===================================================================== */
const RCN = { test: '交機前漏試', hand: '落手做手工差', sloppy: '師傅粗心', mood: '師傅士氣低', fake: '用咗次貨', x2: '拆開見到嘅問題冇同客講', fast: '測試太快', late: '遲啲先壞（保養期內）', latepaid: '遲啲先壞（過咗保養）', other: '其他' };
const RCCOL = { test: '#2a78d6', hand: '#7a5af0', sloppy: '#d06a2a', mood: '#c2410c', fake: '#c0392b', x2: '#0f9d8a', fast: '#b8860b', late: '#6b8e23', latepaid: '#8a9a5b', other: '#a05a7a' };
function qcEnsure() { G.retLog = G.retLog || []; G.qcLog = G.qcLog || []; G.inspLog = G.inspLog || []; if (G.s && !G.s.qcStd) G.s.qcStd = 'std'; }
function qcStdOf() { return QCSTD[G.s.qcStd] || QCSTD.std; }
function qcCatchP() { return Math.min(0.85, qcStdOf().cat + lvx(G.s, 'qc', DEPT.qc.catch)); }
function qcTrim() { const w = G.s.week - 26; ['retLog', 'qcLog', 'inspLog'].forEach(k => { G[k] = (G[k] || []).filter(x => x.w >= w); }); }

/* 做完一張單：測試太快會多啲漏；覆檢有機會攔截；返修單優先即日做好加口碑；遲啲先壞嘅機會跟測試標準同 AI 減 */
const finishTicket0q = finishTicket;
finishTicket = function (t) {
  const nL = (G.lateQ || []).length, r = finishTicket0q.apply(this, arguments); qcEnsure();
  if (!t || t.biz || t.st !== 'ready') return r;
  if (t.back) { if (G.redoFirst && G.day === t.day) { G.s.rep = clamp(G.s.rep + 0.2, 5, 98); glog('維修', '#' + t.id + ' 返修單即日優先搞掂，客人冇咁嬲。口碑 +0.2。'); } return r; }
  if (!(t.price > 0)) return r;
  if (!t.redo && G.s.qcStd === 'fast' && gr() < 0.03) { t.redo = 1; t.rc = 'fast'; }
  if (t.redo && gr() < qcCatchP()) {
    G.qcLog.push({ w: G.s.week, d: G.day, rc: t.rc || 'other', who: t.who || null });
    glog('維修', '#' + t.id + ' 交機前覆檢發現「' + (RCN[t.rc] || '有問題') + '」，即場補做好先交機，冇變返修。'); t.redo = 0; t.qcFix = 1;
  }
  const L = G.lateQ || [], k = qcStdOf().ret * lvx(G.s, 'qc', DEPT.qc.ret);
  if (L.length > nL && k < 1 && gr() < 1 - k) L.pop();
  return r;
};
/* 記低每張返修單嘅原因 */
const redoTicket0q = redoTicket;
redoTicket = function (t) {
  qcEnsure(); G.retLog.push({ w: G.s.week, d: G.day, rc: t.rc || 'other', who: t.who || null, dev: t.dev, svc: t.svc }); qcTrim();
  return redoTicket0q.apply(this, arguments);
};
const rlBack0q = rlBack;
rlBack = function (x, price, svc) {
  qcEnsure(); G.retLog.push({ w: G.s.week, d: G.day, rc: x.fake ? 'fake' : price ? 'latepaid' : 'late', who: null, dev: x.dev, svc: x.svc, paid: price ? 1 : 0 }); qcTrim();
  return rlBack0q.apply(this, arguments);
};
/* 返修單優先：排喺趕時間嘅客前面 */
const tkPrio0q = tkPrio;
tkPrio = function (t) { return G.redoFirst && t.back ? -0.5 : tkPrio0q(t); };
/* 到貨抽驗：每件到貨花 2 分鐘（L3 治具 1 分鐘），次貨六成半抽得到，即刻退返供應商（全數退款） */
const stockTick0q = stockTick;
stockTick = function () {
  const b0 = {}; Object.keys(G.stock).forEach(k => { b0[k] = G.stock[k].bad || 0; });
  const ords = G.orders.slice(); stockTick0q(); if (!G.inspect) return;
  let units = 0; ords.forEach(o => { if (G.orders.indexOf(o) < 0) units += o.qty; }); if (!units) return;
  qcEnsure(); G.inspMin = (G.inspMin || 0) + units * (lvlOf(G.s, 'qc') >= 3 ? 1 : 2);
  let caught = 0, ref = 0;
  Object.keys(G.stock).forEach(k => { const s = G.stock[k], nb = (s.bad || 0) - (b0[k] || 0); for (let i = 0; i < nb; i++) if (gr() < 0.65 && s.q > 0) { s.q--; s.bad--; caught++; ref += skuBuyCost(k); } });
  G.inspLog.push({ w: G.s.week, n: units, bad: caught });
  if (caught) { oneOff(G.s, Math.round(ref), '入貨退款（到貨抽驗退次貨）'); glog('倉存', '到貨抽驗：' + units + ' 件入面搵到 ' + caught + ' 件次貨，即刻退返供應商（全數退款）。'); }
};
/* 抽驗工時下星期一計入行政工時（引擎 adm.insp） */
const startWeek0q = startWeek;
startWeek = function () { if (G && G.s) { G.s.inspH = (G.inspMin || 0) / 60; G.inspMin = 0; } return startWeek0q.apply(this, arguments); };

/* ---------- 返修頁（生意 → 返修） ---------- */
function qcWho(id) { return !id ? '（未知）' : id === 'owner' ? '你（老闆）' : id; }
function qcStats(n) {
  qcEnsure(); const w0 = G.s.week - n + 1, R = G.retLog.filter(x => x.w >= w0), C = G.qcLog.filter(x => x.w >= w0);
  const by = {}; R.forEach(x => { by[x.rc] = (by[x.rc] || 0) + 1; });
  const done = {}; G.tickets.filter(t => t.st === 'done' && !t.back && !t.biz && t.price > 0 && t.day >= G.day - n * 7 && t.who).forEach(t => { done[t.who] = (done[t.who] || 0) + 1; });
  const who = {}; R.forEach(x => { if (x.who) who[x.who] = (who[x.who] || 0) + 1; });
  const H = (G.s.hist || []).slice(-n), eng = { ret: 0, part: 0, diag: 0, av: 0, done: 0 };
  H.forEach(h => { eng.ret += h.returns || 0; eng.part += h.retPart || 0; eng.diag += h.retDiag || 0; eng.av += h.qcAvoid || 0; eng.done += h.done || 0; });
  return { R: R, C: C, by: by, done: done, who: who, eng: eng, n: n };
}
function qcTips(S) {
  const T = [], by = S.by, tot = S.R.length || 1, d = DEPT, s = G.s;
  if (S.eng.part > S.eng.diag && s.grade !== 'A') T.push(['零件等級', '保養返修大部分係零件質素引起（估計 ' + Math.round(S.eng.part) + ' 張 vs 誤診 ' + Math.round(S.eng.diag) + ' 張）。轉用原裝零件，返修率由 ' + (s.grade === 'C' ? '14%' : '8%') + ' 降到約 3.5%，但成本貴啲。', 'goto', 'biz:ops']);
  if (S.eng.diag > 0.5 && lvlOf(s, 'diag') < 2) T.push(['診斷', '誤診引起嘅返修估計 ' + Math.round(S.eng.diag) + ' 張。升「診斷助手」L2，誤診由約 5% 降到約 3%（記住開人工審核）。', 'goto', 'diag']);
  if ((by.fake || 0) > 0) T.push(['次貨', '有 ' + by.fake + ' 張返修係用咗次貨。' + ((G.sup || 'ssp') === 'online' ? '你而家用網上渠道（次貨率約 9%），可以轉深水埗或者原廠；' : '') + (G.inspect ? '到貨抽驗已經開咗。' : '開「到貨抽驗」可以喺入倉前退走大部分次貨。'), 'qcInsp', G.inspect ? '' : '1']);
  if ((by.test || 0) + (by.fast || 0) > 0) T.push(['測試', '有 ' + ((by.test || 0) + (by.fast || 0)) + ' 張係交機前冇試到。' + (s.qcStd !== 'strict' ? '改用「嚴格」測試標準，' : '') + (lvlOf(s, 'qc') < 2 ? '或者升「品質檢查」L2，AI 對清單搵漏項。' : ''), 'qcStd', 'strict']);
  if ((by.hand || 0) > 0) T.push(['手工', '有 ' + by.hand + ' 張係落手做低過 60 分。喺練習枱練多幾次（熟練度高做得快啲同穩啲），或者交畀熟手師傅做。', 'goto', 'tickets:practice']);
  if ((by.sloppy || 0) + (by.mood || 0) > 0) T.push(['師傅', '有 ' + ((by.sloppy || 0) + (by.mood || 0)) + ' 張係師傅粗心或者士氣低。睇員工頁嘅特質同士氣，排班唔好太辛苦；「細心」特質嘅師傅會攔返四成。', 'goto', 'staff:team']);
  if ((by.x2 || 0) > 0) T.push(['溝通', '有 ' + by.x2 + ' 張係拆開見到第二個問題冇同客講。落手做時揀「同客講」，就算客唔做都唔會算你返修。', '', '']);
  if ((by.late || 0) + (by.latepaid || 0) > 0) T.push(['遲啲先壞', '有 ' + ((by.late || 0) + (by.latepaid || 0)) + ' 張係用咗一段時間先壞，多數同零件等級同次貨有關；嚴格測試同「品質檢查」AI 都減到少少。', '', '']);
  if (!T.length) T.push(['未有明顯問題', S.R.length ? '返修原因分散，暫時冇一樣特別多。' : '呢段時間未有返修單。', '', '']);
  return T;
}
function qcBars(by, tot) {
  const K = Object.keys(RCN).filter(k => by[k]); if (!K.length) return '<p class="empty">呢段時間未有返修單。</p>';
  const mx = Math.max(...K.map(k => by[k]));
  return '<div class="qcbars">' + K.sort((a, b) => by[b] - by[a]).map(k => '<div class="qcb"><span>' + RCN[k] + '</span><i><b style="width:' + (by[k] / mx * 100).toFixed(1) + '%;background:' + RCCOL[k] + '"></b></i><em class="num">' + by[k] + ' 張 · ' + Math.round(by[k] / tot * 100) + '%</em></div>').join('') + '</div>';
}
function qcHTML() {
  qcEnsure(); const S = qcStats(G.qcN || 8), s = G.s, L = lvlOf(s, 'qc'), tot = S.R.length, ai = L >= 2;
  const doneN = Object.values(S.done).reduce((a, b) => a + b, 0), engRate = S.eng.done ? S.eng.ret / S.eng.done : 0;
  let h = '<div class="prow"><span>時段</span><span class="seg">' + [[4, '近 4 週'], [8, '近 8 週'], [26, '近半年']].map(x => '<button data-act="qcN" data-v="' + x[0] + '" aria-pressed="' + ((G.qcN || 8) === x[0]) + '">' + x[1] + '</button>').join('') + '</span></div>';
  h += '<div class="kcs">' + kcard('返修單', tot + ' 張', '遊戲入面真係返嚟嘅', tot ? 'bad' : '') + kcard('交機前攔截', S.C.length + ' 張', '覆檢發現即場補做', S.C.length ? 'good' : '') +
    kcard('估計保養返修', Math.round(S.eng.ret) + ' 張', '引擎每週計 · 約 ' + (engRate * 100).toFixed(1) + '%') + kcard('品質檢查慳咗', Math.round(S.eng.av) + ' 張', L ? '「品質檢查」L' + L : '未用「品質檢查」') + '</div>';
  h += '<h3>返修原因</h3><p class="hint">工單入面每張返修單嘅原因。' + (tot ? '' : '') + '</p>' + qcBars(S.by, tot || 1);
  h += '<h4>引擎估計嘅保養返修</h4><div class="qcbars">' + [['零件質素（' + ({ A: '原裝', B: '副廠', C: '拆機件' }[s.grade] || '副廠') + '）', S.eng.part, '#d06a2a'], ['誤診', S.eng.diag, '#2a78d6']].map(x => '<div class="qcb"><span>' + x[0] + '</span><i><b style="width:' + (S.eng.ret ? x[1] / S.eng.ret * 100 : 0).toFixed(1) + '%;background:' + x[2] + '"></b></i><em class="num">' + x[1].toFixed(1) + ' 張</em></div>').join('') + '</div><p class="hint">每週按完成單數乘返修率計，影響「保養返修」開支同客人體驗分；係估算，唔係逐張單。</p>';
  const W = Object.keys(S.done).concat(Object.keys(S.who)).filter((v, i, a) => a.indexOf(v) === i);
  if (W.length) h += '<h4>邊個做嘅</h4><table class="tbl qct"><tr><th>師傅</th><th>做完</th><th>返修</th><th>返修率</th></tr>' + W.map(id => { const d = S.done[id] || 0, r = S.who[id] || 0; return '<tr><td>' + qcWho(id) + '</td><td class="num">' + d + '</td><td class="num">' + r + '</td><td class="num">' + (d ? (r / d * 100).toFixed(1) + '%' : '—') + '</td></tr>'; }).join('') + '</table><p class="hint">只計遊戲入面派咗畀人嘅單；遲啲先壞嘅返修唔計人。</p>';
  h += '<h3>' + (ai ? 'AI 返修分析（品質檢查 L' + L + '）' : '建議') + '</h3>' + (ai ? '' : '<p class="hint">升「品質檢查」L2，AI 會每週自動做呢個分析同提醒你；而家係按數字列出。</p>') + '<div class="qctips">' + qcTips(S).map(t => '<div class="qctip"><b>' + t[0] + '</b><span>' + t[1] + '</span>' + (t[2] ? '<button class="mini" data-act="' + t[2] + '" data-v="' + t[3] + '">' + (t[2] === 'goto' ? '去睇' : t[2] === 'qcStd' ? '改用嚴格' : '開抽驗') + '</button>' : '') + '</div>').join('') + '</div>';
  const SD = [['fast', '快', '每張單慳約 2 分鐘；保養返修多兩成半，另外約 3% 單會漏試'], ['std', '標準', '跟清單試；交機前攔到一成'], ['strict', '嚴格', '每張單多約 5 分鐘；保養返修少兩成，交機前攔到三成半']];
  h += '<h3>店舖策略</h3><div class="qcpol"><div><b>交機前測試標準</b><span class="seg">' + SD.map(x => '<button data-act="qcStd" data-v="' + x[0] + '" aria-pressed="' + (s.qcStd === x[0]) + '">' + x[1] + '</button>').join('') + '</span><small>' + SD.find(x => x[0] === s.qcStd)[2] + '。隔籬對照店都跟呢個設定。</small></div>' +
    '<div><b>到貨抽驗</b><span class="seg"><button data-act="qcInsp" data-v="1" aria-pressed="' + !!G.inspect + '">開</button><button data-act="qcInsp" data-v="0" aria-pressed="' + !G.inspect + '">關</button></span><small>每件到貨花 ' + (L >= 3 ? 1 : 2) + ' 分鐘行政工時，次貨六成半入倉前抽到，即刻退返供應商。' + (G.inspLog.length ? ' 近期抽咗 ' + G.inspLog.filter(x => x.w >= G.s.week - 3).reduce((a, x) => a + x.n, 0) + ' 件，退咗 ' + G.inspLog.filter(x => x.w >= G.s.week - 3).reduce((a, x) => a + x.bad, 0) + ' 件。' : '') + '</small></div>' +
    '<div><b>返修單優先</b><span class="seg"><button data-act="qcFirst" data-v="1" aria-pressed="' + !!G.redoFirst + '">開</button><button data-act="qcFirst" data-v="0" aria-pressed="' + !G.redoFirst + '">關</button></span><small>返修客排第一，即日搞掂口碑 +0.2（原本返修扣 0.5）；其他客會等耐少少。</small></div></div>';
  const wk = G.wk || {}, mx = { h: 1, t: Math.max(1, wk.needH0 || 0), m: Math.max(1, (wk.cut || {}).qc || 1) };
  h += '<h3>AI 崗位：品質檢查同返修分析</h3><div class="aicards">' + aiCard(DEPT.qc, wk, mx) + '</div>';
  return h;
}
ACT.qcN = v => { G.qcN = +v; delete UIC.panel; renderGameUI(); };
ACT.qcStd = v => { if (!QCSTD[v]) return; G.s.qcStd = v; toast('交機前測試標準改做「' + QCSTD[v].n + '」，下星期起計返修率。'); delete UIC.panel; renderGameUI(); };
ACT.qcInsp = v => { G.inspect = v === '1'; toast(G.inspect ? '開咗到貨抽驗。' : '關咗到貨抽驗。'); delete UIC.panel; renderGameUI(); };
ACT.qcFirst = v => { G.redoFirst = v === '1'; toast(G.redoFirst ? '返修單會排第一。' : '返修單照普通次序。'); delete UIC.panel; renderGameUI(); };
const PDEF_BIZ0q = PDEF.biz.subs;
PDEF.biz.subs = () => { const L = PDEF_BIZ0q(); qcEnsure(); const n = G.retLog.filter(x => x.w >= G.s.week - 3).length; L.splice(Math.max(1, L.findIndex(x => x[0] === 'alloc')), 0, ['ret', '返修', n || '']); return L; };
const PBODY_BIZ0q = PBODY.biz;
PBODY.biz = function () { return PANEL.sub === 'ret' ? qcHTML() : PBODY_BIZ0q.apply(this, arguments); };
/* 經營策略頁加一行指去返修頁 */
const stratHTML0q = stratHTML;
stratHTML = function () { return stratHTML0q() + '<h3>返修</h3><p class="hint">交機前測試標準（而家「' + qcStdOf().n + '」）、到貨抽驗、返修單優先，喺「返修」頁設定。</p><button class="pill" data-act="goto" data-v="biz:ret">去返修頁</button>'; };
