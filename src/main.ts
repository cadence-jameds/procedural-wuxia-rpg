/// <reference types="vite/client" />
import { handbook } from "./presentation/handbook.ts";
import { job as jobInfo } from "./sim/duties.ts";
import {
  current as duty,
  objective as goalOf,
  nearGoal,
  figures,
} from "./sim/errand.ts";
import { wander } from "./sim/roaming.ts";
import { kit, rc3 } from "./sim/tonic.ts";
import { quick } from "./presentation/kit.ts";
import { filters, category } from "./content/goods.ts";
import { useItem } from "./presentation/river.ts";
import { render, safe } from "./presentation/river.ts";
import { repertoire } from "./content/scrolls.ts";
import { rc2, lesson } from "./sim/progression.ts";
import { openRiver } from "./sim/river.ts";
import { manuals } from "./content/jiang.ts";
import { levels, theme, type Channel } from "./presentation/music.ts";
import { activateRC2 } from "./sim/revision.ts";
import { assessmentRC2 } from "./content/north.ts";
import {
  depthPercent,
  quote,
  cost,
  training,
  speed,
  foundation,
  upgrade,
} from "./sim/study.ts";
import { openStories, status, jobs, completion } from "./sim/stories.ts";
import { slots } from "./presentation/pouch.ts";
import { sheet, controls, surveyPaper } from "./presentation/atlas.ts";
import { issue, flag, paper } from "./chapters.ts";
import { allPlaces, siteAt, sites, type Site } from "./content/gates.ts";
import { openGates } from "./sim/visits.ts";
import { itinerary, exits as portals } from "./world/portals.ts";
import { atlas as areas } from "./world/regions.ts";
import { guides } from "./presentation/street.ts";
import {
  expand,
  portrait,
  order,
  orderCount,
  chambers,
} from "./sim/chronicle.ts";
import {
  north,
  residents,
  clans,
  realms,
  gates,
  foes,
} from "./content/north.ts";
import { advice } from "./presentation/guide.ts";
import { frontispiece } from "./presentation/cover.ts";
import {
  C,
  R,
  art,
  loc,
  item,
  npc,
  quest,
  moves51 as move,
  check,
  fresh,
} from "./content/data.ts";
import type { ActorState, GameSave } from "./content/types.ts";
import { bag, create, stats, need } from "./core/math.ts";
import {
  equip,
  step,
  command,
  close,
  chest,
  price,
  readNews,
} from "./sim/game.ts";
import type { Input } from "./sim/game.ts";
import { rate, catchUp } from "./sim/time.ts";
import { distance2, anchor, present, point } from "./world/world.ts";
import { scene } from "./presentation/scene.ts";
import { ledger } from "./presentation/recap.ts";
import { battleScroll } from "./presentation/scroll.ts";
import { news } from "./presentation/log.ts";
import { openStore, unpack, readFile } from "./persistence/save.ts";
const $ = (id: string) => document.querySelector<HTMLElement>(id)!;
const esc = (v: unknown) =>
  String(v)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const btn = (id: string, text: string, cls = "") =>
  '<button class="' +
  cls +
  '" data-act="' +
  esc(id) +
  '">' +
  esc(text) +
  "</button>";
const block = (v: string) => '<div class="block">' + v + "</div>";
const row = (...args: string[]) =>
  '<div class="row">' + args.join("") + "</div>";
const hint = (v: string) => '<p class="hint">' + v + "</p>";
const wall = () => Date.now();
const view = scene($("#scene")),
  panel = $("#panel"),
  shade = $("#shade"),
  cover = $("#cover"),
  game = $("#game");
game.insertAdjacentHTML("beforeend", '<div id="quick"></div>');
let hasOriginal = false,
  has54 = false,
  has53 = false,
  has52 = false,
  has51 = false,
  hasRC1 = false;
let store: Awaited<ReturnType<typeof openStore>>,
  s = fresh(),
  revision = 0,
  playing = false,
  paused = false,
  hidden = document.hidden,
  busy = false,
  failed = false;
let page = "",
  last = performance.now(),
  lag = 0,
  lastSave = last,
  toastTimer = 0,
  selected = "",
  joy = [0, 0];
const keys = new Set<string>();
const attrs = {
  strength: "臂力",
  constitution: "根骨",
  agility: "身法",
  insight: "悟性",
  resolve: "心性",
  fortune: "福緣",
};
const policies = { steady: "穩健", offense: "進攻", defense: "保守" };
const navigation = [
  ["map", "地圖", "M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2zM9 3v16m6-14v16"],
  [
    "arts",
    "武學",
    "M12 6Q7 3 2 4v15q5-1 10 2 5-3 10-2V4q-5-1-10 2v15M5 9l4 1m6 0 4-1",
  ],
  [
    "bag",
    "行囊",
    "M6 8h12l3 10q0 3-9 3t-9-3zM8 8l-2-5 6 2 6-2-2 5M8 12h8m-4-2v6",
  ],
  [
    "tasks",
    "委託",
    "M6 3h14v15H6zM6 3q-4 1-2 5h2M6 18q-4 2 0 3h12M10 8h6m-6 5h4",
  ],
  ["news", "江湖", "M3 5h18v14H3zM3 5l9 8 9-8M3 19l6-8m12 8-6-8"],
  [
    "settings",
    "設定",
    "M3 6h5m4 0h9M3 12h10m4 0h4M3 18h5m4 0h9M8 4h4v4H8zM13 10h4v4h-4zM8 16h4v4H8z",
  ],
];
$("nav").innerHTML = navigation
  .map(
    ([id, label, d]) =>
      '<button data-act="' +
      id +
      '"><svg viewBox="0 0 24 24"><path d="' +
      d +
      '"/></svg>' +
      label +
      "</button>",
  )
  .join("");
function decision(question: string, yes: string) {
  const box = document.createElement("dialog");
  box.innerHTML = `<form method="dialog"><h3>${esc(question)}</h3><div class="row"><button value="stay" autofocus>返回</button><button value="yes" class="red">${esc(yes)}</button></div></form>`;
  document.body.append(box);
  return new Promise<boolean>((resolve) => {
    box.onclose = () => {
      box.remove();
      resolve(box.returnValue === "yes");
    };
    box.showModal();
  });
}
function notify(msg: string) {
  if (msg === "已保存" && (page === "arts" || page === "bag")) return;
  const el = $("#toast");
  el.textContent = msg;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => (el.hidden = true), 2700);
}
// Restore the originating list and scroll position without re-entering the game.
const trail: {
  page: "summary" | "news" | "map" | "log" | "tasks" | "visits";
  top: number;
  paused: boolean;
}[] = [];
function rememberList() {
  if (
    page === "summary" ||
    page === "news" ||
    page === "map" ||
    page === "tasks" ||
    page === "log" ||
    page === "visits"
  )
    trail.push({ page, top: $("article").scrollTop, paused });
}
function returnLabel() {
  return {
    summary: "返回歸來摘要",
    news: "返回江湖紀事",
    map: "返回輿圖",
    tasks: "返回委託",
    log: "返回行記",
    visits: "返回訪門",
  }[trail.at(-1)!.page];
}
let folio = "",
  sheets: { path: string; top: number }[] = [];
function riverPage() {
  const q = s.book!.river!,
    route = folio.split(":")[0];
  const titles: Record<string, string> = {
    kit: "隨身藥囊",
    rx: "藥鋪與丹房",
    encounter: "狹路相逢",
    jobs: "師門差帖",
    relics: "遺珍簿",
    life: "藥泉方箋",
    hall: "師門名冊",
    person: "江湖往來",
    store: "個人倉庫",
    relations: "恩怨簿",
    books: "秘籍收藏",
    field: "野外探訪",
    market: "村鎮市集",
    slot: "更換武學",
    moves: "招式偏好",
    sets: "武學譜",
    leave: "辭門",
  };
  show(
    "river",
    titles[route] ?? "江湖恩仇",
    (q.notice && route !== "encounter"
      ? '<p class="seal">' + safe(q.notice) + "</p>"
      : "") + render(s, folio),
  );
}
function back() {
  if (page === "river" && sheets.length) {
    const v = sheets.pop()!;
    if (v.path.startsWith("@")) {
      const q = v.path.slice(1);
      if (q === "npc") person(selected);
      else if (q === "news") gazette();
      else if (q) void act(q);
      else hide();
    } else {
      folio = v.path;
      riverPage();
    }
    $("article").scrollTop = v.top;
    return;
  }

  if (page === "paper" && paperParent) return settings();
  const parent = trail.pop();
  if (!parent) return hide();
  paused = parent.paused;
  if (parent.page === "summary") summary();
  else if (parent.page === "news") gazette();
  else if (parent.page === "visits") visits();
  else void act(parent.page);
  $("article").scrollTop = parent.top;
}
function hide() {
  trail.length = 0;
  shade.hidden = true;
  page = "";
  paused = false;
  last = performance.now();
}
function show(
  name: string,
  title: string,
  html: string,
  locked = false,
  mount?: () => void,
) {
  if (page !== name) $("#toast").hidden = true;
  keys.clear();
  joy = [0, 0];
  const top = page === name ? $("article").scrollTop : 0;
  page = name;
  shade.dataset.page = name;
  shade.hidden = false;
  $("#bar h2").textContent = title;
  const dismiss = $("#bar button");
  dismiss.hidden = locked;
  dismiss.textContent = trail.length ? "←" : "×";
  dismiss.setAttribute("aria-label", trail.length ? returnLabel() : "關閉");
  if (
    (name === "river" && sheets.length) ||
    (name === "paper" && paperParent)
  ) {
    dismiss.textContent = "←";
    dismiss.setAttribute("aria-label", "返回上一頁");
  }
  panel.innerHTML =
    (playing &&
    s.book?.river &&
    ["npc", "settings", "news", "bag", "explore"].includes(name)
      ? btn(
          "river:" + (name === "npc" ? "person:" + selected : "home"),
          name === "npc" ? "江湖往來 · 查看人物" : "江湖恩仇",
        )
      : "") +
    (playing && name === "npc" && duty(s) && close(s, selected)
      ? btn("inquire", "打聽差帖線索")
      : "") +
    html;
  mount?.();
  $("article").scrollTop = top;
}
let paperParent = false;
function paperLink() {
  return btn("paper:0", "江湖邸報", flag("read") ? "" : "unread");
}
function home() {
  playing = false;
  view.score.change("title");
  cover.hidden = false;
  game.hidden = true;
  hide();
  const actions = [
    revision ? btn("continue", "繼續行旅", "chosen") : "",
    btn("new", revision ? "另起新篇" : "初入江湖", revision ? "" : "chosen"),
    btn("import", "匯入存檔"),
    revision ? btn("export", "匯出存檔") : "",
    paperLink(),
    btn("settings", "遊戲設定"),
  ];
  cover.innerHTML =
    '<canvas aria-hidden="true"></canvas><div class="rills"></div><h1>青溪行記</h1><small class="edition">' +
    esc(issue.version) +
    `</small><div class="front ${issue.theme.ornament}" style="--chapter:${issue.theme.ink}"><div class="chapter">${issue.chapterTitle}</div><div class="poem">${issue.chapterPoem}</div>` +
    actions.join("") +
    "</div>" +
    (flag("intro")
      ? ""
      : `<aside id="prologue"><strong>${issue.chapterSubtitle}　${issue.chapterTitle}</strong><p>${issue.highlights}</p>${btn("paper:0", "查看詳情") + btn("skip", "進入江湖", "primary")}</aside>`);
  flag("intro", true);
  paintCover();
}
function paintCover() {
  const canvas = cover.querySelector("canvas");
  if (canvas && !cover.hidden) frontispiece(canvas);
}
let resizeTimer = 0;
window.addEventListener("resize", () => {
  clearTimeout(resizeTimer);
  resizeTimer = window.setTimeout(paintCover, 100);
});
import { family as lineage } from "./content/scrolls.ts";
import { stance } from "./sim/momentum.ts";
import { scout } from "./presentation/scout.ts";
function postureText(a: ActorState) {
  const v = stance(s, a),
    now = s.activeTick;
  if (!v || !s.activeCombat) return "";
  const fx = a === s.player ? s.book!.river!.road?.fx : undefined;
  const status =
    v.freeze > now
      ? "寒封"
      : fx?.[0]
        ? "中毒"
        : fx?.[1]
          ? "遲滯"
          : fx?.[2]
            ? "恍惚"
            : a.statuses.some((x) => x.kind === "stun" && x.expiresTick > now)
              ? "暈眩"
              : a.mp < 5
                ? "氣竭"
                : v.echo > now
                  ? "反擊"
                  : "";
  return (
    status +
    " " +
    ["浪勢", "劍勢", "寒氣", "拳意"][lineage(a.loadout.external ?? "")] +
    " " +
    v.n +
    "/4"
  );
}
function vital(a: ActorState) {
  const d = stats(s, a);
  const line = (text: string, k: "hp" | "mp") =>
    "<div>" +
    text +
    ' <meter class="' +
    k +
    '" value="' +
    a[k] +
    '" max="' +
    d[k] +
    '"></meter>' +
    a[k] +
    " / " +
    d[k] +
    "</div>";
  return (
    "<b>" +
    esc(a.name) +
    "<small>" +
    (postureText(a) ||
      (a.hp * 4 < d.hp
        ? "重傷"
        : a.hp * 2 < d.hp
          ? "負傷"
          : a === s.player
            ? realms[a.realm]
            : npc[a.id].hostile
              ? "敵手"
              : siteAt(a.locationId)?.stage === 2
                ? "試煉"
                : "切磋")) +
    "</small></b>" +
    line("氣血", "hp") +
    line("內力", "mp")
  );
}
// Keep the active touch targets mounted while the medicine timers count down.
function refreshQuick(html: string) {
  const bar = $("#quick");
  if (bar.dataset.html === html) return;
  const template = document.createElement("template");
  template.innerHTML = html;
  const buttons = Array.from(template.content.children);
  if (
    buttons.length !== bar.children.length ||
    buttons.some(
      (next, i) =>
        next.tagName !== bar.children[i].tagName ||
        next.getAttribute("data-act") !==
          bar.children[i].getAttribute("data-act"),
    )
  )
    return set(bar, html);
  bar.dataset.html = html;
  buttons.forEach((next, i) => {
    const prev = bar.children[i];
    if (next.innerHTML !== prev.innerHTML) prev.innerHTML = next.innerHTML;
    for (const key of ["disabled", "aria-label"]) {
      const val = next.getAttribute(key);
      if (val === null) prev.removeAttribute(key);
      else prev.setAttribute(key, val);
    }
  });
}
function set(el: HTMLElement, html: string) {
  if (el.dataset.html !== html) {
    el.dataset.html = html;
    el.innerHTML = html;
  }
}
const herbage = () => s.worldDeltas.some((d) => d.id === "chest.qingxi");
const nearList = () =>
  Object.values(npc).filter(
    (n) =>
      present(s, n.id) && distance2(s.player, s.actors[n.id]) <= 15000 ** 2,
  );
function pendingDrop() {
  return s.worldDeltas.find(
    (d) =>
      d.id.startsWith("drop.") &&
      d.value &&
      s.actors[
        (
          {
            "item.herb": "npc.bandit",
            "item.coat": "npc.ridge",
            "item.jade": "npc.cavern",
            "item.sash": "npc.summit",
          } as Record<string, string>
        )[d.targetId]
      ]?.locationId === s.player.locationId,
  );
}
const duel = ledger();
const scrollFeed = battleScroll(game);
function hud() {
  const p = s.player,
    b = s.activeCombat,
    a = s.offlineActivity,
    m = s.movement[p.id];
  refreshQuick(kit(s) && !a ? quick(s) : "");
  set($("#hero"), vital(p));
  set(
    $("#where"),
    loc[p.locationId].name +
      " · " +
      ["晨", "晝", "暮", "夜"][
        Math.floor((s.activeTick % R.world.dayTicks) / (R.world.dayTicks / 4))
      ],
  );
  $("#enemy").hidden = !b;
  if (game.classList.contains("duel") !== !!b)
    game.classList.toggle("duel", !!b);
  if (b) set($("#enemy"), vital(s.actors[b.actorIds[1]]));
  $("#pad").hidden = !!b || !!a;
  const nearby = nearList();
  set(
    $("#actions"),
    b
      ? btn(
          "retreat",
          s.book?.river?.duel?.mode === "death" ? "告饒" : "撤退",
          "red",
        )
      : a
        ? btn(
            "arts",
            (a.kind === "training" ? "閉關" : "打坐") +
              " · " +
              Math.floor(a.elapsedEligibleMs / 1000) +
              " 秒",
          ) + btn("stop", "停止修練")
        : m
          ? btn("halt", s.book?.destination ? "停止引路" : "停步")
          : (nearGoal(s)
              ? btn(
                  "duty",
                  duty(s)?.done ? "交差" : "師門 · " + goalOf(s)!.name,
                  "chosen",
                )
              : "") +
            (north.some((l) => l.id === p.locationId) &&
            distance2(p, anchor(p.locationId)) < 8500 ** 2
              ? btn("explore", "探查此地")
              : "") +
            (siteAt(p.locationId)
              ?.relics.filter(
                (r) => distance2(r, p) <= R.world.interactionRangeMm ** 2,
              )
              .map((r) => btn("find:" + r.id, "調查" + r.name, "chosen"))
              .join("") ?? "") +
            portals(p.locationId)
              .filter((g) => distance2(p, g) < 5000 ** 2)
              .map((g) => btn("travel:" + g.id, "前往" + loc[g.id].name))
              .join("") +
            nearby
              .map((n) =>
                btn("npc:" + n.id, "與" + s.actors[n.id].name + "交談"),
              )
              .join("") +
            (!herbage() && distance2(p, chest) < 10000 ** 2
              ? btn("chest", "開啟木箱")
              : "") +
            (pendingDrop() ? btn("collect", "拾取遺落物") : "") +
            (siteAt(p.locationId)
              ? btn("visits", "訪門")
              : btn("arts", "修練")),
  );
  trackHUD();
  const log = $("#log div");
  const caption = $("#log button"),
    captionText = b
      ? "戰報"
      : game.classList.contains("reading")
        ? "戰果"
        : "行記";
  if (caption.textContent !== captionText) caption.textContent = captionText;
  const period = ["dawn", "day", "dusk", "night"][
    Math.floor((s.activeTick % R.world.dayTicks) / (R.world.dayTicks / 4))
  ];
  if (document.body.dataset.hour !== period)
    document.body.dataset.hour = period;
  if (scrollFeed.show(s)) return;
  const recent = s.journal.at(-1);
  const lines =
    recent?.category === "combat" &&
    recent.activeTick != null &&
    s.activeTick - recent.activeTick < 90
      ? recent.params.text
      : "";
  const line = b
    ? lines || "已交手。雙方正試探彼此步法。"
    : a
      ? "靜心運功中，離開後仍會有限結算。"
      : m
        ? s.book?.destination
          ? "前往" + loc[s.book.destination].name + " · 靠近傳送點自動換區"
          : "點地面可改道，靠近金色陣紋即可傳送"
        : lines || gateHint(p.locationId) || advice(s);
  if (log.textContent !== line) {
    log.textContent = line;
    log.scrollTop = 0;
  }
}
function bulletin(id: string) {
  const t = siteAt(id);
  if (t) return t.view + "。" + record(t);
  const place = north.find((l) => l.id === id);
  if (place) {
    const a = s.actors[place.npcIds[0]];
    return a.alive
      ? place.safe
        ? portrait(s.worldSeed, a.id).clan.name + " · " + a.name + "在此授藝。"
        : a.name + "盤踞此地。"
      : "已通過試煉。";
  }
  const r = s.regionEvents;
  return id === "loc.school"
    ? r.notice
      ? "招徒公告有效，可向程師父詢問竹林調查。"
      : "程師父在館授藝。"
    : id === "loc.bamboo"
      ? "竹林威脅 " +
        r.threatByLocation[id] +
        " / 3，山匪" +
        (s.actors["npc.bandit"].alive ? "仍在。" : "已敗。")
      : (r.visitor ? "行腳商人到訪。" : "村民照看商店。") +
        "青葉草庫存 " +
        s.shops["shop.qingxi"].stock[1].qty +
        "。";
}
function newsList(latest = false) {
  const ids = s.lastSummary?.eventIds ?? [];
  let events = s.eventJournal.slice().reverse();
  if (latest)
    events = events
      .filter((e) => ids.includes(e.eventId))
      .sort(
        (a, b) => Number(b.status === "active") - Number(a.status === "active"),
      )
      .slice(0, R.jianghu.summaryLimit);
  return (
    events
      .map((e) =>
        block(
          hint(
            (e.status === "history" ? "史料 · " : "") +
              (e.read ? "已讀" : "未讀") +
              " · " +
              loc[e.locationId].name +
              " · 第 " +
              e.slot +
              " 期",
          ) +
            "<p>" +
            esc(news(e)) +
            "</p>" +
            btn("read:" + e.eventId, "查看當地現況"),
        ),
      )
      .join("") || "<p>暫無重大變動。</p>" + hint(bulletin(s.player.locationId))
  );
}
function summary() {
  const q = s.lastSummary!,
    p = s.player,
    d = stats(s);
  paused = true;
  show(
    "summary",
    "歸來 · 江湖消息",
    block(
      "<p>氣血 +" +
        q.hpGain +
        "　" +
        p.hp +
        "/" +
        d.hp +
        "</p><p>內力 +" +
        q.mpGain +
        "　" +
        p.mp +
        "/" +
        d.mp +
        "</p>" +
        q.trainingGains
          .map(
            (x) =>
              "<p>" +
              art[x.artId].name +
              " +" +
              x.xpGain +
              " 熟練度　" +
              x.levelBefore +
              " → " +
              x.levelAfter +
              " 級" +
              (x.stopReason
                ? "　" +
                  {
                    cap: "已圓滿",
                    duration: "本次閉關已滿八小時",
                    gate: "已達門檻",
                    full: "已滿",
                  }[x.stopReason]
                : "") +
              "</p>",
          )
          .join("") +
        (q.clockWarning ? "<b>時鐘倒退，未重複結算。</b>" : "") +
        hint(
          "離開 " +
            Math.floor(q.actualElapsedMs / 1000) +
            " 秒，推進 " +
            q.slotsProcessed +
            " 個江湖時槽。",
        ),
    ) +
      newsList(true) +
      (trail.length
        ? btn("close", returnLabel(), "primary")
        : (q.eventIds.length > R.jianghu.summaryLimit
            ? btn("news", "查閱全部紀事")
            : "") +
          btn("close", s.activeCombat ? "繼續交手" : "繼續行旅", "primary")),
    !trail.length,
  );
}
const adviceSafe = () => esc(advice(s));
// Undefined is a new pack. Once a selected instance disappears, don't
// redirect its action to the stack that took its place.
let picked: string | undefined;
function clearMissing() {
  if (picked && !bag(s).items.some((i) => i.instanceId === picked)) picked = "";
}

const itemName = (id: string | null) => {
  const i = bag(s).items.find((i) => i.instanceId === id);
  return i ? item[i.templateId].name : "未裝備";
};
function compare(slot: keyof ActorState["equipped"], id: string | null) {
  const actor = structuredClone(s.player),
    before = stats(s);
  try {
    equip({ ...s, player: actor }, slot, id);
  } catch {
    return hint("先向程師父學會流雲劍法，方可佩劍。");
  }
  const after = stats(s, actor);
  const names = {
    atk: "攻擊",
    defense: "防禦",
    accuracy: "命中",
    evasion: "閃避",
    speed: "移速",
    guard: "招架",
    block: "格擋",
    hp: "氣血",
    mp: "內力",
  };
  const changes = Object.keys(names)
    .map((k) => {
      const key = k as keyof typeof names,
        d = after[key] - before[key],
        scale = k === "speed" ? 1000 : 1;
      return d
        ? `<div>${names[key]}　${before[key] / scale} → ${after[key] / scale} <b class="${d > 0 ? "gain" : "loss"}">（${d > 0 ? "+" : ""}${d / scale}）</b></div>`
        : "";
    })
    .join("");
  const style = (p: ActorState) =>
    (p.equipped.weapon ? "持劍 · " : "徒手 · ") + art[p.loadout.external!].name;
  return `<div class="compare">${itemName(s.player.equipped[slot])} → ${itemName(id)}${changes || "<div>戰力不變</div>"}${slot === "weapon" ? "<div>" + style(s.player) + " → " + style(actor) + "</div>" : ""}</div>`;
}
let bagFilter = 0;
function character() {
  const p = s.player,
    d = stats(s),
    b = bag(s);
  clearMissing();
  if (picked === undefined && b.items.length)
    picked = (b.items.find((i) => item[i.templateId].equipSlot) ?? b.items[0])
      .instanceId;
  const i = b.items.find(
    (x) =>
      x.instanceId === picked &&
      (!bagFilter || category(x.templateId) === bagFilter),
  );
  const worn = i && Object.values(p.equipped).includes(i.instanceId);
  const scroll = panel.querySelector(".slots")?.scrollTop ?? 0;
  const slot = i && item[i.templateId].equipSlot;
  show(
    "bag",
    "人物 · 行囊",
    block(
      "<b>" +
        esc(p.name) +
        "　" +
        b.silver +
        " 銀</b><h3>基本屬性</h3><div class=attr>" +
        Object.entries(attrs)
          .map(
            ([k, v]) =>
              "<span>" +
              v +
              " " +
              p.attributes[k as keyof typeof attrs] +
              "</span>",
          )
          .join("") +
        "</div><h3>戰鬥能力</h3>" +
        hint(
          "攻擊 " +
            d.atk +
            "　防禦 " +
            d.defense +
            "　命中 " +
            d.accuracy +
            "　閃避 " +
            d.evasion +
            "　移速 " +
            d.speed / 1000 +
            " m/s",
        ),
    ) +
      block(
        "<b>" +
          realms[p.realm] +
          "</b>　" +
          (s.book?.teacher
            ? "師承 " + s.actors[s.book.teacher].name
            : "尚未拜師"),
      ) +
      "<h3>目前裝備</h3>" +
      hint(
        Object.values(p.equipped).filter(Boolean).map(itemName).join("　") ||
          "一身布衣，尚未裝備。",
      ) +
      "<h3>隨身行囊　" +
      b.items.length +
      "/" +
      R.character.inventorySlots +
      "</h3>" +
      (s.book?.river
        ? row(
            ...filters.map((v, n) =>
              btn("filter:" + n, v, bagFilter === n ? "primary" : "").replace(
                "<button",
                '<button aria-label="篩選' + v + '"',
              ),
            ),
          )
        : "") +
      slots(s, picked ?? "", bagFilter) +
      '<div class="picked" aria-live="polite">' +
      (i
        ? (item[i.templateId].equipSlot
            ? btn("wear:" + i.instanceId, worn ? "卸下" : "裝備", "primary")
            : "") +
          "<b>" +
          item[i.templateId].name +
          " × " +
          i.quantity +
          (worn ? " · 裝備中" : "") +
          "</b>" +
          (slot ? compare(slot, worn ? null : i.instanceId) : "") +
          (s.book?.river ? useItem(i, s) : "")
        : hint(
            b.items.length
              ? "點選格子查看物品。"
              : "行囊尚空。可找青溪村民購買木劍。",
          )) +
      "</div>" +
      hint(adviceSafe()),
  );
  $(".slots").scrollTop = scroll;
}
function forecast(id: string) {
  const a = s.offlineActivity,
    f = foundation(s, id),
    v = s.player.arts[id];
  if (v.level === 100) return hint(f.name + " · 已臻圓滿");
  if (!loc[s.player.locationId].safe) return hint(f.name + " · 此地不宜閉關");
  const ms =
    R.training.capMs - (a?.targetArtId === id ? a.elapsedEligibleMs : 0);
  const q = training(s, id, ms),
    seconds = Math.ceil(q.eta / 1000);
  return hint(
    f.name +
      "取自" +
      f.source +
      " " +
      f.level +
      " 級<br>悟性倍率 " +
      (100 + (s.player.attributes.insight - 10) * 2.5) +
      "% · 場所倍率 " +
      loc[s.player.locationId].trainingPlaceBp / 100 +
      "%<br>每秒 " +
      (speed(s, id) / 1e5).toFixed(5) +
      (s.book?.study?.edition === 2
        ? "<br>深修倍率 " +
          depthPercent(v.level) +
          "% · 本輪尚餘 " +
          Math.floor(ms / 3600000) +
          " 時 " +
          Math.floor((ms / 60000) % 60) +
          " 分 " +
          Math.floor((ms / 1000) % 60) +
          " 秒"
        : "") +
      "<br>" +
      (v.level >= art[id].levelGate
        ? "已達修煉門檻"
        : q.level === v.level
          ? "升至 " +
            (v.level + 1) +
            " 級約需 " +
            Math.ceil(seconds / 60) +
            " 分。本輪無法升級，尚差 " +
            (cost(v.level) - q.xp - q.fraction / 1e8).toFixed(5) +
            " 點"
          : "約 " +
            Math.floor(seconds / 60) +
            " 分 " +
            (seconds % 60) +
            " 秒升至 " +
            (v.level + 1) +
            " 級") +
      " · 本輪可達 " +
      q.level +
      " 級",
  );
}
function lessons(teacher: string) {
  const v = s.book?.study;
  if (!v) return "";
  const html = Object.keys(s.player.arts)
    .map((id) => {
      const q = quote(s, id);
      if (
        s.book?.river?.change &&
        q.teacher === teacher &&
        s.actors[teacher].arts[id]
      ) {
        const l = lesson(s, teacher, id);
        return block(
          l.detail +
            (!q.compatible
              ? hint("兵器不符")
              : !l.reason && q.eligible
                ? row(
                    btn("lesson:once." + id, "請教一次"),
                    btn("lesson:up." + id, "請教至下一級 · " + l.count + " 點"),
                  )
                : ""),
        );
      }
      if (
        q.teacher !== teacher ||
        !q.eligible ||
        s.player.arts[id].level >= art[id].levelGate
      )
        return "";
      return block(
        "<b>" +
          art[id].name +
          "</b> · 每點添 " +
          q.gain +
          " 熟練" +
          (q.compatible
            ? row(
                btn("lesson:once." + id, "請教一次 · 1 點"),
                btn("lesson:up." + id, "請教至下一級 · " + q.count + " 點"),
              )
            : hint("請先" + (s.player.equipped.weapon ? "卸劍" : "佩劍"))),
      );
    })
    .join("");
  return html ? hint("向師父請益 · 潛能 " + v.potential) + html : "";
}

let artTab = 0;
const kinds = {
  external: "外功",
  internal: "內功",
  lightness: "輕功",
  guard: "招架",
};
const notes: Record<string, string> = {
  palm: "掌隨步走，近身發勁。",
  sword: "劍勢如雲，隨身法流轉。",
  step: "腳下輕靈，便於閃避來招。",
  guard: "沉肩守中，借力卸招。",
  breath: "調息行氣，增厚內力。",
  tide: "掌勁如潮，層層相疊，克制照雪掌。",
  reed: "劍走蘆間，輕捷多變，克制疊浪掌。",
  plum: "掌影紛落，虛實交錯，克制秋葦劍法。",
};
function arts() {
  const p = s.player,
    a = s.offlineActivity,
    study = s.book?.study,
    ids = Object.keys(p.arts);
  const name = (id: string) => art[id].name + "　" + p.arts[id].level + " 級";
  const weapon = (id: string) =>
    art[id].category === "external"
      ? art[id].weaponTypes.includes("sword")
        ? "須佩劍"
        : "須徒手"
      : "";
  function progress(id: string) {
    const v = p.arts[id],
      full = v.level === 100,
      max = full ? 1 : (study ? cost : need)(v.level);
    const value = full ? 1 : v.xp + (study?.fractions[id] ?? 0) / 1e8;
    return (
      `<progress aria-label="熟練度" value="${value}" max="${max}"></progress>` +
      hint(
        full
          ? "圓滿 · 100%"
          : `熟練度 ${+value.toFixed(5)} / ${max}　${Math.floor((value / max) * 1000) / 10}%`,
      )
    );
  }
  const options = (id: string) =>
    a
      ? ""
      : row(
          art[id].category === "external" && p.loadout.external !== id
            ? btn("style:" + id, "主修")
            : "",
          id === "art.breath"
            ? btn("inner", p.loadout.internal ? "卸下內功" : "配置內功")
            : "",
        );
  const rest = a
    ? block(
        "<b>" +
          (a.targetArtId ? art[a.targetArtId].name + " · 閉關中" : "打坐中") +
          "</b>" +
          hint(
            '已用 <span id="elapsed">' +
              Math.floor(a.elapsedEligibleMs / 1000) +
              "</span> 秒 · 上限 " +
              a.maxDurationMs / 3600000 +
              " 小時",
          ) +
          btn("stop", "停止修練", "red"),
      )
    : btn("meditate", "打坐 · 內力 +" + rate(s, null) / 1000 + " / 秒");
  function train(id: string) {
    return block(
      "<b>" +
        name(id) +
        "</b>" +
        progress(id) +
        (study ? forecast(id) : "") +
        (!a && loc[p.locationId].safe && p.arts[id].level < art[id].levelGate
          ? btn("train:" + id, "閉關修煉", "primary")
          : ""),
    );
  }
  const config = () =>
    (s.book?.river ? btn("river:sets", "武學譜 · 三組配置") : "") +
    Object.entries(kinds)
      .map(([key, label]) => {
        const id = p.loadout[key as keyof typeof kinds];
        return block(
          `<span class="seal">${label}</span><b>${id ? name(id) : "未配置"}</b> ${id ? weapon(id) : ""}` +
            (s.book?.river ? btn("river:slot:" + key, "更換" + label) : "") +
            (key === "internal" && p.arts["art.breath"]
              ? options("art.breath")
              : ""),
        );
      })
      .join("") +
    hint("可在已習武學更換主修。佩劍、卸劍時會切換外功。") +
    "<b>戰前策略</b>" +
    row(
      ...Object.entries(policies).map(([id, v]) =>
        btn("policy:" + id, v, p.combatPolicy === id ? "primary" : ""),
      ),
    ) +
    rest +
    (gates[p.realm]
      ? hint(
          "下境 · " +
            realms[p.realm + 1] +
            "　外功 " +
            gates[p.realm][0] +
            "　內功 " +
            gates[p.realm][1] +
            "　勝過 " +
            Math.max(0, p.realm - 1) +
            " 位北境敵手",
        ) + btn("realm", "突破境界")
      : "<b>一代宗師</b>");
  const learned = () =>
    Object.entries(kinds)
      .map(([key, label]) =>
        ids
          .filter((id) => art[id].category === key)
          .map((id) => {
            const clan = clans.find(
                (c) => "art." + c.id === id || c.id === art[id].schoolId,
              ),
              source = clan
                ? clan.name + " · " + s.actors[clan.teacher].name
                : manuals[id]
                  ? "江湖散傳"
                  : "雲松武館";
            return `<details class="folio"><summary>${label}　${name(id)} ${Object.values(p.loadout).includes(id) ? "· 已配置" : ""}</summary>${source}　${weapon(id)}${hint(manuals[id] ?? notes[id.slice(4)])}${progress(id)}${(repertoire[id] ?? art[id].moveIds).map((m) => move[m].name + (move[m].requiredLevel > p.arts[id].level ? "（" + move[m].requiredLevel + " 級開啟）" : "")).join("、")}${id === "art.breath" ? "" : options(id)}</details>`;
          })
          .join(""),
      )
      .join("");
  const bases = () =>
    ["掌法", "劍法", "招架", "輕功", "內功"]
      .map((label) => {
        const f = ids
          .map((id) => foundation(s, id))
          .find((x) => x.name === "基本" + label);
        return block(
          "<b>基本" +
            label +
            "</b>　" +
            (f ? f.level + " 級 · 取自" + f.source : "尚未習得"),
        );
      })
      .join("") +
    hint("以同系最高等級為準。修習較低階的同系武學時，可加快進境。");
  const practice = () =>
    hint(
      "潛能 " +
        (study?.potential ?? 0) +
        " / 9999 · 可向程師父或本門師父請教。",
    ) +
    rest +
    (a?.targetArtId ? train(a.targetArtId) : ids.map(train).join("")) +
    hint("請在安全處閉關。每輪至多八小時，離線仍可修煉。");
  show(
    "arts",
    "武學",
    tabs("manual", ["武學配置", "已習武學", "基本功", "修煉"], artTab) +
      [config, learned, bases, practice][artTab](),
  );
}
const pFavor = (id: string) => s.player.relationships[id] ?? 0;
function person(id: string) {
  if (s.book?.river?.visitors.includes(id)) {
    selected = id;
    hide();
    void act("river:person:" + id);
    return;
  }
  selected = id;
  const a = s.actors[id],
    d = stats(s, a),
    n = npc[id],
    closeBy = close(s, id);
  const t = siteAt(a.locationId);
  if (t) return gatePerson(t, id);
  const talk: Record<string, string> = {
    "npc.master": "劍起如雲，氣沉如泉。你想先學哪一門？",
    "npc.villager": "往南是雲松武館，往東是聽竹林。先備一把木劍再去拜師吧。",
    "npc.bandit": "竹影深處傳來一聲冷笑。「過路，先過我這一關。」",
    "npc.merchant": "山路難走，這趟只帶了些藥材。",
  };
  if (residents.includes(id)) {
    const person = portrait(s.worldSeed, id),
      b = s.book!,
      master = person.clan.teacher === id;
    const favour = pFavor(id);
    const bonds = Object.entries(s.npcStates[id].relations)
      .map(([key, val]) => esc(s.actors[key]?.name ?? "舊識") + " " + val)
      .join("　");
    return show(
      "npc",
      a.name,
      scout(s, id) +
        block(
          "<b>" +
            person.clan.name +
            " · " +
            person.temper +
            "</b><p>" +
            person.past +
            "。</p>" +
            hint(
              "氣血 " +
                a.hp +
                "/" +
                d.hp +
                "　攻 " +
                d.atk +
                "　防禦 " +
                d.defense +
                "　交情 " +
                favour +
                "　" +
                bonds,
            ),
        ) +
        (!closeBy
          ? btn("approach:" + id, "走近交談")
          : n.hostile
            ? btn("battle:fight", "交手", "red")
            : (master
                ? block(
                    "本門傳承 · " +
                      person.clan.style +
                      "，二級後可接「" +
                      person.clan.finish +
                      "」。" +
                      (b.teacher === id
                        ? b.heir
                          ? hint(
                              "考校每日首勝另計。首次及距上次正課三小時後，外功與內功各得當級 " +
                                assessmentRC2.externalPercent +
                                "%、" +
                                assessmentRC2.innerPercent +
                                "% 熟練度。期間複習只得八分之一。",
                            ) +
                            ((b.study?.examDay ?? b.sparDay) ===
                            Math.floor(s.activeTick / R.world.dayTicks)
                              ? hint("今日已通過考校。")
                              : btn("exam", "師門考校", "primary"))
                          : hint("完成兩封急信後回來。") +
                            btn("north:inherit", "求授真傳")
                        : !b.teacher
                          ? hint("只能選一位師父。拜門同授靜泉心法。") +
                            btn(
                              "north:join." + id,
                              "拜入" + person.clan.name,
                              "primary",
                            )
                          : "你已有師承。"),
                  )
                : "") +
              (id === "npc.reed" ? btn("shop", "白沙集市") : "") +
              row(
                btn("north:gift." + id, "贈青葉草"),
                btn("battle:spar", "切磋"),
              )) +
        (closeBy ? lessons(id) : ""),
    );
  }
  show(
    "npc",
    a.name,
    hint(
      (n.hostile ? "敵對" : "友善") +
        " · " +
        (d.atk > stats(s).atk ? "強勁" : "可應對") +
        "　氣血 " +
        a.hp +
        "/" +
        d.hp +
        "　內力 " +
        a.mp +
        "/" +
        d.mp,
    ) +
      scout(s, id) +
      (closeBy ? block(esc(talk[id])) : btn("approach:" + id, "走近交談")) +
      (closeBy
        ? C.quests
            .filter((q) => q.giverId === id)
            .map((q) => {
              const v = s.quests[q.id];
              return v?.state === "completed"
                ? hint(q.name + " · 已完成")
                : v?.state === "ready"
                  ? btn("turn:" + v.instanceId, "交付 · " + q.name, "primary")
                  : v && v.state !== "abandoned"
                    ? hint("已接 · " + q.name)
                    : btn("accept:" + q.id, "接取 · " + q.name);
            })
            .join("") +
          (id === "npc.master"
            ? C.factions[0].schoolArtIds
                .filter((k) => !s.player.arts[k])
                .map((k) => btn("learn:" + k, "學習" + art[k].name))
                .join("")
            : id === "npc.villager" || id === "npc.merchant"
              ? id === "npc.merchant" && s.npcStates[id].activity !== "shop"
                ? hint("商人已歇業，請找村民。")
                : btn("shop", "村中商店")
              : "")
        : "") +
      (n.hostile
        ? btn("battle:fight", "攻擊", "red")
        : id === "npc.master"
          ? btn("battle:spar", "切磋")
          : "") +
      (closeBy ? lessons(id) : ""),
  );
}
const shopHere = () =>
  selected === "npc.reed" ? "shop.market" : "shop.qingxi";
function shop() {
  const st = s.shops[shopHere()];
  show(
    "shop",
    st.id === "shop.market" ? "白沙集市" : "青溪商店",
    "<b>持有 " +
      bag(s).silver +
      " 銀</b>" +
      st.stock
        .map((x) =>
          btn(
            "buy:" + x.templateId,
            "買 " +
              item[x.templateId].name +
              " · " +
              price(st, x.templateId) +
              " 銀　餘 " +
              x.qty,
          ),
        )
        .join("") +
      hint("賣出每次一件，已裝備物品請先卸下。") +
      bag(s)
        .items.map((x, i) =>
          btn(
            "sell:" + x.instanceId,
            "賣 · 第" +
              (i + 1) +
              "格 " +
              item[x.templateId].name +
              " · " +
              Math.floor(price(st, x.templateId) * 0.7) +
              " 銀",
          ),
        )
        .join(""),
  );
}
function settings() {
  show(
    "settings",
    "設定 · 存檔",
    paperLink() +
      (playing && kit(s) ? btn("leaf:all", "江湖指南") : "") +
      Object.entries({
        quiet: "靜音（取消勾選即可聆聽）",
        reduced: "減少動態",
        hat: "佩戴斗笠",
      })
        .map(
          ([k, v]) =>
            '<label><input type="checkbox" data-setting="' +
            k +
            '" ' +
            (view.settings[k as keyof typeof view.settings] ? "checked" : "") +
            ">　" +
            v +
            "</label>",
        )
        .join("") +
      '<label>畫質　<select id="quality">' +
      ["低畫質", "標準畫質", "高畫質"]
        .map((name, i) =>
          '<option value="' + i + '"' +
          (i === (view.settings.low ? 0 : view.settings.high ? 2 : 1) ? " selected" : "") +
          ">" + name + "</option>",
        )
        .join("") +
      "</select></label>" +
      (document.getElementById("legal")?.innerHTML ?? "") +
      '<details class="soundmix"><summary>琴簫與聲響 · 音量調整</summary>' +
      Object.entries({
        master: "總音量",
        music: "配樂",
        water: "山水環境",
        fight: "交手",
        ui: "介面",
      })
        .map(
          ([k, v]) =>
            "<label>" +
            v +
            '<input type="range" min="0" max="100" data-mix="' +
            k +
            '" value="' +
            levels[k as Channel] +
            '"></label>',
        )
        .join("") +
      "</details>" +
      '<label>鏡頭<input type="range" id="zoom" min="0.7" max="1.5" step="0.1" value="' +
      zoom +
      '"></label><label>文字<input id="font" type="range" min="14" max="21" step="0.1" value="' +
      font +
      '"></label>' +
      row(
        ...[100, 115, 130].map((n) =>
          btn("scale:" + n, n + "%", font === (n * 16) / 100 ? "primary" : ""),
        ),
      ) +
      '<div class="dock">' +
      row(
        btn("dock:right", "面板靠右", !centered ? "primary" : ""),
        btn("dock:center", "面板置中", centered ? "primary" : ""),
      ) +
      "</div>" +
      (playing
        ? btn("save", "立即存檔", "primary") + btn("home", "存檔並回主頁")
        : "") +
      row(
        btn("import", "匯入"),
        revision ? btn("export", "匯出") : "",
        has54 ? btn("pre54", "匯出江湖恩仇三版備份") : "",
        has53 ? btn("pre53", "匯出江湖恩仇二版備份") : "",
        has52 ? btn("pre52", "匯出江湖恩仇初版備份") : "",
        has51 ? btn("pre51", "匯出升級前備份") : "",
        hasRC1 ? btn("rc1", "匯出 RC1 備份") : "",
        hasOriginal ? btn("original", "匯出升級前存檔") : "",
        revision > 1 ? btn("backup", "還原上一版") : "",
      ) +
      hint(
        "v" +
          s.saveVersion +
          "　修訂 " +
          revision +
          " · " +
          (navigator.serviceWorker?.controller
            ? "已快取，可離線重開"
            : "離線快取尚未啟用"),
      ),
  );
}
let zoom = 1,
  font = 16,
  centered = false;
function prefs() {
  try {
    localStorage.setItem(
      "qingxi-prefs",
      JSON.stringify({
        zoom,
        font,
        centered,
        levels,
        trackedId,
        collapsed,
        ...view.settings,
      }),
    );
  } catch {}
  document.body.classList.toggle("centered", centered);
  view.zoom(zoom);
  document.documentElement.style.fontSize = font + "px";
  document.body.classList.toggle("still", view.settings.reduced);
  view.sound();
}
panel.oninput = (e) => {
  if (panel.querySelector(".creator")) {
    const rest =
      72 -
      Object.keys(attrs).reduce(
        (a, k) => a + Number(($("#" + k) as HTMLInputElement).value),
        0,
      );
    $("#balance").textContent =
      rest === 0
        ? "配點已滿"
        : rest > 0
          ? "尚餘 " + rest + " 點"
          : "超出 " + -rest + " 點";
    return;
  }
  const el = e.target as HTMLInputElement,
    k = el.dataset.setting as keyof typeof view.settings;
  if (el.dataset.mix) levels[el.dataset.mix as Channel] = Number(el.value);
  else if (k) {
    view.settings[k] = el.checked;
    if (k === "quiet") view.sound(true);
  } else if (el.id === "quality") {
    view.settings.low = el.value === "0";
    view.settings.high = el.value === "2";
  } else if (el.id === "zoom") zoom = Number(el.value);
  else if (el.id === "font") font = Number(el.value);
  else return;
  prefs();
};
function gateHint(id: string) {
  const next = sites.find((t) => t.from === id);
  if (next)
    return (
      next.clan.name +
      "旗在" +
      portals(id).find((q) => q.id === next.id)!.direction +
      " · " +
      next.name +
      "　點輿圖引路"
    );
  return siteAt(id) ? "點朱印調查，訪門可查閱地誌。" : "";
}
function record(t: Site) {
  const g = s.book!.gates!,
    count = t.relics.filter((r) => g.found.includes(r.id)).length;
  return (
    (g.seen.includes(t.id) ? "初訪已記" : "尚未到訪") +
    " · 已查 " +
    count +
    "/3" +
    (count === 3 ? "　【全】<p>" + t.lore + "</p>" : "")
  );
}
function visits() {
  show(
    "visits",
    "訪門 · 三派地誌",
    hint("初訪循門旗逐站入內，重遊可點地名直達。") + localGuide() + visitMenu(),
  );
}
function visitMenu() {
  const g = s.book!.gates!;
  return clans
    .map((c) => {
      const list = sites.filter((t) => t.clan === c),
        v = completion(s, list);
      return block(
        "<b>" +
          c.name +
          "</b>　足跡 " +
          list.filter((t) => g.seen.includes(t.id)).length +
          "/3 · 查物 " +
          list.flatMap((t) => t.relics).filter((r) => g.found.includes(r.id))
            .length +
          "/9" +
          hint(
            "委託 " +
              v.jobs +
              "/3 · 奇遇 " +
              v.notes +
              "/2 · 試煉" +
              (v.won ? "已過" : "未過") +
              (v.title ? "　【" + v.title + "】" : " · 稱號未得"),
          ) +
          list
            .filter((t) => g.seen.includes(t.id))
            .map(
              (t) =>
                "<p>" +
                btn("travel:" + t.id, t.name) +
                " " +
                record(t) +
                hint(
                  jobs[t.i][0] +
                    " · " +
                    jobHint(t) +
                    (status(s, t).note
                      ? "<br>《" +
                        status(s, t).note![1] +
                        "》" +
                        status(s, t).note![2]
                      : status(s, t).event
                        ? "<br>奇遇待決 · " + t.relics[2].name
                        : ""),
                ) +
                "</p>",
            )
            .join(""),
      );
    })
    .join("");
}
function localGuide(withButtons = true) {
  const t = siteAt(s.player.locationId),
    g = s.book!.gates!;
  if (!t) return "";
  return block(
    "<b>" +
      t.name +
      "</b>　" +
      record(t) +
      "<p>" +
      t.view +
      "</p>" +
      (withButtons ? t.relics : [])
        .map((r) =>
          btn(
            "find:" + r.id,
            (g.found.includes(r.id) ? "已查 · " : "") + r.name,
          ),
        )
        .join("") +
      btn("pins", g.pins ? "隱藏未查標記" : "顯示未查標記"),
  );
}
let examined = "";
function itemPanel(id: string) {
  const t = siteAt(s.player.locationId)!,
    r = t.relics.find((a) => a.id === id)!;
  examined = id;
  show(
    "relic",
    r.name,
    block(r.text + "<p>" + record(t) + "</p>") +
      (id === t.relics[2].id ? episode(t) : "") +
      btn("map", "翻看地圖"),
  );
}
function jobHint(t: Site) {
  const a = status(s, t),
    e = s.actors[t.npcIds[1]].name,
    h = s.actors[t.npcIds[0]].name;
  if (a.done) return "已交付";
  if (!a.accepted) return "找" + h + "接取";
  if (a.ready) return "回報" + h;
  return (
    (!a.surveyed
      ? (t.stage === 2
          ? "調查任一物件"
          : "查明" + t.relics[0].name + "、" + t.relics[1].name) + "。"
      : "") +
    (a.proof
      ? ""
      : !t.stage
        ? "詢問" + e
        : t.stage === 1
          ? "與" + e + "切磋，不論勝負"
          : "勝過" + e)
  );
}
function episode(t: Site) {
  const a = status(s, t),
    v = a.event;
  if (!v) return "";
  if (a.note)
    return block("行記 · 《" + a.note[1] + "》<p>" + a.note[2] + "</p>");
  return block(
    "<b>奇遇</b><p>" +
      v[0] +
      "</p>" +
      row(
        btn("story:" + a.k + ".left", v[1][0]),
        btn("story:" + a.k + ".right", v[2][0]),
      ) +
      hint("擇一記入行記，也可日後再來。"),
  );
}
function exchange(t: Site, id: string, intro: string) {
  const a = status(s, t),
    [name, request, reply] = jobs[t.i];
  if (id === t.npcIds[0]) {
    const next = sites[t.i + (t.stage === 2 ? -2 : 1)];
    if (a.done)
      return block(
        "「多謝相助。" +
          (t.stage === 2
            ? "回" +
              next.name +
              "，替我向" +
              s.actors[next.npcIds[0]].name +
              "問好。"
            : "往" +
              next.name +
              "走，" +
              s.actors[next.npcIds[0]].name +
              "正等著你。") +
          "」" +
          hint(name + " · 已交付") +
          btn("travel:" + next.id, "往" + next.name),
      );
    return block(
      "「" +
        request +
        "」<p><b>" +
        name +
        "</b> · 潛能 5</p>" +
        (!a.accepted
          ? btn("story:" + a.k + ".accept", "接下委託", "primary")
          : a.ready
            ? btn("story:" + a.k + ".report", "交付委託", "primary")
            : hint(jobHint(t))),
    );
  }
  return block(
    "「" +
      (a.proof ? reply : intro) +
      "」" +
      (a.note ? hint("「" + a.note[2] + "」") : "") +
      (t.stage === 2
        ? hint(
            t.clan.style +
              " · " +
              t.clan.finish +
              "。點到為止，" +
              (a.proof ? "再戰無獎。" : "首勝得 8 潛能。"),
          ) +
          scout(s, id) +
          btn("battle:spar", "挑戰試煉", "red")
        : t.stage
          ? btn("battle:spar", "友好切磋")
          : ""),
  );
}
function gatePerson(t: Site, id: string) {
  const a = s.actors[id],
    master = t.clan.teacher;
  const intro =
    id === t.npcIds[0]
      ? t.view + "。來客不必投帖，先去看看" + t.relics[0].name + "吧。"
      : "若要尋" + t.relics[1].name + "，先看地圖上的朱印。" + t.relics[1].text;
  show(
    "npc",
    a.name,
    !close(s, id)
      ? block(
          "離你還有 " +
            Math.ceil(Math.sqrt(distance2(a, s.player)) / 1000) +
            " 公尺。",
        ) + btn("approach:" + id, "走近交談")
      : exchange(t, id, intro) +
          block(
            (s.book!.teacher === master
              ? "師父"
              : "傳授" + t.clan.style + "的") +
              s.actors[master].name +
              "在" +
              loc[t.clan.where].name +
              "。" +
              (!s.book!.teacher ? "想拜師，得親自去見他。" : "") +
              btn("travel:" + t.clan.where, "去見" + s.actors[master].name),
          ) +
          localGuide(),
  );
}
const tabs = (kind: string, labels: string[], active: number) =>
  '<div class="tabs">' +
  labels
    .map((name, i) => btn(kind + ":" + i, name, i === active ? "primary" : ""))
    .join("") +
  "</div>";
let local = false,
  preview = "",
  zoomMap: (key: string) => void;
function directions(dest: string) {
  const path = itinerary(s.player.locationId, dest);
  return path.length
    ? "下一站 " + loc[path[0].id].name + " · 尚餘 " + path.length + " 站"
    : "已在此地";
}
function previewMap(id: string) {
  const t = siteAt(id),
    here = s.player.locationId;
  if (t && !s.book!.gates!.seen.includes(id) && t.from !== here) {
    notify("雲霧深處，須循門旗逐地探訪。");
    return;
  }
  preview = id;
  const node = $("#route");
  const state = t
    ? ""
    : north.some((l) => l.id === id)
      ? s.book!.visited.includes(id)
        ? "已探查"
        : "尚未探查"
      : id === here
        ? "所在之地"
        : "已知地點";
  node.innerHTML = `<strong>${loc[id].name}</strong>　${directions(id)}${hint((t && !s.book!.gates!.seen.includes(id) ? "門旗在此，尚待初訪" : bulletin(id)) + (state ? " · " + state : ""))}${row(s.book?.destination === id ? "" : btn("travel:" + id, here === id ? "走回中心" : "開始引路", "primary"), s.book?.destination ? btn("halt", "取消引路") : "")}`;
  panel
    .querySelectorAll("[data-dest]")
    .forEach((el) =>
      el.classList.toggle("aim", el.getAttribute("data-dest") === id),
    );
}

function localMap() {
  const p = s.player,
    id = p.locationId,
    a = areas[id],
    origin = anchor(id),
    site = siteAt(id);
  const k = 312 / Math.max(a.width, a.depth);
  const pos = (v: { xMm: number; zMm: number }) => [
    200 + (k * (v.xMm - origin.xMm)) / 1000,
    200 + (k * (v.zMm - origin.zMm)) / 1000,
  ];
  const marks: { name: string; action: string; xMm: number; zMm: number }[] =
    [];
  const job = tracked();
  const aJob = goalOf(s);
  if (aJob && aJob.place === id)
    marks.push({ ...aJob, name: "◆ " + aJob.name, action: "routeJob" });
  for (const x of figures(s))
    if (x.id === "duty.escort") marks.push({ ...x, action: "duty" });
  for (const x of wander(s))
    if (x.id !== aJob?.who)
      marks.push({
        ...x,
        name: x.name + " · " + x.activity,
        action: "river:encounter:" + x.id,
      });
  for (const n of Object.values(s.actors))
    if (n.locationId === id && present(s, n.id)) {
      const role =
        n.id === "npc.master" || clans.some((c) => c.teacher === n.id)
          ? "師父"
          : n.id === "npc.merchant" || n.id === "npc.villager"
            ? "商人"
            : "";
      marks.push({
        ...n,
        name:
          (job?.target === n.id ? "◆ " : "") +
          n.name +
          (role ? " · " + role : "") +
          (n.id === "npc.reed" ? " · 商人" : ""),
        action: "walk:" + n.id,
      });
    }
  if (site)
    for (const r of site.relics)
      marks.push({
        ...r,
        name:
          (job?.target === r.id ? "◆ " : "") +
          (s.book!.gates!.found.includes(r.id) ? "已查 " : "未查 ") +
          r.name,
        action: "find:" + r.id,
      });
  if (id === "loc.qingxi" && !herbage())
    marks.push({ ...chest, name: "溪邊木箱", action: "chest" });
  if (north.some((l) => l.id === id))
    marks.push({
      ...origin,
      name: (job?.dest === id ? "◆ " : "") + "探查此地",
      action: "centre",
    });
  for (const g of portals(id))
    marks.push({
      ...g,
      name: g.direction + " · 前往" + loc[g.id].name,
      action: "travel:" + g.id,
    });
  const placed: number[][] = [pos(p)];
  const pins = marks
    .map((m, i) => {
      const [u, v] = pos(m);
      let x = u,
        y = v;
      for (
        let j = 0;
        j < 240 && placed.some(([r, t]) => Math.hypot(r - x, t - y) < 58);
        j++
      ) {
        x = Math.max(
          30,
          Math.min(370, u + Math.cos(j * 2.4) * Math.sqrt(j) * 11),
        );
        y = Math.max(
          30,
          Math.min(370, v + Math.sin(j * 2.4) * Math.sqrt(j) * 11),
        );
      }
      placed.push([x, y]);
      return `<path d="M${u} ${v}L${x} ${y}" stroke="#65472c"/><circle cx="${u}" cy="${v}" r="4" fill="#4a3622"/><g transform="translate(${x} ${y})" data-local="${m.action}"><circle r="29" fill="transparent"/><circle r="21" stroke="${m.name.startsWith("◆") ? "#ae3020" : "#fff3cb"}" stroke-width="3" fill="${m.action.startsWith("travel") ? "#956119" : m.name.includes("已查") ? "#777362" : "#235247"}"/><text y="7">${i + 1}</text></g>`;
    })
    .join("");
  return `<div class="folio"><svg class="nearby" viewBox="0 0 400 400">${surveyPaper(id, a.coast, k)}${pins}<g transform="translate(${pos(p)})"><circle r="16" fill="#a23420"/><text y="7">我</text></g></svg><div>${hint("朱砂為所在 · 金色為傳送陣 · ◆ 委託目標")}<div class="marks">${marks.map((m, i) => btn(m.action, i + 1 + "　" + m.name)).join("")}</div>${localGuide(false)}</div></div>`;
}
function showMap() {
  const p = s.player,
    id = p.locationId,
    d = s.book?.destination;
  show(
    "map",
    local ? loc[id].name + " · 當地" : "青溪輿圖",
    tabs("chart", ["世界輿圖", "當地地圖"], +local) +
      (local
        ? localMap()
        : `<div class="folio"><div><span id="mapSpot"></span><div class="atlasKey"><i></i>通路　<i></i>未探　<i></i>引路　朱印所在</div></div><div class="mapAside"><div class="mapTools">${["－", "＋", "定位", "全圖", "重置"].map((v, i) => btn("lens:" + ["out", "in", "here", "all", "reset"][i], v)).join("")}</div><div class="atlasKey">所在 · ${loc[id].name}${d ? "　引路至" + loc[d].name : ""}</div><div id="route"></div>${local ? "" : "<h3>相鄰傳送陣</h3>" + row(...portals(id).map((g) => btn("travel:" + g.id, g.direction + " · " + loc[g.id].name))) + hint("世界種子 · " + esc(s.worldSeed))}</div></div>`) +
      hint(
        loc[id].name +
          "　東西 " +
          areas[id].width +
          " 公尺 · 南北 " +
          areas[id].depth +
          " 公尺。",
      ),
    false,
    () => {
      if (local) return;
      const map = sheet(s);
      panel.querySelector("#mapSpot")!.replaceWith(map);
      zoomMap = controls(map, id, previewMap);
      previewMap(preview || d || id);
    },
  );
}
let pending: Input[] = [],
  arrivalHint = "";
function send(input: Input) {
  if (input.type === "MoveTo") scrollFeed.close();
  if (
    input.type === "StartCombat" ||
    (input.type === "Interact" && input.targetId.startsWith("j."))
  )
    $("#toast").hidden = true;
  pending.push(input);
}
function current() {
  if (page === "guide" && s.activeCombat) hide();
  else if (page === "guide" && s.actors[selected]?.id.startsWith("guide."))
    person(selected);
  if (page === "river") {
    if (s.activeCombat) hide();
    else riverPage();
  }
  if (page === "visits") void act("visits");
  if (page === "map") showMap();
  if (page === "relic") itemPanel(examined);
  if (page === "npc") person(selected);
  if (page === "shop") shop();
  if (page === "arts") arts();
  if (page === "bag") character();
  if (page === "tasks") tasks();
  if (page === "explore") explore();
}
function dispatch() {
  const b = s.book!,
    q = order(s);
  if (b.stage >= orderCount) return block("<b>十二封急信皆已送達。</b>");
  return block(
    "<b>江湖急信 · " +
      (b.stage + 1) +
      " / 12</b><p>" +
      q.title +
      "</p>" +
      hint("前往" + q.dest.name + "探查，回信可得 " + q.fee + " 銀。") +
      (b.job === "idle"
        ? btn("north:accept", "接下急信")
        : b.job === "accepted"
          ? btn("travel:" + q.dest.id, "前往" + q.dest.name)
          : btn("north:report", "回信領賞", "primary")),
  );
}
function explore() {
  const b = s.book!,
    place = s.player.locationId,
    rooms = chambers(s.worldSeed),
    room = rooms[b.cave];
  show(
    "explore",
    loc[place].name + " · 探查",
    block(esc(b.letters[0] ?? bulletin(place))) +
      btn("north:seek", "尋找線索", "primary") +
      (place === "loc.cavern" && !s.actors["npc.cavern"].alive
        ? block(
            "<h3>" +
              room.name +
              "</h3>拓印 " +
              b.keys.length +
              " / 2" +
              hint("白骨灘與滴水廊藏有拓印。齊集兩枚，在斷橋開匣。") +
              row(
                ...room.exits.map((n) =>
                  btn("north:room." + n, "往" + rooms[n].name),
                ),
              ) +
              (b.cave === 6 && !b.visitedRooms.includes(6)
                ? btn("north:relic", "打開石匣")
                : "") +
              btn("close", "離洞"),
          )
        : "") +
      dispatch(),
  );
}
function gazette() {
  const b = s.book!;
  const g = b.gates!,
    seen = sites.filter((t) => g.seen.includes(t.id));
  const results = clans.map((c) => ({
    c,
    v: completion(
      s,
      sites.filter((t) => t.clan === c),
    ),
  }));
  const lists = [
    () =>
      (trail.length
        ? btn("close", returnLabel())
        : s.lastSummary
          ? btn("recap", "查看本次歸來摘要")
          : "") +
      block(
        "<b>北境足跡 " +
          b.visited.length +
          " / 6　試煉 " +
          b.victories.length +
          " / 3</b>" +
          hint(clans.map((c) => c.name + " " + s.factions[c.id]).join("　")) +
          (b.teacher
            ? "師承 · " +
              s.actors[b.teacher].name +
              "　交情 " +
              pFavor(b.teacher)
            : "白沙鎮、石渡與藥泉谷均有師父授藝。"),
      ) +
      newsList() +
      "<h3>江湖快報</h3>" +
      b.letters.map((l) => block(esc(l))).join(""),
    () =>
      clans
        .map((c) =>
          block(
            "<b>" +
              c.name +
              " · " +
              c.style +
              "</b>" +
              hint(
                loc[c.where].name +
                  "　" +
                  s.actors[c.teacher].name +
                  " · 交情 " +
                  pFavor(c.teacher) +
                  "　聲望 " +
                  s.factions[c.id],
              ) +
              btn("travel:" + c.where, "往" + loc[c.where].name),
          ),
        )
        .join(""),
    () =>
      seen
        .map((t) => {
          const n = status(s, t).note;
          return n
            ? block("<b>" + t.name + " · " + n[1] + "</b>" + hint(n[2]))
            : "";
        })
        .join("") || hint("尚未記下奇遇。尋訪各派時，留意沿途的舊物。"),
    () =>
      seen
        .map((t) =>
          block(
            "<b>" +
              t.name +
              "</b>　" +
              record(t) +
              hint(
                t.relics
                  .filter((r) => g.found.includes(r.id))
                  .map((r) => r.name)
                  .join("、"),
              ),
          ),
        )
        .join("") || hint("初訪門派後，所見所聞會記在這裡。"),
    () => visitMenu(),
    () =>
      results
        .map(({ c, v }) =>
          block(
            "<b>" +
              c.name +
              "</b>　" +
              (v.title ? "【" + v.title + "】" : "尚未取得"),
          ),
        )
        .join("") + btn("chronicle:4", "查看探索進度"),
  ];
  show(
    "news",
    "江湖紀事",
    tabs(
      "chronicle",
      ["江湖見聞", "門派資料", "奇遇紀錄", "地誌收藏", "探索進度", "已獲稱號"],
      newsTab,
    ) + lists[newsTab](),
  );
}
let taskTab = -1,
  newsTab = 0,
  trackedId = "",
  collapsed = true;
function taskRows() {
  const b = s.book!,
    q = order(s);
  const list = C.quests.map((def) => {
    const v = s.quests[def.id],
      stage =
        !v || v.state === "abandoned"
          ? 1
          : v.state === "ready"
            ? 2
            : v.state === "completed"
              ? 3
              : 0;
    const target =
      stage === 0
        ? def.id === "quest.bandit"
          ? "npc.bandit"
          : "npc.master"
        : def.giverId;
    const giver = s.actors[def.giverId],
      goal =
        def.id === "quest.bandit"
          ? "擊敗聽竹林的山路匪徒"
          : "向雲松武館的程師父問好";
    return {
      id: def.id,
      title: def.name,
      giver: giver.name + " · " + loc[giver.locationId].name,
      stage,
      target,
      dest: s.actors[target].locationId,
      goal,
      next:
        stage === 0
          ? goal
          : stage === 3
            ? "已完成"
            : (stage === 2 ? "回報" : "拜訪") + giver.name,
      reward:
        def.rewards
          .map(
            (r) =>
              r.silver +
              " 銀" +
              (r.itemId ? "、" + item[r.itemId].name + " ×" + r.quantity : ""),
          )
          .join("、") + "、潛能 +3",
    };
  });
  if (b.stage < orderCount)
    list.push({
      id: "letter",
      title: "急信 · " + q.title,
      giver: "江湖驛傳 · " + loc[q.dest.id].name,
      stage: b.job === "idle" ? 1 : b.job === "ready" ? 2 : 0,
      target: "",
      dest: q.dest.id,
      goal: "第 " + (b.stage + 1) + " 封 · 前往" + q.dest.name + "探查",
      next:
        b.job === "idle"
          ? "接下急信"
          : b.job === "accepted"
            ? "至" + q.dest.name + "尋找線索"
            : "回信領賞",
      reward: q.fee + " 銀、潛能 +3",
    });
  for (let i = 0; i < b.stage; i++) {
    const past = order({ ...s, book: { ...b, stage: i } });
    list.push({
      id: "past" + i,
      title: "急信 · " + past.title,
      giver: "江湖驛傳 · " + past.dest.name,
      stage: 3,
      target: "",
      dest: past.dest.id,
      goal: "第 " + (i + 1) + " 封 · 探查" + past.dest.name,
      next: "已回信",
      reward: past.fee + " 銀、潛能 +3",
    });
  }
  for (const t of sites)
    if (b.gates!.seen.includes(t.id)) {
      const v = status(s, t),
        stage = v.done ? 3 : !v.accepted ? 1 : v.ready ? 2 : 0;
      const target =
        stage !== 0
          ? t.npcIds[0]
          : !v.surveyed
            ? t.relics.find((r) => !b.gates!.found.includes(r.id))!.id
            : t.npcIds[1];
      list.push({
        id: v.k,
        title: jobs[t.i][0],
        giver: s.actors[t.npcIds[0]].name + " · " + t.name,
        stage,
        target,
        dest: t.id,
        goal:
          jobs[t.i][1] +
          "　" +
          (v.surveyed ? "已查證" : "待查證") +
          " · " +
          (v.proof ? "已取得憑證" : "尚缺憑證"),
        next: jobHint(t),
        reward: "潛能 +5",
      });
    }
  const j = duty(s),
    a = j && goalOf(s);
  if (j && a) {
    const t = jobInfo(s, j.i, j.n);
    list.unshift({
      id: "duty",
      stage: j.done ? 2 : 0,
      target: a.who,
      giver: s.actors[b.teacher].name,
      title: t.title,
      goal: j.note,
      next: (j.done ? "交差 · " : "") + a.name,
      reward: "貢獻 " + t.base + " 起",
      dest: a.place,
    });
  }
  return list;
}
function tracked() {
  return trackedId
    ? taskRows().find((q) => q.id === trackedId && q.stage !== 3)
    : undefined;
}
const tracker = document.createElement("aside");
tracker.id = "tracker";
game.append(tracker);
function trackHUD() {
  tracker.hidden = !!s.activeCombat || game.classList.contains("reading");
  if (tracker.hidden) return;
  const here = s.player.locationId,
    d = s.book?.destination,
    q = collapsed ? undefined : tracked(),
    goal = d || q?.dest;
  set(
    tracker,
    btn(
      "toggleTrack",
      (collapsed ? "＋ " : "－ ") + (d ? "引路 · " + loc[d].name : "行程"),
      "trackToggle",
    ) +
      (kit(s)?.intro === 0 && collapsed
        ? btn("leaf:0", "新手引導") + btn("skipGuide", "略過")
        : "") +
      (collapsed
        ? ""
        : `<div>${loc[here].name} · ${q ? esc(q.title) : "未追蹤委託"}<br>${q ? esc(q.next) : ""}${goal ? "<br>往" + loc[goal].name + " · " + directions(goal) : ""}</div>` +
          (d
            ? btn("halt", "取消引路")
            : q
              ? btn("goTask:" + q.id, "循跡前往")
              : btn("tasks", "查看委託"))),
  );
}
function tasks() {
  const entries = taskRows(),
    names = ["進行中", "可接取", "可交付", "已完成"];
  if (taskTab < 0)
    taskTab = [2, 0, 1, 3].find((i) => entries.some((q) => q.stage === i)) ?? 0;
  const rows = entries.filter((q) => q.stage === taskTab);
  show(
    "tasks",
    "委託簿",
    tabs("jobs", names, taskTab) +
      (duty(s) ? btn("duty", "師門差帖") : "") +
      (rows
        .map((q) =>
          block(
            `<strong>${q.title}</strong>　${q.giver}<p>${q.goal}</p>${hint("進度 · " + names[q.stage] + "　" + q.next + "<br>報酬 · " + q.reward)}` +
              (q.stage === 3
                ? ""
                : row(
                    btn(
                      "track:" + q.id,
                      q.id === trackedId ? "取消追蹤" : "追蹤任務",
                    ),
                    q.id === "letter" && q.stage !== 0
                      ? btn(
                          q.stage === 2 ? "north:report" : "north:accept",
                          q.next,
                          "primary",
                        )
                      : btn(
                          "goTask:" + q.id,
                          "前往" + loc[q.dest].name,
                          "primary",
                        ),
                    q.stage !== 1 && q.id.startsWith("quest.")
                      ? btn("abandon:" + q.id, "放棄委託")
                      : "",
                  )),
          ),
        )
        .join("") || hint("此頁暫無委託。")) +
      btn("visits", "訪門 · 三派地誌") +
      hint(adviceSafe()),
  );
}
function transfer(x: unknown) {
  const url = URL.createObjectURL(
      new Blob([JSON.stringify(x)], { type: "application/json" }),
    ),
    a = document.createElement("a");
  a.href = url;
  a.download = "qingxi-" + revision + ".json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}
async function restore(v: GameSave) {
  if (
    confirm(
      v.player.name +
        " · 存檔 v" +
        v.saveVersion +
        " · " +
        v.activeTick +
        " 步。備份並取代目前進度？",
    )
  )
    await enter(v, true);
}
const file = $("#file") as HTMLInputElement;
file.onchange = async () => {
  try {
    if (file.files?.[0]) await restore(await readFile(file.files[0]));
  } catch (e) {
    notify((e as Error).message);
  } finally {
    file.value = "";
  }
};
async function act(action: string) {
  if (action !== "log" && action !== "close") scrollFeed.close();
  const [k, ...args] = action.split(":"),
    id = args.join(":"),
    p = s.player,
    shopId = shopHere();
  if (!playing) document.querySelector("#prologue")?.remove();
  switch (k) {
    case "river":
      if (s.activeCombat) return notify("請先結束交手");
      if (paused && playing) paused = false;
      if (page !== "river") sheets = [];
      sheets.push({
        path: page === "river" ? folio : "@" + page,
        top: $("article").scrollTop,
      });
      folio = id;
      riverPage();
      $("article").scrollTop = 0;
      return;
    case "rename":
      return act(
        "do:rename:" +
          id +
          ":" +
          Array.from(
            new TextEncoder().encode(
              ($("#set" + id) as HTMLInputElement).value.trim(),
            ),
            (b) => b.toString(16).padStart(2, "0"),
          ).join(""),
      );
    case "warn": {
      const label = Array.from(panel.querySelectorAll("button")).find(
        (el) => el.dataset.act === action,
      )?.textContent;
      if (
        !(await decision(
          "確定要" +
            label +
            "？" +
            (args[0] === "death"
              ? "落敗折銀一成半、潛能一成、參戰熟練度半成，重傷五分鐘。勝者遭通緝，傷同門會被逐。"
              : "此事無法撤銷。"),
          "確定",
        ))
      )
        return;
      return act("do:" + id);
    }
    case "do":
      if (paused || !s.book?.river) return notify("請先繼續行旅");
      return send({
        type: "Interact",
        targetId: "j." + s.book!.river!.serial + ":" + id,
      });
    case "paper":
      if (page !== "paper") paperParent = page === "settings";
      document.querySelector("#prologue")?.remove();
      show("paper", "江湖邸報 · 篇章回顧", paper(Number(id)));
      $("article").scrollTop = 0;
      return;
    case "readpaper":
      flag("read", true);
      document
        .querySelectorAll(".unread")
        .forEach((el) => el.classList.remove("unread"));
      return back();
    case "skip":
      document.querySelector("#prologue")?.remove();
      return act(revision ? "continue" : "new");
    case "continue":
      return enter(s, true);
    case "new":
      show(
        "new",
        "初入江湖",
        '<label class="creator">名諱<input id="name" maxlength="16" value="江遙"></label><label>江湖種子<input id="seed" maxlength="128" value="青溪-' +
          crypto.getRandomValues(new Uint32Array(1))[0] +
          '"></label>' +
          row(
            '<select id="origin" aria-label="出身"><option>山居樵戶</option><option>渡口船家</option></select>',
            '<select id="look" aria-label="外觀"><option>斗笠</option><option>髮髻</option></select>',
          ) +
          '<div class="allocation"><b>天賦</b>每項 10 至 16　共 72 點<strong id="balance">配點已滿</strong></div>' +
          '<div class="grid">' +
          Object.entries(attrs)
            .map(
              ([key, v]) =>
                "<label>" +
                v +
                '<input type="number" id="' +
                key +
                '" min="10" max="16" value="' +
                fresh().player.attributes[key as keyof typeof attrs] +
                '"></label>',
            )
            .join("") +
          "</div>" +
          btn("create", "踏入江湖", "primary"),
      );
      return;
    case "create": {
      const value = (id: string) => ($("#" + id) as HTMLInputElement).value;
      const next = create(
        value("name"),
        value("seed"),
        wall(),
        Object.fromEntries(
          Object.keys(attrs).map((k) => [k, Number(value(k))]),
        ) as ActorState["attributes"],
      );
      if (
        revision &&
        !(await decision(
          "新角色將取代現有存檔，建議先匯出。確定繼續？",
          "建立新角色",
        ))
      )
        return;
      view.settings.hat = value("look") === "斗笠";
      prefs();
      next.journal.push({
        id: "log.origin",
        eventRef: "origin",
        category: "system",
        activeTick: 0,
        eventClockMs: null,
        templateId: "log.origin",
        params: {
          text:
            "你出身" + value("origin") + "，今日來到青溪村。先向村民問路吧。",
        },
        read: true,
        createdAtMs: null,
      });
      await enter(next, false);
      return;
    }
    case "close":
      back();
      return;
    case "pause":
      paused = true;
      show(
        "pause",
        "暫停",
        btn("close", "繼續", "primary") + btn("home", "存檔並回主頁"),
      );
      return;
    case "settings":
      paused = playing;
      settings();
      return;
    case "home":
      await checkpoint();
      home();
      return;
    case "save":
      await checkpoint();
      settings();
      notify("已保存");
      return;
    case "story":
      return send({ type: "Interact", targetId: id });
    case "lesson":
      return send({ type: "Interact", targetId: "lesson." + id });
    case "pre54":
    case "pre53":
    case "pre52":
    case "pre51":
    case "rc1":
    case "original": {
      const old = await store.read(
        k === "pre54"
          ? "pre54"
          : k === "pre53"
            ? "pre53"
            : k === "pre52"
              ? "pre52"
              : k === "pre51"
                ? "pre51"
                : k === "rc1"
                  ? "preRC2"
                  : "preP5",
      );
      check(old, "沒有舊版備份");
      return transfer(old);
    }
    case "export":
      return transfer(await store.read());
    case "backup": {
      const old = await store.read("previous");
      check(old, "尚無備份");
      return restore(await unpack(old));
    }
    case "import":
      file.click();
      return;
    case "explore":
      return explore();
    case "north":
      return send({ type: "Interact", targetId: "north." + id });
    case "scale":
      font = (Number(id) * 16) / 100;
      prefs();
      return settings();
    case "dock":
      centered = id === "center";
      prefs();
      return settings();
    case "jobs":
      taskTab = Number(id);
      tasks();
      $("article").scrollTop = 0;
      return;
    case "toggleTrack":
      collapsed = !collapsed;
      prefs();
      return trackHUD();
    case "track":
      trackedId = trackedId === id ? "" : id;
      collapsed = !trackedId;
      prefs();
      return tasks();
    case "inquire": {
      const a = goalOf(s);
      if (a)
        return show(
          "clue",
          s.actors[selected].name,
          hint(
            "「你問的" +
              esc(a.name) +
              "，應去" +
              loc[a.place].name +
              "尋。若已離開，循差帖上的足跡再找。」",
          ) +
            btn("routeJob", "循跡前往") +
            btn("duty", "翻閱差帖"),
        );
      return act("duty");
    }
    case "leaf":
      show("handbook", "江湖指南", handbook(+id));
      $("article").scrollTop = 0;
      return;
    case "finishGuide":
    case "skipGuide":
      if (kit(s)) kit(s)!.intro = 1;
      void checkpoint();
      if (k === "finishGuide") hide();
      return;
    case "duty":
      if (duty(s)) return act("river:jobs:" + duty(s)!.i);
      return tasks();
    case "routeJob": {
      if (!duty(s) || nearGoal(s)) return act("duty");
      trackedId = "duty";
      collapsed = false;
      prefs();
      hide();
      arrivalHint = "差帖 · " + goalOf(s)?.name;
      return act("do:event:guide");
    }
    case "goTask": {
      if (id === "duty") return act("routeJob");
      const q = taskRows().find((a) => a.id === id);
      if (!q) return tasks();
      trackedId = id;
      collapsed = false;
      prefs();
      if (q.dest !== p.locationId) return act("travel:" + q.dest);
      if (!q.target) {
        hide();
        return act("centre");
      }
      if (s.actors[q.target]) {
        if (close(s, q.target)) {
          rememberList();
          return act("npc:" + q.target);
        }
        return act("walk:" + q.target);
      }
      return act("find:" + q.target);
    }
    case "chart":
      local = id === "1";
      return showMap();
    case "lens":
      return zoomMap(id);
    case "centre":
      arrivalHint = "探查此地";
      hide();
      return send({ type: "MoveTo", ...anchor(p.locationId) });
    case "walk":
      if (close(s, id)) {
        rememberList();
        return act("npc:" + id);
      }
      return act("approach:" + id);
    case "map":
      if (
        page !== "map" &&
        !trail.some((t) => t.page === "map") &&
        page !== "npc" &&
        page !== "relic"
      ) {
        preview = "";
        local = false;
      }
      if (page === "relic") trail.length = 0;
      return showMap();
    case "pins":
      return send({ type: "Interact", targetId: "p5.pins" });
    case "find": {
      const r = siteAt(p.locationId)?.relics.find((r) => r.id === id);
      if (!r) return;
      if (distance2(p, r) > R.world.interactionRangeMm ** 2) {
        hide();
        arrivalHint = "調查" + r.name;
        return send({ type: "MoveTo", ...point(r.xMm, r.zMm) });
      }
      rememberList();
      itemPanel(id);
      return send({ type: "Interact", targetId: id });
    }
    case "travel": {
      hide();
      collapsed = false;
      let to = id,
        t = siteAt(id);
      while (
        t &&
        !s.book!.gates!.seen.includes(to) &&
        t.from !== p.locationId
      ) {
        to = t.from;
        t = siteAt(to);
      }
      if (to !== id) notify("先到" + loc[to].name + "，再循門旗前行");
      return send({ type: "Interact", targetId: "travel." + to });
    }
    case "halt":
      preview = "";
      arrivalHint = "";
      return send({ type: "MoveTo", ...point(p.xMm, p.zMm) });
    case "locate":
      rememberList();
    case "npc":
      person(id);
      if (close(s, id)) send({ type: "Interact", targetId: id });
      return;
    case "approach":
      arrivalHint = "與" + s.actors[id].name + "交談";
      hide();
      return send({
        type: "MoveTo",
        ...point(s.actors[id].xMm - 1000, s.actors[id].zMm),
      });
    case "chest":
      if (distance2(p, chest) > 2500 ** 2) arrivalHint = "開啟木箱";
      hide();
      return send(
        distance2(p, chest) > 2500 ** 2
          ? { type: "MoveTo", ...chest }
          : { type: "Interact", targetId: "chest.qingxi" },
      );
    case "collect":
      return send({
        type: "Interact",
        targetId: pendingDrop()!.id,
      });
    case "exam":
      hide();
      return send({ type: "Interact", targetId: "north.exam" });
    case "battle":
      hide();
      return send({
        type: "StartCombat",
        targetId: selected,
        mode: id === "spar" ? "spar" : "fight",
        confirmHostile: false,
      });
    case "retreat":
      return send({ type: "Retreat" });
    case "manual":
      artTab = Number(id);
      arts();
      $("article").scrollTop = 0;
      return;
    case "arts":
      artTab = s.offlineActivity ? 3 : 0;
      return arts();
    case "bag":
      return character();
    case "tasks":
      if (!page) taskTab = -1;
      return tasks();
    case "shop":
      return shop();
    case "recap":
      rememberList();
      summary();
      return;
    case "chronicle":
      newsTab = Number(id);
      gazette();
      $("article").scrollTop = 0;
      return;
    case "news":
      newsTab = 0;
      rememberList();
      gazette();
      return;
    case "read": {
      const e = readNews(s, id);
      rememberList();
      show(
        "detail",
        loc[e.locationId].name,
        block(
          hint(
            "第 " + e.slot + " 期" + (e.status === "history" ? " · 史料" : ""),
          ) +
            "<p>" +
            esc(news(e)) +
            "</p>",
        ) +
          block("<b>當地現況</b><p>" + esc(bulletin(e.locationId)) + "</p>") +
          btn("close", returnLabel(), "primary"),
      );
      await checkpoint();
      return;
    }
    case "visits":
      if (page !== "visits") rememberList();
      return visits();
    case "result":
    case "log": {
      const result = duel.result;
      if (result && (k === "result" || game.classList.contains("reading"))) {
        if (k === "result") rememberList();
        return show(
          "result",
          "交手結算 · " + result.title,
          result.rows
            .map((x, i) =>
              i === 0 || i === 3 || x.startsWith("熟練度")
                ? "<h3>" + esc(x) + "</h3>"
                : "<div>" + esc(x) + "</div>",
            )
            .join("") +
            '<details class="folio"><summary>展開完整戰報</summary>' +
            result.lines.map((t) => "<p>" + esc(t) + "</p>").join("") +
            "</details>",
        );
      }
      show(
        "log",
        "行旅戰報",
        (result ? btn("result", "上回交手 · " + result.title, "red") : "") +
          btn("visits", "訪門 · 三派地誌", "primary") +
          (kit(s) ? btn("leaf:all", "江湖指南") : "") +
          block(
            "<b>下一步</b><p>" +
              adviceSafe() +
              "</p>" +
              hint(
                "點地面或方向鍵行走。靠近金色傳送點換區，點輿圖地名，再選「開始引路」。交手後會自動出招，也可按撤退。",
              ),
          ) +
          hint("最近 200 筆 · 新至舊") +
          s.journal
            .slice()
            .reverse()
            .map((e) => "<p>" + esc(e.params.text) + "</p>")
            .join(""),
      );
      return;
    }
    case "style":
      return send({
        type: "SetLoadout",
        loadout: { ...p.loadout, external: id },
      });
    case "filter":
      bagFilter = +id;
      picked = bag(s).items.find(
        (v) => !bagFilter || category(v.templateId) === bagFilter,
      )?.instanceId;
      return character();
    case "slot": {
      check(
        bag(s).items.some((i) => i.instanceId === id),
        "物品已移出行囊",
      );
      picked = id;
      character();
      $("#panel .picked").scrollIntoView({ block: "nearest" });
      return;
    }
    case "wear": {
      const inst = bag(s).items.find((i) => i.instanceId === id),
        slot = inst && item[inst.templateId].equipSlot;
      check(id === picked && slot, "請重新選擇裝備");
      return send({
        type: "Equip",
        slot,
        instanceId: p.equipped[slot] === id ? null : id,
      });
    }
    case "inner":
      return send({
        type: "SetLoadout",
        loadout: {
          ...p.loadout,
          internal: p.loadout.internal ? null : "art.breath",
        },
      });
    case "learn":
      return send({ type: "LearnArt", artId: id, teacherId: selected });
    case "policy":
      return send({
        type: "SetCombatPolicy",
        policy: id as ActorState["combatPolicy"],
      });
    case "train":
      hide();
      return send({ type: "StartTraining", artId: id });
    case "meditate":
      hide();
      return send({ type: "StartMeditation" });
    case "stop":
      hide();
      return send({ type: "StopActivity" });
    case "realm":
      return send({ type: "AdvanceRealm" });
    case "turn":
      return send({ type: "TurnInQuest", instanceId: id });
    case "accept":
      return send({ type: "AcceptQuest", questId: id });
    case "abandon":
      if (!(await decision("確定放棄「" + quest[id].name + "」？", "放棄委託")))
        return;
      return send({ type: "Interact", targetId: "abandon." + id });
    case "buy":
      return send({ type: "Buy", shopId, templateId: id, quantity: 1 });
    case "sell":
      return send({ type: "Sell", shopId, instanceId: id, quantity: 1 });
  }
}
document.onclick = (e) => {
  const mark = (e.target as Element)
    .closest("[data-local]")
    ?.getAttribute("data-local");
  if (mark && !busy && page === "map") {
    void act(mark).catch((e) => notify(e.message));
    return;
  }
  const id = (e.target as HTMLElement).closest("button")?.dataset.act;
  if (!id || failed) return;
  if (
    busy &&
    id !== "retreat" &&
    id !== "halt" &&
    !(
      playing &&
      (["map", "close", "do:speed"].includes(id) || id.startsWith("do:drink:"))
    )
  ) {
    notify("存檔中，請稍候");
    return;
  }
  view.chime(id);
  void act(id).catch((err) => notify(err.message));
};
$("#scene").onclick = (e) => {
  if (!playing || paused || s.activeCombat) return;
  const hit = view.pick(e.clientX, e.clientY);
  if (typeof hit === "string" && hit.startsWith("p5.") && !s.actors[hit]) {
    void act("find:" + hit);
    return;
  }
  if (typeof hit === "string" && hit.startsWith("gate.")) {
    if (!s.offlineActivity) void act("travel:" + hit.slice(5));
    else notify("請先停止修練");
    return;
  }
  if (typeof hit === "string" && hit.startsWith("duty."))
    return void act(hit === "duty.escort" ? "duty" : "routeJob");
  if (typeof hit === "string" && hit.startsWith("wild."))
    return void act("river:encounter:" + hit);
  if (typeof hit === "string" && hit.startsWith("guide.")) {
    if (s.actors[hit]) {
      person(hit);
      return;
    }
    const guide = guides.find((g) => g.id === hit);
    selected = hit;
    if (guide)
      show(
        "guide",
        guide.name,
        block("「" + guide.line + "」") +
          (s.book?.river
            ? btn("do:meet:" + guide.id, "請留步 · 江湖往來") +
              btn("do:spar:" + guide.id, "邀請切磋")
            : "") +
          btn(
            "travel:" + guide.where,
            "前往" + loc[guide.where].name,
            "chosen",
          ),
      );
    return;
  }
  if (typeof hit === "string")
    void act(hit === "chest.qingxi" ? "chest" : "npc:" + hit);
  else send({ type: "MoveTo", ...hit });
};
const pad = $("#pad");
function stick(e: PointerEvent) {
  const box = pad.getBoundingClientRect();
  joy = [
    e.clientX - box.x - box.width / 2,
    e.clientY - box.y - box.height / 2,
  ].map((v) => (Math.abs(v) < 9 ? 0 : Math.sign(v)));
  $("#pad i").style.transform =
    "translate(" + joy[0] * 16 + "px," + joy[1] * 16 + "px)";
}
let stickPointer: number | undefined;
pad.onpointerdown = (e) => {
  stickPointer = e.pointerId;
  pad.setPointerCapture(e.pointerId);
  stick(e);
};
pad.onpointermove = (e) => {
  if (pad.hasPointerCapture(e.pointerId)) stick(e);
};
pad.onlostpointercapture = () => {
  stickPointer = undefined;
  joy = [0, 0];
  $("#pad i").style.transform = "";
};
window.onkeydown = (e) => {
  if (document.querySelector("dialog[open]")) return;
  if (e.key === "Escape" && !failed) {
    if (page) back();
    else if (playing) void act("pause");
    return;
  }
  if (!page && playing && !e.repeat) keys.add(e.key.toLowerCase());
};
window.onkeyup = (e) => keys.delete(e.key.toLowerCase());

function key(a: string, b: string) {
  return Number(keys.has(a) || keys.has(b));
}
function control() {
  const x = joy[0] + key("d", "arrowright") - key("a", "arrowleft"),
    z = joy[1] + key("s", "arrowdown") - key("w", "arrowup");
  if (!s.activeCombat && !s.offlineActivity && (x || z) && !pending.length) {
    const p = s.player;
    send({
      type: "MoveTo",
      xMm: p.xMm + Math.sign(x) * 190,
      zMm: p.zMm + Math.sign(z) * 190,
    });
  }
}
let writes = Promise.resolve();
function checkpoint(backup?: GameSave) {
  const snapshot = structuredClone(s);
  snapshot.lastSettledWallMs = Math.max(wall(), snapshot.lastSettledWallMs);
  s.lastSettledWallMs = snapshot.lastSettledWallMs;
  lastSave = performance.now();
  writes = writes.then(async () => {
    const saved = await store.commit(snapshot, revision, backup);
    revision = saved.revision;
    s.revision = revision;
  });
  return writes.catch((e) => {
    fatal(e);
    throw e;
  });
}
async function enter(next: GameSave, returning: boolean) {
  busy = true;
  pending = [];
  try {
    await writes;
    scrollFeed.reset();
    duel.resume(next);
    const backup =
      returning &&
      ((next.rulesVersion === 1 && (!next.book?.gates || !hasOriginal)) ||
        (next.rulesVersion === 5 && !next.book?.river && !has51) ||
        (next.book?.river && !next.book.river.change && !has52) ||
        (next.book?.river?.change && !next.book.river.road && !has53) ||
        (next.book?.river?.road && !next.book.river.road.rules && !has54))
        ? structuredClone(next)
        : undefined;
    s = activateRC2(
      openStories(
        upgrade(openGates(expand(returning ? catchUp(next, wall()) : next))),
      ),
    );
    // Keep the migration checkpoint separate from the first world outfitting.
    rc3(rc2(s), returning);
    if (!returning && kit(s)) kit(s)!.intro = 0;
    bagFilter = 0;
    picked = undefined;
    if (!returning) {
      trackedId = "";
      collapsed = true;
      prefs();
    }
    await checkpoint(backup);
    if (returning) rc3(s);
    if (backup?.book?.river?.road) has54 = true;
    else if (backup?.book?.river?.change) has53 = true;
    else if (backup?.book?.river) has52 = true;
    else if (backup?.rulesVersion === 5) {
      has51 = true;
      if (!backup.book?.study?.edition) hasRC1 = true;
    } else if (backup) hasOriginal = true;
    view.reset();
    playing = true;
    if (s.book?.gates) sheet(s);
    cover.hidden = true;
    cover.replaceChildren();
    game.hidden = false;
    if (!returning) {
      const arrival = document.createElement("div");
      arrival.className = "arrival";
      arrival.textContent = loc[s.player.locationId].name;
      game.append(arrival);
      setTimeout(() => arrival.remove(), 2600);
    }
    hide();
    lag = 0;
    last = performance.now();
    hud();
    $("#toast").hidden = true;
    if (returning) summary();
  } finally {
    busy = false;
  }
}
function fatal(e: Error) {
  failed = true;
  playing = false;
  show(
    "error",
    "暫停寫入",
    hint(esc(e.message)) +
      '<p>請保留原存檔。關閉其他遊戲分頁後再重新整理。</p><button id="reload">重新載入</button>',
    true,
  );
  $("#reload").onclick = () => location.reload();
  if (store)
    for (const key of ["current", "previous"]) {
      const b = document.createElement("button");
      b.textContent = key === "current" ? "匯出原始檔" : "匯出上一版";
      b.onclick = async () => {
        const x = await store.read(key);
        if (x) transfer(x);
        else notify("查無存檔");
      };
      panel.append(b);
    }
}
async function frame(now: number) {
  if (failed) return;
  const elapsed = Math.max(0, now - last);
  last = now;
  if (playing && !hidden && !busy) {
    if (!paused) {
      lag = Math.min(1000, lag + elapsed);
      for (
        let i = 0;
        i < R.maxStepsPerFrame && lag >= 50 && !hidden && !paused;
        i++
      ) {
        lag -= 50;
        control();
        const inputs = pending.splice(0, 32),
          old = s.player.locationId,
          priorOverflow = s.book?.letters.find((x) => x.startsWith("潛能已滿")),
          oldGoal = s.book?.destination,
          activity = !!s.offlineActivity;
        const enemy = s.activeCombat && s.actors[s.activeCombat.actorIds[1]];
        const before = enemy ? { hp: enemy.hp, mp: enemy.mp } : undefined;
        const { events, errors } = step(
          s,
          inputs.map((x, j) => command(s, x, j)),
        );
        if (!kit(s)?.rules && !s.activeCombat) rc3(rc2(s));
        duel.observe(s, events, before);
        if (
          inputs.some((c) => c.type !== "MoveTo") ||
          events.length ||
          s.player.locationId !== old ||
          activity !== !!s.offlineActivity
        ) {
          busy = true;
          await checkpoint();
          busy = false;
        }
        if (s.player.locationId !== old) {
          view.reset();
          keys.clear();
          if (stickPointer !== undefined && pad.hasPointerCapture(stickPointer))
            pad.releasePointerCapture(stickPointer);
          joy = [0, 0];
          $("#pad i").style.transform = "";
          if (!s.activeCombat && !events.length) {
            view.chime("travel");
            const lead = goalOf(s),
              wild = wander(s)[0];
            if (lead?.place === s.player.locationId)
              notify("差帖 · " + lead.name + "就在附近，點行程循跡。");
            else if (wild && !s.book?.destination)
              notify("路旁的" + wild.name + "正在" + wild.activity + "。");
            else if (!s.book?.destination)
              notify(
                "抵達" +
                  loc[s.player.locationId].name +
                  (siteAt(s.player.locationId) ? " · 地圖可尋物" : ""),
              );
          }
        }
        if (arrivalHint && !s.movement[s.player.id]) {
          if (!errors.length) notify("已停步 · " + arrivalHint);
          arrivalHint = "";
        }
        if (
          !errors.length &&
          inputs.some(
            (c) => c.type === "Interact" && c.targetId.includes(":take:"),
          ) &&
          duty(s)
        ) {
          trackedId = "duty";
          collapsed = false;
          prefs();
        }
        if (inputs.length) clearMissing();
        if (errors.length) notify(errors[0]);
        else if (inputs.some((x) => x.type === "Equip" && x.slot === "weapon"))
          notify("目前外功 · " + art[s.player.loadout.external!].name);
        else if (
          inputs.some(
            (c) =>
              c.type === "Interact" &&
              (c.targetId === "chest.qingxi" || c.targetId.startsWith("drop.")),
          )
        )
          notify("已收入行囊");
        else if (activity && !s.offlineActivity && !inputs.length) {
          notify("修練結束，進度已保存");
          current();
        } else if (
          inputs.some(
            (x) =>
              ![
                "MoveTo",
                "Interact",
                "StartCombat",
                "ReadNews",
                "Retreat",
              ].includes(x.type),
          )
        )
          notify(
            inputs.some((x) => x.type === "LearnArt")
              ? "習得新武學，已記入武學譜。"
              : "已保存",
          );
        if (
          inputs.length ||
          (page === "map" &&
            (old !== s.player.locationId || oldGoal !== s.book?.destination))
        )
          current();
        if (
          page === "tasks" &&
          !errors.length &&
          inputs.some(
            (x) => x.type === "Interact" && x.targetId === "north.accept",
          )
        ) {
          taskTab = 0;
          tasks();
        }
        const overflow = s.book?.letters.find((x) => x.startsWith("潛能已滿"));
        if (overflow && overflow !== priorOverflow) notify(overflow);
        else if (
          !errors.length &&
          inputs.some(
            (x) => x.type === "Interact" && x.targetId.startsWith("lesson."),
          )
        )
          notify(s.book!.letters[0]);
        if (events.length) {
          view.receive(events);
          if (
            events.some(
              (v) => v.type === "CombatEnded" && v.outcome === "sparWin",
            ) &&
            s.book?.letters[0] &&
            /^(師門考校|試煉初勝|潛能已滿)/.test(s.book.letters[0])
          )
            notify(s.book.letters[0]);
        }
      }
    }
    if (now - lastSave >= R.persistence.autosaveMs) await checkpoint();
    if (
      page === "arts" &&
      artTab === 3 &&
      s.offlineActivity &&
      s.activeTick % 20 === 0
    ) {
      if (
        s.book?.study &&
        $("#elapsed")?.textContent !==
          String(Math.floor(s.offlineActivity.elapsedEligibleMs / 1000))
      )
        arts();
      const elapsed = $("#elapsed");
      if (elapsed)
        elapsed.textContent = String(
          Math.floor(s.offlineActivity.elapsedEligibleMs / 1000),
        );
    }
    if (page === "river" && folio.startsWith("jobs:")) {
      const timer = panel.querySelector("#jobSeconds"),
        m = duty(s);
      if (timer && m) {
        const seconds = String(
          Math.max(0, Math.ceil((m.end - s.activeTick) / 20)),
        );
        if (timer.textContent !== seconds) timer.textContent = seconds;
      }
    }
    hud();
    if (!paused && shade.hidden) scrollFeed.advance(elapsed);
  }
  if (playing && !hidden) {
    view.score.change(
      theme(s),
      s.worldSeed,
      s.activeTick % R.world.dayTicks >= R.world.dayTicks * 0.75,
    );
    if (page !== "map" || shade.hidden) view.render(s, now);
  }
  requestAnimationFrame(loop);
}
function loop(t: number) {
  void frame(t).catch(fatal);
}
function visibility(next: boolean) {
  if (hidden === next) return;
  hidden = next;
  view.score.visibility(next);
  keys.clear();
  joy = [0, 0];
  last = performance.now();
  lag = 0;
  if (!playing || failed) return;
  if (hidden) {
    pending = [];
    void checkpoint().catch(() => {});
  } else void enter(s, true).catch(fatal);
}
document.addEventListener("visibilitychange", () =>
  visibility(document.hidden || !document.hasFocus()),
);
window.addEventListener("blur", () => visibility(true));
window.addEventListener("focus", () => visibility(document.hidden));
document.addEventListener("freeze", () => visibility(true));
document.addEventListener("resume", () =>
  visibility(document.hidden || !document.hasFocus()),
);
async function boot() {
  store = await openStore();
  has54 = !!(await store.read("pre54"));
  has53 = !!(await store.read("pre53"));
  has52 = !!(await store.read("pre52"));
  has51 = !!(await store.read("pre51"));
  hasRC1 = !!(await store.read("preRC2"));
  hasOriginal = !!(await store.read("preP5"));
  const entry = await store.read();
  if (entry) {
    s = await unpack(entry);
    revision = s.revision;
  }
  let pref: Record<string, unknown> = {};
  try {
    pref = JSON.parse(localStorage.getItem("qingxi-prefs") ?? "{}") ?? {};
  } catch {
    notify("偏好設定無法讀取，已採用預設顯示");
  }
  for (const k of Object.keys(view.settings) as (keyof typeof view.settings)[])
    if (typeof pref[k] === "boolean") view.settings[k] = pref[k];
  for (const k of Object.keys(levels) as Channel[]) {
    const v = (pref.levels as Partial<typeof levels> | undefined)?.[k];
    if (typeof v === "number" && v >= 0 && v <= 100) levels[k] = v;
  }
  if (typeof pref.trackedId === "string") trackedId = pref.trackedId;
  collapsed = pref.collapsed !== false;
  if (typeof pref.zoom === "number" && pref.zoom >= 0.7 && pref.zoom <= 1.5)
    zoom = pref.zoom;
  centered = pref.centered === true;
  if (typeof pref.font === "number" && pref.font >= 14 && pref.font <= 21)
    font = pref.font;
  prefs();
  home();
  requestAnimationFrame(loop);
}
if (import.meta.env.PROD && "serviceWorker" in navigator)
  navigator.serviceWorker
    .register(import.meta.env.BASE_URL + "sw.js")
    .catch(() => notify("離線快取無法安裝"));
if (navigator.locks)
  navigator.locks
    .request("qingxi-writer", { ifAvailable: true }, async (lock) => {
      if (!lock) return fatal(Error("另一分頁正在遊玩"));
      await boot().catch(fatal);
      await new Promise(() => {});
    })
    .catch(fatal);
else fatal(Error("請使用支援 Web Locks 的安全瀏覽器環境"));
