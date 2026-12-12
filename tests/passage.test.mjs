import test from "node:test";
import assert from "node:assert/strict";
import { create } from "../src/core/math.ts";
import { move } from "../src/content/data.ts";
import { allPlaces } from "../src/content/north.ts";
import { expand } from "../src/sim/chronicle.ts";
import { command, step, close } from "../src/sim/game.ts";
import { anchor, go, distance2 } from "../src/world/world.ts";
import { catchUp } from "../src/sim/time.ts";
import { pack, unpack } from "../src/persistence/save.ts";
import { pose, formId } from "../src/presentation/forms.ts";
import { street } from "../src/presentation/street.ts";
const start = () => expand(create("江城", "短程", 0));
const send = (s, input) => step(s, [command(s, input)]).errors;
const visit = (s, id) => {
  const errors = send(s, { type: "Interact", targetId: "travel." + id });
  if (!errors.length) {
    for (let t = 0; t < 240 && s.movement[s.player.id]; t++) step(s);
    assert.equal(s.player.locationId, id);
  }
  return errors;
};
test("九地經陣紋抵達，舊路徑取消，沒有跳時或領賞", async () => {
  const s = start(),
    before = structuredClone(s.inventories);
  go(s, s.player, { xMm: -2800, zMm: 3700 });
  for (const l of allPlaces.slice().reverse()) {
    const prev = s.activeTick;
    assert.deepEqual(visit(s, l.id), []);
    assert.equal(s.player.locationId, l.id);
    assert.equal(distance2(s.player, anchor(l.id)), 0);
    assert.ok(s.activeTick > prev && s.activeTick - prev < 240);
    assert.equal(s.movement[s.player.id], undefined);
    assert.deepEqual(await unpack(await pack(s)), s);
  }
  assert.deepEqual(s.rewardLedger, []);
  assert.deepEqual(s.inventories, before);
  assert.equal(s.eventJournal.length, 0);
  assert.equal(s.eventClockMs, s.activeTick * 50);
});
test("地名、舊版世界、閉關、打坐與交手限制", () => {
  const v1 = create("秋石", "legacy", 0);
  assert.ok(visit(v1, "loc.market").length);
  assert.deepEqual(visit(v1, "loc.school"), []);
  for (const input of [
    { type: "StartTraining", artId: "art.palm" },
    { type: "StartMeditation" },
    {
      type: "StartCombat",
      targetId: "npc.master",
      mode: "spar",
      confirmHostile: false,
    },
  ]) {
    const s = start();
    s.player.mp -= 20;
    assert.ok(visit(s, "loc.unknown").length);
    assert.deepEqual(visit(s, "loc.school"), []);
    assert.deepEqual(send(s, input), []);
    assert.ok(visit(s, "loc.summit").length);
    assert.equal(s.player.locationId, "loc.school");
  }
});
test("巡行可存讀、可停談、離線不走路，九地接引人不離交談範圍", async () => {
  const s = start();
  const id = "npc.villager";
  const before = street(s);
  step(s);
  assert.notDeepEqual(before, street(s));
  const copy = await unpack(await pack(s));
  for (let j = 0; j < 120; j++) {
    step(s);
    step(copy);
  }
  assert.deepEqual(s, copy);
  const position = structuredClone(s.actors[id]);
  assert.deepEqual(send(s, { type: "Interact", targetId: id }), []);
  for (let j = 0; j < 80; j++) step(s);
  assert.equal(distance2(position, s.actors[id]), 0);
  const extras = street(s);
  catchUp(s, 3600000);
  assert.deepEqual(street(s), extras);
  assert.equal(distance2(position, s.actors[id]), 0);
  for (const place of allPlaces) {
    const local = place.npcIds.find((n) => n !== "npc.merchant");
    assert.deepEqual(visit(s, place.id), []);
    const seen = new Set();
    let waiting = false;
    for (let t = 0; t < 300; t++) {
      step(s);
      const a = s.actors[local];
      seen.add(a.xMm + "," + a.zMm);
      waiting ||= !s.movement[local];
      assert.ok(close(s, local), local + " " + t);
    }
    assert.ok(seen.size > 20 && waiting, local);
  }
});
test("十一招、拂塵三式及穿柳二擊各有不同定勢，收招回復", () => {
  const silhouettes = new Set();
  for (const id of Object.keys(move)) {
    const rest = pose(id, 0),
      gather = pose(id, 0.54),
      peak = pose(id, 1);
    assert.notDeepEqual(gather, peak);
    assert.deepEqual(peak, pose(id, 1, 0));
    assert.deepEqual(pose(id, 1, 380), rest);
    silhouettes.add(JSON.stringify(peak));
  }
  assert.equal(silhouettes.size, 11);
  assert.notDeepEqual(
    pose("move.willow", 1, 0, 0),
    pose("move.willow", 1, 0, 1),
  );
  for (let i = 1; i <= 3; i++)
    silhouettes.add(
      JSON.stringify(
        pose(formId({ moveId: "move.dust", actionId: "battle.1." + i }), 1),
      ),
    );
  assert.equal(silhouettes.size, 13);
});
