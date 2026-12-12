# 青溪行記 · 程序化武俠 RPG

本分支提供 P3 單機版本，使用原創資料、TypeScript、WebGL 2 和瀏覽器本機存檔。需要 Node 24。首次使用執行 `npm ci`，開發用 `npm run dev`，驗證離線版用 `npm run build` 再執行 `npm run preview`。不要直接雙擊 HTML。

- [北境世界驗收](docs/P3_測試報告.md)
- [實玩與測試指引](docs/P2_驗收操作.md)
- [進度與決策](docs/開發進度.md)
- [驗收追蹤表](docs/P2_驗收追蹤表.csv)
- [測試報告與畫面](docs/P2_測試報告.md)
- [測試輸出與截圖](docs/evidence)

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
