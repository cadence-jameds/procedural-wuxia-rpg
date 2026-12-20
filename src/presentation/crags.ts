import { brushes, type Paper } from "./ink.ts";
import { pigment as p, stain } from "./mineral.ts";
import { groundY, climbs, lift } from "../world/relief.ts";
import { seed } from "../core/math.ts";
import { map } from "../world/world.ts";
import { loc } from "../content/data.ts";
import { atlas } from "../world/regions.ts";
import type { GameSave } from "../content/types.ts";
const { sin, cos, abs, pow } = Math;
// One profile sampled at multiple frequencies. Split wash and dry brush
// use the same ridgeline. Draw in projected metres from the foot of the rock.
export function cliff(
  g: Paper,
  n: number,
  w: number,
  h: number,
  snow = false,
  distant = false,
) {
  const { r, line, dot, wash } = brushes(g, n);
  const phi = r(0, 6),
    lean = r(-0.31, 0.31),
    crack = r(0.15, 0.4);
  const edge = (u: number) => {
    const t = abs(u),
      a = 1 - pow(t, 2.45),
      b = Math.max(0, Math.min(1, 1.38 - t * 1.43));
    const ripple =
      (0.105 * sin(7 * u + phi) +
        0.058 * sin(17 * u + phi) +
        0.023 * cos(39 * u) +
        0.009 * sin(108 * u) +
        0.006 * cos(212 * u)) *
      (1 - t);
    return Math.max(
      0,
      Math.min(a ** 1.3, b) + ripple - (u > crack ? 0.14 * (1 - t) : 0),
    );
  };
  g.save();
  const foot = (u: number) => 0.12 * h * (1 - u * u);
  stain(g, 0, 0, w * 1.6, h * 0.24, "#0c2434ab");
  g.beginPath();
  for (let j = -110; j <= 110; j++) {
    const u = j / 110,
      t = edge(u);
    g.lineTo(w * (u + lean * t), -h * t);
  }
  g.quadraticCurveTo(w * 0.13, h * 0.16, -w, 0);
  g.closePath();
  g.fillStyle = wash(
    -h,
    h * 0.09,
    snow ? "#f5f6eb" : p.smoke,
    distant ? "#79918f" : "#364e55",
    "#728787",
    distant ? "#ecf0e900" : "#9aa79c",
  );
  g.fill();
  g.clip();
  for (let i = 0; i < (distant ? 88 : 330); i++) {
    const u = r(-1, 1),
      y = edge(u),
      l = r(0.15, 0.96),
      wide = r(0.002, i % 6 ? 0.019 : 0.08) * w;
    const light = sin(19 * u + phi) + 0.7 * cos(41 * u) - u > 0.17;
    g.strokeStyle = light
      ? i % 4
        ? "#f0dfbe42"
        : "#fffcdd74"
      : i % 3
        ? "#10232d64"
        : "#0d16237a";
    g.lineWidth = wide;
    g.beginPath();
    for (let j = 0; j < 18; j++) {
      const t = (j / 17) * l,
        v = y * (1 - t),
        x =
          u +
          lean * v +
          sin(9 * t + 6 * u) * 0.085 * t +
          sin(t * 2.8) * u * 0.28 +
          (t > 0.58 ? 0.037 : 0);
      g.lineTo(w * (x + r(-0.013, 0.013)), -h * v + foot(u) * t);
    }
    g.stroke();
  }
  for (let i = 0; i < (distant ? 70 : 220); i++) {
    const u = r(-1, 1),
      y = edge(u) * r(0.78, 1.08);
    dot(
      w * (u + lean * y),
      -y * h,
      r(0.004, 0.071) * w,
      r(0.002, 0.018) * h,
      snow ? "#fafdf6a8" : i % 4 ? "#0e201dab" : "#687b4cc0",
      r(-0.35, 0.35),
    );
  }
  for (let j = 0; j < 32; j++) {
    const u = r(-0.86, 0.82),
      a = edge(u) * r(0.1, 0.99),
      b = w * (u + lean * a),
      c = -a * h;
    for (let i = 0; i < 6; i++)
      line(
        b + r(-0.11, 0.13) * w,
        c + i * 0.027,
        b + 0.21 * w,
        c - 0.09 * h + i * 0.019,
        0.012,
        i % 2 ? "#ffefd955" : "#0c192eab",
      );
    dot(
      b,
      c,
      r(0.024, 0.17) * w,
      h * 0.029,
      snow ? "#f3faf7c7" : "#202f3464",
      -0.34,
    );
  }
  g.fillStyle = wash(
    -h * 0.48,
    h * 0.09,
    "#2a444900",
    "#41687349",
    "#c4d2cbcd",
  );
  g.fillRect(-w * 2, -h * 0.48, w * 4, h);
  g.restore();
  for (let j = 0; j < (h < 1.6 ? 0 : 7); j++) {
    const u = r(-0.76, 0.76),
      t = edge(u),
      x = w * (u + lean * t),
      y = -h * t,
      m = h * r(0.045, 0.17);
    const bend = r(-0.36, 0.36);
    line(x, y + 0.07, x + bend * m, y - m, 0.033 * m, p.ink);
    for (let i = 0; i < 7; i++) {
      const a = 0.32 + i * 0.107,
        b = x + (a * bend + (i % 2 ? 1 : -1) * (1.15 - a) * 0.42) * m,
        d = y - a * m;
      line(x + bend * a * m, d + 0.12 * m, b, d, 0.018 * m, p.ink);
      for (let l = 0; l < 8; l++)
        dot(
          b + r(-0.19, 0.19) * m,
          d + r(-0.04, 0.04) * m,
          r(0.07, 0.21) * m,
          0.028 * m,
          p.ink + "cf",
          r(-0.3, 0.23),
        );
    }
  }
  if (h > 2) stain(g, 0, -h * 0.08, w * 1.9, h * 0.35, "#f4f3eaaa");
}
export function terraces(
  g: Paper,
  s: GameSave,
  k: string,
  x: number,
  z: number,
  rx: number,
  rz: number,
) {
  const { anchorX: X, anchorZ: Z } = loc[s.player.locationId];
  const { depth } = atlas[s.player.locationId];

  const y = (x: number, z: number) => groundY(k, x, z);
  // The crest beyond the non-walkable northern rim has a fixed world bearing.
  for (let j = 2; j >= 0; j--)
    for (let i = -15; i <= 15; i++) {
      const a = i * 4.7 + j * 1.7,
        b = -depth / 2 - j * 2.6;
      if (abs(x - a) > rx + 9 || abs(z - b) > rz + 21) continue;
      g.save();
      g.translate(a, y(a, b));
      g.globalAlpha = 0.86 - j * 0.24;
      const n = seed(s.worldSeed, k, i, j);
      cliff(
        g,
        n,
        3 + (n % 41) * 0.08,
        (4 + (n % 83) / 10) * lift,
        k === "summit" || k.startsWith("plum"),
        true,
      );
      g.restore();
    }
  if (!climbs[k]) return;
  const snow = k === "plumwild" || k === "summit";
  for (const a of map(s).nearby(
    X + x * 1000,
    Z + z * 1000,
    Math.ceil((rx + rz + 13) * 1000),
  )) {
    const u = (a.xMm - X) / 1000,
      v = (a.zMm - Z) / 1000;
    if (Math.abs(u - x) > rx + 3 || v - z < -rz - 1 || v - z > rz + 10 || v > 0)
      continue;
    g.save();
    g.translate(u, y(u, v));
    cliff(
      g,
      seed(s.worldSeed, a.id),
      a.radius / 1000 + 0.72,
      (1.7 + a.radius * 0.005) * lift,
      snow,
    );
    g.restore();
  }
}
export function stairs(g: Paper, k: string, world: string) {
  const { line, dot, r } = brushes(g, seed(world, k, "stair"));
  const snow = k === "plumwild" || k === "summit";
  const y = (x: number, z: number) => groundY(k, x, z);
  for (const d of [-1, 1]) {
    for (let j = 0; j < 68; j++) {
      const u = -j * 0.24,
        a = d * (1.44 + (u < -8 && u > -10 ? 0.52 : 0));
      stain(g, a, y(0, u), 0.8, 0.62, "#26353d62");
    }
  }
  for (let i = 0; i < 66; i++) {
    const a = -16.5 + i * 0.25,
      b = a + 0.25,
      d = 1.3 + (a > -10 && a < -8 ? 0.52 : 0);
    const t = y(0, a),
      e = y(0, b);
    const wood = k === "ridge" || (k === "plumwild" && i >= 23 && i <= 34);
    g.fillStyle = wood ? "#805e42" : snow ? "#dce6e5" : "#b3ada0";
    g.fillRect(-d, t, d * 2, e - t + 0.025);
    line(-d, e, d, e, wood ? 0.055 : 0.043, "#273435bb");
    line(-d, e - 0.05, d, e - 0.05, 0.024, "#fff3cfda");
    for (let j = 0; j < 10; j++)
      dot(
        r(-d, d),
        r(t, e),
        r(0.05, 0.4),
        0.013,
        j % 2 ? "#14283666" : "#fffffe8a",
      );
    if (i > 0 && i % 5 === 0)
      for (let side of [-1, 1]) {
        const a = side * d;
        line(a, e, a, e - 0.73, 0.12, wood ? "#3c2c24" : "#41565a");
        line(a, e - 0.52, a, y(0, b - 1.25) - 0.52, 0.077, "#344445");
        dot(a, e - 0.74, 0.085, 0.07, "#e6d9b9");
      }
  }
  // The landing sits behind the hall and connects to the final step.
  const terrace = y(0, -16.5);
  for (let row = 0; row < 6; row++) {
    const b = terrace - row * 0.31;
    for (let j = -3; j <= 2; j++) {
      const a = j + (row % 2) * 0.18;
      g.fillStyle = snow ? "#e5eeea" : r(0, 1) < 0.72 ? "#bcbcad" : "#a8afa7";
      g.fillRect(a, b - 0.31, 1.01, 0.32);
      line(a, b, a + 1, b, 0.027, p.smoke);
      line(a, b, a, b - 0.31, 0.018, "#555b56ba");
      for (let i = 0; i < 8; i++)
        dot(a + r(0, 1), b - r(0.03, 0.28), r(0.04, 0.12), 0.022, "#faf3d976");
    }
  }
  for (const d of [-1, 1]) {
    const edge = d * 2.98;
    for (const dy of [-0.38, -0.16]) {
      line(edge, terrace + dy, d * 1.37, terrace + dy, 0.09, p.smoke);
      line(edge, terrace + dy, edge, terrace + dy - 1.62, 0.082, p.smoke);
    }
    for (let i = 0; i <= 3; i++) {
      const a = d * (1.37 + i * 0.54);
      line(a, terrace + 0.03, a, terrace - 0.67, 0.12, p.ink);
      dot(a, terrace - 0.67, 0.094, 0.084, "#f2e0b9");
      for (let l = 0; l < 3; l++)
        line(
          a,
          terrace + 0.06 + l * 0.12,
          a + 0.53 * d,
          terrace + 0.06 + l * 0.12,
          0.132,
          l === 0 ? p.ink : "#71746e",
        );
    }
  }
}
