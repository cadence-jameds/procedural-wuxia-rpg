// Landscape brushes. All distances are local to the current transform.
// Each plate owns its random stream. Nothing here advances the world clock.
import { next } from "../core/math.ts";
export type Paper = CanvasRenderingContext2D;
export function brushes(g: Paper, grain = 1759) {
  const rand = () => (grain = next(grain)) / 4294967296;
  const r = (a: number, b: number) => a + rand() * (b - a);
  const path = (d: string, c: string) => {
    g.fillStyle = c;
    g.fill(new Path2D(d));
  };
  function at(x: number, y: number, k: number, draw: () => void, angle = 0) {
    g.save();
    g.translate(x, y);
    g.rotate(angle);
    g.scale(k, k);
    draw();
    g.restore();
  }
  function line(
    x: number,
    y: number,
    u: number,
    v: number,
    w: number,
    c: string,
  ) {
    g.strokeStyle = c;
    g.lineWidth = w;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(u, v);
    g.stroke();
  }
  function dot(x: number, y: number, w: number, h: number, c: string, a = 0) {
    g.fillStyle = c;
    g.beginPath();
    g.ellipse(x, y, w, h, a, 0, Math.PI * 2);
    g.fill();
  }
  function wash(y: number, to: number, ...colors: string[]) {
    const m = g.createLinearGradient(0, y, 0, to);
    colors.forEach((c, i) => m.addColorStop(i / (colors.length - 1), c));
    return m;
  }
  // Fractured contour with chisel marks drawn down from its edge.
  function ridge(
    x: number,
    y: number,
    w: number,
    h: number,
    color: string,
    peaks: number[],
    detail = 1,
  ) {
    const pts: number[] = [];
    function split(a: number, b: number, len: number, amp: number) {
      if (len < 2.2) {
        pts.push(a);
        return;
      }
      const mid = (a + b) / 2 + r(-amp, amp);
      split(a, mid, len / 2, amp * 0.61);
      split(mid, b, len / 2, amp * 0.61);
    }
    for (let i = 1; i < peaks.length; i++)
      split(peaks[i - 1], peaks[i], w / (peaks.length - 1), 0.066);
    const dx = w / pts.length;
    g.save();
    g.translate(x, y);
    g.beginPath();
    g.moveTo(0, h);
    pts.forEach((v, i) => g.lineTo(i * dx, -v * h));
    g.lineTo(w, h);
    g.closePath();
    g.fillStyle = wash(-h, 0, color, color + "d0", color + "00");
    g.fill();
    g.save();
    g.clip();
    for (let i = 0; i < pts.length; i++) {
      const v = -pts[i] * h,
        px = i * dx;
      const slope = (pts[i] - pts[Math.max(0, i - 5)]) * h;
      if (v >= 0) continue;
      const len = r(0.08, 0.8) * -v;
      g.beginPath();
      g.moveTo(px, v);
      for (let j = 1; j <= 5; j++)
        g.lineTo(px - len * j * 0.052 + r(-3, 3), v + (j * len) / 5);
      g.lineTo(px + r(1, 15), v + len * 0.2);
      g.fillStyle = slope > 0 ? "#fffdeb15" : "#16373b0e";
      g.fill();
      for (let j = 0; j < detail * 2; j++) {
        const u = px + r(-5, 5),
          z = v + r(0, len * 0.8);
        line(u, z, u - r(0, 5), z + r(1, 18), r(0.3, 1.4), "#102f351a");
      }
    }
    g.restore();
    if (detail)
      for (let i = 0; i < pts.length; i += 2) {
        if (pts[i] < 0.15 || rand() < 0.44) continue;
        const px = dx * i,
          v = -h * pts[i],
          k = r(0.3, 2) * detail;
        g.globalAlpha = r(0.22, 0.76) * Math.min(1, pts[i] * 2);
        dot(px, v, k * 1.6, k, color);
        if (rand() < 0.27) {
          line(px, v + 1, px + 1, v - 6 * k, 0.45 * k, color);
          for (let j = 0; j < 6; j++)
            dot(
              px + r(-1, 2),
              v - (j + 1) * k,
              (7 - j) * k * 0.39,
              k * 0.81,
              color,
            );
        }
      }
    g.restore();
  }
  function birds(x: number, y: number, k: number) {
    for (const [a, b, m, t] of [
      [0, 0, 1, -0.23],
      [36, -21, 0.77, 0.12],
      [54, 3, 0.5, -0.4],
      [-28, 19, 0.62, 0.24],
      [8, 26, 0.38, 0.04],
      [-64, 22, 0.46, -0.1],
      [86, -33, 0.35, 0.5],
    ]) {
      at(
        x + a * k,
        y + b * k,
        k * m,
        () =>
          path(
            "M-17 -7Q-5 -6 0 -1Q4 -10 15 -11Q4 -7 2 1L0 4Q-4 -3 -17 -7M-2 1L-4 5L2 1",
            "#203333",
          ),
        t,
      );
    }
  }
  function pine(
    x: number,
    y: number,
    k: number,
    ink: string,
    light: string,
    depth = 4,
  ) {
    // Recursively fork the branches, collecting fan-like clusters of needles.
    function branch(
      x: number,
      y: number,
      a: number,
      len: number,
      b: number,
      d: number,
    ) {
      const cx = x + Math.cos(a) * len * 0.64,
        cy = y + Math.sin(a) * len * 0.42,
        u = cx + Math.cos(a + 0.5) * len * 0.35,
        v = y + Math.sin(a) * len;
      line(x, y, cx, cy, b, ink);
      line(cx, cy, u, v, b * 0.78, ink);
      dot(cx, cy, b * 0.54, b * 0.49, ink);
      line(x, y - b * 0.33, cx, cy - b * 0.33, b * 0.18, light);
      if (d > 0) {
        branch(u, v, a + r(-0.62, 0.6), len * r(0.63, 0.86), b * 0.65, d - 1);
        branch(
          cx,
          cy,
          a + (rand() < 0.5 ? -1 : 1) * r(0.57, 1.58),
          len * 0.72,
          b * 0.48,
          d - 1,
        );
        if (d === 2) branch(u, v, -1.55, len * 0.8, b * 0.49, 0);
      } else {
        for (let j = 0; j < 11; j++) {
          const wx = r(-1, 1),
            px = u + wx * 18,
            py = v + r(-5, 3) + wx * wx * 6;
          line(u, v + 2, px, py, 0.68, ink);
          const m = r(4, 10);
          dot(px, py - 1, m, m * 0.41, ink, 0.14 * wx);
          for (let t = 0; t < 21; t++) {
            const f = r(-3.4, 0.21),
              l = m * r(0.6, 1.6);
            line(
              px,
              py,
              px + Math.cos(f) * l,
              py + Math.sin(f) * l * 0.54,
              r(0.28, 1.26),
              t % 6 ? ink : light,
            );
          }
        }
      }
    }
    at(x, y, k, () => {
      g.lineCap = "round";
      branch(0, 0, -1.82, 88, 15, depth);
      branch(-7, -46, -0.65, 52, 7, depth - 1);
      branch(-7, -51, -2.75, 58, 7, depth - 1);
    });
  }
  function pagoda(x: number, y: number, k: number, c: string) {
    at(x, y, k, () => {
      line(0, -65, 0, -116, 1.2, c);
      dot(0, -103, 2, 4, c);
      for (let j = 0; j < 5; j++) {
        const w = 17 + j * 2.5,
          z = -80 + j * 16;
        g.fillStyle = c;
        g.fillRect(-w * 0.58, z, w * 1.16, 18);
        at(0, z, w / 20, () =>
          path("M-24 -5 Q-16 0 0 -14Q14 -1 24 -5L19 0Q0 6 -19 0Z", c),
        );
        for (let i = -1; i <= 1; i++) {
          g.fillStyle = "#ede2c7b9";
          g.fillRect(i * 6 - 1, z + 5, 2, 4);
        }
      }
    });
  }
  return { rand, r, path, at, dot, line, wash, ridge, birds, pine, pagoda };
}
// Grain is a tile of luminance flecks, so it has constant cost at any viewport size.
let grainTile: HTMLCanvasElement;
export function paper(g: Paper, w: number, h: number, opacity = 1) {
  if (!grainTile) {
    const c = (grainTile = document.createElement("canvas"));
    c.width = c.height = 219;
    const t = c.getContext("2d")!,
      im = t.createImageData(219, 219);
    let s = 43851;
    for (let i = 0; i < im.data.length; i += 4) {
      s = next(s);
      im.data[i] = im.data[i + 1] = im.data[i + 2] = s % 2 ? 255 : 0;
      im.data[i + 3] = (s >>> 8) % 26;
    }
    t.putImageData(im, 0, 0);
    const { r, line } = brushes(t, 32783);
    for (let i = 0; i < 650; i++) {
      const x = r(0, 219),
        y = r(0, 219);
      line(x, y, x + r(-4, 4), y + r(-2, 2), r(0.3, 0.9), "#84602c24");
    }
  }
  g.save();
  g.globalAlpha = opacity;
  g.fillStyle = g.createPattern(grainTile, "repeat")!;
  g.fillRect(0, 0, w, h);
  g.restore();
}
