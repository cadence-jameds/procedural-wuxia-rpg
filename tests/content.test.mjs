import test from "node:test";
import assert from "node:assert/strict";
import { C, valid, validateContent, fresh } from "../src/content/data.ts";
test("C1 structure and registries", () => {
  assert.ok(valid(fresh(), "GameSave"));
  for (const mutate of [
    (c) => c.moves.push(c.moves[0]),
    (c) => c.arts[0].moveIds.push("move.none"),
    (c) => (c.moves[0].behaviorId = "unknown"),
    (c) => (c.npcs[0].other = true),
    (c) => (c.moves[1].effects[0].kind = "bleed"),
  ]) {
    let c = structuredClone(C);
    mutate(c);
    assert.throws(() => validateContent(c));
  }
});
