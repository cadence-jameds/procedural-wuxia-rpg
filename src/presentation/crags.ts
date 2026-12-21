import { nib, brushes, type Paper } from "./ink.ts";
import { pigment as p, stain } from "./mineral.ts";
import { groundY, bendAt, climbs, lift, pitch } from "../world/relief.ts";
import { seed } from "../core/math.ts";
import { map } from "../world/world.ts";
import { loc } from "../content/data.ts";
import { atlas } from "../world/regions.ts";
import type { GameSave } from "../content/types.ts";
const { sin, cos, abs, pow } = Math;
// Shape order: needle, table, scarp, tilted, twin, massif.
// Only the painted silhouette varies. The summit walk and rock footprints stay fixed.
export function crestStyle(k: string, x: number, n: number) {
  const list =
    k === "ridge"
      ? [2, 3, 2, 3, 5]
      : k === "tidewild"
        ? [5, 2, 5, 1]
        : k === "plumwild"
          ? [0, 4, 0, 4, 5]
          : [0, 1, 0, 4, 1];
  return list[(Math.floor(abs(x) * 3) + (n >>> 8)) % list.length];
}
export function profileAt(type: number, u: number, phi: number) {
  if (abs(u) >= 1) return 0;
  const t = abs(u),
    side = phi > 3 ? -u : u;
  const tent = (x: number) => Math.max(0, 1 - abs(x));
  const shape =
    type === 0
      ? pow(1 - t, 1.75)
      : type === 1
        ? Math.min(1, 1.56 * (1 - t * t))
        : type === 2
          ? Math.min(1, (side + 1) * 0.76, (1 - side) * 5.3)
          : type === 3
            ? Math.min((side + 1) * 0.74, (1 - side) * 1.91)
            : type === 4
              ? Math.max(
                  tent((u + 0.32) / 0.68),
                  0.78 * tent((u - 0.35) / 0.65),
                )
              : (1 - t * t) *
                (0.88 + 0.105 * sin(u * 10 + phi) + 0.08 * cos(u * 6));
  const spur = type === 1 ? 0.016 : 0.063;
  return Math.max(
    0,
    shape +
      (1 - t) *
        (spur * sin(11 * u + phi) +
          0.039 * cos(27 * u + phi) +
          0.014 * sin(102 * u) +
          0.007 * cos(189 * u)),
  );
}
// One profile sampled at multiple frequencies. Split wash and dry brush
// use the same ridgeline. Draw in projected metres from the foot of the rock.
export function cliff(
  g: Paper,
  n: number,
  w: number,
  h: number,
  snow = false,
  distant = false,
  type = -1,
) {
  const { r, line, dot, wash } = brushes(g, n);
  const phi = r(0, 6),
    lean = r(-0.31, 0.31) * (type === 3 ? 1.45 : type === 1 ? 0.34 : 1),
    crack = r(0.15, 0.4);
  const grain = type === 2 ? 0.17 : type === 3 ? -0.24 : 0;
  const edge = (u: number) => {
    if (type >= 0) return profileAt(type, u, phi);
    const t = abs(u),
      a = 1 - pow(t, 1.6 + 0.97 * (1 + sin(phi * 4))),
      b = Math.max(0, Math.min(1, 1.38 - t * 1.43));
    const ripple =
      (0.184 * sin(7 * u + phi) +
        0.081 * sin(17 * u + phi) +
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
    const light = sin(19 * u + phi) + 0.7 * cos(41 * u) - u > 0.17 + grain;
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
          grain * t +
          (t > 0.58 ? 0.037 : 0);
      g.lineTo(w * (x + r(-0.013, 0.013)), -h * v + foot(u) * t);
    }
    g.stroke();
  }
  if (!distant)
    for (let j = 0; j < 30; j++) {
      const u = r(-0.86, 0.83),
        a = edge(u),
        x = w * (u + lean * a);
      nib(
        g,
        n + j,
        x,
        -h * a,
        x + (grain + r(-0.35, 0.18)) * w,
        -h * a * r(0, 0.6),
        r(-0.18, 0.12) * w,
        r(0.024, 0.102) * w,
        j % 4 ? "#152630a3" : "#fff5d594",
        0.81,
        0.02,
        4,
      );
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
    const u =
        type === 1
          ? r(0.36, 0.72) * (j % 2 ? 1 : -1)
          : type === 0
            ? r(-0.46, 0.46)
            : r(-0.76, 0.76),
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
      // Nothing below the crest extends beyond the mist at 0.27 height.
      const base = y(a, b);
      if (base + 3 < (z - rz) * pitch) continue;
      g.save();
      g.translate(a, base);
      g.globalAlpha = 0.86 - j * 0.24;
      const n = seed(s.worldSeed, k, i, j);
      cliff(
        g,
        n,
        3 + (n % 41) * 0.08,
        (4 + (n % 83) / 10) * lift,
        k === "summit" || k.startsWith("plum"),
        true,
        climbs[k] ? crestStyle(k, a, n) : -1,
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
      false,
      crestStyle(k, u, seed(s.worldSeed, a.id)),
    );
    g.restore();
  }
}
export function stairs(g: Paper, k: string, world: string) {
  const { line, dot, r } = brushes(g, seed(world, k, "stair"));
  const snow = k === "plumwild" || k === "summit";
  const y = (x: number, z: number) => groundY(k, x, z);
  const edge = (z: number, d: number) => {
    const wide =
      1.07 + 0.53 * Math.exp(-((z + 9) ** 2)) + 0.103 * sin(z * 1.81);
    const x = bendAt(k, z) + wide * d;
    return [x, y(x, z)];
  };
  for (let i = 0; i < 66; i++) {
    const z = -16.5 + i * 0.25,
      [a, t] = edge(z, -1),
      [b, u] = edge(z, 1),
      [c, v] = edge(z + 0.25, 1),
      [d, e] = edge(z + 0.25, -1);
    const wood =
      (k === "ridge" && i >= 22 && i < 46) ||
      (k === "plumwild" && i >= 23 && i <= 34) ||
      (k === "tidewild" && i < 22);
    const platform = z >= -10 && z < -8;
    for (const [x, q] of [
      [a, t],
      [b, u],
    ]) {
      stain(g, x, q, 0.73, 0.34, "#192a349c");
      const dx = x + Math.sign(x - bendAt(k, z)) * r(0.18, 0.96);
      dot(
        dx,
        q,
        r(0.04, 0.27),
        r(0.036, 0.114),
        snow ? "#81919577" : "#32403bbf",
        r(-0.34, 0.26),
      );
      dot(dx, q - 0.046, 0.095, 0.048, snow ? "#fffef5" : "#cbb89d");
    }
    g.beginPath();
    g.moveTo(a, t);
    g.lineTo(b, u);
    g.lineTo(c, v + 0.042);
    g.lineTo(d, e + 0.042);
    g.closePath();
    g.fillStyle = wood
      ? i % 3
        ? "#87674d"
        : "#967855"
      : snow
        ? i % 4
          ? "#e2edec"
          : "#ced9d9"
        : i % 2
          ? "#c6bfae"
          : "#b8b5a7";
    g.fill();
    line(d, e, c, v, platform ? 0.019 : wood ? 0.049 : 0.065, "#273435aa");
    line(d, e - 0.054, c, v - 0.054, 0.029, "#fffae3d5");
    if (!wood)
      line(
        a + 0.85 + (i % 2) * 0.48,
        t,
        d + 0.85 + (i % 2) * 0.48,
        e,
        0.013,
        "#26343877",
      );
    for (let j = 0; j < 9; j++)
      dot(
        r(d, c),
        r(t, e),
        r(0.05, 0.25),
        0.015,
        j % 2 ? "#14283640" : "#fffef994",
      );
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 66; i++) {
      const z = -16.5 + i * 0.25,
        [x, t] = edge(z, side),
        [u, v] = edge(z + 0.25, side);
      if (
        (k === "ridge" && side === 1 && i > 43) ||
        (k === "summit" && side < 0 && i < 32) ||
        (k === "plumwild" && side === 1 && i < 22)
      )
        continue;
      line(x, t - 0.5, u, v - 0.5, 0.069, "#334143");
      if (i % 4 === 0) {
        line(x, t, x, t - 0.68, 0.094, p.smoke);
        dot(x, t - 0.7, 0.084, 0.062, snow ? p.paper : p.gold);
      }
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

// Continuous skyline, separated into a distant wash and a shoulder on each side.
// x is in world metres. Adjacent samples share elevation, not a row of cones.
export function ranges(g: Paper, world: string, k: string, snow: boolean) {
  const { r, wash, line, dot } = brushes(g, seed(world, k, "divide"));
  for (let layer = 0; layer < 3; layer++) {
    const a = r(0, 6),
      b = r(0, 6);
    const foot = (x: number) =>
      layer === 0
        ? -7.6
        : Math.min(1.45, -6.7 + abs(x) * 0.94) + 0.55 * sin(x * 0.79 + a);
    const ridge = (x: number) => {
      const shoulder =
        layer === 0 ? 1 : Math.min(1, Math.max(0, (abs(x) - 1.85) / 3.75));
      const peak =
        3.2 +
        1.34 * sin(x * 0.78 + a) +
        0.98 * cos(x * 1.63 + b) +
        0.48 * sin(x * 4.76 + a) +
        0.19 * cos(x * 11) +
        0.1 * sin(x * 31 + b) +
        0.045 * sin(x * 94);
      return (
        foot(x) -
        (layer === 0 ? 0.95 : layer === 1 ? 1.6 : 0.89) * peak * shoulder
      );
    };
    g.save();
    g.beginPath();
    for (let i = -950; i <= 950; i++) g.lineTo(i / 40, ridge(i / 40));
    for (let i = 238; i >= -238; i--) g.lineTo(i / 10, foot(i / 10) + 0.12);
    g.closePath();
    g.fillStyle = wash(
      -11,
      1,
      layer === 0 ? "#809b9960" : snow ? "#889ca6" : "#34555b",
      snow ? "#cedadf" : "#647f7b",
      "#ced6c8",
    );
    g.fill();
    g.clip();
    for (let i = 0; i < 235; i++) {
      const x = r(-22, 22),
        t = ridge(x),
        h = foot(x) - t;
      if (h < 0.15) continue;
      const light = sin(x * 2.78 + b) > 0.13;
      nib(
        g,
        i + 71,
        x,
        t,
        x + 0.62 * cos(a + x),
        t + h * r(0.31, 1.01),
        0.58 * sin(x + a),
        r(0.04, 0.63),
        light ? (snow ? "#fdfef6aa" : "#e3d4b85e") : "#162a3385",
        0.7,
        0.02,
        3,
      );
      for (let j = 0; j < 5; j++)
        dot(
          x + r(-0.15, 0.15),
          t + r(0, 0.48),
          r(0.02, 0.151),
          0.038,
          "#172d34ac",
        );
    }
    g.restore();
    for (let i = -22; i < 23; i++) {
      if (layer && abs(i) < 2) continue;
      stain(g, i, foot(i), r(1.8, 4.2), r(0.45, 1.43), "#f1f2eabb");
      if (layer === 1 && abs(i) > 4) {
        const x = i + r(-0.37, 0.5),
          y = ridge(x) + 0.18,
          h = r(0.31, 0.98);
        line(x, y, x + 0.11, y - h, 0.033, p.ink);
        for (let j = 0; j < 13; j++)
          dot(
            x + r(-0.28, 0.28),
            y - h * r(0.5, 1),
            r(0.081, 0.23),
            0.053,
            "#192f31cd",
          );
      }
    }
  }
}
