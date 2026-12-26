import type { History } from "./businessSave";
import { evaluate } from "./lessons";

const skills = ["Web", "データベース", "運用", "ネットワーク"];
export const levelStep = 6;

export function profiles(history: History) {
  // 採用した社員は翌週から参加。通算席番号と採用順は一致する。
  let xp = 0;
  const joined = [0];
  for (const { id, question, answer, hire } of history) {
    xp += evaluate(id, question, answer).correct ? 2 : 1;
    if (hire) joined.push(xp);
  }
  return joined.map((atHire, seat) => ({
    skill: skills[seat % skills.length],
    level: 1 + Math.floor((xp - atHire) / levelStep),
    progress: (xp - atHire) % levelStep,
  }));
}
