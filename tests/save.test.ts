import { it, expect, vi, afterEach } from "vitest";
import { blank, restore, storage, key } from "../src/save";
import { outcome } from "../src/company";
afterEach(() => {
  vi.unstubAllGlobals();
});
const move = { id: "shop", hire: true, choice: 0 };
it("回答途中では未精算、納品後は何度復元しても1週分", () => {
  const data = blank();
  data.page = "learn";
  data.draft = move;
  expect(restore(JSON.stringify(data)).session.company.week).toBe(0);
  const report = { ...blank(), page: "report", history: [move] };
  const loaded = restore(JSON.stringify(report));
  expect(loaded.session.company).toEqual({
    week: 1,
    cash: 360,
    annualSales: 120,
    employees: 1,
  });
  expect(restore(JSON.stringify(loaded.data))).toEqual(loaded);
});
it("最終決算まで復元する", () => {
  const history = [
    move,
    ...Array.from({ length: 155 }, (_, i) => ({
      id: "inventory",
      hire: false,
      choice: [0, 1, 0][i % 3],
    })),
  ];
  const data = { ...blank(), page: "report", history };
  expect(outcome(restore(JSON.stringify(data)).session.company)).toBe(
    "目標達成",
  );
  expect(() => restore(JSON.stringify({ ...data, page: "select" }))).toThrow();
});
it("破損データや未対応形式は確認済みリセットまで保護", () => {
  for (const raw of [
    "{",
    JSON.stringify({ ...blank(), version: 0 }),
    JSON.stringify({ ...blank(), history: [{ ...move, choice: null }] }),
    JSON.stringify({ ...blank(), draft: { ...move, id: "invalid" } }),
  ]) {
    const setItem = vi.fn();
    vi.stubGlobal("localStorage", { getItem: () => raw, setItem });
    const store = storage();
    expect(store.load().data).toEqual(blank());
    expect(store.write(blank())).toBe(false);
    expect(setItem).not.toHaveBeenCalled();
    expect(store.write(blank(), true)).toBe(true);
    expect(setItem).toHaveBeenCalledWith(key, JSON.stringify(blank()));
  }
});
it("別タブで更新された保存を保護する", () => {
  const getItem = vi.fn().mockReturnValueOnce(null).mockReturnValue("other");
  const setItem = vi.fn();
  vi.stubGlobal("localStorage", { getItem, setItem });
  const store = storage();
  store.load();
  expect(store.write(blank())).toBe(false);
  expect(setItem).not.toHaveBeenCalled();
});
it("読み書き拒否でも例外を外に出さない", () => {
  const fail = () => {
    throw Error();
  };
  for (const getItem of [fail, () => null]) {
    vi.stubGlobal("localStorage", { getItem, setItem: fail });
    const store = storage();
    expect(store.load().data).toEqual(blank());
    expect(store.write(blank())).toBe(false);
  }
});
