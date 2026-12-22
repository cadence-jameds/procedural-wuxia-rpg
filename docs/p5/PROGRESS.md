# 《初入門庭》接續紀錄

僅限 feature/p5-first-gates 及基底為 dev/p2-prototype 的草稿。禁止更新 Pages、合併或正式發布。以 git log -1 取得最新提交。每批 PROOF 需指定 docs/p5/批次號/，避免覆蓋舊驗收紀錄。npm_config_cache 設為 /tmp/qxnpm。

## RC2 私人候選版

- 34402d2937e27ffe11802e20cf563ec04a9ed22c 輿圖與引路
- 47cabe622e67675774e20831d199a93d8d8cb00e 三十格行囊
- 0aa5195afa938f3a90f54ee477b3dffe81d51439 深修倍率、考校及舊檔遷移
- 068a45997c648cdbe5156a7127c90ef188f2b557 試煉與候選建置驗證

四批已通過。下一步為私人驗收，等待回饋。勿部署或合併。詳見 [RC2 報告](RC2.md)。

## 第一批

基準 2c678622b80675e210756383ea9a97801bd4deb3。[地圖驗收與紀錄](01.md)。修改 content、world、presentation、sim、persistence、main 及測試，新增九區程序景物與三門導引。接下來依 01_修煉.md 實作 B，再接第三批故事。尚未在實體手機驗證。

## 第二批
從 201cea28ae3e9238d205a1a8dcb1d59b285dcef7 接續。[修煉與舊檔報告](02.md)。修改 core、sim、main、persistence、north、schema、report 及測試。通過 50 項、兩版舊檔及 Chromium 兩種視窗。下一批依 maps.csv 接九委託、六奇遇、三試煉，追加整合測試、離線包和草稿。仍未驗實體手機。

## 第三批

由 92167a31e1545a1a919bc19b84f7d22ef2423a11 接續。[RC1 報告、圖錄與限制](03.md)。修改 main、sim/stories、game、combat、time、north、persistence、presentation 及打包檢查工具。完成委託、兩種奇遇選項、三試煉、稱號、滿級存檔修正及私人包。58 項 Node 測試、Python 16 項、JS 向量、建置、手機與桌面操作及快取升級通過。實體 Android 仍未測，超寬桌面效能見報告。後續僅待私人驗收。

## 私人驗收交接

[Draft PR #2](https://github.com/cadence-jameds/procedural-wuxia-rpg/pull/2) 以 dev/p2-prototype 為目標。候選版程式與遊戲 ZIP 對應 76ea02ab49490417149138f00e99cf526966ef97。第一批 201cea28ae3e9238d205a1a8dcb1d59b285dcef7，第二批 92167a31e1545a1a919bc19b84f7d22ef2423a11。後續接手使用 `git switch feature/p5-first-gates`，依 03.md 重建及驗收。只在收到驗收回饋後繼續修正，未獲另行授權前不可部署或合併。

## RC3

接續 007a62e，改造輿圖、當地探索與委託追蹤。進度與證據見 [RC3](RC3.md)。僅供私人驗收。
RC3 二 · 30ca87f 後完成分頁、換裝預覽、偏好。三派往返與九件委託、三尺寸背包已實測。接續戰果及整體驗收。
RC3 三 · de91461 後完成交手結算及 RC2 離線升級驗證。接續尺寸、輿圖細修及打包。
RC3 四 · 3e381f9 後完成當地圖比例尺、觸控與手勢、戰後閱讀、確認視窗、七尺寸驗證及離線包。下一步整理效能與交付。

### RC3 私人驗收交接

- 基準 007a62e，30ca87f 輿圖與行旅，de91461 行囊、武學與江湖，3e381f9 戰果，遊戲程式定稿 4fc8d12b290141864512ec11c057df0928cee6f3。後續提交僅含補充驗收及文件。
- 修改 package.json、src/main.ts、style.css、presentation/atlas.ts、presentation/recap.ts、sim/game.ts、tools/package.py、README、tests 及本目錄文件。
- Python 16、JS 向量、Node 93、七尺寸及解壓包環遊全圖通過。完整驗收與重測方法見 [RC3](RC3.md)，原始紀錄見 [rc3-checks](rc3-checks.txt)。
- 待私人驗收。實體行動裝置與其他瀏覽器未試，戰中匯入的部分統計限制及開圖成本見報告。接續請使用 feature/p5-first-gates 的最新 HEAD，維持 PR #2 草稿，未經授權不得合併或部署。
