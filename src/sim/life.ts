import { find, redeem } from "./finds.ts";
import { stock, remedies } from "../content/goods.ts";
import { item, check, R, valid } from "../content/data.ts";
import { tuning } from "../content/jiang.ts";
import { stats, bag } from "../core/math.ts";
import type { GameSave, ItemInstance } from "../content/types.ts";
import { regions, pages, texts } from "./wild.ts";
import { give } from "./inventory.ts";
import { day } from "./river.ts";
import { grant, cost } from "./study.ts";
import { close } from "./game.ts";
export const life = () => ({
  store: [] as ItemInstance[],
  gather: 0,
  healing: 0,
  alchemy: 0,
  learned: 1,
  harvest: 0,
  focus: 0,
  tip: -1,
});
export function validateLife(s: GameSave) {
  const j = s.book!.river!,
    held = new Set(
      Object.values(s.inventories).flatMap((v) =>
        v.items.map((a) => a.instanceId),
      ),
    );
  check(
    j.store.length <= 60 &&
      j.store.every((v) => {
        if (
          !valid(v, "ItemInstance") ||
          held.has(v.instanceId) ||
          v.quantity > item[v.templateId]?.stackCap ||
          !item[v.templateId] ||
          Object.keys(v.rolledModifiers).length
        )
          return false;
        held.add(v.instanceId);
        return true;
      }),
    "庫存有誤",
  );
}
export function depot(s: GameSave) {
  return close(s, "npc.villager") || close(s, "npc.reed");
}
export const recipe = (i: number) => ["item.m7", "item.m" + [0, 5, 1, 6][i]];
export function pawnValue(s: GameSave, t: string) {
  const d = s.book?.river?.road,
    value = Math.floor(item[t].basePrice / 2);
  return d && /^item\.(book|m|find)/.test(t)
    ? Math.min(value, 6 - (d.pawnDay === day(s) ? d.paid : 0))
    : value;
}
export function lifeAction(s: GameSave, key: string, id: string, y: string) {
  const p = s.player,
    b = bag(s),
    j = s.book!.river!,
    here = p.locationId,
    town = ["loc.market", "loc.qingxi"].includes(here);
  const take = (a: ItemInstance | undefined) => {
    check(a, "材料不足");
    if (!--a.quantity) b.items.splice(b.items.indexOf(a), 1);
  };
  if (key === "put" || key === "get") {
    check(depot(s), "請走近青溪村民或白沙鎮接引師父");
    const put = key === "put",
      from = put ? b.items : j.store,
      to = put ? j.store : b.items,
      i = from.findIndex((v) => v.instanceId === id);
    check(
      i >= 0 &&
        !Object.values(p.equipped).includes(id) &&
        to.length < (put ? tuning.storage : R.character.inventorySlots),
      "請先卸裝並確認空格",
    );
    to.push(...from.splice(i, 1));
  } else if (key === "trade") {
    check(
      town &&
        stock.includes(id) &&
        b.silver >= item[id].basePrice &&
        give(s, id, 1),
      "須在村鎮，備足銀兩與空格",
    );
    b.silver -= item[id].basePrice;
  } else if (key === "collect") {
    const n = regions.indexOf(here);
    check(
      n >= 0 &&
        s.activeTick >= j.harvest &&
        give(s, "item.m" + n, here === "loc.valley" ? 3 : 1),
      "請到野外，採集間隔三十秒，須有空格",
    );
    j.harvest = s.activeTick + 600;
    j.gather = Math.min(100, j.gather + 1);
    j.notice = "採得" + item["item.m" + n].name;
    if (Math.floor(s.activeTick / 600) % 3 === 0) find(s, 9 + (n % 6));
  } else if (key === "recipe") {
    check(
      here === "loc.valley" && j.learned < 4 && b.silver >= 5,
      "須在藥泉谷，備銀五兩",
    );
    j.learned++;
    b.silver -= 5;
  } else if (key === "brew") {
    check(
      here === "loc.valley" &&
        Number.isInteger(+id) &&
        +id >= 0 &&
        +id < j.learned,
      "須在藥泉谷並習得配方",
    );
    for (const mat of recipe(+id))
      take(b.items.find((a) => a.templateId === mat));
    check(give(s, "item.pill" + id, 1), "請預留一格");
    j.alchemy = Math.min(100, j.alchemy + 1);
    j.notice = "煉成" + remedies[+id];
  } else {
    const a = b.items.find((x) => x.instanceId === id);
    check(a && !Object.values(p.equipped).includes(id), "請先卸裝");
    const t = a.templateId;
    check(!t.startsWith("item.rx"), "補品請從藥囊使用，不得轉賣");
    if (
      j.road &&
      key === "use" &&
      (t.startsWith("item.pill") || /^item\.find(9|1[0-4])$/.test(t))
    ) {
      check(j.road.rest <= s.activeTick, "服藥間隔兩秒");
      j.road.rest = s.activeTick + 40;
    }
    if (key === "donate") {
      check(
        town && !a.boundFlag && /^item\.(book|m|find)/.test(t),
        "限村鎮寄贈未綁定的野外收穫",
      );
      b.items.splice(b.items.indexOf(a), 1);
      j.notice = "已寄贈鄉里。";
      return;
    }
    if (key === "pawn") {
      const n = pawnValue(s, t);
      check(n, "今日野貨收足六兩，可寄存或轉贈");
      if (j.road && /^item\.(book|m|find)/.test(t)) {
        const d = j.road;
        d.paid = (day(s) === d.pawnDay ? d.paid : 0) + n;
        d.pawnDay = day(s);
      }
      check(
        town &&
          n &&
          !a.boundFlag &&
          b.silver + n <= 1e9 &&
          !["item.order", "item.writ"].includes(t) &&
          ![
            "item.sword",
            "item.herb",
            "item.coat",
            "item.jade",
            "item.sash",
          ].includes(t),
        "村鎮只收新貨",
      );
      b.silver += n;
    } else if (t.startsWith("item.find")) redeem(s, +t.slice(9));
    else if (t === "item.writ" || t === "item.order") {
      check(texts.includes(y), "請先選定殘頁");
      pages(s, y, t === "item.writ" ? 3 : 1);
    } else if (t === "item.tip") {
      const x = p.loadout.external!,
        level = p.arts[x].level;
      check(level < 100 && j.tip !== day(s), "每日限悟一次，滿級不可使用");
      grant(s, x, Math.ceil(cost(level) / (j.change ? 10 + level * 4 : 10)));
      j.tip = day(s);
    } else {
      if (t === "item.pill0") {
        check(p.hp < stats(s).hp, "氣血已滿");
        p.hp = Math.min(stats(s).hp, p.hp + 80);
      } else if (t === "item.pill1") {
        check(p.mp < stats(s).mp, "內力已滿");
        p.mp = Math.min(stats(s).mp, p.mp + 80);
      } else if (t === "item.pill2") {
        check(j.injury > s.activeTick, "並未重傷");
        j.injury = Math.max(0, j.injury - 1200);
      } else if (t === "item.pill3") j.focus = s.activeTick + 2400;
      else throw Error("不可服用");
      j.healing = Math.min(100, j.healing + 1);
    }
    take(a);
  }
}
