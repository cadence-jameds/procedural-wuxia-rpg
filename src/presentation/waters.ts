import { slab, shore } from "./shingle.ts";
import { paths } from "./paths.ts";
import { garden } from "./garden.ts";
import { stain, pigment as p } from "./mineral.ts";
import { groundY, lift, spurs, climbs } from "../world/relief.ts";
import { seed } from "../core/math.ts";
import { cliff, crestStyle, stairs, ranges } from "./crags.ts";
import type { Paper } from "./ink.ts";
export function ponds(g: Paper, k: string, world: string) {
  const { at, line, dot, wash, r, grove, house, block, roof, leaf } = garden(
    g,
    seed(world, k, "cascade"),
  );
  const snow = k === "plumwild" || k === "summit";
  function pool(x: number, y: number, w: number, h: number) {
    at(x, y, 1, () => {
      g.beginPath();
      for (let i = 0; i <= 130; i++) {
        const a = (i * Math.PI) / 65,
          c = 1 + 0.057 * Math.sin(9 * a) + r(-0.03, 0.03);
        g.lineTo(Math.cos(a) * w * c, Math.sin(a) * h * c);
      }
      g.closePath();
      g.fillStyle = wash(-h, h, "#18333f", "#3b777c", "#77b9ab", "#c2e0ce");
      g.fill();
      g.save();
      g.clip();
      for (let i = 0; i < 260; i++) {
        const a = r(-w, w),
          b = r(-h, h);
        line(
          a,
          b,
          a + r(0.04, 1.34),
          b,
          r(0.008, 0.035),
          i % 3 ? "#effdf9a6" : "#143b4859",
        );
        if (i % 5 === 1) line(a, -h, a + 0.025, b, 0.073, "#29393833");
      }
      g.restore();
      const bank = shore(g, seed(world, k, x, y), k);
      const count = Math.ceil(w * 17);
      for (let i = 0; i < count; i++) {
        const a = (i * 2 * Math.PI) / count,
          u = Math.cos(a),
          v = Math.sin(a),
          c = 1 + 0.057 * Math.sin(9 * a);
        bank(i, u * w * c, v * h * c, u, v);
      }
      // Preserve the local brush stream used for the waterfall and pine.
      for (let i = 0; i < 77 * 4; i++) r(0, 1);
    });
  }
  function fall(x: number, y: number, h: number, w: number) {
    for (let i = 0; i < 125; i++) {
      const a = r(-1, 1),
        b = x + a * w,
        v = y - h + r(-0.12, 0.1);
      g.beginPath();
      g.moveTo(b - 0.15, v);
      g.bezierCurveTo(b + 0.25, v - 0.12, b, y - 0.7, b + a * 0.33, y);
      g.lineWidth = r(0.009, 0.1) * w;
      g.strokeStyle = i % 6 ? "#efffff7e" : "#7fbbce70";
      g.stroke();
      dot(b, y + r(-0.28, 0.35), r(0.02, 0.25), r(0.02, 0.16), "#f2fcffd8");
    }
    stain(g, x, y, w * 3, 1.37, "#ecfafdee");
  }
  function moon(x: number, y: number) {
    at(x, y, 1, () => {
      g.beginPath();
      g.rect(-8, -2.98, 16, 3);
      g.moveTo(1.38, -1.34);
      g.arc(0, -1.34, 1.38, 0, 7);
      g.fillStyle = wash(-3, 0, "#667883", "#fffdf1", "#f8f7f1", "#a7b3b2");
      g.fill("evenodd");
      g.strokeStyle = p.smoke;
      g.lineWidth = 0.12;
      g.stroke();
      for (let i = -4; i <= 4; i++) roof(1.86 * i, -3, 0.34);
      for (const d of [-1, 1]) {
        for (let j = 0; j < 9; j++)
          line(
            d * 2.73 + j * 0.114,
            -2.22,
            d * 2.73 + j * 0.114,
            -0.99,
            0.056,
            p.smoke,
          );
        for (let j = 0; j <= 7; j++)
          line(
            d * 2.73,
            -2.22 + j * 0.174,
            d * 2.73 + 0.92,
            -2.22 + j * 0.174,
            0.049,
            p.smoke,
          );
      }
    });
  }
  function rack(x: number, y: number) {
    for (const d of [-1, 1])
      line(x + d * 1.07, y, x + d * 1.07, y - 1.45, 0.106, "#5d3922");
    for (const a of [0.33, 1.09])
      line(x - 1.25, y - a, x + 1.25, y - a, 0.09, p.smoke);
    for (let i = -2; i <= 2; i++) {
      const a = x + i * 0.41;
      line(a, y - 0.17, a, y - 1.68, 0.084, p.ink);
      line(a + 0.027, y - 0.23, a + 0.027, y - 1.26, 0.05, "#fbf9ef");
      line(a - 0.16, y - 1.29, a + 0.16, y - 1.29, 0.056, p.gold);
    }
  }
  function flag(x: number, y: number, blue = false) {
    line(x, y, x, y - 3.42, 0.065, p.ink);
    at(x, y - 3.3, 1, () => {
      g.fillStyle = blue ? "#156075" : p.seal;
      g.fill(
        new Path2D(
          "M0 0 Q.7 .3 1.13 .09 T2.23 .36 Q1.68 .25 1.47 .67 L1.84 .82 Q.33 .63 0 .93Z",
        ),
      );
      line(0.14, 0.16, 0.14, 0.79, 0.055, p.gold);
    });
  }
  function gorge() {
    if (!climbs[k]) return;
    const a = k === "summit",
      b = k === "tidewild";
    for (let i = -10; i <= 10; i++) {
      const x = i * 2.4;
      stain(
        g,
        x,
        groundY(k, x, -5),
        5,
        12,
        snow ? "#b3cddd81" : b ? "#47868c77" : "#8f77606e",
      );
    }
    const vapour = garden(g, seed(world, k, "valley"));
    for (let i = 0; i < 150; i++) {
      const x = vapour.r(-15, 15),
        z = vapour.r(-18, 1);
      if (Math.abs(x) < 3) continue;
      stain(
        g,
        x,
        groundY(k, x, z),
        vapour.r(2.8, 6.6),
        vapour.r(0.38, 1.72),
        i % 5 ? "#f9fcf3cf" : "#50757959",
      );
    }
    ranges(g, world, k, snow);
    for (const [x, z, w, , height] of spurs
      .slice()
      .sort((a, b) => a[1] - b[1])) {
      const y = groundY(k, x, z),
        h = height * (0.68 + (seed(world, k, x, "crest") % 60) / 100);
      at(x, y, 1, () => {
        const n = seed(world, k, x, z);
        const type =
          z === -3
            ? a
              ? 1
              : b
                ? 5
                : snow
                  ? 4
                  : 2
            : z === -2
              ? a || snow
                ? 0
                : b
                  ? 2
                  : 3
              : crestStyle(k, x, n);
        cliff(
          g,
          n,
          w * [1.06, 1.33, 1.23, 1.2, 1.41, 1.52][type],
          h * lift * (type === 0 ? 1.23 : 1),
          snow,
          false,
          type,
        );
        for (let i = 0; i < 46; i++)
          stain(
            g,
            r(-w, w),
            r(-0.42, 0.32),
            r(0.12, 1.41),
            r(0.08, 0.51),
            i % 3 ? "#eff4e977" : "#2b414166",
          );
      });
      if (z === -3 && (a || b)) {
        pool(x, y + 0.32, a ? 5.8 : 3.45, a ? 1.99 : 1.37);
        fall(x, y + 0.24, h * lift * 0.91, a ? 0.49 : 1.02);
      }
      if (z === -2 && b) {
        pool(x, y + 0.16, 3.4, 1.32);
        fall(x, y + 0.24, h * lift * 0.78, 0.53);
      }
      if (z < -5) stain(g, x, y, 5, 1.45, "#f6f8edcb");
    }
    for (const d of [-1, 1]) {
      if (!(a && d < 0) && !(snow && !a))
        grove(
          k === "ridge" ? "枯" : "松",
          d < 0 ? -5.68 : 3.94,
          d < 0 ? 2.14 : 4.16,
          d < 0 ? 1.33 : 0.64,
        );
      stain(g, d * 8, 3.27, 7, 1.6, "#f4f4efc8");
      for (let i = 0; i < 3; i++)
        stain(g, d * (7 + i * 2), 4 + i, 6, 2.2, "#f4f4efe3");
    }
    const trail = paths(g, k, world);
    if (a) {
      trail(
        [
          [-6, -1],
          [-4.5, 1.36],
          [-5.34, 3],
          [-8.4, 4],
          [-14, 7],
        ],
        "stream",
        1.24,
      );
      grove("松", -7.32, 1.86, 0.87);
      pool(-6.47, -1.59, 0.95, 0.27);
      house(-7.16, -1.24, 0.44, "", true);
      trail(
        [
          [0, 0],
          [1.27, 0.97],
          [5.22, 1.56],
          [9, 3.4],
        ],
        "stone",
        0.69,
      );
    } else if (snow) {
      fall(6.28, -1.23, 3.9, 0.69);
      grove("枯", 5.67, 3.41, 1.01);
      block(-3.1, 1.42, 1.85, 0.3, p.smoke);
      block(-2.76, -0.44, 1.1, 1.92, "#374648");
      block(-2.78, -0.51, 1.16, 0.19, "#fffef9");
      for (let j = 0; j < 3; j++)
        line(-2.48, 0.01 + j * 0.33, -2.2, -0.05 + j * 0.33, 0.046, p.gold);
      trail(
        [
          [0, -0.01],
          [-0.87, 1.54],
          [-4.65, 3.03],
          [-4, 5.64],
          [-1, 9],
        ],
        "snow",
      );
    } else if (b) {
      trail(
        [
          [-5.67, -1.6],
          [-3.84, 1.84],
          [-4.98, 4.11],
          [-9.7, 5.45],
        ],
        "stream",
        1.66,
      );
      flag(5.11, 1.71, true);
      const rock = seed(world, k, "flag-rock");
      slab(g, rock, 4.74, 2.27, 0.66, 0.66, -0.12);
      slab(g, rock + 1, 3.22, 2.9, 1.32, 0.76, -0.07);
      slab(g, rock + 2, 4.18, 3.12, 0.62, 0.4, 0.1);
      slab(g, rock + 3, 2.05, 3.35, 0.38, 0.31, 0.19);
    } else if (k === "ridge") {
      trail(
        [
          [0, 0],
          [-1, 1.47],
          [0.47, 3.8],
          [4.9, 4.83],
          [7, 8],
        ],
        "sand",
      );
      for (let i = 0; i < 11; i++) {
        const x = -4.62 - i * 0.81,
          y = 1.85 + i * 0.28;
        line(x, y, x + 0.23, y - r(1.1, 2.68), 0.049, p.ink);
        if (i % 3 === 0)
          at(x, y, r(0.49, 0.89), () => flag(0, 0), r(-0.11, 0.24));
      }
      for (let i = 0; i < 3; i++)
        at(
          2.6 + i * 1.3,
          2.74 + i * 0.54,
          0.76,
          () => {
            line(0, 0, 1.48, -0.32, 0.103, p.ink);
            line(0.36, -0.28, 0.46, 0.11, 0.075, p.smoke);
            line(0.46, -0.11, 1.45, -0.32, 0.033, p.paper);
          },
          r(-0.4, 0.68),
        );
    }
    stairs(g, k, world);
    if (a) house(4.32, groundY(k, 4.32, -2) - 2.86, 0.63, "望湖", true);
    if (k === "ridge") {
      flag(-3.2, 1.24);
      flag(3.21, -4.56);
    }
    if (snow) grove("松", -3.28, -4.41, 0.62);
    house(
      0,
      groundY(k, 0, -18.6),
      0.95,
      a ? "天池" : snow ? "落雪" : "觀雲",
      true,
      true,
    );
  }
  return { moon, pool, fall, rack, flag, gorge };
}
