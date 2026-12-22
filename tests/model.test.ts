import { expect, test } from "vitest";
import { goal, initial, result, shipY, step } from "../src/model";
const gem = { x: 180, y: shipY, gem: true };
const rock = { ...gem, gem: false };
test("collect and restart", () => {
  const s = initial();
  s.score = goal - 1;
  s.drops = [{ ...gem }];
  step(s, 180, 0.01);
  expect(result(s)).toBe("win");
  expect(initial().score).toBe(0);
});
test("one hit during invulnerability", () => {
  const s = initial();
  s.drops = [{ ...rock }, { ...rock }];
  step(s, 180, 0.01);
  expect(s.hp).toBe(2);
});
test("loss freezes play", () => {
  const s = initial();
  s.hp = 1;
  s.drops = [{ ...rock }];
  step(s, 180, 0.01);
  expect(result(s)).toBe("lost");
  step(s, 0, 0.02);
  expect(s.x).toBe(180);
});
test("stays inside screen", () => {
  const s = initial();
  for (let i = 0; i < 30; i++) step(s, -100, 0.02, () => 0.8);
  expect(s.x).toBe(22);
});
test("misses leave play", () => {
  const s = initial();
  s.spawn = 1;
  s.drops = [{ ...gem, y: 700 }];
  step(s, 180, 0.02);
  expect(s.drops).toEqual([]);
});
