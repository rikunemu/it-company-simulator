import { it, expect } from "vitest";
import { start, order } from "../src/game";
import { purchase, savings } from "../src/equipment";
import { decode, encode, entry } from "../src/businessSave";
import { begin } from "../src/simulation";

it("使用中の席だけ購入可能。資金不足と重複を拒否する", () => {
  const s = start();
  expect(() => purchase(s, 1)).toThrow();
  expect(() =>
    purchase({ ...s, company: { ...s.company, cash: 59 } }, 0),
  ).toThrow();
  const pc = purchase(s, 0);
  expect(pc.company.cash).toBe(240);
  expect(() => purchase(pc, 0)).toThrow();
  expect(s.company.cash).toBe(300);
  expect(savings(pc, 3)).toBe(3);
});
it("12件で回収し誤答時も手戻りと売上は同じ", () => {
  let old = start(),
    pc = purchase(old, 0);
  for (let n = 1; n <= 13; n++) {
    const a = order(old, "shop").deliver(0, false);
    const b = order(pc, "shop").deliver(0, false);
    old = a.next;
    pc = b.next;
    expect(b.rework).toBe(a.rework);
    expect(pc.company.annualSales).toBe(old.company.annualSales);
    expect(pc.company.cash - old.company.cash).toBe(n * 5 - 60);
  }
});
it("旧保存から翌週に購入し、決算と再開で過去の費用が変わらない", () => {
  const history = [{ id: "shop", question: "resize", answer: 0, hire: true }];
  const old = decode(encode(history));
  expect(old.session.company.cash).toBe(360);
  const pc = purchase(purchase(old.session, 1), 0);
  const saved = decode(encode(history, undefined, pc.pcs));
  expect(saved.session).toEqual(pc);
  const job = begin(saved.session, "shop", false, 0);
  job.advance(10000, "tick");
  job.respond(1, 10000);
  job.advance(10000, "resume");
  job.advance(20000, "tick");
  const restored = decode(encode(history, job, pc.pcs));
  expect(restored.active?.result?.next.company.cash).toBe(300);
  expect(
    decode(encode([...history, entry(job)], undefined, pc.pcs)).session,
  ).toEqual(job.result?.next);
  expect(() =>
    decode(encode(history, undefined, [{ seat: 1, week: 0 }])),
  ).toThrow();
  expect(() =>
    decode(encode(history, undefined, [{ seat: 1, week: 2 }])),
  ).toThrow();
});
