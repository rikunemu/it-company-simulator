import type { Session } from "./game";
import { outcome } from "./company";
import { floorCount, walkable } from "./staff";
import { desks, deskWidth, deskHeight } from "./layout";

export type Fixture = "shelf" | "server";
export type Shelf = {
  kind?: Fixture;
  floor: number;
  slot: number;
  week: number;
};
export const shelfPrice = 40;
export const shelfSaving = 3;
export const fixtures = {
  shelf: { name: "技術書棚", price: shelfPrice, saving: shelfSaving },
  server: { name: "サーバーラック", price: 100, saving: 9 },
};
// 16px四方の棚。家具と壁、社員の通り道を除いたマスを保存用の固定番号で管理。
const fixed = [
  ...desks.map(({ x, y }) => [x, y, deskWidth, deskHeight]),
  [0, 0, 160, 26],
  [7, 119, 57, 35],
  [116, 142, 24, 16],
  ...[5, 143].flatMap((x) => [27, 87].map((y) => [x, y, 14, 20])),
];
export function available(x: number, y: number) {
  if (x < 3 || x + 16 > 157 || y < 26 || y + 16 > 157) return false;
  if (
    fixed.some(
      ([a, b, w, h]) => x < a + w && x + 16 > a && y < b + h && y + 16 > b,
    )
  )
    return false;
  for (let a = x - 6; a <= x + 22; a++)
    for (let b = y - 2; b <= y + 20; b++)
      if (walkable({ x: a, y: b })) return false;
  return true;
}
export const slots = [4, 140, 68, 92]
  .flatMap((x) => [48, 70, 110, 140].map((y) => ({ x, y })))
  // 旧セーブの番号を保つため候補は末尾に追加する。
  .concat({ x: 72, y: 28 })
  .filter(({ x, y }) => available(x, y));

export function place(
  s: Session,
  floor: number,
  slot: number,
  from?: number,
  kind: Fixture = "shelf",
): Session {
  const shelves = s.shelves ?? [];
  if (
    (kind !== "shelf" && kind !== "server") ||
    outcome(s.company) ||
    !Number.isInteger(floor) ||
    floor < 1 ||
    floor > floorCount(s.company.employees + 1) ||
    !Number.isInteger(slot) ||
    !slots[slot] ||
    shelves.some((v) => v.floor === floor && v.slot === slot)
  )
    throw Error("設置できません");
  if (from !== undefined) {
    const current = shelves.find((v) => v.floor === floor && v.slot === from);
    if (!current) throw Error("移動元がありません");
    return {
      ...s,
      shelves: shelves.map((v) => (v === current ? { ...v, slot } : v)),
    };
  }
  const { price } = fixtures[kind];
  if (s.company.cash < price) throw Error("資金不足");
  return {
    ...s,
    company: { ...s.company, cash: s.company.cash - price },
    shelves: [
      ...shelves,
      {
        floor,
        slot,
        week: s.company.week,
        ...(kind === "server" ? { kind } : {}),
      },
    ],
  };
}
