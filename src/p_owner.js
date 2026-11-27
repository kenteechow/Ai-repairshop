/* p_owner（v1.7.0）：老闆自己嘅小金庫。老闆底薪（舖頭開支）每月入小金庫，扣生活費；可以注資入舖，每月自動分紅（v1.7.5：利潤一半），舖頭現金跌穿零可以自動注資。
   數字係示範估算。 */
const PURSE0 = { solo: 60000, community: 120000, old: 250000, allai: 120000 };
const LIVE = [[9000, '慳啲'], [12000, '普通'], [18000, '舒服啲']];
function ensurePurse() { return G.purse || (G.purse = { bal: PURSE0[G.sc] || 100000, live: 12000, auto: true, h: [], inj: 0, out: 0 }); }
function purseWeek() {
  const P = ensurePurse(); P.bal += (OWNER_PAY - P.live) / WPM;
  /* 舖頭現金跌穿零：自動由小金庫注資頂住（留低 $20,000 喺舖） */
  const c = cashNow();
  if (P.auto && c < 0 && P.bal > 0) { const a = Math.min(P.bal, Math.ceil((-c + 20000) / 1000) * 1000); purseMove(a, 1); }
  divWeek();
  P.h.push({ w: G.s.week, cash: Math.round(P.bal) }); if (P.h.length > 260) P.h.shift();
}
/* v1.7.5 分紅：每個月完咗，上個月舖頭利潤（經營盈虧加一次性，唔計老闆注資同提款）一半由舖頭轉入小金庫。
   舖頭要留 $20,000 週轉，唔夠就分少啲或者唔分；蝕錢嗰個月唔分。 */
const DIV_RATE = 0.5, DIV_KEEP = 20000;
function divProfit(c) { return Math.round(c.net); }   /* v1.9.17 c.net 已經唔計老闆注資同分紅 */
function divWeek() {
  const P = ensurePurse(), w = G.s.week; if (P.div === false || w < 2) return;
  const m = monIdx(w - 1); if (monIdx(w) === m || P.divM === m) return; P.divM = m;
  const c = finMonths(G.s).find(x => x.m === m); if (!c) return; const pr = divProfit(c); P.divs = P.divs || [];
  if (pr <= 0) { P.divs.push({ m: m, pr: pr, amt: 0 }); glog('財務', monName(m) + '舖頭蝕 ' + fmt$(-pr) + '，唔分紅。', 1); return; }
  const want = Math.round(pr * DIV_RATE / 100) * 100, amt = Math.max(0, Math.min(want, Math.floor((cashNow() - DIV_KEEP) / 100) * 100));
  P.divs.push({ m: m, pr: pr, amt: amt, want: want }); if (P.divs.length > 60) P.divs.shift();
  if (amt > 0) purseMove(-amt, 0, monName(m) + '分紅：利潤 ' + fmt$(pr) + ' 嘅一半');
  if (amt < want) glog('財務', monName(m) + '分紅應分 ' + fmt$(want) + '，舖頭要留 ' + fmt$(DIV_KEEP) + ' 週轉，' + (amt ? '只分咗 ' + fmt$(amt) : '今個月唔分') + '。', 1);
}
function purseMove(a, auto, why) {
  const P = ensurePurse(); a = Math.round(a); if (!a) return '';
  if (a > 0) { if (P.bal < a) return '小金庫唔夠錢。'; P.bal -= a; P.inj += a; oneOff(G.s, a, '老闆注資'); glog('財務', (auto ? '舖頭現金跌穿零，自動由小金庫注資 ' : '由小金庫注資 ') + fmt$(a) + ' 入舖。', 1); return '注資咗 ' + fmt$(a) + '。'; }
  const b = -a; if (cashNow() - b < 0) return '舖頭現金唔夠提。'; P.bal += b; P.out += b; oneOff(G.s, -b, '老闆提款（分紅）'); glog('財務', (why ? why + '：' : '由舖頭') + '提咗 ' + fmt$(b) + ' 入小金庫。', 1); return '提咗 ' + fmt$(b) + '。';
}
const startWeek1 = startWeek;
startWeek = function () { const r = startWeek1(); if (G && G.s && G.s.week > 1) purseWeek(); return r; };
function purseHTML() {
  const P = ensurePurse(), c = cashNow(), mo = OWNER_PAY - P.live;
  let o = '<div class="kcs">' + kcard('小金庫', fmt$(P.bal), '你自己嘅錢，唔計舖頭', P.bal < 0 ? 'bad' : '') + kcard('每月淨存', (mo >= 0 ? '+' : '') + fmt$(mo), '底薪 ' + fmt$(OWNER_PAY) + ' − 生活費 ' + fmt$(P.live), mo < 0 ? 'bad' : '') + kcard('累計注資入舖', fmt$(P.inj), '') + kcard('累計分紅', fmt$(P.out), '入咗小金庫') + kcard('舖頭現金', fmt$(c), '') + '</div>';
  o += '<div class="prow"><span>生活費</span><span class="seg">' + LIVE.map(x => '<button data-act="purseLive" data-v="' + x[0] + '" aria-pressed="' + (P.live === x[0]) + '">' + x[1] + ' ' + fmt$(x[0]) + '</button>').join('') + '</span></div>';
  o += '<div class="prow"><span>注資入舖</span>' + [10000, 50000].map(a => '<button class="pill" data-act="purseMove" data-v="' + a + '"' + (P.bal >= a ? '' : ' disabled') + '>' + fmt$(a) + '</button>').join('') + '</div>';
  { const on = P.div !== false, D = P.divs || [], last = D[D.length - 1], cur = finMonths(G.s).slice(-1)[0];
    o += '<div class="prow"><span>每月分紅（利潤一半入小金庫）</span><span class="seg"><button data-act="purseDiv" data-v="1" aria-pressed="' + on + '">開</button><button data-act="purseDiv" data-v="0" aria-pressed="' + !on + '">關</button></span><span class="hint">' + (cur ? '本月至今利潤 ' + fmt$(divProfit(cur)) + '，月尾預計分 ' + fmt$(Math.max(0, Math.round(divProfit(cur) * DIV_RATE / 100) * 100)) + '。' : '') + (last ? '上次：' + monName(last.m) + '利潤 ' + fmt$(last.pr) + '，分咗 ' + fmt$(last.amt) + '。' : '') + '</span></div>';
    if (D.length) o += '<h4>分紅記錄</h4><table class="ftab"><tr><th>月份</th><th>舖頭利潤</th><th>應分（一半）</th><th>實分</th></tr>' + D.slice(-6).reverse().map(x => '<tr><td>' + monName(x.m) + '</td><td' + (x.pr < 0 ? ' class="neg"' : '') + '>' + fmt$(x.pr) + '</td><td>' + fmt$(x.want || 0) + '</td><td>' + fmt$(x.amt) + '</td></tr>').join('') + '</table>'; }
  o += '<div class="prow"><span>舖頭現金跌穿零自動注資</span><span class="seg"><button data-act="purseAuto" data-v="1" aria-pressed="' + P.auto + '">開</button><button data-act="purseAuto" data-v="0" aria-pressed="' + !P.auto + '">關</button></span><span class="hint">開咗會留 $20,000 喺舖，直到小金庫用晒。</span></div>';
  if (P.h.length > 1) o += '<h4>小金庫（每週）</h4>' + finCashChart(P.h, [], { dead: false, label: '小金庫' }) + '<div class="fleg"><span class="k-me">小金庫</span></div>';
  return o + '<p class="hint">老闆底薪已經計喺舖頭開支；呢度係你自己袋入面嘅錢。注資同分紅喺「每月經營」計做一次性（「老闆注資／提款」），唔影響經營盈虧。分紅計法：上個月經營盈虧加一次性收支（唔計注資同分紅本身）嘅一半，舖頭最少留 $20,000 週轉。開局小金庫同生活費係估算。舖頭現金跌穿 -$50,000 就結業，小金庫係最後一道防線。</p>';
}
const PDEF_MONEY2 = PDEF.money.subs;
PDEF.money.subs = () => { const L = PDEF_MONEY2(); L.splice(3, 0, ['purse', '小金庫', '']); return L; };
const PBODY_MONEY2 = PBODY.money;
PBODY.money = function () { return PANEL.sub === 'purse' ? purseHTML() : PBODY_MONEY2(); };
ACT.purseDiv = v => { ensurePurse().div = v === '1'; };
ACT.purseMove = v => { const m = purseMove(+v); if (m) toast(m); };
ACT.purseLive = v => { ensurePurse().live = +v; };
ACT.purseAuto = v => { ensurePurse().auto = v === '1'; };
