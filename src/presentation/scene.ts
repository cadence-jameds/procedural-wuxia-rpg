import { sky } from "./seasons.ts";
import { gather, flourish, flourishes } from "./flourish.ts";
import { wardrobe } from "./costume.ts";
import { veil } from "./scrollwork.ts";
import { player } from "./music.ts";
import { siteAt } from "../content/gates.ts";
import { handset } from "./scroll.ts";
import { exits as portals } from "../world/portals.ts";
import { figures } from "../sim/errand.ts";
import { wander } from "../sim/roaming.ts";
import { street } from "./street.ts";
import { formId, pose, trail } from "./forms.ts";
import { field, compass, pitch, lift, seal } from "./field.ts";
import { residents } from "../content/north.ts";
import type { GameSave, FightEvent } from "../content/types.ts";
import { moves51 as move, npc, loc } from "../content/data.ts";
import { troupe } from "./figure.ts";
import { seed } from "../core/math.ts";
import { point, present } from "../world/world.ts";
import { results, title } from "./log.ts";
const { sin, cos, min, max, abs, floor } = Math;
import { elevation, unproject } from "../world/relief.ts";
export function scene(root: HTMLElement) {
  let region = "qingxi",
    ax = 0,
    az = 0;
  const height = (_world: string, x: number, z: number) =>
    elevation(region, (x - ax) / 1000, (z - az) / 1000) * 1000;
  const drawField = field(),
    compassView = compass(document.querySelector("#compass canvas"));
  const [ground, body, overlay] = root.querySelectorAll("canvas");
  const g = ground.getContext("2d", { alpha: false })!,
    o = overlay.getContext("2d")!,
    mesh = troupe(body);
  const air = sky(root);
  let W = 0,
    H = 0,
    S = 0,
    X = 0,
    Z = 0,
    zoom = 1,
    cache = "",
    last = 0;
  let cues: { time: number; event: FightEvent }[] = [];
  const score = player();
  let footfall = 0;
  let labels: { x: number; y: number; id: string; top: number }[] = [];
  const settings = {
    quiet: false,
    reduced: matchMedia("(prefers-reduced-motion)").matches,
    low: false,
    high: false,
    hat: true,
  };
  function receive(events: FightEvent[], time = performance.now()) {
    for (const event of events) {
      cues.push({ time, event });
      score.receive(event);
    }
  }
  function ellipse(
    c: CanvasRenderingContext2D,
    x: number,
    y: number,
    a: number,
    b: number,
    color: string,
    angle = 0,
  ) {
    c.fillStyle = color;
    c.beginPath();
    c.ellipse(x, y, a, b, angle, 0, 7);
    c.fill();
  }
  let centerY = 0,
    world = "",
    facing = 0.3;
  let followX = 0,
    followZ = 0,
    playerX = 0,
    playerZ = 0;
  const project = (x: number, z: number, h = height(world, x, z)) => [
    W / 2 + ((x - X) * S) / 1000,
    centerY + (((z - Z) * pitch - h * lift) * S) / 1000,
  ];
  function paint(s: GameSave) {
    drawField(g, s, X, Z, S, centerY, settings.low);
    if (s.activeCombat) {
      // Wash out distracting branches on the terrain layer only.
      g.save();
      g.translate(W * 0.5, H * (handset.matches ? 0.419 : 0.44) - S);
      g.scale(S * 4.4, S * 2.3);
      const halo = g.createRadialGradient(0, 0, 0.19, 0, 0, 1);
      halo.addColorStop(0, "#f3efdfa6");
      halo.addColorStop(1, "#f3efdf00");
      g.fillStyle = halo;
      g.fillRect(-1, -1, 2, 2);
      g.restore();
    }
    if (!s.activeCombat) {
      const dpi = W / root.clientWidth;
      for (const [i, r] of (
        siteAt(s.player.locationId)?.relics ?? []
      ).entries()) {
        const [x, y] = project(r.xMm, r.zMm);
        g.save();
        g.translate(x, y);
        g.fillStyle = "#1d2d2344";
        g.beginPath();
        g.ellipse(0, 0, 0.5 * S, 0.16 * S, 0, 0, 7);
        g.fill();
        g.fillStyle = s.book?.gates?.found.includes(r.id)
          ? "#406557"
          : "#a33a25";
        g.fillRect(-13 * dpi, -27 * dpi, 26 * dpi, 26 * dpi);
        g.strokeStyle = "#f3d9a6";
        g.strokeRect(-11 * dpi, -25 * dpi, 22 * dpi, 22 * dpi);
        g.fillStyle = "#fff3d2";
        g.font = "bold " + 15 * dpi + "px serif";
        g.textAlign = "center";
        g.fillText("甲乙丙"[i], 0, -8 * dpi);
        g.restore();
      }
      for (const gate of portals(s.player.locationId)) {
        const [x, y] = project(
          gate.xMm,
          gate.zMm,
          height(world, gate.xMm, gate.zMm),
        );
        if (x < -S || x > W + S || y < 0 || y > H + S) continue;
        const m = s.movement[s.player.id],
          chosen = m?.targetX === gate.xMm && m.targetZ === gate.zMm;
        seal(g, x, y, S * 0.62, chosen);
        g.save();
        g.font = "bold " + round(14 * dpi) + "px serif";
        g.textAlign = "center";
        g.textBaseline = "middle";
        const entry = siteAt(gate.id);
        if (entry && entry.from === s.player.locationId) {
          g.fillStyle = "#763f27";
          g.fillRect(-0.95 * S + x, y - 1.8 * S, 3 * dpi, S * 1.8);
          g.fillStyle = ["#17615d", "#91512f", "#544775"][
            Math.floor(entry.i / 3)
          ];
          g.fillRect(-0.95 * S + x, y - 1.8 * S, 0.9 * S, 0.5 * S);
        }
        const name =
          (entry && entry.from === s.player.locationId
            ? entry.clan.name + " · "
            : "") + loc[gate.id].name;
        const w = g.measureText(name).width / 2 + 12 * dpi;
        const cx = max(w + 4 * dpi, min(W - w - 4 * dpi, x)),
          cy = y - S * 0.63 - 12 * dpi;
        g.translate(cx, cy);
        g.beginPath();
        g.moveTo(-w, -12 * dpi);
        g.lineTo(w, -12 * dpi);
        g.lineTo(w - 3 * dpi, 0);
        g.lineTo(w, 12 * dpi);
        g.lineTo(4 * dpi, 12 * dpi);
        g.lineTo(0, 17 * dpi);
        g.lineTo(-4 * dpi, 12 * dpi);
        g.lineTo(-w, 12 * dpi);
        g.lineTo(-w + 3 * dpi, 0);
        g.closePath();
        g.fillStyle = chosen ? "#973623" : "#143f3adb";
        g.fill();
        g.strokeStyle = "#f6d998";
        g.lineWidth = dpi;
        g.stroke();
        g.fillStyle = "#fff4d4";
        g.fillText(name, 0, 0);
        g.restore();
      }
    }
    const m = s.movement[s.player.id];
    if (m && !s.activeCombat) {
      const [x, y] = project(
        m.targetX,
        m.targetZ,
        height(world, m.targetX, m.targetZ),
      );
      g.save();
      g.strokeStyle = "#8b331fc7";
      g.lineWidth = max(1.25, S * 0.035);
      g.setLineDash([0.09 * S, 0.22 * S]);
      g.lineCap = "round";
      g.beginPath();
      g.moveTo(
        ...(project(playerX, playerZ, height(world, playerX, playerZ)) as [
          number,
          number,
        ]),
      );
      for (let i = m.nextWaypoint; i < m.path.length; i++) {
        const q = m.path[i];
        const [u, v] = project(q.xMm, q.zMm, height(world, q.xMm, q.zMm));
        g.lineTo(u, v);
        if (u < 0 || v < 0 || u > W || v > H) break;
      }
      g.stroke();
      g.setLineDash([]);
      g.beginPath();
      g.ellipse(x, y, S * 0.33, S * 0.33 * pitch, 0, 0, 7);
      g.stroke();
      ellipse(g, x, y, 0.08 * S, 0.06 * S, "#963521");
      g.restore();
    }
  }

  const widths = new Map<string, number>();
  function render(s: GameSave, now: number) {
    if (now - last < (settings.low ? 32 : 15)) return;
    const previous = last;
    last = now;
    const pixelBudget = settings.low
      ? 600000
      : settings.high
        ? 2400000
        : 1280000;
    const dpi = min(
      settings.low ? 1 : settings.high ? 2 : 1.5,
      devicePixelRatio,
      Math.sqrt(pixelBudget / (root.clientWidth * root.clientHeight)),
    );
    W = round(root.clientWidth * dpi);
    H = round(root.clientHeight * dpi);
    if (!W || !H) return;
    if (ground.width !== W || ground.height !== H) {
      ground.width = W;
      ground.height = H;
    }
    const p = s.player,
      enemy = s.activeCombat && s.actors[s.activeCombat.actorIds[1]];
    const dt = min(100, max(0, now - previous));
    const snap =
      !cache ||
      settings.reduced ||
      s.worldSeed !== world ||
      Math.hypot(p.xMm - playerX, p.zMm - playerZ) > 3200;
    world = s.worldSeed;
    const ease = (a: number, b: number, rate: number) =>
      snap || abs(a - b) < 4 ? b : a + (b - a) * (1 - Math.exp(-dt * rate));
    const dx = p.xMm - playerX,
      dz = p.zMm - playerZ;
    if (snap) facing = 0.32;
    else if (abs(dx) + abs(dz) > 20) facing = Math.atan2(dz, dx);
    playerX = ease(playerX, p.xMm, 0.035);
    playerZ = ease(playerZ, p.zMm, 0.035);
    footfall = snap ? 0 : footfall + Math.hypot(dx, dz) * 0.0046;
    const walking = s.movement[p.id];
    const waypoint = walking?.path[walking.nextWaypoint];
    if (waypoint && (waypoint.xMm !== p.xMm || waypoint.zMm !== p.zMm))
      facing = Math.atan2(waypoint.zMm - p.zMm, waypoint.xMm - p.xMm);
    // Hold both combatants in frame, then return to the ordinary field of view.
    const midpoint = (v: number) => Math.sign(v) * min(2200, abs(v) / 2);
    const targetX = enemy ? playerX + midpoint(enemy.xMm - playerX) : playerX;
    const targetZ = enemy ? playerZ + midpoint(enemy.zMm - playerZ) : playerZ;
    followX = ease(followX, targetX, 0.012);
    followZ = ease(followZ, targetZ, 0.012);
    X = round(followX);
    Z = round(followZ);
    S = min(W / 11.8, H / 16) * (enemy ? min(2.15, 1.88 * zoom) : zoom);
    if (enemy && handset.matches) S = min(S, H * 0.066);
    // Put the brush trails behind the figures during an exchange.
    const depth = enemy ? "1" : "";
    if (body.style.zIndex !== depth) body.style.zIndex = depth;
    // Keep the southern seal clear of the journal on wider displays.
    const journal = (H / dpi <= 540 ? 115 : W / dpi <= 760 ? 150 : 190) * dpi;
    centerY = enemy
      ? H * (handset.matches ? (H / dpi <= 540 ? 0.41 : 0.419) : 0.44)
      : max(H * 0.41, min(H * 0.53, H - journal - 5.1 * S));
    region = p.locationId.slice(4);
    ax = loc[p.locationId].anchorX;
    az = loc[p.locationId].anchorZ;
    centerY += (height(world, X, Z) * lift * S) / 1000;
    const [originX, originY] = project(ax, az);
    air(
      s,
      region,
      now,
      W,
      H,
      S,
      originX,
      originY,
      settings.low ? 0 : settings.high ? 2 : 1,
      settings.reduced,
      (p.xMm - ax) / 1000,
      (p.zMm - az) / 1000,
    );
    compassView(s, facing);

    const key = [
      W,
      H,
      X,
      Z,
      S,
      centerY,
      settings.low,
      !!enemy,
      walking?.targetX,
      walking?.targetZ,
      walking?.nextWaypoint,
      s.worldSeed,
      p.locationId,
      s.book?.gates?.found.length,
      s.worldDeltas.length,
    ].join(":");
    if (key !== cache) {
      paint(s);
      cache = key;
    }
    // Advance only cues already seen. Preserve a first visible impact at ×4.
    const tempo = s.book?.river?.road?.speed ?? 1;
    if (tempo > 1 && previous)
      for (const cue of cues)
        if (cue.time <= previous) cue.time -= dt * (tempo - 1);
    cues = cues.filter((c) => now - c.time < 1000);

    labels = [];
    const plaques: number[][] = [];
    function label(text: string, x: number, y: number, color: string) {
      o.font = "bold " + round(15 * dpi) + "px serif";
      o.textAlign = "center";
      o.textBaseline = "middle";
      const id = o.font + "|" + text;
      let measured = widths.get(id);
      if (measured === undefined) {
        measured = o.measureText(text).width;
        if (widths.size >= 192) widths.clear();
        widths.set(id, measured);
      }
      const w = measured + 16 * dpi;
      x = max(w / 2 + 6 * dpi, min(W - w / 2 - 6 * dpi, x));
      if (!s.activeCombat) {
        while (
          plaques.some(
            ([cx, cy, width]) =>
              abs(x - cx) < (w + width) / 2 + 8 * dpi && abs(y - cy) < 27 * dpi,
          )
        )
          y -= 28 * dpi;
        plaques.push([x, y, w]);
      }
      o.fillStyle = color;
      o.beginPath();
      const l = x - w / 2 - 3 * dpi,
        r = x + w / 2 + 3 * dpi;
      o.moveTo(l, y - 11 * dpi);
      o.lineTo(r + 3 * dpi, y - 13 * dpi);
      o.lineTo(r, y - 6 * dpi);
      o.lineTo(r + 3 * dpi, y);
      o.lineTo(r - 2 * dpi, y + 11 * dpi);
      o.lineTo(l - 3 * dpi, y + 13 * dpi);
      o.lineTo(l + 2 * dpi, y + 5 * dpi);
      o.lineTo(l - 2 * dpi, y - 2 * dpi);
      o.fill();
      o.fillStyle = "#fff8df";
      o.fillText(text, x, y);
      return y / dpi;
    }
    const list = [
      p,
      ...Object.values(s.actors).filter(
        (a) =>
          (present(s, a.id) &&
            (!s.activeCombat || s.activeCombat.actorIds.includes(a.id))) ||
          cues.some(
            (c) =>
              c.event.type === "CombatEnded" &&
              !a.alive &&
              cues.some(
                (h) =>
                  h.event.type === "HitResolved" && h.event.targetId === a.id,
              ) &&
              c.event.outcome === "victory",
          ),
      ),
    ];
    // Restrict frequently composited transparent layers to nearby actors.
    // Quantization avoids reallocating the backing buffers at every step.
    const visible = list.filter(
      (a) =>
        abs(a.xMm - X) <= (W / S) * 500 + 2000 &&
        abs(a.zMm - Z) <= (H / S) * 1000 + 2000,
    );
    // Stage close exchanges in profile. Keep their actual world positions for
    // approach, collision and range checks; this spacing is presentation only.
    const separation = enemy
      ? Math.hypot(enemy.xMm - p.xMm, enemy.zMm - p.zMm) / 1000
      : 0;
    const profile = !!enemy && separation <= 4;
    const offset = max(1.2, separation * 0.5) * S;
    const position = (a: typeof p) =>
      profile
        ? [W / 2 + (a === p ? -offset : offset), project(X, Z)[1]]
        : a === p
          ? project(
              playerX,
              playerZ,
              height(world, round(playerX), round(playerZ)),
            )
          : project(a.xMm, a.zMm, height(world, a.xMm, a.zMm));
    const extras = [...street(s), ...wander(s), ...figures(s)]
      .map((a) => ({ ...a, pt: project(a.xMm, a.zMm) }))
      .filter(
        (a) =>
          a.pt[0] > -S && a.pt[0] < W + S && a.pt[1] > 0 && a.pt[1] < H + S,
      );
    const coords = visible.map(position);
    // Keep the escort beside the group without moving its saved trail or the route target.
    for (const a of extras) {
      const [x, y] = a.pt;
      if (a.id === "duty.escort") {
        for (const delta of [0, 1.2, -1.2, 2.4, -2.4]) {
          const u = x + delta * S;
          if (
            u < S / 2 ||
            u > W - S / 2 ||
            coords.some(([cx, cy]) => abs(cx - u) < S && abs(cy - y) < 1.35 * S)
          )
            continue;
          a.pt[0] = u;
          break;
        }
      }
      coords.push(a.pt);
    }
    if (!s.activeCombat)
      for (const gate of portals(p.locationId)) {
        const [x, y] = project(
          gate.xMm,
          gate.zMm,
          height(world, gate.xMm, gate.zMm),
        );
        if (x < 0 || x > W || y < 0 || y > H) continue;
        labels.push({
          id: "gate." + gate.id,
          x: x / dpi,
          y: (y + 0.39 * S) / dpi,
          top: (y - 0.63 * S) / dpi - 12,
        });
      }
    if (!s.activeCombat)
      for (const r of siteAt(p.locationId)?.relics ?? []) {
        const [x, y] = project(r.xMm, r.zMm);
        labels.push({ id: r.id, x: x / dpi, y: y / dpi, top: y / dpi - 28 });
      }
    const chest = project(-2500, 1500);
    if (
      !s.activeCombat &&
      !s.worldDeltas.some((d) => d.id === "chest.qingxi") &&
      chest[0] > 0 &&
      chest[0] < W &&
      chest[1] > 0 &&
      chest[1] < H
    ) {
      labels.push({
        id: "chest.qingxi",
        x: chest[0] / dpi,
        y: chest[1] / dpi,
        top: (chest[1] - 0.6 * S) / dpi,
      });
    }
    const xs = coords.map((v) => v[0]),
      ys = coords.map((v) => v[1]);
    const margin = max(S * (cues.length ? 3.8 : 2.3), dpi * 180),
      tile = 128;
    const left = max(0, floor((min(...xs) - margin) / tile) * tile);
    const top = max(0, floor((min(...ys) - S * 3 - 82 * dpi) / tile) * tile);
    const width = min(W, Math.ceil((max(...xs) + margin) / tile) * tile) - left;
    const heightPx =
      min(H, Math.ceil((max(...ys) + max(S * 2.6, 108 * dpi)) / tile) * tile) -
      top;
    // Keep the full lettering and particle apron on the overlay alone.
    // Fighters use the original swing envelope. Walking figures need less empty space.
    const bodyLeft = enemy
      ? left
      : max(0, floor((min(...xs) - 2 * S) / tile) * tile);
    const bodyTop = enemy
      ? top
      : max(0, floor((min(...ys) - 3 * S) / tile) * tile);
    const aw = enemy
      ? width
      : min(W, Math.ceil((max(...xs) + 2 * S) / tile) * tile) - bodyLeft;
    const ah = enemy
      ? heightPx
      : min(H, Math.ceil((max(...ys) + 1.25 * S) / tile) * tile) - bodyTop;
    place(body, bodyLeft, bodyTop, aw, ah);
    place(overlay, left, top, width, heightPx);
    function place(
      canvas: HTMLCanvasElement,
      left: number,
      top: number,
      width: number,
      heightPx: number,
    ) {
      if (canvas.width !== width) canvas.width = width;
      if (canvas.height !== heightPx) canvas.height = heightPx;
      const rect = [left, top, width, heightPx, W, H].join();
      if (canvas.dataset.rect !== rect) {
        canvas.dataset.rect = rect;
        Object.assign(canvas.style, {
          left: (left * 100) / W + "%",
          top: (top * 100) / H + "%",
          width: (width * 100) / W + "%",
          height: (heightPx * 100) / H + "%",
        });
      }
    }
    o.setTransform(1, 0, 0, 1, -left, -top);
    o.clearRect(left, top, width, heightPx);
    for (const a of extras) {
      const [x, y] = a.pt;
      ellipse(o, x - 0.15 * S, y, S * 0.5, S * 0.14, "#242b2648", -0.14);
      const activity = "activity" in a ? a.activity : "";
      const gesture = ["歇腳", "修煉", "採集"].includes(activity)
        ? "sit"
        : activity === "切磋"
          ? "attack"
          : activity === "交談"
            ? "cast"
            : "walk";
      if (a.id === "duty.mark") {
        o.save();
        o.fillStyle = "#933b21";
        o.translate(x, y - S * 0.55);
        o.rotate(0.7854);
        o.fillRect(-0.25 * S, -0.25 * S, 0.5 * S, 0.5 * S);
        o.strokeStyle = "#f8eac4";
        o.strokeRect(-0.18 * S, -0.18 * S, 0.36 * S, 0.36 * S);
        o.restore();
      } else
        mesh.draw(
          x - bodyLeft,
          y - bodyTop,
          S * 0.92,
          a.angle,
          a.robe,
          a.id !== "guide.herbalist",
          false,
          settings.reduced ? 0 : a.phase,
          gesture,
          settings.reduced ? 0 : (1 + Math.sin(s.activeTick * 0.26)) / 2,
          undefined,
          a.id === "guide.porter",
          false,
          wardrobe(s, a.id),
          undefined,
          !s.activeCombat && Math.hypot(a.xMm - p.xMm, a.zMm - p.zMm) > 5000,
        );
      let badge = y / dpi;
      if ("activity" in a)
        badge = label(
          a.name + " · " + a.activity,
          x,
          y - 1.63 * S - 14 * dpi,
          "#763e2ce6",
        );
      else if (a.waiting)
        badge = label(
          a.name + "・問路",
          x,
          y - 1.63 * S - 14 * dpi,
          "#34584ee6",
        );
      labels.push({
        id: a.id,
        x: x / dpi,
        y: y / dpi,
        top: min(badge, (y - 1.55 * S) / dpi - (a.waiting ? 20 : 0)),
      });
    }
    const sockets = new Map<string, number[]>();
    const captions: (() => void)[] = [];
    for (const a of visible.sort((a, b) => a.zMm - b.zMm)) {
      let [x, y] = position(a);
      const self = a === p,
        enemy = !!npc[a.id]?.hostile,
        walking = s.movement[a.id];
      const other = self ? s.actors[s.activeCombat?.actorIds[1] ?? ""] : p;
      const goal = walking?.path[walking.nextWaypoint] ?? other;
      const angle = profile
        ? self
          ? 0
          : Math.PI
        : goal
          ? Math.atan2(goal.zMm - a.zMm, goal.xMm - a.xMm)
          : facing;
      const dir = cos(angle) < 0 ? -1 : 1;
      const cast = cues.findLast(
        (c) => c.event.type === "CastStarted" && c.event.actorId === a.id,
      );
      const blow = cues.findLast(
        (c) =>
          c.event.type === "HitResolved" &&
          c.event.result !== "cancel" &&
          c.event.actorId === a.id &&
          now - c.time < 375,
      );
      const hurt = cues.findLast(
        (c) =>
          c.event.type === "HitResolved" &&
          !["cancel", "miss"].includes(c.event.result) &&
          c.event.targetId === a.id &&
          now - c.time < 300,
      );
      const hurtAge = hurt ? max(0, now - hurt.time) : Infinity;
      const castAge = cast ? max(0, now - cast.time) : Infinity;
      const windup =
        cast?.event.type === "CastStarted"
          ? move[cast.event.moveId].windupTicks * 50
          : 1;
      const running =
        s.activeCombat?.stateByActor[a.id] === "retreat" ||
        (walking && s.activeCombat);
      let action = "idle",
        pulse = 0.5 + 0.5 * sin(now * 0.003);
      const drug = s.book?.river?.road;
      const ended = cues.findLast((c) => c.event.type === "CombatEnded");
      if (
        ended?.event.type === "CombatEnded" &&
        ended.event.winnerId &&
        ended.event.winnerId !== a.id &&
        cues.some(
          (c) => c.event.type === "HitResolved" && c.event.targetId === a.id,
        )
      ) {
        action = "fall";
        pulse = Math.max(
          0,
          Math.min(
            1,
            (now - ended.time) / 238,
            (1000 - now + ended.time) / 340,
          ),
        );
      } else if (
        self &&
        drug &&
        s.activeCombat &&
        drug.last >= 0 &&
        drug.ticks - drug.last < 6 &&
        !blow
      ) {
        action = "drink";
      } else if (!a.alive) {
        action = "fall";
        pulse = min(1, hurtAge / 250);
      } else if (blow && now - blow.time < 110) {
        action = "attack";
        pulse = 1 - max(0, now - blow.time) / 200;
      } else if (hurt?.event.type === "HitResolved") {
        action = ["block", "dodge", "parry"].includes(hurt.event.result)
          ? hurt.event.result
          : "hit";
        pulse = sin((Math.PI * hurtAge) / 300);
      } else if (castAge < windup) {
        action = castAge < 85 && a.equipped.weapon ? "draw" : "cast";
        pulse = min(1, castAge / (action === "draw" ? 85 : windup));
      } else if (self && s.offlineActivity) action = "sit";
      else if (running) {
        action = "run";
        pulse = 1;
      } else if (walking) action = "walk";
      const form =
        settings.reduced || !a.alive
          ? undefined
          : cast?.event.type === "CastStarted" &&
              castAge < windup &&
              (!blow || cast.time > blow.time)
            ? pose(formId(cast.event), castAge / windup)
            : blow?.event.type === "HitResolved" &&
                (!hurt || hurt.time <= blow.time || now - blow.time < 105)
              ? pose(
                  formId(blow.event),
                  1,
                  Math.max(0, now - blow.time),
                  blow.event.hitIndex,
                )
              : undefined;
      if (
        form &&
        blow?.event.type === "HitResolved" &&
        "detail" in blow.event &&
        String(blow.event.detail).includes("借勢反擊")
      ) {
        const recoil = Math.max(0, 1 - (now - blow.time) / 225);
        form.back += 0.44 * recoil;
        form.spread += 0.35 * recoil;
        form.turn -= 0.62 * recoil;
        form.lean += 0.12 * recoil;
        form.knee += 0.16 * recoil;
      }
      const phase =
        (walking || running) && !settings.reduced
          ? sin(self ? footfall : now * (running ? 0.024 : 0.017))
          : 0;
      if (action === "dodge" && !settings.reduced) {
        o.save();
        o.translate(x, y);
        o.scale(dir * S, S);
        o.globalAlpha = 0.34 * Math.max(0, 1 - hurtAge / 270);
        o.fillStyle = "#314b48";
        const ghost = new Path2D(
          "M-.18 -1.6q.22 -.49 .41 -.02l-.13 .18 .21 .67 -.17 .04 .21 .55 -.89 .04 .32 -.72 -.15 -.53 .22 -.1Z",
        );
        o.fill(ghost);
        o.translate(-0.24 * pulse, -0.07 * pulse);
        o.globalAlpha *= 0.54;
        o.fill(ghost);
        o.restore();
        x -= dir * S * 0.49 * pulse;
        y -= S * 0.14 * pulse;
      }
      if (action === "sit" && !settings.reduced) {
        o.strokeStyle = "#fffae2";
        o.lineWidth = S * 0.021;
        o.beginPath();
        o.ellipse(
          x,
          y - S * 0.25,
          S * (0.63 + 0.16 * pulse),
          S * 0.18,
          0,
          0,
          7,
        );
        o.stroke();
      }
      ellipse(
        o,
        x - S * 0.18,
        y + 0.045 * S,
        S * 0.59,
        S * 0.18,
        "#242b2648",
        -0.14,
      );
      if (self || s.activeCombat) {
        o.beginPath();
        o.ellipse(x, y, S * 0.59, S * 0.32, 0, 0, Math.PI * 2);
        o.lineWidth = max(1.3, S * 0.033);
        o.strokeStyle = self ? "#fff4cc" : "#a32f1b";
        o.stroke();
      }
      if (form) {
        x += S * cos(angle) * form.step;
        y += S * (sin(angle) * pitch * form.step - form.jump);
      }
      if (
        form &&
        !settings.reduced &&
        blow?.event.type === "HitResolved" &&
        blow.event.moveId.includes("j11") &&
        now - blow.time < 218
      ) {
        for (const d of [0.48, 0.88]) {
          o.save();
          o.translate(x - dir * S * d, y);
          o.scale(dir * S, S);
          o.globalAlpha = 0.19 * (1 - (now - blow.time) / 220);
          o.fillStyle = "#284846";
          o.fill(
            new Path2D(
              "M0 -1.5q-.21 -.28 -.38 .02l.07 .21 -.4 .44 .22 -.03 -.28 .66 .75 -.12 .37 .15 -.26 -.89 .57 -.29 -.71 .04Z",
            ),
          );
          o.restore();
        }
      }
      const socket = mesh.draw(
        x - bodyLeft,
        y - bodyTop,
        S,
        angle,
        self
          ? 0x203b42
          : enemy
            ? 0x7e3022
            : a.id === "npc.master"
              ? 0x475579
              : residents.includes(a.id) || a.id.startsWith("p5.")
                ? [0x576c75, 0x26615b, 0x996245, 0x533958][
                    seed(s.worldSeed, a.id) % 4
                  ]
                : 0x8b613d,
        self && settings.hat,
        !!a.equipped.weapon,
        phase,
        settings.reduced ? "idle" : action,
        settings.reduced ? 0 : pulse,
        form,
        false,
        profile,
        wardrobe(s, a.id),
        profile
          ? undefined
          : (dx, dz) =>
              (height(world, a.xMm + dx * 1000, a.zMm + dz * 1000) -
                height(world, a.xMm, a.zMm)) /
              1000,
        !self &&
          !s.activeCombat &&
          !cues.length &&
          Math.hypot(a.xMm - p.xMm, a.zMm - p.zMm) > 5000,
      );
      sockets.set(a.id, [socket[0] + bodyLeft, socket[1] + bodyTop]);
      if (
        !settings.reduced &&
        cast?.event.type === "CastStarted" &&
        castAge < windup
      ) {
        o.save();
        o.translate(socket[0] + bodyLeft, socket[1] + bodyTop);
        o.scale(S, S);
        gather(o, cast.event.moveId, castAge / windup);
        o.restore();
      }
      const ly = s.activeCombat
        ? max(
            (handset.matches ? (H / dpi <= 540 ? 82 : 180) : 32) * dpi,
            project(X, Z)[1] - 2.34 * S - 16 * dpi,
          )
        : max(16 * dpi, y - 2 * S - 15 * dpi);
      if (
        (!self || cast || s.activeCombat) &&
        x >= 0 &&
        x <= W &&
        y >= 0 &&
        y <= H + S
      )
        captions.push(() => {
          const badge = label(
            cast && cast.event.type === "CastStarted"
              ? title(cast.event.moveId)
              : a.name,
            s.activeCombat
              ? W / 2 + (self ? -1 : 1) * max(85 * dpi, offset)
              : x,
            ly,
            enemy ? "#8a3529ed" : self ? "#283b43ef" : "#262420e6",
          );
          const target = labels.find((t) => t.id === a.id);
          if (target) target.top = badge;
        });
      if (!self)
        labels.push({ id: a.id, x: x / dpi, y: y / dpi, top: ly / dpi });
    }
    mesh.flush();
    if (!s.activeCombat)
      for (const a of visible) {
        const [x, y] = position(a);
        veil(
          o,
          ground,
          region,
          ax,
          az,
          (a.xMm - ax) / 1000,
          (a.zMm - az) / 1000,
          x,
          y,
          S,
        );
      }
    const counts: Record<string, number> = {};
    for (const { time, event: e } of cues.slice().reverse()) {
      if (e.type !== "HitResolved" || e.result === "cancel") continue;
      const a = e.actorId === p.id ? p : s.actors[e.actorId],
        target = e.targetId === p.id ? p : s.actors[e.targetId];
      const [x, y] = position(a),
        [tx, ty] = position(target),
        u = max(0, now - time) / 1000;
      const age = (u * 1000) / (flourishes[e.moveId]?.life ?? 340);
      if (!settings.reduced && age < 1) {
        const [ox, oy] = sockets.get(a.id) ?? [x, y - S];
        o.save();
        o.translate(ox, oy);
        o.scale(S, S);
        const contact =
          e.result === "block" || e.result === "parry"
            ? sockets.get(target.id)
            : undefined;
        const burst = "detail" in e && String(e.detail).includes("迸發");
        flourish(
          o,
          e.moveId,
          ((contact?.[0] ?? tx) - ox) / S,
          ((contact?.[1] ?? ty - S) - oy) / S -
            (e.result === "dodge" ? 0.58 : 0),
          age,
          e.result,
          burst,
          s.book?.river?.change?.flow[a.id]?.n ?? 0,
          settings.low,
          "detail" in e && String(e.detail).includes("借勢反擊"),
        );
        o.restore();
      }
      if (!settings.reduced && u < 0.34 && !flourishes[e.moveId]) {
        o.save();
        o.translate(x, y - S);
        o.scale(tx < x ? -S : S, S);
        trail(
          o,
          formId(e),
          abs(tx - x) / S,
          (ty - y) / S - (e.result === "dodge" ? 0.58 : 0),
          u / 0.34,
          e.hitIndex,
          !!e.appliedDamage,
          ["parry", "block"].includes(e.result),
        );
        o.restore();
      }
      if (u > 0.68) continue;
      const idx = counts[e.targetId] ?? 0;
      counts[e.targetId] = idx + 1;
      const side = target === p ? -1 : 1;
      const compact = H / dpi < 540;
      label(
        results[e.result] + (e.appliedDamage ? " −" + e.appliedDamage : ""),
        W / 2 + side * (compact ? 120 * dpi : max(61 * dpi, offset)),
        (compact ? H * 0.455 : project(X, Z)[1] + S * 0.5 + 10 * dpi) +
          idx * 26 * dpi +
          (settings.reduced ? 0 : u * 10 * dpi),
        e.appliedDamage ? "#a33a27" : "#245951",
      );
    }
    for (const caption of captions) caption();
  }
  function pick(x: number, y: number) {
    const a = labels
      .filter(
        (q) =>
          abs(q.x - x) <
            (q.id.startsWith("gate.")
              ? max(32, (S * root.clientWidth) / W)
              : max(
                  24,
                  q.id === "chest.qingxi"
                    ? (S * 0.52 * root.clientWidth) / W
                    : 36,
                )) &&
          y >= q.top - 18 &&
          y <= q.y + 18,
      )
      .sort((a, b) => abs(a.x - x) - abs(b.x - x))[0];
    const d = W / root.clientWidth;
    if (a) return a.id;
    const u = round(X + ((x * d - W / 2) * 1000) / S);
    const flat = Z + ((y * d - centerY) * 1000) / (pitch * S);
    const v = round(
      az +
        1000 * unproject(region, (u - ax) / 1000, ((flat - az) * pitch) / 1000),
    );
    return point(u, v);
  }
  return {
    render,
    pick,
    receive,
    score,
    chime: (id: string) => score.chime(id, settings.quiet),
    settings,
    sound: (unlock = false) => score.sound(settings.quiet, unlock),
    zoom: (v: number) => (zoom = v),
    reset: () => {
      cues = [];
      last = 0;
      cache = "";
    },
  };
}
const { round } = Math;
