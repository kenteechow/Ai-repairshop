/* =====================================================================
   v1.9.18 熟練度獎勵（p_compare.js 之後載入）
   - 落手做或者練習枱做完：95 分以上 +2、80 分以上 +1、60 分以上 +0.5（致命失誤冇）。G.xp[程序]。
   - 等級：熟練度 0／1／3／6／10／15 → Lv0 至 Lv5；你（老闆）自己做嗰類單，每級快 4%（Lv5 快兩成）。
   - 熟練度 3 照舊解鎖一鍵全取同一鍵裝返。數字係遊戲設定。
   ===================================================================== */
const PROF_T = [0, 1, 3, 6, 10, 15];
function profLv(pid) { const x = (G.xp && G.xp[pid]) || 0; let l = 0; PROF_T.forEach((t, i) => { if (x >= t) l = i; }); return l; }
function profNext(pid) { const l = profLv(pid); return l >= 5 ? null : PROF_T[l + 1]; }
function profCut(pid) { return profLv(pid) * 0.04; }
function profTag(pid) { const x = (G.xp && G.xp[pid]) || 0, l = profLv(pid), nx = profNext(pid); return '熟練 Lv' + l + (l ? '（快 ' + Math.round(profCut(pid) * 100) + '%）' : '') + ' · ' + (nx ? x + '/' + nx : '滿級') + (x >= 3 ? ' · 一鍵已解鎖' : ''); }
function profGain(pid, sc, fatal) {
  if (fatal) return ' 致命失誤，熟練度冇加。';
  const g = sc >= 95 ? 2 : sc >= 80 ? 1 : sc >= 60 ? 0.5 : 0; if (!g) return ' 低過 60 分，熟練度冇加。';
  const x0 = G.xp[pid] || 0, l0 = profLv(pid); G.xp[pid] = x0 + g; const l1 = profLv(pid), nm = PROCS[pid] ? PROCS[pid].name : pid;
  let o = ' 熟練度 +' + g + '（' + profTag(pid) + '）。';
  if (l1 > l0) o += ' 升到 Lv' + l1 + '：之後你自己做「' + nm + '」呢類單快 ' + Math.round(profCut(pid) * 100) + '%。';
  if (x0 < 3 && G.xp[pid] >= 3) o += ' 做熟咗：解鎖一鍵全取同一鍵裝返。';
  return o;
}
/* 你自己做嘅單：按張單用到嘅程序平均熟練度減時間 */
function profMul(t) {
  const J = (t.jobs && t.jobs.length ? t.jobs : [t.sub]).filter(j => j && PROCS[j]); if (!J.length) return 1;
  return 1 - J.reduce((a, j) => a + profCut(j), 0) / J.length;
}
const speedMul0p = speedMul;
speedMul = function (id, t) { return speedMul0p(id, t) * (id === 'owner' && t ? profMul(t) : 1); };
