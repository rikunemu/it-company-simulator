import { it, expect } from "vitest";
import { roster, pose, walkable } from "../src/staff";
import { order, start } from "../src/game";

it("入口から通路を経て各席と休憩所に到達する", () => {
  const team = roster(4);
  expect(new Set(team.workers.map((w) => JSON.stringify(w.seat))).size).toBe(4);
  team.workers.forEach((w, i) => {
    expect(w.arrival[0]).toEqual({ x: 128, y: 152 });
    for (const path of [w.arrival, w.rest, w.back]) {
      expect(path.length).toBeGreaterThan(1);
      expect(path.every(walkable)).toBe(true);
      for (let j = 1; j < path.length; j++)
        expect(
          Math.abs(path[j].x - path[j - 1].x) +
            Math.abs(path[j].y - path[j - 1].y),
        ).toBe(4);
    }
    expect(pose(w, i, 5000)).toMatchObject({ ...w.seat, status: "作業中" });
    expect(pose(w, i, 10000 + i * 8000)).toMatchObject({
      x: 40,
      y: 132,
      status: "休憩中",
    });
    expect(pose(w, i, 14999 + i * 8000)).toMatchObject({
      ...w.seat,
      status: "作業中",
    });
  });
});
it("5人目は2階の1席目を使用", () => {
  const team = roster(5);
  expect(team.floor).toBe(2);
  expect(team.workers.map((w) => w.name)).toEqual(["社員4"]);
});
it("動作軽減中は歩行を省略しても状態は変わらない", () => {
  const w = roster(1).workers[0];
  expect(pose(w, 0, 500, true)).toEqual(pose(w, 0, 900, true));
  expect(pose(w, 0, 500, true).status).toBe("出勤中");
  expect(pose(w, 0, 5000, true).status).toBe("作業中");
});
it("通路が塞がっても移動だけを停止し経営結果は同じ", () => {
  const blocked = roster(1, (p) => walkable(p) && p.y !== 144).workers[0];
  expect(pose(blocked, 0, 6000).status).toBe("通行不可");
  const s = start();
  const expected = order(s, "shop").deliver(0, true);
  for (let time = 0; time < 20000; time += 16) pose(blocked, 0, time);
  expect(order(s, "shop").deliver(0, true)).toEqual(expected);
});

it("5人目の採用後も下階の座席を確認でき、存在しない階は拒否する", () => {
  expect(roster(5, undefined, 1).workers.map((w) => w.name)).toEqual([
    "創業者",
    "社員1",
    "社員2",
    "社員3",
  ]);
  expect(roster(5, undefined, 2).workers.map((w) => w.name)).toEqual(["社員4"]);
  expect(() => roster(4, undefined, 2)).toThrow();
});
