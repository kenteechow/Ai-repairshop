/* 每個開局跑一年：none（唔用 AI、唔調人手）同 smart（逐步上 AI、跟工作量調人手）。
   用法：node tests/balance_test.js */
const fs = require('fs'), path = require('path'), vm = require('vm');
const src = ['p_consts.js', 'p_depts.js', 'p_engine.js'].map(f => fs.readFileSync(path.join(__dirname, '../src', f), 'utf8')).join('\n');
const ctx = {}; vm.createContext(ctx);
vm.runInContext(src + '\nthis.API={SCEN,DEPTS,simulate,newShop,shopStep,deployAI,RNG,WPM,fmt$};', ctx);
const { SCEN, DEPTS, simulate, WPM } = ctx.API;
const L2 = {}; DEPTS.forEach(d => L2[d.id] = 2);
let fail = 0;
function row(sc, name, cfg) {
  const out = [];
  for (let seed = 1; seed <= 5; seed++) out.push(simulate(Object.assign({ sc, seed, weeks: 52, noShadow: true }, cfg)).sum);
  const avg = k => out.reduce((a, o) => a + o[k], 0) / out.length;
  const dead = out.filter(o => o.dead).length;
  console.log(sc.padEnd(10), name.padEnd(6), 'cash', String(Math.round(avg('cash'))).padStart(9), 'profit/mo', String(Math.round(avg('profit') / 12)).padStart(8),
    'jobs/wk', avg('jobs').toFixed(0).padStart(4), 'exp', avg('exp').toFixed(0), 'wait', avg('wait').toFixed(1), 'adm', avg('adm0').toFixed(0) + '>' + avg('adm').toFixed(0), 'staff', avg('staffN').toFixed(1), 'dead', dead + '/5');
  return { dead, cash: avg('cash'), profit: avg('profit') };
}
for (const sc of Object.keys(SCEN)) {
  const a = row(sc, 'none', { staffing: 'keep' });
  const b = row(sc, 'smart', { staffing: 'adjust', ai: L2, review: true });
  if (b.dead > 0) { console.log('  FAIL: smart 策略都會死'); fail++; }
  if (sc !== 'allai' && b.cash <= a.cash) { console.log('  FAIL: 用 AI 冇著數'); fail++; }
}
/* 固定種子可以重現 */
const x = simulate({ sc: 'community', seed: 3 }).sum.cash, y = simulate({ sc: 'community', seed: 3 }).sum.cash;
if (x !== y) { console.log('FAIL: 種子唔可以重現'); fail++; }
/* 漏斗每步唔可以多過上一步；月結對數 */
for (const sc of Object.keys(SCEN)) {
  const r = simulate({ sc, seed: 2, ai: L2, staffing: 'adjust' }); let cash = SCEN[sc].cash;
  r.s.hist.forEach(h => {
    if (!h.dead && !(h.inq >= h.booked && h.booked >= h.arrive - 1e-9 && h.arrive >= h.accepted)) { console.log('FAIL: 漏斗', sc, h.w); fail++; }
    cash += h.profit + (h.oneoff || 0);
  });
  if (Math.abs(cash - r.s.cash) > 1) { console.log('FAIL: 對數', sc, cash, r.s.cash); fail++; }
}
console.log(fail ? 'FAILED ' + fail : 'balance ok');
process.exit(fail ? 1 : 0);
