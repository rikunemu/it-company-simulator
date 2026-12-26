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
  map.querySelectorAll("button").forEach((b) => b.remove());
}
dialog.onclose = () => {
  if (dialog.open) return;
  clear();
  history.replaceState(null, "", "#classic");
  document.querySelector("h1")?.focus();
};
document.querySelector<HTMLButtonElement>("#back")!.onclick = () =>
  dialog.close();
document.querySelector<HTMLButtonElement>("#play")!.onclick = openOffice;
export async function openOffice() {
  history.replaceState(null, "", "#office");
  clear();
  const current = generation;
  dialog.showModal();
  dialog.scrollTop = 0;
  info.textContent = "オフィスを準備しています…";
  function failed() {
    if (current !== generation) return;
    clear();
    info.textContent = "描画できませんでした。クラシックで遊べます。";
  }
  const timeout = window.setTimeout(failed, 15000);
  let stopStaff: (() => void) | undefined;
  let stop: (() => void) | undefined;
  destroy = () => {
    clearTimeout(timeout);
    stopStaff?.();
    stop?.();
  };
  try {
    const { draw } = await import("./draw");
    if (current !== generation) return;
    const host = document.createElement("div");
    document.querySelector("#drawing")!.replaceChildren(host);
    stop = draw(
      host,
      () => {
        if (current !== generation) return;
        clearTimeout(timeout);
        desks.forEach(({ x, y, name }, i) => {
          const button = document.createElement("button");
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
        stopStaff = businessView(map);
      },
      () => queueMicrotask(failed),
    );
  } catch {
    failed();
  }
}
