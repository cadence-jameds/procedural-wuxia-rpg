import {
  C,
  R,
  art,
  move,
  loc,
  npc,
  quest,
  item,
  valid,
  check,
} from "../content/data.ts";
import type { GameSave } from "../content/types.ts";
import { bag, stats, need } from "../core/math.ts";
import { rate } from "../sim/time.ts";
import { loadout } from "../sim/game.ts";
import { map, nearest, distance2 } from "../world/world.ts";
export function canonical(v: unknown): string {
  if (
    v === null ||
    typeof v === "boolean" ||
    typeof v === "string" ||
    Number.isSafeInteger(v)
  )
    return JSON.stringify(v);
  if (Array.isArray(v)) return "[" + v.map(canonical).join(",") + "]";
  check(typeof v === "object", "非法數字或欄位");
  return (
    "{" +
    Object.keys(v)
      .sort()
      .map(
        (k) =>
          JSON.stringify(k) +
          ":" +
          canonical((v as Record<string, unknown>)[k]),
      )
      .join(",") +
    "}"
  );
}
function tSafe(now: number, start: number, limit: number) {
  return now >= start && now - start < limit;
}
export function migrateSave(raw: unknown, target = 1) {
  check(valid(raw, "GameSave"), "存檔結構不符");
  const s = structuredClone(raw) as GameSave,
    p = s.player,
    a = s.offlineActivity,
    b = s.activeCombat;
  check(
    [
      target,
      s.saveVersion,
      s.contentVersion,
      s.rulesVersion,
      s.generationVersion,
    ].every((n) => n === 1),
    "不支援此版本",
  );
  check(
    s.activeTick < 1e14 &&
      s.revision < 1e14 &&
      s.nextGlobalEventSeq < 1e14 &&
      s.eventClockMs < 1e15 &&
      s.nextEventSlot === Math.floor(s.eventClockMs / R.jianghu.slotMs) + 1,
    "時鐘或版本游標錯誤",
  );
  check(
    p.id === "actor.player" &&
      p.templateId === "template.player" &&
      p.alive &&
      p.inventoryId === "inventory.player" &&
      p.locationId === nearest(p).id &&
      p.name.trim() &&
      s.worldSeed.trim() &&
      p.name.length <= 16 &&
      Object.values(p.attributes).reduce((a, b) => a + b) === 72 &&
      Object.values(p.attributes).every((v) => v <= 16),
    "角色資料不符",
  );
  check(
    Object.keys(s.actors).length === C.npcs.length &&
      Object.keys(s.npcStates).length === C.npcs.length &&
      Object.keys(s.shops).length === C.shops.length &&
      Object.keys(s.factions).length === C.factions.length &&
      C.factions.every((f) => Object.hasOwn(s.factions, f.id)) &&
      C.npcs.every(
        (n) =>
          s.actors[n.id]?.id === n.id &&
          s.actors[n.id].templateId === n.id &&
          s.actors[n.id].name === n.name &&
          (n.hostile || s.actors[n.id].alive) &&
          loc[s.actors[n.id].locationId]?.npcIds.includes(n.id) &&
          s.npcStates[n.id]?.actorId === n.id &&
          s.actors[n.id].locationId === s.npcStates[n.id].logicLocationId,
      ),
    "人物缺失",
  );
  const instances = new Set(),
    inventories = new Set();
  for (const v of [p, ...Object.values(s.actors)]) {
    const inv = bag(s, v);
    check(
      loc[v.locationId] &&
        map(s).walkable(v.xMm, v.zMm) &&
        v.realm <= R.character.realmCap &&
        inv?.id === v.inventoryId &&
        !inventories.has(inv.id) &&
        inv.items.length <= R.character.inventorySlots,
      "位置或行囊錯誤",
    );
    inventories.add(inv.id);
    for (const x of inv.items) {
      check(
        !instances.has(x.instanceId) &&
          x.quantity <= item[x.templateId]?.stackCap,
        "物品錯誤",
      );
      instances.add(x.instanceId);
    }
    for (const [slot, id] of Object.entries(v.equipped))
      if (id)
        check(
          inv.items.some(
            (x) => x.instanceId === id && item[x.templateId].equipSlot === slot,
          ),
          "裝備已遺失",
        );
    for (const [id, x] of Object.entries(v.arts))
      check(
        x.level <= art[id]?.levelGate &&
          x.xp < (x.level === 100 ? 1 : need(x.level)),
        "武學進度錯誤",
      );
    check(
      v.arts["art.palm"] &&
        v.statuses.every(
          (x) =>
            x.kind === "guardBreak" &&
            x.expiresTick > s.activeTick &&
            b?.actorIds.includes(v.id),
        ),
      "狀態錯誤",
    );
    loadout(v, v.loadout);
    const d = stats(s, v);
    check(v.hp <= d.hp && v.mp <= d.mp && v.alive === v.hp > 0, "氣血內力超限");
  }
  check(
    inventories.size === Object.keys(s.inventories).length &&
      new Set(s.rewardLedger).size === s.rewardLedger.length,
    "重複紀錄",
  );
  for (const def of C.shops) {
    const store = s.shops[def.id];
    check(
      store?.id === def.id &&
        store.locationId === def.locationId &&
        store.stock.length === def.stock.length &&
        store.stock.every(
          (x, i) =>
            x.templateId === def.stock[i].templateId &&
            x.qty <= x.cap &&
            x.cap === def.stock[i].cap,
        ),
      "庫存有誤",
    );
  }
  const battleRewards = s.rewardLedger.filter((id) =>
    /^reward\.battle\.\d+$/.test(id),
  );
  check(
    battleRewards.length === Number(!s.actors["npc.bandit"].alive) &&
      s.rewardLedger.every(
        (id) =>
          battleRewards.includes(id) ||
          Object.values(s.quests).some(
            (q) => q.rewardEventId === id && q.state === "completed",
          ),
      ),
    "獎勵與世界狀態不符",
  );
  check(
    s.worldDeltas.length <= 2 &&
      new Set(s.worldDeltas.map((x) => x.id)).size === s.worldDeltas.length &&
      s.worldDeltas.every(
        (x) =>
          x.kind === "opened" &&
          (x.id === "chest.qingxi"
            ? x.targetId === x.id && x.value === 1
            : x.targetId === "item.herb" &&
              x.value <= 1 &&
              x.id.startsWith("drop.") &&
              x.eventId === "reward." + x.id.slice(5) &&
              battleRewards.includes(x.eventId)),
      ),
    "世界變更錯誤",
  );
  for (const [id, q] of Object.entries(s.quests))
    check(
      quest[id] &&
        id === q.questId &&
        q.objectiveProgress.length === 1 &&
        q.objectiveProgress[0] <= 1 &&
        (!["ready", "completed"].includes(q.state) ||
          (q.objectiveProgress[0] === 1 &&
            (id !== "quest.bandit" || !s.actors["npc.bandit"].alive))) &&
        q.rewardEventId === (q.state === "completed" ? "reward." + id : null) &&
        (q.state === "completed") === s.rewardLedger.includes("reward." + id),
      "委託有誤",
    );
  for (const [id, m] of Object.entries(s.movement))
    check(
      (id === p.id || npc[id]) &&
        m.nextWaypoint < m.path.length &&
        m.path.at(-1)?.xMm === m.targetX &&
        m.path.at(-1)?.zMm === m.targetZ &&
        m.path.every(
          (pt, i) =>
            map(s).walkable(pt.xMm, pt.zMm) &&
            (i === 0 || distance2(pt, m.path[i - 1]) <= 2000 ** 2),
        ) &&
        distance2(id === p.id ? p : s.actors[id], m.path[m.nextWaypoint]) <=
          2000 ** 2,
      "路線有誤",
    );
  if (a) {
    const id = a.targetArtId;
    check(
      !b &&
        loc[p.locationId].safe &&
        !s.movement[p.id] &&
        a.rulesVersion === 1 &&
        (a.kind === "training"
          ? id && p.arts[id] && a.maxDurationMs === R.training.capMs
          : id === null && a.maxDurationMs === R.training.meditationCapMs) &&
        a.rateMilliPerSec === rate(s, id) &&
        a.elapsedEligibleMs < a.maxDurationMs,
      "修練資料有誤",
    );
  }
  if (b) {
    const e = s.actors[b.actorIds[1]];
    check(
      b.actorIds[0] === p.id &&
        e?.alive &&
        e.locationId === p.locationId &&
        (b.mode === "spar"
          ? e.hp > 1 &&
            p.hp > 1 &&
            ["both", "spar"].includes(loc[p.locationId].allowedCombatMode)
          : npc[e.id].hostile &&
            loc[p.locationId].allowedCombatMode === "both") &&
        b.rewardStatus === (b.mode === "fight" ? "pending" : "none") &&
        tSafe(s.activeTick, b.startedTick, R.combat.battleTimeoutTicks) &&
        (b.stateByActor[p.id] !== "retreat" ||
          b.retreatDeadlineByActor[p.id] > s.activeTick) &&
        b.startedTick <= s.activeTick &&
        b.actorIds.every(
          (id) =>
            b.cooldowns[id] &&
            Object.keys(b.cooldowns[id]).every((k) => move[k]) &&
            b.stateByActor[id] &&
            b.approachDeadlineByActor[id] !== undefined &&
            b.practiceGainByActor[id] !== undefined,
        ) &&
        !s.rewardLedger.includes("reward." + b.battleId),
      "戰鬥引用有誤",
    );
    check(
      new Set(b.actionQueue.map((x) => x.actorId)).size ===
        b.actionQueue.length,
      "重複行動",
    );
    for (const q of b.actionQueue) {
      const m = move[q.moveId];
      check(
        m &&
          q.battleId === b.battleId &&
          q.actionSeq > 0 &&
          q.actionSeq <= b.actionSeq &&
          q.startTick >= b.startedTick &&
          q.actionId === b.battleId + "." + q.actionSeq &&
          (q.actorId === p.id ? p : e).loadout.external === m.artId &&
          (q.actorId === p.id ? p : e).arts[m.artId]?.level >=
            m.requiredLevel &&
          q.hitBitmap < 2 ** m.impactOffsetsTicks.length &&
          q.actorId !== q.targetId &&
          [q.actorId, q.targetId].every((id) => b.actorIds.includes(id)) &&
          q.startTick <= s.activeTick &&
          q.recoveryEndTick > s.activeTick &&
          q.paidMp === m.mpCost &&
          q.hitTicks.length === m.impactOffsetsTicks.length &&
          q.hitTicks.every(
            (v, i) =>
              v === m.impactOffsetsTicks[i] + q.startTick &&
              Boolean(q.hitBitmap & (1 << i)) === v <= s.activeTick,
          ) &&
          q.recoveryEndTick === q.hitTicks.at(-1)! + m.recoveryTicks,
        "戰鬥排程錯誤",
      );
    }
  }
  const r = s.regionEvents;
  check(
    r.threatByLocation["loc.bamboo"] !== undefined &&
      Object.keys(r.threatByLocation).length === 1 &&
      (!r.visitor ||
        (r.visitor.actorId === "npc.merchant" &&
          r.visitor.locationId === "loc.qingxi")) &&
      (!r.notice ||
        (r.notice.questId === "quest.bandit" &&
          r.notice.locationId === "loc.school")) &&
      Object.keys(s.eventCooldowns).every((id) =>
        C.jianghuEvents.some((e) => e.id === id),
      ) &&
      (!s.lastSummary ||
        (s.lastSummary.trainingGains.every((x) => p.arts[x.artId]) &&
          s.lastSummary.eventIds.every((id) =>
            s.eventJournal.some((e) => e.eventId === id),
          ))) &&
      new Set(s.eventJournal.map((e) => e.eventId)).size ===
        s.eventJournal.length &&
      s.eventJournal.every(
        (e) =>
          loc[e.locationId] &&
          Object.hasOwn(C.logTemplates, e.newsTemplateId) &&
          e.ruleVersion === 1 &&
          e.occurredEventClockMs === e.slot * R.jianghu.slotMs &&
          e.actorIds.every((id) => npc[id]) &&
          e.slot < s.nextEventSlot,
      ),
    "消息游標有誤",
  );
  for (const ref of [r.visitor, r.notice])
    if (ref)
      check(
        s.eventJournal.some(
          (e) =>
            e.eventId === ref.eventId &&
            e.status === "active" &&
            e.locationId === ref.locationId &&
            e.kind === (ref === r.notice ? "notice" : "arrival"),
        ),
        "消息引用失效",
      );
  return s;
}
export async function pack(payload: GameSave) {
  const bytes = new TextEncoder().encode(canonical(payload));
  const hash = await crypto.subtle.digest("SHA-256", bytes);
  return {
    format: "wuxia-save",
    checksumSha256: Array.from(new Uint8Array(hash), (n) =>
      n.toString(16).padStart(2, "0"),
    ).join(""),
    payload,
  };
}
export type Envelope = Awaited<ReturnType<typeof pack>>;
export async function unpack(x: Envelope) {
  check(
    x?.format === "wuxia-save" && Object.keys(x).length === 3,
    "存檔格式不符",
  );
  const s = migrateSave(x.payload);
  check(
    (await pack(s)).checksumSha256 === x.checksumSha256,
    "校驗碼不符，請保留原檔",
  );
  return s;
}
export async function readFile(file: File) {
  check(file.size <= R.persistence.maxImportBytes, "存檔超過 20 MB");
  return unpack(
    JSON.parse(
      new TextDecoder("utf-8", { fatal: true }).decode(
        await file.arrayBuffer(),
      ),
    ),
  );
}
export async function openStore() {
  const db = await new Promise<IDBDatabase>((resolve, reject) => {
    const req = indexedDB.open("qingxi-v1", 1);
    req.onupgradeneeded = () => req.result.createObjectStore("book");
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  function read(key = "current") {
    return new Promise<Envelope | undefined>((resolve, reject) => {
      const q = db.transaction("book").objectStore("book").get(key);
      q.onsuccess = () => resolve(q.result);
      q.onerror = () => reject(q.error);
    });
  }
  // Capture the payload before hashing. A stale writer may not rotate the backup.
  async function commit(s: GameSave, expected: number) {
    const payload = migrateSave({ ...s, revision: expected + 1 });
    const entry = await pack(payload);
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction("book", "readwrite", { durability: "strict" }),
        store = tx.objectStore("book"),
        head = store.get("current");
      tx.oncomplete = () => resolve();
      tx.onabort = () =>
        reject(tx.error ?? Error("已有更新的存檔，請重新載入"));
      head.onsuccess = () => {
        const old: Envelope | undefined = head.result;
        if ((old?.payload.revision ?? 0) !== expected) {
          tx.abort();
          return;
        }
        if (old) store.put(old, "previous");
        store.put(entry, "current");
      };
    });
    return payload;
  }
  return { read, commit };
}
