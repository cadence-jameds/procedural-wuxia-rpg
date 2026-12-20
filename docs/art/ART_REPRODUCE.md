# 私人驗收重跑

環境使用 Node.js 24、Chromium、Playwright Core、Python 3 與 jsonschema。影片錄製需要 Playwright 的 FFmpeg，整理包另用 ImageMagick montage、ffprobe。這些皆為驗收工具。遊玩只需本機 Node.js 及瀏覽器。

在倉庫根目錄執行以下步驟。以新的臨時目錄隔離測試，不寫入日常遊戲使用的瀏覽器。先保存舊版以供同種子對照。執行舊版遊戲時要使用舊版自己的 package.json 和 src。

```bash
set -e
export B=$(mktemp -d)
export A=$B/final
mkdir -p "$B"/{old,before,moves,output} "$A"/{after,log,film,regression,ui}
git archive 43d0dcdbf6b7cc8d847d2c5289d8c90e12b3011c | tar -x -C "$B/old"
npm ci
(cd "$B/old" && npm ci && npm run build && node tests/rc3-routes.mjs)
node tests/art-core.mjs "$B/old" > "$A/log/core.log"
node tests/rc3-routes.mjs > "$A/log/routes.log"
npm test > "$A/log/tests.log" 2>&1
npm run build
python tools/package.py "$B/output/Qingxi-Ink-RC1.zip"
unzip -q "$B/output/Qingxi-Ink-RC1.zip" -d "$B/play"
(cd "$B/old" && npm run preview -- --port 4190) &
(cd "$B/play" && QINGXI_PORT=4189 node play.mjs) &
```

兩台本機伺服器開始接聽後，在同一個 Bash 工作階段依序執行。按需設定 PLAYWRIGHT_BROWSERS_PATH。測試使用 /usr/bin/chromium。速度取樣時不要同時錄影或跑其他遊戲。

```bash
QINGXI_URL=http://localhost:4190/ PROOF="$B/before" node tests/art-plates.mjs
export QINGXI_URL=http://127.0.0.1:4189/
PROOF="$A/regression/" npm run browser > "$A/log/browser.log" 2>&1
PROOF="$A/regression/" node tests/art-landing.mjs > "$A/log/landing.log"
PROOF="$A/after" PHONE=1 node tests/art-plates.mjs > "$A/log/plates.log"
PROOF="$A/ui" node tests/art-screen.mjs > "$A/log/screen.log"
node tests/art-screen.mjs perf > "$A/log/perf.log"
PROOF="$A" node tests/art-film.mjs > "$A/log/film.log"
node tests/art-wardrobe.mjs
PROOF="$B/moves/" node tests/art-takes.mjs > "$A/log/moves.log"
python tools/art-review.py "$B" "$B/output" size "$B/old/dist" moves screens film review
```

RC3 戰中舊檔專項另依下列方式生成。確認 RC3 引擎讀到舊規則，保留原始檔作為還原依據。實際執行本輪時沿用 RC4 驗收已生成的 mid.json。若需重建，可在上段打包前執行。

```bash
mkdir "$B/rc3"
git archive 648798d231285401de6f6e8a8c41ed5233b66f9b | tar -x -C "$B/rc3"
cp tools/rc4-{arena,legacy}.mjs "$B/rc3/tools/"
(cd "$B/rc3" && node tools/rc4-legacy.mjs "$B/mid.json")
PROOF="$A/regression/" node tests/rc4-import.mjs "$B/mid.json" > "$A/log/import.log"
```

- 位置對照由 art-plates 匯入相同角色、相同世界「海棠」與同一地區錨點。各次截圖的日常走動和雲霧時相可以不同。
- art-film 接受個別片名，例如 `node tests/art-film.mjs ridge`。第一個畫面是正式遊戲開卷及匯入。錄影為無聲 WebM，匯入到第一個動作的等待時間取決於軟體繪圖負荷。
- art-takes 逐招搜尋正式引擎的有效命中。每張附有招式、事件刻、種子及命中結果，繪製時固定在事件後 58 毫秒。取景元件直接打包自 scene.ts，保留 WebGL 人物與場景，沒有遊戲外框或主選單。
- 三派交手錄影使用戰鬥起始存檔，採四倍速度。在觀察日夜時設定黃昏時段的起始存檔，再以實際遊戲時間跨入夜間。上述測試工具與存檔不打進遊戲。
