import { it, expect } from "vitest";
import { pendingIdea, decide, proposalText } from "../src/ideas";
import { profiles } from "../src/growth";
import { encode, decode, type History } from "../src/businessSave";

const history: History = ["resize", "lazy", "cache", "resize", "lazy"].map(
  (question, i) => ({
    id: "shop",
    question,
    answer: question === "resize" ? 0 : 1,
    hire: i < 2,
  }),
);

it("提案を保留して採用や再開を挟んでも発生時の人物が変わらない", () => {
  expect(pendingIdea([])).toBeUndefined();
  const first = pendingIdea(history.slice(0, 1));
  expect(first?.seat).toBe(1);
  expect(pendingIdea(decode(encode(history)).history)).toEqual(first);
  expect(() => decide(history, 0, "試作")).toThrow();
});
it("試作は本人のみ、勉強会は全員。確定済みの収支は変わらない", () => {
  const base = history.slice(0, 1);
  const solo = decide(base, 1, "試作");
  const team = decide(base, 1, "勉強会");
  expect(profiles(solo).map((p) => p.progress)).toEqual([2, 2]);
  expect(profiles(team).map((p) => p.progress)).toEqual([3, 1]);
  expect(decode(encode(solo)).session).toEqual(decode(encode(base)).session);
  expect(() => decide(solo, 1, "試作")).toThrow();
  expect(profiles(decode(encode(team)).history)).toEqual(profiles(team));
});
it("回答3週後に次の社員が提案し、重複や改変した回答を拒否", () => {
  const done = [...decide(history.slice(0, 1), 1, "試作"), ...history.slice(1)];
  expect(pendingIdea(done.slice(0, 3))).toBeUndefined();
  expect(pendingIdea(done.slice(0, 4))?.seat).toBe(2);
  expect(() =>
    decode(encode([done[0], { ...done[1], decision: done[0].decision }])),
  ).toThrow();
  expect(() => decode(encode(done).replace("試作", "別の選択"))).toThrow();
});
it("自社開発と得意分野で提案が変わる", () => {
  const own = pendingIdea([
    { id: "queue", question: "queue-retry", answer: 0, hire: false },
  ]);
  expect(own?.service).toBe(true);
  expect(proposalText("運用", true)).toContain("まちの順番帳");
  expect(proposalText("運用", false)).not.toBe(proposalText("Web", false));
});
