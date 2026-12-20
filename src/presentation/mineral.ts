// Mineral pigments. Alpha layers use hexadecimal suffixes.
export const pigment = {
  paper: "#F4F0E2",
  silk: "#E7DCC1",
  ink: "#10191D",
  smoke: "#293A40",
  far: "#859B9E",
  mist: "#DFE9E4",
  bamboo: "#416F60",
  jade: "#659E91",
  reed: "#B69A65",
  ice: "#A6CEDB",
  rose: "#B94C50",
  seal: "#A52C25",
  lamp: "#ED963D",
  gold: "#AD8747",
};
export type Quality = 0 | 1 | 2;
import type { Paper } from "./ink.ts";
// Soft edges without blur filters. Units follow the caller's world transform.
export function stain(
  g: Paper,
  x: number,
  y: number,
  w: number,
  h: number,
  c: string,
) {
  g.save();
  g.translate(x, y);
  g.scale(w, h);
  const grad = g.createRadialGradient(0, 0, 0, 0, 0, 1);
  grad.addColorStop(0, c);
  grad.addColorStop(1, c.slice(0, 7) + "00");
  g.fillStyle = grad;
  g.fillRect(-1, -1, 2, 2);
  g.restore();
}
