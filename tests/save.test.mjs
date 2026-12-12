import assert from "node:assert/strict";
import test from "node:test";
import { fresh } from "../src/content/data.ts";
import { pack, unpack, readFile } from "../src/persistence/save.ts";
test("T17 round trip, corrupted bytes, unknown versions and malformed references", async () => {
  const s = fresh(),
    entry = await pack(s);
  assert.deepEqual(
    await readFile(new File([JSON.stringify(entry)], "save")),
    s,
  );
  await assert.rejects(readFile(new File([new Uint8Array([255])], "bad")));
  await assert.rejects(unpack({ ...entry, checksumSha256: "bad" }));
  for (const change of [
    (x) => x.saveVersion++,
    (x) => x.player.hp++,
    (x) => x.nextEventSlot++,
    (x) => (x.player.loadout.internal = "art.missing"),
    (x) => delete x.actors["npc.master"],
    (x) => (x.extra = 1),
  ]) {
    const bad = fresh();
    change(bad);
    await assert.rejects(unpack(await pack(bad)));
  }
});
