import { medicine, rxItem } from "./kit.ts";
import { advancement, dutiesPage } from "./duties.ts";
import { required } from "../sim/duties.ts";
import {
  repertoire,
  techniques,
  strategies,
  schools,
  family,
} from "../content/scrolls.ts";
import { stats } from "../core/math.ts";
import { wander } from "../sim/roaming.ts";
import { sources, finds } from "../content/goods.ts";
import { scout } from "./scout.ts";
import { estimate, standing } from "../sim/peers.ts";
import { lesson } from "../sim/progression.ts";
import { parcel } from "../sim/finds.ts";
import { art, moves51 as move } from "../content/data.ts";
import { manuals, kinds, extraMoves } from "../content/jiang.ts";
import type { GameSave } from "../content/types.ts";
export const safe = (v: string) =>
  v.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll('"', "&quot;");
export const button = (a: string, t: string, c = "") =>
  `<button class="${c}" data-act="${safe(a)}">${safe(t)}</button>`;
export const link = (a: string, t: string) => button("river:" + a, t);
export const op = (a: string, t: string, c = "") => button("do:" + a, t, c);
export const warn = (a: string, t: string) => button("warn:" + a, t, "red");
export const line = (name: string, content: string) =>
  `<div class="block"><b>${safe(name)}</b><div>${content}</div></div>`;
export function render(s: GameSave, path: string) {
  const [k, x] = path.split(":"),
    j = s.book!.river!,
    p = s.player;
  const rows = (a: string[]) => a.join("");
  const info = (id: string) => art[id].name + " · " + p.arts[id].level + " 級";
  if (k === "kin" || k === "legacy" || k === "arena") {
    const i = +x,
      f = j.halls[i],
      ids = faculty(i);
    return (
      link("hall:" + i, "師門") +
      (k === "arena"
        ? line(
            "每三日一會 · 依修為爭席",
            (j.road ? "擂主守臺有備，決賽勝出即奪首席。<br>" : "") +
              (f.path?.ballots.map(safe).join("<br>") || "尚無紀錄"),
          )
        : ids
            .map((id, t) => {
              const a = s.actors[id],
                own = house(s) === i,
                relation = own
                  ? (["同門師兄弟", "師父", "師祖"][t - f.tutor + 1] ??
                    (t > f.tutor ? "師叔伯與前輩" : "同門"))
                  : "傳人";
              return line(
                a.name + " · 第" + (6 - t) + "代 · " + relation,
                k === "kin"
                  ? safe(standing(s, id)) +
                      "<br>師承 · " +
                      (s.actors[ids[t + 1]]?.name ?? "開派") +
                      " · 弟子 " +
                      (s.actors[ids[t - 1]]?.name ?? "未收") +
                      link("person:" + id, "查看人物")
                  : ["art." + clans[i].id, ...syllabus[i]]
                      .filter((x) => a.arts[x])
                      .map((x) => {
                        const q = lesson(s, id, x);
                        return (
                          "<p>" +
                          q.detail +
                          (own && t <= f.tutor
                            ? !q.reason
                              ? op("study:" + id + ":" + x, "請教")
                              : ""
                            : "　尚待引薦") +
                          "</p>"
                        );
                      })
                      .join("") +
                      (t < 5
                        ? "下一位 · " +
                          s.actors[ids[t + 1]].name +
                          "，需" +
                          ranks[gates[t + 1]] +
                          "與" +
                          required[t + 1] +
                          "趟差事"
                        : ""),
              );
            })
            .join(""))
    );
  }
  if (j.road && (k === "kit" || k === "rx")) return medicine(s, k);
  if (k === "home")
    return (
      line(
        "行旅",
        (j.road ? link("kit", "隨身藥囊") + link("rx", "藥鋪與丹房") : "") +
          link("market", "村鎮市集") +
          link("store", "個人倉庫") +
          link("life", "採藥與煉藥") +
          link("relics", "遺珍簿"),
      ) +
      line(
        "江湖",
        link("field", "野外探訪") +
          link("books", "秘籍收藏") +
          link("relations", "恩怨簿 · 通緝") +
          link("sets", "武學譜"),
      ) +
      clans.map((c, i) => link("hall:" + i, c.name + " · 名冊")).join("")
    );
  if (["life", "market", "store", "exchange"].includes(k))
    return market(s, k, x);
  if (k === "relics")
    return (
      Object.entries(j.change?.pending ?? {})
        .filter(([n, q]) => +n > 20 && q)
        .map(([n, q]) =>
          line(item[parcel(+n)].name, op("claim:" + n, "領取 · 待領 " + q)),
        )
        .join("") +
      finds
        .map((name, n) =>
          line(
            name,
            sources[n] +
              (j.change?.pending[n]
                ? op("claim:" + n, "領取 · 待領 " + j.change.pending[n])
                : ""),
          ),
        )
        .join("")
    );
  if (k === "encounter") {
    const a = wander(s).find((v) => v.id === x);
    if (!a) return "那人已走遠，稍後再尋。";
    const clan = regions.indexOf(a.place) - 4,
      preview = structuredClone(s);
    summon(preview, a);
    return line(
      a.name + " · " + (a.master ? "隱士" : a.elite ? "精英" : "遊俠"),
      (clans[clan] ? clans[clan].name + "地界" : "江湖散人") +
        " · " +
        a.activity +
        " · " +
        a.level +
        " 級 · " +
        estimate(preview, x) +
        "<br>" +
        (j.errand === x ? "懸榜所尋 · " : "") +
        (j.kills[x]
          ? "舊日對手 · 你曾勝過此人 " + j.kills[x] + " 次"
          : "尚無勝績") +
        "<br>線索 · 《" +
        art[a.drop].name +
        "》<br>" +
        (j.road?.mission ? button("duty", "對照差帖") : "") +
        scout(preview, x) +
        op("hunt:" + x, "上前交手") +
        (a.n < 15
          ? op("order:" + x, j.errand === x ? "撤下委託" : "接下委託")
          : ""),
    );
  }
  if (k === "field" || k === "books") return wilderness(s, k);
  if (k === "leave") return leave(s);
  if (k === "person") return person(s, x);
  if (k === "relations") return relations(s);
  if (k === "jobs" && house(s) === +x) return dutiesPage(s, +x);
  if (k === "hall") return roster(s, +x);
  if (k === "sets")
    return (
      (j.change
        ? strategies
            .map((a, t) =>
              op("strategy:" + t, a, j.change?.style === t ? "primary" : ""),
            )
            .join("") + op("default", "恢復預設權重")
        : "") +
      rows(
        j.sets.map((v, i) =>
          line(
            v?.name ?? "空位 " + (i + 1),
            v
              ? compare(s, v.skills) +
                  strategies[v.style ?? 0] +
                  " · " +
                  Object.values(v.skills)
                    .map((a) => (a ? info(a) : "未配置"))
                    .join("／") +
                  `<input id="set${i}" maxlength="12" value="${safe(v.name)}">` +
                  button("rename:" + i, "更名") +
                  op("apply:" + i, "套用") +
                  warn("preset:" + i, "覆蓋此譜")
              : op("preset:" + i, "保存目前配置"),
          ),
        ),
      )
    );
  if (k === "slot")
    return (
      (x !== "external"
        ? op("set:" + x + ":none", "卸下" + kinds[x as keyof typeof kinds])
        : "") +
      rows(
        Object.keys(p.arts)
          .filter((a) => art[a].category === x)
          .map((id) => {
            const a = art[id],
              ok =
                x !== "external" ||
                a.weaponTypes.includes(p.equipped.weapon ? "sword" : "unarmed");
            return line(
              info(id),
              compare(s, { ...p.loadout, [x]: id }) +
                (x === "external"
                  ? a.weaponTypes.includes("sword")
                    ? "佩劍"
                    : "徒手"
                  : "不拘兵器") +
                " · " +
                (manuals[id] ??
                  {
                    internal: "增進內力與防禦",
                    lightness: "提高閃避",
                    guard: "招架卸力",
                    external: "外功等級提升攻擊",
                  }[x] ??
                  "") +
                "<br>" +
                (Object.values(p.loadout).includes(id)
                  ? "已配置"
                  : ok
                    ? op("set:" + x + ":" + id, "配置")
                    : "請先換裝") +
                (x === "external" ? link("moves:" + id, "招式偏好") : ""),
            );
          }),
      )
    );
  if (k === "moves")
    return (
      schools[family(x)] +
      op("default", "重設權重") +
      "<p>偏好越高，越常選用。全數停用仍保留平擊。</p>" +
      rows(
        (j.change ? repertoire[x] : art[x].moveIds).map((id) => {
          const m = move[id];
          return line(
            m.name + " · " + m.requiredLevel + " 級",
            (techniques[id]?.effect ??
              extraMoves[id] ??
              (m.effects.length
                ? "破勢"
                : m.impactOffsetsTicks.length > 1
                  ? "連擊"
                  : "直擊")) +
              ` · 命中修正 ${m.hitBonusBp / 100}% · 內力 ${m.mpCost} · ${m.rangeMm / 1000} 公尺 · 冷卻 ${m.cooldownTicks / 20} 秒<br>` +
              (p.arts[x].level < m.requiredLevel
                ? "尚未領悟"
                : rows(
                    ["停用", "尋常", "偏好", "優先"].map((n, i) =>
                      op(
                        "weight:" + id + ":" + i,
                        n,
                        (j.weights[id] ?? 1) === i ? "primary" : "",
                      ),
                    ),
                  )),
          );
        }),
      )
    );
  return "";
}
import {
  faculty,
  gates,
  titles,
  house,
  grade,
  levelCap,
} from "../sim/school.ts";
import { clans } from "../content/north.ts";
import { ranks, limits, syllabus } from "../content/jiang.ts";
import { loc } from "../content/data.ts";
import { day } from "../sim/river.ts";
function roster(s: GameSave, i: number) {
  const j = s.book!.river!,
    f = j.halls[i],
    list = faculty(i),
    own = house(s) === i,
    r = grade(f),
    chief = own && r === 9;
  const name = (id: string) =>
    id === s.player.id ? s.player.name : (s.actors[id]?.name ?? "未定");
  const c = clans[i],
    duty = list[f.service % 6];
  return (
    link("kin:" + i, "同門") +
    link("legacy:" + i, "傳承") +
    link("arena:" + i, "大比") +
    link("relations", "恩仇") +
    line(
      c.name + " · 掌門 " + name(f.leader),
      "首席 " +
        name(f.champ) +
        (own
          ? `<p>${ranks[r]}　師承 ${name(list[f.tutor])}<br>貢獻 ${f.total} · 可用 ${f.credit} · 支持 ${f.support}<br>輪值 ${f.service} 次 · 下站 ${name(duty)}（${loc[s.actors[duty].locationId].name}）</p>` +
            (f.path ? advancement(s, i) : "") +
            button("travel:" + s.actors[duty].locationId, "引路") +
            op(
              "serve",
              s.activeTick < f.next
                ? "再候 " + Math.ceil((f.next - s.activeTick) / 20) + " 秒"
                : "當面交差" + (f.posted ? " · 雙賞" : ""),
            ) +
            scout(s, list[1]) +
            op(
              "contest",
              day(s) >= f.season
                ? "參加大比 · 找" + name(list[1])
                : chief
                  ? "加開大比"
                  : "下期 · 第" + (f.season + 1) + "日",
            ) +
            (r === 8
              ? line(
                  "親拜掌門後可接任",
                  scout(s, list[5]) +
                    op("lead:duel", "大比首席") +
                    op("lead:vote", "失德推舉 · 平事三次並解紛") +
                    op("lead:will", "指定 · 平事兩次、再守山門") +
                    (f.heir ? op("lead:inherit", "繼承遺命") : ""),
                )
              : "") +
            link("leave", "出師與辭門")
          : "") +
        `<details><summary>職位與累計貢獻</summary>${limits.map((v, t) => ranks[t] + " " + v).join(" · ")}</details>`,
    ) +
    (chief
      ? line(
          "掌門令 · 繼承人 " + name(f.nominee),
          "可當面招攬遊俠與村民。" +
            (f.path
              ? "門產 " +
                f.path.fund +
                " · 每道令耗二。" +
                op(
                  "train",
                  "弟子主修 · " +
                    ["外功", "心法", "身法", "招架"][f.path.direction],
                ) +
                (f.path.dispute ? op("mediate", "調解糾紛") : "")
              : "") +
            op("edict", "發布雙賞巡值") +
            op("permit", f.open ? "收緊傳授" : "開放藏書") +
            (f.challenger
              ? op("answer", name(f.challenger) + "提議罷免 · 消耗3500力挽")
              : "") +
            warn("abdicate", "退位"),
        )
      : "") +
    (f.path
      ? line(
          "三日大比 · 同門名次",
          f.path.ballots.map(safe).join("<br>") || "尚待開擂",
        )
      : "") +
    list
      .map((id, t) =>
        line(
          name(id) +
            " · " +
            (t === 5 && id !== f.leader ? "太上長老" : titles[t]),
          "好感 " +
            feeling(s, id).favor +
            " · 信任 " +
            feeling(s, id).trust +
            "<br>" +
            loc[s.actors[id].locationId].name +
            " · 第" +
            (6 - t) +
            "代 · " +
            temper(s, id) +
            "<br>" +
            safe(standing(s, id)) +
            (t < 5 ? " · 師承" + name(list[t + 1]) : "開派") +
            "<br>" +
            button("travel:" + s.actors[id].locationId, "引路") +
            (own && t === f.tutor + 1
              ? op(
                  "mentor:" + id,
                  "拜師 · " +
                    ranks[gates[t]] +
                    "、辦差" +
                    required[t] +
                    "次" +
                    (f.path?.fast ? " · 可破格一階" : ""),
                )
              : "") +
            (chief ? op("heir:" + id, "指定繼承") : "") +
            ["art." + c.id, ...syllabus[i]]
              .filter((a) => s.actors[id].arts[a])
              .map(
                (a) =>
                  "<br>" +
                  art[a].name +
                  " " +
                  s.actors[id].arts[a].level +
                  " 級 " +
                  (own && t <= f.tutor
                    ? op(
                        "study:" + id + ":" + a,
                        j.change
                          ? "請教 · " + lesson(s, id, a).detail
                          : "請教 · 上限" + levelCap(s, id, a),
                      )
                    : ""),
              )
              .join(""),
        ),
      )
      .join("") +
    f.bench
      .map((d) =>
        line(
          name(d.id),
          d.job +
            " · " +
            estimate(s, d.id) +
            "<br>" +
            safe(standing(s, d.id)) +
            link("person:" + d.id, "查看人物") +
            (chief
              ? ["親傳", "執事", "長老"]
                  .map((a, n) => op("office:" + d.id + ":" + n, a))
                  .join("") + op("heir:" + d.id, "傳位指定")
              : ""),
        ),
      )
      .join("")
  );
}
import { feeling, temper } from "../sim/bonds.ts";
import { close } from "../sim/game.ts";
function leave(s: GameSave) {
  const f = s.book!.river!.halls[house(s)];
  if (!f) return link("relations", "查看舊怨");
  return line(
    "離門前請三思",
    "離門後失去職權與未得傳授。所學、急信與訪門皆保留。" +
      (f.passed
        ? warn("leave:graduate", "出師，維持友好")
        : "通過考校即可出師。") +
      warn("leave:quit", "辭門，師父好感減十") +
      warn("leave:betray", "叛師，好感減八十、遭追捕、請教上限減兩級"),
  );
}
function relations(s: GameSave) {
  const j = s.book!.river!;
  return (
    (j.pursuit
      ? button(
          "travel:" + s.actors[j.pursuit].locationId,
          "前往迎戰" + s.actors[j.pursuit].name,
        )
      : "") +
    (j.injury > s.activeTick
      ? "重傷尚餘" + Math.ceil((j.injury - s.activeTick) / 20) + "秒"
      : "") +
    line(
      "江湖名望 " + j.renown,
      `叛師 ${j.rebels} 次 · 請教上限減 ${2 * j.debt} 級<br>官府懸賞 ${j.wanted * 10} 兩 · ${j.pursuit ? "遭人追捕" : "無人尋仇"}` +
        op("atone", "賑濟二十兩贖罪"),
    ) +
    clans
      .map(
        (c, i) =>
          c.name + " · " + (j.halls[i].hostile ? "敵對" : j.halls[i].support),
      )
      .join("／") +
    Object.keys(j.bonds)
      .map((id) => link("person:" + id, s.actors[id].name))
      .join("") +
    line("恩仇簿", j.change?.memories.map(safe).join("<br>") || "未結恩怨") +
    line("前塵", j.history.map(safe).join("<br>")) +
    line("故人", j.fallen.map((v) => safe(v.name)).join("、") || "無")
  );
}
function person(s: GameSave, id: string) {
  const a = s.actors[id],
    v = feeling(s, id),
    j = s.book!.river!,
    i = house(s),
    c = clans.findIndex((_, n) => faculty(n).includes(id)),
    near = close(s, id);
  return (
    line(
      a.name + " · " + temper(s, id) + " · " + estimate(s, id),
      `${c >= 0 ? clans[c].name + (i === c ? (faculty(i)[j.halls[i].tutor] === id ? " · 恩師" : " · 同門") : "") : "江湖人物"}　${v.friend ? "知己" : v.hate >= 30 ? "仇家" : ""}<br>好感 ${v.favor} · 信任 ${v.trust} · 仇恨 ${v.hate} · 敬畏 ${v.awe}<br>${safe(v.memory)}　氣血 ${a.hp}<br>${Object.keys(
        a.arts,
      )
        .map((x) => art[x].name + " " + a.arts[x].level)
        .join("、")}` + (c >= 0 ? link("hall:" + c, "師承與請教") : ""),
    ) +
    (!near
      ? button(
          s.player.locationId === a.locationId
            ? "approach:" + id
            : "travel:" + a.locationId,
          "尋訪",
        )
      : line(
          "往來",
          `<details><summary>交談 · 打聽</summary>${v.friend ? "你我既是知交，便不瞞你。" : v.hate > 10 ? "你我之間，還有甚麼可談？" : "江湖路遠，且聽一言。"}${c >= 0 ? "門中巡值每六趟可得木牌，能換三頁秘籍。" : "藥泉谷的靈芝一次可採三株，帶上紫竹筍，就能煉出回春散。"}</details>` +
            duels(s, id) +
            op("friend:" + id, "結交") +
            op("present:" + id, "贈禮三兩") +
            op("help:" + id, "代為跑腿") +
            op("rescue:" + id, "施藥救傷") +
            (i >= 0 && grade(j.halls[i]) === 9
              ? op("enlist:" + id, "招入門下")
              : ""),
        ))
  );
}
import { npc } from "../content/data.ts";
function duels(s: GameSave, id: string) {
  const j = s.book!.river!;
  if (npc[id].hostile) return "此人不受約鬥，請從當地交手。";
  const c = clans.findIndex((_, i) => faculty(i).includes(id));
  return (
    scout(s, id) +
    (j.pursuit === id ? op("settle:" + id, "迎戰追兵") : "") +
    (feeling(s, id).hate ? op("peace:" + id, "賠禮十兩") : "") +
    op("spar:" + id, "切磋") +
    op("wager:" + id + ":0", "決鬥") +
    op("wager:" + id + ":5", "賭銀五兩") +
    op("wager:" + id + ":10", "賭銀十兩") +
    warn(
      "death:" + id,
      "與" + (clans[c]?.name ?? "江湖人士") + s.actors[id].name + "死鬥",
    ) +
    "<br>"
  );
}
import { summon, regions, texts, scrollId, foes51 } from "../sim/wild.ts";
import { bag } from "../core/math.ts";
function details(s: GameSave, a: (typeof foes51)[number]) {
  const t = structuredClone(s);
  summon(t, a);
  return scout(t, a.id);
}
function wilderness(s: GameSave, k: string) {
  const j = s.book!.river!,
    p = s.player,
    i = house(s),
    here = p.locationId;
  if (k === "books")
    return (
      "<p>三頁可合一卷。重讀每日限一次，化作兩成熟練度。</p>" +
      texts
        .map((x) => {
          const n =
            bag(s).items.find((v) => v.templateId === scrollId(x))?.quantity ??
            0;
          return line(
            art[x].name + (p.arts[x] ? " · 已習" : ""),
            manuals[x] +
              `<br>殘頁 ${j.pages[x] ?? 0} · 全本 ${n}<br>` +
              (n ? op("read:" + x, p.arts[x] ? "參悟" : "研讀") : "") +
              ((j.pages[x] ?? 0) >= 3 ? op("bind:" + x, "合卷") : "") +
              (syllabus[i]?.includes(x)
                ? op("library:" + x, "藏書閣 · 貢獻1800")
                : "") +
              op("buybook:" + x, "村鎮書肆 · 28兩"),
          );
        })
        .join("")
    );
  return (
    line(
      loc[here].name + " · 懸榜",
      "已交付 " +
        j.wins +
        " 次。追查得八兩。有效過招每日最多四人，實力相近得潛能。" +
        (j.errand ? "正追查" + npc[j.errand].name : "") +
        (regions.includes(here) ? op("seek", "探尋遺跡") : ""),
    ) +
    foes51
      .filter((a) => a.place === here)
      .map((a) =>
        line(
          a.name +
            " · " +
            (a.master ? "隱士" : a.elite ? "精英" : "遊俠") +
            " " +
            a.level +
            " 級",
          art[a.drop].name +
            " · 全本 " +
            a.rate +
            "%<br>" +
            (j.cool[a.id] > s.activeTick
              ? "再候 " + Math.ceil((j.cool[a.id] - s.activeTick) / 20) + " 秒"
              : details(s, a) + op("hunt:" + a.id, "尋訪交手")) +
            (a.n < 15
              ? op("order:" + a.id, j.errand === a.id ? "撤下委託" : "接下委託")
              : ""),
        ),
      )
      .join("") +
    line(
      "各地行蹤",
      regions.map((r) => button("travel:" + r, loc[r].name)).join(""),
    )
  );
}
import { note, grades, stock, remedies, category } from "../content/goods.ts";
import { item } from "../content/data.ts";
import { pawnValue, depot, recipe } from "../sim/life.ts";
import type { ItemInstance } from "../content/types.ts";
export function useItem(i: ItemInstance, s?: GameSave) {
  const a = i.templateId,
    c = category(a);
  if (a.startsWith("item.rx")) return rxItem(+a.slice(7));
  return (
    "<p>" +
    note(a) +
    "</p>" +
    (c === 4
      ? op("read:" + texts[+a.slice(9)], "研讀")
      : c === 5
        ? link("exchange:" + i.instanceId, "兌換殘頁")
        : c === 2
          ? op("use:" + i.instanceId, "使用")
          : "") +
    (![
      "item.sword",
      "item.herb",
      "item.coat",
      "item.jade",
      "item.sash",
    ].includes(a) && c !== 5
      ? op(
          "pawn:" + i.instanceId,
          "典賣一件 · " +
            (s ? pawnValue(s, a) : Math.floor(item[a].basePrice / 2)) +
            "兩",
        ) +
        (s?.book?.river?.road && /^item\.(book|m|find)/.test(a)
          ? "野貨每日收六兩。" +
            warn("donate:" + i.instanceId, "整疊無償轉贈 ×" + i.quantity)
          : "")
      : "")
  );
}
function market(s: GameSave, k: string, x: string) {
  const j = s.book!.river!,
    b = bag(s);
  if (k === "exchange")
    return texts.map((a) => op("use:" + x + ":" + a, art[a].name)).join("");
  if (k === "store") {
    const render = (arr: ItemInstance[], v: string) =>
      arr
        .map((t) =>
          op(v + t.instanceId, item[t.templateId].name + " × " + t.quantity),
        )
        .join("");
    return depot(s)
      ? line(
          "私庫 " + j.store.length + " / 60 · 點取出",
          render(j.store, "get:"),
        ) + line("行囊 · 點存入", render(b.items, "put:"))
      : line(
          "私庫 · 六十格",
          "請走近青溪村民或白沙鎮接引師父。" +
            button("travel:loc.qingxi", "回青溪村") +
            button("travel:loc.market", "去白沙鎮"),
        );
  }
  if (k === "life")
    return (
      line(
        "採藥 " + j.gather + " · 醫術 " + j.healing + " · 煉藥 " + j.alchemy,
        "九處野地可採集。藥泉谷一次得三株藥泉芝，服藥可累積醫術。" +
          op("collect", "採集") +
          button("travel:loc.valley", "赴藥泉谷") +
          op("recipe", "學下一方 · 五兩"),
      ) +
      remedies
        .slice(0, j.learned)
        .map((n, i) =>
          line(
            n,
            note("item.pill" + i) +
              "<br>" +
              recipe(i)
                .map(
                  (id) =>
                    item[id].name +
                    " × 1（有 " +
                    b.items
                      .filter((x) => x.templateId === id)
                      .reduce((n, a) => n + a.quantity, 0) +
                    "）",
                )
                .join("、") +
              op("brew:" + i, "開爐"),
          ),
        )
        .join("")
    );
  const n = x || "1";
  return (
    line(
      "村鎮市集 · " + b.silver + " 兩",
      "限青溪村及白沙鎮。" +
        link("books", "書肆") +
        "<br>" +
        grades.map((v, i) => link("market:" + i, v)).join(""),
    ) +
    stock
      .filter((id) => !id.startsWith("item.g") || id.endsWith("q" + n))
      .map((id) =>
        line(
          item[id].name,
          note(id) + op("trade:" + id, "購買 · " + item[id].basePrice + "兩"),
        ),
      )
      .join("")
  );
}
function compare(s: GameSave, skills: GameSave["player"]["loadout"]) {
  if (
    !art[skills.external!].weaponTypes.includes(
      s.player.equipped.weapon ? "sword" : "unarmed",
    )
  )
    return art[skills.external!].weaponTypes.includes("sword")
      ? "兵器不符，請先佩劍。<br>"
      : "此武學須徒手，請先卸劍。<br>";
  const a = stats(s),
    b = stats(s, { ...s.player, loadout: skills }),
    names = [
      "氣血",
      "內力",
      "攻擊",
      "防禦",
      "命中",
      "閃避",
      "移速",
      "招架",
      "格擋",
    ];
  return (
    (Object.keys(a) as (keyof typeof a)[])
      .map((k, i) => (a[k] === b[k] ? "" : names[i] + a[k] + "→" + b[k] + " "))
      .join("") + "<br>"
  );
}
