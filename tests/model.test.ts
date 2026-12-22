import { expect, it } from "vitest";
import { start, settle, result } from "../src/model";
it("固定費と対策費を一度ずつ引き、4週で決算", () => {
  let s = settle(start, 0, 0);
  expect(s).toEqual({ cash: 360, sales: 120, week: 1 });
  for (let n = 1; n < 4; n++) {
    expect(result(s)).toBeNull();
    s = settle(s, 1, 1);
  }
  expect(result(s)).toBe("目標達成");
  expect(() => settle(s, 1, 0)).toThrow();
});
it("資金ゼロまで継続し、赤字なら即終了", () => {
  let s = start;
  for (let n = 0; n < 3; n++) s = settle(s, 0, 1);
  expect(result(s)).toBeNull();
  expect(result(settle(s, 1, 0))).toBe("倒産");
  expect(result({ ...s, week: 4, cash: 499 })).toBe("目標未達");
  expect(result({ ...s, week: 4, cash: 500 })).toBe("目標達成");
  expect(() => settle(start, 2, 0)).toThrow();
});
