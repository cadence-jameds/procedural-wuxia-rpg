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
    house(-2.45, -4.02, 0.63, "聽風", true);
    for (let j = 0; j < 6; j++) {
      for (const d of [-1, 1]) {
        const x = d * r(3.6, 5.2) + sin(j * 2) * 0.68,
          y = j * 2.5 - 6.8;
        grove("竹", x, y, r(0.85, 1.21));
        if (!low) grove("竹", x + d * 3.48, y - 0.37, r(0.99, 1.52));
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
    for (const d of [-1, 1]) {
      house(d * 5.2, -3, 0.97, d === 1 ? "枕河樓" : "松風茶肆", false, d === 1);
      for (let i = 0; i < 3; i++) {
        const a = d * (4.6 + i * 4.5),
          b = i === 1 ? 3.64 : 1.63;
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
                ["#b6381c", "#f0b64c", "#8d9948"][l + 1],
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
}
