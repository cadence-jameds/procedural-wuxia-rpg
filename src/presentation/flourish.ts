import { repertoire, family } from "../content/scrolls.ts";
import { moves51, art } from "../content/data.ts";
import { nib, brushes, type Paper } from "./ink.ts";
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
          fist: key === "art.j30",
          dry: (sword ? 0.66 : 0.22) + (n % 17) * 0.012,
          launch: (key === "art.j30" ? 0.66 : 0.45) + ((n >>> 4) % 13) * 0.012,
          width:
            (sword ? 0.082 : key === "art.j30" ? 0.22 : 0.167) *
            (power ? 1.27 : 1) *
            (0.92 + (n % 9) * 0.026),
          tip: verb === "刺" ? 0.01 : verb === "劈" ? 0.21 : 0.08,
          sprayCount: (power ? 22 : 9) + (n % 6),
          sword,
          kind,
          n,
          power,
          i,
          bend: bends[verb] + ((n % 17) - 8) * 0.019,
          shade: [
            "#165166",
            "#375b47",
            "#526684",
            sword ? "#496845" : "#895038",
          ][kind],
          spray: ["浪花", "竹葉", "梅雪", sword ? "枯葉" : "塵砂"][kind],
          life: 235 + i * 12 + (power ? 75 : 0),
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
  counter = false,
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
  const crit = result === "crit",
    load = crit ? 1.42 : 1;
  burst = burst && !miss;
  const layers = Math.min(
    low ? 3 : 6,
    (burst ? 5 : b.rays) + (b.kind === 0 ? Math.min(2, force) : 0),
  );
  // Lengthen the backwash, never the distance to the contact socket.
  const span = reach,
    tail = b.power ? -0.2 * span : 0;
  if (counter && !miss) {
    nib(g, b.n, -0.32, 0.67, 0.33, -0.45, 0.49, 0.119, "#B99551", 0.53);
    nib(g, b.n + 2, -0.12, -0.32, span, 0.13, -0.31, 0.095, "#263438", 0.72);
  }
  for (let j = 0; j < layers; j++) {
    const shift = (j % 2 ? 1 : -1) * j * (b.sword ? 0.22 : 0.18);
    const thick =
      b.width *
      load *
      (1 - t * 0.62) *
      (j ? 0.62 : 1) *
      (burst ? 1.47 * 1.27 : 1.15);
    const curl = (b.verb === "合" && j % 2 ? -1 : 1) * b.bend * 0.52 + shift;
    const end = span - Math.min(span * 0.1, j * 0.034);
    nib(
      g,
      b.n + j,
      tail,
      0,
      end,
      shift * t,
      b.fist ? curl * 0.22 : curl,
      thick,
      j % 2 ? color + "ac" : color,
      b.dry,
      b.tip,
      low ? 3 : 7,
    );
    nib(
      g,
      b.n + 17 + j,
      tail,
      -0.02,
      end,
      -0.021 + shift * t,
      curl * 0.96,
      thick * 0.47,
      white + "ce",
      0.73,
      0.01,
      3,
    );
    if (!miss && b.kind === 0) {
      const x = reach - 0.13 * j;
      nib(
        g,
        b.n + j,
        x - 0.52,
        0.37 + j * 0.08,
        x + 0.14,
        -0.36 - t * 0.52 - j * 0.1,
        0.37,
        thick * 0.67,
        "#58b6ac",
        0.28,
      );
    }
  }
  if (burst) {
    g.save();
    g.translate(reach, 0);
    g.scale(1.24, 1.27);
    g.translate(-reach, 0);
    if (b.kind === 0) {
      for (let j = 0; j < 3; j++) {
        const a = t * 4 + j * 2.1;
        g.strokeStyle = j % 2 ? white : "#4aabae";
        g.lineWidth = 0.046;
        g.beginPath();
        g.ellipse(
          reach - 0.48,
          0,
          0.56 + t * 0.45,
          0.31 + t * 0.2,
          -0.57,
          a,
          a + 1.82,
        );
        g.stroke();
      }
      // Folding surf, with a dry lip curling back towards the palm.
      for (let j = 0; j < 3; j++) {
        const x = reach - 0.42 * j + 0.43 * t,
          y = 0.66 + j * 0.1;
        nib(
          g,
          b.n + j,
          x - 1.2,
          y,
          x + 0.22,
          -0.74,
          1.07,
          0.31,
          j % 2 ? "#368d89" : "#163b56",
          0.22,
        );
        nib(g, b.n + j, x - 0.64, y, x + 0.34, -0.82, 0.69, 0.14, white, 0.47);
        nib(
          g,
          b.n + j,
          x + 0.34,
          -0.82,
          x + 0.05,
          -0.4,
          -0.34,
          0.111,
          white,
          0.17,
        );
      }
    } else if (b.kind === 1) {
      for (let j = 0; j < 6; j++) {
        const x = reach - r(0, 1.22) - t,
          y = r(-0.86, 0.86) - t * 0.6;
        nib(
          g,
          b.n + j,
          x,
          y,
          x - 0.28,
          y + 0.18,
          0.09,
          0.078,
          j % 2 ? "#456749" : "#b69250",
          0.12,
        );
      }
      for (let j = -2; j <= 2; j++) {
        nib(
          g,
          b.n + j,
          -1,
          j * 0.58,
          span + 0.19,
          -j * 0.28,
          -0.14,
          0.108,
          j % 2 ? "#284739" : "#c3a35c",
          0.76,
        );
        nib(
          g,
          b.n + j,
          -0.88,
          j * 0.58,
          span + 0.1,
          -j * 0.27,
          -0.13,
          0.048,
          white,
          0.49,
        );
      }
    } else if (b.kind === 2) {
      stain(g, reach - 0.32, 0, 1.43, 0.75, "#cce8f9ad");
      for (let j = 0; j < 5; j++) {
        const q = j * 1.257 + 0.18 + t * 0.77;
        nib(
          g,
          b.n + j,
          reach,
          0,
          reach + cos(q) * 1.28,
          sin(q) * 1.28,
          0.26,
          0.26,
          "#defbff",
          0.32,
          0.29,
        );
        dot(reach + cos(q) * 0.79, sin(q) * 0.79, 0.203, 0.103, "#ab354aaa", q);
      }
    }
    g.restore();
  }
  if (!miss) {
    if ((guard || crit) && t < 0.54) {
      for (let i = 0; i < (guard ? 6 : 10); i++) {
        const q = i * (guard ? Math.PI / 3 : 2.4) + 0.34;
        const l = r(0.44, 1.25) * (1 - t);
        const x = reach + l * cos(q),
          y = l * sin(q);
        nib(
          g,
          b.n + i,
          reach,
          0,
          x,
          y,
          0,
          guard ? 0.085 : 0.14,
          guard ? "#f6bc4e" : "#af261a",
          0.32,
        );
        if (guard) line(reach, 0, x, y, 0.032, white);
      }
    }
    for (let i = 0; i < (low ? 5 : crit ? 21 : b.fist ? 15 : 9); i++) {
      const a = i * 2.4,
        l = r(0.14, 0.73) * load * (1 + t);
      dot(
        reach + l * cos(a),
        l * sin(a),
        r(0.034, 0.086) * load,
        r(0.014, 0.057),
        guard ? white : crit && i % 2 ? "#ab4035" : "#151c20c9",
        a,
      );
    }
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
  if (!miss)
    for (let i = 0; i < (low ? 7 : burst ? 43 : b.sprayCount); i++) {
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
