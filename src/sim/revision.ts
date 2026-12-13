import { sites, trialHealth } from "../content/gates.ts";
import { stats } from "../core/math.ts";
import type { GameSave } from "../content/types.ts";
import { speed } from "./study.ts";
// Input has already settled using the source save's rules. In-flight fights
// keep their edition until the combat tick commits the outcome.
export function activateRC2(s: GameSave) {
  const v = s.book?.study;
  if (!v || s.activeCombat || v.edition === 2) return s;
  v.edition = 2;
  if (s.book?.stories)
    for (const t of sites)
      if (trialHealth[t.id]) {
        const boss = s.actors[t.npcIds[1]];
        boss.hp = stats(s, boss).hp;
      }
  const a = s.offlineActivity;
  if (a?.targetArtId)
    a.rateMilliPerSec = Math.floor(speed(s, a.targetArtId) / 100);
  return s;
}
