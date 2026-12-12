import { brushes, paper, type Paper } from "./ink.ts";
import { seed } from "../core/math.ts";
import valley from "../art/valley.webp";
import brush from "../art/brush.webp";

const panorama = new Image(),
  motifs = new Image();
panorama.src = valley;
motifs.src = brush;
// Rectangles on the original sheets. All positioning uses the same world
// projection as the road. Never advance simulation streams for brush texture.
const regions: Record<string, [number, number, boolean]> = {
  "loc.qingxi": [0, 0.42, false],
  "loc.market": [0, 0.77, true],
  "loc.school": [1, 0.79, false],
  "loc.bamboo": [1, 0.17, true],
  "loc.ferry": [1, 0.5, false],
  "loc.valley": [2, 0.45, false],
  "loc.ridge": [2, 0.69, false],
  "loc.cavern": [2, 0.33, true],
  "loc.summit": [2, 0.84, true],
};
const plates = [
  [0, 0, 625, 621],
  [630, 0, 624, 621],
  [0, 825, 626, 303],
  [632, 697, 622, 468],
];
const rows = [
  [1, 423],
  [426, 404],
  [834, 418],
];
// Prepare transparent ink once so overlapping plants are painted with a
// single draw per sprite. Keep the paper highlights inside the brush strokes.
let cutouts: HTMLCanvasElement | undefined;
function stamps() {
  if (cutouts || !motifs.naturalWidth) return cutouts;
  const sheet = document.createElement("canvas");
  sheet.width = motifs.naturalWidth;
  sheet.height = motifs.naturalHeight;
  const c = sheet.getContext("2d")!;
  c.drawImage(motifs, 0, 0);
  const pixels = c.getImageData(0, 0, sheet.width, sheet.height),
    d = pixels.data;
  for (let i = 0; i < d.length; i += 4) {
    const density = 255 - Math.min(d[i], d[i + 1], d[i + 2]);
    d[i + 3] = (density - 5) * 4;
  }
  c.putImageData(pixels, 0, 0);
  return (cutouts = sheet);
}
function stamp(
  g: Paper,
  index: number,
  x: number,
  y: number,
  width: number,
  flip: boolean,
) {
  const sheet = stamps();
  if (!sheet) return;
  const [u, v, a, b] = plates[index],
    h = (width * b) / a;
  g.save();
  g.translate(x, y);
  if (flip) g.scale(-1, 1);
  g.drawImage(
    sheet,
    u,
    v,
    a,
    b,
    -width * (index < 2 ? 0.3 : 0.5),
    -h * 0.92,
    width,
    h,
  );
  g.restore();
}
export function landscape() {
  const sky = document.createElement("canvas");
  let key = "";
  const ready = () =>
    Number(!!panorama.naturalWidth) + 2 * Number(!!motifs.naturalWidth);
  function backdrop(
    g: Paper,
    w: number,
    h: number,
    n: number,
    place: string,
    night: boolean,
  ) {
    const version = [w, h, n, place, night, ready()].join();
    if (key !== version) {
      key = version;
      sky.width = w;
      sky.height = h;
      const t = sky.getContext("2d", { alpha: false })!;
      const { r, wash, dot, at, path, line } = brushes(
        t,
        seed(String(n), place, "mist"),
      );
      const [region, focus, mirror] = regions[place] ?? regions["loc.qingxi"];
      const [v, rowHeight] = rows[region];
      // Keep the sail at the ferry. The school faces the distant eastern
      // shore, the forest frames a narrow view of the western foothills.
      const grove = place === "loc.bamboo";
      const [u, span] = grove
        ? [0, 520]
        : place === "loc.school"
          ? [717, 535]
          : [0, 1254];
      const cool = place === "loc.cavern" || place === "loc.summit";
      const base = cool ? "#d3d6d1" : region === 1 ? "#e8e0d0" : "#f0e3d0";
      const pale = cool ? "#9daaa7" : "#c4b69f";
      t.fillStyle = wash(0, h, "#f5ebdf", base, base, pale);
      t.fillRect(0, 0, w, h);
      const portrait = w < h;
      const bottom = h * (portrait ? 0.49 : 0.46);
      if (panorama.naturalWidth) {
        const b =
          region === 1 && span < 1254
            ? Math.min(rowHeight, Math.ceil((bottom * span) / w) + 65)
            : rowHeight;
        const width = Math.max(w, (bottom * span) / b) * r(1.025, 1.085);
        const height = (width * b) / span;
        const off = Math.max(
          w - width,
          Math.min(0, w * 0.5 - width * (focus + r(-0.026, 0.026))),
        );
        t.save();
        if (mirror) {
          t.translate(w, 0);
          t.scale(-1, 1);
        }
        t.drawImage(
          panorama,
          u,
          v,
          span,
          b,
          off,
          bottom - height,
          width,
          height,
        );
        t.restore();
        t.fillStyle = wash(
          bottom * 0.73,
          bottom,
          base + "00",
          base + "33",
          base + "ff",
        );
        t.fillRect(0, bottom * 0.73, w, bottom * 0.28);
      }
      if (grove) {
        // Dense, pale groves in the distance, then a few darker culms
        // framing the centre. Only repainted when the backdrop changes.
        for (let i = 0; i < 18; i++) {
          const near = i >= 12;
          const width = Math.min(w * 0.67, h * (near ? 0.62 : 0.43));
          const right = i % 2 === 0;
          const edge = w * (near ? r(-0.09, 0.16) : r(-0.12, 0.46));
          t.globalAlpha = near ? r(0.54, 0.85) : r(0.12, 0.35);
          stamp(
            t,
            1,
            right ? w - edge : edge,
            h * r(0.34, 0.47),
            width * r(0.66, 1.3),
            right,
          );
        }
        t.globalAlpha = 1;
      }
      // Thinned washes and broken horizontal brush lines across the path.
      for (let i = 0; i < 2300; i++) {
        const x = r(0, w),
          y = r(bottom * 0.9, h);
        dot(
          x,
          y,
          r(0.5, w * 0.096),
          r(0.18, h * 0.008),
          i % 2 ? "#776b590a" : "#fffbe810",
          r(-0.08, 0.08),
        );
      }
      for (const side of [-1, 1]) {
        const x = side === 1 ? w : 0;
        const bamboo = ["loc.bamboo", "loc.valley"].includes(place);
        const size = Math.min(0.41 * w, 0.51 * h);
        t.globalAlpha = 0.65;
        stamp(
          t,
          bamboo ? 1 : 0,
          x + side * size * 0.18,
          h * r(0.59, 0.77),
          size * r(0.7, 1.14),
          side === 1,
        );
        t.globalAlpha = 0.86;
        stamp(
          t,
          2,
          x - side * size * 0.14,
          h * r(0.76, 0.89),
          size,
          side === 1,
        );
        t.globalAlpha = 1;
      }
      if (place === "loc.cavern") {
        at(0, 0, 1, () => {
          t.scale(w / 1000, h / 900);
          path(
            "M0 470V0H1000V450L916 361L874 246L802 171L731 181L691 112L572 81L398 109L293 90L221 175L149 158L96 331Z",
            "#292a2a",
          );
          for (let i = 0; i < 450; i++) {
            const x = r(0, 1020);
            line(
              x,
              -20,
              x - r(9, 50),
              r(16, 87) + Math.abs(x - 500) * 0.114,
              r(1, 22),
              "#88857e20",
            );
          }
        });
      }
      if (night || cool) {
        t.fillStyle = night ? "#1d33466b" : "#37495630";
        t.fillRect(0, 0, w, h);
        if (night) {
          const x = w * 0.53,
            y = h * 0.154;
          const glow = t.createRadialGradient(x, y, 0, x, y, h * 0.13);
          glow.addColorStop(0, "#fffde0df");
          glow.addColorStop(1, "#e9fdff00");
          t.fillStyle = glow;
          t.fillRect(0, 0, w, h * 0.32);
          dot(x, y, h * 0.03, h * 0.03, "#fffbe6");
        }
      }
      paper(t, w, h, 0.55);
    }
    g.drawImage(sky, 0, 0);
  }
  function tree(
    g: Paper,
    x: number,
    y: number,
    k: number,
    n: number,
    bamboo: boolean,
    rock: boolean,
  ) {
    stamp(
      g,
      rock ? 2 : bamboo ? 1 : 0,
      x,
      y,
      k * (rock ? 2.5 : 4.9),
      !!(n % 2),
    );
  }
  function hall(g: Paper, x: number, y: number, k: number, side: boolean) {
    // Paint a wet edge underneath the ink so the veranda meets the road.
    g.save();
    g.translate(x, y);
    g.scale(k, k * 0.22);
    const base = g.createRadialGradient(0, 0, 0, 0, 0, 3.05);
    base.addColorStop(0, "#48392bd6");
    base.addColorStop(0.62, "#89775cc4");
    base.addColorStop(1, "#d9cbb300");
    g.fillStyle = base;
    g.fillRect(-3.1, -3.1, 6.2, 6.2);
    g.restore();
    if (side) {
      stamp(g, 3, x, y, k * 4.95, false);
    } else {
      stamp(g, 1, x - k * 0.6, y, k * 4.3, false);
      stamp(g, 2, x, y + k * 0.25, k * 3.9, true);
    }
  }
  return { tree, backdrop, hall, ready };
}
