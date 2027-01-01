import type { History } from "./businessSave";
import { serviceId } from "./service";

export type Decision = { seat: number; mode: "試作" | "勉強会" };
// 最初の納品後、以降は回答から3週後。保留中は発生時の社員と案件を維持する。
export function pendingIdea(history: History) {
  let due = 1,
    turn = 1;
  history.forEach((record, index) => {
    if (record.decision) {
      due = index + 4;
      turn++;
    }
  });
  if (history.length < due) return;
  const past = history.slice(0, due);
  const count = 1 + past.filter((r) => r.hire).length;
  const record = past[due - 1];
  return {
    seat: turn % count,
    due,
    project: record.id,
    service: record.id === serviceId,
  };
}

const themes: Record<string, [string, string]> = {
  Web: ["スマホ向けに入力欄を減らす", "画像を軽くして表示を速める"],
  データベース: ["検索用の索引を追加する", "同じデータの二重登録を防ぐ"],
  運用: ["バックアップから復元する", "障害を早く検知する通知を作る"],
  ネットワーク: ["通信の遅い場所で動作を調べる", "混雑時に負荷を分散する"],
};
export function proposalText(skill: string, service: boolean) {
  const topic = service ? "まちの順番帳の改善" : "受託案件の振り返り";
  return `${topic}で、${themes[skill][service ? 1 : 0]}方法を試したいです。どう進めましょう？`;
}
export function decide(
  history: History,
  seat: number,
  mode: Decision["mode"],
): History {
  if (pendingIdea(history)?.seat !== seat)
    throw Error("回答できる提案がありません");
  const last = history.length - 1;
  return [
    ...history.slice(0, last),
    { ...history[last], decision: { seat, mode } },
  ];
}
