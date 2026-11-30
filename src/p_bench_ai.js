/* 落手做入面同 AI、客人有關嘅嘢：AI 診斷助手（aiDiag）、結果畫面「AI 幫到／做唔到」（aiNote）、拆開發現第二個問題（X2、x2Decide） */
/* ===== AI 診斷助手：按你量到嘅讀數收窄可能嘅故障、建議下一步量邊度。會出錯，要自己驗證 ===== */
function aiDiag() {
  const st = B.cur(); if (!st || st.k !== 'probe') return; const S = BOARDS[B.P.mid], lv = B.ticket ? G.s.ai.diag.lvl : 2;
  if (B.ticket && lv < 1) return fbPush(0, 'AI 診斷助手未部署', '<p>要喺「AI」面板部署「診斷助手」先用得。練習枱可以免費試用。</p>');
  const rd = B.rd || {}, got = Object.keys(rd).filter(k => !/2$/.test(k) && S.probe[k]), all = faultsOf(B.P.mid), cand = all.filter(f => { const R = boardReads(f); return got.every(k => R[k] === rd[k]); });
  const left = Object.keys(S.probe).filter(k => got.indexOf(k) < 0 && B.P.tools.indexOf(S.probe[k][0]) >= 0); let best = null, bn = 1;
  left.forEach(k => { const n = new Set(cand.map(f => boardReads(f)[k])).size; if (n > bn) { bn = n; best = k; } });
  const err = Math.random() < [0.2, 0.2, 0.12, 0.06][lv], wrong = all.filter(f => cand.indexOf(f) < 0); B.aiUsed = (B.aiUsed || 0) + 1; B.mins += 0.5;
  let h = '<p class="q">你量咗 ' + got.length + ' 個讀數。</p>';
  if (!got.length) h += '<p>未有讀數，我冇嘢可以分析。建議先斷電量主電對地阻值，再量入電電壓。</p>';
  else if (err && wrong.length) { const w = wrong[Math.floor(Math.random() * wrong.length)]; h += '<p>綜合讀數，<b>最可能係「' + FAULTS[w].n + '」</b>，建議直接處理。</p>'; B.aiWrong = (B.aiWrong || 0) + 1; }
  else { h += '<p>同讀數吻合嘅可能性仲有 ' + cand.length + ' 個：' + cand.map(f => '「' + FAULTS[f].n + '」').join('、') + '。</p>' + (best ? '<p>建議下一步量 <b>' + (S.rn[best] || best) + '</b>：呢個讀數可以將以上可能性分開。</p>' : cand.length > 1 ? '<p>以你有嘅工具，再量都分唔開呢幾個，要靠經驗或者逐樣試。</p>' : '<p>讀數已經夠落判斷。</p>'); }
  h += '<p class="y">AI 只係按讀數推斷，冇親眼睇塊板，亦有機會講錯（呢個等級大約每 ' + Math.round(1 / [0.2, 0.2, 0.12, 0.06][lv]) + ' 次錯一次）。量度、焊接同最後判斷仍然要師傅做。</p>';
  fbPush(1, 'AI 診斷助手', h); B.fbMin = false; benchUI();
}
/* 結果畫面：呢類工作 AI 幫到乜、做唔到乜 */
const AINOTE = { phone: ['按型號同症狀報價、查料號同存貨、交機後自動跟進保養', '拆機、撬電池、貼膠，同埋判斷部機有冇入過水'], tablet: ['按型號報價、查料號同存貨、跟進保養', '拆屏、撬電池，同埋判斷塊屏仲用唔用得'], laptop: ['報價、對機款同料號、搵返螺絲位同拆機次序', '拆機、焊 USB-C、熨膠柱，同埋交機前逐項試'], pc: ['按預算配機、查相容性、寫報價單', '砌機、行線、聽異響搵問題'], board: ['按讀數收窄故障、查點位圖同時序、寫維修記錄', '量度、焊接、植錫，同埋判斷一粒零件抵唔抵換'], data: ['同客解釋方案同風險、整理救返嘅檔案清單', '決定通唔通電、開盤，同埋保證救唔救得返'] };
function aiNote() { const a = AINOTE[procCat(B.P.pid)]; return a ? '<div class="ainote"><p><b>呢類工作 AI 幫到：</b>' + a[0] + '。</p><p><b>AI 做唔到：</b>' + a[1] + '。</p>' + (B.aiUsed ? '<p>今次你問咗 AI ' + B.aiUsed + ' 次' + (B.aiWrong ? '，其中 ' + B.aiWrong + ' 次佢講錯咗（有冇發現？）' : '，今次冇講錯') + '。</p>' : '') + '</div>' : ''; }
/* 拆開先發現嘅第二個問題：按服務類別 */
const X2 = { phoneBasic: { job: 'water', n: '主板上面有入水痕跡同輕微腐蝕，建議加做進水清洗', add: 300 }, lapBasic: { job: 'clean', n: '風扇同散熱鰭片塞滿塵，散熱膏乾晒，建議加做清灰換散熱膏', add: 350 }, tablet: { job: 'tport', n: '尾插氧化發黑，遲早叉唔到電，建議一齊換', add: 350 } };
function x2Decide(how) {
  const t = B.ticket, x = t && t.x2; if (!x || x.st !== 'ask') return;
  if (how === 'yes' && Math.random() < 0.65) { x.st = 'yes'; t.price += x.add; oneOff(G.s, x.add, '加做：#' + t.id + ' ' + JOBN[x.job]); B.next = PROCS[x.job].name; B.x2msg = '客人同意加做，加收 ' + fmt$(x.add) + '。撳「繼續下一段」。'; glog('維修', '#' + t.id + ' ' + t.dev + '：拆開發現第二個問題，客人同意加做' + JOBN[x.job] + '。', 0); }
  else { if (how === 'yes') { x.st = 'declined'; B.x2msg = '同客講咗，客人話暫時唔做。你已經交代清楚，之後出事唔關你事。'; G.s.rep = clamp(G.s.rep + 0.1, 5, 98); } else { x.st = 'skip'; B.x2msg = '冇同客講，照原本張單交機。'; if (Math.random() < 0.3) { t.redo = 1; t.rc = 'x2'; } }
    const st = G.wst.owner; if (st && st.cur === t.id) st.cur = 0; finishTicket(t); }
  benchUI();
}
