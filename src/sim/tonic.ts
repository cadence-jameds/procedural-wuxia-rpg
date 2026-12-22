import { academy } from "./rivals.ts";
import { issue } from "./errand.ts";
import type { GameSave } from "../content/types.ts";
import { stats, bag } from "../core/math.ts";
import { item, check, R } from "../content/data.ts";
import { give } from "./inventory.ts";
import { house } from "./school.ts";
export const names =
  "金創藥 上品金創藥 續命散 九花玉露丸 回氣散 聚氣丹 培元丹 大還丹 養元丹 生生造化丹 饅頭 肉包 燒雞 清茶 參茶 藥膳 解毒散 活絡丹 定神丹 療傷丹".split(
    " ",
  );
export const issues = ["中毒", "遲滯", "恍惚", "重傷"];
export const remedy = names.map((name, n) => {
  const id = "item.rx" + n,
    h = [15, 30, 45, 65, 0, 0, 0, 0, 20, 40, 10, 20, 35, 0, 0, 35][n] ?? 0,
    m = [0, 0, 0, 0, 15, 30, 45, 65, 20, 40, 0, 0, 0, 15, 35, 35][n] ?? 0,
    seconds = [10, 10, 15, 10, 15, 20][n - 10] ?? 0,
    price = [1, 4, 9, 22, 1, 4, 9, 22, 5, 16, 1, 2, 4, 1, 3, 6, 2, 2, 2, 6][n],
    rare = [2, 3, 6, 7, 9].includes(n),
    pack = [0, 4].includes(n) ? 6 : seconds || n >= 16 ? 2 : 1,
    desc =
      n === 19
        ? "重傷縮短 90 秒"
        : n >= 16
          ? "解除" + issues[n - 16]
          : (seconds ? seconds + " 秒內" : "立即") +
            (h ? "氣血 +" + h + "% " : "") +
            (m ? "內力 +" + m + "%" : "");
  item[id] = {
    id,
    name,
    quality: rare ? "fine" : "normal",
    stackCap: 99,
    category: "consumable",
    basePrice: price,
    statModifiers: {},
  };
  return { id, name, n, h, m, seconds, price, pack, rare, desc };
});
export const timer = { rest: 40, combat: 240, cure: 300, limit: 3 };
export const road = () => ({
  ...({} as { rules?: number }),
  lastExam: -1,
  phase: 0,
  slots: [0, 4, 16],
  auto: false,
  hp: 40,
  mp: 25,
  after: 0,
  policy: 0,
  reserve: 0,
  rare: false,
  speed: 1,
  pawnDay: -1,
  paid: 0,
  stock: {} as Record<string, number>,
  rest: 0,
  post: false,
  food: null as null | { h: number; m: number; t: number; len: number },
  fx: [0, 0, 0],
  used: 0,
  special: 0,
  next: 0,
  last: -1,
  spent: {} as Record<string, number>,
  heal: 0,
  excess: 0,
  ticks: 0,
  kind: "",
  total: 0,
  foe: 0,
  foeNext: 0,
  practice: [0, 0, 0, 0, 0, 0],
  learned: "",
  repeats: {} as Record<string, number[]>,
  budget: 12000,
  stamp: 0,
  mission: null as null | import("./errand.ts").Mission,
  history: [] as string[],
  intro: 1,
  choice: 0,
});
export type Road = ReturnType<typeof road>;
export function rc3(s: GameSave, deferOutfit = false) {
  const j = s.book?.river;
  if (j?.change && !j.road && !s.activeCombat) {
    j.road = road();
    const i = house(s),
      w = j.halls[i]?.path?.work;
    if (w) {
      issue(s, i, w.n);
      const m = j.road.mission!;
      if (w.progress) {
        m.done = true;
        m.token = "帖" + m.id + "." + m.n;
        m.note = "舊帖已核，可回接引師父處覆命";
      } else m.note = "舊帖續辦，已重訂時限，可無損退帖";
    }
  }
  if (!deferOutfit && j?.road && !s.activeCombat && !j.road.rules) {
    academy(s);
    Object.assign(j.road, { rules: 4, lastExam: -1, phase: 0 });
  }
  return s;
}
export const kit = (s: GameSave) => s.book?.river?.road;
export function qty(s: GameSave, id: string) {
  return bag(s).items.reduce(
    (n, a) => n + (a.templateId === id ? a.quantity : 0),
    0,
  );
}
export function take(s: GameSave, id: string, n = 1) {
  check(qty(s, id) >= n, "物品不足");
  const b = bag(s);
  while (n > 0) {
    const a = b.items.find((x) => x.templateId === id)!,
      d = Math.min(a.quantity, n);
    a.quantity -= d;
    n -= d;
    if (!a.quantity) b.items.splice(b.items.indexOf(a), 1);
  }
}
export const marketKey = (s: GameSave) => Math.floor(s.activeTick / 6000);
export function available(s: GameSave, n: number) {
  const a = remedy[n],
    d = kit(s)!,
    cap = a.rare ? 1 : a.pack === 6 ? 8 : 4;
  return Math.max(0, cap - (d.stock[n + "@" + marketKey(s)] ?? 0));
}
export function brewCost(n: number) {
  return remedy[n].rare
    ? ["item.m7", "item.m3", "item.m" + (4 + (n % 3))]
    : ["item.m7", "item.m" + (n % 7)];
}
export function portions(s: GameSave, n: number) {
  const j = s.book!.river!;
  return j.road?.rules &&
    remedy[n].pack === 6 &&
    Object.values(j.kills).reduce((v, x) => v + x, 0) >= 10
    ? 16
    : remedy[n].pack;
}
export function supply(s: GameSave, key: string, n: number) {
  const a = remedy[n],
    d = kit(s)!,
    j = s.book!.river!,
    b = bag(s),
    here = s.player.locationId;
  check(a, "無此補品");
  let count = portions(s, n);
  if (key === "shop") {
    check(
      (here === "loc.valley" ||
        (["loc.qingxi", "loc.market"].includes(here) && !a.rare)) &&
        (!a.rare || j.alchemy >= 5),
      "珍藥限藥泉谷，須煉藥五級。一般補品到村鎮購買",
    );
    check(b.silver >= a.price && available(s, n), "缺銀或已售罄");
    b.silver -= a.price;
    const t = marketKey(s),
      k = n + "@" + t;
    for (const id in d.stock) if (!id.endsWith("@" + t)) delete d.stock[id];
    d.stock[k] = (d.stock[k] ?? 0) + 1;
  } else if (key === "brewRx") {
    check(
      !a.seconds && here === "loc.valley" && (!a.rare || j.alchemy >= 5),
      "請至藥泉谷，珍藥須煉藥五級",
    );
    for (const v of brewCost(n)) take(s, v);
    count *= 2;
    j.alchemy = Math.min(100, j.alchemy + 1);
  } else {
    const f = j.halls[house(s)];
    check(
      f && f.credit >= a.price * 60 && (!a.rare || f.tutor >= 3),
      "門中貢獻不足，珍藥另須第四位師父引薦",
    );
    f.credit -= a.price * 60;
  }
  check(give(s, a.id, count), "行囊已滿");
  j.notice = "收下" + a.name + " × " + count;
}
export function allowed(s: GameSave) {
  const mode = s.book?.river?.duel?.mode,
    b = s.activeCombat;
  return (
    !b ||
    b.mode === "fight" ||
    mode === "field" ||
    mode === "death" ||
    mode === "settle" ||
    (!mode &&
      b.actorIds[1].startsWith("p5.") &&
      !["大比", "爭掌", "交流"].includes(kit(s)!.kind))
  );
}
export function reason(s: GameSave, n: number) {
  const d = kit(s)!,
    p = s.player,
    b = s.activeCombat,
    a = remedy[n],
    v = stats(s);
  if (!a || !p.alive || p.hp <= (b?.mode === "spar" ? 1 : 0)) return "無法服用";
  if (!allowed(s)) return "比試禁藥";
  if (b && a.seconds) return "交手中無暇進食";
  if (!qty(s, a.id)) return "已用盡";
  if (b && n < 16 && d.used >= timer.limit) return "已達三次";
  const wait = b
    ? (n >= 16 ? d.special : d.next) - d.ticks
    : d.rest - s.activeTick;
  if (wait > 0) return "再候 " + Math.ceil(wait / 20) + " 秒";
  if (b && d.last === d.ticks) return "此刻已服藥";
  if (a.seconds && d.food) return "仍在進補";
  if (n >= 16)
    return (n === 19 ? s.book!.river!.injury > s.activeTick : d.fx[n - 16] > 0)
      ? ""
      : "並無" + issues[n - 16];
  return (a.h && p.hp < v.hp) || (a.m && p.mp < v.mp) ? "" : "無須進補";
}
export function record(s: GameSave, text: string) {
  const id = s.nextGlobalEventSeq++;
  s.journal.push({
    id: "log." + id,
    eventRef: "event." + id,
    category: "combat",
    activeTick: s.activeTick,
    eventClockMs: null,
    templateId: "log.combat",
    params: {
      text,
      ...(s.activeCombat ? { battle: s.activeCombat.battleId } : {}),
    },
    read: false,
    createdAtMs: null,
  });
  if (s.journal.length > R.persistence.journalLimit) s.journal.shift();
}
function restore(s: GameSave, h: number, m: number) {
  const p = s.player,
    v = stats(s),
    hp = Math.min(h, v.hp - p.hp),
    mp = Math.min(m, v.mp - p.mp);
  p.hp += hp;
  p.mp += mp;
  return { hp, mp };
}
export function eat(s: GameSave, n: number) {
  const why = reason(s, n);
  check(!why, why);
  const a = remedy[n],
    v = stats(s),
    d = kit(s)!,
    j = s.book!.river!,
    b = s.activeCombat;
  take(s, a.id);
  const h = Math.ceil((v.hp * a.h) / 100),
    m = Math.ceil((v.mp * a.m) / 100);
  let msg = a.desc;
  if (n === 19) j.injury = Math.max(s.activeTick, j.injury - 1800);
  else if (n >= 16) d.fx[n - 16] = 0;
  else if (a.seconds) d.food = { h, m, t: 0, len: a.seconds * 20 };
  else {
    const { hp, mp } = restore(s, h, m);
    msg =
      (a.h ? "氣血恢復 " + hp + " 點。" : "") +
      (a.m ? "內力恢復 " + mp + " 點。" : "");
    if (b) {
      d.heal += hp + mp;
      d.excess += h + m - hp - mp;
    }
  }
  j.notice =
    "你服下一份" + a.name + "。" + msg + "　剩餘 " + qty(s, a.id) + " 份。";
  if (b) {
    d.last = d.ticks;
    d.spent[n] = (d.spent[n] ?? 0) + 1;
    if (n >= 16) d.special = d.ticks + timer.cure;
    else {
      d.next = d.ticks + timer.combat;
      d.used++;
    }
    record(s, j.notice);
  } else d.rest = s.activeTick + timer.rest;
}
export function prepare(s: GameSave) {
  const d = kit(s);
  if (!d) return;
  Object.assign(d, {
    phase: 0,
    next: 0,
    special: 0,
    last: -1,
    used: 0,
    spent: {},
    ticks: 0,
    heal: 0,
    excess: 0,
    post: false,
    kind: "",
    practice: [0, 0, 0, 0, 0, 0],
    learned: "",
    foe: 0,
    foeNext: 0,
  });
}
export function upkeep(s: GameSave) {
  const d = kit(s);
  if (!d) return;
  const b = s.activeCombat,
    p = s.player;
  if (d.food && !b) {
    const a = d.food,
      part = (x: number) =>
        Math.floor((x * (a.t + 1)) / a.len) - Math.floor((x * a.t) / a.len);
    restore(s, part(a.h), part(a.m));
    if (++a.t >= a.len) d.food = null;
  }
  for (let i = 0; i < 3; i++)
    if (d.fx[i]) {
      d.fx[i]--;
      if (i === 0 && d.fx[i] % 20 === 0) p.hp = Math.max(b ? 2 : 1, p.hp - 1);
    }
  if (
    !d.auto ||
    !allowed(s) ||
    s.offlineActivity ||
    (!b && !d.post) ||
    (b ? d.next > d.ticks || d.used >= 3 : s.activeTick < d.rest)
  )
    return;
  const v = stats(s);
  for (const key of ["hp", "mp"] as const) {
    const max = v[key],
      missing = max - p[key];
    if (p[key] * 100 >= max * (b ? d[key] : d.after)) continue;
    const list = remedy.filter(
      (a) =>
        a.n < 10 &&
        (key === "hp" ? a.h : a.m) &&
        (d.rare || !a.rare) &&
        (d.policy || d.slots[key === "hp" ? 0 : 1] === a.n) &&
        qty(s, a.id) > d.reserve &&
        !reason(s, a.n),
    );
    const score = (a: (typeof remedy)[number]) =>
      d.policy === 2
        ? Math.abs(
            missing - Math.ceil(((key === "hp" ? a.h : a.m) * max) / 100),
          )
        : a.price;
    list.sort((x, y) => score(x) - score(y));
    if (list.length) {
      eat(s, list[0].n);
      return;
    }
  }
  d.post = false;
}
export function pharmacy(s: GameSave, key: string, x: string, y: string) {
  const d = kit(s)!,
    n = +x;
  if (key === "drink") return eat(s, n);
  if (key === "assign") {
    const a = remedy[n];
    check(
      a &&
        [0, 1, 2].includes(+y) &&
        (+y === 2 ? n >= 16 : +y === 0 ? a.h : a.m),
      "欄位不符",
    );
    d.slots[+y] = n;
  } else if (key === "dose") {
    if (x === "auto" || x === "rare") d[x] = !d[x];
    else if (x === "hp" || x === "mp" || x === "after") d[x] = (d[x] + 5) % 105;
    else if (x === "policy") d.policy = (d.policy + 1) % 3;
    else if (x === "reserve") d.reserve = (d.reserve + 1) % 11;
    else throw Error("無此選項");
  } else return supply(s, key, n);
  s.book!.river!.notice = "藥囊已記下你的用法。";
}
