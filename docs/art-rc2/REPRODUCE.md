# 私人驗收重跑方法

Node.js 24、Python 3、Chromium、Playwright Core。工程測試另需 jsonschema，拼版使用 ImageMagick。影片需安裝 Playwright 相容的 FFmpeg。僅玩家啟動器會進入遊戲包。所有瀏覽器測試請用測試帳戶或隔離的瀏覽器環境。

在工作樹根目錄依序執行。先用 git archive 分別展開 e4e9cb3 及 43d0dcd 至工作目錄的 rc1、old。各版本都先安裝鎖定依賴與建置，在不同本機連接埠提供 dist。本次使用解開的玩家包內 play.mjs，參考版 Art RC1 用 4191，遊戲 RC4 用 4193，候選版用 4192。開卷字距修正另用 4194。遊戲中畫面及效能在字距修改前拍攝，兩個候選包的 JavaScript 經逐位元組核對一致。

```sh
npm ci
npm test
npm run build
export A="$PWD/../paper"
mkdir -p "$A"/{ref,before,shots,moves,ui,cover,regression,log}
python tools/package.py "$A/../Qingxi-Ink-RC2.zip"
export QINGXI_URL=http://127.0.0.1:4192/
node tests/art-core.mjs "$A/rc1"
node tests/art-core.mjs "$A/old"
node tests/rc3-routes.mjs
node tests/paper-wardrobe.mjs
export PROOF="$A/regression/"
npm run browser
node tests/p51-encounters.mjs
node tests/art-landing.mjs
node tests/rc4-import.mjs /path/to/RC3-in-flight.json
PROOF="$A/ui" node tests/art-screen.mjs
PROOF="$A/cover" node tests/art-screen.mjs cover
QINGXI_URL=http://127.0.0.1:4193/ PHONE=1 PROOF="$A/ref" node tests/paper-plates.mjs qingxi
QINGXI_URL=http://127.0.0.1:4191/ PHONE=1 PROOF="$A/before" node tests/paper-plates.mjs
PHONE=1 PROOF="$A/shots" node tests/paper-plates.mjs
PROOF="$A/moves" node tests/paper-takes.mjs
PROOF="$A" node tests/paper-film.mjs qingxi bamboo market ridge tide reed plum
PROOF="$A/path" CLIMB=1 node tests/paper-film.mjs ridge
python tools/paper-pairs.py "$A"
```

rc4-import 需要舊戰鬥存檔，使用測試工具產出的副本。paper-takes 可在末尾指定序號單獨補拍。單張補拍保留原始事件清冊，取景時刻可能相差數幀。影片保留原始時間軸，開頭可能包含載入、匯入和關閉回報。錄影如遇高負載，請減少同時運作的其他程式。

效能逐一量測。不要與錄影同時進行。以下輸出為產生 PERFORMANCE 的原始資料。工具 paper-review 另讀取驗收包 logs 同名紀錄並組裝離線索引。

```sh
bash tools/paper-size.sh > "$A/log/bytes"
QINGXI_URL=http://127.0.0.1:4191/ node tests/paper-perf.mjs > "$A/log/base.jsonl"
node tests/paper-load.mjs "$A/rc1" > "$A/log/stress1"
node tests/paper-perf.mjs > "$A/log/final.jsonl"
node tests/paper-load.mjs . > "$A/log/stress2"
QINGXI_URL=http://127.0.0.1:4191/ node tests/paper-perf.mjs > "$A/log/recheck.jsonl"
python tools/paper-report.py "$A"
python tools/paper-review.py "$A" .. screens film moves review
```
