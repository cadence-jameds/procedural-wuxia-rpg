import { exits, itinerary } from "../world/portals.ts";
import { loc } from "../content/data.ts";
import { siteAt } from "../content/gates.ts";
import type { GameSave } from "../content/types.ts";
import { seed, next } from "../core/math.ts";
// Ink coordinates only. No physical world units.
const places: Record<string, number[]> = {
  summit: [272, 61],
  cavern: [147, 118],
  ridge: [395, 98],
  valley: [119, 232],
  market: [245, 213],
  ferry: [378, 212],
  qingxi: [211, 366],
  school: [175, 499],
  bamboo: [316, 416],
  plumhall: [63, 342],
  plumcourt: [109, 430],
  plumwild: [55, 535],
  reedhall: [338, 312],
  reedcourt: [425, 446],
  reedwild: [344, 542],
  tidehall: [494, 298],
  tidecourt: [490, 175],
  tidewild: [515, 54],
};
const pt = (id: string) => places[id.slice(4)];
const key = (a: string, b: string) => [a, b].sort().join("/");
const roads = new Set(
  Object.keys(places).flatMap((k) =>
    exits("loc." + k).map((e) => key("loc." + k, e.id)),
  ),
);
const arcs = new Map<string, string>();
function road(a: string, b: string) {
  const k = a + "/" + b;
  if (!arcs.has(k)) arcs.set(k, curve(a, b));
  return arcs.get(k)!;
}
function curve(a: string, b: string) {
  const [x, y] = pt(a),
    [u, v] = pt(b),
    dx = u - x,
    dy = v - y,
    r = Math.hypot(dx, dy),
    nx = dx / r,
    ny = dy / r;
  const trim = (d: number) =>
    d > 0.35 ? Math.min(40 / d, 48) : d < -0.5 ? 26 : 34;
  const l = trim(ny),
    h = trim(-ny),
    bend = (a < b ? 1 : -1) * Math.min(20, r * 0.13);
  return `M${x + l * nx} ${y + l * ny} C${x + 0.41 * dx - ny * bend} ${y + 0.41 * dy + nx * bend} ${u - 0.45 * dx + ny * bend} ${v - 0.45 * dy - nx * bend} ${u - h * nx} ${v - h * ny}`;
}
const paper = "#f3eddb",
  ink = "#263b36";
function path(d: string, fill = "none", stroke = ink, w = 1.3) {
  return `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`;
}
const repeat = (n: number, f: (i: number) => string) =>
  Array.from({ length: n }, (_, i) => f(i)).join("");
const put = (name: string, x = 0, y = 0, r = 1) =>
  `<use href="#ink-${name}" transform="translate(${x} ${y}) scale(${r})"/>`;
function paint(world: string) {
  let n = seed(world, "atlas");
  const rnd = (v: number) => (n = next(n)) % v;
  const defs: Record<string, string> = {
    crag:
      path(
        "M-34 5Q-22 0 -18 -16L-13 -14L-3 -38L2 -41L10 -25L14 -26Q21 -4 32 4",
        "url(#mist)",
      ) +
      path(
        "M-28 2L-16 -12L-19 -4M-14 -2L-5 -28L0 -36L-4 -17L1 -20L-6 0M4 -4L8 -23L10 -14L14 -16L18 -1",
        "#46585288",
        "none",
      ) +
      repeat(12, (i) =>
        path(
          `M${i * 3 - 19} 1l${rnd(8) - 4} -${rnd(11) + 3}`,
          "none",
          "#45554e88",
          0.8,
        ),
      ),
    pine:
      path("M0 2Q-2 -15 1 -30M-2 -15L-8 -20M0 -11L10 -16") +
      repeat(6, (i) =>
        path(
          `M${-4 - i} ${-28 + i * 4}l${4 + i} -5l${5 + i} 5l-5 -1l-2 2l-4 -2Z`,
          "#28493f",
          "none",
        ),
      ),
    hut:
      path("M-17 5V-9H17V5Z", paper) +
      path("M-23 -8Q-12 -11 -10 -19H10Q13 -10 23 -8Q0 -5 -23 -8", ink) +
      path("M-5 5V-5H5V5M-13 -3h5M8 -3h5", ink),
    reeds: repeat(8, (i) =>
      path(
        `M0 0q${i - 4} -15 ${i * 3 - 11} -${rnd(10) + 12}l1 -4`,
        "none",
        "#706231",
      ),
    ),
    bamboo: repeat(
      4,
      (i) =>
        `<g transform="translate(${i * 6 - 10} 4) rotate(${i * 9 - 13})">` +
        path("M0 0V-30M-2 -12H2M-2 -22H2", "none", "#1a4334", 2) +
        path(
          "M0 -10q-12 2 -12 7M0 -14q9 -7 12 -1M0 -21q-9 -7 -11 -3M0 -29l6 -7l-2 7M0 -19l9 -6l-3 5",
          "#285745",
        ) +
        "</g>",
    ),
    hall:
      put("hut", 0, -12, 0.84) +
      put("hut") +
      path("M-25 5H25M-20 9H20M-12 -6V4M12 -6V4"),
    pool:
      path("M-34 0Q-14 -10 11 -6T31 4Q5 12 -34 0", "#75a29a", "#577d76") +
      path("M-22 0h18M3 3h16M5 -2h9", "none", paper),
  };
  const river =
    "M292 54C227 146 398 131 395 207S529 252 468 353S508 480 566 468M397 193Q340 256 301 260T219 314Q174 365 248 424T245 607";
  const range = (x: number, y: number, count: number, k: number) =>
    `<g opacity=".77">${repeat(count, (i) => put("crag", x + i * 27, y + rnd(37), k * (0.58 + rnd(80) / 100)))}</g>`;
  return `<defs><linearGradient id="mist" x2="0" y2="1"><stop stop-color="#25484a"/><stop offset="1" stop-color="#e4e0c7" stop-opacity=".1"/></linearGradient>${Object.entries(
    defs,
  )
    .map(([k, d]) => `<g id="ink-${k}">${d}</g>`)
    .join("")}</defs>
 <rect width="560" height="610" fill="${paper}"/>
 ${range(25, 15, 17, 2.13) + range(-13, 312, 3, 2.15) + range(475, 485, 5, 1.62)}
 ${range(8, 47, 21, 1.37) + range(-7, 170, 5, 1.6) + range(8, 275, 3, 1.3) + range(-4, 483, 4, 1.8) + range(84, 580, 7, 1.1) + range(403, 552, 6, 1.85) + range(265, 137, 4, 0.77)}
 ${path(river, "none", "#508f91a0", 17) + path(river, "none", "#ece9ce", 1)}
 ${put("pool", 281, 58, 1.83) + put("pool", 479, 337, 2) + put("pool", 406, 471, 1.6)}
 ${repeat(90, (i) => {
   const [x, y] = [
     [117, 168],
     [185, 307],
     [54, 563],
     [248, 503],
     [447, 263],
     [511, 394],
     [313, 485],
     [40, 202],
     [449, 580],
   ][i % 9];
   return put(
     i % 9 === 6 ? "reeds" : "pine",
     x + rnd(49) - 22,
     y + rnd(35),
     0.33 + rnd(53) / 100,
   );
 })}
 ${path("M197 327Q217 313 237 325L236 330Q218 320 197 332Z", "#a48358")}
 ${repeat(100, () => path(`M${rnd(550)} ${rnd(610)}q6 -2 ${rnd(22)} 0`, "none", "#6b695822", 0.9))}
 <g fill="#56482e" font-size="15" letter-spacing="6"><text x="17" y="44" writing-mode="tb">青溪山河圖</text><rect x="10" y="151" width="14" height="16" fill="#a53522"/><text x="510" y="578">北↑</text></g>`;
}
function icon(k: string) {
  const c = put("crag", 0, 3, 0.78),
    h = put("hall"),
    pond = put("pool"),
    hut = put("hut");
  return (
    {
      summit: c + pond,
      ridge: c + put("pine", 16, 5, 0.65),
      cavern: c + path("M-11 4Q-7 -20 4 -14L12 4Z", ink),
      valley:
        put("crag", -13, 0, 0.61) +
        put("crag", 17, 1, 0.71) +
        put("reeds", 0, 7, 0.72),
      market:
        path("M-27 6V-12H27V6H6V-3Q0 -11 -6 -3V6Z", "#96846a") +
        put("hut", 0, -14, 0.82) +
        path("M-27 -15h54M-24 -9h14M10 -9h14"),
      qingxi:
        put("hut", -12, -4, 0.8) +
        put("hut", 11, 3, 0.72) +
        put("pine", 23, 3, 0.69),
      school: h + path("M-24 5v-34l-11 5l11 4", "#9c3824"),
      bamboo: put("bamboo") + put("bamboo", 17, 5, 0.61),
      ferry:
        pond +
        path("M-26 -5Q0 1 25 -5L17 4H-17Z", ink) +
        path("M-4 -7V-31Q-2 -15 16 -10Z", paper),
      tidehall: pond + path("M-14 2V-10M12 2V-10") + put("hut", 0, -11),
      tidecourt: pond + put("hall", 0, -3, 0.79),
      tidewild: c + path("M-14 -11l-5 21M-10 -9l-3 19", "none", "#fdfbed", 3),
      reedhall: put("reeds", -20, 4) + hut,
      reedcourt: pond + put("reeds", 15, 1),
      reedwild:
        put("reeds", -12, 4) +
        put("reeds", 9, 1, 1.4) +
        put("reeds", 18, 5, 0.76),
      plumhall: put("hut", -18, 4, 0.62) + put("hut", 18, 4, 0.62) + h,
      plumcourt:
        hut +
        path("M16 4l4 -25l8 -5M20 -18l-6 -10") +
        [-1, 0, 1]
          .map(
            (i) =>
              `<circle cx="${21 + 7 * i}" cy="${-25 + 3 * i}" r="4" fill="#ae513e"/>`,
          )
          .join(""),
      plumwild: c + path("M-9 -17L1 -29L8 -16L3 -19L-4 -15Z", "white", "none"),
    } as Record<string, string>
  )[k];
}
let background = "",
  world = "";
import { objective, current } from "../sim/errand.ts";
export function diagram(s: GameSave, goal = s.book!.destination) {
  const duty = objective(s),
    m = current(s);
  goal ??= duty?.place;
  if (!background || world !== s.worldSeed)
    background = paint((world = s.worldSeed));
  const here = s.player.locationId,
    known = (id: string) => !siteAt(id) || s.book!.gates!.seen.includes(id);
  const route = [here, ...(goal ? itinerary(here, goal).map((t) => t.id) : [])];
  const track = new Map(
    route.slice(1).map((id, i) => [key(route[i], id), [route[i], id]]),
  );
  return `<svg class="atlas" viewBox="0 0 560 610" aria-label="青溪山河圖"><defs><marker id="arrow" markerWidth="11" markerHeight="11" markerUnits="userSpaceOnUse" refX="10" refY="5.5" orient="auto"><path d="M0 0L11 5.5L0 11L2 5.5Z" fill="#ab6600"/></marker></defs>${background}
 <g class="roads" pointer-events="none">${Array.from(roads, (id) => {
   const [a, b] = track.get(id) ?? id.split("/");
   return `<path class="${track.has(id) ? "chosen" : known(a) && known(b) ? "road" : "unknown"}" data-edge="${id}" d="${road(a, b)}"/>`;
 }).join("")}</g>
 ${Object.entries(places)
   .map(([k, [x, y]]) => {
     const id = "loc." + k,
       open = known(id),
       label = open || siteAt(id)?.from === here ? loc[id].name : "未探";
     return `<g data-dest="${id}" role="button" tabindex="0" aria-label="${label}" transform="translate(${x} ${y})"><rect x="-39" y="-38" width="79" height="80" fill="transparent"/>
 ${open ? icon(k) : '<ellipse rx="40" ry="29" fill="#ebdfc5" opacity=".82"/><path d="M-19 0q5 -8 13 -5q4 -16 15 -5q9 -2 12 10Z" fill="#b9b59f"/>'}
 ${id === here || goal === id ? `<circle r="30" cy="-8" fill="none" stroke="${here === id ? "#b32a18" : "#c98a0e"}" stroke-width="4"/><path d="M-7 -47h14L0 -35Z" fill="${here === id ? "#b32a18" : "#c98a0e"}"/>` : ""}
 ${id === here ? '<g transform="translate(-24,-22)"><rect x="-10" y="-15" width="21" height="33" fill="#a83122" stroke="#fff2d3"/><path fill="#fff5da" d="M-9 -6L0 -13L9 -6H3L1 -2L8 10L1 8L-2 15L-4 8L-9 10L-3 -2L-4 -6Z"/></g>' : ""}
 ${duty?.place === id ? `<g transform="translate(30,-27)"><circle r="13" fill="#87391e"/><text style="fill:#fff4dc;font-size:16px" text-anchor="middle" y="6">${m?.done ? "交" : m?.paused ? "護" : m?.n === 3 ? "採" : m?.n === 7 ? "追" : "查"}</text></g>` : ""}
 <text y="32" text-anchor="middle" style="fill:${id === here ? "#9c2618" : open ? "#202c25" : "#726751"}">${label}</text></g>`;
   })
   .join("")}</svg>`;
}
// Keep just the current sheet. Never reuse a route after travel, discovery or a change of errand.
let cache: { key: string; node: SVGSVGElement } | undefined;
export function sheet(s: GameSave) {
  const m = current(s);
  const key = JSON.stringify([
    s.worldSeed,
    s.player.locationId,
    s.book?.destination,
    s.book?.gates?.seen,
    objective(s)?.place,
    m?.done,
    m?.paused,
    m?.n,
  ]);
  if (!cache || cache.key !== key) {
    const paper = document.createElement("template");
    paper.innerHTML = diagram(s);
    cache = { key, node: paper.content.firstElementChild as SVGSVGElement };
  }
  cache.node.setAttribute("viewBox", "0 0 560 610");
  return cache.node;
}
export function controls(
  svg: SVGSVGElement,
  here: string,
  pick: (id: string) => void,
) {
  let z = 1,
    x = 280,
    y = 305,
    moved = false;
  function draw() {
    const w = 560 / z,
      h = 610 / z;
    x = Math.max(w / 2, Math.min(560 - w / 2, x));
    y = Math.max(h / 2, Math.min(610 - h / 2, y));
    svg.setAttribute("viewBox", [x - w / 2, y - h / 2, w, h].join(" "));
  }
  function scale(f: number, cx: number, cy: number) {
    const box = svg.getBoundingClientRect(),
      ratio = Math.min(box.width / 560, box.height / 610),
      old = z;
    z = Math.max(1, Math.min(4, z * f));
    x += ((cx - box.x - box.width / 2) * (1 / old - 1 / z)) / ratio;
    y += ((cy - box.y - box.height / 2) * (1 / old - 1 / z)) / ratio;
    draw();
  }
  svg.onwheel = (e) => {
    e.preventDefault();
    scale(Math.exp(-0.0016 * e.deltaY), e.clientX, e.clientY);
  };
  const fingers = new Map<number, PointerEvent>();
  function gesture() {
    const [a, b = a] = fingers.values();
    return {
      x: (a.clientX + b.clientX) / 2,
      y: (a.clientY + b.clientY) / 2,
      d: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY),
    };
  }
  let dest = "";
  svg.onpointerdown = (e) => {
    if (!fingers.size) {
      moved = false;
      dest =
        (e.target as Element)
          .closest("[data-dest]")
          ?.getAttribute("data-dest") ?? "";
    } else moved = true;
    fingers.set(e.pointerId, e);
    svg.setPointerCapture(e.pointerId);
  };
  svg.onpointermove = (e) => {
    if (!fingers.has(e.pointerId)) return;
    const a = gesture();
    fingers.set(e.pointerId, e);
    const b = gesture(),
      box = svg.getBoundingClientRect(),
      r = Math.min(box.width / 560, box.height / 610) * z;
    if (!moved && Math.hypot(a.x - b.x, a.y - b.y) < 5) {
      fingers.set(
        e.pointerId,
        new PointerEvent("pointermove", { clientX: a.x, clientY: a.y }),
      );
      return;
    }
    moved = true;
    x += (a.x - b.x) / r;
    y += (a.y - b.y) / r;
    scale(a.d && b.d ? b.d / a.d : 1, b.x, b.y);
  };
  svg.onpointercancel = (e) => {
    moved = true;
    fingers.delete(e.pointerId);
  };
  svg.onpointerup = (e) => {
    fingers.delete(e.pointerId);
    if (!moved && dest) pick(dest);
  };
  svg.onkeydown = (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      const id = (e.target as Element).getAttribute("data-dest");
      if (id) pick(id);
    }
  };
  return (key: string) => {
    if (key === "here") {
      z = 2;
      [x, y] = pt(here);
    } else if (key === "all" || key === "reset") {
      z = 1;
    } else z = Math.min(4, Math.max(1, z * (key === "in" ? 1.45 : 1 / 1.45)));
    draw();
  };
}

// Survey contours are offsets of the walkable boundary. No invented waypoints.
export function surveyPaper(id: string, coast: number[][], k: number) {
  const points = coast
    .map(([x, y]) => [200 + x * k, 200 + y * k].join(","))
    .join(" ");
  const lines = repeat(
    4,
    (i) =>
      `<use href="#shore" transform="translate(200 200) scale(${1 + i * 0.04}) translate(-200 -200)" fill="none" stroke="#856940" opacity="${0.56 - i * 0.13}"/>`,
  );
  return `<defs>
 <polygon id="shore" points="${points}"/>
 <pattern id="mesh" width="${10 * k}" height="${10 * k}" patternUnits="userSpaceOnUse" x="200" y="200"><path d="M${10 * k} 0H0V${10 * k}" fill="none" stroke="#6b6b4750"/></pattern>
 <radialGradient id="wash"><stop stop-color="#fffae9"/><stop offset=".84" stop-color="#ede0bf"/><stop offset="1" stop-color="#d6c091"/></radialGradient>
 </defs><rect width="400" height="400" fill="#dfe4d8"/>
 ${repeat(60, (i) => path(`M${(i * 131) % 380} ${(i * 63) % 398}q5 -3 12 0t9 0`, "none", "#6b938545"))}
 ${lines}<use href="#shore" fill="url(#wash)"/><use href="#shore" fill="url(#mesh)"/>
 <g stroke="#725936" fill="none"><path d="M20 363v8h${10 * k}v-8m-${k * 5} 8v-6"/><circle cx="356" cy="62" r="15"/><path d="M356 37l6 26 -6 18 -6 -18Z" fill="#99402d"/></g>
 <g class="legend"><text x="356" y="30">北</text><text x="${20 + 5 * k}" y="391">十公尺</text><text x="34" y="22" writing-mode="tb">${loc[id].name}</text></g>`;
}
