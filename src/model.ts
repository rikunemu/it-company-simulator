export const WIDTH = 360,
  HEIGHT = 640,
  shipY = 539,
  goal = 10;
export type Drop = { x: number; y: number; gem: boolean };
export function initial() {
  return {
    x: 180,
    hp: 3,
    score: 0,
    cooldown: 0,
    spawn: 0,
    time: 0,
    drops: [] as Drop[],
  };
}
export type State = ReturnType<typeof initial>;
export function result(s: State) {
  return s.score >= goal ? "win" : s.hp <= 0 ? "lost" : null;
}
export function step(
  s: State,
  target: number,
  dt: number,
  random = Math.random,
) {
  if (result(s)) return;
  const move = dt * 430;
  s.x = Math.max(
    22,
    Math.min(WIDTH - 22, s.x + Math.max(-move, Math.min(move, target - s.x))),
  );
  s.cooldown = Math.max(0, s.cooldown - dt);
  s.spawn -= dt;
  if (s.spawn <= 0) {
    s.drops.push({
      x: 28 + random() * 304,
      y: -18,
      gem: s.time === 0 || random() < 0.48,
    });
    s.spawn = Math.max(0.43, 0.78 - s.time * 0.006);
  }
  s.time += dt;
  const speed = Math.min(305, 158 + s.time * 3);
  const remaining: Drop[] = [];
  for (const d of s.drops) {
    d.y += dt * speed;
    if (Math.hypot(s.x - d.x, shipY - d.y) < (d.gem ? 32 : 23)) {
      if (d.gem) s.score++;
      else if (!s.cooldown) {
        s.hp--;
        s.cooldown = 1.25;
      }
      if (result(s)) break;
    } else if (d.y < HEIGHT + 25) remaining.push(d);
  }
  s.drops = remaining;
}
