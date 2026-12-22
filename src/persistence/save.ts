import { successor } from "../sim/honor.ts";
import { validateRiver } from "../sim/river.ts";
import { validateStories } from "../sim/stories.ts";
import { cost, validateStudy } from "../sim/study.ts";
import { guests } from "../content/gates.ts";
import { validateVisits } from "../sim/visits.ts";
import { previousArea } from "../world/regions.ts";
import { itinerary } from "../world/portals.ts";
import {
  oldLoc,
  residents,
  clans,
  bazaar,
  foes,
  wanderers,
  north,
} from "../content/north.ts";
import { portrait, orderCount } from "../sim/chronicle.ts";
import {
  C,
  R,
  allowsCombat,
  art,
  moves51 as move,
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
import { anchor, map, nearest, distance2 } from "../world/world.ts";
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
  check(raw && typeof raw === "object", "無法讀取存檔");
  const { book, ...core } = raw as GameSave;
  const expanded = core.saveVersion === 2;
  check(
    (expanded ? !!book : !Object.hasOwn(raw, "book")) &&
      valid(core, "GameSave"),
    "存檔結構不符",
  );
  const s = structuredClone(raw) as GameSave,
    p = s.player,
    a = s.offlineActivity,
    b = s.activeCombat;
  check(
    [
      target,
      expanded ? 1 : s.saveVersion,
      s.contentVersion,
      s.rulesVersion === 5 && book?.study ? 1 : s.rulesVersion,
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
      p.locationId === nearest(p, false, !book?.atlas).id &&
      p.name.trim() &&
      s.worldSeed.trim() &&
      p.name.length <= 16 &&
      Object.values(p.attributes).reduce((a, b) => a + b) === 72 &&
      Object.values(p.attributes).every((v) => v <= 16),
    "角色資料不符",
  );
  if (!book) {
    check(
      C.locations.some((v) => v.id === p.locationId) &&
        Object.values(s.inventories).every((inv) =>
          inv.items.every((x) => C.items.some((t) => t.id === x.templateId)),
        ) &&
        [p, ...Object.values(s.actors)].every((a) =>
          Object.keys(a.arts).every((id) => C.arts.some((v) => v.id === id)),
        ),
      "舊存檔包含未支援的新內容",
    );
  }
  validateVisits(s);
  validateStudy(s);
  validateStories(s);
  validateRiver(s);
  if (book) {
    const unique = (v: unknown[], allowed: unknown[]) =>
      Array.isArray(v) &&
      new Set(v).size === v.length &&
      v.every((x) => allowed.includes(x));
    const whole = (n: number, a: number, b: number) =>
      Number.isSafeInteger(n) && n >= a && n <= b;
    if (Object.hasOwn(book, "destination")) {
      const next =
          p.locationId === book.destination
            ? anchor(p.locationId)
            : itinerary(p.locationId, book.destination!)[0],
        home = book.atlas ? loc[p.locationId] : oldLoc[p.locationId],
        gate =
          !next || book.atlas === 4
            ? next
            : {
                xMm:
                  home.anchorX +
                  Math.sign(next.xMm - loc[p.locationId].anchorX) *
                    (book.atlas === 3
                      ? previousArea(p.locationId).width * 500 - 2000
                      : 4600),
                zMm:
                  home.anchorZ +
                  Math.sign(next.zMm - loc[p.locationId].anchorZ) *
                    (book.atlas === 3
                      ? previousArea(p.locationId).depth * 500 - 2000
                      : 6400),
              },
        m = s.movement[p.id];
      check(
        !b &&
          !a &&
          gate &&
          m &&
          m.targetX === gate.xMm &&
          m.targetZ === gate.zMm,
        "傳送目的地錯誤",
      );
    }
    const school = clans.find((c) => c.teacher === book.teacher);
    check(
      (!Object.hasOwn(book, "exam") ||
        (book.heir &&
          b?.mode === "spar" &&
          b.actorIds[1] === book.teacher &&
          book.exam === b.battleId)) &&
        (!Object.hasOwn(book, "atlas") ||
          book.atlas === 2 ||
          book.atlas === 3 ||
          book.atlas === 4) &&
        Object.keys(book)
          .filter(
            (k) =>
              k !== "river" &&
              k !== "gates" &&
              k !== "stories" &&
              k !== "study" &&
              k !== "exam" &&
              k !== "destination" &&
              k !== "atlas",
          )
          .sort()
          .join() ===
          "cave,heir,job,keys,letters,sparDay,stage,teacher,victories,visited,visitedRooms" &&
        (book.teacher === "" ||
          (school && whole(p.relationships[school.teacher], 0, 100))) &&
        typeof book.heir === "boolean" &&
        (!book.heir || (school && book.stage >= 2)) &&
        (book.river
          ? !book.heir || !!p.arts["art." + school?.id]
          : clans.every(
              (c) =>
                Boolean(p.arts["art." + c.id]) === (book.heir && school === c),
            )) &&
        whole(book.stage, 0, orderCount) &&
        ["ready", "idle", "accepted"].includes(book.job) &&
        (book.stage < orderCount || book.job === "idle") &&
        unique(
          book.visited,
          north.map((x) => x.id),
        ) &&
        whole(book.cave, 0, 6) &&
        unique(book.visitedRooms, [0, 1, 2, 3, 4, 5, 6]) &&
        unique(book.keys, [1, 4]) &&
        [1, 4].every(
          (x) => book.keys.includes(x) === book.visitedRooms.includes(x),
        ) &&
        (!book.visitedRooms.includes(6) || book.keys.length === 2) &&
        (book.cave === 0 ||
          book.cave === 6 ||
          book.visitedRooms.includes(book.cave)) &&
        ((!book.cave && !book.visitedRooms.length) ||
          !s.actors["npc.cavern"].alive) &&
        unique(book.victories, foes) &&
        foes.every((x) => book.victories.includes(x) === !s.actors[x]?.alive) &&
        whole(book.sparDay, -1, Math.floor(s.activeTick / R.world.dayTicks)) &&
        Array.isArray(book.letters) &&
        book.letters.length <= 18 &&
        book.letters.every((x) => typeof x === "string" && x.length <= 220) &&
        clans.every((c) => Object.hasOwn(s.factions, c.id)) &&
        s.shops[bazaar.id]?.priceBp === 10000,
      "江湖手札有誤",
    );
  }
  const profiles = book
    ? [
        ...C.npcs,
        ...residents.map((id) => npc[id]),
        ...(book.river?.visitors ?? []).map((id) => npc[id]),
        ...(book.gates ? guests.map((id) => npc[id]) : []),
      ]
    : C.npcs;
  const shops = book ? [...C.shops, bazaar] : C.shops;
  check(
    Object.keys(s.actors).length === profiles.length &&
      Object.keys(s.npcStates).length === profiles.length &&
      Object.keys(s.shops).length === shops.length &&
      Object.keys(s.factions).length ===
        C.factions.length + (book ? clans.length : 0) &&
      C.factions.every((f) => Object.hasOwn(s.factions, f.id)) &&
      profiles.every(
        (n) =>
          s.actors[n.id]?.id === n.id &&
          s.actors[n.id].templateId === n.id &&
          s.actors[n.id].name ===
            (successor(s, n.id) ||
              (residents.includes(n.id)
                ? portrait(s.worldSeed, n.id).name
                : n.name)) &&
          (n.hostile || s.actors[n.id].alive) &&
          (book?.river?.visitors.includes(n.id) ||
            wanderers.includes(n.id) ||
            loc[s.actors[n.id].locationId]?.npcIds.includes(n.id)) &&
          s.npcStates[n.id]?.actorId === n.id &&
          s.actors[n.id].locationId === s.npcStates[n.id].logicLocationId,
      ),
    "人物缺失",
  );
  // Accept old corridor snapshots for migration only after all structure and integrity checks.
  const world = map(s);
  let legacy: ReturnType<typeof map> | undefined;
  const validCell = (x: number, z: number) =>
    world.legacyCell(x, z) ||
    (!!book &&
      !book.atlas &&
      !book.destination &&
      (legacy ??= map(s, false)).walkable(x, z));
  const instances = new Set(),
    inventories = new Set();
  for (const v of [p, ...Object.values(s.actors)]) {
    const inv = bag(s, v);
    check(
      loc[v.locationId] &&
        validCell(v.xMm, v.zMm) &&
        v.realm <= (book ? 5 : R.character.realmCap) &&
        inv?.id === v.inventoryId &&
        !inventories.has(inv.id) &&
        inv.items.length <= R.character.inventorySlots,
      "位置或行囊錯誤",
    );
    inventories.add(inv.id);
    for (const x of inv.items) {
      check(
        !instances.has(x.instanceId) &&
          x.quantity <= item[x.templateId]?.stackCap &&
          Object.keys(x.rolledModifiers).length === 0,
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
          x.xp < (x.level === 100 ? 1 : (s.book?.study ? cost : need)(x.level)),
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
  for (const def of shops) {
    const store = s.shops[def.id];
    check(
      store?.id === def.id &&
        store.locationId === def.locationId &&
        store.priceBp === def.priceBp &&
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
    battleRewards.length ===
      Number(!s.actors["npc.bandit"].alive) + (book?.victories.length ?? 0) &&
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
    s.worldDeltas.length <= (book ? 5 : 2) &&
      new Set(s.worldDeltas.map((x) => x.id)).size === s.worldDeltas.length &&
      s.worldDeltas.every(
        (x) =>
          x.kind === "opened" &&
          (x.id === "chest.qingxi"
            ? x.targetId === x.id && x.value === 1
            : (x.targetId === "item.herb" ||
                (book &&
                  ["item.coat", "item.jade", "item.sash"].includes(
                    x.targetId,
                  ))) &&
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
            validCell(pt.xMm, pt.zMm) &&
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
        a.rulesVersion === s.rulesVersion &&
        (!s.book?.study || !id || !a.carry) &&
        (a.kind === "training"
          ? id && p.arts[id] && a.maxDurationMs === R.training.capMs
          : id === null && a.maxDurationMs === R.training.meditationCapMs) &&
        a.rateMilliPerSec === rate(s, id) &&
        a.elapsedEligibleMs < a.maxDurationMs,
      "修練資料有誤",
    );
  }
  if (b) {
    const now = book?.river?.road
      ? b.startedTick + book.river.road.ticks
      : s.activeTick;
    const e = s.actors[b.actorIds[1]];
    check(
      b.actorIds[0] === p.id &&
        e?.alive &&
        e.locationId === p.locationId &&
        (book?.river?.duel?.id === e.id ||
          allowsCombat(p.locationId, b.mode)) &&
        (b.mode === "spar" ? e.hp > 1 && p.hp > 1 : npc[e.id].hostile) &&
        b.rewardStatus === (b.mode === "fight" ? "pending" : "none") &&
        tSafe(s.activeTick, b.startedTick, R.combat.battleTimeoutTicks) &&
        (b.stateByActor[p.id] !== "retreat" ||
          b.retreatDeadlineByActor[p.id] > now) &&
        b.startedTick <= s.activeTick &&
        b.actorIds.every(
          (id) =>
            b.cooldowns[id] &&
            Object.keys(b.cooldowns[id]).every(
              (k) => move[k] || (book?.river?.road && k === "beat"),
            ) &&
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
          q.startTick <= now &&
          q.recoveryEndTick > now &&
          q.paidMp === m.mpCost &&
          q.hitTicks.length === m.impactOffsetsTicks.length &&
          q.hitTicks.every(
            (v, i) =>
              v === m.impactOffsetsTicks[i] + q.startTick &&
              Boolean(q.hitBitmap & (1 << i)) === v <= now,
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
  async function commit(s: GameSave, expected: number, backup?: GameSave) {
    const original = backup ? await pack(backup) : null;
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
        if (original) {
          if (backup?.book?.river?.road) store.put(original, "pre54");
          else if (backup?.book?.river?.change) store.put(original, "pre53");
          else if (backup?.book?.river) store.put(original, "pre52");
          else if (backup?.rulesVersion === 5) store.put(original, "pre51");
          if (!backup?.book?.study?.edition)
            store.put(
              original,
              backup?.rulesVersion === 5 ? "preRC2" : "preP5",
            );
        }
        if (old) store.put(old, "previous");
        store.put(entry, "current");
      };
    });
    return payload;
  }
  return { read, commit };
}
