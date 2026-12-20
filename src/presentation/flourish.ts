import { repertoire, family } from "../content/scrolls.ts";
import { moves51, art } from "../content/data.ts";
import { brushes, type Paper } from "./ink.ts";
import { stain } from "./mineral.ts";
import { seed } from "../core/math.ts";
// Each row follows the order taught in the art. The brush verbs select
// both the shoulder/arm path and the projected trail, independent of damage.
const strokes: Record<string, string> = {
  palm: "掃沉掠合",
  sword: "挑旋刺橫",
  tide: "托合推翻旋回",
  reed: "挑劈刺斜掠掃",
  plum: "翻劈沉刺掃旋",
  j00: "推斜翻回刺挑",
  j01: "掠刺回合劈旋掃推",
  j10: "掠挑回刺旋斜",
  j11: "沉橫斜掃挑回旋刺",
  j20: "刺掠沉旋回合",
  j21: "掃挑合推回掠劈旋",
  j30: "推掠挑沉斜合",
  j31: "旋沉掃挑刺回",
};
const bends: Record<string, number> = {
  掃: 0.48,
  沉: 1.43,
  掠: 0.68,
  合: -0.65,
  挑: 1.19,
  旋: -1.78,
  刺: 0.03,
  橫: -0.11,
  托: 0.92,
  推: -0.33,
  翻: -1.38,
  回: -1,
  劈: -1.55,
  斜: 0.72,
};
export const flourishes = Object.fromEntries(
  Object.entries(repertoire).flatMap(([key, ids]) =>
    ids.map((id, i) => {
      const move = moves51[id],
        kind = family(key),
        verb = strokes[key.slice(4)][i],
        sword = art[key].weaponTypes.includes("sword");
      const n = seed("ink movement", id),
        power = move.requiredLevel >= 40;
      return [
        id,
        {
          verb,
          sword,
          kind,
          n,
          power,
          i,
          bend: bends[verb] + ((n % 17) - 8) * 0.019,
          shade: [
            "#146569",
            "#9f7b37",
            "#437493",
            sword ? "#496845" : "#895038",
          ][kind],
          spray: ["浪花", "竹葉", "梅雪", sword ? "枯葉" : "塵砂"][kind],
          life: 260 + i * 16 + (power ? 90 : 0),
          rays: 1 + (move.impactOffsetsTicks.length - 1) + (power ? 2 : 0),
        },
      ] as const;
    }),
  ),
);
export function gather(g: Paper, id: string, t: number) {
  const b = flourishes[id];
  if (!b) return;
  g.save();
  g.globalAlpha = t * 0.72;
  stain(g, 0, 0, 0.31 + t * 0.39, 0.36, b.shade + "ad");
  for (let i = 0; i < (b.power ? 12 : 4); i++) {
    const a = t * 6 + i * 2.4,
      r = (1.1 - t * 0.86) * (1 + (i % 4) * 0.13);
    g.strokeStyle = i % 2 ? b.shade : "#fcffed";
    g.lineWidth = 0.025;
    g.beginPath();
    g.ellipse(0, 0, r, r * 0.52, a, a, a + 0.89);
    g.stroke();
  }
  g.restore();
}
export function flourish(
  g: Paper,
  id: string,
  d: number,
  h: number,
  t: number,
  result: string,
  burst: boolean,
  force: number,
  low: boolean,
) {
  const b = flourishes[id];
  if (!b) return;
  const { r, line, dot } = brushes(g, b.n);
  const { sin, cos } = Math,
    guard = result === "block" || result === "parry",
    miss = result === "miss" || result === "dodge";
  const color = guard ? "#b77024" : b.shade,
    white = "#f8fffc",
    a = Math.atan2(h, d);
  const reach = Math.hypot(d, h) * (miss ? 0.72 : 1);
  g.save();
  g.rotate(a);
  g.globalAlpha = (1 - t) ** 1.25;
  const layers = (burst ? 6 : b.rays) + (b.kind === 0 ? Math.min(4, force) : 0);
  for (let j = 0; j < layers; j++) {
    const shift = (j % 2 ? 1 : -1) * j * (b.sword ? 0.31 : 0.21);
    const end = reach + (b.sword ? 0.47 : 0.12) * (1 + t);
    const bend = (b.verb === "合" && j % 2 ? -1 : 1) * b.bend + shift;
    const wind = (t + 0.25) * shift;
    for (let v = 0; v < 7; v++) {
      const w =
          (v === 0
            ? burst
              ? 0.34
              : b.sword
                ? 0.088
                : 0.17
            : r(0.006, 0.035)) *
          (1 - t * 0.61),
        q = bend + (v === 0 ? 0 : r(-0.22, 0.22));
      g.beginPath();
      g.moveTo(0, 0);
      g.quadraticCurveTo(end * 0.46, q + w, end, wind);
      g.quadraticCurveTo(end * 0.58, q - w, 0, 0);
      g.fillStyle = v % 2 ? white + "db" : color + (v ? "bf" : "99");
      g.fill();
    }
    if (b.kind === 0) {
      g.beginPath();
      g.ellipse(
        reach - j * 0.18,
        wind,
        0.19 + t * 0.46,
        0.26 + t * 0.79 + j * 0.094,
        -0.36,
        -1.8,
        1.83,
      );
      g.lineWidth = 0.058;
      g.strokeStyle = j % 2 ? white : color;
      g.stroke();
    }
  }
  if (!miss) {
    stain(
      g,
      reach,
      0,
      burst ? 1.8 : 0.66,
      burst ? 1.25 : 0.49,
      b.kind === 2 ? "#f1ffffe6" : color + "77",
    );
    if (b.kind === 2) {
      for (let i = 0; i < 9; i++) {
        const a = i * 0.698,
          l = (0.33 + t) * r(0.44, 1.42);
        line(reach, 0, reach + l * cos(a), l * sin(a), 0.028, white);
        for (let d of [-1, 1])
          line(
            reach + l * 0.55 * cos(a),
            l * 0.55 * sin(a),
            reach + l * 0.82 * cos(a + d * 0.37),
            l * 0.82 * sin(a + d * 0.37),
            0.019,
            white,
          );
      }
    }
    if (guard)
      for (let i = 0; i < 13; i++)
        line(reach, 0, reach + r(-0.76, 0.89), r(-0.8, 0.88), 0.024, "#ffbd4c");
  }
  for (let i = 0; i < (low ? 8 : burst ? 64 : b.power ? 33 : 14); i++) {
    const q = i * 2.4,
      s = (t + 0.12) * r(0.5, burst ? 3.4 : 1.97);
    const x = reach * r(0.2, 1.07) + s * cos(q),
      y = sin(q) * s + b.bend * 0.27 + t * t * 0.59;
    dot(
      x,
      y,
      b.kind === 1 ? 0.135 : r(0.027, 0.103),
      r(0.012, 0.044),
      i % 4 === 0 ? white : b.kind === 2 ? "#b73858" : color,
      q + t * 3,
    );
  }
  g.restore();
}
