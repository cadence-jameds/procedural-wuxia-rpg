# 青溪行記 ｜ 墨韻江湖・紙上山河

**[▶ 在瀏覽器開始遊戲](https://cadence-jameds.github.io/procedural-wuxia-rpg/)**　·　P5.1 Art Edition RC3　·　[GPL-3.0-only](LICENSE)　·　繁體中文　·　單機　·　支援離線

《青溪行記》是一款用程式畫出山水的武俠 RPG。從青溪村出發，你可以先去武館學劍，也可以沿溪北上逛白沙鎮，或循著一封急信走進三派恩怨。交手時，角色會依你搭配的武功自動出招，戰報逐招記下攻防。

[![遊戲首頁，斗笠行者立於松崖前，遠處群山與紅日倒映溪中](docs/gallery/cover.jpg)](https://cadence-jameds.github.io/procedural-wuxia-rpg/)

## 先走一趟江湖

1. 選 **初入江湖** 建立角色。點地面、拖曳搖桿或按方向鍵移動，走近村民交談。往南到雲松武館，找程師父學流雲劍法。
2. 在 **行囊** 裝上劍，到 **武學** 搭配外功、內功、輕功和招架。想試身手，先邀人切磋。交手時可調整速度，按「慢讀」停下來看招，再按「最新」追上戰況。
3. 打開 **世界輿圖**，選地名後按「開始引路」。沿金色虛線走過傳送陣，便能跨區尋人。用「當地地圖」找商人、師父和可調查的景物。

| 聽竹林探路 | 天池秘境登高 |
| --- | --- |
| [![竹影間的小徑與行者](docs/gallery/bamboo.jpg)](docs/gallery/bamboo.jpg) | [![天池秘境的山門、松石與瀑布](docs/gallery/summit.jpg)](docs/gallery/summit.jpg) |
| **十八區世界輿圖** | **怒濤崖交手與逐招戰報** |
| [![展開世界輿圖選取目的地](docs/gallery/atlas.jpg)](docs/gallery/atlas.jpg) | [![澄江社試煉實戰畫面](docs/gallery/combat.jpg)](docs/gallery/combat.jpg) |

以上是本作 Art RC3 的瀏覽器實機截圖，點圖可放大。試煉畫面取自測試角色。

## 可以怎麼玩

- **行走江湖**　十八個地區、十九條通路。三派門庭都能自由拜訪，正式拜師則從澄江社、葦渡門、照雪莊擇一。可以接差帖、尋訪師承，或參加門派大比。
- **自配武學**　二十八門武學、八十招，可調整招式偏好，保存三套配置。帶好補品再上場，戰後查看傷害、藥耗和修煉所得。
- **慢慢養成**　採藥、煉藥、蒐集秘籍，或安排閉關再離開。離線期間依規則結算修煉與恢復，不會自動打怪。
- **賞景聽曲**　山石、松竹與人物由程式繪製，音樂和音效由瀏覽器合成。首次操作後開始播放，可在設定調整音量、畫質、文字大小與動態效果。

## 存檔與離線遊玩

使用支援 WebGL 2 的近期瀏覽器，手機可直式操作。第一次請連網開啟，等畫面顯示「已快取」，之後可從同一網址離線重開。更新時請連網開一次，再關閉所有遊戲分頁後重新開啟。

**存檔保存在目前瀏覽器。** 換裝置、換網址、從線上版轉到本機版或清除瀏覽器資料前，先從設定匯出存檔，再於新環境的首頁匯入。

## 在本機執行

使用 Node.js 24，於專案根目錄執行以下指令。開啟終端機顯示的網址。

```sh
npm ci
npm run dev
```

若要測試離線快取，執行 `npm run build` 和 `npm run preview`，開啟 <http://localhost:4173/>。不要直接雙擊 HTML。

## 參與開發

`main` 是最新版本。每次開發先更新本機主線，從它建立新分支，完成後向 `main` 提交 PR。

```sh
git switch main
git pull --ff-only origin main
git switch -c feature/your-change
```

- **程式**　TypeScript、WebGL 2、Canvas、Web Audio、IndexedDB 與 Service Worker。遊戲執行時無需 Python 或遠端遊戲伺服器。
- **測試**　準備 Python 3 和 `jsonschema` 4.x 後執行 `npm test`。要重跑瀏覽器流程，先啟動上述 preview，在另一個終端機設定 `CHROMIUM` 為瀏覽器路徑，並以 `PROOF` 指定已存在且以斜線結尾的截圖目錄，再執行 `npm run browser`。
- **發布**　[Pages 工作流程](.github/workflows/pages.yml) 以 `main` 為來源。用 `npm run build:pages` 重現網站建置，輸出位於 `dist-pages/procedural-wuxia-rpg/`。[部署與快取說明](docs/Pages_發布紀錄.md)

[水墨畫法](docs/art/ART_RENDERING.md) · [Art RC3 驗收](docs/art-rc3/ACCEPTANCE.md) · [效能實測](docs/art-rc3/PERFORMANCE.md) · [戰鬥與養成](docs/p51/RC4.md) · [歷代操作及工程紀錄](docs/README-archive.md)

## 開發與致謝

《青溪行記》全程使用 **GPT-6.3 Astra** 開發。

- [Procedural RPG / Brushwild](https://kevintngo.github.io/procedural-rpg/)（kevintngo）提供了程序化世界與繪圖設計的參考。[原始碼與 MIT 授權](https://github.com/kevintngo/procedural-rpg/blob/941a4008cf7bc64f50de5932458c148a7cbf927d/LICENSE)
- [武俠黎明](https://github.com/lude2001/wxlm)（lude2001 與貢獻者）提供了 MUD 戰鬥、師承和修煉規則的參考。[上游授權說明](https://github.com/lude2001/wxlm/blob/dbd4283967536e8f64e15a129ed09fc223f68af6/README.md)

[來源與授權查核](docs/SOURCES.md) · [第三方授權原文](THIRD_PARTY_NOTICES.txt)。這些授權各自適用於對應的上游內容。遊戲採 [GPL-3.0-only](LICENSE)，允許商用。散布修改版時請依授權提供對應原始碼。詳見[授權範圍與品牌說明](CONTENT-LICENSE.md)。
