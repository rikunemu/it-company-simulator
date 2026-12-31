import { expect, it } from "vitest";
import { forecast } from "../src/forecast";
import { order, start, type Session } from "../src/game";
import { assignment, profiles, type Lead } from "../src/growth";
import { finalWeek } from "../src/company";
import { decode } from "../src/businessSave";
import { catalog } from "../src/lessons";

function compare(s: Session, id: string, lead?: Lead, hire = false) {
  const { job, question } = order(s, id, lead);
  const f = forecast(s, job, lead);
  for (const answer of [0, 1]) {
    const result = order(s, id, lead).deliver(answer, hire);
    expect(result.next.company.cash - s.company.cash).toBe(
      answer === question.answer ? f.correct : f.wrong,
    );
  }
  return f;
}
it("担当者と採用を選んでも今週の予想は実決算に一致", () => {
  const s = start();
  expect(
    compare(s, "shop", assignment("shop", profiles([]), 0), true),
  ).toMatchObject({ correct: 60, wrong: -10 });
  expect(s.company.cash).toBe(300);
});
it("最終週に全案件の両回答を照合し設備で案件費が負にならない", () => {
  const s = start();
  s.company = { ...s.company, week: finalWeek - 1, employees: 12 };
  s.pcs = Array.from({ length: 10 }, (_, seat) => ({ seat, week: 100 }));
  for (const job of catalog)
    expect(compare(s, job.id).cost).toBe(Math.max(0, job.cost - 50));
});
it("旧保存から再開した赤字の週も給与を反映", () => {
  const history = Array.from({ length: 7 }, (_, i) => ({
    id: "shop",
    hire: true,
    question: ["resize", "lazy", "cache"][i % 3],
    answer: i % 3 === 0 ? 0 : 1,
  }));
  const { session } = decode(
    JSON.stringify({ version: 2, history, pending: null }),
  );
  expect(compare(session, "shop")).toMatchObject({ correct: -10, wrong: -90 });
});
