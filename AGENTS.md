# 青溪行記開發流程

- 最新版本以遠端 `main` 為準。新功能與修正從更新後的 `main` 開分支，PR 指向 `main`。舊版驗收文件的分支與發布限制僅描述當時狀態。
- 合併前跑 `npm test`、`npm run build`、`npm run build:pages`，並依改動完成瀏覽器驗收。合併到 `main` 會觸發 Pages 流程，合併前須有發布授權。
- 新增外部程式或素材須先確認權利並維護 `docs/SOURCES.md` 與 `THIRD_PARTY_NOTICES.txt`。歷史原型契約如下。

# Codex：P2 技術原型工作指示

- 先讀 `README.md`、`docs/P1_工程封口契約.md`、基線 P0-R3、P1-R1；本包對 P2 的補充細則優先於舊稿不明確之處。使用者定案優先於一切提案數值。
- 先執行 `python reference/check.py`（需要 jsonschema），再以 TypeScript 實作相同向量；Python 只供工程驗收，不打包玩家版本。JSON Schema 為資料 shape，仍須做語意、引用及狀態不變式檢查。
- E0–E8 依 P1 原工作包；不可把規格決策轉交玩家；若因技術原因偏離封口契約，列差異、影響、測試與主控審查。數值集中於規則檔。
- 遊戲必須原創。P0 上游僅為已授權通用技術及參考規則，不得搬用未驗證內容；保留 MIT 等授權及來源。
- 不得以 Math.random、Date.now、動畫回呼影響模擬結果。僅時間輸入 adapter 可取得本機時間，render 只消費已結算事件。
- 禁止離線自動打怪、NPC 全世界逐秒補算、重抽江湖事件。只允許閉關、內力、氣血、有限江湖事件白名單。
- T01–T25 逐項實測，報告未測、失敗、實際設備、操作證據與 bundle 指標；不可將 Python oracle 通過誤報為遊戲實機驗收。
- 完成 P2 不代表發布；不自行公開部署、不向玩家發更新。
