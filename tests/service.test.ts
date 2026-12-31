import { expect, it } from "vitest";
import { decode, encode, entry } from "../src/businessSave";
import { order, start } from "../src/game";
import { forecast } from "../src/forecast";
import { nextPopularity, serviceReport } from "../src/service";
import { begin } from "../src/simulation";

it("公開の翌週から受託と利用料を合算し、設備割引は維持費に適用しない", () => {
  const launch = order(start(), "queue").deliver(0, false).next;
  expect(launch.company).toMatchObject({ cash: 210, annualSales: 0 });
  expect(serviceReport(launch.popularity)).toEqual({
    users: 300,
    popularity: 30,
    income: 30,
    maintenance: 8,
  });
  const contract = order(launch, "shop");
  expect(forecast(launch, contract.job)).toMatchObject({
    correct: 82,
    wrong: 2,
  });
  const next = contract.deliver(0, false).next;
  expect(next.company).toMatchObject({ cash: 292, annualSales: 150 });
  expect(next.popularity).toBe(29);
  const equipped = {
    ...launch,
    pcs: Array.from({ length: 8 }, (_, seat) => ({ seat, week: 0 })),
  };
  expect(order(equipped, "shop").deliver(0, false).next.company.cash).toBe(322);
});
it("誤答と改良の効果、人気の上下限、年度切替", () => {
  const launch = order(start(), "queue").deliver(1, false).next;
  expect(launch.popularity).toBe(15);
  expect(nextPopularity(15, "queue", false)).toBe(20);
  expect(nextPopularity(99, "queue", true)).toBe(100);
  expect(nextPopularity(10, "shop", true)).toBe(10);
  const year = {
    ...launch,
    company: { ...launch.company, week: 52, annualSales: 500 },
  };
  const next = order(year, "queue").deliver(1, false).next;
  expect(next.popularity).toBe(40);
  expect(next.company.annualSales).toBe(15);
});
it("改良の相談中・決算・翌週で収入と維持費を二重計上しない", () => {
  const history = [
    { id: "queue", question: "queue-retry", answer: 0, hire: false },
  ];
  const job = begin(decode(encode(history)).session, "queue", false, 0);
  job.advance(10000, "tick");
  const resumed = decode(encode(history, job)).active!;
  resumed.respond(1, 10000);
  resumed.advance(10000, "resume");
  resumed.advance(20000, "tick");
  const settled = decode(encode(history, resumed)).active!;
  const next = decode(encode([...history, entry(settled)])).session;
  expect(next).toEqual(settled.result?.next);
  expect(next.company.cash).toBe(142);
  expect(next.popularity).toBe(55);
});
