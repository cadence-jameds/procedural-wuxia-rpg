import test from "node:test";
import assert from "node:assert/strict";
import { traveler } from "./story-fixtures.mjs";
import { activateRC2 } from "../src/sim/revision.ts";
import {
  rc2,
  instruct,
  lesson,
  insight,
  patrol,
} from "../src/sim/progression.ts";
import { pack, unpack } from "../src/persistence/save.ts";
export const current = () => rc2(activateRC2(traveler()));
test("師授照預估扣點，武館與外派同限，重讀不刷新", async () => {
  const s = current(),
    id = "art.palm",
    teacher = "npc.master";
  s.player.arts[id] = { level: 35, xp: 22 };
  s.book.study.potential = 60;
  const q = lesson(s, teacher, id);
  assert.ok(q.spend > 1);
  instruct(s, teacher, id);
  assert.equal(s.book.study.potential, 60 - q.spend);
  assert.equal(s.player.arts[id].xp, 22 + q.gain);
  s.book.river.debt = 5;
  assert.equal(lesson(s, teacher, id).cap, 45);
  assert.ok(insight(s, "npc.master", 55, false));
  assert.equal(
    insight(await unpack(await pack(s)), "npc.master", 55, false),
    0,
  );
  assert.equal(insight(s, "npc.tide", 1, false), 0);
  assert.ok(patrol(s, 0) < 150);
});
