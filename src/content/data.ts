import schema from "../../contracts/p1.schema.json" with { type: "json" };
import content from "../../fixtures/content.v1.json" with { type: "json" };
import rules from "../../contracts/rules.v1.json" with { type: "json" };
import save from "../../fixtures/save.v1.json" with { type: "json" };
import type { Content, Rules, GameSave } from "./types.ts";
export const C = content as Content,
  R = rules as Rules;
export function fresh() {
  return structuredClone(save) as GameSave;
}
export function check(condition: unknown, reason: string): asserts condition {
  if (!condition) throw Error(reason);
}
type Shape = {
  type?: string;
  $ref?: string;
  enum?: unknown[];
  const?: unknown;
  oneOf?: Shape[];
  anyOf?: Shape[];
  items?: Shape;
  minItems?: number;
  maxItems?: number;
  minimum?: number;
  maximum?: number;
  pattern?: string;
  minLength?: number;
  maxLength?: number;
  properties?: Record<string, Shape>;
  additionalProperties?: Shape | false;
  required?: string[];
  propertyNames?: Shape;
  maxProperties?: number;
};
const defs: Record<string, Shape> = schema.$defs as unknown as Record<
  string,
  Shape
>;
export function valid(v: unknown, t: Shape | string): boolean {
  if (typeof t === "string") return valid(v, defs[t]);
  if (t.$ref) return valid(v, t.$ref.split("/").pop()!);
  if (t.enum) return t.enum.includes(v);
  if ("const" in t) return t.const === v;
  if (t.oneOf) return t.oneOf.filter((x) => valid(v, x)).length === 1;
  if (t.anyOf) return t.anyOf.some((x) => valid(v, x));
  switch (t.type) {
    case "integer":
      return (
        typeof v === "number" &&
        Number.isSafeInteger(v) &&
        v >= t.minimum! &&
        v <= t.maximum!
      );
    case "boolean":
      return typeof v === "boolean";
    case "null":
      return v === null;
    case "string":
      return (
        typeof v === "string" &&
        v.length >= t.minLength! &&
        [...v].length <= t.maxLength! &&
        !/[\uD800-\uDFFF]/u.test(v) &&
        (!t.pattern || new RegExp(t.pattern).test(v))
      );
    case "array":
      return (
        Array.isArray(v) &&
        v.length >= t.minItems! &&
        v.length <= t.maxItems! &&
        v.every((a) => valid(a, t.items!))
      );
    case "object":
      return (
        !!v &&
        typeof v === "object" &&
        !Array.isArray(v) &&
        Object.keys(v).length <= (t.maxProperties ?? Infinity) &&
        (t.required ?? []).every((k) => Object.hasOwn(v, k)) &&
        Object.entries(v).every(([k, x]) => {
          if (Object.hasOwn(t.properties ?? {}, k))
            return valid(x, t.properties![k]);
          return (
            !!t.additionalProperties &&
            !(k in Object.prototype) &&
            valid(k, t.propertyNames!) &&
            valid(x, t.additionalProperties)
          );
        })
      );
    default:
      throw Error("未知結構");
  }
}
export function index<T extends { id: string }>(list: T[]): Record<string, T> {
  const map: Record<string, T> = Object.create(null);
  for (const v of list) {
    check(!map[v.id], "重複代號 " + v.id);
    map[v.id] = v;
  }
  return map;
}
export const art = index(C.arts),
  move = index(C.moves),
  loc = index(C.locations),
  npc = index(C.npcs),
  item = index(C.items),
  quest = index(C.quests);
export function allowsCombat(locationId: string, mode: "spar" | "fight") {
  const allowed = loc[locationId].allowedCombatMode;
  return allowed === "both" || allowed === mode;
}
export function validateContent(c: Content) {
  check(
    valid(c, "Content") &&
      valid(R, "Rules") &&
      c.schemaVersion === 1 &&
      c.contentVersion === 1 &&
      R.rulesVersion === 1,
    "資料版本或結構錯誤",
  );
  for (const list of Object.values(c))
    if (Array.isArray(list)) index<{ id: string }>(list);
  const arts = index(c.arts),
    moves = index(c.moves),
    locations = index(c.locations),
    actors = index(c.npcs),
    items = index(c.items),
    edges = index(c.edges),
    schools = index(c.factions);
  for (const a of c.arts)
    check(
      !Object.keys(a.passiveModifiers).length &&
        !a.requirements.length &&
        a.trainingCurveId === "curve.quadratic.v1" &&
        (!a.schoolId || schools[a.schoolId]) &&
        a.moveIds.every((id) => moves[id]?.artId === a.id) &&
        (a.category !== "external" ||
          a.moveIds.some(
            (id) => moves[id].mpCost === 0 && moves[id].requiredLevel === 1,
          )),
      a.id,
    );
  for (const m of c.moves)
    check(
      arts[m.artId]?.moveIds.includes(m.id) &&
        m.behaviorId === "behavior.melee" &&
        ["dust", "stone", "wind", "cloud", "willow"].some(
          (v) => m.vfxId === "vfx." + v,
        ) &&
        Object.values(m.logTemplateIds).every((id) => c.logTemplates[id]) &&
        m.impactOffsetsTicks.length === m.powerBpByHit.length &&
        m.impactOffsetsTicks.every((v, i, a) =>
          i ? v > a[i - 1] : v === m.windupTicks,
        ) &&
        m.effects.every(
          (e) =>
            e.kind === "guardBreak" &&
            e.on === "hit" &&
            e.stackPolicy === "refresh",
        ),
      m.id,
    );
  for (const l of c.locations)
    check(
      ["scene.qingxi", "scene.school", "scene.bamboo"].includes(
        l.sceneRecipeId,
      ) &&
        l.npcIds.every((id) => actors[id]) &&
        l.connectionIds.every(
          (id) => edges[id] && [edges[id].a, edges[id].b].includes(l.id),
        ),
      l.id,
    );
  for (const e of c.edges)
    check(
      e.pathRecipeId === "path.road" &&
        [e.a, e.b].every((id) => locations[id]?.connectionIds.includes(e.id)),
      e.id,
    );
  for (const n of c.npcs)
    check(
      ["master", "merchant", "villager", "bandit"].some(
        (r) =>
          n.dialogueId === "dialogue." + r &&
          n.appearanceRecipeId === "appearance." + r,
      ) &&
        n.scheduleId === "schedule." + n.role &&
        (!n.factionId || schools[n.factionId]) &&
        Object.values(n.artLoadout).every((id) => !id || arts[id]),
      n.id,
    );
  for (const f of c.factions)
    check(
      locations[f.homeLocationId] && f.schoolArtIds.every((id) => arts[id]),
      f.id,
    );
  for (const q of c.quests)
    check(
      actors[q.giverId] &&
        q.objectives.every((o) => actors[o.targetId]) &&
        q.rewards.every((r) => !r.itemId || items[r.itemId]),
      q.id,
    );
  for (const s of c.shops)
    check(
      locations[s.locationId] &&
        s.stock.every((x) => items[x.templateId] && x.qty <= x.cap),
      s.id,
    );
  for (const l of c.lootTables)
    check(
      l.entries.every((e) => items[e.itemId]),
      l.id,
    );
  for (const e of c.jianghuEvents)
    check(
      locations[e.locationId] &&
        c.logTemplates[e.newsTemplateId] &&
        (e.kind === "notice"
          ? index(c.quests)[e.targetId]
          : e.kind === "arrival"
            ? index(c.shops)[e.targetId]
            : locations[e.targetId]),
      e.id,
    );
}
validateContent(C);
export const moves51: typeof move = Object.create(move);
