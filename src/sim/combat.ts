import { trial, plan, shifts } from "./rivals.ts";
import { record } from "./tonic.ts";
import { dutyBattle } from "./errand.ts";
import { house, school, contest } from "./school.ts";
import { achieve } from "./duties.ts";
import { tempo, experience, reserve } from "./tempo.ts";
import { prepare, kit, upkeep, allowed } from "./tonic.ts";
import { repertoire, family } from "../content/scrolls.ts";
import {
  stance,
  posture,
  core,
  policy as tactics,
  change,
  momentum,
} from "./momentum.ts";
import { result as honorResult } from "./honor.ts";
import { extraMoves } from "../content/jiang.ts";
import { finishVisit } from "./stories.ts";
import { siteAt } from "../content/gates.ts";
import { snapshot, settleBattle } from "./study.ts";
import { foes, clans, assessment } from "../content/north.ts";
import { letter } from "./chronicle.ts";
import type {
  GameSave,
  ActorState,
  FightEvent,
  Action,
  Move,
} from "../content/types.ts";
import {
  R,
  C,
  art,
  moves51 as move,
  allowsCombat,
  npc,
  check,
  item,
} from "../content/data.ts";
import {
  bag,
  stats,
  seed,
  normal,
  need,
  progress,
  level,
  next,
  hit,
  draws,
  clamp,
} from "../core/math.ts";
import {
  distance2,
  route,
  stride,
  nearest,
  anchor,
  present,
  go,
  walk,
  point,
} from "../world/world.ts";
import { give } from "./inventory.ts";
const r = R.combat;
type End = Extract<FightEvent, { type: "CombatEnded" }>["outcome"];
type Impact = Extract<FightEvent, { type: "HitResolved" }>;
export function actor(s: GameSave, id: string) {
  return id === s.player.id ? s.player : s.actors[id];
}
export function weapon(s: GameSave, a: ActorState) {
  const inst = bag(s, a).items.find((x) => x.instanceId === a.equipped.weapon);
  return inst ? item[inst.templateId].weaponType! : "unarmed";
}
export function startBattle(
  s: GameSave,
  id: string,
  mode: "fight" | "spar",
  confirmHostile: boolean,
) {
  const p = s.player,
    e = s.actors[id],
    t = s.activeTick;
  check(
    !s.offlineActivity &&
      !s.activeCombat &&
      p.alive &&
      present(s, id) &&
      p.locationId === e.locationId,
    "無法交手",
  );
  const arranged = s.book?.river?.duel?.id === id;
  check((s.book?.river?.injury ?? 0) <= t, "重傷調息中");
  if (!arranged && id.startsWith("p5.")) {
    const t = siteAt(p.locationId);
    check(
      s.book?.stories &&
        s.book.study &&
        t?.stage &&
        t.npcIds[1] === id &&
        mode === "spar" &&
        distance2(p, e) <= R.world.interactionRangeMm ** 2,
      "請走近試煉者或弟子",
    );
  }
  check(arranged || allowsCombat(p.locationId, mode), "此地禁武或只許切磋");
  check(
    mode === "spar"
      ? p.hp > 1 && e.hp > 1
      : !npc[id].criticalQuest && (npc[id].hostile || confirmHostile),
    "對手受保護或傷勢未復",
  );
  check(
    distance2(p, e) <= r.startRangeMm ** 2 && route(s, p, e),
    "距離太遠或無路可達",
  );
  for (const a of [p, e])
    check(
      level(a, "external") &&
        art[a.loadout.external!].weaponTypes.includes(weapon(s, a)),
      "外功與裝備不符",
    );
  delete s.movement[p.id];
  delete s.movement[id];
  s.activeCombat = {
    battleId: "battle." + s.nextGlobalEventSeq++,
    mode,
    actorIds: [p.id, id],
    stateByActor: { [p.id]: "approach", [id]: "approach" },
    startedTick: t,
    actionQueue: [],
    actionSeq: 0,
    combatPrngState: (s.rngStreams.combat = next(s.rngStreams.combat)),
    cooldowns: { [p.id]: {}, [id]: {} },
    approachDeadlineByActor: {
      [p.id]: t + r.approachTimeoutTicks,
      [id]: t + r.approachTimeoutTicks,
    },
    retreatDeadlineByActor: {},
    rewardStatus: mode === "fight" ? "pending" : "none",
    practiceGainByActor: { [p.id]: 0, [id]: 0 },
  };
  if (s.book?.river?.change)
    s.book.river.change.flow = { [p.id]: posture(), [id]: posture() };
  prepare(s);
  snapshot(s);
}
export function retreat(s: GameSave) {
  const b = s.activeCombat,
    p = s.player;
  check(b && b.stateByActor[p.id] !== "retreat", "無法撤退");
  b.stateByActor[p.id] = "retreat";
  b.retreatDeadlineByActor[p.id] =
    (kit(s) ? b.startedTick + kit(s)!.ticks : s.activeTick) +
    r.retreatTimeoutTicks;
  for (const a of b.actionQueue) if (a.actorId === p.id) a.cancelled = true;
}
export function choose(s: GameSave, a: ActorState, e: ActorState) {
  const b = s.activeCombat!,
    d = stats(s, a),
    def = stats(s, e).defense,
    policy = a.combatPolicy;
  const score = (m: Move) => {
    if (
      !kit(s)?.rules &&
      s.book &&
      m.id.endsWith(".return") &&
      b.actionSeq % 3 !== 0
    )
      return 1e8;
    const damage = m.powerBpByHit.reduce(
      (sum, power) => sum + normal(d.atk, power, def),
      0,
    );
    const duration = Math.max(
      m.impactOffsetsTicks.at(-1)! + m.recoveryTicks,
      m.cooldownTicks,
      1,
    );
    return (
      Math.floor((1000 * damage) / duration) * 100 -
      { steady: 20, offense: 5, defense: 50 }[policy] * m.mpCost
    );
  };
  const weights = a === s.player ? s.book?.river?.weights : undefined;
  const options = (
    s.book?.river?.change
      ? repertoire[a.loadout.external!]
      : art[a.loadout.external!].moveIds
  )
    .map((id) => move[id])
    .filter(
      (m) =>
        m.requiredLevel <= level(a, "external") &&
        m.weaponTypes.includes(weapon(s, a)) &&
        distance2(a, e) <= m.rangeMm ** 2 &&
        (b.cooldowns[a.id][m.id] ?? 0) <= s.activeTick &&
        (!m.mpCost || (a.mp - m.mpCost) * 10000 >= d.mp * r.reserveBp[policy]),
    );
  if (kit(s)?.rules) {
    const v = stance(s, a)!,
      ready = v.n >= 3;
    const legal = options.filter((m) => weights?.[m.id] !== 0);
    const special = legal.filter(core);
    const exposure = e.statuses.length > 0 || v.echo > s.activeTick;
    const chance =
      (a !== s.player && kit(s)!.phase === 2 ? 36 : exposure ? 11 : 6) *
      Math.max(1, ...special.map((m) => weights?.[m.id] ?? 1));
    const spend =
      ready &&
      special.length &&
      seed(s.worldSeed, b.battleId, s.activeTick, b.actionSeq, "勢") % 100 <
        chance;
    const candidates = spend
      ? special
      : legal.filter((m) => !ready || !core(m));
    let best = -1,
      pick: Move | undefined;
    for (const m of candidates) {
      const merit =
        (m.powerBpByHit.reduce((u, v) => u + v, 0) + m.hitBonusBp * 2) /
        (12 + m.impactOffsetsTicks.at(-1)! + m.recoveryTicks);
      const rank =
        merit *
        plan(s, a, e, m) *
        tactics(s, a, m) *
        (weights?.[m.id] ?? 1) *
        (exposure && m.impactOffsetsTicks.length > 1 ? 1.4 : 1);
      if (rank > best) {
        best = rank;
        pick = m;
      }
    }
    return (
      pick ?? legal[0] ?? options.find((m) => !m.mpCost && !m.cooldownTicks)
    );
  }
  options.sort(
    (x, y) =>
      tactics(s, a, y) * score(y) * (weights?.[y.id] ?? 1) -
        tactics(s, a, x) * score(x) * (weights?.[x.id] ?? 1) ||
      (x.id < y.id ? -1 : 1),
  );
  return (
    options.find((m) => weights?.[m.id] !== 0) ??
    options.find((m) => !m.mpCost && !m.cooldownTicks)
  );
}
export function fight(s: GameSave) {
  const med = kit(s),
    world = s.activeTick;
  if (!med) return exchange(s, world);
  const out: FightEvent[] = [];
  try {
    for (let i = 0; i < med.speed && s.activeCombat; i++) {
      s.activeTick = s.activeCombat.startedTick + med.ticks + 1;
      out.push(...exchange(s, world));
    }
  } finally {
    s.activeTick = world;
  }
  return out;
}
function exchange(s: GameSave, world: number): FightEvent[] {
  const b = s.activeCombat!,
    t = s.activeTick,
    p = s.player,
    e = s.actors[b.actorIds[1]];
  const events: FightEvent[] = [];
  const med = kit(s);
  if (med) {
    med.ticks++;
    if (med.ticks === 1) med.total = Math.round(tempo(s) * 10000);
    if (med.rules && med.kind === "試煉" && med.phase < 2) {
      const i = trial(e.id);
      if (i >= 0 && e.hp * 10 < stats(s, e).hp * (med.phase ? 3 : 6))
        record(s, e.name + " · " + shifts[i][med.phase++]);
    }
    if (med.foe) reserve(s);
    upkeep(s);
  }
  function header() {
    const eventSeq = s.nextGlobalEventSeq++;
    return {
      eventSeq,
      eventId: "event." + eventSeq,
      tick: t,
      battleId: b.battleId,
    };
  }
  function impact(q: Action, i: number, cancel = false) {
    if (q.hitBitmap & (1 << i)) return;
    q.hitBitmap |= 1 << i;
    const { actorId, targetId, moveId, actionId } = q,
      m = move[moveId],
      a = actor(s, actorId),
      target = actor(s, targetId),
      hpBefore = target.hp;
    let result: Impact["result"] = cancel ? "cancel" : "miss";
    let detail = "";
    if (!cancel && distance2(a, target) <= m.rangeMm ** 2) {
      const d = stats(s, a),
        f = stats(s, target),
        roll = draws(b.combatPrngState);
      b.combatPrngState = roll.next;
      const threshold = [
        clamp(
          r.hitBaseBp +
            Math.floor(((d.accuracy - f.evasion) * 10000) / 300) +
            m.hitBonusBp -
            (med?.fx[2] && a === p ? 1200 : 0) +
            (med?.fx[1] && target === p ? 900 : 0) +
            ((stance(s, a)?.flow ?? 0) > t ? 900 : 0) -
            ((stance(s, target)?.ward ?? 0) > t ? 1200 : 0) -
            (stance(s, target)
              ? target.loadout.lightness === "art.j23"
                ? med?.rules
                  ? 180
                  : 450
                : target.loadout.lightness === "art.j33" &&
                    target.hp * 2 <= f.hp
                  ? 750
                  : 0
              : 0),
          r.hitMinBp,
          r.hitMaxBp,
        ),
        clamp(
          r.parryBaseBp +
            20 * (level(target, "guard") - level(a, "external")) +
            f.guard,
          0,
          r.parryCapBp,
        ),
        clamp(r.blockBaseBp + f.block, 0, r.blockCapBp),
        clamp(r.critBaseBp + m.critBonusBp, 0, r.critCapBp),
      ];
      const style = (v: ActorState) =>
        clans.findIndex(
          (c) =>
            "art." + c.id === v.loadout.external ||
            c.id === npc[v.id]?.factionId,
        );
      const ours = style(a),
        theirs = style(target);
      const factor =
        !med?.rules && s.book && ours >= 0 && theirs >= 0 && ours !== theirs
          ? ours === (theirs + 1) % 3
            ? 112
            : 92
          : 100;
      const ripple =
        med?.rules &&
        a.loadout.guard === "art.j04" &&
        (stance(s, a)?.n ?? 0) >= 2
          ? 750
          : 0;
      const h = {
        ...hit({
          atk: d.atk,
          defense:
            f.defense +
            (stance(s, target) && target.loadout.external === "art.j00"
              ? 3
              : 0),
          power: Math.floor(
            ((m.powerBpByHit[i] +
              momentum(s, a, m) +
              ripple +
              (med?.rules &&
              a.loadout.internal === "art.j12" &&
              m.impactOffsetsTicks.length > 1
                ? 500
                : 0) +
              (extraMoves[m.id]?.includes("反擊") && a.hp * 2 <= d.hp
                ? 3500
                : 0)) *
              factor) /
              100,
          ),
          threshold,
          draws: roll.draws,
          hp: med ? 1e7 : hpBefore,
          spar: b.mode === "spar",
        }),
      };
      result = h.result;
      if (med) {
        h.hpAfter = hpBefore;
      }
      if (med && h.appliedDamage) {
        // Crossed guards absorb less as reserves run low. Gap, timing and footwork matter.
        const rate =
            med.total /
            10000 /
            (1 + Math.min(0.65, (med.total / 10000 - 1) * 0.14)),
          fatigue = 1 + Math.max(0, med.ticks - 1200) / 1700;
        h.appliedDamage = Math.min(
          hpBefore - (b.mode === "spar" ? 1 : 0),
          Math.max(1, Math.round((h.appliedDamage * fatigue) / rate)),
        );
        h.hpAfter = hpBefore - h.appliedDamage;
      }
      target.hp = h.hpAfter;
      if (med) {
        const r = med.practice;
        if (a === p && h.appliedDamage) {
          r[0]++;
          if (i === 0) r[1] += q.paidMp;
          if (i || m.effects.length) r[5]++;
        }
        if (target === p) {
          r[4] += h.appliedDamage;
          if (result === "dodge") r[2] += 40;
          if (result === "parry" || result === "block") r[3]++;
        }
      }
      detail = change(s, a, target, m, result, h.appliedDamage);
      if (
        med &&
        target === p &&
        h.appliedDamage &&
        e.id.startsWith("wild.") &&
        q.actionSeq % 7 === 0
      ) {
        const ix = Number(e.id.slice(6)) % 3;
        med.fx[ix] = 160;
        detail += " · " + ["中毒", "遲滯", "恍惚"][ix];
      }
      if (h.appliedDamage && extraMoves[m.id]?.includes("回氣"))
        a.mp = Math.min(d.mp, a.mp + 6);
      const match = s.book?.study?.match;
      if (match) {
        if (a.id === p.id && h.appliedDamage) match.damage = true;
        if (target.id === p.id) {
          if (h.result === "dodge") match.dodge = true;
          if (h.result === "parry" || h.result === "block")
            match.guarded = true;
        }
      }
      if (h.appliedDamage)
        b.practiceGainByActor[a.id] = Math.min(
          20,
          b.practiceGainByActor[a.id] + 2,
        );
    }
    events.push({
      ...header(),
      ...(detail ? { detail } : {}),
      type: "HitResolved",
      actorId,
      targetId,
      moveId,
      actionId,
      hitIndex: i,
      result,
      hpBefore,
      hpAfter: target.hp,
      appliedDamage: hpBefore - target.hp,
      presentationId: m.vfxId,
    });
    for (const eff of m.effects)
      if (result === eff.on && eff.kind === "guardBreak") {
        const statusId = "status.break";
        events.push({
          ...header(),
          type: "StatusChanged",
          actorId: targetId,
          statusId,
          change: target.statuses.length ? "refreshed" : "added",
        });
        target.statuses = [
          {
            id: statusId,
            kind: eff.kind,
            expiresTick: t + eff.durationTicks,
            sourceActionId: actionId,
            value: eff.value,
          },
        ];
      }
  }
  function clear(a: ActorState, all = false) {
    a.statuses = a.statuses.filter((st) => {
      if (!all && st.expiresTick > t) return true;
      events.push({
        ...header(),
        type: "StatusChanged",
        actorId: a.id,
        statusId: st.id,
        change: "removed",
      });
      return false;
    });
  }
  function end(outcome: End) {
    for (const q of b.actionQueue)
      q.hitTicks.forEach((_, i) => impact(q, i, true));
    for (const a of [p, e]) {
      clear(a, true);
      delete s.movement[a.id];
    }
    const winnerId =
      outcome === "victory" || outcome === "sparWin"
        ? p.id
        : outcome === "defeat" || outcome === "sparLoss"
          ? e.id
          : null;
    events.push({ ...header(), type: "CombatEnded", outcome, winnerId });
    s.activeTick = world;
    if (med) {
      experience(s, outcome);
      dutyBattle(s, e.id, outcome);
    }
    if (outcome === "defeat") {
      p.locationId = nearest(p, true).id;
      Object.assign(p, anchor(p.locationId));
      p.hp = Math.max(1, Math.floor((stats(s).hp * r.recoveryHpBp) / 10000));
      s.regenCarries.hp = 0;
    }
    if (med && ["大比", "爭掌"].includes(med.kind)) {
      const j = s.book!.river!,
        i = house(s),
        f = j.halls[i];
      j.duel = null;
      delete s.book!.study!.match;
      const won = outcome === "sparWin";
      if (med.kind === "大比") {
        f.hosted = Math.floor(world / R.world.dayTicks);
        contest(s, i, won);
        if (won) {
          f.champ = p.id;
          f.path!.ballots[0] =
            "決賽勝出 · " + p.name + "　" + f.path!.ballots[0];
        }
        if (won || outcome === "sparLoss") achieve(s, 6);
      } else if (won) {
        med.kind = "得印";
        school(s, "lead", "duel", "");
        med.kind = "爭掌";
      }
      j.notice = med.kind + (won ? "勝出" : "失利");
    } else if (s.book?.river?.duel) honorResult(s, outcome);
    else if (finishVisit(s, outcome)) delete s.book!.study!.match;
    else if (s.book?.study) settleBattle(s, outcome);
    else if (
      s.book &&
      outcome === "sparWin" &&
      s.book.sparDay !== Math.floor(t / R.world.dayTicks)
    ) {
      s.book.sparDay = Math.floor(t / R.world.dayTicks);
      const exam = s.book.exam === b.battleId;
      const gains: string[] = [];
      for (const id of [p.loadout.external!, ...(exam ? ["art.breath"] : [])]) {
        const skill = p.arts[id];
        if (!skill || skill.level === 100) continue;
        const pct =
          id === p.loadout.external
            ? assessment.externalPercent
            : assessment.innerPercent;
        const gain = exam
          ? Math.floor((need(skill.level) * pct) / 100)
          : Math.min(12, b.practiceGainByActor[p.id]);
        const [level, xp, earned] = progress(
          skill.level,
          skill.xp,
          gain,
          art[id].levelGate,
        );
        skill.level = level;
        skill.xp = xp;
        gains.push(art[id].name + " +" + earned);
      }
      letter(
        s,
        (exam ? "師門考校通過" : "今日初勝切磋") +
          "，" +
          (gains.join("，") || "武學已圓滿") +
          "。",
      );
    }
    if (s.book?.exam) delete s.book.exam;
    if (outcome === "victory") {
      e.alive = false;
      const rewardId = "reward." + b.battleId;
      if (!s.rewardLedger.includes(rewardId)) {
        const skill = p.arts[p.loadout.external!];
        if (!s.book?.study)
          [skill.level, skill.xp] = progress(
            skill.level,
            skill.xp,
            b.practiceGainByActor[p.id],
            art[p.loadout.external!].levelGate,
          );
        const ix = foes.indexOf(e.id);
        if (s.book && ix >= 0) {
          s.book.victories.push(e.id);
          letter(
            s,
            "你勝過" + e.name + "，試煉 " + s.book.victories.length + " / 3。",
          );
          p.relationships[e.id] = -40;
        }
        const drop =
            ix < 0
              ? C.lootTables[0].entries[0]
              : { itemId: ["item.coat", "item.jade", "item.sash"][ix] },
          received = give(s, drop.itemId, 1);
        if (!received)
          s.worldDeltas.push({
            id: "drop." + b.battleId,
            kind: "opened",
            targetId: drop.itemId,
            revision: 1,
            value: 1,
            eventId: rewardId,
          });
        s.rewardLedger.push(rewardId);
        events.push({
          ...header(),
          type: "RewardGranted",
          actorId: p.id,
          rewardId,
          silver: 0,
          itemIds: received ? [drop.itemId] : [],
        });
      }
    }
    if (med)
      med.post =
        !!med.after &&
        med.auto &&
        allowed(s) &&
        outcome !== "retreat" &&
        outcome !== "sparLoss" &&
        outcome !== "defeat";
    s.activeCombat = null;
    return events;
  }
  for (const a of [p, e]) clear(a);
  if (t - b.startedTick >= r.battleTimeoutTicks) return end("timeout");
  if (
    med?.rules &&
    med.kind === "死鬥" &&
    e.combatPolicy === "defense" &&
    e.hp * 8 < stats(s, e).hp &&
    e.mp < 12
  ) {
    med.phase = 3;
    record(s, e.name + "見勢不妙，抽身離去。");
    return end("retreat");
  }
  const fleeing = b.stateByActor[p.id] === "retreat";
  for (const q of b.actionQueue)
    if (q.cancelled) q.hitTicks.forEach((_, i) => impact(q, i, true));
  b.actionQueue = b.actionQueue.filter((q) => !q.cancelled);
  if (fleeing) {
    const dx = p.xMm - e.xMm,
      dz = p.zMm - e.zMm;
    stride(
      s,
      p,
      point(p.xMm + (dx || (!dz ? 1000 : 0)) * 100, p.zMm + dz * 100),
      Math.floor(stats(s).speed / R.tickHz),
    );
    if (distance2(p, e) >= r.retreatRangeMm ** 2) return end("retreat");
    if (t >= b.retreatDeadlineByActor[p.id]) {
      // An invited spar can be conceded even against the edge of the scene.
      if (
        s.book?.river?.duel?.mode === "spar" ||
        s.book?.river?.duel?.mode === "death"
      )
        return end("retreat");
      b.stateByActor[p.id] = "ready";
      delete b.retreatDeadlineByActor[p.id];
      for (const id of b.actorIds)
        b.approachDeadlineByActor[id] = t + r.approachTimeoutTicks;
    }
  }
  const order = med?.rules && b.combatPrngState & 1 ? [e, p] : [p, e];
  for (const a of order) {
    const id = a.id,
      target = a === p ? e : p;
    if ((fleeing && a === p) || b.actionQueue.some((q) => q.actorId === id))
      continue;
    const v = stance(s, a);
    if (v && v.freeze > t) continue;
    if (med && (b.cooldowns[id]["beat"] ?? 0) > t) continue;
    if (
      v?.n &&
      family(a.loadout.external!) === 1 &&
      t - v.last > (med?.rules ? 85 : 55)
    ) {
      v.last = t;
      v.n--;
    }
    const m = choose(s, a, target);
    if (!m) {
      if (fleeing) continue;
      if (t >= b.approachDeadlineByActor[id]) return end("unreachable");
      b.stateByActor[id] = "approach";
      if (!s.movement[id] || t % 10 === 0) go(s, a, target);
      if (med && a === p && s.movement[id])
        med.practice[2] = Math.min(120, med.practice[2] + 1);
      walk(s, a);
      continue;
    }
    delete s.movement[id];
    const refund =
      v &&
      m.mpCost &&
      ((a.loadout.internal === "art.j12" && m.impactOffsetsTicks.length > 1) ||
        a.loadout.internal === "art.j32")
        ? Math.min(2, m.mpCost)
        : 0;
    a.mp -= m.mpCost - refund;
    if (v) v.used += m.mpCost - refund;
    b.cooldowns[id][m.id] = t + m.cooldownTicks;
    if (med)
      b.cooldowns[id].beat =
        t +
        m.impactOffsetsTicks.at(-1)! +
        m.recoveryTicks +
        Math.round(Math.min(0.65, (med.total / 10000 - 1) * 0.14) * 16);
    b.stateByActor[id] = "windup";
    const actionSeq = ++b.actionSeq,
      actionId = b.battleId + "." + actionSeq,
      hitTicks = m.impactOffsetsTicks.map((n) => t + n),
      recoveryEndTick = hitTicks.at(-1)! + m.recoveryTicks;
    const ids = {
      actorId: id,
      targetId: target.id,
      moveId: m.id,
      actionId,
      hitTicks,
      recoveryEndTick,
    };
    b.actionQueue.push({
      ...ids,
      actionSeq,
      battleId: b.battleId,
      startTick: t,
      paidMp: m.mpCost,
      cancelled: false,
      hitBitmap: 0,
    });
    events.push({
      ...header(),
      ...ids,
      type: "CastStarted",
      presentationId: m.vfxId,
      mpCost: m.mpCost - refund,
    });
  }
  for (const q of b.actionQueue.sort((a, b) => a.actionSeq - b.actionSeq)) {
    for (const [i, due] of q.hitTicks.entries())
      if (t === due) {
        impact(q, i);
        const floor = b.mode === "spar" ? 1 : 0;
        if (e.hp <= floor) return end(floor ? "sparWin" : "victory");
        if (p.hp <= floor) return end(floor ? "sparLoss" : "defeat");
      }
    if (t >= q.hitTicks.at(-1)!) b.stateByActor[q.actorId] = "recovery";
    if (t >= q.recoveryEndTick) {
      b.stateByActor[q.actorId] = "ready";
      b.approachDeadlineByActor[q.actorId] = t + r.approachTimeoutTicks;
    }
  }
  b.actionQueue = b.actionQueue.filter((q) => q.recoveryEndTick > t);
  return events;
}
