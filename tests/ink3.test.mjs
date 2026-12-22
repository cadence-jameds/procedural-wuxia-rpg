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
import { shore } from "../src/presentation/shingle.ts";
test("兩岸各自成群、留有空岸與大小石，沒有等距點列", () => {
  for (const k of ["qingxi", "tidewild", "reedwild", "summit", "ferry"]) {
    const { ctx, calls } = recorder(),
      bank = shore(ctx, 171, k);
    const counts = [];
    for (let i = 0; i < 100; i++) {
      const before = calls.length;
      bank(i, i * 0.3, 0, 0, 1);
      counts.push(calls.slice(before).filter(([f]) => f === "rotate").length);
    }
    assert(counts.includes(0) && counts.includes(2) && counts.includes(4));
    assert(
      new Set(calls.filter(([f]) => f === "scale").map(([, w]) => w)).size > 20,
    );
  }
});
import { profileAt } from "../src/presentation/crags.ts";
test("六種輪廓同座標重畫一致，山腳連地，雙峰鞍部低於兩側", () => {
  const lines = Array.from({ length: 6 }, (_, i) =>
    Array.from({ length: 221 }, (_, j) => profileAt(i, j / 110 - 1, 2)),
  );
  assert.equal(new Set(lines.map((l) => l.join())).size, 6);
  for (const [i, l] of lines.entries()) {
    assert.equal(l[0], 0);
    assert.equal(l.at(-1), 0);
    assert(
      l.every(
        (v, j) =>
          Number.isFinite(v) && v >= 0 && v === profileAt(i, j / 110 - 1, 2),
      ),
    );
  }
  assert(lines[1][155] > lines[0][155]);
  assert(Math.min(lines[4][75], lines[4][149]) > lines[4][110]);
});

import { flourish, flourishes } from "../src/presentation/flourish.ts";
test("八十式閃避無命中花，核心、反擊與招架交點有獨立筆觸", () => {
  for (const id of Object.keys(flourishes)) {
    const trace = (result, burst = false, counter = false) => {
      const { ctx, calls } = recorder();
      flourish(ctx, id, 1.7, -0.6, 0.18, result, burst, 2, false, counter);
      assert.equal(
        calls.filter((c) => c[0] === "save").length,
        calls.filter((c) => c[0] === "restore").length,
      );
      assert(
        !calls.flat().some((v) => typeof v === "number" && !Number.isFinite(v)),
      );
      return calls;
    };
    const miss = trace("dodge", true, true);
    assert(!miss.some((c) => c[0] === "ellipse"));
    assert(trace("parry").length > miss.length);
    assert(trace("crit", true, true).length > miss.length);
  }
});

import { troupe } from "../src/presentation/figure.ts";
test("遠景減面不改交點，主角及交手仍提交完整模型，沿用同一頂點緩衝", () => {
  let count = 0,
    realloc = 0;
  const gl = new Proxy(
    {
      getProgramParameter: () => true,
      drawArrays: (_t, _s, n) => {
        count = n;
      },
      bufferData() {
        realloc++;
      },
    },
    { get: (t, k) => t[k] ?? (() => {}) },
  );
  const cast = troupe({
    dataset: {},
    width: 1440,
    height: 900,
    getContext: () => gl,
  });
  function submit(far, duel = false, self = false) {
    const wrist = cast.draw(
      720,
      450,
      56,
      0.25,
      0,
      true,
      true,
      0.45,
      "walk",
      0,
      undefined,
      false,
      duel,
      { self, trade: "" },
      undefined,
      far,
    );
    cast.flush();
    return { count, wrist };
  }
  const close = submit(false),
    far = submit(true);
  assert(close.count > far.count);
  assert.deepEqual(close.wrist, far.wrist);
  assert.deepEqual(submit(true, true), submit(false, true));
  assert.deepEqual(submit(true, false, true), submit(false, false, true));
  assert.equal(realloc, 1);
});
