import { expect, it } from "vitest";
import { decode, encode, entry } from "../src/businessSave";
import { profiles, skills } from "../src/growth";
import { start } from "../src/game";
import { begin } from "../src/simulation";

const first = { id: "shop", question: "resize", answer: 0, hire: true };

it.each(skills)("採用予定の%sを中断から翌週まで保持する", (recruit) => {
  const job = begin(start(), "shop", true, 0, undefined, recruit);
  const resumed = decode(encode([], job)).active!;
  resumed.advance(0, "resume");
  resumed.advance(10000, "tick");
  resumed.respond(0, 10000);
  resumed.advance(10000, "resume");
  resumed.advance(20000, "tick");
  const settled = decode(encode([], resumed)).active!;
  const saved = decode(encode([entry(settled)]));
  expect(saved.session.company.cash).toBe(360);
  expect(profiles(saved.history)[1]).toEqual({
    skill: recruit,
    level: 1,
    progress: 0,
  });
});

it("旧採用は従来の分野、選択採用は担当時の費用に反映", () => {
  const next = {
    id: "shop",
    question: "lazy",
    answer: 0,
    hire: false,
    lead: 1,
  };
  const old = decode(encode([first, next]));
  expect(profiles(old.history)[1].skill).toBe("データベース");
  const chosen = decode(encode([{ ...first, recruit: "Web" }, next]));
  expect(chosen.session.company.cash - old.session.company.cash).toBe(10);
});
it("採用なしの候補や未定義の分野は復元しない", () => {
  expect(() =>
    decode(encode([{ ...first, hire: false, recruit: "Web" }])),
  ).toThrow();
  expect(() => decode(encode([{ ...first, recruit: "未知" }]))).toThrow();
});
