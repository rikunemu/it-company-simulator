import { pose, roster } from "./staff";
import { size } from "./layout";

function sprite(
  ctx: CanvasRenderingContext2D,
  p: ReturnType<typeof pose>,
  index: number,
) {
  if (p.status === "出勤前") return;
  const seated = p.status.startsWith("作業") || p.status === "休憩中";
  const ink = "#302841",
    skin = ["#ffd29c", "#c98259", "#ffd9b2", "#edb07d"][index];
  const hair = ["#382947", "#833d42", "#302841", "#924b31"][index];
  const shirt = ["#f16a42", "#23957c", "#8555b4", "#3975bd"][index];
  function rect(x: number, y: number, w: number, h: number, color: string) {
    ctx.fillStyle = color;
    ctx.fillRect(p.x + x, p.y + y, w, h);
  }
  rect(-6, -1, 12, 2, "#573e5577");
  rect(-4, -5, 3, seated ? 4 : 4 + p.frame, ink);
  rect(1, -5, 3, 5 - (seated ? 1 : p.frame), ink);
  rect(-5, -10, 10, 8, ink);
  rect(-4, -9, 8, 6, shirt);
  rect(-1, -9, 2, 3, "#fff2dc");
  rect(-6, -8, 2, 4, shirt);
  rect(4, -8, 2, 4, shirt);
  rect(-6, -5 - p.frame, 2, 2, skin);
  rect(4, -5 + p.frame, 2, 2, skin);
  rect(-5, -17, 10, 8, hair);
  rect(-6, -15, 12, 5, hair);
  rect(-3, -18, 6, 1, hair);
  rect(-4, -14, 8, 5, skin);
  rect(-3, -14, 3, 1, hair);
  rect(-2, -9, 4, 1, skin);
  rect(-3, -12, 1, 2, ink);
  rect(2, -12, 1, 2, ink);
  if (index === 1) rect(-8, -15, 3, 6, hair);
  if (index === 2) rect(-4, -13, 8, 1, ink);
  if (seated) rect(-5, -2, 10, 2, "#403653");
}

export function staffView(host: HTMLElement) {
  const controls = document.querySelector<HTMLElement>("#staffControls")!;
  const list = document.querySelector<HTMLElement>("#staffList")!;
  const count = controls.querySelector("select")!;
  const speed = controls.querySelector<HTMLButtonElement>("#speed")!;
  const pause = controls.querySelector<HTMLButtonElement>("#pauseTour")!;
  const people = peopleLayer(host);
  let team = roster(Number(count.value));
  let elapsed = 0,
    last = performance.now(),
    paused = document.hidden,
    rate = 1,
    frame = 0;
  let selected = -1;
  const info = document.querySelector("#seatInfo")!;
  const buttons = host.querySelectorAll("button");
  function advance() {
    const now = performance.now();
    if (!paused) elapsed += Math.max(0, now - last) * rate;
    last = now;
  }
  function render() {
    const rows = people.render(team, elapsed);
    const summary = rows.join("　");
    if (list.textContent !== summary) list.textContent = summary;
    if (selected >= 0) {
      const text = "席" + (selected + 1) + "　" + (rows[selected] ?? "空席");
      if (info.textContent !== text) info.textContent = text;
    }
  }
  function tick() {
    advance();
    render();
    frame = requestAnimationFrame(tick);
  }
  function setPause(value: boolean) {
    advance();
    paused = value;
    pause.textContent = paused ? "再開" : "停止";
  }
  function visibility() {
    if (document.hidden) setPause(true);
  }
  function reset() {
    team = roster(Number(count.value));
    elapsed = 0;
    last = performance.now();
    document.querySelector("#tour-title")!.textContent =
      "箱庭 " + team.floor + "F";
    render();
  }
  buttons.forEach(
    (button, i) =>
      (button.onclick = () => {
        selected = i;
        buttons.forEach((b) =>
          b.setAttribute("aria-pressed", String(b === button)),
        );
        render();
      }),
  );
  controls.hidden = false;
  count.onchange = reset;
  pause.onclick = () => setPause(!paused);
  speed.onclick = () => {
    advance();
    rate = rate === 1 ? 2 : 1;
    speed.textContent = rate + "倍速";
  };
  speed.textContent = "1倍速";
  setPause(paused);
  reset();
  tick();
  document.addEventListener("visibilitychange", visibility);
  return () => {
    cancelAnimationFrame(frame);
    document.removeEventListener("visibilitychange", visibility);
    people.remove();
    controls.hidden = true;
    count.onchange = pause.onclick = speed.onclick = null;
  };
}

export function peopleLayer(host: HTMLElement) {
  const layer = document.createElement("canvas");
  layer.width = layer.height = size;
  layer.id = "people";
  host.append(layer);
  const ctx = layer.getContext("2d")!;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  function render(team: ReturnType<typeof roster>, elapsed: number) {
    ctx.clearRect(0, 0, size, size);
    const rows = team.workers.map((worker, i) => {
      const p = pose(worker, i, elapsed, reduced.matches);
      sprite(ctx, p, i);
      return worker.name + "・" + p.status;
    });
    return rows;
  }
  return { render, remove: () => layer.remove() };
}
