import { find } from "./finds.ts";
import { achieve } from "./duties.ts";
import { insight } from "./progression.ts";
import { art, loc, item, check, npc } from "../content/data.ts";
import { syllabus } from "../content/jiang.ts";
import { bag, seed } from "../core/math.ts";
import type { GameSave } from "../content/types.ts";
import { visitor } from "./honor.ts";
import { startBattle } from "./combat.ts";
import { day } from "./river.ts";
import { potential, grant, cost } from "./study.ts";
import { grade, house, log } from "./school.ts";
import { give } from "./inventory.ts";
export const regions = [
  "bamboo",
  "ridge",
  "cavern",
  "summit",
  "tidewild",
  "reedwild",
  "plumwild",
  "valley",
  "ferry",
].map((id) => "loc." + id);
export const texts = syllabus.flat();
export const scrollId = (id: string) => "item.book" + texts.indexOf(id);
for (const id of texts) {
  const key = scrollId(id);
  item[key] = {
    id: key,
    category: "consumable",
    name: "《" + art[id].name + "》",
    basePrice: 28,
    quality: "normal",
    stackCap: 5,
    statModifiers: {},
  };
}
const names =
  "青篁客 石衣賊 蝠影客 負霜人 赤帆盜 蓑衣匪 雪貂客 盜藥人 攔舟客 竹哨客 嶺頭刀 洞裡梟 山魈子 斷纜賊 迷津盜 踏雪賊 假郎中 水耗子 逐葉客 鷹愁客 暗窟僧 守潭人 破浪徒 執葦客 竹海夜叉 斷霞鷹王 聞聲叟 冰湖狂士 裂帆蛟 葦蕩鬼 雪路判官 奪泉客 鐵索王 藏風翁 眠鶴姑 抱甕生".split(
    " ",
  );
export const foes51 = names.map((name, n) => {
  const r = n < 24 ? n % 9 : n < 33 ? n - 24 : [0, 3, 7][n - 33],
    elite = n >= 24,
    master = n >= 33,
    place = regions[r],
    id = "wild.n" + n;
  npc[id] = {
    ...npc["npc.master"],
    id,
    name,
    hostile: true,
    criticalQuest: false,
  };
  return {
    id,
    name,
    place,
    n,
    elite,
    master,
    level:
      [2, 12, 17, 32, 20, 23, 26, 5, 7][r] +
      (master ? 48 : elite ? 22 : Math.floor(n / 9) * 5),
    drop: texts[n % 20],
    resource: "item.m" + r,
    rate: master ? 100 : elite ? 38 : 9,
  };
});
export function wild() {
  return {
    cool: {} as Record<string, number>,
    kills: {} as Record<string, number>,
    pages: {} as Record<string, number>,
    studied: {} as Record<string, number>,
    secret: {} as Record<string, number>,
    errand: "",
    wins: 0,
  };
}
export function pages(s: GameSave, a: string, n = 1) {
  const j = s.book!.river!;
  j.pages[a] = Math.min(j.change ? 1e9 : 30, (j.pages[a] ?? 0) + n);
}
import {fieldKit} from "./rivals.ts"
export function summon(s: GameSave, a: (typeof foes51)[number]) {
  visitor(
    s,
    a.id,
    a.level,
    ["art.j00", "art.j20", "art.j30", "art.j21", "art.j01"][a.n % 5],
  );
 if(s.book?.river?.road?.rules)fieldKit(s,a.id,a.n,a.level)
}
export function wildAction(s: GameSave, key: string, x: string) {
  const p = s.player,
    j = s.book!.river!,
    a = foes51.find((a) => a.id === x),
    here = p.locationId,
    i = house(s),
    f = j.halls[i];
  if (key === "hunt" || key === "order") {
    check(a && a.place === here, "請先到達當地");
    if (key === "order") {
      check(a.n < 15 && (!j.errand || j.errand === x), "請先完成手上委託");
      j.errand = j.errand ? "" : x;
      return;
    }
    check((j.cool[x] ?? 0) <= s.activeTick, "此人尚未歸來");
    if (a.elite)
      check(
        foes51.some(
          (t) =>
            t.place === here &&
            (!a.master ? !t.elite : t.elite && !t.master) &&
            j.kills[t.id],
        ),
        "先勝過此地前一階對手",
      );
    for (const id of j.visitors.filter((id) => id.startsWith("wild."))) {
      delete s.inventories[s.actors[id].inventoryId];
      delete s.npcStates[id];
      delete s.actors[id];
      j.visitors.splice(j.visitors.indexOf(id), 1);
    }
    summon(s, a);
    if (j.road && a.elite)
      bag(s, s.actors[x]).items.push({
        templateId: "item.rx0",
        quantity: 1,
        rolledModifiers: {},
        boundFlag: true,
        instanceId: "inst." + s.nextGlobalEventSeq++,
      });
    j.duel = { mode: "field", stake: 0, id: x };
    return startBattle(s, x, "spar", false);
  }
  if (key === "seek") {
    check(
      regions.includes(here) && j.secret[here] !== day(s),
      "此地今日無新線索",
    );
    j.secret[here] = day(s);
    const v = texts[seed(s.worldSeed, here, day(s)) % texts.length];
    pages(s, v);
    potential(s, 1);
    const clue = 6 + (regions.indexOf(here) % 3);
    log(
      s,
      loc[here].name +
        [" · 殘碑苔下", " · 古井石隙", " · 山客行囊"][
          regions.indexOf(here) % 3
        ] +
        "藏著《" +
        art[v].name +
        "》殘頁。",
    );
    return find(s, clue);
  }
  check(texts.includes(x), "無此秘籍");
  if (key === "read") {
    const v = p.arts[x];
    if (v) {
      check(
        v.level < 100 && j.studied[x] !== day(s),
        "同一秘籍每天只能參悟一次，滿級不可重讀",
      );
      j.studied[x] = day(s);
      grant(
        s,
        x,
        Math.max(
          1,
          Math.floor(cost(v.level) / (j.change ? 5 + v.level * 3 : 5)),
        ),
      );
    } else p.arts[x] = { level: 1, xp: 0 };
    const inv = bag(s),
      b = inv.items.find((v) => v.templateId === scrollId(x));
    check(b, "沒有全本");
    if (!--b.quantity) inv.items.splice(inv.items.indexOf(b), 1);
    log(s, (v ? "參悟" : "習得") + art[x].name);
  } else {
    if (key === "bind") {
      check(j.pages[x] >= 3, "需三張殘頁");
      j.pages[x] -= 3;
    } else if (key === "library") {
      check(
        f &&
          syllabus[i].includes(x) &&
          (grade(f) >= 3 || f.open) &&
          f.credit >= 1800,
        "須真傳或掌門許可，並備一千八百貢獻",
      );
      f.credit -= 1800;
    } else {
      check(
        key === "buybook" &&
          ["loc.market", "loc.qingxi"].includes(here) &&
          bag(s).silver >= 28,
        "須在村鎮備二十八兩",
      );
      bag(s).silver -= 28;
    }
    check(give(s, scrollId(x), 1), "行囊已滿");
  }
}
export function wildResult(s: GameSave, id: string, win: boolean) {
  const a = foes51.find((x) => x.id === id)!,
    j = s.book!.river!;
  j.cool[id] = s.activeTick + (a.elite ? 2400 : 600);
  if (!win) return log(s, "暫避鋒芒，稍後再來。");
  if (a.place === regions[4 + house(s)] && house(s) >= 0)
    achieve(s, a.elite ? 10 : 7);
  const n = (j.kills[id] = Math.min(999999, (j.kills[id] ?? 0) + 1)),
    inv = bag(s);
  if (j.road && (a.elite || n % 3 === 0))
    find(s, 32 + (a.master ? 9 : a.elite ? 1 : 4));
  const full = seed(s.worldSeed, id, n) % 100 < a.rate;
  const whole = full && give(s, scrollId(a.drop), 1);
  if (!whole) pages(s, a.drop, full ? 3 : 1);
  const bonus = j.errand === id;
  if (bonus) {
    if (j.change) find(s, 30);
    else give(s, "item.order", 1);
    j.errand = "";
    j.wins = Math.min(j.wins + 1, 999999);
  }
  inv.silver = Math.min(1e9, inv.silver + (bonus ? 8 : 2));
  if (j.change && !j.road) insight(s, id, a.level, true);
  else potential(s, bonus ? 4 : 1);
  const mat = item[a.resource] && give(s, a.resource, 1);
  const pending = !mat && j.change;
  log(
    s,
    a.name +
      (a.master ? "親授" : "留下") +
      art[a.drop].name +
      (whole ? "全本" : "殘頁") +
      (bonus ? "，委託已交付" : "") +
      (mat ? "、得" + item[a.resource].name : ""),
  );
  if (pending) find(s, 21 + regions.indexOf(a.place));
  if (a.elite) find(s, a.n >= 28 && a.n <= 30 ? 15 + a.n - 28 : 19 + (n % 2));
}
