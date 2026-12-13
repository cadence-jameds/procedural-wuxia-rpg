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
