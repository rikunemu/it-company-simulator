import { expect, it } from "vitest";
import { project } from "../src/camera";
const start = { x: 0, y: 0, scale: 1 };
const center = { x: 160, y: 284 };
it("指の中心にある地点を拡大後の指の中心へ移す", () => {
  const point = { x: 90, y: 230 };
  const frame = project(start, point, center, 2, 320, 568);
  expect(frame).toEqual({ x: -20, y: -176, scale: 2 });
});
it("最大倍率と四隅で止まり、縮小すると全体に戻る", () => {
  const zoom = project(start, center, center, 5, 320, 568);
  expect(zoom.scale).toBe(3);
  for (const x of [-1, 1])
    for (const y of [-1, 1]) {
      const edge = project(
        zoom,
        center,
        { x: x * 3000, y: y * 3000 },
        1,
        320,
        568,
      );
      expect(edge).toEqual({
        x: x < 0 ? -640 : 0,
        y: y < 0 ? -1136 : 0,
        scale: 3,
      });
      expect(project(edge, center, center, 0.1, 320, 568)).toEqual(start);
    }
});
