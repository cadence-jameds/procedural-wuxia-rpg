import { riverbank } from "./bank.ts";
import { paths, residents } from "../content/north.ts";
import { landscape } from "./village.ts";
import type { GameSave, FightEvent } from "../content/types.ts";
import { move, npc, loc, R } from "../content/data.ts";
import { troupe } from "./figure.ts";
import { seed, next } from "../core/math.ts";
import {
  map,
  present,
  buildings,
  anchor,
  point,
  height,
} from "../world/world.ts";
import { results, title } from "./log.ts";
const { sin, cos, min, max, abs, floor } = Math;
export function scene(root: HTMLElement) {
  const land = landscape(),
    bank = riverbank();
  const [ground, body, overlay] = root.querySelectorAll("canvas");
  const g = ground.getContext("2d", { alpha: false })!,
    o = overlay.getContext("2d")!,
    mesh = troupe(body);
  let W = 0,
    H = 0,
    S = 0,
    X = 0,
    Z = 0,
    base = 0,
    zoom = 1,
    cache = "",
    last = 0;
  let cues: { time: number; event: FightEvent }[] = [];
  let audio: AudioContext | undefined;
  let labels: { x: number; y: number; id: string; top: number }[] = [];
  const settings = {
    quiet: true,
    reduced: matchMedia("(prefers-reduced-motion)").matches,
    low: false,
    hat: true,
  };
  function sound() {
    if (settings.quiet || !window.AudioContext) return;
    audio ??= new AudioContext();
    if (audio.state === "suspended") void audio.resume();
  }
  function note(
    freq: number,
    stop: number,
    length: number,
    level: number,
    delay = 0,
  ) {
    if (!audio || settings.quiet) return;
    const a = audio.createOscillator(),
      gain = audio.createGain(),
      t = audio.currentTime + delay;
    a.type = "triangle";
    a.frequency.setValueAtTime(freq, t);
    a.frequency.exponentialRampToValueAtTime(stop, t + length * 0.76);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(level, t + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
    a.connect(gain).connect(audio.destination);
    a.start(t);
    a.stop(t + length + 0.01);
  }
  function chime(id: string) {
    if (settings.quiet) return;
    sound();
    note(392, 390, 0.24, 0.043);
    if (["create", "continue", "realm"].includes(id)) {
      note(587, 589, 0.84, 0.056, 0.11);
      note(784, 780, 1.16, 0.032, 0.2);
    }
  }
  function receive(events: FightEvent[], time = performance.now()) {
    for (const event of events) {
      cues.push({ time, event });
      if (event.type === "CombatEnded") {
        note(330, 328, 0.52, 0.045);
        note(
          event.winnerId === "actor.player" ? 494 : 247,
          event.winnerId === "actor.player" ? 492 : 245,
          0.73,
          0.048,
          0.12,
        );
      }
      if (event.type !== "HitResolved" || event.result === "cancel") continue;
      if (event.result === "parry" || event.result === "block") {
        note(1266, 1184, 0.34, 0.043);
        note(2240, 2192, 0.44, 0.018, 0.015);
      } else if (event.appliedDamage) {
        note(238, 44, 0.22, 0.094);
        note(741, 85, 0.102, 0.034);
      } else note(352, 870, 0.085, 0.018);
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
  const project = (x: number, z: number, h = 0) => [
    W / 2 + ((x - X) * S) / 1000,
    H * 0.58 + (((z - Z) * 0.55 - (h - base) * 0.84) * S) / 1000,
  ];
  function paint(s: GameSave) {
    let n = seed(s.worldSeed, "brush");
    const rand = () => (n = next(n)) / 4294967296;
    land.backdrop(
      g,
      W,
      H,
      n,
      s.player.locationId,
      s.activeTick % R.world.dayTicks >= R.world.dayTicks * 0.75,
    );
    // Ground in world coordinates, with dry brush tracks along the reserved roads.
    g.save();
    g.beginPath();
    g.rect(0, H * 0.31, W, H);
    g.clip();
    g.translate(W / 2 - (X * S) / 1000, H * 0.58 - (Z * S * 0.55) / 1000);
    g.scale(S, S * 0.55);
    const groundColor =
      (
        {
          "loc.bamboo": "#adb392",
          "loc.cavern": "#8b958b",
          "loc.ridge": "#c5a680",
          "loc.valley": "#b3c198",
          "loc.summit": "#aec2b9",
        } as Record<string, string>
      )[s.player.locationId] ?? "#b3af93";
    const horizon = Z / 1000 - (H * 0.27) / (S * 0.55);
    const track = g.createLinearGradient(
      0,
      horizon,
      0,
      horizon + (H * 0.14) / (S * 0.55),
    );
    track.addColorStop(0, groundColor + "00");
    track.addColorStop(1, groundColor);
    g.strokeStyle = track;
    g.lineWidth = 4.8;
    g.lineJoin = "round";
    g.lineCap = "round";
    g.beginPath();
    g.moveTo(200, 0);
    g.lineTo(0, 0);
    g.lineTo(0, 200);
    for (const [x, z, tx, tz] of paths) {
      g.moveTo(x, z);
      g.lineTo(tx, tz);
    }
    g.stroke();
    bank(g, s.player.locationId, s.worldSeed, groundColor);
    n = seed(s.worldSeed, "flecks");
    for (let i = 0; i < 550; i++) {
      const x = floor(X / 10000) * 10 + (rand() - 0.38) * (W / S + 35),
        z = floor(Z / 10000) * 10 + (rand() - 0.35) * ((H / S) * 2 + 34);
      const rx = 0.08 + rand() * 0.38,
        ry = 0.01 + rand() * 0.04;
      if (
        abs(x - X / 1000) > (W / S) * 0.5 + 1 ||
        abs(z - Z / 1000) > H / S + 1
      )
        continue;
      ellipse(g, x, z, rx, ry, i % 2 ? "#57766235" : "#fff3cc70", -0.1);
    }
    g.restore();
    const bamboo = ["loc.bamboo", "loc.valley", "loc.cavern"].includes(
      s.player.locationId,
    );
    for (let i = -2; i <= 2; i++)
      for (let j = -2; j <= 2; j++)
        map(s).chunk(floor(X / 64000) + i, floor(Z / 64000) + j);
    const trees = map(s)
      .nearby(X, Z, max(24000, (W / S) * 500 + 5000))
      .filter(
        (p) =>
          abs(p.xMm - X) < (W / S) * 500 + 3000 &&
          abs(p.zMm - Z) < (H / S) * 1000 + 6000,
      );
    for (let i = -5; i <= 5; i++)
      for (const side of [-1, 1]) {
        const center = anchor(s.player.locationId);
        const offset = side * (6600 + rand() * 2300);
        trees.push({
          ...point(center.xMm + floor(offset), center.zMm + i * 2700),
          radius: 560,
          id: "edge." + i + "." + side,
        });
      }
    const center = anchor(s.player.locationId);
    for (let i = -7; i <= 7; i++) {
      trees.push({
        ...point(center.xMm + 1350 * i, center.zMm - 4300),
        radius: 300,
        id: "hedge." + i,
      });
    }
    for (const p of trees.sort((a, b) => a.zMm - b.zMm)) {
      if (
        p.id.startsWith("hedge") &&
        ["loc.cavern", "loc.ferry", "loc.summit"].includes(s.player.locationId)
      )
        continue;
      if ((abs(p.zMm) < 2500 && p.xMm > 0) || (abs(p.xMm) < 2500 && p.zMm > 0))
        continue;
      const [x, y] = project(p.xMm, p.zMm, height(s.worldSeed, p.xMm, p.zMm));
      if (y < H * 0.24 || y > H * 1.3 || x < -S * 3 || x > W + S * 3) continue;
      n = seed(s.worldSeed, p.id);
      const edge = p.id.startsWith("hedge");
      g.globalAlpha = edge ? 0.53 : y > H * 0.86 ? 0.8 : 1;
      land.tree(
        g,
        x,
        y,
        S * (edge ? 0.37 + (n % 11) / 100 : 0.51 + p.radius / 1460),
        n,
        bamboo,
      );
      g.globalAlpha = 1;
    }
    for (const p of buildings) {
      const [x, y] = project(p.xMm, p.zMm);
      if (y > 0 && y < H + 4 * S)
        land.hall(
          g,
          x,
          y,
          S * (p.xMm > 0 ? 0.88 : 0.76),
          s.player.locationId === "loc.school",
          p.xMm > 0,
        );
    }
    if (!s.worldDeltas.some((d) => d.id === "chest.qingxi")) {
      const [x, y] = project(-2500, 1500);
      g.save();
      g.translate(x, y);
      g.scale(S, S);
      ellipse(g, 0, 0, 0.61, 0.12, "#2e412944");
      g.fillStyle = "#693b25";
      g.fillRect(-0.44, -0.58, 0.88, 0.59);
      g.fillStyle = "#ab6335";
      g.fillRect(-0.41, -0.55, 0.82, 0.18);
      g.fillStyle = "#e4aa55";
      for (const x of [-0.33, 0.27]) g.fillRect(x, -0.58, 0.06, 0.58);
      g.fillRect(-0.06, -0.43, 0.12, 0.16);
      g.restore();
    }
    const veil = g.createLinearGradient(0, H * 0.22, 0, H * 0.39);
    veil.addColorStop(0, "#e2e8da00");
    veil.addColorStop(0.56, "#e3e6d543");
    veil.addColorStop(1, "#e2e8da00");
    g.fillStyle = veil;
    g.fillRect(0, H * 0.22, W, H * 0.18);
  }
  function render(s: GameSave, now: number) {
    if (now - last < (settings.low ? 32 : 15)) return;
    last = now;
    const pixelBudget = settings.low ? 600000 : 1280000;
    const dpi = min(
      settings.low ? 1 : 1.5,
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
    const p = s.player;
    S = min(W / 9.2, H / 12.5) * zoom * (s.activeCombat ? 1.23 : 1);
    X = p.xMm;
    Z = p.zMm;
    base = height(s.worldSeed, X, Z);
    const key = [
      W,
      H,
      X,
      Z,
      S,
      s.worldSeed,
      p.locationId,
      s.activeTick % R.world.dayTicks >= R.world.dayTicks * 0.75,
      s.worldDeltas.length,
    ].join(":");
    if (key !== cache) {
      paint(s);
      cache = key;
    }
    cues = cues.filter((c) => now - c.time < 1000);

    labels = [];
    function label(text: string, x: number, y: number, color: string) {
      o.font = "bold " + round(15 * dpi) + "px serif";
      o.textAlign = "center";
      o.textBaseline = "middle";
      const w = o.measureText(text).width + 16 * dpi;
      x = max(w / 2, min(W - w / 2, x));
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
    const coords = visible.map((a) =>
      project(a.xMm, a.zMm, height(s.worldSeed, a.xMm, a.zMm)),
    );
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
    for (const canvas of [body, overlay]) {
      if (canvas.width !== width || canvas.height !== heightPx) {
        canvas.width = width;
        canvas.height = heightPx;
      }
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
    for (const a of visible.sort((a, b) => a.zMm - b.zMm)) {
      let [x, y] = project(a.xMm, a.zMm, height(s.worldSeed, a.xMm, a.zMm));
      const self = a === p,
        enemy = !!npc[a.id]?.hostile,
        walking = s.movement[a.id];
      const other = self ? s.actors[s.activeCombat?.actorIds[1] ?? ""] : p;
      const dir = other && other.xMm < a.xMm ? -1 : 1;
      const cast = cues.findLast(
        (c) => c.event.type === "CastStarted" && c.event.actorId === a.id,
      );
      const blow = cues.findLast(
        (c) =>
          c.event.type === "HitResolved" &&
          c.event.result !== "cancel" &&
          c.event.actorId === a.id &&
          now - c.time < 240,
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
      if (!a.alive) {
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
      const phase =
        (walking || running) && !settings.reduced
          ? sin(now * (running ? 0.024 : 0.017))
          : 0;
      if (action === "dodge" && !settings.reduced) x -= dir * S * 0.38 * pulse;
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
      ellipse(o, x, y, S * 0.55, S * 0.13, "#1a343238");
      mesh.draw(
        x - left,
        y - top,
        S,
        dir,
        self
          ? 0x203b42
          : enemy
            ? 0x7e3022
            : a.id === "npc.master"
              ? 0x475579
              : residents.includes(a.id)
                ? [0x576c75, 0x26615b, 0x996245, 0x533958][
                    seed(s.worldSeed, a.id) % 4
                  ]
                : 0x8b613d,
        self ? settings.hat : enemy,
        !!a.equipped.weapon,
        phase,
        settings.reduced ? "idle" : action,
        settings.reduced ? 0 : pulse,
      );
      const ly = s.activeCombat
        ? max(32 * dpi, H * 0.58 - 2 * S - 42 * dpi) + (self ? 27 * dpi : 0)
        : max(16 * dpi, y - 2 * S - 15 * dpi);
      if (!self || cast || s.activeCombat)
        label(
          cast && cast.event.type === "CastStarted"
            ? title(cast.event.moveId)
            : a.name,
          x,
          ly,
          enemy ? "#8a3529ed" : self ? "#135859ef" : "#203835e6",
        );
      if (!self)
        labels.push({ id: a.id, x: x / dpi, y: y / dpi, top: ly / dpi });
    }
    mesh.flush();
    const counts: Record<string, number> = {};
    for (const { time, event: e } of cues.slice().reverse()) {
      if (e.type !== "HitResolved" || e.result === "cancel") continue;
      const a = e.actorId === p.id ? p : s.actors[e.actorId],
        target = e.targetId === p.id ? p : s.actors[e.targetId];
      const [x, y] = project(a.xMm, a.zMm),
        [tx, ty] = project(target.xMm, target.zMm),
        u = max(0, now - time) / 1000;
      if (!settings.reduced && u < 0.34) {
        o.save();
        o.translate(x, y - S);
        o.scale(tx < x ? -1 : 1, 1);
        o.globalAlpha = 1 - u * 2.8;
        o.strokeStyle = e.result === "parry" ? "#ffd466" : "#e2ffff";
        o.lineWidth = S * 0.065;
        o.shadowColor = "#327b78";
        o.shadowBlur = S * 0.16;
        const d = abs(tx - x),
          h = ty - y - (e.result === "dodge" ? S : 0);
        o.beginPath();
        if (e.moveId.endsWith(".return")) {
          const hue = e.moveId.includes("tide")
            ? "#aadfdb"
            : e.moveId.includes("plum")
              ? "#ffdbd8"
              : "#f7e8a2";
          for (let j = 0; j < 4; j++) {
            o.strokeStyle = j % 2 ? hue : "#143331a0";
            o.lineWidth = S * (0.115 - j * 0.025);
            o.beginPath();
            o.moveTo(-S * 0.52, S * (1 - j * 0.15));
            o.bezierCurveTo(
              S * 0.47,
              S * 0.38,
              d + S,
              -S * (1.6 - j * 0.36),
              d + S * 1.17,
              S * (j * 0.2 - 0.18),
            );
            o.stroke();
          }
          o.beginPath();
        } else if (e.moveId === "move.wind" || e.moveId === "move.reed") {
          o.moveTo(0, S);
          o.bezierCurveTo(d * 0.6, S, d, -S, d + S, -S);
        } else if (e.moveId === "move.willow") {
          o.moveTo(0, e.hitIndex * S * 0.4);
          o.lineTo(d + S, h);
        } else if (e.moveId === "move.cloud")
          o.ellipse(d / 2, h / 2, d / 2 + S, 0.6 * S, -0.25, 0, 6.28);
        else if (e.moveId === "move.stone") {
          o.lineWidth = S * 0.14;
          o.arc(d, h, (0.4 + u * 3) * S, 0, 7);
        } else o.arc(0, 0, max(S, d) * (0.6 + u * 2), -0.7, 0.7);
        o.stroke();
        if (e.appliedDamage) {
          for (let j = 0; j < 19; j++) {
            const angle = j * 2.31,
              ratio = 0.32 + 0.22 * Math.sin(j * 11.1) + u * 2;
            ellipse(
              o,
              d + S * ratio * cos(angle),
              h + S * ratio * sin(angle),
              S * ((j % 3) + 0.9) * 0.027,
              S * 0.02,
              j % 4 === 0 ? "#a32113" : "#192f31d8",
              angle,
            );
          }
          o.shadowBlur = 0;
          for (let j = 0; j < 22; j++) {
            const angle = j * 2.4,
              l = S * (0.34 + u * 2.3) * (1 + sin(j * 17) * 0.54),
              dx = cos(angle) * l,
              dy = sin(angle) * l;
            o.strokeStyle = j % 4 ? "#fcf4d7" : "#932415";
            o.lineWidth = S * (0.016 + 0.011 * cos(j));
            o.beginPath();
            o.moveTo(d + dx * 0.36, h + dy * 0.36);
            o.lineTo(d + dx, h + dy);
            o.stroke();
          }
        }
        if (e.result === "parry" || e.result === "block") {
          o.lineWidth = 0.04 * S;
          for (let k = 0; k < 9; k++) {
            const a = (k * Math.PI * 2) / 9,
              l = S * (0.12 + u * 1.7);
            o.beginPath();
            o.moveTo(d * 0.6 + cos(a) * l, h * 0.6 + sin(a) * l);
            o.lineTo(d * 0.6 + cos(a) * l * 1.6, h * 0.6 + sin(a) * l * 1.6);
            o.stroke();
          }
        }
        o.restore();
      }
      if (u > 0.68) continue;
      const idx = counts[e.targetId] ?? 0;
      counts[e.targetId] = idx + 1;
      const side = target === p ? -1 : 1;
      const compact = H / dpi < 540;
      label(
        results[e.result] + (e.appliedDamage ? " −" + e.appliedDamage : ""),
        compact ? W / 2 + side * 118 * dpi : W / 2 + side * 61 * dpi,
        (compact ? H * 0.54 : H * 0.58 + 22 * dpi) +
          idx * 26 * dpi +
          (settings.reduced ? 0 : u * 10 * dpi),
        e.appliedDamage ? "#a33a27" : "#245951",
      );
    }
  }
  function pick(x: number, y: number) {
    const a = labels.find(
      (q) => abs(q.x - x) < 44 && y >= q.top - 18 && y <= q.y + 18,
    );
    const d = W / root.clientWidth;
    return (
      a?.id ??
      point(
        round(X + ((x * d - W / 2) / S) * 1000),
        round(Z + ((y * d - H * 0.58) / (S * 0.55)) * 1000),
      )
    );
  }
  return {
    render,
    pick,
    receive,
    chime,
    settings,
    sound,
    zoom: (v: number) => (zoom = v),
    reset: () => {
      cues = [];
      last = 0;
      cache = "";
    },
  };
}
const { round } = Math;
