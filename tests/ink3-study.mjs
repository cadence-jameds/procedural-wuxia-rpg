import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
async function compare(root) {
  const load = (name) => import(pathToFileURL(resolve(root, name)));
  const { traveler } = await load("tests/story-fixtures.mjs");
  const { activateRC2 } = await load("src/sim/revision.ts");
  const { startActivity, catchUp } = await load("src/sim/time.ts");
  const { anchor } = await load("src/world/world.ts");
  const { pack, unpack } = await load("src/persistence/save.ts");
  const s = traveler(),
    id = "art.palm";
  Object.assign(s.player, anchor("loc.valley"), { locationId: "loc.valley" });
  s.player.arts[id].level = 1;
  const current = activateRC2(s);
  startActivity(current, id);
  const end = catchUp(current, 28801000);
  const result = [
    end.player.arts[id].level,
    end.player.arts[id].xp,
    end.book.study.fractions[id],
  ];
  assert.deepEqual(result, [19, 263, 74314346]);
  const save = await pack(end);
  const again = await pack(catchUp(await unpack(save), 28801000));
  assert.deepEqual(again.payload.player.arts, save.payload.player.arts);
  console.log(root, result, save.checksumSha256);
  return save;
}
assert.deepEqual(await compare(process.argv[2]), await compare("."));
