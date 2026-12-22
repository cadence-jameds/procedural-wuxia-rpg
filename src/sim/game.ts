import { accompany } from "./errand.ts";
import { kit, upkeep } from "./tonic.ts";
import { rememberBond } from "./bonds.ts";
import { seasons } from "./school.ts";
import { operate } from "./river.ts";
import { activateRC2 } from "./revision.ts";
import { story } from "./stories.ts";
import { teach, potential, upgrade } from "./study.ts";
import { guideTo, advance } from "../world/portals.ts";
import { allPlaces, siteAt } from "../content/gates.ts";
import { survey, discover } from "./visits.ts";
import { wanderers } from "../content/north.ts";
import { inspect, living, nextRealm } from "./chronicle.ts";
import { C, R, art, item, check, quest, valid } from "../content/data.ts";
import type { Command, GameSave, ActorState, Shop } from "../content/types.ts";
import { bag, stats } from "../core/math.ts";
import { startBattle, retreat, fight } from "./combat.ts";
import { give } from "./inventory.ts";
import { settle, startActivity } from "./time.ts";
import {
  anchor,
  map,
  distance2,
  go,
  present,
  schedule,
  point,
} from "../world/world.ts";
import { remember } from "../presentation/log.ts";
export type Input = Command extends infer T
  ? T extends Command
    ? Omit<T, "actorId" | "tick" | "seq" | "commandId">
    : never
  : never;
export const command = (s: GameSave, input: Input, seq = 0): Command => ({
  ...input,
  actorId: s.player.id,
  seq,
  tick: s.activeTick + 1,
  commandId: "cmd." + (s.activeTick + 1) + "." + seq,
});
export const price = (shop: Shop, id: string) =>
  Math.floor((item[id].basePrice * shop.priceBp + 5000) / 10000);
export const chest = point(-2500, 1500);
export function close(s: GameSave, id: string) {
  const a = s.actors[id];
  return (
    present(s, id) &&
    s.player.locationId === a.locationId &&
    distance2(s.player, a) <= R.world.interactionRangeMm ** 2
  );
}
function objective(s: GameSave, id: string) {
  for (const q of Object.values(s.quests))
    if (
      ["accepted", "inProgress"].includes(q.state) &&
      quest[q.questId].objectives[0].targetId === id
    ) {
      q.objectiveProgress[0] = 1;
      q.state = "ready";
    }
}
export function loadout(p: ActorState, v: ActorState["loadout"]) {
  check(
    v.external &&
      Object.entries(v).every(
        ([k, id]) => !id || (p.arts[id] && art[id]?.category === k),
      ),
    "尚未習得或武學類別不符",
  );
  check(
    art[v.external].weaponTypes.includes(
      p.equipped.weapon ? "sword" : "unarmed",
    ),
    "裝備與外功不符",
  );
  p.loadout = { ...v };
}
// Reading is also available while the return summary has frozen the game clock.
export function readNews(s: GameSave, id: string) {
  const event = s.eventJournal.find((e) => e.eventId === id);
  check(event, "查無此消息");
  event.read = true;
  return event;
}
export function equip(
  s: GameSave,
  slot: keyof ActorState["equipped"],
  instanceId: string | null,
) {
  const p = s.player,
    b = bag(s);
  const inst = b.items.find((x) => x.instanceId === instanceId);
  if (slot !== "weapon" && s.book) {
    check(
      !instanceId || (inst && item[inst.templateId].equipSlot === slot),
      "裝備部位不合",
    );
    p.equipped[slot] = instanceId;
    return;
  }
  check(
    slot === "weapon" &&
      (!instanceId ||
        (inst &&
          item[inst.templateId].weaponType === "sword" &&
          p.arts["art.sword"])),
    "須先學會流雲劍法",
  );
  p.equipped.weapon = instanceId;
  const w = instanceId ? "sword" : "unarmed",
    j = s.book?.river,
    old = p.loadout.external;
  if (j && old && art[old].weaponTypes.includes(w)) return;
  const remembered = j?.memory[w];
  p.loadout.external =
    remembered && p.arts[remembered] && art[remembered].weaponTypes.includes(w)
      ? remembered
      : instanceId
        ? "art.sword"
        : "art.palm";
  return;
}

function execute(s: GameSave, c: Command) {
  const p = s.player,
    b = bag(s),
    near = (id: string) => check(close(s, id), "請先走近對方");
  if (c.type === "ReadNews") {
    readNews(s, c.eventId);
    return;
  }
  if (s.activeCombat && c.type === "Interact" && c.targetId.startsWith("j."))
    return operate(s, c.targetId.slice(2));
  if (c.type === "Retreat") return retreat(s);
  check(!s.activeCombat, "請先結束交手");
  if (c.type === "StopActivity") {
    check(s.offlineActivity, "尚未開始修練");
    s.offlineActivity = null;
    return;
  }
  check(!s.offlineActivity, "請先停止修練");
  switch (c.type) {
    case "MoveTo":
      if (kit(s)?.mission) kit(s)!.mission!.guide = false;
      if (s.book) delete s.book.destination;
      if (c.xMm === p.xMm && c.zMm === p.zMm) delete s.movement[p.id];
      else go(s, p, c);
      return;
    case "StartCombat":
      return startBattle(s, c.targetId, c.mode, c.confirmHostile);
    case "StartTraining":
      return startActivity(s, c.artId);
    case "StartMeditation":
      return startActivity(s, null);
    case "SetCombatPolicy":
      p.combatPolicy = c.policy;
      return;
    case "AdvanceRealm":
      if (s.book) return nextRealm(s);
      check(
        !p.realm &&
          Object.entries(p.arts).some(
            ([id, a]) => art[id].category === "external" && a.level >= 10,
          ) &&
          p.arts["art.breath"]?.level >= 5,
        "須外功十級、內功五級",
      );
      p.realm++;
      return;
    case "Interact": {
      const id = c.targetId;
      if (id.startsWith("j.")) {
        operate(s, id.slice(2));
        break;
      }
      const lesson = /^lesson\.(once|up)\.(art\.[a-z]+)$/.exec(id);
      if (lesson) return teach(s, lesson[2], lesson[1] === "up", near);
      // The map requests local movement to a gate, never a free jump.
      // Never accept caller-provided coordinates or award time while travelling.
      if (id.startsWith("travel.")) {
        const destination = allPlaces.find((l) => id === "travel." + l.id);
        check(
          destination &&
            (s.book || C.locations.some((l) => l.id === destination.id)),
          "無此地點",
        );
        const site = siteAt(destination.id);
        if (site)
          check(
            s.book?.gates &&
              (site.from === p.locationId ||
                s.book.gates.seen.includes(site.id)),
            "初訪請先到前站，循旗入門",
          );
        if (s.book) {
          if (p.locationId !== destination.id)
            return guideTo(s, p, destination.id);
          s.book.destination = destination.id;
          return go(s, p, anchor(p.locationId));
        }
        const target = anchor(destination.id);
        check(map(s).walkable(target.xMm, target.zMm), "落腳處無法通行");
        delete s.movement[p.id];
        Object.assign(p, target, { locationId: destination.id });
        return;
      }
      if (id.startsWith("p5.") && !s.actors[id]) {
        if (/\.(accept|report|left|right)$/.test(id)) return story(s, id);
        return survey(s, id);
      }
      if (id === "north.exam" && s.book) {
        const teacher = s.book.teacher;
        check(s.book.heir && teacher, "請先取得師門真傳");
        near(teacher);
        check(
          (s.book.study?.examDay ?? s.book.sparDay) !==
            Math.floor(s.activeTick / R.world.dayTicks),
          "今日已通過考校，明日再來",
        );
        check(
          s.actors[teacher].hp === stats(s, s.actors[teacher]).hp,
          "師父尚在調息，請稍後再來",
        );
        startBattle(s, teacher, "spar", false);
        s.book.exam = s.activeCombat!.battleId;
        return;
      }
      if (s.book && id.startsWith("north.")) return inspect(s, id.slice(6));
      if (id === "chest.qingxi") {
        check(
          distance2(p, chest) <= 2500 ** 2 &&
            !s.worldDeltas.some((d) => d.id === id),
          "木箱太遠或已開",
        );
        check(give(s, "item.herb", 1), "行囊已滿");
        s.worldDeltas.push({
          id,
          kind: "opened",
          targetId: id,
          revision: 1,
          value: 1,
          eventId: null,
        });
        return;
      }
      if (id.startsWith("drop.")) {
        const d = s.worldDeltas.find((x) => x.id === id);
        check(
          d?.value &&
            distance2(
              p,
              s.actors[
                d.targetId === "item.herb"
                  ? "npc.bandit"
                  : d.targetId === "item.coat"
                    ? "npc.ridge"
                    : d.targetId === "item.jade"
                      ? "npc.cavern"
                      : "npc.summit"
              ],
            ) <=
              2500 ** 2,
          "請走近遺落物",
        );
        check(give(s, d.targetId, d.value), "行囊已滿");
        d.value = 0;
        return;
      }
      if (id.startsWith("abandon.")) {
        const q = s.quests[id.slice(8)];
        check(
          q && ["accepted", "inProgress", "ready"].includes(q.state),
          "不能放棄",
        );
        q.state = "abandoned";
        return;
      }
      near(id);
      if (s.book?.stories && id.endsWith(".guest")) story(s, id);
      delete s.movement[p.id];
      if (s.book && !wanderers.includes(id)) {
        delete s.movement[id];
        s.npcStates[id].nextDecisionTick = s.activeTick + R.tickHz * 10;
      }
      if (id === "npc.master") objective(s, id);
      return;
    }
    case "LearnArt":
      near(c.teacherId);
      check(
        c.teacherId === "npc.master" &&
          C.factions[0].schoolArtIds.includes(c.artId) &&
          !p.arts[c.artId],
        "不可重複或越級學習",
      );
      p.arts[c.artId] = { level: 1, xp: 0 };
      return;
    case "Equip":
      equip(s, c.slot, c.instanceId);
      break;
    case "SetLoadout":
      loadout(p, c.loadout);
      break;
    case "Buy":
    case "Sell": {
      const shop = s.shops[c.shopId];
      check(
        shop &&
          shop.locationId === p.locationId &&
          ((shop.id === "shop.market" && close(s, "npc.reed")) ||
            close(s, "npc.villager") ||
            (close(s, "npc.merchant") &&
              s.npcStates["npc.merchant"].activity === "shop")),
        "請走近青溪村民或營業中的商人",
      );
      const qty = c.quantity;
      if (c.type === "Buy") {
        const st = shop.stock.find((x) => x.templateId === c.templateId);
        check(st && qty <= st.qty, "庫存不足");
        const cost = price(shop, c.templateId) * qty;
        check(b.silver >= cost, "銀兩不足");
        check(give(s, c.templateId, qty), "行囊已滿");
        b.silver -= cost;
        st.qty -= qty;
      } else {
        const inst = b.items.find((x) => x.instanceId === c.instanceId);
        check(
          inst &&
            !inst.boundFlag &&
            !Object.values(p.equipped).includes(inst.instanceId) &&
            inst.quantity >= qty,
          "不可出售已裝備或綁定物品",
        );
        const st = shop.stock.find((x) => x.templateId === inst.templateId);
        check(st && st.qty + qty <= st.cap, "商店庫存已滿");
        const value = Math.floor((price(shop, inst.templateId) * 7) / 10) * qty;
        check(value && value + b.silver <= 1e9, "銀兩超出範圍");
        inst.quantity -= qty;
        st.qty += qty;
        b.silver += value;
        if (!inst.quantity) b.items.splice(b.items.indexOf(inst), 1);
      }
      return;
    }
    case "AcceptQuest": {
      const q = quest[c.questId];
      check(
        q && (!s.quests[q.id] || s.quests[q.id].state === "abandoned"),
        "不能重複接取",
      );
      near(q.giverId);
      s.quests[q.id] = {
        questId: q.id,
        instanceId: "task." + s.nextGlobalEventSeq++,
        state: "accepted",
        objectiveProgress: [0],
        acceptedTick: s.activeTick,
        rewardEventId: null,
      };
      if (!s.actors["npc.bandit"].alive) objective(s, "npc.bandit");
      return;
    }
    case "TurnInQuest": {
      const q = Object.values(s.quests).find(
        (x) => x.instanceId === c.instanceId,
      );
      check(q?.state === "ready", "尚未完成或已領取");
      const def = quest[q.questId],
        id = "reward." + q.questId;
      near(def.giverId);
      check(!s.rewardLedger.includes(id), "已領取");
      for (const r of def.rewards) {
        check(b.silver + r.silver <= 1e9, "銀兩已滿");
        if (r.itemId) check(give(s, r.itemId, r.quantity), "行囊已滿");
        b.silver += r.silver;
      }
      q.state = "completed";
      q.rewardEventId = id;
      s.rewardLedger.push(id);
      potential(s, 3);
      return;
    }
    default:
      throw Error("未支援的操作");
  }
  if (s.book?.river && p.loadout.external)
    s.book.river.memory[p.equipped.weapon ? "sword" : "unarmed"] =
      p.loadout.external;
  const d = stats(s);
  p.hp = Math.min(d.hp, p.hp);
  p.mp = Math.min(d.mp, p.mp);
}
// The simulation owns its working copy. Only successful commands replace it.
export function step(s: GameSave, commands: readonly Command[] = []) {
  check(
    commands.length <= R.persistence.maxCommandsPerTick &&
      new Set(commands.map((c) => c.seq)).size === commands.length,
    "指令重複或過量",
  );
  s.activeTick++;
  seasons(s);
  const errors: string[] = [];
  let talking: string | undefined;
  for (const c of [...commands].sort((a, b) => a.seq - b.seq)) {
    try {
      check(
        c.tick === s.activeTick &&
          c.actorId === s.player.id &&
          valid(c, "Command"),
        "指令過期或格式錯誤",
      );
      const draft = structuredClone(s);
      execute(draft, c);
      Object.assign(s, draft);
      if (c.type === "Interact") talking = c.targetId;
    } catch (e) {
      errors.push((e as Error).message);
    }
  }
  for (const q of Object.values(s.quests))
    if (q.state === "accepted" && q.acceptedTick !== s.activeTick)
      q.state = "inProgress";
  const battle = s.activeCombat,
    challenge = s.book?.river?.duel?.mode;
  if (
    !battle &&
    !s.offlineActivity &&
    advance(s, s.player, s.book?.destination)
  ) {
    talking = "travel." + s.player.locationId;
    discover(s);
  }
  if (s.book && !s.movement[s.player.id]) delete s.book.destination;
  if (!battle && kit(s)) {
    upkeep(s);
    accompany(s);
  }
  schedule(s, talking);
  if (s.book) living(s, talking);
  // The whole tick belongs to combat even if it ends in this step.
  settle(s, 1000 / R.tickHz);
  const focus = s.player.loadout.external!,
    old = s.player.arts[focus],
    prev = old?.xp,
    lv = old?.level;
  const events = battle ? fight(s) : [];
  for (const e of events) {
    remember(s, e);
    if (challenge && e.type === "CombatEnded" && s.book?.river?.notice) {
      const action = (
        {
          field: "野外交手",
          death: "死鬥",
          wager: "決鬥",
          settle: "迎戰",
          spar: "切磋",
        } as Record<string, string>
      )[challenge];
      s.journal.at(-1)!.params.text =
        "【" +
        action +
        (e.outcome === "retreat"
          ? "撤退"
          : e.outcome === "sparWin"
            ? "得勝"
            : "惜敗") +
        "】" +
        s.book.river.notice;
    }
    if (
      e.type === "CombatEnded" &&
      s.book?.river?.change &&
      old &&
      (old.xp !== prev || old.level !== lv)
    )
      s.journal.at(-1)!.params.text +=
        " 主修 " + old.level + " 級，熟練 " + old.xp + "。";
    if (e.type === "CombatEnded" && e.outcome === "victory")
      objective(s, battle!.actorIds[1]);
  }
  if (s.activeTick % R.tickHz === 0)
    for (const a of Object.values(s.actors)) {
      if (a.alive && !battle?.actorIds.includes(a.id) && a.hp < stats(s, a).hp)
        a.hp++;
    }
  if (
    battle &&
    !s.activeCombat &&
    s.book?.river &&
    !battle.actorIds[1].startsWith("wild.") &&
    battle.mode === "spar" &&
    events.some((e) => e.type === "CombatEnded" && e.outcome === "sparWin") &&
    !s.book.river.generations[battle.actorIds[1]] &&
    !s.book.river.bonds[battle.actorIds[1]]
  )
    rememberBond(s, battle.actorIds[1], "切磋相識", 2);
  if (battle && !s.activeCombat && s.book?.gates) activateRC2(upgrade(s));
  return { events, errors };
}
