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
