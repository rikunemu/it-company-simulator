// 1案件の作業時間。相談を読んでいる時間は含めない。
export const workDurationMs = 20_000;
const consultationMs = workDurationMs / 2;
type Speed = 1 | 2;
export type WorkClock = Readonly<{
  elapsedMs: number;
  phase: "first" | "consultation" | "second" | "complete";
  speed: Speed;
  hidden: boolean;
  // null は停止中。再開時の時刻を新しい計測基準にする。
  runningSince: number | null;
}>;

export const initialClock: WorkClock = {
  elapsedMs: 0,
  phase: "first",
  speed: 1,
  hidden: false,
  runningSince: null,
};

type Command = "tick" | "pause" | "resume" | "hide" | "show" | "answer" | Speed;
type Update = {
  clock: WorkClock;
  event: "consultation" | "complete" | null;
};

// 全操作に同じ単調時計（例 performance.now()）の時刻を渡す。
// 速度変更や停止の直前までを、変更前の速度で精算する。
export function updateClock(
  clock: WorkClock,
  now: number,
  command: Command,
): Update {
  if (!Number.isFinite(now) || now < 0) throw new RangeError("時刻が不正です");
  let next = clock;
  let event: Update["event"] = null;
  if (clock.runningSince !== null) {
    now = Math.max(now, clock.runningSince);
    const limit = clock.phase === "first" ? consultationMs : workDurationMs;
    const elapsedMs =
      clock.elapsedMs + (now - clock.runningSince) * clock.speed;
    if (elapsedMs >= limit) {
      // 長いフレームでも相談や完了の境界を越えて進めない。
      event = clock.phase === "first" ? "consultation" : "complete";
      next = { ...clock, elapsedMs: limit, phase: event, runningSince: null };
    } else {
      next = { ...clock, elapsedMs, runningSince: now };
    }
  }
  switch (command) {
    case "hide":
      next = { ...next, hidden: true, runningSince: null };
      break;
    case "show":
      next = { ...next, hidden: false };
      break;
    case "pause":
      next = { ...next, runningSince: null };
      break;
    case "resume":
      if (!next.hidden && (next.phase === "first" || next.phase === "second"))
        next = { ...next, runningSince: now };
      break;
    case "answer":
      if (!next.hidden && clock.phase === "consultation")
        next = { ...next, phase: "second" };
      break;
    case 1:
    case 2:
      next = { ...next, speed: command };
      break;
  }
  return { clock: next, event };
}
