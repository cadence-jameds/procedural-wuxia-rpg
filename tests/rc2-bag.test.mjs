import assert from "node:assert/strict";
import test from "node:test";
import { slots } from "../src/presentation/pouch.ts";
import { give } from "../src/sim/inventory.ts";
import { bag } from "../src/core/math.ts";
import { traveler } from "./story-fixtures.mjs";
import { step, command } from "../src/sim/game.ts";
import { R } from "../src/content/data.ts";
test("行囊依實例標示選取、堆疊、裝備與容量，拒絕遠端交易", () => {
  const s = traveler(),
    items = bag(s).items;
  assert.equal(
    slots(s, "").match(/class="slot"/g).length,
    R.character.inventorySlots,
  );
  give(s, "item.herb", 21);
  give(s, "item.coat", 2);
  assert.deepEqual(
    items.map((x) => x.quantity),
    [20, 1, 1, 1],
  );
  const id = items[3].instanceId;
  assert.deepEqual(
    step(s, [command(s, { type: "Equip", slot: "armor", instanceId: id })])
      .errors,
    [],
  );
  assert.equal(s.player.equipped.armor, id);
  assert.match(slots(s, id), /第4格 青布衫 × 1 已裝備" aria-pressed="true"/);
  const count = items.length;
  assert.ok(
    step(s, [
      command(s, {
        type: "Sell",
        instanceId: items[2].instanceId,
        shopId: "shop.market",
        quantity: 1,
      }),
    ]).errors.length,
  );
  assert.equal(bag(s).items.length, count);
  assert.ok(give(s, "item.sword", 26));
  assert.equal(give(s, "item.sword", 1), false);
  assert.ok(give(s, "item.herb", 19));
  assert.equal(bag(s).items.length, 30);
});
