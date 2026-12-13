import { exits, itinerary } from "../world/portals.ts";
import { loc } from "../content/data.ts";
import { siteAt } from "../content/gates.ts";
import type { GameSave } from "../content/types.ts";

const rows = [
  ["cavern", "summit", "ridge"],
  ["valley", "market", "ferry"],
  ["school", "qingxi", "bamboo"],
  ["plumhall", "reedhall", "tidehall"],
  ["plumcourt", "reedcourt", "tidecourt"],
  ["plumwild", "reedwild", "tidewild"],
];
const points = Object.fromEntries(
  rows.flatMap((row, j) =>
    row.map((key, i) => ["loc." + key, { x: 66 + 124 * i, y: 22 + 66 * j }]),
  ),
);
const key = (a: string, b: string) => [a, b].sort().join("/");
const roads = new Set(
  Object.keys(points).flatMap((a) => exits(a).map((b) => key(a, b.id))),
);

// Use the margins and the two gutters as channels. Reverse the geometry too,
// so the arrow always points towards the next portal, including on return.
function path(a: string, b: string): string {
  const u = points[a],
    v = points[b];
  if (u.y === v.y) {
    const sign = Math.sign(v.x - u.x);
    if (key(a, b) === key("loc.qingxi", "loc.bamboo"))
      return (
        "M" +
        (u.x + sign * 12) +
        " " +
        u.y +
        " H" +
        (251 - sign * 7) +
        " M" +
        (251 + sign * 7) +
        " " +
        u.y +
        " H" +
        (v.x - sign * 12)
      );
    return "M" + (u.x + sign * 12) + " " + u.y + " H" + (v.x - sign * 12);
  }
  const reverse = u.y > v.y,
    top = reverse ? v : u,
    bottom = reverse ? u : v;
  const side =
    top.x > 190 || key(a, b) === key("loc.market", "loc.reedhall") ? 1 : -1;
  const x = top.x,
    y = top.y,
    z = bottom.y;
  const gutter = x + side * (z - y > 66 ? 61 : 51);
  const start = [x + side * 8, y + 7],
    end = [x + side * 8, z - 7];
  const mid = [
    [gutter, y + 9],
    [gutter, y + 10],
    [gutter, y + 24],
    [gutter, z - 22],
    [gutter, z - 11],
    [gutter, z - 10],
  ];
  if (reverse) mid.reverse();
  return (
    "M" +
    (reverse ? end : start) +
    " C" +
    mid.slice(0, 3).join(" ") +
    " L" +
    mid[3] +
    " C" +
    mid.slice(4).join(" ") +
    " " +
    (reverse ? start : end)
  );
}
export function diagram(s: GameSave) {
  const g = s.book!.gates!,
    here = s.player.locationId,
    goal = s.book!.destination;
  const known = (id: string) => !siteAt(id) || g.seen.includes(id);
  const route = [here, ...(goal ? itinerary(here, goal).map((t) => t.id) : [])];
  const track = new Map(
    route.slice(1).map((id, i) => [key(route[i], id), [route[i], id]]),
  );
  const lines = Array.from(roads, (id) => {
    const [a, b] = track.get(id) ?? id.split("/");
    const mode = track.has(id)
      ? "chosen"
      : known(a) && known(b)
        ? "road"
        : "unknown";
    return (
      '<path class="' +
      mode +
      '" data-edge="' +
      id +
      '" d="' +
      path(a, b) +
      '"/>'
    );
  }).join("");
  const nodes = Object.entries(points)
    .map(([id, { x, y }]) => {
      const t = siteAt(id),
        open = known(id),
        done = t?.relics.every((r) => g.found.includes(r.id));
      const label = open || t?.from === here ? loc[id].name : "未探";
      const color =
        here === id
          ? "#a3301e"
          : goal === id
            ? "#946309"
            : open
              ? "#244d44"
              : "#8a7e68";
      return (
        '<g data-dest="' +
        id +
        '" transform="translate(' +
        x +
        " " +
        y +
        ')"><rect x="-52" y="-16" width="104" height="54" fill="transparent"/><circle r="10" stroke="' +
        color +
        '" fill="#fbf2dc"/><circle r="' +
        (here === id ? 8 : 5) +
        '" fill="' +
        color +
        '"/><text text-anchor="middle" y="30">' +
        label +
        (done ? "印" : "") +
        "</text></g>"
      );
    })
    .join("");
  return (
    '<div class="atlasKey"><b>所在 · ' +
    loc[here].name +
    "</b>　" +
    (goal
      ? "引路至" + loc[goal].name + " · 餘 " + (route.length - 1) + " 站"
      : "點地名引路") +
    '</div><svg class="atlas" viewBox="0 0 380 396" aria-label="十八區輿圖"><defs><marker id="arrow" markerWidth="11" markerHeight="11" markerUnits="userSpaceOnUse" refX="10" refY="5.5" orient="auto"><path d="M0 0L11 5.5L0 11L2 5.5Z" fill="#a86600"/></marker></defs><g class="roads" pointer-events="none">' +
    lines +
    "</g>" +
    nodes +
    '</svg><div class="atlasKey"><i></i>通路　<i></i>未探　<i></i>引路</div>'
  );
}
