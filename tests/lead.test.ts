import { expect, it } from "vitest";
import { assignment, profiles, fields } from "../src/growth";
import { catalog } from "../src/lessons";
import { decode, encode, entry } from "../src/businessSave";
import { begin } from "../src/simulation";
import { start } from "../src/game";

const wrong = { id: "shop", question: "resize", answer: 1, hire: false };
it("全案件に分野があり一致時のみレベルに応じ最大40万円軽減", () => {
  expect(Object.keys(fields).sort()).toEqual(catalog.map((j) => j.id).sort());
  const team = profiles([]);
  expect(assignment("booking", team, 0)?.discount).toBe(0);
  expect(assignment("shop", team, 0)?.discount).toBe(10);
  team[0].level = 2;
  expect(assignment("shop", team, 0)?.discount).toBe(15);
  team[0].level = 20;
  expect(assignment("shop", team, 0)?.discount).toBe(40);
});
it("旧保存は従来の収支、採用当週の新人や不正な担当者は拒否", () => {
  expect(decode(encode([wrong])).session.company.cash).toBe(280);
  for (const lead of [1, -1, 0.5])
    expect(() => decode(encode([{ ...wrong, hire: true, lead }]))).toThrow();
});
it("中断、決算と翌週で担当者と軽減額を復元", () => {
  const job = begin(
    start(),
    "shop",
    false,
    0,
    assignment("shop", profiles([]), 0),
  );
  job.advance(10000, "tick");
  expect(job.respond(1, 10000)?.rework).toBe(70);
  const resumed = decode(encode([], job)).active!;
  expect(resumed.lead?.seat).toBe(0);
  resumed.advance(10000, "resume");
  resumed.advance(20000, "tick");
  const settled = decode(encode([], resumed)).active!;
  expect(settled.result?.next.company.cash).toBe(290);
  expect(decode(encode([entry(settled)])).session.company.cash).toBe(290);
  expect(
    decode(encode([{ ...wrong, lead: 0, answer: 0 }])).session.company.cash,
  ).toBe(360);
});
