import type { ActorState, GameSave, Move } from "../content/types.ts";
import { family, techniques } from "../content/scrolls.ts";
import { stats } from "../core/math.ts";
export const core = (m: Move) =>
  m.requiredLevel >= 40 || techniques[m.id]?.type === 3;
export const posture = () => ({
  n: 0,
  last: 0,
  ward: 0,
  guard: 0,
  freeze: 0,
  resist: 0,
  echo: 0,
  flow: 0,
  bursts: 0,
  control: 0,
  used: 0,
});
export type Posture = ReturnType<typeof posture>;
export function stance(s: GameSave, a: ActorState) {
  return s.book?.river?.change?.flow[a.id];
}
export function policy(s: GameSave, a: ActorState, m: Move) {
  const c = s.book?.river?.change;
  if (!c) return 1;
  const v = c.flow[a.id],
    t = techniques[m.id]?.type,
    style =
      a === s.player
        ? c.style
        : ((
            { 精英: 1, 隱士: 3, 試煉: 2, 大比: 3, 爭掌: 2 } as Record<
              string,
              number
            >
          )[s.book?.river?.road?.kind ?? ""] ?? 0);
  const base = [
    1,
    1 + m.mpCost / 9,
    t === 0 || t === 2 ? 2.6 : 1,
    (m.rangeMm / 1750) * (m.windupTicks <= 5 ? 1.6 : 1),
    1 / (1 + m.mpCost*(s.book?.river?.road?.rules?0.04:1)),
  ][style];
  return (
    base *
    (v?.n >= 3 && t === 3 ? 2.8 : 1) *
    (v?.flow > s.activeTick && m.impactOffsetsTicks.length > 1 ? 2 : 1)
  );
}
export function momentum(s: GameSave, a: ActorState, m: Move) {
  const v = stance(s, a);
  if (!v) return 0;
  return (
    (v.echo > s.activeTick ? 2300 : 0) +
    (v.n >= 3 && (techniques[m.id]?.type === 3 || m.requiredLevel >= 40)
      ? [3800, 2900, 4300, 2200][family(m.artId)]
      : 0)
  );
}
export function change(
  s: GameSave,
  a: ActorState,
  b: ActorState,
  m: Move,
  result: string,
  damage: number,
) {
  const v = stance(s, a),
    w = stance(s, b);
  if (!v || !w) return "";
  const revised = s.book?.river?.road?.rules === 4;
  const f = family(m.artId),
    o = family(b.loadout.external!),
    now = s.activeTick,
    t = techniques[m.id]?.type,
    label = ["浪勢", "劍勢", "寒氣", "拳意"],
    old = v.n,
    before = w.n,
    notes: string[] = [];
  if (t === 0) v.ward = now + 40;
  if (damage) {
    v.last = now;
    if (v.echo > now) {
      notes.push("借勢反擊");
      v.echo = 0;
    }
    const burst = v.n >= 3 && (t === 3 || m.requiredLevel >= 40);
    if (burst) {
      v.n = 0;
      v.bursts++;
      notes.push(revised ? label[f] + "迸發 · " + m.name : "卸勢迸發");
    } else
      v.n = Math.min(
        4,
        v.n +
          (m.artId === "art.tide" ||
          (a.loadout.internal === "art.j22" && f === 2)
            ? 2
            : 1),
      );
    if (
      revised &&
      f === 1 &&
      !burst &&
      (m.impactOffsetsTicks.length > 1 || v.flow > now)
    )
      v.n = Math.min(4, v.n + 1);
    if (revised && f === 2 && burst && now < w.resist) {
      v.flow = now + 36;
      notes.push("寒勁受阻，趁隙追擊");
    }
    if (f === 1 && v.n > 1) notes.push("劍光連攜");
    if (f === 2 && (v.n >= 3 || burst) && now >= w.resist) {
      const duration = Math.max(
        2,
        Math.floor(
          (b.id.startsWith("p5.") || b.id.startsWith("wild.") ? 5 : 10) /
            (1 + w.guard + b.attributes.resolve / 25),
        ),
      );
      w.guard = Math.min(5, w.guard + 1);
      w.freeze = now + duration;
      w.control += duration;
      w.resist = now + 100;
      notes.push("寒勁凝滯 " + duration / 20 + " 秒");
    }
    if ((a.loadout.internal === "art.j02" && v.n >= 2) || m.artId === "art.j00")
      a.mp = Math.min(stats(s, a).mp, a.mp + 2);
    if (m.artId === "art.j20" && w.n) w.n--;
  } else if (result === "block" || result === "parry" || result === "dodge") {
    if (f === 1 && (!revised || now - v.last > 40)) v.n = Math.max(0, v.n - 1);
    const evade = result === "dodge";
    if ((o === 0 && !evade) || (evade && b.loadout.lightness === "art.j03"))
      w.n = Math.min(4, w.n + 1);
    if (
      (evade && b.loadout.lightness === "art.j13") ||
      b.loadout.external === "art.j10"
    )
      w.flow = now + 40;
    if (revised && o === 1 && evade) {
      w.n = Math.min(4, w.n + 1);
      w.last = now;
      w.flow = now + 40;
    }
    if (
      !evade &&
      ["art.j04", "art.j14", "art.j24", "art.j34"].includes(
        b.loadout.guard ?? "",
      )
    ) {
      w.echo = now + 35;
      notes.push("架開來勢，伺機反擊");
      if (b.loadout.guard === "art.j24") w.ward = now + 30;
      if (b.loadout.guard === "art.j04" && (!revised || o !== 0))
        w.n = Math.min(4, w.n + 1);
    }
  }
  if (v.n !== old) notes.push(label[f] + " " + old + "→" + v.n);
  if (w.n !== before)
    notes.push(b.name + " " + label[o] + " " + before + "→" + w.n);
  return notes.join("，");
}
