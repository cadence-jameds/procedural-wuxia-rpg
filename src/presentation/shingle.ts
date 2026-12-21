import { brushes, nib, type Paper } from "./ink.ts";
import { stain } from "./mineral.ts";

// Projected rock, centred on the ground contact. Never use a concentric fill for a lit cap.
export function slab(
  g: Paper,
  n: number,
  x: number,
  y: number,
  w: number,
  h: number,
  tilt: number,
  wet = false,
) {
  const { at, r, line } = brushes(g, n);
  const shelf = w > 0.65;
  at(
    x,
    y,
    1,
    () => {
      g.scale(w, h);
      if (shelf) stain(g, -0.12, 0.08, 1.45, 0.5, "#27383480");
      const top = r(-0.98, -0.73),
        ridge = r(-0.56, 0.18);
      const left = r(-0.9, -0.62),
        right = r(0.48, 0.89);
      function face(color: string, ...values: number[]) {
        g.beginPath();
        for (let i = 0; i < values.length; i += 2)
          g.lineTo(values[i], values[i + 1]);
        g.closePath();
        g.fillStyle = color;
        g.fill();
      }
      face(
        wet ? "#2e4d50c9" : "#354443d9",
        -1,
        -0.07,
        left,
        top + 0.17,
        ridge,
        top,
        right,
        top + 0.1,
        1,
        -0.28,
        0.81,
        0.03,
        0.04,
        0.16,
        -0.7,
        0.09,
      );
      face(
        r(0, 1) < 0.36 ? "#b2ac95" : "#85918b",
        left,
        top + 0.17,
        ridge,
        top,
        right,
        top + 0.1,
        0.5,
        -0.47,
        -0.52,
        -0.3,
        -0.91,
        -0.45,
      );
      face(
        "#edebd585",
        left,
        top + 0.17,
        ridge,
        top,
        0.43,
        top + 0.09,
        -0.63,
        -0.55,
      );
      face(
        "#1b2d37a1",
        right,
        top + 0.1,
        1,
        -0.28,
        0.81,
        0.03,
        0.4,
        0.06,
        0.5,
        -0.47,
      );
      if (shelf) {
        for (let j = 0; j < 13; j++) {
          const a = r(-0.82, 0.64),
            b = r(-0.58, -0.32);
          nib(
            g,
            n + j,
            a,
            b,
            a + r(-0.17, 0.3),
            b + r(0.1, 0.42),
            -0.055,
            0.041,
            j % 4 ? "#203435ac" : "#edecd3cc",
            0.7,
            0.01,
            3,
          );
        }
      }
      if (wet) line(-0.7, 0.06, 0.6, 0.02, 0.12, "#dfefdfa6");
    },
    tilt,
  );
}
