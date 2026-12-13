import { item, R } from "../content/data.ts";
import { bag } from "../core/math.ts";
import type { GameSave } from "../content/types.ts";
export function give(s: GameSave, id: string, count: number) {
  const b = bag(s),
    cap = item[id].stackCap;
  const stacks = b.items.filter((x) => x.templateId === id && x.quantity < cap);
  if (
    count >
    stacks.reduce((n, x) => n + cap - x.quantity, 0) +
      (R.character.inventorySlots - b.items.length) * cap
  )
    return false;
  for (const x of stacks) {
    const add = Math.min(count, cap - x.quantity);
    count -= add;
    x.quantity += add;
  }
  while (count > 0) {
    const quantity = Math.min(count, cap);
    b.items.push({
      instanceId: "inst." + s.nextGlobalEventSeq++,
      templateId: id,
      quantity,
      rolledModifiers: {},
      boundFlag: false,
    });
    count -= quantity;
  }
  return true;
}
