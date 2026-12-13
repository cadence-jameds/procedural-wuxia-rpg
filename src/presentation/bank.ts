import { brushes, paper, type Paper } from "./ink.ts";
import { seed } from "../core/math.ts";
import { loc } from "../content/data.ts";

// One reusable 16 m square plate in the ground projection. Its ragged banks
// blend into the meadow without changing the simulation's walkable spaces.
export function riverbank() {
  let key = "";
  const sheet = document.createElement("canvas");
  sheet.width = 1024;
  sheet.height = 564;
  function repaint(place: string, world: string, color: string) {
    const g = sheet.getContext("2d")!;
    g.clearRect(0, 0, 1024, 564);
    const { r, dot, path, line, at } = brushes(g, seed(world, place, "bank"));
    const dock = place === "loc.ferry",
      cave = place === "loc.cavern",
      stone = loc[place].safe && !dock && place !== "loc.valley";
    g.save();
    g.translate(512, 282);
    for (let i = 0; i < 9; i++) {
      g.globalAlpha = 0.12;
      g.fillStyle = i === 0 ? "#85755c" : color;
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
    g.globalAlpha = 0.72;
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
    if ((stone && place !== "loc.qingxi" && place !== "loc.school") || cave) {
      g.globalAlpha = 0.5;
      for (let row = -6; row <= 6; row++) {
        const y = row * 25,
          limit = (cave ? 315 : 359) - row * row * 3.5;
        for (let x = -limit + r(-44, 38); x < limit;) {
          const w = r(48, 105),
            b = r(2, 8);
          if (r(0, 1) > (cave ? 0.25 : 0.04)) {
            g.fillStyle = stone
              ? ["#d4c4ad", "#f9f0e2", "#e1d7c5"][Math.floor(r(0, 3))]
              : ["#9ea59f", "#bdc2bb", "#cdc9c0"][Math.floor(r(0, 3))];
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
    if (place === "loc.school") {
      g.globalAlpha = 0.64;
      g.fillStyle = "#b59163";
      g.fillRect(-380, -163, 760, 329);
      for (let i = -9; i <= 9; i++) {
        line(
          -380,
          i * 18,
          380,
          i * 18,
          15,
          ["#b28661", "#c69e74", "#c9ac84"][Math.abs(i) % 3],
        );
        for (let j = 0; j < 54; j++) {
          const u = r(-381, 330),
            v = i * 18 + r(-8, 8);
          line(u, v, u + r(4, 56), v, 0.85, "#56472a58");
        }
      }
      g.strokeStyle = "#6d3426";
      g.lineWidth = 6;
      g.beginPath();
      g.ellipse(0, 0, 233, 126, 0, 0, Math.PI * 2);
      g.stroke();
      g.lineWidth = 2;
      g.strokeRect(-364, -152, 728, 302);
    }
    if (dock) {
      g.globalAlpha = 0.84;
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
          ["#b49d85", "#a28b76", "#ad9782"][Math.floor(r(0, 3))],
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
    g.globalAlpha = 0.74;
    for (let i = 0; i < 570; i++) {
      const u = r(-420, 420),
        v = r(-183, 218);
      if (Math.abs(u) < 125 && Math.abs(v) < 54) continue;
      const width = r(1, 13);
      line(
        u,
        v,
        u + width,
        v + r(-2, 1),
        r(0.38, 1.45),
        i % 3 ? "#55443940" : "#fff8e7ba",
      );
      if (i % 5 === 0) dot(u, v, 2, 0.93, "#201d1b83");
    }
    for (let j = 0; j < 63; j++) {
      const x = r(-397, 397),
        y = r(-156, 186);
      if (Math.abs(x) < 145 && Math.abs(y) < 54) continue;
      dot(x, y, 6, 1, "#3644314f");
      dot(
        x,
        y - 2,
        r(1, 6),
        r(0.6, 2.2),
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
