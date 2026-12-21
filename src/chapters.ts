import { gameVersion } from "../package.json" with { type: "json" };
export const chapters = [
  {
    version: gameVersion,
    chapterId: "ink",
    chapterTitle: "墨韻江湖・紙上山河",
    chapterSubtitle: "畫卷",
    chapterPoem: "松間一徑穿雲去，袖底千山帶雨歸。",
    releaseDate: null,
    releaseStatus: "候選本",
    theme: { ink: "#973725", ornament: "mist" },
    announcementId: "ink-art-3",
    highlights: "溪石疏密相間，雪嶺雙峰入雲。",
    newFeatures: ["沿岸可見碎石淺灘，登山時留意峭壁與斜峰。"],
    schools: ["潮湧帶出旋流，劍過捲起葦葉，梅瓣散入寒霧。"],
    balanceChanges: [],
    events: [],
    goods: [],
    ui: ["招架迸出金白火花，閃身留一抹淡影。"],
    bugFixes: ["怒濤崖松前的石臺不再顯出黑圈。"],
  },
  {
    version: "P5.1 Art Edition RC2",
    chapterId: "ink",
    chapterTitle: "墨韻江湖・紙上山河",
    chapterSubtitle: "畫卷",
    chapterPoem: "松間一徑穿雲去，袖底千山帶雨歸。",
    releaseDate: null,
    releaseStatus: "候選本",
    theme: { ink: "#973725", ornament: "mist" },
    announcementId: "ink-art-2",
    highlights: "登高看群峰起伏，過橋聽水聲入巷。",
    newFeatures: ["十八地重描山川草木，沿石階折上斷霞嶺。"],
    schools: ["澄江疊浪，葦渡分風，照雪飛梅。八十式各有起落。"],
    balanceChanges: [],
    events: [],
    goods: [],
    ui: ["細看衣襟、腰帶和隨身物件，可辨同門與行當。"],
    bugFixes: ["交鋒處的枝影淡去，手中劍路更清楚。"],
  },
  {
    version: "P5.1 Art Edition RC1",
    chapterId: "ink",
    chapterTitle: "墨韻江湖",
    chapterSubtitle: "畫卷",
    chapterPoem: "一溪煙雨入青嵐，半卷松風落袖間。",
    releaseDate: null,
    releaseStatus: "候選本",
    theme: { ink: "#973725", ornament: "mist" },
    announcementId: "ink-art-1",
    highlights: "循溪過橋，往竹林深處走。登上斷霞嶺，回看山腰雲霧。",
    newFeatures: ["青溪橋頭有柳，白沙街旁有燈。十八處山河各換新景。"],
    balanceChanges: [],
    schools: ["澄江寬袖、葦渡劍衣、照雪長衫，交手時各見一派風姿。"],
    events: [],
    goods: [],
    ui: ["循金線引路。藥泉有雨，雪嶺有飛雪。"],
    bugFixes: ["山道上的人影與引路落點隨石階一同升降。"],
  },
  {
    version: "P5.1 RC4",
    chapterId: "river",
    chapterTitle: "江湖恩仇",
    chapterSubtitle: "卷貳",
    chapterPoem: "一入江湖深似海，半生恩怨半生情。",
    releaseDate: null,
    releaseStatus: "候選本",
    theme: { ink: "#913324", ornament: "mist" },
    announcementId: "river-4",
    highlights: "怒濤崖上，聽潮人收掌待發。看清對手的蓄勢，再決定如何拆招。",
    newFeatures: ["交手前可看對手所學，交手時可看雙方蓄勢。"],
    balanceChanges: ["蓄至三層可伺機迸發。三派試煉皆會隨傷勢變招。"],
    schools: ["考校正課後三小時內，再勝所得的考校熟練減至八分之一。"],
    events: ["野外高手會使本門心法和身法。"],
    goods: ["野外交手累計十勝後，常用傷藥與回氣藥可按大包採買。"],
    ui: ["戰後可回顧傷敵最多的招法、耗氣與敗因。"],
    bugFixes: ["修正雙方同時出招時總由一方先動的問題。"],
  },
  {
    version: "P5.1 RC3",
    chapterId: "river",
    chapterTitle: "江湖恩仇",
    chapterSubtitle: "卷貳",
    chapterPoem: "一入江湖深似海，半生恩怨半生情。",
    releaseDate: null,
    releaseStatus: "候選本",
    theme: { ink: "#913324", ornament: "mist" },
    announcementId: "river-3",
    highlights: "江岸有遺卷，雪嶺傳來求救的哨聲。帶好藥囊，循差帖走一趟。",
    newFeatures: ["藥囊可備三份常用藥，預先設定服藥時機與保留數量。"],
    balanceChanges: [
      "交手時出招、運氣、閃避與招架各有所得。重挑同一對手，體悟漸少。",
    ],
    schools: ["三派差帖可循跡尋人，護送途中可交涉、繞路或迎戰。"],
    events: ["失物須循線索取回，採集、追捕與救援須親赴現場。"],
    goods: ["村鎮和藥泉谷可補貨。野貨每日典賣六兩，餘貨可寄存或轉贈。"],
    ui: ["交手可切換三種速度。設定與行記都可翻閱江湖指南。"],
    bugFixes: ["修正葦渡師父配劍後，考校仍沿用空手補正的問題。"],
  },
  {
    version: "P5.1 RC2",
    chapterId: "river",
    chapterTitle: "江湖恩仇",
    chapterSubtitle: "卷貳",
    chapterPoem: "一入江湖深似海，半生恩怨半生情。",
    releaseDate: null,
    releaseStatus: "候選本",
    theme: { ink: "#913324", ornament: "mist" },
    announcementId: "river-2",
    highlights: "山門傳來一封差帖。昔日同窗已在擂上等你，野渡又有故人出沒。",
    newFeatures: [
      "三派差帖各有十二種。到師門查閱晉升條件，沿師承名冊尋訪引薦人。",
    ],
    balanceChanges: [
      "師父指點要看悟性、基本功與交情。八十式可配五種戰法，疊浪、劍勢與寒氣各有收放。",
    ],
    schools: ["巡值改為每五分鐘一次。傳位要看本門修為、支持與平事之功。"],
    events: ["在野地點選遊俠便可相逢。懸榜與沿途交手共用勝負記錄。"],
    goods: ["辦差、採集與探尋可得新物，遺珍簿可查來處。"],
    ui: ["武學譜分別記下戰法與偏好，恩仇簿可查往日過節。"],
    bugFixes: ["切磋舊誼可留，重複交手不再反覆增進主修。"],
  },
  {
    version: "P5.1 RC1",
    chapterId: "river",
    chapterTitle: "江湖恩仇",
    chapterSubtitle: "卷貳",
    chapterPoem: "一入江湖深似海，半生恩怨半生情。",
    releaseDate: null,
    releaseStatus: "候選本",
    theme: { ink: "#913324", ornament: "mist" },
    announcementId: "river-1",
    highlights: "山門外，舊雨新知各有來路。此去一別，江湖再見，是敵是友？",
    newFeatures: ["江湖邸報收錄各篇章的消息，行旅途中也可在設定裡翻閱。"],
    balanceChanges: [
      "外功、內功、輕功和招架可分別配置。招式能逐一調整偏好，無招可用時仍會平擊。",
    ],
    schools: [
      "三派各有五位進階師父。照名冊輪值、累積貢獻，循引薦向上拜師。辭門後已學武功仍在。",
    ],
    events: ["九處野地可探訪，懸榜委託可重接。先勝當地遊俠，再尋精英與隱士。"],
    goods: [
      "在藥泉谷採芝、求方、開爐。青溪村民與白沙鎮接引師父可代管六十格物品。",
    ],
    ui: ["卷首新添題詩與篇章印記。讀完邸報，點卷末的「閱畢」便可收起朱點。"],
    bugFixes: ["戰報開戰即追至最新一行。上翻即可停追，按「最新」回到末行。"],
  },
  {
    version: "P5.0",
    chapterId: "gates",
    chapterTitle: "初入門庭",
    chapterSubtitle: "卷壹",
    chapterPoem: "",
    releaseDate: null,
    releaseStatus: "前篇",
    theme: { ink: "#81341f", ornament: "plain" },
    announcementId: "gates-3",
    highlights: "青溪村外，三家山門初開。未拜師也能訪門。",
    newFeatures: ["三派各開三地。十八處山水間，循金線可一路引至目的地。"],
    balanceChanges: [
      "閉關可先看預計進境。基本功、悟性與所在之地都會影響修煉。",
    ],
    schools: ["訪澄江社、葦渡門與照雪莊，可接下九件委託，挑戰三位試煉高手。"],
    events: ["六段奇遇各有兩種抉擇，訪遍一門可得紀念稱號。"],
    goods: ["隨身行囊三十格，換裝前可比較攻防。"],
    ui: ["輿圖可縮放，當地圖可尋人。交手後可慢讀戰報，查看得失。"],
    bugFixes: ["修正與洞中客等人交手時無法存檔的問題。"],
  },
];
export const issue = chapters[0];
const seen = new Set<string>();
export function flag(key: string, write = false) {
  const id = "qingxi.paper." + issue.announcementId + "." + key;
  if (write) seen.add(id);
  try {
    if (write) localStorage.setItem(id, "1");
    return seen.has(id) || localStorage.getItem(id) === "1";
  } catch {
    return seen.has(id);
  }
}
export function paper(index: number) {
  const c = chapters[index];
  const groups: [string, string[]][] = [
    ["新增內容", c.newFeatures],
    ["武學調整", c.balanceChanges],
    ["門派變動", c.schools],
    ["江湖事件", c.events],
    ["物品與裝備", c.goods],
    ["介面改善", c.ui],
    ["問題修正", c.bugFixes],
  ];
  return `<section class="gazette"><center>青溪行記　·　${index ? "歷代版本" : "本期篇章"}<h2>${c.chapterTitle}</h2>${c.version}　${c.releaseDate ?? c.releaseStatus}</center><p>${c.highlights}</p>${groups
    .filter(([, v]) => v.length)
    .map(
      ([k, v]) =>
        "<h3>" + k + "</h3>" + v.map((t) => "<p>" + t + "</p>").join(""),
    )
    .join(
      "",
    )}<h3>歷代版本</h3>${chapters.map((x, i) => `<button data-act="paper:${i}" ${index === i ? 'class="primary" aria-current="page"' : ""}>${x.version} · ${x.chapterTitle}</button>`).join("")}<hr><button data-act="${index ? "paper:0" : "readpaper"}">${index ? "回到本期" : "閱畢 · 收卷"}</button></section>`;
}
