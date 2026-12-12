import { brushes, paper, type Paper } from "./ink.ts";
import { seed } from "../core/math.ts";
import { loc } from "../content/data.ts";

// One reusable 16 m square plate in the ground projection. Its ragged banks
// join the road without changing the simulation's walkable spaces.
export function riverbank() {
  let key = "";
  const sheet = document.createElement("canvas");
  sheet.width = 1024;
  sheet.height = 564;
  function repaint(place: string, world: string, color: string) {
    const g = sheet.getContext("2d")!;
    g.clearRect(0, 0, 1024, 564);
    const { r, dot, path, line, at, wash } = brushes(
      g,
      seed(world, place, "bank"),
    );
    const dock = place === "loc.ferry",
      cave = place === "loc.cavern",
      stone = loc[place].safe && !dock && place !== "loc.valley";
    g.save();
    g.translate(512, 282);
    for (let i = 0; i < 9; i++) {
      g.globalAlpha = 0.38;
      g.fillStyle = i === 0 ? "#213733" : color;
      g.beginPath();
      for (let j = 0; j <= 96; j++) {
        const a = (j * Math.PI) / 48,
          d = r(0.86, 1.02) + 0.046 * Math.sin(a * 7) + 0.043 * Math.sin(a * 3);
        g.lineTo(
          Math.cos(a) * 460 * d,
          Math.sin(a) * (dock ? 148 : 195) * d + i,
        );
      }
      g.fill();
    }
    g.globalAlpha = 1;
    for (let i = 0; i < 1800; i++) {
      const x = r(-442, 442),
        y = r(-196, 196);
      if ((x * x) / 202500 + (y * y) / 40804 > 1) continue;
      dot(
        x,
        y,
        r(1, 55),
        r(0.3, 4),
        i % 3 ? "#203e3510" : "#ffffd724",
        r(-0.13, 0.07),
      );
    }
    if (stone || cave) {
      for (let row = -6; row <= 6; row++) {
        const y = row * 25,
          limit = (cave ? 315 : 359) - row * row * 3.5;
        for (let x = -limit + r(-44, 38); x < limit;) {
          const w = r(48, 105),
            b = r(2, 8);
          if (r(0, 1) > (cave ? 0.25 : 0.04)) {
            g.fillStyle = stone
              ? ["#c3bda5", "#d4ceb6", "#c8c4ad"][Math.floor(r(0, 3))]
              : ["#798b84", "#919f94", "#a2ac9e"][Math.floor(r(0, 3))];
            g.beginPath();
            g.moveTo(x + b, y);
            g.lineTo(x + w - 3, y + r(0, 2));
            g.lineTo(x + w - 1, y + 20);
            g.lineTo(x + w - b, y + 24);
            g.lineTo(x + 2, y + 24);
            g.lineTo(x, y + b);
            g.fill();
            line(x + b, y + 1, x + w * 0.8, y + 1, 1.4, "#fff4d873");
            for (let j = 0; j < 14; j++)
              dot(
                x + r(1, w),
                y + r(1, 22),
                r(0.4, 12),
                r(0.2, 1.6),
                j % 2 ? "#403e3515" : "#fff3d330",
              );
          }
          x += w;
        }
      }
    }
    if (dock) {
      for (let i = -6; i <= 6; i++) {
        const y = i * 22,
          end = r(343, 363);
        line(-end, y + 3, end, y + 3, 23, "#382d24");
        line(
          -end,
          y,
          end,
          y,
          20,
          ["#b0936b", "#997958", "#a98d6c"][Math.floor(r(0, 3))],
        );
        line(-end, y - 9, end, y - 9, 2, "#ecd4969c");
        for (let j = 0; j < 115; j++) {
          const x = r(-end, end - 58),
            z = y + r(-8, 8);
          line(
            x,
            z,
            x + r(3, 59),
            z + 0.22,
            r(0.4, 1.7),
            j % 2 ? "#331f1d33" : "#ffe6ad38",
          );
        }
        for (let x = -320; x <= 320; x += 160) dot(x, y, 2.7, 1.7, "#403027");
      }
      for (let x = -320; x <= 320; x += 128) {
        if (x < 300) {
          g.strokeStyle = "#473629";
          g.lineWidth = 3;
          g.beginPath();
          g.moveTo(x, -169);
          g.quadraticCurveTo(x + 64, -138, x + 128, -169);
          g.stroke();
        }
        at(x, -140, 1, () => {
          path("M-9 0V-45H9V0L1 2Z", "#533827");
          line(-6, -44, -6, -2, 4, "#95754e");
          dot(0, -45, 9, 4, "#d7b980");
          for (let i = 0; i < 3; i++)
            line(-10, -33 + i * 3, 10, -31 + i * 3, 2, "#dbc087");
        });
      }
    }
    for (let i = 0; i < 72; i++) {
      const a = r(-Math.PI, Math.PI),
        x = 415 * Math.cos(a) + r(-39, 39),
        y = 186 * Math.sin(a) + r(-16, 14);
      if (Math.abs(x) < 165 || Math.abs(y) < 70 || (dock && Math.abs(x) < 360))
        continue;
      at(x, y, r(0.24, cave ? 1.48 : 0.89), () => {
        g.scale((i % 2 ? -1 : 1) * r(0.65, 1.19), r(0.52, 1.12));
        dot(0, 3, 58, 7, "#1d383847");
        path(
          "M-58 0L-28 -28L-12 -32L4 -47L36 -38L53 -1Z",
          cave ? "#223734" : "#495948",
        );
        path("M-58 0L-28 -28L-12 -32L4 -47L36 -38L8 -34L-12 -15Z", "#c6c6a69c");
        for (let j = 0; j < 42; j++) {
          const u = r(-21, 33);
          line(u, -r(6, 32), u - r(-7, 11), -r(1, 7), r(0.4, 3), "#97a19151");
        }
        for (let j = 0; j < 16; j++) {
          const u = r(-55, 54);
          line(u, 0, u + r(-11, 9), -r(5, 23), 1.3, "#223936be");
          dot(u, 1, 3, 1.2, "#e6d99877");
        }
      });
    }
    for (let j = 0; j < 155; j++) {
      const x = r(-397, 397),
        y = r(-156, 186);
      if (Math.abs(x) < 145 && Math.abs(y) < 54) continue;
      dot(x, y, 6, 1, "#3644314f");
      dot(
        x,
        y - 2,
        r(2, 8),
        r(0.8, 2.6),
        cave ? "#58736a99" : j % 3 ? "#83632fad" : "#b23717ca",
        r(-1, 1),
      );
    }
    g.restore();
    g.save();
    g.globalCompositeOperation = "source-atop";
    paper(g, 1024, 564, 1);
    g.restore();
  }
  return (g: Paper, place: string, world: string, color: string) => {
    const version = place + ":" + world;
    if (key !== version) {
      repaint(place, world, color);
      key = version;
    }
    const l = loc[place];
    g.drawImage(sheet, l.anchorX / 1000 - 8, l.anchorZ / 1000 - 8, 16, 16);
  };
}
