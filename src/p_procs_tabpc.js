/* 平板換電池／尾插（tabletPart）、桌面機換顯示卡／火牛（pcPart）。喺 p_bench_procs.js 之後載入 */
/* ===== v0.8 平板換電池、換尾插；桌面機換顯示卡、換火牛 ===== */
function tabletPart(m, key) {
  const T = tabletScreen(), iB = T.steps.findIndex(x => x.act === 'tilt:conn_batt'), iF = T.steps.findIndex(x => x.act === 'flat:conn_batt'), open = T.steps.slice(0, iB + 1).filter(x => !(x.k === 'choice')), close = T.steps.slice(iF);
  const batt = key === 'batt', Q = batt ? ST.q('平板電池同手機電池，拆嗰陣最大分別？', ['又大又薄更易屈', '細粒啲更易夾走', '唔使理佢隨便撬'], '平板電池面積大、好薄，底膠又闊，一撬就屈。屈咗嘅鋰電池會發熱起火，要用酒精溶膠、平頭撬片慢慢嚟。') : ST.q('平板叉唔到電，換尾插之前先試咩？', ['換條線同叉電器', '即刻換過塊主板', '格式化成部平板'], '先排除線同叉電器，再睇尾插入面有冇塵同氧化。尾插係一塊獨立小板，用排線駁主板，成塊換。');
  const mid = batt ? [
    ST.bar('tbat', 'ipa', '喺電池邊滴純酒精，側起部機等佢滲入底膠', { fx: 'none', green: [0.4, 0.75], speed: 0.4, under: '太少，滲唔到入去', over: { msg: '倒得太多，酒精流咗入螢幕背光', pen: 8 } }),
    ST.bar('tbat', 'flat', '用平頭撬片由電池側邊平平插入，慢慢撬鬆（平板電池又大又薄，好易屈）', { fx: 'none', green: [0.55, 0.8], speed: 0.3, under: '仲未鬆，繼續慢慢撬', over: { msg: '撬得太大力，電池屈咗，冒煙', pen: 30 } }),
    ST.c('tbat', 'hand', 'swap:tbat:oldtbat:newtbat', '平平托起舊電池，放去紅色舊零件盤'),
    ST.c('tbat', 'hand', 'home:tbat', '撳綠色新零件盤嗰組新電池，貼好底膠，對位放落去')
  ] : [
    ST.c('tport', 'spud', 'flag:tp1', '揭起尾插小板條排線個扣，拉出排線'), ST.un(['tq1', 'tq2'], 'ph', '扭鬆尾插小板兩粒螺絲'),
    ST.c('tport', 'hand', 'swap:tport:oldtport:newtport', '取出舊尾插小板，放去紅色舊零件盤'), ST.c('tport', 'hand', 'home:tport', '撳綠色新零件盤嗰塊新尾插小板，個口對準機邊開孔'),
    ST.dr(['tq1', 'tq2'], 'ph', '鎖返兩粒螺絲'), ST.c('tport', 'hand', 'flag:tp2', '插返排線，扣實')
  ];
  return { tools: T.tools, traps: [T.traps[1]].concat(batt ? [{ id: 'tbat', tools: METAL.concat(['pick']), if: x => x.st.tbat === 'home', msg: '用尖嘢撬電池，刺穿咗，起火', fatal: true }] : []), steps: [Q].concat(open, mid, close) };
}
function pcPart(m, key) {
  const GT = '撳綠色新零件盤嗰';
  const open = [ST.q('開機箱之前要做咩？', ['拔電再放走靜電', '戴住膠手套先做', '喺地氈上面拆機'], '熄機、拔電源線，再撳一下開機掣放走殘電。摸一摸機箱金屬位放靜電先掂零件。'), ST.un(['t1', 't2'], 'ph', '扭鬆側板兩粒螺絲'), ST.c('panel', 'hand', 'tray:panel', '向後拉出側板，放埋一邊')];
  const close = [ST.c('panel', 'hand', 'home:panel', '裝返側板'), ST.dr(['t1', 't2'], 'ph', '鎖返側板兩粒螺絲')];
  const mid = key === 'gpu' ? [
    ST.c('sgpu', 'hand', 'hide:cabG', '撳住扣位，拔走顯示卡供電線'), ST.un(['g1', 'g2'], 'ph', '扭鬆顯示卡擋板兩粒螺絲'),
    ST.q('螺絲鬆晒，張卡都拔唔出，點解？', ['卡槽尾有個扣未撳', '螺絲未完全扭甩', '要先拆走個散熱器'], '顯示卡長槽嘅尾有個鎖扣，要撳住先拔得出。硬扯會扯爛個槽，甚至扯甩主板上面嘅焊點。'),
    ST.c('gpu', 'hand', 'hide:sgpu,swap:gpu:oldgpu:newgpu', '撳住卡槽尾個扣，垂直拔出舊顯示卡，放去紅色舊零件盤'),
    ST.c('gpu', 'hand', 'home:gpu,show:sgpu', GT + '張新顯示卡，對準長槽撳到底，聽到個扣「啪」一聲'),
    ST.dr(['g1', 'g2'], 'ph', '鎖返擋板兩粒螺絲'), ST.c('sgpu', 'hand', 'show:cabG', '插返顯示卡供電線，插到底')
  ].concat(close, [ST.q('換完開機冇畫面，最先檢查咩？', ['顯示線插喺顯示卡', '即刻換過塊主板先', '拆晒全部重新砌過'], '顯示線要插喺顯示卡，唔係插主板。其次係供電線未插到底、張卡未撳到底。裝完記得裝返啱嘅驅動。')]) : [
    ST.c('s24', 'hand', 'hide:cab24', '撳住扣位，拔走主板 24 針供電'), ST.c('s8', 'hand', 'hide:cab8', '拔走 CPU 8 針供電'), ST.c('sgpu', 'hand', 'hide:cabG', '拔走顯示卡供電'),
    ST.un(['q1', 'q2', 'q3', 'q4'], 'ph', '扭鬆火牛四粒固定螺絲'), ST.c('psu', 'hand', 'swap:psu:oldpsu:newpsu', '托住火牛拉出嚟，放去紅色舊零件盤'),
    ST.q('揀新火牛最緊要睇咩？', ['瓦數同接頭數量', '外殼顏色襯唔襯', '邊隻牌子最出名'], '瓦數要夠成部機（尤其顯示卡），接頭要齊：24 針、CPU 8 針、顯示卡供電。模組線唔同牌子唔通用，舊線唔可以插落新火牛。'),
    ST.c('psu', 'hand', 'home:psu', GT + '個新火牛，風扇向啱方向，推入去'), ST.dr(['q1', 'q2', 'q3', 'q4'], 'ph', '鎖返四粒固定螺絲'),
    ST.c('s24', 'hand', 'show:cab24', '插返主板 24 針'), ST.c('s8', 'hand', 'show:cab8', '插返 CPU 8 針'), ST.c('sgpu', 'hand', 'show:cabG', '插返顯示卡供電')
  ].concat(close, [ST.q('舊火牛可唔可以拆開自己修？', ['唔好入面有高壓', '可以換粒電容就得', '可以清下塵再用返'], '火牛入面嘅大電容拔咗電都仲有高壓，可以電死人。舖頭一般成個換，唔拆。')]);
  if (key === 'psu') open[0] = ST.q('部機完全冇反應，點樣單獨試火牛？', ['短接綠線睇風扇', '直接換塊新主板', '拆開火牛睇電容'], '用迴紋針短接 24 針插頭嘅綠線同黑線，火牛風扇轉即係起到。唔好拆開火牛。');
  return { tools: ['hand', 'ph'], traps: [], steps: open.concat(mid) };
}
PROCS.tbatt = { name: '平板換電池', std: 45, value: 4000, models: ['tab10'], flags: { tb: 'batt' }, make: m => tabletPart(m, 'batt') };
PROCS.tport = { name: '平板換尾插', std: 40, value: 4000, models: ['tab10'], flags: { tb: 'port' }, make: m => tabletPart(m, 'port') };
PROCS.pcgpu = { name: '桌面電腦換顯示卡', std: 15, value: 8000, models: ['atx', 'itx'], flags: { built: 1, pc: 'gpu' }, make: m => pcPart(m, 'gpu') };
PROCS.pcpsu = { name: '桌面電腦換火牛', std: 25, value: 8000, models: ['atx', 'itx'], flags: { built: 1, pc: 'psu' }, make: m => pcPart(m, 'psu') };
Object.assign(JOBN, { tbatt: '換電池', tport: '換尾插', pcgpu: '換顯示卡', pcpsu: '換火牛' });
