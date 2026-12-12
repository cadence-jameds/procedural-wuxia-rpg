# 青溪行記 · GitHub Pages 發布紀錄

[遊戲公開網址](https://cadence-jameds.github.io/procedural-wuxia-rpg/) 由 `gh-pages` 分支根目錄提供。初次發布為 P4 RC1，後續更新見 [RC2 畫卷版](P4_畫卷.md)、[RC3 程序水墨](P4_程序水墨.md)、[RC4 街巷與交手](P4_街巷與交手.md) 和 [RC5 傳送點](P4_傳送點.md)。GitHub Pages API 回報 HTTPS 已啟用，`pages build and deployment` 工作成功。原始開發分支仍是 `dev/p2-prototype`，`main` 沒有合併。

Pages 使用 `/procedural-wuxia-rpg/` 作為 Vite 基底路徑。`sw.js` 在同一子目錄註冊，只快取該遊戲的首頁、CSS 和 JavaScript。RC3 重新開頁啟用後會清除先前含三張 WebP 的遊戲快取。瀏覽器存檔屬於目前網址，原本在本機網址的角色須先匯出，再從 Pages 匯入。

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

## 更新

在開發分支先執行 `npm test` 與 `npm run build:pages`。將 `dist-pages/procedural-wuxia-rpg/` 的五個檔案複製到 `gh-pages` 分支根目錄，移除上一版專用的雜湊檔，核對建置目錄和發布內容一致。提交並推送後，查看 GitHub Pages 的部署工作。保留原始 `.nojekyll`。切換舊存檔或發布新版本前先匯出備份。
