import type { GameSave } from "../content/types.ts";

// Same breakpoint as the phone HUD, including landscape phones.
export const handset = matchMedia(
  "(max-width:760px), (max-height:540px) and (max-width:1024px)",
);
export function battleScroll(game: HTMLElement) {
  const root = game.querySelector<HTMLElement>("#log")!,
    list = root.querySelector("div")!;
  function control(cls: string, text: string) {
    const el = document.createElement("button");
    el.className = cls;
    el.textContent = text;
    el.hidden = true;
    root.append(el);
    return el;
  }
  const larger = control("larger", "放大"),
    pace = control("pace", "停捲"),
    next = control("more", "下一段"),
    follow = control("latest", "最新"),
    fold = control("fold", "收起");
  let battle = "",
    since = 0,
    last = "",
    finished = false,
    reading = false,
    live = false,
    slow = false,
    elapsed = 0;
  // Timed reading only advances the paper, never the combat clock.
  function advance(ms: number) {
    if (!reading || !slow || next.disabled) {
      elapsed = 0;
      return;
    }
    elapsed += Math.min(ms, 250);
    if (elapsed < 3000) return;
    const top = list.scrollTop;
    const first = Array.from(
      list.children as HTMLCollectionOf<HTMLElement>,
    ).find((p) => p.offsetTop + p.offsetHeight > top + 5);
    if (!first) return;
    const delay = Math.min(
      7000,
      Math.max(3000, (first.textContent?.length ?? 0) * 125),
    );
    if (elapsed < delay) return;
    elapsed = 0;
    // Keep context on short landscape screens and with enlarged text.
    const after = first.nextElementSibling as HTMLElement | null;
    list.scrollTop = Math.min(
      after ? after.offsetTop - 4 : list.scrollHeight,
      top + Math.max(24, list.clientHeight - 32),
    );
    sync();
  }
  function hold() {
    manual = true;
    slow = live = false;
    elapsed = 0;
    sync();
  }
  // Tapping text and downward wheel events at the bottom must not detach.
  // Only an actual upward scroll leaves follow mode.
  let previous = 0,
    manual = false;
  list.addEventListener(
    "wheel",
    (e) => {
      if (e.deltaY < 0) hold();
    },
    { passive: true },
  );
  list.addEventListener(
    "touchmove",
    () => {
      if (slow) hold();
    },
    { passive: true },
  );
  pace.onclick = () => {
    manual = false;
    slow = !slow;
    live = false;
    elapsed = 0;
    sync();
  };
  function sync() {
    if (!reading) return;
    const edge = list.scrollTop + list.clientHeight;
    let behind = 0;
    for (
      let p = list.lastElementChild as HTMLElement | null;
      p && p.offsetTop + p.offsetHeight > edge + 1;
      p = p.previousElementSibling as HTMLElement | null
    )
      behind++;
    next.disabled = !behind;
    pace.textContent = slow ? "停捲" : "慢讀";
    pace.setAttribute("aria-pressed", String(slow));
    follow.textContent = live && !finished ? "停追" : "最新";
  }
  function bottom() {
    list.scrollTop = list.scrollHeight;
    previous = list.scrollTop;
    sync();
  }
  function reset() {
    previous = 0;
    manual = false;
    battle = last = "";
    finished = reading = live = slow = false;
    elapsed = 0;
    game.classList.remove("reading", "enlarged");
    pace.hidden =
      follow.hidden =
      fold.hidden =
      larger.hidden =
      next.hidden =
        true;
    larger.textContent = "放大";
    list.removeAttribute("role");
    list.replaceChildren();
  }
  follow.onclick = () => {
    slow = false;
    manual = false;
    live = !live || finished;
    if (live) bottom();
    else sync();
  };
  fold.onclick = reset;
  larger.onclick = () => {
    larger.textContent = game.classList.toggle("enlarged") ? "縮小" : "放大";
    if (live) bottom();
    else sync();
  };
  next.onclick = () => {
    hold();
    manual = false;
    // Bring the first unfinished line to the top, never skip a long entry.
    const end = list.scrollTop + list.clientHeight;
    const cut = Array.from(list.children as HTMLCollectionOf<HTMLElement>).find(
      (p) => p.offsetTop + p.offsetHeight > end + 1,
    );
    if (cut)
      list.scrollTop =
        cut.offsetTop > list.scrollTop + 8 ? cut.offsetTop - 4 : end - 32;
    sync();
  };
  list.onscroll = () => {
    if (!reading) return;
    const remaining = list.scrollHeight - list.scrollTop - list.clientHeight;
    if (live && remaining > 8 && list.scrollTop < previous) hold();
    if (manual && remaining <= 2 && list.scrollTop > previous) {
      live = true;
      manual = false;
    }
    previous = list.scrollTop;
    sync();
  };
  new ResizeObserver(() => {
    if (reading) {
      if (live) bottom();
      else sync();
    }
  }).observe(list);
  function row(text: string) {
    const p = document.createElement("p");
    for (const part of text.split(/(「[^」]+」|〔[^〕]+〕|【[^】]+】)/u)) {
      if (!part) continue;
      if (!"「〔【".includes(part[0])) p.append(part);
      else {
        const mark = document.createElement("b");
        mark.textContent = part;
        mark.className = part.startsWith("「")
          ? "cast"
          : /命中|會心/.test(part)
            ? "wound"
            : "guard";
        p.append(mark);
      }
    }
    list.append(p);
  }
  function show(s: GameSave) {
    const b = s.activeCombat;
    if (b && b.battleId !== battle) {
      reset();
      battle = b.battleId;
      since = b.startedTick;
      game.classList.add("reading");
      reading = live = true;
      sync();
      pace.hidden = follow.hidden = larger.hidden = next.hidden = false;
      list.setAttribute("role", "log");
      row(
        s.player.name +
          "與" +
          s.actors[b.actorIds[1]].name +
          (s.book?.river?.duel && s.book.river.duel.mode !== "spar"
            ? "相對而立，衣袂無風自動。"
            : b.mode === "spar"
              ? "抱拳拆招。"
              : "短兵相接！"),
      );
    }
    if (!reading) return false;
    if (!b && finished) return true;
    const id = s.journal.at(-1)?.id ?? "";
    if (last !== id || !b) {
      // An input scroll can land before the browser dispatches its scroll event.
      if (
        live &&
        list.scrollTop < previous - 2 &&
        list.scrollHeight - list.clientHeight - list.scrollTop > 8
      )
        hold();
      const start = last ? s.journal.findIndex((e) => e.id === last) + 1 : 0;
      for (const entry of s.journal.slice(start))
        if (
          entry.category === "combat" &&
          entry.activeTick != null &&
          entry.activeTick >= since &&
          (!entry.params.battle || entry.params.battle === battle)
        )
          row(String(entry.params.text));
      last = id;
      if (!b) {
        finished = true;
        fold.hidden = false;
      }
      if (live) bottom();
      else sync();
    }
    return true;
  }
  return {
    show,
    advance,
    reset,
    close() {
      if (finished) reset();
    },
  };
}
