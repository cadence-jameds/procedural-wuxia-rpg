import { create, stats } from "../src/core/math.ts";
import { openStories } from "../src/sim/stories.ts";
import { expand } from "../src/sim/chronicle.ts";
import { upgrade } from "../src/sim/study.ts";
import { openGates } from "../src/sim/visits.ts";
import { sites } from "../src/content/gates.ts";
export function traveler() {
  const s = openStories(upgrade(openGates(expand(create("雁回", "海棠", 0)))));
  const p = s.player;
  p.arts["art.palm"].level = 60;
  p.arts["art.breath"] = { level: 50, xp: 0 };
  p.loadout.internal = "art.breath";
  p.arts["art.guard"].level = 20;
  p.mp = stats(s).mp;
  return s;
}
export function arrive(s, t, pt = t.stops[1]) {
  for (const site of sites.filter((r) => r.clan === t.clan && r.i <= t.i))
    if (!s.book.gates.seen.includes(site.id)) s.book.gates.seen.push(site.id);
  Object.assign(s.player, { locationId: t.id, xMm: pt.xMm, zMm: pt.zMm });
}
