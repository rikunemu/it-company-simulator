import { expect, it, vi, afterEach } from "vitest";
import {
  businessKey,
  businessStore,
  decode,
  encode,
  entry,
} from "../src/businessSave";
import { key } from "../src/save";
import { begin } from "../src/simulation";
import { start } from "../src/game";
afterEach(() => {
  vi.unstubAllGlobals();
});

it("作業、相談待ち、回答後、後半、決算を復元し時間も収支も重複しない", () => {
  let job = begin(start(), "shop", true, 0);
  function reload() {
    const raw = encode([], job);
    job = decode(raw).active!;
    expect(encode([], job)).toBe(raw);
    expect(job.clock.runningSince).toBeNull();
  }
  job.advance(0, 2);
  job.advance(2500, "tick");
  reload();
  job.advance(90000, "tick");
  expect(job.clock.elapsedMs).toBe(5000);
  job.advance(90000, "resume");
  job.advance(92500, "tick");
  reload();
  expect(job.clock.phase).toBe("consultation");
  job.respond(0, 93000);
  reload();
  expect(job.clock.phase).toBe("second");
  job.advance(94000, "resume");
  job.advance(95500, "tick");
  reload();
  expect(job.clock.elapsedMs).toBe(13000);
  job.advance(100000, "resume");
  job.advance(103500, "tick");
  reload();
  reload();
  expect(job.result!.next.company).toEqual({
    week: 1,
    cash: 360,
    employees: 1,
    annualSales: 120,
  });
  const next = decode(encode([entry(job)]));
  expect(next.session).toEqual(job.result!.next);
  expect(next.active).toBeUndefined();
});

it("案件と問題の不一致、未回答の後半、範囲外の進捗は拒否", () => {
  const data = JSON.parse(encode([], begin(start(), "shop", false, 0)));
  for (const patch of [
    { question: "other" },
    { elapsed: 12000 },
    { speed: 3 },
    { elapsed: -1 },
    { answer: 1 },
  ]) {
    expect(() =>
      decode(
        JSON.stringify({ ...data, pending: { ...data.pending, ...patch } }),
      ),
    ).toThrow();
  }
});
it("破損を自動上書きせず確認済みリセットでも初版を保護", () => {
  const data = new Map([
    [key, "classic"],
    [businessKey, "broken"],
  ]);
  vi.stubGlobal("localStorage", {
    getItem: data.get.bind(data),
    setItem: data.set.bind(data),
  });
  const store = businessStore();
  store.load();
  store.write([]);
  expect(store.warning).toBeTruthy();
  expect(data.get(businessKey)).toBe("broken");
  store.write([], undefined, true);
  expect(data.get(key)).toBe("classic");
  expect(data.get(businessKey)).toBe(encode([]));
});
it("更新済みの別タブに対しリセットも拒否", () => {
  const setItem = vi.fn();
  vi.stubGlobal("localStorage", {
    getItem: vi.fn().mockReturnValueOnce(null).mockReturnValue("another"),
    setItem,
  });
  const store = businessStore();
  store.load();
  store.write([]);
  store.write([], undefined, true);
  expect(setItem).not.toHaveBeenCalled();
  expect(store.warning).toContain("別タブ");
});
it("保存拒否を通知し既存の進行を維持", () => {
  const fail = () => {
    throw Error();
  };
  for (const getItem of [fail, () => null]) {
    vi.stubGlobal("localStorage", { getItem, setItem: fail });
    const store = businessStore();
    const loaded = store.load();
    store.write([]);
    expect(store.warning).toBeTruthy();
    expect(loaded.session).toEqual(start());
  }
});
