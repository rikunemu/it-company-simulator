import { it, expect } from "vitest";
import { office } from "../src/art";
import { finalWeek } from "../src/company";
it("創業者を含めた人数に合わせて最新階の席を埋める", () => {
  for (let employees = 0; employees < finalWeek; employees++) {
    const { floor, svg } = office(employees);
    const workers = svg.match(/class="worker"/g)?.length ?? 0;
    expect(workers).toBeGreaterThan(0);
    expect(workers).toBeLessThanOrEqual(4);
    expect((floor - 1) * 4 + workers).toBe(employees + 1);
    expect(svg).toContain(`4席中${workers}席`);
  }
});
