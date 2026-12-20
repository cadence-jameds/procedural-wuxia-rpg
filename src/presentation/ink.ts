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
  return { r, path, at, dot, line, wash, birds, pagoda };
}
// A toroidal pulp field: interpolation wraps at the sheet's edges.
// Sample in the landscape's frame. No camera or clock enters the stream.
const size = 768;
let sheet: HTMLCanvasElement | undefined;
export function pulp() {
  const tile = document.createElement("canvas");
  tile.width = tile.height = size;
  const t = tile.getContext("2d")!,
    im = t.createImageData(size, size);
  const { r, line, dot } = brushes(t, 43851);
  function knots(nx: number, ny: number) {
    const a = Float32Array.from({ length: nx * ny }, () => r(-1, 1));
    const at = (i: number, j: number) => a[(j % ny) * nx + (i % nx)];
    return (x: number, y: number) => {
      const u = (x * nx) / size,
        v = (y * ny) / size,
        i = Math.floor(u),
        j = Math.floor(v);
      const s = u - i,
        b = v - j;
      return (
        (at(i, j) * (1 - s) + at(i + 1, j) * s) * (1 - b) +
        (at(i, j + 1) * (1 - s) + at(i + 1, j + 1) * s) * b
      );
    };
  }
  const pulp = knots(11, 9),
    nap = knots(61, 137),
    grain = knots(144, 351);
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const i = 4 * (y * size + x),
        weight = pulp(x, y),
        v =
          weight * 0.53 +
          nap(x, y) * 0.48 +
          grain(x, y) * 0.71 +
          r(-0.65, 0.65);
      im.data[i] = v > 0 ? 255 : 83;
      im.data[i + 1] = v > 0 ? 253 : 74;
      im.data[i + 2] = v > 0 ? 239 : 59;
      im.data[i + 3] = Math.abs(v) * (25 - 6 * weight);
    }
  t.putImageData(im, 0, 0);
  for (let j = 0; j < 11400; j++) {
    const x = r(0, size),
      y = r(0, size),
      l = r(1, j % 9 ? 6 : 16),
      a = r(-0.48, 0.48) + (j % 4 ? 0 : 1.45),
      w = r(0.25, 1.05);
    const c = j % 3 ? "#fffefa65" : "#72522e2a";
    for (const dx of [0, x < 18 ? size : -size])
      for (const dy of [0, y < 18 ? size : -size]) {
        if (
          (dx && x >= 18 && x < size - 18) ||
          (dy && y >= 18 && y < size - 18)
        )
          continue;
        line(
          x + dx,
          y + dy,
          x + dx + l * Math.cos(a),
          y + dy + l * Math.sin(a),
          w,
          c,
        );
        if (!(j % 11)) dot(x + dx, y + dy, w * 1.5, w, "#a17e461f", a);
      }
  }
  return tile;
}
export function paper(
  g: Paper,
  w: number,
  h: number,
  opacity = 1,
  x = 0,
  y = 0,
) {
  sheet ??= pulp();
  const pattern = g.createPattern(sheet, "repeat")!;
  pattern.setTransform(new DOMMatrix().translate(x, y));
  g.save();
  g.globalAlpha *= opacity;
  g.fillStyle = pattern;
  g.fillRect(0, 0, w, h);
  g.restore();
}
// Tapered, split quadratic brush. Wet edges and broken strands share a spine.
export function nib(
  g: Paper,
  n: number,
  x: number,
  y: number,
  u: number,
  v: number,
  bend: number,
  width: number,
  color: string,
  dry = 0.5,
  tip = 0.015,
  strands = 6,
) {
  const { r } = brushes(g, n || 1);
  const len = Math.hypot(u - x, v - y) || 1,
    nx = (y - v) / len,
    ny = (u - x) / len;
  const alpha = g.globalAlpha;
  g.save();
  g.fillStyle = color;
  for (let j = -2; j < strands; j++) {
    const off = j < 0 ? 0 : r(-0.55, 0.55),
      thick =
        j === -2
          ? 1.25 - dry * 0.5
          : j === -1
            ? 0.53 - 0.43 * dry
            : r(0.015, 0.13);
    const lo = j < 0 ? 0 : r(0, 0.36) * dry,
      hi = j < 0 ? 1 : 1 - r(0, 0.64) * dry;
    g.globalAlpha =
      alpha * (j === -2 ? 0.25 * (1 - dry) : j === -1 ? 0.96 : r(0.34, 0.8));
    g.beginPath();
    for (const d of [-1, 1])
      for (let k = 0; k <= 10; k++) {
        const t = lo + ((hi - lo) * (d < 0 ? k : 10 - k)) / 10;
        const arc = 4 * t * (1 - t);
        const a =
          bend * arc +
          width *
            (off + thick * d + r(-0.065, 0.065) * dry) *
            ((1 - t) * 0.65 + arc * 0.65 + tip * t);
        g.lineTo(x + (u - x) * t + nx * a, y + (v - y) * t + ny * a);
      }
    g.fill();
  }
  g.restore();
}
