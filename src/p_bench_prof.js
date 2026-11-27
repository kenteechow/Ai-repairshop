/* BGA 返修台溫度曲線步驟（prof）：目標曲線 PROFC、每幀更新同畫圖 profTick */
/* ===== BGA 返修台溫度曲線（prof）：撳住加熱、放手降溫，跟住目標帶行 ===== */
const PROFC = [[0, 25], [3, 150], [6, 180], [9, 235], [10.5, 235], [13.5, 120]], PROFB = 22;
function profTarget(t) { for (let i = 1; i < PROFC.length; i++) if (t <= PROFC[i][0]) { const a = PROFC[i - 1], b = PROFC[i]; return a[1] + (b[1] - a[1]) * (t - a[0]) / (b[0] - a[0]); } return PROFC[PROFC.length - 1][1]; }
function profTick(dt) {
  const F = B.pf, st = B.cur(); if (!F || !st || st.k !== 'prof') return; const END = PROFC[PROFC.length - 1][0];
  F.T = clamp(F.T + (F.hold ? 62 : -42) * dt, 25, 275);
  if (F.run) { F.t += dt; const tg = profTarget(F.t); if (Math.abs(F.T - tg) <= PROFB) F.inb += dt; F.pts.push([F.t, F.T]);
    if (F.T > 262 && performance.now() > F.cool) { F.cool = performance.now() + 4000; benchErr('返修台過熱（超過 260°C）：晶片同主板有機會焗壞', 12); }
    if (F.t >= END) { const pc = Math.round(F.inb / END * 100); B.mins += 4; if (pc < 60) benchErr('溫度曲線走樣（只有 ' + pc + '% 時間喺目標帶入面）：' + (st.out ? '錫球未熔晒就吸，扯甩咗焊盤' : '有錫球虛焊，要再行一次'), 15); else fbPush(1, '溫度曲線合格', '<p>' + pc + '% 時間喺目標帶入面。</p><p class="y">真實返修台係機器自動行曲線，師傅要做嘅係揀啱曲線、睇住錫球熔嘅一刻。</p>'); benchNext(); return; } }
  const cv = document.getElementById('b-prof'); if (!cv) return; const x = cv.getContext('2d'), W = cv.width, H = cv.height, X = t => t / END * W, Y = T => H - (T - 0) / 290 * H;
  x.clearRect(0, 0, W, H); x.fillStyle = 'rgba(61,220,132,.28)'; x.beginPath(); PROFC.forEach((p, i) => x[i ? 'lineTo' : 'moveTo'](X(p[0]), Y(p[1] + PROFB))); PROFC.slice().reverse().forEach(p => x.lineTo(X(p[0]), Y(Math.max(0, p[1] - PROFB)))); x.fill();
  x.strokeStyle = 'rgba(255,255,255,.25)'; x.setLineDash([3, 3]); x.beginPath(); x.moveTo(0, Y(217)); x.lineTo(W, Y(217)); x.stroke(); x.setLineDash([]); x.fillStyle = 'rgba(255,255,255,.5)'; x.font = '9px sans-serif'; x.fillText('217°C 錫熔', 4, Y(217) - 3);
  x.strokeStyle = '#fff'; x.lineWidth = 2; x.beginPath(); F.pts.forEach((p, i) => x[i ? 'lineTo' : 'moveTo'](X(p[0]), Y(p[1]))); x.stroke(); x.fillStyle = F.hold ? '#ffa040' : '#8fd3ff'; x.beginPath(); x.arc(X(F.t), Y(F.T), 4, 0, 7); x.fill();
  const e = document.getElementById('b-proft'); if (e) e.textContent = Math.round(F.T) + '°C　目標 ' + Math.round(profTarget(F.t)) + '°C　' + (F.run ? (F.hold ? '加熱中' : '降溫中') + '　' + F.t.toFixed(1) + ' / ' + END + ' 秒' : '撳住滑鼠開始');
}
