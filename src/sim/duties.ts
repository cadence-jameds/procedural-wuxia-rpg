import { issue, remit, archive } from "./errand.ts";
import { give } from "./inventory.ts";
import { find } from "./finds.ts";
import type { GameSave } from "../content/types.ts";
import { clans } from "../content/north.ts";
import { limits, syllabus, ranks } from "../content/jiang.ts";
import { check, loc } from "../content/data.ts";
import { faculty, house, grantCredit, log, gates } from "./school.ts";
import { rememberBond } from "./bonds.ts";
import { itinerary } from "../world/portals.ts";
import { close } from "./game.ts";
import { potential } from "./study.ts";
import { rewardBand, contribution } from "./progression.ts";
import { bag } from "../core/math.ts";
export const commissions = [
  "巡察山門",
  "投遞家書",
  "護送客商",
  "備辦物資",
  "幫同門送信",
  "校場問藝",
  "大比助陣",
  "討伐攔路人",
  "尋回失物",
  "排解紛爭",
  "守護山門",
  "救援同門",
];
const local = [
  "察看潮樁 捎船期 護漕舟 採江珠 替舟師傳訊 渡門試掌 水臺較技 除江盜 江岸尋掌譜 調停船資 夜守水寨 渡水救人",
  "巡蘆盪 寄葦箋 引渡劍客 採蘆根 傳密帖 外派問劍 山門較技 追捕飛賊 尋失落劍訣 解渡口爭端 護洗劍池 尋失蹤弟子",
  "踏雪巡莊 遞梅箋 護送藥商 收寒梅 送炭信 出莊會武 雪坪較技 逐嶺寇 追查失竊秘籍 解獵場舊怨 守雪嶺 雪中救人",
];
export function job(s: GameSave, i: number, n: number) {
  const f = s.book!.river!.halls[i],
    v = f.path!,
    who = faculty(i)[[1, 2, 4, 3, 1, 0, 3, 5, 4, 2, 5, 4][n]],
    place = s.actors[who].locationId,
    risk = [0, 1, 3, 2, 1, 3, 1, 4, 2, 2, 4, 3][n],
    title = local[i].split(" ")[n],
    mat = "item.m" + (i + 4),
    hint = [
      "當面報到",
      "到場交信",
      "先到接引師父身邊迎客，再到場護送",
      "帶一份" + ["江珠", "蘆根", "寒梅"][i] + "交付",
      "前往送信",
      "先通過一次師門考校",
      "先參加本期大比",
      "先在本派野地勝過任一懸榜對手",
      "先到本派最深處尋物",
      "先拜訪接引師父聽取證詞",
      "先在本派野地勝過精英",
      "攜青葉草救人",
    ][n];
  const distance = itinerary(clans[i].where, place).length;
  return {
    who,
    place,
    risk,
    title,
    mat: n === 11 ? "item.herb" : n === 3 ? mat : "",
    hint,
    distance,
    base: Math.round(
      contribution[rewardBand(f.total)] * (0.75 + risk * 0.1 + distance * 0.04),
    ),
  };
}
export function qualifications(
  s: GameSave,
  i: number,
  lead = false,
): [string, number, number][] {
  const f = s.book!.river!.halls[i],
    v = f.path!,
    a = s.player.arts,
    r = Math.min(8, v.rank + 1),
    lvl = Math.max(
      ...["art." + clans[i].id, ...syllabus[i].slice(0, 2)].map(
        (x) => a[x]?.level ?? 0,
      ),
    );
  return lead
    ? [
        ["副掌門", v.rank, 8],
        ["傳位功績", f.total, 84000],
        ["親傳", f.tutor, 5],
        ["本門外功", lvl, 60],
        ["本門內功", a[syllabus[i][2]]?.level ?? 0, 45],
        ["支持", f.support, 85],
        ["平定大事", v.crisis, 1],
        ["無過失", +!f.strikes, 1],
      ]
    : [
        ["貢獻", f.total, limits[r]],
        ["委託", v.missions, [0, 2, 6, 18, 36, 72, 120, 180, 300][r]],
        ["師父認可", v.approval, r * 2],
        ["聲望", v.fame, r * 3],
        ["支持", f.support, 40 + r * 3],
        ["本門武學", lvl, [0, 0, 0, 5, 10, 17, 24, 32, 42][r]],
        ["師門考校", v.exam, +(r >= 4)],
        ["無重大過失", +(f.strikes < 2), 1],
      ];
}
export function promote(s: GameSave, i: number) {
  const v = s.book!.river!.halls[i].path!;
  while (v.rank < 8 && qualifications(s, i).every(([, a, b]) => a >= b))
    log(s, "晉為" + ranks[++v.rank] + "，可查名冊請求引薦。");
}
export function achieve(s: GameSave, code: number) {
  const i = house(s),
    v = s.book?.river?.halls[i]?.path;
  if (!v) return;
  if (code === 5 || code === 6) {
    if (code === 5) v.exam = Math.min(999, v.exam + 1);
    grantCredit(
      s.book!.river!.halls[i],
      Math.ceil(contribution[rewardBand(s.book!.river!.halls[i].total)] * 0.15),
    );
  }
  if (s.book?.river?.road) return;
  if (v.work?.n === code || (code === 10 && v.work?.n === 7))
    v.work.progress = 1;
}
export const required = [0, 2, 5, 12, 30, 60];
export function duties(s: GameSave, key: string, x: string) {
  const i = house(s),
    j = s.book!.river!,
    f = j.halls[i],
    v = f?.path;
  check(v, "請先拜師");
  const w = v.work;
  if (key === "take") {
    check(
      !w &&
        s.activeTick >= v.nextJob &&
        Number.isInteger(+x) &&
        commissions[+x],
      "尚有委託或仍在休整",
    );
    const { distance, who, place, title } = job(s, i, +x);
    v.work = { n: +x, distance, who, place, start: s.activeTick, progress: 0 };
    if (j.road) issue(s, i, +x);
    return log(s, "領命 · " + title);
  }
  check(w, "無委託");
  if (key === "cancelJob") {
    if (j.road)
      archive(s, j.road.mission?.failed || "放棄", job(s, i, w.n).title);
    v.work = null;
    return log(s, "已交回差帖，未收取物資。");
  }
  const { n, who, start } = w,
    d = job(s, i, n);
  let extra = 0;
  if (j.road) {
    check(key === "deliver", "須實地調查");
    extra = remit(s, i);
  } else {
    if (key === "witness") {
      check(
        !w.progress &&
          (([2, 9].includes(n) && close(s, clans[i].teacher)) ||
            (n === 8 && close(s, faculty(i)[5]))),
        "請先到指定人物身邊",
      );
      w.progress = 1;
      return log(s, "線索已齊，可前往交差。");
    }
    check(key === "deliver" && close(s, who), "請走近" + s.actors[who].name);
    check(![2, 5, 6, 7, 8, 9, 10].includes(n) || w.progress, d.hint);
    if (d.mat) {
      const items = bag(s).items,
        h = items.find((x) => x.templateId === d.mat);
      check(h, d.hint);
      if (!--h.quantity) items.splice(items.indexOf(h), 1);
    }
  }
  const good = s.activeTick - start <= 3600,
    reward = extra + Math.ceil(d.base * (good ? 1.08 : 1));
  v.missions = Math.min(99999, v.missions + 1);
  v.fame = Math.min(999, v.fame + 1 + d.risk);
  v.approval = Math.min(100, v.approval + 1);
  f.support = Math.min(100, f.support + 1);
  v.fund = Math.min(300, v.fund + 2);
  if (n >= 9) {
    v.crisis = Math.min(999, v.crisis + 1);
    v.fast = true;
    f.strikes = 0;
  }
  if (n === 10 && v.crisis >= 2) v.mandate = true;
  if (n === 9 && v.crisis >= 3 && !v.scandal) {
    v.scandal = true;
    log(s, "調閱門中舊帳，掌門私扣賑銀，眾長老願另推賢能。");
  }
  if (j.road) give(s, "item.rx" + (n === 10 ? 2 : 0), 1);
  grantCredit(f, reward);
  potential(s, 4 + Math.floor(d.risk / 2));
  rememberBond(
    s,
    who,
    n === 11 ? "救命之恩" : "協助同門 · " + d.title,
    good ? 3 : 1,
  );
  v.work = null;
  if (j.road) archive(s, "完成", d.title);
  v.nextJob = s.activeTick + 5400;
  log(
    s,
    d.title + " · " + (good ? "上評" : "完成") + "，貢獻 +" + reward + "。",
  );
  if (n === 10) find(s, 18);
  else if (v.missions % 4 === 0) find(s, i + (v.missions % 12 === 0 ? 3 : 0));
  promote(s, i);
  if (
    f.tutor < 5 &&
    v.rank >= gates[f.tutor + 1] &&
    v.missions >= required[f.tutor + 1]
  )
    j.notice +=
      " 師父願引薦你拜入" + s.actors[faculty(i)[f.tutor + 1]].name + "門下。";
}
