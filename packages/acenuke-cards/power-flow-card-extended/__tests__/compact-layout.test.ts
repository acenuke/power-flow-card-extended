// @vitest-environment happy-dom
import { describe, expect, test } from "vitest";
import {
  buildCoreFlowGeometries,
  buildFloorFlowGeometry,
  buildIndividualSplineGeometry,
  buildRoomFlowGeometry,
  CIRCLE_RADIUS,
  computeCompactLayout,
  type CompactLayoutResult,
} from "../src/layout/compact-layout";

function parseVertices(d: string): Array<{ x: number; y: number }> {
  const pts: Array<{ x: number; y: number }> = [];
  const regex = /([MLQ])\s*([-\d.]+),([-\d.]+)(?:\s+([-\d.]+),([-\d.]+))?/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(d)) !== null) {
    // Capture control/corner vertex for Q too (the true orthogonal corner X/Y), then curve end if present
    pts.push({ x: Number(match[2]), y: Number(match[3]) });
    if (match[1] === "Q" && match[4] !== undefined && match[5] !== undefined) {
      pts.push({ x: Number(match[4]), y: Number(match[5]) });
    }
  }
  return pts;
}

function getVerticalSegmentXs(d: string): number[] {
  const pts = parseVertices(d);
  const xs: number[] = [];
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1]!;
    const b = pts[i]!;
    if (Math.abs(a.x - b.x) < 0.5 && Math.abs(b.y - a.y) > 5) {
      xs.push(a.x);
    }
  }
  return xs;
}

describe("compact-layout core topology, lane separation, and multi-grid routing", () => {
  test("places Solar above Home with top label and separates all core corridor lanes", () => {
    const layout = computeCompactLayout({
      width: 680,
      hasNonFossil: true,
      hasGrid: true,
      gridCount: 1,
      hasHome: true,
      hasBattery: true,
      hasSolar: true,
      individualCount: 16,
      noLabels: false,
    });

    expect(layout.core.solar).toBeDefined();
    expect(layout.core.home).toBeDefined();
    expect(layout.core.grid).toBeDefined();
    expect(layout.core.battery).toBeDefined();
    expect(layout.core.nonFossil).toBeDefined();

    // Solar sits directly above Home with label on top
    expect(layout.core.solar!.cy).toBeLessThan(layout.core.home!.cy);
    expect(layout.core.solar!.cx).toBe(layout.core.home!.cx);
    expect(layout.core.solar!.labelPosition).toBe("top");

    const geoms = buildCoreFlowGeometries(layout);
    expect(geoms.solarToHome?.d).toMatch(/^M /);
    expect(geoms.gridToHome?.d).toMatch(/^M /);
    expect(geoms.solarToGrid?.d).toMatch(/^M /);
    expect(geoms.batteryToGrid?.d).toMatch(/^M /);
    expect(geoms.batteryToHome?.d).toMatch(/^M /);
    expect(geoms.solarToBattery?.d).toMatch(/^M /);
    expect(geoms.nonFossilToGrid?.d).toMatch(/^M /);

    // Verify Solar->Battery (laneX2) and Battery->Home (laneX3) and Solar->Grid / Battery->Grid (laneX1) are horizontally separated
    const lane1X = getVerticalSegmentXs(geoms.solarToGrid!.d)[0]!;
    const lane2X = getVerticalSegmentXs(geoms.solarToBattery!.d)[0]!;
    const lane3X = getVerticalSegmentXs(geoms.batteryToHome!.d)[0]!;
    expect(lane1X).toBeLessThan(lane2X);
    expect(lane2X).toBeLessThan(lane3X);
    expect(lane2X - lane1X).toBeGreaterThanOrEqual(12);
    expect(lane3X - lane2X).toBeGreaterThanOrEqual(12);

    // Distinct Y ports on Grid right rim and Home left rim
    const solarToGridEndY = parseVertices(geoms.solarToGrid!.d).at(-1)!.y;
    const gridToHomeStartY = parseVertices(geoms.gridToHome!.d)[0]!.y;
    const batteryToGridEndY = parseVertices(geoms.batteryToGrid!.d).at(-1)!.y;
    expect(solarToGridEndY).toBeLessThan(gridToHomeStartY);
    expect(gridToHomeStartY).toBeLessThan(batteryToGridEndY);

    const batteryToHomeEndY = parseVertices(geoms.batteryToHome!.d).at(-1)!.y;
    const gridToHomeEndY = parseVertices(geoms.gridToHome!.d).at(-1)!.y;
    expect(batteryToHomeEndY).toBeGreaterThan(gridToHomeEndY);
  });

  test("bottom overflow devices never re-enter the core supply zone on desktop or mobile", () => {
    const scenarios: CompactLayoutResult[] = [
      computeCompactLayout({
        width: 680,
        hasNonFossil: true,
        hasGrid: true,
        gridCount: 1,
        hasHome: true,
        hasBattery: true,
        hasSolar: true,
        individualCount: 16,
        noLabels: false,
      }),
      computeCompactLayout({
        width: 326,
        hasNonFossil: true,
        hasGrid: true,
        gridCount: 1,
        hasHome: true,
        hasBattery: true,
        hasSolar: true,
        individualCount: 9,
        noLabels: false,
      }),
    ];

    for (const layout of scenarios) {
      const homeRightEdge = layout.core.home!.cx + CIRCLE_RADIUS;
      const bottomInds = layout.individuals.filter((ind) => ind.zone === "bottom");
      expect(bottomInds.length).toBeGreaterThan(0);

      for (const ind of bottomInds) {
        const geom = buildIndividualSplineGeometry(ind, layout, true);
        const pts = parseVertices(geom.d);
        // Must start on Home's right edge and head rightward onto the external trunk
        expect(pts[0]!.x).toBeGreaterThanOrEqual(homeRightEdge - 0.1);
        expect(pts[1]!.x).toBeGreaterThan(homeRightEdge);
        // Must stay right of Home for all points above topZoneBottom
        for (const p of pts) {
          if (p.y < layout.topZoneBottom) {
            expect(p.x).toBeGreaterThanOrEqual(homeRightEdge - 0.1);
          }
        }
      }
    }
  });

  test("multi-grid (2 and 3 meters) stacks grids cleanly, centers Home, and generates distinct feed & low-carbon rails", () => {
    for (const gridCount of [2, 3]) {
      const layout = computeCompactLayout({
        width: 680,
        hasNonFossil: true,
        hasGrid: true,
        gridCount,
        hasHome: true,
        hasBattery: false,
        hasSolar: true,
        individualCount: 8,
        noLabels: false,
      });

      expect(layout.core.grids).toHaveLength(gridCount);
      expect(layout.core.grid).toEqual(layout.core.grids[0]);

      const firstGrid = layout.core.grids[0]!;
      const lastGrid = layout.core.grids[gridCount - 1]!;
      expect(layout.core.home!.cy).toBe(Math.round((firstGrid.cy + lastGrid.cy) / 2));

      const geoms = buildCoreFlowGeometries(layout);
      expect(geoms.gridToHomeList).toHaveLength(gridCount);
      expect(geoms.nonFossilToGridList).toHaveLength(gridCount);

      // Every Grid -> Home path connects from its grid right rim to a distinct Y port on Home left rim
      const homePortYs = new Set<number>();
      for (let i = 0; i < gridCount; i++) {
        const pts = parseVertices(geoms.gridToHomeList[i]!.d);
        expect(pts[0]!.y).toBe(layout.core.grids[i]!.cy);
        homePortYs.add(Math.round(pts.at(-1)!.y));
      }
      expect(homePortYs.size).toBe(gridCount);

      // Non-Fossil feeds Grid 0 vertically and extra grids via the outer-left rail inside [0, width]
      for (let i = 1; i < gridCount; i++) {
        const pts = parseVertices(geoms.nonFossilToGridList[i]!.d);
        for (const p of pts) {
          expect(p.x).toBeGreaterThanOrEqual(0);
        }
      }
    }
  });

  test("floor-band layout separates floors cleanly on desktop (side bands) and mobile (stacked bands)", () => {
    const desktop = computeCompactLayout({
      width: 760,
      hasNonFossil: true,
      hasGrid: true,
      gridCount: 2,
      hasHome: true,
      hasBattery: false,
      hasSolar: false,
      individualCount: 7,
      noLabels: false,
      floors: [
        { id: "first_floor", deviceCount: 3 },
        { id: "basement_floor", deviceCount: 2 },
        { id: "__other__", deviceCount: 2 },
      ],
    });

    expect(desktop.floors).toHaveLength(3);
    expect(desktop.floors[0]!.zone).toBe("side");
    expect(desktop.individuals).toHaveLength(7);

    // Non-overlapping vertical bands and all children confined inside their parent floor band
    for (let f = 0; f < desktop.floors.length; f++) {
      const band = desktop.floors[f]!;
      expect(band.cy - CIRCLE_RADIUS).toBeGreaterThanOrEqual(0);
      expect(band.bandBottom).toBeLessThanOrEqual(desktop.height);
      if (f > 0) {
        expect(band.bandTop).toBeGreaterThan(desktop.floors[f - 1]!.bandBottom);
      }
      const floorFlow = buildFloorFlowGeometry(band, desktop);
      expect(floorFlow.d).toMatch(/^M /);

      const children = desktop.individuals.filter((i) => i.floorIndex === f);
      expect(children).toHaveLength(band.deviceCount);
      for (const ch of children) {
        expect(ch.cy - CIRCLE_RADIUS).toBeGreaterThanOrEqual(band.bandTop);
        expect(ch.cy + CIRCLE_RADIUS).toBeLessThanOrEqual(band.bandBottom);
        expect(ch.cx).toBeGreaterThan(band.cx + CIRCLE_RADIUS);
        const childFlow = buildIndividualSplineGeometry(ch, desktop, false);
        const childPts = parseVertices(childFlow.d);
        expect(childPts[0]!.x).toBeCloseTo(band.cx + CIRCLE_RADIUS, 1);
      }
    }

    const mobile = computeCompactLayout({
      width: 326,
      hasNonFossil: true,
      hasGrid: true,
      gridCount: 1,
      hasHome: true,
      hasBattery: false,
      hasSolar: false,
      individualCount: 5,
      noLabels: false,
      floors: [
        { id: "first_floor", deviceCount: 3 },
        { id: "basement_floor", deviceCount: 2 },
      ],
    });

    expect(mobile.floors).toHaveLength(2);
    expect(mobile.floors[0]!.zone).toBe("stacked");
    expect(mobile.floors[1]!.bandTop).toBeGreaterThan(mobile.floors[0]!.bandBottom);
    for (let f = 0; f < mobile.floors.length; f++) {
      const band = mobile.floors[f]!;
      expect(buildFloorFlowGeometry(band, mobile).d).toMatch(/^M /);
      const children = mobile.individuals.filter((i) => i.floorIndex === f);
      for (const ch of children) {
        const pts = parseVertices(buildIndividualSplineGeometry(ch, mobile, false).d);
        expect(pts[0]!.x).toBeCloseTo(band.cx, 1);
      }
    }
  });

  test("scaleToFit enlarges wide floor layouts and maxDevicesPerRow wraps devices to gain extra scale", () => {
    const baseInput = {
      width: 1600,
      hasNonFossil: true,
      hasGrid: true,
      gridCount: 2,
      hasHome: true,
      hasBattery: false,
      hasSolar: false,
      individualCount: 17,
      noLabels: false,
      floors: [
        { id: "first_floor", deviceCount: 10 },
        { id: "basement_floor", deviceCount: 5 },
        { id: "__other__", deviceCount: 2 },
      ],
    };

    const unscaled = computeCompactLayout({ ...baseInput, scaleToFit: false });
    expect(unscaled.scale).toBe(1);
    expect(unscaled.stageWidth).toBe(1600);
    expect(unscaled.scaledHeight).toBe(unscaled.height);

    const scaled = computeCompactLayout({ ...baseInput, scaleToFit: true });
    expect(scaled.scale).toBeGreaterThan(1);
    expect(scaled.stageWidth).toBeLessThan(1600);
    expect(scaled.stageWidth * scaled.scale).toBeLessThanOrEqual(1600.5);
    expect(scaled.scaledHeight).toBe(Math.ceil(scaled.height * scaled.scale));

    const wrapped = computeCompactLayout({
      ...baseInput,
      scaleToFit: true,
      maxDevicesPerRow: 5,
    });
    expect(wrapped.rightCols).toBe(5);
    expect(wrapped.scale).toBeGreaterThan(scaled.scale);
    expect(wrapped.stageWidth).toBeLessThan(scaled.stageWidth);
    expect(wrapped.stageWidth * wrapped.scale).toBeLessThanOrEqual(1600.5);

    const firstFloorInds = wrapped.individuals.filter((i) => i.floorIndex === 0);
    expect(firstFloorInds).toHaveLength(10);
    expect(new Set(firstFloorInds.map((i) => i.row)).size).toBe(2);
    for (const ind of wrapped.individuals) {
      expect(ind.cx + CIRCLE_RADIUS).toBeLessThanOrEqual(wrapped.stageWidth);
    }
  });

  test("rooms-only layout connects rooms directly to Home on desktop and mobile", () => {
    const desktop = computeCompactLayout({
      width: 780,
      hasNonFossil: false,
      hasGrid: true,
      gridCount: 1,
      hasHome: true,
      hasBattery: false,
      hasSolar: false,
      individualCount: 5,
      noLabels: false,
      rooms: [
        { id: "kitchen", deviceCount: 2 },
        { id: "living_room", deviceCount: 3 },
      ],
    });
    expect(desktop.floors).toHaveLength(0);
    expect(desktop.rooms).toHaveLength(2);
    expect(desktop.rooms[0]!.floorIndex).toBeUndefined();
    expect(desktop.rooms[0]!.zone).toBe("side");
    for (let r = 0; r < desktop.rooms.length; r++) {
      const room = desktop.rooms[r]!;
      expect(buildRoomFlowGeometry(room, desktop).d).toMatch(/^M /);
      const children = desktop.individuals.filter((i) => i.roomIndex === r);
      expect(children).toHaveLength(room.deviceCount);
      for (const ch of children) {
        const pts = parseVertices(buildIndividualSplineGeometry(ch, desktop, false).d);
        expect(pts[0]!.x).toBeCloseTo(room.cx + CIRCLE_RADIUS, 1);
      }
    }

    const mobile = computeCompactLayout({
      width: 326,
      hasNonFossil: false,
      hasGrid: true,
      gridCount: 1,
      hasHome: true,
      hasBattery: false,
      hasSolar: false,
      individualCount: 4,
      noLabels: false,
      rooms: [
        { id: "kitchen", deviceCount: 2 },
        { id: "living_room", deviceCount: 2 },
      ],
    });
    expect(mobile.rooms).toHaveLength(2);
    expect(mobile.rooms[0]!.zone).toBe("stacked");
    expect(buildRoomFlowGeometry(mobile.rooms[0]!, mobile).d).toMatch(/^M /);
    expect(buildRoomFlowGeometry(mobile.rooms[1]!, mobile).d).toMatch(/^M /);
  });

  test("2-tier floor -> room -> device layout separates bands cleanly on desktop and mobile", () => {
    const desktop = computeCompactLayout({
      width: 960,
      hasNonFossil: true,
      hasGrid: true,
      gridCount: 2,
      hasHome: true,
      hasBattery: false,
      hasSolar: false,
      individualCount: 7,
      noLabels: false,
      scaleToFit: true,
      floors: [
        {
          id: "first_floor",
          deviceCount: 5,
          rooms: [
            { id: "living_room", deviceCount: 3 },
            { id: "kitchen", deviceCount: 2 },
          ],
        },
        {
          id: "basement_floor",
          deviceCount: 2,
          rooms: [{ id: "basement", deviceCount: 2 }],
        },
      ],
    });
    expect(desktop.floors).toHaveLength(2);
    expect(desktop.rooms).toHaveLength(3);
    expect(desktop.individuals).toHaveLength(7);
    expect(desktop.floors[1]!.bandTop).toBeGreaterThan(desktop.floors[0]!.bandBottom);

    for (let r = 0; r < desktop.rooms.length; r++) {
      const room = desktop.rooms[r]!;
      const parentFloor = desktop.floors[room.floorIndex!]!;
      expect(room.cx).toBeGreaterThan(parentFloor.cx + CIRCLE_RADIUS);
      expect(room.bandTop).toBeGreaterThanOrEqual(parentFloor.bandTop);
      expect(room.bandBottom).toBeLessThanOrEqual(parentFloor.bandBottom);
      const rFlow = parseVertices(buildRoomFlowGeometry(room, desktop).d);
      expect(rFlow[0]!.x).toBeCloseTo(parentFloor.cx + CIRCLE_RADIUS, 1);

      const children = desktop.individuals.filter((i) => i.roomIndex === r);
      expect(children).toHaveLength(room.deviceCount);
      for (const ch of children) {
        const pts = parseVertices(buildIndividualSplineGeometry(ch, desktop, false).d);
        expect(pts[0]!.x).toBeCloseTo(room.cx + CIRCLE_RADIUS, 1);
      }
    }

    const mobile = computeCompactLayout({
      width: 326,
      hasNonFossil: false,
      hasGrid: true,
      gridCount: 1,
      hasHome: true,
      hasBattery: false,
      hasSolar: false,
      individualCount: 4,
      noLabels: false,
      floors: [
        {
          id: "first_floor",
          deviceCount: 3,
          rooms: [
            { id: "living_room", deviceCount: 2 },
            { id: "kitchen", deviceCount: 1 },
          ],
        },
        {
          id: "basement_floor",
          deviceCount: 1,
          rooms: [{ id: "basement", deviceCount: 1 }],
        },
      ],
    });
    expect(mobile.mode).toBe("stacked-compact");
    expect(mobile.floors).toHaveLength(2);
    expect(mobile.rooms).toHaveLength(3);
    expect(buildRoomFlowGeometry(mobile.rooms[0]!, mobile).d).toMatch(/^M /);
    expect(buildRoomFlowGeometry(mobile.rooms[1]!, mobile).d).toMatch(/^M /);
    expect(buildRoomFlowGeometry(mobile.rooms[2]!, mobile).d).toMatch(/^M /);
  });

  test("cardScale supports manual percentage override and caps safely on narrow viewports", () => {
    const input = {
      width: 1200,
      hasNonFossil: false,
      hasGrid: true,
      gridCount: 1,
      hasHome: true,
      hasBattery: false,
      hasSolar: false,
      individualCount: 2,
      noLabels: false,
      scaleToFit: true,
      rooms: [{ id: "kitchen", deviceCount: 2 }],
    };

    const down = computeCompactLayout({ ...input, cardScale: 75 });
    expect(down.scale).toBeCloseTo(0.75, 2);
    expect(down.scaledHeight).toBe(Math.ceil(down.height * 0.75));

    const customUp = computeCompactLayout({ ...input, cardScale: 130 });
    expect(customUp.scale).toBeCloseTo(1.3, 2);
    expect(customUp.stageWidth * customUp.scale).toBeLessThanOrEqual(1200.5);

    const cappedPhone = computeCompactLayout({ ...input, width: 326, cardScale: 200 });
    expect(cappedPhone.stageWidth * cappedPhone.scale).toBeLessThanOrEqual(326.5);
  });
});
