import { timer, road, remedy } from "../sim/tonic.ts";
import { R } from "../content/data.ts";
import { assessmentRC2 } from "../content/north.ts";
import { limits, tuning } from "../content/jiang.ts";
import { button, line, link } from "./river.ts";
const sec = (n: number) => n / R.tickHz;
export function handbook(i: number) {
  const d = road(),
    t = tuning;
  const pages = [
    [
      "起步",
      "點地面走動，或按住搖桿、方向鍵。走近青溪村民，按「與青溪村民交談」。先在村裡備好藥。",
    ],
    [
      "山河輿圖",
      "打開地圖，點地名預覽，再按「開始引路」。金線指向下一站，走近陣紋換區。當地圖的編號可帶你找人。",
    ],
    [
      "試招",
      "到雲松武館找程師父切磋。交手自動出招，危急時可撤退。選戰法決定搶攻、守勢或節省內力。點戰速只加快交手。戰報上翻停捲，按「最新」跟讀。",
    ],
    [
      "藥囊",
      remedy[0].name +
        "可" +
        remedy[0].desc +
        "。行囊中指定快捷藥。平時隔 " +
        sec(timer.rest) +
        " 秒，戰中隔 " +
        sec(timer.combat) +
        " 秒，最多 " +
        timer.limit +
        " 服。解厄另隔 " +
        sec(timer.cure) +
        " 秒。切磋、考校及大比禁藥。",
    ],
    [
      "自動服藥",
      "開藥囊自行啟用。初設氣血低於 " +
        d.hp +
        "%、內力低於 " +
        d.mp +
        "% 才服，先顧氣血。可保留存量，珍藥預設不用。戰後門檻為零就不追補。",
    ],
    [
      "根底與修煉",
      "臂力助攻，根骨護身，身法助閃避，悟性利閉關與領悟，心性養內力。到藥泉谷選武學閉關，打坐回氣。實戰依命中、運氣、閃避和招架分記心得。重挑、懸殊與無效拖延所得有限。",
    ],
    [
      "配置與招式",
      "在武學頁換外功、心法、輕功、招架。用劍先佩劍，已習武學可看每招解鎖等級。到招式偏好調整輕重，留意招式距離和耗氣。",
    ],
    [
      "拜師請益",
      "石渡、白沙鎮、藥泉谷各有接引師父。拜師後完成兩封急信，請師父傳真傳。花潛能請教，到頂依名冊求引薦。考校當日首勝，距上回正課未滿三小時只得八分之一。正課外功得 " +
        assessmentRC2.externalPercent +
        "%，心法得 " +
        assessmentRC2.innerPercent +
        "%。",
    ],
    [
      "領差",
      "從人物進江湖恩仇，查本派名冊與差帖。接差後點追蹤引路，到場選擇，最後向接引師父覆命。護送可暫停，切記回原處續行。",
    ],
    [
      "離門與身後事",
      "叛師降好感 " +
        t.betray +
        "，每次師授上限減 " +
        t.capLoss +
        " 級，最多減 " +
        t.maxLoss +
        " 級。死鬥落敗損銀 " +
        t.silver +
        "%、潛能 " +
        t.potential +
        "%、參戰熟練 " +
        t.xp +
        "%，重傷 " +
        t.injury / 60 +
        " 分鐘。",
    ],
    [
      "門中傳位",
      "每 " +
        t.contest +
        " 日比武爭首席。副掌門須累計 " +
        limits[8] +
        " 貢獻，另看委託、認可和考校。名冊可查掌門傳位條件，消費貢獻不會降職。",
    ],
    [
      "採藥與丹房",
      "藥泉谷採藥，丹房列出所缺材料。自煉得雙份，藥鋪按期補貨。食物須慢慢吃，交手時無暇進食。",
    ],
    [
      "行囊與存檔",
      "村鎮能寄存物品。遊戲自動保存於此瀏覽器。換機、改網址或清除資料前，先在設定匯出存檔，到新首頁匯入。",
    ],
  ];
  const page = pages[i];
  return page
    ? line(i + 1 + " / " + pages.length + "　" + page[0], page[1]) +
        button("finishGuide", i === pages.length - 1 ? "收卷" : "略過引導") +
        (i + 1 < pages.length
          ? button("leaf:" + (i + 1), "下一頁", "primary")
          : "") +
        button("leaf:all", "指南全卷")
    : button("leaf:0", "從頭引導") +
        link("kit", "翻看藥囊") +
        pages.map(([name, text]) => line(name, text)).join("");
}
