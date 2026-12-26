import { businessStore, businessKey, entry } from "./businessSave";
import { start } from "./game";
import { begin } from "./simulation";
import {
  finalWeek,
  weeksPerYear,
  team,
  weeklySalary,
  fixedCost,
  outcome,
} from "./company";
import { catalog, evaluate } from "./lessons";
import { peopleLayer } from "./staffView";
import { roster, floorCount } from "./staff";
import { workDurationMs } from "./workClock";

const store = businessStore();
let { session, active, history } = store.load();
const money = (n: number) => n.toLocaleString("ja-JP") + "万円";

export function businessView(map: HTMLElement) {
  const box = document.querySelector<HTMLElement>("#business")!;
  const dialog = document.querySelector("dialog")!;
  const notice = document.querySelector<HTMLElement>("#seatInfo")!;
  const people = peopleLayer(map);
  const floor = document.querySelector<HTMLSelectElement>("#floor")!;
  const seats = map.querySelectorAll("button");
  let staff = roster(session.company.employees + 1);
  let selected = -1;
  let rows: string[] = [];
  function describe() {
    const worker = staff.workers[selected];
    const text =
      selected < 0
        ? "机をタップして社員を確認"
        : !worker
          ? `席${selected + 1} ・ 空席`
          : `席${selected + 1} ・ ${rows[selected]} ・ ${worker.name === "創業者" ? "固定費内" : "週給" + money(weeklySalary)}`;
    if (notice.textContent !== text) notice.textContent = text;
  }
  function showStaff() {
    const job = active;
    rows = people.render(staff, job?.clock.elapsedMs ?? 5000);
    const state = !job
      ? "待機中"
      : job.result
        ? "納品済み"
        : job.clock.phase === "consultation"
          ? "相談中"
          : job.clock.runningSince === null
            ? "一時停止"
            : null;
    if (state) rows = staff.workers.map((w) => w.name + "・" + state);
    describe();
    const status = box.querySelector("#status");
    const summary = rows.join("　");
    if (status && status.textContent !== summary) status.textContent = summary;
  }
  function changeFloor() {
    staff = roster(
      session.company.employees + 1,
      undefined,
      Number(floor.value),
    );
    selected = -1;
    seats.forEach((button, i) => {
      button.setAttribute("aria-pressed", "false");
      button.setAttribute(
        "aria-label",
        `席${i + 1}　${staff.workers[i]?.name ?? "空席"}`,
      );
      button.onclick = () => {
        selected = selected === i ? -1 : i;
        seats.forEach((b, j) =>
          b.setAttribute("aria-pressed", String(j === selected)),
        );
        describe();
      };
    });
    showStaff();
  }
  function setupFloors() {
    const count = floorCount(session.company.employees + 1);
    floor.replaceChildren(
      ...Array.from(
        { length: count },
        (_, i) => new Option(i + 1 + "階", String(i + 1)),
      ),
    );
    floor.value = String(count);
    floor.hidden = count === 1;
    floor.onchange = changeFloor;
    document.querySelector("#office-title")!.textContent = "IT社長物語";
    changeFloor();
  }
  let frame = 0;
  let lastWrite = performance.now();
  const statusBar = document.createElement("div");
  statusBar.id = "businessSave";
  statusBar.innerHTML =
    '<span role="status"></span><button>箱庭リセット</button>';
  box.after(statusBar);
  function message() {
    statusBar.classList.toggle("warning", !!store.warning);
    statusBar.querySelector("span")!.textContent =
      store.warning || "箱庭・自動保存";
  }
  function persist() {
    store.write(history, active);
    lastWrite = performance.now();
    message();
  }
  function reset() {
    if (
      !confirm(
        "箱庭の進行と保存データを消して最初から始めますか？ クラシックは残ります。",
      )
    )
      return;
    store.write([], undefined, true);
    message();
    if (
      store.warning &&
      !confirm("保存をリセットできません。今回の画面だけ初期化しますか？")
    )
      return;
    history = [];
    session = start();
    active = undefined;

    refreshTeam();
  }
  function refreshTeam() {
    setupFloors();
    view();
  }
  statusBar.querySelector("button")!.onclick = reset;
  function otherTab(e: StorageEvent) {
    if (e.key === businessKey || e.key === null) {
      store.changed();
      message();
    }
  }
  window.addEventListener("storage", otherTab);
  message();

  box.hidden = false;
  setupFloors();
  function view(save = true) {
    if (save) persist();
    cancelAnimationFrame(frame);
    const s = session.company;
    const job = active;
    const week = s.week + 1;
    const heading = `<div class="line"><b>${Math.ceil(week / weeksPerYear)}年目 第${((week - 1) % weeksPerYear) + 1}週</b><strong>資金 ${money(job?.result?.next.company.cash ?? s.cash)}</strong></div>`;
    const annual = s.week % weeksPerYear === 0 ? 0 : s.annualSales;
    function show(html: string) {
      box.innerHTML = heading + html;
      dialog.scrollTop = 0;
    }
    if (!job) {
      showStaff();
      const capacity = team(s).capacity;
      show(`<p>社員${s.employees}人 ・ 開発力${capacity} ・ 年商${money(annual)}<br>目標は3年目の年商1億円</p>

 <form><label>案件<select name="project" required><option value="">選択してください</option>
 ${catalog.map((j) => `<option value="${j.id}" ${j.requiredCapacity > capacity ? "disabled" : ""}>${j.name}（必要 ${j.requiredCapacity}）</option>`).join("")}</select></label>
 <div id="quote">毎週の固定費 ${fixedCost}万円 ・ 給与 ${money(team(s).payroll)}</div>
 ${week === finalWeek ? "" : `<label><input type="checkbox" name="hire">1人採用（翌週から週給${weeklySalary}万円）</label>`}
 <button disabled>受注して作業開始　▶</button></form>`);
      const form = box.querySelector("form")!;
      const select = form.querySelector("select")!;
      select.onchange = () => {
        const item = catalog.find((j) => j.id === select.value);
        form.querySelector("button")!.disabled = !item;
        form.querySelector("#quote")!.textContent = item
          ? `売上 ${money(item.revenue)} ・ 案件費 ${money(item.cost)} ／ 固定費・給与 ${money(fixedCost + team(s).payroll)}`
          : "案件を選んでください";
      };
      form.onsubmit = (e) => {
        e.preventDefault();
        if (active || !form.isConnected || !select.value) return;
        active = begin(
          session,
          select.value,
          new FormData(form).has("hire"),
          performance.now(),
        );
        view();
      };
      return;
    }
    const q = job.question;
    showStaff();
    const title = `<h2>${job.job.name}</h2>`;
    if (job.result) {
      const next = job.result.next.company;
      const end = outcome(next);
      show(`<h2>${end ?? "納品完了"} ・ 100%</h2>
 <div class="receipt">売上 ${money(job.job.revenue)} ／ 案件費 ${money(job.job.cost)}<br>手戻り ${money(job.result.rework)} ／ 給与 ${money(team(s).payroll)}<br>固定費 ${money(fixedCost)} ／ 収支 ${money(next.cash - s.cash)}<br><strong>決算後の資金 ${money(next.cash)}</strong><br>年商 ${money(next.annualSales)} ・ 社員 ${next.employees}人</div>
 <button>${end ? "もう一度遊ぶ" : "次の週へ"}</button>`);
      box.querySelector("button")!.onclick = () => {
        if (active !== job || !job.result) return;
        if (end) return reset();
        history.push(entry(job));
        session = job.result.next;
        active = undefined;
        refreshTeam();
      };
      return;
    }
    if (job.clock.phase === "consultation") {
      show(`<h2>50% ・ 開発チームからの相談</h2><p>${job.job.incident.description}</p><b>${q.prompt}</b>
 ${q.choices.map((text) => `<button>${text}</button>`).join("")}<small>選択すると回答が確定します。誤答時は手戻り費用80万円です。</small>`);
      box.querySelectorAll("button").forEach(
        (b, i) =>
          (b.onclick = () => {
            if (job.respond(i, performance.now())) view();
          }),
      );
      return;
    }
    const answered = job.answer !== undefined;
    const feedback = answered
      ? evaluate(job.job.id, q.id, job.answer!, job.hire)
      : null;
    const paused = job.clock.runningSince === null;
    show(
      title +
        `<div class="line"><span id="status">${rows.join("　")}</span><b id="percent"></b></div>
 <progress aria-label="開発進捗" max="${workDurationMs}"></progress>
 ${feedback && paused ? `<p>${feedback.correct ? "正解" : "不正解"} ・ 手戻り ${money(feedback.rework)}<br>${feedback.explanation}</p>` : ""}
 <div class="playback"><button id="run">${paused ? "作業を再開" : "一時停止"}</button><button id="rate">${job.clock.speed}倍速</button></div>`,
    );
    function command(action: "pause" | "resume" | 1 | 2) {
      job!.advance(performance.now(), action);
      view();
    }
    box.querySelector<HTMLButtonElement>("#run")!.onclick = () =>
      command(paused ? "resume" : "pause");
    box.querySelector<HTMLButtonElement>("#rate")!.onclick = () =>
      command(job.clock.speed === 1 ? 2 : 1);
    const bar = box.querySelector("progress")!;
    const percent = box.querySelector("#percent")!;

    const tick = () => {
      if (job.advance(performance.now(), "tick")) return view();
      if (performance.now() - lastWrite >= 5000) persist();
      bar.value = job.clock.elapsedMs;
      const text = Math.floor((bar.value / workDurationMs) * 100) + "%";
      if (percent.textContent !== text) percent.textContent = text;
      showStaff();
      if (job.clock.runningSince !== null) frame = requestAnimationFrame(tick);
    };
    tick();
  }
  function visibility() {
    if (!active) return;
    active.advance(performance.now(), document.hidden ? "hide" : "show");
    view();
  }
  function suspend() {
    if (!active) return;
    active.advance(performance.now(), "pause");
    view();
  }
  window.addEventListener("pagehide", suspend);
  document.addEventListener("visibilitychange", visibility);
  if (active) visibility();
  else view(false);
  return () => {
    cancelAnimationFrame(frame);
    active?.advance(performance.now(), "pause");
    if (active) persist();
    window.removeEventListener("pagehide", suspend);
    window.removeEventListener("storage", otherTab);
    statusBar.remove();
    document.removeEventListener("visibilitychange", visibility);
    people.remove();
    box.hidden = true;
    box.replaceChildren();
    floor.hidden = true;
    floor.onchange = null;
  };
}
