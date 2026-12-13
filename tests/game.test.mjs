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

test("T18 full bag preserves pending quest and victory drop until enough space exists", () => {
  const s = fresh();
  Object.assign(s.player, anchor("loc.school"), { locationId: "loc.school" });
  const questId = "quest.bandit";
  ok(s, { type: "AcceptQuest", questId });
  assert.ok(give(s, "item.sword", 30));
  Object.assign(s.player, anchor("loc.bamboo"), { locationId: "loc.bamboo" });
  s.actors["npc.bandit"].hp = 1;
  ok(s, {
    type: "StartCombat",
    mode: "fight",
    targetId: "npc.bandit",
    confirmHostile: false,
  });
  for (let i = 0; i < 150 && s.activeCombat; i++) step(s);
  assert.equal(s.quests[questId].state, "ready");
  assert.equal(s.worldDeltas[0].value, 1);
  Object.assign(s.player, anchor("loc.school"), { locationId: "loc.school" });
  const claim = {
    type: "TurnInQuest",
    instanceId: s.quests[questId].instanceId,
  };
  assert.deepEqual(send(s, claim), ["行囊已滿"]);
  assert.equal(bag(s).silver, 30);
  assert.equal(s.quests[questId].state, "ready");
  bag(s).items.pop();
  ok(s, claim);
  assert.equal(bag(s).silver, 45);
  Object.assign(s.player, anchor("loc.bamboo"), { locationId: "loc.bamboo" });
  const pickup = { type: "Interact", targetId: s.worldDeltas[0].id };
  ok(s, pickup);
  assert.ok(send(s, pickup).length);
  assert.equal(bag(s).items.at(-1).quantity, 3);
});
test("C1 ordered inputs, passive growth and explicit realm confirmation", () => {
  const s = fresh();
  const buyTwo = command(s, buy, 2),
    train = command(s, { type: "StartTraining", artId: "art.palm" }, 1);
  assert.throws(() => step(s, [train, train]));
  assert.deepEqual(step(s, [buyTwo, train]).errors, ["請先停止修練"]);
  assert.equal(bag(s).silver, 30);
  ok(s, { type: "StopActivity" });
  const before = s.player.hp;
  s.player.arts["art.palm"].level = 10;
  s.player.arts["art.breath"] = { level: 5, xp: 0 };
  ok(s, { type: "AdvanceRealm" });
  assert.equal(s.player.realm, 1);
  assert.equal(s.player.hp, before);
  assert.equal(stats(s).hp, before + 5);
  assert.ok(send(s, { type: "AdvanceRealm" }).length);
});
