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
  return { r, path, at, dot, line, wash };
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
