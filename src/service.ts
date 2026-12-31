// 人気1点につき10人、1人あたり週1,000円。決算の単位は万円。
export const serviceId = "queue";
export const hosting = 8;

export function serviceReport(popularity = 0) {
  return {
    popularity,
    users: popularity * 10,
    income: popularity,
    maintenance: popularity ? hosting : 0,
  };
}

export function nextPopularity(
  current: number | undefined,
  id: string,
  correct: boolean,
) {
  if (id === serviceId) {
    if (!current) return correct ? 30 : 15;
    return Math.min(100, current + (correct ? 25 : 5));
  }
  return current ? Math.max(10, current - 1) : undefined;
}
