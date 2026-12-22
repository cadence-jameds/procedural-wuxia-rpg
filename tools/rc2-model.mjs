import { create, bag } from "../src/core/math.ts";
import { expand, inspect, order } from "../src/sim/chronicle.ts";
import { upgrade } from "../src/sim/study.ts";
import { openStories } from "../src/sim/stories.ts";
import { openGates } from "../src/sim/visits.ts";
import { activateRC2 } from "../src/sim/revision.ts";
import { rc2 } from "../src/sim/progression.ts";
import { clans } from "../src/content/north.ts";
import { anchor } from "../src/world/world.ts";
import { arrive } from "../tests/story-fixtures.mjs";
import { siteAt } from "../src/content/gates.ts";
import { equip, loadout } from "../src/sim/game.ts";
export function fresh(insight = 10, seed = "雨") {
  const s = create("知返", seed, 0, {
    insight,
    strength: 16,
    constitution: 10,
    resolve: 10,
    fortune: 10,
    agility: 26 - insight,
  });
  return rc2(activateRC2(openStories(upgrade(openGates(expand(s))))));
}
export function at(s, id) {
  const a = s.actors[id],
    here = a?.locationId ?? id,
    t = siteAt(here);
  if (t) arrive(s, t);
  Object.assign(
    s.player,
    { locationId: here },
    a ? { xMm: a.xMm, zMm: a.zMm } : anchor(here),
  );
}
export function begin(i, iq = 10, world = "溪") {
  const s = fresh(iq, world),
    c = clans[i],
    p = s.player;
  at(s, c.teacher);
  inspect(s, "join." + c.teacher);
  for (let a = 0; a < 2; a++) {
    inspect(s, "accept");
    at(s, order(s).dest.id);
    inspect(s, "seek");
    inspect(s, "report");
  }
  at(s, c.teacher);
  inspect(s, "inherit");
  if (i === 1) {
    at(s, "loc.market");
    const shop = Object.values(s.shops).find((x) =>
      x.stock.some((o) => o.templateId === "item.sword"),
    );
    const x = shop?.stock.find((o) => o.templateId === "item.sword");
    if (!x) throw Error("no shop");
    at(s, shop.id === "shop.market" ? "npc.reed" : "npc.villager");
    const r = step(s, [
      command(s, {
        type: "Buy",
        shopId: shop.id,
        templateId: x.templateId,
        quantity: 1,
      }),
    ]);
    if (r.errors.length) throw Error(r.errors.join());
    equip(s, "weapon", bag(s).items.at(-1).instanceId);
  }
  loadout(s.player, {
    ...s.player.loadout,
    external: "art." + c.id,
    internal: "art.breath",
  });
  return s;
}
import { step, command } from "../src/sim/game.ts";
