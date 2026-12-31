import { serviceReport } from "./service";
import { closeWeek } from "./company";
import { savings } from "./equipment";
import type { Session } from "./game";
import type { Lead } from "./growth";
import { catalog, reworkCost } from "./lessons";

export function forecast(
  session: Session,
  job: (typeof catalog)[number],
  lead?: Lead,
) {
  const service = serviceReport(session.popularity);
  const equipment = savings(session, job.cost);
  const cost = job.cost - equipment;
  const rework = reworkCost - (lead?.discount ?? 0);
  // 今週の給与は採用前の人数で決まる。会社や受注状態は変更しない。
  const { company } = session;
  const profit = (extra: number) =>
    closeWeek(company, {
      revenue: job.revenue + service.income,
      requiredCapacity: job.requiredCapacity,
      cost: cost + extra + service.maintenance,
      hire: false,
    }).cash - company.cash;
  return { equipment, cost, rework, correct: profit(0), wrong: profit(rework) };
}
