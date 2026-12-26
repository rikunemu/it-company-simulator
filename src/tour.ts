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
dialog.onclose = clear;
document.querySelector<HTMLButtonElement>("#back")!.onclick = () =>
  dialog.close();
document.querySelector<HTMLButtonElement>("#tour")!.onclick = async () => {
  clear();
  const current = generation;
  dialog.showModal();
  info.textContent = "オフィスを準備しています…";
  function failed() {
    if (current !== generation) return;
    clear();
    info.textContent = "描画できませんでした。初版に戻って遊べます。";
  }
  const timeout = window.setTimeout(failed, 15000);
  let stop: (() => void) | undefined;
  destroy = () => {
    clearTimeout(timeout);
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
        info.textContent =
          "机を選んで席を確認しましょう。手前左が休憩所、右が入口です。";
        const buttons = desks.map(({ x, y, name }, i) => {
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
          button.onclick = () => {
            buttons.forEach((b) =>
              b.setAttribute("aria-pressed", String(b === button)),
            );
            info.textContent = `席${i + 1}　${name} ／ ${i === 0 ? "創業者の席" : "社員用の空席"}`;
          };
          map.append(button);
          return button;
        });
      },
      () => queueMicrotask(failed),
    );
  } catch {
    failed();
  }
};
