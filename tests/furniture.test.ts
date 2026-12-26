import { expect, it } from "vitest";
import { place, slots, available } from "../src/furniture";
import { order, start } from "../src/game";
import { purchase, savings } from "../src/equipment";
import { encode, decode } from "../src/businessSave";

it("机・通路・入口・休憩所に設置できず候補同士は重ならない", () => {
  for (const [x, y] of [
    [22, 32],
    [80, 88],
    [120, 144],
    [30, 120],
    [40, 64],
  ])
    expect(available(x, y)).toBe(false);
  expect(slots.length).toBeGreaterThan(1);
  slots.forEach(({ x, y }, i) => {
    expect(available(x, y)).toBe(true);
    for (const other of slots.slice(i + 1))
      expect(
        Math.max(Math.abs(x - other.x), Math.abs(y - other.y)),
      ).toBeGreaterThanOrEqual(16);
  });
});
it("空きマスへ無料移動し重複と資金不足を拒否", () => {
  const s = place(start(), 1, 0);
  expect(s.company.cash).toBe(260);
  expect(() => place(s, 1, 0)).toThrow();
  expect(() => place(s, 2, 0)).toThrow();
  expect(() => place(s, 1, slots.length)).toThrow();
  expect(() =>
    place({ ...s, company: { ...s.company, cash: 39 } }, 1, 1),
  ).toThrow();
  const moved = place(s, 1, 1, 0);
  expect(moved.company.cash).toBe(260);
  expect(moved.shelves).toEqual([{ week: 0, floor: 1, slot: 1 }]);
  expect(() => place(moved, 1, 0, 0)).toThrow();
});
it("PCと複数階の書棚が共存し復帰時に再請求されない", () => {
  const history = ["resize", "lazy", "cache", "resize"].map((question) => ({
    id: "shop",
    hire: true,
    answer: question === "resize" ? 0 : 1,
    question,
  }));
  let s = place(purchase(start(), 0), 1, 0);
  for (const move of history)
    s = order(s, move.id).deliver(move.answer, true).next;
  s = place(s, 2, 0);
  s = place(s, 1, 1, 0);
  expect(s.company.cash).toBe(372);
  expect(savings(s, 30)).toBe(11);
  expect(savings(s, 5)).toBe(5);
  expect(decode(encode(history, undefined, s.pcs, s.shelves)).session).toEqual(
    s,
  );
  expect(() =>
    decode(encode(history, undefined, s.pcs, [...s.shelves!, s.shelves![1]])),
  ).toThrow();
});
