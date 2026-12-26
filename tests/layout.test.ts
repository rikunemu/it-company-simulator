import { it, expect } from "vitest";
import { desks, deskHeight, deskWidth, size } from "../src/layout";
it("4席はマップ内に収まり、最小幅でも44px以上で重ならない", () => {
  expect(desks).toHaveLength(4);
  expect((Math.min(deskHeight, deskWidth) * 300) / size).toBeGreaterThanOrEqual(
    44,
  );
  for (const [i, a] of desks.entries()) {
    expect(
      a.x >= 0 &&
        a.y >= 0 &&
        a.x + deskWidth <= size &&
        a.y + deskHeight <= size,
    ).toBe(true);
    for (const b of desks.slice(i + 1))
      expect(
        Math.abs(a.x - b.x) >= deskWidth || Math.abs(a.y - b.y) >= deskHeight,
      ).toBe(true);
  }
});
