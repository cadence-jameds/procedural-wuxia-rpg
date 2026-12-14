import { allPlaces as base, clans } from "./north.ts";
import { loc, npc } from "./data.ts";
import type { WorldLocation } from "./types.ts";
const rows = [
  [
    "tidehall",
    "澄江水寨",
    "ferry",
    "棧橋分兩翼圍船塢",
    ["渡船簿", "斷纜", "水尺"],
    ["接引人沈泊", "船工余六"],
  ],
  [
    "tidecourt",
    "聽潮臺",
    "tidehall",
    "半環石階繞潮池",
    ["潮汐刻線", "木樁", "石鼓"],
    ["教習方瀾", "弟子趙小舟"],
  ],
  [
    "tidewild",
    "怒濤崖",
    "tidecourt",
    "斷崖曲徑與瀑下平台",
    ["警示旗", "錨環", "浪蝕碑"],
    ["守望人吳汀", "試煉者段驚濤"],
  ],
  [
    "reedhall",
    "葦渡山門",
    "market",
    "牌樓通向雙院",
    ["訪客帖", "斷劍鞘", "路碑"],
    ["接引人葉荻", "守門人何遙"],
  ],
  [
    "reedcourt",
    "洗劍池",
    "reedhall",
    "雙橋跨池中央劍坪",
    ["磨石", "劍架", "池中倒影"],
    ["教習柳衡", "弟子陸苒"],
  ],
  [
    "reedwild",
    "千葦迷林",
    "reedcourt",
    "蘆叢三岔路盡頭相通",
    ["繫帶竹", "折葦", "孤舟"],
    ["引路人白笙", "試煉者顧穿林"],
  ],
  [
    "plumhall",
    "照雪山莊",
    "valley",
    "覆雪廊道及內院藥房",
    ["藥箱", "雪印", "門燈"],
    ["接引人梅素", "藥童阿朔"],
  ],
  [
    "plumcourt",
    "寒梅庭",
    "plumhall",
    "梅林圍棋亭石徑迴環",
    ["梅枝", "練功石", "殘棋"],
    ["教習江晴", "弟子林霜"],
  ],
  [
    "plumwild",
    "雪嶺古道",
    "plumcourt",
    "積雪坡道穿石門通峰頂",
    ["風旗", "殘橋碑", "雪松"],
    ["守道人祁白", "試煉者秦望雪"],
  ],
] as const;
const notes = [
  [
    "末行的船錢記了兩遍，第二筆旁畫著一朵水花。",
    "纜頭的麻絲朝外翻捲，是給急流生生扯斷的。",
    "水痕掩到第七格，木尺背面夾著一頁舊簿。",
    "雙棧合攏處能避橫浪，水寨的船隻總是倒著入塢。",
  ],
  [
    "最深的一道白線，竟比石臺還高半尺。",
    "三根木樁並不等高，正好踏出浪來浪去的節拍。",
    "石面向內微凹，潮水一拍，鼓腹便嗡嗡作響。",
    "聽潮臺的半圈石階，能把遠浪聲送到池心。",
  ],
  [
    "紅旗結了三重繩，布邊已被鹽霜咬白。",
    "鐵環上磨出兩道深溝，指向瀑後的平臺。",
    "碑上只剩一個「留」字，餘下全讓水磨平了。",
    "怒濤崖舊是繫船處，退潮時石道才露出全貌。",
  ],
  [
    "來客不記姓氏，只留一筆渡河時的天色。",
    "鞘口有一道新裂，葦絮裡還嵌著半片銅。",
    "石上幾個字已磨平，側著看才見深淺。",
    "葦渡雙院一問劍，一待客，共用一座山門。",
  ],
  [
    "石上細痕長短相間，凹處積滿清水。",
    "最末一格空著，架腳卻有新濕的鞋印。",
    "倒影一晃，池底有一點黃光隨波而動。",
    "兩橋通向同一方劍坪，池水靜時能照見腳步。",
  ],
  [
    "褪色的布條只繫在向陽一側。",
    "折口還青，順著倒伏的方向能望見水面。",
    "船底乾透，槳下壓著三片同樣的葦葉。",
    "千葦看似無路，三道小徑卻都通往舊舟。",
  ],
  [
    "箱底墊著乾梅葉，一包止寒散還留著餘溫。",
    "小小的足印從藥房繞到長廊，忽然斷了。",
    "燈芯縮成一豆，雪地上映著細碎的爪印。",
    "莊中藥房面南，兩側長廊替病客擋住山風。",
  ],
  [
    "枝頭一紅一白，原來有兩株梅長在了一起。",
    "石心被坐得發亮，背風的一面竟沒有霜。",
    "白子圍著一片空地，黑子尚有一線生機。",
    "寒梅庭繞亭成環，走一圈恰好行完一輪吐納。",
  ],
  [
    "旗尖直指山下，坡頂的風反倒靜了。",
    "碑背刻著舊橋的長度，字隙裡全是冰。",
    "松下積雪最淺，從枝隙望去，群峰低於足下。",
    "古道石門記著雪線的位置，過門便可看見峰頂。",
  ],
];
export const sites = rows.map(
  ([code, name, from, view, objects, people], i) => {
    const clan = clans[Math.floor(i / 3)],
      stage = i % 3,
      id = "loc." + code,
      safe = stage !== 2;
    const x = [416, 608, 800, 400, 592, 784, -416, -608, -800][i],
      z = [-192, -192, -192, 0, 192, 384, -192, -192, -192][i];
    const npcIds = people.map((name, j) => {
      const key = "p5." + code + (j ? ".guest" : ".host");
      npc[key] = { ...npc["npc.master"], id: key, name, factionId: clan.id };
      return key;
    });
    const place: WorldLocation = {
      ...loc[clan.where],
      id,
      name,
      npcIds,
      anchorX: x * 1000,
      anchorZ: z * 1000,
      kind: safe ? "school" : "ridge",
      safe,
      allowedCombatMode: "spar",
      trainingPlaceBp: 12000,
      sceneRecipeId: "scene." + code,
    };
    loc[id] = place;
    const position = (a: number, b: number) => ({
      xMm: (x + a) * 1000,
      zMm: (z + b) * 1000,
    });
    const stops = [position(-3, 1), position(3, 1)];
    const relics = objects.map((name, j) => ({
      name,
      id: "p5." + code + "." + ["a", "b", "c"][j],
      text: notes[i][j],
      ...position(
        ...(
          [
            [-4, -5],
            [4, -5],
            [0, 5],
          ] as [number, number][]
        )[(j + i) % 3],
      ),
    }));
    return {
      code,
      clan,
      stage,
      id,
      i,
      name,
      from: "loc." + from,
      view,
      place,
      stops,
      relics,
      lore: notes[i][3],
      npcIds,
    };
  },
);
export type Site = (typeof sites)[number];
export const siteAt = (id: string) => sites.find((t) => t.id === id);
export const allPlaces = [...base, ...sites.map((s) => s.place)];
export const guests = sites.flatMap((t) => t.npcIds);
export type Visits = { seen: string[]; found: string[]; pins: boolean };

export const trialHealth: Readonly<Record<string, number>> = {
  "loc.tidewild": 70,
  "loc.reedwild": 55,
  "loc.plumwild": 135,
};
