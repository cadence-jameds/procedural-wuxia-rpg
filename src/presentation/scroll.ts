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
    next = control("more", "下一段"),
    follow = control("latest", "最新"),
    fold = control("fold", "收起");
  let battle = "",
    since = 0,
    last = "",
    finished = false,
    reading = false,
    live = false;
  // The paper stays put by default. Count even a partly visible last line.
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
    next.textContent = behind ? "下一段 +" + behind : "下一段";
    follow.textContent = live && !finished ? "停捲" : "最新";
  }
  function bottom() {
    list.scrollTop = list.scrollHeight;
    sync();
  }
  function reset() {
    battle = last = "";
    finished = reading = live = false;
    game.classList.remove("reading", "enlarged");
    follow.hidden = fold.hidden = larger.hidden = next.hidden = true;
    larger.textContent = "放大";
    list.removeAttribute("role");
    list.replaceChildren();
  }
  follow.onclick = () => {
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
    live = false;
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
    if (list.scrollHeight - list.scrollTop - list.clientHeight > 8)
      live = false;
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
    if (!handset.matches) {
      if (reading) reset();
      return false;
    }
    if (b && b.battleId !== battle) {
      reset();
      battle = b.battleId;
      since = b.startedTick;
      game.classList.add("reading");
      reading = true;
      follow.hidden = larger.hidden = next.hidden = false;
      list.setAttribute("role", "log");
      row(
        s.player.name +
          "與" +
          s.actors[b.actorIds[1]].name +
          (b.mode === "spar" ? "抱拳拆招。" : "短兵相接！"),
      );
    }
    if (!reading) return false;
    if (!b && finished) return true;
    const id = s.journal.at(-1)?.id ?? "";
    if (last !== id || !b) {
      const start = last ? s.journal.findIndex((e) => e.id === last) + 1 : 0;
      for (const entry of s.journal.slice(start))
        if (
          entry.category === "combat" &&
          entry.activeTick != null &&
          entry.activeTick >= since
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
    reset,
    close() {
      if (finished) reset();
    },
  };
}
