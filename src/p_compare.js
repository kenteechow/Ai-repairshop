/* =====================================================================
   v1.9.17 對照店（同一間舖唔用 AI）跟你嘅非 AI 決定（p_bulkhud.js 之後載入）
   - 每週行引擎之前，抄你嘅收費、零件等級、檢查費、營業時間同老闆工時、零件有貨率、迷你倉攞貨工時、
     舖位（租金人流）、等候位同展示櫃、設備、二手查核，同埋事件、節日、對手帶嚟嘅效果（唔包 AI 月費加價）。
   - 你買設備、租迷你倉、添置舖位設施、搬舖嘅一次性開支，對照店都照畀一次。
   - 唔抄：AI（佢冇）、人手（佢做唔切就請人）、口碑、資料質素同客人同意率（靠 AI）、你自己入二手貨同套路等一次性收支。
   ===================================================================== */
const oneOff0m = oneOff;
const SHM = ['pm', 'grade', 'nffee', 'hrsF', 'hrsU', 'ownerH', 'stockCover', 'crowd', 'dispF', 'miniH', 'miniTo', 'lockF', 'loc', 'eq', 'tier', 'tierSince', 'qcStd'];
function shMirror() {
  if (typeof G === 'undefined' || !G || !G.s || !G.sh || G.sh.dead) return;
  const a = G.s, b = G.sh; SHM.forEach(k => { if (a[k] !== undefined) b[k] = a[k] && typeof a[k] === 'object' ? JSON.parse(JSON.stringify(a[k])) : a[k]; });
  /* 報價後客人唔整：引擎冇呢樣，對照店按上星期收入比例照扣（同一批客、同樣報價） */
  const Ls = b.hist[b.hist.length - 1], L = Ls ? a.hist.slice(-3).find(r => r.w === Ls.w) : null;   /* 你嘅引擎已經行咗今個星期，對照店未行：攞上星期同一週嘅記錄 */
  if (L && Ls && L.ooBy && L.ooBy.quote && L.rev > 0) oneOff0m(b, L.ooBy.quote * Ls.rev / L.rev, '報價後客人唔整（對照店按收入比例）');
  const m = Object.assign({}, b.mod || {}, a.mod || {}); m.aifee = (b.mod && b.mod.aifee) || 1; b.mod = m;   /* 冇嘅 key 保留對照店原本嘅數 */
}
oneOff = function (s, amt, why) {
  oneOff0m(s, amt, why);
  if (typeof G !== 'undefined' && G && s === G.s && G.sh && !G.sh.dead && amt < 0) { const c = ooCat(amt, why); if (c === 'space' || c === 'equip') oneOff0m(G.sh, amt, why + '（對照店同樣）'); }
};
