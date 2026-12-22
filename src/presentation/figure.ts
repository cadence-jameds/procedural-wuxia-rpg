import type { wardrobe } from "./costume.ts";
import type { pose } from "./forms.ts";
// Ink-shaded articulated figures, projected with an orthographic camera.
import { pitch as fieldPitch, lift as fieldLift } from "./field.ts";
type V = [number, number, number];
const tau = 2 * Math.PI;
export function troupe(canvas: HTMLCanvasElement) {
  const start = performance.now();
  const gl = canvas.getContext("webgl2", { antialias: true, alpha: true });
  const fallback = gl ? null : canvas.getContext("2d");
  // Stream the same triangles without allocating a new JS array per frame.
  let capacity = 0;
  let data = new Float32Array(65536),
    used = 0;
  const circles: { x: number; z: number; light: number }[][] = [];
  if (gl) {
    function shader(type: number, src: string) {
      const sh = gl!.createShader(type)!;
      gl!.shaderSource(sh, "#version 300 es\n" + src);
      gl!.compileShader(sh);
      return sh;
    }
    const program = gl.createProgram()!;
    gl.attachShader(
      program,
      shader(
        gl.VERTEX_SHADER,
        "layout(location=0) in vec3 pos;layout(location=1) in vec3 color;out vec3 c;void main(){gl_Position=vec4(pos,1.); c=color;}",
      ),
    );
    gl.attachShader(
      program,
      shader(
        gl.FRAGMENT_SHADER,
        `precision highp float;
        in vec3 c; out vec4 o;
        void main(){
          float grain=fract(sin(dot(floor(gl_FragCoord.xy),vec2(12.9898,78.233)))*43758.55);
          float l=dot(c,vec3(.29,.59,.12));
          vec3 tone=mix(vec3(.088,.082,.082),vec3(1.,.938,.825),l);
          float pigment=c.r>c.g*1.8?.86:.75;
          o=vec4(mix(tone,c,pigment)+.062*(grain-.5),1.);
        }`,
      ),
    );
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS))
      throw Error("無法建立人物畫面");
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    for (let i = 0; i < 2; i++) {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 24, i * 12);
    }
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
  }
  canvas.dataset.shaderMs = (performance.now() - start).toFixed(2);
  canvas.dataset.backend = gl ? "webgl2" : "canvas";
  function draw(
    x: number,
    y: number,
    scale: number,
    angle: number,
    robe: number,
    hat: boolean,
    sword: boolean,
    phase: number,
    action: string,
    pulse: number,
    form?: ReturnType<typeof pose>,
    cargo = false,
    duel = false,
    dress?: ReturnType<typeof wardrobe>,
    footHeight?: (dx: number, dz: number) => number,
    far = false,
  ) {
    far = far && !duel && !dress?.self && !form;
    const n = dress?.n ?? 0,
      clan = dress?.clan ?? -1,
      rank = dress?.rank ?? 0;
    const hair = dress?.elder ? 0x9faeac : 0x121d23;
    robe = dress?.coat ?? robe;
    const trim = dress?.trim ?? 0xdcb566;
    const breadth = 0.98 + (n % 11) * 0.009,
      detail = !far && (scale >= 37 || duel);
    scale *= 0.964 + (n % 13) * 0.006;
    let origin = [x, y - scale];

    const lean =
      form?.lean ??
      pulse *
        (action === "hit"
          ? -0.24
          : action === "dodge"
            ? -0.38
            : action === "attack"
              ? 0.29
              : action === "run"
                ? 0.17
                : action === "cast"
                  ? -0.12
                  : 0);
    angle += form?.turn ?? 0;
    const sit = form?.sink ?? (action === "sit" ? 0.3 : 0),
      fall = action === "fall" ? pulse * 1.35 : 0;
    const pitch = duel ? 0.39 : fieldPitch,
      lift = duel ? Math.sqrt(1 - pitch * pitch) : fieldLift;
    const cYaw = Math.cos(angle),
      sYaw = Math.sin(angle);
    const cf = Math.cos(fall),
      sf = Math.sin(fall);
    const width = canvas.width,
      height = canvas.height;
    function vertex([a, h, z]: V, c: number, b: number) {
      if (used + 6 > data.length) {
        const next = new Float32Array(data.length * 2);
        next.set(data);
        data = next;
      }
      z *= breadth;
      const u = a * cf + h * sf,
        v = h * cf - a * sf,
        depth = z * cYaw + u * sYaw;
      data[used++] = ((x + (u * cYaw - z * sYaw) * scale) * 2) / width - 1;
      data[used++] =
        1 - ((y + (depth * pitch - v * lift) * scale) * 2) / height;
      data[used++] =
        -(y + (depth * lift + v * pitch) * scale * 0.55) / height / 2;
      data[used++] = ((c >> 16) * b) / 255;
      data[used++] = (((c >> 8) & 255) * b) / 255;
      data[used++] = ((c & 255) * b) / 255;
    }
    function tube(a: V, b: V, r: number, s: number, c: number, n = 8) {
      if (far) {
        if (Math.max(r, s) < 0.02) return;
        n = Math.min(n, Math.max(r, s) >= 0.18 ? 6 : 4);
      } else if (!detail) n = Math.min(5, n);
      const dx = b[0] - a[0],
        dy = b[1] - a[1],
        d = Math.hypot(dx, dy) || 1;
      const rim = (circles[n] ??= Array.from({ length: n + 1 }, (_, i) => ({
        x: Math.cos((tau * i) / n),
        z: Math.sin((tau * i) / n),
        light: 0.83 + 0.21 * Math.cos((tau * (i + 2)) / n),
      })));
      function ring(p: V, t: number, i: number): V {
        const w = t * rim[i].x;
        return [p[0] + (w * dy) / d, p[1] - (w * dx) / d, p[2] + t * rim[i].z];
      }
      let l = ring(a, r, 0),
        u = ring(b, s, 0);
      const pivot = u;
      for (let i = 0; i < n; i++) {
        const m = ring(a, r, i + 1),
          v = ring(b, s, i + 1),
          light = rim[i].light;
        vertex(l, c, light);
        vertex(m, c, light);
        vertex(u, c, light);
        vertex(u, c, light);
        vertex(m, c, light);
        vertex(v, c, light);
        // Convex end cap, triangulated from the rim instead of the centre.
        if (i > 0 && i < n - 1) {
          vertex(u, c, 1.1);
          vertex(v, c, 1.1);
          vertex(pivot, c, 1.1);
        }
        l = m;
        u = v;
      }
    }
    const ink = 0x132126,
      gold = 0xe8bf79,
      skin = 0xffdbac;
    const drawProgress = action === "draw" ? pulse : 0;
    const hip: V = [0, 0.77 - sit, 0],
      neck: V = [
        lean,
        1.4 -
          sit +
          Math.abs(phase) * 0.055 +
          (action === "idle" ? 0.02 * pulse : 0),
        0,
      ];
    for (const k of [-1, 1]) {
      const foot: V = [
        k * (0.16 + phase * (action === "run" ? 0.44 : 0.29) + sit),
        0.08 +
          (k > 0 ? (form?.knee ?? 0) : 0) +
          Math.max(0, phase * k * (action === "run" ? 0.32 : 0.18)),
        k * 0.13,
      ];
      if (footHeight && !form)
        foot[1] += footHeight(
          foot[0] * cYaw - foot[2] * sYaw,
          foot[0] * sYaw + foot[2] * cYaw,
        );
      const knee: V = [
        foot[0] * 0.55 +
          0.13 +
          sit * 0.52 +
          (k > 0 ? (form?.knee ?? 0) * 0.49 : 0),
        0.42 - sit * 0.35 + foot[1] * 0.62,
        k * 0.14,
      ];
      tube(foot, knee, 0.073, 0.09, ink);
      tube(knee, [k * 0.08, hip[1], k * 0.1], 0.09, 0.112, ink);
      tube(foot, [foot[0] + 0.15, foot[1], foot[2]], 0.08, 0.055, ink);
    }
    // Flared folds follow the hip. A slit reveals the forward knee.
    const hem = (clan === 1 ? 0.5 : clan === 2 ? 0.17 : 0.31) - sit * 0.46;
    const panels = far ? 10 : 18;
    for (let j = 0; j < panels; j++) {
      const fold = (i: number, t: number): V => {
        const a = (i * tau) / panels,
          r = 0.18 + t * (0.135 + 0.032 * Math.sin(7 * a + phase));
        return [
          Math.cos(a) * r - t * (0.08 + 0.098 * phase),
          hip[1] + (hem - hip[1]) * t + 0.05 * t * Math.sin(4 * a + pulse),
          Math.sin(a) * r,
        ];
      };
      const a = fold(j, 0),
        b = fold(j + 1, 0),
        c = fold(j, 1),
        d = fold(j + 1, 1);
      for (const v of [a, b, c, b, c, d])
        vertex(v, robe, 0.83 + 0.16 * Math.cos(j * 2.5));
      if (detail && rank > 2) tube(c, d, 0.018, 0.011, trim, 4);
    }
    tube(hip, neck, 0.18, 0.26, robe, 12);
    for (const d of [-1, 1]) {
      tube(
        [lean + 0.09, neck[1], d * 0.12],
        [lean * 0.44 + 0.186, hip[1] + 0.24, -d * 0.09],
        0.035,
        0.021,
        d < 0 ? trim : ink,
        5,
      );
      if (rank >= 5 || dress?.champ)
        tube(
          [lean - 0.08, neck[1], d * 0.13],
          [lean - 0.66 - phase * 0.07, hip[1] - 0.38, d * 0.19],
          0.06,
          0.019,
          trim,
          6,
        );
    }
    if (dress?.trade.includes("簍")) {
      tube(
        [-0.33, hip[1] + 0.03, 0],
        [-0.37, neck[1] - 0.07, 0],
        0.18,
        0.28,
        0x936238,
      );
      for (let j = -2; j < 3; j++)
        tube(
          [-0.38, neck[1] - 0.13, 0],
          [-0.45, neck[1] + 0.19 + j * 0.06, j * 0.12],
          0.063,
          0.006,
          0x4d753d,
          5,
        );
    }
    if (dress?.trade === "算袋")
      tube(
        [0, hip[1] - 0.11, 0.25],
        [0.05, hip[1] + 0.1, 0.22],
        0.13,
        0.064,
        0x9e4520,
      );
    if (dress?.trade === "竹篙")
      tube([0.23, 0.02, 0.2], [0.44, 2.22, 0.24], 0.03, 0.024, 0x876244);
    tube(
      [lean * 0.3, 0.85 - sit, 0],
      [lean * 0.4, 0.94 - sit, 0],
      0.23,
      0.225,
      rank > 0 ? (dress?.belt ?? gold) : clan >= 0 ? robe : gold,
    );
    for (const k of [-1, 1]) {
      const guard = action === "parry" || action === "block",
        cast = action === "cast",
        strike = action === "attack";
      const elbow: V = [
        lean + (cast ? -0.26 : guard ? 0.28 : 0.08) + phase * k * 0.2,
        neck[1] - 0.29,
        0.22 * k,
      ];
      const hand: V = [
        lean +
          (strike && k === 1
            ? 0.23 + 0.67 * pulse
            : cast
              ? 0.23 - 0.36 * pulse
              : guard
                ? 0.39
                : 0.23) +
          phase * k * 0.28,
        neck[1] +
          (strike && k === 1
            ? -0.49 + 0.48 * pulse
            : cast
              ? -0.49 + 0.65 * pulse
              : guard
                ? 0.04
                : -0.49 + 0.72 * drawProgress) +
          sit,
        0.23 * k,
      ];
      if (form) {
        hand[0] = lean + (k === 1 ? form.reach : form.back);
        hand[1] = neck[1] + (k === 1 ? form.rise : form.spread);
        elbow[0] = (hand[0] + lean) * 0.5;
        elbow[1] = (hand[1] + neck[1]) * 0.5 - 0.17;
        elbow[2] = k * 0.34;
      }
      if (action === "drink" && k === 1) {
        hand[0] = lean + 0.18;
        hand[1] = neck[1] + 0.17;
        hand[2] = 0.071;
        tube(hand, [lean + 0.31, hand[1] + 0.05, 0.05], 0.045, 0.09, 0xb84d28);
      }
      if (cargo && k === 1) {
        hand[0] = 0.38;
        hand[1] = neck[1];
        elbow[0] = 0.23;
      }
      tube([lean, neck[1] - 0.06, 0.18 * k], elbow, 0.125, 0.128, robe);
      tube(
        elbow,
        hand,
        rank >= 5 ? 0.235 : clan === 0 ? 0.21 : 0.143,
        clan === 1 ? 0.072 : 0.107,
        robe,
      );
      const cuff: V = hand.map((a, i) => a * 0.78 + elbow[i] * 0.22) as V;
      tube(cuff, hand, 0.13, 0.096, trim);
      if (clan === 0 || clan === 2 || rank >= 4) {
        const tip: V = [
          cuff[0] - 0.081 - 0.15 * phase,
          cuff[1] - (clan === 0 ? 0.38 : 0.235) + 0.07 * pulse,
          cuff[2],
        ];
        tube(elbow, tip, 0.136, 0.069, robe);
        tube(cuff, tip, 0.112, 0.037, robe);
        for (let i = 0; i < 3; i++)
          tube(
            [cuff[0] - 0.03 * i, cuff[1] - 0.09 * i, cuff[2] + k * 0.111],
            [cuff[0] - 0.16, cuff[1] - 0.07 * i - 0.039, cuff[2] + k * 0.088],
            0.017,
            0.005,
            trim,
            4,
          );
      }
      if (k === 1) {
        const a =
            hand[0] +
            (sword && form?.blade !== undefined
              ? 1.26 * Math.cos(form.blade)
              : 0.06),
          z = (sword && form ? 0.25 : hand[2]) * breadth,
          h =
            hand[1] +
            (sword && form?.blade !== undefined
              ? 1.26 * Math.sin(form.blade)
              : 0);
        origin = [
          x + (a * cYaw - z * sYaw) * scale,
          y + ((z * cYaw + a * sYaw) * pitch - h * lift) * scale,
        ];
      }
      tube(
        hand,
        [
          hand[0] + (form && !sword ? 0.03 : 0.09),
          hand[1] + (form && !sword ? 0.16 : 0),
          hand[2],
        ],
        0.076,
        0.06,
        skin,
      );
      if (sword && k === 1) {
        tube(
          hand,
          [
            hand[0] +
              (form
                ? 1.26 * Math.cos(form.blade)
                : strike
                  ? 1.25
                  : guard
                    ? 0.15
                    : -0.97 + drawProgress),
            hand[1] +
              (form
                ? 1.26 * Math.sin(form.blade)
                : strike
                  ? 0.12
                  : guard
                    ? 1.1
                    : -0.55 + 1.62 * drawProgress),
            0.25,
          ],
          0.059,
          0.01,
          0xeaffff,
          4,
        );
        if (form) {
          const v = Math.cos(form.blade) * 0.18,
            u = Math.sin(form.blade) * 0.18;
          tube(
            [hand[0] - u, hand[1] + v, 0.26],
            [hand[0] + u, hand[1] - v, 0.26],
            0.028,
            0.028,
            gold,
            5,
          );
        }
      }
    }
    const h = neck[1];
    if (cargo) {
      tube([-0.99, h, 0.22], [0.99, h, 0.22], 0.036, 0.036, 0x624326, 5);
      for (const k of [-1, 1]) {
        const dx = 0.85 * k,
          sway = phase * 0.09;
        for (const j of [-1, 1])
          tube(
            [dx, h, 0.22],
            [dx + sway + j * 0.23, h - 0.63, 0.22],
            0.012,
            0.012,
            ink,
            4,
          );
        tube(
          [dx + sway, h - 1.02, 0.22],
          [dx + sway, h - 0.63, 0.22],
          0.19,
          0.28,
          0xaf7534,
        );
        tube(
          [dx + sway, h - 0.68, 0.22],
          [dx + sway, h - 0.63, 0.22],
          0.29,
          0.29,
          0x5c391f,
        );
      }
    }
    // Wind in the tails and scarf includes footfall and attack motion.
    if (dress?.self || robe === 0x203b42) {
      const red = 0xcc3922;
      tube([lean, h - 0.08, 0], [lean, h + 0.04, 0], 0.275, 0.193, red);
      for (const j of [-1, 1]) {
        let prev: V = [lean - 0.1, h, 0.16];
        for (let n = 1; n <= 8; n++) {
          const t = n / 8;
          const pt: V = [
            lean - 0.15 - t * (j > 0 ? 1.06 : 0.85),
            h + 0.11 * Math.sin(t * 5 + phase + 2 * pulse) + t * j * 0.18,
            0.17,
          ];
          tube(prev, pt, 0.061 - t * 0.032, 0.059 - t * 0.053, red, 4);
          prev = pt;
        }
        for (const v of [
          [0, 0.78 - sit, 0.2],
          [-0.23, 0.79 - sit, 0],
          [-0.64, 0.32 - sit, -0.14],
          [-0.64, 0.32 - sit, -0.14],
          [-0.33, 0.26 - sit, 0.18],
          [0, 0.78 - sit, 0.2],
        ] as V[]) {
          vertex(
            [v[0] + phase * 0.06, v[1], v[2] * j],
            robe,
            j > 0 ? 0.72 : 0.56,
          );
        }
      }
    }

    tube([lean, h, 0], [lean, h + 0.34, 0], 0.14, 0.206, skin);
    tube(
      [lean - 0.07, h + 0.11, -0.04],
      [lean - 0.05, h + 0.43, 0],
      0.18,
      0.21,
      hair,
    );
    tube(
      [lean - 0.13, h + 0.39, 0],
      [lean - 0.16, h + 0.55, 0],
      0.095,
      0.1,
      hair,
    );
    tube(
      [lean + 0.11, h + 0.21, 0.13],
      [lean + 0.16, h + 0.21, 0.13],
      0.018,
      0.014,
      ink,
      5,
    );
    tube(
      [lean + 0.07, h + 0.25, 0.145],
      [lean + 0.17, h + 0.24, 0.145],
      0.015,
      0.01,
      ink,
      5,
    );

    if (dress?.beard)
      tube(
        [lean + 0.152, h + 0.14, 0],
        [lean + 0.236, h - 0.24, 0],
        0.105,
        0.017,
        hair,
      );
    else if (n % 2 && detail)
      tube(
        [lean - 0.15, h + 0.31, 0],
        [lean - 0.36 - phase * 0.09, h - 0.27 + 0.08 * pulse, 0],
        0.087,
        0.03,
        hair,
      );
    const job = dress?.trade;
    if (job === "短刀") {
      tube([lean, h + 0.27, 0], [lean, h + 0.37, 0], 0.228, 0.216, 0xb23722);
      tube(
        [lean - 0.19, h + 0.33, 0],
        [lean - 0.65, h + 0.18 + phase * 0.1, 0],
        0.065,
        0.01,
        0xb23722,
      );
      tube([0.16, 0.96, 0.23], [-0.44, 0.54, 0.23], 0.077, 0.055, 0xacb9ba, 4);
      for (const d of [-1, 1])
        tube([0, 0.21, d * 0.13], [0, 0.34, d * 0.13], 0.092, 0.089, 0x936d50);
    }
    if (job === "劍鞘" || sword)
      tube([0.08, 0.9, -0.21], [-1.02, 0.23, -0.23], 0.064, 0.048, 0x23323b, 5);
    if (job === "藥簍" || job === "酒壺") {
      tube([-0.12, 0.52, 0.27], [-0.12, 0.73, 0.27], 0.122, 0.061, 0xb76728);
      tube([-0.12, 0.73, 0.27], [-0.12, 0.84, 0.27], 0.083, 0.042, 0xe1a258);
    }
    if (job === "竹簍") {
      tube([-0.4, 0.52, -0.1], [-0.55, 1.88, -0.11], 0.03, 0.026, 0x694224);
      tube([-0.55, 1.84, -0.11], [-0.83, 1.73, -0.11], 0.035, 0.103, ink, 4);
    }
    if (job === "竹篙") {
      tube([-0.35, 0.48, 0], [-0.26, 0.98, 0], 0.18, 0.135, 0xd1a365);
      tube([-0.12, 0.59, 0], [-0.1, h, 0], 0.413, 0.214, 0x986c3e);
    }
    if (job === "算袋")
      tube([lean, h + 0.28, 0], [lean, h + 0.534, 0], 0.255, 0.17, ink);
    else if (dress?.chief) {
      tube([lean, h + 0.3, 0], [lean, h + 0.65, 0], 0.215, 0.136, trim);
      tube([lean, h + 0.37, -0.37], [lean, h + 0.37, 0.37], 0.043, 0.042, trim);
      tube([lean, h - 0.37, 0], [lean, h, 0], 0.445, 0.238, robe);
      tube([lean, h - 0.054, 0], [lean, h + 0.055, 0], 0.32, 0.23, trim);
    } else if (
      hat ||
      (!dress?.self &&
        ((clan === 1 && !dress?.elder) || job === "竹篙" || job === "酒壺"))
    ) {
      tube(
        [lean, h + 0.31, 0],
        [lean, h + 0.58, 0],
        0.52,
        0.04,
        clan === 1 ? 0xba9758 : 0x9f7637,
        16,
      );
      tube([lean, h + 0.28, 0], [lean, h + 0.31, 0], 0.52, 0.52, ink, 16);
    }
    if (rank >= 3)
      tube([0.153, 0.89, 0.22], [0.153, 0.65, 0.22], 0.051, 0.074, trim, 5);
    if (dress?.champ || (sword && clan >= 0))
      tube(
        [0, 0.91, 0.24],
        [-0.37, 0.51 + phase * 0.12, 0.27],
        0.022,
        0.068,
        dress?.champ ? gold : clan === 0 ? 0x8ae0ea : trim,
        5,
      );
    if (detail && rank >= 2)
      for (const d of [-1, 1]) {
        const y = h - 0.19,
          z = d * (dress?.chief ? 0.35 : 0.251);
        if (dress?.champ)
          tube([lean, y, z], [lean, h + 0.04, z], 0.185, 0.076, gold, 6);
        for (let i = -2; i <= 2; i++) {
          const a = i * 1.257;
          if (clan === 2)
            tube(
              [lean, y, z],
              [lean + 0.117 * Math.sin(a), y + 0.12 * Math.cos(a), z],
              0.016,
              0.041,
              0xba354f,
              4,
            );
          else if (clan === 1)
            tube(
              [lean, y, z],
              [lean + i * 0.06, y + 0.146 - 0.048 * Math.abs(i), z],
              0.031,
              0.004,
              trim,
              4,
            );
          else if (clan === 0)
            tube(
              [lean + i * 0.064, y + 0.037 * Math.sin(i * 2), z],
              [lean + (i + 1) * 0.064, y + 0.037 * Math.sin((i + 1) * 2), z],
              0.024,
              0.018,
              trim,
              4,
            );
        }
      }
    return origin;
  }
  function flush() {
    if (gl) {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      if (capacity < data.byteLength) {
        capacity = data.byteLength;
        gl.bufferData(gl.ARRAY_BUFFER, capacity, gl.DYNAMIC_DRAW);
      }
      if (used) gl.bufferSubData(gl.ARRAY_BUFFER, 0, data, 0, used);
      gl.drawArrays(gl.TRIANGLES, 0, used / 6);
    } else if (fallback) {
      fallback.clearRect(0, 0, canvas.width, canvas.height);
      for (let i = 0; i < used; i += 18) {
        fallback.beginPath();
        for (let k = i; k < i + 18; k += 6)
          fallback.lineTo(
            ((1 + data[k]) * canvas.width) / 2,
            ((1 - data[k + 1]) * canvas.height) / 2,
          );
        fallback.fillStyle =
          "rgb(" +
          data
            .slice(i + 3, i + 6)
            .map((v) => v * 255)
            .join(",") +
          ")";
        fallback.fill();
      }
    }
    used = 0;
  }
  return { draw, flush };
}
