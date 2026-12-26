import Phaser from "phaser";
import { desks, size } from "./layout";

// オリジナルのピクセル画。座標はマップと同じ160単位。
function paint(ctx: CanvasRenderingContext2D) {
  const ink = "#403653",
    wood = "#ae6250",
    gold = "#ffca78",
    cream = "#fff1c6";
  function r(x: number, y: number, w: number, h: number, color: string) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  }
  function box(x: number, y: number, w: number, h: number, color: string) {
    r(x, y, w, h, ink);
    r(x + 1, y + 1, w - 2, h - 2, color);
  }
  function plant(x: number, y: number) {
    r(x - 6, y + 1, 13, 2, "#ab715b");
    box(x - 4, y - 5, 9, 7, "#cf6951");
    r(x - 3, y - 4, 6, 2, gold);
    r(x - 1, y - 14, 3, 9, "#19615a");
    for (const [dx, dy] of [
      [-6, -12],
      [2, -14],
      [-2, -17],
    ]) {
      r(x + dx, y + dy, 5, 6, "#227767");
      r(x + dx, y + dy, 4, 3, "#7aba68");
    }
  }
  r(0, 0, 160, 160, "#ba7556");
  for (let row = 0; row < 17; row++)
    for (let col = -1; col < 6; col++) {
      r(
        col * 30 + (row % 2) * 15,
        24 + row * 8,
        29,
        7,
        ["#e9a967", "#f5bc78", "#edb270"][(row + col + 3) % 3],
      );
    }
  r(0, 0, 160, 26, ink);
  r(3, 2, 154, 21, "#f5ca91");
  for (const x of [16, 104]) {
    box(x, 4, 40, 17, "#67c5db");
    r(x + 3, 6, 7, 2, cream);
    r(x + 8, 7, 6, 2, cream);
    for (let j = 0; j < 6; j++)
      r(x + 2 + j * 6, 15 - (j % 3) * 2, 5, 5 + (j % 3) * 2, "#46849f");
    r(x + 19, 5, 2, 15, ink);
    r(x - 2, 21, 44, 2, wood);
  }
  box(73, 5, 14, 14, cream);
  r(79, 8, 1, 5, ink);
  r(79, 12, 4, 1, ink);
  r(0, 26, 3, 134, ink);
  r(157, 26, 3, 134, ink);
  // 中央の通路と入口マット
  r(68, 26, 24, 112, "#476d81");
  r(70, 26, 20, 112, "#63989d");
  r(68, 122, 64, 16, "#476d81");
  r(70, 124, 60, 12, "#63989d");
  r(116, 122, 24, 38, "#476d81");
  r(118, 124, 20, 36, "#63989d");
  for (let y = 33; y < 120; y += 12) r(79, y, 2, 4, "#9bc3b3");
  for (const [i, { x, y }] of desks.entries()) {
    r(x + 2, y + 6, 40, 19, "#b3775e");
    box(x, y + 3, 40, 19, wood);
    r(x + 1, y + 4, 38, 14, gold);
    r(x + 1, y + 4, 38, 2, cream);
    box(x + 11, y, 18, 12, "#205573");
    r(x + 13, y + 2, 14, 7, "#297887");
    r(x + 14, y + 3, 7, 1, "#8ffaca");
    r(x + 16, y + 5, 9, 1, "#8ffaca");
    r(x + 16, y + 7, 5, 1, "#8ffaca");
    r(x + 18, y + 12, 4, 2, ink);
    r(x + 13, y + 14, 14, 3, ink);
    r(x + 14, y + 14, 12, 2, cream);
    box(x + 31, y + 10, 5, 6, cream);
    r(x + 32, y + 11, 3, 2, wood);
    r(x + 3, y + 12, 7, 4, "#df7850");
    r(x + 4, y + 11, 6, 4, cream);
    r(x + 13, y + 33, 16, 2, "#ac7059");
    box(x + 12, y + 22, 16, 12, "#367173");
    box(x + 11, y + 26, 18, 8, i === 0 ? "#e86c4a" : "#479ca3");
    r(x + 13, y + 27, 14, 2, i === 0 ? "#ffa669" : "#78cbbb");
  }
  for (const x of [11, 149]) {
    plant(x, 44);
    plant(x, 104);
  }
  // 休憩コーナー
  box(7, 119, 57, 35, "#c46f68");
  r(10, 122, 51, 29, "#f0a17a");
  box(12, 122, 34, 16, "#26675e");
  for (const x of [15, 29]) {
    r(x, 124, 13, 5, "#7cc597");
    r(x, 130, 13, 5, "#52a98c");
  }
  box(19, 141, 21, 8, gold);
  r(24, 142, 4, 4, cream);
  r(32, 144, 5, 2, wood);
  plant(53, 141);
  box(116, 143, 24, 15, ink);
  r(117, 144, 22, 13, "#34506c");
  for (let i = 0; i < 5; i++) r(127 - i, 146 + i, 2 + i * 2, 1, cream);
  r(126, 151, 4, 4, cream);
  r(0, 157, 116, 3, ink);
  r(140, 157, 20, 3, ink);
}

export function draw(host: HTMLElement, ready: () => void, failed: () => void) {
  const game = new Phaser.Game({
    type: Phaser.CANVAS,
    width: size,
    height: size,
    parent: host,
    pixelArt: true,
    banner: false,
    audio: { noAudio: true },
    input: { keyboard: false, mouse: false, touch: false },
    scene: {
      create(this: Phaser.Scene) {
        try {
          const texture = this.textures.createCanvas("office", size, size)!;
          paint(texture.context);
          texture.refresh();
          this.add.image(0, 0, "office").setOrigin(0);
          this.game.events.once(Phaser.Core.Events.POST_RENDER, ready);
        } catch {
          failed();
        }
      },
    },
  });
  return () => {
    game.destroy(true);
    host.remove();
  };
}
