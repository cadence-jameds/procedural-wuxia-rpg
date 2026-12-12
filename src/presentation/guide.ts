import { loc } from "../content/data.ts";
import type { GameSave } from "../content/types.ts";
import { clans, foes, north } from "../content/north.ts";
import { bag } from "../core/math.ts";
import { order, orderCount } from "../sim/chronicle.ts";
export function advice(s: GameSave) {
  const p = s.player,
    b = s.book!,
    where = p.locationId,
    place = loc[where],
    v = s.quests["quest.visit_school"],
    q = s.quests["quest.bandit"];
  const sword = bag(s).items.some((i) => i.templateId === "item.sword");
  if (b.job === "ready") return "急信已有下落。打開委託，回信取酬。";
  if (b.job === "accepted") {
    const job = order(s);
    return job.dest.id === where
      ? "已到" + place.name + "。點「探查此地」，尋找急信中的線索。"
      : "急信要送到" + job.dest.name + "。點地圖可自動前往傳送點。";
  }
  if (where === "loc.qingxi") {
    if (!v && !b.teacher)
      return "溪水初漲，村口有人招手。點青溪村民問路，接下拜訪武館的委託。";
    if (v?.state === "ready") return "青溪村民還在等你的消息。找他交付委託。";
    if (!sword && !p.arts["art.sword"] && bag(s).silver >= 20)
      return "想學劍？向村民買把木劍，再從地圖前往雲松武館。";
    if (!p.arts["art.breath"])
      return "村南是雲松武館。靠近南邊的金色陣紋，就能找到程師父。";
  }
  if (where === "loc.school") {
    if (q?.state === "ready") return "竹林風波已平。找程師父交差。";
    if (!p.arts["art.breath"] || !p.arts["art.sword"])
      return "點程師父學流雲劍法、靜泉心法，再接竹林調查。";
    if (!p.equipped.weapon && sword)
      return "打開行囊裝上木劍。武學頁能配置心法、閉關，或打坐回氣。";
    if (!p.loadout.internal) return "打開武學，配置靜泉心法，再打坐補足內力。";
    if (!q) return "找程師父接下竹林調查。切磋可以先試試身手。";
    if (q.state !== "completed")
      return "可先閉關再去聽竹林。招式隨武學等級解鎖，交手後自動選招。";
  }
  if (where === "loc.bamboo")
    return s.actors["npc.bandit"].alive
      ? "竹葉驟響。選山路匪徒，按攻擊自動交手，危急時可撤退。"
      : "竹林重歸寂靜。回雲松武館找程師父。";
  if (north.some((l) => l.id === where)) {
    if (
      where === "loc.cavern" &&
      !s.actors["npc.cavern"].alive &&
      !b.visitedRooms.includes(6)
    )
      return "洞口風涼。探查此地，集齊兩枚拓印，再去斷橋開匣。";
    if (
      foes.some((id) => s.actors[id].locationId === where && s.actors[id].alive)
    )
      return "前方有高手坐鎮。點名字查看實力，再決定是否出手。";
    if (!b.teacher && place.safe)
      return "此地可拜師。三派只能擇一，先聽聽師父講門中武學。";
  }
  if (!b.teacher)
    return "青溪以北，白沙鎮傳劍，石渡與藥泉谷傳掌。選一處去拜師吧。";
  const school = clans.find((c) => c.teacher === b.teacher)!;
  if (!b.heir)
    return b.stage < 2
      ? "打開委託，接下兩封江湖急信，換取師門真傳。"
      : "回" +
          loc[school.where].name +
          "找" +
          s.actors[b.teacher].name +
          "，求授" +
          school.style +
          "。";
  if (
    b.stage === orderCount &&
    b.visitedRooms.includes(6) &&
    b.victories.length === 3 &&
    p.realm === 5
  )
    return "一卷行記寫滿，青溪仍向東流。你已走完北境，成為一代宗師。";
  return b.letters[0] ?? "拜訪師父參加考校，或從委託接下下一封急信。";
}
