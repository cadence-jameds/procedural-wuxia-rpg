import { bag, clamp, seed } from "../core/math.ts";
import { check } from "../content/data.ts";
import { clans } from "../content/north.ts";
import { tuning } from "../content/jiang.ts";
import type { GameSave } from "../content/types.ts";
import { faculty, house, log, grade } from "./school.ts";
import { close } from "./game.ts";
import { day } from "./river.ts";
export const bond = () => ({
  favor: 0,
  trust: 0,
  hate: 0,
  awe: 0,
  friend: false,
  memory: "",
  help: -1,
});
export const social = () => ({
  bonds: {} as Record<string, ReturnType<typeof bond>>,
  renown: 0,
  rebels: 0,
  wanted: 0,
  pursuit: "",
});
export const temper = (s: GameSave, id: string) =>
  ["好勝", "孤傲", "謹慎", "重義"][
    (seed(s.worldSeed, id) + (s.book?.river?.generations[id] ?? 0)) % 4
  ];
export function feeling(s: GameSave, id: string) {
  return (
    s.book!.river!.bonds[id] ?? {
      ...bond(),
      favor: s.player.relationships[id] ?? 0,
    }
  );
}
export function rememberBond(s: GameSave, id: string, what: string, n: number) {
  const j = s.book!.river!,
    v = (j.bonds[id] = feeling(s, id));
  v.favor = clamp(v.favor + n, -100, 100);
  v.trust = clamp(v.trust + n, -100, 100);
  v.hate = clamp(v.hate - n, 0, 100);
  v.memory = what;
  if (j.change) {
    const events = j.change.memories;
    events.unshift(
      "第" +
        (day(s) + 1) +
        "日 · " +
        s.actors[id].name +
        " · " +
        what +
        " · 情誼 " +
        (n > 0 ? "+" : "") +
        n,
    );
    events.splice(40);
  }
  if (v.hate > 10) v.friend = false;
  j.renown = clamp(j.renown + Math.sign(n), -1000, 1000);
  s.player.relationships[id] = Math.max(0, v.favor);
  return v;
}
export function depart(s: GameSave, reason: string) {
  const b = s.book!,
    i = house(s),
    j = b.river!,
    f = j.halls[i];
  check(
    f && ["graduate", "quit", "betray", "expel"].includes(reason),
    "尚未入門",
  );
  const mentor = faculty(i)[f.tutor],
    bad = reason === "betray",
    good = reason === "graduate",
    expel = reason === "expel";
  check(!good || f.passed, "先通過師門考校");
  check(!expel || f.strikes >= 2, "門規未犯");
  const text =
    clans[i].name +
    " · " +
    (bad ? "叛師" : good ? "出師" : expel ? "逐出師門" : "辭門");
  rememberBond(
    s,
    mentor,
    text,
    bad ? -tuning.betray : good ? 20 : expel ? -40 : -tuning.quit,
  );
  if (bad) {
    j.rebels++;
    j.debt = Math.min(5, j.debt + 1);
  }
  if (grade(f) === 9) f.leader = f.nominee || faculty(i)[5];
  if (f.champ === s.player.id) f.champ = "";
  f.hostile = bad || expel;
  if (f.hostile) {
    j.pursuit = mentor;
    f.support = 0;
  }
  if (f.path) {
    f.path.work = null;
    if (j.road) j.road.mission = null;
    f.path.mandate = f.path.scandal = f.path.fast = false;
    f.path.dispute = false;
  }
  f.nominee = f.challenger = "";
  f.posted = f.open = false;
  f.strikes = 0;
  f.passed = false;
  f.tutor = 0;
  f.heir = false;
  b.teacher = "";
  b.heir = false;
  log(s, text + "。所學仍在，急信與訪門可照常進行。");
}
export function socialize(s: GameSave, key: string, x: string) {
  const j = s.book!.river!,
    inv = bag(s);
  if (key === "leave") return depart(s, x);
  if (key === "atone") {
    check(
      inv.silver >= 20 &&
        (j.debt || j.wanted || j.pursuit || j.halls.some((f) => f.hostile)),
      "須有恩怨與二十兩",
    );
    inv.silver -= 20;
    j.debt = Math.max(0, j.debt - 1);
    j.wanted = Math.max(0, j.wanted - 1);
    j.halls.forEach((f) => {
      if (f.hostile) {
        f.hostile = false;
        f.support = 25;
      }
    });
    if (!j.wanted) j.pursuit = "";
    return log(s, "出銀賑濟，舊怨稍解。");
  }
  check(close(s, x), "請走近對方");
  const v = feeling(s, x);
  if (key === "peace") {
    check(inv.silver >= 10 && v.hate, "須有仇怨與十兩");
    inv.silver -= 10;
    rememberBond(s, x, "賠禮和解", 15);
  }
  if (key === "friend") {
    check(v.trust >= 10 && !v.hate && !v.friend, "須信任十點、無仇且尚未結交");
    rememberBond(s, x, "結為知己", 3).friend = true;
  }
  if (key === "present" || key === "help") {
    const gift = key === "present";
    if (gift) {
      check(inv.silver >= 3, "須三兩");
      inv.silver -= 3;
    } else check(v.help !== day(s), "今日已幫過忙");
    const a = rememberBond(s, x, gift ? "薄禮相贈" : "代為跑腿", gift ? 6 : 4);
    if (!gift) a.help = day(s);
  }
  if (key === "rescue") {
    const a = s.actors[x],
      herb = inv.items.find((i) => i.templateId === "item.herb");
    check(a.hp < stats(s, a).hp && herb, "須對方負傷及青葉草");
    if (!--herb.quantity) inv.items.splice(inv.items.indexOf(herb), 1);
    a.hp = stats(s, a).hp;
    rememberBond(s, x, "施藥救傷", 12);
  }
  log(s, s.actors[x].name + " · " + feeling(s, x).memory);
}
import { stats } from "../core/math.ts";
