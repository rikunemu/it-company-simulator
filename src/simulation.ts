import type { Lead, Training } from "./growth";
import { order, type Session } from "./game";
import { evaluate } from "./lessons";
import { initialClock, updateClock } from "./workClock";

export function begin(
  session: Session,
  id: string,
  hire: boolean,
  now: number,
  lead?: Lead,
  recruit?: string,
  training?: Training,
) {
  const { job, question, deliver } = order(session, id, lead);
  let clock = updateClock(initialClock, now, "resume").clock;
  let answer: number | undefined;
  let result: ReturnType<typeof deliver> | undefined;
  function advance(
    time: number,
    command: Exclude<Parameters<typeof updateClock>[2], "answer">,
  ) {
    const update = updateClock(clock, time, command);
    clock = update.clock;
    if (update.event === "complete") {
      if (answer === undefined) throw Error("未回答です");
      result = deliver(answer, hire);
    }
    return update.event;
  }
  function respond(choice: number, time: number) {
    if (clock.phase !== "consultation" || clock.hidden) return;
    const feedback = evaluate(id, question.id, choice, hire, lead?.discount);
    answer = choice;
    clock = updateClock(clock, time, "answer").clock;
    return feedback;
  }
  return {
    job,
    question,
    hire,
    lead,
    recruit,
    training,
    advance,
    respond,
    get clock() {
      return clock;
    },
    get answer() {
      return answer;
    },
    get result() {
      return result;
    },
  };
}
