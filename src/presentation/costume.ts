import { seed } from "../core/math.ts";
import { faculty, grade, house } from "../sim/school.ts";
import { foes51 } from "../sim/wild.ts";
import type { GameSave } from "../content/types.ts";
export function wardrobe(s: GameSave, id: string) {
  const n = seed(s.worldSeed, id, "costume"),
    self = id === s.player.id;
  const halls = s.book?.river?.halls;
  const member =
    halls?.findIndex(
      (f) => f.leader === id || f.bench.some((b) => b.id === id),
    ) ?? -1;
  const clan = self
    ? house(s)
    : member >= 0
      ? member
      : ["tide", "reed", "plum"].findIndex((c) => id.includes(c));
  const f = halls?.[clan],
    role = f?.bench.find((b) => b.id === id)?.job;
  const rank =
    clan < 0
      ? 0
      : f?.leader === id
        ? 9
        : self && f
          ? grade(f)
          : role
            ? ["弟子", "親傳弟子", "執事", "長老"].indexOf(role) + 2
            : ([3, 4, 5, 6, 8, 8][faculty(clan).indexOf(id)] ?? 2);
  const a = s.actors[id],
    name = a?.name ?? foes51.find((t) => t.id === id)?.name ?? "";
  const elder =
    !self &&
    ((rank >= 5 && !/弟子|藥童/.test(name)) ||
      /master|wild.n3[345]|cavern/.test(id));
  const beard = elder && !/姑|晴|素|苒/.test(name);
  const trade = self
    ? ""
    : /herbalist|valley/.test(id) || /藥童|郎中/.test(name)
      ? "藥簍"
      : /ferryman|ferry/.test(id) || /船工/.test(name)
        ? "竹篙"
        : /merchant|market/.test(id)
          ? "算袋"
          : /porter/.test(id)
            ? "扁擔"
            : /villager/.test(id)
              ? "竹簍"
              : /匪|賊|盜|紅巾|嶺頭刀/.test(name)
                ? "短刀"
                : a?.equipped.weapon
                  ? "劍鞘"
                  : /客|浪人|抱甕/.test(name)
                    ? "酒壺"
                    : "";
  const chief = rank === 9,
    champ = f?.champ === id;
  const coat =
    (chief ? [0x173859, 0x173e32, 0xeeeaff] : [0x245a79, 0x38604c, 0xe2e5ed])[
      clan
    ] ??
    {
      "": undefined,
      劍鞘: undefined,
      扁擔: undefined,
      酒壺: undefined,
      藥簍: 0x30796f,
      算袋: 0x833c2e,
      竹篙: 0x856538,
      短刀: 0x653328,
      竹簍: 0x886649,
    }[trade] ??
    (elder ? 0x556875 : undefined);
  const trim =
    rank >= 5 || champ
      ? 0xe7bc6c
      : ([0x92dbdf, 0xf0daac, 0xba354f][clan] ?? (elder ? 0xb6aba4 : 0xdeb674));
  return {
    clan,
    rank,
    n,
    elder,
    beard,
    trade,
    coat,
    self,
    trim,
    champ,
    chief,
    belt: [0x2152a6, 0xcaad77, 0xa2a2b7][clan],
  };
}
