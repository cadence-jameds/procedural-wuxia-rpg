import type { GameSave } from "../content/types.ts";
import { guideTo } from "../world/portals.ts";
import { go } from "../world/world.ts";
import { check, loc, item, R } from "../content/data.ts";
import { clans } from "../content/north.ts";
import { sites } from "../content/gates.ts";
import { seed, bag, level } from "../core/math.ts";
import { anchor, point, route, distance2 } from "../world/world.ts";
import { house, faculty, log, school } from "./school.ts";
import { wildAction, foes51 } from "./wild.ts";
import { wander } from "./roaming.ts";
import { request } from "./honor.ts";
import { rememberBond } from "./bonds.ts";
import { kit, qty, take } from "./tonic.ts";
import { potential } from "./study.ts";
const disputes = [
  "藏書遺失",
  "同門失蹤",
  "師兄弟失和",
  "商隊遭劫",
  "外派上門挑戰",
  "冬糧告急",
];
const lost = ["半卷掌譜", "失落劍訣", "莊中秘籍"];
const signs = ["水印", "葦叢", "殘雪"];
const alarm = [
  "有山賊攔路索財",
  "橋畔有人盤問來歷",
  "旅人受傷，求借藥錢",
  "前方道路積水，需另覓去路",
];
const points = [
  "查看足跡",
  "查驗棄物",
  "協助守哨同門",
  "驅離野獸",
  "補上破損的門旗",
];
export type Mission = {
  id: number;
  i: number;
  n: number;
  step: number;
  roll: number;
  end: number;
  hp: number;
  escort: string;
  paused: boolean;
  trail: { xMm: number; zMm: number; place: string }[];
  guide: boolean;
  token: string;
  branch: number;
  failed: string;
  done: boolean;
  note: string;
  fight: string;
};
export const current = (s: GameSave) => kit(s)?.mission;
export function issue(s: GameSave, i: number, n: number) {
  const d = kit(s)!,
    id = s.nextGlobalEventSeq++,
    roll =
      seed(
        s.worldSeed,
        id,
        s.activeTick,
        d.choice,
        s.book!.river!.halls[i].support,
      ) % 60;
  d.mission = {
    id,
    i,
    n,
    step: 0,
    roll,
    end: s.activeTick + (n === 11 ? 12000 : n === 6 ? 0 : 72000),
    hp: 100,
    paused: false,
    trail: [],
    escort: ["渡船行商", "負劍門客", "送藥郎中"][i],
    guide: false,
    token: "",
    branch: 0,
    failed: "",
    done: false,
    note: "已領差帖",
    fight: "",
  };
  if (n === 6) d.mission.end = 0;
}
export function archive(s: GameSave, result: string, title: string) {
  const d = kit(s)!;
  if (!d.mission) return;
  d.history.unshift(title + " · " + result + "　" + d.mission.note);
  d.history.splice(18);
  d.mission = null;
}
// Keep investigation positions stable while local residents walk.
const positions = new WeakMap<
  GameSave,
  Map<string, { xMm: number; zMm: number }>
>();
function marker(s: GameSave, place: string, name: string, k: number, who = "") {
  const a = who
    ? s.actors[who] && !who.startsWith("wild.")
      ? s.actors[who]
      : wander(s).find((x) => x.id === who)
    : undefined;
  const base = anchor(place);
  const cache = positions.get(s) ?? new Map();
  positions.set(s, cache);
  const key = place + ":" + k,
    prior = cache.get(key);
  let pos = base;
  if (a) pos = point(a.xMm, a.zMm);
  else if (prior) pos = prior;
  else
    for (let n = 0; n < 10; n++) {
      const angle = (k + n) * 2.4,
        p = point(
          base.xMm + Math.round(6400 * Math.cos(angle)),
          base.zMm + Math.round(6400 * Math.sin(angle)),
        );
      if (
        !Object.values(s.actors).some(
          (v) => v.locationId === place && distance2(v, p) < 2500 ** 2,
        ) &&
        route(s, base, p)
      ) {
        pos = p;
        cache.set(key, p);
        break;
      }
    }
  return {
    name: a?.name ?? name,
    place: s.actors[who]?.locationId ?? place,
    who,
    ...pos,
  };
}
export function objective(s: GameSave) {
  const m = current(s);
  if (!m || m.failed) return;
  const { n, i, step: k, roll } = m,
    list = faculty(i),
    w = s.book!.river!.halls[i].path!.work!,
    home = clans[i].where,
    area = sites[i * 3 + 2].id,
    mid = sites[i * 3 + 1].id;
  const at = (place: string, name: string, ...options: string[]) => ({
    ...marker(s, place, name, k + roll),
    options,
  });
  const meet = (who: string, ...options: string[]) => ({
    ...marker(s, s.actors[who].locationId, "", 0, who),
    options,
  });
  const prey = (elite: boolean) => {
    const foes = foes51.filter(
        (a) => a.place === area && a.elite === elite && !a.master,
      ),
      a = foes[roll % foes.length];
    const waiting = (s.book!.river!.cool[a.id] ?? 0) > s.activeTick;
    return {
      ...marker(s, area, a.name, k, a.id),
      options: waiting
        ? []
        : n === 7
          ? ["攔截交手", "憑證勸降"]
          : ["迎戰" + a.name],
      name: a.name + (waiting ? " · 追蹤行跡中" : ""),
    };
  };
  if (m.paused)
    return { ...m.trail[0], name: m.escort, who: "escort", options: [] };
  if (m.done) return meet(list[0], "交差");
  switch (n) {
    case 0:
      return at(
        sites[i * 3 + k].id,
        signs[i] + "巡哨 " + (k + 1) + "/3",
        points[(roll + k) % 5],
      );
    case 1:
    case 4:
      return k
        ? meet(list[3], "帶回口信")
        : meet(w.who, "親交密信", ...(n === 4 ? ["追問信中下落"] : []));
    case 2:
      if (!k) return meet(list[0], "迎接" + m.escort);
      if (k === 1)
        return at(area, alarm[roll % 4], "出手護送", "交涉 · 支銀一兩", "繞行");
      if (k === 2) return at("loc.qingxi", "避險驛站", "核對路引");
      return meet(w.who, "安頓" + m.escort);
    case 3:
      return at(
        area,
        ["灘頭江珠", "新生蘆根", "雪下寒梅"][i],
        "採下一份",
        ...(i !== 2 ? ["用行囊現貨"] : []),
      );
    case 5:
      return meet(faculty((i + 1) % 3)[1], "以武會友");
    case 6:
      return meet(list[1], "參加本期大比");
    case 7:
      return k ? prey(false) : at(mid, "最後目擊處", "查驗足跡");
    case 8:
      return !k
        ? at(area, signs[i] + "旁的包袱", "細搜四下", "向目擊者求證")
        : k === 2
          ? meet(list[4], "循口供尋回" + lost[i])
          : at(mid, "藏書暗格", "取回" + lost[i]);
    case 9:
      return at(
        sites[i * 3 + (roll % 3)].id,
        disputes[roll % 6],
        [
          "重抄副本",
          "循跡尋人",
          "當面調解",
          "追回貨物",
          "邀客論武",
          "分糧救急",
        ][roll % 6],
        [
          "徵集舊抄",
          "雇人搜尋",
          "設宴言和",
          "墊付貨款",
          "禮送下山",
          "購置新糧",
        ][roll % 6] + " · 二兩",
      );
    case 10:
      return prey(!!k);
    default:
      return at(
        area,
        ["落水旅人", "失蹤弟子", "負傷同門"][i],
        "給金創藥",
        "敷青葉草",
        "擊退圍困者",
      );
  }
}
export function nearGoal(s: GameSave) {
  const a = objective(s);
  return (
    !!a &&
    s.player.locationId === a.place &&
    distance2(s.player, a) <= R.world.interactionRangeMm ** 2
  );
}
function complete(s: GameSave, m: Mission, text: string) {
  m.done = true;
  m.note = text;
  m.trail = [];
  s.book!.river!.halls[m.i].path!.work!.progress = 1;
  log(s, text + "，回接引師父處交差。");
}
function change(s: GameSave, m: Mission, k: number, text: string) {
  m.step = k;
  m.note = text;
  log(s, text);
}
export function attend(s: GameSave, x: string) {
  const m = current(s),
    p = s.player,
    a = objective(s);
  if (m && a && x === "guide") {
    if (p.locationId !== a.place) {
      guideTo(s, p, a.place);
      m.guide = true;
    } else go(s, p, a);
    return;
  }
  check(m && a && !m.done, "差事已結束");
  const { n, i, step: k } = m,
    work = s.book!.river!.halls[i].path!.work!;
  if (x === "pause") {
    check(n === 2 && k, "尚未接到護送對象");
    if (m.paused) {
      const t = m.trail[0];
      check(
        t?.place === p.locationId && distance2(t, p) < 4000 ** 2,
        "請回護送人身邊",
      );
    }
    m.paused = !m.paused;
    return log(s, m.paused ? "暫留原地" : "繼續同行");
  }
  const opt = +x,
    stock = n === 3 && opt === 1 && i !== 2;
  check(
    !m.paused && Object.hasOwn(a.options, x) && (stock || nearGoal(s)),
    "請先到目標身邊，或恢復護送",
  );
  const pay = (price: number) => {
    check(bag(s).silver >= price, "銀兩不足");
    bag(s).silver -= price;
  };
  const token = () => (m.token = "帖" + m.id + "." + n);
  const defend = () => {
    const foe = foes51.find((t) => t.place === p.locationId && !t.elite);
    check(foe, "此地沒有攔路者");
    wildAction(s, "hunt", foe.id);
    m.fight = foe.id;
  };
  switch (n) {
    case 0:
      if (k < 2) return change(s, m, k + 1, a.options[opt] + "，趕往下一處");
      break;
    case 4:
      if (opt) return change(s, m, 1, "另有口信，請轉告教習");
      break;
    case 2:
      if (!k) {
        m.trail = [{ place: p.locationId, xMm: p.xMm, zMm: p.zMm }];
        return change(s, m, 1, "同行途中須在第二處山門應變");
      }
      check(
        m.trail[0]?.place === p.locationId &&
          distance2(m.trail[0], p) < 4500 ** 2,
        "等同行者跟上",
      );
      if (k === 1) {
        if (!opt) return defend();
        if (opt === 1) pay(1);
        return change(
          s,
          m,
          opt === 1 ? 3 : 2,
          opt === 1 ? "交涉妥當" : "改由青溪驛站借道",
        );
      }
      if (k === 2) return change(s, m, 3, "路引已蓋印，可護送抵達");
      break;
    case 3:
      if (stock) take(s, "item.m" + (4 + i));
      else {
        const j = s.book!.river!;
        check(s.activeTick >= j.harvest, "三十秒內不可再採");
        j.harvest = s.activeTick + 600;
        j.gather = Math.min(100, j.gather + 1);
      }
      token();
      break;
    case 5:
      request(s, "spar", a.who, "");
      kit(s)!.kind = "交流";
      m.fight = a.who;
      return;
    case 6:
      school(s, "contest", "", "");
      m.fight = a.who;
      return;
    case 7:
      if (!k) return change(s, m, 1, "找到殘靴與贓物，足以勸降");
      if (opt) {
        rememberBond(s, work.who, "不傷人命", 2);
        break;
      }
    case 10:
      wildAction(s, "hunt", a.who);
      m.fight = a.who;
      return;
    case 8:
      if (!k)
        return change(
          s,
          m,
          opt + 1,
          opt ? "有人見過包袱主人" : "拾得沾墨的暗格銅匙",
        );
      token();
      return complete(s, m, "已收妥" + lost[i]);
    case 9:
      m.branch = opt + 1;
      if (opt) pay(2);
      break;
    case 11:
      if (opt === 2) return defend();
      take(s, opt ? "item.herb" : "item.rx0");
      break;
  }
  complete(s, m, a.name + " · " + a.options[opt]);
}
export function dutyBattle(s: GameSave, id: string, outcome: string) {
  const m = current(s);
  if (!m || m.failed || m.done) return;
  const won = outcome === "sparWin";
  if (m.n === 2 && m.step && !m.paused) {
    m.hp = Math.max(0, m.hp - (won ? 5 : 38));
    if (!m.hp) {
      m.failed = "同行者受傷，已被送回";
      return;
    }
  }
  if ([7, 10].includes(m.n) && objective(s)?.who === id) m.fight = id;
  if (m.fight !== id && !(m.n === 6 && kit(s)!.kind === "大比")) return;
  m.fight = "";
  if (outcome !== "sparLoss" && !won) return;
  if (m.n === 5 || m.n === 6) {
    m.branch = won ? 1 : 2;
    const gap = level(s.actors[id], "external") - level(s.player, "external");
    return complete(
      s,
      m,
      won
        ? gap > 0
          ? "以弱勝強，獲邀傳藝"
          : "循禮得勝"
        : "惜敗，帶回拆招筆記",
    );
  }
  if (!won) return log(s, "未能退敵，待休整後再試。");
  if (m.n === 2) return change(s, m, 3, "護送脫險");
  if (m.n === 10 && !m.step) return change(s, m, 1, "伏兵已退，仍須除去首惡");
  complete(s, m, "已退強敵");
}
export function accompany(s: GameSave) {
  const m = current(s),
    p = s.player;
  if (!m || m.failed || s.activeCombat) return;
  if (m.guide && !s.movement[p.id]) {
    m.guide = false;
    const a = objective(s);
    if (a && a.place === p.locationId && route(s, p, a)) go(s, p, a);
  }
  if (m.done) return;
  if (m.end && s.activeTick > m.end) {
    m.failed = "錯過時限";
    log(s, m.failed + "，可退帖重接。");
    return;
  }
  if (m.n !== 2 || !m.step || m.paused) return;
  const last = m.trail.at(-1)!;
  if (last.place !== p.locationId || distance2(last, p) > 300 ** 2)
    m.trail.push({ place: p.locationId, xMm: p.xMm, zMm: p.zMm });
  if (
    m.trail.length > 6 ||
    (m.trail.length > 1 &&
      (last.place !== m.trail[0].place ||
        (!s.movement[p.id] &&
          distance2(last, p) < 300 ** 2 &&
          s.activeTick % 4 === 0)))
  )
    m.trail.shift();
}
export function remit(s: GameSave, i: number) {
  const m = current(s),
    f = s.book!.river!.halls[i];
  check(
    m &&
      m.i === i &&
      m.done &&
      nearGoal(s) &&
      (![3, 8].includes(m.n) || m.token === "帖" + m.id + "." + m.n),
    "須完成實地差事，返回接引師父處",
  );
  if (m.n === 9 || m.n === 5) {
    if (m.branch === 1) {
      potential(s, 2);
      f.path!.fame = Math.min(999, f.path!.fame + 2);
    } else {
      f.support = Math.min(100, f.support + 2);
      rememberBond(s, faculty(i)[0], "用心周旋", 3);
    }
    kit(s)!.choice = m.roll + m.branch;
  }
  return (m.n === 5 || m.n === 9) && m.branch === 1 ? 3 : 0;
}

export function figures(s: GameSave) {
  const m = current(s),
    a = m && objective(s),
    place = s.player.locationId;
  const icons: {
    id: string;
    xMm: number;
    zMm: number;
    angle: number;
    robe: number;
    phase: number;
    name: string;
    waiting: boolean;
    activity: string;
  }[] = [];
  if (!m || !a || s.activeCombat) return icons;
  const t = m.trail[0],
    walking = !m.paused && !!s.movement[s.player.id];
  if (t && t.place === place)
    icons.push({
      id: "duty.escort",
      xMm: t.xMm + (walking ? 0 : 1420),
      zMm: t.zMm,
      angle: 0.8,
      robe: 0x825033,
      phase: walking ? Math.sin(s.activeTick * 0.4) : 0,
      name: m.escort,
      waiting: !walking,
      activity: m.hp + " 氣血",
    });
  if (!a.who && a.place === place)
    icons.push({
      id: m.n === 11 ? "duty.help" : "duty.mark",
      xMm: a.xMm,
      zMm: a.zMm,
      angle: 2,
      robe: 0x956326,
      phase: 0,
      name: a.name,
      waiting: true,
      activity: "差帖",
    });
  return icons;
}
