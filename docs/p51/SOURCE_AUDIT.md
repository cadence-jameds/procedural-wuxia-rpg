# 原始規則稽核

上游 [lude2001/wxlm](https://github.com/lude2001/wxlm/tree/dbd4283967536e8f64e15a129ed09fc223f68af6)，dbd4283967536e8f64e15a129ed09fc223f68af6。README 授權段允許不限用途使用、複製、改寫及重散布程式碼，無擔保。未推定第三方素材有同等權利。本版只取機制，招式、角色、美術與 TypeScript 實作沿用本作或新作。上游未放進發行包。

以 python tools/p51-audit.py 上游目錄 批次讀取本專案基線、契約及驗收記錄，並索引上游 LPC。見 source.txt 的版本、檔案長度、宣告與呼叫統計。查讀 18 個指定檔案，技能目錄 1025 個 c/h，戰鬥目錄 14 個。未架設 LPC 伺服器或逐一執行上游技能。

|上游位置與呼叫|本作取捨|
|---|---|
|feature/skill.c、attribute.c，enable → map_skill，perform → query_skill_mapped，技能的 valid_enable、valid_learn、query_action|分開已學與裝配，依條件選招，保留本作六屬性、幀序與招式模板|
|feature/apprentice.c，apprentice → recruit_apprentice → assign_apprentice，learn → can_learn_from、query_skill，practice → auto_lian|師承與已學技能分開。learn.c 第125行師父等級扣 betrayer/times × 2。扣除最多十級與贖罪是本作設定|
|expell → skill_expell_penalty，multi_family_master 記錄學習及家族欄位|採單一現役籍貫，離門保留所學，不搬用原版處罰|
|fight_ob 與 kill_ob，combat_do_attack、do_damage、skill_power、combat_hatred|區分切磋與死鬥，單機加入雙方同意的賭約。保留本作五次亂數判定|
|familyd.c、rank.h 第14–29行依 gongxian 嚴格大於九階分界；get_practice_buff 有 duration、effect。shouxi.h 另存首席名單與週期重置，fame.h、hatred.h 分開計分|採整數門檻，獨立首席與掌門。大比改遊戲日。無永久練功倍率|
|afkd.c 的 study_afk、research_afk、derive_afk、practice_afk|本作沿用有限補算，不移植離線指令或離線戰鬥|
