import { C, loc, npc, item, art, move } from "./data.ts";
import type { WorldLocation, Shop } from "./types.ts";
export interface Chronicle {
  river?: import("../sim/river.ts").River;
  gates?: import("./gates.ts").Visits;
  atlas?: 2 | 3 | 4;
  destination?: string;
  teacher: string;
  stories?: import("../sim/stories.ts").Stories;
  study?: import("../sim/study.ts").Study;
  exam?: string;
  heir: boolean;
  stage: number;
  job: "idle" | "accepted" | "ready";
  visited: string[];
  cave: number;
  visitedRooms: number[];
  keys: number[];
  victories: string[];
  sparDay: number;
  letters: string[];
}
export const clans = [
  {
    id: "tide",
    name: "澄江社",
    teacher: "npc.tide",
    where: "loc.ferry",
    style: "疊浪掌",
    finish: "潮打空城",
    power: 14700,
    weapon: false,
  },
  {
    id: "reed",
    name: "葦渡門",
    teacher: "npc.reed",
    where: "loc.market",
    style: "秋葦劍法",
    finish: "孤舟過雨",
    power: 16500,
    weapon: true,
  },
  {
    id: "plum",
    name: "照雪莊",
    teacher: "npc.plum",
    where: "loc.valley",
    style: "照雪掌",
    finish: "雪落千峰",
    power: 15400,
    weapon: false,
  },
];
export const realms = [
  "初入江湖",
  "初窺門徑",
  "略有小成",
  "登堂入室",
  "融會貫通",
  "一代宗師",
];
export const gates = [
  [10, 5],
  [25, 15],
  [45, 30],
  [65, 50],
  [90, 75],
];
export const wanderers = ["npc.crane", "npc.sparrow", "npc.heron"];
export const foes = ["npc.ridge", "npc.cavern", "npc.summit"];
const places: [
  string,
  string,
  WorldLocation["kind"],
  number,
  number,
  string,
][] = [
  ["market", "白沙鎮", "town", 0, -48, "npc.reed"],
  ["ferry", "石渡", "ferry", 54, -48, "npc.tide"],
  ["valley", "藥泉谷", "valley", -54, -48, "npc.plum"],
  ["ridge", "斷霞嶺", "ridge", 54, -100, foes[0]],
  ["cavern", "回聲洞", "dungeon", -54, -100, foes[1]],
  ["summit", "天池秘境", "dungeon", 0, -100, foes[2]],
];
export const north = places.map(([code, name, kind, x, z, owner], i) => {
  const id = "loc." + code,
    safe = i < 3;
  const p: WorldLocation = {
    id,
    name,
    kind,
    anchorX: x * 4000,
    anchorZ: z * 4000,
    connectionIds: [],
    sceneRecipeId: "scene." + code,
    allowedCombatMode: safe ? "spar" : "fight",
    safe,
    npcIds: [owner, ...(safe ? [...wanderers] : [])],
    trainingPlaceBp: kind === "valley" ? 14000 : 11000,
  };
  loc[id] = p;
  return p;
});
export const paths = [
  [0, 0, 0, -48],
  [-54, -48, 54, -48],
  [-54, -48, -54, -100],
  [54, -48, 54, -100],
  [-54, -100, 54, -100],
];
export const allPlaces = [...C.locations, ...north];
export const oldPlaces = allPlaces.map((l) =>
  l.anchorZ < 0 ? { ...l, anchorX: l.anchorX / 4, anchorZ: l.anchorZ / 4 } : l,
);
export const oldLoc = Object.fromEntries(oldPlaces.map((l) => [l.id, l]));
export const residents = [...north.map((l) => l.npcIds[0]), ...wanderers];
for (const [i, id] of residents.entries()) {
  const hostile = foes.includes(id);
  const n = structuredClone(npc[hostile ? "npc.bandit" : "npc.master"]);
  Object.assign(n, {
    id,
    name: [
      "柳渡",
      "沈潮",
      "方晴",
      "紅巾客",
      "洞中客",
      "玄衣客",
      "遊俠",
      "行者",
      "隱士",
    ][i],
    factionId: clans.find((c) => c.teacher === id)?.id ?? clans[i % 3].id,
  });
  npc[id] = n;
}
for (const c of clans) {
  const id = "art." + c.id,
    base = c.weapon ? "art.sword" : "art.palm";
  const m = art[base].moveIds[0],
    free = "move." + c.id,
    full = free + ".return";
  art[id] = {
    ...art[base],
    id,
    name: c.style,
    schoolId: c.id,
    moveIds: [free, full],
  };
  move[free] = {
    ...move[m],
    id: free,
    name: (
      { tide: "聽潮", reed: "蘆花飛", plum: "踏雪" } as Record<string, string>
    )[c.id],
    artId: id,
    powerBpByHit: [c.weapon ? 10400 : 9700],
  };
  move[full] = {
    ...move[m],
    id: full,
    name: c.finish,
    artId: id,
    requiredLevel: 2,
    powerBpByHit: [c.power],
    cooldownTicks: 39,
    mpCost: 8,
  };
}
item["item.coat"] = {
  id: "item.coat",
  name: "青布衫",
  category: "armor",
  equipSlot: "armor",
  stackCap: 1,
  quality: "fine",
  basePrice: 12,
  statModifiers: { def: 7 },
};
item["item.jade"] = {
  id: "item.jade",
  name: "聽泉玉",
  category: "accessory",
  equipSlot: "accessory",
  stackCap: 1,
  quality: "rare",
  basePrice: 32,
  statModifiers: { accuracy: 8, atk: 3 },
};
export const bazaar: Shop = {
  id: "shop.market",
  locationId: "loc.market",
  priceBp: 10000,
  availabilityEventId: null,
  stock: ["sword", "herb", "coat", "jade"].map((id, i) => ({
    templateId: "item." + id,
    qty: [3, 8, 4, 0][i],
    cap: 12,
  })),
};

item["item.sash"] = {
  id: "item.sash",
  name: "雲紋履",
  category: "armor",
  equipSlot: "shoes",
  stackCap: 1,
  quality: "rare",
  basePrice: 38,
  statModifiers: { speedMmPerSec: 550, evasion: 6 },
};
bazaar.stock.push({ templateId: "item.sash", qty: 0, cap: 12 });

// Master assessment v1. Changes only an explicitly started assessment.
export const assessment = {
  attack: [0, 4, 13, 25, 39, 56],
  defense: [0, 9, 24, 49, 76, 109],
  reedAttack: 9,
  reedDefense: 16,
  externalPercent: 86,
  innerPercent: 62,
} as const;
export const assessmentRC2 = { externalPercent: 30, innerPercent: 20 } as const;
