import { desks } from "./layout";

export type Point = { x: number; y: number };
const entrance = { x: 128, y: 152 };
const lounge = { x: 40, y: 132 };

// 歩行可能な通路の中心と各席への進入路だけを4px刻みで探索する。
export function walkable({ x, y }: Point) {
  return (
    (x === 128 && y >= 128 && y <= 152) ||
    (y === 128 && x >= 64 && x <= 128) ||
    (x === 80 && y >= 64 && y <= 128) ||
    ((y === 64 || y === 108) && x >= 40 && x <= 120) ||
    (x === 64 && y >= 128 && y <= 132) ||
    (y === 132 && x >= 40 && x <= 64)
  );
}
export function route(from: Point, to: Point, open = walkable) {
  if (!open(from) || !open(to)) return [];
  const queue = [[from]];
  const seen = new Set([from.y * 160 + from.x]);
  for (const path of queue) {
    const { x, y } = path[path.length - 1];
    if (x === to.x && y === to.y) return path;
    for (const next of [
      { x: x - 4, y },
      { x: x + 4, y },
      { x, y: y - 4 },
      { x, y: y + 4 },
    ]) {
      const key = next.y * 160 + next.x;
      if (!seen.has(key) && open(next)) {
        seen.add(key);
        queue.push([...path, next]);
      }
    }
  }
  return [];
}

export function floorCount(count: number) {
  return Math.ceil(count / desks.length);
}
export function roster(
  count: number,
  open = walkable,
  floor = floorCount(count),
) {
  if (!Number.isInteger(floor) || floor < 1 || floor > floorCount(count))
    throw new RangeError("存在しない階です");
  const first = (floor - 1) * desks.length;
  const workers = desks.slice(0, count - first).map((desk, i) => {
    const seat = { x: desk.x + 18 + 4 * (i % 2), y: desk.y + 32 };
    const arrival = route(entrance, seat, open);
    const rest = route(seat, lounge, open);
    return {
      name: first + i === 0 ? "創業者" : "社員" + (first + i),
      seat,
      arrival,
      rest,
      back: [...rest].reverse(),
    };
  });
  return { floor, workers };
}

type Worker = ReturnType<typeof roster>["workers"][number];
const step = 65;
function walking(
  path: Point[],
  time: number,
  status: string,
  reduced: boolean,
) {
  const index = Math.floor(time / step);
  const a = path[index],
    b = path[index + 1];
  const f = reduced ? 0 : (time % step) / step;
  return {
    status,
    x: reduced ? path[0].x : Math.round(a.x + (b.x - a.x) * f),
    y: reduced ? path[0].y : Math.round(a.y + (b.y - a.y) * f),
    frame: reduced ? 0 : Math.floor(time / 140) % 2,
  };
}
// 渡された経過時間だけを参照し、経営状態や案件の進捗を書き換えない。
export function pose(w: Worker, index: number, time: number, reduced = false) {
  const t = time - index * 520;
  if (!w.arrival.length) return { ...entrance, status: "通行不可", frame: 0 };
  if (t < 0) return { ...entrance, status: "出勤前", frame: 0 };
  if (t < (w.arrival.length - 1) * step)
    return walking(w.arrival, t, "出勤中", reduced);
  const work = {
    ...w.seat,
    status: "作業中",
    frame: reduced ? 0 : Math.floor(t / 320) % 2,
  };
  if (!w.rest.length) return { ...work, status: "作業中（休憩路なし）" };
  const cycle = ((time - 7000) % (4 * 8000)) - index * 8000;
  const duration = (w.rest.length - 1) * step;
  if (cycle < 0 || cycle >= 2 * duration + 2000) return work;
  if (cycle < duration) return walking(w.rest, cycle, "休憩へ", reduced);
  if (cycle < duration + 2000) return { ...lounge, status: "休憩中", frame: 0 };
  return walking(w.back, cycle - duration - 2000, "戻り中", reduced);
}
