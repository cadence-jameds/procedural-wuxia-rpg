import { seed } from "../core/math.ts";
import { faculty, grade, house } from "../sim/school.ts";
import type { GameSave } from "../content/types.ts";
export function wardrobe(s: GameSave, id: string) {
  const n = seed(s.worldSeed, id, "costume"),
    self = id === s.player.id;
  const clan = self
    ? house(s)
    : ["tide", "reed", "plum"].findIndex((c) => id.includes(c));
  const f = s.book?.river?.halls[clan];
  const rank =
    clan < 0
      ? 0
      : f?.leader === id
        ? 9
        : self && f
          ? grade(f)
          : Math.max(1, faculty(clan).indexOf(id) + 2);
  const name = s.actors[id]?.name ?? "";
  const elder =
    !self &&
    ((rank >= 5 && !/弟子|藥童/.test(name)) ||
      /master|wild.n3[45]|cavern/.test(id));
  const beard = elder && !/姑|晴|素|苒/.test(name) && id !== "wild.n35";
  const trade =
    /herbalist|valley/.test(id) || /藥童/.test(name)
      ? "藥簍"
      : /ferryman|ferry/.test(id) || /船工/.test(name)
        ? "竹篙"
        : /merchant|market/.test(id)
          ? "算袋"
          : /porter/.test(id)
            ? "扁擔"
            : /villager/.test(id)
              ? "竹簍"
              : "";
  const coat =
    [0x0c6463, 0x527759, 0xd7e8ee][clan] ?? (elder ? 0x556875 : undefined);
  return {
    clan,
    rank,
    n,
    elder,
    beard,
    trade,
    coat,
    self,
    trim: [0x71d6be, 0xedc685, 0xbf3658][clan] ?? (elder ? 0xb6aba4 : 0xdeb674),
  };
}
