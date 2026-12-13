import { brushes, type Paper } from "./ink.ts";
import { seed } from "../core/math.ts";

// Each site occupies its own strip behind the square. Brush coordinates are
// centimetres in elevation, kept independent from the pitch of the ground.
export function landmark(
  g: Paper,
  place: string,
  world: string,
  x: number,
  y: number,
  scale: number,
) {
  const { r, dot, path, line, at, wash } = brushes(
    g,
    seed(world, place, "landmark"),
  );
  const soot = "#272923",
    timber = "#51392b",
    amber = "#bf8550",
    red = "#a23724",
    silk = "#ede0b7";
  const stroke = (d: string, w: number, c: string) => {
    g.strokeStyle = c;
    g.lineWidth = w;
    g.stroke(new Path2D(d));
  };
  g.save();
  g.translate(x, y);
  g.scale(scale / 100, scale / 100);
  g.lineCap = "round";
  const water = (h: number) => {
    g.fillStyle = wash(-h, 0, "#5c807887", "#92b5a9", "#62857e98");
    g.beginPath();
    for (let i = -1000; i <= 1000; i += 12)
      g.lineTo(i, -h + r(-9, 6) + 10 * Math.sin(i / 130));
    for (let i = 1000; i >= -1000; i -= 10)
      g.lineTo(i, r(-4, 6) + 7 * Math.sin(i / 86));
    g.fill();
    for (let j = 0; j < 520; j++) {
      const u = r(-990, 940),
        v = r(-h, 0);
      line(
        u,
        v,
        u + r(4, 85),
        v + r(-2, 2),
        r(0.6, 3.2),
        j % 3 ? "#f8efcf7a" : "#2b544d59",
      );
    }
    for (let i = 0; i < 87; i++) {
      const u = r(-850, 850),
        v = r(-3, 8) + 7 * Math.sin(u / 86);
      dot(u, v, r(4, 24), r(2, 7), i % 3 ? "#494b3e9a" : "#d1cfa7");
    }
  };
  function post(u: number, v: number, h: number) {
    line(u, v, u, v - h, 11, soot);
    line(u - 2, v - 8, u - 2, v - h, 4, amber);
    dot(u, v - h, 6, 3, silk);
  }
  function lamp(u: number, v: number) {
    line(u, v, u, v + 49, 2, timber);
    line(u, v + 38, u, v + 57, 3, red);
    dot(u, v + 25, 11, 15, "#7d2218");
    dot(u - 2, v + 24, 8, 13, "#da4621");
    for (let j = -2; j <= 2; j++)
      line(u - 9, v + 24 + j * 4, u + 8, v + 24 + j * 4, 1, "#f5a146");
    for (const k of [11, 39]) line(u - 5, v + k, u + 5, v + k, 4, soot);
  }
  if (place === "loc.qingxi") {
    water(104);
    // Stone footbridge, a mill wheel and old willow.
    for (const [w, c] of [
      [35, "#3c4037"],
      [30, "#847969"],
      [18, "#b6ad92"],
    ] as const)
      stroke("M-184 8Q-31 -122 135 7", w, c);
    stroke("M-186 -16Q-31 -144 137 -16", 6, "#e1dac1");
    for (let j = -5; j <= 5; j++) {
      const u = j * 30 - 28,
        v = j * j * 2.26 - 68;
      line(u, v, u - 3 * j, v + 21, 2, "#423e34");
      if (j % 2) {
        line(u, v - 6, u, v - 38, 9, "#4e5148");
        line(u - 2, v - 6, u - 2, v - 37, 3, "#d6cbb2");
        dot(u, v - 39, 7, 5, "#b6b192");
      }
    }
    stroke("M-178 -52Q-31 -166 122 -52", 5, "#4e5148");
    at(-236, -44, 1, () => {
      for (let j = 0; j < 14; j++) {
        g.rotate(Math.PI / 7);
        line(0, 0, 0, -64, 5, timber);
        line(0, -59, 27, -54, 7, soot);
        line(-3, -62, 25, -57, 2, amber);
        line(0, -62, -11, -71, 6, timber);
      }
      dot(0, 0, 13, 13, soot);
      dot(-2, -2, 8, 8, amber);
      for (const d of [-1, 1]) line(0, 0, d * 32, 59, 9, timber);
    });
    at(294, 12, 1, () => {
      path(
        "M-24 0Q17 -38 -17 -102L-61 -127L-18 -116L-55 -170L-9 -138L11 -83L41 -138L84 -143L47 -124L18 -45L41 0Z",
        timber,
      );
      for (let j = 0; j < 110; j++) {
        const u = r(-128, 104),
          v = r(-167, -119) + u * u * 0.0012,
          b = r(28, 122);
        dot(u, v, r(9, 31), r(4, 15), "#384e379c", r(-0.5, 0.5));
        stroke("M" + u + " " + v + "q-25 28 -22 " + b, 1, "#435238a6");
        for (let i = 0; i < 14; i++)
          dot(
            u - 21 + r(-6, 6),
            v + (b * i) / 14,
            2,
            r(3, 11),
            j % 2 ? "#61744498" : "#2a483995",
            0.36,
          );
      }
    });
  } else if (place === "loc.market") {
    for (const side of [-1, 1]) {
      at(side * 247, 87, 1, () => {
        dot(0, 4, 120, 19, "#31271957");
        for (const u of [-88, 88]) post(u, 0, 151);
        path(
          "M-96 -157H96L122 -89Q7 -75 -122 -89Z",
          side < 0 ? "#953323" : "#23494a",
        );
        for (let i = -4; i <= 4; i++) {
          const u = i * 26;
          line(i * 21, -156, u, -91, 3, "#f8ce866c");
          dot(u, -86, 14, 9, i % 2 ? silk : side > 0 ? "#387272" : red);
        }
        line(-94, -158, 94, -158, 6, timber);
        for (const u of [-80, 80]) lamp(u, -84);
        g.fillStyle = timber;
        g.fillRect(-100, -32, 200, 37);
        for (let i = -9; i <= 9; i++)
          line(i * 10, -30, i * 10, 0, 6, "#805237");
        for (let i = -2; i <= 2; i++) {
          const u = i * 32;
          dot(u, -33, 21, 8, amber);
          for (let j = 0; j < 24; j++)
            dot(
              u + r(-15, 15),
              -37 - r(0, 12),
              4,
              4,
              ["#bd552c", "#d9993f", "#70773c", "#a53124", "#bd905b"][i + 2],
            );
        }
        line(-103, -29, 103, -29, 4, silk);
      });
    }
    stroke("M-358 -109Q0 -41 358 -109", 2, soot);
    for (let j = -4; j <= 4; j++) lamp(j * 72, -75 + 1.4 * j * j);
  } else if (place === "loc.school") {
    for (const side of [-1, 1]) {
      at(side * 246, 52, 1, () => {
        dot(0, 0, 88, 13, "#30281f55");
        post(0, 0, 196);
        dot(0, -202, 7, 9, amber);
        line(-44, -184, 44, -184, 6, timber);
        path("M-36 -182H36V-46L12 -68L-3 -40L-21 -63L-36 -37Z", red);
        g.strokeStyle = "#dda862";
        g.lineWidth = 3;
        g.strokeRect(-29, -175, 58, 104);
        g.fillStyle = silk;
        g.textAlign = "center";
        g.font = "bold 42px serif";
        g.fillText("雲", 0, -131);
        g.fillText("松", 0, -84);
        at(side * 113, 21, 1, () => {
          for (const d of [-1, 1]) line(d * 53, 0, d * 34, -80, 9, timber);
          dot(0, -68, 61, 52, "#682819");
          dot(-4, -72, 50, 45, "#c5995d");
          dot(-5, -73, 45, 39, "#edcd99");
          for (let j = 0; j < 18; j++)
            dot(
              48 * Math.cos(j * 0.349) - 4,
              41 * Math.sin(j * 0.349) - 72,
              3,
              3,
              soot,
            );
          line(-64, -21, 64, -21, 8, soot);
        });
      });
    }
    for (let j = 0; j < 3; j++)
      line(-190, j * 7, 190, j * 7, 6, j % 2 ? "#a9a18b" : "#6a695b");
  } else if (place === "loc.ferry") {
    water(237);
    at(49, -29, 1, () => {
      path("M-269 -41Q-120 -1 256 -46L212 -6Q0 19 -216 -6Z", timber);
      stroke("M-269 -41Q-120 -1 256 -46", 6, "#ba915a");
      path("M-144 -26Q-135 -122 -85 -118L32 -117Q87 -113 88 -25Z", "#97724c");
      for (let j = 0; j < 24; j++)
        stroke("M" + (89 - j * 5) + " -26q-5 -86 -58 -90", 2, "#482e24ac");
      path("M-31 -23Q-9 -181 81 -26Z", "#2c2821");
      post(139, -43, 178);
      path("M144 -208Q231 -107 196 -68L144 -61Z", "#f7ead1");
      for (let i = 1; i < 6; i++)
        line(145, -181 + i * 20, 155 + i * 8, -185 + i * 20, 2, "#937c5b");
      lamp(-174, -95);
    });
  } else if (place === "loc.valley") {
    for (let i = 0; i < 3; i++)
      dot(0, 0, 338 - i * 9, 90 - i * 6, ["#424937", "#b1ac88", "#638e81"][i]);
    for (let i = 0; i < 160; i++)
      dot(r(-210, 224), r(-49, 53), r(4, 76), r(1, 4), "#d2efdc59");
    for (const u of [-255, 264]) {
      at(u, 35, 1, () => {
        stroke(
          "M36 0Q-68 -60 8 -147M-6 -45L-57 -86L-109 -109M-10 -115L47 -152L66 -191",
          10,
          "#493533",
        );
        for (let j = 0; j < 480; j++) {
          const a = r(-155, 122),
            b = r(-190, -102) + a * a * 0.002;
          dot(
            a,
            b,
            r(1, 11),
            r(1, 8),
            ["#9a413b9e", "#df9283c9", "#fcdfccce"][j % 3],
            r(0, 3),
          );
        }
      });
    }
    for (let i = 0; i < 60; i++)
      dot(r(-178, 180), r(-113, 27), r(8, 75), r(9, 41), "#fff8ea14", -0.25);
  }
  g.restore();
}
