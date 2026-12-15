# RC3 機制依據

基準 59fc38f955db0835ecdce10c1292d818ba5cbaf4。保留 RC2.md、RC2_CATALOG.md、RC2_GROWTH.csv 和 RC2_DUELS.csv。原來每組 120 場，15、30、55、80 級輪換、劍系持木劍其餘徒手，五流派與五戰法。分組重算如下，舊報表沒有逐場裝備及等級，不能從平均數推回分位數。

核對 GitHub 及本機 wxlm 原始碼 dbd4283967536e8f64e15a129ed09fc223f68af6。以下是靜態研究，未搬入上游程式與素材，授權調查見 SOURCE_AUDIT.md。重跑 python tools/rc3-audit.py 上游目錄。

|上游路徑|可確認行為|青溪行記的取捨|
|---|---|---|
|clone/misc/jinchuang.c 23–32、clone/vip/xueyao.c 42–63|檢查忙碌與有效氣血，前者治療 250，後者可補滿，設忙碌 2|保留實物及上限檢查，改採百分比與分組冷卻|
|cmds/usr/set_auto_eat_yao.c 19–84|角色環境保存氣、精、內各百分比|單機角色以氣血、內力、保留量及稀有度選藥|
|d/guanwai/obj/mantou.c 16–17|食物剩餘 4、供給 30|本作不加飢餓值，消耗一份按前景時間分攤|
|feature/skill.c 519、559，adm/daemons/combat/combat_killer_reward.h 121–134|技能成長檢查與擊敗強敵的經驗判斷|有效招架、實傷與對手差距折算四欄心得|
|adm/daemons/questd.c 496、586、1067、1241|任務對象與角色綁定|用差帖序號與實體座標保存，不以名稱認領|

RC2 的回春散、養元丸各回 80，接骨膏減傷期 60 秒，凝神丹兩分鐘，另有採集遺珍、青葉草，沒有持續食物與戰鬥服用。舊倉庫 60 格、行囊 30 格、採集 30 秒，安全地按根骨恢復。新比例、物價、時鐘、任務與收益均為單機設計。

~~~
clone/misc/jinchuang.c [30, 32]
clone/vip/xueyao.c [63]
cmds/usr/set_auto_eat_yao.c [20, 34, 36, 62, 64, 76, 77]
d/guanwai/obj/mantou.c [17]
feature/skill.c [559]
adm/daemons/questd.c [496, 586, 1067, 1241]
adm/daemons/combat/combat_killer_reward.h [123, 290]
澄江 5.0
葦渡 4.67
照雪 5.119
高十級 4.86
一般 3.258
精英 3.546
隱士 3.473
怒濤 3.937
千葦 3.661
雪嶺 4.698
~~~
