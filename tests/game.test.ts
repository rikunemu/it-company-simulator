import { it, expect } from "vitest";
import { start, order } from "../src/game";
import { outcome } from "../src/company";
it("未選択と二重納品を拒否し、採用翌週に案件を解放", () => {
  const s = start();
  expect(() => order(s, "inventory")).toThrow();
  const o = order(s, "shop");
  expect(() => o.deliver(-1, true)).toThrow();
  const result = o.deliver(0, true);
  expect(result.next.company.cash).toBe(360);
  expect(result.explanation).toBe(o.question.explanation);
  expect(() => o.deliver(0, true)).toThrow();
  expect(order(result.next, "inventory").job.requiredCapacity).toBe(2);
});
it("案件単位で出題を循環し、決算後は受注不可", () => {
  let s = start();
  for (let i = 0; i < 156; i++) {
    const o = order(s, i === 0 ? "shop" : "inventory");
    if (i > 0)
      expect(o.question.id).toBe(
        ["atomic", "transaction", "unique"][(i - 1) % 3],
      );
    s = o.deliver(o.question.answer, i === 0).next;
  }
  expect(outcome(s.company)).toBe("目標達成");
  expect(() => order(s, "shop")).toThrow();
  expect(start().turns).toEqual({});
});
