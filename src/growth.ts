import type { History } from "./businessSave";
import { evaluate } from "./lessons";

export const skills = ["Web", "データベース", "運用", "ネットワーク"];
export const levelStep = 6;

export type Training = "実践" | "研究";
export function trait(seat: number): Training {
  return seat % 2 === 0 ? "実践" : "研究";
}
export function bonus(seat: number, training: Training, correct: boolean) {
  if (training === "研究" && !correct) return 0;
  return (training === "実践" ? 1 : 3) + Number(trait(seat) === training);
}

export function profiles(history: History) {
  // 採用した社員は翌週から参加。通算席番号と採用順は一致する。
  let xp = 0;
  const joined = [{ atHire: 0, extra: 0, skill: skills[0] }];
  for (const {
    id,
    question,
    answer,
    hire,
    recruit,
    lead,
    training,
    decision,
  } of history) {
    const correct = evaluate(id, question, answer).correct;
    xp += correct ? 2 : 1;
    if (training && lead !== undefined)
      joined[lead].extra += bonus(lead, training, correct);
    if (hire)
      joined.push({
        atHire: xp,
        extra: 0,
        skill: recruit ?? skills[joined.length % skills.length],
      });
    // 提案への回答は決算後のため、翌週参加の新人も対象。
    if (decision?.mode === "試作") joined[decision.seat].extra += 2;
    if (decision?.mode === "勉強会") xp++;
  }
  return joined.map(({ atHire, skill, extra }) => ({
    skill,
    level: 1 + Math.floor((xp - atHire + extra) / levelStep),
    progress: (xp - atHire + extra) % levelStep,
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
  queue: "運用",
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
