import { gameVersion } from "../../package.json" with { type: "json" };
export const chapters = [
  {
    version: gameVersion,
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
    balanceChanges: [],
    schools: [],
    events: [],
    goods: [],
    ui: ["卷首新添題詩與篇章印記。讀完邸報，點卷末的「閱畢」便可收起朱點。"],
    bugFixes: [],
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
