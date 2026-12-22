// 自作のピクセル画。1フロアに創業者を含む4人分の机を配置する。
const seats = 4;
const shirts = ["#18958e", "#e16651", "#7663ac", "#4283b7"];
const hair = ["#382e49", "#853f39", "#312c40", "#804933"];
const skin = ["#ffca91", "#ffd6ae", "#c88458", "#f4b47d"];

function person(i: number) {
  return `<g class="worker" style="--delay:-${i * 0.7}s">
 <path fill="#363352" d="M5 16H18V18H20V29H3V18H5Z"/>
 <path fill="${shirts[i]}" d="M6 17H17V19H19V27H5V19H6Z"/>
 <path fill="#fff2ce" d="M9 17H14V19H12V21H10V19H9Z"/>
 <g class="head">
 <path fill="${hair[i]}" d="M5 2H8V0H16V2H19V5H21V14H18V16H5V14H3V5H5Z"/>
 ${i === 1 ? '<path fill="#853f39" d="M3 5H0V15H4V12H6V6Z"/>' : ""}
 <path fill="${skin[i]}" d="M7 6H18V8H20V14H18V16H9V15H7V13H5V10H7Z"/>
 <path fill="${hair[i]}" d="M7 5H19V7H16V6H14V8H10V10H7Z"/>
 <path class="eyes" fill="#322c42" d="M11 10H13V12H11ZM17 10H19V12H17Z"/>
 <path fill="#b4574b" d="M14 13H16V14H14Z"/>
 ${i === 2 ? '<path stroke="#242648" fill="none" d="M9 9H14V13H9ZM15 9H20V13H15ZM14 10H15"/>' : ""}
 </g>
 <path class="hand" fill="${skin[i]}" d="M10 23H17V26H10Z"/>
 </g>`;
}

function desk(i: number, active: boolean) {
  return `<g transform="translate(${6 + i * 39} 30)">
 <path fill="#73465c" d="M0 37H33V39H0Z"/>
 <path fill="#423951" d="M2 15H14V29H11V34H15V36H2V34H6V29H2Z"/>
 <path fill="#856782" d="M4 17H12V26H4Z"/>
 ${active ? person(i) : ""}
 <path fill="#342d49" d="M0 26H32V31H30V37H27V31H5V37H2V31H0Z"/>
 <path fill="#ee995e" d="M0 26H32V29H0Z"/>
 <path fill="#ffda88" d="M0 26H32V27H0Z"/>
 <path fill="#36324d" d="M17 13H32V24H26V25H29V26H19V25H23V24H17Z"/>
 <path fill="${active ? "#116376" : "#574e68"}" d="M19 15H30V22H19Z"/>
 ${active ? '<path fill="#72f1ce" d="M20 16H26V17H20ZM22 18H29V19H22ZM22 20H25V21H22Z"/><path class="cursor" fill="#ffe193" d="M26 20H28V21H26Z"/>' : ""}
 </g>`;
}

export function office(employees: number) {
  const floor = Math.floor(employees / seats) + 1;
  const occupied = (employees % seats) + 1;
  const svg = `<svg role="img" aria-label="${floor}階のオフィス、4席中${occupied}席を使用中" viewBox="0 0 160 72" shape-rendering="crispEdges">
 <path fill="#ffd9a0" d="M0 0H160V72H0Z"/>
 <path fill="#eca370" d="M0 0H160V3H0ZM0 37H160V53H0Z"/>
 <path fill="#a86160" d="M0 49H160V72H0Z"/>
 <path stroke="#c77a64" stroke-width="2" d="M0 55H160M0 62H160M0 70H160"/>
 <path fill="#5c4056" d="M31 5H129V30H31Z"/>
 <path fill="#75cddd" d="M33 7H127V28H33Z"/>
 <path fill="#fff2c9" d="M42 10H48V12H50V17H48V19H42V17H40V12H42ZM81 12H91V14H96V16H78V14H81ZM116 9H121V11H124V13H112V11H116Z"/>
 <path fill="#50879f" d="M33 28V22H41V24H54V15H61V20H69V23H85V19H99V22H107V16H116V22H127V28Z"/>
 <path stroke="#543f59" stroke-width="2" d="M64 6V29M96 6V29"/>
 <path fill="#955455" d="M29 29H131V31H29ZM4 25H26V28H4Z"/>
 <path fill="#30796a" d="M8 15H12V25H8ZM17 12H21V25H17Z"/>
 <path fill="#cf5651" d="M13 14H17V25H13ZM21 17H24V25H21Z"/>
 <path fill="#267766" d="M143 25V21H138V14H142V17H144V10H148V18H151V14H155V21H149V25Z"/>
 <path fill="#cb6047" d="M140 24H152V30H140Z"/>
 <path fill="#99515a" d="M136 30H156V32H136Z"/>
 ${Array.from({ length: seats }, (_, i) => desk(i, i < occupied)).join("")}
 </svg>`;
  return { floor, svg };
}
