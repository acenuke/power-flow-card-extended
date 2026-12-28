import {
  CIRCLE_DIAMETER,
  CIRCLE_RADIUS,
  LABEL_HEIGHT,
  MAX_LAYOUT_SCALE,
  type FloorLayoutInput,
  type Point,
  type RoomLayoutInput,
} from "./compact-layout";

export interface TreeLayoutInput {
  width: number;
  hasNonFossil: boolean;
  gridCount: number;
  hasHome: boolean;
  hasBattery: boolean;
  hasSolar: boolean;
  noLabels: boolean;
  scaleToFit?: boolean;
  cardScale?: number;
  floors?: FloorLayoutInput[];
  rooms?: RoomLayoutInput[];
}

export interface TreeNodePoint {
  x: number;
  y: number;
}

export interface TreeFloorPlacement {
  id: string;
  index: number;
  x: number;
  y: number;
  bottom: number;
  hasNestedRooms: boolean;
  spineX: number;
  stemY: number;
  deviceStartIndex: number;
  deviceCount: number;
}

export interface TreeRoomPlacement {
  id: string;
  index: number;
  floorIndex?: number;
  x: number;
  y: number;
  bottom: number;
  spineX: number;
  stemY: number;
  deviceStartIndex: number;
  deviceCount: number;
}

export interface TreeDevicePlacement {
  index: number;
  x: number;
  y: number;
  floorIndex?: number;
  roomIndex?: number;
  localIndex: number;
  parentX: number;
  parentBottom: number;
  spineX: number;
  stemY: number;
}

export interface TreeLayoutResult {
  containerWidth: number;
  stageWidth: number;
  height: number;
  scale: number;
  scaledHeight: number;
  offsetX: number;
  needsHorizontalScroll: boolean;
  labelHeight: number;
  cx: number;
  core: {
    nonFossil?: TreeNodePoint;
    grids: TreeNodePoint[];
    solar?: TreeNodePoint;
    home?: TreeNodePoint;
    battery?: TreeNodePoint;
    nfSplitY: number;
    sourcesRowY: number;
    collectBaseY: number;
    exportLaneY: number;
    batteryGridLaneY: number;
    homeY: number;
    underHomeY: number;
  };
  homeBusY: number;
  floorBusY?: number;
  floors: TreeFloorPlacement[];
  rooms: TreeRoomPlacement[];
  individuals: TreeDevicePlacement[];
}

const PAD_TOP = 10;
const PAD_BOTTOM = 12;
const EDGE_PAD = 16;
const SLOT_PITCH = 130;
const COL_PITCH = 136;
const FLOOR_GROUP_GAP = 24;
const SPINE_OFFSET = 56;
const MIN_TREE_SCALE = 0.45;

/**
 * Compute deterministic tree-layout coordinates:
 * core inputs stacked top-to-bottom, floors & rooms spread horizontally, devices stacked vertically.
 */
export function computeTreeLayout(input: TreeLayoutInput): TreeLayoutResult {
  const containerWidth = Math.max(240, Math.round(input.width));
  const labelH = input.noLabels ? 0 : LABEL_HEIGHT;
  const labelOverhang = input.noLabels ? 0 : 11;
  const gridCount = Math.max(0, input.gridCount);
  const hasNonFossil = input.hasNonFossil && gridCount > 0;
  const hasSolar = input.hasSolar;
  const hasBattery = input.hasBattery;
  const hasHome = input.hasHome;
  const slotCount = gridCount + (hasSolar ? 1 : 0);

  // --- Tier 0 (nonFossil) & Tier 1 (grids + solar) relative to cx = 0 ---
  const nfY = PAD_TOP + labelH + CIRCLE_RADIUS;
  const sourcesRowY = hasNonFossil
    ? nfY + (hasSolar ? 140 : 125)
    : PAD_TOP + (hasSolar ? labelH : 0) + CIRCLE_RADIUS;

  const rowStartRel = -((Math.max(1, slotCount) - 1) * SLOT_PITCH) / 2;
  const gridRelXs = Array.from({ length: gridCount }, (_, idx) =>
    Math.round(rowStartRel + idx * SLOT_PITCH)
  );
  const solarRelX = hasSolar ? Math.round(rowStartRel + gridCount * SLOT_PITCH) : undefined;
  const nfRelX =
    gridRelXs.length > 0 ? Math.round((gridRelXs[0]! + gridRelXs[gridRelXs.length - 1]!) / 2) : 0;
  const nfSplitY = Math.round((nfY + CIRCLE_RADIUS + (sourcesRowY - CIRCLE_RADIUS)) / 2);

  // --- Tier 2 (home at relX = 0, battery to the right) ---
  const collectBaseY = sourcesRowY + CIRCLE_RADIUS + labelH + 14;
  const batGridLaneIdx = slotCount;
  const exportLaneIdx = slotCount + (hasBattery && gridCount > 0 ? 1 : 0);
  const totalInterLanes =
    slotCount + (hasBattery && gridCount > 0 ? 1 : 0) + (hasSolar && gridCount >= 2 ? 1 : 0);
  const batteryGridLaneY = collectBaseY + batGridLaneIdx * 10;
  const exportLaneY = collectBaseY + exportLaneIdx * 10;

  let homeY: number;
  if (slotCount === 0) {
    homeY = PAD_TOP + CIRCLE_RADIUS;
  } else if (slotCount === 1 && !hasBattery) {
    homeY = sourcesRowY + 125;
  } else {
    homeY = Math.max(
      sourcesRowY + 140,
      collectBaseY + Math.max(0, totalInterLanes - 1) * 10 + 22 + CIRCLE_RADIUS
    );
  }
  const underHomeY = homeY + CIRCLE_RADIUS + labelH;
  const batteryRelX = hasBattery
    ? Math.max(140, solarRelX !== undefined ? solarRelX + 80 : 140)
    : undefined;

  // --- Horizontal Floors/Rooms & Vertical Device Columns ---
  const homeBusY = underHomeY + 24;
  const tier3Y = homeBusY + 24 + CIRCLE_RADIUS;
  const deviceRowPitch = CIRCLE_DIAMETER + labelH + 22;

  const floorsInput = input.floors ?? [];
  const roomsInput = input.rooms ?? [];
  const hasFloors = floorsInput.length > 0;
  const hasNestedRooms = hasFloors && floorsInput.some((f) => (f.rooms?.length ?? 0) > 0);
  const hasRoomsOnly = !hasFloors && roomsInput.length > 0;

  let floorBusY: number | undefined;
  const relFloors: TreeFloorPlacement[] = [];
  const relRooms: TreeRoomPlacement[] = [];
  const relIndividuals: TreeDevicePlacement[] = [];
  let globalDeviceIdx = 0;

  if (hasNestedRooms) {
    const underTier3Y = tier3Y + CIRCLE_RADIUS + labelH;
    floorBusY = underTier3Y + 22;
    const roomRowY = floorBusY + 22 + CIRCLE_RADIUS;
    let cursor = 0;
    let globalRoomIdx = 0;

    floorsInput.forEach((floor, fIdx) => {
      if (fIdx > 0) cursor += FLOOR_GROUP_GAP;
      const floorStartIdx = globalDeviceIdx;
      const nested = floor.rooms ?? [];
      const floorBottom = tier3Y + CIRCLE_RADIUS + labelH;

      if (nested.length > 0) {
        const firstColX = cursor;
        let floorDevTotal = 0;
        for (const room of nested) {
          const roomX = cursor;
          cursor += COL_PITCH;
          const roomBottom = roomRowY + CIRCLE_RADIUS + labelH;
          const spineX = roomX - SPINE_OFFSET;
          const stemY = roomBottom + 16;
          const rStartIdx = globalDeviceIdx;
          const rIdx = globalRoomIdx++;

          for (let d = 0; d < room.deviceCount; d++) {
            relIndividuals.push({
              index: globalDeviceIdx++,
              x: roomX,
              y: roomBottom + 34 + CIRCLE_RADIUS + d * deviceRowPitch,
              floorIndex: fIdx,
              roomIndex: rIdx,
              localIndex: d,
              parentX: roomX,
              parentBottom: roomBottom,
              spineX,
              stemY,
            });
          }

          relRooms.push({
            id: room.id,
            index: rIdx,
            floorIndex: fIdx,
            x: roomX,
            y: roomRowY,
            bottom: roomBottom,
            spineX,
            stemY,
            deviceStartIndex: rStartIdx,
            deviceCount: room.deviceCount,
          });
          floorDevTotal += room.deviceCount;
        }
        const lastColX = cursor - COL_PITCH;
        const floorX = Math.round((firstColX + lastColX) / 2);
        relFloors.push({
          id: floor.id,
          index: fIdx,
          x: floorX,
          y: tier3Y,
          bottom: floorBottom,
          hasNestedRooms: true,
          spineX: floorX - SPINE_OFFSET,
          stemY: floorBottom + 16,
          deviceStartIndex: floorStartIdx,
          deviceCount: floorDevTotal,
        });
      } else {
        const floorX = cursor;
        cursor += COL_PITCH;
        const spineX = floorX - SPINE_OFFSET;
        const stemY = floorBottom + 16;

        for (let d = 0; d < floor.deviceCount; d++) {
          relIndividuals.push({
            index: globalDeviceIdx++,
            x: floorX,
            y: floorBottom + 34 + CIRCLE_RADIUS + d * deviceRowPitch,
            floorIndex: fIdx,
            localIndex: d,
            parentX: floorX,
            parentBottom: floorBottom,
            spineX,
            stemY,
          });
        }

        relFloors.push({
          id: floor.id,
          index: fIdx,
          x: floorX,
          y: tier3Y,
          bottom: floorBottom,
          hasNestedRooms: false,
          spineX,
          stemY,
          deviceStartIndex: floorStartIdx,
          deviceCount: floor.deviceCount,
        });
      }
    });
  } else if (hasFloors) {
    floorsInput.forEach((floor, fIdx) => {
      const floorX = fIdx * COL_PITCH;
      const floorBottom = tier3Y + CIRCLE_RADIUS + labelH;
      const spineX = floorX - SPINE_OFFSET;
      const stemY = floorBottom + 16;
      const startIdx = globalDeviceIdx;

      for (let d = 0; d < floor.deviceCount; d++) {
        relIndividuals.push({
          index: globalDeviceIdx++,
          x: floorX,
          y: floorBottom + 34 + CIRCLE_RADIUS + d * deviceRowPitch,
          floorIndex: fIdx,
          localIndex: d,
          parentX: floorX,
          parentBottom: floorBottom,
          spineX,
          stemY,
        });
      }

      relFloors.push({
        id: floor.id,
        index: fIdx,
        x: floorX,
        y: tier3Y,
        bottom: floorBottom,
        hasNestedRooms: false,
        spineX,
        stemY,
        deviceStartIndex: startIdx,
        deviceCount: floor.deviceCount,
      });
    });
  } else if (hasRoomsOnly) {
    roomsInput.forEach((room, rIdx) => {
      const roomX = rIdx * COL_PITCH;
      const roomBottom = tier3Y + CIRCLE_RADIUS + labelH;
      const spineX = roomX - SPINE_OFFSET;
      const stemY = roomBottom + 16;
      const startIdx = globalDeviceIdx;

      for (let d = 0; d < room.deviceCount; d++) {
        relIndividuals.push({
          index: globalDeviceIdx++,
          x: roomX,
          y: roomBottom + 34 + CIRCLE_RADIUS + d * deviceRowPitch,
          roomIndex: rIdx,
          localIndex: d,
          parentX: roomX,
          parentBottom: roomBottom,
          spineX,
          stemY,
        });
      }

      relRooms.push({
        id: room.id,
        index: rIdx,
        x: roomX,
        y: tier3Y,
        bottom: roomBottom,
        spineX,
        stemY,
        deviceStartIndex: startIdx,
        deviceCount: room.deviceCount,
      });
    });
  }

  // --- Center tree around relX = 0 ---
  if (relFloors.length > 0 || relRooms.length > 0) {
    let treeMinLeft = Infinity;
    let treeMaxRight = -Infinity;

    for (const f of relFloors) {
      const leftEdge =
        !f.hasNestedRooms && f.deviceCount >= 2
          ? Math.min(f.x - CIRCLE_RADIUS - labelOverhang, f.spineX - 6)
          : f.x - CIRCLE_RADIUS - labelOverhang;
      treeMinLeft = Math.min(treeMinLeft, leftEdge);
      treeMaxRight = Math.max(treeMaxRight, f.x + CIRCLE_RADIUS + labelOverhang);
    }
    for (const r of relRooms) {
      const leftEdge =
        r.deviceCount >= 2
          ? Math.min(r.x - CIRCLE_RADIUS - labelOverhang, r.spineX - 6)
          : r.x - CIRCLE_RADIUS - labelOverhang;
      treeMinLeft = Math.min(treeMinLeft, leftEdge);
      treeMaxRight = Math.max(treeMaxRight, r.x + CIRCLE_RADIUS + labelOverhang);
    }
    for (const ind of relIndividuals) {
      const leftEdge =
        ind.localIndex >= 1
          ? Math.min(ind.x - CIRCLE_RADIUS - labelOverhang, ind.spineX - 6)
          : ind.x - CIRCLE_RADIUS - labelOverhang;
      treeMinLeft = Math.min(treeMinLeft, leftEdge);
      treeMaxRight = Math.max(treeMaxRight, ind.x + CIRCLE_RADIUS + labelOverhang);
    }

    if (Number.isFinite(treeMinLeft) && Number.isFinite(treeMaxRight)) {
      const shiftX = Math.round(-(treeMinLeft + treeMaxRight) / 2);
      for (const f of relFloors) {
        f.x += shiftX;
        f.spineX += shiftX;
      }
      for (const r of relRooms) {
        r.x += shiftX;
        r.spineX += shiftX;
      }
      for (const ind of relIndividuals) {
        ind.x += shiftX;
        ind.parentX += shiftX;
        ind.spineX += shiftX;
      }
    }
  }

  // --- Compute full horizontal span around cx = 0 ---
  let minLeft = -CIRCLE_RADIUS - labelOverhang;
  let maxRight = CIRCLE_RADIUS + labelOverhang;
  const considerRelX = (x?: number) => {
    if (x === undefined) return;
    minLeft = Math.min(minLeft, x - CIRCLE_RADIUS - labelOverhang);
    maxRight = Math.max(maxRight, x + CIRCLE_RADIUS + labelOverhang);
  };

  if (hasNonFossil) considerRelX(nfRelX);
  for (const gx of gridRelXs) considerRelX(gx);
  considerRelX(solarRelX);
  if (hasHome) considerRelX(0);
  considerRelX(batteryRelX);
  for (const f of relFloors) {
    considerRelX(f.x);
    if (!f.hasNestedRooms && f.deviceCount >= 2) {
      minLeft = Math.min(minLeft, f.spineX - 6);
    }
  }
  for (const r of relRooms) {
    considerRelX(r.x);
    if (r.deviceCount >= 2) {
      minLeft = Math.min(minLeft, r.spineX - 6);
    }
  }
  for (const ind of relIndividuals) {
    considerRelX(ind.x);
    if (ind.localIndex >= 1) {
      minLeft = Math.min(minLeft, ind.spineX - 6);
    }
  }

  const halfSpan = Math.max(Math.abs(minLeft), Math.abs(maxRight)) + EDGE_PAD;
  const stageWidth = Math.max(240, Math.ceil(halfSpan * 2));
  const cx = Math.round(stageWidth / 2);

  // Shift all X coordinates to stage space (+cx)
  const core: TreeLayoutResult["core"] = {
    nonFossil: hasNonFossil ? { x: nfRelX + cx, y: nfY } : undefined,
    grids: gridRelXs.map((gx) => ({ x: gx + cx, y: sourcesRowY })),
    solar: solarRelX !== undefined ? { x: solarRelX + cx, y: sourcesRowY } : undefined,
    home: hasHome ? { x: cx, y: homeY } : undefined,
    battery: batteryRelX !== undefined ? { x: batteryRelX + cx, y: homeY } : undefined,
    nfSplitY,
    sourcesRowY,
    collectBaseY,
    exportLaneY,
    batteryGridLaneY,
    homeY,
    underHomeY,
  };

  const floors = relFloors.map((f) => ({
    ...f,
    x: f.x + cx,
    spineX: f.spineX + cx,
  }));
  const rooms = relRooms.map((r) => ({
    ...r,
    x: r.x + cx,
    spineX: r.spineX + cx,
  }));
  const individuals = relIndividuals.map((ind) => ({
    ...ind,
    x: ind.x + cx,
    parentX: ind.parentX + cx,
    spineX: ind.spineX + cx,
  }));

  let maxBottom = underHomeY;
  for (const f of floors) maxBottom = Math.max(maxBottom, f.bottom);
  for (const r of rooms) maxBottom = Math.max(maxBottom, r.bottom);
  for (const ind of individuals) maxBottom = Math.max(maxBottom, ind.y + CIRCLE_RADIUS + labelH);
  const height = Math.ceil(maxBottom + PAD_BOTTOM);

  // --- Scale & centering ---
  const fitScale = stageWidth > 0 ? containerWidth / stageWidth : 1;
  const hasManualScale =
    typeof input.cardScale === "number" && Number.isFinite(input.cardScale) && input.cardScale > 0;
  let scale = 1;
  if (hasManualScale) {
    const requested = Math.max(0.5, Math.min(2.5, input.cardScale! / 100));
    const maxAllowed = fitScale >= 1 ? fitScale : Math.max(MIN_TREE_SCALE, fitScale);
    scale = Math.floor(Math.min(requested, maxAllowed) * 100) / 100;
  } else if (fitScale < 0.99) {
    scale = Math.max(MIN_TREE_SCALE, Math.floor(fitScale * 100) / 100);
  } else if (input.scaleToFit !== false && fitScale > 1.02) {
    scale = Math.min(MAX_LAYOUT_SCALE, Math.floor(fitScale * 100) / 100);
  }

  const scaledWidth = Math.ceil(stageWidth * scale);
  const needsHorizontalScroll = scaledWidth > containerWidth + 1;
  const offsetX = needsHorizontalScroll
    ? 0
    : Math.max(0, Math.floor((containerWidth - scaledWidth) / 2));
  const scaledHeight = Math.ceil(height * scale);

  return {
    containerWidth,
    stageWidth,
    height,
    scale,
    scaledHeight,
    offsetX,
    needsHorizontalScroll,
    labelHeight: labelH,
    cx,
    core,
    homeBusY,
    floorBusY,
    floors,
    rooms,
    individuals,
  };
}

export interface TreeCoreFlows {
  nonFossilToGrid: Point[][];
  gridToHome: Point[][];
  solarToHome?: Point[];
  solarToGrid: Point[][];
  solarToBattery?: Point[];
  batteryToHome?: Point[];
  batteryToGrid: Point[][];
}

/**
 * Build orthogonal routing polylines for all core flows in `tree` layout.
 */
export function buildTreeCoreFlows(layout: TreeLayoutResult): TreeCoreFlows {
  const { core, cx, labelHeight } = layout;
  const gridCount = core.grids.length;
  const hasSolar = core.solar !== undefined;
  const slotCount = gridCount + (hasSolar ? 1 : 0);

  const nonFossilToGrid: Point[][] = core.nonFossil
    ? core.grids.map((g) => {
        if (gridCount === 1 && Math.abs(core.nonFossil!.x - g.x) < 1) {
          return [
            { x: core.nonFossil!.x, y: core.nonFossil!.y + CIRCLE_RADIUS },
            { x: g.x, y: g.y - CIRCLE_RADIUS },
          ];
        }
        return [
          { x: core.nonFossil!.x, y: core.nonFossil!.y + CIRCLE_RADIUS },
          { x: core.nonFossil!.x, y: core.nfSplitY },
          { x: g.x, y: core.nfSplitY },
          { x: g.x, y: g.y - CIRCLE_RADIUS },
        ];
      })
    : [];

  const portXForSlot = (slotIdx: number) =>
    slotCount <= 1 ? cx : Math.round(cx - 18 + (slotIdx / (slotCount - 1)) * 36);

  const gridToHome: Point[][] = core.grids.map((g, idx) => {
    const exitY = g.y + CIRCLE_RADIUS + labelHeight;
    const targetY = core.homeY - CIRCLE_RADIUS;
    if (slotCount === 1 && Math.abs(g.x - cx) < 1) {
      return [
        { x: g.x, y: exitY },
        { x: cx, y: targetY },
      ];
    }
    const laneY = core.collectBaseY + idx * 10;
    const portX = portXForSlot(idx);
    return [
      { x: g.x, y: exitY },
      { x: g.x, y: laneY },
      { x: portX, y: laneY },
      { x: portX, y: targetY },
    ];
  });

  let solarToHome: Point[] | undefined;
  if (core.solar) {
    const s = core.solar;
    const exitY = s.y + CIRCLE_RADIUS;
    const targetY = core.homeY - CIRCLE_RADIUS;
    if (slotCount === 1 && Math.abs(s.x - cx) < 1) {
      solarToHome = [
        { x: s.x, y: exitY },
        { x: cx, y: targetY },
      ];
    } else {
      const laneY = core.collectBaseY + gridCount * 10;
      const solarPortX = portXForSlot(gridCount);
      solarToHome = [
        { x: s.x, y: exitY },
        { x: s.x, y: laneY },
        { x: solarPortX, y: laneY },
        { x: solarPortX, y: targetY },
      ];
    }
  }

  const solarToGrid: Point[][] = core.solar
    ? core.grids.map((g) => {
        if (gridCount === 1) {
          return [
            { x: core.solar!.x - CIRCLE_RADIUS, y: core.solar!.y },
            { x: g.x + CIRCLE_RADIUS, y: g.y },
          ];
        }
        return [
          { x: core.solar!.x, y: core.solar!.y + CIRCLE_RADIUS },
          { x: core.solar!.x, y: core.exportLaneY },
          { x: g.x + 18, y: core.exportLaneY },
          { x: g.x + 18, y: g.y + CIRCLE_RADIUS + labelHeight },
        ];
      })
    : [];

  const solarToBattery: Point[] | undefined =
    core.solar && core.battery
      ? [
          { x: core.solar.x + CIRCLE_RADIUS, y: core.solar.y },
          { x: core.battery.x, y: core.solar.y },
          { x: core.battery.x, y: core.battery.y - CIRCLE_RADIUS },
        ]
      : undefined;

  const batteryToHome: Point[] | undefined = core.battery
    ? [
        { x: core.battery.x - CIRCLE_RADIUS, y: core.battery.y },
        { x: cx + CIRCLE_RADIUS, y: core.homeY },
      ]
    : undefined;

  const batteryToGrid: Point[][] = core.battery
    ? core.grids.map((g) => [
        { x: core.battery!.x - 18, y: core.battery!.y - 36 },
        { x: core.battery!.x - 18, y: core.batteryGridLaneY },
        { x: g.x + 14, y: core.batteryGridLaneY },
        { x: g.x + 14, y: g.y + CIRCLE_RADIUS + labelHeight },
      ])
    : [];

  return {
    nonFossilToGrid,
    gridToHome,
    solarToHome,
    solarToGrid,
    solarToBattery,
    batteryToHome,
    batteryToGrid,
  };
}

/**
 * Build orthogonal flow path from Home to a top-level Floor in `tree` layout.
 */
export function buildTreeFloorFlow(floor: TreeFloorPlacement, layout: TreeLayoutResult): Point[] {
  const startY = layout.core.underHomeY;
  const targetY = floor.y - CIRCLE_RADIUS;
  if (Math.abs(floor.x - layout.cx) < 1) {
    return [
      { x: layout.cx, y: startY },
      { x: floor.x, y: targetY },
    ];
  }
  return [
    { x: layout.cx, y: startY },
    { x: layout.cx, y: layout.homeBusY },
    { x: floor.x, y: layout.homeBusY },
    { x: floor.x, y: targetY },
  ];
}

/**
 * Build orthogonal flow path from parent Floor (or Home in Rooms-only mode) to a Room in `tree` layout.
 */
export function buildTreeRoomFlow(room: TreeRoomPlacement, layout: TreeLayoutResult): Point[] {
  const targetY = room.y - CIRCLE_RADIUS;
  if (room.floorIndex !== undefined) {
    const parent = layout.floors[room.floorIndex];
    const parentX = parent?.x ?? layout.cx;
    const startY = parent?.bottom ?? layout.core.underHomeY;
    const busY = layout.floorBusY ?? Math.round((startY + targetY) / 2);
    if (Math.abs(room.x - parentX) < 1) {
      return [
        { x: parentX, y: startY },
        { x: room.x, y: targetY },
      ];
    }
    return [
      { x: parentX, y: startY },
      { x: parentX, y: busY },
      { x: room.x, y: busY },
      { x: room.x, y: targetY },
    ];
  }

  const startY = layout.core.underHomeY;
  if (Math.abs(room.x - layout.cx) < 1) {
    return [
      { x: layout.cx, y: startY },
      { x: room.x, y: targetY },
    ];
  }
  return [
    { x: layout.cx, y: startY },
    { x: layout.cx, y: layout.homeBusY },
    { x: room.x, y: layout.homeBusY },
    { x: room.x, y: targetY },
  ];
}

/**
 * Build orthogonal vertical tree-spine path from parent Room/Floor to a stacked device in `tree` layout.
 */
export function buildTreeDeviceFlow(ind: TreeDevicePlacement): Point[] {
  if (ind.localIndex === 0) {
    return [
      { x: ind.parentX, y: ind.parentBottom },
      { x: ind.x, y: ind.y - CIRCLE_RADIUS },
    ];
  }
  return [
    { x: ind.parentX, y: ind.parentBottom },
    { x: ind.parentX, y: ind.stemY },
    { x: ind.spineX, y: ind.stemY },
    { x: ind.spineX, y: ind.y },
    { x: ind.x - CIRCLE_RADIUS, y: ind.y },
  ];
}
