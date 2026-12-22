import type { GameSave } from "../content/types.ts";
import { art } from "../content/data.ts";
import { clans } from "../content/north.ts";
import { family } from "../content/scrolls.ts";
import { faculty } from "../sim/school.ts";
import { role, trial } from "../sim/rivals.ts";
import { estimate } from "../sim/peers.ts";

export function scout(s: GameSave, id: string) {
  const a = s.actors[id];
  if (!a?.loadout.external || !s.book?.river) return "";
  const f = family(a.loadout.external),
    c = clans.find((_, i) => faculty(i).includes(id) || trial(id) === i);
  const arts = Object.values(a.loadout)
    .filter((k) => k && a.arts[k])
    .map((k) => art[k!].name + " " + a.arts[k!].level);
  const risk = [
    "蓄浪反震，宜備破招",
    "連劍追身，宜加強招架",
    "寒氣封招，留心回氣",
    "近身拆招，備足傷藥",
  ][f];
  return `<details><summary>${a.name} · ${role(s, id)} · ${estimate(s, id)}</summary>${c?.name ?? "江湖散人"}　${risk}。<br>${arts.join("、")}<br>氣血 ${a.hp}　內力 ${a.mp}</details>`;
}
