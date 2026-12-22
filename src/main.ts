import { projects, start, settle, result } from "./model";
import { office } from "./art";
document.querySelector("#office")!.innerHTML = office;
const panel = document.querySelector("section")!;
let state = start;
function screen(
  title: string,
  body: string,
  actions: [string, () => void][],
  week = state.week + 1,
) {
  panel.innerHTML = `<div class="stats"><span>第 ${week} / 4 週</span><strong>資金 ${state.cash}万円</strong></div><h1 tabindex="-1">${title}</h1>${body}`;
  for (const [label, action] of actions) {
    const b = document.createElement("button");
    b.textContent = label;
    b.onclick = action;
    panel.append(b);
  }
  panel.querySelector("h1")!.focus();
}
function select() {
  screen(
    "今週の案件を選ぶ",
    "<p>4週間で資金500万円を目指そう。毎週の固定費は30万円。資金がマイナスになると倒産です。</p>",
    projects.map((p, i) => [p.name + " を受注　→", () => choose(i)]),
  );
}
function choose(i: number) {
  const p = projects[i];
  screen(
    p.name,
    `<p>${p.question}</p>`,
    p.options.map(([name, cost, revenue, why], j) => [
      name + "　" + cost + "万円",
      () => {
        state = settle(state, i, j);
        const end = result(state);
        screen(
          end ?? "第" + state.week + "週の報告",
          `<p>${why}</p><p>売上 ${revenue} − 対策 ${cost} − 固定費 30<br>今週の収支　${revenue - cost - 30}万円<br>累計売上　${state.sales}万円</p>`,
          [
            [
              end ? "もう一度遊ぶ" : "次の週へ",
              () => {
                if (end) state = start;
                select();
              },
            ],
          ],
          state.week,
        );
      },
    ]),
  );
}
select();
