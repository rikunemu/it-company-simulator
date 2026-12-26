import { it, expect } from "vitest";
import { order, start } from "../src/game";
import { begin } from "../src/simulation";
import { outcome } from "../src/company";

it("相談前は回答不可。相談と決算を飛ばさず、連打でも納品は1回", () => {
  const job = begin(start(), "shop", true, 0);
  expect(job.respond(0, 0)).toBeUndefined();
  expect(job.advance(30000, "tick")).toBe("consultation");
  expect(job.advance(40000, "resume")).toBeNull();
  expect(job.respond(1, 41000)?.rework).toBe(80);
  expect(job.respond(0, 41001)).toBeUndefined();
  job.advance(60000, "tick");
  expect(job.clock.elapsedMs).toBe(10000);
  expect(job.result).toBeUndefined();
  job.advance(61000, "resume");
  expect(job.advance(71000, "tick")).toBe("complete");
  const receipt = job.result;
  expect(receipt?.next.company).toEqual({
    week: 1,
    cash: 280,
    employees: 1,
    annualSales: 120,
  });
  job.advance(71000, "resume");
  expect(job.advance(90000, "tick")).toBeNull();
  expect(job.result).toBe(receipt);
});

it("倍速で非表示になっても復帰時に勝手に精算しない", () => {
  const job = begin(start(), "shop", false, 0);
  job.advance(0, 2);
  job.advance(5000, "tick");
  job.respond(0, 5100);
  job.advance(5200, "resume");
  job.advance(6200, "hide");
  job.advance(50000, "show");
  job.advance(51000, "tick");
  expect(job.clock.elapsedMs).toBe(12000);
  job.advance(52000, "resume");
  expect(job.advance(56000, "tick")).toBe("complete");
});

for (const fail of [false, true]) {
  it(
    fail ? "初版と同じ第7週で倒産" : "初版と156週の採用、年商、資金が毎週一致",
    () => {
      let classic = start(),
        box = start();
      for (let i = 0; i < (fail ? 7 : 156); i++) {
        const id = fail || i === 0 ? "shop" : "inventory";
        const hire = fail || i === 0;
        const original = order(classic, id);
        const answer = fail
          ? 1 - original.question.answer
          : original.question.answer;
        const job = begin(box, id, hire, 0);
        expect(job.question.id).toBe(original.question.id);
        job.advance(10000, "tick");
        job.respond(answer, 10100);
        job.advance(10200, "resume");
        job.advance(20200, "tick");
        classic = original.deliver(answer, hire).next;
        box = job.result!.next;
        expect(box).toEqual(classic);
      }
      expect(outcome(box.company)).toBe(fail ? "倒産" : "目標達成");
    },
  );
}
