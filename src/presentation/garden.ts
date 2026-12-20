import { brushes, type Paper } from "./ink.ts";
import { pigment as p, stain } from "./mineral.ts";
import { groundY, channels, pitch } from "../world/relief.ts";
const { sin, cos, abs } = Math;
export function garden(g: Paper, n: number) {
  const { at, r, dot, line, wash, path } = brushes(g, n);
  const ink = p.ink,
    stone = "#656f70",
    white = "#fffbe9",
    wood = "#583326";
  function block(
    x: number,
    y: number,
    w: number,
    h: number,
    c: string | CanvasGradient,
  ) {
    g.fillStyle = c;
    g.fillRect(x, y, w, h);
  }
  function leaf(
    x: number,
    y: number,
    a: number,
    l: number,
    w: number,
    c: string,
  ) {
    const u = x + cos(a) * l,
      v = y + sin(a) * l,
      b = x + cos(a) * l * 0.48,
      d = y + sin(a) * l * 0.42;
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(b - sin(a) * w, d + cos(a) * w, u, v);
    g.quadraticCurveTo(b + sin(a) * w * 0.84, d - cos(a) * w * 0.84, x, y);
    g.fillStyle = c;
    g.fill();
  }
  function grove(kind: string, x: number, y: number, k = 1) {
    stain(g, x - 0.35, y, 1.8 * k, 0.46 * k, "#122d33aa");
    at(x, y, k, () => {
      if (kind === "竹" || kind === "葦") {
        const reed = kind === "葦";
        stain(g, 0, -0.2, 1.6, 0.87, reed ? "#7a672cbd" : "#123e36a6");
        for (let j = 0; j < (reed ? 46 : 11); j++) {
          const a = r(-0.8, 0.8),
            t = r(-0.65, 0.65) + a * 0.66,
            h = reed ? r(0.55, 1.55) : r(2.2, 5.2),
            c = reed
              ? ["#947640", "#465043", "#ac9255"][j % 3]
              : ["#193933", "#456458", "#162727", "#668575"][j % 4];
          if (reed) {
            const v = t * 0.43 + h * 0.2;
            line(a, 0, a + v, -h, 0.012, c);
            leaf(a, 0, -1.6 + t, h * 0.99, 0.073, c + "ae");
            if (j % 2)
              leaf(
                a + v,
                -h,
                -1.2 + t * 0.21,
                0.43,
                0.078,
                j % 3 ? "#e2c790" : "#f8ebc6",
              );
            continue;
          }
          const f = (u: number) => a + t * u * (0.62 + 0.38 * u);
          for (let i = 0; i < 11; i++) {
            const u = i / 11,
              v = u + 1 / 11,
              b = f(u),
              d = -u * h;
            line(b, d, f(v), -v * h, 0.061 - 0.043 * u, c);
            line(b + 0.014, d, f(v) + 0.008, -v * h, 0.01, "#d9ebce66");
            line(b - 0.046, d, b + 0.052, d + 0.005, 0.023, ink);
            if (i < 4 || i % 2 === 0) continue;
            const side = i % 4 === 1 ? -1 : 1,
              U = b + side * r(0.33, 0.95),
              V = d - r(0.28, 0.68);
            line(b, d, U, V, 0.013, c);
            for (let l = 0; l < 10; l++) {
              const m = l / 10;
              leaf(
                U - (U - b) * m * 0.42,
                V + (d - V) * m * 0.42,
                side * r(-0.65, 0.93) + (side < 0 ? Math.PI : 0),
                r(0.23, 0.8),
                r(0.033, 0.093),
                c + "d9",
              );
            }
          }
        }
        return;
      }
      const willow = kind === "柳",
        plum = kind === "梅",
        dead = kind === "枯",
        pine = kind === "松";
      const lean = r(-0.54, 0.54),
        bark = "#2e2926";
      let u = 0,
        v = 0;
      for (let i = 1; i <= 9; i++) {
        const a = lean * i * 0.21 + 0.25 * sin(i * 0.81),
          b = -i * 0.37;
        line(u, v, a, b, 0.38 - i * 0.034, bark);
        line(u + 0.073, v, a + 0.045, b, 0.095 - i * 0.009, "#938573");
        for (let j = 0; j < 8; j++)
          dot(
            u + r(-0.13, 0.14),
            v + r(-0.2, 0.1),
            r(0.01, 0.079),
            r(0.02, 0.12),
            j % 2 ? "#111a19a8" : "#ede5ce64",
          );
        if (i >= 3) {
          const dir = i % 2 ? 1 : -1,
            h = r(0.66, 1.49),
            w = (11 - i) * r(0.13, 0.31);
          for (let j = 0; j < 4; j++) {
            const U = a + dir * w * (1 + j * 0.17),
              V = b - h + j * 0.31 + r(-0.23, 0.23);
            line(a, b, a + dir * w * 0.65, b - 0.37, 0.11 - i * 0.008, bark);
            line(a + dir * w * 0.65, b - 0.37, U, V, 0.046, bark);
            for (let l = 0; l < 4; l++) {
              const c = U + r(-0.39, 0.39),
                d = V + r(-0.41, 0.09);
              line(U, V, c, d, 0.018, bark);
              if (dead) continue;
              if (willow) {
                const len = r(0.61, 2.6),
                  wind = r(0.09, 0.46);
                for (let m = 0; m < 11; m++) {
                  const t = m / 11,
                    q = c + wind * sin(2 * t),
                    z = d + len * t;
                  line(
                    q,
                    z,
                    c + wind * sin(2 * (t + 0.1)),
                    z + len * 0.1,
                    0.009,
                    "#24352c9e",
                  );
                  leaf(
                    q,
                    z,
                    1.3 + r(-0.3, 0.68),
                    r(0.12, 0.29),
                    0.047,
                    ["#193825bd", "#77935eb9", "#4a6939ca"][m % 3],
                  );
                }
              } else if (plum) {
                stain(g, c, d, 0.46, 0.28, "#f999ad74");
                for (let m = 0; m < 7; m++)
                  dot(
                    c + r(-0.21, 0.18),
                    d + r(-0.16, 0.06),
                    r(0.022, 0.1),
                    r(0.02, 0.092),
                    ["#ad3049dc", "#ee91a9", "#fbccd8", "#9c2440"][m % 4],
                  );
              } else {
                const a = pine ? "#10292a" : "#34533e";
                stain(g, c, d, 0.58, 0.31, a + "cd");
                for (let m = 0; m < 10; m++)
                  leaf(
                    c + r(-0.24, 0.24),
                    d + r(-0.11, 0.11),
                    r(-0.4, 0.21) + (m % 2 ? 0 : 3.14),
                    r(0.08, 0.38),
                    pine ? 0.055 : 0.14,
                    m % 4 ? a + "ae" : "#8f9a6d8a",
                  );
              }
            }
          }
        }
        u = a;
        v = b;
      }
    });
  }
  function lantern(x: number, y: number, k: number) {
    at(x, y, k, () => {
      line(0, -0.64, 0, 0.55, 0.025, ink);
      dot(0, 0, 0.245, 0.323, "#99271a");
      stain(g, 0, 0, 0.98, 0.94, "#ff9601cf");
      dot(0, 0.025, 0.18, 0.26, "#ffae39");
      for (let i = -2; i <= 2; i++)
        line(0.072 * i, -0.22, 0.072 * i, 0.22, 0.013, "#ab250f77");
      stain(g, 0, 0.06, 0.19, 0.3, "#fff7bf");
      for (const i of [-1, 1]) block(-0.11, i * 0.28, 0.22, 0.062, wood);
      line(0, 0.34, 0, 0.6, 0.053, p.seal);
    });
  }
  function roof(x: number, y: number, k: number, tone = "#27373c") {
    at(x, y, k, () => {
      const y0 = (u: number) => -0.51 * abs(u) ** 6;
      g.beginPath();
      g.moveTo(-3, -0.51);
      g.quadraticCurveTo(0, 0.55, 3, -0.51);
      g.lineTo(2.03, -2.25);
      g.lineTo(-2.03, -2.25);
      g.closePath();
      g.fillStyle = wash(-2.25, 0.24, ink, tone, "#5c7172", ink);
      g.fill();
      for (let i = -32; i <= 32; i++) {
        const u = i / 32,
          y = y0(u);
        g.beginPath();
        g.moveTo(u * 2, -2.22);
        g.quadraticCurveTo(2.3 * u, -0.92, 3 * u, y);
        g.strokeStyle = ink;
        g.lineWidth = 0.055;
        g.stroke();
        g.strokeStyle = "#f8f3de59";
        g.lineWidth = 0.014;
        g.stroke();
        dot(3 * u, y, 0.057, 0.06, ink);
        dot(3 * u, y - 0.009, 0.024, 0.023, "#a1a99f");
        for (let j = 0; j < 5; j++)
          line(
            (2 + 0.19 * j) * u,
            -2.04 + j * 0.395,
            (2 + 0.19 * j) * u + 0.056,
            -2.04 + j * 0.395,
            0.009,
            "#0916199f",
          );
      }
      for (const d of [-1, 1]) {
        for (let j = 0; j < 2; j++) {
          const a = 2 + j,
            b = j ? -0.43 : -2.2;
          g.beginPath();
          g.moveTo(d * (a - 0.57), b + (j ? 0.36 : 0));
          g.quadraticCurveTo(d * a, b + 0.03, d * (a + 0.23), b - 0.44);
          g.strokeStyle = ink;
          g.lineWidth = 0.094;
          g.stroke();
          line(d * (a + 0.17), b - 0.33, d * (a + 0.25), b - 0.53, 0.03, ink);
        }
      }
      line(-2, -2.22, 2, -2.22, 0.14, ink);
      line(-2, -2.28, 2, -2.28, 0.025, "#d3c99e");
    });
  }
  // Carved stone guardian. Its mane and paw rest on a stepped plinth.
  function guardian(x: number, y: number, k: number) {
    at(x, y, k, () => {
      stain(g, -0.26, 0, 1.12, 0.26, "#15272495");
      for (let j = 0; j < 3; j++) {
        const a = j === 1 ? 0.38 : 0.49;
        block(-a, -j * 0.15 - 0.15, a * 2, 0.16, stone);
        line(-a, -j * 0.15 - 0.15, a, -j * 0.15 - 0.15, 0.05, "#e6debf");
      }
      dot(0, -0.86, 0.36, 0.5, "#555c59");
      for (const d of [-1, 1]) {
        line(0.17 * d, -0.99, 0.29 * d, -0.51, 0.152, "#aaa98e");
        dot(0.29 * d, -0.53, 0.16, 0.09, "#ccc7a5");
      }
      for (let j = 0; j < 16; j++) {
        const a = 0.4 * cos(0.393 * j),
          b = -1.33 + 0.38 * sin(0.393 * j);
        dot(a, b, 0.116, 0.128, "#394345");
        dot(a, b - 0.035, 0.082, 0.073, "#919787");
      }
      dot(0, -1.33, 0.35, 0.34, "#b8b89d");
      dot(0, -1.18, 0.24, 0.118, ink);
      dot(0, -1.31, 0.094, 0.06, stone);
      for (const d of [-1, 1]) {
        dot(d * 0.163, -1.41, 0.064, 0.056, ink);
        line(d * 0.07, -1.46, d * 0.28, -1.53, 0.05, stone);
        line(d * 0.11, -1.23, d * 0.115, -1.14, 0.05, white);
      }
      dot(0.33, -0.65, 0.14, 0.15, "#7b755e");
    });
  }
  function house(
    x: number,
    y: number,
    k: number,
    name: string,
    open = false,
    tier = false,
  ) {
    at(x, y, k, () => {
      const hall = /堂|莊|閣|門|觀雲|天池|落雪/.test(name);
      const lodge = /茶肆|客棧|藥廬|青溪/.test(name);
      if (lodge) g.scale(1.04, 0.93);
      stain(g, -0.53, 0.18, 4.65, 1.48, "#162b31b8");
      block(-2.49, -0.28, 4.98, 0.48, stone);
      for (let i = 0; i < 3; i++) {
        block(-1.28, -0.18 + i * 0.14, 2.56, 0.17, ink);
        block(-1.28, -0.18 + i * 0.14, 2.56, 0.097, "#c7c7b8");
      }
      if (!open) {
        block(
          -2.34,
          -2.68,
          4.68,
          2.38,
          wash(-2.6, 0, "#382f29", "#f7efda", "#ede6d4", "#999687"),
        );
        block(-0.79, -2.08, 1.58, 1.89, "#38231c");
        for (let i = -6; i <= 6; i++)
          line(0.12 * i, -2.04, 0.12 * i, -0.23, 0.02, "#98654b");
        for (const d of [-1, 1]) {
          dot(0.14 * d, -1.02, 0.042, 0.06, p.gold);
          block(d * 1.53 - 0.54, -1.91, 1.08, 1.21, wood);
          block(
            d * 1.53 - 0.47,
            -1.82,
            0.94,
            1.04,
            wash(-1.9, -0.75, "#794427", "#ffcf7d", "#fff3ca"),
          );
          for (let i = -3; i <= 3; i++) {
            line(
              d * 1.53 + i * 0.14,
              -1.82,
              d * 1.53 + i * 0.14,
              -0.76,
              0.047,
              wood,
            );
            line(
              d * 1.53 - 0.49,
              -1.29 + i * 0.148,
              d * 1.53 + 0.49,
              -1.29 + i * 0.148,
              0.037,
              wood,
            );
          }
        }
      }
      block(-2.58, -2.51, 5.16, 0.28, wood);
      for (const a of [-2.29, -0.84, 0.84, 2.29]) {
        block(a - 0.084, -2.34, 0.168, 2.21, wood);
        block(a - 0.072, -2.26, 0.027, 2.07, "#ba8560");
        block(a - 0.142, -0.42, 0.284, 0.26, stone);
        for (let j = 0; j < 3; j++)
          block(
            a - 0.16 - 0.078 * j,
            -2.18 - 0.125 * j,
            0.32 + 0.156 * j,
            0.11,
            j % 2 ? ink : "#835339",
          );
      }
      for (const d of [-1, 1]) lantern(d * 2.43, -1.75, 0.96);
      if (hall) for (const d of [-1, 1]) guardian(d * 2.07, 0.54, 0.68);
      if (lodge) {
        for (const d of [-1, 1]) {
          line(d * 2.21, -0.74, d * 2.21, -1.86, 0.054, p.silk);
          for (let j = 0; j < 4; j++)
            block(d * 2.21 - 0.062, -0.97 - j * 0.23, 0.124, 0.135, p.seal);
        }
      }
      g.save();
      g.translate(0, -2.48);
      g.scale(hall ? 1.09 : 1, open ? 0.82 : lodge ? 0.73 : 1);
      roof(0, 0, 1, tier ? "#142d38" : lodge ? "#3c5552" : "#394454");
      g.restore();
      if (tier) {
        g.save();
        if (open) g.translate(0, 0.37);
        block(-1.72, -4.99, 3.44, 0.82, wood);
        for (let i = -8; i <= 8; i++)
          block(i * 0.19, -4.98, 0.079, 0.62, p.gold);
        roof(0, -4.86, 0.78);
        g.restore();
      }
      if (name) {
        block(-0.78, -2.45, 1.56, 0.57, p.gold);
        block(-0.74, -2.42, 1.48, 0.51, ink);
        g.fillStyle = "#ffda87";
        g.textAlign = "center";
        g.save();
        g.scale(0.01, 0.01);
        g.font = "bold 34px serif";
        g.fillText(name, 0, -204, 132);
        g.restore();
      }
    });
  }
  function brook(k: string) {
    const z = channels[k],
      y = z * pitch;
    if (z === undefined) return;
    const h = 1.25;
    const bend = (i: number) =>
      k === "qingxi"
        ? 0.27 * sin(i * 0.13) -
          3.2 *
            Math.min(1, Math.max(0, (i - 3) / 7)) *
            Math.min(1, Math.max(0, (28 - i) / 7))
        : 0.16 * sin(i * 0.21);
    g.save();
    g.translate(0, y);
    g.beginPath();
    for (let i = -120; i < 121; i++)
      g.lineTo(i * 0.4, -h + bend(i) + r(-0.048, 0.048));
    for (let i = 120; i >= -120; i--)
      g.lineTo(i * 0.4, h + bend(i) + r(-0.06, 0.06));
    g.closePath();
    g.fillStyle = wash(
      -4,
      h,
      "#22383a",
      "#497574",
      "#9ac5ae",
      "#8dbfb0",
      "#44757a",
    );
    g.fill();
    g.save();
    g.clip();
    for (let i = 0; i < 1240; i++) {
      const x = r(-46, 46),
        b = r(-1.6, 1.6) + bend(x / 0.4);
      line(
        x,
        b,
        x + r(0.05, 1.4),
        b + r(-0.03, 0.03),
        r(0.007, 0.052),
        i % 3 ? "#f7fff279" : "#264b5888",
      );
    }
    g.restore();
    for (let i = -110; i < 110; i++)
      for (const d of [-1, 1]) {
        if (abs(i) < 4) continue;
        const a = 0.4 * i,
          b = d * h + bend(i);
        dot(a, b, r(0.13, 0.52), r(0.053, 0.24), "#293937cf");
        dot(
          a,
          b - 0.087,
          r(0.1, 0.34),
          r(0.04, 0.19),
          i % 3 ? "#808574" : "#c9c7b4",
        );
        if (i % 3 === 1)
          for (let j = 0; j < 13; j++)
            leaf(a, b, r(-2.4, -0.7), r(0.1, 0.72), 0.039, "#355438ce");
      }
    g.restore();
    for (let i = -11; i <= 11; i++) {
      const v = z + i * 0.23,
        a = groundY(k, 0, v),
        b = groundY(k, 0, v + 0.23);
      block(-1.27, a, 2.54, b - a + 0.025, i % 3 ? "#bebcaa" : "#cecbbb");
      line(-1.27, a, 1.27, a, 0.018, stone);
      for (const d of [-1, 1]) {
        line(d * 1.27, a - 0.46, d * 1.27, b - 0.46, 0.078, "#45352b");
        if (i % 3 === 0) {
          line(d * 1.27, a, d * 1.27, a - 0.62, 0.114, ink);
          dot(d * 1.27, a - 0.62, 0.083, 0.074, "#b7ac8d");
        }
      }
    }
  }
  function paving(x: number, y: number, w: number, h: number) {
    for (let i = 0; i < h; i++) {
      let a = -w;
      while (a < w) {
        const l = Math.min(w - a, r(0.75, 1.85)),
          b = y + i * 0.5;
        block(x + a, b, l, 0.5, "#655f554a");
        block(
          x + a,
          b,
          l - 0.018,
          0.477,
          ["#ebe3d0dc", "#ede7d9cc", "#cdc8bbcc", "#f1eee5cc"][
            i % 4 === 0 ? 1 : Math.floor(r(0, 4))
          ],
        );
        line(x + a, b, x + a + l, b, 0.023, "#fffcf2");
        for (let j = 0; j < 4; j++)
          dot(x + a + r(0, l), b + r(0.01, 0.49), 0.067, 0.018, "#83744e38");
        a += l;
      }
    }
  }
  return {
    grove,
    house,
    lantern,
    roof,
    block,
    brook,
    paving,
    leaf,
    at,
    dot,
    line,
    r,
    path,
    wash,
  };
}
