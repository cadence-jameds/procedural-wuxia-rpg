import { brushes, type Paper } from "./ink.ts";
import { seed } from "../core/math.ts";
import type { Site } from "../content/gates.ts";
// Local ink plate, 100 brush units per metre. Architecture stands in elevation.
export function court(
  g: Paper,
  t: Site,
  world: string,
  x: number,
  y: number,
  S: number,
  { tree: stamp, hall }: ReturnType<typeof import("./village.ts").landscape>,
) {
  const { dot, line, at, path, wash, r } = brushes(
    g,
    seed(world, t.code, "court"),
  );
  g.save();
  g.translate(x, y);
  g.scale(S / 100, S / 100);
  const ink = "#273632",
    wood = "#6c4231",
    gold = "#dbb672",
    snow = "#f2f4e8",
    red = "#a43426";
  // Same dry-brush stamps as the base terrain. Each courtyard catches
  // light at a different angle, fixed to the world as the camera moves.
  const side = t.i % 2 ? -1 : 1;
  const stone = (x: number, y: number, k: number) =>
    stamp(g, x, y, k, Math.floor(r(0, 2)), false, true);
  const glow = (x: number, y: number, radius: number, color: string) => {
    const light = g.createRadialGradient(x, y, 0, x, y, radius);
    light.addColorStop(0, color);
    light.addColorStop(1, "#fff2c300");
    g.fillStyle = light;
    g.fillRect(x - radius, y - radius, 2 * radius, 2 * radius);
  };
  const stroke = (d: string, c: string, w: number) => {
    g.strokeStyle = c;
    g.lineWidth = w;
    g.stroke(new Path2D(d));
  };
  const road = (d: string, w = 178) => {
    stroke(d, "#483f3744", w + 19);
    stroke(d, t.i > 5 ? "#d9dfd9" : "#d4c3a4", w);
    g.setLineDash([3, 34]);
    stroke(d, "#584e3833", w);
    g.setLineDash([]);
  };
  const pool = (y: number, w: number, h: number) => {
    dot(0, y, w + 22, h + 20, "#455a52aa");
    g.fillStyle = wash(y - h, y + h, "#274f51", "#669f96", "#426c68");
    g.beginPath();
    g.ellipse(0, y, w, h, 0, 0, 7);
    g.fill();
    for (let j = 0; j < 200; j++) {
      const a = r(0, 6.28),
        u = w * Math.cos(a),
        v = y + h * Math.sin(a);
      dot(
        u,
        v,
        r(12, 65),
        r(4, 16),
        j % 3 ? "#273f3b35" : "#ebe7ce45",
        Math.atan2(-h * Math.cos(a), w * Math.sin(a)),
      );
      if (j % 9 === 0) stone(u, v, r(18, 50));
    }
    for (let j = 0; j < 300; j++) {
      const a = r(0, 6.28),
        d = r(0.1, 0.95),
        u = w * Math.cos(a) * d,
        v = y + h * Math.sin(a) * d;
      line(u, v, u + r(5, 45), v - 2, 2, "#fafbe672");
    }
  };
  const roof = (x: number, y: number, k = 1) =>
    at(x, y, k, () => {
      dot(side * 53, 18, 214, 31, "#2b201d42", 0.1 * side);
      for (let j = 0; j < 18; j++)
        line(-143 + j * 16, -145, -144 + j * 16, -103, 10, "#513828");
      line(-162, -101, 162, -101, 7, ink);
      for (const a of [-140, 140]) {
        line(a, 0, a, -185, 16, wood);
        line(a, 2, a, -16, 22, ink);
        glow(a * 0.8, -112, 92, "#ffbe4377");
        dot(a * 0.8, -113, 13, 21, red);
        line(a * 0.8, -103, a * 0.8, -87, 3, gold);
      }
      line(-172, -140, 172, -140, 18, wood);
      path(
        "M-213 -184 Q-136 -128 -85 -222 L85 -222 Q144 -132 213 -184 Q188 -146 162 -145 H-162 Q-196 -153 -213 -184",
        ink,
      );
      for (let i = -9; i <= 9; i++)
        line(i * 10, -210, i * 16, -153, 3, "#bcba9d7a");
      stroke(
        "M-204 -179 Q-133 -136 -85 -219 H85 Q140 -132 204 -179",
        t.i > 5 ? snow : gold,
        7,
      );
      g.fillStyle = ink;
      g.fillRect(-70, -166, 140, 40);
      g.fillStyle = gold;
      g.font = "bold 27px serif";
      g.textAlign = "center";
      g.fillText(t.name, 0, -136);
    });
  const bridge = (x: number, y: number, k: number, angle = 0) =>
    at(
      x,
      y,
      k,
      () => {
        for (let i = -10; i <= 10; i++) {
          const a = 17 * i;
          line(a, -76, a, 76, 17, ink);
          line(a, -74, a, 74, 15, i % 3 ? "#ab7952" : "#986543");
        }
        for (const d of [-1, 1]) {
          for (let i = -3; i <= 3; i++)
            line(i * 54, d * 72, i * 54, d * 72 - 44, 8, wood);
          line(-172, d * 72 - 32, 172, d * 72 - 32, 6, wood);
        }
      },
      angle,
    );
  const tree = (x: number, y: number, plum: boolean) =>
    at(x, y, r(0.7, 1.4), () => {
      const bend = r(-60, 60);
      line(0, 0, bend, -142, 10, ink);
      for (let j = 0; j < 9; j++) {
        const u = bend + r(-80, 80),
          v = r(-210, -82);
        line(bend * 0.7, -94, u, v, 4, ink);
        if (plum)
          for (let k = 0; k < 19; k++)
            dot(
              u + r(-19, 19),
              v + r(-14, 14),
              r(2, 7),
              4,
              k % 3 ? "#a82438c0" : "#efbcad",
            );
        else {
          dot(u, v, 56, 14, ink);
          dot(u, v - 7, 49, 10, snow);
        }
      }
    });
  const boat = (x: number, y: number) =>
    at(x, y, 1, () => {
      path("M-198 -32Q0 9 198 -32L138 19H-139Z", wood);
      path("M-110 -14Q-80 -133 -34 -98L95 -91L123 -12Z", ink);
      for (let a = -45; a < 98; a += 9) line(a, -93, a + 17, -15, 5, "#bca278");
      line(-109, -138, -109, 0, 6, ink);
      path("M-110 -134 L-44 -124 L-110 -98Z", red);
    });
  if (t.i >= 6) {
    g.fillStyle = wash(-1600, 1600, "#f3f6ffda", "#dce6ede0", "#adc2c977");
    g.fillRect(-6000, -4000, 12000, 8000);
  }
  for (const d of [-1, 1]) {
    const edge = 530 + 36 * t.stage;
    for (let i = 0; i < 9; i++) {
      const a = d * r(edge, 1400),
        b = r(-645, 534);
      stone(a, b, r(33, 114));
      if (i % 3 === 0) stamp(g, a, b, 74, i, t.clan.id === "reed", false);
    }
  }
  if (t.i !== 2 && t.i !== 5) {
    for (const d of [-1, 1]) {
      const a = d * (310 + 50 * t.stage),
        b = t.i === 0 ? -718 : -528;
      stamp(
        g,
        a,
        b,
        t.i === 6 ? 77 : 106,
        t.i + (d + 1) / 2,
        t.clan.id === "reed",
        false,
      );
    }
  }
  switch (t.i) {
    case 0:
      pool(-443, 2200, 310);
      boat(0, -442);
      for (const d of [-1, 1]) {
        road("M0 0L" + d * 1500 + " 0");
        bridge(d * 336, -350, 1.7, 1.57);
        roof(d * 553, -549, 0.72);
      }
      break;
    case 1:
      for (let j = 5; j > 0; j--)
        stroke(
          "M-490 -314 A490 240 0 0 1 490 -314",
          j % 2 ? "#888c7c" : "#c8c8af",
          j * 52,
        );
      pool(-334, 431, 160);
      for (let j = -2; j <= 2; j++) {
        line(j * 125, -361, j * 125, -446, 18, wood);
        dot(j * 125, -448, 11, 6, gold);
      }
      road("M-800 300Q0 -240 800 300");
      break;
    case 2:
      road("M-2200 0Q-800 700 0 0T2100 0");
      for (let j = 0; j < 32; j++)
        stone(r(-890, 890), r(-622, -380), r(160, 375));
      stone(0, -605, 470);
      for (const d of [-1, 1])
        stamp(g, d * 347, -535, 85, d === 1 ? 0 : 1, false, false);
      pool(-293, 530, 122);
      for (let i = 0; i < 154; i++) {
        const a = r(-96, 96),
          lip = -645 + 22 * Math.cos(a * 0.07) + r(-12, 8);
        g.strokeStyle = i % 5 ? "#e0f8f765" : "#597d8446";
        g.lineWidth = r(2, 8);
        g.beginPath();
        g.moveTo(a + 29, lip);
        g.bezierCurveTo(a - 38, lip + 35, a * 1.23, -414, a * 1.41, -303);
        g.stroke();
        dot(a * 1.6, -300, 46, r(4, 28), "#f7fff839");
      }
      bridge(0, -157, 1.35);
      break;
    case 3:
      road("M-1100 -748L1100 748");
      for (const d of [-1, 1]) {
        g.fillStyle = "#cec1a4";
        g.fillRect(d * 460 - 225, -552, 450, 336);
        hall(g, d * 450, -522, 106, d === 1);
      }
      roof(0, -252, 1.24);
      break;
    case 4:
      pool(-280, 810, 280);
      for (const d of [-1, 1]) bridge(d * 370, -280, 1.24);
      dot(0, -257, 198, 118, ink);
      dot(0, -264, 196, 115, "#c7c7af");
      for (let i = -2; i <= 2; i++) {
        line(i * 44, -250, i * 44, -389, 7, ink);
        line(i * 44 - 16, -356, i * 44 + 16, -356, 5, gold);
      }
      break;
    case 5:
      for (const d of [-1, 0, 1])
        road("M0 310Q" + d * 716 + " -285 0 -763", 106);
      for (let j = 0; j < 800; j++) {
        const a = r(-850, 850),
          b = r(-784, -160);
        if (Math.abs(a) < 90 || Math.abs(Math.abs(a) - 320) < 81) continue;
        const h = r(50, 180);
        line(a, b, a + 35, b - h, 3, "#52602bb5");
        dot(a + 35, b - h, 5, 24, "#fff4cfbf", 0.4);
      }
      pool(-706, 405, 127);
      boat(0, -670);
      break;
    case 6:
      road("M-2400 0H2400");
      for (const d of [-1, 1]) {
        for (let j = 1; j < 5; j++)
          hall(g, d * (217 + j * 293), -412, 71, d === 1);
        tree(d * 348, -132, false);
      }
      hall(g, 0, -463, 146, false);
      roof(0, -260, 1.14);
      g.fillStyle = "#eee0b9";
      g.fillRect(-64, -364, 128, 58);
      g.fillStyle = wood;
      g.font = "bold 38px serif";
      g.fillText("藥房", -39, -316);
      break;
    case 7:
      road("M-488 -180 A488 300 0 1 1 488 -180 A488 300 0 1 1 -488 -180", 108);
      for (let j = 0; j < 17; j++)
        tree(Math.sin(j) * r(297, 589), r(-672, -182), true);
      roof(0, -284, 0.88);
      g.fillStyle = wood;
      g.fillRect(-57, -334, 114, 70);
      for (let j = 0; j < 20; j++)
        dot(r(-49, 49), r(-330, -270), 5, 4, j % 2 ? ink : snow);
      break;
    case 8:
      road("M-2000 0 Q-920 568 0 0 T2500 0");
      for (let j = 0; j < 21; j++) {
        const a = r(-970, 970);
        if (Math.abs(a) > 205) tree(a, r(-560, -123), false);
      }
      for (const d of [-1, 1])
        line(d * 121, -240, d * 121, -478, 46, "#6b726c");
      line(-202, -466, 202, -466, 42, ink);
      line(-212, -492, 212, -492, 21, snow);
      break;
  }
  glow(
    side * (310 - 90 * t.stage),
    -280,
    780,
    [
      "#ffd88641",
      "#fffbd656",
      "#c8faff39",
      "#fbc27a4a",
      "#74cef64a",
      "#ffdf8d4f",
      "#ffbd6c59",
      "#ffcfbc64",
      "#edffff59",
    ][t.i],
  );
  for (let j = 0; j < 31; j++) {
    const u = r(-910, 910),
      v = r(-910, -633);
    dot(u, v, r(100, 415), r(18, 60), "#f8f5e416", r(-0.17, 0.1));
  }
  for (let j = 0; j < 960; j++)
    dot(
      r(-1200, 1200),
      r(-990, 950),
      r(1, 16),
      r(0.4, 2.6),
      j % 3 ? "#48392217" : "#fffbe344",
      -0.22,
    );
  g.restore();
}
