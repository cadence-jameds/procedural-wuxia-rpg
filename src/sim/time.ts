import { speed, training } from "./study.ts";
import { C, R, art, check, loc } from "../content/data.ts";
import type {
  GameSave,
  JianghuEvent,
  CatchUpSummary,
} from "../content/types.ts";
import {
  seed,
  sample,
  stats,
  level,
  need,
  progress,
  accrue,
} from "../core/math.ts";
const j = R.jianghu,
  t = R.training;
const defs = [...C.jianghuEvents].sort((a, b) => (a.id < b.id ? -1 : 1));
const participants = {
  arrival: "npc.merchant",
  notice: "npc.master",
  threat: "npc.bandit",
};
function slotStep(s: GameSave, slot: number) {
  const r = s.regionEvents,
    ids: string[] = [];
  function record(
    kind: JianghuEvent["kind"],
    locationId: string,
    actorIds: string[],
    changes: JianghuEvent["changes"],
    newsTemplateId: string,
  ) {
    const eventId = "jianghu." + slot + "." + ids.length;
    s.eventJournal.push({
      eventId,
      slot,
      ruleVersion: 1,
      kind,
      locationId,
      actorIds,
      occurredEventClockMs: slot * j.slotMs,
      changes,
      newsTemplateId,
      newsParams: {},
      status: kind.startsWith("expire") ? "history" : "active",
      read: false,
    });
    ids.push(eventId);
    return eventId;
  }
  const conflict = (location: string, id: string) =>
    s.activeCombat?.actorIds.some(
      (k) => id === k || (s.actors[k] ?? s.player).locationId === location,
    );
  for (const key of ["visitor", "notice"] as const) {
    const old = r[key];
    if (
      !old ||
      old.expiresSlot > slot ||
      conflict(
        old.locationId,
        key === "visitor" ? "npc.merchant" : "npc.master",
      )
    )
      continue;
    const entry = s.eventJournal.find((x) => x.eventId === old.eventId)!;
    entry.status = "history";
    r[key] = null;
    const kind = key === "visitor" ? "expireVisitor" : "expireNotice";
    record(
      kind,
      old.locationId,
      [],
      [{ kind: key, targetId: old.locationId, before: 1, after: 0 }],
      "log." + kind.toLowerCase(),
    );
  }
  const choices = defs.filter(
    (e) =>
      slot >= (s.eventCooldowns[e.id] ?? 0) &&
      !conflict(e.locationId, participants[e.kind]) &&
      (e.kind === "arrival"
        ? !r.visitor
        : e.kind === "notice"
          ? !r.notice
          : r.threatByLocation[e.locationId] < j.threatCap),
  );
  if (choices.length) {
    let roll = sample(
      seed(s.worldSeed, slot, s.rulesVersion, "world-event"),
      1,
      choices.reduce((n, e) => n + e.weight, 0),
    )[1];
    const e = choices.find((v) => (roll -= v.weight) <= 0)!,
      { kind, locationId, targetId } = e,
      actorId = participants[kind],
      expiresSlot = slot + e.lifetimeSlots;
    const emit = (changes: JianghuEvent["changes"]) =>
      record(kind, locationId, [actorId], changes, e.newsTemplateId);
    if (kind === "arrival") {
      const stock = s.shops[targetId].stock.find(
          (x) => x.templateId === "item.herb",
        )!,
        before = stock.qty;
      stock.qty = Math.min(stock.cap, before + j.arrivalStockGain);
      const eventId = emit([
        { kind: "visitor", targetId: actorId, before: 0, after: 1 },
        { kind: "stock", targetId: stock.templateId, before, after: stock.qty },
      ]);
      r.visitor = { eventId, expiresSlot, locationId, actorId };
    } else if (kind === "notice") {
      r.notice = {
        eventId: emit([{ kind, targetId, before: 0, after: 1 }]),
        expiresSlot,
        locationId,
        questId: targetId,
      };
    } else {
      const before = r.threatByLocation[locationId]++;
      emit([{ kind, targetId: locationId, before, after: before + 1 }]);
    }
    s.eventCooldowns[e.id] = slot + e.cooldownSlots;
  }
  s.nextEventSlot = slot + 1;
  return ids;
}
export function rate(s: GameSave, id: string | null) {
  if (id && s.book?.study) return Math.floor(speed(s, id) / 100);
  const p = s.player;
  return id
    ? Math.floor(
        (t.baseMilliXpPerSec *
          (10000 + t.insightStepBp * (p.attributes.insight - 10)) *
          loc[p.locationId].trainingPlaceBp *
          art[id].difficultyBp) /
          1e12,
      )
    : t.mpMilliPerResolve * p.attributes.resolve +
        t.mpMilliPerInnerLevel * level(p, "internal");
}
export function startActivity(s: GameSave, id: string | null) {
  const p = s.player;
  check(
    !s.activeCombat && !s.offlineActivity && p.alive && loc[p.locationId].safe,
    "須在安全處靜心",
  );
  check(
    id ? p.arts[id] && p.arts[id].level < 100 : p.mp < stats(s).mp,
    id ? "武學未習得或已圓滿" : "內力已滿",
  );
  delete s.movement[p.id];
  s.offlineActivity = {
    activityId: "activity." + s.activeTick,
    kind: id ? "training" : "meditation",
    startWallMs: s.lastSettledWallMs,
    rateMilliPerSec: rate(s, id),
    carry: 0,
    targetArtId: id,
    maxDurationMs: id ? t.capMs : t.meditationCapMs,
    elapsedEligibleMs: 0,
    rulesVersion: s.rulesVersion,
  };
}
// One settlement path for foreground ticks and offline intervals. No NPC or combat steps.
export function settle(s: GameSave, delta: number, summary?: CatchUpSummary) {
  const p = s.player,
    a = s.offlineActivity;
  if (!s.activeCombat && p.alive && p.hp > 0 && loc[p.locationId].safe) {
    const d = stats(s);
    const [hp, rem, time] = accrue(
      t.hpMilliPerConstitution * p.attributes.constitution,
      delta,
      s.regenCarries.hp,
      d.hp - p.hp,
    );
    p.hp += hp;
    s.regenCarries.hp = rem;
    if (summary) {
      summary.hpGain = hp;
      summary.appliedMsByActivity.hp = time;
    }
    if (a) {
      const ms = Math.min(delta, a.maxDurationMs - a.elapsedEligibleMs);
      const id = a.targetArtId,
        skill = id ? p.arts[id] : null,
        gate = id ? art[id].levelGate : 100;
      if (skill && id && s.book?.study) {
        const levelBefore = skill.level,
          q = training(s, id, ms);
        skill.level = q.level;
        skill.xp = q.xp;
        if (q.fraction) s.book.study.fractions[id] = q.fraction;
        else delete s.book.study.fractions[id];
        a.elapsedEligibleMs += q.used;
        a.rateMilliPerSec = rate(s, id);
        const stopReason =
          q.reason ??
          (a.elapsedEligibleMs >= a.maxDurationMs ? "duration" : null);
        if (stopReason) s.offlineActivity = null;
        if (summary) {
          summary.appliedMsByActivity.training = q.used;
          if (q.xpGain || stopReason)
            summary.trainingGains.push({
              levelBefore,
              levelAfter: q.level,
              xpGain: q.xpGain,
              artId: id,
              stopReason,
            });
        }
      } else {
        let capacity = d.mp - p.mp;
        if (skill) {
          capacity = (gate === 100 ? 0 : need(gate) - 1) - skill.xp;
          for (let i = skill.level; i < gate; i++) capacity += need(i);
        }
        const [g, carry, used] = accrue(
          a.rateMilliPerSec,
          ms,
          a.carry,
          capacity,
        );
        a.elapsedEligibleMs += used;
        a.carry = carry;
        const end = a.elapsedEligibleMs >= a.maxDurationMs;
        if (summary) summary.appliedMsByActivity[a.kind] = used;
        if (skill) {
          const levelBefore = skill.level;
          const [levelAfter, xp, xpGain, reason] = progress(
            levelBefore,
            skill.xp,
            g,
            gate,
          );
          skill.level = levelAfter;
          skill.xp = xp;
          if (g || reason || end)
            summary?.trainingGains.push({
              artId: id!,
              levelBefore,
              levelAfter,
              xpGain,
              stopReason: reason ?? (end ? "duration" : null),
            });
        } else {
          p.mp += g;
          if (summary) summary.mpGain = g;
        }
        if (g >= capacity || end) s.offlineActivity = null;
      }
    }
  }
  s.eventClockMs += Math.min(delta, j.offlineCapMs);
  const end = Math.floor(s.eventClockMs / j.slotMs);
  check(
    Number.isSafeInteger(s.eventClockMs) && end - s.nextEventSlot < j.maxSlots,
    "江湖時鐘異常",
  );
  while (s.nextEventSlot <= end) {
    const ids = slotStep(s, s.nextEventSlot);
    if (summary) {
      summary.slotsProcessed++;
      summary.eventIds.push(...ids);
    }
  }
  if (s.eventJournal.length > j.journalLimit) {
    const keep = new Set([
      s.regionEvents.visitor?.eventId,
      s.regionEvents.notice?.eventId,
      ...((summary ?? s.lastSummary)?.eventIds ?? []),
    ]);
    s.eventJournal = s.eventJournal.filter(
      (e, i) =>
        i >= s.eventJournal.length - j.journalLimit || keep.has(e.eventId),
    );
  }
}
export function catchUp(old: GameSave, now: number) {
  const s = structuredClone(old),
    fromMs = s.lastSettledWallMs,
    toMs = Math.max(fromMs, now),
    delta = toMs - fromMs;
  check(Number.isSafeInteger(now), "時間格式錯誤");
  const summary: CatchUpSummary = {
    settlementId: "settlement." + fromMs + "." + toMs,
    fromMs,
    toMs,
    actualElapsedMs: delta,
    appliedMsByActivity: {
      hp: 0,
      meditation: 0,
      training: 0,
      jianghu: Math.min(delta, j.offlineCapMs),
    },
    hpGain: 0,
    mpGain: 0,
    trainingGains: [],
    eventIds: [],
    slotsProcessed: 0,
    noNewEvents: true,
    clockWarning: now < fromMs,
  };
  settle(s, delta, summary);
  summary.noNewEvents = !summary.eventIds.length;
  s.lastSettledWallMs = toMs;
  s.lastSummary = summary;
  return s;
}
