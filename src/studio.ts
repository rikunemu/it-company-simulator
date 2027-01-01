// 座標は縦長の原画に対する割合。机の前に座った社員の中心を基準にする。
const centers = [
  [39, 42],
  [75, 43],
  [30, 55],
  [68, 56],
];
export function positionStudioSeat(element: HTMLElement, i: number) {
  element.style.left = centers[i][0] + "%";
  element.style.top = centers[i][1] + "%";
}

// 背中側から見た社員。服とヘッドホンで個体を区別する。
export function seatedPerson(index: number) {
  const shirt = ["#ff842d", "#299eaa", "#b675df", "#4d82e3"][index];
  const hair = ["#56352d", "#873f36", "#363050", "#9e5935"][index];
  return `<svg aria-hidden="true" viewBox="0 0 40 46" stroke="#302433" stroke-width="1.4" stroke-linejoin="round">
 <path fill="${shirt}" d="M6 42V32L3 28L7 24L13 27H27L34 24L38 28L33 34V42Z"/>
 <path fill="#ffcf98" d="M4 30Q-2 23 5 22L8 26ZM34 29L31 25Q40 19 38 27Z"/>
 <path fill="${shirt}" d="M9 24Q18 19 31 24L29 31L20 35L10 31Z"/>
 <path fill="${hair}" d="M8 20L5 18L6 13L3 11L8 8V4L13 6L19 1L21 4L28 2L27 6L34 7L32 10L36 15L33 16L32 22L29 24L28 28L22 27L19 29L13 27L9 28Z"/>
 <path fill="#fff" opacity=".22" stroke="none" d="M8 14L13 8L13 11L19 9L15 14L13 13Z"/>
 <path fill="none" stroke="#2b2738" stroke-width="3" d="M6 18Q6 5 20 5Q34 5 34 18"/>
 <rect x="4" y="15" width="6" height="10" rx="3" fill="${shirt}"/><rect x="30" y="15" width="6" height="10" rx="3" fill="${shirt}"/>
 <path fill="#227977" d="M7 44V37Q7 33 11 33H27Q31 33 31 37V44Z"/>
 <path stroke="#75d0bc" d="M9 37Q9 35 13 35H26" fill="none"/></svg>`;
}

export async function studioScene(map: HTMLElement, orders: HTMLButtonElement) {
  const image = new Image();
  image.src = new URL("studio.png", document.baseURI).href;
  await image.decode();
  // 同じ原画から壁・床・手前のカウンターを別々に合成する。
  const scenery = document.createElement("div");
  scenery.id = "scenery";
  for (const [name, clip] of [
    [
      "walls",
      "polygon(0 0,100% 0,100% 39.5%,82% 39%,82% 37%,70% 36.8%,70% 39%,52% 39%,52% 38.4%,46% 38.4%,46% 36%,34% 36%,34% 39%,24% 39%,0 62%)",
    ],
    [
      "floor",
      "polygon(0 61%,24% 38.8%,100% 38.5%,100% 61%,71% 66%,71% 82%,0 81%)",
    ],
    ["desksBack", "inset(36% 12% 49.5% 27%)"],
    ["desksFront", "inset(49% 17% 35% 18%)"],
    [
      "counter",
      "polygon(0 66%,49% 67%,49% 80%,70% 80%,70% 65%,100% 59%,100% 100%,0 100%)",
    ],
  ]) {
    const layer = image.cloneNode() as HTMLImageElement;
    layer.alt = "";
    layer.className = name;
    layer.style.clipPath = clip;
    scenery.append(layer);
  }
  const phone = document.createElement("button");
  phone.id = "telephone";
  phone.ariaLabel = "赤い電話で案件を選ぶ";
  phone.innerHTML = `<span>✉ 案件</span><svg aria-hidden="true" viewBox="0 0 64 48" stroke="#502035" stroke-width="2" stroke-linejoin="round">
 <ellipse cx="32" cy="41" rx="28" ry="5" fill="#53253766" stroke="none"/>
 <path fill="#9c1e27" d="M8 34H56V41L50 44H14L8 41Z"/>
 <path fill="#ee3831" d="M19 11H45L56 35L52 39H12L8 35Z"/>
 <ellipse cx="32" cy="28" rx="13" ry="9" fill="#fff2c5"/>
 <ellipse cx="32" cy="28" rx="10" ry="6" stroke-width="3" stroke-dasharray="3 3" fill="#feaa65"/>
 <path fill="#f3322b" d="M3 16Q4 3 30 3Q59 3 61 16L58 21L47 20L44 13Q32 10 20 13L17 20L5 21Z"/>
 <path stroke="#ffad85" stroke-width="3" fill="none" d="M10 12Q14 5 40 7"/></svg>`;
  phone.onclick = () => orders.click();
  map.prepend(scenery, phone);
}
