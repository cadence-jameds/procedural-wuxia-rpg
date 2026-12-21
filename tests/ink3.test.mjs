import test from "node:test";
import assert from "node:assert/strict";
import { slab } from "../src/presentation/shingle.ts";
function recorder() {
  const calls = [],
    grad = { addColorStop() {} };
  const ctx = new Proxy(
    { createRadialGradient: () => grad, createLinearGradient: () => grad },
    { get: (t, k) => t[k] ?? ((...args) => calls.push([k, ...args])) },
  );
  return { ctx, calls };
}
test("藍旗石臺由不同稜面組成，沒有套圈，重畫可重現", () => {
  const draw = (n) => {
    const { ctx, calls } = recorder();
    slab(ctx, n, 3.22, 2.9, 1.32, 0.76, -0.07);
    assert(!calls.some(([fn]) => fn === "ellipse"));
    assert(calls.filter(([f]) => f === "closePath").length >= 4);
    assert.equal(
      calls.filter(([f]) => f === "save").length,
      calls.filter(([f]) => f === "restore").length,
    );
    return calls;
  };
  assert.deepEqual(draw(4), draw(4));
  assert.notDeepEqual(draw(3), draw(4));
});
