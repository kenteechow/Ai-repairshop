/* 價錢同套路：手提電腦價目表 LAPP、類別倍數 catMul、練習枱分類同工錢（PCATS、WAGE、procCat、procWage）、客人類型 CTYPE、電腦城套路 SCAMS 同結算。喺 p_core.js 之後載入 */
/* 手提電腦價目表：[工錢, 零件約價]，港幣。v0.9 按用戶提供嘅香港行情校過：換電池約 $680 起、換鍵盤約 $800 起、換屏約 $950 起（來源係用戶畀嘅收費表截圖同網上搜尋摘要，未逐間舖核實）；其餘項目仍然係估算。工單價＝（工錢＋零件）× 定價倍率 */
const LAPP = { clean: [300, 30], lbatt: [230, 450], lssd: [200, 450], lram: [100, 300], lapkb: [250, 0], lapkbx: [350, 350], lapkbt: [300, 350], lapkbr: [420, 350], lapscreen: [300, 650], ltpad: [250, 350], lspk: [200, 180], lusba: [250, 150], lusbc: [380, 60], ljack: [250, 150], lwifi: [150, 180], lhinge: [320, 250], lpwr: [200, 120], shA: [350, 450], shB: [200, 180], shC: [380, 550], lapshell: [200, 300] };
/* 每類服務嘅細項倍數加權平均（catMul）。工單報價除返呢個數，令到每類平均價等於經營引擎用嘅類別價，工單總數同入帳先對得上 */
function subMul(cid, o) { const c = SVC.find(x => x.id === cid); return o[0] === 'combo' ? 2 : LAPP[o[0]] ? (LAPP[o[0]][0] + LAPP[o[0]][1]) / c.price : o[3] || 1; }
function catMul(cid) { return SUBS[cid] ? SUBS[cid].reduce((a, o) => a + o[2] * subMul(cid, o), 0) : 1; }
/* 練習枱分類同每個程序嘅工錢（港幣，淨工錢唔連零件，示範估算，未經市場核實）。手提電腦跟 LAPP 嘅工錢欄 */
const PCATS = [['phone', '手機'], ['tablet', '平板'], ['laptop', '手提電腦'], ['pc', '桌面電腦'], ['board', '板級維修'], ['data', '資料救援'], ['biz', '二手回收']];
/* v1.9.3 用戶要求：工錢控制喺 $300 上下，熱風槍、BGA 貴少少但最多約 $500，比深圳華強北貴少少。香港格價網手機換電／換屏「起」價約 $168–250 */
const WAGE = { tbatt: 300, tport: 300, pcgpu: 150, pcpsu: 250, battery: 150, screen: 200, water: 300, pcam: 200, pear: 200, backglass: 250, tscreen: 300, build: 350, bdiag: 250, hotair: 450, bga: 500, jumper: 450, drbad: 450, drdel: 350, drhead: 150, drssd: 400, drusb: 300, drsd: 300, drtf: 300, laplid: 400, lapc: 420 };
function procCat(k) { return /^rc/.test(k) || k === 'rmt' ? 'biz' : /^dr/.test(k) ? 'data' : ['bdiag', 'hotair', 'bga', 'jumper'].indexOf(k) >= 0 ? 'board' : k === 'build' || k === 'pcgpu' || k === 'pcpsu' ? 'pc' : k === 'tscreen' || k === 'tbatt' || k === 'tport' ? 'tablet' : ['battery', 'screen', 'water', 'pcam', 'pear', 'backglass'].indexOf(k) >= 0 ? 'phone' : 'laptop'; }
function procWage(k) { return WAGE[k] || (LAPP[k] ? LAPP[k][0] : 0); }
/* 電腦城常見坑人套路：玩家每張單可以揀做唔做。add＝多收幾多（範圍），risk＝被揭發機率，cats＝適用服務類別（null 全部） */
const SCAMS = [
  { id: 'big', n: '小事化大', d: '明明清灰或者插返排線就得，同客講「主板壞咗，要換」。', law: '虛假商品說明', add: [800, 1500], risk: 0.3, cats: ['lapBasic', 'pc', 'board', 'phoneSmall'] },
  { id: 'swap', n: '偷換零件', d: '趁拆機換走客機原裝嘅記憶體或者 SSD，裝返細容量或者舊件。', law: '虛假商品說明（仲可能涉及盜竊）', add: [300, 600], risk: 0.2, cats: ['lapBasic', 'pc', 'soft'] },
  { id: 'fake', n: '副廠當原裝', d: '用副廠或者拆機電池、屏，單據寫「原裝」，收原裝價。', law: '虛假商品說明', add: [200, 450], risk: 0.18, cats: ['phoneBasic', 'tablet', 'lapBasic'] },
  { id: 'open', n: '拆機費陷阱', d: '先話「免費檢查」，拆開之後先講：唔整都要收拆機費，唔畀就唔裝返。', law: '誤導性遺漏、具威嚇性的營業行為', add: [200, 300], risk: 0.35, cats: null },
  { id: 'bait', n: '先誘後轉', d: '門口寫「換屏 $299 起」，入到嚟話嗰款冇貨，轉推貴幾倍嗰款。', law: '餌誘式廣告宣傳、先誘後轉銷售行為', add: [300, 700], risk: 0.25, cats: ['phoneBasic', 'tablet', 'lapBasic'] },
  { id: 'data', n: '資料坐地起價', d: '報價好平，救到資料之後先話要加錢，唔畀就唔交檔案。', law: '誤導性遺漏、具威嚇性的營業行為', add: [300, 800], risk: 0.4, cats: ['data'] },
  { id: 'water', n: '屈入水', d: '指住正常嘅主板話「入過水、腐蝕咗」，加收除鏽清洗費。', law: '虛假商品說明', add: [300, 500], risk: 0.22, cats: ['phoneBasic', 'phoneSmall', 'tablet'] }
];
/* 客人類型：趕時間（同日整好有加急費，拖過夜扣口碑）、識貨（多講價，套路易俾揭發）、乜都唔識（少講價，套路難俾揭發——但呃佢最唔應該） */
const CTYPE = { rush: { n: '趕時間', hag: 0.6, risk: 1 }, savvy: { n: '識貨', hag: 1.8, risk: 1.8 }, naive: { n: '乜都唔識', hag: 0.4, risk: 0.5 } };
function scamRisk(s, t) { return Math.min(0.9, s.risk * (CTYPE[t.ct] ? CTYPE[t.ct].risk : 1)); }
function scamsFor(t) { if (t.biz) return []; return SCAMS.filter(s => (!s.cats || s.cats.indexOf(t.cat) >= 0) && !(s.id === 'fake' && G.s.grade === 'A')); }
function scamAdd(s, t) { return Math.round((s.add[0] + (t.id * 37 % 100) / 100 * (s.add[1] - s.add[0])) / 10) * 10; }
function scamDo(t, id) {
  G.scam = G.scam || { n: 0, hit: 0, no: 0 };
  if (!id) { t.scam = 'no'; G.scam.no++; G.s.rep = clamp(G.s.rep + 0.1, 5, 98); glog('維修', '#' + t.id + ' ' + t.dev + '：照實報價、照實做。', 0); return; }
  const s = SCAMS.find(x => x.id === id), add = scamAdd(s, t); t.scam = id; t.scamAdd = add; t.price += add; G.scam.n++; oneOff(G.s, add, '套路「' + s.n + '」多收：#' + t.id + ' ' + t.dev); glog('維修', '#' + t.id + ' ' + t.dev + '：用咗套路「' + s.n + '」，多收 ' + fmt$(add) + '。', 1);
}
/* 交機嗰陣結算套路：冇事都會慢慢蝕口碑；被揭發要退款賠償，第三次海關檢控（罰款係遊戲簡化） */
function scamSettle(t) {
  if (!t.scam || t.scam === 'no' || t.scamDone) return; t.scamDone = 1; const s = SCAMS.find(x => x.id === t.scam); G.scam = G.scam || { n: 0, hit: 0, no: 0 };
  if (gr() >= scamRisk(s, t)) { G.s.rep = clamp(G.s.rep - 0.15, 5, 98); return; }
  G.scam.hit++; const back = t.scamAdd + 500; oneOff(G.s, -back, '套路被揭發，退款兼賠償：#' + t.id + ' ' + t.dev); G.s.rep = clamp(G.s.rep - 2, 5, 98); t.price -= t.scamAdd;
  glog('維修', '#' + t.id + ' ' + t.cust + ' 搵第二間舖驗過，發現「' + s.n + '」，返嚟要求退款，仲喺網上公開。退款兼賠償 ' + fmt$(back) + '，口碑 -2。', 1);
  if (G.scam.hit % 3 === 0) { oneOff(G.s, -30000, '《商品說明條例》檢控罰款（遊戲簡化）'); G.s.rep = clamp(G.s.rep - 6, 5, 98); glog('財務', '第 ' + G.scam.hit + ' 次被揭發：客人向海關舉報，舖頭因為' + s.law + '被檢控。罰款 $30,000（遊戲簡化；條例最高罰款五十萬同監禁五年），口碑 -6。', 1); }
}
