import type { GameSave } from "../content/types.ts";
import { item, check } from "../content/data.ts";
import { stats } from "../core/math.ts";
import { syllabus } from "../content/jiang.ts";
import { pages } from "./wild.ts";
import { house } from "./school.ts";
import { give } from "./inventory.ts";
import { potential } from "./study.ts";
export const parcel = (n: number) =>
  n >= 32
    ? "item.rx" + (n - 32)
    : n < 21
      ? "item.find" + n
      : n === 31
        ? "item.writ"
        : n === 30
          ? "item.order"
          : "item.m" + (n - 21);
export function find(s: GameSave, n: number) {
  const j = s.book!.river!,
    c = j.change;
  if (!c) return;
  const id = parcel(n);
  if (give(s, id, 1)) j.notice += "　取得" + item[id].name;
  else {
    c.pending[n] = Math.min(1e9, (c.pending[n] ?? 0) + 1);
    j.notice += "　行囊滿，請往遺珍簿領取。";
    j.notice = j.notice.slice(-300);
  }
}
export function redeem(s: GameSave, n: number) {
  const j = s.book!.river!,
    p = s.player,
    i = house(s),
    v = j.halls[i]?.path;
  if (n < 6 || n === 18) {
    check(v && (n === 18 || n % 3 === i), "須交還所屬門派");
    if (n < 3) {
      check(v.fame < 999, "聲望已滿");
      v.fame = Math.min(999, v.fame + 5);
    } else if (n === 18) {
      check(v.fund <= 290, "門產已滿");
      v.fund += 10;
    } else {
      check(!v.fast, "已有引薦");
      v.fast = true;
    }
  } else if (n < 9 || n === 19) {
    const a = syllabus[n === 19 ? 3 : n - 6][n === 19 ? 1 : 0];
    check(!(j.pages[a] > 28), "請先合卷");
    pages(s, a, 2);
  } else if (n === 20) {
    check(s.book!.study!.potential <= 9997, "潛能已滿");
    potential(s, 2);
  } else if (n === 11) {
    check(j.injury > s.activeTick, "無重傷");
    j.injury = Math.max(s.activeTick, j.injury - 2400);
  } else if (n === 12) {
    check(j.focus <= s.activeTick, "尚在凝神");
    j.focus = s.activeTick + 3600;
  } else {
    const key = [9, 14].includes(n) ? "hp" : "mp",
      top = stats(s)[key];
    check(p[key] < top, "無須服藥");
    p[key] = Math.min(top, p[key] + [60, 90, 0, 0, 50, 90][n - 9]);
  }
}
