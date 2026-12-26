import { type Session } from "./game";
import { place, slots, shelfPrice, shelfSaving } from "./furniture";
import { size } from "./layout";

export function furnitureView(
  map: HTMLElement,
  trigger: HTMLButtonElement,
  commit: (s: Session) => void,
) {
  const layer = document.createElement("div");
  layer.id = "fixtures";
  map.append(layer);
  const panel = document.createElement("div");
  panel.id = "editor";
  panel.hidden = true;
  map.after(panel);
  function paint(session: Session, floor: number, editing = false) {
    const occupied =
      session.shelves?.filter((v) => v.floor === floor).map((v) => v.slot) ??
      [];
    layer.replaceChildren();
    panel.hidden = !editing;
    map.classList.toggle("editing", editing);
    trigger.onclick = () => paint(session, floor, true);
    let from: number | undefined;
    if (editing) {
      panel.innerHTML = `<b>${floor}階 ・ 技術書棚</b>　残金 ${session.company.cash}万円<br>1台${shelfPrice}万円 ／ 案件費を最大${shelfSaving}万円削減<p role="status">＋で購入、設置済みの棚を選んで移動</p><button>編集を終了</button>`;
      panel.querySelector("button")!.onclick = () => {
        paint(session, floor);
        trigger.focus();
      };
    }
    slots.forEach(({ x, y }, i) => {
      const installed = occupied.includes(i);
      if (!installed && !editing) return;
      const tile = document.createElement(editing ? "button" : "span");
      tile.className = installed ? "shelf" : "free";
      tile.style.left = ((x + 8) / size) * 100 + "%";
      tile.style.top = ((y + 8) / size) * 100 + "%";
      tile.setAttribute(
        "aria-label",
        `${installed ? "技術書棚" : "空きマス"} ${i + 1}`,
      );
      if (!installed) tile.textContent = "＋";
      layer.append(tile);
      if (!editing) return;
      tile.onclick = () => {
        const status = panel.querySelector("p")!;
        if (installed) {
          from = from === i ? undefined : i;
          for (const b of layer.querySelectorAll("button"))
            b.setAttribute(
              "aria-pressed",
              String(b === tile && from !== undefined),
            );
          status.textContent =
            from === undefined
              ? "移動を取り消しました"
              : "移動先の＋を選択（無料）。同じ棚で取消";
          return;
        }
        if (from === undefined && session.company.cash < shelfPrice) {
          status.textContent = "資金不足です";
          return;
        }
        const message =
          from === undefined
            ? `技術書棚を${shelfPrice}万円で購入しますか？\n案件費を最大${shelfSaving}万円削減。残金${session.company.cash - shelfPrice}万円。売却不可。`
            : "選択した場所に無料で移動しますか？";
        if (confirm(message)) {
          commit(place(session, floor, i, from));
          trigger.focus();
        }
      };
    });
    if (editing) layer.querySelector("button")?.focus();
  }
  return {
    paint,
    remove() {
      layer.remove();
      panel.remove();
      map.classList.remove("editing");
    },
  };
}
