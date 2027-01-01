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

it.each([
  ["PC", 60, 5, 12, purchase(start(), 0)],
  ["書棚", 40, 3, 14, place(start(), 1, 0)],
  ["併用", 100, 8, 13, place(purchase(start(), 0), 1, 0)],
] as const)(
  "%sの投資回収まで同じ案件・回答で毎週比較する",
  (_, price, saving, weeks, initial) => {
    let baseline = start();
    let invested = initial;
    for (let n = 1; n <= weeks + 1; n++) {
      const answer = (n - 1) % 3 === 0 ? 0 : 1;
      baseline = order(baseline, "shop").deliver(answer, false).next;
      invested = order(invested, "shop").deliver(answer, false).next;
      const diff = invested.company.cash - baseline.company.cash;
      expect(diff).toBe(n * saving - price);
      expect(diff >= 0).toBe(n >= weeks);
    }
  },
);

it("旧配置を保ち、新しい位置のラックと書棚を合算して復元する", () => {
  expect(slots).toEqual(
    [
      [4, 48],
      [4, 70],
      [140, 48],
      [140, 70],
      [140, 110],
      [140, 140],
      [68, 140],
      [92, 140],
      [72, 28],
    ].map(([x, y]) => ({ x, y })),
  );
  const old = decode(
    encode([], undefined, [], [{ floor: 1, slot: 0, week: 0 }]),
  ).session;
  const rack = place(old, 1, slots.length - 1, undefined, "server");
  expect(rack.company.cash).toBe(160);
  expect(savings(rack, 30)).toBe(12);
  expect(savings(rack, 8)).toBe(8);
  const moved = place(rack, 1, 1, slots.length - 1);
  expect(moved.company.cash).toBe(160);
  expect(moved.shelves?.[1].kind).toBe("server");
  expect(decode(encode([], undefined, [], moved.shelves)).session).toEqual(
    moved,
  );
  expect(() =>
    decode(
      encode([], undefined, [], moved.shelves).replace("server", "invalid"),
    ),
  ).toThrow();
  expect(() =>
    place(
      { ...old, company: { ...old.company, cash: 99 } },
      1,
      1,
      undefined,
      "server",
    ),
  ).toThrow();
});
