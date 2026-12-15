import { siteAt, trialHealth } from "../content/gates.ts";
import { assessment } from "../content/north.ts";
import { R, item, check, fresh, art } from "../content/data.ts";
import type { GameSave, ActorState } from "../content/types.ts";
export const clamp = (v: number, min: number, max: number) =>
  Math.max(min, Math.min(v, max));
export function seed(...parts: (number | string)[]) {
  let h = 2166136261;
  for (const b of new TextEncoder().encode(JSON.stringify(parts)))
    h = Math.imul(h ^ b, 16777619);
  return h >>> 0 || 0x6d2b79f5;
}
export function next(x: number) {
  x ||= 0x6d2b79f5;
  x ^= x << 13;
  x ^= x >>> 17;
  x ^= x << 5;
  return x >>> 0;
}
export function sample(
  state: number,
  lo: number,
  hi: number,
): [number, number] {
  const n = hi - lo + 1,
    limit = Math.floor(0xffffffff / n) * n;
  for (let i = 0; i < 128; i++) {
    state = next(state);
    if (state - 1 < limit) return [state, lo + ((state - 1) % n)];
  }
  throw Error("亂數範圍錯誤");
}
const r = R.combat;
export function draws(initial: number) {
  let state = initial;
  const draws = Array.from({ length: 5 }, (_, i) => {
    const [s, d] =
      i < 4
        ? sample(state, 0, 9999)
        : sample(state, r.varianceMinBp, r.varianceMaxBp);
    state = s;
    return d;
  });
  return { initial, next: state, draws };
}
export const level = (a: ActorState, k: keyof ActorState["loadout"]) =>
  a.arts[a.loadout[k] ?? ""]?.level ?? 0;
export const bag = (s: GameSave, a = s.player) => s.inventories[a.inventoryId];
export function stats(s: GameSave, a = s.player) {
  const mods = [a.baseModifiers];
  if (a.id === s.player.id && (s.book?.river?.focus ?? 0) > s.activeTick)
    mods.push({ accuracy: 6 });
  for (const id of Object.values(a.loadout))
    if (id && a.arts[id]) mods.push(art[id].passiveModifiers);
  // Arena defenders have time to set their guard. Only the NPC in a formal final.
  if (
    s.activeCombat?.actorIds[1] === a.id &&
    !s.book?.river?.road?.rules && s.book?.river?.road?.kind === "大比"
  )
    mods.push({ def: 18, atk: 12, accuracy: 9 });
  const bonus = trialHealth[a.locationId];
  if (
    bonus &&
    s.book?.study?.edition === 2 &&
    a.id === siteAt(a.locationId)?.npcIds[1]
  )
    mods.push({ hp: bonus });
  if (
    !s.book?.river?.road?.rules && s.book?.exam &&
    s.book.exam === s.activeCombat?.battleId &&
    a.id === s.book.teacher
  ) {
    const rank = s.player.realm;
    const reed =
      a.id === "npc.reed" && !(s.book?.river?.road && a.equipped.weapon);
    mods.push({
      atk: assessment.attack[rank] + (reed ? assessment.reedAttack : 0),
      def: assessment.defense[rank] + (reed ? assessment.reedDefense : 0),
    });
  }
  for (const id of Object.values(a.equipped))
    if (id) {
      const gear = bag(s, a).items.find((x) => x.instanceId === id)!;
      mods.push(item[gear.templateId].statModifiers, gear.rolledModifiers);
    }
  const add = (k: keyof ActorState["baseModifiers"], v = 0, min = 0) =>
    clamp(
      mods.reduce((n, m) => n + (m[k] ?? 0), v),
      min,
      R.character.maxStat,
    );
  const q = a.attributes,
    i = level(a, "internal");
  return {
    hp: add("hp", 100 + 12 * q.constitution + 5 * a.realm, 1),
    mp: add("mp", 40 + 8 * q.resolve + 4 * i, 1),
    atk: add(
      "atk",
      10 + 2 * q.strength + Math.floor((level(a, "external") * 8) / 10),
    ),
    defense: add("def", 5 + q.constitution + Math.floor((i * 3) / 10)),
    accuracy: add("accuracy", 50 + 2 * q.agility),
    evasion: add("evasion", 25 + 2 * q.agility + level(a, "lightness")),
    speed: clamp(
      add("speedMmPerSec", 3500 + 25 * (q.agility - 10)),
      2500,
      6000,
    ),
    guard:
      add("guardBonusBp", 0, -10000) -
      (a.statuses.find((st) => st.kind === "guardBreak")?.value ?? 0),
    block: add("blockBp", 0, -10000),
  };
}
export function create(
  name: string,
  worldSeed: string,
  wall: number,
  attributes = fresh().player.attributes,
) {
  const s = fresh(),
    a = s.player;
  check(
    name.trim() &&
      name.length <= 16 &&
      worldSeed.trim() &&
      worldSeed.length <= 128,
    "請填寫姓名與種子",
  );
  const points = Object.keys(a.attributes).map(
    (k) => attributes[k as keyof typeof attributes],
  );
  check(
    points.every(
      (v) => Number.isInteger(v) && v >= 10 && v <= R.character.creationMax,
    ) && points.reduce((a, b) => a + b) === 60 + R.character.creationPoints,
    "請分配全部十二點",
  );
  a.attributes = { ...attributes };
  a.name = name.trim();
  s.worldSeed = worldSeed;
  s.saveId = "save." + seed(worldSeed, name);
  s.lastSettledWallMs = wall;
  for (const k of ["combat", "worldRuntime", "loot"] as const)
    s.rngStreams[k] = seed(worldSeed, k);
  const d = stats(s);
  a.hp = d.hp;
  a.mp = d.mp;
  return s;
}
export function normal(atk: number, power: number, def: number, v = 10000) {
  return Math.max(
    1,
    Number(
      (BigInt(atk) * BigInt(power) * BigInt(v) * BigInt(r.defenseBase)) /
        (100000000n * BigInt(r.defenseBase + Math.max(0, def))),
    ),
  );
}
export function hit({
  atk,
  defense,
  power,
  threshold,
  draws,
  hp,
  spar,
}: {
  atk: number;
  defense: number;
  power: number;
  threshold: number[];
  draws: number[];
  hp: number;
  spar: boolean;
}) {
  const [h, p, b, c, v] = draws;
  const result =
    h >= threshold[0]
      ? "dodge"
      : p < threshold[1]
        ? "parry"
        : b < threshold[2]
          ? "block"
          : c < threshold[3]
            ? "crit"
            : ("hit" as const);
  const n = normal(atk, power, defense, v);
  const damage =
    result === "dodge" || result === "parry"
      ? 0
      : Math.max(
          1,
          Math.floor(
            (n *
              (result === "block"
                ? r.blockMultiplierBp
                : result === "crit"
                  ? r.critMultiplierBp
                  : 10000)) /
              10000,
          ),
        );
  const hpAfter = Math.max(spar ? 1 : 0, hp - damage);
  return {
    result,
    normal: n,
    hpBefore: hp,
    hpAfter,
    appliedDamage: hp - hpAfter,
  } as const;
}
export const need = (l: number) => 100 + 15 * l + 5 * l * l;
export function progress(
  level: number,
  xp: number,
  gain: number,
  gate = 100,
  threshold = need,
) {
  let accepted = 0;
  while (gain > 0 && level < gate) {
    const n = Math.min(gain, threshold(level) - xp);
    accepted += n;
    xp += n;
    gain -= n;
    if (xp === threshold(level)) {
      level++;
      xp = 0;
    }
  }
  if (level < 100 && gain > 0) {
    const n = Math.min(gain, threshold(level) - 1 - xp);
    accepted += n;
    xp += n;
  }
  return [
    level,
    xp,
    accepted,
    level === 100
      ? "cap"
      : level === gate && xp === threshold(level) - 1
        ? "gate"
        : null,
  ] as const;
}
export function accrue(
  rate: number,
  ms: number,
  carry: number,
  capacity: number,
) {
  if (capacity <= 0) return [0, 0, 0];
  if (!rate) return [0, carry, 0];
  const used = Math.min(ms, Math.ceil((capacity * 1e6 - carry) / rate)),
    total = used * rate + carry;
  const gain = Math.floor(total / 1e6);
  return [gain, gain >= capacity ? 0 : total % 1e6, used];
}
