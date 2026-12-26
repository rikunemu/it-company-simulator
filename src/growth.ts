import type { History } from "./businessSave";
import { evaluate } from "./lessons";

export const skills = ["Web", "データベース", "運用", "ネットワーク"];
export const levelStep = 6;

export function profiles(history: History) {
  // 採用した社員は翌週から参加。通算席番号と採用順は一致する。
  let xp = 0;
  const joined = [{ atHire: 0, skill: skills[0] }];
  for (const { id, question, answer, hire, recruit } of history) {
    xp += evaluate(id, question, answer).correct ? 2 : 1;
    if (hire)
      joined.push({
        atHire: xp,
        skill: recruit ?? skills[joined.length % skills.length],
      });
  }
  return joined.map(({ atHire, skill }) => ({
    skill,
    level: 1 + Math.floor((xp - atHire) / levelStep),
    progress: (xp - atHire) % levelStep,
  }));
}

export const fields: Record<string, string> = {
  shop: "Web",
  booking: "データベース",
  files: "運用",
  library: "ネットワーク",
  inventory: "データベース",
  media: "ネットワーク",
  team: "運用",
  portal: "Web",
  report: "データベース",
  ops: "運用",
};

export function assignment(
  id: string,
  team: ReturnType<typeof profiles>,
  seat?: number,
) {
  if (seat === undefined) return undefined;
  if (!Number.isInteger(seat) || !team[seat]) throw Error("担当者が不正です");
  const { skill, level } = team[seat];
  const discount = skill === fields[id] ? Math.min(40, 5 + level * 5) : 0;
  return { seat, name: seat === 0 ? "創業者" : "社員" + seat, discount };
}
export type Lead = ReturnType<typeof assignment>;
