import type { GameSave } from "../content/types.ts";
import { loc } from "../content/data.ts";
import { ranks } from "../content/jiang.ts";
import { faculty } from "../sim/school.ts";
import { commissions, job, qualifications } from "../sim/duties.ts";
import { line, op, button, link } from "./river.ts";
export function dutiesPage(s: GameSave, i: number) {
  if (kit(s)) return slips(s, i);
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
                op("canceljob", "退回差帖")),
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
import { current, objective, nearGoal } from "../sim/errand.ts";
import { kit } from "../sim/tonic.ts";
import { safe, warn } from "./river.ts";
export const briefs = [
  "沿本門三處哨點巡查，逐處排除異狀。",
  "當面交給收信人，循行跡尋人。",
  "先與接引師父會合。途中可迎戰、交涉或繞路，同行者氣血歸零即失敗。",
  "尋採藥材。除雪莊指定新採外，也可交現貨。",
  "把信送到同門手中，還可追問下文。",
  "赴外派會友。依勝負評議，認輸以外須打完全場。",
  "到本門擂臺爭首席。三日一會，勝負皆可回報。",
  "查最後目擊處，找到目標後攔截或勸降。",
  "搜尋遺物與目擊者，帶回本帖所尋的秘籍。",
  "走訪事發現場。出力可得聲望、潛能與貢獻，出銀則得人心。",
  "先退伏兵，再破精英，兩戰之間可休整。",
  "前往救助，攜金創藥、青葉草或迎戰。",
];
function slips(s: GameSave, i: number) {
  const d = kit(s)!,
    m = current(s),
    a = objective(s),
    master = s.actors[faculty(i)[0]],
    v = s.book!.river!.halls[i].path!;
  const seconds = Math.ceil((v.nextJob - s.activeTick) / 20);
  return (
    link("hall:" + i, "師門名冊") +
    line(
      master.name + " · 師門差帖",
      "回接引師父處交差。三分鐘內為上評，交差後休整四分半。" +
        (seconds > 0 ? "尚餘 " + seconds + " 秒。" : ""),
    ) +
    (seconds > 0 && !m
      ? ""
      : briefs
          .map((text, n) => {
            if (m && m.n !== n) return "";
            const t = job(s, i, n),
              desc =
                text +
                "<br>建議 " +
                [1, 5, 10, 18, 30][t.risk] +
                " 級 · 貢獻 " +
                t.base +
                " 起 · 潛能 " +
                (4 + Math.floor(t.risk / 2)) +
                " · " +
                (n === 10 ? "續命散" : "金創藥") +
                "（行囊滿可至遺珍簿領取）";
            return line(
              t.title + "　" + commissions[n],
              desc +
                (m
                  ? "<p>" +
                    safe(m.failed || m.note) +
                    " · " +
                    (m.done
                      ? "待覆命"
                      : !m.end
                        ? "不限時"
                        : '餘 <span id="jobSeconds">' +
                          Math.max(0, Math.ceil((m.end - s.activeTick) / 20)) +
                          "</span> 秒") +
                    " </p>" +
                    (a
                      ? "<b>" +
                        safe(loc[a.place].name + " · " + a.name) +
                        "</b><br>" +
                        (m.trail.length
                          ? safe(m.escort) +
                            "　氣血 " +
                            m.hp +
                            "/100 " +
                            op(
                              "event:pause",
                              m.paused ? "繼續同行" : "暫停護送",
                            ) +
                            "<br>"
                          : "") +
                        (!nearGoal(s)
                          ? button("routeJob", "追蹤引路", "primary")
                          : "") +
                        a.options
                          .map((v, k) =>
                            nearGoal(s) || (n === 3 && k === 1)
                              ? op(
                                  m.done ? "deliver" : "event:" + k,
                                  v,
                                  "primary",
                                )
                              : "",
                          )
                          .join("")
                      : "") +
                    "<p>限時只計行旅，逾時失敗。退帖不退已用藥銀。</p>" +
                    warn("canceljob", "退回差帖")
                  : op("take:" + n, "接下")),
            );
          })
          .join("")) +
    (d.history.length ? line("差事簿", d.history.map(safe).join("<br>")) : "")
  );
}
