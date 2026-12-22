// Brush lettering for the four characters of the title. Each knot gives
// x, y and the pressure on the brush. Dry bristles trail the main stroke.
import { brushes, type Paper } from "./ink.ts";
export function inscription(g: Paper, x: number, y: number, k: number) {
  const { r, dot, at } = brushes(g, 61189);
  const ink = "#111d1d";
  function stroke(...knots: number[]) {
    const strips: number[][] = [];
    for (let i = 0; i < knots.length - 3; i += 3) {
      for (let j = 0; j <= 20; j++) {
        const t = j / 20;
        strips.push(
          [0, 1, 2].map((d) => {
            const a = knots[i + d],
              b = knots[i + d + 3],
              p = knots[i - 3 + d] ?? a,
              n = knots[i + 6 + d] ?? b;
            return (
              a +
              (b - p) * 0.5 * t +
              (2 * p - 5 * a + 4 * b - n) * 0.5 * t * t +
              (3 * (a - b) - p + n) * 0.5 * t * t * t
            );
          }),
        );
      }
    }
    const edge = strips.map(([a, b, w], i) => {
      const p = strips[Math.max(0, i - 1)],
        q = strips[Math.min(strips.length - 1, i + 1)];
      const angle = Math.atan2(q[1] - p[1], q[0] - p[0]) + Math.PI / 2;
      return (f: number) => [
        a + Math.cos(angle) * w * f,
        b + Math.sin(angle) * w * f,
      ];
    });
    function ribbon(lo: number, hi: number, c: string) {
      g.beginPath();
      for (const p of edge) {
        const [a, b] = p(lo + r(-0.016, 0.016));
        g.lineTo(a, b);
      }
      for (let i = edge.length - 1; i >= 0; i--) {
        const [a, b] = edge[i](hi + r(-0.015, 0.015));
        g.lineTo(a, b);
      }
      g.fillStyle = c;
      g.fill();
    }
    ribbon(-0.48, 0.48, ink);
    for (let i = 0; i < 6; i++) {
      const f = (i % 2 ? 1 : -1) * r(0.43, 0.61);
      ribbon(f, f + 0.035, "#0d2020b8");
    }
    if (r(0, 1) < 0.75) {
      const f = r(-0.43, 0.43);
      ribbon(f, f + 0.015, "#efede061");
    }
  }
  at(
    x,
    y,
    k,
    () => {
      // 青
      stroke(16, 29, 1, 24, 31, 8, 48, 25, 6, 68, 20, 9, 75, 21, 0.1);
      stroke(22, 43, 1, 32, 43, 6, 61, 36, 8, 67, 36, 1);
      stroke(43, 3, 0.2, 51, 9, 14, 49, 24, 10, 44, 53, 5);
      stroke(0, 58, 2, 9, 61, 9, 31, 56, 7, 78, 46, 9, 94, 49, 1);
      stroke(26, 60, 1, 31, 66, 10, 29, 84, 8, 23, 114, 1);
      stroke(
        32,
        65,
        1,
        55,
        58,
        5,
        68,
        58,
        12,
        64,
        88,
        10,
        60,
        105,
        13,
        44,
        94,
        0,
      );
      stroke(30, 76, 1, 54, 70, 6, 58, 70, 1);
      stroke(30, 87, 1, 52, 81, 6, 57, 81, 0.1);
      // 溪
      at(91, 8, 0.91, () => {
        stroke(9, 13, 1, 19, 18, 11, 22, 24, 3, 14, 26, 0);
        stroke(0, 38, 2, 11, 41, 10, 14, 45, 2);
        stroke(3, 76, 1, 11, 80, 12, 31, 39, 0.1);
        stroke(79, 0, 0.3, 81, 9, 13, 60, 17, 8, 27, 23, 0.1);
        stroke(35, 27, 2, 42, 36, 9, 45, 37, 0.1);
        stroke(52, 23, 1, 59, 30, 8, 59, 33, 1);
        stroke(82, 16, 1, 85, 21, 9, 68, 35, 0);
        stroke(60, 29, 2, 62, 35, 8, 43, 51, 7, 67, 43, 0.2);
        stroke(69, 35, 2, 74, 40, 9, 45, 63, 8, 80, 54, 0.1);
        stroke(72, 46, 1, 83, 55, 8, 84, 59, 0.1);
        stroke(24, 79, 1, 32, 80, 8, 54, 73, 6, 90, 66, 9, 100, 69, 1);
        stroke(58, 58, 1, 63, 65, 11, 54, 84, 8, 40, 98, 5, 13, 111, 0.1);
        stroke(59, 75, 0.2, 76, 90, 7, 93, 99, 13, 115, 99, 0);
      });
      // 行
      at(201, -2, 1, () => {
        stroke(30, 7, 1, 35, 13, 12, 19, 27, 7, -1, 39, 0.1);
        stroke(36, 33, 1, 38, 39, 11, 22, 55, 9, -8, 72, 0.1);
        stroke(23, 54, 3, 24, 65, 11, 19, 91, 9, 16, 105, 0.1);
        stroke(53, 23, 1, 61, 25, 8, 85, 15, 10, 91, 16, 0.1);
        stroke(38, 51, 0.1, 47, 53, 9, 87, 43, 10, 105, 46, 0.1);
        stroke(66, 48, 1, 73, 56, 11, 68, 89, 10, 61, 109, 13, 42, 94, 0.1);
      });
      // 記
      at(302, 5, 0.92, () => {
        stroke(16, 9, 0.2, 28, 16, 10, 30, 22, 3, 20, 25, 0.1);
        stroke(-2, 36, 1, 5, 38, 9, 39, 28, 8, 47, 29, 0.2);
        stroke(7, 49, 2, 14, 50, 6, 34, 43, 6, 39, 43, 0.1);
        stroke(8, 61, 1, 15, 62, 6, 33, 55, 6, 37, 55, 0.1);
        stroke(5, 74, 1, 12, 78, 9, 14, 98, 7, 14, 101, 0.1);
        stroke(13, 76, 1, 33, 68, 9, 38, 71, 7, 30, 90, 6);
        stroke(14, 94, 4, 31, 88, 8, 38, 88, 0.1);
        stroke(51, 24, 1, 57, 26, 7, 84, 15, 10, 91, 19, 10, 75, 51, 6);
        stroke(56, 55, 2, 76, 48, 10, 85, 47, 1);
        stroke(
          46,
          49,
          1,
          55,
          56,
          11,
          52,
          82,
          11,
          59,
          93,
          10,
          83,
          95,
          11,
          105,
          89,
          15,
          103,
          60,
          0.1,
        );
      });
      for (let j = 0; j < 170; j++) {
        const t = r(0, 404),
          v = r(-2, 111);
        if (r(0, 1) < 0.72) dot(t, v, r(0.1, 0.91), r(0.15, 0.94), "#1a251ec9");
      }
    },
    -0.056,
  );
}
