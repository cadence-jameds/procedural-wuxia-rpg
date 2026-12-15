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
import { duties, job, promote } from "../src/sim/duties.ts";
import { school, grade, faculty } from "../src/sim/school.ts";
import { clans } from "../src/content/north.ts";
import { siteAt } from "../src/content/gates.ts";
import { arrive } from "./story-fixtures.mjs";
export function visit(s, id) {
  const a = s.actors[id],
    t = siteAt(a.locationId);
  if (t) arrive(s, t);
  Object.assign(s.player, { xMm: a.xMm, zMm: a.zMm, locationId: a.locationId });
}
for (const [i, c] of clans.entries())
  test(c.name + "差事不可重交，巡值不再傳位", async () => {
    const s = current(),
      f = s.book.river.halls[i];
    s.book.teacher = c.teacher;
    s.player.relationships[c.teacher] = 40;
    duties(s, "take", "0");
    const a = job(s, i, 0);
    visit(s, a.who);
    duties(s, "deliver", "");
    assert.throws(() => duties(s, "deliver", ""));
    assert.ok(f.total > 0 && f.total < 1800);
    s.activeTick += 6000;
    duties(s, "take", "3");
    duties(s, "cancelJob", "");
    assert.equal(f.path.work, null);
    f.total = 60001;
    f.service = 36;
    f.tutor = 5;
    promote(s, i);
    assert.ok(grade(f) < 8);
    assert.throws(() => school(s, "lead", "will", ""));
    assert.equal((await unpack(await pack(s))).book.river.halls[i].service, 36);
  });
import { seasons } from "../src/sim/school.ts";
test("同世界成長可重現，師門持續爭席", async () => {
  const s = current(),
    b = structuredClone(s);
  for (const w of [s, b])
    for (let i = 1; i <= 400; i++) {
      w.activeTick = i * 6000;
      seasons(w);
    }
  assert.deepEqual(s, b);
  assert.ok(
    s.book.river.halls.every((f) => f.path.ballots.length === 6 && f.champ),
  );
  assert.ok(s.book.river.change.peers["npc.tide"].credit > 7001);
  await unpack(await pack(s));
});
import { techniques, repertoire } from "../src/content/scrolls.ts";
import { moves51, art } from "../src/content/data.ts";
import { give } from "../src/sim/inventory.ts";
import { bag } from "../src/core/math.ts";
import { startBattle, fight } from "../src/sim/combat.ts";
test("新招逐式結算及交手中重讀", async () => {
  assert.ok(Object.values(repertoire).flat().length >= 70);
  for (const id in techniques) {
    const s = current(),
      p = s.player,
      a = moves51[id].artId;
    p.arts[a] = { level: 90, xp: 0 };
    if (art[a].weaponTypes.includes("sword")) {
      give(s, "item.sword", 1);
      p.equipped.weapon = bag(s).items[0].instanceId;
    }
    p.loadout.external = a;
    for (const m of repertoire[a]) s.book.river.weights[m] = m === id ? 3 : 0;
    visit(s, "npc.ridge");
    startBattle(s, "npc.ridge", "fight", false);
    let hit = false;
    for (let k = 0; k < 12; k++) {
      s.activeTick++;
      const events = fight(s);
      if (!k) await unpack(await pack(s));
      if (events.some((e) => e.type === "HitResolved" && e.moveId === id))
        hit = true;
    }
    assert.ok(hit, id);
  }
});
import { wander } from "../src/sim/roaming.ts";
import { find } from "../src/sim/finds.ts";
import { anchor } from "../src/world/world.ts";
import { wildAction } from "../src/sim/wild.ts";
test("地圖與懸榜同一人、冷卻不因重讀重抽，滿包保留遺珍", async () => {
  const s = current();
  Object.assign(s.player, anchor("loc.valley"), { locationId: "loc.valley" });
  const v = wander(s)[0];
  assert.ok(v);
  const j = s.book.river;
  j.cool[v.id] = 600;
  assert.ok(!wander(await unpack(await pack(s))).some((a) => a.id === v.id));
  assert.throws(() => wildAction(s, "hunt", v.id));
  while (give(s, "item.sword", 1)) {}
  find(s, 1);
  assert.equal((await unpack(await pack(s))).book.river.change.pending[1], 1);
});
import { openRiver } from "../src/sim/river.ts";
test("RC1合法職階與舊譜、倉庫、武學不變", async () => {
  const s = openRiver(activateRC2(traveler()));
  s.book.teacher = "npc.tide";
  s.player.relationships["npc.tide"] = 22;
  const j = s.book.river,
    f = j.halls[0];
  f.total = 60001;
  f.credit = 810;
  f.tutor = 5;
  j.sets[0] = { name: "舊譜", skills: { ...s.player.loadout } };
  give(s, "item.herb", 2);
  j.store.push(bag(s).items.pop());
  const a = await unpack(await pack(s));
  rc2(a);
  assert.equal(grade(a.book.river.halls[0]), 8);
  const n = await unpack(await pack(a));
  rc2(n);
  assert.deepEqual(n.book.river, a.book.river);
  for (const k of ["sets", "store", "weights", "bonds"])
    assert.deepEqual(n.book.river[k], j[k]);
  assert.deepEqual(n.player, s.player);
});
import { begin, at } from "../tools/rc2-model.mjs";
import { inspect } from "../src/sim/chronicle.ts";
import { operate } from "../src/sim/river.ts";
import { bond } from "../src/sim/bonds.ts";
import { request } from "../src/sim/honor.ts";
import { stats } from "../src/core/math.ts";
import { parcel } from "../src/sim/finds.ts";

test("叛師後贖罪、回門、逐派改投與保留真傳", async () => {
  const s = begin(0),
    j = s.book.river;
  const action = (x) => operate(s, j.serial + ":" + x);
  action("leave:betray");
  assert.throws(() => inspect(s, "join.npc.tide"));
  assert.equal(j.debt, 1);
  action("atone");
  for (const i of [0, 1, 2, 0]) {
    const id = clans[i].teacher;
    at(s, id);
    inspect(s, "join." + id);
    inspect(s, "inherit");
    action("leave:quit");
  }
  assert.equal(j.debt, 0);
  const a = await unpack(await pack(s));
  for (const c of clans) assert(a.player.arts["art." + c.id]);
});
test("五兩及十兩賭約勝負雙向守恆，存讀不再發放", async () => {
  for (const win of [true, false])
    for (const stake of [5, 10]) {
      const s = begin(0),
        id = "npc.villager",
        j = s.book.river;
      at(s, id);
      j.bonds[id] = { ...bond(), friend: true };
      if (win) {
        s.player.baseModifiers.hp = 9000;
        s.player.baseModifiers.accuracy = 200;
        s.player.hp = stats(s).hp;
      } else s.player.hp = 2;
      const start = bag(s).silver;
      request(s, "wager", id, String(stake));
      const before = j.change.peers[id].silver;
      while (s.activeCombat) {
        s.activeTick++;
        fight(s);
      }
      const again = await unpack(await pack(s));
      assert.equal(bag(again).silver, start + (win ? stake : -stake));
      assert.equal(
        bag(again).silver + again.book.river.change.peers[id].silver,
        start + before,
      );
      assert.throws(() => request(again, "wager", id, String(stake)));
    }
});
test("滿包遺珍、材料與差令逐種留存，重交相同領物指令無效", async () => {
  const s = begin(0);
  while (give(s, "item.sword", 1)) {}
  for (let i = 0; i < 32; i++) find(s, i);
  const q = await unpack(await pack(s));
  for (let i = 0; i < 32; i++) {
    const act = q.book.river.serial + ":claim:" + i;
    bag(q).items.pop();
    operate(q, act);
    assert.equal(bag(q).items.at(-1).templateId, parcel(i));
    assert.throws(() => operate(q, act));
  }
  await unpack(await pack(q));
});
import { foes51 } from "../src/sim/wild.ts";
import { command, step } from "../src/sim/game.ts";
for (const [i, c] of clans.entries())
  test(c.name + "十二類師門差帖、實際考校與出師", async () => {
    let s = begin(i),
      j = s.book.river,
      f = j.halls[i],
      p = s.player;
    p.baseModifiers.hp = 9000;
    p.baseModifiers.accuracy = 200;
    const finish = () => {
      while (s.activeCombat) {
        s.activeTick++;
        fight(s);
      }
    };
    for (let n = 0; n < 12; n++) {
      p.hp = stats(s).hp;
      s.activeTick += 6000;
      duties(s, "take", String(n));
      const { who, mat } = job(s, i, n);
      if (mat) assert(give(s, mat, 1));
      if ([2, 8, 9].includes(n)) {
        at(s, faculty(i)[n === 8 ? 5 : 0]);
        duties(s, "witness", "");
      }
      if (n === 5) {
        at(s, c.teacher);
        const r = step(s, [
          command(s, { type: "Interact", targetId: "north.exam" }),
        ]);
        assert.deepEqual(r.errors, []);
        finish();
        j = s.book.river;
        f = j.halls[i];
        p = s.player;
        assert(f.passed);
      }
      if (n === 6) school(s, "contest", "", "");
      if (n === 7 || n === 10) {
        const a = foes51[(n === 10 ? 28 : 4) + i];
        at(s, a.place);
        wildAction(s, "hunt", a.id);
        finish();
        assert(j.kills[a.id]);
      }
      at(s, who);
      duties(s, "deliver", "");
      assert.equal(f.path.missions, n + 1);
    }
    assert(f.path.mandate && f.path.fast);
    operate(s, j.serial + ":leave:graduate");
    assert(!s.book.teacher);
    await unpack(await pack(s));
  });

// Advanced qualification fixtures complement the new-character career simulation.
import { syllabus } from "../src/content/jiang.ts";
import { qualifications } from "../src/sim/duties.ts";
test("四條接掌途徑、門產支出、弟子任命與退位", async () => {
  for (const route of ["duel", "inherit", "will", "vote"]) {
    const s = begin(0),
      j = s.book.river,
      f = j.halls[0],
      p = s.player,
      v = f.path;
    Object.assign(f, { tutor: 5, total: 84000, credit: 7000, support: 90 });
    Object.assign(v, { rank: 8, crisis: 2, fund: 20 });
    p.arts["art.tide"].level = 60;
    p.arts[syllabus[0][2]] = { level: 45, xp: 0 };
    assert(qualifications(s, 0, true).every(([, a, b]) => a >= b));
    assert.throws(() => school(s, "lead", route, ""));
    if (route === "duel") f.champ = p.id;
    if (route === "inherit") f.heir = true;
    if (route === "will") v.mandate = true;
    if (route === "vote") v.scandal = true;
    school(s, "lead", route, "");
    assert.equal(grade(f), 9);
    const id = "npc.villager";
    at(s, id);
    school(s, "enlist", id, "");
    for (const [i, name] of ["親傳弟子", "執事", "長老"].entries()) {
      school(s, "office", id, String(i));
      assert.equal(f.bench[0].job, name);
    }
    for (const k of ["heir", "train", "permit", "edict"]) school(s, k, id, "");
    assert(f.posted && f.open && v.direction === 1);
    assert.equal(v.fund, 4);
    school(s, "abdicate", "", "");
    assert.equal(f.leader, id);
    assert.equal(grade(f), 8);
    await unpack(await pack(s));
  }
});
test("本派掌門身故導致逐出，職務另補、追捕有據", async () => {
  const s = begin(0),
    j = s.book.river,
    id = faculty(0)[5];
  at(s, id);
  s.actors[id].hp = 2;
  s.player.baseModifiers.hp = 9000;
  s.player.baseModifiers.accuracy = 200;
  s.player.hp = stats(s).hp;
  request(s, "death", id, "");
  while (s.activeCombat) step(s);
  assert.equal(s.book.teacher, "");
  assert.equal(j.generations[id], 1);
  assert.notEqual(j.halls[0].leader, id);
  assert(j.wanted && j.pursuit && j.halls[0].hostile);
  assert(s.player.arts["art.tide"]);
  await unpack(await pack(s));
});
