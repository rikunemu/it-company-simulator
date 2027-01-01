import { fixtures } from "./furniture";
import { outcome } from "./company";
import type { Session } from "./game";

export const pcPrice = 60;
export const pcSaving = 5;
export type PC = { seat: number; week: number };

export function purchase(s: Session, seat: number): Session {
  const { company, pcs = [] } = s;
  if (
    outcome(company) ||
    !Number.isInteger(seat) ||
    seat < 0 ||
    seat > company.employees ||
    pcs.some((pc) => pc.seat === seat) ||
    company.cash < pcPrice
  )
    throw Error("購入できません");
  return {
    ...s,
    company: { ...company, cash: company.cash - pcPrice },
    pcs: [...pcs, { seat, week: company.week }],
  };
}

export function savings(s: Session, cost: number) {
  return Math.min(
    cost,
    (s.pcs?.length ?? 0) * pcSaving +
      (s.shelves ?? []).reduce(
        (sum, item) => sum + fixtures[item.kind ?? "shelf"].saving,
        0,
      ),
  );
}
