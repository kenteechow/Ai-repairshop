/* p_strat（v1.6.5）：經營策略。客人講價唔再次次彈窗：按客人類型預先揀做法，客人一講價就自動照做；揀「每次問我」先彈窗。
   機率同金額係遊戲設定（示範估算）。 */
const HAGP = [['cut', '減一成'], ['gift', '送保護貼同清潔'], ['no', '唔減'], ['ai', '交畀 AI 回覆'], ['ask', '每次問我']];
const HAGT = [['savvy', '識貨'], ['rush', '趕時間'], ['naive', '乜都唔識'], ['other', '普通客']];
const HAGP0 = { savvy: 'gift', rush: 'gift', naive: 'gift', other: 'gift' };   /* 預設：送嘢，平均損失最少 */
/* 唔同客人反應唔同：識貨嘅易走單、少收貨；趕時間嘅唔太計較 */
const HAGWALK = { savvy: 0.45, rush: 0.2, naive: 0.25, other: 0.35 }, HAGGIFT = { savvy: 0.55, rush: 0.8, naive: 0.85, other: 0.7 };
function hagType(t) { return CTYPE[t.ct] ? t.ct : 'other'; }
function hagWalk(t) { return HAGWALK[hagType(t)]; }
function hagGift(t) { return HAGGIFT[hagType(t)]; }
function hagPols() { return G.hagPol || (G.hagPol = Object.assign({}, HAGP0)); }
function hagPolicy(t) { const p = hagPols()[hagType(t)] || 'ask'; return p === 'ai' && G.s.ai.reply.lvl < 2 ? 'ask' : p; }
/* 每 $1,000 嘅單平均少收幾多（走單當成單冇咗） */
function hagExp(how, k) {
  const w = HAGWALK[k], g = HAGGIFT[k], lv = G.s.ai.reply.lvl;
  if (how === 'cut') return 100; if (how === 'gift') return 30 + (1 - g) * 50; if (how === 'no') return w * 1000;
  if (how === 'ai') { if (lv < 2) return null; const full = lv >= 3 ? 0.6 : 0.5, walk = lv >= 3 ? 0.08 : 0.15; return (1 - full - walk) * 50 + walk * 1000; }
  return null;
}
/* 照做一次，記低結果 */
function hagRun(t, how, auto) {
  const p0 = t.price, k = hagType(t), m = haggle(t, how); if (!m) return '';
  const walk = /走單/.test(t.svc), loss = walk ? p0 : p0 - t.price + (how === 'gift' ? 30 : 0);
  (G.hagLog = G.hagLog || []).push({ w: G.s.week, k: k, how: how, p: p0, loss: loss, walk: walk ? 1 : 0, auto: auto ? 1 : 0 }); if (G.hagLog.length > 300) G.hagLog.shift();
  return m;
}
/* 客人講價嗰下：有策略就自動做，回傳 true；「每次問我」回傳 false（入彈窗隊） */
function hagAuto(t) {
  const how = hagPolicy(t); if (how === 'ask') return false;
  const m = hagRun(t, how, 1); if (m && typeof toast === 'function' && MODE === 'game') toast('#' + t.id + ' ' + t.cust + ' 講價，按經營策略「' + HAGP.find(x => x[0] === how)[1] + '」：' + m);
  return true;
}
function stratHTML() {
  const P = hagPols(), lv = G.s.ai.reply.lvl, L = (G.hagLog || []).filter(x => x.w > G.s.week - 4);
  let o = '<h3>客人講價</h3><p class="hint">客人講價嗰陣自動照你揀嘅做法，唔再次次彈窗；揀「每次問我」先會彈。定價倍率越高，越多客講價。' + (lv < 2 ? '部署「查詢同報價」AI L2 先可以揀「交畀 AI 回覆」。' : '') + '</p>';
  o += '<div class="hagt">' + HAGT.map(k => '<div class="hagr"><b>' + k[1] + '</b><span class="seg">' + HAGP.map(p => '<button data-act="hagPol" data-v="' + k[0] + ':' + p[0] + '" aria-pressed="' + (P[k[0]] === p[0]) + '"' + (p[0] === 'ai' && lv < 2 ? ' disabled title="要查詢同報價 AI L2"' : '') + '>' + p[1] + '</button>').join('') + '</span></div>').join('') + '</div>';
  /* 每種做法對每類客人：每 $1,000 單平均少收 */
  const cols = HAGP.filter(p => p[0] !== 'ask'), mx = 450;
  o += '<h4>每 $1,000 嘅單平均少收幾多（估算）</h4><div class="tw"><table class="hagx"><tr><th>客人</th>' + cols.map(p => '<th>' + p[1] + '</th>').join('') + '</tr>' + HAGT.map(k => {
    const v = cols.map(p => hagExp(p[0], k[0])), best = Math.min(...v.filter(x => x != null));
    return '<tr><td>' + k[1] + '<small>走單 ' + Math.round(HAGWALK[k[0]] * 100) + '%，收貨 ' + Math.round(HAGGIFT[k[0]] * 100) + '%</small></td>' + v.map((x, i) => '<td class="' + (x === best ? 'best' : '') + (P[k[0]] === cols[i][0] ? ' cur' : '') + '">' + (x == null ? '—' : '<span class="hb"><i style="width:' + Math.min(100, x / mx * 100).toFixed(0) + '%"></i></span><em class="num">' + fmt$(x) + '</em>') + '</td>').join('') + '</tr>';
  }).join('') + '</table></div><p class="hint">綠底係最少損失，框住係你而家揀緊。減一成口碑 +0.1；走單口碑 -0.2；送嘢唔收貨就再減半成。只計呢張單，冇計口碑同回頭客。</p>';
  const n = L.length, au = L.filter(x => x.auto).length, give = L.filter(x => !x.walk).reduce((a, x) => a + x.loss, 0), wk = L.filter(x => x.walk), wl = wk.reduce((a, x) => a + x.loss, 0);
  o += '<div class="kcs">' + kcard('近四週講價', n + ' 次', '自動處理 ' + au + ' 次') + kcard('讓咗', fmt$(give), '減價同送嘢') + kcard('走單', wk.length + ' 張', '少收 ' + fmt$(wl), wk.length ? 'bad' : '') + kcard('平均每次', n ? fmt$((give + wl) / n) : '—', '少收') + '</div>';
  return o + '<h3>收費同營運</h3>';
}
const PDEF_MONEY1 = PDEF.money.subs;
PDEF.money.subs = () => PDEF_MONEY1().map(s => s[0] === 'ops' ? ['ops', '經營策略', ''] : s);
const PBODY_MONEY1 = PBODY.money;
PBODY.money = function () { return PANEL.sub === 'ops' ? stratHTML() + PBODY_MONEY1() : PBODY_MONEY1(); };
ACT.hagPol = v => { const p = v.split(':'); hagPols()[p[0]] = p[1]; };
ACT.hagRem = v => { G.hagRem = !G.hagRem; ACT.hag(v); };
ACT.hagStrat = () => { modal(''); if (G.hagWas !== undefined) { G.paused = G.hagWas; G.hagWas = undefined; } openPanel('money', 'ops'); };
/* 彈窗：顯示類型、而家策略，可以「以後同類客人都咁做」 */
const ACT_HAG0 = ACT.hag;
ACT.hag = function (v) {
  ACT_HAG0(v); const t = G.tickets.find(x => x.id === +v); if (!t || t.hag !== 1) return; const k = hagType(t), kn = HAGT.find(x => x[0] === k)[1];
  const e = document.querySelector('#modal .mcol'); if (!e) return;
  e.insertAdjacentHTML('beforebegin', '<p class="hint">' + kn + '客人嘅經營策略而家係「' + HAGP.find(x => x[0] === (hagPols()[k] || 'ask'))[1] + '」。</p>');
  e.insertAdjacentHTML('afterend', '<div class="mbtns"><button class="pill" data-act="hagRem" data-v="' + t.id + '" aria-pressed="' + !!G.hagRem + '">' + (G.hagRem ? '已揀：' : '') + '以後' + kn + '客人都自動咁做</button><button class="pill" data-act="hagStrat">去經營策略設定</button></div>');
};
ACT.hagDo = function (v) {
  const p = v.split(':'), t = G.tickets.find(x => x.id === +p[0]); let m = '';
  if (t && t.hag === 1) { if (G.hagRem) { hagPols()[hagType(t)] = p[1]; G.hagRem = false; } m = hagRun(t, p[1], 0); }
  modal(m ? '<h2>講價結果</h2><p>' + m + '</p><div class="mbtns"><button class="pill pri" data-act="hagLater">知道</button></div>' : ''); if (!m && G.hagWas !== undefined) { G.paused = G.hagWas; G.hagWas = undefined; } UIC.panel = null; renderGameUI();
};
