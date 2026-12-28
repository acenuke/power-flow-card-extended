// @vitest-environment happy-dom
import { describe, expect, test } from "vitest";
import {
  buildTreeCoreFlows,
  buildTreeDeviceFlow,
  buildTreeFloorFlow,
  buildTreeRoomFlow,
  computeTreeLayout,
} from "../src/layout/tree-layout";

describe("tree-layout geometry and routing", () => {
  test("places core inputs top-to-bottom (single grid and multi-grid + solar + battery + non-fossil)", () => {
    const single = computeTreeLayout({
      width: 900,
      hasNonFossil: true,
      gridCount: 1,
      hasHome: true,
      hasBattery: true,
      hasSolar: true,
      noLabels: false,
      floors: [
        { id: "f1", deviceCount: 2 },
        { id: "f2", deviceCount: 1 },
      ],
    });

    expect(single.core.nonFossil).toBeDefined();
    expect(single.core.grids).toHaveLength(1);
    expect(single.core.solar).toBeDefined();
    expect(single.core.home).toBeDefined();
    expect(single.core.battery).toBeDefined();

    // Non-fossil sits above sources row; sources sit above home; battery sits to the right of home
    expect(single.core.nonFossil!.y).toBeLessThan(single.core.sourcesRowY);
    expect(single.core.sourcesRowY).toBeLessThan(single.core.homeY);
    expect(single.core.battery!.y).toBe(single.core.homeY);
    expect(single.core.battery!.x).toBeGreaterThan(single.core.home!.x);

    const multi = computeTreeLayout({
      width: 1100,
      hasNonFossil: true,
      gridCount: 2,
      hasHome: true,
      hasBattery: true,
      hasSolar: true,
      noLabels: false,
      floors: [
        { id: "f1", deviceCount: 2 },
        { id: "f2", deviceCount: 2 },
      ],
    });

    expect(multi.core.grids).toHaveLength(2);
    expect(multi.core.grids[0]!.y).toBe(multi.core.sourcesRowY);
    expect(multi.core.grids[1]!.y).toBe(multi.core.sourcesRowY);
    expect(multi.core.solar!.y).toBe(multi.core.sourcesRowY);
    expect(multi.core.grids[0]!.x).toBeLessThan(multi.core.grids[1]!.x);
    expect(multi.core.grids[1]!.x).toBeLessThan(multi.core.solar!.x);

    const flows = buildTreeCoreFlows(multi);
    expect(flows.nonFossilToGrid).toHaveLength(2);
    expect(flows.gridToHome).toHaveLength(2);
    expect(flows.solarToHome).toBeDefined();
    expect(flows.solarToGrid).toHaveLength(2);
    expect(flows.solarToBattery).toBeDefined();
    expect(flows.batteryToHome).toBeDefined();
    expect(flows.batteryToGrid).toHaveLength(2);
  });

  test("spreads floors horizontally and stacks devices vertically with left spine for 1..N", () => {
    const layout = computeTreeLayout({
      width: 900,
      hasNonFossil: false,
      gridCount: 1,
      hasHome: true,
      hasBattery: false,
      hasSolar: false,
      noLabels: false,
      floors: [
        { id: "upstairs", deviceCount: 3 },
        { id: "basement", deviceCount: 2 },
        { id: "outdoor", deviceCount: 1 },
      ],
    });

    expect(layout.floors).toHaveLength(3);
    expect(layout.rooms).toHaveLength(0);
    // Horizontal spread across same tier
    expect(layout.floors[0]!.y).toBe(layout.floors[1]!.y);
    expect(layout.floors[1]!.y).toBe(layout.floors[2]!.y);
    expect(layout.floors[0]!.x).toBeLessThan(layout.floors[1]!.x);
    expect(layout.floors[1]!.x).toBeLessThan(layout.floors[2]!.x);

    // Devices stacked vertically under first floor
    const f0Devs = layout.individuals.filter((d) => d.floorIndex === 0);
    expect(f0Devs).toHaveLength(3);
    expect(f0Devs[0]!.x).toBe(layout.floors[0]!.x);
    expect(f0Devs[1]!.x).toBe(layout.floors[0]!.x);
    expect(f0Devs[2]!.x).toBe(layout.floors[0]!.x);
    expect(f0Devs[0]!.y).toBeLessThan(f0Devs[1]!.y);
    expect(f0Devs[1]!.y).toBeLessThan(f0Devs[2]!.y);

    // localIndex === 0 drops straight down, localIndex >= 1 branches off left spine at x - 56
    const p0 = buildTreeDeviceFlow(f0Devs[0]!);
    expect(p0).toHaveLength(2);
    expect(p0[0]!.x).toBe(layout.floors[0]!.x);
    expect(p0[1]!.x).toBe(layout.floors[0]!.x);

    const p1 = buildTreeDeviceFlow(f0Devs[1]!);
    expect(p1).toHaveLength(5);
    expect(p1[2]!.x).toBe(layout.floors[0]!.x - 56);
    expect(p1[4]!.x).toBe(f0Devs[1]!.x - 40);
  });

  test("spreads rooms horizontally under Home in Rooms-only mode with vertical devices", () => {
    const layout = computeTreeLayout({
      width: 900,
      hasNonFossil: false,
      gridCount: 1,
      hasHome: true,
      hasBattery: false,
      hasSolar: true,
      noLabels: false,
      rooms: [
        { id: "kitchen", deviceCount: 2 },
        { id: "living_room", deviceCount: 2 },
      ],
    });

    expect(layout.floors).toHaveLength(0);
    expect(layout.rooms).toHaveLength(2);
    expect(layout.rooms[0]!.y).toBe(layout.rooms[1]!.y);
    expect(layout.rooms[0]!.x).toBeLessThan(layout.rooms[1]!.x);

    const rFlow0 = buildTreeRoomFlow(layout.rooms[0]!, layout);
    const rFlow1 = buildTreeRoomFlow(layout.rooms[1]!, layout);
    expect(rFlow0[0]!.y).toBe(layout.core.underHomeY);
    expect(rFlow1[0]!.y).toBe(layout.core.underHomeY);

    const r0Devs = layout.individuals.filter((d) => d.roomIndex === 0);
    expect(r0Devs.every((d) => d.x === layout.rooms[0]!.x)).toBe(true);
    expect(r0Devs[0]!.y).toBeLessThan(r0Devs[1]!.y);
  });

  test("2-tier Floors + Rooms centers each floor over its rooms with disjoint group intervals and floor bus", () => {
    const layout = computeTreeLayout({
      width: 1400,
      hasNonFossil: true,
      gridCount: 2,
      hasHome: true,
      hasBattery: false,
      hasSolar: false,
      noLabels: false,
      floors: [
        {
          id: "first_floor",
          deviceCount: 4,
          rooms: [
            { id: "kitchen", deviceCount: 2 },
            { id: "living", deviceCount: 2 },
          ],
        },
        {
          id: "basement",
          deviceCount: 3,
          rooms: [
            { id: "utility", deviceCount: 2 },
            { id: "rec", deviceCount: 1 },
          ],
        },
      ],
    });

    expect(layout.floorBusY).toBeDefined();
    expect(layout.floors).toHaveLength(2);
    expect(layout.rooms).toHaveLength(4);

    // Floors horizontally aligned above rooms tier
    expect(layout.floors[0]!.y).toBeLessThan(layout.rooms[0]!.y);
    expect(layout.floors[0]!.x).toBe(Math.round((layout.rooms[0]!.x + layout.rooms[1]!.x) / 2));
    expect(layout.floors[1]!.x).toBe(Math.round((layout.rooms[2]!.x + layout.rooms[3]!.x) / 2));

    // FLOOR_GROUP_GAP separates floor 0 last room from floor 1 first room more than intra-floor pitch
    const intraGap = layout.rooms[1]!.x - layout.rooms[0]!.x;
    const interGap = layout.rooms[2]!.x - layout.rooms[1]!.x;
    expect(interGap).toBeGreaterThan(intraGap);

    const fFlow0 = buildTreeFloorFlow(layout.floors[0]!, layout);
    const fFlow1 = buildTreeFloorFlow(layout.floors[1]!, layout);
    expect(fFlow0[1]!.y).toBe(layout.homeBusY);
    expect(fFlow1[1]!.y).toBe(layout.homeBusY);

    const rFlow0 = buildTreeRoomFlow(layout.rooms[0]!, layout);
    expect(rFlow0[1]!.y).toBe(layout.floorBusY);
  });

  test("handles auto scale-up, narrow fit-down, horizontal scroll fallback, and manual card_scale", () => {
    // 1. Wide container scales up automatically when scaleToFit !== false
    const wide = computeTreeLayout({
      width: 1400,
      hasNonFossil: false,
      gridCount: 1,
      hasHome: true,
      hasBattery: false,
      hasSolar: false,
      noLabels: false,
      scaleToFit: true,
      floors: [
        { id: "f1", deviceCount: 1 },
        { id: "f2", deviceCount: 1 },
      ],
    });
    expect(wide.scale).toBeGreaterThan(1);
    expect(wide.needsHorizontalScroll).toBe(false);

    // 2. Narrow container (320px) with 8 columns hits MIN_TREE_SCALE (0.45) + horizontal scroll fallback
    const wideTreeNarrowViewport = computeTreeLayout({
      width: 320,
      hasNonFossil: false,
      gridCount: 1,
      hasHome: true,
      hasBattery: false,
      hasSolar: false,
      noLabels: false,
      rooms: Array.from({ length: 8 }, (_, i) => ({ id: `r${i}`, deviceCount: 1 })),
    });
    expect(wideTreeNarrowViewport.scale).toBe(0.45);
    expect(wideTreeNarrowViewport.needsHorizontalScroll).toBe(true);
    expect(wideTreeNarrowViewport.offsetX).toBe(0);

    // 3. Medium viewport scales down cleanly without scroll
    const mediumFit = computeTreeLayout({
      width: 480,
      hasNonFossil: false,
      gridCount: 1,
      hasHome: true,
      hasBattery: false,
      hasSolar: false,
      noLabels: false,
      floors: [
        { id: "f1", deviceCount: 1 },
        { id: "f2", deviceCount: 1 },
        { id: "f3", deviceCount: 1 },
        { id: "f4", deviceCount: 1 },
      ],
    });
    expect(mediumFit.scale).toBeGreaterThanOrEqual(0.45);
    expect(mediumFit.scale).toBeLessThan(1);
    expect(mediumFit.needsHorizontalScroll).toBe(false);

    // 4. Manual card_scale overrides scaleToFit while staying clamped to container max
    const manual = computeTreeLayout({
      width: 1400,
      hasNonFossil: false,
      gridCount: 1,
      hasHome: true,
      hasBattery: false,
      hasSolar: false,
      noLabels: false,
      cardScale: 80,
      floors: [
        { id: "f1", deviceCount: 1 },
        { id: "f2", deviceCount: 1 },
      ],
    });
    expect(manual.scale).toBe(0.8);
  });
});
