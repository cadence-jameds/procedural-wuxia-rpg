import { kit, record } from "./tonic.ts";
import type { GameSave } from "../content/types.ts";
import { level, stats, bag } from "../core/math.ts";
import { siteAt } from "../content/gates.ts";
import { faculty, house } from "./school.ts";
export const pacing: Record<string, number> = {
  遠弱: 1,
  野地: 1.7,
  相近: 3,
  同門: 5,
  切磋: 5,
  精英: 6,
  考校: 5,
  大比: 10,
  試煉: 9,
  隱士: 17,
  爭掌: 16,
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
