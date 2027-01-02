import { decide, pendingIdea, proposalText } from "./ideas";
import { serviceId, serviceReport, nextPopularity, hosting } from "./service";
import { conversation } from "./talk";
import {
  trait,
  bonus,
  skills,
  fields,
  assignment,
  profiles,
  levelStep,
} from "./growth";
import { furnitureView } from "./furnitureView";
import { pcPrice, pcSaving, purchase } from "./equipment";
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
import { forecast } from "./forecast";
import { catalog, evaluate, reworkCost } from "./lessons";
import { peopleLayer } from "./staffView";
import { roster, floorCount } from "./staff";
import { workDurationMs } from "./workClock";

const store = businessStore();
let { session, active, history } = store.load();
const money = (n: number) => n.toLocaleString("ja-JP") + "万円";

const signed = (n: number) => (n > 0 ? "+" : "") + money(n);
function estimateLine(f: ReturnType<typeof forecast>) {
  return `<div class="estimate"><span>予想収支</span><b class="${f.correct < 0 ? "loss" : ""}">正答 ${signed(f.correct)}</b><b class="${f.wrong < 0 ? "loss" : ""}">誤答 ${signed(f.wrong)}</b></div>`;
}

export function businessView(map: HTMLElement, studio = false) {
  const box = document.querySelector<HTMLElement>("#business")!;
  const dialog = document.querySelector("dialog")!;
  const notice = document.querySelector<HTMLElement>("#seatInfo")!;
  const people = peopleLayer(map, studio);
  const floor = document.querySelector<HTMLSelectElement>("#floor")!;
  const seats = map.querySelectorAll<HTMLButtonElement>(".desk");
  let staff = roster(session.company.employees + 1);
  let selected = -1;
  let rows: string[] = [];
  const buy = document.createElement("button");
  buy.id = "buyPc";
  notice.after(buy);
  const seatId = (i: number) => (staff.floor - 1) * seats.length + i;
  const upgraded = (i: number) =>
    session.pcs?.some((pc) => pc.seat === seatId(i)) ?? false;
  let teamProfiles = profiles(history);
  function describe() {
    const worker = staff.workers[selected];
    let text = active ? "社員をタップして会話" : "社員で会話・机の番号でPC強化";
    if (selected >= 0) {
      text = worker
        ? `席${selected + 1}・${rows[selected]}・${worker.name === "創業者" ? "固定費内" : "週給" + money(weeklySalary)}`
        : `席${selected + 1} ・ 空席`;
      if (upgraded(selected)) text += "・高性能PC";
      if (worker) {
        const profile = teamProfiles[seatId(selected)];
        text += `\n${trait(seatId(selected))}派・得意：${profile.skill}　Lv.${profile.level}　経験 ${profile.progress}/${levelStep}`;
      }
    }
    if (notice.textContent !== text) notice.textContent = text;
    buy.hidden = !!active || !worker || upgraded(selected);
    if (!buy.hidden) {
      buy.disabled = session.company.cash < pcPrice;
      buy.textContent = buy.disabled ? "資金不足" : "PC " + money(pcPrice);
    }
  }
  const menu = document.querySelector<HTMLElement>("#officeMenu")!;
  const edit = menu.querySelector<HTMLButtonElement>("#editFloor")!;
  const product = document.querySelector<HTMLButtonElement>("#product")!;
  product.onclick = () => {
    toggleOrders(true);
    const select = box.querySelector<HTMLSelectElement>(
      "select[name=project]",
    )!;
    select.value = serviceId;
    select.dispatchEvent(new Event("change", { bubbles: true }));
    select.focus({ preventScroll: true });
  };
  const orders = menu.querySelector<HTMLButtonElement>("#orders")!;
  const members = menu.querySelector<HTMLButtonElement>("#members")!;
  const back = document.createElement("button");
  back.id = "hangup";
  back.textContent = "箱庭に戻る";
  back.onclick = () => {
    toggleOrders(false);
    document.getElementById("telephone")?.focus();
  };
  if (studio) box.before(back);
  let ordering = false;
  function updateCompanySummary() {
    const summary = box.querySelector<HTMLElement>("#companySummary");
    if (summary)
      summary.hidden =
        ordering &&
        !!box.querySelector<HTMLSelectElement>("select[name=project]")?.value;
  }
  function toggleOrders(open: boolean) {
    ordering = open;
    back.hidden = !open;
    if (studio) {
      dialog.classList.toggle("ordering", open);
      map.inert = open || !!active?.result;
      floor.disabled =
        open || active?.clock.phase === "consultation" || !!active?.result;
      if (open) box.scrollTop = 0;
    }
    updateCompanySummary();
    box.classList.toggle("overview", !open && !active);
    orders.setAttribute("aria-expanded", String(open));
    orders.querySelector("span")!.textContent = open ? "戻る" : "案件";
    dialog.scrollTop = 0;
  }
  orders.onclick = () => {
    toggleOrders(!ordering);
    if (ordering) box.querySelector("select")?.focus({ preventScroll: true });
  };
  const directory = document.createElement("dialog");
  directory.id = "directory";
  directory.setAttribute("aria-label", "社員一覧");
  document.body.append(directory);
  members.onclick = () => {
    directory.innerHTML = "<header>社員一覧<button>閉じる</button></header>";
    directory.querySelector("button")!.onclick = () => directory.close();
    teamProfiles.forEach((p, id) => {
      const button = document.createElement("button");
      const level = Math.floor(id / seats.length) + 1;
      button.innerHTML = `<b>${idea?.seat === id ? "提案！ " : ""}${level}階　${id ? "社員" + id : "創業者"}</b><span>${p.skill}・${trait(id)}派　Lv.${p.level}</span>`;
      button.onclick = () => {
        directory.close();
        floor.value = String(level);
        changeFloor();
        people.actors[id % seats.length].click();
      };
      directory.append(button);
    });
    directory.showModal();
    directory.scrollTop = 0;
  };
  const furniture = furnitureView(map, edit, (next) => {
    if (active) return;
    const draft = new FormData(box.querySelector("form")!);
    session = next;
    redraw(draft);
  });
  buy.onclick = () => {
    if (
      active ||
      !staff.workers[selected] ||
      upgraded(selected) ||
      buy.disabled
    )
      return;
    const form = box.querySelector("form")!;
    const draft = new FormData(form);
    const id = seatId(selected);
    if (
      !confirm(`${staff.floor}階の席${selected + 1}に高性能PCを設置しますか？
価格 ${money(pcPrice)} ・ 購入後 ${money(session.company.cash - pcPrice)}
今週から1案件につき費用を最大${money(pcSaving)}削減（案件費は0円が下限）。売却できません。`)
    )
      return;
    session = purchase(session, id);
    seats[selected].classList.add("upgraded");
    redraw(draft);
  };
  function redraw(draft: FormData) {
    const wasOpen = ordering;
    const expanded = box.querySelector("details")!.open;
    view();
    toggleOrders(wasOpen);
    const select = box.querySelector("select")!;
    select.value = String(draft.get("project") ?? "");
    box.querySelector<HTMLSelectElement>("#lead")!.value = String(
      draft.get("lead") ?? "",
    );
    select.dispatchEvent(new Event("change"));
    box.querySelector<HTMLSelectElement>("#training")!.value = String(
      draft.get("training") ?? "",
    );
    const hire = box.querySelector<HTMLSelectElement>("#recruit");
    if (hire) hire.value = String(draft.get("recruit") ?? "");
    box.querySelector("details")!.open = expanded;
    box.querySelector("form")!.dispatchEvent(new Event("change"));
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
  const talk = conversation();
  let idea = pendingIdea(history);
  people.actors.forEach((actor, i) => {
    actor.onclick = () => {
      const worker = staff.workers[i];
      if (!worker) return;
      const id = seatId(i);
      const job = active;
      if (job && job.clock.runningSince !== null) {
        job.advance(performance.now(), "pause");
        view();
      }
      const p = teamProfiles[id];
      const isConsult =
        job?.clock.phase === "consultation" && (job.lead?.seat ?? 0) === id;
      const assign = () => {
        toggleOrders(true);
        const picker = box.querySelector<HTMLSelectElement>("#lead")!;
        picker.value = String(id);
        picker.dispatchEvent(new Event("change", { bubbles: true }));
        box.querySelector("details")!.open = true;
        picker.focus();
      };
      talk.open(
        worker.name,
        `${p.skill}・${trait(id)}派　Lv.${p.level}　経験 ${p.progress}/${levelStep}`,
        p.skill,
        session.company.week,
        () => {
          if (selected !== i) seats[i].click();
          seats[i].focus();
        },
        job ? undefined : assign,
        isConsult
          ? {
              prompt:
                "案件の相談：" +
                job.job.incident.description +
                " " +
                job.question.prompt,
              choices: job.question.choices,
              answer: (index) => {
                if (active === job && job.respond(index, performance.now()))
                  view();
              },
            }
          : undefined,
        !job && idea?.seat === id
          ? {
              prompt: proposalText(p.skill, idea.service),
              choose: (mode) => {
                const draft = new FormData(box.querySelector("form")!);
                history = decide(history, id, mode);
                redraw(draft);
                const updated = teamProfiles[id];
                return (
                  (mode === "試作"
                    ? "試作品ができました！本人の経験 +2"
                    : "勉強会を開きました！全員の経験 +1") +
                  `。
${worker.name} Lv.${updated.level}（経験 ${updated.progress}/${levelStep}）`
                );
              },
            }
          : undefined,
      );
    };
  });
  const dismiss = document.createElement("button");
  if (studio) {
    dismiss.id = "dismissDesk";
    dismiss.textContent = "閉じる";
    dismiss.onclick = () => {
      if (selected >= 0) seats[selected].click();
    };
    buy.after(dismiss);
  }
  const jump = document.createElement("button");
  jump.id = "findLead";
  notice.after(jump);
  const flags = Array.from(seats, (seat, i) => {
    const flag = document.createElement("span");
    flag.className = "deskFlag";
    if (studio) {
      seat.tabIndex = -1;
      people.actors[i].append(flag);
    } else seat.append(flag);
    return flag;
  });
  let before = teamProfiles;
  function markDesks(animate = false) {
    const job = active;
    const asking = job?.clock.phase === "consultation";
    const target = job?.lead?.seat ?? (asking ? 0 : idea?.seat);
    const destination =
      target === undefined ? undefined : Math.floor(target / seats.length) + 1;
    jump.hidden = !destination || destination === staff.floor;
    if (destination && target !== undefined) {
      jump.textContent = `${asking ? "相談" : idea ? "提案" : "担当"}：${destination}階へ`;
      jump.onclick = () => {
        floor.value = String(destination);
        changeFloor();
        seats[target % seats.length].focus();
      };
    }
    seats.forEach((seat, i) => {
      const id = seatId(i);
      const flag = flags[i];
      const name = staff.workers[i]?.name;
      const lead = job?.lead?.seat === id;
      let label = lead ? "担当" : "";
      let kind = "lead";
      if (idea?.seat === id) {
        label = "提案！";
        kind = "idea";
      } else if (asking && target === id) {
        label = "相談！";
        kind = "ask";
      } else if (job?.result && name) {
        const prev = before[id],
          next = teamProfiles[id];
        const up = next.level > prev.level;
        const gain =
          (next.level - prev.level) * levelStep + next.progress - prev.progress;
        label = up ? `↑Lv.${next.level}` : `経験+${gain}`;
        kind = up ? "up" : "xp";
      }
      flag.hidden = !label;
      flag.textContent = label;
      flag.dataset.kind = kind;
      flag.classList.toggle("pop", animate && kind === "up");
      seat.classList.toggle("assigned", lead);
      seat.setAttribute(
        "aria-label",
        [
          `席${i + 1}　${name ?? "空席"}`,
          lead && label !== "担当" ? "担当" : "",
          label,
        ]
          .filter(Boolean)
          .join("・"),
      );
    });
  }
  function changeFloor() {
    staff = roster(
      session.company.employees + 1,
      undefined,
      Number(floor.value),
    );
    furniture.paint(session, staff.floor);
    selected = -1;
    seats.forEach((button, i) => {
      button.classList.toggle("upgraded", upgraded(i));
      button.setAttribute("aria-pressed", "false");
      button.onclick = () => {
        selected = selected === i ? -1 : i;
        seats.forEach((b, j) =>
          b.setAttribute("aria-pressed", String(j === selected)),
        );
        describe();
      };
    });
    markDesks();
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
    store.write(history, active, false, session.pcs, session.shelves);
    lastWrite = performance.now();
    message();
  }
  function reset() {
    if (!confirm("箱庭の進行と保存データを消して最初から始めますか？")) return;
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

  let shownResult = active?.result ? active : undefined;
  box.hidden = false;
  setupFloors();
  function view(save = true) {
    if (save) persist();
    cancelAnimationFrame(frame);
    const s = session.company;
    const job = active;
    if (studio) {
      dialog.classList.toggle(
        "working",
        !!job && job.clock.runningSince !== null,
      );
      dialog.dataset.phase = job?.clock.phase ?? "idle";
      if (job?.clock.phase === "consultation") {
        const level = String(
          Math.floor((job.lead?.seat ?? 0) / seats.length) + 1,
        );
        if (floor.value !== level) {
          floor.value = level;
          changeFloor();
        }
      }
    }
    idea = job ? undefined : pendingIdea(history);
    before = profiles(history);
    teamProfiles = job?.result ? profiles([...history, entry(job)]) : before;
    markDesks(!!job?.result && save && !document.hidden && job !== shownResult);
    if (studio && job?.clock.phase === "consultation")
      map.dispatchEvent(new Event("consultation"));
    if (job?.result) shownResult = job;
    const service = serviceReport(session.popularity);
    const action = session.popularity ? "改良" : "新規開発";
    product.hidden = !!job;
    product.textContent = session.popularity ? "自社サービス" : "自社開発";
    const ledger = service.users
      ? `<br>利用料 +${money(service.income)} ／ サーバー −${money(service.maintenance)}`
      : "";
    const overview = service.users
      ? `<br>まちの順番帳　${service.users}人・人気 ${service.popularity}/100${ledger}<br>受託週は人気−1（下限10）`
      : "";
    menu.hidden = !!job;
    toggleOrders(false);
    furniture.paint(session, staff.floor);
    const week = s.week + 1;
    const heading = `<div class="line"><b>${Math.ceil(week / weeksPerYear)}年目 第${((week - 1) % weeksPerYear) + 1}週</b><strong>資金 ${money(job?.result?.next.company.cash ?? s.cash)}</strong></div>`;
    const annual = s.week % weeksPerYear === 0 ? 0 : s.annualSales;
    function show(html: string) {
      box.innerHTML = heading + html;
      if (studio) {
        document.querySelector("#office-title")!.textContent =
          box.querySelector("b")!.textContent;
        document.querySelector("#funds")!.textContent =
          box.querySelector("strong")!.textContent;
        box.scrollTop = 0;
      }
      dialog.scrollTop = 0;
    }
    if (!job) {
      showStaff();
      const capacity = team(s).capacity;
      show(`<p id="companySummary">社員${s.employees}人 ・ 開発力${capacity} ・ 年商${money(annual)}<br>目標は3年目の年商1億円${overview}</p>

 <form><label>案件<select name="project" required><option value="">選択してください</option>
 ${catalog.map((j) => `<option value="${j.id}" ${j.requiredCapacity > capacity ? "disabled" : ""}>${j.id === serviceId ? "自社・" + j.name : j.name + "（必要 " + j.requiredCapacity + "）"}</option>`).join("")}</select></label>
 <div id="quote">毎週の固定費 ${fixedCost}万円 ・ 給与 ${money(team(s).payroll)}</div>
 <details><summary></summary>
 <label>担当<select id="lead" name="lead"><option value="">指定なし</option>${teamProfiles.map((p, i) => `<option value="${i}">${i === 0 ? "創業者" : "社員" + i}・${p.skill} Lv.${p.level}</option>`).join("")}</select></label>
 <div id="trainingRow" hidden><label>育成<select name="training" id="training" disabled></select></label></div>
 ${week === finalWeek ? "" : `<label>採用<select name="recruit" id="recruit"><option value="">採用なし</option>${skills.map((skill) => `<option value="${skill}">${skill}</option>`).join("")}</select></label><div id="salary">採用すると翌週から週給${weeklySalary}万円</div>`}
 </details><button disabled>受注して作業開始　▶</button></form>`);
      const form = box.querySelector("form")!;
      const select = form.querySelector("select")!;
      const picker = form.querySelector<HTMLSelectElement>("#lead")!;
      const chosen = () =>
        assignment(
          select.value,
          teamProfiles,
          picker.value === "" ? undefined : Number(picker.value),
        );
      const training = form.querySelector<HTMLSelectElement>("#training")!;
      const row = form.querySelector<HTMLElement>("#trainingRow")!;
      picker.onchange = select.onchange = (event) => {
        const lead = chosen();
        if (event.target === picker || training.disabled) {
          row.hidden = training.disabled = !lead;
          training.replaceChildren();
          if (lead) {
            const seat = lead.seat;
            training.add(new Option(trait(seat) + "派・通常（追加なし）", ""));
            training.add(
              new Option(
                "実践・納品で経験 +" + bonus(seat, "実践", true),
                "実践",
              ),
            );
            training.add(
              new Option(
                "研究・正答で経験 +" + bonus(seat, "研究", true),
                "研究",
              ),
            );
          }
        }
        const item = catalog.find((j) => j.id === select.value);
        form.querySelector("button")!.disabled = !item;
        const own = item?.id === serviceId;
        form.querySelector("button")!.textContent = own
          ? action + "を開始　▶"
          : "受注して作業開始　▶";
        updateCompanySummary();
        const quote = form.querySelector("#quote")!;
        if (!item) {
          quote.textContent = "案件を選んでください";
          return;
        }
        const f = forecast(session, item, lead);
        const plan = own
          ? `<div class="plan">店舗向け順番待ちアプリ・1週・必要1<br>${week === finalWeek ? "最終週のため開発後の収入なし" : `翌週の利用料：正答 ${nextPopularity(session.popularity, serviceId, true)}万／誤答 ${nextPopularity(session.popularity, serviceId, false)}万（維持費 週${hosting}万円）`}</div>`
          : "";
        quote.innerHTML = `${plan}${estimateLine(f)}${own ? "開発費" : `受託売上 ${money(item.revenue)} ・ 案件費`} ${money(f.cost)}${f.equipment ? "（設備で" + money(f.equipment) + "減）" : ""} ／ 固定費・給与 ${money(fixedCost + team(s).payroll)} ／ ${fields[item.id]}・手戻り（誤答時 ${money(f.rework)}）${ledger}`;
      };
      const options = form.querySelector("details")!;
      const summary = options.querySelector("summary")!;
      const startButton = form.querySelector("button")!;
      function fitOrder() {
        if (
          !form.isConnected ||
          !form.offsetHeight ||
          (!options.open && !service.users && select.value !== serviceId)
        )
          return;
        const bottom = startButton.getBoundingClientRect().bottom;
        const overflow =
          bottom -
          dialog.getBoundingClientRect().bottom +
          8 +
          parseFloat(getComputedStyle(dialog).paddingBottom);
        if (overflow > 0) dialog.scrollTop += overflow;
      }
      function summarize() {
        const lead = chosen();
        const recruit = form.querySelector<HTMLSelectElement>("#recruit");
        summary.textContent = [
          lead ? lead.name + "・" + (training.value || "通常") : "担当・育成",
          recruit
            ? recruit.value
              ? "採用：" + recruit.value
              : "採用なし"
            : "最終週",
        ].join(" ／ ");
        fitOrder();
      }
      form.onchange = summarize;
      options.ontoggle = () => {
        if (options.open || service.users || select.value === serviceId)
          fitOrder();
        else dialog.scrollTop = 0;
      };
      summarize();
      form.onsubmit = (e) => {
        e.preventDefault();
        if (active || !form.isConnected || !select.value) return;
        const recruit =
          form.querySelector<HTMLSelectElement>("#recruit")?.value || undefined;
        active = begin(
          session,
          select.value,
          !!recruit,
          performance.now(),
          chosen(),
          recruit,
          training.value === "実践" || training.value === "研究"
            ? training.value
            : undefined,
        );
        view();
      };
      return;
    }
    const q = job.question;
    showStaff();
    const owner = job.lead ? `（担当：${job.lead.name}）` : "";
    const title = `<h2>${job.job.name}${owner}</h2>`;
    if (job.result) {
      const next = job.result.next.company;
      const promoted = before.flatMap((p, i) =>
        teamProfiles[i].level > p.level
          ? [`${i === 0 ? "創業者" : "社員" + i} Lv.${teamProfiles[i].level}`]
          : [],
      );
      const end = outcome(next);
      const f = forecast(session, job.job, job.lead);
      const actual = next.cash - s.cash;
      const diff = actual - (job.result.correct ? f.correct : f.wrong);
      const saved = job.result.correct ? 0 : reworkCost - job.result.rework;
      const after = serviceReport(job.result.next.popularity);
      const productSummary = after.users
        ? `<p class="plan">まちの順番帳　${after.users}人・人気 ${after.popularity}/100${end ? "" : `<br>翌週の利用料 ${money(after.income)} ／ 維持費 ${money(after.maintenance)}`}</p>`
        : "";
      show(`<h2>${end ?? (job.job.id === serviceId ? (service.users ? "改良完了" : "リリース完了") : "納品完了")} ・ 100%</h2>
 ${estimateLine(f)}
 <div class="receipt"><strong>${job.result.correct ? "正答" : "誤答"}・実収支 ${signed(actual)}（予想差 ${signed(diff)}）</strong><br>${job.job.id === serviceId ? "開発費" : `受託売上 ${money(job.job.revenue)} ／ 案件費`} ${money(f.cost)}${ledger}<br>手戻り ${money(job.result.rework)}${owner} ／ 給与 ${money(team(s).payroll)}<br>固定費 ${money(fixedCost)}<br>削減額：設備 ${money(f.equipment)} ・ 担当 ${money(saved)}${job.hire && !end ? `<br>翌週の給与 ${money(team(next).payroll)}（+${money(weeklySalary)}）` : ""}<br><strong>決算後の資金 ${money(next.cash)}</strong><br>年商 ${money(next.annualSales)} ・ 社員 ${next.employees}人${job.recruit && !end ? `<br>採用：社員${next.employees}（${job.recruit}）・翌週から参加` : ""}<br>参加者全員に経験 +${job.result.correct ? 2 : 1}（納品 +1、正答でさらに +1）${job.training && job.lead ? `<br>${job.lead.name}の${job.training}追加経験 +${bonus(job.lead.seat, job.training, job.result.correct)}` : ""}</div>
 ${productSummary}
 ${promoted.length ? `<p class="promotions">昇級　${promoted.join("、")}</p>` : ""}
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
      show(`<h2>50% ・ ${job.lead?.name ?? "創業者"}からの相談</h2><p>${job.job.incident.description}</p><b>${q.prompt}</b>
 ${q.choices.map((text) => `<button>${text}</button>`).join("")}<small>選択すると回答が確定します。誤答時は手戻り費用${money(reworkCost - (job.lead?.discount ?? 0))}です。</small>`);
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
      ? evaluate(job.job.id, q.id, job.answer!, job.hire, job.lead?.discount)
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
    furniture.remove();
    product.hidden = true;
    menu.hidden = true;
    back.remove();
    directory.remove();
    dismiss.remove();
    jump.remove();
    buy.remove();
    statusBar.remove();
    document.removeEventListener("visibilitychange", visibility);
    talk.remove();
    people.remove();
    box.hidden = true;
    box.replaceChildren();
    floor.hidden = true;
    floor.onchange = null;
  };
}
