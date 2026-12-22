# 參考作品與權利範圍

本次以 Art RC3 的遊戲原始碼（`5158901`）及合併後相同的檔案樹為準。兩個上游均為研究來源。完整授權通知見 [THIRD_PARTY_NOTICES.txt](../THIRD_PARTY_NOTICES.txt)，建置時寫入玩家版及 Pages 的 `index.html` 原始碼，連同首頁一起離線保存。

## Procedural RPG / Brushwild

[原作](https://kevintngo.github.io/procedural-rpg/) · [固定版本與 MIT 授權](https://github.com/kevintngo/procedural-rpg/blob/941a4008cf7bc64f50de5932458c148a7cbf927d/LICENSE)

參考世界種子、以程式繪製景物、輸入與事件分離的設計。[水墨畫法紀錄](P4_程序水墨.md) 說明本作如何實作。MIT 允許商用與改寫，散布軟體副本或實質部分須保留著作權和授權通知。已一併收錄 Copyright (c) 2026 kevintngo 與完整 MIT 原文。上游另用 SIL OFL 字型，本作沒有打包這些字型或取用對方的遊戲截圖。未來若引入字型，應另核對其授權及隨附文件。

## 武俠黎明

[固定版本 README 授權段](https://github.com/lude2001/wxlm/blob/dbd4283967536e8f64e15a129ed09fc223f68af6/README.md) · [武學及師承研究](p51/SOURCE_AUDIT.md) · [交手規則比較](p51/RC4_UPSTREAM_COMBAT.md)

作者明文允許無條件使用、修改、再散布和商用原始碼，免署名且無擔保。這是自訂聲明。部分檔案另有第三方權利標示，例如 [烈焰刀](https://github.com/lude2001/wxlm/blob/dbd4283967536e8f64e15a129ed09fc223f68af6/kungfu/skill/lieyan-dao.c#L1) 及 [明玉功招式](https://github.com/lude2001/wxlm/blob/dbd4283967536e8f64e15a129ed09fc223f68af6/kungfu/skill/mingyu-gong/perform/qiong.c#L1)。無法從根目錄聲明確認這些作者的授權鏈。

本作參考修煉、師承、門派與戰鬥規則，以 TypeScript 實作，沒有將 LPC 目錄納入建置。請勿直接移植上述檔案、小說段落、人物對白、招式文案或素材。未來如需引入，先逐項確認權利並記錄出處，無法釐清時採原創內容。

## 核對範圍與限制

- 以 [基線研究](../baseline/P0-R3.md) 記錄的兩個版本做比對。上游各 134 與 9,621 個追蹤檔案，與合併時專案追蹤檔案的 SHA-256 比對均無相同檔案。
- 另比對 78 個遊戲檔案（`src/` 和 `index.html`）與上游常見原始碼、文字及資料檔。未找到相同的去空白長行（至少 56 字元）或連續 12 個相同漢字。比對無法辨識翻譯、改寫、短片段、圖像相似性或未公開的第三方權利，不能據此保證無侵權。
- 遊戲以程式生成水墨景物及聲音。README 圖片取自本作瀏覽器實測，未放入遊戲資產。Vite 自動插入的預載支援程式也附上 Vite 的 MIT 聲明。
- 本倉庫未對原創部分指定開源授權。引用上游聲明不會將整個專案改為 MIT。若要對外授權、商用或引入第三方素材，請另核對權利歸屬及適用條款。此處記錄工程查核範圍，不構成法律意見。
