/* =====================================================================
   v1.9.12 AI 崗位可以降級或者停用（p_hol.js 之後載入）
   - 降級即刻生效：月費即刻按新級數計（遊戲簡化，真實要睇合約幾時完）；已畀嘅建置費唔退。
   - 效果喺四個星期內慢慢退返（引擎 lv() 由舊級數 lerp 去新級數），人手要接返嗰部分工夫。
   - 部署緊未上線：可以改低目標級或者取消，建置費唔退。
   - 之後再升返要重新畀建置費同等部署。
   ===================================================================== */
function downAI(s, id, lvl) {
  const a = s.ai[id]; if (!a || lvl < 0) return false; const cur = a.p ? a.p.lvl : a.lvl; if (lvl >= cur) return false;
  if (a.p) { if (lvl > a.lvl) { a.p.lvl = lvl; return 'pend'; } a.p = null; if (lvl === a.lvl) return 'cancel'; }
  a.prev = a.lvl; a.lvl = lvl; a.since = s.week; return 'down';
}
ACT.aiDown = function (v) {
  const p = v.split(':'), id = p[0], l = +p[1], d = DEPT[id]; if (!d) return; const was = G.s.ai[id].lvl, r = downAI(G.s, id, l); if (!r) return;
  G.advW = -1;
  const msg = r === 'cancel' ? '取消咗「' + d.name + '」嘅部署，留喺 L' + l + '。已畀嘅建置費唔退。' : r === 'pend' ? '「' + d.name + '」部署目標改做 L' + l + '，上線時間唔變。已畀嘅建置費唔退。' :
    '「' + d.name + '」由 L' + was + (l ? ' 降到 L' + l : ' 停用') + '。月費即刻按新級數計，已畀嘅建置費唔退；效果四個星期內慢慢退返，' + (ADMIN_D.indexOf(id) >= 0 ? '前台同你要接返嗰部分行政。' : '人手要接返嗰部分工夫。');
  glog('AI', msg, 1); toast(msg);
  if (r === 'down') G.s.staff.forEach(p => { persona(p); const dm = p.att === 'worried' ? 3 : p.att === 'fan' ? -3 : p.att === 'resist' ? 2 : 0; p.mood = clamp(p.mood + dm, 0, 100); });
  if (typeof morSync === 'function') { G._mL = undefined; morSync(); }
};
function downBtns(d, cls) {
  const a = G.s.ai[d.id], cur = a.p ? a.p.lvl : a.lvl; if (!cur) return '';
  const L = []; for (let l = cur - 1; l >= 0; l--) L.push(l);
  return '<div class="' + (cls || 'lvd') + '"><span>' + (a.p ? '改低／取消部署' : '降級') + '</span>' + L.map(l => '<button class="mini" data-act="aiDown" data-v="' + d.id + ':' + l + '" title="' + (l ? d.levels[l - 1].title + (d.levels[l - 1].fee ? '，月費約 ' + fmt$(d.levels[l - 1].fee) : '，冇月費') : '停用，冇月費') + '。已畀嘅建置費唔退">' + (a.p && l === a.lvl ? '取消部署' : l ? 'L' + l : '停用') + '</button>').join('') + '</div>';
}
{
  const aiCard0d = aiCard;
  aiCard = function (d) { const h = aiCard0d.apply(this, arguments); return h.slice(0, -6) + downBtns(d) + '</div>'; };
  const ai0d = PBODY.ai;
  PBODY.ai = function () {
    const h = ai0d.apply(this, arguments), d = PANEL && DEPT[PANEL.sub]; if (!d) return h;
    const a = G.s.ai[d.id], cur = a.p ? a.p.lvl : a.lvl; if (!cur) return h;
    return h + '<h4>降級或者停用</h4>' + downBtns(d, 'lvd big') + '<p class="hint">而家月費約 ' + fmt$(a.lvl ? d.levels[a.lvl - 1].fee : 0) + '。降級即刻生效：月費即刻按新級數計（真實要睇合約幾時完），已畀嘅建置費唔退；效果四個星期內慢慢退返，人手要接返嗰部分工夫。之後再升返要重新畀建置費同等部署。部署緊未上線都可以改低目標或者取消。</p>';
  };
}
