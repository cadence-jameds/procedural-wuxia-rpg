import { sites, siteAt, type Site } from "../content/gates.ts";
import { check, R } from "../content/data.ts";
import type { GameSave } from "../content/types.ts";
import { bag, stats } from "../core/math.ts";
import { distance2 } from "../world/world.ts";
import { find } from "./finds.ts";
import { potential } from "./study.ts";
import { letter } from "./chronicle.ts";

export const jobs = [
  [
    "渡口失纜",
    "昨夜沒起風，渡船怎麼就漂走了？",
    "我對過渡船簿了，昨夜有人割纜救下游的孩子。",
  ],
  [
    "辨潮三響",
    "聽潮不靠耳力。腳下的木樁，也會報信。",
    "你腳下那一頓，恰好合了第三響。",
  ],
  [
    "崖上問掌",
    "崖上風急，先看清哪裡能落腳。",
    "你這掌收得好，連崖邊的旗都沒驚動。",
  ],
  [
    "尋回失鞘",
    "昨日一名客人走得急，留下半截劍鞘。",
    "訪客帖上的筆跡我認得，我替你把鞘送回去。",
  ],
  [
    "試劍留痕",
    "磨石上的舊痕，藏著師兄出手的路數。",
    "劍架上那一道新痕，是我方才收招慢了。",
  ],
  [
    "葦海尋舟",
    "穿過三岔口，別讓蘆花遮了眼。",
    "你尋到這葉舟，往後便知何處是歸路。",
  ],
  [
    "雪中送藥",
    "藥還溫著，送藥的人卻沒回來。",
    "那行雪印是我的。病家留我喝了碗熱湯。",
  ],
  [
    "梅下調息",
    "看梅枝怎樣卸去積雪，再來試試吐納。",
    "方才梅枝一顫，你便換了氣。好！",
  ],
  [
    "雪嶺問心",
    "山門之外，風聲會掩去腳步。",
    "過了殘橋還肯回頭看人，這一關便算過了。",
  ],
];
export const encounters: Record<
  string,
  [string, [string, string, string], [string, string, string]]
> = {
  tidehall: [
    "水尺背面刻著一個名字，與渡船簿上的故人署名一模一樣。",
    ["詢問船工", "舊渡口故事", "老渡頭那盞燈，是他一夜一夜守出來的。"],
    ["抄錄署名", "故人手記", "你抄下的那一筆，還留著他使篙的勁。"],
  ],
  tidecourt: [
    "一陣潮退，石鼓深處還有一聲回響。",
    ["拍鼓相和", "鼓譜", "你拍的那一節，我教給新來的師弟了。"],
    ["屏息靜聽", "潮聲記", "如今我也學你，聽完最後一聲才起身。"],
  ],
  reedhall: [
    "路碑缺了一角，夕陽照出幾行殘字。",
    ["拓印殘字", "山門拓本", "你拓下的那半行，原來是個地名。"],
    ["請教守門人", "守門人舊聞", "上回講到哪兒了？是了，當年山門還在河對岸。"],
  ],
  reedcourt: [
    "池底閃過一點銅光，陸苒正捲起衣袖。",
    ["撈起細看", "舊銅錢記", "那枚錢上還有個劍尖刻的小孔。"],
    ["留給弟子", "池畔約定", "依約，明年今日還在這座橋上見。"],
  ],
  plumhall: [
    "門燈漸暗，雪上的足跡一直通到牆根。",
    ["循跡追查", "雪狐見聞", "你見過的白狐，今晨又溜進了藥房。"],
    ["添一勺油", "守夜人謝語", "守夜的大叔託我謝你，那盞燈亮到天明。"],
  ],
  plumcourt: [
    "一粒黑子落在棋盤邊，殘局還差一手。",
    ["落子續局", "棋局手札", "那一手我拆了三夜，才看見角上的活路。"],
    ["袖手觀棋", "梅下對話", "你那日說等雪落盡，我還記得。"],
  ],
};
export interface Stories {
  accepted: string[];
  done: string[];
  proof: string[];
  choices: Record<string, 1 | 2>;
}
const key = (t: Site) => "p5." + t.code;
export function openStories(s: GameSave) {
  const b = s.book!;
  if (b.stories) return s;
  b.stories = { accepted: [], done: [], proof: [], choices: {} };
  for (const t of sites.filter((t) => t.stage === 2)) {
    const n = Math.floor(t.i / 3),
      a = s.actors[t.npcIds[1]],
      id = "art." + t.clan.id;
    a.arts[id] = { level: 8 + n * 4, xp: 0 };
    a.loadout.external = id;
    a.arts["art.breath"] = { level: 4 + n * 2, xp: 0 };
    a.loadout.internal = "art.breath";
    a.combatPolicy = n === 0 ? "steady" : n === 1 ? "offense" : "defense";
    if (t.clan.weapon) {
      const instanceId = "inst.p5.reed";
      bag(s, a).items.push({
        instanceId,
        templateId: "item.sword",
        quantity: 1,
        boundFlag: false,
        rolledModifiers: {},
      });
      a.equipped.weapon = instanceId;
    }
    const d = stats(s, a);
    a.mp = d.mp;
    a.hp = d.hp;
  }
  return s;
}
export function status(s: GameSave, t: Site) {
  const b = s.book!.stories!,
    g = s.book!.gates!,
    k = key(t),
    has = (i: number) => g.found.includes(t.relics[i].id);
  const proof = b.proof.includes(k),
    e = encounters[t.code],
    choice = b.choices[k];
  const surveyed = t.stage === 2 ? [0, 1, 2].some(has) : has(0) && has(1);
  return {
    k,
    proof,
    surveyed,
    ready: proof && surveyed,
    accepted: b.accepted.includes(k),
    done: b.done.includes(k),
    event: has(2) ? e : undefined,
    note: choice ? e[choice] : undefined,
  };
}
export function completion(s: GameSave, list: Site[]) {
  const states = list.map((t) => status(s, t)),
    jobs = states.filter((v) => v.done).length,
    notes = states.filter((v) => v.note).length,
    won = states[2].proof;
  const title =
    jobs === 3 &&
    notes === 2 &&
    won &&
    list.every((t) =>
      t.relics.every((r) => s.book!.gates!.found.includes(r.id)),
    )
      ? ["聽潮客", "穿葦客", "踏雪客"][list[0].i / 3]
      : "";
  return { jobs, notes, won, title };
}
import {trials} from "./rivals.ts"
export function validateStories(s: GameSave) {
  const v = s.book?.stories;
  if (v === undefined) return;
  const seen = sites.filter((t) => s.book?.gates?.seen.includes(t.id));
  check(
    v &&
      Object.keys(v).sort().join() === "accepted,choices,done,proof" &&
      [v.accepted, v.done, v.proof].every(
        (a) =>
          Array.isArray(a) &&
          a.length <= 9 &&
          new Set(a).size === a.length &&
          a.every((x) => seen.some((t) => key(t) === x)),
      ) &&
      v.choices &&
      typeof v.choices === "object" &&
      !Array.isArray(v.choices) &&
      Object.entries(v.choices).every(
        ([k, n]) =>
          [1, 2].includes(n) &&
          seen.some(
            (t) =>
              key(t) === k &&
              t.stage !== 2 &&
              s.book!.gates!.found.includes(t.relics[2].id),
          ),
      ),
    "訪門記錄有誤",
  );
  for (const t of sites) {
    const a = status(s, t),
      e = s.actors[t.npcIds[1]];
    check(
      (!a.done || (a.accepted && a.ready)) &&
        (t.stage !== 0 || !a.proof || a.surveyed),
      "委託進度不符",
    );
    if (t.stage === 2)
      check(
        e.loadout.external === "art." + t.clan.id &&
          e.arts[e.loadout.external]?.level === (s.book?.river?.road?.rules ? trials[Math.floor(t.i/3)] : 8 + 4 * Math.floor(t.i / 3)) &&
          e.loadout.internal === (s.book?.river?.road?.rules?"art.j"+Math.floor(t.i/3)+"2":"art.breath") &&
          e.arts["art.breath"]?.level === 4 + 2 * Math.floor(t.i / 3) &&
          Boolean(e.equipped.weapon) === t.clan.weapon,
        "試煉者武學有誤",
      );
  }
  const id = s.activeCombat?.actorIds[1],
    t = siteAt(s.player.locationId);
  if (!s.book?.river?.duel && id?.startsWith("p5."))
    check(
      t?.stage && id === t.npcIds[1] && s.activeCombat?.mode === "spar",
      "不可交手",
    );
}
export function story(s: GameSave, id: string) {
  const t = siteAt(s.player.locationId),
    v = s.book?.stories;
  check(t && v && s.book?.study, "請先入門");
  const a = status(s, t),
    name = jobs[t.i][0];
  if (id === t.npcIds[1]) {
    if (!t.stage && a.surveyed && !a.proof) v.proof.push(a.k);
    return;
  }
  const near = (p: { xMm: number; zMm: number }) =>
    distance2(s.player, p) <= R.world.interactionRangeMm ** 2;
  if (id === a.k + ".accept" || id === a.k + ".report") {
    check(near(s.actors[t.npcIds[0]]) && !a.done, "請走近委託人或查看行記");
    if (id.endsWith(".accept")) {
      check(!a.accepted, "已接下委託");
      v.accepted.push(a.k);
      letter(s, "接下「" + name + "」。");
    } else {
      check(a.accepted && a.ready, "尚缺線索");
      v.done.push(a.k);
      letter(s, "交付「" + name + "」，潛能 +5。");
      potential(s, 5);
    }
    return;
  }
  const n = id === a.k + ".left" ? 1 : 2;
  check(
    (n === 1 || id === a.k + ".right") &&
      near(t.relics[2]) &&
      a.event &&
      !a.note,
    "奇遇已記或距離太遠",
  );
  v.choices[a.k] = n;
  if (s.book?.river?.road) find(s, n === 1 ? 39 : 35);
  letter(s, "行記添了一頁《" + a.event[n][1] + "》。");
}
export function finishVisit(s: GameSave, outcome: string) {
  const b = s.book?.stories,
    t = siteAt(s.player.locationId);
  if (!b || !t) return false;
  const a = status(s, t),
    e = s.actors[t.npcIds[1]],
    d = stats(s, e);
  Object.assign(e, t.stops[1], { hp: d.hp, mp: d.mp });
  const win = outcome === "sparWin";
  if (!a.proof && (win || (t.stage === 1 && outcome === "sparLoss"))) {
    b.proof.push(a.k);
    if (t.stage === 2) {
      letter(s, "試煉初勝 · " + e.name + "，潛能 +8。");
      potential(s, 8);
    }
  }
  return t.stage === 2;
}
