# 青溪行記 · P5.1 Art Edition RC3《墨韻江湖・紙上山河》

私人驗收候選。起點為 Art RC2 `962550b669702a5ea9c14b118116f44695631f08`。沿用 feature/p5-1-ink-art，保留 Draft PR #4 指向 feature/p5-1-jianghu。沒有更新公開站台、合併或發行。

## 看畫與操作

1. 解壓私人包，先安裝 Node.js 24。Windows 雙擊「青溪行記.cmd」，其他平台執行 `node play.mjs` 並開啟 http://127.0.0.1:4178/ 。第一次從本機載入，保留瀏覽器快取即可離線重開。私驗時建議使用獨立瀏覽器設定檔。
2. 怒濤崖看松前藍旗石臺、瀑腳水線與疏密岩簇。走青溪村至石渡的橋岸，比較藥泉谷、天池、千葦迷林及澄江沿水地區。四處山道可以沿石階登頂再折返。
3. 觀察掌劍交點、反擊轉腰、朱砂與金白交擊。三派試煉可看到青浪旋流、飛白劍葉與寒梅。原本自動戰鬥與 MUD 戰報未換系統。
4. Screens、Moves、Film 三包解壓後各開「目錄.html」。比較圖左 RC2、右 RC3。截圖和影片均另存，玩家不需要將它們放進遊戲。

## 工程索引

- [石臺重現與根因](BUGFIX.md) · [水岸與六種輪廓](VISUAL.md)
- [招式演出](SKILLS.md) · [八十式清冊](MOVES.md)
- [量測方法、限制及瓶頸](PERFORMANCE.md) · [原始數據彙整](RESULTS.md) · [進度](PROGRESS.md)

## 重跑條件

使用 Node.js 24、Python 及 jsonschema、系統 Chromium、ffmpeg、ImageMagick，依 package-lock 安裝。從基準 SHA 匯出 RC2 到證據目錄的 rc2，並於同層保留舊版離線包、paper/final 及 paper/shots。分別以兩個未修改的離線包本機服務設定 QINGXI_URL。A 是本版證據目錄的絕對路徑，LEGACY 指向 P5.1 RC3 戰中封裝。先建立 log 目錄。

- `npm ci`、`npm run build`、`python tools/package.py ../Qingxi-Paper-RC3.zip`，解壓至 A/play。
- 每版執行 `node tests/ink3-perf.mjs`。另執行 `node tests/ink3-load.mjs ROOT` 及加上 switch，`node tests/ink3-crowd.mjs ROOT`。ROOT 取各版原始碼目錄。stdout 依版本編號存入 log 下的 rc2.jsonl、load2、switch2、crowd2，另一版編號改 3。
- 指向本版離線包執行 `bash tools/ink3-proof.sh`。錄影需要 Playwright 可用的 ffmpeg。舊基準圖以 RC2 執行 tests/paper-plates.mjs，設 PHONE=1。舊版重現另設 PROOF 為 A/old 並加參數 tidewild。
- `python tools/ink3-results.py "$A"`，`python tools/ink3-review.py "$A" ..`。報告包保留統計與原始輸出，含首輪未通過的試驗。量測和錄影分開執行。測試掛鉤未進入正式建置。
