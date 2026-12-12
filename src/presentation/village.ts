import { brushes, paper, type Paper } from "./ink.ts";
function plate(w: number, h: number, draw: (g: Paper) => void) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  draw(canvas.getContext("2d")!);
  return canvas;
}
function cottage(school: boolean, side: boolean) {
  return plate(600, 410, (g) => {
    const { dot, at, path, line, r, wash } = brushes(g, 94824);
    const dark = "#162c2d",
      gold = "#dcb36a";
    g.translate(300, 350);
    dot(-8, 8, 242, 45, "#1c363336");
    for (let i = 0; i < 5; i++) {
      g.fillStyle = i % 2 ? "#65716b" : "#a5aa92";
      g.fillRect(-210 - i * 4, -19 + i * 7, 420 + i * 8, 9);
      g.fillStyle = "#b7ad91";
      g.fillRect(-80 - i * 6, -13 + i * 6, 160 + i * 12, 3);
    }
    g.fillStyle = wash(-171, -20, "#766e5c", "#ece1c0", "#c1b393");
    g.fillRect(-204, -192, 408, 172);
    for (let i = 0; i < 430; i++) {
      const u = r(-204, 204),
        v = r(-175, -22);
      line(u, v, u + r(-4, 4), v + r(-1, 18), r(0.3, 2), "#76654b35");
    }
    for (const h of [-165, -146, -32]) line(-212, h, 212, h, 11, "#4b392a");
    for (const side of [-1, 1]) {
      g.save();
      g.scale(side, 1);
      for (const x of [70, 201]) {
        line(x, -186, x, -21, 15, "#342822");
        line(x - 4, -154, x - 4, -24, 4, "#92543b");
        line(x, -33, x, -18, 19, dark);
        path("M" + (x - 8) + " -112l-29 -37h39z", "#49362c");
      }
      g.fillStyle = "#3e3026";
      g.fillRect(0, -146, 63, 127);
      g.fillRect(94, -126, 81, 73);
      for (let i = 0; i < 6; i++) {
        g.fillStyle = "#966343";
        g.fillRect(i * 10, -138, 1, 111);
        g.fillStyle = gold;
        g.fillRect(100 + i * 12, -119, 7, 57);
      }
      for (let j = 0; j < 5; j++)
        line(99, -116 + j * 13, 168, -116 + j * 13, 3, dark);
      line(84, -50, 184, -50, 6, dark);
      dot(12, -71, 4, 5, gold);
      // Paper lanterns
      line(219, -204, 219, -116, 2, dark);
      for (const t of [-2, 0, 2])
        line(219 + t, -103, 220 + t * 2, -62, 2, "#be5726");
      dot(219, -114, 16, 25, "#9d2616");
      dot(215, -113, 9, 21, "#e84f28");
      for (let j = 0; j < 7; j++)
        line(205, -129 + j * 5, 233, -129 + j * 5, 1, "#ffad4770");
      for (const h of [-138, -90]) line(210, h, 228, h, 6, "#3f281b");
      g.restore();
    }
    function roof(y: number, k: number) {
      at(0, y, k, () => {
        path(
          "M-287 -60Q-252 -17 -101 -119L-113 -140Q-65 -112 0 -116Q74 -112 113 -140L101 -119Q240 -26 287 -60L268 -28Q197 3 0 -3Q-195 4 -268 -28Z",
          dark,
        );
        for (let i = -60; i <= 60; i++) {
          const x = i * 4.52,
            z = Math.pow(Math.abs(i) / 60, 2.8);
          line(
            x * 0.38,
            -109 - 14 * z,
            x,
            -14 - 29 * z,
            3,
            i % 4 ? "#506464" : "#70827c",
          );
          line(x * 0.38, -109 - 14 * z, x * 0.68, -63 - 21 * z, 2, "#233739");
          dot(x, -9 - z * 30, 2, 3, "#a19172");
        }
        path(
          "M-285 -67Q-255 -25 -108 -122Q-240 -16 -285 -67M285 -67Q255 -25 108 -122Q240 -16 285 -67",
          "#a19475",
        );
        path(
          "M-130 -147Q-96 -121 0 -127Q98 -121 130 -147L108 -117Q0 -100 -108 -117Z",
          dark,
        );
        for (let i = -9; i <= 9; i++) {
          const v = Math.pow(Math.abs(i) / 9, 3) * 22;
          line(i * 13, -3 - v, i * 13, 10 - v, 6, "#653a24");
          dot(i * 13, 6 - v, 2, 3, gold);
        }
      });
    }
    if (school && side) roof(-232, 0.75);
    roof(-155, 1);
    g.fillStyle = "#171f20";
    g.fillRect(-55, -162, 110, 43);
    g.strokeStyle = "#a9874c";
    g.lineWidth = 2;
    g.strokeRect(-52, -159, 104, 36);
    g.font = "bold 25px serif";
    g.textAlign = "center";
    g.fillStyle = gold;
    g.fillText(
      school ? (side ? "雲 松" : "聽 雲") : side ? "青 溪" : "客 棧",
      0,
      -133,
    );
    paper(g, 290, 50, 0.35);
  });
}
function plant(id: number) {
  return plate(340, 380, (g) => {
    const { r, line, dot, pine, at, path } = brushes(g, 1333 + id * 7861);
    dot(171, 341, 122, 22, "#16363423");
    const ink = ["#1b3635", "#314a40", "#503323"][id];
    if (id < 3) {
      pine(184, 343, 1.06, ink, id === 2 ? "#bd4f24" : "#8c8968", 4);
      if (id === 2) {
        for (let j = 0; j < 16; j++) {
          const u = r(42, 310),
            v = r(75, 212);
          line(161, 210, u, v, 3, ink);
          for (let t = 0; t < 120; t++) {
            const a = r(0, 6.28),
              m = r(0, 55);
            dot(
              u + Math.sin(a) * m,
              v + Math.cos(a) * m * 0.56,
              r(1, 7),
              r(1, 4),
              ["#b3391edb", "#dc6c27d9", "#852c1bdb", "#e09638c9"][t % 4],
              a,
            );
          }
        }
      }
    } else {
      for (let j = 0; j < 7; j++) {
        const u = r(85, 213),
          v = r(14, 143),
          d = r(-66, 67);
        const c = ["#1b3735", "#47665a", "#69795d"][j % 3];
        line(u, 342, u + d, v, r(3, 6), c);
        for (let i = 1; i < 12; i++) {
          const x = u + (d * i) / 12,
            y = 342 + ((v - 342) * i) / 12;
          line(x - 3, y, x + 3, y, 1.6, "#c2bb89");
          if (i < 5) continue;
          const dx = r(-82, 81);
          line(x, y, x + dx, y - 32, 1.5, c);
          for (let t = 0; t < 7; t++)
            at(
              x + dx,
              y - 32,
              r(0.36, 1.14),
              () => path("M0 0Q16 -7 50 9Q21 0 0 0", c),
              r(-1.3, 1.4) + (dx < 0 ? Math.PI : 0),
            );
        }
      }
    }
    for (let i = 0; i < 122; i++) {
      const x = r(83, 245),
        y = r(332, 350);
      line(
        x,
        y,
        x + r(-17, 14),
        y - r(4, 33),
        r(0.7, 3),
        i % 2 ? "#3c523cbd" : "#858962cd",
      );
    }
  });
}
export function landscape() {
  const plants = new Map<number, HTMLCanvasElement>(),
    houses = new Map<number, HTMLCanvasElement>();
  let sky: HTMLCanvasElement,
    key = "";
  function backdrop(
    g: Paper,
    w: number,
    h: number,
    n: number,
    place: string,
    night: boolean,
  ) {
    const version = [w, h, n, place, night].join();
    if (version !== key) {
      key = version;
      sky = plate(w, h, (t) => {
        const { dot, ridge, birds, wash, pagoda } = brushes(t, n);
        t.fillStyle = night
          ? wash(0, h, "#344b59", "#b5ccc5", "#a4b7aa", "#79948b")
          : wash(0, h, "#ebdcc0", "#f6eed7", "#c9ccab", "#a3ae8d");
        t.fillRect(0, 0, w, h);
        if (night) {
          const x = w * 0.574,
            y = h * 0.157;
          const glow = t.createRadialGradient(x, y, 0, x, y, h * 0.145);
          glow.addColorStop(0, "#fffde0dc");
          glow.addColorStop(1, "#e9fdff00");
          t.fillStyle = glow;
          t.fillRect(0, 0, w, h * 0.32);
          dot(x, y, h * 0.043, h * 0.043, "#fffde2");
        } else dot(w * 0.574, h * 0.148, h * 0.052, h * 0.052, "#c5492d");
        t.save();
        t.scale(w / 1390, h / 900);
        ridge(
          0,
          334,
          1392,
          293,
          "#8c9e91",
          [
            0.34, 0.7, 0.55, 0.71, 0.51, 0.32, 0.48, 0.68, 0.52, 0.3, 0.44,
            0.34, 0.59, 0.92, 0.79, 0.92, 0.56, 0.33,
          ],
          0.34,
        );
        ridge(
          0,
          343,
          1392,
          247,
          "#456562",
          [
            0.4, 0.61, 0.58, 0.34, 0.47, 0.71, 0.45, 0.34, 0.29, 0.27, 0.28,
            0.56, 0.38, 0.48, 0.83, 0.74, 0.48, 0.73, 0.57, 0.24,
          ],
          0.6,
        );
        ridge(
          0,
          363,
          1392,
          139,
          "#315653",
          [
            0.38, 0.95, 0.67, 0.34, 0.36, 0.24, 0.12, 0.21, 0.38, 0.3, 0.17,
            0.47, 0.65, 0.78, 0.65, 0.49, 0.76,
          ],
          0.9,
        );
        t.restore();
        t.save();
        t.translate(w * 0.47, h * 0.315);
        t.scale(h / 980, h / 980);
        pagoda(0, -49, 0.61, "#425951");
        ridge(
          -120,
          34,
          241,
          94,
          "#40605b",
          [0.12, 0.21, 0.47, 0.72, 0.83, 1, 0.85, 0.5, 0.26, 0.2, 0],
          0.54,
        );
        t.restore();
        t.fillStyle = wash(
          h * 0.27,
          h * 0.385,
          "#f5efda00",
          "#eee8d6de",
          "#c9ccab00",
        );
        t.fillRect(0, h * 0.27, w, h * 0.12);
        if (!night) birds(w * 0.512, h * 0.121, h * 0.0007);
        if (["loc.ferry", "loc.summit", "loc.valley"].includes(place)) {
          t.fillStyle = wash(
            h * 0.273,
            h * 0.48,
            "#91ada300",
            "#789891ed",
            "#63837544",
          );
          t.fillRect(0, h * 0.273, w, h * 0.207);
          const { line, at, path, r } = brushes(t, n);
          for (let j = 0; j < 190; j++) {
            const x = r(0, w),
              y = r(0.31, 0.439) * h;
            line(x, y, x + r(3, 64), y, r(0.2, 1.5), "#fff7d892");
          }
          if (place === "loc.ferry")
            at(w * 0.37, h * 0.332, h / 840, () => {
              path("M-73 -16Q-29 1 70 -13L54 -3L-47 1Z", "#352d22");
              line(3, -95, 3, -8, 3, "#382d24");
              path(
                "M5 -90Q67 -36 42 -21L6 -24ZM-1 -68L-34 -26L-2 -19Z",
                "#f5ddac",
              );
              for (let j = 0; j < 5; j++)
                line(7, -28 - j * 10, 43 - j * 5, -24 - j * 11, 1, "#b89666");
              path("M2 -98L-47 -80L2 -84Z", "#9d2a1e");
            });
        }
        if (place === "loc.cavern") {
          const { at, path, r, line } = brushes(t, n + 39);
          at(0, 0, 1, () => {
            t.scale(w / 1000, h / 1000);
            path(
              "M0 476V0H1000V420L937 365L896 207L801 196L762 109L618 82L517 121L465 91L413 144L322 130L262 180L219 159L136 275Z",
              "#172c2c",
            );
            for (let i = 0; i < 230; i++) {
              const x = r(0, 1000),
                y = r(15, 83) + Math.abs(x - 500) * 0.07;
              line(x, 0, x - 24, y, r(2, 20), "#84957b22");
            }
          });
        }
        if (place === "loc.ridge" || place === "loc.summit") {
          t.save();
          t.scale(w / 1000, h / 1000);
          ridge(
            0,
            420,
            1000,
            370,
            place === "loc.ridge" ? "#924a32" : "#4c616b",
            [
              0.56, 0.42, 0.2, 0.18, 0.3, 0.36, 0.16, 0.32, 0.6, 0.85, 0.72,
              0.83,
            ],
            0.83,
          );
          t.restore();
        }
        const light = t.createRadialGradient(
          w * 0.5,
          h * 0.5,
          0,
          w * 0.5,
          h * 0.53,
          h * 0.8,
        );
        light.addColorStop(0, "#fbefd42b");
        light.addColorStop(0.6, "#2a362700");
        light.addColorStop(1, "#15262870");
        t.fillStyle = light;
        t.fillRect(0, 0, w, h);
        paper(t, w, h, 0.3);
      });
    }
    g.drawImage(sky, 0, 0);
  }
  function tree(
    g: Paper,
    x: number,
    y: number,
    k: number,
    n: number,
    bamboo: boolean,
  ) {
    const id = bamboo ? 3 + (n % 3) : n % 7 === 0 ? 2 : n % 2;
    if (!plants.has(id)) plants.set(id, plant(id));
    g.drawImage(plants.get(id)!, x - k * 2.35, y - k * 4.98, k * 4.73, k * 5.5);
  }
  function hall(
    g: Paper,
    x: number,
    y: number,
    k: number,
    school: boolean,
    side: boolean,
  ) {
    const id = Number(school) * 2 + Number(side);
    if (!houses.has(id)) houses.set(id, cottage(school, side));
    g.drawImage(
      houses.get(id)!,
      x - k * 3.32,
      y - k * 3.88,
      k * 6.65,
      k * 4.54,
    );
  }
  return { tree, backdrop, hall };
}
