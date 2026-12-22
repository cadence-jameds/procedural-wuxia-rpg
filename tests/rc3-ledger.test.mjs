import { ledger } from "../src/presentation/recap.ts";
import { traveler, arrive } from "./story-fixtures.mjs";
import { activateRC2 } from "../src/sim/revision.ts";
import { sites } from "../src/content/gates.ts";
import { command, step, equip } from "../src/sim/game.ts";
import { stats, bag } from "../src/core/math.ts";
import { give } from "../src/sim/inventory.ts";
import { move } from "../src/content/data.ts";
import test from "node:test";
import assert from "node:assert/strict";
for (const t of sites.filter((t) => t.stage === 2)) {
  test(t.name + " · 戰果不改變事件、亂數及試煉結局", () => {
    const s = activateRC2(traveler()),
      id = t.npcIds[1],
      report = ledger();
    arrive(s, t);
    const control = structuredClone(s);
    const all = [];
    for (let i = 0; i < 2400; i++) {
      const a = s.actors[id],
        previous = { hp: a.hp, mp: a.mp };
      const cmds = i
        ? []
        : [
            command(s, {
              type: "StartCombat",
              targetId: id,
              mode: "spar",
              confirmHostile: false,
            }),
          ];
      const r = step(s, cmds);
      report.observe(s, r.events, previous);
      assert.deepEqual(r, step(control, cmds));
      all.push(...r.events);
      if (!s.activeCombat) break;
    }
    assert.deepEqual(s, control);
    const hits = all.filter(
      (e) => e.type === "HitResolved" && e.result !== "cancel",
    );
    const damage = (actor) =>
      hits
        .filter((e) => e.actorId === actor)
        .reduce((n, e) => n + e.appliedDamage, 0);
    const best = hits
      .filter((e) => e.actorId === s.player.id)
      .sort((a, b) => b.appliedDamage - a.appliedDamage)[0];
    const result = report.result;
    assert.equal(result.title, "勝利");
    assert.ok(
      result.rows.includes(
        `造成傷害 ${damage(s.player.id)}　承受傷害 ${damage(id)}`,
      ),
    );
    assert.ok(
      result.rows.includes(
        `最高傷害　${move[best.moveId].name} · ${best.appliedDamage}`,
      ),
    );
    assert.ok(result.rows.includes("潛能　+8"));
    assert.deepEqual(
      result.lines,
      s.journal
        .filter((e) => e.category === "combat")
        .map((e) => e.params.text),
    );
  });
}
test("裝卸試算與正式指令相符，預覽不碰存檔", () => {
  const s = activateRC2(traveler());
  s.player.arts["art.sword"] = { level: 1, xp: 0 };
  for (const [name, slot] of [
    ["coat", "armor"],
    ["sword", "weapon"],
    ["jade", "accessory"],
    ["sash", "shoes"],
    ["sword", "weapon"],
  ]) {
    give(s, "item." + name, 1);
    const instanceId = bag(s).items.at(-1).instanceId,
      initial = structuredClone(s);
    const p = structuredClone(s.player);
    equip({ ...s, player: p }, slot, instanceId);
    assert.deepEqual(s, initial);
    assert.deepEqual(
      step(s, [command(s, { type: "Equip", slot, instanceId })]).errors,
      [],
    );
    assert.deepEqual(stats(s, p), stats(s));
    assert.deepEqual(p.loadout, s.player.loadout);
    assert.equal(s.player.equipped[slot], instanceId);
  }
});
