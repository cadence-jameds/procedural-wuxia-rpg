import { fresh } from "./rc2-model.mjs";
import { rc3 } from "../src/sim/tonic.ts";
import { trial, role, shifts } from "../src/sim/rivals.ts";
import { family, repertoire, schools } from "../src/content/scrolls.ts";
import { foes51, summon } from "../src/sim/wild.ts";
import { weapon } from "../src/sim/combat.ts";
import { stats, bag } from "../src/core/math.ts";
import { item, art, loc, moves51 } from "../src/content/data.ts";
import { writeFileSync } from "node:fs";
import { core } from "../src/sim/momentum.ts";
const s = rc3(fresh(10, "溪"));
const out = [
  "ID,姓名,地區,實力檔,氣血上限,內力上限,臂力,悟性,身法,根骨,攻,防,命中值,閃避值,招架值,主修,內功,輕功,招架,兵器,實穿,招式（＊可迸發）,策略,機制,金創藥,六成以下,三成以下",
];
function row(a, w) {
  const id = a.id,
    v = stats(s, a),
    k = a.loadout.external,
    i = trial(id),
    q = a.attributes;
  const skill = (key) => (key ? art[key].name + " " + a.arts[key].level : "無");
  const available = (repertoire[k] ?? art[k]?.moveIds ?? [])
    .map((m) => moves51[m])
    .filter(
      (m) =>
        m.requiredLevel <= a.arts[k].level &&
        m.weaponTypes.includes(weapon(s, a)),
    );
  out.push(
    [
      id,
      a.name,
      loc[w?.place ?? a.locationId]?.name,
      role(s, id),
      v.hp,
      v.mp,
      q.strength,
      q.insight,
      q.agility,
      q.constitution,
      v.atk,
      v.defense,
      v.accuracy,
      v.evasion,
      v.guard,
      ...["external", "internal", "lightness", "guard"].map((t) =>
        skill(a.loadout[t]),
      ),
      weapon(s, a),
      bag(s, a)
        .items.filter((x) => Object.values(a.equipped).includes(x.instanceId))
        .map((x) => item[x.templateId].name)
        .join("、") || "無",
      available.map((m) => (core(m) ? "＊" : "") + m.name).join("、"),
      a.combatPolicy,
      schools[family(k ?? "")],
      +!!w?.elite,
      ...(shifts[i] ?? ["", ""]),
    ].join(","),
  );
}
for (const a of Object.values(s.actors)) row(a);
for (const w of foes51) {
  summon(s, w);
  row(s.actors[w.id], w);
}
writeFileSync("docs/p51/RC4_NPC.csv", out.join("\n") + "\n");
