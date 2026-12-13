# 青溪行記
山雨初晴。青溪村的木箱還沒人動過，村民正等人往雲松武館捎個口信。你也可以沿溪北行，去白沙鎮學劍，或到石渡聽潮。

[直接在 GitHub Pages 遊玩](https://cadence-jameds.github.io/procedural-wuxia-rpg/)

![青溪行記開卷](docs/rc5/desktop-title.jpg)

山脊、松針、石橋、斗笠行者與題字都由程式描繪。開卷沿用固定構圖，進入江湖後由世界種子決定九地景色。發布包僅帶 HTML、CSS、JavaScript 與離線快取程式。

## 從這裡開始

這是單機網頁遊戲的 P4 RC6，支援繁體中文與 WebGL 2。直接點上面的連結即可遊玩。自行架設時使用 Node.js 24 和近期的 Chromium 或 Chrome，請勿直接雙擊 HTML。

- 拿到玩家壓縮包時，先解壓，於解壓目錄執行 `node play.mjs`，再開啟 `http://127.0.0.1:4178/`。Windows 另附啟動批次檔。
- 從原始碼啟動時，依序執行 `npm ci`、`npm run build` 和 `npm run preview`，開啟 `http://localhost:4173/`。開發可用 `npm run dev`。
- 瀏覽器會把存檔綁定網址與使用者設定檔。看到「已快取」後可以在原網址離線重開。在切換版本、連接埠、瀏覽器或清除資料前，先用設定匯出備份。

選「初入江湖」建角。點地面、拖搖桿或按方向鍵行走。靠近金色陣紋就會換區。青溪村往東去聽竹林，往南去雲松武館，往北去白沙鎮。點右上小地圖再選地名，角色會自己走到傳送點，也能一次走完多站。青溪村的挑夫會帶你去武館，採藥人知道藥泉谷的路。第一次到武館，可先向程師父學流雲劍法和靜泉心法。武功要在「武學」配置，衣物與木劍在「行囊」裝備。

點人物交談，按下切磋或攻擊後會自動出招。手機直式戰報占畫面 47%，新招接在下方，按「下一段」接著讀。按「放大」展到 78%。按「最新」跟著交手捲動，按「停捲」或往上翻就能留在原處。戰後按「收起」恢復快捷列。「行記」和「委託」會根據所在位置提示下一步。音效預設關閉，設定中可開啟，也可減少動態、放大文字或調整鏡頭。

|青溪村的水車與傳送點|手機交手與戰報|
|---|---|
|![行走](docs/rc6/mill.jpg)|![手機戰報](docs/rc6/duel.jpg)|

## 版本與工程驗收

|可獨立檢出的標記|內容|證據|
|---|---|---|
|`p4-ink-rc6`|手機戰報、120 公尺異形地圖、聚落景物|[戰報與九地](docs/P4_戰報與九地.md)|
|`p4-ink-rc5`|九區擴大、靠近換區、跨站引路、舊路存檔遷移|[傳送點與驗收](docs/P4_傳送點.md)|
|`p4-ink-rc4`|九地直達、街上問路、居民巡行、十一招身法|[演出與實測](docs/P4_街巷與交手.md)|
|`p4-ink-rc3`|程序水墨、無外部美術資源、雙種子重繪驗證|[原理、容量與實測](docs/P4_程序水墨.md)|
|`p4-ink-rc2`|山水畫卷、九地取景、臂力、離線升級|[美術與驗收](docs/P4_畫卷.md)|
|`p4-ink-rc1`|水墨場景、師門考校、聲音、長期平衡與玩家包|[候選版驗收與已知限制](docs/P4_候選驗收.md)|
|`p3-northern-rivers`|北境六地、三派傳承、江湖急信與 v2 存檔|[契約](docs/P3_實作契約.md) · [測試](docs/P3_測試報告.md)|
|`p2-ink-prototype`|青溪三地、戰鬥與有限補算|[重跑指引](docs/P2_驗收操作.md) · [T01–T25](docs/P2_驗收追蹤表.csv) · [測試](docs/P2_測試報告.md)|

[工程進度與決策紀錄](docs/開發進度.md) 收錄來源、改動、延續工作與跨版本限制。測試使用 Linux Chromium 的滑鼠、鍵盤與觸控模擬。尚待 Windows、實體手機與平板驗證。

[Pages 發布與更新方式](docs/Pages_發布紀錄.md) 記載目前版本、離線快取和發布驗證。Pages 網址與本機網址各有獨立存檔，換網址前請先匯出備份。

以下保存 P1 交付時的原始說明和限制。

---

# 武俠 RPG｜P1 工程封口交付包（C1）

這是 P1 的規格、機器可讀契約、原創驗證資料及參考模型；不是玩家安裝包，未開發正式遊戲。2026-12-12（台灣時間）。

## 啟用順序
1. 先讀 AGENTS.md、baseline/P0-R3.md、baseline/P1-R1.md 及 docs/P1_工程封口契約.md。
2. 以 contracts/p1.schema.json 為資料格式；contracts/rules.v1.json 為 P2 候選數值；fixtures/content.v1.json 為原創測試世界；fixtures/save.v1.json 為初始存檔。
3. 執行 Python 驗證（開發用，Python 3.10+ 與 jsonschema 4.x）、獨立 Node JS 驗證（Node 18+）：

```sh
python -m pip install 'jsonschema>=4,<5'
python reference/check.py
node reference/verify_vectors.mjs
```

如需重建資料：`python build_contracts.py`、`python reference/export_vectors.py`。不得在正式玩家運行時執行 Python 或依賴網路安裝；P2 TypeScript 自行等價實作，並測 golden.v1.json（含5個完整離線輸入/預期投影和 summary）。golden 應固定版本；規則變更前主控審查，不可用新實作重寫期望值來掩蓋錯誤。

## 檔案用途
| 位置 | 用途 |
|---|---|
| baseline/ | P0-R3與P1-R1原始內容副本；CSV來源清冊 |
| docs/P1_工程封口契約.md | E01–E07 正式工程補充，含18項矛盾澄清 |
| contracts/ | JSON Schema、原型數值配置 |
| fixtures/ | 3錨點、5門武學、5招、4 NPC、3事件、初始存檔與 golden vectors |
| reference/ | 小型數學/離線/事件參考程式、結構檢查及獨立 JS 核對 |
| docs/P2_驗收追蹤表.csv | T01–T25正式驗收，P2必填證據 |
| docs/reference-test-results.txt | 本次 Python 16項測試輸出 |
| docs/js-test-results.txt | Node 獨立向量執行輸出 |
| AGENTS.md | 給 Codex 的實作約束 |

## 範圍與限制
- Schema 及參考模型針對 P2 資料契約，未覆蓋所有未來 P3 效果、任務、AI、世界模擬。Schema 需搭配語意檢查；參考 checker 為選定檢查，不是正式導入器。
- 尚未執行 WebGL、3D動作、觸控、正式戰鬥狀態機、幾何導航、實際 IndexedDB 並發/crash、手機效能或包大小驗收。參考 JS 驗證只涵蓋 RNG/傷害/成長；離線向量由 Python 參考模型產生及測試。
- 版本 1 的數值供原型先做，不是已實測平衡。閉關8小時、打坐24小時、事件每2小時、單次離線24小時上限、戰鬥中不回氣血是候選契約，不等於用戶逐項批准正式數值。
- 所有文字符合本專案原創示範；上游檔案只有清冊與研究基線，未打包上游程式、美術、文字或音樂。
- P2 實作後才驗收；不自行發布玩家版本。
