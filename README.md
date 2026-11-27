# AI 重構手機電腦維修店

hoslab 用嚟拍片嘅 3D 經營模擬網頁遊戲（非牟利）。市場係香港：玩家經營一間手機電腦維修舖，決定邊啲工作交畀 AI、要幾錢、邊度一定要人落手。

## 點玩

- 直接用瀏覽器打開 `dist/index.html`（或者 `dist/standalone.html`，兩個內容一樣）。音效檔喺 `dist/sound/`，要同 HTML 放埋一齊。
- 開咗 GitHub Pages（Settings → Pages → Branch: main，資料夾 `/`）之後，網址係 `https://<帳戶>.github.io/Ai-repairshop/dist/`。
- 要上網載 three.js r128（cdnjs）。

## 原始碼同建置

- `src/`：全部 JS（全域變數，按 `build.py` 入面嘅次序合併）、CSS、`shell.html`、`sound/`。
- `python3 build.py`：合併去 `dist/`。
- 測試：`node tests/balance_test.js`（要印 `balance ok`）、`python3 tests/game_test.py`（要印 `errs []`，要 playwright 同 Chrome）。

## 文件

第一次接手請先讀 `START_HERE.md` 同 `HANDOFF.md`。改動記錄喺 `docs/CHANGELOG.md`，估算同未做嘅嘢喺 `docs/KNOWN_ISSUES.md`。

此為虛擬演示，非真實作業環境。請勿在沒有相關資質的人士陪同下，照住喺真機上面操作。遊戲入面嘅數字大部分係示範估算，機名同牌子係虛構。
