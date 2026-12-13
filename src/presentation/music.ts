import type { FightEvent, GameSave } from "../content/types.ts";

export const levels = { master: 80, music: 78, water: 50, fight: 78, ui: 45 };
export type Channel = keyof typeof levels;
type Track = Exclude<Channel, "master">;
const modes = {
  title: [65, 0],
  village: [78, 0],
  town: [99, 5],
  bamboo: [72, 2],
  cave: [52, -5],
  tide: [84, 0],
  reed: [91, 5],
  plum: [62, 2],
  rest: [48, 0],
  battle: [124, 0],
  boss: [140, -2],
} as const;
type Mode = keyof typeof modes;
export function theme(s: GameSave): Mode {
  const id = s.player.locationId.slice(4);
  if (s.activeCombat)
    return /wild$|cavern|summit|ridge/.test(id) ? "boss" : "battle";
  if (s.offlineActivity) return "rest";
  for (const m of ["tide", "reed", "plum"] as const)
    if (id.startsWith(m)) return m;
  return (
    (
      {
        qingxi: "village",
        school: "reed",
        ferry: "tide",
        market: "town",
        valley: "rest",
        cavern: "cave",
        bamboo: "bamboo",
        summit: "plum",
        ridge: "bamboo",
      } as Record<string, Mode>
    )[id] ?? "title"
  );
}
// Degrees of the D pentatonic scale. Each phrase spans four beats.
const phrases = [
  [
    [0, 5, 1.35],
    [1.5, 6, 0.45],
    [2, 8, 1.65],
  ],
  [
    [0, 9, 0.8],
    [1, 8, 0.45],
    [1.5, 7, 0.45],
    [2, 6, 1.5],
  ],
  [
    [0, 4, 0.85],
    [1, 5, 0.8],
    [2, 3, 1.65],
  ],
  [
    [0, 1, 0.55],
    [0.65, 3, 0.32],
    [1, 5, 2.2],
  ],
  [
    [0, 8, 0.7],
    [0.75, 9, 0.22],
    [1, 10, 1.4],
    [2.5, 9, 0.35],
    [3, 8, 0.7],
  ],
  [
    [0, 7, 1.35],
    [1.5, 6, 0.38],
    [2, 5, 1.6],
  ],
  [
    [0, 3, 0.75],
    [1, 4, 0.45],
    [1.5, 5, 0.48],
    [2, 6, 1.4],
  ],
  [[0, 5, 2.6]],
];
const hz = (n: number, shift: number) =>
  146.8324 *
  2 ** (Math.floor(n / 5) + ([0, 2, 4, 7, 9][((n % 5) + 5) % 5] + shift) / 12);
export function ensemble(c: BaseAudioContext) {
  let random = 173;
  const rand = () =>
    (random = (Math.imul(random, 1664525) + 1013904223) >>> 0) / 4294967296;
  const gain = (dest: AudioNode, v: number) => {
    const g = c.createGain();
    g.gain.value = v;
    g.connect(dest);
    return g;
  };
  const limiter = c.createDynamicsCompressor();
  limiter.threshold.value = -12;
  limiter.knee.value = 9;
  limiter.ratio.value = 5;
  limiter.attack.value = 0.003;
  limiter.release.value = 0.22;
  limiter.connect(c.destination);
  const master = gain(limiter, levels.master / 100);
  const buses = {
    music: gain(master, 0.78),
    water: gain(master, 0.5),
    fight: gain(master, 0.78),
    ui: gain(master, 0.45),
  };
  const room = c.createConvolver(),
    ir = c.createBuffer(2, Math.floor(c.sampleRate * 2.5), c.sampleRate);
  for (let j = 0; j < 2; j++) {
    const a = ir.getChannelData(j);
    for (let i = 0; i < a.length; i++)
      a[i] =
        (rand() * 2 - 1) *
        Math.exp((-7 * i) / a.length) *
        Math.min(1, i / (0.03 * c.sampleRate));
  }
  room.buffer = ir;
  room.connect(gain(master, 0.32));
  const send = { music: gain(room, 0.9), water: gain(room, 0.42) };
  buses.music.connect(send.music);
  buses.water.connect(send.water);
  buses.fight.connect(gain(room, 0.42));
  buses.ui.connect(gain(room, 0.42));
  const white = c.createBuffer(1, c.sampleRate * 2, c.sampleRate),
    data = white.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = rand() * 2 - 1;
  function voice(bus: Track, pan: number) {
    const p = c.createStereoPanner();
    p.pan.value = pan;
    p.connect(buses[bus]);
    return p;
  }
  function envelope(
    out: AudioNode,
    t: number,
    d: number,
    amp: number,
    attack: number,
    wind = false,
  ) {
    const g = gain(out, 0),
      a = g.gain;
    a.setValueAtTime(0, t);
    a.linearRampToValueAtTime(amp, t + attack);
    if (wind) a.linearRampToValueAtTime(amp * 0.74, t + d * 0.76);
    a.exponentialRampToValueAtTime(0.00001, t + d);
    return g;
  }
  function tone(
    out: AudioNode,
    t: number,
    f: number,
    d: number,
    amp: number,
    end = f,
    wind = false,
  ) {
    const o = c.createOscillator(),
      a = o.frequency;
    a.setValueAtTime(f, t);
    a.exponentialRampToValueAtTime(end, t + Math.min(d * 0.56, 0.12));
    if (wind)
      for (let k = 1; k * 0.024 < d - 0.12; k++)
        a.linearRampToValueAtTime(
          end * (1 + 0.004 * Math.sin(k * 0.76) * Math.min(1, k / 15)),
          t + 0.12 + k * 0.024,
        );
    o.connect(
      envelope(out, t, d, amp, wind ? Math.min(0.12, d * 0.27) : 0.004, wind),
    );
    o.start(t);
    o.stop(t + d);
  }
  function air(
    out: AudioNode,
    t: number,
    d: number,
    from: number,
    to: number,
    amp: number,
    attack = 0.04,
  ) {
    const src = c.createBufferSource(),
      filter = c.createBiquadFilter();
    src.buffer = white;
    src.loop = true;
    filter.type = "bandpass";
    filter.Q.value = 1.7;
    filter.frequency.setValueAtTime(from, t);
    filter.frequency.exponentialRampToValueAtTime(to, t + d * 0.75);
    src.connect(filter).connect(envelope(out, t, d, amp, attack, attack > 0.1));
    src.start(t, rand());
    src.stop(t + d);
  }
  function string(
    t: number,
    f: number,
    v: number,
    pan = 0,
    bus: Track = "music",
    short = false,
  ) {
    const out = voice(bus, pan);
    const length = (short ? 1.35 : 3.65) * Math.min(1.25, (300 / f) ** 0.4);
    [1, 0.48, 0.26, 0.105, 0.085, 0.035, 0.025].forEach((a, i) => {
      const h = f * (i + 1) * (1 + 0.00012 * i * i);
      tone(out, t, h * 1.005, length / (1 + i * 0.54), v * a, h);
    });
    tone(out, t + 0.009, f * 1.003, length * 0.82, v * 0.26);
    air(out, t, 0.1, 3100, 900, v * 0.38, 0.002);
  }
  function flute(t: number, f: number, d: number, v: number, pan: number) {
    const out = voice("music", pan);
    [1, 0.19, 0.08, 0.025].forEach((a, i) =>
      tone(out, t, f * (i + 1) * 0.968, d, v * a, f * (i + 1), true),
    );
    air(out, t, d, 1550, 2500, v * 0.54, Math.min(0.16, d * 0.32));
  }
  function drum(t: number, v: number, high = false, bus: Track = "music") {
    const out = voice(bus, high ? 0.27 : -0.15);
    tone(out, t, high ? 235 : 148, 0.78, v, high ? 116 : 61);
    tone(out, t, high ? 365 : 212, 0.44, v * 0.48, high ? 203 : 103);
    air(out, t, 0.19, 1250, 225, v * 1.5, 0.003);
  }
  function cue(id: string, t: number, pan = 0) {
    const out = voice("fight", pan);
    switch (id) {
      case "parry":
      case "block":
        [736, 1120, 1742, 2591, 3864].forEach((f, i) =>
          tone(out, t, f, 0.85 - i * 0.11, 0.124 / (1 + i * 0.7)),
        );
        air(out, t, 0.14, 6200, 1800, 0.44, 0.002);
        break;
      case "hit":
      case "crit":
        drum(t, id === "crit" ? 0.61 : 0.42, false, "fight");
        air(out, t, 0.19, 2270, 230, 0.7, 0.003);
        break;
      case "dodge":
      case "miss":
        air(out, t, 0.36, 530, 3500, 0.36, 0.08);
        break;
      case "blade":
        air(out, t, 0.34, 5400, 510, 0.55, 0.054);
        tone(out, t, 1480, 0.32, 0.045, 950);
        break;
      case "palm":
        air(out, t, 0.37, 930, 105, 0.74, 0.085);
        tone(out, t + 0.05, 180, 0.36, 0.19, 46);
        break;
      case "win":
        [3, 5, 6, 8, 10].forEach((n, i) =>
          string(
            t + [0, 0.095, 0.21, 0.38, 0.68][i],
            hz(n, 0),
            0.18,
            pan,
            "fight",
          ),
        );
        break;
      case "loss":
        [3, 0, -2].forEach((n, i) =>
          string(t + i * 0.27, hz(n, 0), 0.14, pan, "fight"),
        );
        break;
      case "tide":
        drum(t, 0.43, false, "fight");
        air(out, t, 0.95, 300, 1500, 0.46, 0.22);
        break;
      case "reed":
      case "plum":
        [0, 2, 3, 5, 8].forEach((n, i) =>
          string(
            t + i * 0.038,
            hz(n, id === "reed" ? 7 : 12),
            0.105,
            pan,
            "fight",
            true,
          ),
        );
        break;
    }
  }
  function bar(
    mode: Mode,
    t: number,
    index: number,
    seed: number,
    night: boolean,
  ) {
    const [tempo, shift] = modes[mode],
      beat = 60 / tempo,
      d = 4 * beat;
    const fast = mode === "battle" || mode === "boss",
      quiet = mode === "rest" || mode === "cave",
      cold = mode === "plum" || mode === "bamboo";
    const i = index % 8,
      j =
        (i +
          ((
            { town: 4, reed: 2, tide: 6, plum: 4, bamboo: 2 } as Partial<
              Record<Mode, number>
            >
          )[mode] ?? 0)) %
        8;
    const root = [0, -2, -1, 0, -3, -1, -2, 0][j];
    const f = (n: number) => hz(n, shift);
    const variant = (seed + Math.floor(index / 8)) % 3;
    const ambient = voice("water", i % 2 ? 0.42 : -0.42);
    air(
      ambient,
      t,
      d * 1.46,
      cold ? 310 : 880,
      cold ? 670 : 420,
      mode === "cave" ? 0.096 : 0.063,
      d * 0.35,
    );
    if (["village", "tide", "rest"].includes(mode))
      air(ambient, t, d * 1.3, 3200, 2400, 0.027, d * 0.28);
    if (mode === "cave") {
      for (const k of [0, 0.38])
        tone(ambient, t + beat + k, 845, 0.69, k ? 0.035 : 0.105, 1230);
    } else if (!fast && mode !== "title" && i % 3 === 1)
      for (let k = 0; k < 3; k++)
        tone(
          ambient,
          t + 0.45 + k * 0.19,
          night ? 4050 : 2160,
          0.15,
          0.024,
          night ? 4130 : 3200 - k * 240,
        );
    string(t, f(root), 0.205, -0.27);
    if (!quiet) string(t + beat * 0.53, f(root + 3), 0.095, 0.32);
    if (fast) {
      for (const k of [0, 1.5, 2, 3.5])
        drum(t + k * beat, k % 1 ? 0.14 : 0.32, k % 1 !== 0);
      if (mode === "boss")
        for (const k of [2.75, 3, 3.25]) drum(t + k * beat, 0.13, true);
      for (const [k, n] of [0, 3, 5, 3, 7, 5, 3, 5].entries())
        string(
          t + k * beat * 0.5,
          f(root + n),
          0.103,
          k % 2 ? 0.35 : -0.35,
          "music",
          true,
        );
    } else if (!quiet && i % 4 !== 3) {
      string(t + beat * 2.05, f(root + 5), 0.115, -0.28);
      if (mode === "tide" || mode === "town") drum(t + beat * 2, 0.128, true);
      if (mode === "town" || mode === "reed")
        for (const k of [1.25, 1.5, 3.35, 3.6])
          string(t + k * beat, f(root + 8), 0.065, 0.38, "music", true);
    }
    if (quiet) {
      string(t + beat * 1.67, f(root + 8), 0.115, 0.31);
      if (i % 2) flute(t + beat * 2, f(j === 7 ? 5 : 3), 1.8, 0.09, 0.22);
    } else
      for (const [k, n, len] of phrases[j]) {
        const at = t + k * beat + 0.023,
          pitch = f(n + (variant === 2 && k === 1 ? 1 : 0));
        if ((cold || mode === "village" || i % 4 >= 2) && !fast)
          flute(at, pitch, len * beat, 0.141, 0.19);
        else string(at, pitch, 0.19, 0.22, "music", fast);
      }
    if (!quiet && !fast && i % 4 === 3)
      string(t + beat * 3.22, f(8 + variant), 0.084, -0.35);
    return d;
  }
  return { bar, cue, master, buses, string, send };
}
export function player() {
  let context: AudioContext | undefined,
    band: ReturnType<typeof ensemble> | undefined;
  let mode: Mode = "title",
    next = 0,
    index = 0,
    seed = 0,
    night = false,
    muted = true,
    hidden = document.hidden;
  function schedule() {
    if (!context || !band || muted || hidden) return;
    const now = context.currentTime;
    if (next < now + 0.18) {
      next = Math.max(next, now + 0.04);
      next += band.bar(mode, next, index++, seed, night);
    }
  }
  let timer: number | undefined;
  function update() {
    if (!context || !band) return;
    const t = context.currentTime;
    for (const key of Object.keys(levels) as Channel[]) {
      const g = key === "master" ? band.master : band.buses[key];
      g.gain.setTargetAtTime(levels[key] / 100, t, 0.02);
    }
    if (hidden || muted) {
      window.clearInterval(timer);
      timer = undefined;
      void context.suspend().catch(() => {});
    } else {
      timer ??= window.setInterval(schedule, 100);
      if (context.state !== "running") void context.resume().catch(() => {});
      schedule();
    }
  }
  function sound(quiet: boolean, unlock = false) {
    if (muted === quiet && unlock && context?.state === "running") return;
    muted = quiet;
    if (!context && unlock && !quiet && !hidden && window.AudioContext) {
      try {
        context = new AudioContext();
        band = ensemble(context);
      } catch {
        return;
      }
    }
    update();
  }
  function change(current: Mode, world = "", late = false) {
    if (mode !== current) {
      mode = current;
      index = 0;
      // Duck the queued phrase, then bring in the new ensemble.
      if (band && context) {
        for (const k of ["music", "water"] as const) {
          const old = band.buses[k];
          old.gain.setTargetAtTime(0, context.currentTime, 0.09);
          const g = context.createGain();
          g.gain.value = levels[k] / 100;
          g.connect(band.master);
          g.connect(band.send[k]);
          band.buses[k] = g;
        }
      }
      next = 0;
    }
    seed = world.length
      ? world.charCodeAt(0) + world.charCodeAt(world.length - 1)
      : 0;
    night = late;
    schedule();
  }
  function receive(e: FightEvent) {
    if (!band || !context || hidden || muted) return;
    const t = context.currentTime + 0.01;
    if (e.type === "CombatEnded") {
      if (["victory", "sparWin"].includes(e.outcome)) band.cue("win", t);
      if (["defeat", "sparLoss"].includes(e.outcome)) band.cue("loss", t);
    } else if (e.type === "CastStarted" || e.type === "HitResolved") {
      const pan = e.actorId === "actor.player" ? -0.32 : 0.32;
      if (e.type === "HitResolved") band.cue(e.result, t, pan);
      else {
        band.cue(
          /cloud|willow|reed|wind/.test(e.moveId) ? "blade" : "palm",
          t,
          pan,
        );
        if (e.moveId.endsWith(".return"))
          band.cue(e.moveId.split(".")[1], t, pan);
      }
    }
  }
  return {
    change,
    receive,
    sound,
    visibility(value: boolean) {
      hidden = value;
      update();
    },
    chime(id: string, quiet: boolean) {
      sound(quiet, true);
      if (!band || !context || hidden || quiet) return;
      const t = context.currentTime + 0.01;
      band.string(t, 440, 0.095, 0, "ui", true);
      if (["create", "continue", "realm", "travel"].includes(id))
        [5, 8, 10].forEach((n, k) =>
          band!.string(t + 0.08 + k * 0.105, hz(n, 0), 0.105, 0, "ui"),
        );
    },
  };
}
