import { type Decision, pendingIdea } from "./ideas";
import { type Training, assignment, profiles, skills } from "./growth";
import { place, type Shelf } from "./furniture";
import { purchase, type PC } from "./equipment";
import { order, start } from "./game";
import { begin } from "./simulation";
import { finalWeek, outcome } from "./company";
import { workDurationMs } from "./workClock";

export const businessKey = "it-company-simulator:v2";
type Job = ReturnType<typeof begin>;
type RecordEntry = {
  id: string;
  question: string;
  hire: boolean;
  lead?: number;
  recruit?: string;
  training?: Training;
  decision?: Decision;
  answer: number;
};
type Pending = Omit<RecordEntry, "answer"> & {
  answer: number | null;
  elapsed: number;
  speed: 1 | 2;
};
export type History = RecordEntry[];

export function entry(job: Job): RecordEntry {
  if (!job.result || job.answer === undefined) throw Error("未納品");
  return {
    id: job.job.id,
    question: job.question.id,
    hire: job.hire,
    training: job.training,
    recruit: job.recruit,
    lead: job.lead?.seat,
    answer: job.answer,
  };
}

export function encode(
  history: History,
  job?: Job,
  pcs?: PC[],
  shelves?: Shelf[],
) {
  const pending: Pending | null = job
    ? {
        id: job.job.id,
        question: job.question.id,
        hire: job.hire,
        training: job.training,
        recruit: job.recruit,
        lead: job.lead?.seat,
        answer: job.answer ?? null,
        elapsed: job.clock.elapsedMs,
        speed: job.clock.speed,
      }
    : null;
  // 決算画面の週はpendingだけに置き、次週へ進んだ時点で履歴に移す。
  return JSON.stringify({ version: 2, history, pending, pcs, shelves });
}

export function decode(raw: string) {
  const data = JSON.parse(raw);
  if (
    data.version !== 2 ||
    !Array.isArray(data.history) ||
    data.history.length >= finalWeek
  )
    throw Error("保存形式");
  const history: History = data.history;
  let session = start();
  function validate(record: RecordEntry | Pending) {
    if (
      typeof record.hire !== "boolean" ||
      (record.training !== undefined &&
        (record.lead === undefined ||
          !["実践", "研究"].includes(record.training))) ||
      (record.recruit !== undefined &&
        (!record.hire || !skills.includes(record.recruit))) ||
      (session.company.week === finalWeek - 1 && record.hire) ||
      order(session, record.id).question.id !== record.question
    )
      throw Error("案件");
  }
  const pcs: PC[] = data.pcs === undefined ? [] : data.pcs;
  if (!Array.isArray(pcs) || pcs.length > finalWeek) throw Error("設備");
  const shelves: Shelf[] = data.shelves === undefined ? [] : data.shelves;
  if (!Array.isArray(shelves)) throw Error("書棚");
  let shelfIndex = 0;
  let cursor = 0;
  function applyPurchases() {
    while (
      shelfIndex < shelves.length &&
      shelves[shelfIndex].week === session.company.week
    ) {
      const shelf = shelves[shelfIndex++];
      session = place(session, shelf.floor, shelf.slot, undefined, shelf.kind);
    }
    while (cursor < pcs.length && pcs[cursor].week === session.company.week) {
      session = purchase(session, pcs[cursor++].seat);
    }
  }
  function leadFor(record: RecordEntry | Pending) {
    if (record.lead === undefined) return undefined;
    return assignment(
      record.id,
      profiles(history.slice(0, session.company.week)),
      record.lead,
    );
  }
  for (const move of history) {
    applyPurchases();
    validate(move);
    if (move.decision !== undefined) {
      const idea = pendingIdea([
        ...history.slice(0, session.company.week),
        { ...move, decision: undefined },
      ]);
      if (
        !idea ||
        !move.decision ||
        idea.seat !== move.decision.seat ||
        !["試作", "勉強会"].includes(move.decision.mode)
      )
        throw Error("社員提案");
    }
    session = order(session, move.id, leadFor(move)).deliver(
      move.answer,
      move.hire,
    ).next;
  }
  applyPurchases();
  if (cursor !== pcs.length || shelfIndex !== shelves.length)
    throw Error("購入週");
  if (outcome(session.company)) throw Error("終了済み");
  const p: Pending | null = data.pending;
  let active: Job | undefined;
  if (p !== null) {
    validate(p);
    if (p.decision !== undefined) throw Error("未決算の社員提案");
    const half = workDurationMs / 2;
    if (
      !Number.isFinite(p.elapsed) ||
      p.elapsed < 0 ||
      p.elapsed > workDurationMs ||
      ![1, 2].includes(p.speed) ||
      (p.elapsed < half && p.answer !== null) ||
      (p.elapsed > half && p.answer === null)
    )
      throw Error("進捗");
    // 実時刻を使わず、経過した作業時間だけを等速で再現する。
    active = begin(session, p.id, p.hire, 0, leadFor(p), p.recruit, p.training);
    active.advance(Math.min(p.elapsed, half), "pause");
    if (p.answer !== null) {
      active.respond(p.answer, half);
      active.advance(half, "resume");
      active.advance(p.elapsed, "pause");
    }
    active.advance(p.elapsed, p.speed);
  }
  return { session, history, active };
}

export function businessStore() {
  let last: string | null = null;
  let warning = "";
  let conflict = false;
  function load() {
    try {
      last = localStorage.getItem(businessKey);
      if (last !== null) return decode(last);
    } catch {
      warning = "箱庭を読み込めません。既存の保存を保護しています。";
    }
    return { session: start(), history: [] as History, active: undefined };
  }
  function changed() {
    conflict = true;
    warning =
      "別タブで更新されました。保存を停止しました。再読み込みしてください。";
  }
  function write(
    history: History,
    active?: Job,
    reset = false,
    pcs?: PC[],
    shelves?: Shelf[],
  ) {
    if (conflict || (warning && !reset)) return;
    try {
      if (localStorage.getItem(businessKey) !== last) {
        changed();
        return;
      }
      const raw = encode(history, active, pcs, shelves);
      if (raw !== last) localStorage.setItem(businessKey, raw);
      last = raw;
      warning = "";
    } catch {
      warning = "保存できません。再読み込みで進行が失われます。";
    }
  }
  return {
    load,
    write,
    changed,
    get warning() {
      return warning;
    },
  };
}
