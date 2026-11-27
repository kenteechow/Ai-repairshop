/* 板級維修電路圖：供電路徑方塊圖（SCH）、零件圖鑑（SCH_PARTS）、開機時序條、畫法（schHTML） */
/* ===== 電路圖（板級維修）：供電路徑方塊圖。藍色流動＝正常時電流方向；量過嘅點會變綠（正常）或者紅（有問題，之後嘅線變灰） ===== */
const SCH_CPU = { n: 'CPU', s: 'BGA 晶片', d: '運算核心。食約 1V，但電流好大（幾十安培）。', f: '本身短路會拉低核心電壓；錫球虛焊要上 BGA 返修台。' };
const SCH = {
  mb1: { src: { n: '火牛', s: '19V 直流', d: '將牆身嘅交流電變成 19V 直流。', f: '火牛壞最常見亦最易排除：量輸出有冇 19V。' },
    chain: [{ n: '入電座', s: 'DC IN', key: 'in', rail: 'ADP+', d: '火牛插入嚟嘅位，電由呢度上板。', f: '成日插拔會甩焊、燒黑。量 ADP+ 有冇 19V。' }, { n: '入電 MOS', s: '電子開關', d: '一粒當開關用嘅 MOS 管。充電晶片確認火牛電壓啱，先開佢放電入去，保護後面。', f: '開路：B+ 冇電。擊穿：失去保護。' }, { n: '充電晶片', s: 'IC', d: '決定用火牛定電池供電，同時管電池充電。', f: '壞咗會唔充電，或者唔肯開入電 MOS。' }],
    bus: { n: 'B+ 主電', key: 'bp', d: '全板嘅「總水喉」。下面每一路降壓都由呢度攞電；旁邊有好多濾波電容接去地線。', f: '任何一粒濾波電容或者 MOS 短路，都會將 B+ 拉低。所以通電之前要先量對地阻值。' },
    rows: [{ c: { n: '待機降壓', s: 'IC＋電感', d: '將 19V 降做 3.3V 同 5V。一插電就要做嘢，唔使等開機。', f: 'IC 壞、或者電感後面短路，就冇待機電。' }, key: 'v3', rail: '+3V／+5VALW', l: { n: 'EC 同開機掣', s: '控制晶片', d: 'EC 係主板嘅「管家」：睇住開機掣，再按次序叫各路電逐路出（開機時序）。', f: '冇 3.3V 佢就唔做嘢，撳開機掣完全冇反應。' } },
      { c: { n: '記憶體降壓', s: 'IC＋電感', d: '撳開機之後，將 B+ 降做 1.2V。', f: '冇出：時序未行到呢度，或者呢一路壞。' }, key: 'ddr', rail: '+1.2V', l: { n: '記憶體', s: 'RAM', d: '運行中嘅資料暫存。', f: '接觸不良最常見：拔出嚟抹金手指再插。' } },
      { c: { n: 'CPU 供電', s: 'MOS＋電感＋電容', d: '多相降壓：幾組 MOS 輪流開關，經電感同電容濾平，將 19V 變成約 1V 嘅大電流。', f: '上管 MOS 擊穿最危險：19V 會直入 CPU。' }, key: 'vc', rail: 'VCORE', l: SCH_CPU }] },
  mb2: { src: { n: 'USB-C 叉電器', s: '5V 至 20V', d: '支援 PD 快充嘅叉電器，可以出 5V 至 20V。未傾掂之前只出 5V。', f: '叉電器或者條線唔支援 PD，就永遠得 5V。' },
    chain: [{ n: 'Type-C 座', s: 'USB-C', key: 'in', rail: 'VBUS', d: '電同協商訊號（CC 腳）都由呢度入。', f: 'CC 腳甩焊就傾唔到，停喺 5V。' }, { n: 'PD 晶片', s: '協商 IC', d: '同叉電器「傾」要幾多伏。傾掂先由 5V 升到 20V。', f: '佢見到後面有短路，會唔肯升壓——所以 5V 唔一定係佢壞。' }, { n: '入電 MOS', s: '電子開關', d: 'PD 晶片確認電壓啱，先開呢粒 MOS 放電入主電。', f: '開路：主電冇電。' }],
    bus: { n: 'VSYS 主電', key: 'bp', d: '全板嘅「總水喉」，每一路降壓都由呢度攞電。', f: '濾波電容擊穿會令成條主電短路。通電前先量對地阻值。' },
    rows: [{ c: { n: '待機降壓', s: 'IC＋電感', d: '將主電降做 3.3V，一有電就出。', f: 'IC 壞就冇待機電，EC 唔做嘢。' }, key: 'v3', rail: '+3VALW', l: { n: 'EC 同開機掣', s: '控制晶片', d: '主板嘅「管家」：睇住開機掣，按次序叫各路電出。', f: '冇待機電，撳掣冇反應。' } },
      { c: { n: 'CPU 供電', s: 'MOS＋電感＋電容', d: '將主電降成約 1V 大電流畀 CPU。', f: 'MOS 擊穿、CPU 短路都會令呢路出事。' }, key: 'vc', rail: 'VCORE', l: SCH_CPU }] },
  mb3: { src: { n: 'ATX 火牛', s: '交流變直流', d: '將牆身交流電變成 12V、5V、3.3V，另有一路長期有電嘅待機 5V。', f: '入面電容老化係桌面機唔著最常見原因之一。' },
    chain: [{ n: '24 針插頭', s: '主供電', d: '火牛同主板之間嘅主插頭：12V、5V、3.3V、待機 5V（紫線）、開機線（綠線）都喺度。', f: '插唔實、針腳燒黑。' }],
    bus: { n: '火牛輸出', d: '火牛唔係一插電就全部出：先得待機 5V，等主板拉低綠線先出其餘。', f: '' },
    rows: [{ c: { n: '待機電', s: '紫線', d: '火牛一插牆電就有，唔使開機。', f: '冇 5VSB＝火牛壞，唔使查主板。' }, key: 'sb', rail: '5VSB', l: { n: '開機電路', s: '晶片組', d: '收到開機掣訊號，就將綠線拉落地，叫火牛起機。', f: '開機掣線鬆、晶片組壞，都會撳掣冇反應。' } },
      { c: { n: '綠線 PS_ON', s: '開機訊號', d: '綠線落地＝叫火牛出主電。用迴紋針短接可以單獨試火牛。', f: '短接都唔起＝火牛壞；起一下就停＝有短路。' }, key: 'jump', rail: '起機', l: { n: '12V／5V／3.3V', s: '主輸出', d: '火牛嘅三路主電，供成部機。', f: '任何一路短路，火牛都會保護停機。' } },
      { pre: { key: 'v12', rail: '12V CPU' }, c: { n: 'CPU 供電 VRM', s: 'MOS＋電感＋電容', d: '將 12V 降成約 1V 大電流畀 CPU。', f: '上管 MOS 擊穿最常見，12V 會俾佢拉到 0。' }, key: 'vc', rail: 'VCORE', l: SCH_CPU },
      { alone: 1, c: { n: '鈕扣電池', s: 'CR2032 3V', d: '獨立嘅一粒電，熄機拔電之後保存設定同時鐘。', f: '用幾年就冇電，低過 2.5V 要換。' }, key: 'bat', rail: 'VBAT', l: { n: 'BIOS 設定', s: '時鐘', d: '記住開機次序、日期時間等設定。', f: '電池冇電就每次重設，有啲主板會卡自檢。' } }] },
  pb1: { src: { n: '電池', s: '3.7 至 4.3V', d: '手機嘅主要電源。', f: '老化之後電壓跌得快、鼓脹。' },
    chain: [{ n: '電池座', s: '排線座', key: 'vbat', rail: 'VBAT', d: '電池排線扣上主板嘅位。', f: '入水氧化、座腳甩焊。' }, { n: '充電晶片', s: 'IC', d: '叉電時將 5V 變成啱電池嘅電壓電流；平時將電池電送去主供電。', f: '壞咗會唔充電，或者主供電冇電。' }],
    bus: { n: 'VDD_MAIN 主供電', key: 'main', d: '手機嘅「總水喉」，供畀電源管理晶片同所有晶片。線上密密麻麻都係濾波電容。', f: '入水之後濾波電容最易短路，成條線俾拉低，部機就唔開、漏電、發熱。' },
    rows: [{ c: { n: '電源管理 PMIC', s: '多路降壓', d: '一粒晶片出十幾路唔同電壓，按次序供畀 CPU、記憶體、基帶。', f: '冇輸出：先睇佢有冇收到開機訊號。' }, key: 'v18', rail: '1V8', l: { n: 'CPU／記憶體', s: 'BGA 晶片', d: '運算同儲存。', f: '跌過嘅機最易虛焊，要 BGA 返修。' } },
      { alone: 1, c: { n: '開機掣', s: '按鍵', d: '撳落去將開機線拉低，話畀 PMIC 知要開機。', f: '排線壞、線路入水食斷。' }, key: 'key', rail: 'PWR_KEY', l: { n: '去 PMIC', s: '開機訊號', d: 'PMIC 收到先開始出電。', f: '線斷咗要飛線駁返。' } },
      { alone: 1, c: { n: '尾插', s: '叉電口', d: '叉電器嘅 5V 由呢度入。', f: '氧化、甩焊、排線斷，換尾插小板就得。' }, key: 'vbus', rail: 'VBUS', l: { n: '去充電晶片', s: '叉電', d: '充電晶片再將電送去電池。', f: '' } }] }
};
const SCH_PARTS = [
  ['電容', '<path d="M2 12h16M26 12h16M18 3v18M26 3v18"/>', '儲少少電，濾平電壓嘅波紋。一腳接電、一腳接地。', '擊穿變短路，係主板短路嘅頭號元兇。', '斷電量兩腳阻值，接近 0Ω 就係短路。'],
  ['電感', '<path d="M2 14h6a4 5 0 0 1 8 0a4 5 0 0 1 8 0a4 5 0 0 1 8 0h10"/>', '同電容拍檔，將 MOS 開開關關嘅電變平穩。', '好少壞。', '佢後面冇電壓，多數係前面嘅 IC 或者 MOS 問題。'],
  ['MOS 管', '<path d="M2 12h12M14 4v16M18 4v16M18 7h12V2M18 17h12v5"/>', '電子開關：G 腳收訊號，決定 D、S 兩腳之間通唔通。', '擊穿＝長通；開路＝長斷。', '二極管檔量 D、S，兩邊都通就係擊穿。'],
  ['降壓 IC', '<rect x="10" y="3" width="24" height="18"/><path d="M2 8h8M2 16h8M34 8h8M34 16h8"/>', '指揮 MOS 開關，將高電壓降成指定電壓。', '內部燒壞，或者只係冇收到開啟訊號。', '冇輸出：先量佢有冇供電、有冇開啟訊號（EN）。'],
  ['電阻', '<path d="M2 12h8l2-6 4 12 4-12 4 12 4-12 2 6h12"/>', '限流、分壓、取樣。', '開路，或者阻值變大。', '斷電量阻值，同絲印或者圖紙對照。'],
  ['二極管', '<path d="M2 12h14M28 12h14M16 4v16l12-8zM28 4v16"/>', '電只可以單向行，用嚟防反接同保護。', '擊穿變短路。', '二極管檔：一邊有數、掉轉冇數先正常。'],
  ['保險絲', '<rect x="10" y="7" width="24" height="10" rx="5"/><path d="M2 12h40"/>', '過流就斷，保護後面嘅零件。', '斷咗兩頭唔通。', '要搵出點解斷先換，否則換完再燒。'],
  ['晶振', '<rect x="16" y="4" width="12" height="16"/><path d="M2 12h10M12 4v16M32 4v16M32 12h10"/>', '畀晶片一個穩定嘅節拍。', '跌過、入水會停振。', '冇節拍晶片唔做嘢，要用示波器睇。']
];
function schHTML() {
  const S = SCH[B.P.mid]; if (!S) return ''; const N = BOARDS[B.P.mid].norm || {}, rd = B.rd || {}, items = [];
  const stat = k => !k || rd[k] === undefined ? (k && rd[k + '2'] !== undefined ? 1 : 0) : (rd[k + '2'] !== undefined || rd[k] === N[k] ? 1 : -1), val = k => { const v = rd[k + '2'] !== undefined ? rd[k + '2'] : rd[k]; return v === undefined ? '未量' : String(v).split('（')[0]; };
  let g = '', deadAll = false; const Y0 = 62, RH = 78, BW = 104, BH = 46;
  const blk = (o, x, y, cls) => { items.push(o); const i = items.length - 1; return '<g class="sb' + (cls || '') + (B.sch.sel === i ? ' on' : '') + '" data-act="bSchSel" data-v="' + i + '"><rect x="' + x + '" y="' + (y - BH / 2) + '" width="' + BW + '" height="' + BH + '" rx="8"/><text x="' + (x + BW / 2) + '" y="' + (y - 3) + '">' + o.n + '</text><text class="s" x="' + (x + BW / 2) + '" y="' + (y + 13) + '">' + o.s + '</text></g>'; };
  const wire = (x1, y1, x2, y2, dead) => '<path class="sw' + (dead ? ' dead' : '') + '" d="M' + x1 + ' ' + y1 + 'L' + x2 + ' ' + y2 + '"/>';
  const tp = (x, y, k, name) => { const s = stat(k); return '<circle class="tp ' + (s > 0 ? 'ok' : s < 0 ? 'bad' : '') + '" cx="' + x + '" cy="' + y + '" r="7"/><text class="tn" x="' + x + '" y="' + (y - 13) + '">' + name + '</text><text class="tv ' + (s > 0 ? 'ok' : s < 0 ? 'bad' : '') + '" x="' + x + '" y="' + (y + 21) + '">' + val(k) + '</text>'; };
  let x = 14; g += blk(S.src, x, Y0, ' src');
  S.chain.forEach(c => { const nx = x + BW + 30; g += wire(x + BW, Y0, nx, Y0, deadAll) + blk(c, nx, Y0); x = nx; if (c.key) { /* 測試點喺方塊後面 */ } });
  /* 入電鏈上面嘅測試點：畫喺方塊右邊嘅線上 */
  let cx = 14; S.chain.forEach(c => { cx += BW + 30; if (c.key) { const dead0 = stat(c.key) < 0; g += tp(cx + BW + 15, Y0, c.key, c.rail); if (dead0) deadAll = true; } });
  const bx = x + BW + 44, nr = S.rows.length, yb = Y0 + (nr - 1) * RH; if (S.bus.key && stat(S.bus.key) < 0) deadAll = true;
  g += wire(x + BW, Y0, bx, Y0, deadAll) + '<path class="sbus' + (deadAll ? ' dead' : '') + '" d="M' + bx + ' ' + (Y0 - 20) + 'V' + (yb + 20) + '"/>';
  items.push(S.bus); g += '<g class="sbl' + (B.sch.sel === items.length - 1 ? ' on' : '') + '" data-act="bSchSel" data-v="' + (items.length - 1) + '"><rect x="' + (bx - 62) + '" y="6" width="124" height="22" rx="11"/><text x="' + bx + '" y="21">' + S.bus.n + (S.bus.key ? '：' + val(S.bus.key) : '') + '</text></g>';
  if (S.bus.key) g += '<circle class="tp ' + (stat(S.bus.key) > 0 ? 'ok' : stat(S.bus.key) < 0 ? 'bad' : '') + '" cx="' + bx + '" cy="' + Y0 + '" r="7"/>';
  S.rows.forEach((r, i) => { const y = Y0 + i * RH, x1 = bx + 30 + (r.pre ? 34 : 0), dead = deadAll && !r.alone, d1 = dead || (r.pre && stat(r.pre.key) < 0), d2 = d1 || stat(r.key) < 0, x2 = x1 + BW + 50;
    if (!r.alone) g += wire(bx, y, x1, y, dead); if (r.pre) g += tp(bx + 32, y, r.pre.key, r.pre.rail);
    g += blk(r.c, x1, y, r.alone ? ' src' : '') + wire(x1 + BW, y, x2, y, d1) + tp(x1 + BW + 25, y, r.key, r.rail) + blk(r.l, x2, y) + wire(x2 + BW, y, x2 + BW + 14, y, d2) + '<path class="gnd" d="M' + (x2 + BW + 14) + ' ' + (y - 8) + 'v16M' + (x2 + BW + 19) + ' ' + (y - 5) + 'v10M' + (x2 + BW + 24) + ' ' + (y - 2) + 'v4"/>'; });
  const SEQ = BOARDS[B.P.mid].seq ? [['v3', '待機電'], ['rsm', 'RSMRST#'], ['pbtn', 'PWRBTN#'], ['slp', 'SLP_S3#'], ['pg', 'VR_ON'], ['vc', 'VCORE'], ['rst', 'PLTRST#']] : null;
  const seqH = SEQ ? '<h4>開機時序：撳開機掣之後，由左至右逐步發生。邊一步冇出，就停喺嗰度</h4><div class="sch-seq">' + SEQ.map((q, i) => '<div class="' + (stat(q[0]) > 0 ? 'ok' : stat(q[0]) < 0 ? 'bad' : '') + '"><b>' + (i + 1) + '. ' + q[1] + '</b><span>' + val(q[0]) + '</span></div>').join('<i></i>') + '</div><p class="hint">待機電一有，EC 先醒 → EC 放行 RSMRST# → 撳掣，EC 將 PWRBTN# 轉發畀南橋 → 南橋拉高 SLP 訊號，各路電逐路開 → 電齊，EC 發 VR_ON → CPU 供電出 VCORE → 南橋放開 PLTRST#，CPU 開始行。</p>' : '';
  const H = yb + 58, W = Math.max(bx + 30 + 34 + BW + 50 + BW + 34, 860), sel = B.sch.sel !== null && items[B.sch.sel];
  return '<div class="b-sch glass"><div class="sch-h"><b>電路圖：' + B.P.m.name + ' 嘅供電路徑</b><button class="pill" data-act="bSch">閂</button></div>' +
    '<p class="hint">由左至右係電行嘅方向。<span class="lg flow"></span>藍色流動＝電流方向；<span class="lg ok"></span>綠點＝你量過正常；<span class="lg bad"></span>紅點＝量到有問題，之後嘅線變灰（電去唔到）；灰點＝未量。撳任何一個方塊睇佢做咩。最右邊嘅符號係地線：電行完零件，都要經地線返去電源負極，成個圈先通。</p>' +
    '<svg viewBox="0 0 ' + W + ' ' + H + '" class="sch-svg">' + g + '</svg>' +
    '<div class="sch-d">' + (sel ? '<b>' + sel.n + '</b>（' + (sel.s || '供電線') + '）<br>做咩用：' + sel.d + (sel.f ? '<br>通常點壞／點查：' + sel.f : '') : '撳上面任何一個方塊，呢度會解釋佢做咩、通常點壞。') + '</div>' +
    seqH + '<h4>零件圖鑑：板上面常見嘅八種零件</h4><div class="sch-parts">' + SCH_PARTS.map(p => '<div><svg viewBox="0 0 44 24">' + p[1] + '</svg><p><b>' + p[0] + '</b>　' + p[2] + '<br><span>點壞：' + p[3] + '　點量：' + p[4] + '</span></p></div>').join('') + '</div></div>';
}
