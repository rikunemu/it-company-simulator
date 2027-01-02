import { camera } from "./camera";
import { studioScene } from "./studio";
import { businessView } from "./businessView";

import { size, desks, deskWidth, deskHeight } from "./layout";
const dialog = document.querySelector("dialog")!;
const map = document.querySelector<HTMLElement>("#map")!;
const info = document.querySelector("#seatInfo")!;
let generation = 0;
let destroy: (() => void) | undefined;
function clear() {
  generation++;
  destroy?.();
  destroy = undefined;
  map.querySelector("#scenery")?.remove();
  map.querySelectorAll("button").forEach((b) => b.remove());
}
dialog.oncancel = (e) => e.preventDefault();
const retry = document.querySelector<HTMLButtonElement>("#retry")!;
retry.onclick = () => location.reload();
export async function openOffice() {
  const studio = location.hash === "#studio";
  history.replaceState(null, "", studio ? "#studio" : "#office");
  clear();
  const current = generation;
  dialog.showModal();
  dialog.scrollTop = 0;
  info.textContent = "オフィスを準備しています…";
  function failed() {
    if (current !== generation) return;
    clear();
    dialog.classList.remove("studio");
    info.textContent = "描画できませんでした。再読み込みしてください。";
    retry.hidden = false;
  }
  const timeout = window.setTimeout(failed, 15000);
  let stopStaff: (() => void) | undefined;
  let stop: (() => void) | undefined;
  destroy = () => {
    clearTimeout(timeout);
    stopStaff?.();
    stop?.();
  };
  function ready() {
    clearTimeout(timeout);
    desks.forEach(({ x, y, name }, i) => {
      const button = document.createElement("button");
      button.className = "desk";
      button.textContent = String(i + 1);
      button.setAttribute("aria-label", `席${i + 1}　${name}`);
      button.setAttribute("aria-pressed", "false");
      Object.assign(button.style, {
        left: (x / size) * 100 + "%",
        top: (y / size) * 100 + "%",
        width: (deskWidth / size) * 100 + "%",
        height: (deskHeight / size) * 100 + "%",
      });
      map.append(button);
    });

    stopStaff = businessView(map, studio);
  }
  try {
    if (studio) {
      await studioScene(
        map,
        document.querySelector<HTMLButtonElement>("#orders")!,
      );
      if (current !== generation) return;
      dialog.classList.add("studio");
      stop = camera(map);
      ready();
      return;
    }
    const { draw } = await import("./draw");
    if (current !== generation) return;
    const host = document.createElement("div");
    document.querySelector("#drawing")!.replaceChildren(host);
    stop = draw(
      host,
      () => {
        if (current !== generation) return;
        ready();
      },
      () => queueMicrotask(failed),
    );
  } catch {
    failed();
  }
}
