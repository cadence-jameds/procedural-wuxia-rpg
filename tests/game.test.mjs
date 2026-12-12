import assert from "node:assert/strict";
import test from "node:test";
import { fresh, valid } from "../src/content/data.ts";
import { step, command } from "../src/sim/game.ts";
import { stats, bag } from "../src/core/math.ts";
import { give } from "../src/sim/inventory.ts";
import { anchor } from "../src/world/world.ts";
const send = (s, input) => step(s, [command(s, input)]).errors;
const ok = (s, c) => assert.deepEqual(send(s, c), []);
const buy = {
  type: "Buy",
  shopId: "shop.qingxi",
  quantity: 1,
  templateId: "item.sword",
};
test("T18 T25 buy/sell, learn, quest once, no overflow or free MP", () => {
  const s = fresh();
  ok(s, buy);
  ok(s, {
    type: "Sell",
    shopId: buy.shopId,
    instanceId: bag(s).items[0].instanceId,
    quantity: 1,
  });
  assert.equal(bag(s).silver, 24);
  ok(s, buy);
  const questId = "quest.visit_school";
  ok(s, { type: "AcceptQuest", questId });
  Object.assign(s.player, anchor("loc.school"), { locationId: "loc.school" });
  ok(s, { type: "Interact", targetId: "npc.master" });
  for (const artId of ["art.sword", "art.breath"])
    ok(s, { type: "LearnArt", teacherId: "npc.master", artId });
  ok(s, {
    type: "Equip",
    slot: "weapon",
    instanceId: bag(s).items[0].instanceId,
  });
  ok(s, {
    type: "SetLoadout",
    loadout: { ...s.player.loadout, internal: "art.breath" },
  });
  assert.equal(stats(s).mp, 156);
  assert.equal(s.player.mp, 152);
  Object.assign(s.player, anchor("loc.qingxi"), { locationId: "loc.qingxi" });
  const c = { type: "TurnInQuest", instanceId: s.quests[questId].instanceId };
  ok(s, c);
  assert.ok(send(s, c).length);
  assert.equal(bag(s).silver, 14);
  give(s, "item.sword", 29);
  const before = structuredClone(bag(s));
  assert.deepEqual(send(s, { ...buy, templateId: "item.herb" }), ["行囊已滿"]);
  assert.deepEqual(bag(s), before);
  assert.ok(valid(s, "GameSave"));
});
test("T02 opened chest stays empty on return", () => {
  const s = fresh(),
    c = { type: "Interact", targetId: "chest.qingxi" };
  s.player.xMm = -2200;
  ok(s, c);
  for (const id of ["loc.school", "loc.qingxi"]) {
    ok(s, { type: "MoveTo", ...anchor(id) });
    for (let i = 0; i < 1500; i++) step(s);
  }
  s.player.xMm = -2200;
  assert.ok(send(structuredClone(s), c).length);
  assert.equal(bag(s).items[0].quantity, 1);
});
