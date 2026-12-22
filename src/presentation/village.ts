import { brushes, type Paper } from "./ink.ts";
import { seed } from "../core/math.ts";
import { mountains, pine } from "./shanshui.ts";
function plate(w: number, h: number, draw: (g: Paper) => void) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  draw(canvas.getContext("2d")!);
  return canvas;
}
function cottage(
  school: boolean,
  side: boolean,
  market = false,
  plaque?: string,
) {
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
      plaque ??
        (school
          ? side
            ? "雲 松"
            : "聽 雲"
          : side
            ? market
              ? "白 沙"
              : "青 溪"
            : "客 棧"),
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
  let grain = 0,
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

  function prepare(n: number, place: string) {
    if (grain === n && habitat === place) return;
    grain = n;
    habitat = place;
    plates.clear();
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
        cottage(
          habitat === "loc.school",
          side,
          habitat === "loc.market",
          habitat === "loc.plumhall"
            ? side
              ? "雪 廊"
              : "藥 房"
            : habitat === "loc.reedhall"
              ? side
                ? "劍 院"
                : "葦 渡"
              : undefined,
        ),
      );
    const sheet = plates.get(sheetId)!;
    g.drawImage(sheet, x - 2.62 * k, y - 2.54 * k, k * 5.24, k * 3.58);
  }
  return { tree, prepare, hall };
}
