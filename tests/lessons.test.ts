import { expect, it } from "vitest";
import { catalog, evaluate } from "../src/lessons";
import { closeWeek, founding, outcome } from "../src/company";

it("受託10件と自社開発1件、障害11件、問題33問のIDと教材に欠落がない", () => {
  const ids: string[] = [];
  expect(catalog).toHaveLength(11);
  for (const job of catalog) {
    const event = job.incident;
    ids.push(job.id, event.id);
    for (const text of [job.name, event.description, event.explanation])
      expect(text.trim()).not.toBe("");
    expect(event.questions).toHaveLength(3);
    for (const q of event.questions) {
      ids.push(q.id);
      for (const text of [q.prompt, q.explanation, ...q.choices])
        expect(text.trim()).not.toBe("");
      expect(new Set(q.choices).size).toBe(2);
      expect([0, 1]).toContain(q.answer);
    }
  }
  expect(ids.every((id) => id.trim())).toBe(true);
  expect(new Set(ids).size).toBe(55);
});

it.each(catalog)("$name で各問の手戻り費用を再現できる", (job) => {
  const state = { ...founding, employees: job.requiredCapacity - 1 };
  for (const q of job.incident.questions) {
    const good = evaluate(job.id, q.id, q.answer);
    const bad = evaluate(job.id, q.id, 1 - q.answer);
    expect(good.correct).toBe(true);
    expect(bad.correct).toBe(false);
    expect(bad.explanation).toBe(q.explanation);
    expect(good.plan.requiredCapacity).toBe(job.requiredCapacity);
    const a = closeWeek(state, good.plan);
    const b = closeWeek(state, bad.plan);
    expect(a.cash - b.cash).toBe(80);
    expect(a.annualSales).toBe(b.annualSales);
    expect(closeWeek(state, evaluate(job.id, q.id, q.answer).plan)).toEqual(a);
  }
});

it("採用で高単価案件を受注でき、156週で目標を達成できる", () => {
  const big = evaluate("inventory", "unique", 0).plan;
  expect(() => closeWeek(founding, big)).toThrow(/開発力/);
  let s = closeWeek(founding, evaluate("shop", "resize", 0, true).plan);
  while (s.week < 156) s = closeWeek(s, big);
  expect(s.annualSales).toBe(220 * 52);
  expect(outcome(s)).toBe("目標達成");
});

it("別案件の問題、未知の案件、範囲外の選択を拒否する", () => {
  expect(() => evaluate("files", "resize", 0)).toThrow();
  expect(() => evaluate("unknown", "resize", 0)).toThrow();
  expect(() => evaluate("shop", "resize", 2)).toThrow();
});
