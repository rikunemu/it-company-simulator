import { expect, it } from "vitest";
import { profiles } from "../src/growth";
import { decode, encode } from "../src/businessSave";

const history = ["resize", "lazy", "cache", "resize"].map((question) => ({
  id: "shop",
  question,
  answer: question === "resize" ? 0 : 1,
  hire: true,
}));

it("正答3件で昇級し、採用週の経験は加算しない", () => {
  const team = profiles(history.slice(0, 3));
  expect(team[0]).toEqual({ skill: "Web", level: 2, progress: 0 });
  expect(team[1]).toEqual({ skill: "データベース", level: 1, progress: 4 });
  expect(team[3].progress).toBe(0);
});

it("誤答でも納品経験を得る", () => {
  expect(profiles([{ ...history[0], answer: 1, hire: false }])).toEqual([
    { skill: "Web", level: 1, progress: 1 },
  ]);
});

it("既存履歴を復元し2階の社員と創業者を区別する", () => {
  const team = profiles(decode(encode(history)).history);
  expect(team[0].level).toBe(2);
  expect(team[4]).toEqual({ skill: "Web", level: 1, progress: 0 });
});

it("研究派の正答加算は担当者だけに適用し新人へ引き継がない", () => {
  const records = [
    history[0],
    { ...history[1], lead: 1, training: "研究" as const },
  ];
  const saved = decode(encode(records));
  expect(profiles(saved.history).map((p) => [p.level, p.progress])).toEqual([
    [1, 4],
    [2, 0],
    [1, 0],
  ]);
  expect(saved.session.company.cash).toBe(
    decode(encode(history.slice(0, 2))).session.company.cash,
  );
});
it("実践は誤答でも個性に応じて加算し研究は正答時のみ", () => {
  const wrong = { ...history[0], lead: 0, answer: 1 };
  expect(profiles([{ ...wrong, training: "実践" }])[0].progress).toBe(3);
  expect(profiles([{ ...wrong, training: "研究" }])[0].progress).toBe(1);
  expect(
    profiles([history[0], { ...history[1], lead: 1, training: "実践" }])[1]
      .progress,
  ).toBe(3);
});
it("担当なしの育成や不明な方針を拒否", () => {
  expect(() => decode(encode([{ ...history[0], training: "研究" }]))).toThrow();
  expect(() =>
    decode(
      encode([{ ...history[0], lead: 0, training: "研究" }]).replace(
        "研究",
        "不明",
      ),
    ),
  ).toThrow();
});
