/* p_bench_procs: 落手做嘅程序。每個程序 PROCS[pid] 有幾款機型，makeProc(pid, modelId) 按機型砌出步驟同陷阱。
   步驟種類：screws 鬆螺絲、drive 鎖螺絲、click 點零件、bar 撳住計力度時間、pry 撬邊、choice 判斷題。
   判斷題第一個選項係正確答案（顯示時會打亂）；選項字數相差唔可以多過 4，正確答案唔可以係唯一最長。 */
const ST = {
  un: (ids, tool, txt, o) => Object.assign({ k: 'screws', ids: ids, tool: tool, txt: txt }, o || {}),
  dr: (ids, tool, txt, o) => Object.assign({ k: 'drive', ids: ids, tool: tool, txt: txt }, o || {}),
  c: (id, tool, act, txt) => ({ k: 'click', id: id, tool: tool, act: act, txt: txt }),
  bar: (id, tool, txt, o) => Object.assign({ k: 'bar', id: id, tool: tool, txt: txt, green: [0.6, 0.85], speed: 0.4 }, o),
  pry: (ids, txt) => ({ k: 'pry', ids: ids, tool: 'pick', txt: txt }),
  /* 撳住滑鼠沿機邊行一圈。mode：cut 劃開（唔可以插太深）、scrape 刮舊膠、wipe 抹酒精、stick 貼新膠；skip＝熟手可以跳過 */
  /* 熱風槍：揀溫度同風量，撳住滑鼠喺零件上面打圈吹，錫熔（217°C 以上）保持一陣就完成。small＝細零件（風大會吹走） */
  heat: (id, tool, txt, o) => Object.assign({ k: 'heat', id: id, tool: tool, txt: txt }, o || {}),
  slide: (mode, tools, txt, skip) => ({ k: 'slide', mode: mode, tools: tools, tool: tools[0], ids: ['e1', 'e2', 'e3', 'e4'], txt: txt, skip: skip }),
  q: (q, opts, why) => ({ k: 'choice', txt: q, opts: opts, why: why })
};
const ids = (p, n) => Array.from({ length: n }, (_, i) => p + (i + 1));
const Q_OLDBATT = () => ST.q('舊電池點處理？', ['放防火袋交回收', '同廢紙一齊丟落垃圾桶', '留喺枱面聽日再算'], '鋰電池受壓或者穿咗會起火，要獨立存放再交回收。');
const PULL = { fx: 'pull', speed: 0.36, under: '未拉晒，繼續慢慢拉', over: { msg: '拉得太急，膠帶斷咗，要滴酒精再慢慢撬', pen: 8 } };
const PASTE = { fx: 'paste', green: [0.3, 0.52], speed: 0.42, under: '太少，蓋唔勻晶片', over: { msg: '唧太多，溢出晶片邊，要抹走', pen: 8 } };

/* 清舊膠、抹酒精、貼新膠：三步都要手動沿邊做，熟手可以跳過 */
function SEAL(nm) { return [
  ST.slide('scrape', ['flat', 'twz'], '用平頭撬片沿機框刮走舊' + nm + '：撳住滑鼠沿四邊行一圈', 1),
  ST.slide('wipe', ['ipa'], '用純酒精沿機框抹一圈，抹走殘膠同油，新膠先黐得實', 1),
  ST.slide('stick', ['hand'], '對準機框貼上新' + nm + '：撳住滑鼠沿四邊撳實一圈，再撕走保護膜', 1)]; }
const CUT = ['pick', 'card', 'blade'];
function phoneOpen(m) {
  const b = ids('b', m.br.length), mixed = m.br.some(s => s[2] !== m.br[0][2]);
  return [
    ST.un(['p1', 'p2'], 'p5', '用五角批扭鬆機底兩粒螺絲'),
    ST.bar('lid', 'heat', '用熱風筒加熱螢幕邊位，軟化防水膠', { fx: 'heat', green: [0.55, 0.8], speed: 0.33, under: '膠未夠軟，再加熱多陣', over: { msg: '加熱太耐，螢幕邊出咗黃斑', pen: 15 } }),
    ST.c('lid', 'suck', 'show:cup', '用吸盤吸住螢幕下半部'),
    ST.slide('cut', CUT, '揸住撬片（或者塑料薄卡、刀片），撳住滑鼠沿螢幕四邊劃一圈。右邊後面有排線，嗰邊要淺淺劃，唔好插深'),
    ST.c('lid', 'hand', 'open:lid,hide:cup', '由左向右揭開螢幕，擱穩'),
    ST.c('fcam', 'tape', 'show:tapeon', '用膠紙貼住機身頂嘅前置鏡頭同感應器，防止入塵同留指模'),
    ST.un(b, m.brTool, '用' + TOOLS[m.brTool] + '扭鬆排線保護蓋 ' + b.length + ' 粒螺絲' + (mixed ? '，雙環孔係長螺絲' : '')),
    ST.c('bracket', 'twz', 'tray:bracket', '用鑷子夾走保護蓋'),
    ST.c('conn_batt', 'spud', 'tilt:conn_batt', '用塑膠撬棒撬起電池排線')
  ];
}
function phoneClose(m) {
  const b = ids('b', m.br.length);
  return [
    ST.c('bracket', 'twz', 'home:bracket', '放返排線保護蓋'),
    ST.dr(b, m.brTool, '扭返保護蓋螺絲，長短唔好調亂', { fatalLong: '長螺絲扭入短孔，頂穿咗主板線路' }),
    ST.c('fcam', 'hand', 'hide:tapeon', '撕走前置鏡頭上面嘅膠紙')
  ].concat(SEAL('防水膠'), [
    ST.c('lid', 'hand', 'close:lid', '合上螢幕，沿邊撳實'),
    ST.dr(['p1', 'p2'], 'p5', '扭返機底兩粒螺絲')
  ]);
}
const PHONE_TRAPS = [
  { id: 'battery', tools: METAL.concat(['pick']), if: b => b.st.battery === 'home', msg: '用硬物撬電池，刺穿咗，冒煙起火', fatal: 1 },
  { id: 'conn_disp', if: b => b.st.conn_batt === 'home' && b.st.conn_disp === 'home', msg: '未拔電池排線就郁顯示排線，短路燒咗背光', pen: 35 },
  { id: 'conn_digi', if: b => b.st.conn_batt === 'home' && b.st.conn_digi === 'home', msg: '未拔電池排線就郁觸控排線，有機會燒觸控晶片', pen: 30 },
  { id: 'conn_batt', tools: METAL, if: b => b.st.conn_batt === 'home', msg: '用金屬工具撬電池排線，短路打火', pen: 25 }
];
function phoneBattery(m) {
  const tabs = ids('tab', m.tabs).map((t, i) => ST.bar(t, 'twz', i ? '拉第 ' + (i + 1) + ' 條底膠' : '夾住第一條電池底膠，慢慢平拉出嚟', PULL));
  /* 舊機底膠老化，好易拉到一半斷：要滴純酒精、輕輕加熱、用平頭撬片慢慢撬 */
  /* 唔係部部機都斷：舊款機率高啲 */
  if (Math.random() < (m.home ? 0.6 : 0.2)) tabs.push(
    ST.q('最後一條底膠拉到一半斷咗，仲黐住粒電池。點算？', ['滴純酒精再慢慢撬', '用螺絲批大力撬起', '屈彎粒電池扯出嚟'], '鋰電池一屈、一刺穿就會起火。純酒精可以溶鬆底膠，再用塑膠平頭撬片平平咁撬。'),
    ST.bar('battery', 'ipa', '喺電池邊滴幾滴純酒精，側起部機等佢滲入底膠', { fx: 'none', green: [0.4, 0.75], speed: 0.4, under: '太少，滲唔到入去', over: { msg: '倒得太多，酒精流咗入螢幕背光', pen: 8 } }),
    ST.bar('battery', 'heat', '用熱風筒隔住機背輕輕加熱十幾秒，軟化底膠（唔好直接吹電池）', { fx: 'none', green: [0.3, 0.58], speed: 0.4, under: '膠未軟，仲係黐得好實', over: { msg: '加熱太耐，電池受熱鼓脹', pen: 15 } }),
    ST.bar('battery', 'flat', '用平頭撬片由電池側邊平平插入，慢慢撬鬆，唔好屈到粒電池', { fx: 'none', green: [0.55, 0.8], speed: 0.33, under: '仲未鬆，繼續慢慢撬', over: { msg: '撬得太大力，電池屈咗，冒煙', pen: 30 } }));
  return {
    tools: ['hand', 'p5', 'y0', 'ph', 'heat', 'suck', 'pick', 'card', 'blade', 'spud', 'twz', 'tape', 'flat', 'ipa'], traps: PHONE_TRAPS,
    steps: phoneOpen(m).concat(tabs, [
      ST.c('battery', 'hand', 'swap:battery:oldbatt:newbatt:lab_new', '取出舊電池，放去紅色舊零件盤'), Q_OLDBATT(),
      ST.c('battery', 'hand', 'home:battery', '撳綠色新零件盤嗰舊新電池，放入機，貼好底膠'),
      ST.c('conn_batt', 'hand', 'flat:conn_batt', '撳實電池排線'),
      ST.q('合蓋之前要做咩？', ['開機試觸控同充電', '直接合蓋然後交畀客', '用力撳實螢幕四邊'], '封咗膠先發現有問題，就要再拆一次，仲會整花個框。')
    ], phoneClose(m))
  };
}
function phoneScreen(m) {
  return {
    tools: ['hand', 'p5', 'y0', 'ph', 'heat', 'suck', 'pick', 'spud', 'twz'],
    traps: PHONE_TRAPS.concat([{ id: 'conn_batt', tools: ['hand'], if: b => b.st.conn_batt === 'up' && (b.st.conn_disp === 'up' || b.st.conn_digi === 'up') && b.st.lid === 'open' && b.newLid, msg: '帶電駁顯示排線，有機會燒背光', pen: 20 }]),
    steps: phoneOpen(m).concat([
      ST.c('conn_disp', 'spud', 'tilt:conn_disp', '撬起顯示排線'),
      ST.c('conn_digi', 'spud', 'tilt:conn_digi', '撬起觸控排線'),
      ST.c('lid', 'hand', 'flip:lid:-15.2:0.5:0.5,show:earmod,show:em1,show:em2,show:em3' + (m.home ? ',show:homebtn,show:hb1,show:hb2' : ''), '取走爆咗嘅舊螢幕，面向下擱喺紅色舊零件盤'),
      m.home ? ST.q('舊螢幕背面邊樣要搬去新螢幕？', ['聽筒同指紋主鍵', '成塊舊防水膠邊', '螢幕背面嘅鐵板'], '新螢幕通常唔連聽筒、前置感應器同指紋主鍵。指紋主鍵同主板配對，換咗第二粒就冇咗指紋解鎖。')
        : ST.q('舊螢幕背面邊樣要搬去新螢幕？', ['聽筒同感應器', '成塊防水膠邊', '螢幕背面鐵板'], '新螢幕通常唔連聽筒同前置感應器組件。感應器同主板配對，唔搬過去，面容解鎖會失效。'),
      ST.un(['em1', 'em2', 'em3'], m.brTool, '扭鬆舊螢幕背面聽筒組件三粒螺絲'),
      ST.c('earmod', 'twz', 'tray:earmod,shift:em1:9.6:0:0,shift:em2:9.6:0:0,shift:em3:9.6:0:0,become:lid:oldlid:newlid:newglass:f', '用鑷子夾起聽筒同感應器組件（條排線好薄），搬去綠盤新螢幕背面'),
      ST.dr(['em1', 'em2', 'em3'], m.brTool, '喺新螢幕背面鎖返聽筒組件三粒螺絲')
    ], m.home ? [
      ST.un(['hb1', 'hb2'], 'ph', '扭鬆舊螢幕背面指紋主鍵壓板兩粒螺絲'),
      ST.q('指紋主鍵條排線扯斷咗會點？', ['指紋解鎖永久冇咗', '換過個新掣就得返', '重新開機就會好返'], '主鍵同主板係原廠配對。扯斷咗，換新掣都只可以當普通按鍵用。'),
      ST.c('homebtn', 'twz', 'tray:homebtn,shift:hb1:9.6:0:0,shift:hb2:9.6:0:0', '連壓板夾起指紋主鍵，由底向上推出，搬去新螢幕'),
      ST.dr(['hb1', 'hb2'], 'ph', '喺新螢幕鎖返主鍵壓板兩粒螺絲')
    ] : [], [
      ST.c('lid', 'hand', 'hide:earmod,hide:em1,hide:em2,hide:em3' + (m.home ? ',hide:homebtn,hide:hb1,hide:hb2' : '') + ',home:lid,open:lid,flag:newLid', '撳綠色新零件盤嗰塊裝好組件嘅新螢幕，擱喺機身右邊'),
      ST.c('conn_disp', 'hand', 'flat:conn_disp', '撳實顯示排線'),
      ST.c('conn_digi', 'hand', 'flat:conn_digi', '撳實觸控排線'),
      ST.c('conn_batt', 'hand', 'flat:conn_batt', '最後先駁返電池排線'),
      ST.q('合蓋之前要做咩？', ['開機試觸控同顯示', '直接合蓋然後交畀客', '用力撳實螢幕四邊'], '新屏有機會係壞貨，封膠之前試好過之後返工。')
    ], phoneClose(m))
  };
}
function androidBattery() {
  const a = ids('a', 9);
  return {
    tools: ['hand', 'ph', 'p5', 'heat', 'suck', 'pick', 'spud', 'twz'],
    traps: [
      { id: 'battery', tools: METAL.concat(['pick']), if: b => b.st.battery === 'home', msg: '用硬物撬電池，刺穿咗，冒煙起火', fatal: 1 },
      { id: 'conn_batt', tools: METAL, if: b => b.st.conn_batt === 'home', msg: '用金屬工具撬電池排線，短路打火', pen: 25 },
      { id: 'tab1', if: b => b.st.conn_batt === 'home', msg: '未拔電池排線就拉電池，扯斷咗排線座', pen: 30 }
    ],
    steps: [
      ST.bar('back', 'heat', '用熱風筒加熱後蓋四邊，軟化背膠', { fx: 'heat', green: [0.55, 0.8], speed: 0.33, under: '膠未夠軟，再加熱多陣', over: { msg: '加熱太耐，後蓋變形', pen: 15 } }),
      ST.c('back', 'suck', 'show:cup', '用吸盤吸住後蓋下半部'),
      ST.slide('cut', CUT, '揸住撬片（或者塑料薄卡、刀片），撳住滑鼠沿後蓋四邊劃開背膠。頂部近鏡頭位有排線，嗰邊要淺淺劃'),
      ST.c('back', 'hand', 'tray:back,hide:cup', '揭起後蓋，放埋一邊'),
      ST.un(a, 'ph', '扭鬆上保護板九粒十字螺絲，雙環孔係長螺絲'),
      ST.c('plate', 'twz', 'tray:plate', '夾走上保護板（連無線充電線圈）'),
      ST.c('conn_batt', 'spud', 'tilt:conn_batt', '用塑膠撬棒撬起電池排線'),
      ST.bar('tab1', 'hand', '拉起綠色拉帶，慢慢揭鬆電池', PULL),
      ...(Math.random() < 0.5 ? [
      ST.bar('battery', 'ipa', '拉帶只鬆到一半：喺電池邊滴幾滴純酒精，等佢滲入底膠', { fx: 'none', green: [0.4, 0.75], speed: 0.4, under: '太少，滲唔到入去', over: { msg: '倒得太多，酒精流咗入螢幕背面', pen: 8 } }),
      ST.bar('battery', 'flat', '用平頭撬片由電池側邊平平插入，慢慢撬鬆餘下嘅底膠', { fx: 'none', green: [0.55, 0.8], speed: 0.33, under: '仲未鬆，繼續慢慢撬', over: { msg: '撬得太大力，電池屈咗，冒煙', pen: 30 } })] : []),
      ST.c('battery', 'hand', 'swap:battery:oldbatt:newbatt:lab_new,hide:conn_batt', '取出舊電池，放去紅色舊零件盤'), Q_OLDBATT(),
      ST.c('battery', 'hand', 'home:battery,show:conn_batt', '撳綠色新零件盤嗰舊新電池，放入機，撳實底膠'),
      ST.c('conn_batt', 'hand', 'flat:conn_batt', '撳實電池排線'),
      ST.q('合後蓋之前要做咩？', ['開機試充電同鏡頭', '直接合蓋然後交畀客', '用熱風再吹多一次'], '封咗背膠先發現有問題，就要再拆一次，後蓋好易裂。'),
      ST.c('plate', 'twz', 'home:plate', '放返上保護板'),
      ST.dr(a, 'ph', '鎖返九粒螺絲，長螺絲返雙環孔', { longPen: '長螺絲扭入短孔，頂到屏幕背面' }),
    ].concat(SEAL('背膠'), [
      ST.c('back', 'hand', 'home:back', '合上後蓋'),
      ST.bar('back', 'hand', '沿邊撳實後蓋，等背膠黐實', { fx: 'none', green: [0.7, 1.01], speed: 0.5, under: '未黐實，再撳' })
    ])
  };
}
function laptopClean(m) {
  const cs = ids('c', m.cs.length), hs = ids('h', m.hs.length), fans = m.fans.map((f, i) => i + 1), T = TOOLS[m.it], many = fans.length > 1;
  let s = [
    ST.un(cs, m.ct, '用' + TOOLS[m.ct] + '扭鬆底殼 ' + cs.length + ' 粒螺絲，雙環孔係長螺絲'),
    ST.pry(['l1', 'l2', 'l3', 'l4'], '用撬片鬆開底殼卡扣'),
    ST.c('cover', 'hand', 'tray:cover', '揭起底殼，放埋一邊'),
    ST.c('conn_batt', 'spud', 'tilt:conn_batt', '先拔電池' + (m.batt === 'flex' ? '排線' : '插頭'))
  ];
  fans.forEach(i => {
    const n = many ? '第 ' + i + ' 把' : '';
    s.push(ST.c('conn_fan' + i, 'spud', 'tilt:conn_fan' + i, '拔' + n + '風扇線'), ST.un(ids('f' + i, 3), m.it, '用' + T + '扭鬆' + n + '風扇三粒螺絲'), ST.c('fan' + i, 'hand', 'tray:fan' + i, '取出' + n + '風扇'),
      ST.bar('fan' + i, 'brush', '撳住扇葉，用毛刷同氣吹清灰', { fx: 'dust', green: [0.72, 1.01], speed: 0.3, under: '仲有灰，繼續清' }));
  });
  s.push(ST.un(hs.slice().reverse(), m.it, '由 ' + hs.length + ' 號倒數到 1 號，鬆散熱器螺絲', { order: 1 }), ST.c('heatsink', 'hand', 'tray:heatsink', '垂直提起散熱器，擱喺底殼上面'));
  m.chips.forEach(c => { const n = c[0] === 'gpu' ? '顯示晶片' : 'CPU'; s.push(ST.bar(c[0], 'alc', '用酒精棉抹走 ' + n + ' 上面乾咗嘅舊散熱膏', { fx: 'wipe', green: [0.75, 1.01], speed: 0.4, under: '未抹乾淨，繼續抹' }), ST.bar(c[0], 'paste', '喺 ' + n + ' 唧散熱膏，米粒大細就夠', PASTE)); });
  s.push(ST.c('heatsink', 'hand', 'home:heatsink', '垂直放返散熱器'), ST.dr(hs, m.it, '由 1 號順住數到 ' + hs.length + ' 號，收緊散熱器螺絲', { order: 1 }));
  fans.forEach(i => { const n = many ? '第 ' + i + ' 把' : ''; s.push(ST.c('fan' + i, 'hand', 'home:fan' + i, '放返' + n + '風扇'), ST.dr(ids('f' + i, 3), m.it, '鎖返' + n + '風扇三粒螺絲'), ST.c('conn_fan' + i, 'hand', 'flat:conn_fan' + i, '插返' + n + '風扇線')); });
  s.push(ST.c('conn_batt', 'hand', 'flat:conn_batt', '插返電池' + (m.batt === 'flex' ? '排線' : '插頭')), ST.c('cover', 'hand', 'home:cover', '合上底殼，撳實卡扣'),
    ST.dr(cs, m.ct, '鎖返底殼螺絲，長螺絲返雙環孔', { longPen: '長螺絲扭入短孔，頂到主板，底殼凸咗' }),
    ST.q('開機之後點樣確認整好？', ['跑負載睇溫度', '開到機就即刻交機', '用手摸下底殼熱度'], '要跑滿負載十分鐘，睇溫度同風扇轉速先知散熱有冇改善。'));
  const traps = [{ id: 'conn_batt', tools: METAL, if: b => b.st.conn_batt === 'home', msg: '用金屬工具撬電池插頭，短路打火', pen: 25 }];
  fans.forEach(i => traps.push({ id: 'conn_fan' + i, if: b => b.st.conn_batt === 'home' && b.st['conn_fan' + i] === 'home', msg: '未斷電就拔風扇線，有機會燒風扇供電', pen: 12 }));
  return { tools: ['hand', m.ct].concat(m.it !== m.ct ? [m.it] : [], m.ct !== 'ph' ? ['ph'] : ['p5'], ['pick', 'spud', 'twz', 'brush', 'alc', 'paste']), traps: traps, steps: s };
}
function pcBuild(m) {
  const four = m.slots.length > 2, wrong = m.slots.map(s => s[0]).filter(x => m.use.indexOf(x) < 0);
  return {
    tools: ['hand', 'ph', 'p5', 'twz', 'paste', 'spud'],
    traps: wrong.map(id => ({ id: id, if: b => b.cur().k === 'click' && /^slot/.test(b.cur().id), msg: '插錯槽：由靠 CPU 嗰邊數起，兩條 RAM 要插第二同第四槽，先行到雙通道', pen: 8 })).concat([{ id: 'cooler', if: b => b.st.cpu === 'home' && b.st.cooler === 'tray' && b.cur().fx === 'paste', msg: '未落散熱膏就裝散熱器，開機會過熱', pen: 15 }]),
    steps: [
      ST.c('lever', 'hand', 'lever:open', '拉起 CPU 插座扣桿'),
      ST.q('CPU 點樣對位？', ['三角對三角', '有字嗰面向底', '逐邊試到入'], 'CPU 一角有金色三角，對住插座嘅三角。對錯位硬撳會撳彎針腳。'),
      ST.c('cpu', 'hand', 'home:cpu', '輕輕放低 CPU，唔好用力撳'),
      ST.c('lever', 'hand', 'lever:close', '扣返扣桿'),
      ST.bar('cpu', 'paste', '喺 CPU 中間唧散熱膏', PASTE),
      ST.c('cooler', 'hand', 'home:cooler', '放上散熱器，對準四個孔'),
      ST.dr(['k1', 'k2', 'k3', 'k4'], 'ph', '對角次序收緊散熱器螺絲：1、2、3、4', { order: 1 }),
      ST.c(m.use[0], 'hand', 'home:ram1', four ? '第一條 RAM 插第二槽（槽位由靠 CPU 嗰邊數起：最近 CPU 係第一槽）' : '第一條 RAM 插第一槽（槽位由靠 CPU 嗰邊數起）'),
      ST.bar('ram1', 'hand', '兩邊平均用力，撳到卡扣彈返', { fx: 'press', green: [0.8, 1.01], speed: 0.6, under: '未入到底，再撳' }),
      ST.c(m.use[1], 'hand', 'home:ram2', four ? '第二條 RAM 插第四槽（由 CPU 數起第四條，即係離 CPU 最遠嗰條）' : '第二條 RAM 插第二槽（離 CPU 遠啲嗰條）'),
      ST.bar('ram2', 'hand', '撳到卡扣彈返', { fx: 'press', green: [0.8, 1.01], speed: 0.6, under: '未入到底，再撳' }),
      ST.c('ssd', 'hand', 'home:ssd', '斜插 M.2 SSD，再撳平'),
      ST.dr(['m1'], 'ph', '鎖好 SSD 尾螺絲'),
      ST.c('gpu', 'hand', 'home:gpu,show:sgpu', '顯示卡對準長槽，撳到底'),
      ST.dr(['g1', 'g2'], 'ph', '鎖好顯示卡擋板螺絲'),
      ST.c('s24', 'hand', 'show:cab24', '插主板 24 針供電'),
      ST.c('s8', 'hand', 'show:cab8', '插 CPU 8 針供電'),
      ST.c('sgpu', 'hand', 'show:cabG', '插顯示卡供電'),
      ST.q('前面板細線唔記得點插，點算？', ['睇說明書針腳圖', '逐粒針腳試到著機', '跟住條線顏色估'], '每塊主板排法唔同，插錯輕則冇反應，重則短路。'),
      ST.c('fp', 'hand', 'show:cabF', '按針腳圖插前面板線'),
      ST.c('panel', 'hand', 'home:panel', '裝返側板'),
      ST.dr(['t1', 't2'], 'ph', '鎖側板兩粒螺絲'),
      ST.q('開機冇畫面，最先檢查咩？', ['顯示線插邊度', '即刻換過塊主板', '拆晒全部重新砌'], '有獨立顯示卡，顯示線要插顯示卡，唔係插主板。呢個係最常見嘅原因。')
    ]
  };
}

/* 手機進水：拆開、斷電、洗走銹蝕、吹乾 */
function phoneWater(m) {
  return {
    tools: ['hand', 'p5', 'y0', 'ph', 'heat', 'suck', 'pick', 'spud', 'twz', 'alc'], traps: PHONE_TRAPS,
    steps: [ST.q('客話部機跌咗落水，第一件事做咩？', ['即刻熄機唔好叉電', '用風筒吹乾再開機', '放入米缸等佢自己乾'], '帶電嘅水會令主板短路同生銹。熄機斷電先，再拆開處理；米缸吸唔走機入面嘅水。')].concat(phoneOpen(m), [
      ST.c('conn_disp', 'spud', 'tilt:conn_disp', '撬起顯示排線'),
      ST.c('conn_digi', 'spud', 'tilt:conn_digi', '撬起觸控排線'),
      ST.bar('board', 'alc', '用酒精棉同毛刷，洗走主板屏蔽罩上面嘅綠白色銹蝕', { fx: 'wipe', green: [0.75, 1.01], speed: 0.36, under: '仲有銹蝕，繼續洗' }),
      ST.bar('board', 'heat', '用熱風低溫吹乾主板同排線座', { fx: 'none', green: [0.5, 0.78], speed: 0.33, under: '仲未乾透，再吹多陣', over: { msg: '吹得太熱，排線座膠邊變形', pen: 10 } }),
      ST.q('清洗完，點同個客講？', ['先備份，唔保日後冇事', '已經完全整好，保用一年', '入過水嘅機以後一定壞'], '銹蝕有機會喺晶片底繼續擴散。講清楚風險同叫客即刻備份，日後先唔會嗌交。'),
      ST.c('conn_digi', 'hand', 'flat:conn_digi', '撳實觸控排線'),
      ST.c('conn_disp', 'hand', 'flat:conn_disp', '撳實顯示排線'),
      ST.c('conn_batt', 'hand', 'flat:conn_batt', '最後先駁返電池排線'),
      ST.q('合蓋之前要做咩？', ['開機試晒各樣功能', '直接合蓋然後交畀客', '用力撳實螢幕四邊'], '進水機要試齊顯示、觸控、鏡頭、喇叭同充電，邊樣有事就嗰度再清。')
    ], phoneClose(m))
  };
}
/* 後蓋開手機：後蓋玻璃碎咗，換新後蓋 */
function androidBack() {
  return {
    tools: ['hand', 'ph', 'heat', 'suck', 'pick', 'spud', 'twz', 'alc'],
    traps: [{ id: 'battery', tools: METAL.concat(['pick']), if: b => b.st.battery === 'home', msg: '用硬物撬電池，刺穿咗，冒煙起火', fatal: 1 }, { id: 'plate', tools: ['heat'], if: b => b.st.back !== 'home', msg: '熱風直接吹機入面，電池受熱鼓脹', pen: 20 }, { id: 'nfc', tools: ['hand', 'pick', 'spud'], if: b => b.st.nfc === 'home', msg: '硬扯 NFC 貼片，入面嘅線圈斷咗，拍唔到卡', pen: 15 }],
    steps: [
      ST.q('後蓋玻璃碎晒，落手之前做咩？', ['貼膠紙黐住啲碎片', '用手逐塊剝走碎片', '大力拍走啲玻璃碎'], '封箱膠紙黐住碎玻璃，吸盤先吸得實，亦都唔會割親手同跌碎入機。'),
      ST.bar('back', 'heat', '用熱風筒加熱後蓋四邊，軟化背膠', { fx: 'heat', green: [0.55, 0.8], speed: 0.33, under: '膠未夠軟，再加熱多陣', over: { msg: '加熱太耐，電池受熱', pen: 15 } }),
      ST.c('back', 'suck', 'show:cup', '用吸盤吸住後蓋下半部'),
      ST.slide('cut', CUT, '揸住撬片（或者塑料薄卡、刀片），撳住滑鼠沿後蓋四邊劃開背膠。頂部近鏡頭位有排線，嗰邊要淺淺劃'),
      ST.c('back', 'hand', 'hide:cup,show:nfc,swap:back:oldback:newback:!backcrack', '揭起碎咗嘅舊後蓋，放去紅色舊零件盤'),
      ST.q('舊後蓋內面邊樣要搬去新後蓋？', ['NFC 天線貼片', '成塊舊嘅雙面背膠', '後蓋上面嗰啲花紋'], '呢款機嘅 NFC 天線係一塊貼片，黐喺後蓋內面，靠彈片接主板。副廠後蓋唔連，唔搬過去就拍唔到卡。鏡頭玻璃圈都要一齊搬。'),
      ST.bar('nfc', 'heat', '舊後蓋內面向上：用熱風筒輕輕吹軟 NFC 天線貼片嘅膠', { fx: 'none', green: [0.45, 0.72], speed: 0.4, under: '膠未軟，硬撕會斷線圈', over: { msg: '吹得太耐，貼片捲起變形', pen: 8 } }),
      ST.c('nfc', 'twz', 'tray:nfc', '用鑷子由角位慢慢撕起 NFC 貼片，貼去綠盤新後蓋內面'),
    ].concat(SEAL('背膠'), [
      ST.c('back', 'hand', 'hide:nfc,home:back', '撳綠色新零件盤嗰塊新後蓋，NFC 彈片對位，放上機'),
      ST.bar('back', 'hand', '沿邊撳實後蓋，等背膠黐實', { fx: 'none', green: [0.7, 1.01], speed: 0.5, under: '未黐實，再撳' }),
      ST.q('交機嗰陣要同客講咩？', ['防水已經唔及原廠', '防水同新機一模一樣', '以後唔可以無線充電'], '拆過後蓋，背膠點都唔及原廠壓合。講清楚，個客先唔會帶去游水。')
    ])
  };
}
/* 平板換 mon */
function tabletScreen() {
  const b = ['b1', 'b2', 'b3'];
  return {
    tools: ['hand', 'ph', 'p5', 'heat', 'suck', 'pick', 'spud', 'twz', 'alc'],
    traps: [
      { id: 'conn_disp', if: x => x.st.conn_batt === 'home' && x.st.conn_disp === 'home', msg: '未拔電池排線就郁顯示排線，短路燒咗背光', pen: 35 },
      { id: 'conn_batt', tools: METAL, if: x => x.st.conn_batt === 'home', msg: '用金屬工具撬電池排線，短路打火', pen: 25 }
    ],
    steps: [
      ST.bar('lid', 'heat', '用熱風筒加熱螢幕四邊，平板啲膠闊，要吹耐啲', { fx: 'heat', green: [0.6, 0.82], speed: 0.27, under: '膠未夠軟，再加熱多陣', over: { msg: '加熱太耐，液晶出咗黃斑', pen: 15 } }),
      ST.c('lid', 'suck', 'show:cup', '用吸盤吸住螢幕下半部'),
      ST.slide('cut', CUT, '揸住撬片（或者塑料薄卡、刀片），撳住滑鼠沿螢幕四邊劃一圈。右邊有排線，嗰邊要淺淺劃，唔好插深'),
      ST.q('揭開塊屏之前，要先搞清楚咩？', ['排線喺邊一邊', '塊玻璃有幾厚', '機身係咩顏色'], '排線淨係喺一邊。由錯嘅方向揭開，一下就扯斷排線。呢部機排線喺右邊。'),
      ST.c('lid', 'hand', 'open:lid,hide:cup', '由左邊揭起，好似揭書咁擱喺右邊'),
      ST.un(b, 'ph', '扭鬆排線保護蓋三粒十字螺絲'),
      ST.c('bracket', 'twz', 'tray:bracket', '用鑷子夾走保護蓋'),
      ST.c('conn_batt', 'spud', 'tilt:conn_batt', '先用塑膠撬棒撬起電池排線'),
      ST.c('conn_disp', 'spud', 'tilt:conn_disp', '再撬起顯示排線'),
      ST.c('lid', 'hand', 'swap:lid:oldlid:newlid:newglass', '取走爆咗嘅舊螢幕，放去紅色舊零件盤'),
      ST.c('lid', 'hand', 'home:lid,open:lid,flag:newLid', '撳綠色新零件盤嗰塊新螢幕，擱喺機身右邊'),
      ST.c('conn_disp', 'hand', 'flat:conn_disp', '撳實顯示排線'),
      ST.c('conn_batt', 'hand', 'flat:conn_batt', '最後先駁返電池排線'),
      ST.q('合蓋之前要做咩？', ['開機試觸控同顯示', '直接合蓋然後交畀客', '用力撳實螢幕四邊'], '平板貼咗屏好難再拆，封膠之前一定要試。'),
      ST.c('bracket', 'twz', 'home:bracket', '放返排線保護蓋'),
      ST.dr(b, 'ph', '鎖返保護蓋三粒螺絲'),
    ].concat(SEAL('框膠'), [
      ST.c('lid', 'hand', 'close:lid', '合上螢幕'),
      ST.bar('lid', 'hand', '沿邊撳實螢幕，等框膠黐實', { fx: 'none', green: [0.7, 1.01], speed: 0.5, under: '未黐實，再撳' })
    ])
  };
}
function lapOpenSteps(m) { const cs = ids('c', m.cs.length); return [ST.un(cs, m.ct, '用' + TOOLS[m.ct] + '扭鬆底殼 ' + cs.length + ' 粒螺絲，雙環孔係長螺絲'), ST.pry(['l1', 'l2', 'l3', 'l4'], '用撬片鬆開底殼卡扣')]; }
function lapTools(m) { return ['hand', m.ct].concat(m.ct !== 'ph' ? ['ph'] : ['p5'], ['pick', 'spud', 'twz', 'alc']); }
/* 手提電腦鍵盤失效：最常見係排線鬆咗或者金手指氧化 */
function laptopKb(m) {
  const cs = ids('c', m.cs.length), bn = m.batt === 'flex' ? '排線' : '插頭';
  return {
    tools: lapTools(m),
    traps: [{ id: 'conn_batt', tools: METAL, if: b => b.st.conn_batt === 'home', msg: '用金屬工具撬電池' + bn + '，短路打火', pen: 25 }, { id: 'conn_kb', if: b => b.st.conn_batt === 'home' && b.st.conn_kb === 'home', msg: '未斷電就拔鍵盤排線，有機會短路燒鍵盤晶片', pen: 15 }],
    steps: [ST.q('成排鍵一齊失靈，最先懷疑咩？', ['鍵盤排線鬆咗', '成塊主板燒咗', '系統中咗病毒'], '鍵盤係一行行掃描，成排冇反應通常係排線接觸唔好。先外接 USB 鍵盤試，分清楚硬件定軟件。')].concat(lapOpenSteps(m), [
      ST.c('cover', 'hand', 'tray:cover', '揭起底殼，放埋一邊'),
      ST.c('conn_batt', 'spud', 'tilt:conn_batt', '先拔電池' + bn),
      ST.c('conn_kb', 'spud', 'tilt:conn_kb', '揭起鍵盤排線個扣，平拉出排線'),
      ST.bar('conn_kb', 'alc', '用酒精棉抹乾淨排線嘅金手指', { fx: 'none', green: [0.72, 1.01], speed: 0.45, under: '仲有氧化，繼續抹' }),
      ST.c('conn_kb', 'hand', 'flat:conn_kb', '排線插到底，扣實個扣'),
      ST.q('插返排線都仲係唔得，下一步？', ['換過個鍵盤試', '即刻換塊主板', '重新安裝系統'], '由平嘅試起。鍵盤幾百蚊，主板過千；排線冇問題先懷疑鍵盤本身。'),
      ST.c('conn_batt', 'hand', 'flat:conn_batt', '插返電池' + bn),
      ST.c('cover', 'hand', 'home:cover', '合上底殼，撳實卡扣'),
      ST.dr(cs, m.ct, '鎖返底殼螺絲，長螺絲返雙環孔', { longPen: '長螺絲扭入短孔，頂到主板，底殼凸咗' }),
      ST.q('點樣確認整好？', ['逐粒鍵試一次', '打幾隻字就算', '睇下有冇著燈'], '用鍵盤測試頁逐粒撳，連功能鍵同組合鍵都要試。')
    ])
  };
}
/* 手提電腦換 D 殼（底殼裂咗） */
function laptopShell(m) {
  const cs = ids('c', m.cs.length);
  return {
    tools: lapTools(m), traps: [],
    steps: [ST.q('手提電腦 ABCD 四塊殼，D 殼係邊塊？', ['機底嗰塊殼', '螢幕背面殼', '鍵盤面托板'], 'A 殼係螢幕背面，B 殼係螢幕個框，C 殼係鍵盤面，D 殼係機底。落單訂零件要講啱。')].concat(lapOpenSteps(m), [
      ST.c('cover', 'hand', 'swap:cover:oldcover:newcover:!covercrack', '揭起裂咗嘅舊 D 殼，放去紅色舊零件盤'),
      ST.q('新 D 殼裝之前，要由舊殼搬咩過去？', ['腳墊同型號貼紙', '成條散熱嘅銅管', '主板上面螺絲柱'], '型號同序號貼紙保養要用；副廠殼好多時唔連腳墊。'),
      ST.c('cover', 'hand', 'home:cover', '撳綠色新零件盤嗰塊新 D 殼，對位合上，撳實卡扣'),
      ST.dr(cs, m.ct, '鎖返底殼螺絲，長螺絲返雙環孔', { longPen: '長螺絲扭入短孔，頂到主板，新殼凸咗' }),
      ST.q('點解換 A 殼同 C 殼貴好多？', ['要拆屏同主板', '塊殼用料貴啲', '螺絲多咗一倍'], 'A 殼要拆成個屏同轉軸，C 殼要搬晒主板、電池同鍵盤，工時係 D 殼幾倍。')
    ])
  };
}
/* 屏嗰邊嘅工作：換顯示屏、換 A 殼、換 B 殼，可以一次過做幾樣（jobs）。部機打開 180 度平放 */
function lapLid(m, jobs) {
  const GL = !!m.glue, J = k => jobs.indexOf(k) >= 0, scr = J('lapscreen'), A = J('shA'), Bz = J('shB'), s4 = ['s1', 's2', 's3', 's4'], hg = ['hg1', 'hg2', 'hg3', 'hg4'], fz = ((m.D - 3.4) / 2 + 1.5).toFixed(2), px = (m.W / 2 + 7).toFixed(1);
  const on = 'flip:panel:0:1.2:' + fz + ',show:conn_edp,show:sock_conn_edp', off = 'hide:conn_edp,hide:sock_conn_edp', st = [];
  if (scr) st.push(ST.q('螢幕有直線同黑斑，外接顯示器正常，邊度壞？', ['顯示屏本身', '主板顯示晶片', '系統驅動程式'], '外接正常即係主板同系統出到畫面，問題喺顯示屏或者屏線。黑斑係液晶漏液，一定係屏。'));
  if (A || Bz) st.push(ST.q('手提電腦 ABCD 四塊殼點分？', ['A 屏背 B 屏框 C 鍵盤面 D 機底', 'A 機底 B 鍵盤面 C 屏框 D 屏背', 'A 屏框 B 屏背 C 機底 D 鍵盤面'], '由上至下數：A 殼係螢幕背面，B 殼係螢幕個框，C 殼係鍵盤面，D 殼係機底。四塊係四款唔同零件，每款機都唔同，落單要講啱型號同邊一塊。'));
  st.push(ST.q('拆屏之前要做咩？', ['熄機兼拔走火牛', '較光個螢幕亮度', '閂咗個無線網絡'], '背光有電，帶電郁屏線好易燒主板嘅背光保險絲。'));
  if (GL) st.push(
    ST.q('薄邊框嘅屏框（B 殼）冇卡扣，點拆？', ['加熱後沿邊劃開', '搵卡扣位逐個撬', '由屏中間向外推'], '薄邊框機嘅屏框係用膠黐喺顯示屏邊同 A 殼上面，冇卡扣。要先加熱軟化框膠，再用薄撬片淺淺劃開。當卡扣咁撬會撬爆塊屏。'),
    ST.bar('bezel', 'heat', '用熱風筒沿屏框慢慢加熱，軟化框膠（唔好對住屏中間吹）', { fx: 'none', green: [0.5, 0.78], speed: 0.33, under: '膠未軟，硬劃會扯爛屏框', over: { msg: '加熱太耐，顯示屏邊出咗黃斑', pen: 15 } }),
    ST.slide('cut', ['pick', 'card'], '揸住撬片或者塑料薄卡，撳住滑鼠沿屏框劃一圈。屏框好窄，淺淺入就夠；下邊有屏線同鏡頭線，要更淺'));
  else st.push(ST.pry(['e1', 'e2', 'e3', 'e4'], '用撬片沿屏框內邊，逐段鬆開卡扣'));
  st.push(Bz ? ST.c('bezel', 'hand', 'swap:bezel:oldbezel:newbezel:!bezelcrack', '取走裂咗嘅舊屏框（B 殼），放去紅色舊零件盤') : ST.c('bezel', 'hand', 'tray:bezel', '取走屏框（B 殼），放埋一邊'));
  if (scr || A) {
    if (GL) st.push(ST.bar('strip1', 'twz', '呢款屏冇螺絲：夾住屏底左邊條拉膠嘅紅色膠尾，貼住枱面慢慢平拉出嚟', PULL), ST.bar('strip2', 'twz', '拉埋右邊嗰條拉膠', PULL));
    else st.push(ST.un(s4, 'ph', '扭鬆顯示屏四角嘅十字螺絲'));
    st.push(ST.c('panel', 'hand', on, '將顯示屏向前反轉，面向下擱喺鍵盤上面'));
    if (scr) st.push(
      ST.c('conn_edp', 'spud', 'tilt:conn_edp', '撕開膠紙，揭起個扣，平拉出 eDP 排線'),
      ST.c('panel', 'hand', off + ',swap:panel:oldpanel:newpanel:!panelbad', '取走壞咗嘅舊顯示屏，放去紅色舊零件盤'),
      ST.q('訂新屏要對返啲咩規格？', ['尺寸解像度針數', '淨係尺寸要一樣', '牌子同部機一樣'], '同一個尺寸有 30 針同 40 針、唔同解像度同屏耳位。睇舊屏背面張貼紙個型號最穩陣。'),
      ST.c('panel', 'hand', on, '撳綠色新零件盤嗰塊新屏，面向下擱喺鍵盤上面'),
      ST.c('conn_edp', 'hand', 'flat:conn_edp', '插返 eDP 排線，扣實，貼返膠紙'),
      ST.q('鎖螺絲之前要做咩？', ['開機試顯示先', '即刻裝返屏框', '撳實塊屏四邊'], '新屏有機會係壞貨或者唔啱規格，未鎖螺絲之前試，唔啱可以即刻退。'));
    if (A) st.push(
      ST.c('wifi', 'twz', 'to:wifi:' + px + ':0.3:-8', '用鑷子撕起 A 殼頂嘅鏡頭同 WiFi 天線組件，擱喺右邊枱面'),
      ST.un(hg, 'ph', '扭鬆兩邊轉軸鎖喺 A 殼嘅四粒螺絲'),
      ST.c('ashell', 'hand', 'swap:ashell:oldashell:newashell:!ashellcrack', '取走裂咗嘅舊 A 殼，放去紅色舊零件盤'),
      ST.q('新 A 殼通常唔連邊啲嘢？', ['鏡頭天線同屏線', '成塊顯示屏面板', '鍵盤同埋觸控板'], '鏡頭、WiFi 天線、屏線同轉軸都要由舊殼搬過去。漏咗天線，裝好先發現收唔到 WiFi，就要成個屏再拆。'),
      ST.c('ashell', 'hand', 'home:ashell', '撳綠色新零件盤嗰塊新 A 殼，放返轉軸位'),
      ST.dr(hg, 'ph', '鎖返四粒轉軸螺絲'),
      ST.c('wifi', 'twz', 'home:wifi', '將鏡頭同天線組件貼返新 A 殼頂，條線行返坑位'));
    if (GL) st.push(ST.c('panel', 'hand', off + ',home:panel', '喺 A 殼貼兩條新拉膠、撕走保護膜，再將顯示屏反返上去對準四邊'),
      ST.bar('panel', 'hand', '沿顯示屏四邊輕輕撳實，等拉膠黐穩（唔好撳屏中間）', { fx: 'none', green: [0.5, 0.8], speed: 0.4, under: '未黐實，塊屏會郁', over: { msg: '撳得太大力，塊屏出現壓痕', pen: 10 } }));
    else st.push(ST.c('panel', 'hand', off + ',home:panel', '將顯示屏反返上去，對準四個屏耳'), ST.dr(s4, 'ph', '鎖返四角螺絲'));
  }
  if (Bz) st.push(ST.q('新屏框（B 殼）裝之前要搬咩？', ['鏡頭遮片同膠條', '成塊顯示屏面板', '轉軸嗰四粒螺絲'], '鏡頭私隱遮片、防塵膠條同磁石通常唔連新框，要由舊框撕過去。'));
  if (GL) { if (!Bz) st.push(ST.q('膠黐嘅屏框拆完，可唔可以照用？', ['冇變形先可以再用', '一定可以照舊用返', '點都要換過個新'], '膠黐嘅屏框拆嗰陣好易屈曲變形。冇變形可以清乾淨舊膠、貼新框膠再用；變形咗就要換，所以報價要預咗。'));
    SEAL('框膠').forEach(x => st.push(x));
    st.push(ST.c('bezel', 'hand', 'home:bezel', Bz ? '撳綠色新零件盤嗰個新屏框，對位放上去' : '將屏框對位放返上去'), ST.bar('bezel', 'hand', '沿屏框四邊撳實，等框膠黐穩', { fx: 'none', green: [0.7, 1.01], speed: 0.5, under: '仲有位未黐實，再撳' })); }
  else st.push(ST.c('bezel', 'hand', 'home:bezel', Bz ? '撳綠色新零件盤嗰個新屏框，對位放上去' : '放返屏框'), ST.bar('bezel', 'hand', '沿屏框逐段撳返啲卡扣', { fx: 'none', green: [0.7, 1.01], speed: 0.5, under: '仲有卡扣未入，再撳' }));
  return {
    tools: ['hand', 'ph', 'p5', 'pick', 'spud', 'twz'],
    traps: [{ id: 'conn_edp', tools: METAL, if: b => b.st.conn_edp === 'home', msg: '用金屬工具撬 eDP 排線，刮花咗金手指', pen: 20 },
      { id: 'panel', if: b => !GL && b.st.bezel !== 'home' && b.st.panel === 'home' && s4.some(x => !b.screws[x].out) && b.cur().k !== 'drive', msg: '未鬆晒四粒螺絲就硬扳顯示屏，屏耳斷咗', pen: 15 },
      { id: 'wifi', tools: ['hand', 'pick'], if: b => b.st.wifi === 'home', msg: '硬扯天線組件，條天線線斷咗', pen: 10 }],
    steps: st
  };
}
/* 鍵盤固定方式按機款分：screw 底板螺絲（要拆晒機底）、rivet 熱熔膠柱（要剷要熨）、top 由 C 面撬卡扣拆 */
function kbType(dev) { return /Pavi|蘭亭/.test(dev || '') ? 'top' : /Vista|山嵐/.test(dev || '') ? 'rivet' : 'screw'; }
const LPN = { lbatt: '電池', ltpad: '觸控板', lspk: '喇叭', lusba: 'USB-A 口', lusbc: 'USB-C 充電口', ljack: '3.5mm 耳機口', lwifi: 'WiFi 網卡', lhinge: '轉軸', lssd: 'SSD', lram: '記憶體', lpwr: '開機鍵' };
/* 資料救援拆成七個獨立項目：每個項目對應一種情況 */
const DRSC = { drbad: 'bad', drdel: 'del', drhead: 'click', drssd: 'ssd', drusb: 'usb', drsd: 'sd', drtf: 'tf' };
const JOBN = { bad: '壞軌碟', del: '誤刪格式化', click: '磁頭壞', ssd: 'SSD 誤刪', usb: 'USB 手指', sd: 'SD 卡', tf: 'TF 卡', lapscreen: '換顯示屏', lapkbx: '換鍵盤', shA: '換 A 殼', shB: '換 B 殼', shC: '換 C 殼', lapshell: '換 D 殼' };

/* 側開屏手機換後鏡頭 */
function phoneCam(m) {
  return {
    tools: ['hand', 'p5', 'y0', 'ph', 'heat', 'suck', 'pick', 'spud', 'twz'],
    traps: PHONE_TRAPS.concat([{ id: 'conn_cam', if: b => b.st.conn_batt === 'home' && b.st.conn_cam === 'home', msg: '未拔電池排線就郁鏡頭排線，有機會燒鏡頭供電', pen: 20 }, { id: 'cam', tools: ['hand'], if: b => b.st.cam === 'tray' && b.st.cambr !== 'home', msg: '用手指掂到新鏡頭塊玻璃，留低指模，影相有霧', pen: 6 }]),
    steps: [ST.q('客話後鏡頭影相矇同對唔到焦，換之前先試咩？', ['抹乾淨鏡頭玻璃', '即刻落單訂鏡頭', '重新安裝個系統'], '外面塊鏡頭玻璃花咗或者有油，一樣會矇。抹完都對唔到焦、有雜聲或者畫面震，先係模組壞。')].concat(phoneOpen(m), [
      ST.un(['cb1', 'cb2'], m.brTool, '扭鬆鏡頭保護蓋兩粒螺絲'),
      ST.c('cambr', 'twz', 'tray:cambr', '夾走鏡頭保護蓋'),
      ST.c('conn_cam', 'spud', 'tilt:conn_cam', '用塑膠撬棒撬起鏡頭排線'),
      ST.c('cam', 'twz', 'swap:cam:oldcam:newcam', '夾住模組邊位提起舊鏡頭，放去紅色舊零件盤'),
      ST.c('cam', 'twz', 'home:cam', '用鑷子夾綠色新零件盤嗰粒新鏡頭，對準鏡頭孔放入去，唔好掂玻璃'),
      ST.c('conn_cam', 'hand', 'flat:conn_cam', '撳實鏡頭排線'),
      ST.c('cambr', 'twz', 'home:cambr', '放返鏡頭保護蓋'),
      ST.dr(['cb1', 'cb2'], m.brTool, '鎖返保護蓋兩粒螺絲'),
      ST.c('conn_batt', 'hand', 'flat:conn_batt', '駁返電池排線'),
      ST.q('合蓋之前要做咩？', ['開機試對焦同錄影', '直接合蓋然後交畀客', '用力撳實螢幕四邊'], '要試遠近對焦、閃光燈同錄影收音。部分機款換咗非原廠鏡頭會彈「未能驗證」提示，要預先同客講。')
    ], phoneClose(m))
  };
}
/* 後蓋開手機換聽筒 */
function androidEar() {
  const a = ids('a', 9);
  return {
    tools: ['hand', 'ph', 'p5', 'heat', 'suck', 'pick', 'spud', 'twz', 'brush'],
    traps: [
      { id: 'battery', tools: METAL.concat(['pick']), if: b => b.st.battery === 'home', msg: '用硬物撬電池，刺穿咗，冒煙起火', fatal: 1 },
      { id: 'conn_batt', tools: METAL, if: b => b.st.conn_batt === 'home', msg: '用金屬工具撬電池排線，短路打火', pen: 25 },
      { id: 'ear', if: b => b.st.conn_batt === 'home' && b.st.ear === 'home', msg: '未拔電池排線就郁聽筒，鑷子掂到彈片短路', pen: 20 }
    ],
    steps: [
      ST.q('客話打電話聽唔清楚，換聽筒之前先做咩？', ['清聽筒網啲塵', '即刻拆機換聽筒', '較大啲通話音量'], '十部有幾部只係聽筒網塞咗塵同油。用毛刷同黏土清完都細聲、沙聲，先至拆機換。'),
      ST.bar('back', 'heat', '用熱風筒加熱後蓋四邊，軟化背膠', { fx: 'heat', green: [0.55, 0.8], speed: 0.33, under: '膠未夠軟，再加熱多陣', over: { msg: '加熱太耐，後蓋變形', pen: 15 } }),
      ST.c('back', 'suck', 'show:cup', '用吸盤吸住後蓋下半部'),
      ST.slide('cut', CUT, '揸住撬片（或者塑料薄卡、刀片），撳住滑鼠沿後蓋四邊劃開背膠。頂部近鏡頭位有排線，嗰邊要淺淺劃'),
      ST.c('back', 'hand', 'tray:back,hide:cup', '揭起後蓋，放埋一邊'),
      ST.un(a, 'ph', '扭鬆上保護板九粒十字螺絲，雙環孔係長螺絲'),
      ST.c('plate', 'twz', 'tray:plate', '夾走上保護板（連 NFC 同無線充電線圈）'),
      ST.c('conn_batt', 'spud', 'tilt:conn_batt', '先用塑膠撬棒撬起電池排線'),
      ST.c('ear', 'twz', 'swap:ear:oldear:newear', '用鑷子夾起機頂嘅舊聽筒，放去紅色舊零件盤'),
      ST.bar('ear', 'brush', '（撳住綠盤嗰粒新聽筒）裝之前，用毛刷掃乾淨機頂聽筒位同防塵網', { fx: 'none', green: [0.7, 1.01], speed: 0.45, under: '仲有塵，繼續掃' }),
      ST.c('ear', 'twz', 'home:ear', '夾綠色新零件盤嗰粒新聽筒放入去，彈片對準主板觸點'),
      ST.c('conn_batt', 'hand', 'flat:conn_batt', '撳實電池排線'),
      ST.q('合後蓋之前要做咩？', ['打個電話試聽筒', '直接合蓋然後交機', '用熱風再吹多次'], '聽筒靠彈片接觸，保護板未壓實就冇聲。要裝返保護板先試，所以呢步試唔到就要再開。'),
      ST.c('plate', 'twz', 'home:plate', '放返上保護板，壓住聽筒'),
      ST.dr(a, 'ph', '鎖返九粒螺絲，長螺絲返雙環孔', { longPen: '長螺絲扭入短孔，頂到屏幕背面' }),
    ].concat(SEAL('背膠'), [
      ST.c('back', 'hand', 'home:back', '合上後蓋'),
      ST.bar('back', 'hand', '沿邊撳實後蓋，等背膠黐實', { fx: 'none', green: [0.7, 1.01], speed: 0.5, under: '未黐實，再撳' })
    ])
  };
}

/* ===== 故障庫（板級）：每種故障屬於一款主板（board），只寫同正常唔同嘅讀數（r），其餘用 BOARDS[board].norm =====
   n 判斷題選項名（同一款板嘅故障名字數要相若）；part 要換嘅零件；fix 修法程序（hotair／bga／jumper）；nx 冇 fix 時嘅下一步；need 必要讀數；hot 熱成像見到邊粒發熱；cold 即係連正常微暖位都冇 */
const FAULTS = {
  cap: { board: 'mb1', n: 'B+ 線有電容短路', part: 'cap', pn: '短路電容 PC12', fix: 'hotair', wrong: ['mos', 'gpu'], need: ['in', 'bp', 'ohm', 'amp', 'hot'], hot: 'cap',
    r: { bp: '0.4 V（俾嘢拉低）', ohm: '0.3 Ω（對地短路）', v3: '0.0 V', v5: '0.0 V', ddr: '0.0 V', vc: '0.0 V', amp: '一上電就 2.00 A 頂住限流，電壓跌到 0.4 V', hot: 'B+ 線上面一粒細電容 PC12 熱到 78°C，其他位係室溫' },
    why: 'B+ 對地得 0.3 Ω，電源一駁就頂限流，即係主電有短路。熱成像（或者酒精揮發）見到 PC12 發熱，就係佢。' },
  mos: { board: 'mb1', n: '入電 MOS 開路', part: 'mos', pn: '入電 MOS 管 PQ1', fix: 'hotair', wrong: ['cap', 'ram'], need: ['in', 'bp', 'ohm', 'amp'], cold: 1,
    r: { bp: '0.0 V', v3: '0.0 V', v5: '0.0 V', ddr: '0.0 V', vc: '0.0 V', amp: '0.00 A，完全冇電流', hot: '成塊板冇熱點，全部室溫' },
    why: 'ADP+ 有 19V 入到嚟，但 B+ 係 0V，又冇短路、冇電流，即係電行唔過入電 MOS（或者佢個驅動）。' },
  ic3v: { board: 'mb1', n: '3V 待機供電冇出', part: 'ic3v', pn: '3V／5V 待機降壓 IC PU3', fix: 'hotair', wrong: ['ec', 'cap'], need: ['in', 'bp', 'ohm', 'v3', 'v5', 'amp'], cold: 1,
    r: { v3: '0.0 V（應該有 3.3 V）', v5: '0.0 V（應該有 5 V）', ddr: '0.0 V', vc: '0.0 V', amp: '0.01 A，停喺度', hot: '冇熱點，全部室溫' },
    why: 'B+ 有齊，但 +3VALW 同 +5VALW 都冇出。冇待機電，EC 唔會醒，開機掣冇人理，所以電流得 0.01 A。' },
  gpu: { board: 'mb1', n: '顯示晶片本身壞咗', part: 'gpu', pn: '顯示晶片', fix: 'bga', wrong: ['ram', 'cap'], need: ['in', 'bp', 'ohm', 'v3', 'vc', 'amp', 'hot'], hot: 'gpu',
    r: { amp: '升到 1.20 A 之後跌返 0.05 A，不停重複', hot: '顯示晶片一上電就 95°C，比 CPU 熱好多' },
    why: '各路電壓都有，電流升上去又跌返，係開機自檢過唔到又重啟。顯示晶片異常發熱，就係佢。' },
  cpu: { board: 'mb1', n: 'CPU 本身冇反應', part: 'cpu', pn: 'CPU', fix: 'bga', wrong: ['gpu', 'ic3v'], need: ['in', 'bp', 'ohm', 'v3', 'vc', 'amp', 'hot'], cold: 1,
    r: { amp: '升到 0.22 A 就停住，完全唔郁', hot: 'CPU 一啲都冇升溫，凍冰冰；其他位正常' },
    why: '核心電壓有出，但電流得 0.22 A 而且 CPU 完全冇溫度，即係 CPU 冇做嘢。記憶體卡住嗰種，CPU 係會暖嘅。' },
  ram: { board: 'mb1', n: '記憶體過唔到自檢', part: 'ram', pn: '記憶體', nx: 'ram', wrong: ['gpu', 'mos'], need: ['in', 'bp', 'ohm', 'v3', 'ddr', 'vc', 'amp', 'hot'],
    r: { amp: '升到 0.38 A 就停住唔郁' },
    why: '電壓齊（連 +1.2V 記憶體供電都有）、冇短路、冇異常熱點，電流停喺 0.38 A 即係 CPU 有起但卡喺記憶體自檢。先換條好嘅記憶體試。' },
  upd: { board: 'mb2', n: 'PD 晶片冇升電壓', part: 'pd', pn: 'PD 控制晶片', fix: 'hotair', wrong: ['ucap', 'ucpu'], need: ['in', 'bp', 'ohm', 'amp'], cold: 1,
    r: { in: '5.0 V（冇升上 20 V）', bp: '0.0 V', v3: '0.0 V', vc: '0.0 V', amp: '停喺 5 V、0.00 A，冇協商', hot: '冇熱點，全部室溫' },
    why: 'USB-C 一插入先得 5V，要 PD 晶片同叉電器傾掂先升到 20V。VBUS 一直係 5V 而主電冇短路，問題喺 PD 晶片。' },
  ucap: { board: 'mb2', n: '主電線上有電容短路', part: 'cap', pn: '短路電容 PC8', fix: 'hotair', wrong: ['upd', 'ucpu'], need: ['in', 'bp', 'ohm', 'amp', 'hot'], hot: 'cap',
    r: { in: '5.0 V（PD 見到短路唔肯升壓）', bp: '0.2 V（俾嘢拉低）', ohm: '0.2 Ω（對地短路）', v3: '0.0 V', vc: '0.0 V', amp: '一上電就頂住限流', hot: 'VSYS 線上面一粒電容 PC8 發熱，其他位係室溫' },
    why: 'VSYS 對地 0.2 Ω 係短路。PD 晶片見到短路會保護，所以 VBUS 都停喺 5V——唔好誤會係 PD 晶片壞。' },
  ucpu: { board: 'mb2', n: 'CPU 本身冇反應', part: 'cpu', pn: 'CPU', fix: 'bga', wrong: ['upd', 'ucap'], need: ['in', 'bp', 'ohm', 'v3', 'vc', 'amp', 'hot'], cold: 1,
    r: { amp: '升到 0.18 A 就停住，完全唔郁', hot: 'CPU 一啲都冇升溫，凍冰冰' },
    why: '20V 協商到、各路電壓齊，但電流得 0.18 A、CPU 冇溫度，即係 CPU 冇做嘢。輕薄本記憶體同 CPU 都係焊死，要上返修台。' },
  dpsu: { board: 'mb3', n: '火牛冇待機電輸出', nx: 'psu', wrong: ['dvrm', 'dram'], need: ['sb', 'jump'], cold: 1,
    r: { sb: '0.0 V（應該有 5 V）', jump: '火牛完全冇反應', v12: '0.0 V', vc: '0.0 V', hot: '冇熱點，全部室溫' },
    why: '紫線 5VSB 係火牛一插電就應該有。冇待機電、短接綠線都唔起，壞嘅係火牛，唔係主板。' },
  dvrm: { board: 'mb3', n: '處理器供電管短路', part: 'vmos', pn: 'CPU 供電 MOS 管 PQ12', fix: 'hotair', wrong: ['dpsu', 'dcmos'], need: ['sb', 'jump', 'v12', 'ohm'], hot: 'vmos',
    r: { jump: '風扇郁一下就停（火牛保護跳掣）', v12: '0.0 V（一起就跳）', ohm: '0.4 Ω（對地短路）', vc: '0.0 V', hot: 'CPU 供電位一粒 MOS 管瞬間發熱' },
    why: '待機電正常，但一起機火牛就保護。CPU 12V 對地得 0.4 Ω，係供電上管擊穿。換之前要拔走 CPU，費事高壓直通燒埋 CPU。' },
  dcmos: { board: 'mb3', n: '主板電池已經冇電', part: 'cmos', pn: '主板電池', nx: 'cmos', wrong: ['dram', 'dpsu'], need: ['sb', 'jump', 'v12', 'bat'],
    r: { bat: '0.3 V（應該有 3 V）', jump: '起到機，但每次開機都重設、時間跳返出廠' },
    why: '各路電壓都正常，淨係主板電池得 0.3 V。冇電池，設定同時鐘留唔住，部分主板仲會卡喺自檢。' },
  dram: { board: 'mb3', n: '記憶體過唔到自檢', part: 'ram', pn: '記憶體', nx: 'ram', wrong: ['dcmos', 'dvrm'], need: ['sb', 'jump', 'v12', 'vc'],
    r: { jump: '起到機，風扇轉，但冇畫面，偵錯燈停喺 DRAM' },
    why: '火牛、12V、核心電壓都正常，偵錯燈停喺 DRAM。先抹金手指、換槽、換條好嘅記憶體試。' },
  pcap: { board: 'pb1', n: '主供電線有電容短路', part: 'cap', pn: '短路電容 C2301', fix: 'hotair', wrong: ['pkey', 'pchg'], need: ['vbat', 'main', 'ohm', 'amp', 'hot'], hot: 'cap',
    r: { main: '0.2 V（俾嘢拉低）', ohm: '二極管檔 0.000（對地短路）', v18: '0.0 V', amp: '一夾上去、未撳開機已經食 1.80 A', hot: '主供電線上面一粒細電容 C2301 即刻發熱' },
    why: '未撳開機已經有大電流，叫「漏電」。二極管檔量 VDD_MAIN 對地係 0，熱成像（或者松香、酒精）見到 C2301 發熱，拆走佢短路就消失。' },
  pchg: { board: 'pb1', n: '充電 IC 冇輸出', part: 'chg', pn: '充電 IC', fix: 'hotair', wrong: ['pport', 'pcap'], need: ['vbus', 'vbat', 'amp'],
    r: { vbat: '3.6 V（插住叉電都冇升）', amp: '開機正常，升到 0.25 A；但叉電電流 0.00 A' },
    why: 'VBUS 5V 有到板，開機電流亦正常，但電池電壓唔升、叉電電流係零，即係充電 IC 冇將電送去電池。' },
  pkey: { board: 'pb1', n: '開機線俾水蝕斷咗', part: 'wire', pn: '開機線', fix: 'jumper', wrong: ['pcap', 'pport'], need: ['vbat', 'main', 'ohm', 'key', 'amp'], cold: 1,
    r: { v18: '0.0 V（冇觸發）', key: 'OL（開路，條線斷咗）', amp: '撳開機掣完全冇反應，0.00 A', hot: '冇熱點，全部室溫' },
    why: '電池同主供電都正常、冇短路，但撳掣電流係零。量開機線係開路，即係訊號去唔到 PMIC。入水機最常見係幼線俾腐蝕食斷。' },
  pport: { board: 'pb1', n: '尾插冇電入到板', nx: 'port', wrong: ['pchg', 'pkey'], need: ['vbus', 'vbat', 'amp'],
    r: { vbus: '0.0 V（叉電器有電，但到唔到板）', vbat: '3.6 V（冇升）', amp: '開機正常，升到 0.25 A' },
    why: '主板測試點完全冇 VBUS，即係電喺尾插或者尾插排線已經斷咗。呢個唔係板級問題，換尾插小板就得。' }
};
const NEXTQ = { ext: '裝返部機查外設', hotair: '用熱風槍換壞件', bga: '上返修台換晶片', ram: '換條記憶體再試', psu: '換過個火牛再試', cmos: '換粒主板電池試', port: '換尾插小板再試', jumper: '顯微鏡下飛條線' };
function hasThermal() { return typeof G === 'undefined' || !G || !G.s || !!eqOf(G.s).thermal; }
function faultsOf(mid) { return Object.keys(FAULTS).filter(k => FAULTS[k].board === mid); }
function pickFault(mid, j, ok) { const f = j && j[0], L = faultsOf(mid).filter(k => !ok || ok(FAULTS[k])); return f && FAULTS[f] && FAULTS[f].board === mid && (!ok || ok(FAULTS[f])) ? f : L[Math.floor(Math.random() * L.length)]; }
function boardReads(f) { const F = FAULTS[f], S = BOARDS[F.board]; return Object.assign({}, S.norm, S.ok, F.r); }
const VTXT = { mmo: '通電之前，先斷電量對地阻值，確認冇短路', psu: '用可調電源限流供電，睇電流', clip: '短接綠線起機，睇反應', mm: '量返電壓' };
function verifySteps(S, list) { return (list || S.verify).map(v => ST.c(v[0], v[1], 'read:' + v[2] + (v[1] === 'psu' || v[1] === 'clip' ? ',show:psuon' : ''), VTXT[v[1]])).concat([ST.c('jack', 'hand', 'hide:psuon', '閂電源，拔線，裝返落部機再全面測試')]); }
/* v0.4 板級診斷：自由量度，量夠先落判斷。四款主板共用 */
function boardDiag(m, f) {
  const F = FAULTS[f], S = BOARDS[F.board], th = hasThermal(), nx = F.fix || F.nx, hs = (F.cold ? '' : ',show:hot_' + S.warm) + (F.hot ? ',show:hot_' + F.hot : ''), probe = {};
  Object.keys(S.probe).forEach(k => probe[k] = S.probe[k].concat(S.probe[k][0] === 'psu' || S.probe[k][0] === 'clip' ? [',show:psuon'] : []));
  probe.hot = [th ? 'thermal' : 'alc', 'pcb', (th ? ',show:thermo' : '') + hs];
  const hide = 'hide:thermo,hide:psuon' + Object.keys(S.comps).map(k => ',hide:hot_' + k).join(''), st = [
    ST.q(S.q0[0], S.q0[1], S.q0[2]),
    { k: 'probe', need: F.need, txt: '自由量度：揀儀器，撳測試點、入電位或者塊板。量夠就撳右邊「量夠喇，落判斷」' },
    ST.q('根據讀數，最可能邊度壞？', [F.n].concat(F.wrong.map(k => FAULTS[k].n)), F.why),
    ST.q('下一步點做？', [NEXTQ[nx]].concat(S.nx.filter(k => k !== nx).slice(0, 2).map(k => NEXTQ[k])), F.fix === 'bga' ? 'CPU 同顯示晶片係 BGA 封裝，錫球喺晶片底，熱風槍吹唔勻，要上返修台跟溫度曲線做。' : F.fix === 'jumper' ? '線斷咗冇零件可以換，要喺顯微鏡下面搵返兩頭，飛一條漆包線駁返。' : F.fix ? '細零件用熱風槍加助焊劑拆焊就得，唔使上返修台。' : '呢個唔係板級故障。由最平、最易還原嘅試起，唔好急住落熱風。')
  ];
  if (!F.fix && F.part) st.push(
    ST.c(F.part, 'hand', hide + ',swap:' + F.part + ':old_' + F.part + ':new_' + F.part, '斷電，取走舊' + F.pn + '，放去紅色舊零件盤'),
    ST.c(F.part, 'hand', 'home:' + F.part, '撳綠色新零件盤嗰件好嘅' + F.pn + '，裝返上去'),
    ST.c(S.verify[1][0], S.verify[1][1], 'read:amp2,show:psuon', '再起機，睇反應'));
  st.push(ST.c('jack', 'hand', hide, '閂電源，拔線，收好儀器，寫低讀數同判斷'));
  return { jobs: [f], reads: boardReads(f), rn: S.rn, probe: probe, tools: ['hand'].concat(Object.keys(S.probe).map(k => S.probe[k][0]).filter((x, i, a) => a.indexOf(x) === i), [th ? 'thermal' : 'alc', 'twz']),
    traps: [{ id: 'cpu', tools: ['hand'], if: b => b.dec.psuon.visible, msg: '通電嗰陣用手指摸晶片試溫度，燙親手', pen: 5 }, { id: 'jack', tools: ['twz'], if: b => b.dec.psuon.visible, msg: '通電嗰陣金屬鑷子掂到入電位，短路打火', pen: 20 }], steps: st };
}
/* v0.5 熱風槍換細零件（電容、MOS、降壓 IC、PD 晶片、充電 IC） */
function hotAir(m, f) {
  const F = FAULTS[f], S = BOARDS[F.board], p = F.part, C = S.comps[p], small = C[0] === 'cap', SET = small ? '350°C、細風量' : '380°C、中風量';
  return { jobs: [f], reads: boardReads(f), rn: S.rn, tools: ['hand', 'twz', 'flux', 'hotair', 'iron', 'alc'].concat(S.verify.map(v => v[1])),
    traps: [{ id: p, tools: ['twz'], if: b => b.st[p] === 'home' && !b.melted && b.cur().k !== 'bar', msg: '錫未熔就硬夾，扯甩咗焊盤', pen: 25 }, { id: 'cpu', tools: ['hotair'], if: () => true, msg: '熱風對住大晶片亂吹，冇用兼傷晶片', pen: 10 }],
    steps: [
      F.board === 'mb3' ? ST.q('換 CPU 供電管之前，一定要做咩？', ['拔走火牛同 CPU', '較高啲熱風槍嘅溫度', '搵啲嘢墊高成塊主板'], '供電上管擊穿，12V 有機會直通去 CPU。未修好之前唔好裝住 CPU 試機。')
        : ST.q('落熱風之前要做咩？', ['隔熱膠紙貼住隔籬零件', '較到最高溫快啲搞掂佢', '搵嘢墊高塊板'], '熱風會吹走隔籬嘅細零件、熔咗膠插座。貼好高溫膠紙先落手。' + (F.board === 'pb1' ? '手機板零件密，仲要用散熱夾或者錫紙護住 CPU。' : '')),
      ST.c(p, 'hand', 'show:kapton', '用高溫膠紙圍住' + F.pn + '四邊'),
      ST.bar(p, 'flux', '喺零件焊腳邊落少少助焊劑', { fx: 'none', green: [0.3, 0.62], speed: 0.5, under: '太少，錫熔得唔勻', over: { msg: '落太多，流到成板都係，要清洗', pen: 3 } }),
      ST.heat(p, 'hotair', '右邊較好熱風槍（建議 ' + SET + '），風嘴離板約一厘米，撳住滑鼠喺零件上面打圈吹，吹到錫熔', { small: small }),
      ST.c(p, 'twz', 'flag:melted,swap:' + p + ':old_' + p + ':new_' + p, '錫熔咗，用鑷子垂直夾走壞件，放去紅色舊零件盤'),
      Object.assign(ST.slide('wick', ['iron'], '用烙鐵壓住吸錫線，撳住滑鼠沿焊盤拖一圈，拖平舊錫。要一路郁，唔好停喺一點'), { area: { cx: C[1], cz: C[2], w: 2.8, d: 2.8, y: 1.25, reach: 0.95, dot: 0.14 }, n: 12 }),
      ST.bar('pcb', 'alc', '用酒精棉抹走助焊劑殘渣', { fx: 'none', green: [0.7, 1.01], speed: 0.5, under: '仲有殘渣，繼續抹' }),
      ST.q('新零件要對返啲咩？', ['型號規格同方向', '淨係大細啱就得', '顏色一樣就可以'], '電容要對容值同耐壓；MOS 同 IC 要對型號同第一腳方向。擺反咗一上電就燒。'),
      ST.c(p, 'twz', 'home:' + p, '撳綠色新零件盤嗰粒新零件，用鑷子擺正喺焊盤'),
      ST.heat(p, 'hotair', '再落少少助焊劑，同樣設定打圈吹，吹到錫熔、零件自己「索」返正位', { small: small }),
      ST.q('焊完即刻做咩？', ['等佢自然冷卻', '用風扇吹凍佢', '即刻通電測試'], '急凍會令焊點裂。等一分鐘自然冷卻先郁。'),
      ST.c(p, 'hand', 'hide:kapton', '撕走高溫膠紙')
    ].concat(verifySteps(S)) };
}
/* v0.5 BGA 返修台換晶片：顯示晶片用原裝新片；CPU 用拆機片，要自己植錫 */
function bgaSwap(m, f) {
  const F = FAULTS[f], S = BOARDS[F.board], p = F.part, cn = F.pn, cpu = p === 'cpu', PROF = { fx: 'none', green: [0.62, 0.8], speed: 0.22, under: '錫球未熔晒，硬吸會扯甩焊盤', over: { msg: '過熱，主板起泡變形', pen: 20 } };
  const JX = S.W / 2 + 16, JZ = 3, JA = y => ({ cx: JX, cz: JZ, w: 4.6, d: 4.6, y: y, reach: 1.3, dot: 0.17 });
  const reball = cpu ? [
    ST.q('拆機片買返嚟，底下啲錫球點處理？', ['拖平舊錫重新植球', '直接擺上去就回焊', '用砂紙磨走舊錫球'], '拆機片啲錫球高低唔一，直接焊一定虛焊。要拖平、清洗，再用對應型號嘅植錫網植過。'),
    ST.c(p, 'hand', 'flip:' + p + ':' + JX + ':1.4:' + JZ + ',cam:' + JX + ':' + JZ + ':24', '轉去右邊植錫台：撳綠盤嗰粒拆機片，反轉（錫球面向上）放入定位槽'),
    Object.assign(ST.slide('wick', ['iron'], '用烙鐵壓住吸錫線，撳住滑鼠沿晶片底拖一圈，拖平舊錫。要一路郁，唔好停喺一點'), { area: JA(1.9), n: 14 }),
    ST.c(p, 'stencil', 'show:stencil', '冚上對應型號嘅植錫網，對準每個孔，壓扣壓實'),
    Object.assign(ST.slide('paste', ['stencil'], '落錫球（或者刮錫膏）：撳住滑鼠沿植錫網掃一圈，等每個孔都有一粒'), { area: JA(2.1), n: 14, label: '落錫球' }),
    ST.heat(p, 'hotair', '右邊較好熱風槍（建議 350°C、細風量），喺植錫網上面打圈吹，吹到錫球圓晒發亮', { small: true, blow: '風量太大，未熔嘅錫球俾風吹到周圍都係，要重新落過' }),
    ST.c(p, 'twz', 'hide:stencil', '等凍，用鑷子輕輕脫網，檢查有冇漏球同連球'),
    ST.c('pcb', 'hand', 'cam:home', '植好球，返去主板嗰邊（撳塊主板）')
  ] : [ST.q('新晶片底啲錫球點嚟？', ['原裝新片已經植好', '一定要自己逐粒擺', '用舊晶片啲錫就得'], '原裝新片出廠已經有錫球。拆機片或者舊片翻用，先要用植錫網同錫球重新植一次。')];
  return { jobs: [f], reads: boardReads(f), rn: S.rn, tools: ['hand', 'flux', 'bgast', 'vac', 'iron', 'alc', 'mmo', 'mm', 'psu', 'twz'].concat(cpu ? ['stencil', 'hotair'] : []),
    traps: [{ id: p, tools: ['twz'], if: b => b.st[p] === 'home' && !b.newChip, msg: '用鑷子撬 BGA 晶片，扯甩一排焊盤，主板報廢', fatal: 1 }],
    steps: [
      ST.q('上返修台之前，塊板要點處理？', ['低溫烘板去濕氣', '用酒精浸過一晚', '放入雪櫃降下溫'], '板入面有濕氣，一加熱就爆板起泡。通常 100°C 左右烘幾個鐘。'),
      ST.c(p, 'hand', 'show:kapton', '用高溫膠紙同錫紙保護' + cn + '四邊嘅零件同膠插座'),
      ST.bar(p, 'flux', '喺晶片四邊落助焊劑，等佢滲入晶片底', { fx: 'none', green: [0.4, 0.7], speed: 0.45, under: '太少，滲唔到入底', over: { msg: '落太多，加熱時起煙走位', pen: 3 } }),
      { k: 'prof', id: p, tool: 'bgast', out: 1, txt: '行溫度曲線：撳住滑鼠加熱、放手降溫，令條溫度線跟住綠色帶行（預熱 → 恆溫 → 回焊 → 冷卻）' },
      ST.c(p, 'vac', 'swap:' + p + ':old_' + p + ':new_' + p, '錫球熔晒，用真空吸筆垂直吸起' + cn + '，放去紅色舊零件盤'),
      ST.bar('pcb', 'iron', '用烙鐵加吸錫線，輕手拖平主板焊盤', { fx: 'none', green: [0.5, 0.8], speed: 0.38, under: '仲有錫尖，新晶片會擺唔平', over: { msg: '拖得太大力，刮甩咗焊盤', pen: 20 } }),
      ST.bar('pcb', 'alc', '用酒精清洗焊盤，喺顯微鏡下面逐粒檢查', { fx: 'none', green: [0.7, 1.01], speed: 0.5, under: '仲有殘渣，繼續洗' })
    ].concat(reball, [
      ST.bar('pcb', 'flux', '喺主板焊盤薄薄掃一層助焊劑', { fx: 'none', green: [0.3, 0.6], speed: 0.5, under: '太少，錫球唔會自己對位', over: { msg: '太厚，晶片會浮起走位', pen: 5 } }),
      ST.c(p, 'vac', 'home:' + p + ',flag:newChip', (cpu ? '撳植錫台上面嗰粒植好球嘅晶片' : '撳綠色新零件盤嗰粒晶片') + '，用吸筆擺落去，對準絲印框同金色三角'),
      { k: 'prof', id: p, tool: 'bgast', txt: '再行一次溫度曲線回焊：一樣要跟住綠色帶，尤其最後要放手等佢慢慢降溫' },
      ST.q('回焊完要點做？', ['等佢自然冷卻先郁', '即刻攞起塊板吹凍', '用手撳實晶片幫佢'], '錫球未凝固就郁，會連錫或者虛焊。等返修台自己降溫。'),
      ST.c(p, 'hand', 'hide:kapton', '撕走膠紙同錫紙')
    ], verifySteps(S, S.verify.concat([['tp_vc', 'mm', 'vc2']]))) };
}
/* v0.5.2 飛線：手機板開機線俾水蝕斷，顯微鏡下駁返 */
function jumperFix(m, f) {
  const F = FAULTS[f], S = BOARDS[F.board], TA = { cx: S.jump[0], cz: S.jump[1], w: 1.2, d: 4.4, y: 0.95, reach: 0.8, dot: 0.11 };
  return { jobs: [f], reads: boardReads(f), rn: Object.assign({}, S.rn, { key2: '修好後開機線阻值' }), tools: ['hand', 'twz', 'alc', 'knife', 'flux', 'iron', 'uv', 'mmo', 'psu'],
    traps: [{ id: 'wire', tools: ['hand'], if: b => b.st.wire !== 'home', msg: '用手指揸漆包線，屈到一嚿，駁唔到', pen: 5 }],
    steps: [
      ST.q('條線斷咗，點搵返應該駁邊兩點？', ['查點位圖搵返兩頭', '求其搵兩個點駁埋佢', '照住舊線塗返導電漆'], '點位圖（或者同款好板對量）話你知呢條線由邊粒零件去邊粒零件。駁錯點，輕則冇反應，重則燒晶片。'),
      ST.bar('trace', 'alc', '用酒精同毛刷洗走斷線位嘅綠白色腐蝕物', { fx: 'none', green: [0.7, 1.01], speed: 0.45, under: '仲有腐蝕物，錫黐唔實' }),
      Object.assign(ST.slide('scrape', ['knife'], '顯微鏡下面，用手術刀沿斷線位輕輕刮開綠油，露出銅線：撳住滑鼠沿條線行一圈'), { area: TA, n: 12, label: '刮開綠油' }),
      ST.bar('trace', 'flux', '兩個露銅位落少少助焊劑', { fx: 'none', green: [0.3, 0.62], speed: 0.5, under: '太少，錫唔流', over: { msg: '落太多，蓋住睇唔到', pen: 2 } }),
      Object.assign(ST.pry(['j1', 'j2'], '用尖嘴烙鐵喺兩個露銅點各上一粒細錫（撳兩個黃色點）'), { tool: 'iron', why: '先喺兩點各上一粒錫，等陣條線一掂就黐，唔使喺幼線上面燙好耐。' }),
      ST.c('wire', 'twz', 'home:wire', '用鑷子夾綠色新零件盤嗰條 0.02 毫米漆包線，擺喺兩點之間'),
      Object.assign(ST.pry(['j1', 'j2'], '用烙鐵逐頭焊實漆包線，條線要貼住板面，唔好拱起（撳兩個黃色點）'), { tool: 'iron', why: '一頭焊好先焊另一頭。條線拱起，裝機一壓就斷；燙太耐，漆包線嘅漆燒穿會搭到隔籬零件。' }),
      ST.q('飛線焊好之後點保護？', ['塗綠油再照紫外燈', '用電工膠紙包住佢', '唔使理就噉由得佢'], '飛線好幼，裝機一刮就斷。塗 UV 固化綠油蓋住，絕緣兼固定。'),
      Object.assign(ST.slide('stick', ['uv'], '塗 UV 綠油蓋住成條線：撳住滑鼠沿條線行一圈，再照燈固化'), { area: TA, n: 12, label: '塗綠油' }),
      ST.c('wire', 'hand', 'show:uvmask', '檢查綠油有冇蓋晒成條線'),
      ST.c('tp_key', 'mmo', 'read:key2', '斷電量返開機線阻值')
    ].concat(verifySteps(S, [S.verify[1]])) };
}
/* v0.5 資料救援：三種情況。bad＝壞軌（先複製再救）；del＝誤刪或者格式化；click＝磁頭壞（唔好通電，轉介） */
function dataRec(m, sc) {
  const END = ST.q('點同個客交代？', ['講明救到幾多先收', '保證全部都救得返', '唔使提損毀嘅檔案'], '資料救援冇包救。行規係救到先收費，交機前畀客睇檔案清單，講明邊啲開唔到。'),
    OLD = ST.q('客人隻原碟點處理？', ['交還或者代銷毀', '留喺舖頭做零件', '賣畀二手收購商'], '入面仲有客人資料。交還，或者客人簽名同意先代為銷毀，仲要有記錄。');
  if (sc === 'click') return { jobs: [sc], tools: ['hand'], traps: [{ id: 'dock', if: () => true, msg: '有咔咔聲仲通電去讀，磁頭刮花碟面，資料永久冇咗', pen: 40 }],
    reads: { sound: '通電兩秒：摩打起唔到，磁頭咔、咔、咔，認唔到碟', refer: '已登記轉介無塵室，報價同需時等對方檢測後再覆客' },
    steps: [
      ST.q('客話隻碟跌過，插落電腦冇反應。第一步？', ['短暫通電聽下聲', '不停重新插拔佢', '即刻行修復工具'], '聽聲可以分到係電路、摩打定磁頭問題。只試一次、幾秒就停。'),
      ST.c('hdd', 'hand', 'read:sound', '撳客人隻碟：短暫通電，貼近聽聲'),
      ST.q('有咔咔聲，跟住點做？', ['即刻斷電唔好再試', '放雪櫃凍一晚再試', '大力拍幾下等佢轉'], '咔咔聲係磁頭搵唔到軌。每通電一次，磁頭都可能刮花碟面。雪櫃同拍打係流傳好耐嘅錯做法。'),
      ST.q('舖頭冇無塵工作台，可以點？', ['轉介無塵室開盤', '自己打開碟蓋睇', '換塊電路板試下'], '開盤換磁頭要無塵環境同同型號嘅料碟。普通舖頭打開碟蓋，落一粒塵都會刮花碟面。'),
      ST.c('hdd', 'hand', 'read:refer', '用防靜電袋包好隻碟，貼上工單，登記轉介'),
      ST.q('呢張單點收費？', ['檢測費講明先收', '照收全額救援費', '唔收錢當幫個手'], '冇救到資料唔應該收救援費，但檢測同轉介有成本，要落單前講明。'), OLD
    ] };
  const FEE = ST.q('呢張單點收費？', ['檢測費講明先收', '照收全額救援費', '唔收錢當幫個手'], '冇救到資料唔應該收救援費，但檢測同轉介有成本，要落單前講明。'),
    STORE = ST.q('救返嘅檔案存去邊？', ['存去另一隻碟', '存返原本隻碟', '存返同一分區'], '存返落原本嘅裝置，會冚咗仲未救出嚟嘅資料。'),
    CLONE = (rd, txt, ov) => [ST.c('hdd', 'hand', 'home:hdd', '將客人嘅裝置接上「來源」位（唯讀）'), ST.c('tgt', 'hand', 'home:tgt', '撳綠色新零件盤嗰隻目標碟，插入「目標」位'), ST.c('dock', 'hand', 'read:smart,show:dockon', '撳複製機，先讀來源嘅健康同容量資料'),
      ST.bar('dock', 'hand', txt, { fx: 'none', green: [0.72, 0.95], speed: 0.2, under: '未抄完就停，資料唔齊', over: { msg: ov || '抄完仲撳住，重複行多次，嘥時間', pen: 3 } }),
      ST.c('dock', 'hand', 'read:clone,hide:dockon', '睇複製報告'), ST.c('hdd', 'hand', 'tray:hdd', '拔走客人嘅裝置，放埋一邊，之後唔再用佢'), ST.c('dock', 'hand', 'read:scan', '用救援軟件掃描複製出嚟嗰份')];
  if (sc === 'tf') return { jobs: [sc], tools: ['hand'], traps: [{ id: 'dock', if: () => true, msg: '屈過嘅卡仲夾硬插落讀卡器，入面晶片裂得更深', pen: 20 }],
    reads: { chk: '讀卡器、手機、相機都認唔到；卡身有一條摺痕', refer: '已登記轉介專門做晶片級讀取嘅公司，報價同需時等對方檢測後再覆客' },
    steps: [
      ST.q('手機 TF 卡屈過，插讀卡器完全認唔到。點做？', ['唔好再插，轉介專門公司', '放入焗爐低溫焗返直', '多插拔幾次睇下得唔得先'], 'TF 卡入面係好薄嘅晶片同線路，屈過多數有內傷。再插、加熱都只會傷得更深。'),
      ST.c('hdd', 'hand', 'read:chk', '撳張 TF 卡：喺放大鏡下面檢查卡身同金手指'),
      ST.q('點解 TF 卡壞咗，舖頭好難自己救？', ['成張卡係一粒封裝晶片', '張卡太細鑷子夾唔穩佢', '讀卡器速度唔夠快'], 'TF 卡係單晶片封裝，主控同快閃記憶體封埋一齊。要磨開封裝，喺背面嘅測試點飛線，用專門讀取器讀，一般舖頭做唔到。'),
      ST.c('hdd', 'hand', 'read:refer', '用防靜電袋包好，貼上工單，登記轉介'), FEE
    ] };
  if (sc === 'usb') return { jobs: [sc], tools: ['hand', 'iron'], traps: [],
    reads: { chk: '插入電腦完全冇反應，唔著燈；搖一搖個接口會郁，四隻焊腳有兩隻甩咗', smart: '主控認到，容量 64 GB 正確', clone: '複製完成 100%', scan: '7,900 個檔案全部完整' },
    steps: [
      ST.q('客話隻 USB 手指插落去完全冇反應。先睇咩？', ['接口有冇鬆同甩焊', '即刻格式化再試過', '用力插實啲再試過'], 'USB 手指最常見係接口俾人撞過，焊腳裂咗。認都認唔到嘅時候，格式化根本做唔到，夾硬插只會斷埋其餘焊腳。'),
      ST.c('hdd', 'hand', 'read:chk', '撳隻手指：插一次睇反應，再拆開外殼睇接口焊腳'),
      ST.q('根據檢查，係咩問題？', ['接口焊腳甩咗', '快閃晶片壞咗', '檔案系統損毀'], '搖得郁、焊腳見到裂痕，就係接口問題。如果焊腳完好但認到「容量 0」，先至係主控或者快閃晶片壞，要轉介做晶片級讀取。'),
      ST.bar('hdd', 'iron', '用烙鐵補焊接口四隻焊腳同兩邊固定腳', { fx: 'none', green: [0.5, 0.8], speed: 0.4, under: '焊腳未熔透，仲係虛焊', over: { msg: '燙太耐，焊盤甩咗，要飛線', pen: 12 } })
    ].concat(CLONE('usb', '補焊完第一件事：即刻完整複製一次，抄晒先停'), [
      ST.q('補焊完，隻手指仲可唔可以畀客照用？', ['唔建議，資料搬走就算', '照用，補焊完仲好過新', '格式化一次就穩陣'], '補焊只係為咗救資料。焊盤受過力，隨時再斷。叫客換新手指。'), END]) };
  if (sc === 'sd') return { jobs: [sc], tools: ['hand', 'alc'], traps: [],
    reads: { chk: '寫保護掣冇鎖；金手指有污漬同刮痕', smart: '認到 128 GB，但檔案系統損毀', clone: '完整映像完成，冇讀取錯誤', scan: '按相片檔案特徵搵返 2,140 張相；最頭 60 張得半張' },
    steps: [
      ST.q('相機話「記憶卡錯誤」，客想救返啲相。第一步？', ['停用張卡唔好格式化', '照相機提示去格式化', '繼續影相睇下得唔得'], '格式化同繼續影相都會寫入張卡，冚咗舊相。即刻攞張卡出嚟。'),
      ST.c('hdd', 'hand', 'read:chk', '撳張 SD 卡：睇寫保護掣同金手指'),
      ST.bar('hdd', 'alc', '用酒精棉輕輕抹乾淨金手指', { fx: 'none', green: [0.7, 1.01], speed: 0.5, under: '仲有污漬，接觸唔好' })
    ].concat(CLONE('sd', '用讀卡器唯讀模式，成張卡做一個映像，抄晒先停'), [STORE,
      ST.q('頭嗰 60 張得半張，點解？', ['俾新影嘅相冚咗一部分', '救援軟件個版本唔夠新', '張卡標示嘅容量係假'], '出錯之後如果有再影過相，新相會寫落舊相原本嘅位置。所以一出事就要停用。'), END]) };
  const del = sc === 'del' || sc === 'ssd', ssd = sc === 'ssd';
  return { jobs: [sc === 'ssd' ? 'ssd' : del ? 'del' : 'bad'], tools: ['hand'],
    reads: ssd ? { smart: '健康正常，TRIM 功能開啟', clone: '複製完成 100%', scan: '只搵返 180 個檔案；其餘位置讀返出嚟全部係零（已經俾 TRIM 清走）' } : del ? { smart: '健康正常，冇壞軌', clone: '複製完成 100%', scan: '搵返 12,300 個檔案；其中 210 個已經俾新資料冚咗，救唔返' } : { smart: '重新分配扇區 312、待處理扇區 48：壞軌增加緊', clone: '複製完成 99.2%，跳過 1,840 個讀唔到嘅扇區', scan: '搵返 41,200 個檔案，其中 380 個損毀開唔到' },
    traps: [{ id: 'tgt', if: b => b.st.hdd !== 'home' && b.cur().id !== 'tgt', msg: '未放好來源碟就郁目標碟，好易插錯位，將空碟抄去客人隻碟', pen: 10 }],
    steps: [
      ssd ? ST.q('客話 SSD 入面誤刪咗成個資料夾。第一步？', ['即刻熄機拔走隻碟', '開住部機慢慢搵返', '行一次磁碟最佳化'], 'SSD 有 TRIM：系統一得閒就會真正清走已刪除嘅資料，行最佳化仲會即刻觸發。越快斷電，機會越大。')
        : del ? ST.q('客話唔小心格式化咗隻碟，入面啲相唔見晒。第一步？', ['即刻停止寫入隻碟', '裝個救援軟件落去', '行一次磁碟重組先'], '刪除同格式化只係剷咗目錄，資料仲喺度。但只要再寫入，就會冚咗舊資料。救援軟件都唔可以裝落同一隻碟。')
        : ST.q('客話隻碟好慢、成日彈錯誤，但仲認到。第一步？', ['即刻停用先複製', '行磁碟修復工具', '重新格式化隻碟'], '壞緊嘅碟每讀寫一次都會再壞啲。修復工具同格式化會寫入，隨時連救得返嘅都冚咗。'),
      ST.c('hdd', 'hand', 'home:hdd', '將客人隻碟插入複製機「來源」位'),
      ST.q('目標碟點揀？', ['容量唔細過來源碟', '一定要同一個牌子', '用客人隻舊碟就得'], '逐扇區複製，目標碟細過來源就抄唔晒。一定用舖頭自己嘅好碟。'),
      ST.c('tgt', 'hand', 'home:tgt', '撳綠色新零件盤嗰隻目標碟，插入「目標」位'),
      ST.c('dock', 'hand', 'read:smart,show:dockon', '撳複製機，先讀來源碟嘅健康資料（SMART）'),
      ST.bar('dock', 'hand', del ? '開始逐扇區複製（唯讀），抄晒先停' : '開始逐扇區複製：遇到壞軌就跳過，唔好死讀', { fx: 'none', green: [0.72, 0.95], speed: 0.2, under: '未抄完就停，資料唔齊', over: { msg: del ? '抄完仲撳住，複製機重複行多次，嘥時間' : '喺壞軌位死讀太耐，磁頭磨花碟面', pen: del ? 3 : 12 } }),
      ST.c('dock', 'hand', 'read:clone,hide:dockon', '睇複製報告'),
      ST.c('hdd', 'hand', 'tray:hdd', '拔走客人原碟，放埋一邊，之後唔再通電'),
      ST.q('跟住喺邊隻碟上面做救援？', ['複製出嚟嗰隻', '客人原本隻碟', '兩隻一齊掃描'], '所有掃描同修復都喺複製碟做。原碟留低做最後防線。'),
      ST.c('dock', 'hand', 'read:scan', '用救援軟件掃描複製碟' + (del ? '，按檔案特徵搵返啲相' : '，重建檔案表')),
      ssd ? ST.q('點解 SSD 誤刪難救過傳統硬碟？', ['TRIM 會真正清走資料', 'SSD 讀取速度太快', 'SSD 冇得接駁去複製機'], '傳統硬碟刪除只係剷目錄，資料仲喺碟面。SSD 為咗保持速度，會主動將已刪除嘅區塊清零，清咗就乜都冇。要同客講明機會好低。') : del ? STORE : null,
      END, OLD
    ].filter(Boolean) };
}
/* 手提電腦機底大工程：換 C 殼、換鍵盤。逐樣拆：電池、喇叭、SSD、記憶體、風扇、散熱器、主板，先至掂到鍵盤同 C 殼；可以連 D 殼一齊做 */
function lapC(m, jobs) {
  const J = k => jobs.indexOf(k) >= 0, C = J('shC'), K = J('lapkbx'), Dd = J('lapshell'), cs = ids('c', m.cs.length), mb = ['mb1', 'mb2', 'mb3'], kp = ids('kp', 6), RVI = ids('rv', 6), lb = ['lb1', 'lb2'], hsI = ids('h', m.hs.length), bn = m.batt === 'flex' ? '排線' : '插頭', nf = m.fans.length;
  const gx = (m.W + 17).toFixed(1), pz = (m.D * 1.35 + 9).toFixed(1), fanHide = m.fans.map((f, i) => ',hide:conn_fan' + (i + 1) + ',hide:sock_conn_fan' + (i + 1)).join(''), fanShow = fanHide.replace(/hide/g, 'show');
  const st = [ST.q('換 C 殼或者鍵盤，點解成部機都要拆晒？', ['鍵盤鎖喺主板下面', '主板擋住晒啲卡扣', '費事整花咗塊主板'], '由機底望入去，鍵盤喺最底，上面一層層壓住主板、電池、喇叭同散熱器。全部搬走先掂到鍵盤啲螺絲。所以呢類單工錢貴。')].concat(lapOpenSteps(m), [
    Dd ? ST.c('cover', 'hand', 'swap:cover:oldcover:newcover:!covercrack', '揭起裂咗嘅舊 D 殼，放去紅色舊零件盤') : ST.c('cover', 'hand', 'tray:cover', '揭起底殼，放去左邊枱面'),
    ST.c('conn_batt', 'spud', 'tilt:conn_batt', '第一件事：拔電池' + bn),
    ST.un(lb, 'ph', '扭鬆電池兩粒固定螺絲'),
    ST.c('lbatt', 'hand', 'tray:lbatt', '取出電池，放去前面枱面（唔好屈、唔好壓）'),
    ST.c('conn_edp', 'spud', 'tilt:conn_edp', '揭起屏線（eDP）插頭嘅鎖扣，平拉出屏線'),
    ST.c('conn_ant', 'twz', 'tilt:conn_ant', '用鑷子垂直撬起 WiFi 卡兩粒天線扣（黑色主、灰色副）'),
    ST.c('conn_tp', 'spud', 'tilt:conn_tp', '揭起觸控板排線個扣，平拉出排線（觸控板裝喺 C 殼，排線插喺主板）')
  ], C ? [
    ST.q('換 C 殼，點解要成個屏一齊拆走？', ['轉軸鎖喺 C 殼度', '屏線阻住咗拆鍵盤位', '費事刮花咗個屏幕面'], '兩邊轉軸支架用螺絲鎖喺 C 殼入面嘅螺絲柱（少數機款鎖喺機底）。唔拆走成個顯示屏組件，C 殼拎唔出嚟。轉軸同屏係一組，換殼之後鎖返落新殼；淨 C 殼通常唔連轉軸。'),
    ST.q('鬆轉軸螺絲之前，個屏點擺？', ['攤平擱喺枱面', '由佢吊出枱邊', '用手撳住屏面'], '部機攤開 180 度、屏面向下擱喺防靜電墊，鬆晒螺絲都唔會跌。吊出枱邊，鬆最後一粒個屏會跌落地扯斷屏線；撳住屏面會壓爆面板。攤唔到 180 度嘅機，就開 90 度企喺枱邊，一隻手托住先鬆。'),
    ST.un(ids('hn', 6), m.it, '扭鬆兩邊轉軸支架螺絲（每邊三粒）'),
    ST.c('lid', 'hand', 'tray:lid,hide:conn_edp,hide:conn_ant', '雙手托住兩邊轉軸，成個顯示屏組件（連轉軸、屏線、天線）向後拉離機身，擱喺防靜電墊')
  ] : [], [
    ST.c('conn_spk1', 'twz', 'tilt:conn_spk1', '用鑷子夾住左喇叭插頭，平平拔出（唔好扯條線）'),
    ST.c('spk1', 'hand', 'tray:spk1,hide:conn_spk1', '左喇叭由膠柱度提起，條線由坑位拉出，連線取出'),
    ST.c('conn_spk2', 'twz', 'tilt:conn_spk2', '拔右喇叭插頭'),
    ST.c('spk2', 'hand', 'tray:spk2,hide:conn_spk2', '右喇叭連線取出'),
    ST.un(['ss1'], 'ph', '扭鬆 SSD 尾嗰粒螺絲'),
    ST.c('lssd', 'hand', 'tray:lssd', 'SSD 會彈起，斜斜拔出'),
    ST.c('lram', 'hand', 'tray:lram', '撥開兩邊扣，拔出記憶體')
  ]);
  m.fans.forEach((f, i) => st.push(ST.c('conn_fan' + (i + 1), 'twz', 'tilt:conn_fan' + (i + 1), '拔' + (nf > 1 ? '第 ' + (i + 1) + ' 把' : '') + '風扇線'), ST.un(ids('f' + (i + 1), 3), m.it, '扭鬆' + (nf > 1 ? '第 ' + (i + 1) + ' 把' : '') + '風扇三粒螺絲'), ST.c('fan' + (i + 1), 'hand', 'tray:fan' + (i + 1), '取出風扇'),
    /* v1.8.5 拆得風扇出嚟就順手清灰（用戶要求：每次拆風扇都清） */
    ST.bar('fan' + (i + 1), 'brush', '風扇拆咗出嚟，順手用毛刷同氣吹清埋扇葉嘅灰', { fx: 'dust', green: [0.72, 1.01], speed: 0.3, under: '仲有灰，繼續清' })));
  st.push(
    ST.un(hsI.slice().reverse(), m.it, '由 ' + hsI.length + ' 號倒數到 1 號，鬆散熱器螺絲', { order: 1 }),
    ST.c('heatsink', 'hand', 'tray:heatsink', '平平提起散熱器，放去左邊'),
    ST.c('conn_kb', 'spud', 'tilt:conn_kb', '揭起鍵盤排線個扣，平拉出排線'),
    ST.un(mb, 'ph', '扭鬆主板三粒固定螺絲'),
    ST.c('guts', 'hand', 'hide:conn_batt,hide:sock_conn_batt,hide:sock_conn_edp,hide:sock_conn_ant,hide:conn_tp' + (C ? '' : ',hide:conn_edp,hide:conn_ant') + fanHide + ',to:guts:' + gx + ':0:0', '由接口嗰邊斜斜提起主板，擱喺右邊防靜電墊'),
    ...(m.kbfix === 'rivet' ? [
      ST.q('呢款鍵盤冇螺絲，係用熱熔膠柱釘死喺 C 殼。點拆？', ['逐粒剷平膠柱頭', '用力成塊扯出嚟', '用熱風吹熔成塊殼'], '膠柱係 C 殼嘅一部分，柱頭熨成蘑菇頭壓住鍵盤底板。要用刀片或者斜口鉗逐粒剷平柱頭，鍵盤先甩得出。硬扯會扯爛 C 殼，熱風會吹到成塊殼變形。'),
      Object.assign(ST.pry(RVI, '用刀片逐組剷平熱熔膠柱頭（撳六個黃色點）'), { tool: 'blade', why: '柱頭剷平就得，唔好剷到柱身：留得越長，等陣熨返嗰陣越多膠可以用。' })
    ] : [ST.un(kp, 'ph', '扭鬆鍵盤底板六粒細螺絲')]),
    K ? ST.c('kbd', 'hand', 'swap:kbd:oldkbd:newkbd', '取走壞咗嘅舊鍵盤，放去紅色舊零件盤') : ST.c('kbd', 'hand', 'to:kbd:0:0.5:' + pz, '取出鍵盤，擱喺前面枱面，等陣裝去新 C 殼'));
  if (K) st.push(ST.q('訂新鍵盤要對返啲咩？', ['型號排列同排線位', '淨係要大細差唔多', '鍵帽顏色一樣就得'], '同一款機有唔同語言排列、有冇背光；排線位唔同就插唔到。部分機款嘅鍵盤可以通用，要查料號。'));
  if (C) st.push(
    ST.c('cshell', 'hand', 'hide:conn_kb,hide:sock_conn_kb,swap:cshell:oldcshell:newcshell:!cshellcrack', '取走裂咗嘅舊 C 殼，放去紅色舊零件盤'),
    ST.q('新 C 殼裝之前，要由舊殼搬咩過去？', ['觸控板同喇叭網', '成塊顯示屏面板', '底殼嗰幾粒螺絲'], '淨 C 殼通常唔連觸控板、指紋掣同喇叭網。買「C 殼連鍵盤」會貴啲，但慳返拆鍵盤嘅工。'),
    ST.c('cshell', 'hand', 'home:cshell,show:conn_kb,show:sock_conn_kb', '撳綠色新零件盤嗰塊新 C 殼，擺返正中'));
  st.push(
    ST.c('kbd', 'hand', 'home:kbd', K ? '撳綠色新零件盤嗰塊新鍵盤，放入 C 殼，對準定位柱' : '將鍵盤放入新 C 殼，對準定位柱'),
    ...(m.kbfix === 'rivet' ? [
      ST.q('膠柱頭剷走咗，新鍵盤點固定？', ['烙鐵熨熔柱身壓實', '唔使固定照裝返', '用萬能膠黐死成塊'], '用烙鐵（平頭、二百幾度）將剩低嘅膠柱逐粒熨熔，壓成新嘅蘑菇頭。柱太短就補熱熔膠或者落細螺絲。固定唔夠，鍵盤中間會浮起、打字彈手。好多師傅會建議直接換「C 殼連鍵盤」，貴啲但穩陣。'),
      Object.assign(ST.pry(RVI, '用烙鐵逐組熨熔膠柱，壓成蘑菇頭扣住鍵盤（撳六個黃色點）'), { tool: 'iron', why: '逐粒熨、逐粒壓實，由中間向兩邊做，鍵盤先會平。烙鐵唔好掂到鍵盤底板嘅薄膜排線。' })
    ] : [ST.dr(kp, 'ph', '鎖返鍵盤底板六粒螺絲')]),
    ST.c('guts', 'hand', 'home:guts,show:conn_batt,show:sock_conn_batt,show:sock_conn_edp,show:sock_conn_ant,show:conn_tp' + (C ? '' : ',show:conn_edp,show:conn_ant') + fanShow, '將主板放返入去，對準螺絲柱同接口位'),
    ST.dr(mb, 'ph', '鎖返主板三粒螺絲'),
    ST.c('conn_kb', 'hand', 'flat:conn_kb', '鍵盤排線插到底，扣實個扣'));
  if (C) st.push(
    ST.c('lid', 'hand', 'home:lid,show:conn_edp,show:conn_ant', '將顯示屏組件推返埋嚟，兩邊轉軸支架對準新 C 殼嘅螺絲柱'),
    ST.dr(ids('hn', 6), m.it, '鎖返兩邊轉軸支架螺絲（每邊三粒），先對角輕輕帶住，再逐粒收緊'));
  st.push(
    ST.c('conn_ant', 'hand', 'flat:conn_ant', '天線沿走線槽壓返入去，黑色撳返主（MAIN）、灰色撳返副（AUX），聽到「得」一聲'),
    ST.c('conn_edp', 'hand', 'flat:conn_edp', '屏線插到底，扣返鎖扣'),
    ST.c('conn_tp', 'hand', 'flat:conn_tp', '觸控板排線插到底，扣實'),
    ST.q('散熱器拆過，裝返之前要做咩？', ['抹走舊膏換新散熱膏', '照舊嗰層膏裝返上去', '加多一層膏喺上面'], '舊膏一撕開就有氣泡同乾裂，照裝會過熱。要抹乾淨晶片同銅板，落新膏。（呢度用判斷題交代，完整做法喺「清灰換散熱膏」程序。）'),
    ST.c('heatsink', 'hand', 'home:heatsink', '換好散熱膏，對準螺絲孔放返散熱器'),
    ST.dr(hsI, m.it, '對角次序收緊散熱器螺絲：1 號到 ' + hsI.length + ' 號', { order: 1 }));
  m.fans.forEach((f, i) => st.push(ST.c('fan' + (i + 1), 'hand', 'home:fan' + (i + 1), '放返' + (nf > 1 ? '第 ' + (i + 1) + ' 把' : '') + '風扇'), ST.dr(ids('f' + (i + 1), 3), m.it, '鎖返風扇三粒螺絲'), ST.c('conn_fan' + (i + 1), 'hand', 'flat:conn_fan' + (i + 1), '插返風扇線')));
  st.push(
    ST.c('lram', 'hand', 'home:lram', '記憶體斜插入槽，撳平到兩邊扣實'),
    ST.c('lssd', 'hand', 'home:lssd', 'SSD 斜插入槽，撳平'),
    ST.dr(['ss1'], 'ph', '鎖返 SSD 螺絲'),
    ST.c('spk1', 'hand', 'home:spk1,show:conn_spk1', '左喇叭放返膠柱，條線沿坑位行返（唔好俾底殼夾住）'),
    ST.c('conn_spk1', 'hand', 'flat:conn_spk1', '左喇叭插頭插返主板'),
    ST.c('spk2', 'hand', 'home:spk2,show:conn_spk2', '右喇叭放返膠柱，條線行返坑位'),
    ST.c('conn_spk2', 'hand', 'flat:conn_spk2', '右喇叭插頭插返主板'),
    ST.c('lbatt', 'hand', 'home:lbatt', '放返電池'),
    ST.dr(lb, 'ph', '鎖返電池兩粒螺絲'),
    ST.c('conn_batt', 'hand', 'flat:conn_batt', '最後先插返電池' + bn),
    ST.q('合底殼之前要做咩？', ['開機逐粒鍵試一次', '直接鎖晒底殼螺絲', '用力撳實底殼四角'], '拆過咁多嘢，最易係排線未插實。未合殼之前試屏幕、鍵盤、觸控板、喇叭、風扇同 WiFi，唔啱即刻改。'),
    ST.c('cover', 'hand', 'home:cover', Dd ? '撳綠色新零件盤嗰塊新 D 殼，對位合上，撳實卡扣' : '合上底殼，撳實卡扣'),
    ST.dr(cs, m.ct, '鎖返底殼螺絲，長螺絲返雙環孔', { longPen: '長螺絲扭入短孔，頂到主板，底殼凸咗' }));
  return { tools: ['hand', m.ct].concat(m.ct !== 'ph' ? ['ph'] : [], m.it !== m.ct && m.it !== 'ph' ? [m.it] : [], ['pick', 'spud', 'twz']),
    traps: [{ id: 'conn_batt', tools: METAL, if: b => b.st.conn_batt === 'home', msg: '用金屬工具撬電池' + bn + '，短路打火', pen: 25 },
      { id: 'lbatt', tools: METAL.concat(['pick']), if: b => b.st.lbatt === 'home' && b.st.cover !== 'home', msg: '用硬物撬電池，刺穿咗，冒煙起火', fatal: 1 },
      { id: 'guts', if: b => b.st.cover !== 'home' && b.st.conn_batt === 'home', msg: '未拔電池就郁主板上面嘅嘢，短路燒咗保險絲', pen: 15 }, { id: 'lid', if: b => b.st.conn_edp === 'home', msg: '屏線未拔就拉走個屏，扯斷屏線插座', pen: 20 }, { id: 'guts', if: b => b.st.conn_edp === 'home', msg: '屏線未拔就提起主板，扯爛屏線插座', pen: 20 }, { id: 'guts', if: b => b.st.conn_tp === 'home', msg: '觸控板排線未拔就提起主板，扯爛排線', pen: 15 }, { id: 'spk1', if: b => b.st.conn_spk1 === 'home', msg: '喇叭線未拔就拎走喇叭，扯甩插頭', pen: 8 }, { id: 'spk2', if: b => b.st.conn_spk2 === 'home', msg: '喇叭線未拔就拎走喇叭，扯甩插頭', pen: 8 }], steps: st };
}

const PROCS = {
  battery: { name: '手機換電池', std: 25, value: 4500, models: ['ip14', 'ipse', 'and1'], make: m => m.kind === 'android' ? androidBattery(m) : phoneBattery(m) },
  screen: { name: '手機換 mon', std: 30, value: 4500, models: ['ip14', 'ipse'], flags: { crack: 1 }, make: m => phoneScreen(m) },
  water: { name: '手機進水清洗', std: 35, value: 4500, models: ['ip14', 'ipse'], flags: { water: 1 }, make: m => phoneWater(m) },
  pcam: { name: '手機換後鏡頭', std: 25, value: 4500, models: ['ip14', 'ipse'], flags: { cam: 1 }, make: m => phoneCam(m) },
  pear: { name: '手機換聽筒', std: 25, value: 4500, models: ['and1'], flags: { ear: 1 }, make: m => androidEar(m) },
  backglass: { name: '手機換後蓋（玻璃碎）', std: 20, value: 4500, models: ['and1'], flags: { back: 1 }, make: m => androidBack(m) },
  tscreen: { name: '平板換 mon', std: 40, value: 4000, models: ['tab10'], flags: { crack: 1 }, make: m => tabletScreen(m) },
  clean: { name: '手提電腦清灰換散熱膏', std: 40, value: 6000, models: ['tp14', 'gm15', 'ub13'], make: m => laptopClean(m) },
  lapkb: { name: '手提電腦鍵盤失效', std: 25, value: 6000, models: ['tp14', 'ub13'], make: m => laptopKb(m) },
  lapshell: { name: '手提電腦換 D 殼', std: 20, value: 6000, models: ['tp14', 'gm15', 'ub13'], flags: { shell: 1 }, make: m => laptopShell(m) },
  lapscreen: { name: '手提電腦換顯示屏', std: 30, value: 6000, models: ['lcd14', 'lcd13'], jobs: ['lapscreen'], make: (m, j) => lapLid(m, j) },
  shA: { name: '手提電腦換 A 殼', std: 40, value: 6000, models: ['lcd14', 'lcd13'], jobs: ['shA'], make: (m, j) => lapLid(m, j) },
  shB: { name: '手提電腦換 B 殼', std: 12, value: 6000, models: ['lcd14', 'lcd13'], jobs: ['shB'], make: (m, j) => lapLid(m, j) },
  laplid: { name: '手提電腦換屏同 A、B 殼', std: 60, value: 6000, models: ['lcd14', 'lcd13'], jobs: ['lapscreen', 'shA', 'shB'], make: (m, j) => lapLid(m, j) },
  bdiag: { name: '板級診斷（唔著機）', std: 45, value: 6000, models: ['mb1', 'mb2', 'mb3', 'pb1'], make: (m, j) => boardDiag(m, pickFault(m.id, j)) },
  hotair: { name: '熱風槍換零件', std: 35, value: 6000, models: ['mb1', 'mb2', 'mb3', 'pb1'], make: (m, j) => hotAir(m, pickFault(m.id, j, F => F.fix === 'hotair')) },
  bga: { name: 'BGA 返修台換晶片', std: 100, value: 9000, models: ['mb1', 'mb2'], make: (m, j) => bgaSwap(m, pickFault(m.id, j, F => F.fix === 'bga')) },
  jumper: { name: '手機板飛線', std: 40, value: 4500, models: ['pb1'], make: (m, j) => jumperFix(m, pickFault(m.id, j, F => F.fix === 'jumper')) },
  drbad: { name: '硬碟壞軌救援（先複製再救）', std: 60, value: 3000, models: ['hdd1'], make: m => dataRec(m, 'bad') },
  drdel: { name: '硬碟誤刪／格式化救援', std: 40, value: 3000, models: ['hdd1'], make: m => dataRec(m, 'del') },
  drhead: { name: '硬碟磁頭壞：判斷同轉介', std: 10, value: 3000, models: ['hdd1'], make: m => dataRec(m, 'click') },
  drssd: { name: '固態硬碟資料救援', std: 35, value: 3000, models: ['hdd1'], make: m => dataRec(m, 'ssd') },
  drusb: { name: 'USB 手指資料救援', std: 30, value: 3000, models: ['hdd1'], make: m => dataRec(m, 'usb') },
  drsd: { name: 'SD 卡資料救援', std: 30, value: 3000, models: ['hdd1'], make: m => dataRec(m, 'sd') },
  drtf: { name: 'TF 卡資料救援', std: 30, value: 3000, models: ['hdd1'], make: m => dataRec(m, 'tf') },
  shC: { name: '手提電腦換 C 殼', std: 70, value: 6000, models: ['tp14', 'gm15', 'ub13'], jobs: ['shC'], flags: { cs: 1 }, make: (m, j) => lapC(m, j) },
  lapkbx: { name: '手提電腦換鍵盤', std: 55, value: 6000, models: ['tp14', 'ub13'], jobs: ['lapkbx'], flags: { cs: 1 }, make: (m, j) => lapC(m, j) },
  lapc: { name: '手提電腦換 C 殼、鍵盤、D 殼', std: 90, value: 6000, models: ['gm15'], jobs: ['shC', 'lapkbx', 'lapshell'], flags: { cs: 1 }, make: (m, j) => lapC(m, j) },
  build: { name: '砌桌面電腦', std: 60, value: 8000, models: ['atx', 'itx'], make: m => pcBuild(m) }
};
const CHK = { phone: ['觸控', '顯示', '前後鏡頭', '喇叭同聽筒', '叉電', '訊號同 WiFi'], tablet: ['觸控', '顯示', '鏡頭', '喇叭', '叉電', 'WiFi'], laptop: ['開機入系統', '鍵盤同觸控板', '顯示', '喇叭同耳機口', '叉電同電池', 'WiFi 同 USB 口'], pc: ['開機入系統', '顯示輸出', 'USB 同前面板', '風扇同溫度', '記憶體同硬碟'], board: ['開機入系統', '叉電同電流', '溫度', '連續開機十分鐘'], data: ['抽樣開檔案', '檔案數量對數', '舊碟交還客人', '同客講解結果'] };
function makeProc(pid, mid, jobs) { const d = PROCS[pid], m = MODELS[mid]; jobs = jobs || d.jobs; const p = d.make(m, jobs); if (jobs && !p.reads) { p.jobs = jobs; if (pid === 'laplid' || pid === 'lapc') { p.lname = jobs.map(k => JOBN[k]).join('＋'); p.lstd = jobs.reduce((a, k) => a + ({ lapscreen: 30, shA: 30, shB: 8, shC: 55, lapkbx: 40, lapshell: 5 })[k], pid === 'lapc' ? 15 : 5); } } /* 交機前逐項測試：每個程序最後都要過（純診斷除外） */
  if (pid !== 'bdiag' && pid !== 'drhead') p.steps.push({ k: 'check', items: p.chk || CHK[procCat(pid)], txt: '交機前逐項測試：撳右邊每一項試一次，試晒先交機' });
  p.steps.forEach(x => { (x.tools || [x.tool]).forEach(t => { if (t && p.tools.indexOf(t) < 0) p.tools.push(t); }); }); return Object.assign(p, { crack: 0 }, d.flags || {}, { pid: pid, mid: mid, m: m, name: p.lname ? '手提電腦' + p.lname : d.name, mname: m.name, std: (p.lstd || d.std) + (mid === 'gm15' ? 15 : 0), value: d.value }); }
/* 工單部機用邊個機型；null 即係呢款機未有落手做 */
function modelFor(pid, dev) {
  const d = dev || '', P = PROCS[pid]; if (!P) return null;
  const dawn = /曉光/.test(d), ph = /曉光 (Mini|8)/.test(d) ? 'ipse' : dawn ? 'ip14' : 'and1', lp = /Book/.test(d) ? 'ub13' : /烈焰|打機/.test(d) ? 'gm15' : 'tp14', rv = lp === 'tp14' && kbType(d) === 'rivet', lcd = lp === 'ub13' ? 'lcd13' : 'lcd14';
  const m = ({ battery: ph, screen: ph, water: ph, pcam: dawn ? ph : '', pear: dawn ? '' : 'and1', backglass: dawn ? '' : 'and1', tscreen: 'tab10', tbatt: 'tab10', tport: 'tab10', pcgpu: /寫字樓/.test(d) ? 'itx' : 'atx', pcpsu: /寫字樓/.test(d) ? 'itx' : 'atx', clean: lp, lapkb: lp, bdiag: 'mb1', hotair: 'mb1', bga: 'mb1', jumper: 'pb1', datarec: 'hdd1', lapshell: lp, lapscreen: lcd, shA: lcd, shB: lcd, laplid: lcd, build: /寫字樓/.test(d) ? 'itx' : 'atx' })[pid];
  if (pid === 'shC' || pid === 'lapkbx' || pid === 'lapc') return rv ? 'tp14r' : lp;
  if (pid === 'lapkbt') return 'lcd14';
  if (pid === 'rcphone') return ph; if (pid === 'rctab') return 'tab10'; if (pid === 'rclap') return lp; if (pid === 'rcpc') return /細|ITX/.test(d) ? 'itx' : 'atx';   /* v1.5 新生意 */
  if (LPN[pid]) return P.models.indexOf(lp) >= 0 ? lp : P.models[0];
  if (DRSC[pid]) return 'hdd1';
  return P.models.indexOf(m) >= 0 ? m : (pid === 'lapkb' || pid === 'lapshell') ? P.models[0] : null;
}
