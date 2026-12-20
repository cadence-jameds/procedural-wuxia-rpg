import type { GameSave } from "../content/types.ts";
import { R } from "../content/data.ts";
import { channels, groundY, climbs } from "../world/relief.ts";
import { stain, pigment as p, type Quality } from "./mineral.ts";
import { brushes } from "./ink.ts";
const { sin, cos, abs } = Math;
export function sky(root: HTMLElement) {
  const plane = document.createElement("canvas");
  root.append(plane);
  plane.style.pointerEvents = "none";
  const g = plane.getContext("2d")!,
    { dot, line } = brushes(g);
  let last = "";
  return function update(
    s: GameSave,
    k: string,
    t: number,
    W: number,
    H: number,
    S: number,
    x: number,
    y: number,
    q: Quality,
    reduced: boolean,
    px: number,
    pz: number,
  ) {
    const period = ((s.activeTick % R.world.dayTicks) / R.world.dayTicks) * 4;
    const key = [
      W,
      H,
      x,
      y,
      k,
      S,
      q,
      Math.floor(period),
      reduced ? 0 : Math.floor(t / (q === 2 ? 33 : q ? 55 : 108)),
    ].join();
    if (last === key) return;
    last = key;
    // Fog and airborne specks need fewer texels than the actor and labels.
    const ratio = [0.5, 0.75, 1][q];
    const w = Math.ceil(W * ratio),
      h = Math.ceil(H * ratio);
    if (plane.width !== w || plane.height !== h) {
      plane.width = w;
      plane.height = h;
      g.setTransform(w / W, 0, 0, h / H, 0, 0);
    }
    g.clearRect(0, 0, W, H);
    t = reduced ? 0 : t / 1000;
    const snow = k.startsWith("plum") || k === "summit",
      bamboo = k.startsWith("reed") || k === "bamboo",
      rain = (k === "ferry" || k === "valley") && period >= 1 && period < 3;
    const wind = sin(t * 1.75),
      night = period >= 3;
    if (period < 1)
      stain(g, W * 0.18, H * 0.08, W * 0.63, H * 0.64, "#ffd1863e");
    if (period >= 2 && period < 3)
      stain(g, W * 0.69, H * 0.21, W * 0.75, H * 0.7, "#ffa04a5b");
    if (night) stain(g, W * 0.76, H * 0.21, W * 0.85, H * 0.64, "#bee4ff4c");
    g.save();
    g.translate(x, y);
    g.scale(S, S);
    function steam(a: number, b: number, w: number) {
      for (let i = 0; i <= q * 2; i++)
        stain(
          g,
          a + sin(t * 0.34 + i) * w * 0.63,
          b + cos(t * 0.42 + i) * 0.39,
          w,
          0.53 + i * 0.17,
          "#f6fcff57",
        );
    }
    const water = channels[k];
    function ripple(a: number, b: number, v: number) {
      g.beginPath();
      g.ellipse(a, b, 0.04 + v * 0.46, 0.018 + 0.18 * v, 0, 0, 7);
      g.lineWidth = 0.019;
      g.strokeStyle = "rgba(246,255,247," + (1 - v) + ")";
      g.stroke();
    }
    if (water !== undefined) {
      for (let j = -38; j <= 38; j++) {
        const a = j * 0.54 + ((t * 0.55 + j * 8.3) % 1),
          b = water * 0.68 + sin(j * 36) * 0.74;
        if (abs(a) < 1.47 || (k === "qingxi" && a > 1.5 && a < 12)) continue;
        line(a, b, a + 0.32 + sin(t + j) * 0.24, b, 0.034, "#e1f8ea9e");
        if (rain) ripple(a, b, (t * 1.92 + 40 + j * 0.13) % 1);
        if (j % 4 === 1 && q)
          for (let i = 0; i < 9; i++)
            line(
              a + i * 0.068,
              b - 0.3,
              a + i * 0.068 + wind * 0.052,
              b + 0.11 + sin(i + t) * 0.32,
              0.036,
              "#0f313232",
            );
      }
      if (abs(water - pz) < 1.92 && abs(px) > 1.4)
        ripple(px, groundY(k, px, pz), (t * 1.63) % 1);
    }
    for (const d of [-1, 1]) {
      if ((k === "valley" || k === "summit") && d === 1) continue;
      if (k === "tidewild" || k === "valley" || k === "summit") {
        const a = k === "valley" ? -2.86 : d * 6,
          b = k === "valley" ? -1.91 : groundY(k, a, d < 0 ? -3 : -2) + 0.24;
        const length = k === "valley" ? 3.48 : d === 1 ? 3.15 : 4.12;
        for (let j = 0; j < 11 + q * 13; j++) {
          const u = (t * (0.71 + 0.08 * (j % 5)) + j * 0.67) % 1,
            x =
              a +
              sin(j * 9.7) * (k === "valley" || k === "summit" ? 0.4 : 0.56);
          line(
            x,
            b - length + u * u * length,
            x + 0.014,
            b - length + u * u * length + 0.43 * u,
            0.022,
            "#f4fffad7",
          );
          dot(
            x + u * 0.48,
            b + cos(j) * 0.21 - sin(Math.PI * u) * 0.39,
            0.034,
            0.054,
            "#eefafcce",
          );
        }
        steam(a, b, 2.4);
      }
    }
    if (k === "ridge" || k === "tidehall" || k === "ferry") {
      const a = k === "ridge" ? -3.2 : k === "tidehall" ? 3 : 2.13,
        b = k === "ridge" ? 1.24 : k === "tidehall" ? -4 : -1.06;
      for (let i = 0; i < 3; i++)
        line(
          a + 1,
          b - 3.02 + i * 0.16,
          a + 2.51,
          b - 3.12 + 0.18 * i + sin(t * 4) * 0.24,
          0.053,
          k === "tidehall" ? "#377781" : p.seal,
        );
    }
    if (k === "qingxi" || k === "market" || k === "cavern") {
      const a = k === "market" ? 5.2 : k === "qingxi" ? 5.5 : 2.95;
      if (k !== "cavern")
        for (let j = 0; j < 10; j++) {
          const u = (t * 0.28 + j * 0.1) % 1;
          stain(
            g,
            a + 0.51 * sin(u * 4 + t * 0.4),
            -6.5 - u * 3,
            0.36 + u,
            0.74,
            "#fff4eb52",
          );
        }
      for (const d of [-1, 1]) {
        const x = k === "cavern" ? d * a : a + d * 2.37,
          y = k === "cavern" ? -0.46 : k === "market" ? -4.7 : -4.36;
        stain(
          g,
          x,
          y,
          1.3 + wind * 0.14,
          1.83,
          night || k === "cavern" ? "#ffa336b5" : "#ffb33957",
        );
        if (k === "cavern")
          for (let j = 0; j < 9; j++)
            dot(
              x + sin(j) * 0.14,
              y - 0.23 * (1 + sin(j + t * 5)),
              0.067,
              0.15,
              j % 2 ? "#ffbd51" : "#fff69f",
            );
      }
    }
    if (climbs[k] || bamboo || k === "tidecourt") steam(-2, -3.88, 9);
    if (
      q &&
      !reduced &&
      (bamboo || k === "qingxi" || climbs[k] || k === "ferry")
    ) {
      for (const d of [-1, 1])
        for (let i = 0; i < 22; i++) {
          const willow = k === "qingxi";
          const u =
            (willow
              ? d === 1
                ? 3.12
                : -5.61
              : d * (k === "ferry" ? 6.12 : 4.4)) +
            0.93 * sin(i * 1.68);
          const v = willow
            ? -3.48 + cos(i) * 0.53
            : climbs[k]
              ? 1.19 + cos(i * 0.8) * 0.66
              : k === "ferry"
                ? -0.46
                : cos(i * 8) * 3;
          const x = u + 0.2 * sin(t + i * 0.66);
          const tip = v + (willow ? 1.1 + sin(i) * 0.35 : -0.51);
          line(u, v, x, tip, 0.013, "#213e377b");
          dot(
            x,
            tip,
            0.15,
            0.027,
            "#27463cb4",
            willow ? 1.5 + wind * 0.34 : i + wind * 0.34,
          );
        }
    }
    g.restore();
    if (!reduced) {
      for (let i = 0; i < (q + 1) * (rain ? 46 : snow ? 28 : 9); i++) {
        const a = ((i * 0.61803 + t * 0.025) % 1) * W + sin(i + t) * 13,
          b = ((i * 0.319 + t * (rain ? 0.72 : snow ? 0.061 : 0.092)) % 1) * H;
        if (rain) line(a, b, a - 4, b + 16, 1, "#d9ffff91");
        else
          dot(
            a,
            b,
            snow ? 2.3 : 4.6,
            snow ? 1.85 : 1.6,
            k === "plumcourt" || k === "plumhall"
              ? "#bc355ca4"
              : snow
                ? "#ffffffe3"
                : bamboo
                  ? "#20473ca4"
                  : "#956039a5",
            i + t * 1.86,
          );
      }
      if (!night && !s.activeCombat && k !== "cavern" && q > 0)
        for (let i = 0; i < 4; i++) {
          const a = W * ((0.084 + t * 0.021) % 1) + i * 21,
            b = H * 0.24 + sin(t * 0.61 + i) * 12;
          for (const d of [-1, 1])
            line(
              a,
              b,
              a + 6 * d,
              b - 3 + sin(t * 4 + i) * 4,
              1.76,
              "#24302eae",
            );
        }
    }
  };
}
