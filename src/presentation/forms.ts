import { flourishes } from "./flourish.ts";
import { techniques } from "../content/scrolls.ts";
import { extraMoves } from "../content/jiang.ts";
// Keyframes in model space. The simulation is the sole source of impact times.
// step, elevation, sink, lean, turn (rad), front knee, hand x/y, blade pitch,
// trailing hand x/y. Hand offsets are relative to the shoulder.
type Frame = [
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
];
const rest: Frame = [0, 0, 0, 0, 0, 0, 0.23, -0.49, -2.62, 0.23, -0.49];
type Form = { gather: Frame; release: Frame; verse: string; ink: string };
export const forms: Record<string, Form> = {
  "move.dust": {
    verse: "左袖一揚，右掌自袖底翻出",
    ink: "#634831",
    gather: [-0.12, 0, 0.1, -0.1, -0.7, 0.12, -0.2, 0.24, -2, 0.49, 0.17],
    release: [0.24, 0, 0.1, 0.24, 0.25, 0, 0.8, 0.03, 0, -0.62, 0.16],
  },
  "dust.low": {
    verse: "矮身穿步，反手一掌拂向腰間",
    ink: "#68402c",
    gather: [-0.1, 0, 0.18, -0.15, 1.2, 0, 0.41, 0.34, 0, 0.18, -0.49],
    release: [0.45, 0, 0.31, 0.33, -0.32, 0, 0.77, -0.22, 0, -0.52, 0.52],
  },
  "dust.high": {
    verse: "輕縱半步，掌緣斜削而下",
    ink: "#70332a",
    gather: [-0.1, 0, 0.14, 0.07, -1, 0.23, -0.19, 0.53, 0, 0.46, 0.13],
    release: [0.31, 0.32, 0.07, 0.21, 0.26, 0.36, 0.67, -0.23, 0, -0.61, -0.22],
  },
  "move.stone": {
    verse: "墜肘沉腰，雙掌挾千鈞之勢平推",
    ink: "#8c451d",
    gather: [-0.16, 0, 0.33, -0.08, 0.1, 0, 0.08, -0.34, 0, 0.08, -0.34],
    release: [0.16, 0, 0.28, 0.34, 0, 0, 0.79, -0.09, 0, 0.77, -0.11],
  },
  "move.wind": {
    verse: "腳下一錯，劍鋒自下而上斜挑",
    ink: "#165651",
    gather: [-0.2, 0, 0.23, 0.12, -0.75, 0, -0.38, -0.54, -2.15, 0.57, 0.1],
    release: [0.32, 0.1, 0.08, 0.18, 0.15, 0.24, 0.56, 0.44, 0.87, -0.58, -0.2],
  },
  "move.cloud": {
    verse: "旋身走弧，劍光繞腰一匝",
    ink: "#344465",
    gather: [-0.05, 0, 0.16, 0, -2.65, 0.2, 0.55, 0.02, 0.27, -0.56, 0.3],
    release: [0.14, 0, 0.19, 0.19, 0.58, 0, 0.77, 0.03, 0.04, -0.72, -0.03],
  },
  "move.willow": {
    verse: "抖腕點出兩星寒芒，一高一低",
    ink: "#355837",
    gather: [-0.16, 0, 0.14, -0.18, -0.63, 0.36, 0.12, 0, 0, 0.49, 0.3],
    release: [0.19, 0, 0.08, 0.22, 0.04, 0, 0.8, 0.22, 0.1, -0.45, 0.43],
  },
  "move.tide": {
    verse: "掌心內扣，順著潮聲托起",
    ink: "#137170",
    gather: [-0.12, 0, 0.29, 0.17, -0.35, 0, 0.1, -0.65, 0, -0.41, 0.19],
    release: [0.13, 0.13, 0, -0.08, 0.36, 0.46, 0.51, 0.57, 0, 0.43, -0.48],
  },
  "move.tide.return": {
    verse: "後浪催前浪，雙掌一前一後拍到",
    ink: "#0d576b",
    gather: [-0.24, 0, 0.13, -0.25, -1.08, 0.36, -0.36, 0.37, 0, 0.46, 0.09],
    release: [0.41, 0.09, 0.12, 0.43, 0.26, 0.22, 0.8, 0.15, 0, 0.61, -0.23],
  },
  "move.reed": {
    verse: "側身掠起，劍尖如葦絮迎風",
    ink: "#64672a",
    gather: [-0.09, 0, 0.19, 0.11, -1.1, 0, -0.47, 0.23, 2.55, 0.58, 0.1],
    release: [0.21, 0.4, 0.03, 0.15, -0.28, 0.46, 0.7, 0.31, 0.27, -0.61, 0.23],
  },
  "move.reed.return": {
    verse: "身隨劍落，一線秋雨直瀉而下",
    ink: "#344956",
    gather: [
      -0.1, 0.56, 0.08, -0.09, -0.6, 0.48, -0.09, 0.73, 1.79, 0.49, -0.18,
    ],
    release: [0.35, 0, 0.35, 0.38, 0.22, 0, 0.61, -0.38, -0.48, -0.46, 0.48],
  },
  "move.plum": {
    verse: "單足點地，掌影掠過眉梢",
    ink: "#97354b",
    gather: [-0.1, 0, 0.06, -0.14, 0.88, 0.45, 0.21, 0.45, 0, 0.38, -0.2],
    release: [0.14, 0.31, 0.02, 0.16, -0.32, 0.54, 0.73, 0.21, 0, -0.57, 0.36],
  },
  "move.plum.return": {
    verse: "翻身凌空，落掌如飛雪壓枝",
    ink: "#942737",
    gather: [-0.14, 0, 0.29, 0.13, -2.14, 0, -0.44, -0.36, 0, 0.34, -0.44],
    release: [0.32, 0.71, 0.1, 0.36, 0.19, 0.36, 0.6, -0.47, 0, -0.55, 0.44],
  },
};
export function formId(event: { moveId: string; actionId: string }) {
  const i = Number(event.actionId.split(".").at(-1));
  return event.moveId === "move.dust"
    ? ["dust.low", "move.dust", "dust.high"][i % 3]
    : event.moveId;
}
export function pose(id: string, progress: number, age?: number, index = 0) {
  const f = forms[id];
  if (!f) return;
  const blend = (a: Frame, b: Frame, t: number) =>
    a.map((v, i) =>
      t >= 1 ? b[i] : v + (b[i] - v) * t * t * (3 - 2 * t),
    ) as Frame;
  const u = Math.max(0, Math.min(1, progress));
  const brush = flourishes[id],
    start = brush?.launch ?? 0.55;
  const ready = blend(rest, f.gather, Math.min(1, u / (start - 0.09)));
  const strike: Frame =
    id === "move.willow" && index === 1
      ? [0.47, 0, 0.31, 0.42, 0.1, 0, 0.82, -0.11, -0.08, -0.61, 0.22]
      : f.release;
  const settle =
    age === undefined ? 0 : Math.min(1, Math.max(0, (age - 55) / 320));
  const hit =
    age === undefined && u < 1
      ? blend(
          ready,
          strike,
          Math.pow(
            Math.max(0, (u - start) / (1 - start)),
            brush?.fist ? 1.8 : brush?.sword ? 1.14 : 0.81,
          ),
        )
      : strike;
  const frame = blend(hit, rest, settle);
  if (brush) {
    // A shoulder-led turn followed by the wrist; reverse the arc on recovery.
    const wave =
      age === undefined && u < 1
        ? Math.sin(Math.PI * Math.max(0, (u - start) / (1 - start)))
        : settle === 1
          ? 0
          : -Math.sin(Math.PI * settle) * 0.41;
    const axis = brush.bend * wave;
    const lift = "挑托翻".includes(brush.verb);
    const drive = "推刺沉劈".includes(brush.verb);
    frame[3] += wave * (drive ? 0.13 : -0.05);
    frame[2] += wave * (lift ? 0.13 : 0.034);
    frame[0] += wave * (brush.power ? 0.115 : 0.049);
    frame[4] += (drive ? 0.29 : 0.52) * axis;
    if (brush.verb === "橫" || brush.verb === "掃") frame[10] += 0.31 * wave;
    if (lift) frame[9] -= 0.19 * wave;
    frame[7] -= 0.26 * axis;
    if (brush.sword) frame[8] -= 0.73 * axis;
    if (brush.fist) {
      frame[3] += 0.18 * wave;
      frame[2] += 0.091 * wave;
    }
    if (brush.verb === "回" || brush.verb === "旋") frame[9] -= 0.28 * wave;
  }
  // Pull the sword back for the second stab.
  if (id === "move.willow" && age !== undefined && !index && age < 200) {
    const pull = Math.sin((Math.PI * age) / 200);
    frame[6] -= 0.6 * pull;
    frame[0] -= 0.2 * pull;
  }
  const [step, jump, sink, lean, turn, knee, reach, rise, blade, back, spread] =
    frame;
  return {
    step,
    jump,
    sink,
    lean,
    turn,
    knee,
    reach,
    rise,
    blade,
    back,
    spread,
  };
}

// Tapered dry-brush ribbons, in screen metres from the caster's chest.
export function trail(
  c: CanvasRenderingContext2D,
  id: string,
  d: number,
  h: number,
  t: number,
  index: number,
  damage: boolean,
  guard: boolean,
) {
  const ink = guard ? "#956019" : (forms[id]?.ink ?? "#243c37"),
    white = "#fffbed";
  const { sin, cos } = Math;
  c.globalAlpha = (1 - t) ** 1.35;
  function sweep(
    x: number,
    y: number,
    mx: number,
    my: number,
    b: number,
    e: number,
    w = 0.12,
  ) {
    for (let i = 0; i < 3; i++) {
      const v = i === 0 ? w : i === 1 ? w * 0.55 : w * 0.08;
      c.fillStyle = i === 1 ? white : ink;
      c.beginPath();
      const offset = i === 2 ? w * 2.1 : 0;
      const nx = (e - y) / (Math.hypot(b - x, e - y) || 1),
        ny = (x - b) / (Math.hypot(b - x, e - y) || 1);
      c.moveTo(x, y);
      c.quadraticCurveTo(mx + nx * (offset + v), my + ny * (offset + v), b, e);
      c.quadraticCurveTo(mx + nx * (offset - v), my + ny * (offset - v), x, y);
      c.fill();
    }
  }
  const out = d + 0.72 + t * 0.65;
  id = traces[id] ?? id;
  switch (id) {
    case "dust.low":
      sweep(-0.75, 0.15, d * 0.28, 1.14, out, h + 0.14, 0.16);
      break;
    case "dust.high":
      sweep(-0.49, -1.02, d * 0.73, -0.42, out, h + 0.62, 0.16);
      break;
    case "move.wind":
      sweep(-0.46, 0.86, d, 0.18, out, h - 1.65, 0.24);
      break;
    case "move.cloud":
      for (const k of [-1, 1])
        sweep(
          -1.43,
          0.26,
          d * 0.5,
          h * 0.5 + k * (1.28 + t),
          out,
          h - 0.19,
          0.19,
        );
      break;
    case "move.willow":
      sweep(
        -0.5,
        index ? 0.63 : -0.48,
        d * 0.4,
        h * 0.55 + (index ? 0.41 : -0.32),
        out + 0.46,
        h + (index ? 0.34 : -0.26),
        0.14,
      );
      break;
    case "move.stone":
      for (const k of [-1, 1])
        sweep(
          0.2,
          0.64,
          d * 0.67,
          1.18 + k * 0.32,
          out + 0.42,
          h + 0.83 + k * 0.22,
          0.18,
        );
      for (let j = 0; j < 7; j++)
        sweep(
          d,
          h + 0.83,
          d + cos(j) * 0.51,
          h + 0.45,
          d + cos(j) * 1.2,
          h + 0.44 - sin(j) * 0.46,
          0.068,
        );
      break;
    case "move.tide":
    case "move.tide.return":
      for (let i = 0; i < (id.endsWith("return") ? 4 : 1); i++) {
        const m = d + i * 0.33;
        sweep(
          -0.45 - i * 0.26,
          0.42 + i * 0.11,
          m,
          1.18 + h * 0.6,
          m + 0.36,
          h - 0.94 + i * 0.22,
          0.25,
        );
        sweep(
          m + 0.36,
          h - 0.94 + i * 0.22,
          m + 0.98,
          h - 1.14 + i * 0.22,
          m + 0.89,
          h - 0.46 + i * 0.22,
        );
      }
      break;
    case "move.reed":
      sweep(-0.77, 0.8, d * 0.46, -1.2, out, h - 0.39, 0.2);
      break;
    case "move.reed.return":
      for (let i = -2; i < 3; i++)
        sweep(
          0.07 + i * 0.42,
          -1.98,
          d * 0.58 + i * 0.35,
          h * 0.55 - 0.31,
          d + 0.36 + i * 0.29,
          h + 0.82,
          i === 0 ? 0.2 : 0.065,
        );
      break;
    case "move.plum":
      sweep(-0.5, 0.29, d * 0.7, -1.75, out, h + 0.25, 0.16);
      break;
    case "move.plum.return":
      for (let i = -1; i <= 1; i++)
        sweep(
          -0.57 + i * 0.36,
          -1.53,
          d * 0.81,
          -1.24,
          d + i * 0.96,
          h + 0.65,
          0.18,
        );
      break;
    default:
      sweep(-0.7, -0.58, 0.63, 0.73, out, h - 0.34, 0.18);
  }
  const petals = id.includes("plum"),
    leaves = id.includes("reed");
  for (let j = 0; j < (damage || guard ? 23 : 9); j++) {
    const a = j * 2.4,
      r = (0.39 + t * 1.25) * (1 + 0.49 * sin(j * 12.1));
    const x = d + cos(a) * r,
      y = h + sin(a) * r + t * t * 0.82;
    c.fillStyle = j % 3 === 0 ? white : guard ? "#d99021" : ink;
    c.beginPath();
    c.ellipse(
      x,
      y,
      petals ? 0.095 : leaves || guard ? 0.17 : 0.06,
      petals ? 0.05 : 0.023,
      a + t * 4,
      0,
      7,
    );
    c.fill();
    if ((damage || guard) && j % 2 === 0)
      sweep(d, h, (x + d) * 0.5, (y + h) * 0.5, x, y, 0.042);
  }
}
const traces: Record<string, string> = {};
for (const [id, effect] of Object.entries(extraMoves)) {
  const family = +id.slice(-3, -2),
    sword = family === 1 || id.startsWith("move.j31");
  traces[id] = (
    sword
      ? ["move.wind", "move.willow", "move.cloud", "move.reed.return"]
      : ["move.dust", "move.stone", "move.tide", "move.plum.return"]
  )[+id.slice(-1)];
  forms[id] = {
    ...forms[traces[id]],
    verse:
      [
        "踏浪沉肩，掌風一波接著一波",
        "劍尖顫如秋葦，擦著衣角掠過",
        "旋身如飛雪，袖中忽探一掌",
        sword ? "回鋒藏在肘後，劍影驟長" : "墊步鑽進空門，斜肩撞去",
      ][family] + (effect.includes("連擊") ? "，後招緊隨" : ""),
  };
}

for (const [id, t] of Object.entries(techniques)) {
  traces[id] = t.trace;
  forms[id] = { ...forms[t.trace], verse: t.verse };
}

// Make copies so related movements never mutate one another.
for (const [id, b] of Object.entries(flourishes)) {
  const f = forms[id],
    gather: Frame = [...f.gather],
    release: Frame = [...f.release];
  if (b.fist) {
    gather[2] += 0.19;
    gather[6] = 0.14;
    gather[4] -= 0.57;
    release[6] = 0.82;
    release[3] = 0.31;
  }
  if (b.verb === "劈") {
    gather[7] = 0.72;
    release[7] = -0.38;
  }
  if (b.verb === "刺") {
    gather[6] = 0.11;
    release[3] = 0.38;
    release[6] = 0.86;
  }
  if (b.verb === "橫" || b.verb === "掃") gather[4] -= 0.55;
  gather[4] += b.bend * 0.22;
  gather[7] -= 0.09 * b.bend;
  release[0] += (b.i % 4) * 0.039;
  release[1] += ["翻", "挑", "托"].includes(b.verb) ? 0.16 : 0;
  release[2] += b.verb === "沉" ? 0.1 : 0;
  release[4] += b.bend * 0.12;
  release[6] += ((b.n % 11) - 5) * 0.019;
  release[7] += b.bend * 0.101;
  if (b.sword) release[8] = b.verb === "刺" ? 0.03 : b.bend * 0.57;
  if (b.verb === "合" || id.includes("j01")) {
    release[9] = release[6] * 0.85;
    release[10] = release[7] - 0.17;
  }
  forms[id] = { ...f, gather, release, ink: b.shade };
}
