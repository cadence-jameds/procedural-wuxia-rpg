import { cost, potential } from "./study.ts";
import {
  lodging,
  guideTo,
  advance,
  settleLegacyRoutes,
} from "../world/portals.ts";
import { rememberBond } from "./bonds.ts";
import { log } from "./school.ts";
import { art, loc, npc, check, fresh, R } from "../content/data.ts";
import {
  north,
  clans,
  wanderers,
  foes,
  gates,
  bazaar,
  residents,
} from "../content/north.ts";
import type { GameSave } from "../content/types.ts";
import { seed, next, stats, bag, clamp, progress } from "../core/math.ts";
import { anchor, distance2, go, walk } from "../world/world.ts";
import { give } from "./inventory.ts";

export function portrait(world: string, id: string) {
  const ix = residents.indexOf(id),
    n = seed(world, "person", id);
  const clan = clans.find((c) => c.teacher === id) ?? clans[ix % 3];
  const name =
    ix < 6
      ? npc[id].name
      : ["林", "宋", "溫", "吳", "卞", "齊", "辛"][n % 7] +
        ["知遠", "南枝", "平舟"][ix - 6];
  return {
    name,
    clan,
    n,
    temper: ["寡言", "仗義", "多疑", "好勝"][n % 4],
    past: [
      "曾在渡口替人撐船",
      "幼年隨藥師住在山中",
      "自小在白沙鎮看戲長大",
      "曾替鏢局走過十年山路",
    ][(n >>> 8) % 4],
  };
}
export function expand(old: GameSave) {
  if (old.saveVersion === 2) return settleLegacyRoutes(old);
  check(old.saveVersion === 1 && !old.book, "未知存檔");
  const s = structuredClone(old),
    base = fresh();
  s.saveVersion = 2;
  s.book = {
    atlas: 2,
    teacher: "",
    heir: false,
    stage: 0,
    job: "idle",
    visited: [],
    cave: 0,
    visitedRooms: [],
    keys: [],
    victories: [],
    sparDay: -1,
    letters: [],
  };
  s.shops[bazaar.id] = structuredClone(bazaar);
  for (const c of clans) s.factions[c.id] = 0;
  for (const [i, id] of residents.entries()) {
    const { name, n, clan } = portrait(s.worldSeed, id),
      place = i < 6 ? north[i] : north[i - 6];
    const a = (s.actors[id] = structuredClone(base.actors["npc.master"]));
    const inv = "inventory." + id.slice(4);
    const at = anchor(place.id);
    Object.assign(a, {
      id,
      name,
      inventoryId: inv,
      templateId: id,
      locationId: place.id,
      xMm: at.xMm + 1300,
      zMm: at.zMm,
    });
    s.inventories[inv] = { id: inv, silver: 0, items: [] };
    s.npcStates[id] = {
      actorId: id,
      logicLocationId: place.id,
      activity: "idle",
      nextDecisionTick: s.activeTick,
      relations: {},
      goalId: null,
      worldEventFlags: [],
    };
    const power = foes.includes(id)
      ? [4, 9, 15][i - 3]
      : i < 3
        ? 7
        : 1 + (n % 6);
    a.attributes.constitution = 10 + Math.floor(power / 2);
    a.attributes.strength = 10 + Math.floor(power / 3);
    a.arts["art.palm"].level = power;
    if (!clan.weapon) {
      const skill = "art." + clan.id;
      a.arts[skill] = { level: power, xp: 0 };
      a.loadout.external = skill;
    }
    a.hp = stats(s, a).hp;
    a.mp = stats(s, a).mp;
  }
  // A v1 journey may still be mid-road. Settle those actors before the new atlas takes over.
  for (const a of [s.player, ...Object.values(s.actors)]) {
    const home = anchor(a.locationId);
    if (distance2(a, home) > 21800 ** 2) Object.assign(a, home);
    if (s.movement[a.id]?.path.some((p) => distance2(p, home) > 21800 ** 2))
      delete s.movement[a.id];
  }
  return settleLegacyRoutes(s);
}
export const orderCount = 12;
export function order(s: GameSave) {
  const i = s.book!.stage,
    n = seed(s.worldSeed, "letter", i);
  const dest = north[(n % 3) + (i % 2 ? 3 : 0)];
  return {
    dest,
    fee: 5 + i + (n % 4),
    title:
      ["尋訪", "勘察", "送信", "追索"][n % 4] +
      ["舊渡簿", "失散的藥籃", "斷了線的紙鳶", "行商的路引"][(n >>> 6) % 4],
  };
}
export function chambers(world: string) {
  // A braid of seven chambers. The two branching passages meet again before the exit.
  const rooms = Array.from({ length: 7 }, (_, i) => ({
    name: ["潮門", "白骨灘", "照壁", "石林", "滴水廊", "天井", "斷橋"][i],
    exits: [] as number[],
  }));
  const link = (a: number, b: number) => {
    rooms[a].exits.push(b);
    rooms[b].exits.push(a);
  };
  for (let i = 1; i < 7; i++) link(i - 1, i);
  link(0, 2 + (next(seed(world, "cave.left")) % 3));
  link(2 + ((next(seed(world, "cave.right")) >>> 16) % 3), 6);
  if (next(seed(world, "cave.stream")) & 64) link(1, 5);
  return rooms;
}
export function letter(s: GameSave, msg: string) {
  const q = s.book!.letters;
  q.unshift(msg);
  if (q.length > 18) q.pop();
}
const bound = (v: number) => clamp(v, -100, 100);
export function living(s: GameSave, talking?: string) {
  const b = s.book!,
    t = s.activeTick;
  for (const id of wanderers) {
    if (
      s.activeCombat?.actorIds.includes(id) ||
      talking === id ||
      !s.movement[id]
    )
      continue;
    const a = s.actors[id],
      state = s.npcStates[id];
    const dest = north.find((l) => l.id === state.goalId && l.safe)?.id;
    if (dest && advance(s, a, dest) && a.locationId === dest) {
      const target = lodging(id, dest);
      state.goalId = null;
      go(s, a, target);
    } else if (!dest) walk(s, a);
    if (!s.movement[id]) {
      state.goalId = null;
      state.activity = "idle";
      letter(s, a.name + "抵達" + loc[a.locationId].name + "。");
    }
  }
  if (t % 600) return;
  const turn = t / 600;
  const free = wanderers.filter(
    (id) =>
      !s.activeCombat?.actorIds.includes(id) &&
      talking !== id &&
      !s.movement[id],
  );
  if (!free.length) return;
  const id = free[Math.floor(turn / 4) % free.length],
    a = s.actors[id],
    state = s.npcStates[id];
  const { clan, temper } = portrait(s.worldSeed, id);
  const n = seed(s.worldSeed, "gossip", turn),
    place = loc[a.locationId].name;
  if (turn % 4 === 0) {
    const dest = north.filter((l) => l.safe && l.id !== a.locationId)[n % 2];
    if (!dest) return;
    guideTo(s, a, dest.id);
    state.activity = "travel";
    state.goalId = dest.id;
    letter(s, a.name + "辭別" + place + "，前往" + dest.name + "。");
    return;
  }
  if (turn % 4 === 1) {
    const skill = a.arts[a.loadout.external!];
    if (skill.level < 45) {
      [skill.level, skill.xp] = progress(
        skill.level,
        skill.xp,
        90 + (n % 90),
        45,
        s.book?.study ? cost : undefined,
      );
      letter(
        s,
        a.name +
          "在" +
          place +
          "練完一套" +
          art[a.loadout.external!].name +
          "，現為" +
          skill.level +
          "級。",
      );
    } else letter(s, a.name + "在" + place + "指點後輩。");
    state.activity = "work";
    return;
  }
  const other = residents.find(
    (k) =>
      k !== id &&
      s.actors[k].locationId === a.locationId &&
      !s.activeCombat?.actorIds.includes(k) &&
      k !== talking &&
      !s.movement[k],
  );
  if (!other) return;
  const d = turn % 4 === 2 ? 5 : -6;
  state.relations[other] = s.npcStates[other].relations[id] = bound(
    (state.relations[other] ?? 0) + d,
  );
  const rival = portrait(s.worldSeed, other).clan;
  s.factions[clan.id] = bound(s.factions[clan.id] + 1);
  if (clan !== rival) s.factions[rival.id] = bound(s.factions[rival.id] - 1);
  letter(
    s,
    place +
      "傳來消息，" +
      temper +
      "的" +
      a.name +
      "與" +
      s.actors[other].name +
      (d > 0 ? "以茶結交" : "爭奪門派地盤，結下梁子") +
      "。" +
      clan.name +
      "聲勢 " +
      s.factions[clan.id] +
      "。",
  );
}
export function nextRealm(s: GameSave) {
  const b = s.book!,
    p = s.player,
    [ex, inner] = gates[p.realm] ?? [];
  check(
    ex &&
      Object.entries(p.arts).some(
        ([id, k]) => art[id].category === "external" && k.level >= ex,
      ) &&
      p.arts["art.breath"]?.level >= inner,
    "外功須達 " + ex + " 級，內功須達 " + inner + " 級",
  );
  check(p.realm < 2 || b.victories.length >= p.realm - 1, "尚缺江湖試煉勝績");
  p.realm++;
}
export function inspect(s: GameSave, code: string) {
  const b = s.book!,
    p = s.player,
    place = p.locationId;
  const nearby = (id: string) => {
    const a = s.actors[id];
    check(
      a?.alive && a.locationId === place && distance2(a, p) <= 2500 ** 2,
      "請先走近對方",
    );
  };
  check(!s.movement[p.id], "請先停步");
  if (code.startsWith("join.")) {
    const id = code.slice(5),
      c = clans.find((x) => x.teacher === id);
    check(c && !b.teacher, "已有師承");
    nearby(id);
    check(!b.river?.halls[clans.indexOf(c)].hostile, "先在恩怨簿中賑濟贖罪");
    b.teacher = id;
    p.relationships[id] = Math.max(10, p.relationships[id] ?? 0);
    if (b.river) {
      rememberBond(s, id, "入門", 2);
      log(s, "拜入" + c.name + "，師承" + s.actors[id].name);
    }
    if (!p.arts["art.breath"]) p.arts["art.breath"] = { level: 1, xp: 0 };
    if (c.weapon && !p.arts["art.sword"])
      p.arts["art.sword"] = { level: 1, xp: 0 };
    letter(
      s,
      "你在" +
        loc[place].name +
        "拜入" +
        c.name +
        "。完成兩封江湖急信後，可回來求授" +
        c.style +
        "。",
    );
    return;
  }
  if (code === "inherit") {
    const c = clans.find((x) => x.teacher === b.teacher);
    check(c && !b.heir && b.stage >= 2, "先拜師並完成兩封急信");
    nearby(c.teacher);
    p.arts["art." + c.id] ??= { level: 1, xp: 0 };
    b.heir = true;
    letter(s, c.name + "將" + c.style + "傳給了你。");
    return;
  }
  if (code.startsWith("gift.")) {
    const target = code.slice(5);
    check(residents.includes(target) && !foes.includes(target), "不可贈禮");
    nearby(target);
    const inv = bag(s),
      i = inv.items.findIndex((x) => x.templateId === "item.herb");
    check(i >= 0 && (p.relationships[target] ?? 0) < 100, "缺青葉草或交情已滿");
    if (!--inv.items[i].quantity) inv.items.splice(i, 1);
    p.relationships[target] = bound((p.relationships[target] ?? 0) + 6);
    return;
  }
  if (code === "accept") {
    check(b.job === "idle" && b.stage < orderCount, "無新急信");
    b.job = "accepted";
    return;
  }
  if (code === "report") {
    const job = order(s),
      inv = bag(s);
    check(
      b.job === "ready" && b.stage < orderCount && inv.silver <= 1e9 - job.fee,
      "急信未完成或銀兩已滿",
    );
    inv.silver += job.fee;
    b.job = "idle";
    b.stage++;
    potential(s, 3);
    if (b.teacher)
      p.relationships[b.teacher] = bound(p.relationships[b.teacher] + 5);
    letter(s, "你回覆了第" + b.stage + "封急信，獲銀 " + job.fee + " 兩。");
    return;
  }
  check(distance2(p, anchor(place)) <= 4000 ** 2, "請走近地圖上的地名");
  if (code === "seek") {
    check(
      north.some((l) => l.id === place),
      "此處沒有新線索",
    );
    if (!b.visited.includes(place)) b.visited.push(place);
    if (b.job === "accepted" && order(s).dest.id === place) b.job = "ready";
    const clue = seed(s.worldSeed, place, "clue") % 7;
    letter(
      s,
      loc[place].name +
        "的石刻上留著「" +
        chambers(s.worldSeed)[clue].name +
        "」二字。",
    );
    return;
  }
  check(
    place === "loc.cavern" && !s.actors["npc.cavern"].alive,
    "先在回聲洞勝過洞中客",
  );
  if (code === "relic") {
    check(
      b.cave === 6 && b.keys.length === 2 && !b.visitedRooms.includes(6),
      "尚缺兩枚拓印或已領取",
    );
    check(give(s, "item.jade", 1), "行囊已滿");
    b.visitedRooms.push(6);
    letter(s, "兩枚拓印合成一輪明月。你從石匣中取出聽泉玉。");
    return;
  }
  const m = /^room\.([0-6])$/.exec(code);
  check(m && chambers(s.worldSeed)[b.cave].exits.includes(+m[1]), "石壁無路");
  b.cave = +m[1];
  if ([1, 4].includes(b.cave) && !b.keys.includes(b.cave)) b.keys.push(b.cave);
  if (b.cave !== 6 && !b.visitedRooms.includes(b.cave))
    b.visitedRooms.push(b.cave);
}
