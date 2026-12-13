import test from "node:test";
import assert from "node:assert/strict";
import { diagram } from "../src/presentation/atlas.ts";
import { traveler } from "./story-fixtures.mjs";
import { allPlaces, sites } from "../src/content/gates.ts";
import { exits, itinerary } from "../src/world/portals.ts";
test("輿圖 19 條雙向道路，306 對目的地逐段標金", () => {
  const s = traveler(),
    svg = diagram(s);
  assert.equal(svg.match(/data-dest=/g).length, 18);
  assert.equal(svg.match(/data-edge=/g).length, 19);
  assert.ok(!svg.includes("怒濤崖"));
  assert.equal(svg.match(/class="unknown"/g).length, 9);
  s.book.gates.seen = sites.map((t) => t.id);
  for (const { id: a } of allPlaces)
    for (const { id: b } of allPlaces)
      if (a !== b) {
        s.player.locationId = a;
        s.book.destination = b;
        const html = diagram(s),
          route = itinerary(a, b);
        const keys = new Set(
          [...html.matchAll(/class="chosen" data-edge="([^"]+)"/g)].map(
            (m) => m[1],
          ),
        );
        assert.equal(keys.size, route.length);
        let here = a;
        for (const to of route) {
          assert.ok(exits(to.id).some((t) => t.id === here));
          assert.ok(keys.delete([here, to.id].sort().join("/")));
          here = to.id;
        }
        assert.equal(here, b);
      }
});
