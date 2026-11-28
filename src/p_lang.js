/* =====================================================================
   v1.9.18 語言：粵語書面語（原文）／繁體中文（書面語）／English（p_prof.js 之後載入）
   - 原始碼全部用香港粵語書面語寫。切換語言時，用 MutationObserver 喺畫面上逐個文字節點同 title、data-tip 轉換，
     原文記喺節點度，切返粵語就還原。3D 招牌（canvas 貼圖）唔轉。
   - 繁體中文：按詞語規則將粵語轉書面語（YUE2ZH，長嘅詞先換；「關係」「電話」呢類詞先保護）。係規則轉換，唔係逐句人手翻譯。
   - English：介面（主選單、HUD、底部掣、面板標題同分頁、設定、落手做工具列、常用掣同表頭、工單狀態、服務名）用 EN 字典；
     帶數字嘅常見格式用 EN_RE；短句入面認得嘅詞會逐個換。長段說明、事件、步驟解釋仲未有英文，會顯示繁體中文（書面語）。
   ===================================================================== */
const LANGS = [['yue', '粵語'], ['zh', '繁體中文'], ['en', 'English']];
function langGet() { try { return localStorage.getItem('hosrepair_lang') || 'yue'; } catch (e) { return 'yue'; } }
let LANG = langGet();

/* ---------- 粵語 → 書面語 ---------- */
const YUE2ZH = [
  /* 保護：本身係書面語，唔好拆 */
  ['關係', '關係'], ['係數', '係數'], ['聯係', '聯係'], ['電話', '電話'], ['對話', '對話'], ['說話', '說話'], ['話題', '話題'], ['調整', '調整'], ['完整', '完整'], ['整理', '整理'], ['整體', '整體'], ['整個', '整個'], ['整天', '整天'], ['整合', '整合'],
  ['認識', '認識'], ['知識', '知識'], ['意識', '意識'], ['曉光', '曉光'], ['平均', '平均'], ['平板', '平板'], ['水平', '水平'], ['公平', '公平'], ['平賣', '平賣'], ['旁邊', '旁邊'], ['左邊', '左邊'], ['右邊', '右邊'], ['機邊', '機邊'], ['邊框', '邊框'], ['周邊', '周邊'], ['邊界', '邊界'], ['兩邊', '兩邊'], ['四邊', '四邊'], ['頂邊', '頂邊'], ['底邊', '底邊'],
  ['緊急', '緊急'], ['要緊', '要緊'], ['收緊', '收緊'], ['鎖緊', '鎖緊'], ['抓緊', '抓緊'], ['測試點', '測試點'], ['撬點', '撬點'], ['重點', '重點'], ['點擊', '點擊'], ['焊點', '焊點'], ['優點', '優點'], ['缺點', '缺點'], ['地點', '地點'], ['點數', '點數'], ['圓點', '圓點'],
  /* 詞語 */
  ['唔該', '謝謝'], ['唔使', '不用'], ['唔好', '不要'], ['唔係', '不是'], ['唔會', '不會'], ['唔得', '不行'], ['唔同', '不同'], ['唔知', '不知道'], ['唔夠', '不夠'], ['唔啱', '不對'], ['唔整', '不修'], ['唔切', '不及'],
  ['係咪', '是否'], ['係唔係', '是不是'], ['淨係', '只是'], ['就係', '就是'], ['都係', '都是'], ['唔係', '不是'], ['係', '是'], ['冇得', '不能'], ['冇人', '沒有人'], ['冇', '沒有'],
  ['佢哋', '他們'], ['我哋', '我們'], ['你哋', '你們'], ['佢', '他'],
  ['點解', '為什麼'], ['點樣', '怎樣'], ['點計', '怎樣計算'], ['點做', '怎樣做'], ['點睇', '怎樣看'], ['點揀', '怎樣選'], ['點用', '怎樣用'],
  ['乜嘢', '什麼'], ['咩', '什麼'], ['乜', '什麼'], ['而家', '現在'], ['邊個', '哪個'], ['邊度', '哪裡'], ['邊啲', '哪些'], ['邊類', '哪類'], ['邊款', '哪款'], ['邊一', '哪一'], ['邊幾', '哪幾'],
  ['呢個', '這個'], ['呢度', '這裡'], ['呢啲', '這些'], ['呢類', '這類'], ['呢張', '這張'], ['呢部', '這部'], ['呢次', '這次'], ['呢間', '這間'], ['呢條', '這條'], ['呢步', '這步'], ['呢', '這'],
  ['嗰陣', '那時'], ['嗰啲', '那些'], ['嗰個', '那個'], ['嗰張', '那張'], ['嗰部', '那部'], ['嗰', '那'],
  ['有啲', '有些'], ['多啲', '多一點'], ['少啲', '少一點'], ['快啲', '快一點'], ['慢啲', '慢一點'], ['平啲', '便宜一點'], ['貴啲', '貴一點'], ['好啲', '好一點'], ['耐啲', '久一點'], ['早啲', '早一點'], ['遲啲', '遲一點'], ['啲', '些'],
  ['做緊', '正在做'], ['用緊', '正在用'], ['排緊', '正在排'], ['等緊', '正在等'], ['整緊', '正在修'], ['部署緊', '正在部署'], ['翻新緊', '正在翻新'], ['蝕緊', '正在虧損'], ['跌緊', '正在下跌'], ['做緊嘅', '正在做的'],
  ['喺度', '在這裡'], ['唔', '不'], ['嘅', '的'], ['咗', '了'], ['喺', '在'], ['嚟', '來'], ['畀', '給'], ['俾人', '被人'], ['俾', '給'],
  ['睇', '看'], ['揀', '選'], ['撳', '按'], ['攞', '拿'], ['拎', '拿'], ['揸', '拿'], ['冚', '蓋'], ['郁', '動'], ['搵', '找'], ['擺', '放'],
  ['傾偈', '聊天'], ['傾', '談'], ['嘢', '東西'], ['咁樣', '這樣'], ['咁多', '這麼多'], ['咁耐', '這麼久'], ['咁', '這樣'], ['幾多', '多少'], ['幾耐', '多久'], ['好耐', '很久'],
  ['食晏', '吃午飯'], ['食飯', '吃飯'], ['食', '吃'], ['仲有', '還有'], ['仲係', '還是'], ['仲', '還'], ['啱啱', '剛剛'], ['啱', '對'],
  ['識做', '會做'], ['識', '會'], ['瞓', '睡'], ['攰', '累'], ['嬲', '生氣'], ['嗌交', '吵架'], ['屋企人', '家人'], ['屋企', '家裡'], ['琴日', '昨天'], ['聽日', '明天'], ['今日', '今天'], ['尋日', '昨天'],
  ['整好', '修好'], ['整唔好', '修不好'], ['整機', '修機'], ['整', '修'],
  ['計埋', '連同計算'], ['加埋', '加上'], ['連埋', '連同'], ['同埋', '以及'], ['收埋', '收起'], ['做埋', '一併做'],
  ['做晒', '全部做完'], ['用晒', '用完'], ['賣晒', '賣完'], ['晒', '全部'],
  ['喎', ''], ['囉', ''], ['㗎', '的'], ['啦', '吧'], ['啫', '而已'], ['咋', '而已'],
  ['佢話', '他說'], ['話', '說'], ['講', '說'], ['幫手', '幫忙'], ['收工', '下班'], ['返工', '上班'], ['放工', '下班'], ['舖頭', '店鋪'], ['伙記', '員工'],
  ['好多', '很多'], ['好難', '很難'], ['好快', '很快'], ['好慢', '很慢'], ['好貴', '很貴'], ['好辛苦', '很辛苦'], ['好低', '很低'], ['好長', '很長'], ['好少', '很少'], ['好易', '很容易'], ['易啲', '容易一點'],
  ['得閒', '有空'], ['唔得閒', '沒空'], ['邊', '哪']
].sort((a, b) => b[0].length - a[0].length);
const YUE2ZH_M = new Map(YUE2ZH);
const YUE2ZH_RE = new RegExp(YUE2ZH.map(x => x[0].replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'), 'g');
function toZh(s) { return s.replace(YUE2ZH_RE, m => YUE2ZH_M.get(m)); }

/* ---------- English ---------- */
const EN = {
  /* 底部掣、面板 */
  '工單': 'Tickets', '生意': 'Business', '員工': 'Staff', '財務': 'Finance', '零件倉': 'Parts', '設備': 'Equipment', '日誌': 'Log', '設定': 'Settings', 'AI 部署': 'AI Deployment',
  '生意模式': 'Business model', '設備同舖位': 'Equipment & premises', '設備同熟練度': 'Equipment & skills', '關閉': 'Close', '繼續': 'Resume', '存檔': 'Save', '重設視角': 'Reset camera', '返回主選單': 'Main menu', '聲音': 'Sound', '背景音樂': 'Music', '音效': 'Sound effects', '語言': 'Language',
  '排隊同維修中': 'Queue & in repair', '待取': 'Ready', '本週全部': 'This week', '價目表': 'Price list', '練習枱': 'Practice bench', '熟客': 'Regulars',
  '總覽': 'Overview', '顧問': 'Advisor', '慳時間': 'Save time', '多賺錢': 'Earn more', '慳成本': 'Cut costs', 'AI 嘅一日': 'A day of AI',
  '團隊': 'Team', '排班同營業時間': 'Shifts & hours', '請人': 'Hire', '迷你倉攞貨': 'Mini-storage runs',
  '本週': 'This week', '每月經營': 'Monthly', '現金流': 'Cash flow', '小金庫': 'Owner purse', 'AI 帳單': 'AI bill', '年結': 'Year review',
  '維修': 'Repairs', '二手同散裝機': 'Used & custom PCs', '企業合約': 'Business contracts', '遙距支援': 'Remote support', '配件零售': 'Accessories', '成本分攤': 'Cost allocation', '經營策略': 'Strategy', '對手同隔籬': 'Rivals',
  '維修設備': 'Repair equipment', '落手做升級': 'Bench upgrades', '舖位規劃': 'Shop layout', '搬舖': 'Relocate',
  '存貨': 'Stock', '在途': 'In transit', '本週用量': 'Usage this week', '全部': 'All',
  /* HUD */
  '現金': 'Cash', '本週工單': 'Tickets this week', '口碑': 'Reputation', '人手': 'Staff', '每月盈虧預計': 'Monthly P/L (est.)', '營業中': 'Open', '已收工': 'Closed', '暫停': 'Pause', '跳去下次開舖': 'Skip to opening',
  '你': 'You', '老闆': 'Owner', '前台': 'Front desk', '師傅': 'Technician', '維修師傅': 'Technician', '板級師傅': 'Board technician', '上門': 'On-site', '行政': 'Admin', '迷你倉': 'Mini storage', '食飯': 'Lunch', '病假': 'Sick leave', '事假': 'Personal leave', '休息日': 'Day off', '未返工': 'Not in yet', '收咗工': 'Off duty', '遲到': 'Late', '請假': 'On leave', '公眾假期': 'Public holiday',
  '樓上': 'Upper floors', '顯示': 'Show', '自動': 'Auto', '半透明': 'See-through', '收起': 'Hide', '招牌同右牆': 'Sign & right wall', '等你落手做': 'Waiting for you', '目標': 'Goal', '企業批量單': 'Corporate bulk order', '收埋': 'Collapse', '展開': 'Expand', '去入貨頁': 'Go to buying',
  /* 主選單 */
  '揀一個開局': 'Choose a start', '開始呢間舖': 'Start this shop', '繼續上次': 'Continue', '示範模式': 'Demo mode', '沙盒模擬器': 'Sandbox', '一人維修檔': 'One-person stall', '街坊電腦舖': 'Neighbourhood PC shop', '人手過多嘅老店': 'Overstaffed old shop', '全 AI 示範店': 'All-AI demo shop', '中': 'Medium', '難': 'Hard', '示範': 'Demo', '本錢': 'Capital', '月租': 'Monthly rent',
  /* 落手做 */
  '提示': 'Hint', '放棄': 'Quit', '一鍵全取': 'Auto-remove all', '一鍵裝返': 'Auto-refit all', '點解咁做': 'Why this step', '做啱做錯': 'Right & wrong', '電路圖': 'Schematic', '繼續落手做': 'Back to bench', '放棄呢次落手做': 'Quit this job',
  '十字批': 'Phillips driver', '五角批': 'Pentalobe driver', '三角批': 'Tri-point driver', '星形批 T5': 'Torx T5', '撬片': 'Pry tool', '吸盤': 'Suction cup', '鑷子': 'Tweezers', '金屬鑷子': 'Metal tweezers', '塑膠撬棒': 'Plastic spudger', '熱風筒': 'Heat gun', '毛刷氣吹': 'Brush & blower', '散熱膏': 'Thermal paste', '酒精棉': 'Alcohol wipe', '純酒精': 'Isopropyl alcohol', '平頭撬片': 'Flat pry blade', '膠紙': 'Tape', '塑料薄卡': 'Plastic card', '刀片': 'Blade', '萬用錶': 'Multimeter', '可調電源': 'Bench PSU', '熱成像儀': 'Thermal camera', '烙鐵': 'Soldering iron', '熱風槍': 'Hot-air station', '助焊劑': 'Flux', '徒手': 'Bare hands',
  /* 狀態 */
  '未到': 'Not arrived', '排隊': 'Queued', '等零件': 'Waiting for parts', '維修中': 'In repair', '已取': 'Collected', '做唔切走咗': 'Left (waited too long)', '聽完要等唔整': 'Declined (long wait)', '等客覆報價': 'Awaiting quote reply', '客唔整': 'Quote declined', '未派': 'Unassigned', '部署中': 'Deploying', '已上線': 'Live', '已到頂': 'Max level', '未用': 'Not used', '卡住': 'Stuck', '進行中': 'Running', '未開始': 'Not started', '有卡住': 'Stuck',
  /* 常用 */
  '傾偈': 'Talk', '減鐘': 'Cut hours', '請走': 'Dismiss', '請': 'Hire', '部署': 'Deploy', '降級': 'Downgrade', '停用': 'Disable', '取消部署': 'Cancel deployment', '詳情同步驟': 'Details & steps', '知道': 'OK', '開': 'On', '關': 'Off', '有': 'Yes', '冇': 'No', '照開': 'Stay open', '全店休息': 'Close shop', '員工放假，你自己開': 'Staff off, you open', '唔講': "Don't tell", '散客優先': 'Walk-ins first', '交替做': 'Alternate', '商單優先': 'Orders first',
  '士氣': 'Morale', '關係': 'Relationships', '特質': 'Traits', '速度': 'Speed', '質素': 'Quality', '客人': 'Customers', '出勤': 'Attendance', '去留': 'Retention', '人際': 'Social', '學習': 'Learning', '作息': 'Schedule', '正常': 'Normal', '偏低': 'Low', '好低': 'Very low', '好': 'Good', '普通': 'Neutral', '好朋友': 'Close friends', '合得嚟': 'Get along', '唔啱傾': 'Awkward', '唔妥': 'Hostile',
  '收入': 'Revenue', '盈虧': 'Profit/loss', '利潤': 'Profit', '經營開支': 'Operating costs', '經營盈虧': 'Operating P/L', '一次性淨額': 'One-off net', '本月盈虧': 'Month P/L', '月底現金': 'Month-end cash', '完成單數': 'Jobs done', '平均每單': 'Avg per job', '對比唔用 AI': 'vs. no-AI shop', 'AI 帳單淨效益': 'AI bill net', '對照店（唔用 AI）': 'Control shop (no AI)', '隔籬舖': 'Next-door shop', '收入由邊度嚟': 'Where revenue comes from', '錢用咗去邊': 'Where money went', '呢幾個數點計？': 'How are these calculated?',
  '人工': 'Wages', '租金': 'Rent', '水電上網': 'Utilities', '保險': 'Insurance', '宣傳': 'Marketing', '強積金': 'MPF', '老闆底薪': 'Owner salary', 'AI 月費': 'AI fees', '零件': 'Parts', '檢查費': 'Inspection fee', '回收翻新': 'Trade-in refurb', '配件': 'Accessories', '雜項': 'Misc.',
  '營業時間': 'Opening hours', '營業日': 'Open days', '開舖': 'Opens', '收舖': 'Closes', '上班': 'Start', '落班': 'End', '返工日': 'Work days', '排班': 'Shifts', '邊個鐘有人睇舖': 'Hourly cover', '假期當日': 'On holidays', '農曆新年': 'Lunar New Year',
  '手機': 'Phone', '平板': 'Tablet', '手提電腦': 'Laptop', '桌面電腦': 'Desktop', '板級維修': 'Board repair', '資料救援': 'Data recovery', '二手回收': 'Trade-ins',
  '換電池': 'Battery replacement', '換 mon': 'Screen replacement', '換顯示屏': 'Display replacement', '換後鏡頭': 'Rear camera', '換聽筒': 'Earpiece', '進水清洗': 'Water damage clean', '換後蓋（玻璃碎）': 'Back glass', '清灰換散熱膏': 'Clean & repaste', '砌機': 'PC build', '換鍵盤': 'Keyboard replacement', '換轉軸': 'Hinge', '換喇叭': 'Speakers', '換觸控板': 'Touchpad', '換開機鍵': 'Power button',
  '星期一': 'Mon', '星期二': 'Tue', '星期三': 'Wed', '星期四': 'Thu', '星期五': 'Fri', '星期六': 'Sat', '星期日': 'Sun', '一': 'M', '二': 'T', '三': 'W', '四': 'T', '五': 'F', '六': 'S', '日': 'S',
  '趕時間': 'In a hurry', '識貨': 'Savvy', '乜都唔識': 'Clueless', '普通客': 'Regular customer'
};
const EN_TERMS = Object.keys(EN).filter(k => k.length >= 2).sort((a, b) => b.length - a.length);
const EN_TERM_RE = new RegExp(EN_TERMS.map(x => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'), 'g');
const WDE = { '一': 'Mon', '二': 'Tue', '三': 'Wed', '四': 'Thu', '五': 'Fri', '六': 'Sat', '日': 'Sun' };
const EN_RE = [
  [/第 ?(\d+) ?年 ?(\d+) ?月/g, 'Year $1, Month $2'], [/第 ?(\d+) ?週/g, 'Week $1'], [/星期([一二三四五六日])/g, (m, d) => WDE[d]], [/(\d+) ?張/g, '$1 tickets'], [/(\d+) ?部/g, '$1 units'], [/(\d+(?:\.\d+)?) ?個鐘/g, '$1 h'], [/(\d+(?:\.\d+)?) ?小時/g, '$1 h'],
  [/(\d+) ?分鐘/g, '$1 min'], [/(\d+) ?日/g, '$1 days'], [/(\d+) ?個星期/g, '$1 weeks'], [/(\d+) ?人/g, '$1 people'], [/(\d+) ?週/g, '$1 wks'], [/(\d+) ?呎/g, '$1 sq ft'], [/(\d+) ?格/g, '$1 slots'], [/(\d+) ?款/g, '$1 SKUs'], [/做完/g, 'Done'], [/今日收/g, 'Today'], [/體驗/g, 'Experience'], [/／月/g, '/mo'], [/／週/g, '/wk'], [/ · /g, ' · ']
];
function toEn(s) {
  const t = s.trim(); if (!t) return s;
  if (EN[t] !== undefined) return s.replace(t, () => EN[t]);
  let o = t; EN_RE.forEach(r => { o = o.replace(r[0], r[1]); });
  if (o.length <= 28) o = o.replace(EN_TERM_RE, m => ' ' + EN[m] + ' ').replace(/\s{2,}/g, ' ').replace(/ ([·,.:;)）])/g, '$1').replace(/([（(]) /g, '$1').trim();
  if (/[一-鿿]/.test(o) && (t.length > 28 || /[一-鿿]{3,}/.test(o))) return s.replace(t, () => toZh(t));   /* 未有英文：用書面語 */
  return s.replace(t, () => o);
}
function trText(s) { return LANG === 'zh' ? toZh(s) : LANG === 'en' ? toEn(s) : s; }

/* ---------- 套用到畫面 ---------- */
const TR_ATTR = ['title', 'data-tip', 'placeholder', 'aria-label', 'data-t'];
function trNode(n) {
  if (n.nodeType === 3) {
    const p = n.parentNode; if (!p || p.nodeName === 'SCRIPT' || p.nodeName === 'STYLE') return;
    if (n.__t === undefined || n.data !== n.__t) n.__o = n.data;   /* 程式改過就當新原文 */
    if (!/[一-鿿]/.test(n.__o)) { n.__t = n.data; return; }
    const out = LANG === 'yue' ? n.__o : trText(n.__o); n.__t = out; if (n.data !== out) n.data = out;
  } else if (n.nodeType === 1) {
    const A = n.__oa || (n.__oa = {});
    TR_ATTR.forEach(a => { if (!n.hasAttribute(a)) return; const v = n.getAttribute(a); if (A[a] === undefined || v !== A['_' + a]) A[a] = v; if (!/[一-鿿]/.test(A[a])) return; const out = LANG === 'yue' ? A[a] : trText(A[a]); A['_' + a] = out; if (v !== out) n.setAttribute(a, out); });
  }
}
function trTree(root) {
  if (!root) return; if (root.nodeType === 3) { trNode(root); return; }
  trNode(root); const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT); let n; while ((n = w.nextNode())) trNode(n);
}
let TRBUSY = false;
const TROBS = typeof MutationObserver !== 'undefined' ? new MutationObserver(M => {
  if (TRBUSY) return; TRBUSY = true;
  try { M.forEach(m => { if (m.type === 'characterData') trNode(m.target); else if (m.type === 'attributes') trNode(m.target); else m.addedNodes.forEach(trTree); }); } finally { TRBUSY = false; }
}) : null;
function langApply() {
  document.documentElement.lang = LANG === 'en' ? 'en' : LANG === 'zh' ? 'zh-Hant' : 'zh-HK';
  TRBUSY = true; try { trTree(document.body); } finally { TRBUSY = false; }
  if (TROBS) { TROBS.disconnect(); if (LANG !== 'yue') TROBS.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: TR_ATTR }); }
}
ACT.lang = v => { LANG = v; try { localStorage.setItem('hosrepair_lang', v); } catch (e) {} langApply(); if (typeof UIC !== 'undefined') for (const k in UIC) delete UIC[k]; if (MODE === 'game' && G) renderGameUI(); if (document.getElementById('modal').className) ACT.settings(); else if (MODE === 'title' && typeof titleRender === 'function') titleRender(); };
function langHTML() { return '<div class="prow lngrow"><span>語言</span><span class="seg">' + LANGS.map(x => '<button data-act="lang" data-v="' + x[0] + '" aria-pressed="' + (LANG === x[0]) + '">' + x[1] + '</button>').join('') + '</span></div>' + (LANG === 'en' ? '<p class="hint">英文版暫時只譯咗介面同常用詞；長段說明、事件同步驟解釋會顯示繁體中文。</p>' : LANG === 'zh' ? '<p class="hint">繁體中文係由粵語按詞語規則轉換，個別句子可能仲有啲口語。</p>' : ''); }
{
  const st0 = ACT.settings;
  ACT.settings = function () { st0.apply(this, arguments); const m = document.querySelector('#modal .mbox'); if (m && !m.querySelector('.lngrow')) { const d = document.createElement('div'); d.innerHTML = langHTML(); m.appendChild(d); } };
}
/* 主選單都有語言掣 */
{
  const tr0 = typeof titleRender === 'function' ? titleRender : null;
  if (tr0) titleRender = function () { const r = tr0.apply(this, arguments); const b = document.querySelector('#title .tbrand'); if (b && !b.querySelector('.tset')) b.insertAdjacentHTML('beforeend', '<button class="tsnd tset" data-act="settings">設定</button>'); return r; };   /* v1.9.19 主選單右上角「設定」：語言、聲音 */
}
if (typeof document !== 'undefined') { if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', langApply); else setTimeout(langApply, 0); }
