/* 手提電腦：十一項零件維修（lapPart）、C 面拆鍵盤（laptopKbTop）、熱熔柱機型 tp14r。喺 p_bench_procs.js 之後載入 */
/* ===== v0.7 手提電腦零件維修：開底殼、斷電池、換指定零件、合蓋。十一個項目共用 lapPart ===== */
function lapPart(m, key) {
  const cs = ids('c', m.cs.length), bn = m.batt === 'flex' ? '排線' : '插頭', lb = ['lb1', 'lb2'], W = m.W;
  const sw = (id, txt, tool) => ST.c(id, tool || 'hand', 'swap:' + id + ':old' + id + ':new' + id, txt), hm = (id, txt, tool) => ST.c(id, tool || 'hand', 'home:' + id, txt), GT = '撳綠色新零件盤嗰';
  let Q, mid, chk;
  if (key === 'lbatt') { Q = ST.q('電池鼓脹頂起咗觸控板，點處理？', ['即刻停用換電池', '用力撳返平佢', '插住火牛繼續用'], '鼓脹即係電池入面產氣，再充再壓都有機會起火。即刻停用、換新；舊電池唔好屈、唔好刺。');
    mid = [ST.un(lb, 'ph', '扭鬆電池兩粒固定螺絲'), sw('lbatt', '平平取出舊電池，放去紅色舊零件盤'), ST.q('換落嚟嘅舊電池點處理？', ['交回收點處理', '掉落普通垃圾桶', '留返自己做後備'], '鋰電池唔可以當普通垃圾，壓到會起火。交去回收點；鼓脹嘅要用防火袋或者沙隔開擺。'), hm('lbatt', GT + '粒新電池，對準定位柱放返入去'), ST.dr(lb, 'ph', '鎖返電池兩粒螺絲')]; chk = '睇充電同電量讀數，開機用返十分鐘，確認唔會突然熄。'; }
  else if (key === 'ltpad') { Q = ST.q('觸控板撳唔落、游標亂跳，先查咩？', ['電池有冇鼓脹頂住', '即刻換成塊主板', '重裝成個作業系統'], '觸控板就喺電池上面。電池一鼓脹，最先頂起嘅就係觸控板。先睇電池，再懷疑觸控板本身同排線。');
    mid = [ST.un(lb, 'ph', '觸控板喺電池下面：先扭鬆電池兩粒螺絲'), ST.c('lbatt', 'hand', 'tray:lbatt', '取出電池，放去前面枱面'), ST.c('conn_tp', 'spud', 'tilt:conn_tp', '揭起觸控板排線個扣，平拉出排線'), ST.un(ids('tp', 4), 'ph', '扭鬆觸控板四粒細螺絲'), sw('tpad', '取出舊觸控板，放去紅色舊零件盤'), hm('tpad', GT + '塊新觸控板，放返入去，四邊罅要平均'), ST.dr(ids('tp', 4), 'ph', '鎖返四粒螺絲（收到啱啱實，太緊會撳唔落）'), ST.c('conn_tp', 'hand', 'flat:conn_tp', '排線插到底，扣實'), ST.c('lbatt', 'hand', 'home:lbatt', '放返電池'), ST.dr(lb, 'ph', '鎖返電池兩粒螺絲')]; chk = '試單擊、雙擊、兩指捲動同撳實四個角，全部要有反應。'; }
  else if (key === 'lspk') { Q = ST.q('喇叭有沙沙聲，插耳機就正常，邊度壞？', ['喇叭單元本身', '主板音效晶片', '系統音效驅動'], '耳機正常，即係音效晶片同驅動都出到聲，問題喺喇叭單元（破膜、入塵）或者喇叭線。');
    mid = [ST.c('conn_spk1', 'twz', 'tilt:conn_spk1', '用鑷子夾住左喇叭插頭，平平拔出（唔好扯條線）'), ST.c('spk1', 'hand', 'swap:spk1:oldspk1:newspk1,hide:conn_spk1', '由膠柱度取出左喇叭（連線），放去紅色舊零件盤'), ST.c('conn_spk2', 'twz', 'tilt:conn_spk2', '拔右喇叭插頭'), ST.c('spk2', 'hand', 'swap:spk2:oldspk2:newspk2,hide:conn_spk2', '取出右喇叭（連線），放去紅色舊零件盤'), ST.c('spk1', 'hand', 'home:spk1,show:conn_spk1', GT + '個新左喇叭，套返膠柱，條線沿坑位行'), ST.c('conn_spk1', 'hand', 'flat:conn_spk1', '左喇叭插頭插返主板'), ST.c('spk2', 'hand', 'home:spk2,show:conn_spk2', GT + '個新右喇叭，條線行返坑位（唔好俾底殼夾住）'), ST.c('conn_spk2', 'hand', 'flat:conn_spk2', '右喇叭插頭插返主板')]; chk = '播左右聲道測試同高低頻，大聲都唔可以破音。'; }
  else if (key === 'lusba' || key === 'ljack') { Q = key === 'lusba' ? ST.q('USB-A 口鬆咗、時通時唔通，呢部機點修？', ['換成塊接口細板', '用膠水黐實個口', '改用無線嘅滑鼠'], '呢款機嘅 USB-A 同耳機口喺一塊獨立細板，用排線駁主板，成塊換最快最穩。如果個口係焊死喺主板，就要板級焊接，價錢唔同。') : ST.q('耳機口得一邊有聲，先試咩？', ['換另一副耳機試', '即刻換成塊主板', '重裝成個作業系統'], '先排除耳機本身。換咗耳機都係咁，先係插座入面嘅彈片鬆或者氧化。呢款機耳機口同 USB-A 喺同一塊細板，成塊換。');
    mid = [ST.c('conn_io', 'spud', 'tilt:conn_io', '揭起接口細板條排線個扣，平拉出排線'), ST.un(['io1'], 'ph', '扭鬆接口細板粒螺絲'), sw('iob', '取出舊接口細板，放去紅色舊零件盤'), hm('iob', GT + '塊新接口細板，個口對準機邊開孔'), ST.dr(['io1'], 'ph', '鎖返螺絲'), ST.c('conn_io', 'hand', 'flat:conn_io', '排線插到底，扣實')]; chk = key === 'lusba' ? '插 USB 手指同滑鼠，搖下條線都唔可以斷。' : '插耳機聽左右聲道，再試咪高峰。'; }
  else if (key === 'lwifi') { Q = ST.q('WiFi 成日斷線、搜唔到網絡，先排除咩？', ['驅動同路由器', '即刻換主板先', '屏入面條天線'], '先由唔使拆機嘅查起：驅動、飛行模式、路由器。都正常先開機睇網卡同兩條天線扣有冇鬆。');
    mid = [ST.c('wifi', 'twz', 'flag:ant1', '用鑷子垂直撬起網卡上面兩條天線扣（好細，唔好扯條線）'), ST.un(['ws1'], 'ph', '扭鬆網卡粒螺絲，張卡會彈起'), sw('wifi', '斜斜拔出舊網卡，放去紅色舊零件盤'), hm('wifi', GT + '張新網卡，斜插入槽再撳平'), ST.dr(['ws1'], 'ph', '鎖返螺絲'), ST.c('wifi', 'twz', 'flag:ant2', '撳返兩條天線扣：睇返卡上面嘅主、副標記，聽到「啪」先算入位'), ST.q('換完之後訊號差咗好多，最可能？', ['天線扣未撳入位', '新卡一定係壞貨', '路由器突然壞咗'], '天線扣好細，睇落入咗其實未扣實，或者兩條調轉咗。訊號差先查呢度。')]; chk = '連 2.4G 同 5G 各試一次，行遠幾步睇訊號，再試藍牙。'; }
  else if (key === 'lhinge') { Q = ST.q('開合個屏有咔咔聲，A 殼角位爆開，原因？', ['轉軸過緊扯爆柱位', '塊屏太重壓爆咗殼', '部機用得太耐老化'], '轉軸入面嘅阻尼乾咗、變緊，每次開合都扯住殼入面嘅螺絲柱，扯到爆。淨係黐返個殼冇用，要換轉軸。');
    mid = [ST.un(ids('hz', 3), 'ph', '扭鬆右邊轉軸喺機身嗰邊三粒螺絲'), sw('hinge', '取出舊轉軸，放去紅色舊零件盤'), hm('hinge', GT + '個新轉軸，對準螺絲柱放落去'), ST.dr(ids('hz', 3), 'ph', '鎖返三粒螺絲'), ST.q('裝新轉軸之後仲要做咩？', ['修補爆咗嘅柱位', '加大力收緊螺絲', '噴潤滑油落屏線'], '爆咗嘅螺絲柱要用 AB 膠或者補柱銅母修返，否則新轉軸一樣鎖唔實。真機屏嗰邊仲有幾粒螺絲，要拆屏框先掂到；呢度只做機身嗰邊。')]; chk = '開合十幾次，睇有冇聲、屏會唔會自己跌落嚟、A 殼角位有冇再郁。'; }
  else if (key === 'lssd') { Q = ST.q('換 SSD 之前，第一件事？', ['備份或者對拷資料', '直接拔走舊嗰隻', '格式化隻新 SSD'], '舊碟一拔，系統同資料都喺入面。要先對拷去新碟，或者同客講明要重裝、資料自己備份。');
    mid = [ST.un(['ss1'], 'ph', '扭鬆 SSD 尾嗰粒螺絲，SSD 會彈起'), sw('lssd', '斜斜拔出舊 SSD，放去紅色舊零件盤（入面有客人資料，要交返）'), ST.q('買新 SSD 要對返咩？', ['長度同接口協定', '牌子同舊嗰隻一樣', '容量一定要一樣'], 'M.2 有 2230、2242、2280 幾種長度，又分 NVMe 同 SATA 兩種協定，插得入唔等於認到。'), hm('lssd', GT + '隻新 SSD，斜插入槽再撳平'), ST.dr(['ss1'], 'ph', '鎖返 SSD 螺絲')]; chk = '入 BIOS 睇認唔認到、容量啱唔啱，開到系統再睇健康度。'; }
  else if (key === 'lram') { Q = ST.q('想加記憶體，買之前要查咩？', ['代數同支援上限', '外殼顏色襯唔襯', '邊隻牌子最出名'], 'DDR4 同 DDR5 缺口位唔同，插唔入；每款機有最大支援容量。有啲薄機係焊死喺主板，根本加唔到。');
    mid = [sw('lram', '撥開兩邊金屬扣，記憶體彈起，拔出放去紅色舊零件盤'), hm('lram', GT + '條新記憶體，缺口對準，斜插到底再撳平到兩邊扣實'), ST.q('裝完開機黑屏、響咇咇聲？', ['拔出嚟重新插實', '即刻換過塊主板', '重裝成個作業系統'], '十之八九係未插到底。拔出嚟，抹下金手指，再插到睇唔見金色位先撳平。')]; chk = '入系統睇容量啱唔啱，再跑記憶體測試。'; }
  else if (key === 'lpwr') { Q = ST.q('撳開機掣冇反應，但插火牛有充電燈，先查咩？', ['開機鍵細板同排線', '即刻換成塊主板', '重裝成個作業系統'], '有充電燈即係主板有待機電。大部分手提嘅開機掣喺 C 殼鍵盤上面（右上角），底下係一塊細板加一條細排線，鎖喺 C 殼底近轉軸嗰邊；排線鬆或者掣本身壞最常見，平又易換。有啲機嘅開機掣係鍵盤其中一粒鍵，壞咗要換鍵盤。');
    mid = [ST.c('conn_pwr', 'spud', 'tilt:conn_pwr', '開機鍵細板喺 C 殼底近轉軸嗰邊（反轉咗喺機背後面）：揭起細排線個扣，拉出排線'), ST.un(['pw1'], 'ph', '扭鬆細板粒螺絲'), ST.c('pwr', 'hand', 'swap:pwr:oldpwr:newpwr,hide:conn_pwr', '取出舊開機鍵細板（連排線），放去紅色舊零件盤'), ST.c('pwr', 'hand', 'home:pwr,show:conn_pwr', GT + '塊新開機鍵細板，個掣頭向住 C 殼，對準 C 殼開機掣個位'), ST.dr(['pw1'], 'ph', '鎖返螺絲'), ST.c('conn_pwr', 'hand', 'flat:conn_pwr', '排線插到底，扣實')]; chk = '由 C 殼面撳開機掣：要有「得」一聲手感、唔可以卡住；開機、熄機、長撳強制熄機各試一次。'; }
  else { Q = ST.q('USB-C 充電口鬆咗、要撳住先叉到，呢款機點修？', ['熱風槍換過個口', '換成塊接口細板', '用膠水黐實個口'], '呢款機嘅 USB-C 口係焊死喺主板，要用熱風槍同烙鐵換，屬於板級焊接，收費同風險都高過換細板。');
    mid = [ST.bar('usbc', 'flux', '喺 USB-C 口嘅焊腳同定位腳落助焊劑', { fx: 'none', green: [0.3, 0.62], speed: 0.5, under: '太少，錫熔得唔勻', over: { msg: '落太多，流到成板都係，要清洗', pen: 3 } }),
      ST.heat('usbc', 'hotair', '右邊較好熱風槍（建議 380°C、中風量），撳住滑鼠喺 USB-C 口上面打圈吹，吹到錫熔'), ST.c('usbc', 'twz', 'swap:usbc:oldusbc:newusbc', '錫熔咗：用鑷子垂直夾走舊口，放去紅色舊零件盤'),
      Object.assign(ST.slide('wick', ['iron'], '用烙鐵壓住吸錫線，撳住滑鼠沿焊盤拖一圈，拖平舊錫、通返定位孔'), { area: { cx: -W / 2 + 1.55, cz: -1.6, w: 2.4, d: 2.8, y: 0.95, reach: 0.95, dot: 0.14 }, n: 12 }),
      ST.c('usbc', 'twz', 'home:usbc', GT + '個新 USB-C 口，定位腳對準孔，平放落焊盤'), ST.heat('usbc', 'hotair', '同樣設定打圈吹，吹到錫熔、個口自己「索」落去'), ST.bar('usbc', 'alc', '用酒精棉清走助焊劑殘留', { fx: 'none', green: [0.72, 1.01], speed: 0.45, under: '仲有殘留，繼續抹' })]; chk = '正反兩面都插一次，睇充電瓦數同傳輸，搖下條線都唔可以斷。'; }
  const steps = [Q].concat(lapOpenSteps(m), [ST.c('cover', 'hand', 'tray:cover', '揭起底殼，放埋一邊'), ST.c('conn_batt', 'spud', 'tilt:conn_batt', '第一件事：拔電池' + bn)], mid,
    [ST.c('conn_batt', 'hand', 'flat:conn_batt', '插返電池' + bn), ST.c('cover', 'hand', 'home:cover', '合上底殼，撳實卡扣'), ST.dr(cs, m.ct, '鎖返底殼螺絲，長螺絲返雙環孔', { longPen: '長螺絲扭入短孔，頂到主板，底殼凸咗' }),
      ST.q('合蓋之後點樣確認整好？', ['逐項功能試一次', '開到機就可以交', '睇下有冇著燈先'], chk)]);
  return { tools: lapTools(m), traps: [{ id: 'conn_batt', tools: METAL, if: b => b.st.conn_batt === 'home', msg: '用金屬工具撬電池' + bn + '，短路打火', pen: 25 }], steps: steps };
}
/* C 面拆鍵盤：撬開頂邊彈扣，反轉，拔排線 */
function laptopKbTop(m) {
  const fz = (m.D * 0.82).toFixed(2), on = 'flip:kbtop:0:1.25:' + fz + ',show:conn_kbt,show:sock_conn_kbt', off = 'hide:conn_kbt,hide:sock_conn_kbt';
  return { tools: ['hand', 'pick', 'spud', 'twz'], traps: [{ id: 'conn_kbt', tools: METAL, if: b => b.st.conn_kbt === 'home', msg: '用金屬工具撬鍵盤排線，刮花咗金手指', pen: 20 }],
    steps: [
      ST.q('呢款機嘅鍵盤點拆？', ['鍵盤面撬開卡扣', '成部機底拆晒先', '用熱風吹熔膠柱'], '呢款係「上拆式」鍵盤：頂邊有幾個彈扣，由鍵盤面撬開就揭得起，唔使拆主板。有啲款機底仲有一兩粒印住鍵盤標記嘅螺絲，要先鬆。'),
      ST.q('落手之前要做咩？', ['熄機拔電兼放電', '較光鍵盤背光燈', '閂咗個無線網絡'], '鍵盤排線帶電拔，有機會燒鍵盤晶片。熄機、拔火牛，再撳住開機掣幾秒放電。'),
      Object.assign(ST.pry(['k1', 'k2', 'k3', 'k4'], '用撬片由鍵盤頂邊，逐個撥開四個彈扣'), { why: '彈扣係細細粒嘅膠舌。撬片插入鍵盤頂邊條罅，向屏嗰邊一推，嗰段鍵盤就會彈起。唔好用金屬批，會刮花 C 殼。' }),
      ST.c('kbtop', 'hand', on, '由頂邊揭起，向自己反轉擱喺手托位（下面有條排線，唔好扯）'),
      ST.c('conn_kbt', 'spud', 'tilt:conn_kbt', '揭起排線個扣，平拉出鍵盤排線'),
      ST.c('kbtop', 'hand', off + ',swap:kbtop:oldkbtop:newkbtop', '取走舊鍵盤，放去紅色舊零件盤'),
      ST.q('訂新鍵盤要對返啲咩？', ['型號排列同排線位', '淨係要大細差唔多', '鍵帽顏色一樣就得'], '同一款機有唔同語言排列、有冇背光；排線位唔同就插唔到。部分機款嘅鍵盤可以通用，要查料號。'),
      ST.c('kbtop', 'hand', on, '撳綠色新零件盤嗰塊新鍵盤，面向下擱喺手托位'),
      ST.c('conn_kbt', 'hand', 'flat:conn_kbt', '排線插到底，扣實個扣'),
      ST.c('kbtop', 'hand', off + ',home:kbtop', '反返上去：底邊幾隻腳先入坑，再放平'),
      ST.bar('kbtop', 'hand', '由下至上撳實，等頂邊四個彈扣入返位', { fx: 'none', green: [0.7, 1.01], speed: 0.5, under: '仲有彈扣未入，再撳' }),
      ST.q('點樣確認整好？', ['逐粒鍵試一次', '打幾隻字就算', '睇下有冇著燈'], '用鍵盤測試頁逐粒撳，連功能鍵同組合鍵都要試。')
    ] };
}
MODELS.tp14r = Object.assign({}, MODELS.tp14, { id: 'tp14r', name: '家用 14 吋 · 單風扇 · 鍵盤用熱熔膠柱固定', kbfix: 'rivet' });
PROCS.shC.models.push('tp14r'); PROCS.lapkbx.models.push('tp14r');
PROCS.lapkbt = { name: '手提電腦換鍵盤（C 面拆）', std: 15, value: 6000, models: ['lcd14'], jobs: ['lapkbt'], make: m => laptopKbTop(m) };
(function () { const STD = { lbatt: 15, ltpad: 30, lspk: 20, lusba: 20, ljack: 20, lusbc: 45, lwifi: 15, lhinge: 35, lssd: 15, lram: 10, lpwr: 20 };
  Object.keys(LPN).forEach(k => { PROCS[k] = { name: '手提電腦換' + LPN[k], std: STD[k], value: 6000, models: k === 'lhinge' ? ['tp14', 'ub13'] : ['tp14', 'gm15', 'ub13'], flags: { lp: k }, make: m => lapPart(m, k) }; }); })();
Object.assign(JOBN, { lapkbt: '換鍵盤' }); Object.keys(LPN).forEach(k => { JOBN[k] = '換' + LPN[k]; });
