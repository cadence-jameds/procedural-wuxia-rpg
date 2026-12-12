import { brushes, paper } from "./ink.ts";
import pass from "../art/pass.webp";
import { inscription } from "./script.ts";

const coverArt = new Image();
coverArt.fetchPriority = "high";
coverArt.src = pass;
export function frontispiece(c: HTMLCanvasElement) {
  const dpi = Math.min(
    2,
    devicePixelRatio,
    Math.sqrt(3200000 / (c.clientWidth * c.clientHeight)),
  );
  const w = (c.width = Math.round(c.clientWidth * dpi)),
    h = (c.height = Math.round(c.clientHeight * dpi));
  if (!w || !h) return;
  if (!coverArt.complete)
    coverArt.onload = () => {
      if (c.isConnected) frontispiece(c);
    };
  const g = c.getContext("2d", { alpha: false })!;
  const { at } = brushes(g);
  const tall = w / h < 0.91;
  const H = h / dpi,
    l = (900 * w) / h;
  g.scale(h / 900, h / 900);
  const mid = tall ? l * 0.5 : l * 0.255;
  // Lock the traveller's feet to the ledge. Lettering and controls share the
  // unpainted side of the scroll, including when the portrait viewport crops it.
  const artH = tall
      ? Math.min(826, 510 + l * 0.27)
      : Math.min(1120, Math.max(900, l * 0.563)),
    artW = (artH * 1672) / 941,
    left = tall
      ? l * 0.754 - artW * 0.744
      : Math.max(l - artW, l * 0.735 - artW * 0.744),
    topEdge = 900 - artH;
  g.fillStyle = "#f4e4d0";
  g.fillRect(0, 0, l, 900);
  if (coverArt.naturalWidth) {
    g.drawImage(coverArt, left, topEdge, artW, artH);
    if (tall) {
      const haze = g.createLinearGradient(0, topEdge, 0, topEdge + artH * 0.47);
      haze.addColorStop(0, "#f4e4d0");
      haze.addColorStop(1, "#f4e4d000");
      g.fillStyle = haze;
      g.fillRect(0, 0, l, 900);
    }
    const margin = tall ? l * 0.24 : Math.max(left, l * 0.22);
    const mist = g.createLinearGradient(
      margin,
      0,
      Math.min(l * 0.625, margin + l * 0.34),
      0,
    );
    mist.addColorStop(
      0,
      left > 0 ? "#f4e4d0" : tall ? "#f4e4d0f9" : "#f4e4d040",
    );
    mist.addColorStop(1, "#f4e4d000");
    g.fillStyle = mist;
    g.fillRect(0, 0, l, 900);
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
