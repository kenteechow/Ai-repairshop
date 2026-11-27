/* p_consts: 常數、服務表、開局。標「估」嘅數字係示範估算，見 docs/GAME_DATA.md */
const VERSION = '1.9.17';
/* v1.9.5 翻新每部要幾耐（分鐘，估算）：手機檢查清數據換貼清潔；平板；手提清灰換膏重灌試電池；桌面機清灰測碟重灌 */
const RCMIN = { phone: 40, tablet: 50, laptop: 90, pc: 75 };
const RC_H = (0.55 * RCMIN.phone + 0.25 * RCMIN.laptop + 0.15 * RCMIN.tablet + 0.05 * RCMIN.pc) / 60;   /* 回收機按比例平均約 0.93 個鐘 */
const WPM = 52 / 12;            /* 每月週數 */
const OWNER_PAY = 15000;        /* 老闆底薪（規範） */
const MIN_WAGE = 43.1;          /* 2026-05-01 起法定最低時薪 */
const TAX_RATE = 0.075;         /* 非法團業務利得稅首 200 萬稅率 */
const AUDIT_FEE = 8000;         /* 估 */
const CHECK_FEE = 150;          /* 檢查費，估 */

function mpfEmployer(monthly) { return monthly < 7100 ? monthly * 0.05 : Math.min(monthly * 0.05, 1500); }
function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
function lerp(a, b, t) { return a + (b - a) * t; }
function RNG(seed) { let t = (seed >>> 0) || 1; return function () { t += 0x6D2B79F5; let r = Math.imul(t ^ (t >>> 15), 1 | t); r ^= r + Math.imul(r ^ (r >>> 7), 61 | r); return ((r ^ (r >>> 14)) >>> 0) / 4294967296; }; }
function fmt$(v) { const n = Math.round(v); return (n < 0 ? '-$' : '$') + Math.abs(n).toLocaleString('en-US'); }
function fmtK(v) { const a = Math.abs(v); const s = v < 0 ? '-' : ''; return a >= 1e6 ? s + '$' + (a / 1e6).toFixed(2) + 'M' : a >= 1000 ? s + '$' + Math.round(a / 1000) + 'k' : s + '$' + Math.round(a); }

/* 服務類別：price 平均收費、cogs 零件成本比例、hrs 師傅人手時數、tier 需要工具級數、w 需求比重 */
const SVC = [
  { id: 'phoneBasic', name: '手機換電池／換 mon', price: 650, cogs: 0.50, hrs: 0.6, tier: 1, need: ['kit', 'heat'], w: 40 },
  { id: 'phoneSmall', name: '手機尾插／鏡頭／聽筒', price: 350, cogs: 0.30, hrs: 0.8, tier: 1, need: ['kit', 'heat'], w: 10 },
  { id: 'tablet', name: '平板換 mon／換電', price: 1000, cogs: 0.50, hrs: 1.2, tier: 1, need: ['kit', 'heat'], w: 5 },
  { id: 'lapBasic', name: '手提電腦清灰／換件', price: 620, cogs: 0.40, hrs: 0.9, tier: 1, need: ['kit'], w: 14 },
  { id: 'pc', name: '桌面電腦砌機／排查', price: 400, cogs: 0.10, hrs: 1.5, tier: 1, need: ['kit', 'mm'], w: 8 },
  { id: 'soft', name: '重灌／代裝正版軟件／搬資料', price: 350, cogs: 0.05, hrs: 0.4, tier: 1, need: ['usbkit'], w: 12 },
  { id: 'data', name: '資料救援（軟件／複製機）', price: 340, cogs: 0.05, hrs: 0.6, tier: 1, need: ['clone'], w: 3 },
  { id: 'board', name: '板級維修（短路／入水）', price: 750, cogs: 0.1, hrs: 3.0, tier: 4, need: ['kit', 'mm', 'psu', 'station', 'scope'], w: 6, hard: 1 },
  { id: 'bga', name: '換 CPU／GPU（BGA）', price: 1350, cogs: 0.45, hrs: 4.5, tier: 5, need: ['kit', 'psu', 'station', 'scope', 'bga'], w: 1.5, hard: 1 },
  { id: 'onsite', name: '上門服務', price: 400, cogs: 0.10, hrs: 1.8, tier: 1, need: ['kit'], w: 4, onsite: 1 }
];
const SVC_W = SVC.reduce((a, c) => a + c.w, 0);

/* 維修設備：逐件買，買咗邊件就接到邊類單（SVC.need 列明每類單要齊邊幾件）。價錢係示範估算 */
const EQUIP = [
  { id: 'kit', name: '基本拆機工具', cost: 400, desc: '螺絲批套裝、撬片、撬棒、鑷子、吸盤、防靜電墊。' },
  { id: 'heat', name: '熱風筒同加熱墊', cost: 350, desc: '軟化螢幕同後蓋嘅膠。手機、平板拆屏拆蓋一定要。' },
  { id: 'mm', name: '萬用錶', cost: 300, desc: '量電壓、通斷、對地阻值。桌面機排查同板級維修要用。' },
  { id: 'usbkit', name: '系統安裝工具', cost: 300, desc: '開機手指、外置光碟機、各款轉接線。重灌同搬資料要用。' },
  { id: 'clone', name: '硬碟複製機同救援軟件', cost: 2800, desc: '先複製再救，唔直接喺壞碟上面試。資料救援要用。' },
  { id: 'psu', name: '可調電源同 USB 電流表', cost: 1200, desc: '睇開機電流判斷故障方向。板級維修要用。' },
  { id: 'thermal', name: '熱成像儀', cost: 3500, desc: '搵短路發熱位。唔係必須，有咗板級單嘅診斷時間少兩成。' },
  { id: 'station', name: '熱風槍同焊台', cost: 2500, desc: '拆焊晶片同細零件。板級維修同換 CPU／GPU 要用。' },
  { id: 'scope', name: '維修顯微鏡', cost: 3500, desc: '睇清楚焊點同斷線。板級維修同換 CPU／GPU 要用。' },
  { id: 'bga', name: 'BGA 返修台同植錫網', cost: 20000, desc: '換手提電腦 CPU／GPU 要用。' }
];
const EQ = {}; EQUIP.forEach(e => EQ[e.id] = e);
/* 開局同沙盒用嘅設備組合（1 至 5）；舊存檔嘅 tier 都靠佢轉 */
const EQ_SETS = [null, ['kit', 'heat', 'mm', 'usbkit', 'clone'], ['psu'], ['thermal'], ['station', 'scope'], ['bga']];
const EQ_SET_NAMES = [null, '基本', '加可調電源', '加熱成像', '加焊台顯微鏡', '加 BGA 台'];
function eqFromTier(t) { const o = {}; for (let i = 1; i <= Math.max(1, t || 1); i++) EQ_SETS[i].forEach(k => o[k] = 1); return o; }
function eqOf(s) { if (!s.eq) s.eq = eqFromTier(s.tier); return s.eq; }
function eqMissing(s, c) { const e = eqOf(s); return (c.need || []).filter(k => !e[k]); }

/* 每月淡旺（估）：新年淡、回南天同雨季入水機多、開學前電腦單多、九月新機發佈 */
const SEASON = [0.90, 0.85, 1.00, 1.05, 1.05, 1.08, 1.05, 1.12, 1.18, 1.08, 1.00, 0.95];

/* 開局。role: tech 師傅 / admin 前台文員 / onsite 上門；board:1 識板級 */
const SCEN = {
  solo: {
    name: '一人維修檔', place: '深水埗電腦商場格仔舖 · 約 70 呎',
    story: '你喺連鎖維修店做咗五年師傅，帶住一批熟客自己出嚟開檔。舖細、租平，但所有嘢都係你一個人做：整機、覆 WhatsApp、訂零件、記帳。',
    cash: 150000, rep: 62, base: 420, walk: 62, rent: 12000, util: 1500, ins: 300, mk: 0, tier: 2, dataQ: 0.5,
    owner: { h: 58, repair: 1, adminShare: 1 },
    staff: []
  },
  community: {
    name: '街坊電腦舖', place: '屋邨商場樓上舖 · 約 250 呎',
    story: '上手老闆退休，你頂咗間舖同佢嘅街坊客。有一個師傅同一個兼職前台，附近寫字樓間中叫上門。',
    cash: 350000, rep: 60, base: 900, walk: 104, rent: 28000, util: 3000, ins: 600, mk: 1500, tier: 3, dataQ: 0.45,
    owner: { h: 54, repair: 1, adminShare: 0.6 },
    staff: [
      { name: '阿傑', role: 'tech', h: 44, pay: 24000 },
      { name: 'Yan', role: 'admin', h: 24, rate: 65 }
    ]
  },
  old: {
    name: '人手過多嘅老店', place: '旺角商場舖 · 約 600 呎',
    story: '爸爸留低嘅老店，全盛期日日排長龍。而家生意跌咗，但七個伙記一個都冇減，每個月都蝕緊。舊工單得紙本，冇人整理過。',
    cash: 600000, rep: 52, base: 2600, walk: 150, rent: 55000, util: 6000, ins: 1200, mk: 3000, tier: 4, dataQ: 0.25,
    owner: { h: 48, repair: 0.5, adminShare: 0.6 },
    staff: [
      { name: '強哥', role: 'tech', h: 44, pay: 30000, board: 1 },
      { name: '阿明', role: 'tech', h: 44, pay: 25000 },
      { name: '細威', role: 'tech', h: 44, pay: 22000 },
      { name: '阿玲', role: 'admin', h: 44, pay: 16500 },
      { name: 'Kitty', role: 'admin', h: 44, pay: 16500 },
      { name: '肥仔', role: 'onsite', h: 44, pay: 19000 },
      { name: '陳太', role: 'admin', h: 44, pay: 17000 }
    ]
  },
  allai: {
    name: '全 AI 示範店', place: '屋邨商場樓上舖 · 約 250 呎',
    story: '同街坊電腦舖一樣嘅舖位同客源，但八個 AI 崗位一開始已經用到 L3，有人審核。得你同一個師傅。用嚟示範 AI 接手之後間舖點運作。',
    cash: 350000, rep: 60, base: 900, walk: 104, rent: 28000, util: 3000, ins: 600, mk: 1500, tier: 3, dataQ: 0.75,
    owner: { h: 54, repair: 1, adminShare: 0.6 },
    staff: [{ name: '阿傑', role: 'tech', h: 44, pay: 24000 }],
    preAI: 3
  }
};
