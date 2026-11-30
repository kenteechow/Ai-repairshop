# ARCHITECTURE

配合 `HANDOFF.md` 第 4 至 6 節睇。呢度寫得細啲。

## 建置

`build.py` 讀 `src/shell.html`，將 `/*CSS*/` 換成 `base.css + p_new.css`，`/*JS*/` 換成 `JS` 列表入面嘅檔案（按次序），輸出 `dist/index.html` 同 `dist/standalone.html`。three.js 由 cdnjs r128 載入（Artifact 嘅 CSP 只准白名單 CDN）。所有 JS 喺同一個 `<script>`，全部係全域變數，冇模組系統。

## 引擎（p_engine.js）

`shopStep(s, nz)` 一次推一週，`nz = {d: 客量隨機倍數, r: 隨機函數}`。分 15 段：

1. 查詢 = 新客（地點客流 × 季節 × 口碑）＋ 熟客回頭（名單 × 體驗分 × 跟進率）
2. 回覆等候（睇行政有幾忙同「覆」崗位等級）→ 報價轉化
3. 約咗唔嚟（「排」崗位減少，L2 起有補位）
4. 檢查後同意維修（「診」崗位少少提升）
5. 按 `SVC` 比重分類；工具級數唔夠或者冇人識做嘅類別推走；等零件流失（「料」崗位減少）
6. 行政工時：每個崗位 = 工作量 × `keep` 比例（AI 之後）
7. 人手：行政先由前台做，做唔晒老闆頂，再唔夠師傅放低手上嘢去做（有打斷損失）
8. 維修工時需求對比師傅產能，計完成比例 `f`
9. 完成、收入、零件成本；板級單有失敗率
10. 保養期返修（零件等級 ＋ 錯判率）
11. AI 出錯（L2 起；冇審核多好多；資料差多啲；磨合期多啲）
12. 客人體驗分 → 口碑 → 熟客名單
13. 每週開支（13 類）
14. 人手自動調整（只限沙盒 `staffing:'adjust'` 同隔籬舖 `'hire'`；遊戲入面玩家用 `'keep'`）
15. 年結：核數費同利得稅

AI 相關：`deployAI` 扣建置費同排期；到期升級，`aiRamp` 頭四週由 0.5 升到 1；`lv(s,id,arr)` 按等級同磨合取值；`dataQ`（資料質素）同 `consent`（同意率）會打折。

`simulate(cfg)` 係沙盒同測試用：開一間舖連隔籬舖行 N 週，回傳摘要。

## 遊戲核心（p_core.js）

- `clockLoop`：唯一主循環。落手做中只行 `benchUpdate`；否則按 `G.speed` 推 `tick`，再 `update3D`，每格畫面更新 `#clock`，每 0.25 秒 `renderGameUI`（包括 `#hud-hand` 快捷掣）。
- 1× 速度每秒 12 遊戲分鐘（一日 120 秒）。收工後如果 `G.skip`，用 45 倍速快轉。
- `tick(dm)`：處理工單到店、師傅做嘢、取機；`G.t >= 1440` 就 `endDay`；`G.day % 7 === 0` 就 `startWeek`。
- `advance(days)`：測試用，直接推時間。
- 隨機：`gr()` 用 `G.seed`，存檔可以延續。

## 店舖 3D（p_3d.js）

- 座標：馬路沿 x 軸；我哋間舖喺 z<0，門口向 +z；行人路 z 0 至 3，馬路 z 3 至 11。1 單位約 1 米。
- `box()` 用共用 geometry 同材質快取。`canvasTex()` 畫招牌、窗、舖面。
- `buildShop()` 喺人手或者工具級數變咗先重砌（`shopKey()`）。
- 人物 `makeFig()`：腳同手有支點，`figWalk` 按行咗幾遠擺動，`figFace` 順滑轉向。
- 客人路線：街尾 → 門口 → 櫃枱 → 等 → 門口 → 另一邊街尾。行路速度隨遊戲速度開方加快，最多 4 倍。
- 日夜：`daylight(t)` 0 至 1，控制天色、太陽、街燈、窗燈、店內燈。

## 落手做（p_bench_*.js）

睇 `HANDOFF.md` 第 8 節。補充：

- 單位係厘米。鏡頭固定喺枱前向下望，滾輪縮放。
- 模型用 `rb()`（圓角擠出，`curveSegments: 3`，平面著色）做 low poly；細節用 `decal()` 貼 canvas 貼圖（主板、電池標籤、玻璃裂痕、鋁殼拉絲、RAM、SSD、線圈）。
- 光：半球光 ＋ 一盞有陰影嘅方向光（`B.shadowR` 定陰影範圍）＋ 補光。冇環境貼圖，所以 `bmat` 將金屬度打四折，唔係會變黑。
- 點選：`benchPick` 用 Raycaster。螺絲有透明點擊球，只喺當前步驟需要嗰粒先有效；零件要 `cover` 已經拆走先撳到。
- 拖圈：`benchMove` 計滑鼠繞螺絲中心嘅角度變化，逆時針加鬆、順時針加緊。
- 動畫：`bmove` 做位置同 z、x 旋轉嘅補間，同一件零件只留最後一個。

## 介面（p_ui.js）

- 所有掣用 `data-act`／`data-v`，由一個 document click handler 分派去 `ACT`。
- `setHTML(id, html)` 同 `UIC.panel`：HTML 冇變就唔郁 DOM。
- 面板：`PDEF[id] = {t, wide, subs()}`，`PBODY[id]()` 回傳內容。標題同子目錄固定喺頂，內容先捲動。
- 彈窗 `modal(html)`，提示 `toast(text)`。冇用 `alert/confirm`（Artifact 唔准）。

## v0.9 原始檔一覽（`build.py` 嘅載入次序）

| 檔案 | 內容 |
|---|---|
| `p_consts.js` | 版本、服務類別 `SVC`、設備 `EQUIP`、季節、開局 |
| `p_depts.js` | 七個可以交畀 AI 嘅崗位 `DEPTS` |
| `p_engine.js` | 經營引擎 `shopStep`（每星期收支，唯一嘅金錢真相） |
| `p_core.js` | 遊戲狀態、時間、工單 `genTickets`、`SUBS`、講價 `haggle`、返修 `redoTicket` |
| `p_prices.js` | 價目表 `LAPP`、`catMul`、練習枱分類同工錢、客人類型、套路 |
| `p_life.js` | 經營層日常：彈窗排隊、AI 帳單、工時拆解、AI 代價、人手安排同士氣、年結、目標同結局、香港事件、熟客、紀錄同每日挑戰 |
| `p_stock.js` | 零件貨品、訂貨、取料 |
| `p_3d.js` | 店舖 3D 場景 |
| `p_bench_models.js` | 工作枱 3D 模型（手機、平板、手提電腦、主板、硬碟、桌面機） |
| `p_bench_procs.js` | 步驟種類 `ST`、大部分維修程序、故障表 `FAULTS`、`PROCS`、`makeProc`、`modelFor` |
| `p_procs_seq.js` | 開機時序訊號、v0.6 新故障 |
| `p_procs_laptop.js` | 手提電腦零件維修、C 面拆鍵盤、熱熔柱機型 |
| `p_procs_tabpc.js` | 平板換電池／尾插、桌面機換顯示卡／火牛 |
| `p_bench.js` | 工作枱主程式：輸入、步驟推進、各種步驟玩法、「點解咁做」、做啱做錯面板、結算 |
| `p_bench_prof.js` | BGA 溫度曲線 |
| `p_bench_ai.js` | AI 診斷助手、結果畫面 AI 說明、第二個問題 |
| `p_bench_schem.js` | 電路圖、零件圖鑑、時序條 |
| `p_ui.js` | HUD、面板、彈窗、所有 `ACT` 動作、安全聲明、新手引導 |
| `p_sandbox.js`、`p_tail.js` | 沙盒模擬器、啟動 |

全部係全域變數，冇模組系統；後面嘅檔案可以用前面嘅，前面嘅只可以喺執行期（唔係載入期）用後面嘅。

## v1.1 畫風相關
- `p_3d.js`：`GEOs` 快取多面體幾何，`poly()` 放多面體；`TEXC`／`FACE` 快取貼圖；`makeFig(shirt, apron, o)`、`ownerFig()`。
- `p_bench.js` `benchStart`：木枱（`deskTex`）＋防靜電墊（`matTex`），兩張平面。
- v1.2：`p_3d.js` `shopFace` 砌鄰舖門面（`SHOPB` 每類一個函數），`buildStreet` 同 `buildShop` 共用；`streetMark` 記街景燈數，`buildShop` 重砌時截返。
- v1.5：新檔 `p_biz.js`（`p_bench_schem.js` 之後、`p_ui.js` 之前）：員工性格、對手、AI 顧問、新生意工單同程序、售賣貨架、AI 嘅一日、示範模式。每週由 `p_life.js` `lifeWeekAfter` 叫 `bizWeek`。
- v1.6.1：新檔 `p_panels.js`（`p_ui.js` 之後）：AI 面板分組重做同「生意」面板；讀 `G.wk`（`revBy`、`exH`、`adm`、`adm0`、`earn`、`cut`、`f`）同 `G.saleStat`、`G.shelf`。`p_3d.js` 加 `bldReg`／`bldFade`，喺 `update3D` render 前叫。
- v1.6.3：新檔 `p_fin.js`（`p_panels.js` 之後、`p_sandbox.js` 之前）：財務面板「每月經營」「現金流」，覆寫 `PDEF.money.subs`、`PBODY.money`（其他子頁照用舊版）。
- v1.6.5：新檔 `p_strat.js`（`p_fin.js` 之後）：經營策略（客人講價）。
- v1.7.0：新檔 `p_space.js`、`p_owner.js`、`p_market.js`（`p_strat.js` 之後、`p_sandbox.js` 之前）。
- v1.7.7：新檔 `p_real.js`（`p_reorg.js` 之後）：真實營運細節，最外層包住多個核心 function（見 AI_HANDOFF 第 129 條）。
- v1.7.3：新檔 `p_reorg.js`（`p_market.js` 之後、`p_sandbox.js` 之前）：零件目標同細表、二手分頁、財務／生意子頁分工、成本分攤（讀 `G.wk.cogsBy`、`cost`、`adm`、`revBy`）。最後一層包住 `skuPar`、`saleHTML`、`bzFlow`、`bz*`、`PDEF.money/biz.subs`、`PBODY.biz/stock`。
- v1.9.5：新檔 `p_shift.js`（`p_real.js` 之後）：營業時間（`G.hrs`、`applyHours`）、排班（`G.ownSh`、`p.sh`）、每個鐘人流（`HW`）、士氣（覆寫 `moraleWeek`）；包住 `startWeek`、`loadGame`、`newGame`、`offNow`、`cutHours`，覆寫 `rlArrive`。
- v1.9.8：新檔 `p_cust.js`（`p_shift.js` 之後）：排隊次序（`tkPrio` `tkPick`）、包住 `assign` 講好取機時間、`tkReview` 好評折扣、包住 `stratHTML`。
- v1.9.12：新檔 `p_people.js`（`p_cust.js` 之後）、`p_hol.js`、`p_aidown.js`。`p_people.js` 覆寫 `moraleWeek` `personaWeek` `moraleTarget` `moraleF` `personaChip`，包 `shStrain` `aiReact` `finishTicket` `tkSteal` `retrain` `cutHours` `dismiss` `talk` `onShift` `offNow` `genCands` `hire` `update3D`；`p_hol.js` 包 `isOpenDay`（第 7 日起先計假期）`onShift` `rlAbsRoll` `startWeek` `dateStr` `pplSick` `shiftHTML`；`p_aidown.js` 包 `aiCard` `PBODY.ai`。
- v1.9.13：新檔 `p_bulkhud.js`（`p_aidown.js` 之後），包 `renderGameUI`，自己喺 `body` 加 `#hud-bulk`。ACT 名用 `corp*`，因為 `p_reorg.js` 已經有 `bulkGo` 等（零件統一改目標）。
- v1.9.17：新檔 `p_compare.js`（`p_bulkhud.js` 之後），`shMirror` 由 `p_core.js` `startWeek` 喺行對照店引擎之前叫；包 `oneOff`（設備、舖位類一次性對照店照畀）。
- v1.9.18：新檔 `p_prof.js`、`p_lang.js`（`p_compare.js` 之後）。`p_lang.js` 用 MutationObserver 喺 DOM 層轉文字，原文喺節點 `__o`、屬性喺 `__oa`；原始碼照寫粵語。
- v1.9.20：音量拉條唔用 `data-act`（拉嘅時候唔可以重砌彈窗），`p_sound.js` 喺 `document` 聽 `input`（即時改 `sndPref()`）同 `change`（`sndSave`、試聽）。
- v1.9.21：新檔 `p_discard.js`（`p_prof.js` 之後）。最外層包 `orderStock`（記 `o.pc` 每件落單價、`o.at`）同 `stockTick`（到貨寫入 `G.recv`，留 30 日），再包 `skuRow`（加「捨棄」掣）同 `invHTML`（表頭）。
- v1.9.22：新檔 `p_quality.js`（`p_discard.js` 之後）。返修單原因記喺 `t.rc`（設 `t.redo` 嗰幾處一齊設），`redoTicket`／`rlBack` 包層寫入 `G.retLog`；`finishTicket` 包層做交機前攔截（`G.qcLog`）；引擎 `QCSTD`、`DEPT.qc` 改返修率同測試工時（`s.carryH`），`cut.qc` 入 AI 帳單。
