import { openOffice } from "./officeHome";
import { office } from "./art";
import { catalog, evaluate } from "./lessons";
import { blank, storage, type Move } from "./save";
import { start, order } from "./game";
import {
  outcome,
  team,
  fixedCost,
  weeklySalary,
  weeksPerYear,
  salesGoal,
  finalWeek,
} from "./company";
const room = document.querySelector("#office")!;
let displayedEmployees = -1;
const panel = document.querySelector("section")!;
const store = storage();
const loaded = store.load();
let session = loaded.session;
let save = loaded.data;
const notice = document.querySelector("#notice")!;
function status(ok: boolean) {
  notice.textContent = ok
    ? "この端末に自動保存"
    : store.blocked()
      ? "保存を停止しました。別タブの更新、未対応の形式、破損、または読込制限の可能性があります。既存データは保持されます。"
      : "保存できません。再読み込みで進行が失われる可能性があります。";
}
function persist() {
  status(store.write(save));
}
function reset() {
  if (!confirm("この端末の保存データと現在の進行をリセットしますか？")) return;
  const fresh = blank();
  if (
    !store.write(fresh, true) &&
    !confirm("保存データを消去できません。今回のみ最初から遊びますか？")
  )
    return;
  save = fresh;
  session = start();
  select();
}
document.querySelector<HTMLButtonElement>("#reset")!.onclick = reset;
status(!store.blocked());

const money = (n: number) => n.toLocaleString("ja-JP") + "万円";

function screen(
  title: string,
  content: string,
  action: string,
  submit: (form: HTMLFormElement) => void,
  report = false,
) {
  const s = session.company;
  if (displayedEmployees !== s.employees) {
    const view = office(s.employees);
    room.innerHTML = view.svg;
    document.querySelector("header small")!.textContent =
      "オフィス " + view.floor + "F";
    displayedEmployees = s.employees;
  }
  const week = report ? s.week : s.week + 1;
  const annual = !report && s.week % weeksPerYear === 0 ? 0 : s.annualSales;
  const staff = team(s);
  panel.innerHTML = `
 <div class="line"><b>${Math.ceil(week / weeksPerYear)}年目 ・ 第${((week - 1) % weeksPerYear) + 1}週</b><strong>資金 ${money(s.cash)}</strong></div>
 <div class="line"><span>年商 ${money(annual)}</span><span>開発力 ${staff.capacity}　社員 ${s.employees}人</span></div>
 <progress aria-label="年商1億円までの進捗" max="${salesGoal}" value="${annual}"></progress>
 <h1 tabindex="-1">${title}</h1><form>${content}<button type="submit">${action}</button></form>`;
  const form = panel.querySelector("form")!;
  const button = form.querySelector("button[type=submit]")!;
  const radios = form.querySelectorAll("input[type=radio]");
  function update() {
    button.toggleAttribute(
      "disabled",
      radios.length > 0 && !form.querySelector("input:checked[type=radio]"),
    );
  }
  for (const input of form.querySelectorAll("input")) {
    input.checked =
      input.name === "hire"
        ? save.draft.hire
        : input.name === "job"
          ? input.value === save.draft.id
          : input.value === String(save.draft.choice);
  }
  update();
  form.onchange = () => {
    update();
    const data = new FormData(form);
    if (report) return;
    if (save.page === "select") {
      save.draft.id = String(data.get("job") ?? "");
      save.draft.hire = data.has("hire");
    } else save.draft.choice = Number(data.get("answer"));
    persist();
  };
  form.onsubmit = (e) => {
    e.preventDefault();
    if (form.isConnected && !button.hasAttribute("disabled")) submit(form);
  };
  panel.querySelector("h1")!.focus({ preventScroll: true });
  window.scrollTo(0, 0);
  return form;
}

function select(resume = false) {
  if (!resume) {
    save.page = "select";
    save.draft = blank().draft;
    persist();
  }
  const s = session.company;
  const staff = team(s);
  const last = s.week === finalWeek - 1;
  const form = screen(
    "今週の案件を選ぶ",
    `
 <p>3年目の年商1億円が目標。資金がマイナスになると倒産です。毎週の固定費は${fixedCost}万円、給与は${staff.payroll}万円です。</p>
 ${last ? "" : `<label class="hire"><input type="checkbox" name="hire"><span>社員を1人採用する<small>翌週から開発力＋1 ・ 週給＋${weeklySalary}万円</small></span></label>`}
 <fieldset><legend>案件一覧 <small>金額は万円</small></legend>
 ${catalog.map((job) => `<label><input type="radio" name="job" value="${job.id}" required ${staff.capacity < job.requiredCapacity ? "disabled" : ""}><span>${job.name}<small>売上 ${job.revenue}　費用 ${job.cost}　必要開発力 ${job.requiredCapacity}</small></span></label>`).join("")}</fieldset>`,
    "受注する",
    (f) => {
      const data = new FormData(f);
      save.page = "learn";
      save.draft = {
        id: String(data.get("job")),
        hire: data.has("hire"),
        choice: null,
      };
      persist();
      learn(save.draft.id, save.draft.hire);
    },
  );
  form.querySelector("button")!.className = "sticky";
}

function learn(id: string, hire: boolean) {
  const { job, question: q, deliver } = order(session, id);
  const form = screen(
    job.name,
    `
 <p class="alert">${job.incident.description}</p>
 <fieldset><legend>${q.prompt}</legend>
 ${q.choices.map((text, i) => `<label><input type="radio" required name="answer" value="${i}">${text}</label>`).join("")}</fieldset>
 <p>誤答時は手戻り費用80万円が発生します。${hire ? "納品時に1人採用します。" : ""}</p>
 <button type="button">案件を選び直す</button>`,
    "納品する",
    (f) => {
      const previous = session;
      const choice = Number(new FormData(f).get("answer"));
      session = deliver(choice, hire).next;
      const move = { id, hire, choice };
      save.history.push(move);
      save.page = "report";
      save.draft = blank().draft;
      persist();
      report(previous, move);
    },
  );
  form.querySelector<HTMLButtonElement>("button[type=button]")!.onclick = () =>
    select();
}
function report(previous: typeof session, move: Move) {
  const { job, question: q } = order(previous, move.id);
  const before = previous.company;
  const hire = move.hire;
  const result = evaluate(move.id, q.id, move.choice, hire);
  const s = session.company;
  const end = outcome(s);
  const profit = s.cash - before.cash;
  screen(
    end ?? "今週の決算",
    `
  <h2>${result.correct ? "正解" : "不正解"} ・ ${q.choices[q.answer]}</h2>
  <p>${result.explanation} ${job.incident.explanation}</p>
  <div class="receipt">
  <div class="line">売上<b>${money(job.revenue)}</b></div>
  <div class="line">案件費 / 手戻り<span>${money(job.cost)} / ${money(result.rework)}</span></div>
  <div class="line">固定費 / 給与<span>${money(fixedCost)} / ${money(team(before).payroll)}</span></div>
  <div class="line">今週の収支<strong>${profit > 0 ? "+" : ""}${money(profit)}</strong></div></div>
  ${hire && !end ? `<p>1人採用。翌週の給与合計は${money(team(s).payroll)}です。</p>` : ""}
  ${end ? "<p>3年目の年商目標は1億円。資金がマイナスになると即倒産です。</p>" : ""}`,
    end ? "もう一度遊ぶ" : "次の週へ",
    () => {
      if (end) return reset();
      select();
    },
    true,
  );
}
if (save.page === "report")
  report(loaded.previous, save.history[save.history.length - 1]);
else if (save.page === "learn") learn(save.draft.id, save.draft.hire);
else select(true);

if (location.hash !== "#classic") openOffice();
