import { attend, objective, nearGoal } from "./errand.ts";
import { pharmacy, type Road } from "./tonic.ts";
import { parcel } from "./finds.ts";
import { give } from "./inventory.ts";
import { duties } from "./duties.ts";
import { life, lifeAction, validateLife } from "./life.ts";
import { foes51, texts, wild, wildAction } from "./wild.ts";
import { street, guides } from "../presentation/street.ts";
import { honor, request, visitor } from "./honor.ts";
import { social, socialize } from "./bonds.ts";
import { term, establish, school } from "./school.ts";
import { loc, check, art, moves51 as move, R } from "../content/data.ts";
import { clans } from "../content/north.ts";
import type { GameSave, ActorState } from "../content/types.ts";
import { kinds } from "../content/jiang.ts";
import { loadout } from "./game.ts";
type SetUp = ActorState["loadout"];
export function initialRiver() {
  return {
    ...life(),
    ...({} as { road?: Road }),
    change: null as
      null | undefined | ReturnType<typeof import("./progression.ts").changes>,
    ...wild(),
    ...social(),
    ...honor(),
    halls: clans.map(term),
    debt: 0,
    history: [] as string[],
    version: 51,
    serial: 0,
    notice: "",
    memory: {} as Record<string, string>,
    sets: [null, null, null] as ({
      name: string;
      weights?: Record<string, number>;
      style?: number;
      skills: SetUp;
    } | null)[],
    weights: {} as Record<string, number>,
  };
}
export type River = ReturnType<typeof initialRiver>;
export function openRiver(s: GameSave) {
  const b = s.book!;
  if (!b.river && b.study?.edition === 2 && !s.activeCombat) {
    const j = (b.river = initialRiver());
    establish(s);
    if (s.player.loadout.external)
      j.memory[s.player.equipped.weapon ? "sword" : "unarmed"] =
        s.player.loadout.external;
  }
  return s;
}
export const day = (s: GameSave) => Math.floor(s.activeTick / R.world.dayTicks);
export function validateRiver(s: GameSave) {
  const j = s.book?.river;
  if (!j) return;
  validateLife(s);
  check(
    j.version === 51 &&
      s.book?.study?.edition === 2 &&
      Number.isSafeInteger(j.serial) &&
      j.serial >= 0 &&
      typeof j.notice === "string" &&
      j.notice.length <= 300 &&
      j.sets.length === 3,
    "江湖記錄損壞",
  );
  check(
    j.halls.length === 3 &&
      j.history.length <= 36 &&
      j.fallen.length <= 64 &&
      j.halls.every(
        (f) =>
          Number.isInteger(f.tutor) &&
          f.tutor >= 0 &&
          f.tutor <= 5 &&
          f.credit >= 0 &&
          f.total >= f.credit &&
          f.total <= 999999 &&
          [
            f.leader,
            f.champ,
            f.nominee,
            f.challenger,
            ...f.bench.map((x) => x.id),
          ].every((id) => !id || id === s.player.id || s.actors[id]),
      ) &&
      Object.keys(j.bonds).every((id) => s.actors[id]) &&
      (!j.pursuit || s.actors[j.pursuit]),
    "師承或恩怨簿損壞",
  );
  if (j.road)
    check(
      j.change &&
        (j.road.rules===undefined||(j.road.rules===4&&Number.isSafeInteger(j.road.phase)&&j.road.phase>=0&&j.road.phase<=3&&Number.isSafeInteger(j.road.lastExam)&&j.road.lastExam>=-1&&j.road.lastExam<=s.activeTick))&&
        [1, 2, 4].includes(j.road.speed) &&
        j.road.slots.length === 3 &&
        j.road.slots.every((n) => Number.isInteger(n) && n >= 0 && n < 20) &&
        j.road.fx.length === 3 &&
        [
          ...j.road.fx,
          j.road.rest,
          j.road.ticks,
          j.road.next,
          j.road.special,
          j.road.hp,
          j.road.mp,
          j.road.after,
          j.road.reserve,
        ].every((n) => Number.isSafeInteger(n) && n >= 0) &&
        j.road.used <= 3 &&
        j.road.used >= 0 &&
        (!j.road.food || [200, 300, 400].includes(j.road.food.len)),
      "藥囊或戰時計錄損壞",
    );
  const integer = (n: number, max = Number.MAX_SAFE_INTEGER) =>
    Number.isSafeInteger(n) && n >= 0 && n <= max;
  if (j.road) {
    const d = j.road,
      m = d.mission,
      i = clans.findIndex((t) => t.teacher === s.book?.teacher),
      w = j.halls[i]?.path?.work;
    check(
      [d.hp, d.mp, d.after, d.reserve].every((v) => integer(v, 100)) &&
        integer(d.policy, 2) &&
        integer(d.ticks, R.combat.battleTimeoutTicks) &&
        d.practice.length === 6 &&
        d.practice.every((x) => Number.isFinite(x) && x >= 0) &&
        Number.isFinite(d.budget) &&
        d.budget >= 0 &&
        d.budget <= 12000 &&
        d.history.length <= 18 &&
        d.history.every((x) => typeof x === "string") &&
        (!d.food ||
          (integer(d.food.t, d.food.len - 1) &&
            integer(d.food.h) &&
            integer(d.food.m))),
      "補品或心得記錄有誤",
    );
    check(
      m
        ? m.i === i &&
            integer(i, 2) &&
            w?.n === m.n &&
            integer(m.n, 11) &&
            integer(m.id) &&
            integer(m.roll, 59) &&
            integer(m.hp, 100) &&
            integer(m.step, m.n === 2 ? 3 : 2) &&
            integer(m.end) &&
            m.trail.length <= 6 &&
            (!m.step || m.n !== 2 || m.done || m.trail.length) &&
            m.trail.every(
              (t) =>
                loc[t.place] &&
                Number.isSafeInteger(t.xMm) &&
                Number.isSafeInteger(t.zMm),
            ) &&
            m.done === !!w.progress &&
            typeof m.note === "string" &&
            typeof m.failed === "string"
        : !w,
      "差帖與師承不符",
    );
  }
  check(
    [j.injury, j.wanted, j.debt, j.focus, j.harvest, j.rebels, j.wins].every(
      (n) => integer(n),
    ) &&
      integer(j.debt, 5) &&
      integer(j.learned, 4) &&
      j.learned > 0 &&
      j.history.every((t) => typeof t === "string" && t.length <= 300) &&
      Object.entries(j.pages).every(
        ([id, n]) => texts.includes(id) && integer(n, j.change ? 1e9 : 30),
      ) &&
      (!j.errand || foes51.some((a) => a.n < 15 && a.id === j.errand)) &&
      j.visitors.length <= 4 &&
      j.visitors.every(
        (id) => id.startsWith("wild.") || id.startsWith("guide."),
      ),
    "江湖帳簿有誤",
  );
  check(
    Object.entries(j.bonds).every(
      ([id, v]) =>
        s.actors[id] &&
        typeof v.memory === "string" &&
        [v.trust, v.favor, v.hate, v.awe].every((n) =>
          integer(Math.abs(n), 100),
        ),
    ),
    "人物情誼有誤",
  );
  if (j.change) {
    const c = j.change;
    check(
      integer(c.style, 4) &&
        c.memories.length <= 40 &&
        c.memories.every((x) => typeof x === "string" && x.length <= 260) &&
        Object.entries(c.pending).every(
          ([id, n]) =>
            integer(+id, j.road ? 51 : 31) &&
            String(+id) === id &&
            integer(n, 1e9),
        ) &&
        Object.entries(c.peers).every(
          ([id, v]) =>
            s.actors[id] &&
            integer(v.rank, 8) &&
            integer(v.silver, 1e9) &&
            integer(v.credit, 99999) &&
            integer(v.reserve, 30),
        ) &&
        Object.entries(c.flow).every(
          ([id, v]) =>
            (s.actors[id] || id === s.player.id) &&
            Object.values(v).every((n) => integer(n)) &&
            v.n <= 4,
        ),
      "江湖記憶有誤",
    );
    check(
      j.halls.every((f) => {
        const v = f.path;
        return (
          v &&
          integer(v.rank, 8) &&
          integer(v.fund, 300) &&
          integer(v.direction, 3) &&
          v.ballots.length <= 6 &&
          v.ballots.every((x) => typeof x === "string" && x.length < 512) &&
          [v.approval, v.nextJob, v.missions, v.crisis, v.fame, v.exam].every(
            (n) => integer(n),
          ) &&
          (!v.work ||
            (integer(v.work.n, 11) &&
              integer(v.work.start, s.activeTick) &&
              integer(v.work.progress, 1) &&
              s.actors[v.work.who]))
        );
      }),
      "職位或差帖錯誤",
    );
    check(
      j.sets.every(
        (x) =>
          !x ||
          (integer(x.style ?? 0, 4) &&
            Object.entries(x.weights ?? {}).every(
              ([id, n]) =>
                move[id] && s.player.arts[move[id].artId] && integer(n, 3),
            )),
      ),
      "武學譜有誤",
    );
  }
  if (j.duel)
    check(
      s.activeCombat?.actorIds[1] === j.duel.id &&
        s.activeCombat.mode === "spar" &&
        (j.duel.mode === "field") === j.duel.id.startsWith("wild.") &&
        ["spar", "wager", "death", "settle", "field"].includes(j.duel.mode) &&
        [0, 5, 10].includes(j.duel.stake),
      "約鬥記錄不符",
    );
  for (const v of j.sets)
    if (v)
      check(
        typeof v.name === "string" &&
          v.name.length <= 24 &&
          v.skills.external &&
          Object.keys(v.skills).length === 4 &&
          Object.entries(v.skills).every(
            ([k, id]) =>
              Object.hasOwn(kinds, k) &&
              (id === null || (s.player.arts[id] && art[id]?.category === k)),
          ),
        "失效配置",
      );
  for (const [w, id] of Object.entries(j.memory))
    check(
      (w === "sword" || w === "unarmed") &&
        s.player.arts[id] &&
        art[id].category === "external" &&
        art[id].weaponTypes.includes(w),
      "兵器記錄錯誤",
    );
  for (const [id, n] of Object.entries(j.weights))
    check(
      move[id] && s.player.arts[move[id].artId] && [0, 1, 2, 3].includes(n),
      "招式偏好錯誤",
    );
}
export function operate(s: GameSave, input: string) {
  const [serial, action, x, y] = input.split(":"),
    key =
      action === "canceljob"
        ? "cancelJob"
        : action === "brewrx"
          ? "brewRx"
          : action,
    b = s.book!,
    j = b.river,
    p = s.player;
  check(
    j &&
      serial === String(j.serial) &&
      (!s.activeCombat || (j.road && ["drink", "speed"].includes(key))) &&
      !s.offlineActivity,
    "狀態已變，請重新操作",
  );
  j.serial++;
  j.notice = "已記入行冊";
  if (key === "speed" && j.road) {
    j.road.speed = j.road.speed === 4 ? 1 : j.road.speed * 2;
    return;
  }
  if (
    j.road &&
    ["drink", "assign", "dose", "shop", "brewRx", "barter"].includes(key)
  )
    return pharmacy(s, key, x, y);
  if (j.road && key === "event") return attend(s, x);
  if (key === "hunt" && j.road?.mission && objective(s)?.who === x)
    check(nearGoal(s), "目標正在附近，請循差帖走近再交手");
  if (key === "claim") {
    const c = j.change;
    check(c && c.pending[+x] > 0 && give(s, parcel(+x), 1), "請騰出空格");
    c.pending[+x]--;
    return;
  }
  if (key === "meet") {
    check(street(s).some((v) => v.id === x) && !s.actors[x], "過路人已走遠");
    visitor(s, x, 4 + guides.findIndex((v) => v.id === x) * 3);
    return;
  }
  if (key === "strategy" && j.change) {
    check([0, 1, 2, 3, 4].includes(+x), "戰法不明");
    j.change.style = +x;
  } else if (key === "default") {
    j.weights = {};
  } else if (key === "set") {
    check(Object.hasOwn(kinds, x) && y, "欄位不符");
    loadout(p, { ...p.loadout, [x]: y === "none" ? null : y });
  } else if (key === "weight") {
    const m = move[x];
    check(
      m &&
        p.arts[m.artId]?.level >= m.requiredLevel &&
        ["0", "1", "2", "3"].includes(y),
      "尚未領悟",
    );
    j.weights[x] = Number(y);
  } else if (key === "preset" || key === "rename" || key === "apply") {
    const n = Number(x),
      v = j.sets[n];
    check([0, 1, 2].includes(n), "配置編號不符");
    if (key === "preset")
      j.sets[n] = {
        name: v?.name ?? "第" + (n + 1) + "式",
        ...(j.change
          ? { style: j.change.style, weights: { ...j.weights } }
          : {}),
        skills: { ...p.loadout },
      };
    else {
      check(v, "尚未保存");
      if (key === "rename") {
        const text = new TextDecoder()
          .decode(Uint8Array.from(y.match(/../g) ?? [], (h) => parseInt(h, 16)))
          .trim();
        check(text.length > 0 && text.length <= 24, "名稱過長或空白");
        v.name = text;
      } else {
        loadout(p, { ...v.skills });
        if (j.change) {
          j.weights = { ...v.weights };
          j.change.style = v.style ?? 0;
        }
      }
    }
  } else if (
    [
      "trade",
      "collect",
      "recipe",
      "brew",
      "put",
      "get",
      "use",
      "pawn",
      "donate",
    ].includes(key)
  )
    lifeAction(s, key, x, y);
  else if (
    ["hunt", "order", "seek", "read", "bind", "library", "buybook"].includes(
      key,
    )
  )
    wildAction(s, key, x);
  else if (["spar", "wager", "death", "settle"].includes(key))
    request(s, key, x, y);
  else if (
    ["peace", "friend", "help", "present", "rescue", "atone", "leave"].includes(
      key,
    )
  )
    socialize(s, key, x);
  else if (["take", "deliver", "witness", "cancelJob"].includes(key))
    duties(s, key, x);
  else school(s, key, x, y);
}
