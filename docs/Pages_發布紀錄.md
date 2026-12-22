# 青溪行記 · GitHub Pages 發布紀錄

## 現行版本 · P5.1 Art Edition RC3

[遊戲公開網址](https://cadence-jameds.github.io/procedural-wuxia-rpg/) 沿用原有網址與存檔。[Pages 工作流程](../.github/workflows/pages.yml) 只接受 `main` 的版本。先跑 `npm ci`、`npm test` 與 `npm run build:pages`，只發布 `dist-pages/procedural-wuxia-rpg/` 的遊戲檔案。第三方通知隨 HTML 快取。更新時先連網載入，再關閉同站所有遊戲分頁後開啟。請勿為了更新清掉網站資料。

- 當 Pages 設為從分支發布時，`gh-pages` 只保存主線通過測試的靜態產物，禁止在此開發。自動流程會請求建置並核對發布的提交。
- 當管理員把 Settings → Pages → Source 改成 GitHub Actions、在 Environments → github-pages 允許 `main` 後，同一工作流程會直接部署。請在 Actions 選「青溪行記 Pages」並從 `main` 執行，確認 deploy 成功後才移除舊發布分支。不要直接發布主線根目錄，該處是需要編譯的 TypeScript 原始碼。

## 歷史紀錄 · P4

[遊戲公開網址](https://cadence-jameds.github.io/procedural-wuxia-rpg/) 由 `gh-pages` 分支根目錄提供。初次發布為 P4 RC1，後續更新見 [RC2 畫卷版](P4_畫卷.md)、[RC3 程序水墨](P4_程序水墨.md)、[RC4 街巷與交手](P4_街巷與交手.md) 和 [RC5 傳送點](P4_傳送點.md)。GitHub Pages API 回報 HTTPS 已啟用，`pages build and deployment` 工作成功。原始開發分支仍是 `dev/p2-prototype`，`main` 沒有合併。

Pages 使用 `/procedural-wuxia-rpg/` 作為 Vite 基底路徑。`sw.js` 在同一子目錄註冊，只快取該遊戲的首頁、CSS 和 JavaScript。RC3 重新開頁啟用後會清除先前含三張 WebP 的遊戲快取。瀏覽器存檔屬於目前網址，原本在本機網址的角色須先匯出，再從 Pages 匯入。

## RC7 更新

首頁右上顯示 P4 RC7。發布下一版前先調整 `package.json` 的 `gameVersion`，重建一般版與 Pages 版。玩家包說明取用相同版號，打包時會核對已編譯的遊戲。舊版未顯示版號時可連網開啟一次，等候快取更新後關閉所有遊戲分頁再重開，保留網站資料和存檔。[同網址升級驗證](rc7/upgrade.txt) · [Pages 路徑與消息實測](rc7/pages.txt)

## RC6 更新

手機交手改為分段戰報。九區重新分配座標，舊存檔首次進入時自動遷移。切換版本前請先匯出舊存檔，回到舊版時要用舊備份。若仍是舊版，請連網開啟遊戲，等候快取更新，關閉所有遊戲分頁再開。請勿清除網站資料。

- [同網址從 RC4 和 RC5 離線升級](rc6/upgrade.txt)
- [Pages 子路徑測試](rc6/pages.txt)
- [手機戰報與地圖驗收](P4_戰報與九地.md)

## RC5 更新

青溪村現在有三個標明地名的陣紋。進入舊快取時請先連網，關閉所有遊戲分頁後重開。RC4 道路存檔已經過 [同網址離線升級](rc5/upgrade.txt) 及 [Pages 子路徑實測](rc5/pages.txt)。跨站途中存檔含新欄位，若需回到舊版，請先備份舊存檔。

## RC4 更新

RC4 沿用同一子路徑。更新時請關閉所有遊戲分頁再重開，右上角會出現小地圖。若離線開啟舊版，請先連網讓瀏覽器下載新版。參見 [RC3 存檔離線升級](rc4/upgrade.txt) 及 [Pages 子路徑測試](rc4/pages.txt)。

## RC1 發布驗證

- `npm run build:pages` 產出 `dist-pages/procedural-wuxia-rpg/`，包含 `.nojekyll`、首頁、資源和服務工作者。
- 在相同子目錄的本機 HTTP 伺服器，以 Chromium 實際建角、存檔、關頁斷網重開，再於四個視窗尺寸檢查主選單、角色和地圖。服務工作者的腳本位址確認在該子目錄。
- `npm test` 29 項通過。原本本機版的建置及 P4 驗收雜湊重新核對通過。
- 發布工作 [48954808276](https://github.com/cadence-jameds/procedural-wuxia-rpg/actions/runs/48954808276) 成功。

目前雲端執行環境對 `github.io` 的直接連線回覆代理 403，故此處沒有聲稱從公開網址完成瀏覽器實測。GitHub 回報 Pages 已建置，網站檔案與子目錄版本已核對。

## P4 當時的手動更新方式（已停用）

在開發分支先執行 `npm test` 與 `npm run build:pages`。將 `dist-pages/procedural-wuxia-rpg/` 的五個檔案複製到 `gh-pages` 分支根目錄，移除上一版專用的雜湊檔，核對建置目錄和發布內容一致。提交並推送後，查看 GitHub Pages 的部署工作。保留原始 `.nojekyll`。切換舊存檔或發布新版本前先匯出備份。

## P4 RC8

版本標記 p4-ink-rc8。九地陣心移至邊界內兩公尺，街上人物分流。[傳送陣與人物操作](P4_邊界傳送.md) 及 [RC7 快取升級](rc8/upgrade.txt)。

## P4 RC9

版本標記 p4-ink-rc9。[疊影修正與對照圖](P4_地圖疊影.md) 及 [從 RC8 升級](rc9/upgrade.txt)。

## P4 RC10

版本標記 p4-ink-rc10。[區域與戰報](P4_九地與慢讀.md) 及 [RC9 快取升級](rc10/upgrade.txt)。
