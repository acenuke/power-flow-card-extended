import { describe, expect, test } from "vitest";

import {
  cleanPoints,
  dotTiming,
  drawRoundedSteppedPath,
  polylineLength,
  REFERENCE_PATH_LENGTH,
} from "../src/flow-paths";

describe("flow paths", () => {
  test("cleanPoints drops duplicate and collinear points", () => {
    expect(
      cleanPoints([
        { x: 0, y: 0 },
        { x: 0, y: 0 },
        { x: 0, y: 10 },
        { x: 0, y: 20 },
        { x: 10, y: 20 },
      ])
    ).toEqual([
      { x: 0, y: 0 },
      { x: 0, y: 20 },
      { x: 10, y: 20 },
    ]);
  });

  test("drawRoundedSteppedPath rounds corners and draws straight lines", () => {
    expect(
      drawRoundedSteppedPath([
        { x: 0, y: 0 },
        { x: 0, y: 50 },
      ])
    ).toBe("M 0,0 L 0,50");
    expect(
      drawRoundedSteppedPath(
        [
          { x: 0, y: 0 },
          { x: 0, y: 50 },
          { x: 50, y: 50 },
        ],
        10
      )
    ).toBe("M 0,0 L 0,40 Q 0,50 10,50 L 50,50");
  });

  test("polylineLength sums segment lengths", () => {
    expect(
      polylineLength([
        { x: 0, y: 0 },
        { x: 0, y: 30 },
        { x: 40, y: 30 },
      ])
    ).toBe(70);
  });

  test("dotTiming keeps the same speed on paths of different length", () => {
    const short = dotTiming(2, REFERENCE_PATH_LENGTH);
    const long = dotTiming(2, REFERENCE_PATH_LENGTH * 3);
    expect(short.duration).toBe(2);
    expect(long.duration).toBe(6);
    expect(REFERENCE_PATH_LENGTH / short.duration).toBe(
      (REFERENCE_PATH_LENGTH * 3) / long.duration
    );
  });

  test("dotTiming adds dots on long paths", () => {
    expect(dotTiming(2, 60).count).toBe(1);
    expect(dotTiming(2, 420).count).toBe(3);
    expect(dotTiming(2, 5000).count).toBe(4);
  });
});
