export const projects = [
  {
    name: "通販サイト",
    question:
      "セール中、商品画像の転送で回線が混雑。注文を取りこぼしそうです。",
    options: [
      [
        "画像を圧縮して配信",
        30,
        120,
        "画像を軽くすると、同じ回線でより多くの注文を処理できます。",
      ],
      [
        "データベースを増設",
        90,
        20,
        "画像の転送量は変わらず、注文の多くを逃しました。",
      ],
    ],
  },
  {
    name: "予約サービス",
    question: "予約が増え、日付で検索するたびに全件を読み込んでいます。",
    options: [
      [
        "保存容量を増やす",
        100,
        10,
        "空き容量が増えても全件検索は続き、納期を超えました。",
      ],
      [
        "日付に索引を作る",
        40,
        160,
        "索引（インデックス）で必要な行を絞り込めました。更新時には索引の維持も必要です。",
      ],
    ],
  },
] as const;
export const start = { week: 0, cash: 300, sales: 0 };
export type State = typeof start;
export function result(s: State) {
  return s.cash < 0
    ? "倒産"
    : s.week < 4
      ? null
      : s.cash >= 500
        ? "目標達成"
        : "目標未達";
}
export function settle(s: State, project: number, choice: number) {
  const option = projects[project]?.options[choice];
  if (result(s) || !option) throw new Error("決算できません");
  const [, cost, revenue] = option;
  return {
    week: s.week + 1,
    cash: s.cash + revenue - cost - 30,
    sales: s.sales + revenue,
  };
}
