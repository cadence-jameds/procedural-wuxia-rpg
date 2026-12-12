import { brushes, paper, type Paper } from "./ink.ts";
import { seed } from "../core/math.ts";
import { bleed, mountains, pine } from "./shanshui.ts";
function plate(w: number, h: number, draw: (g: Paper) => void) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  draw(canvas.getContext("2d")!);
  return canvas;
}
function cottage(school: boolean, side: boolean, market = false) {
  return plate(600, 410, (g) => {
    const { dot, at, path, line, r, wash } = brushes(g, 94824);
    const dark = "#282726",
      gold = "#dcb36a";
    g.translate(300, 350);
    dot(-8, 8, 242, 45, "#1c363336");
    for (let i = 0; i < 5; i++) {
      g.fillStyle = i % 2 ? "#65716b" : "#a5aa92";
      g.fillRect(-210 - i * 4, -19 + i * 7, 420 + i * 8, 9);
      g.fillStyle = "#b7ad91";
      g.fillRect(-80 - i * 6, -13 + i * 6, 160 + i * 12, 3);
    }
    g.fillStyle = wash(-171, -20, "#766e5c", "#ece1c0", "#c1b393");
    g.fillRect(-204, -192, 408, 172);
    for (let i = 0; i < 430; i++) {
      const u = r(-204, 204),
        v = r(-175, -22);
      line(u, v, u + r(-4, 4), v + r(-1, 18), r(0.3, 2), "#76654b35");
    }
    for (const h of [-165, -146, -32]) line(-212, h, 212, h, 11, "#4b392a");
    for (const side of [-1, 1]) {
      g.save();
      g.scale(side, 1);
      for (const x of [70, 201]) {
        line(x, -186, x, -21, 15, "#342822");
        line(x - 4, -154, x - 4, -24, 4, "#92543b");
        line(x, -33, x, -18, 19, dark);
        path("M" + (x - 8) + " -112l-29 -37h39z", "#49362c");
      }
      g.fillStyle = "#3e3026";
      g.fillRect(0, -146, 63, 127);
      g.fillRect(94, -126, 81, 73);
      for (let i = 0; i < 6; i++) {
        g.fillStyle = "#966343";
        g.fillRect(i * 10, -138, 1, 111);
        g.fillStyle = gold;
        g.fillRect(100 + i * 12, -119, 7, 57);
      }
      for (let j = 0; j < 5; j++)
        line(99, -116 + j * 13, 168, -116 + j * 13, 3, dark);
      line(84, -50, 184, -50, 6, dark);
      dot(12, -71, 4, 5, gold);
      // Paper lanterns
      line(219, -204, 219, -116, 2, dark);
      for (const t of [-2, 0, 2])
        line(219 + t, -103, 220 + t * 2, -62, 2, "#be5726");
      dot(219, -114, 16, 25, "#9d2616");
      dot(215, -113, 9, 21, "#e84f28");
      for (let j = 0; j < 7; j++)
        line(205, -129 + j * 5, 233, -129 + j * 5, 1, "#ffad4770");
      for (const h of [-138, -90]) line(210, h, 228, h, 6, "#3f281b");
      g.restore();
    }
    function roof(y: number, k: number) {
      at(0, y, k, () => {
        path(
          "M-287 -60Q-252 -17 -101 -119L-113 -140Q-65 -112 0 -116Q74 -112 113 -140L101 -119Q240 -26 287 -60L268 -28Q197 3 0 -3Q-195 4 -268 -28Z",
          dark,
        );
        for (let i = -60; i <= 60; i++) {
          const x = i * 4.52,
            z = Math.pow(Math.abs(i) / 60, 2.8);
          line(
            x * 0.38,
            -109 - 14 * z,
            x,
            -14 - 29 * z,
            3,
            i % 4 ? "#55514e" : "#867d70",
          );
          line(x * 0.38, -109 - 14 * z, x * 0.68, -63 - 21 * z, 2, "#233739");
          dot(x, -9 - z * 30, 2, 3, "#a19172");
        }
        path(
          "M-285 -67Q-255 -25 -108 -122Q-240 -16 -285 -67M285 -67Q255 -25 108 -122Q240 -16 285 -67",
          "#a19475",
        );
        path(
          "M-130 -147Q-96 -121 0 -127Q98 -121 130 -147L108 -117Q0 -100 -108 -117Z",
          dark,
        );
        for (let i = -9; i <= 9; i++) {
          const v = Math.pow(Math.abs(i) / 9, 3) * 22;
          line(i * 13, -3 - v, i * 13, 10 - v, 6, "#653a24");
          dot(i * 13, 6 - v, 2, 3, gold);
        }
      });
    }
    if (school && side) roof(-232, 0.75);
    roof(-155, 1);
    g.fillStyle = "#171f20";
    g.fillRect(-55, -162, 110, 43);
    g.strokeStyle = "#a9874c";
    g.lineWidth = 2;
    g.strokeRect(-52, -159, 104, 36);
    g.font = "bold 25px serif";
    g.textAlign = "center";
    g.fillStyle = gold;
    g.fillText(
      school
        ? side
          ? "雲 松"
          : "聽 雲"
        : side
          ? market
            ? "白 沙"
            : "青 溪"
          : "客 棧",
      0,
      -133,
    );
  });
}

// Finite memoization of brushwork, reconstructed in memory on entry.
// Plates are shared across positions but keyed by seed and habitat.
function motif(id: number, n: number, place: string) {
  if (id === 3) return cottage(place === "loc.school", place !== "loc.market");
  if (id === 0)
    return plate(770, 480, (g) => {
      g.translate(385, 370);
      pine(g, n);
    });
  return plate(380, 380, (g) => {
    const { at, dot, r, line, path } = brushes(g, n);

    if (id === 1) {
      for (let j = 0; j < 6; j++) {
        const u = r(108, 254),
          v = r(32, 140),
          d = r(-79, 75);
        const c = ["#252e2c", "#505748", "#6b725f"][j % 3];
        line(u, 342, u + d, v, r(3, 6), c);
        for (let i = 1; i < 12; i++) {
          const x = u + (d * i) / 12,
            y = 342 + ((v - 342) * i) / 12;
          line(x - 3, y, x + 3, y, 1.65, "#e3d9c1");
          if (i < 5) continue;
          const dx = r(-78, 78);
          line(x, y, x + dx, y - 26, 1.5, c);
          for (let t = 0; t < 7; t++)
            at(
              x + dx,
              y - 26,
              r(0.36, 1.17),
              () => path("M0 0Q16 -7 50 9Q21 0 0 0", c),
              r(-1.3, 1.4) + (dx < 0 ? Math.PI : 0),
            );
        }
      }
    }
    if (id === 2) {
      const { layer } = mountains(g, n);
      dot(189, 319, 174, 17, "#302c233e");
      for (let i = 0; i < 4; i++) {
        const x = r(85, 286),
          y = r(223, 285),
          w = r(36, 92);
        layer(
          [
            [x - w, 315],
            [x - w * 0.5, y],
            [x + 15, y - 12],
            [x + w * 0.63, y + 26],
            [x + w, 316],
          ],
          319,
          1,
          0.155,
        );
      }
    }
    for (let j = 0; j < 85; j++) {
      const x = r(52, 327),
        y = r(306, 345);
      line(x, y, x + r(-22, 18), y - r(4, 33), r(0.7, 2.9), "#424134a0");
      dot(x, y, r(1, 7), r(0.5, 3), "#322e25ac");
    }
  });
}

export function landscape() {
  const plates = new Map<number, HTMLCanvasElement>();
  let group = "",
    grain = 0,
    habitat = "";
  function stamp(
    g: Paper,
    index: number,
    x: number,
    y: number,
    width: number,
    flip: boolean,
  ) {
    const id = index * 3 + (index === 3 ? 0 : Number(flip));
    let sheet = plates.get(id);
    if (!sheet) {
      sheet = motif(index, seed(String(grain), habitat, String(id)), habitat);
      plates.set(id, sheet);
    }
    if (index === 0) width *= 2;
    const height = (width * sheet.height) / sheet.width;
    g.save();
    g.translate(x, y);
    if (flip) g.scale(-1, 1);
    g.drawImage(
      sheet,
      -width * 0.5,
      -height * (index === 3 ? 0.85 : index === 0 ? 0.77 : 0.88),
      width,
      height,
    );
    g.restore();
  }

  const sky = document.createElement("canvas");
  let key = "";
  function backdrop(
    g: Paper,
    w: number,
    h: number,
    n: number,
    place: string,
    night: boolean,
  ) {
    const version = [w, h, n, place, night].join();
    if (key !== version) {
      key = version;
      sky.width = w;
      sky.height = h;
      const t = sky.getContext("2d", {
        alpha: false,
        willReadFrequently: true,
      })!;
      const { r, wash, dot, at, path, line } = brushes(
        t,
        seed(String(n), place, "mist"),
      );
      const nextGroup = [n, place].join();
      if (group !== nextGroup) {
        group = nextGroup;
        grain = n;
        habitat = place;
        plates.clear();
      }
      const cool = place === "loc.cavern" || place === "loc.summit";
      const grove = place === "loc.bamboo";
      const village = place === "loc.qingxi" || place === "loc.market";
      const water = place === "loc.ferry";
      const school = place === "loc.school";
      const base = cool ? "#d3d6d1" : grove ? "#e8e0d0" : "#f0e3d0";
      const pale = cool ? "#9daaa7" : "#c4b69f";
      t.fillStyle = wash(0, h, "#f5ebdf", base, base, pale);
      t.fillRect(0, 0, w, h);
      const bottom = h * (w < h ? 0.49 : 0.46);
      // Use a constant virtual height to avoid changing stroke widths with DPI.
      const k = bottom / 395,
        W = w / k;
      t.save();
      t.scale(k, k);
      const { range, layer, boat, fog, falls } = mountains(
        t,
        seed(String(n), place, "cliffs"),
      );
      range(W, 240, 270, 0.24, Math.ceil(W / 180));
      range(
        W,
        water ? 202 : 307,
        water ? 149 : 286,
        0.46,
        Math.ceil(W / 222),
        18,
      );
      fog(W, 210, 56);
      for (const side of [-1, 1]) {
        const d = r(0.22, 0.39) * W;
        t.save();
        if (side > 0) {
          t.translate(W, 0);
          t.scale(-1, 1);
        }
        const peak = r(-32, 92) + (water ? 120 : school ? 82 : 0);
        layer(
          [
            [-60, peak + 75],
            [d * 0.18, peak],
            [d * 0.45, peak + 21],
            [d * 0.61, peak + 127],
            [d * 0.77, peak + 119],
            [d * 0.85, 235],
            [d + 42, water ? 259 : 318],
          ],
          water ? 265 : 332,
          0.73,
          0.14,
          38,
        );
        if (!village && !water && !grove && side === 1)
          falls(d * 0.56, peak + 114, 181, 19);
        t.restore();
      }
      if (water) {
        for (let j = 0; j < 490; j++) {
          const x = r(-14, W),
            y = r(215, 375);
          line(
            x,
            y,
            x + r(7, 96),
            y + r(-2, 2),
            r(0.5, 1.8),
            j % 3 ? "#43454634" : "#ffffff98",
          );
        }
        boat(W * 0.48, 271, Math.min(1.14, W / 420));
      } else if (village || school) {
        // A low, wooded bank with rows of limewashed houses, shutters and
        // dry-brushed tiled roofs. Keep the centre open over the arch.
        for (const side of [-1, 1]) {
          t.save();
          if (side > 0) {
            t.translate(W, 0);
            t.scale(-1, 1);
          }
          const shore = W * (side < 0 ? 0.41 : 0.48);
          const density = place === "loc.market" ? 58 : school ? 149 : 93;
          layer(
            [
              [-40, 158],
              [shore * 0.27, 163],
              [shore * 0.61, 194],
              [shore, 255],
              [shore + 50, 305],
            ],
            330,
            0.82,
            0.12,
            53,
          );
          for (let j = 0; j < 2; j++) {
            for (
              let x = r(-52, 4);
              x < shore - 20;
              x += r(0.72, 1.32) * density
            ) {
              const height = r(0.64, 1.13) * (j ? 0.92 : 0.68);
              const y =
                208 + j * 36 + Math.pow(Math.max(0, x / shore), 1.7) * 62;
              t.globalAlpha = j ? 0.95 : 0.69;
              at(x, y, height, () => {
                t.scale(r(0.81, 1.48), 1);
                path("M-41 0V-54H26L44 -35V0Z", "#ece3d2");
                path("M26 -54L44 -35V0H24Z", "#8c8276");
                line(-42, -5, 44, -5, 7, "#59524b");
                for (let i = -38; i <= 22; i += 13) {
                  line(i, -36, i, -4, 2.4, "#403b35");
                  if (r(0, 1) < 0.69)
                    line(i + 6, -28, i + 6, r(-18, -6), 8, "#524941");
                }
                path(
                  "M-55 -44L-30 -62Q-10 -57 30 -62L48 -36L28 -49L16 -33Q-38 -32 -55 -44",
                  "#383736",
                );
                for (let i = -24; i < 28; i += 2.4)
                  line(i, -58, i - 13, -36, r(0.5, 1.5), "#d4cbba72");
                line(-31, -61, 31, -61, 2.5, "#302d2a");
                for (let i = 0; i < 24; i++) {
                  const u = r(-41, 40);
                  line(u, -6, u + r(-2, 2), r(-8, -33), r(0.6, 2), "#5a4a3a38");
                }
                if (r(0, 1) < 0.36) dot(-39, -28, 4, 6, "#a6432e");
              });
            }
          }
          t.globalAlpha = 1;
          layer(
            [
              [-40, 207],
              [shore * 0.34, 227],
              [shore * 0.71, 253],
              [shore + 20, 291],
              [shore + 96, 318],
            ],
            340,
            0.93,
            0.09,
            14,
          );
          t.restore();
        }

        if (school) brushes(t).pagoda(W * 0.6, 196, 1.15, "#302b25");
        if (village)
          at(W * 0.46, 309, Math.min(1, W / 610), () => {
            path("M-210 0 Q0 -168 210 0L140 0Q0 -130 -140 0Z", "#887f6f");
            for (let i = -200; i <= 200; i += 16) {
              const y = -84 + 84 * (i / 210) ** 2;
              line(i, y, i, y - 20, 3.3, "#423934");
              dot(i, y - 20, 2.8, 3, "#423934");
              line(
                i,
                y - 15,
                i + 16,
                -99 + 84 * ((i + 16) / 210) ** 2,
                2,
                "#423934",
              );
              line(
                i,
                y,
                i + 16,
                -84 + 84 * ((i + 16) / 210) ** 2,
                3,
                "#332d28",
              );
            }
          });
      }
      fog(W, 316, 51);
      t.restore();
      t.fillStyle = wash(
        bottom * 0.67,
        bottom,
        base + "00",
        base + "43",
        base + "ff",
      );
      t.fillRect(0, bottom * 0.67, w, bottom * 0.34);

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
          x + side * size * 0.04,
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
      bleed(t, Math.min(1, k));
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
    const sheetId = side ? 9 : 10;
    if (!plates.has(sheetId))
      plates.set(
        sheetId,
        cottage(habitat === "loc.school", side, habitat === "loc.market"),
      );
    const sheet = plates.get(sheetId)!;
    g.drawImage(sheet, x - 2.62 * k, y - 2.54 * k, k * 5.24, k * 3.58);
  }
  return { tree, backdrop, hall };
}
