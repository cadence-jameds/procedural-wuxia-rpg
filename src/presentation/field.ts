import { court } from "./courts.ts";
import { siteAt } from "../content/gates.ts";
import { brushes, nib, paper, type Paper } from "./ink.ts";
import { seed, next } from "../core/math.ts";
import { landmark } from "./landmarks.ts";
import { landscape } from "./village.ts";
import { riverbank } from "./bank.ts";

import { atlas as areas } from "../world/regions.ts";
import { exits as portals } from "../world/portals.ts";
import { map, buildings, clearance, height, present } from "../world/world.ts";
import { npc, loc } from "../content/data.ts";
import type { GameSave } from "../content/types.ts";

const { abs, min, max, round, floor, ceil } = Math;
import { pitch, lift, groundY, climbs } from "../world/relief.ts";
export { pitch, lift };
import { district } from "./scrollwork.ts";
import { garden } from "./garden.ts";
import { terraces } from "./crags.ts";
// Rings are fixed in world space. The same anchors drive input and simulation.
export function seal(
  g: Paper,
  x: number,
  y: number,
  S: number,
  chosen: boolean,
) {
  g.save();
  g.translate(x, y);
  g.scale(S, S * pitch);
  const ink = chosen ? "#9b3824" : "#1f5950";
  const glow = g.createRadialGradient(0, 0, 0.12, 0, 0, 1.27);
  glow.addColorStop(0, "#fffadc");
  glow.addColorStop(0.58, "#f9efbbad");
  glow.addColorStop(1, "#f7f1d200");
  g.fillStyle = glow;
  g.fillRect(-1.3, -1.3, 2.6, 2.6);
  g.lineCap = "round";
  for (let j = 0; j < 4; j++) {
    g.strokeStyle = j === 2 ? "#fffce0" : ink;
    g.lineWidth = [0.091, 0.026, 0.04, 0.045][j];
    g.beginPath();
    g.arc(0, 0, [0.83, 0.68, 0.88, 1][j], j * 1.8, j * 1.8 + 6.06 - j * 0.38);
    g.stroke();
  }
  for (let k = 0; k < 8; k++) {
    g.rotate(Math.PI / 4);
    g.fillStyle = ink;
    g.fillRect(-0.14, 0.72, 0.28, 0.044);
    g.beginPath();
    g.moveTo(0, 0.56);
    g.lineTo(0.105, 0.2);
    g.lineTo(0, 0.04);
    g.lineTo(-0.105, 0.2);
    g.closePath();
    g.fill();
  }
  g.restore();
}

// Tile edges are never randomized in screen space. Each tuft, stone and
// brush mark has one owner in the world, including across camera recentering.
function meadow(world: string, index: number) {
  const c = document.createElement("canvas");
  c.width = 384;
  c.height = 256;
  const g = c.getContext("2d")!,
    { r, dot, line } = brushes(g, seed(world, "meadow", index));
  g.fillStyle = "#e7e5d3";
  g.fillRect(0, 0, 384, 256);
  for (let i = 0; i < 720; i++) {
    const x = r(0, 384),
      y = r(0, 256),
      w = r(2, 56),
      h = r(0.5, 18);
    for (const dx of [0, x < 192 ? 384 : -384])
      for (const dy of [0, y < 128 ? 256 : -256])
        if (x + dx >= -60 && x + dx <= 444 && y + dy >= -36 && y + dy <= 292)
          dot(x + dx, y + dy, w, h, i % 3 ? "#fffdf410" : "#607f7914", -0.22);
  }
  for (let j = 0; j < 390; j++) {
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
  for (let j = 0; j < 22; j++) {
    const x = r(36, 345),
      y = r(20, 236);
    nib(
      g,
      712 + j,
      x,
      y,
      x + r(-30, 30),
      y + r(-6, 6),
      r(-5, 5),
      r(0.4, 4),
      "#607f7922",
      0.74,
    );
  }
  return c;
}

export function field() {
  // Retain only the last two sets of ink plates. Each plate verifies its
  // own seed and habitat before reuse after a return trip.
  const plates = () => ({ place: "", land: landscape(), bank: riverbank() });
  let active = plates(),
    previous = plates();
  // Current view plus two return views. Never retain an oversized extra.
  type View = { key: string; x: number; z: number; sheet: HTMLCanvasElement };
  const views: View[] = [];
  let scroll: HTMLCanvasElement;
  const pixels = (v: View) => v.sheet.width * v.sheet.height;
  let fabric: HTMLCanvasElement[] = [];
  let key = "",
    world = "",
    x0 = 0,
    z0 = 0;
  function rebuild(s: GameSave, S: number, low: boolean) {
    const g = scroll.getContext("2d")!,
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
    const wash: Record<string, string> = {
      "loc.school": "#60583931",
      "loc.market": "#b9a47777",
      "loc.ferry": "#43888552",
      "loc.valley": "#87a85747",
      "loc.ridge": "#607F7934",
      "loc.summit": "#cee9f3aa",
    };
    const tint = siteAt(place);
    if (tint) {
      g.fillStyle = [
        "#1856584a",
        "#52999360",
        "#27394069",
        "#c9a7654b",
        "#6b888f44",
        "#ba962757",
        "#e7eefbc4",
        "#f1e1dbab",
        "#aec4d5c0",
      ][tint.i];
      g.fillRect(x0 - rx, z0 - rz, rx * 2, rz * 2);
    } else if (wash[place]) {
      g.fillStyle = wash[place];
      g.fillRect(x0 - rx, z0 - rz, 2 * rx, 2 * rz);
    } else if (stone || bamboo) {
      g.fillStyle = stone ? "#abaeafab" : "#59847042";
      g.fillRect(x0 - rx, z0 - rz, 2 * rx, 2 * rz);
    }

    g.fillStyle =
      place === "loc.bamboo"
        ? "#5e9c8bb0"
        : place === "loc.cavern"
          ? "#1d3644c4"
          : "#f3efdf87";
    g.fillRect(x0 - rx, z0 - rz, 2 * rx, 2 * rz);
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
          const visible = abs(x - x0) <= rx + 1 && abs(z - z0) <= rz + 1;
          if (!visible && a >= (bamboo ? 6 : 3)) continue;
          // Town squares are reserved by the same world geometry.
          const d = clearance(round(x * 1000), round(z * 1000)) / 1000;
          if (d < 0) {
            if (!visible) continue;
            if (f < 0.18)
              dot(
                x,
                z,
                0.09 + 0.19 * b,
                0.044 + m * 0.06,
                "#80735f32",
                f - 0.18,
              );
            else if (f < 0.67)
              line(x, z, x + 0.23 * m, z - 0.08 * b, 0.021, "#6f594423");
            else dot(x, z, 0.24 * m, 0.07 * b, "#fff9e388");
          } else {
            if (visible && f < 0.38)
              dot(x, z, 0.29 + m * 0.48, 0.13 + b * 0.32, "#34584c21", m - 0.6);
            if (visible && (!low || a % 3 === 0)) {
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
            if (a < (bamboo ? 6 : 3) && (d > 11 || (d > 2 && f < 0.15))) {
              const k = 0.5 + m * 0.72;
              plants.push({ x, z, n, k, rock: stone ? b < 0.68 : b < 0.14 });
            }
          }
        }
      }
    const site = siteAt(place),
      k = place.slice(4),
      custom = k !== "school";
    if (!site && !custom)
      active.bank(g, place, world, stone ? "#d0cbc0" : "#e2d5bb");
    const home = loc[place];
    g.beginPath();
    for (const [x, z] of areas[place].coast)
      g.lineTo(
        home.anchorX / 1000 + x,
        home.anchorZ / 1000 + groundY(k, x, z) / pitch,
      );
    g.closePath();
    g.strokeStyle = "#384b4380";
    g.lineWidth = 1;
    g.lineJoin = "round";
    g.stroke();
    g.rect(x0 - rx - 1, z0 - rz - 1, rx * 2 + 2, rz * 2 + 2);
    g.fillStyle = "#9db5b1d8";
    g.fill("evenodd");
    g.restore();
    const nearby = map(s).nearby(
      round(x0 * 1000),
      round(z0 * 1000),
      ceil((max(rx, rz) + 9) * 1000),
    );
    for (const p of nearby) {
      if (climbs[k] && p.zMm < home.anchorZ) continue;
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
          sy(home.anchorZ / 1000) +
          S *
            groundY(
              place.slice(4),
              x - home.anchorX / 1000,
              z - home.anchorZ / 1000,
            );
      // Conservative union of stamp and shadow in projected pixels.
      const m = S * k;
      if (
        py + m * 1.6 < -1 ||
        py - m * 5 > h + 1 ||
        px + m * 5 < -1 ||
        px - m * 5 > w + 1
      )
        continue;
      dot(
        px - S * k * 0.41,
        py + S * k * 0.14,
        S * k * 1.25,
        S * k * 0.34,
        "#303c3658",
        -0.28,
      );
      active.land.tree(g, px, py, S * k, n, bamboo, rock);
    }
    const hx = sx(home.anchorX / 1000),
      hy = sy(home.anchorZ / 1000 - 8.4);
    g.save();
    g.translate(hx, sy(home.anchorZ / 1000));
    g.scale(S, S);
    terraces(
      g,
      s,
      place.slice(4),
      x0 - home.anchorX / 1000,
      z0 - home.anchorZ / 1000,
      rx,
      rz,
    );
    g.restore();
    if (site && [1, 3, 5].includes(site.i))
      court(g, site, world, hx, sy(home.anchorZ / 1000), S, active.land);
    else if (
      !custom &&
      abs(hx - w / 2) < w / 2 + 11 * S &&
      hy > -2 * S &&
      hy < h + 3 * S
    )
      landmark(g, place, world, hx, hy, S);
    g.save();
    g.translate(hx, sy(home.anchorZ / 1000));
    g.scale(S, S);
    if (
      abs(hx - w / 2) < w / 2 + 50 * S &&
      abs(sy(home.anchorZ / 1000) - h / 2) < h / 2 + 32 * S
    )
      district(g, k, world, low);
    g.restore();
    for (const p of buildings) {
      const px = sx(p.xMm / 1000),
        py = sy(p.zMm / 1000);
      if (px < -4 * S || px > w + 4 * S || py < -S || py > h + 6 * S) continue;
      g.save();
      g.translate(px, py + S * 1.04);
      g.scale(S, S);
      const title =
        place === "loc.qingxi"
          ? "青溪"
          : place === "loc.school"
            ? "雲松"
            : p.right
              ? "百草堂"
              : "來福客棧";
      garden(g, seed(world, title)).house(0, 0, 0.96, title);
      g.restore();
    }
    paper(g, w, h, 0.82, hx, sy(home.anchorZ / 1000));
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
    const place = s.player.locationId;
    if (place !== active.place) {
      [active, previous] = [previous, active];
      active.place = place;
    }
    const version = [
      w,
      h,
      S,
      s.worldSeed,
      place,
      s.worldDeltas.some((d) => d.id === "chest.qingxi"),
      low,
    ].join();
    const mx = X / 1000,
      mz = Z / 1000 + (h / 2 - cy) / (S * pitch);
    if (version !== key || abs(x0 - mx) > 3 || abs(z0 - mz) > 3) {
      key = version;
      x0 = mx;
      z0 = mz;
      const index = views.findIndex(
        (v) => v.key === key && abs(v.x - mx) <= 3 && abs(v.z - mz) <= 3,
      );
      if (index >= 0) {
        const [view] = views.splice(index, 1);
        views.unshift(view);
        x0 = view.x;
        z0 = view.z;
        scroll = view.sheet;
      } else {
        const sw = w + ceil(6.4 * S),
          sh = h + ceil(6.4 * S * pitch);
        let spare: HTMLCanvasElement | undefined;
        while (
          views.length &&
          (views.length >= 3 ||
            views.reduce((a, v) => a + pixels(v), sw * sh) > 12000000)
        ) {
          const sheet = views.pop()!.sheet;
          if (sheet.width === sw && sheet.height === sh && !spare)
            spare = sheet;
          else sheet.width = 0;
        }
        scroll = spare ?? document.createElement("canvas");
        if (spare && typeof scroll.getContext("2d")!.reset === "function")
          scroll.getContext("2d")!.reset();
        else {
          scroll.width = sw;
          scroll.height = sh;
        }
        active.land.prepare(seed(s.worldSeed, "brush"), place);
        rebuild(s, S, low);
        views.unshift({ key, x: x0, z: z0, sheet: scroll });
      }
    }
    const x = (scroll.width - w) / 2 + (mx - x0) * S,
      z = (scroll.height - h) / 2 + (mz - z0) * S * pitch;
    // Keep all scenery in world space. A second screen-space landscape
    // makes bridges and rooflines float over the playable terrain.
    g.drawImage(scroll, x, z, w, h, 0, 0, w, h);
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
      p.locationId,
      p.xMm,
      p.zMm,
      angle,
      m?.targetX,
      m?.targetZ,
      s.worldDeltas.some((d) => d.id === "chest.qingxi"),
      s.book?.gates?.pins,
      s.book?.gates?.found.length,
      floor(s.activeTick / 6),
    ].join();
    if (key === prev) return;
    prev = key;
    const home = loc[p.locationId],
      scale = 0.103 / areas[p.locationId].radius;
    const x = (v: number) => 120 + (v - home.anchorX) * scale,
      z = (v: number) => 120 + (v - home.anchorZ) * scale;
    g.clearRect(0, 0, 240, 240);
    g.save();
    g.beginPath();
    g.arc(120, 120, 117, 0, 7);
    g.clip();
    g.fillStyle = "#96aa93";
    g.fillRect(0, 0, 240, 240);
    g.beginPath();
    for (const [a, b] of areas[p.locationId].coast)
      g.lineTo(120 + a * scale * 1000, 120 + b * scale * 1000);
    g.closePath();
    g.fillStyle = "#f4ecd6";
    g.fill();
    g.strokeStyle = "#486859";
    g.lineWidth = 2;
    g.stroke();
    for (const q of buildings) {
      g.fillStyle = "#806456";
      g.fillRect(x(q.xMm) - 4, z(q.zMm) - 3, 8, 6);
    }
    if (s.book?.gates?.pins)
      for (const r of siteAt(p.locationId)?.relics ?? [])
        if (!s.book.gates.found.includes(r.id))
          dot(x(r.xMm), z(r.zMm), 6, 6, "#bd3624");
    for (const gate of portals(p.locationId)) {
      const gx = x(gate.xMm),
        gz = z(gate.zMm);
      dot(gx, gz, 10, 10, "#0e665b");
      dot(gx, gz, 5, 5, "#f9dc85");
    }
    if (!s.worldDeltas.some((d) => d.id === "chest.qingxi")) {
      g.fillStyle = "#bd842d";
      g.fillRect(x(-2500) - 4, z(1500) - 4, 9, 9);
    }
    if (m) {
      line(x(p.xMm), z(p.zMm), x(m.targetX), z(m.targetZ), 2, "#903526");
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
    g.translate(x(p.xMm), z(p.zMm));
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
    dot(86, 18, 15, 15, "#332b22");
    g.font = "bold 22px serif";
    g.textAlign = "center";
    g.fillStyle = "#fff4d9";
    g.fillText("北", 86, 26);
  };
}
