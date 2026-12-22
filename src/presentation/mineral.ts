// Mineral pigments. Alpha layers use hexadecimal suffixes.
export const pigment = {
  paper: "#F3EFDF",
  silk: "#E7DFC9",
  ink: "#151C20",
  smoke: "#263438",
  far: "#B7BCB2",
  mist: "#DFE9E4",
  bamboo: "#385C50",
  jade: "#607F79",
  reed: "#B69A65",
  ice: "#A6CEDB",
  rose: "#C97683",
  seal: "#AB4035",
  lamp: "#ED963D",
  gold: "#B99551",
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
