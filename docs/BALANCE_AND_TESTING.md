# 平衡同測試

每次改完：

1. `python3 build.py`
2. 改過數值就跑 `node tests/balance_test.js`，要印 `balance ok`。檢查：smart 策略唔會死、用 AI 有著數、固定種子可重現、漏斗每步唔多過上一步、每週盈虧加一次性收支對得上現金。
3. `python3 tests/game_test.py`（加 `shots` 會截圖去 `shots/`），要印 `errs []`。內容：四個開局各行 8 週、開晒所有面板同子目錄、對數；四個落手做程序由頭做到尾要滿分；落手做期間時間唔郁；判斷題選項字數；真滑鼠拖圈扭螺絲；用錯批頭；陷阱扣分；1100 同 420 闊度冇橫向溢出。
4. 要 playwright、/usr/bin/google-chrome，同埋上一層資料夾有 `node_modules/three`（`npm i three@0.128.0`）。
