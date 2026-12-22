import { order, start } from "./game";
import { finalWeek, outcome } from "./company";

export const key = "it-company-simulator:v1";
export type Move = { id: string; hire: boolean; choice: number };
type Draft = { id: string; hire: boolean; choice: number | null };
export type Save = {
  version: 1;
  history: Move[];
  page: "select" | "learn" | "report";
  draft: Draft;
};
export const blank = (): Save => ({
  version: 1,
  history: [],
  page: "select",
  draft: { id: "", hire: false, choice: null },
});

function check(move: Draft) {
  if (
    typeof move.id !== "string" ||
    typeof move.hire !== "boolean" ||
    ![null, 0, 1].includes(move.choice)
  )
    throw Error();
}

// 金額や表示文字列は保存値を信用せず、最大156件の確定済み操作から再構成する。
export function restore(raw: string) {
  const data: Save = JSON.parse(raw);
  if (
    data.version !== 1 ||
    !Array.isArray(data.history) ||
    data.history.length > finalWeek ||
    !["select", "learn", "report"].includes(data.page)
  )
    throw Error();
  let session = start();
  let previous = session;
  for (const move of data.history) {
    check(move);
    if (move.hire && session.company.week === finalWeek - 1) throw Error();
    previous = session;
    session = order(session, move.id).deliver(move.choice, move.hire).next;
  }
  const d = data.draft;
  check(d);
  if (data.page === "report") {
    if (!data.history.length || d.id || d.hire || d.choice !== null)
      throw Error();
  } else {
    if (
      outcome(session.company) ||
      (d.hire && session.company.week === finalWeek - 1)
    )
      throw Error();
    if (d.id) order(session, d.id);
    if (data.page === "learn" ? !d.id : d.choice !== null) throw Error();
  }
  return { data, session, previous };
}

export function storage() {
  let blocked = false;
  let last: string | null = null;
  function load() {
    try {
      last = localStorage.getItem(key);
      if (last !== null) return restore(last);
    } catch {
      blocked = true;
    }
    return restore(JSON.stringify(blank()));
  }
  function write(data: Save, reset = false) {
    if (blocked && !reset) return false;
    try {
      if (!reset && localStorage.getItem(key) !== last) {
        blocked = true;
        return false;
      }
      const raw = JSON.stringify(data);
      localStorage.setItem(key, raw);
      last = raw;
      blocked = false;
      return true;
    } catch {
      if (reset) blocked = true;
      return false;
    }
  }
  return { load, write, blocked: () => blocked };
}
