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
import {openRiver} from "../src/sim/river.ts"
test("RC1合法職階與舊譜、倉庫、武學不變",async()=>{
 const s=openRiver(activateRC2(traveler()))
 s.book.teacher="npc.tide";s.player.relationships["npc.tide"]=22
 const j=s.book.river,f=j.halls[0]
 f.total=60001;f.credit=810;f.tutor=5
 j.sets[0]={name:"舊譜",skills:{...s.player.loadout}}
 give(s,"item.herb",2);j.store.push(bag(s).items.pop())
 const a=await unpack(await pack(s))
 rc2(a)
 assert.equal(grade(a.book.river.halls[0]),8)
 const n=await unpack(await pack(a));rc2(n)
 assert.deepEqual(n.book.river,a.book.river)
 for(const k of ["sets","store","weights","bonds"])assert.deepEqual(n.book.river[k],j[k])
 assert.deepEqual(n.player,s.player)
})
