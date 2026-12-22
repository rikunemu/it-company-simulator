import { expect, it } from "vitest";
import { founding, closeWeek, outcome, team } from "../src/company";

const plan = { revenue: 100, cost: 20, requiredCapacity: 1, hire: false };

it("採用した週は創業者だけで作業し、翌週から開発力と給与が増える", () => {
  const large = { ...plan, requiredCapacity: 2 };
  expect(() => closeWeek(founding, { ...large, hire: true })).toThrow(/開発力/);
  const first = closeWeek(founding, { ...plan, hire: true });
  expect(first.cash).toBe(350);
  expect(team(first)).toEqual({ capacity: 2, payroll: 10 });
  const second = closeWeek(first, { ...large, hire: true });
  expect(second.cash).toBe(390);
  expect(team(second)).toEqual({ capacity: 3, payroll: 20 });
  expect(closeWeek(second, plan).cash).toBe(420);
  expect(founding.employees).toBe(0);
});

it.each([
  [9999, "目標未達"],
  [10000, "目標達成"],
])("3年目の売上 %i 万円で判定", (target, expected) => {
  let s = founding;
  for (let week = 1; week <= 155; week++) {
    s = closeWeek(s, { ...plan, revenue: week <= 104 ? 200 : 190 });
    if (week === 52 || week === 104) expect(s.annualSales).toBe(10400);
    if (week === 53) expect(s.annualSales).toBe(200);
    expect(outcome(s)).toBeNull();
  }
  const last = closeWeek(s, { ...plan, revenue: target - 9690, cost: 0 });
  expect(last.annualSales).toBe(target);
  expect(outcome(last)).toBe(expected);
  expect(() => closeWeek(last, plan)).toThrow(/終了/);
});

it("目標売上に達しても赤字なら倒産、残金ゼロなら継続可能", () => {
  const s = { ...founding, cash: 0, annualSales: 9900, week: 155 };
  expect(outcome(s)).toBeNull();
  expect(outcome(closeWeek(s, { ...plan, cost: 70 }))).toBe("目標達成");
  const failed = closeWeek(s, { ...plan, cost: 71 });
  expect(outcome(failed)).toBe("倒産");
  expect(() => closeWeek({ ...failed, week: 2 }, plan)).toThrow(/終了/);
});
it("不正な金額や開発力を拒否する", () => {
  for (const n of [-1, NaN, 0.5]) {
    expect(() => closeWeek(founding, { ...plan, cost: n })).toThrow();
    expect(() => closeWeek(founding, { ...plan, revenue: n })).toThrow();
    expect(() =>
      closeWeek(founding, { ...plan, requiredCapacity: n }),
    ).toThrow();
  }
});
