import { kit, record } from "./tonic.ts";
import type { GameSave } from "../content/types.ts";
import { level, stats, bag } from "../core/math.ts";
import { siteAt } from "../content/gates.ts";
import { faculty, house } from "./school.ts";
export const pacing: Record<string, number> = {
  遠弱: 1,
  野地: 1.7,
  相近: 3,
  同門: 5.5,
  切磋: 6.8,
  精英: 6.6,
  考校: 6.5,
  大比: 11,
  試煉: 12,
  隱士: 17,
  爭掌: 30,
  交流: 4,
  死鬥: 4,
};
export function tempo(s: GameSave) {
  const d = kit(s)!,
    b = s.activeCombat!,
    id = b.actorIds[1],
    a = s.actors[id],
    p = s.player,
    mode = s.book!.river!.duel?.mode,
    gap = level(p, "external") - level(a, "external"),
    n = Number(id.slice(6));
  if (!d.kind) {
    d.kind =
      s.book?.exam === b.battleId
        ? "考校"
        : mode === "field"
          ? n >= 33
            ? "隱士"
            : n >= 24
              ? "精英"
              : gap > 20
                ? "遠弱"
                : Math.abs(gap) <= 5
                  ? "相近"
                  : "野地"
          : mode === "death"
            ? "死鬥"
            : !mode && siteAt(p.locationId)?.stage === 2
              ? "試煉"
              : house(s) >= 0 && faculty(house(s)).includes(id)
                ? "同門"
                : b.mode === "fight"
                  ? "野地"
                  : "切磋";
    // Only these wilderness encounters bring a single physical ration.
    if (["精英", "隱士"].includes(d.kind)) {
      d.foe = bag(s, a).items.filter((x) => x.templateId === "item.rx0").length;
    }
  }
  const base = pacing[d.kind] ?? 4;
  return base === 1
    ? 1
    : 1 + (base - 1) * Math.max(0.08, 1 - Math.max(0, gap - 10) * 0.027);
}
export function reserve(s: GameSave) {
  const d = kit(s)!,
    e = s.actors[s.activeCombat!.actorIds[1]];
  if (d.foe && e.hp < stats(s, e).hp * 0.32 && d.foeNext <= d.ticks) {
    const gain = Math.ceil(stats(s, e).hp * 0.15);
    const inv = bag(s, e).items,
      k = inv.findIndex((x) => x.templateId === "item.rx0");
    if (k < 0) return;
    inv.splice(k, 1);
    e.hp += gain;
    d.foe--;
    d.foeNext = d.ticks + 240;
    record(
      s,
      e.name +
        "用去隨身金創藥，氣血恢復 " +
        gain +
        " 點，餘 " +
        d.foe +
        " 份。",
    );
  }
}

import { grant, cost } from "./study.ts";
import { art } from "../content/data.ts";
import { letter } from "./chronicle.ts";
// Account on the opening world tick: switching speed cannot buy another allowance.
export function experience(s: GameSave, outcome: string) {
  const d = kit(s)!,
    b = s.activeCombat!,
    p = s.player,
    id = b.actorIds[1],
    a = s.actors[id],
    start = b.startedTick;
  const [hits, inner, dodge, guard, hurt, combo] = d.practice;
  const won = outcome === "sparWin" || outcome === "victory";
  if (
    !hits ||
    d.kind === "考校" ||
    (!won && !["sparLoss", "defeat"].includes(outcome))
  )
    return;
  const gap = level(p, "external") - level(a, "external");
  if (gap > 22) return;
  const count = (d.repeats[id] ?? []).filter((t) => t > start - 24000);
  d.repeats[id] = [...count, start].slice(-6);
  d.budget = Math.min(12000, d.budget + start - d.stamp);
  d.stamp = start;
  const amount = Math.min(6000, d.budget);
  if (!amount || count.length >= 6) return;
  d.budget -= amount;
  const pressure = Math.min(1, (hurt / stats(s).hp) * 3);
  const scale =
    (amount / 6000) *
    (won ? 1 : 0.07) *
    (d.rules && a.id.startsWith("wild.") && gap <= 11
      ? 1 + pressure * 0.29
      : 1) *
    [1, 1, 1, 0.92, 0.35, 0.12][count.length] *
    (1 + 0.025 * (p.attributes.insight - 10)) *
    (1 - Math.max(0, gap - 11) * 0.075) *
    (1 + Math.min(10, Math.max(0, -gap)) * 0.012) *
    (0.88 + pressure * 0.12) *
    (["精英", "隱士", "試煉", "爭掌"].includes(d.kind) ? 1.1 : 1);
  const gain = [
    Math.min(1, 0.73 + hits * 0.09 + combo * 0.05),
    Math.min(0.68, inner / 16),
    Math.min(0.68, (dodge / 40) * 0.24),
    Math.min(0.68, guard * 0.24),
  ];
  const text: string[] = [];
  [
    p.loadout.external,
    p.loadout.internal,
    p.loadout.lightness,
    p.loadout.guard,
  ].forEach((key, i) => {
    if (!key || !gain[i]) return;
    const l = p.arts[key].level;
    if (l >= 100) return;
    const n = Math.round((cost(l) * scale * gain[i]) / (2 + (l * l) / 90));
    if (n > 0) {
      const g = grant(s, key, n);
      if (g) text.push(art[key].name + " +" + g);
    }
  });
  if (text.length) {
    d.learned = "交手所得　" + text.join("、");
    letter(s, d.learned + "。");
  }
}
