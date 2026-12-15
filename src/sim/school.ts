import { find } from "./finds.ts";
import { request } from "./honor.ts";
import { achieve, qualifications, required } from "./duties.ts";
import { instruct, patrol, ledger } from "./progression.ts";
import { power, develop } from "./peers.ts";
import { give } from "./inventory.ts";
import { feeling, rememberBond } from "./bonds.ts";
import { pages } from "./wild.ts";
import { clans } from "../content/north.ts";
import { guests } from "../content/gates.ts";
import { limits, syllabus, tuning } from "../content/jiang.ts";
import { art, check, R } from "../content/data.ts";
import type { GameSave } from "../content/types.ts";
import { seed } from "../core/math.ts";
import { close } from "./game.ts";
import { day } from "./river.ts";
import { letter } from "./chronicle.ts";
import { potential, cost, grant } from "./study.ts";
export const faculty = (i: number) => [
  clans[i].teacher,
  ...guests.slice(6 * i, 6 * i + 5),
];
export const house = (s: GameSave) =>
  clans.findIndex((c) => c.teacher === s.book?.teacher);
export const term = () => ({
  path: null as null | ReturnType<typeof ledger>,
  strikes: 0,
  passed: false,
  total: 0,
  credit: 0,
  tutor: 0,
  service: 0,
  next: 0,
  season: 0,
  champ: "",
  support: 50,
  leader: "",
  nominee: "",
  heir: false,
  challenger: "",
  posted: false,
  open: false,
  bench: [] as { id: string; job: string }[],
  hosted: -1,
  hostile: false,
});
type Term = ReturnType<typeof term>;
export const grade = (f: Term) =>
  f.leader === "actor.player"
    ? 9
    : (f.path?.rank ?? limits.filter((n) => n <= f.total).length - 1);
export const titles = [
  "接引師父",
  "執事",
  "長老",
  "傳功長老",
  "副掌門",
  "掌門",
];
export const gates = [0, 1, 2, 3, 5, 7];
export const levelCap = (s: GameSave, id: string, a: string) =>
  Math.max(
    0,
    (s.actors[id].arts[a]?.level ?? 0) -
      Math.min(tuning.maxLoss, s.book!.river!.debt * tuning.capLoss),
  );
export const log = (s: GameSave, t: string) => {
  const j = s.book!.river!;
  j.notice = t;
  j.history.unshift(t);
  j.history.length = Math.min(j.history.length, 36);
  letter(s, t);
};
export function grantCredit(f: Term, n: number) {
  f.total = Math.min(999999, f.total + n);
  f.credit = Math.min(f.total, f.credit + n);
}
export function establish(s: GameSave) {
  const j = s.book!.river!;
  for (const a of ["sword", "palm", "breath", "step", "guard"])
    s.actors["npc.master"].arts["art." + a] = { level: 55, xp: 0 };
  clans.forEach((c, i) => {
    const f = j.halls[i];
    f.leader = faculty(i)[5];
    if (s.book!.heir && i === house(s)) grantCredit(f, limits[3]);
    faculty(i).forEach((id, t) => {
      const who = s.actors[id];
      if (t > 0) {
        who.arts["art.palm"].level = 10 + t * 8;
        who.arts["art.guard"].level = 6 + t * 6;
      }
      for (const a of [
        "art." + c.id,
        ...syllabus[i].filter((_, n) => t >= [1, 5, 2, 3, 4][n]),
      ])
        who.arts[a] = { level: [25, 38, 52, 66, 82, 100][t], xp: 0 };
    });
  });
}
export function contest(s: GameSave, i: number, enter: boolean) {
  const f = s.book!.river!.halls[i],
    p = s.player;
  const list = faculty(i)
    .slice(0, 5)
    .concat(f.bench.map((x) => x.id));
  const c = s.book!.river!.change;
  if (enter) list.push(p.id);
  const score = (id: string) =>
    c
      ? Math.round(power(s, id) / 4) +
        (c.peers[id]?.fame ?? 0) / 10 +
        (seed(s.worldSeed, id, day(s)) % 35)
      : (id === p.id
          ? p.arts[p.loadout.external!].level
          : 25 + list.indexOf(id) * 5) +
        (seed(s.worldSeed, id, day(s), f.service) % 36);
  const old = f.champ;
  f.champ =
    enter && s.book?.river?.road?.kind === "大比"
      ? p.id
      : [...list].sort((a, b) => score(b) - score(a))[0];
  if (f.path) {
    f.path.ballots.unshift(
      "第" +
        (day(s) + 1) +
        "日 · " +
        list
          .sort((a, b) => score(b) - score(a))
          .map((id) => (s.actors[id] ?? p).name + " " + Math.round(score(id)))
          .join("、"),
    );
    f.path.ballots.splice(6);
    if (old && old !== p.id && f.champ === p.id)
      rememberBond(s, old, "奪取首席", -3);
    if (f.heir && f.leader !== p.id && f.champ !== p.id) f.leader = f.champ;
  }
  f.season = day(s) + tuning.contest;
  if (grade(f) === 9 && f.champ !== p.id) {
    f.support = Math.max(0, f.support - 16);
    if (f.support < 40) f.challenger = f.champ;
  }
  if (i === house(s))
    log(
      s,
      "大比落幕，首席為" +
        (f.champ === p.id ? p.name : s.actors[f.champ].name) +
        (f.challenger ? "。眾人要求重議掌門。" : "。"),
    );
}
export function seasons(s: GameSave) {
  develop(s);
  if (s.activeTick % R.world.dayTicks || !s.book?.river) return;
  s.book.river.halls.forEach((f, i) => {
    if (!s.activeCombat && day(s) > f.season) contest(s, i, false);
  });
}
export function school(s: GameSave, key: string, x: string, y: string) {
  const b = s.book!,
    j = b.river!,
    p = s.player,
    i = house(s),
    f = j.halls[i];
  check(f, "請先向三派接引師父拜師");
  const list = faculty(i),
    t = list.indexOf(x),
    rank = grade(f),
    me = p.id;
  const v = f.path;
  if (
    v &&
    rank === 9 &&
    [
      "edict",
      "permit",
      "train",
      "mediate",
      "office",
      "heir",
      "enlist",
      "contest",
    ].includes(key)
  ) {
    check(v.fund >= 2, "門中資產不足，先辦差");
    v.fund -= 2;
    if (key === "train") {
      v.direction = (v.direction + 1) % 4;
      return;
    }
    if (key === "mediate") {
      check(v.dispute, "暫無糾紛");
      v.dispute = false;
      f.support = Math.min(100, f.support + 8);
      return;
    }
  }
  if (key === "serve") {
    const id = list[f.service % 6];
    check(
      close(s, id) && s.activeTick >= f.next,
      "請依名冊輪值，到指定師父身邊報到",
    );
    const earned = f.path ? patrol(s, i) : tuning.service * (f.posted ? 2 : 1);
    f.posted = false;
    if (!f.path) grantCredit(f, earned);
    f.service++;
    if (!f.path) f.next = s.activeTick + 1200;
    f.support = Math.min(100, f.support + 3);
    if (f.service % 3 === 0)
      pages(s, syllabus[i][Math.floor(f.service / 3) % 5]);
    if (f.service % 6 === 0) {
      if (v) find(s, 31);
      else give(s, "item.writ", 1);
    }
    if (!f.path) potential(s, 3);
    rememberBond(s, id, "協力巡值", 3);
    log(
      s,
      "巡值已畢，貢獻增 " +
        earned +
        (f.path ? "，潛能增一點。" : "，潛能增三點。"),
    );
  } else if (key === "mentor") {
    if (v && t > f.tutor + 1 && close(s, x)) {
      rememberBond(s, x, "越級拜師遭拒", -1);
      return log(
        s,
        "輩分未合。請先拜入" + s.actors[list[f.tutor + 1]].name + "門下。",
      );
    }
    check(
      feeling(s, x).hate < 30 &&
        close(s, x) &&
        t === f.tutor + 1 &&
        (v
          ? v.missions >= required[t] &&
            (rank >= gates[t] || (v.fast && rank + 1 >= gates[t]))
          : rank >= gates[t] && f.service >= t),
      "須依次引薦並達委託與職位要求",
    );
    if (v) v.fast = false;
    f.tutor = t;
    rememberBond(s, x, "正式收徒", 10);
    log(s, "經" + s.actors[list[t - 1]].name + "引薦，改拜" + s.actors[x].name);
  } else if (key === "study") {
    check(
      feeling(s, x).hate < 30 &&
        t >= 0 &&
        t <= f.tutor &&
        close(s, x) &&
        s.actors[x].arts[y] &&
        [...syllabus[i], "art." + clans[i].id].includes(y),
      "未獲引薦或師父不授此學",
    );
    const a = p.arts[y];
    check(y !== "art." + clans[i].id || b.heir, "請先完成急信取得真傳");
    check(
      (a?.level ?? 0) < levelCap(s, x, y),
      "師父已無可授，請循名冊再拜高人",
    );
    if (f.path) {
      const n = instruct(s, x, y);
      return log(s, "請教" + art[y].name + "，耗潛能 " + n + "。");
    }
    check(b.study!.potential > 0, "潛能不足");
    b.study!.potential--;
    if (!a) p.arts[y] = { level: 1, xp: 0 };
    else grant(s, y, Math.max(1, Math.floor(cost(a.level) / 4)));
    log(s, "蒙" + s.actors[x].name + "傳授" + art[y].name);
  } else if (key === "contest") {
    check(
      day(s) >= f.season || (rank === 9 && day(s) > f.hosted),
      "本期大比已結束",
    );
    if (j.road) {
      const opponent = list[1];
      check(
        close(s, opponent),
        "請到" + s.actors[opponent].name + "身邊參加大比",
      );
      request(s, "spar", opponent, "");
      j.road.kind = "大比";
      return;
    }
    f.hosted = day(s);
    contest(s, i, true);
    achieve(s, 6);
  } else if (key === "lead") {
    check(
      rank === 8 &&
        (!v || qualifications(s, i, true).every(([, a, b]) => a >= b)) &&
        f.tutor === 5 &&
        ((x === "duel" && f.champ === me) ||
          (x === "vote" && f.support >= 85 && (!v || v.scandal)) ||
          (x === "will" && (v ? v.mandate : f.service >= 36)) ||
          (x === "inherit" && f.heir)),
      "尚未獲得傳位資格",
    );
    if (j.road && x === "duel" && j.road.kind !== "得印") {
      check(close(s, f.leader), "請至掌門身邊比武");
      request(s, "spar", f.leader, "");
      j.road.kind = "爭掌";
      return;
    }
    if (v) {
      v.mandate = v.scandal = false;
      v.ballots.unshift("長老議定，" + p.name + "接任掌門。");
      v.ballots.splice(6);
    }
    f.leader = me;
    f.challenger = "";
    f.heir = false;
    log(s, "你接過" + clans[i].name + "掌門信印。");
  } else {
    check(rank === 9, "須由掌門決斷");
    const d = f.bench.find((v) => v.id === x);
    if (key === "enlist") {
      check(
        close(s, x) &&
          !d &&
          ["npc.crane", "npc.heron", "npc.sparrow", "npc.villager"].includes(
            x,
          ) &&
          j.halls.every((h) => !h.bench.some((v) => v.id === x)),
        "請就近招收尚未入門的遊俠或村民",
      );
      f.bench.push({ id: x, job: "弟子" });
    } else if (key === "office") {
      check(d && ["0", "1", "2"].includes(y), "非門下弟子");
      d.job = ["親傳弟子", "執事", "長老"][+y];
    } else if (key === "heir") {
      check(d || t >= 0, "非同門");
      f.nominee = x;
    } else if (key === "edict") {
      check(!f.posted, "已有委託");
      f.posted = true;
    } else if (key === "permit") f.open = !f.open;
    else if (key === "answer") {
      check(f.challenger && f.credit >= 3500, "需有異議且餘下三千五百貢獻");
      f.credit -= 3500;
      f.support = 70;
      f.challenger = "";
    } else if (key === "abdicate") {
      f.leader = f.challenger || f.nominee || list[5];
      f.challenger = "";
      f.support = 50;
      log(s, "讓位於" + s.actors[f.leader].name);
    } else throw Error("無此門令");
  }
}
