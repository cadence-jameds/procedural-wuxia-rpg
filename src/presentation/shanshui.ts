import { brushes, type Paper } from "./ink.ts";
import { next } from "../core/math.ts";
const { abs, sin, cos, floor, min, max } = Math;
type Pt = [number, number];

// Wet paper pulls neighbouring pigment sideways. Only run on a finished
// painting, never in the animation loop. The lattice stays local to the page.
export function bleed(g: Paper, scale: number) {
  const { width: w, height: h } = g.canvas;
  const image = g.getImageData(0, 0, w, h),
    d = image.data,
    source = new Uint8ClampedArray(d);
  let n = 3580729;
  const rand = () => (n = next(n)) / 4294967296 - 0.5;
  const grid = Float32Array.from({ length: 65536 }, rand);
  const size = max(2, 5 * scale);
  for (let y = 0; y < h; y++) {
    const v = y / size,
      iy = floor(v),
      f = v - iy;
    for (let x = 0; x < w; x++) {
      const u = x / size,
        ix = floor(u),
        t = u - ix,
        k = (iy * 256 + ix) & 32767;
      const field = (a: number) =>
        (grid[a] * (1 - t) + grid[a + 1] * t) * (1 - f) +
        (grid[a + 256] * (1 - t) + grid[a + 257] * t) * f;
      const px = min(
        w - 1,
        max(0, x + Math.round((field(k) * 3.4 + rand() * 1.8) * scale)),
      );
      const py = min(
        h - 1,
        max(0, y + Math.round((field(k + 32000) * 2.7 + rand() * 1.7) * scale)),
      );
      const j = 4 * (y * w + x),
        q = 4 * (py * w + px);
      if (j === q) continue;
      for (let c = 0; c < 4; c++)
        d[j + c] = source[j + c] * 0.29 + source[q + c] * 0.71;
    }
  }
  g.putImageData(image, 0, 0);
}

export function mountains(g: Paper, n: number) {
  const { r, line, dot, path, at, wash } = brushes(g, n);
  const ink = "#242525";
  // Fractal subdivision of the skyline. Each crest supplies both the outline
  // and the starting points for rock fibres, so texture follows the relief.
  function ridge(
    knots: Pt[],
    base: number,
    depth: number,
    rough = 0.105,
    trees = 0,
  ) {
    const pts: Pt[] = [knots[0]];
    function split(a: Pt, b: Pt) {
      const length = Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (length < 3.6) {
        pts.push(b);
        return;
      }
      const bend = r(-rough, rough),
        u = r(0.36, 0.64);
      const m: Pt = [
        a[0] + (b[0] - a[0]) * u + (b[1] - a[1]) * bend,
        a[1] + (b[1] - a[1]) * u + (a[0] - b[0]) * bend,
      ];
      split(a, m);
      split(m, b);
    }
    for (let i = 1; i < knots.length; i++) split(knots[i - 1], knots[i]);
    const top = Math.min(...knots.map((p) => p[1])),
      last = pts.at(-1)!;
    const form = new Path2D();
    form.moveTo(pts[0][0], base);
    for (const [x, y] of pts) form.lineTo(x, y);
    form.lineTo(last[0], base);
    form.closePath();
    g.save();
    g.clip(form);
    g.fillStyle = depth < 0.35 ? "#abb6b5" : "#d5cdbd";
    g.fill(form);
    const phase = r(0, 20),
      tilt = r(-0.18, 0.18);
    for (let j = 1; j < pts.length; j++) {
      const [x, y] = pts[j],
        [px, py] = pts[j - 1];
      const shade =
        sin(x * 0.039 + phase) * 0.29 +
        sin(x * 0.115) * 0.21 +
        sin(x * 0.013 + phase) * 0.37;
      const length = (base - y) * r(0.18, 1.15);
      const dx = tilt + sin(x * 0.016 + phase) * 0.22;
      if (j % 2 === 0 && (depth > 0.27 || j % 6 === 0)) {
        const p = new Path2D();
        p.moveTo(x, y);
        let u = x,
          v = y;
        for (let i = 1; i <= 8; i++) {
          const a = i / 8;
          const z = y + a * length;
          u =
            x +
            dx * (z - y) +
            sin(z * 0.051 + phase) * 4 +
            sin(z * 0.017) * 6 +
            r(-2.5, 2.5);
          v = z + r(-2, 2);
          p.lineTo(u, v);
        }
        g.strokeStyle = shade > 0 ? "#2733371a" : "#fef3db22";
        g.lineWidth = r(4, 27);
        g.stroke(p);
        if (depth > 0.29) {
          g.strokeStyle = shade > 0.17 ? "#28252270" : "#483d3226";
          g.lineWidth = r(0.25, 2.4);
          g.stroke(p);
          if (j % 4 === 0) {
            for (let i = 0; i < 6; i++) {
              const z = r(1, 22);
              line(
                px,
                py + z,
                x + 6,
                y + z + r(-3, 2),
                r(0.3, 1.5),
                "#312d2856",
              );
            }
          }
        }
      }
      if (depth > 0.27) line(px, py, x, y, r(0.7, 4), ink + "ab");
    }
    // Broken shelves and slanting axe strokes, interrupted by bare paper.
    if (depth > 0.32) {
      for (let j = 0; j < pts.length; j += 4) {
        const [x, y] = pts[j],
          h = base - y;
        const dry = sin(0.049 * x + phase);
        if (dry < -0.36) continue;
        const y0 = y + r(0.0, 0.64) * h;
        const z = r(6, 22),
          a = r(-0.8, 0.4);
        for (let i = 0; i < 8; i++) {
          const b = r(-3, 8),
            u = x + r(-6, 3),
            v = y0 + b;
          line(
            u,
            v,
            u + z * r(0.47, 1.2),
            v + z * a + r(-2, 2),
            r(0.3, 1.9),
            i % 3 ? "#29282268" : "#eedccc7c",
          );
        }
        const span = r(0.13, 0.55) * h;
        for (let i = 0; i < 4; i++) {
          const offset = r(-5, 8);
          const u = x + offset,
            v = y0 + r(-3, 6);
          const pen = new Path2D();
          pen.moveTo(u, v);
          pen.bezierCurveTo(
            u - z * 0.69,
            v + z,
            u + span * tilt + 5,
            v + span * 0.52,
            u + span * tilt - 4,
            v + span,
          );
          g.strokeStyle = i === 0 ? "#272e3235" : "#3c373351";
          g.lineWidth = i === 0 ? 7 : r(0.36, 1.62);
          g.stroke(pen);
        }
      }
    }

    if (depth < 0.95) {
      g.fillStyle = wash(
        top,
        base,
        "#f4ebde00",
        "#ece4d710",
        "#f3eada46",
        "#f6eee1ff",
      );
      g.fill(form);
    }
    g.restore();
    if (depth < 0.32) return;
    for (let j = 0; j < pts.length; j += 2) {
      const [x, y] = pts[j];
      if (r(0, 1) < 0.44)
        dot(x, y + r(-1, 5), r(0.5, 3.8), r(0.4, 2), "#1f2423a3", r(-0.6, 0.6));
      if (trees && r(0, 1) < 0.16 && y < base - 15) {
        const h = trees * r(0.22, 1.26);
        line(x, y, x - 1, y - h, 1.35, ink);
        for (let i = 0; i < 13; i++) {
          const a = r(0.14, 1);
          dot(
            x + r(-0.18, 0.18) * h * (1 - a),
            y - a * h,
            h * r(0.05, 0.2) * (1 - a) + 0.65,
            h * 0.055,
            ink + "d5",
            r(-0.6, 0.55),
          );
        }
      }
    }
  }
  function layer(
    knots: Pt[],
    base: number,
    depth: number,
    rough = 0.105,
    trees = 0,
  ) {
    g.save();
    g.globalAlpha *= depth;
    ridge(knots, base, depth, rough, trees);
    g.restore();
  }
  function range(
    width: number,
    base: number,
    height: number,
    depth: number,
    steps: number,
    trees = 0,
  ) {
    const p: Pt[] = [];
    for (let i = -1; i <= steps; i++) {
      const x = (width * i) / steps,
        w = width / steps;
      const y = base - height * r(0.45, 1.04);
      p.push(
        [x, base - height * r(0.18, 0.45)],
        [x + w * r(0.19, 0.48), y],
        [x + w * r(0.51, 0.8), y + height * r(-0.1, 0.16)],
      );
    }
    layer(p, base, depth, 0.13, trees);
  }
  function fog(w: number, y: number, h: number) {
    for (let j = 0; j < 240; j++) {
      dot(
        r(-30, w + 30),
        y + r(-h, h),
        r(10, w * 0.22),
        r(1, h * 0.55),
        j % 4 ? "#fff8ec0e" : "#f2ebe614",
        r(-0.13, 0.06),
      );
    }
  }
  function boat(x: number, y: number, k: number) {
    at(x, y, k, () => {
      for (let i = 0; i < 66; i++) {
        const a = r(-52, 38),
          b = r(1, 26);
        line(
          a,
          b,
          a + r(3, 26),
          b,
          r(0.16, 1),
          i % 3 ? "#44454646" : "#fffaf0",
        );
      }
      path("M-59 -10Q-16 2 61 -11L42 -1Q13 4 -44 0Z", ink);
      path("M-23 -6Q-21 -21 -13 -21H12Q20 -20 21 -5Z", "#574943");
      for (let i = -17; i < 17; i += 4) line(i, -18, i - 3, -6, 1, "#e5dacba6");
      line(11, -36, 65, 8, 1.3, ink);
      path("M25 -5L28 -26L18 -26L31 -33L41 -26L33 -26L38 -7Z", ink);
    });
  }
  function falls(x: number, y: number, h: number, w: number) {
    for (let j = 0; j < 65; j++) {
      const dx = r(-0.5, 0.5) * w;
      g.strokeStyle = j % 5 ? "#fff9eb61" : "#7a888734";
      g.lineWidth = r(0.3, 2.6);
      const p = new Path2D();
      p.moveTo(x + dx, y);
      p.bezierCurveTo(
        x + dx - w * 0.45,
        y + 4,
        x + dx - w * 0.68,
        y + h * 0.32,
        x + dx - w * 0.92 + r(-4, 5),
        y + h * r(0.72, 1),
      );
      g.stroke(p);
      dot(
        x - w + dx * r(1, 4),
        y + h * r(0.85, 1.04),
        r(2, w),
        r(1, 9),
        "#fff8ea26",
      );
    }
  }
  return { layer, range, fog, boat, falls };
}

// Crooked trunk, alternating forks and individual needle fans.
export function pine(g: Paper, n: number, crown = 0) {
  const { r, line, dot } = brushes(g, n);
  const ink = "#232425";
  function bough(
    x: number,
    y: number,
    angle: number,
    len: number,
    w: number,
    d: number,
  ) {
    for (let j = 0; j < 5; j++) {
      angle += r(-0.43, 0.39);
      const u = x + cos(angle) * len * 0.21,
        v = y + sin(angle) * len * 0.21;
      line(x, y, u, v, w, ink);
      dot(u, v, w * 0.5, w * 0.5, ink);
      if (w > 3) {
        for (let i = 0; i < 7; i++) {
          const h = r(-0.44, 0.35) * w;
          line(
            x,
            y + h,
            u + r(-1, 1),
            v + h,
            r(0.25, 1.9),
            i % 3 ? "#b39d7e90" : "#090b0c",
          );
        }
      }
      x = u;
      y = v;
      w *= 0.92;
    }
    if (d > 0) {
      bough(x, y, angle + r(-0.35, 0.42), len * r(0.68, 0.84), w, d - 1);
      bough(
        x,
        y,
        angle + (r(0, 1) < 0.5 ? -1 : 1) * r(0.6, 1.4),
        len * 0.62,
        w * 0.6,
        d - 1,
      );
    } else {
      g.save();
      g.translate(x, y);
      g.rotate(crown);
      x = 0;
      y = 0;
      for (let j = 0; j < 8; j++) {
        const u = x + r(-26, 26),
          v = y + r(-10, 2);
        line(x, y, u, v, r(0.5, 1.4), ink);
        dot(u, v, 13, 5, "#161d1dc9");
        for (let i = 0; i < 28; i++) {
          const a = r(-3.45, 0.24),
            h = r(5, 17);
          line(
            u,
            v,
            u + cos(a) * h,
            v + sin(a) * h * 0.55,
            r(0.39, 1.57),
            i % 7 ? ink : "#797562",
          );
        }
      }
      g.restore();
    }
  }
  g.save();
  g.lineCap = "round";
  bough(0, 0, -1.76, 98, 19, 4);
  bough(-4, -35, -2.88, 66, 9, 3);
  bough(-4, -35, -0.35, 69, 8, 3);
  g.restore();
}
