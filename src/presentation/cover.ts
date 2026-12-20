import { cliff } from "./crags.ts";
import { stain } from "./mineral.ts";
import { issue } from "../chapters.ts";
import { brushes, paper } from "./ink.ts";
import { traveller } from "./traveller.ts";
import { bleed, mountains, pine } from "./shanshui.ts";
import { inscription } from "./script.ts";

// A single small landscape for the panels, computed once in this document.
// No encoded illustration is stored in the bundle, save or service worker.
function panelPaper() {
  const sheet = document.createElement("canvas");
  sheet.width = 640;
  sheet.height = 360;
  const g = sheet.getContext("2d")!;
  g.fillStyle = "#e7decc";
  g.fillRect(0, 0, 640, 360);
  const { range, fog } = mountains(g, 1959);
  range(640, 238, 221, 0.29, 7);
  range(640, 341, 222, 0.68, 5, 26);
  fog(640, 302, 41);
  paper(g, 640, 360, 0.78);
  sheet.toBlob((blob) => {
    if (blob)
      document.documentElement.style.setProperty(
        "--range",
        "url(" + URL.createObjectURL(blob) + ")",
      );
  });
}

let prepared = false;
export function frontispiece(c: HTMLCanvasElement) {
  const dpi = Math.min(
    2,
    devicePixelRatio,
    Math.sqrt(3200000 / (c.clientWidth * c.clientHeight)),
  );
  const w = (c.width = Math.round(c.clientWidth * dpi)),
    h = (c.height = Math.round(c.clientHeight * dpi));
  if (!w || !h) return;
  const g = c.getContext("2d", { alpha: false, willReadFrequently: true })!;
  const { at, dot, wash, line, birds, pagoda, r } = brushes(g, 8517);
  const tall = w / h < 0.91;
  const H = h / dpi,
    l = (900 * w) / h;
  g.scale(h / 900, h / 900);
  const mid = tall ? l * 0.5 : l * 0.255;
  const { layer, range, fog, boat, falls } = mountains(g, 8571);
  const a = l * (tall ? 0.715 : 0.74);
  const k = tall ? Math.min(0.8, l / 670) : Math.min(1.13, l / 1330);
  g.fillStyle = wash(0, 900, "#f8efe0", "#efe2ce", "#fff7ea", "#e3d7c4");
  g.fillRect(0, 0, l, 900);
  // The range sinks lower on upright scrolls, giving the inscription sky.
  const drop = tall ? 240 : 0;
  const horizon = 700 + drop * 0.41;
  const sunX = l * (tall ? 0.74 : 0.588),
    sunY = 179 + drop * 0.8;
  dot(sunX, sunY, 50 * k, 50 * k, "#c44c36b5");
  range(l, 515 + drop * 0.67, 425 - drop * 0.47, 0.21, Math.ceil(l / 153));
  fog(l, 352 + drop * 0.7, 74);
  range(l, 624 + drop * 0.51, 385 - drop * 0.52, 0.37, Math.ceil(l / 185), 12);
  fog(l, 513 + drop * 0.55, 69);
  for (let j = 0; j < 12; j++) {
    const x = l * (0.54 + j * 0.046),
      y = 533 + drop * 0.61 + Math.sin(j) * 29;
    g.save();
    g.globalAlpha = tall ? 0.28 : 0.46;
    g.translate(x, y);
    cliff(g, 340 + j, 158, 110 + ((j * 53) % 151), false, true);
    g.restore();
  }
  const foot = 624 + drop * 0.51;
  g.fillStyle = wash(
    foot - 105,
    foot + 54,
    "#f8efe000",
    "#fbf4e8ed",
    "#fbf4e800",
  );
  g.fillRect(0, foot - 105, l, 159);
  fog(l, 620 + drop * 0.5, 38);
  at(a, horizon, k, () => {
    layer(
      [
        [-810, 5],
        [-592, -75],
        [-489, -225],
        [-440, -238],
        [-420, -177],
        [-345, -290],
        [-313, -416],
        [-258, -433],
        [-217, -394],
        [-191, -259],
        [-139, -272],
        [-96, -193],
        [20, 8],
      ],
      16,
      0.67,
      0.12,
      33,
    );
    layer(
      [
        [-462, 6],
        [-355, -108],
        [-292, -208],
        [-240, -223],
        [-204, -242],
        [-154, -239],
        [-125, -190],
        [-36, -158],
        [114, 13],
      ],
      13,
      0.82,
      0.1,
      32,
    );
    pagoda(-191, -231, 0.84, "#484138");
    falls(-244, -220, 222, 21);
    fog(620, -72, 61);
    birds(-128, -384, 0.73);
  });
  const mist = g.createLinearGradient(0, 0, l * 0.64, 0);
  mist.addColorStop(0, "#f7ecdbdb");
  mist.addColorStop(0.59, "#f7ecdbf2");
  mist.addColorStop(1, "#f7ecdb00");
  g.fillStyle = mist;
  g.fillRect(0, 0, l, 900);
  fog(l, horizon, 50);
  for (let j = 0; j < 470; j++) {
    const x = r(0, l),
      y = r(horizon, 910);
    line(
      x,
      y,
      x + r(4, 95),
      y + r(-2, 2),
      r(0.3, 1.3),
      j % 3 ? "#80786826" : "#ffffffa6",
    );
  }
  stain(g, l * 0.47, horizon + 124, l * 0.57, 164, "#6ca8a270");
  if (!tall) {
    birds(l * 0.46, 173, 0.81);
    for (let i = 0; i < 3; i++)
      at(65 + i * 93, 977 - i * 31, 1, () =>
        cliff(g, 816 + i, 217, 311 - i * 53),
      );
  }
  boat(l * (tall ? 0.185 : 0.286), horizon + 62, 0.78 * k);
  if (!tall)
    layer(
      [
        [-44, 604],
        [18, 633],
        [62, 662],
        [98, 715],
        [146, 724],
        [230, 814],
        [313, 838],
        [370, 923],
      ],
      940,
      0.59,
      0.12,
      27,
    );
  const ledge = tall ? 817 : 773;
  at(a, ledge, k, () => {
    // The ledge has a shallow seat for the traveller's feet.
    const edge = (l - a) / k;
    layer(
      [
        [-355, 490],
        [-215, 217],
        [-192, 115],
        [-232, 55],
        [-176, 30],
        [-123, 18],
        [-104, 1],
        [58, -2],
        [94, 9],
        [135, -12],
        [213, -32],
        [275, -19],
        [edge + 320, -100],
      ],
      Math.max(510, 200 / k),
      1,
      0.078,
    );
    layer(
      [
        [-60, 273],
        [76, 162],
        [155, 143],
        [217, 59],
        [269, 71],
        [edge + 210, -57],
      ],
      Math.max(520, 200 / k),
      1,
      0.14,
      24,
    );
    dot(5, 1, 91, 6, "#272422ba");
    traveller(g, 0, 1, 0.94);
    for (let i = 0; i < 148; i++) {
      const x = r(-165, 159),
        y = r(8, 32);
      if (Math.abs(x) > 68)
        line(x, y, x + r(-18, 13), y - r(8, 37), r(0.42, 1.85), "#282824b8");
    }
  });
  if (!tall) {
    // A pine leaning out of the pass frames the open water.
    at(l + 42, 158, 1.4, () => pine(g, 371, 0.91), -0.91);
  }
  bleed(g, Math.min(1.4, h / 900));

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
      g.fillText(issue.chapterSubtitle[0], 2, 17);
      g.fillText(issue.chapterSubtitle[1], 2, 33);
    },
    0.052,
  );
  g.setTransform(1, 0, 0, 1, 0, 0);
  paper(g, w, h, 0.49);
  if (!prepared) {
    prepared = true;
    requestAnimationFrame(panelPaper);
  }
}
