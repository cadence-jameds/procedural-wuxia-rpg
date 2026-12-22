// Scene anchors are controlled fixtures. Use production routes, interactions and encounter gates.
import { test } from "node:test";
import assert from "node:assert/strict";
import { fresh, at } from "../tools/rc2-model.mjs";
import { rc3 } from "../src/sim/tonic.ts";
import { command, step, close } from "../src/sim/game.ts";
import { settle } from "../src/sim/time.ts";
import { anchor, route, present } from "../src/world/world.ts";
import { guides, street } from "../src/presentation/street.ts";
import { foes51 } from "../src/sim/wild.ts";
import { sites } from "../src/content/gates.ts";
const initial = rc3(fresh(10, "海棠"));
function act(s, targetId) {
  const r = step(s, [command(s, { type: "Interact", targetId })]);
  assert.deepEqual(r.errors, [], targetId + " " + r.errors.join());
}
function enter(s, key, id) {
  act(s, "j." + s.book.river.serial + ":" + key + ":" + id);
}
test("31 位常設人物與行商出現時的路線和近身互動", () => {
  const ids = Object.keys(initial.actors);
  assert.equal(ids.length, 31);
  for (const id of ids) {
    const s = structuredClone(initial);
    for (let i = 0; !present(s, id) && i < 480; i++) settle(s, 60000);
    const a = s.actors[id];
    at(s, id);
    assert(close(s, id), id);
    assert(route(s, anchor(a.locationId), a), id);
    act(s, id);
  }
});
test("三位行人現身、留步及交談", () => {
  for (const g of guides) {
    const s = structuredClone(initial);
    at(s, "loc.market");
    const a = street(s).find((x) => x.id === g.id);
    assert(a, g.id);
    assert(route(s, anchor("loc.market"), a));
    Object.assign(s.player, { xMm: a.xMm, zMm: a.zMm });
    enter(s, "meet", g.id);
    at(s, g.id);
    act(s, g.id);
  }
});
test("27 件調查物與 9 個門派委託入口", () => {
  assert.equal(sites.length, 9);
  for (const t of sites) {
    const s = structuredClone(initial);
    at(s, t.id);
    assert.equal(t.relics.length, 3);
    for (const r of t.relics) {
      assert(route(s, anchor(t.id), r));
      Object.assign(s.player, { xMm: r.xMm, zMm: r.zMm });
      act(s, r.id);
    }
    at(s, t.npcIds[0]);
    act(s, t.npcIds[0]);
  }
});
test("36 位野外對手與 15 份追捕委託入口（受控前置勝績）", () => {
  assert.equal(foes51.length, 36);
  for (const a of foes51) {
    const s = structuredClone(initial);
    at(s, a.place);
    for (const other of foes51)
      if (other.place === a.place && other.id !== a.id)
        s.book.river.kills[other.id] = 1;
    if (a.n < 15) enter(s, "order", a.id);
    enter(s, "hunt", a.id);
    assert(s.activeCombat && present(s, a.id));
  }
});
