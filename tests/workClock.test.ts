import { expect, it } from "vitest";
import { initialClock, updateClock } from "../src/workClock";

const running = updateClock(initialClock, 0, "resume").clock;

it.each([1, 2] as const)("速度%sで相談と完了を各1回通知する", (speed) => {
  const half = 10_000 / speed;
  const start = updateClock(running, 0, speed).clock;
  const before = updateClock(start, half - 1, "tick");
  expect(before.event).toBeNull();
  const mid = updateClock(before.clock, half, "tick");
  expect(mid.event).toBe("consultation");
  expect(mid.clock.elapsedMs).toBe(10000);
  const waiting = updateClock(mid.clock, half + 100, "resume");
  expect(waiting.clock.runningSince).toBeNull();
  const answered = updateClock(waiting.clock, half + 200, "answer");
  expect(answered.clock.runningSince).toBeNull();
  const second = updateClock(answered.clock, half + 500, "resume").clock;
  const last = updateClock(second, 2 * half + 499, "tick");
  expect(last.event).toBeNull();
  const done = updateClock(last.clock, 2 * half + 500, "tick");
  expect(done.event).toBe("complete");
  expect(done.clock.elapsedMs).toBe(20000);
  expect(updateClock(done.clock, 90000, "tick").event).toBeNull();
});

it("速度変更前の区間を正しく計算し、停止中は進まない", () => {
  const fast = updateClock(running, 1000, 2).clock;
  const paused = updateClock(fast, 2500, "pause").clock;
  expect(paused.elapsedMs).toBe(4000);
  expect(updateClock(paused, 5000, "tick").clock).toEqual(paused);
  const slow = updateClock(paused, 6000, 1).clock;
  const resumed = updateClock(slow, 7000, "resume").clock;
  expect(updateClock(resumed, 8000, "tick").clock.elapsedMs).toBe(5000);
});

it("非表示中は再開不可。復帰後の操作で計測基準を取り直す", () => {
  const hidden = updateClock(running, 500, "hide").clock;
  expect(updateClock(hidden, 9000, "resume").clock).toEqual(hidden);
  const shown = updateClock(hidden, 100000, "show").clock;
  expect(updateClock(shown, 110000, "tick").clock.elapsedMs).toBe(500);
  const resumed = updateClock(shown, 120000, "resume").clock;
  expect(updateClock(resumed, 120050, "tick").clock.elapsedMs).toBe(550);
});

it("長いフレームで相談を飛ばさず、超過時間を持ち越さない", () => {
  const mid = updateClock(running, 90000, "answer");
  expect(mid.clock.phase).toBe("consultation");
  expect(updateClock(mid.clock, 90001, "tick").event).toBeNull();
  const second = updateClock(mid.clock, 90002, "answer").clock;
  const resumed = updateClock(second, 90003, "resume").clock;
  expect(updateClock(resumed, 90004, "tick").clock.elapsedMs).toBe(10001);
  const done = updateClock(resumed, 200000, "hide");
  expect(done.event).toBe("complete");
  const shown = updateClock(done.clock, 210000, "show").clock;
  const retry = updateClock(shown, 210001, "resume");
  expect(retry.clock.runningSince).toBeNull();
  expect(updateClock(retry.clock, 300000, "tick").event).toBeNull();
});

it("時刻の逆行による二重加算を防ぎ、不正な時刻を拒否", () => {
  const s = updateClock(running, 500, "tick").clock;
  expect(updateClock(s, 400, "tick").clock).toEqual(s);
  expect(updateClock(s, 400, "hide").clock).toMatchObject({
    hidden: true,
    runningSince: null,
    elapsedMs: 500,
  });
  expect(() => updateClock(s, NaN, "tick")).toThrow(RangeError);
});
