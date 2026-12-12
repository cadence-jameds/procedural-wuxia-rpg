import { brushes, paper, type Paper } from "./ink.ts";
import { seed, next } from "../core/math.ts";
import { landscape } from "./village.ts";
import { riverbank } from "./bank.ts";
import { paths, allPlaces } from "../content/north.ts";
import { map, buildings, clearance, height, present } from "../world/world.ts";
import { npc, R } from "../content/data.ts";
import type { GameSave } from "../content/types.ts";

const { abs, min, max, round, floor, ceil } = Math;
export const pitch = 0.68,
  lift = Math.sqrt(1 - pitch * pitch);
const roads = [[0, 0, 200, 0], [0, 0, 0, 200], ...paths];

function tracks(g: Paper) {
  g.lineCap = "round";
  g.beginPath();
  for (const [ax, az, bx, bz] of roads) {
    g.moveTo(ax, az);
    g.lineTo(bx, bz);
  }
  for (const [width, color] of [
    [5.4, "#e6d7b344"],
    [4.8, "#efe1c475"],
    [4.22, "#eddfc6bd"],
    [3.65, "#ebdcbfe6"],
  ] as const) {
    g.lineWidth = width;
    g.strokeStyle = color;
    g.stroke();
  }
}

// Tile edges are never randomized in screen space. Each tuft, stone and
// brush mark has one owner in the world, including across camera recentering.
function meadow(world: string, index: number) {
  const c = document.createElement("canvas");
  c.width = 384;
  c.height = 256;
  const g = c.getContext("2d")!,
    { r, dot, line } = brushes(g, seed(world, "meadow", index));
  g.fillStyle = "#b9c1a5";
  g.fillRect(0, 0, 384, 256);
  for (let i = 0; i < 720; i++) {
    const x = r(0, 384),
      y = r(0, 256),
      w = r(2, 56),
      h = r(0.5, 18);
    for (const dx of [0, x < 192 ? 384 : -384])
      for (const dy of [0, y < 128 ? 256 : -256])
        dot(x + dx, y + dy, w, h, i % 3 ? "#fff6dc0e" : "#355d5217", -0.22);
  }
  for (let j = 0; j < 870; j++) {
    const x = r(0, 384),
      y = r(0, 256);
    line(
      x,
      y,
      x + r(1, 11),
      y - r(0, 5),
      r(0.24, 1.5),
      j % 2 ? "#243f363e" : "#fff9da88",
    );
  }
  paper(g, 384, 256, 0.92);
  return c;
}

export function field() {
  const land = landscape(),
    bank = riverbank();
  const peaks = document.createElement("canvas");
  let distant = "";
  const scroll = document.createElement("canvas"),
    ctx = scroll.getContext("2d")!;
  let fabric: HTMLCanvasElement[] = [];
  let key = "",
    world = "",
    x0 = 0,
    z0 = 0;
  function rebuild(s: GameSave, S: number, low: boolean) {
    const g = ctx,
      w = scroll.width,
      h = scroll.height;
    if (world !== s.worldSeed || !fabric.length) {
      world = s.worldSeed;
      fabric = [0, 1, 2, 3].map((i) => meadow(world, i));
    }
    const place = s.player.locationId;
    const bamboo = ["loc.bamboo", "loc.valley"].includes(place);
    const stone =
      place === "loc.cavern" || place === "loc.ridge" || place === "loc.summit";
    const rx = w / (2 * S),
      rz = h / (2 * S * pitch);
    const x1 = floor((x0 - rx) / 8) - 1,
      x2 = ceil((x0 + rx) / 8) + 1,
      z1 = floor((z0 - rz) / 8) - 1,
      z2 = ceil((z0 + rz) / 8) + 1;
    g.save();
    g.translate(w / 2 - x0 * S, h / 2 - z0 * S * pitch);
    g.scale(S, S * pitch);
    for (let i = x1; i < x2; i++)
      for (let j = z1; j < z2; j++)
        g.drawImage(
          fabric[seed(world, i, j, "grass") % 4],
          i * 8,
          j * 8,
          8 + 0.9 / S,
          8 + 1.3 / S,
        );
    if (stone || bamboo) {
      g.fillStyle = stone ? "#abaeafab" : "#59847042";
      g.fillRect(x0 - rx, z0 - rz, 2 * rx, 2 * rz);
    }
    tracks(g);
    const plants: {
      x: number;
      z: number;
      n: number;
      k: number;
      rock: boolean;
    }[] = [];
    const { dot, line } = brushes(g);
    for (let i = x1; i < x2; i++)
      for (let j = z1; j < z2; j++) {
        let n = seed(world, "ground", i, j);
        const rand = () => (n = next(n)) / 4294967296;
        for (let a = 0; a < 82; a++) {
          const x = 8 * (i + rand()),
            z = 8 * (j + rand()),
            f = rand(),
            m = rand(),
            b = rand();
          if (
            x < x0 - rx - 5 ||
            x > x0 + rx + 5 ||
            z < z0 - rz - 1 ||
            z > z0 + rz + 9
          )
            continue;
          // Town squares and paths are reserved by the same world geometry.
          const d = clearance(round(x * 1000), round(z * 1000)) / 1000;
          if (d < 0) {
            if (f < 0.18)
              dot(
                x,
                z,
                0.09 + 0.19 * b,
                0.044 + m * 0.06,
                "#96846651",
                f - 0.18,
              );
            else if (f < 0.67)
              line(x, z, x + 0.23 * m, z - 0.08 * b, 0.021, "#6f594447");
            else dot(x, z, 0.24 * m, 0.07 * b, "#fff9e388");
          } else {
            if (f < 0.38)
              dot(x, z, 0.29 + m * 0.48, 0.13 + b * 0.32, "#34584c21", m - 0.6);
            if (!low || a % 3 === 0) {
              const size = 0.09 + m * 0.22;
              for (let v = -1; v <= 1; v++)
                line(
                  x,
                  z,
                  x + size * (v * 0.52 + b - 0.47),
                  z - size * (1.11 - v * v * 0.28),
                  0.026 + b * 0.016,
                  stone ? "#55574e6a" : "#3254448a",
                );
              if (f < 0.085)
                dot(
                  x,
                  z - size,
                  0.046,
                  0.064,
                  f < 0.024 ? "#aa472c" : "#fff4bf",
                );
            }
            if (a < 12 && (d > 8.6 || (d > 3.8 && f < 0.16))) {
              const k = 0.5 + m * 0.72;
              plants.push({ x, z, n, k, rock: stone ? b < 0.68 : b < 0.14 });
            }
          }
        }
      }
    bank(g, place, world, stone ? "#d0cbc0" : "#e2d5bb");
    g.restore();
    const nearby = map(s).nearby(
      round(x0 * 1000),
      round(z0 * 1000),
      ceil((max(rx, rz) + 9) * 1000),
    );
    for (const p of nearby) {
      const n = seed(world, p.id);
      plants.push({
        x: p.xMm / 1000,
        z: p.zMm / 1000,
        n,
        k: 0.43 + p.radius / 1200,
        rock: n % 3 === 1,
      });
    }
    const sx = (x: number) => w / 2 + (x - x0) * S,
      sy = (z: number) => h / 2 + (z - z0) * S * pitch;
    for (const { x, z, n, k, rock } of plants.sort((a, b) => a.z - b.z)) {
      if (abs(x - x0) > rx + 4 || z - z0 > rz + 9 || z - z0 < -rz - 2) continue;
      const px = sx(x),
        py =
          sy(z) -
          (lift * height(world, round(x * 1000), round(z * 1000)) * S) / 1000;
      dot(
        px - S * k * 0.41,
        py + S * k * 0.14,
        S * k * 1.25,
        S * k * 0.34,
        "#303c3658",
        -0.28,
      );
      land.tree(g, px, py, S * k, n, bamboo, rock);
    }
    for (const p of buildings) {
      const px = sx(p.xMm / 1000),
        py = sy(p.zMm / 1000);
      if (px < -4 * S || px > w + 4 * S || py < -S || py > h + 6 * S) continue;
      const right = allPlaces.some(
        (l) => l.anchorX + 5500 === p.xMm && l.anchorZ - 5500 === p.zMm,
      );
      land.hall(g, px, py, S, right);
    }
    if (!s.worldDeltas.some((d) => d.id === "chest.qingxi")) {
      g.save();
      g.translate(sx(-2.5), sy(1.5));
      g.scale(S, S);
      dot(-0.1, 0, 0.71, 0.2, "#222f2759");
      g.fillStyle = "#473027";
      g.fillRect(-0.5, -0.61, 1, 0.61);
      g.fillStyle = "#965837";
      g.fillRect(-0.47, -0.56, 0.94, 0.18);
      g.fillStyle = "#e1bf81";
      g.fillRect(-0.5, -0.35, 1, 0.026);
      g.fillRect(-0.073, -0.39, 0.146, 0.18);
      for (const x of [-0.38, 0.31]) g.fillRect(x, -0.61, 0.07, 0.61);
      g.restore();
    }
  }

  return (
    g: Paper,
    s: GameSave,
    X: number,
    Z: number,
    S: number,
    cy: number,
    low: boolean,
  ) => {
    const w = g.canvas.width,
      h = g.canvas.height;
    const place = s.player.locationId,
      night = s.activeTick % R.world.dayTicks >= R.world.dayTicks * 0.75;
    const version = [
      w,
      h,
      S,
      s.worldSeed,
      place,
      s.worldDeltas.length,
      low,
    ].join();
    const mx = X / 1000,
      mz = Z / 1000 + (h / 2 - cy) / (S * pitch);
    // Hide the far edge in a receding strip of ink. Its slower displacement
    // gives the mountains parallax while every walkable metre moves 1:1.
    const farH = round(h * 0.51),
      drift = round(w * 0.16);
    const skyline = [w, h, s.worldSeed, place, night].join();
    if (distant !== skyline) {
      distant = skyline;
      peaks.width = w + drift * 2;
      peaks.height = farH;
      const t = peaks.getContext("2d")!;
      land.backdrop(
        t,
        peaks.width,
        farH,
        seed(s.worldSeed, "brush"),
        place,
        night,
      );
      t.globalCompositeOperation = "destination-in";
      const veil = t.createLinearGradient(0, 0, 0, farH * 0.56);
      veil.addColorStop(0, "#000");
      veil.addColorStop(0.35, "#000c");
      veil.addColorStop(1, "#0000");
      t.fillStyle = veil;
      t.fillRect(0, 0, peaks.width, farH);
    }
    if (version !== key || abs(x0 - mx) > 3 || abs(z0 - mz) > 3) {
      key = version;
      x0 = mx;
      z0 = mz;
      scroll.width = w + ceil(6.4 * S);
      scroll.height = h + ceil(6.4 * S * pitch);
      rebuild(s, S, low);
    }
    const x = (scroll.width - w) / 2 + (mx - x0) * S,
      z = (scroll.height - h) / 2 + (mz - z0) * S * pitch;
    // Fade the distant banks into the ink without clipping the road.
    g.drawImage(scroll, x, z, w, h, 0, 0, w, h);
    g.drawImage(
      peaks,
      -drift - round(drift * Math.sin(mx / 42)),
      round(-farH * 0.04 * (1 + Math.sin(mz / 25))),
    );
  };
}
// North stays up on both the local compass and the world map.
export function compass(el: HTMLCanvasElement | null) {
  if (!el) return () => {};
  const g = el.getContext("2d")!;
  const { dot, line } = brushes(g);
  let prev = "";
  return (s: GameSave, angle: number) => {
    if (s.activeCombat) return;
    const p = s.player,
      m = s.movement[p.id];
    const key = [
      s.worldSeed,
      p.xMm,
      p.zMm,
      angle,
      m?.targetX,
      m?.targetZ,
      s.worldDeltas.length,
      floor(s.activeTick / 6),
    ].join();
    if (key === prev) return;
    prev = key;
    const x = (v: number) => 120 + (v - p.xMm) * 0.0043,
      z = (v: number) => 120 + (v - p.zMm) * 0.0043;
    g.clearRect(0, 0, 240, 240);
    g.save();
    g.beginPath();
    g.arc(120, 120, 117, 0, 7);
    g.clip();
    g.fillStyle = "#dfdfc3";
    g.fillRect(0, 0, 240, 240);
    for (const [a, b, c, d] of roads) {
      line(x(a * 1000), z(b * 1000), x(c * 1000), z(d * 1000), 19, "#faf0d4");
    }
    for (const v of allPlaces)
      dot(x(v.anchorX), z(v.anchorZ), 31, 31, "#f7eccd");
    for (const q of map(s).nearby(p.xMm, p.zMm, 30000))
      dot(x(q.xMm), z(q.zMm), 4, 4, "#5f7559");
    g.fillStyle = "#806456";
    for (const q of buildings) g.fillRect(x(q.xMm) - 11, z(q.zMm) - 7, 22, 14);
    if (!s.worldDeltas.some((d) => d.id === "chest.qingxi")) {
      g.fillStyle = "#bd842d";
      g.fillRect(x(-2500) - 4, z(1500) - 4, 9, 9);
    }
    if (m) {
      line(120, 120, x(m.targetX), z(m.targetZ), 2, "#903526");
      dot(x(m.targetX), z(m.targetZ), 4, 4, "#903526");
    }
    for (const a of Object.values(s.actors))
      if (present(s, a.id))
        dot(
          x(a.xMm),
          z(a.zMm),
          5,
          5,
          npc[a.id].hostile ? "#aa2e20" : "#144f66",
        );
    g.translate(120, 120);
    g.rotate(angle);
    g.lineWidth = 2;
    g.strokeStyle = "#fff3ce";
    g.fillStyle = "#ad301c";
    g.beginPath();
    g.moveTo(11, 0);
    g.lineTo(-8, -7);
    g.lineTo(-4, 0);
    g.lineTo(-8, 7);
    g.closePath();
    g.fill();
    g.stroke();
    g.restore();
    g.strokeStyle = "#3f382c";
    g.lineWidth = 3;
    g.beginPath();
    g.arc(120, 120, 116, 0, 7);
    g.stroke();
    dot(120, 19, 17, 17, "#332b22");
    g.font = "bold 22px serif";
    g.textAlign = "center";
    g.fillStyle = "#fff4d9";
    g.fillText("北", 120, 27);
  };
}
