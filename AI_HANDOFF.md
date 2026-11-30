# AI_HANDOFF：規則同陷阱

1. 全部 JS 係全域變數，`build.py` 按 `JS` 列表次序合併。唔好用全域 function 名做區域變數名。
2. 一次性收支一律經 `oneOff(s, 金額, 原因)`，`balance_test.js` 會對數。
3. 引擎唔可以掂 DOM，要喺 node 直接跑得。隨機數只可以用傳入嘅 `nz.r`，唔好用 `Math.random`。
4. 改任何數值之後跑 `balance_test.js`。AI 效果唔可以誇張：v0.1 試過令客量升七成，已調低。
5. 用 Python `str.replace` 改 code 之前要 assert 舊字串只出現一次。
6. 新樣式加喺 `p_new.css` 尾。顏色只用 `:root` token，深色淺色都要有。
7. 圖表配色：你間舖用 `--s1`（藍），隔籬舖用 `--s2`（橙），跌用 `--neg`。文字唔用系列色。
8. 全 AI 示範店用 `cfg.pre` 預先部署（冇建置費同磨合），其他開局用 `cfg.ai`。
9. 介面文字：香港粵語書面語、繁體、唔用 emoji，按鈕寫清楚撳咗會點。
10. 金錢以 `shopStep` 嘅週結果為準。工單只係顯示同落手做用；唔好喺 `tick` 入面直接加減現金，一次性收支用 `oneOff(G.s, …)`。
11. 主循環只有 `startLoop()` 一個。落手做期間 `clockLoop` 直接行 `benchUpdate` 然後 return，時間唔會郁；唔好用 `G.paused` 嚟鎖時間。
12. 落手做新程序：喺 `p_bench_procs.js` 寫回傳 `{tools, steps, traps}` 嘅函數（用 `ST.un/dr/c/bar/pry/q`）再喺 `PROCS` 登記；喺 `p_bench_models.js` 嘅 build 函數用 `bpart` `bscrew` `bflex` `bmark` 登記零件。判斷題第一個選項係正確答案（顯示時會打亂），選項字數相差唔可以多過 4，正確答案唔可以係唯一最長，`game_test.py` 會檢查。
13. 零件有 `cover`：冚住佢嘅零件未拆走就撳唔到。螺絲嘅透明點擊球只喺當前步驟要用嗰陣先有效，唔係會擋住下面嘅零件。
14. `bmove` 同一件零件只留最後一個動畫；一個步驟入面對同一件零件有兩個動作（例如 `home:lid,open:lid`）以最後嗰個為準。
15. 面板每 0.25 秒重畫一次，但 HTML 冇變就唔會重砌（`setHTML`、`UIC.panel`），滑鼠懸停先唔會閃。
16. Artifact 只可以由白名單 CDN 載入 script：three.js 用 cdnjs r128。本地測試用 `node_modules/three` 經 Playwright route 頂替。
17. `bscrew` 嘅 `y` 係螺絲所在表面嘅高度（函數自己加螺絲頭高度）。螺絲孔要跟零件移動就傳 `on: 零件id`，而且要喺嗰件零件 `bpart` 之後先叫 `bscrew`。
18. 落手做材質冇環境貼圖，`bmat` 將 `metalness` 打四折；直接寫高金屬度會變黑。
19. `B.dec` 嘅 id 有規矩：`dust_<零件id>`、`oldpaste_<零件id>`、`newpaste_<零件id>`，`barFx` 靠呢個搵。
20. 提示嘅綠光係寫入零件材質嘅 `emissive`，所以落手做每個 mesh 要用自己嘅材質（`bb`／`rb` 每次新開），唔好共用。
21. 加機型：`MODELS` 加參數 → `PROCS[pid].models` 加 id → `modelFor` 加機名對應 → 跑 `game_test.py`（會自動行新機型，要滿分）。
22. 貼圖用 `tex(key, …)` 快取；要重複鋪就用 `texRep` 開一個新 key，唔好直接改共用貼圖嘅 `repeat`。
23. 零件倉同引擎對數：入貨用 `oneOff` 扣錢；用一件存貨就 `G.s.oneoff += 成本`（因為引擎每週已經計零件成本）。改 `takePart` 或者 `orderStock` 要保持呢個對稱，唔係會計兩次或者計少咗。
24. 工單多咗 `wait`（等零件）狀態。凡係數「未完成嘅單」嘅地方（`loadOf`、`dismiss`、工單面板）都要包埋 `wait`。
25. 落手做嘅新件同舊件唔可以擺喺同一個位：舊件 `tray` 去 `old` 盤，新件喺 `new` 盤。換件一律用 `swap:零件:舊件裝飾:新件裝飾:換新外觀`（拆）加 `home:零件`（裝），等玩家裝新件時撳嘅係綠盤；唔好再用 `jump`。
26. 落手做左鍵有兩個用途：拖係移鏡頭，冇拖先係撳零件（`benchUp` → `benchAct`）。新加嘅互動要寫入 `benchAct`，唔好寫喺 `benchDown`，除非係要撳住嘅操作。
27. 螺絲唔可以擺喺會俾其他零件遮住嘅位。`game_test.py` 有「由預設鏡頭直望要見到」嘅檢查，新機型如果有疊埋嘅結構要加入去。
28. 機名、牌子、模型上面嘅字一律用虛構名（`DEVN` 頂有對照）。`modelFor`、`skuFor` 靠機名入面嘅字判斷（曉光、Mini、Book、烈焰、寫字樓），改名要一齊改。AI 工具名同資料來源保留真名。
29. 程序要嘅特別外觀（裂痕、銹蝕、另一套零件盤）用 `PROCS[pid].flags` 傳入，build 函數由 `P` 讀；唔好喺 build 函數判斷 `pid`。
30. 設備用 `eqOf(s)` 讀（會幫舊存檔補 `s.eq`），唔好直接讀 `s.tier`。服務接唔接到睇 `eqMissing(s, c)`。加新設備：`EQUIP` 加一項，再喺相關 `SVC[].need` 加 id。
31. 落手做程序唔使擔心工具架漏工具，`makeProc` 會補；但陷阱要用嘅工具（例如令玩家犯錯嘅工具）要自己寫入 `tools`。
32. 要喺換落嚟嘅舊件上面拆嘢再搬去新件（聽筒組件、指紋主鍵、NFC 貼片）：舊件用 `flip` 擱去紅盤，細零件一開始 `visible = false`，到時先 `show`；搬嘅時候用 `tray:細零件` 加 `shift:螺絲`，再用 `become` 將主零件換身去綠盤。
33. 用戶要求（11-15）：`HANDOFF.md` 係活文件，每次對話有改動都要更新，並且要求之後接手嘅 AI 照做。規則喺 `HANDOFF.md` 第 0 節，唔可以刪。
34. 工單用 `t.jobs`（陣列）表示要做邊幾樣；`t.sub` 只係細分代號（多項維修係 `combo`）。要知用咩零件一律用 `skusFor(t)`，要知落手做做邊段用 `handPlan(t)`／`handNext(t)`，唔好再用 `PROCS[t.sub]` 直接判斷。
35. 手提電腦專用零件 `par: 0`、`lap: 1`：唔備貨、唔入「全部補到安全量」、唔計「低存貨」。加新機款：`LAPS` 加一項，ABCD 殼會自動生成；通用零件就指去同一個 SKU id。
36. （v0.5.3 改）用戶試過固定流逝之後要求改返：店舖畫面有 1×、3×、10×、30× 同收工快轉；落手做期間時間停。`FLOW` 常數已經冇用。要略過時間用 `jumpToOpen()`，佢係逐分鐘 `tick(1)`，唔會跳過任何結算。
37. 次序數字一律用 `bnum`（唔做深度測試）；擺位要避開同組其他數字，`game_test.py` 會量距離。
38. 板級程序（`bdiag`、`hotair`、`bga`）嘅 `jobs` 參數係 `[故障代號]`，唔係工作清單；`makeProc` 見到程序有 `reads` 就唔會覆寫 `p.jobs`。加新故障：`FAULTS` 加一項（名要同其他故障字數相若，因為會做選擇題選項），`buildBoard` 嘅 `comps`／`pos`／`slot` 加零件，`genTickets` 加入抽選。
39. 儀器讀數一律用 `read:代號` 動作，數值寫喺程序嘅 `reads`，名寫喺 `READN`；唔好將讀數寫死喺步驟文字，玩家要靠讀數表判斷。
40. 細零件（電容、測試點）一定要包 `hitPad`，否則撳唔中。
41. `game_test.py` 唔加 `shots` 係快速模式（約三分鐘）；加 `shots` 要十幾分鐘，要用背景執行。
42. 自由量度步驟（`probe`）唔行一般嘅 `click` 邏輯；新加可以量嘅位要喺程序嘅 `probe` 表加一項，同時喺 `READN` 加名、`reads` 加數值、`NEED` 決定係咪必要。
43. `buildLaptop` 嘅 `P.cs` 模式會將 `i0` 之後加入 root 嘅所有物件搬入 `guts`；之後喺呢段加新零件，如果要喺 C 殼模式下單獨撳得到，要加入 `keep` 名單。
44. 同一張單嘅機底工作（C 殼、鍵盤、D 殼）要合埋一段做（`handPlan` 嘅 `bot`），唔好拆開兩段開兩次機底。
45. 主板係規格表驅動：加主板改 `BOARDS`，加故障改 `FAULTS`，唔好再喺 `buildBoard` 寫死某款板嘅零件。入電位一律叫 `jack`，要搬嘅零件 id 要同 `FAULTS[].part` 一致。
46. 主板內容可以參考真實電路圖嘅供電次序同網名（用戶要求），但唔好照抄某一款主板嘅圖紙、零件編號同點位圖；讀數標明係示意（`KNOWN_ISSUES` 第 59 條）。
47. `buildLaptop` 喺 `P.cs` 模式：要逐樣拆嘅零件一定要加入 `keep` 名單，所有螺絲亦會自動留喺外面；漏咗就會俾 `guts` 食埋，撳唔到。
48. 板級工單嘅修理段要睇設備（`handPlan` 入面 `can`）；加新修法程序要喺嗰度寫明要邊件設備。
49. 開蓋、清膠、貼膠一律用 `slide` 步驟，唔好再用 `pry` 黃點代替（用戶要求用滑鼠沿機邊劃）。新機型要喺 `setEdge` 設邊界同排線喺邊一邊。`slide` 步驟嘅 `tools` 係陣列，`makeProc` 會全部加入工具架。
50. 測試入面搵步驟唔好用「行幾多次 `benchAuto`」，要用步驟內容（`act` 或者 `txt`）定位，因為程序成日加步驟。Python 測試入面唔好用 `p`、`b` 做變數名（會冚咗 playwright 同瀏覽器物件）。
51. 每一步都要有「點解咁做」（`p_bench.js` `stepWhy`）。加新步驟、新工具、新量度點嗰陣要一齊補：步驟可以直接寫 `why`；量度點加入 `INFO`（五欄：名、佢係咩、點解要量、通常點解壞、讀數點睇），個別主板唔同就寫喺 `BOARDS[x].info`。測試會檢查全部步驟有解釋。
52. 可調電源嘅線係裝飾 `psuwire`，跟 `psuon` 一齊顯示／收起（`bact` 入面同步），終點係 `BOARDS[x].jack`。
53. 板級維修有「電路圖」掣（`p_bench.js` 尾 `SCH`、`SCH_PARTS`、`schHTML`）。加新主板要喺 `SCH` 加一份供電路徑（src／chain／bus／rows），`key` 要對返 `BOARDS[x].probe` 嘅讀數代號，測試點先會跟量度結果變色。
54. 植錫喺另一個工位（植錫台，塊板右邊）。換工位用動作 `cam:x:z:距離`，做完用 `cam:home` 返去。唔好將植錫網擺返落零件盤上面。
55. 桌面機機箱圍邊高度要高過顯示卡同電源線（而家 13.05），側板先冚得平；圍邊已經設成唔擋滑鼠點擊。
56. 手提主板嘅時序訊號同 v0.6 新故障係喺 `p_bench_procs.js` 最尾用程式加入 `BOARDS`／`FAULTS`（唔係寫喺原本個表）。加新主板想有時序，喺嗰段 call `add()`，再喺 `SCH` 加供電路徑。
57. 熱風槍換零件用 `heat` 步驟，拖錫用 `slide` 嘅 `wick`；唔好再用進度條（用戶要求手感唔好淨係進度條）。BGA 返修台係機器行溫度曲線，暫時保留進度條。
58. 有隨機步驟（底膠斷唔斷）：測試唔好寫死步驟數目，要用內容搵步驟。加故障之後要改測試入面嘅故障總數（而家 21 個故障、15 個有維修程序）。
59. 上網核對過嘅數要喺 `docs/GAME_DATA.md` 記低來源；核對唔到嘅要喺 KNOWN_ISSUES 講明。
60. 次序數字 `bnum(txt, x, y, z, sid)` 一定要傳螺絲 id；顯示由 `numSync` 管（只喺當前步驟包含嗰粒螺絲先出現）。唔好自己設 `visible`。
61. 資料救援係七個獨立程序（`drbad`…`drtf`），唔好再整一個隨機情況嘅總程序。加新情況：`dataRec` 加分支、`PROCS` 加項、`DRSC` 加對照、`SUBS.data` 加一行、`genTickets` 嘅 `DRX` 加裝置名規則。
62. 螺絲孔屬於邊件零件就要用 `bscrew(…, { on: '零件id' })` 掛上去（零件要先 `bpart`），零件搬走個孔先會跟住走。
63. `lapopen` 機型有 `glue` 就係薄邊框膠黐做法（冇 s1–s4 螺絲，有 `strip1`／`strip2` 拉膠同 `B.edge`）；寫陷阱或者步驟唔好假設一定有屏耳螺絲。
64. 做啱／做錯嘅說明一律用 `fbPush`（左下角面板，唔會自動消失）。`benchSay` 只用嚟做輕微提醒；唔好再用佢顯示判斷題原因。
65. 手提電腦加新零件維修項目：`LPN` 加名、`lapPart` 加分支、`buildLaptop` 嘅 `if (lp)` 加模型同 `SW` 對照、`PROCS` 註冊嗰段加工時、`SUBS.lapBasic` 加比例（合共要等於 1）、`LAPP` 加價。新件一定要經 `swap:` 由綠盤攞。
66. `ST.pry` 可以用 `Object.assign(ST.pry(ids, txt), { tool: 'blade' })` 指定工具（預設撬片）。
67. 套路一定係玩家自己揀（`t.scam` 未定先出掣），唔可以自動觸發；後果喺 `scamSettle`。加新套路只改 `SCAMS`。金額同機率要標明係示範估算。
68. 判斷題選項字數規則（相差 ≤4、正確答案唔可以係唯一最長）用 JavaScript 嘅 `.length` 計，空格同英文字母都計一個字。
69. 加新程序之後要確認：`procCat(k)` 分到啱嘅練習枱分類、`procWage(k)` 大過 0（`WAGE` 或者 `LAPP` 有價）。測試會檢查。工錢係示範估算，要標明。
70. 每個程序最後會自動加 `check` 步驟（`makeProc`）。寫測試或者截圖唔好假設最後一步係維修動作。新類別要喺 `CHK` 加測試項目。
71. 加新細項服務（`SUBS`）之後：`skusFor` 要對返零件、`modelFor` 要有機型、`procCat`／`WAGE` 要有分類同工錢。工單價會自動校到同引擎類別價一致，唔好自己再乘。
72. 桌面機程序要用砌好嘅機就加旗 `built: 1`（零件喺位、線插晒）；平板要換零件就加 `tb`。新件一定要經 `swap:` 由綠盤攞。
73. 講價、返修、套路嘅錢一律用 `oneOff` 入帳，唔好改引擎每星期公式。機率同金額要標明係遊戲設定。
74. 由介面入落手做一律用 `handGo(pid, ticket, mid, jobs)`（會先彈安全聲明），唔好直接叫 `benchStart`。聲明第一句「此為虛擬演示，非真實作業環境。請勿在沒有相關資質的人士陪同下…」係用戶指定字眼，唔好改走。加新程序要喺 `handWarn` 補返對應風險。
75. 測試開頭設咗 `window.NOPOP = true`（唔彈安全聲明同講價窗）；要測彈窗就暫時設返 false。
76. 主板每粒零件底下有焊盤貼圖（`padTex`），零件拎走要見到；加新外形要喺 `padTex` 加畫法。
77. v0.9 拆咗檔：改價錢、工錢、套路、客人類型去 `p_prices.js`；時序同新故障去 `p_procs_seq.js`；手提電腦零件維修去 `p_procs_laptop.js`；平板同桌面機去 `p_procs_tabpc.js`；電路圖去 `p_bench_schem.js`；溫度曲線去 `p_bench_prof.js`；AI 診斷同第二個問題去 `p_bench_ai.js`。新檔案要加入 `build.py` 嘅 `JS` 清單，次序要喺佢用到嘅檔案之後。唔好再喺舊檔案尾追加大段新功能。
78. 用程式搬代碼之前要先存低原文；唔好用「搵到就剪」嘅做法連續剪幾段（v0.9 試過剪咗一段冇寫返，要由補丁檔還原）。
79. AI 相關功能要同 `G.s.ai[部門].lvl` 掛鈎（`diag`、`reply`、`parts`），並且一定要有「會錯」同「做唔到乜」嘅表達。出錯率係遊戲設定，要標明。
80. 改 `LAPP` 或者 `SUBS` 比例之後，要確認 `catMul(類別)` 仍然接近 1（測試會查手提電腦同資料救援）；唔係嘅話價目表同工單價會偏離你寫嘅數。改引擎類別價要跑 `tests/balance_test.js`。
81. `stepWhy` 唔可以回傳空白或者 undefined（測試會查）；`slide` 用咗 `label` 或者新模式要補對應解釋。
82. v1.0 經營層日常全部喺 `src/p_life.js`。每週一由 `startWeek` 叫 `lifeWeekBefore`（shopStep 之前）同 `lifeWeekAfter`（開單之後）；唔好將呢啲邏輯塞返入 `p_core.js`。
83. 要玩家揀嘢嘅彈窗一律用 `popPush(k, d)` 排隊，喺 `POPR` 加渲染；按鈕用 `popOk` 收（會恢復暫停前狀態）。唔好直接 `modal()` 疊彈窗。
84. 事件效果用 `addEff(k, v, weeks)` 改 `s.mod`（weeks 0 即永久），唔好直接改 `G.s.mod`（每週會由 `effApply` 重算）。
85. 引擎嘅 `learnTax`、`effH`、`p.train` 會影響平衡測試，改完要跑 `tests/balance_test.js`。
86. AI 帳單每一行都要講得出點計（時薪、攤分週數）；新嘅 AI 損失用 `aiLoss(k, amt)` 記，並喺 `AILN` 加名。
87. v1.1 畫風定咗做「溫馨低多邊形」：暖色（杏、木、米白）、多面體用 `GEOs('ico'|'dod'|'cone4'|'cyl6'|'pot')` 加 `poly()`，唔好再加冷灰藍色嘅大面積物件。人物一律用 `makeFig(shirt, apron, o)`，店主用 `ownerFig()`；新加人物唔好直接砌方塊。
88. `makeFig` 用全域計數 `FIGN` 做隨機種子，所以加減人物會令後面人嘅髮型膚色變，唔影響玩法。新貼圖用 `TEXC` 或 `FACE` 快取，唔好每次 `buildShop` 都新造。
89. 鄰舖一律用 `shopFace(nb, w, seed)`（本地座標門口 z=0、舖內 z<0、出街擺設只放 z 0 至 0.9，客人行 z≈1.4）。加新舖種：`NEIGH` 加名同顏色、`SHOPIN` 加內牆色、`SHOPB` 加一個擺設函數。貨架用 `goods()`（一個盒加貼圖），唔好逐件砌貨品，對面街有二十幾間舖，mesh 數會爆。
90. `W3.lamps` 喺 `buildShop` 開頭會截返去街景嗰批（`W3.nStreetLamps`），`W3.poles` 同理；新加要夜晚着燈嘅材質照 push 入 `W3.lamps` 就得。
91. 3D 場景鏡頭 near 0.3、far 400，兩個面相距少過約 2 厘米就會閃（z-fighting）。貼牆嘅平面至少離牆 3 厘米；兩個盒唔好有同一個位置嘅面（例如門柱內面同側牆面、門柱頂同捲閘箱）。傾斜物件（A 字牌）改完要截圖睇方向。
92. AI 崗位而家有八個。加崗位要改：`p_depts.js`（`DEPTS`）、`p_engine.js` `shopStep`（效果、`adm`／`adm0`、`admLoad` 兩條加總）、`loadGame` 會自動補舊存檔；如果唔係慳工時而係加收入，要喺 `hist` 記返收入（例如 `socGP`）再喺 `aiBill` 加一行，否則帳單會當佢淨係蝕錢。總覽工時欄喺 `p_ui.js` `PBODY.ai`。
93. `social` 嘅 `adm0` 係「同樣產出全人手做要幾耐」（`hrs0`），唔係「冇做」；所以 L1 慳 0 個鐘，L2、L3 先有慳。
94. 崗位而家十六個，`DEPTS` 次序要按組排（慳時間 → `earn` → `cut`），AI 總覽靠次序出分組標題。改次序會改 AI 出錯嘅隨機次序，平衡數字會郁少少。
95. 新生意崗位（`resale`、`b2b`、`remote`）會加 `needH`，即係搶師傅時間；加新嘅賺錢崗位記住寫入 `earn`（`hist.earn[id]`）同帳單 `EARNN`，慳成本寫入 `cut` 同 `CUTN`，否則帳單只見月費唔見效益。
96. 引擎入面讀崗位一律用 `lvx(s, id, arr)`／`lvlOf(s, id)`，唔好直接 `s.ai[id].lvl`，因為沙盒同舊存檔可能冇新崗位。
97. `p_biz.js` 要喺所有落手做檔案之後載入（佢會加 `PROCS`、`CHK`、`WAGE`），亦要喺 `p_ui.js` 之前。佢會將對手事件 push 入 `EVENTS`（`cond` 永遠 false，只由 `compWeek` 彈）。
98. 新生意工單有 `biz: 1`：`finishTicket` 直接 `bizDone`（唔使取機）；`noCust` 唔出 3D 客人；`scamsFor` 回傳空。新加類別（`resale`、`remote`、`b2b`、`sale`）唔喺 `SVC`，用 `SVC.find` 嘅地方要處理搵唔到。
99. 貨架上 `eng: 1` 嘅貨（客人賣畀你嘅回收機）錢已經喺引擎計咗，賣出唔好再 `oneOff`；只有自己入貨同砌機（`eng: 0`）賣出先入帳。
100. AI 顧問每週只計一次（`G.advW`），部署之後要設 `G.advW = -1` 先會重計。佢用 `JSON` 複製 `G.s`，所以引擎狀態入面唔可以有 function。
101. 示範模式用 `setInterval`（`SHOWT`），期間 `window.NOPOP = true`；`showStop` 一定要清返。測試入面每步前設 `G.showHold = 0`。
102. v1.6 起全場燈光係中性白（用戶 11-19 叫取消暖光濾鏡）；唔好再將天色、霧、燈光改返杏色或者橙色。大廈一律用 `bldMats(wall, band, seed, w, h, d)`，高度用 3 米一層嘅倍數，貼圖 repeat 係 `w/8`、`h/12`。

103. v1.6.1 `p_panels.js` 喺 `p_ui.js` 之後載入，覆寫 `PBODY.ai`、`PDEF.ai.subs`，加 `PDEF.biz`、`PBODY.biz`、`ACT.goto`。舊 AI 詳情頁仍然係 `p_ui.js` 入面嘅版本（存咗喺 `PBODY_AI0`）。AI 子頁 id 有 `save` `earn` `cut` `advice`，唔好用嚟做崗位 id。
104. 生意面板子頁 `b2b` `remote` `retail` 同崗位 id 同名；`ACT.sub` 只會喺嗰個面板嘅 `subs()` 有呢個 id 先放行。要由其他面板跳去 AI 崗位，用 `data-act="goto" data-v="崗位id"`。
105. `bldFade` 每格改大廈物料透明度；新加大廈一定要用 `bldReg` 登記（`W3.bldS` 街景，`W3.bldN` 隔籬舖，`buildShop` 開頭會清 `W3.bldN`），物料要每棟獨立，唔好幾棟共用同一個 material，否則一棟透明全部透明。
106. 回收評級題同測試清單按機種（`GRADEQ`、`RCCHK`）。桌面機冇電池，唔好再出電池題；遙距支援冇落手做，唔好加返 `PROCS.rmt`。
107. v1.6.2 `deployAI` 可以由任何級數直接跳去目標級：週數＝`levels[目標-1].wk + (目標 - 而家 - 1)`，建置費用 `buildCost` 加總。`advise()` 每個崗位回傳 `opts`（每級結果）、`lvl`（12 週最抵）、`longLvl`（每月最高）、`cur`；示範模式同總覽都用 `x.lvl`。
108. 面板顏色一律用 `base.css` 變數（`--panel` `--panel2` `--ink` `--line` 等）；深色模式用 `:root[data-theme="dark"]`，唔好寫死淺色底。
109. 全部 `src/*.js` 合併成一個 script，頂層 function 同名會靜靜雞覆蓋（v1.6.1 `aiFee` 就係咁出事）。新函數要用獨特名，測試會查重複。
110. v1.6.3 一次性收支：一定要經 `oneOff(s, amt, 字眼)`，佢會按字眼分類入 `s.ooBy`；直接改 `s.oneoff` 要同時 `ooAdd`。`p_fin.js` 讀 `hist.ooBy`、`revBy`、`cost`。
111. v1.6.4 `skuPar(id)` 對機款零件（`lap: 1`）回傳 `lapPar(id)`（L3、有開、四週需求 ≥ 2 先大過 0），所以 `restockAll`、`restockCost` 會包埋機款零件。`preOrder` 落嘅單有 `tid` 同 `pre: 1`，唔畀錢（同幫單訂一樣）。需求喺 `takePart` 第一次問料時記。
112. v1.6.5 客人講價：`tick` 設 `t.hag = 1` 之後叫 `hagAuto(t)`；有策略就即刻 `hagRun`（內部叫 `haggle`），冇（「每次問我」）先入 `G.hagQ` 彈窗。測試要彈窗就將策略設做 `ask` 或者直接推 `G.hagQ`。`p_strat.js` 包咗 `ACT.hag`、`ACT.hagDo`、`PDEF.money.subs`、`PBODY.money`，載入次序要喺 `p_fin.js` 之後。
113. v1.7.0 `p_space.js`、`p_owner.js`、`p_market.js` 用「重新賦值」包住全域函數：`orderStock`、`buyLot`、`buyBuild`、`hire`、`startWeek`、`shelfWeek`、`saleHTML`。新功能要喺呢啲函數做嘢，記住佢哋已經被包過幾層（`startWeek`：市場 → 舖位 → 原版 → 小金庫）。
114. v1.7.0 引擎 `shopStep` 開頭 `sc` 會合併 `s.loc`（租金、人流、水電、保險）；新加嘅開局欄位如果要跟搬舖變，要放入 `LOCS` 同 `spaceWeek`。`s.crowd`（扣體驗分）同 `s.dispF`（配件收入倍數）由遊戲層每週寫入，沙盒同平衡測試冇呢兩個值（當 0 同 1）。
115. v1.7.0 倉位：所有自己入嘅貨都要經 `roomFor`；幫客人訂嘅零件（有 `tid`）唔計。新加貨品要喺 `skuSz` 或者 `DEVSZ` 定大細。
116. v1.7.1 陰影：新加嘅 3D 嘢要叫 `shadowize(group)`；大過 5.5 米嘅嘢唔投影。改陰影相機範圍要 `updateProjectionMatrix()`。`renderer.shadowMap.autoUpdate = false`，`update3D` 每三格設 `needsUpdate`。夜晚光係貼地加法平面（`lightPool`），唔好用大量真點光源（Lambert 逐頂點計，太多燈會慢）。
117. v1.7.2 夜景光：光池透明度上限 0.72（測試會查），唔好再調返刺眼。功能靠某個 AI 崗位等級嘅，介面要寫明崗位名同級數，並喺嗰度放升級掣（參考 `partsAIBox`）。
118. v1.7.3 `p_reorg.js` 喺 `p_market.js` 之後載入，再包一次 `skuPar`、`saleHTML`、`bzFlow`、`bzRepair` 等五個 `bz*`、`PDEF.money.subs`、`PDEF.biz.subs`、`PBODY.biz`、`PBODY.stock`。改呢啲功能要睇最後嗰層。`skuPar` 而家跟 `G.stockTgt`；要原本建議數用 `skuSug`。
119. v1.7.3 經營策略、對手、隔籬舖已搬去生意面板（`biz:ops`、`biz:rival`）；財務只留 `week,month,cash,purse,ai,year`（測試會查）。新加錢以外嘅分析放生意面板。
120. v1.7.3 成本分攤：新加開支項目要喺 `bizAlloc` 歸類（人工、零件、舖租水電、AI、其他），否則測試「攤分成本加埋等於總開支」會失敗。新加收入線要加入 `STRM` 同 `bizAlloc` 嘅 `hrs`、`rev`。
121. v1.7.4 店舖鏡頭：輸入同其他代碼只改 `W3.c`（目標），`update3D` 用 `camSmooth` 追成 `W3.cv` 再擺鏡頭；要即時跳位就同時改 `W3.cv`（或者設 `W3.cv = null`）。改範圍改 `CAMLIM`，加大範圍之前要確認後排大廈同霧仲遮得住地圖邊。
122. v1.7.4 `bldFade` 而家有三個登記表：`W3.bldS`（對面）、`W3.bldN`（我哋嗰排，`near` 係舖頭附近、`own` 係自己樓上）、`W3.bldB`（後排，`back`，擋住就收起）。`fade` 0 正常、1 半透明、2 收起。新加大廈要用 `bldReg` 登記。
123. v1.7.4 左下角唔再有獨立行政行；行政點攤要同引擎 `shopStep` 一致（前台先做，`admCap` 為上限，餘數老闆頂）。改引擎嘅行政算法要同時改 `admSplit`。
124. v1.7.5 `buildShop` 開頭重設 `W3.cutObjs`／`W3.cutLow`；要隨「招牌同右牆」收起嘅物件就 push 入 `cutObjs`（收起時顯示嘅替代物件入 `cutLow`）。喺佢哋之前建嘅物件唔可以用呢兩個陣列。
125. v1.7.5 分紅由 `purseWeek` → `divWeek` 每週一檢查；`P.divM` 記住分過邊個月，唔好喺其他地方再提款入小金庫，否則「累計分紅」會混埋。疊放嘅薄片（地台、坑渠、貼紙）頂面同底面唔可以同一高度，最少差 1 毫米。
126. v1.7.5 圖表類別色用 `YCOL`（固定次序，已跑配色檢查）；新圖表要加類別就跟住次序揀，唔好用灰色做主色，每塊都要有文字標籤。
127. v1.7.6 舖頭左牆已經冇窗：`W3.winGlow`、`W3.sunPatch` 係 null，用之前要檢查。左牆由前至後：價目燈箱、AI 牌（高位）、等候椅（矮位，z −2.35 起）、零件櫃。加擺設前先睇呢個次序，唔好穿模。
128. v1.7.6 新雜務要計工時就學迷你倉：喺 `spaceWeek`（`shopStep` 之前）寫 `s.xxxH`、`s.xxxTo`，引擎按 `adm`（行政）、`owner`、`tech` 三種扣；左下角 `hudHours` 加一段顯示。
129. v1.7.7 `p_real.js` 喺最外層包住 `assign` `finishTicket` `storeUsed` `skuCost` `orderStock` `stockTick` `takePart` `bizTickets` `buyLot` `bizDone` `genTickets` `isOpenDay` `update3D` `startWeek` `stratHTML` `invHTML` `bzRepair`。改呢啲 function 要記得最後生效係 `p_real.js` 嗰層。
130. v1.7.7 新事件要有變化：`t` 寫成 function，用 `rlV(id, 版本數)` 揀版本（同一週固定），`cond` 加 `rlGap(id, 週數)` 避免連續出。每個選擇一定要 return 一句非空字（測試會查）。
131. v1.7.7 工單新狀態 `quote`（等客覆）；`decl`（唔整只收檢查費）、`nc`（冇人取）係旗號。加新狀態要喺 `STN` 加中文名。
132. v1.7.8 車同行人由 `trafficStep` 每格畫面推動（喺 `update3D` 叫）。新加車要喺 `userData` 寫 `dir` `v` `vmax` `half` `kind`；改燈號周期改 `SIG.cyc`，停車線同斑馬線位置要同 `zebra(g, -13.3, -8.3)` 一致。
133. v1.7.8 模型兩個面唔可以同一個平面（例如柱嘅前面同玻璃前面），會閃；薄件要凸出最少 2 厘米。
134. v1.7.9 人物：`makeFig(衫色, 圍裙色, o)` 嘅 `o` 有 `hair` `hair2` `style` `eye` `glasses` `ribbon` `skirt` `stripe` `belt` `tie` `legs` `socks` `sockStripe` `shoe` `skin` `earring`。郁動靠 `f.lleg` `f.rleg` `f.larm` `f.rarm`（髖 0.4 米、膊頭 0.7 米），頭中心 1.04 米。改比例要同時睇工作枱、櫃枱、客人拎機（`c.item` y 0.55）。
135. v1.8.1 店主係 `ownerFig()`（普通男性，`male: 1`）；用戶參考角色係 `refGirlFig()`，未用。`makeFig` 嘅 `o.male` 會換男仔眼同短鬢髮。
136. v1.8.2 示範模式（`G.show`）期間 `popPush` 唔會排隊：事件交 `showEvent` 即時揀，其他彈窗丟棄。新加彈窗類型如果示範時要顯示，要喺 `p_real.js` 嗰個 `popPush` 包層處理。
137. v1.8.3 主選單由 `p_real.js` 嘅 `showTitle`／`titleRender` 畫（`p_ui.js` 舊版已被覆寫）。加開局要喺 `SCEN`、`GOALS`、`TDIFF` 三度加。
138. v1.8.4 新音效：檔案放 `src/sound/`（MP3），喺 `SND` 加名，用 `sfx(名)`（店舖聲用 `sfxShop`，會避開快進同落手做）。唔好喺 `renderGameUI` 或者每格畫面嘅地方叫 `sfx`。發佈 Artifact 要連 `sound/` 一齊上載，否則冇聲。
139. v1.8.8 手提電腦 C 殼模式（`P.cs`）有顯示屏組件 `lid` 擱喺機後面，C 殼同 D 殼零件盤（`zC` `zD`）因此後移。`buildLaptop` 新加嘅零件如果唔想俾 `guts` 收埋，要喺 `guts` 嗰段之後先加（或者加入 `keep`）。屏線同天線屬於個屏：換 C 殼時跟 `lid` 收埋，淨換鍵盤時跟 `guts` 收埋。
140. v1.8.9 `TKMODE` 係全域旗，只可以喺 `startWeek` 計 `G.s` 嗰下開（用 try/finally 關返）。其他地方叫 `shopStep`（隔籬舖、顧問、沙盒、平衡測試）一定係 `TKMODE=false`，即係有產能上限。新加工單狀態要喺 `STN` 加名，`genTickets` 尾嘅清理（`done`、`gone`）要包埋。改工單工時要用 `tkHrs`，改人手速度要經 `wRate`。
141. v1.8.9 介面圖層：3D 畫面（`#cv`）→ 收錢數字（`#poplayer` 2）→ HUD（3）→ 面板（4）→ 主選單（5）→ 落手做（6）→ 提示（7）→ 彈窗（8）。新嘅浮動數字或者特效要喺 HUD 後面就用 2。
142. v1.9.0 `orderStock` 有三層包（`p_stock` 本身 → `p_space` 倉位 → `p_real` 渠道），外層會用 `auto=true` 叫內層，所以內層唔好靠 `auto` 決定出唔出提示：失敗原因寫入 `G._buyWhy`，由 `ACT` 顯示。要顯示價錢用 `skuBuyCost`（連渠道），`skuCost` 係底價。
143. v1.9.1 倉位有三個數：`storePhys`（實際）、`storeIn`（在途）、`storeUsed`＝`storeProj`（到貨時估計，入貨同減位都用佢）。有新嘢佔倉位（例如新類貨品），加入 `storeOther`，唔好再喺其他檔包 `storeUsed`（v1.9.1 之前 `p_real.js` 咁做過，令倉位條同實際唔夾）。零件入貨用 `roomForSku(id, qty)`；整機入貨用 `roomFor(格數)`。
144. v1.9.2 `workers()` 只係有師傅工位嘅人（老闆、師傅、上門），3D 工作枱同舖位計數都用佢；做工單要用 `tkWorkers()`（加埋前台兼維修 `fixers()`）。前台兼維修係 `role: 'admin'` 加 `fix: 1`，速度由 `hist.tk.fix`（做完行政剩低嘅鐘 × 0.7）攤。轉做全職師傅（`role: 'tech'`）之前一定要查有冇空工位。
145. v1.9.3 工錢（`WAGE`、`LAPP[k][0]`）要守用戶規定：平均約 $300、最多約 $500（BGA）。工單價會用 `catMul` 校返去 `SVC[].price`，所以改工錢要同時睇返類別價，唔係改咗都唔會反映喺工單。
146. v1.9.4 C 殼模式（`cs`）入面：喺 `guts` 分組之前加嘅零件，如果唔喺 `keep` 清單就會俾主板一組收埋。屬於其他零件嘅線（喇叭線、觸控板排線）要加入 `keep`；插座裝飾（`sock_*`）留畀 `guts` 收，跟主板郁。查插頭會唔會俾嘢遮，用鏡頭射線（`B.ray.intersectObjects(B.pickables)`）睇第一個中嘅零件，唔好淨係用包圍盒。
147. v1.9.5 `OPEN` `CLOSE` 而家係 `let`，由 `applyHours()` 跟 `G.hrs` 設定（星期一 `shApply`、讀檔）。唔好再當佢係固定 11:00／20:00；新代碼要用變數。`p.h` 每個星期一會俾排班覆寫（`shHours(p.sh)`），要改人手時數請改 `p.sh` 同 `p.h0`，唔好直接改 `p.h`。引擎用 `s.ownerH`（冇就用開局 `owner.h`）。
148. v1.9.5 遊戲入面人手只喺自己更入面做嘢（`onShift`）；新加嘅『人喺唔喺度』判斷要經 `offNow`／`isAbsent`／`onShift`。
149. v1.9.6 介面有「有條件先出」嘅掣（例如還原、取消）同會連撳嘅掣放埋一齊，條件唔成立時要放隱形佔位（`visibility:hidden`、`pointer-events:none`、`disabled`），唔好令其他掣郁位。
150. v1.9.8 查口碑點解升跌：喺頁面用 `Object.defineProperty(G.s, 'rep', {set})` 記低每次改動嘅呼叫位置（測試腳本做法見 CHANGELOG v1.9.8），唔好靠估。新加扣口碑嘅地方要諗清楚頻率，一張單一次 −0.2 一個星期幾十次就會壓死條線。
151. v1.9.8 揀下一張單一律用 `tkPick`（有優先次序），唔好再用 `G.tickets.find` 攞第一張。
152. v1.9.10 事件、日誌、示範字幕、彈窗唔寫具體 AI 名（Claude、ChatGPT 等），用「AI 模型服務」「AI 供應商」；AI 面板工具清單（`p_depts.js`）先保留真名。測試段 v1.9.10 會查 `EVENTS` 同 `CEV`。
153. v1.9.10 趕時間客講好取機時間一律用 `tkPromise(t)`；任何令單由其他狀態（例如 `quote`）返去 `queue` 嘅新路徑都要叫佢，唔係會當遲咗扣口碑。
154. v1.9.11 新客派單後 `qwTell` 可能將張單即刻變 `gone`（`t.pass`）；`assign` 之後要用 `t.st` 嘅代碼要先查佢仲係唔係 `queue`。測試要預計 `assign` 結果嘅，先設 `G.qWarn='0'`。
155. v1.9.11 派人設定放員工面板（子頁 `chores`），唔好再擺返舖位規劃；新嘅人手雜務設定都放員工面板。
156. v1.9.12 士氣係每人一個（`p.mood`），全店 `G.morale` 只係平均。事件想改全店士氣可以照舊加減 `G.morale`，`morSync` 會平均分落每個人；想改某個人就直接改 `p.mood`。唔好再加新嘅全店士氣公式。
157. v1.9.12 `isOpenDay(d)` 同時用嚟問「星期幾開唔開」（d 係 0 至 6）同「某一日開唔開」；所以假期只喺 d ≥ 7 先計。加按日子計嘅休息，要守呢條。
158. v1.9.12 特質效果一開始就生效，介面先收埋；任何顯示特質名嘅地方（包括士氣拆解）都要用 `trSeen`／`trL`，唔好劇透。
159. v1.9.12 3D 員工顯示一律用 `onShift(id) && !offNow(id)`（`p_people.js` 尾）；新加嘅「唔喺度」原因加入 `offNow`。
160. v1.9.13 `ACT` 同頂層函數名全域共用：加新掣前先 grep 有冇同名（v1.9.13 第一版 `bulkHTML`、`ACT.bulkGo` 撞咗 `p_reorg.js`，零件統一改目標壞咗）。測試會查重複函數名，但唔會查 `ACT` 同名覆寫。
161. v1.9.13 測試入面自己 push 嘅員工，要寫死 `tr`（特質），唔係會隨機抽中「鍾意學嘢」等，令培訓週數之類嘅測試偶然失敗。
162. v1.9.14 櫃枱彈字一律用 `popAt(字, class, 左右偏移, 上下偏移)`；新一種彈字要揀唔同偏移，唔好同收錢數字疊埋。
163. v1.9.14 項目喺 GitHub `kenteechow/Ai-repairshop`（main）。每版：本地 `/home/claude/repairshop` 改好、測試過，抄去 clone（唔抄 `shots/`、`.git`、zip），commit 再推。
164. v1.9.15 揀下一張單一律用 `tkPick(wid)`（跟 `ordMode`）；幫手做用 `tkSteal`，排序用 `tkSortW(wid)`；估時間用 `tkPrioW(t, wid)`。唔好再直接用 `tkPrio` 比較散客同商單。
165. v1.9.16 星期幾開舖用 `G.openW`（7 個 0/1，星期一至日），`G.days` 只係日數（舊碼同 `seatNeed` 用）。唔好再用 `G.days === 7` 判斷星期日開唔開，用 `isOpenDay(d)` 或者 `openW()`。個人返工日 `sh.wd` 有就用，冇就自動錯開（`sh.dw`）。
166. 每版更新網站：將 `dist/` 全部（連 `sound/`）抄去 `gh-pages` 分支根目錄（保留 `.nojekyll`）再推。
167. v1.9.17 盈虧（年結、每月經營、分紅）一律唔計 `ooBy.owner`（老闆注資同分紅）。加新嘅舖頭同小金庫之間轉錢，用「老闆注資／老闆提款」字眼，`ooCat` 先會分去 `owner`。
168. v1.9.17 對照店要同你一樣、只係冇 AI：加新嘅非 AI 經營設定（引擎讀 `s.xxx` 嗰種），記得加入 `p_compare.js` `SHM`；加新嘅非 AI 一次性開支類別，考慮對照店要唔要照畀。
169. v1.9.18 新文字照寫粵語書面語；`p_lang.js` 會喺畫面轉。想英文模式都譯到，將常用嘅短字串加入 `EN`（整句完全相同先中），帶數字嘅格式加 `EN_RE`。繁體中文轉換錯，就喺 `YUE2ZH` 加保護詞（同字對同字）或者更長嘅詞。唔好喺 canvas 貼圖以外嘅地方繞過 DOM 寫字（例如直接畫落 canvas），否則唔會被翻譯。
170. v1.9.19 `ACT.settings` 有三個版本：主選單（`MODE !== 'game'`，淨係語言同聲音）、落手做（繼續／放棄）、遊戲（繼續、存檔等）。加新設定項目，用包 `ACT.settings` 再 append 入 `#modal .mbox` 嘅做法，三個版本都會有。
171. v1.9.20 設定入面嘅拉條（`input[type=range]`）唔好用 `data-act` 掣嗰套：撳掣會叫 `ACT.settings()` 重砌成個彈窗，拉緊條棒會斷。用 `document` 嘅 `input`／`change` 事件，只改旁邊嘅數字。
172. v1.9.21 由倉拎走零件（捨棄、退貨）一律經 `dropDo`／`dropTake`，要同時處理 `s.bad`（唔可以多過 `s.q`）；退款用 `oneOff(G.s, +金額, '入貨退款…')`（字眼有「入貨」先入 stock 類）。入貨成本已經喺落單時扣咗，捨棄唔使再扣。取消單只可以郁冇 `tid`、冇 `pre` 嘅單。
173. v1.9.22 新加一個會令 `t.redo = 1` 嘅地方，要同時設 `t.rc`（原因代號，見 `p_quality.js` `RCN`），唔係返修頁會當「其他」。加 AI 崗位要記得：測試 `DEPTS.length`、`CUTN`／`EARNN` 帳單名、引擎 `adm`／`adm0`（如果有行政工時）。
