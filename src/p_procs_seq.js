/* 板級：開機時序訊號、EC／南橋零件、v0.6 新故障、手機板二極管檔讀數。喺 p_bench_procs.js 之後載入，用程式加入 BOARDS／FAULTS */
/* ===== v0.6 開機時序：手提主板加 EC、南橋同五個時序訊號測試點；新故障要靠時序先分得出 ===== */
(function () {
  const SIGN = { rsm: 'RSMRST# 待機就緒', pbtn: 'PWRBTN# 開機掣訊號', slp: 'SLP_S3# 南橋應機', pg: 'VR_ON 開 CPU 供電', rst: 'PLTRST# 復位放開' },
    NORM = { rsm: '3.3 V（EC 已經放行）', pbtn: '平時 3.3 V，撳掣跌到 0 再彈返', slp: '撳掣後 3.3 V（南橋應機）', pg: '3.3 V（EC 叫 CPU 供電開）', rst: '3.3 V（復位已經放開）' },
    SILK = { rsm: 'RSM', pbtn: 'PBTN', slp: 'SLP', pg: 'VRON', rst: 'RST' };
  const add = (b, x0, z, dx, comps) => { const S = BOARDS[b]; Object.assign(S.comps, comps); Object.keys(SIGN).forEach((k, i) => { S.tps['tp_' + k] = [x0 + i * dx, z, SILK[k]]; S.probe[k] = ['mm', 'tp_' + k]; S.rn[k] = SIGN[k]; S.norm[k] = NORM[k]; }); S.seq = 1; };
  add('mb1', -13, 8.6, 2.4, { ec: ['ic', -7.4, 5.2, 'EC'], pch: ['bga5', 11.6, 6.4, 'PCH'] });
  add('mb2', 2.0, 4.6, 2.3, { ec: ['ic', -2.4, 4.0, 'EC'] });
  const DEAD = { rsm: '0.0 V', pbtn: '0.0 V，撳掣冇變化', slp: '0.0 V', pg: '0.0 V', rst: '0.0 V' };
  Object.assign(FAULTS, {
    ec: { board: 'mb1', n: 'EC 冇放行訊號', part: 'ec', pn: 'EC 控制晶片', fix: 'hotair', wrong: ['ic3v', 'pch'], need: ['bp', 'ohm', 'v3', 'rsm', 'amp'], cold: 1,
      r: Object.assign({}, DEAD, { rsm: '0.0 V（待機電有，但 EC 冇放行）', ddr: '0.0 V', vc: '0.0 V', amp: '0.01 A，停喺度', hot: '冇熱點，全部室溫' }),
      why: '待機 3.3V 有齊，但時序第一個訊號 RSMRST# 都冇出，即係 EC 冇做嘢。同「冇待機電」嘅分別就喺 +3VALW 有冇。真機仲要先排除 EC 嘅程式（BIOS）壞。' },
    pch: { board: 'mb1', n: '南橋收掣後冇應機', part: 'pch', pn: '南橋晶片 PCH', fix: 'bga', wrong: ['ec', 'cpu'], need: ['bp', 'ohm', 'v3', 'rsm', 'pbtn', 'slp', 'amp'], cold: 1,
      r: { slp: '0.0 V（撳咗掣都冇出）', pg: '0.0 V', rst: '0.0 V', ddr: '0.0 V', vc: '0.0 V', amp: '0.02 A，撳掣都唔升', hot: '冇熱點，全部室溫' },
      why: 'RSMRST# 有、開機掣脈衝亦去到，但南橋冇拉高 SLP 訊號，後面各路電就唔會開。真機要先查主板電池同 32.768kHz 晶振，排除咗先郁南橋。' },
    nff: { board: 'mb1', n: '塊板正常唔關板事', nx: 'ext', wrong: ['ram', 'gpu'], need: ['bp', 'ohm', 'v3', 'vc', 'rst', 'amp', 'hot'],
      r: {}, why: '電壓、時序、電流、溫度全部正常，塊板自己開到機。問題喺板外：螢幕、排線、記憶體接觸或者系統。搵唔到板上面嘅問題，就唔好夾硬搵嘢換。' },
    uec: { board: 'mb2', n: 'EC 冇放行訊號', part: 'ec', pn: 'EC 控制晶片', fix: 'hotair', wrong: ['upd', 'ucap'], need: ['in', 'bp', 'ohm', 'v3', 'rsm', 'amp'], cold: 1,
      r: Object.assign({}, DEAD, { rsm: '0.0 V（待機電有，但 EC 冇放行）', vc: '0.0 V', amp: '協商到 20 V，但停喺 0.01 A', hot: '冇熱點，全部室溫' }),
      why: '20V 協商到、待機 3.3V 有齊，但 RSMRST# 冇出，即係 EC 冇做嘢，後面成個時序都唔會開始。' }
  });
  /* 舊故障：待機電都冇嘅，五個時序訊號一律係 0 */
  Object.keys(FAULTS).forEach(k => { const F = FAULTS[k]; if (BOARDS[F.board].seq && F.r && /^0\.0/.test(F.r.v3 || '')) Object.keys(DEAD).forEach(q => { if (!F.r[q]) F.r[q] = DEAD[q]; }); });
  /* 手機主板量短路，行內係用二極管檔睇數值，唔係量歐姆 */
  const P = BOARDS.pb1; P.rn.ohm = 'VDD_MAIN 對地（二極管檔）'; P.norm.ohm = '二極管檔約 0.350（正常，冇短路）'; P.ok.ohm2 = '二極管檔約 0.350（正常）';
})();
