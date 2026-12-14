import { category } from "../content/goods.ts";
import { R, item } from "../content/data.ts";
import { bag } from "../core/math.ts";
import type { GameSave } from "../content/types.ts";

// A brush silhouette and a second, lighter wash for each inventory template.
const glyphs: Record<string, string> = {
  "item.sword":
    '<path fill="#b68048" d="M12 36L37 6L42 4L41 11L16 39Z"/><path d="M10 29Q13 36 21 40M14 35L6 44" stroke-width="4"/><path d="M16 33L39 8M9 40Q2 35 5 28" stroke="#a33821"/>',
  "item.herb":
    '<path d="M13 44Q18 21 35 6M18 31L9 19" fill="none"/><path fill="#476844" d="M22 29Q25 12 44 15Q35 27 22 29M20 32Q2 31 6 12Q14 14 20 32M25 18Q19 6 34 3Z"/><path fill="#879260" d="M17 37Q28 24 39 30Q29 40 17 37"/><path stroke="#a73f22" stroke-width="3" d="M12 34L20 38"/>',
  "item.coat":
    '<path fill="#48717a" d="M18 5L29 5L45 15L40 28L34 24L37 42Q24 45 11 41L14 24L7 28L3 15Z"/><path stroke="#f2deb5" fill="none" stroke-width="3" d="M17 6L25 16M30 6L18 26M14 26L34 26"/><path d="M14 30L34 29M22 32L20 41M29 31L31 43"/>',
  "item.jade":
    '<path d="M24 17Q10 4 20 3Q27 0 29 8L24 17M24 32V44" stroke="#912e24" fill="none" stroke-width="3"/><circle cx="24" cy="23" r="14" fill="#73a68b"/><circle cx="24" cy="23" r="5" fill="#f9ebd1"/><path d="M13 23Q14 13 23 12" fill="none" stroke="#fef5c5" stroke-width="2"/><path d="M22 36L19 45L29 44L26 36" fill="#a32a1e"/>',
  "item.sash":
    '<path fill="#354644" d="M8 6L25 8L19 25Q-1 35 3 21L10 17ZM27 12L44 10L42 36Q6 51 12 34L27 27Z"/><path stroke="#eed9ae" fill="none" stroke-width="2" d="M9 10L23 12M28 17L43 15M13 38Q30 39 42 32M27 26Q35 20 35 26Q31 29 31 26"/>',
};
export function slots(s: GameSave, selected: string, filter = 0) {
  const items = bag(s).items.filter(
    (v) => !filter || category(v.templateId) === filter,
  );
  return (
    '<div class="slots">' +
    Array.from({ length: R.character.inventorySlots }, (_, i) => {
      const inst = items[i];
      if (!inst) return '<span class="slot" aria-label="空格"></span>';
      const { templateId, instanceId, quantity } = inst,
        worn = Object.values(s.player.equipped).includes(instanceId);
      return (
        '<button class="slot" data-act="slot:' +
        instanceId +
        '" aria-label="第' +
        (i + 1) +
        "格 " +
        item[templateId].name +
        " × " +
        quantity +
        (worn ? " 已裝備" : "") +
        '" aria-pressed="' +
        (selected === instanceId) +
        '"><svg viewBox="0 0 48 48" stroke="#312e25" stroke-width="1.4" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">' +
        (glyphs[templateId] ?? seal(templateId)) +
        "</svg><small>" +
        quantity +
        "</small>" +
        (worn ? "<b>裝</b>" : "") +
        "</button>"
      );
    }).join("") +
    "</div>"
  );
}
function seal(id: string) {
  const n = category(id),
    a = item[id].name.split("·").at(-1)!.replace("《", "");
  return `<path fill="${["", "#604735", "#8b3425", "#396253", "#37455a", "#92672b"][n]}" d="M8 5L41 6L40 43L6 42Z"/><path fill="none" stroke="#e2cb9d" d="M11 8V39H37V9Z"/><text x="24" y="31" font-size="19" text-anchor="middle" stroke="none" fill="#fff2cf">${a[0]}</text>`;
}
