import type { pose } from "./forms.ts";
// Low-poly articulated figures, projected with an orthographic camera.
import { pitch as fieldPitch, lift as fieldLift } from "./field.ts";
type V = [number, number, number];
const tau = 2 * Math.PI;
export function troupe(canvas: HTMLCanvasElement) {
  const start = performance.now();
  const gl = canvas.getContext("webgl2", { antialias: true, alpha: true });
  const fallback = gl ? null : canvas.getContext("2d");
  const data: number[] = [];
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
          float pigment=c.r>c.g*1.8?.73:.45;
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
  ) {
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
    function vertex([a, h, z]: V, c: number, b: number) {
      const u = a * Math.cos(fall) + h * Math.sin(fall),
        v = h * Math.cos(fall) - a * Math.sin(fall);
      data.push(
        ((x + (u * cYaw - z * sYaw) * scale) * 2) / canvas.width - 1,
        1 -
          ((y + ((z * cYaw + u * sYaw) * pitch - v * lift) * scale) * 2) /
            canvas.height,
        -(y + ((z * cYaw + u * sYaw) * lift + v * pitch) * scale * 0.55) /
          canvas.height /
          2,
        ((c >> 16) * b) / 255,
        (((c >> 8) & 255) * b) / 255,
        ((c & 255) * b) / 255,
      );
    }
    function tube(a: V, b: V, r: number, s: number, c: number, n = 8) {
      const dx = b[0] - a[0],
        dy = b[1] - a[1],
        d = Math.hypot(dx, dy) || 1;
      function ring(p: V, t: number, i: number): V {
        const w = t * Math.cos((tau * i) / n);
        return [
          p[0] + (w * dy) / d,
          p[1] - (w * dx) / d,
          p[2] + t * Math.sin((tau * i) / n),
        ];
      }
      for (let i = 0; i < n; i++) {
        const l = ring(a, r, i),
          m = ring(a, r, i + 1),
          u = ring(b, s, i),
          v = ring(b, s, i + 1),
          light = 0.83 + 0.21 * Math.cos((tau * (i + 2)) / n);
        for (const p of [l, m, u, u, m, v]) vertex(p, c, light);
        for (const p of [u, v, b]) vertex(p, c, 1.1);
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
    tube([0, 0.34 - sit * 0.6, 0], hip, 0.34, 0.185, robe);
    tube(hip, neck, 0.18, 0.26, robe);
    tube(
      [lean * 0.3, 0.85 - sit, 0],
      [lean * 0.4, 0.94 - sit, 0],
      0.23,
      0.225,
      gold,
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
      if (cargo && k === 1) {
        hand[0] = 0.38;
        hand[1] = neck[1];
        elbow[0] = 0.23;
      }
      tube([lean, neck[1] - 0.06, 0.18 * k], elbow, 0.125, 0.128, robe);
      tube(elbow, hand, 0.16, 0.1, robe);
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
    if (robe === 0x203b42) {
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
      ink,
    );
    tube(
      [lean - 0.13, h + 0.39, 0],
      [lean - 0.16, h + 0.55, 0],
      0.095,
      0.1,
      ink,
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
    if (robe === 0x7e3022) {
      tube(
        [lean - 0.02, h + 0.27, 0],
        [lean - 0.02, h + 0.36, 0],
        0.222,
        0.215,
        0xb23722,
      );
      tube(
        [lean - 0.2, h + 0.32, 0],
        [lean - 0.72, h + 0.12 + phase * 0.08, 0],
        0.056,
        0.015,
        0xb23722,
      );
    }
    if (hat) {
      tube([lean, h + 0.31, 0], [lean, h + 0.58, 0], 0.52, 0.04, 0x9f7637, 16);
      tube([lean, h + 0.28, 0], [lean, h + 0.31, 0], 0.52, 0.52, ink, 16);
    }
  }
  function flush() {
    if (gl) {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.DYNAMIC_DRAW);
      gl.drawArrays(gl.TRIANGLES, 0, data.length / 6);
    } else if (fallback) {
      fallback.clearRect(0, 0, canvas.width, canvas.height);
      for (let i = 0; i < data.length; i += 18) {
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
    data.length = 0;
  }
  return { draw, flush };
}
