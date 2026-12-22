import { shore } from "./shingle.ts";
import { brushes, nib, type Paper } from "./ink.ts";
import { seed } from "../core/math.ts";
import { stain } from "./mineral.ts";
// Control points are metres in the painted plane relative to the district origin.
export function paths(g: Paper, k: string, world: string) {
  const n = seed(world, k, "track"),
    { dot, line, r } = brushes(g, n);
  function trail(
    pts: number[][],
    style: "stone" | "sand" | "snow" | "plank" | "stream" = "sand",
    w = 1,
  ) {
    const stream: number[][] = [];
    let last = pts[0],
      step = 0;
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1],
        b = pts[i],
        p = pts[Math.max(0, i - 2)],
        q = pts[Math.min(pts.length - 1, i + 1)];
      const count = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.24);
      for (let j = 1; j <= count; j++) {
        const t = j / count,
          point = a.map(
            (v, l) =>
              v +
              (b[l] - v) * t * t * (3 - 2 * t) +
              0.5 * t * (1 - t) * ((1 - t) * (b[l] - p[l]) - t * (q[l] - v)),
          );
        const [x, y] = point,
          angle = Math.atan2(y - last[1], x - last[0]),
          u = Math.sin(angle),
          v = -Math.cos(angle);
        const wide = w * (0.89 + 0.11 * Math.cos(step * 0.42));
        stain(
          g,
          x,
          y,
          wide * 1.54,
          wide * 0.76,
          style === "snow"
            ? "#a1b7c649"
            : style === "stream"
              ? "#2e68673b"
              : "#ac865a26",
        );
        if (style === "stone" && step % 2 === 0 && r(0, 1) > 0.15) {
          const m = r(0.29, 0.64) * wide,
            dx = r(-0.25, 0.25),
            c = r(0.14, 0.24);
          g.save();
          g.translate(x + dx, y);
          g.rotate(r(-0.41, 0.41));
          g.beginPath();
          for (let a = 0; a < 7; a++)
            g.lineTo(
              m * r(0.76, 1.23) * Math.cos(a * 0.9),
              c * r(0.78, 1.32) * Math.sin(a * 0.9),
            );
          g.closePath();
          g.fillStyle = "#54595279";
          g.fill();
          g.translate(0, -0.06);
          nib(g, n + step, -m, -0.08, m, -0.06, 0.04, c, "#fffbe8af", 0.21);
          g.restore();
        }
        if (style === "stream") {
          const h = wide * (0.87 + 0.23 * Math.sin(step / 9));
          stream.push([x, y, h, u, v]);
          dot(x, y, h, h, "#558983");
        }
        if (style === "plank") {
          const h = wide * 0.77;
          line(x - h * u, y - h * v, x + h * u, y + h * v, 0.32, "#50372c");
          line(
            x - h * u,
            y - h * v,
            x + h * u,
            y + h * v,
            0.19,
            step % 3 ? "#ad8658" : "#866548",
          );
          if (step % 6 === 0 && style === "plank") {
            line(
              x - h * u,
              y - h * v,
              x - h * u,
              y - h * v - 0.52,
              0.118,
              "#403531",
            );
            dot(x - h * u, y - h * v - 0.54, 0.09, 0.062, "#dec291");
          }
        }
        for (const sign of [-1, 1]) {
          const l = wide * r(0.78, 1.44) * sign;
          dot(
            x + u * l,
            y + v * l,
            r(0.05, 0.19),
            r(0.018, 0.056),
            style === "snow" ? "#697e9159" : "#30493b52",
            r(-0.57, 0.54),
          );
          if (step % 3 === 0)
            nib(
              g,
              n + step,
              x + u * l,
              y + v * l,
              x + u * l + r(0.19, 0.74),
              y + v * l + r(-0.09, 0.04),
              0.02,
              0.092,
              "#fffcedb5",
              0.7,
              0.01,
              3,
            );
        }
        last = point;
        step++;
      }
    }
    if (!stream.length) return;
    for (const [x, y, h] of stream)
      stain(g, x, y, h * 0.96, h * 0.82, "#94cdbd94");
    const banks = [shore(g, n + 274, k), shore(g, n + 981, k)];
    for (const [i, [x, y, h, u, v]] of stream.entries()) {
      for (const d of [-1, 1]) {
        banks[d < 0 ? 0 : 1](i, x + u * h * d, y + v * h * d, u * d, v * d);
        r(0, 1);
      }
    }
    for (const [x, y, h] of stream)
      for (let j = 0; j < 9; j++) {
        const a = x + r(-0.46, 0.36) * h,
          b = y + r(-0.51, 0.51) * h;
        line(
          a,
          b,
          a + r(0.05, 0.4) * h,
          b + 0.009,
          r(0.008, 0.031),
          j % 4 ? "#ffffffa8" : "#27404776",
        );
      }
  }
  return trail;
}
