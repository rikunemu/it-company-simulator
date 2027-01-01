import { positionStudioSeat, seatedPerson } from "./studio";
import { pose, roster } from "./staff";
import { size, desks } from "./layout";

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

export function peopleLayer(host: HTMLElement, studio = false) {
  const layer = document.createElement("canvas");
  layer.width = layer.height = size;
  layer.id = "people";
  host.append(layer);
  const ctx = layer.getContext("2d")!;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const actors = desks.map((_, i) => {
    const actor = document.createElement("button");
    actor.className = "actor";
    actor.hidden = true;
    if (studio) {
      actor.innerHTML = seatedPerson(i);
      positionStudioSeat(actor, i);
    }
    host.append(actor);
    return actor;
  });
  function render(team: ReturnType<typeof roster>, elapsed: number) {
    ctx.clearRect(0, 0, size, size);
    actors.slice(team.workers.length).forEach((actor) => (actor.hidden = true));
    const rows = team.workers.map((worker, i) => {
      if (studio) {
        const actor = actors[i];
        actor.hidden = false;
        actor.ariaLabel = worker.name + "と話す";
        return worker.name + "・作業中";
      }
      const p = pose(worker, i, elapsed, reduced.matches);
      sprite(ctx, p, i);
      const actor = actors[i];
      actor.hidden = p.status === "出勤前";
      actor.style.left = (p.x / size) * 100 + "%";
      actor.style.top = ((p.y - 5) / size) * 100 + "%";
      const label = worker.name + "と話す";
      if (actor.ariaLabel !== label) actor.ariaLabel = label;
      return worker.name + "・" + p.status;
    });
    return rows;
  }
  return {
    render,
    actors,
    remove: () => {
      layer.remove();
      actors.forEach((a) => a.remove());
    },
  };
}
