import { it, expect } from "vitest";
import { flood, recolour } from "./paint";
import { demo } from "./store";
it("stops at disconnected areas", () => {
  expect([
    ...flood(
      new Uint8ClampedArray([9, 9, 9, 255, 99, 99, 99, 255, 9, 9, 9, 255]),
      3,
      0,
      0,
      20,
    ),
  ]).toEqual([255, 0, 0]);
});
it("keeps wall, ceiling and excluded furniture independent", () => {
  const a = new Uint8ClampedArray(12).fill(100),
    b = a.slice(),
    m = new Uint8ClampedArray(12);
  m[3] = 255;
  recolour(a, b, m, demo[1], [100, 100, 100, 100]);
  const wall = b.slice(0, 3);
  m[3] = 0;
  m[7] = 255;
  recolour(a, b, m, demo[2], [100, 100, 100, 100]);
  expect(b.slice(0, 3)).toEqual(wall);
  expect(b[0]).toBe(214);
  expect(b[4]).toBe(132);
  expect(b.slice(8)).toEqual(a.slice(8));
});
