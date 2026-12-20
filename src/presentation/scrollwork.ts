import { ponds } from "./waters.ts";
import { seed } from "../core/math.ts";
import { garden } from "./garden.ts";
import { stain, pigment as p } from "./mineral.ts";
import type { Paper } from "./ink.ts";
import { cliff } from "./crags.ts";
import { groundY } from "../world/relief.ts";
export function district(g: Paper, k: string, world: string, low: boolean) {
  const n = seed(world, k, "district");
  const {
    grove,
    brook,
    house,
    lantern,
    leaf,
    block,
    line,
    dot,
    r,
    at,
    path,
    paving,
  } = garden(g, n);
  const rock = (x: number, z: number, w: number, h: number) =>
    at(x, groundY(k, x, z), 1, () =>
      cliff(
        g,
        seed(n + "", x, z),
        w,
        h,
        k.startsWith("plum") || k === "summit",
      ),
    );
  const { sin, cos } = Math;
  const fog = (x: number, y: number, w: number, h: number) =>
    stain(g, x, y, w, h, "#fbfcf3d5");
  const { gorge, fall, pool, rack, moon, flag } = ponds(g, k, world);
  gorge();
  if (k === "qingxi") {
    for (const d of [-1, 1]) rock(d * 7, -10, 5.7, 4.2);
    fog(0, -6.15, 18, 2.3);
    brook(k);
    for (let i = 0; i < 6; i++)
      line(-5, -3.47 + i * 0.126, -2.52, -3.39 + i * 0.126, 0.118, "#b79252");
    for (const a of [-4.66, -2.91]) line(a, -3.47, a, -2.74, 0.068, p.smoke);
    grove("柳", -5.61, -1.21, 1.05);
    grove("柳", 3.12, -1.49, 0.71);
    grove("葦", -9, -1.61, 0.89);
    grove("葦", 7, -1.62, 0.9);
    for (let i = 0; i < 29; i++) {
      const a = 1.11 * sin(i * 0.3),
        b = i * 0.36 - 1.12;
      dot(
        a,
        b,
        r(0.43, 1.04),
        r(0.17, 0.24),
        i % 3 ? "#96938180" : "#58594f66",
      );
      dot(a, b - 0.05, r(0.46, 0.86), 0.15, "#fbf6e998");
    }
    for (let d of [-1, 1]) {
      for (let i = 0; i < 2; i++) {
        const x = d * (5.4 + i * 3.4);
        rock(x, 7 + i * 1.5, 1.7, 1.1);
        grove(i ? "松" : "葦", x, 4.76 + i, 1.04);
      }
    }
  } else if (k === "bamboo") {
    for (const d of [-1, 1])
      for (let i = 0; i < 3; i++) {
        rock(d * (3.1 + i * 4), -9.6, 4.5, 5.8 + i);
      }
    stain(g, 0, -3, 21, 11, "#4fa58fc7");
    for (let i = -22; i < 30; i++)
      stain(g, sin(i * 0.29), i * 0.38, 2.93, 0.84, "#fff4d97f");
    const fringe = garden(g, seed(world, k, "thicket"));
    house(-2.45, -4.02, 0.63, "聽風", true);
    for (let j = 0; j < 6; j++) {
      for (const d of [-1, 1]) {
        const x = d * r(3.6, 5.2) + sin(j * 2) * 0.68,
          y = j * 2.5 - 6.8;
        grove("竹", x, y, r(0.85, 1.21));
        if (!low)
          fringe.grove("竹", x + d * 3.48, y - 0.37, fringe.r(0.99, 1.52));
      }
      if (j < 4) fog(0, j * 2.41 - 6.3, 17, 1.92);
    }
    for (let i = 0; i < 188; i++)
      leaf(
        r(-11, 11),
        r(-7, 7),
        r(0, 7),
        r(0.08, 0.26),
        0.046,
        i % 3 ? "#22513a9a" : "#b48748",
      );
  } else if (k === "market") {
    paving(0, -6, 47, 24);
    // Each trade occupies its own stretch of the street.
    house(-17.7, -2.81, 0.83, "冶鐵坊");
    rack(-15.6, -1.38);
    house(18.1, -3.4, 0.91, "布莊");
    for (const d of [-1, 1]) {
      for (let j = 0; j < 10; j++) {
        const a = 1.41 * j,
          x = (a - 6.38) * d;
        line(
          x,
          -5.04 - 0.024 * x * x,
          x + d * 1.41,
          -5.04 - 0.024 * (x + d * 1.41) ** 2,
          0.029,
          p.smoke,
        );
      }
    }
    for (const d of [-1, 1]) {
      house(d * 5.2, -3, 0.97, d === 1 ? "枕河樓" : "松風茶肆", false, d === 1);
      for (let i = 0; i < 3; i++) {
        const a = d * (4.6 + i * 4.5),
          b = i === 1 ? 3.64 : 1.63 + i * 0.31 + d * 0.125;
        at(a, b, 1, () => {
          stain(g, 0, 0.39, 2.87, 0.73, "#243331ae");
          block(-1.42, -0.52, 2.84, 0.81, "#4a3026");
          for (let l = -1; l <= 1; l++) {
            dot(l, -0.49, 0.45, 0.22, "#c49856");
            for (let j = 0; j < 30; j++)
              dot(
                l + r(-0.33, 0.33),
                r(-0.84, -0.54),
                0.064,
                0.065,
                ["#b6381c", "#f0b64c", "#8d9948", "#d18a44", "#d6be99"][
                  (l + 1 + i + (d + 1)) % 5
                ],
              );
          }
          for (const d of [-1, 1]) {
            line(1.3 * d, 0.32, 1.3 * d, -2.61, 0.082, "#3c271d");
            lantern(1.41 * d, -1.09, 0.61);
          }
          for (let j = -7; j <= 7; j++) {
            const x = j * 0.206,
              y = -1.61 - 0.04 * cos(j * 3);
            line(
              x,
              y,
              x * 0.91,
              -2.47,
              0.217,
              i === 1 ? "#254955" : d > 0 ? "#993525" : "#aa5b2d",
            );
            dot(x, y, 0.101, 0.118, j % 2 ? "#dfaf61" : "#a03721");
          }
        });
      }
      for (let i = 0; i < 4; i++)
        lantern(d * (i * 1.42 + 0.72), -4.9 - i * i * 0.049, 0.59);
    }
    fog(0, -6.12, 3.4, 2);
  }
  function boat(x: number, y: number, size: number) {
    at(x, y, size, () => {
      stain(g, 0, 0, 2.2, 0.47, "#122931a8");
      path("M-2 -.43 Q0 -.04 2 -.43L1.43 .02Q0 .22 -1.51 .03Z", "#4e3427");
      path(
        "M-1.22 -.22Q-1 -1.17 -.64 -1.13H.39Q.78 -1.14 .95 -.22Z",
        "#bd9b60",
      );
      for (let i = -5; i < 6; i++)
        line(i * 0.178, -0.22, i * 0.115, -1.08, 0.041, "#53402e");
      line(1.11, -0.21, 1.11, -2.33, 0.064, p.ink);
      path("M1.17 -2.22 Q1.9 -1.43 1.62 -.8L1.18 -.74Z", p.paper);
      lantern(-1.42, -0.59, 0.65);
    });
  }
  const banks = () => {
    for (let i = -3; i <= 3; i++) {
      g.save();
      g.globalAlpha = 0.59;
      rock(i * 4, -8.59, 4.95, r(3.2, 6.3));
      g.restore();
    }
    fog(0, -5.67, 23, 2.65);
  };
  if (k === "school") {
    house(0, -4.7, 1.08, "演武堂", true);
    rack(-4.1, -0.85);
    for (let i = 0; i < 4; i++) {
      const a = 3.9 + i * 0.76;
      line(a, -0.25, a, -1.87, 0.21, "#623f29");
      line(a - 0.37, -1.46, a + 0.37, -1.46, 0.113, "#654738");
    }
    for (const d of [-1, 1]) grove("松", d * 5.6, 4.2, 0.97);
  } else if (k === "ferry" || k === "tidehall" || k === "reedcourt") {
    banks();
    if (k === "tidehall") {
      for (const d of [-1, 1]) {
        house(5 * d, -4.69, 1.03, d === 1 ? "藏書閣" : "澄江社", false, true);
        flag(3 * d, -4, true);
        for (let i = 0; i < 11; i++)
          block(
            d * 5 - 1,
            -1.91 + i * 0.21,
            2,
            0.19,
            i % 2 ? "#94664c" : "#825736",
          );
      }
    } else if (k === "reedcourt") {
      house(0, -4.6, 0.84, "洗劍", true);
      paving(0, -0.55, 4, 7);
      for (const d of [-1, 1]) grove("竹", d * 5, -4.1, 0.86);
    }
    brook(k);
    if (k !== "reedcourt") boat(-4.25, k === "ferry" ? -1.76 : -3, 0.89);
    else for (const d of [-1, 1]) rack(4.31 * d, 1.82);
    for (const d of [-1, 1]) {
      grove("葦", 6.12 * d, -0.4, 1.15);
      grove(k === "tidehall" ? "葦" : "柳", 7.6 * d, 2.57, 1.05);
    }
    if (k === "ferry") {
      for (let i = 0; i < 19; i++)
        block(2, -1.5 + i * 0.21, 2.14, 0.186, i % 2 ? "#8a7054" : "#6e5240");
      boat(4.81, -1.49, 0.72);
      flag(2.13, -1.06);
    }
  } else if (k === "valley") {
    banks();
    stain(g, 0, 0, 14, 10, "#89b38ed1");
    rock(-3, -4, 3.7, 3.42);
    rock(4.6, -5, 3.17, 4.75);
    pool(-2.33, -1.63, 3.15, 1.32);
    fall(-2.86, -1.91, 3.48, 0.44);
    house(4, -1.64, 0.62, "藥廬");
    for (let j = 0; j < 135; j++) {
      const a = r(2.58, 9) * (j % 2 ? 1 : -1),
        b = r(0.61, 5.1);
      for (let i = 0; i < 7; i++)
        leaf(
          a,
          b,
          r(-2.9, -0.3),
          r(0.24, 0.84),
          0.11,
          i % 2 ? "#284930be" : "#5d8858bf",
        );
      dot(a, b - 0.46, 0.052, 0.08, j % 2 ? p.rose : p.paper);
    }
    fog(-2, -0.96, 6, 1.37);
  } else if (k === "cavern") {
    block(-16, -27, 32, 54, "#10202c8a");
    stain(g, 0, 0.4, 6, 7, "#fff9dcaa");
    for (const d of [-1, 1]) {
      for (let j = -4; j < 6; j++)
        rock(d * r(4.31, 9.7), j * 2, r(1.6, 3.27), r(3, 7));
      for (let i = 0; i < 16; i++) {
        const a = d * r(2.7, 8.25);
        leaf(a, -9, 1.55, r(2, 6.8), r(0.08, 0.72), "#122331cf");
      }
      lantern(2.95 * d, -0.52, 0.66);
      stain(g, 2.98 * d, 0, 1.8, 1.6, "#ffa13294");
    }
    pool(0, 3.61, 2.96, 0.79);
  } else if (k === "tidecourt") {
    banks();
    for (const d of [-1, 1]) {
      const x = d * 4.7;
      house(d * 7.4, -3.09, 0.69, "", true);
      line(x, -0.43, x, -1.61, 0.61, "#504e45");
      dot(x, -1.62, 0.83, 0.59, "#912f22");
      dot(x, -1.61, 0.68, 0.44, "#c7a67a");
      for (let i = 0; i < 6; i++) {
        const a = (i + 2) * d;
        line(a, 2.94, a, 2.03, 0.18, p.smoke);
        dot(a, 2, 0.16, 0.13, "#f2eada");
        line(a, 2.36, a + d, 2.36, 0.14, p.far);
      }
    }
  } else if (k === "reedhall" || k === "reedwild") {
    for (const d of [-1, 1]) {
      for (let i = 0; i < 4; i++)
        grove("竹", d * (5.36 + i), -2 + i * 1.7, 0.8);
      for (let i = 0; i < 14; i++)
        grove(
          "葦",
          d * (4.27 + sin(i * 0.5) * 0.69 + r(0, 2.29)),
          i - 6,
          r(0.63, 1.39),
        );
    }
    if (k === "reedhall") {
      house(0, -2.37, 0.85, "葦渡門", true, true);
      for (let i = 0; i < 6; i++)
        block(
          -1.42,
          -2.15 + i * 0.188,
          2.84,
          0.16,
          i % 2 ? "#c8bf9c" : "#dfd9bb",
        );
    } else {
      fog(0, -3, 18, 2.73);
      fog(-4, 2.46, 7, 2);
    }
  } else if (k === "plumhall" || k === "plumcourt") {
    const home = k === "plumhall";
    paving(0, -5, 10, 21);
    block(-12, -6, 24, 12, "#d6edf95a");
    if (home) {
      moon(0, -2.75);
      for (const d of [-1, 1])
        house(6 * d, -2.3, 0.9, d < 0 ? "照雪莊" : "梅廊", true);
    } else {
      house(-3.6, -3.74, 0.88, "聽雪軒", true);
      dot(2, -5.17, 0.89, 0.89, "#fffcea");
      block(2.4, 1.87, 1.53, 1, p.smoke);
      block(2.35, 1.69, 1.68, 0.98, "#d1ac74");
      for (let j = 0; j < 10; j++) {
        line(2.4 + j * 0.17, 1.73, 2.4 + j * 0.17, 2.62, 0.014, p.smoke);
        line(2.4, 1.73 + j * 0.095, 3.93, 1.73 + j * 0.095, 0.014, p.smoke);
        dot(
          2.4 + ((j * 3) % 8) * 0.17,
          1.73 + j * 0.095,
          0.068,
          0.045,
          j % 2 ? p.ink : p.paper,
        );
      }
    }
    for (const d of [-1, 1]) {
      grove(
        "梅",
        d * (home ? 4.88 : 5.52),
        home ? -0.93 : d * 1.16 - 1.44,
        1.13 + 0.08 * d,
      );
      if (home || d < 0) grove("梅", d * 7.66, 3.86, 0.86);
      else grove("竹", 6.91, 3.62, 1.14);
      for (let j = 0; j < 216; j++)
        dot(
          d * r(0.51, 9),
          r(-3.4, 5),
          0.062,
          0.027,
          j % 3 ? "#b6536c92" : "#fff5eb",
          r(0, 3),
        );
    }
  }
}
// Local, partial foreground overprint. Keep the silhouette and the name visible
// when a traveller steps behind a pitched roof or rock shoulder.
import { buildings } from "../world/world.ts";
import { spurs, climbs } from "../world/relief.ts";
export function veil(
  g: Paper,
  base: HTMLCanvasElement,
  k: string,
  ax: number,
  az: number,
  x: number,
  z: number,
  u: number,
  v: number,
  S: number,
) {
  const over = (a: number, b: number, w: number, h: number) => {
    if (z >= b || Math.abs(x - a) > w || z < b - h * 1.6) return false;
    const depth = groundY(k, a, b) - groundY(k, x, z);
    if (depth < 0 || depth >= h) return false;
    const dx = u - S,
      dy = v - S * 2.24;
    g.save();
    g.globalAlpha = 0.42 * Math.min(1, h - depth);
    g.beginPath();
    g.ellipse(u, v - S, S, S * 1.34, 0, 0, 7);
    g.clip();
    g.drawImage(base, dx, dy, 2 * S, 2.7 * S, dx, dy, 2 * S, 2.7 * S);
    g.restore();
    return true;
  };
  if (climbs[k] && spurs.some(([a, b, w, , h]) => over(a, b, w, h * 0.69)))
    return;
  if (
    buildings.some((t) =>
      over((t.xMm - ax) / 1000, (t.zMm - az) / 1000 + 1.5, 2.8, 4.68),
    )
  )
    return;
  if (k === "bamboo")
    for (const d of [-1, 1])
      for (let j = 0; j < 6; j++) {
        if (over(d * 4.36, (j * 2.5 - 6.8) / 0.68, 1.06, 4.2)) return;
      }
}
