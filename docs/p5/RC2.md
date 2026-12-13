# 青溪行記 · P5.0 RC2 私人驗收

基準 bb47049d3966e75280055f42e9807507e17b998f，沿用 feature/p5-first-gates 與 Draft PR #2。依 [開發包](../p5-input/rc2/Codex_RC2.md) 實作，禁止合併、部署或更新 gh-pages。兩份附件規格逐位元組一致。對照檔置於 docs/p5-input/rc2，pace.csv 在 Git 內統一 LF。

## 一、青溪輿圖

[契約測試](rc2/python.txt)、[依賴](rc2/ci.txt)、[路網測試](rc2/map-unit.txt)、[瀏覽器](rc2/map-ui.txt)。以 portals.ts 的完整 exits（main 中別名 portals）去重，避免使用僅有九地的歷史函式。18 地、19 路、306 對尋路。繞過地名，青溪村至聽竹林中段斷開表示越線無站，未探支線隱去深處地名。選地後仍沿實際路網行走，途中再開「地圖」可追蹤剩餘站數、金線和方向，抵達後自動清除。瀏覽器用全訪測試檔從雪嶺古道點往怒濤崖，另驗未探狀態。

首輪超寬視窗碰到換區寫檔時點地圖被擋，現允許寫入時開啟唯讀地圖。重測三種尺寸通過。附件原腳本另在 bb47049 的 Node 24 副本跑完 [24 組基準](rc2/baseline.csv)，與 trials.csv 完全相符。
