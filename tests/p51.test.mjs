import test from "node:test";
import assert from "node:assert/strict";
import { activateRC2 } from "../src/sim/revision.ts";
import { openRiver } from "../src/sim/river.ts";
import { traveler, arrive } from "./story-fixtures.mjs";
import { step, command } from "../src/sim/game.ts";
import { art, moves51 as moves } from "../src/content/data.ts";
import { syllabus, extraMoves } from "../src/content/jiang.ts";
import { pack, unpack, migrateSave } from "../src/persistence/save.ts";
import { bag, stats } from "../src/core/math.ts";
import { give } from "../src/sim/inventory.ts";
import { startBattle, fight } from "../src/sim/combat.ts";
const fresh = () => openRiver(activateRC2(traveler()));
function act(s, x, fail = false) {
  const v =
    typeof x === "string"
      ? { type: "Interact", targetId: "j." + s.book.river.serial + ":" + x }
      : x;
  const r = step(s, [command(s, v)]);
  assert.equal(!!r.errors.length, fail, JSON.stringify([x, r.errors]));
}
function outfit(s) {
  for (const id of ["art.sword", ...syllabus.flat()])
    s.player.arts[id] = { level: 60, xp: 0 };
  give(s, "item.sword", 1);
}
test("四欄、跨派、武器記憶、原子套用", async () => {
  const s = fresh();
  outfit(s);
  for (const [i, k] of [
    "external",
    "internal",
    "guard",
    "lightness",
  ].entries()) {
    if (i) act(s, "set:" + k + ":none");
    act(s, "set:" + k + ":" + ["art.j00", "art.j12", "art.j24", "art.j33"][i]);
  }
  act(s, "preset:0");
  const equip = (instanceId) =>
    act(s, { type: "Equip", slot: "weapon", instanceId });
  const blade = bag(s).items[0].instanceId;
  equip(blade);
  act(s, "set:external:art.j11");
  act(s, "apply:0", true);
  equip(null);
  assert.equal(s.player.loadout.external, "art.j00");
  equip(blade);
  assert.equal(s.player.loadout.external, "art.j11");
  assert.deepEqual((await unpack(await pack(s))).book.river, s.book.river);
});
test("逐式出招、實際命中事件與途中存檔", () => {
  for (const id of Object.keys(extraMoves)) {
    const s = fresh();
    outfit(s);
    const a = moves[id].artId,
      p = s.player;
    if (art[a].weaponTypes.includes("sword"))
      p.equipped.weapon = bag(s).items[0].instanceId;
    p.loadout.external = a;
    for (const m of art[a].moveIds)
      act(s, "weight:" + m + ":" + (id === m ? 3 : 0));
    const e = s.actors["npc.ridge"];
    Object.assign(s.player, {
      locationId: e.locationId,
      xMm: e.xMm,
      zMm: e.zMm,
    });
    startBattle(s, e.id, "fight", false);
    let hit = false;
    for (let t = 0; t < 12 && s.activeCombat; t++) {
      s.activeTick++;
      const es = fight(s);
      if (es.some((v) => v.type === "HitResolved" && v.moveId === id))
        hit = true;
      if (t === 0) migrateSave(s);
    }
    assert.ok(hit, id);
  }
});
import { faculty, grade, house, levelCap } from "../src/sim/school.ts";
import { clans } from "../src/content/north.ts";
import { siteAt } from "../src/content/gates.ts";
function visit(s, id) {
  const a = s.actors[id],
    t = siteAt(a.locationId);
  if (t) arrive(s, t);
  Object.assign(s.player, { locationId: a.locationId, xMm: a.xMm, zMm: a.zMm });
}
function join(s, i) {
  const id = clans[i].teacher;
  visit(s, id);
  act(s, { type: "Interact", targetId: "north.join." + id });
}
for (const [i, c] of clans.entries())
  test(c.name + "逐級引薦、傳藝、掌門與競爭", async () => {
    const s = fresh(),
      f = () => s.book.river.halls[i],
      list = faculty(i);
    join(s, i);
    const held = new Set([0]);
    for (let t = 0; t < 36; t++) {
      s.activeTick += 1201;
      visit(s, list[t % 6]);
      act(s, "serve");
      held.add(grade(f()));
      if ([1, 3, 5, 7, 9].includes(t))
        act(s, "contest", s.activeTick < 24000 * f().season);
      if ([2, 4, 6, 14, 26].includes(t)) {
        const n = f().tutor + 1;
        visit(s, list[n]);
        act(s, "mentor:" + list[n]);
        act(s, "study:" + list[n] + ":" + syllabus[i][[0, 2, 3, 4, 1][n - 1]]);
      }
    }
    assert.equal(held.size, 9);
    assert.equal(f().tutor, 5);
    act(s, "lead:will");
    assert.equal(grade(f()), 9);
    visit(s, "npc.villager");
    act(s, "enlist:npc.villager");
    act(s, "office:npc.villager:1");
    act(s, "heir:npc.villager");
    act(s, "edict");
    act(s, "permit");
    assert.equal(f().bench[0].job, "執事");
    act(s, "abdicate");
    assert.equal(f().leader, "npc.villager");
    assert.equal((await unpack(await pack(s))).book.river.debt, 0);
  });
import { depart } from "../src/sim/bonds.ts";
test("真傳遷移、四種離門與跨派保留", async () => {
  const old = activateRC2(traveler());
  Object.assign(old.book, { heir: true, stage: 2, teacher: "npc.tide" });
  old.player.relationships["npc.tide"] = 45;
  old.player.arts["art.tide"] = { level: 70, xp: 56 };
  for (const how of ["quit", "graduate", "expel", "betray"]) {
    const s = openRiver(structuredClone(old)),
      f = s.book.river.halls[0];
    assert.equal(grade(f), 3);
    f.passed = true;
    f.strikes = 2;
    depart(s, how);
    join(s, 1);
    assert.equal(s.book.river.rebels, +(how === "betray"));
    assert.deepEqual(
      (await unpack(await pack(s))).player.arts["art.tide"],
      old.player.arts["art.tide"],
    );
  }
});
import { identity } from "../src/sim/honor.ts";
async function bout(s, id, mode, win) {
  visit(s, id);
  if (win) s.actors[id].hp = 2;
  else s.player.hp = 2;
  const a = win ? s.player : s.actors[id];
  a.baseModifiers.accuracy = 200;
  act(s, mode + ":" + id + (mode === "wager" ? ":0" : ""));
  migrateSave(s);
  for (let n = 0; n < 2400 && s.activeCombat; n++) step(s);
  assert.ok(!s.activeCombat);
  await unpack(await pack(s));
}
test("村中死鬥、補位、追捕與逐出", async () => {
  const s = fresh();
  join(s, 0);
  for (const id of ["npc.villager", "npc.master"]) {
    const old = identity(s, id);
    await bout(s, id, "death", true);
    assert.notEqual(identity(s, id), old);
  }
  assert.equal(house(s), -1);
  assert.ok(s.book.river.pursuit);
});
test("玩家敗死與切磋不混用", async () => {
  for (const mode of ["death", "spar", "wager"]) {
    const s = fresh();
    s.book.study.potential = 100;
    s.book.river.bonds["npc.master"] = {
      friend: true,
      hate: 0,
      favor: 30,
      trust: 20,
      awe: 0,
      memory: "相識",
      help: -1,
    };
    await bout(s, "npc.master", mode === "wager" ? "wager" : mode, false);
    assert.equal(s.book.study.potential, mode === "death" ? 90 : 100);
    if (mode === "death") assert.ok(s.book.river.injury > s.activeTick);
  }
});
test("掌門身故後留下傳位事件", async () => {
  const s = fresh();
  await bout(s, faculty(1)[5], "death", true);
  assert.ok(s.book.river.halls[1].heir);
});
import { foes51, regions } from "../src/sim/wild.ts";
import { anchor } from "../src/world/world.ts";
test("野外三十六人、十五委託、再現、合卷與參悟", async () => {
  const s = fresh();
  for (const a of foes51) {
    const t = siteAt(a.place);
    if (t) arrive(s, t);
    Object.assign(s.player, {
      locationId: a.place,
      ...anchor(a.place),
      hp: stats(s).hp,
      baseModifiers: { atk: 2000, accuracy: 300 },
    });
    if (a.n < 15) act(s, "order:" + a.id);
    act(s, "hunt:" + a.id);
    migrateSave(s);
    for (let n = 0; n < 2000 && s.activeCombat; n++) step(s);
    assert.equal(s.book.river.kills[a.id], 1);
    act(s, "hunt:" + a.id, true);
  }
  assert.equal(s.book.river.wins, 15);
  s.activeTick += 2401;
  act(s, "hunt:wild.n35");
  while (s.activeCombat) step(s);
  const id = "art.j00";
  s.book.river.pages[id] = 6;
  for (let i = 0; i < 2; i++) {
    act(s, "bind:" + id);
    act(s, "read:" + id);
  }
  assert.ok(s.player.arts[id].xp);
  await unpack(await pack(s));
});
import { stock } from "../src/content/goods.ts";
import { item } from "../src/content/data.ts";
import { recipe } from "../src/sim/life.ts";
test("五等裝備市集、六十格私庫、滿包原子回滾與防重", async () => {
  const s = fresh();
  bag(s).silver = 100000;
  visit(s, "npc.villager");
  const cmd = { type: "Interact", targetId: "j.0:trade:" + stock[0] };
  act(s, cmd);
  act(s, cmd, true);
  for (let i = 0; i < 60; i++) {
    if (i) act(s, "trade:" + stock[i]);
    visit(s, "npc.villager");
    act(s, "put:" + bag(s).items[0].instanceId);
  }
  const saved = await unpack(await pack(s));
  assert.equal(saved.book.river.store.length, 60);
  for (let i = 0; i < 30; i++) act(s, "trade:" + stock[2]);
  const silver = bag(s).silver;
  act(s, "trade:" + stock[0], true);
  assert.equal(bag(s).silver, silver);
  visit(s, "npc.villager");
  act(s, "get:" + s.book.river.store[0].instanceId, true);
  act(s, "pawn:" + bag(s).items[0].instanceId);
  visit(s, "npc.villager");
  act(s, "get:" + s.book.river.store[0].instanceId);
  assert.equal(bag(s).items.length, 30);
  assert.ok(new Set(Object.keys(item).map((x) => x.split("q")[0])).size >= 40);
});
test("採藥、配方、煉藥、服用及限時增益", async () => {
  const s = fresh(),
    here = "loc.valley";
  Object.assign(s.player, { locationId: here, ...anchor(here) });
  act(s, "collect");
  for (let i = 0; i < 4; i++) {
    if (i) act(s, "recipe");
    for (const m of recipe(i)) give(s, m, 1);
    act(s, "brew:" + i);
    s.player.hp = 50;
    s.player.mp = 10;
    s.book.river.injury = s.activeTick + 2000;
    act(
      s,
      "use:" +
        bag(s).items.find((t) => t.templateId === "item.pill" + i).instanceId,
    );
  }
  const a = stats(s).accuracy;
  s.activeTick += 2401;
  assert.equal(stats(s).accuracy, a - 6);
  await unpack(await pack(s));
});
import { catchUp } from "../src/sim/time.ts";
import { R } from "../src/content/data.ts";
test("重傷只走前景，死亡補位後可交易、接任務與迎戰", async () => {
  const s = fresh();
  await bout(s, "npc.villager", "death", true);
  visit(s, "npc.villager");
  act(s, {
    type: "Buy",
    shopId: "shop.qingxi",
    templateId: "item.herb",
    quantity: 1,
  });
  act(s, { type: "AcceptQuest", questId: "quest.visit_school" });
  assert.equal(s.quests["quest.visit_school"].state, "accepted");
  const id = s.book.river.pursuit;
  await bout(s, id, "settle", true);
  assert.equal(s.book.river.pursuit, "");
  await bout(s, "npc.villager", "death", false);
  const deadline = s.book.river.injury;
  assert.equal(deadline - s.activeTick, 6000);
  const off = catchUp(s, 28800000);
  assert.equal(off.activeTick, s.activeTick);
  assert.deepEqual(off.book.river, s.book.river);
  while (s.activeTick < deadline) step(s);
  visit(s, "npc.villager");
  act(s, "death:npc.villager");
  assert.ok(s.activeCombat);
});
test("大比首席、罷免等待本人回應，贖罪恢復師授上限", () => {
  const s = fresh();
  join(s, 0);
  const f = s.book.river.halls[0];
  Object.assign(f, {
    leader: s.player.id,
    support: 20,
    credit: 50000,
    total: 70000,
  });
  s.activeTick = R.world.dayTicks - 1;
  step(s);
  assert.ok(f.challenger && f.champ === f.challenger);
  assert.equal(grade(f), 9);
  act(s, "answer");
  assert.equal(grade(s.book.river.halls[0]), 9);
  const cap = levelCap(s, "npc.master", "art.palm");
  act(s, "leave:betray");
  assert.equal(levelCap(s, "npc.master", "art.palm"), cap - 2);
  act(s, "atone");
  assert.equal(levelCap(s, "npc.master", "art.palm"), cap);
});
test("所有散傳與外派可從書肆研讀並配置，裝備逐件試穿", async () => {
  const s = fresh();
  bag(s).silver = 999999;
  s.player.arts["art.sword"] = { level: 1, xp: 0 };
  for (const id of syllabus.flat()) {
    act(s, "buybook:" + id);
    act(s, "read:" + id);
    assert.ok(s.player.arts[id]);
  }
  for (const id of stock.filter((x) => item[x].equipSlot)) {
    act(s, "trade:" + id);
    const slot = item[id].equipSlot,
      instanceId = bag(s).items.at(-1).instanceId;
    act(s, { type: "Equip", slot, instanceId });
    migrateSave(s);
    act(s, { type: "Equip", slot, instanceId: null });
    act(s, "pawn:" + instanceId);
  }
  await unpack(await pack(s));
});
import { npc } from "../src/content/data.ts";
test("全名冊切磋、街頭三人與商人職務", async () => {
  const world = fresh();
  for (let i = 1; !world.regionEvents.visitor && i <= 32; i++) {
    const next = catchUp(world, i * 7200000);
    Object.assign(world, next);
  }
  assert.ok(world.regionEvents.visitor);
  for (const id of Object.keys(world.actors).filter((id) => !npc[id].hostile)) {
    const s = structuredClone(world);
    visit(s, id);
    act(s, "spar:" + id);
    await unpack(await pack(s));
    assert.equal(s.activeCombat.actorIds[1], id);
    act(s, { type: "Retreat" });
    for (let n = 0; n < 250 && s.activeCombat; n++) step(s);
    assert.equal(s.book.river.duel, null);
  }
  for (const id of ["guide.porter", "guide.herbalist", "guide.ferryman"]) {
    const s = fresh();
    if (id === "guide.ferryman") visit(s, "npc.reed");
    act(s, "meet:" + id);
    act(s, "spar:" + id);
    await unpack(await pack(s));
  }
  await bout(world, "npc.merchant", "death", true);
  assert.match(world.actors["npc.merchant"].name, /繼任/);
});
