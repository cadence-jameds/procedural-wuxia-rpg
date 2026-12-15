import type { GameSave } from "../content/types.ts";
import { loc, R } from "../content/data.ts";

// Street guides have no inventories or rewards. Their route is derived
// from foreground time so saving and reloading cannot reroll an encounter.
export const guides = [
  {
    id: "guide.porter",
    name: "挑夫",
    robe: 0x70411e,
    where: "loc.school",
    line: "這擔茶，是給雲松武館的。程師父天一亮就開門授藝，你也去瞧瞧？",
  },
  {
    id: "guide.herbalist",
    name: "採藥人",
    robe: 0x256957,
    where: "loc.valley",
    line: "我在藥泉谷採了一夜的草。那兒泉水暖，坐下來調息，練起功來也快。",
  },
  {
    id: "guide.ferryman",
    name: "渡船客",
    robe: 0x425576,
    where: "loc.ferry",
    line: "石渡的船家都曉得，有人能從潮聲裡聽出一套掌法。",
  },
];
export function street(s: GameSave) {
  const l = loc[s.player.locationId];
  if (
    !s.book ||
    s.activeCombat ||
    ![
      "loc.qingxi",
      "loc.market",
      "loc.ferry",
      "loc.valley",
      "loc.school",
    ].includes(l.id) ||
    Math.abs(s.player.xMm - l.anchorX) > 35000 ||
    Math.abs(s.player.zMm - l.anchorZ) > 31000
  )
    return [];
  const night = s.activeTick % R.world.dayTicks >= R.world.dayTicks * 0.75;
  return guides.flatMap((g, i) => {
    if (
      s.book?.river?.visitors.includes(g.id) ||
      (night && i !== 0) ||
      l.id === g.where ||
      (i === 2 && l.id !== "loc.market")
    )
      return [];
    const length = [152, 124, 165][i],
      period = length + 42;
    const tick = s.activeTick + [18, period + 21, period + 98][i];
    const t = tick % period,
      dir = tick % (2 * period) < period ? 1 : -1;
    const x = (Math.min(1, t / length) - 0.5) * dir * 9000;
    const z = [-3270, 13000, 0][i];
    const dx = i === 2 ? 30200 : 0;
    return [
      {
        ...g,
        xMm: l.anchorX + x + dx,
        zMm: l.anchorZ + z,
        angle: dir === 1 ? 0 : Math.PI,
        waiting: t >= length,
        phase: t < length ? Math.sin(t * 0.53) : 0,
      },
    ];
  });
}
