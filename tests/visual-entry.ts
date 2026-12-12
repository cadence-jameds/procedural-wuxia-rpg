import { scene } from "../src/presentation/scene.ts";
import { create } from "../src/core/math.ts";
import { command, step } from "../src/sim/game.ts";
import { canonical } from "../src/persistence/save.ts";
import type { FightEvent } from "../src/content/types.ts";
const root = document.querySelector("main")!;
const view = scene(root);
export function replay(hz: number) {
  view.reset();
  const state = create("江遙", "qingxi-e2e", 0),
    events: FightEvent[] = [];
  let balance = 0,
    frames = 0,
    now = 0;
  // Time scheduling is synthetic. Rendering consumes the real battle and its events.
  while (state.activeTick < 1500) {
    balance += 20;
    now += 1000 / hz;
    while (balance >= hz && state.activeTick < 1500) {
      balance -= hz;
      const commands =
        state.activeTick === 0
          ? [command(state, { type: "MoveTo", xMm: 200000, zMm: 0 })]
          : state.activeTick === 1150
            ? [
                command(state, {
                  type: "StartCombat",
                  targetId: "npc.bandit",
                  mode: "fight",
                  confirmHostile: false,
                }),
              ]
            : [];
      const result = step(state, commands);
      if (result.errors.length) throw Error(result.errors.join());
      events.push(...result.events);
      view.receive(result.events, now);
    }
    if (state.activeCombat) {
      view.render(state, now);
      frames++;
    }
  }
  return {
    state: canonical([state, events]),
    frames,
    backend: root.querySelectorAll("canvas")[1].dataset.backend,
  };
}
