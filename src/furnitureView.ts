import { type Session } from "./game";
import { place, slots, fixtures, type Fixture } from "./furniture";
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
    const occupied = session.shelves?.filter((v) => v.floor === floor) ?? [];
    layer.replaceChildren();
    panel.hidden = !editing;
    map.classList.toggle("editing", editing);
    trigger.onclick = () => paint(session, floor, true);
    let from: number | undefined;
    if (editing) {
      panel.innerHTML = `<b>${floor}階 ・ 残金 ${session.company.cash}万円</b>
      <fieldset><legend>購入額 ／ 案件費の最大削減額</legend>${Object.entries(
        fixtures,
      )
        .map(
          ([key, item]) =>
            `<label><input type="radio" name="fixture" value="${key}" ${key === "shelf" ? "checked" : ""}>${item.name}<strong>${item.price}万 ／ −${item.saving}万</strong></label>`,
        )
        .join("")}</fieldset>
      <p role="status">＋で購入、設置済みの設備を選んで移動</p><button>編集を終了</button>`;
      panel.querySelector("button")!.onclick = () => {
        paint(session, floor);
        trigger.focus();
      };
    }
    slots.forEach(({ x, y }, i) => {
      const installed = occupied.find((item) => item.slot === i);
      if (!installed && !editing) return;
      const tile = document.createElement(editing ? "button" : "span");
      tile.className = installed ? (installed.kind ?? "shelf") : "free";
      tile.style.left = ((x + 8) / size) * 100 + "%";
      tile.style.top = ((y + 8) / size) * 100 + "%";
      tile.setAttribute(
        "aria-label",
        `${installed ? fixtures[installed.kind ?? "shelf"].name : "空きマス"} ${i + 1}`,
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
          panel.querySelector("fieldset")!.disabled = from !== undefined;
          status.textContent =
            from === undefined
              ? "移動を取り消しました"
              : "移動先の＋を選択（無料）。同じ設備で取消";
          return;
        }
        const kind = panel.querySelector<HTMLInputElement>("input:checked")!
          .value as Fixture;
        const { name, price, saving } = fixtures[kind];
        if (from === undefined && session.company.cash < price) {
          status.textContent = "資金不足です";
          return;
        }
        const message =
          from === undefined
            ? `${name}を${price}万円で購入しますか？\n案件費を最大${saving}万円削減。残金${session.company.cash - price}万円。売却不可。`
            : "選択した場所に無料で移動しますか？";
        if (confirm(message)) {
          commit(place(session, floor, i, from, kind));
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
