import type { GameSave } from "../content/types.ts";
import { loc } from "../content/data.ts";
import { ranks } from "../content/jiang.ts";
import { faculty } from "../sim/school.ts";
import { commissions, job, qualifications } from "../sim/duties.ts";
import { line, op, button, link } from "./river.ts";
export function dutiesPage(s: GameSave, i: number) {
  const f = s.book!.river!.halls[i],
    v = f.path!,
    w = v.work;
  const head =
    link("hall:" + i, "師門名冊") +
    line("師門差帖", "三分鐘內交差為上評。每次交差後休整四分半。");
  if (!w && s.activeTick < v.nextJob)
    return (
      head +
      line("歇腳", "再候 " + Math.ceil((v.nextJob - s.activeTick) / 20) + " 秒")
    );
  return (
    head +
    commissions
      .map((a, n) => {
        if (w && n !== w.n) return "";
        const d = job(s, i, n),
          lead = faculty(i)[n === 8 ? 5 : 0];
        return line(
          d.title + " · " + a,
          d.hint +
            "，到" +
            loc[d.place].name +
            "找" +
            s.actors[d.who].name +
            "。貢獻 " +
            d.base +
            " 起。" +
            (!w
              ? op("take:" + n, "接下")
              : (w.progress
                  ? "條件已達。"
                  : [2, 8, 9].includes(n)
                    ? button(
                        "travel:" + s.actors[lead].locationId,
                        "尋" + s.actors[lead].name,
                      ) + op("witness", "接洽")
                    : "") +
                button("travel:" + d.place, "前往交差") +
                op("deliver", "交差") +
                op("cancelJob", "退回差帖")),
        );
      })
      .join("")
  );
}
export function advancement(s: GameSave, i: number) {
  const f = s.book!.river!.halls[i],
    v = f.path!;
  return (
    link("jobs:" + i, "師門差帖") +
    (v.rank === 8 && f.leader === s.player.id
      ? ""
      : line(
          v.rank === 8 ? "接任資格" : "晉升 · " + ranks[v.rank + 1],
          qualifications(s, i, v.rank === 8)
            .map(([n, a, b]) => (a >= b ? "✓ " : "○ ") + n + " " + a + "/" + b)
            .join("　"),
        ))
  );
}
