import { brushes, paper } from "./ink.ts";
import { traveller } from "./traveller.ts";
import { inscription } from "./script.ts";

export function frontispiece(c: HTMLCanvasElement) {
  const dpi = Math.min(
    2,
    devicePixelRatio,
    Math.sqrt(3200000 / (c.clientWidth * c.clientHeight)),
  );
  const w = (c.width = Math.round(c.clientWidth * dpi)),
    h = (c.height = Math.round(c.clientHeight * dpi));
  if (!w || !h) return;
  const g = c.getContext("2d", { alpha: false })!;
  const { r, dot, at, wash, line, birds, ridge, pine, pagoda, path } = brushes(
    g,
    619261,
  );
  const tall = w / h < 0.91;
  const W = w / dpi,
    H = h / dpi;
  // Layout the book in units of 900. On narrow screens the lettering moves above the pass.
  const u = H / 900,
    l = W / u;
  g.scale(u * dpi, u * dpi);
  const mid = tall ? l * 0.5 : l * 0.255;
  const x = tall ? l * 0.749 : l * 0.734,
    y = tall ? 778 : 747;

  const f = tall ? Math.min(0.825, l / 660) : Math.min(1.06, l / 1210);
  g.fillStyle = wash(0, 900, "#e5d9c0", "#fcf5df", "#f3efdf", "#d1d9ca");
  g.fillRect(0, 0, l, 900);
  for (let i = 0; i < 540; i++) {
    const px = r(0, l),
      py = r(0, 900);
    dot(px, py, r(3, 145), r(0.3, 8), i % 2 ? "#916f3d06" : "#fffde30d", -0.06);
  }
  const sunY = y - 515 * f;
  dot(x - 35 * f, sunY, 102 * f, 102 * f, "#c3452a");
  for (let i = 0; i < 150; i++)
    line(
      x - r(-130, 240) * f,
      sunY + r(-80, 95) * f,
      x + r(12, 90) * f,
      sunY + r(68, 86) * f,
      0.7,
      "#edc4891a",
    );
  // Distant peaks leave open space for the menu.
  const mountain = (
    px: number,
    py: number,
    k: number,
    color: string,
    shape: number[],
    d: number,
  ) => {
    at(x + px * f, y + py * f, k * f, () =>
      ridge(-380, 0, 760, 482, color, shape, d),
    );
  };
  mountain(
    89,
    -124,
    1.24,
    "#97a7a1",
    [
      0, 0.16, 0.34, 0.47, 0.38, 0.52, 0.47, 0.36, 0.5, 0.42, 0.53, 0.76, 0.61,
      0.77, 0.95, 0.75, 0.7, 0.75, 0.15,
    ],
    0.38,
  );
  mountain(
    -154,
    -100,
    1,
    "#7e9794",
    [
      0, 0.2, 0.3, 0.27, 0.33, 0.24, 0.39, 0.43, 0.54, 0.5, 0.67, 0.52, 0.46,
      0.32, 0.35, 0.53, 0.61, 0.46, 0.32, 0.21, 0,
    ],
    0.5,
  );
  mountain(
    323,
    -80,
    1.12,
    "#456866",
    [
      0, 0.2, 0.44, 0.33, 0.52, 0.68, 0.57, 0.73, 0.87, 0.84, 0.64, 0.69, 0.37,
      0.47, 0.28, 0.2, 0,
    ],
    1,
  );
  mountain(
    -271,
    -70,
    0.74,
    "#456969",
    [
      0, 0.1, 0.2, 0.25, 0.26, 0.43, 0.23, 0.36, 0.56, 0.64, 0.47, 0.25, 0.42,
      0.2, 0.2, 0,
    ],
    0.72,
  );
  mountain(
    -270,
    -48,
    0.51,
    "#29484a",
    [
      0, 0.11, 0.25, 0.24, 0.34, 0.56, 0.6, 0.56, 0.43, 0.4, 0.24, 0.19, 0.23,
      0.1, 0,
    ],
    1,
  );
  at(x - 299 * f, y - 179 * f, f, () => {
    pagoda(0, 0, 0.81, "#314c4c");
    pine(-24, 17, 0.24, "#38534f", "#849182");
    pine(19, 15, 0.19, "#274746", "#657f72");
  });
  // Atmospheric perspective of the banks.
  ridge(
    -0.13 * l,
    798,
    l * 0.71,
    tall ? 165 : 348,
    "#afbfaf",
    [0.2, 0.61, 0.93, 0.57, 0.42, 0.63, 0.39, 0.24, 0.29, 0.28, 0.16, 0.15, 0],
    0.6,
  );
  ridge(
    -0.07 * l,
    841,
    l * 0.49,
    tall ? 116 : 208,
    "#597671",
    [0.8, 0.78, 0.61, 0.65, 0.35, 0.47, 0.46, 0.28, 0.17, 0.24, 0.18, 0.05, 0],
    0.75,
  );
  for (let i = 0; i < 540; i++) {
    const px = r(0, l),
      py = r(tall ? 779 : 717, 900);
    line(
      px,
      py,
      px + r(3, 102),
      py + r(-0.8, 0.7),
      r(0.3, 2),
      i % 2 ? "#26484c15" : "#fffcec90",
    );
  }
  if (!tall)
    at(l * 0.408, 772, 0.96, () => {
      path("M-39 -5Q-20 3 37 -4L27 2L-23 3Z", "#36403a");
      path("M-19 -1Q-16 -18 2 -11L6 -2Z", "#4c534b");
      line(14, -13, 15, -1, 3, "#303d39");
      dot(14, -16, 3, 3, "#38433d");
      line(11, -12, 36, 9, 1, "#38433d");
      for (let i = 0; i < 17; i++)
        line(r(-40, 0), r(5, 12), r(0, 42), r(5, 12), 1, "#34474645");
    });
  if (l > 1830)
    ridge(
      l * 0.71,
      754,
      l * 0.36,
      560,
      "#4d6968",
      [
        0, 0.3, 0.46, 0.45, 0.56, 0.48, 0.65, 0.6, 0.82, 0.67, 0.52, 0.8, 0.6,
        0.7,
      ],
      1,
    );
  const veil = g.createRadialGradient(
    mid,
    tall ? 430 : 441,
    0,
    mid,
    tall ? 430 : 441,
    tall ? 0.41 * l : 0.27 * l,
  );
  veil.addColorStop(0, "#faf4dfe7");
  veil.addColorStop(1, "#f5edd900");
  g.fillStyle = veil;
  g.fillRect(0, 0, l, 900);
  birds(
    x - (tall ? 158 : 194) * f,
    sunY - (tall ? 42 : 21) * f,
    f * (tall ? 0.7 : 1.16),
  );
  birds(x + 134 * f, sunY + 74 * f, 0.57 * f);
  // Old pine at the edge of the picture.
  at(
    l + 36,
    22,
    tall ? 0.81 : 1.54,
    () => {
      path(
        "M17 -35L-21 4L-89 24L-96 21L-139 26L-185 13L-145 30L-113 32L-78 30L-57 27L-13 19L38 20Z",
        "#152a2b",
      );
      pine(-148, 26, 0.34, "#1a3030", "#58655b", 3);
      pine(-88, 23, 0.48, "#152929", "#515e50", 3);
      pine(-60, 22, 0.39, "#162b2b", "#626a58", 3);
      pine(-12, 35, 0.39, "#172a28", "#757767", 3);
      pine(-152, 39, 0.22, "#243731", "#696951", 3);
    },
    -0.36,
  );
  if (!tall) pine(-24, 967, 1.13, "#243a38", "#666f58", 4);
  // Split slabs of schist. Strata all descend at the same angle.
  at(x, y, f, () => {
    const rock =
      "M-228 15L-173 8L-155 11L-110 -3L-86 -6L-65 -3L-22 -3L-6 1L32 -8L98 -1L137 -20L193 -19L239 -42L281 -37L318 -62L391 -71L520 -137L1800 -180L1800 550L-52 550L-121 208L-92 159L-146 144L-160 93L-197 89L-191 53Z";
    path(rock, "#112628");
    g.save();
    g.clip(new Path2D(rock));
    for (let j = 0; j < 1800; j++) {
      const t = r(-230, 690),
        b = r(-11, 224) - Math.max(0, t * 0.28),
        n = r(3, 100);
      line(
        t,
        b,
        t + n,
        b - r(0.02, 0.26) * n,
        r(0.3, 8),
        b < 22 - t * 0.17 ? "#a1997757" : "#60776626",
      );
    }
    for (let i = 0; i < 65; i++) {
      const v = r(-203, 593),
        z = r(12, 163) - Math.max(0, v * 0.22);
      g.fillStyle = i % 2 ? "#0c181bcd" : "#55625759";
      g.beginPath();
      g.moveTo(v, z);
      g.lineTo(v + r(8, 73), z - r(2, 11));
      g.lineTo(v + r(-17, 42), z + 41);
      g.lineTo(v + 48, z + r(80, 320));
      g.fill();
    }
    g.restore();
    for (let i = 0; i < 170; i++) {
      const u = r(101, 590),
        v = -u * 0.196 + 7;
      line(u, v, u + r(-23, 22), v - r(4, 31), r(0.6, 2.4), "#1a2c26");
      dot(u, v + r(-10, 6), r(3, 15), r(2, 6), "#182924da");
    }
  });
  traveller(g, x, y + 2 * f, f);
  // Ink settling in the lower corners and scattered blown leaves.
  for (let i = 0; i < 34; i++) {
    const px = r(0.49, 1) * l,
      py = r(127, 878);
    at(
      px,
      py,
      r(0.24, 0.89) * f,
      () =>
        path(
          "M-13 0Q-3 -4 3 -2L12 0Q1 5 -13 0",
          i % 3 ? "#b44124bb" : "#9c621a77",
        ),
      r(-1.3, 0.7),
    );
  }
  const size = tall
    ? Math.min((l * 0.8) / 416, 1.55)
    : Math.min(1.73, (l * 0.393) / 416);
  const top = tall ? 111 : H <= 530 ? 116 : 205;
  inscription(g, mid - 203 * size, top, size);
  const cx = mid + 215 * size,
    cy = top + 54 * size;
  at(
    cx,
    cy,
    size,
    () => {
      g.fillStyle = "#ad3423";
      g.fillRect(0, 0, 20, 39);
      g.strokeStyle = "#f9e5bb";
      g.lineWidth = 0.7;
      g.strokeRect(1.8, 1.8, 16.4, 35.4);
      g.fillStyle = "#f6ebcf";
      g.font = "bold 15px serif";
      g.fillText("卷", 2, 17);
      g.fillText("壹", 2, 33);
    },
    0.052,
  );
  g.setTransform(1, 0, 0, 1, 0, 0);
  paper(g, w, h, 0.49);
}
