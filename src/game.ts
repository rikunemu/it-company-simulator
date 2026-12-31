import { serviceReport, nextPopularity } from "./service";
import type { Shelf } from "./furniture";
import { savings, type PC } from "./equipment";
import { closeWeek, founding, outcome, team, type Company } from "./company";
import type { Lead } from "./growth";
import { catalog, evaluate } from "./lessons";

export type Session = {
  company: Company;
  popularity?: number;
  pcs?: PC[];
  shelves?: Shelf[];
  turns: Record<string, number>;
};
export function start(): Session {
  return { company: founding, turns: {} };
}

export function order(session: Session, id: string, lead?: Lead) {
  const job = catalog.find((item) => item.id === id);
  if (
    !job ||
    outcome(session.company) ||
    job.requiredCapacity > team(session.company).capacity
  )
    throw new Error("受注できません");
  const questions = job.incident.questions;
  const count = session.turns[id] ?? 0;
  const question = questions[count % questions.length];
  let delivered = false;
  function deliver(choice: number, hire: boolean) {
    if (delivered) throw new Error("納品済みです");
    const result = evaluate(id, question.id, choice, hire, lead?.discount);
    result.plan.cost -= savings(session, job!.cost);
    const service = serviceReport(session.popularity);
    result.plan.revenue += service.income;
    result.plan.cost += service.maintenance;
    const popularity = nextPopularity(session.popularity, id, result.correct);
    const company = closeWeek(session.company, result.plan);
    delivered = true;
    return {
      ...result,
      next: {
        ...session,
        company,
        ...(popularity ? { popularity } : {}),
        turns: { ...session.turns, [id]: count + 1 },
      },
    };
  }
  return { job, question, deliver };
}
