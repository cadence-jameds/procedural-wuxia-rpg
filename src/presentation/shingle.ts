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

// Sample correlated pockets along a bank. The normal points onto dry land.
export function shore(g: Paper, n: number, k: string) {
  const { r, line } = brushes(g, n);
  const cliff = k === "tidewild" || k === "summit",
    reed = k.startsWith("reed") || k === "valley";
  const scale = cliff ? 1.35 : reed ? 0.72 : 1,
    phase = r(0, 6.28);
  return (i: number, x: number, y: number, nx: number, ny: number) => {
    const wave =
      0.46 +
      0.29 * Math.sin(phase + i * 0.32) +
      0.27 * Math.sin(i * 0.117 + phase * 3) +
      0.18 * Math.cos(i * 0.71);
    if (wave < 0.2 || r(0, 1) > (cliff ? 0.91 : 0.72) * wave) return;
    const spread = r(-0.1, 0.2),
      pieces = wave > 0.65 ? 4 : 2;
    const w0 = scale * r(0.15, 0.49);
    for (let j = 0; j < pieces; j++) {
      const s = spread + r(-0.18, 0.22),
        u = r(-0.27, 0.27);
      const a = x + nx * s - ny * u,
        b = y + ny * s + nx * u;
      const w = w0 * (j ? r(0.13, 0.55) : 1);
      slab(
        g,
        n + 311 * i + j,
        a,
        b,
        w,
        w * r(0.42, 0.99),
        r(-0.51, 0.48),
        s < 0,
      );
    }
    if (reed && wave > 0.65)
      for (let j = 0; j < 5; j++) {
        const a = x + nx * 0.25 + r(-0.12, 0.13),
          b = y + ny * 0.25;
        line(a, b, a + r(-0.37, 0.18), b - r(0.15, 0.66), 0.023, "#465b448e");
      }
  };
}
