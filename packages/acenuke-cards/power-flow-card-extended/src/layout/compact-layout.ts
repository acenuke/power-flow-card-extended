import { REFERENCE_PATH_LENGTH } from "../flow-paths";

export interface Point {
  x: number;
  y: number;
}

export interface NodePlacement {
  cx: number;
  cy: number;
  labelPosition: "top" | "bottom";
}

export interface CorePlacements {
  nonFossil?: NodePlacement;
  grids: NodePlacement[];
  grid?: NodePlacement;
  home?: NodePlacement;
  battery?: NodePlacement;
  solar?: NodePlacement;
}

export interface IndividualPlacement extends NodePlacement {
  index: number;
  zone: "right" | "bottom";
  row: number;
  col: number;
  channelX: number;
  yCorridor: number;
  floorIndex?: number;
  roomIndex?: number;
}

export interface RoomLayoutInput {
  id: string;
  deviceCount: number;
}

export interface FloorLayoutInput {
  id: string;
  deviceCount: number;
  rooms?: RoomLayoutInput[];
}

export interface FloorPlacement extends NodePlacement {
  id: string;
  index: number;
  zone: "side" | "stacked";
  bandTop: number;
  bandBottom: number;
  floorBusX: number;
  deviceStartIndex: number;
  deviceCount: number;
  railYs: number[];
  dropX?: number;
}

export interface RoomPlacement extends NodePlacement {
  id: string;
  index: number;
  floorIndex?: number;
  zone: "side" | "stacked";
  bandTop: number;
  bandBottom: number;
  roomBusX: number;
  deviceStartIndex: number;
  deviceCount: number;
  railYs: number[];
  dropX?: number;
  subTrunkX?: number;
}

export interface CompactLayoutInput {
  width: number;
  hasNonFossil: boolean;
  hasGrid: boolean;
  gridCount?: number;
  hasHome: boolean;
  hasBattery: boolean;
  hasSolar: boolean;
  individualCount: number;
  noLabels: boolean;
  floors?: FloorLayoutInput[];
  rooms?: RoomLayoutInput[];
  maxDevicesPerRow?: number;
  scaleToFit?: boolean;
  cardScale?: number;
}

export interface CompactLayoutResult {
  mode: "side-and-bottom" | "stacked-compact";
  width: number;
  stageWidth: number;
  contentWidth: number;
  scale: number;
  offsetX: number;
  height: number;
  scaledHeight: number;
  padX: number;
  coreGap: number;
  rightCols: number;
  upperRows: number;
  bottomCols: number;
  busX: number;
  rightTrunkX?: number;
  colGap: number;
  bottomColGap: number;
  topZoneBottom: number;
  core: CorePlacements;
  floors: FloorPlacement[];
  rooms: RoomPlacement[];
  individuals: IndividualPlacement[];
  bottomDropX?: number;
  bottomRailYs: number[];
  coreRowSingleLine: boolean;
}

export const CIRCLE_DIAMETER = 80;
export const CIRCLE_RADIUS = 40;
export const LABEL_HEIGHT = 20;
export const MAX_LAYOUT_SCALE = 1.85;

export function getDefaultFloorIcon(level?: number | null): string {
  if (typeof level !== "number") return "mdi:floor-plan";
  if (level < 0) return "mdi:home-floor-b";
  if (level === 0) return "mdi:home-floor-g";
  if (level === 1) return "mdi:home-floor-1";
  if (level === 2) return "mdi:home-floor-2";
  if (level === 3) return "mdi:home-floor-3";
  return "mdi:home-floor-a";
}

const PAD_X = 12;
const MULTI_GRID_NON_FOSSIL_PAD_X = 24;
const PAD_TOP = 10;
const PAD_BOTTOM = 10;
const MIN_RIGHT_COL_GAP = 16;
const MAX_RIGHT_COL_GAP = 44;
const MIN_BOTTOM_COL_GAP = 20;
const RIGHT_CORRIDOR_GAP = 26;
const BOTTOM_RAIL_GAP = 24;

/**
 * Remove duplicate and collinear points from an orthogonal path.
 */
export function cleanPoints(points: Point[]): Point[] {
  if (points.length < 2) return points;
  const first = points[0];
  if (!first) return [];

  const deduped: Point[] = [first];
  for (let i = 1; i < points.length; i++) {
    const curr = points[i];
    const prev = deduped[deduped.length - 1];
    if (!curr || !prev) continue;
    if (Math.abs(curr.x - prev.x) < 0.1 && Math.abs(curr.y - prev.y) < 0.1) {
      continue;
    }
    deduped.push(curr);
  }

  if (deduped.length < 3) return deduped;

  const firstDeduped = deduped[0];
  const lastDeduped = deduped[deduped.length - 1];
  if (!firstDeduped || !lastDeduped) return deduped;

  const finalPoints: Point[] = [firstDeduped];
  for (let i = 1; i < deduped.length - 1; i++) {
    const prev = finalPoints[finalPoints.length - 1];
    const curr = deduped[i];
    const next = deduped[i + 1];
    if (!prev || !curr || !next) continue;
    const isCollinearX = Math.abs(prev.x - curr.x) < 0.1 && Math.abs(curr.x - next.x) < 0.1;
    const isCollinearY = Math.abs(prev.y - curr.y) < 0.1 && Math.abs(curr.y - next.y) < 0.1;
    if (isCollinearX || isCollinearY) {
      continue;
    }
    finalPoints.push(curr);
  }
  finalPoints.push(lastDeduped);
  return finalPoints;
}

/**
 * Build an SVG path string with smooth quadratic corners between orthogonal segments.
 */
export function drawRoundedSteppedPath(points: Point[], radius = 8): string {
  const pts = cleanPoints(points);
  const start = pts[0];
  if (pts.length < 2 || !start) return "";

  let d = `M ${start.x},${start.y}`;
  for (let i = 1; i < pts.length; i++) {
    const pPrev = pts[i - 1];
    const pCurr = pts[i];
    const pNext = pts[i + 1];
    if (!pPrev || !pCurr) continue;

    if (!pNext) {
      d += ` L ${pCurr.x},${pCurr.y}`;
    } else {
      const dx1 = pCurr.x - pPrev.x;
      const dy1 = pCurr.y - pPrev.y;
      const len1 = Math.sqrt(dx1 * dx1 + dy1 * dy1);
      const dx2 = pNext.x - pCurr.x;
      const dy2 = pNext.y - pCurr.y;
      const len2 = Math.sqrt(dx2 * dx2 + dy2 * dy2);
      if (len1 < 0.001 || len2 < 0.001) {
        d += ` L ${pCurr.x},${pCurr.y}`;
        continue;
      }
      const r = Math.min(radius, len1 / 2, len2 / 2);
      const xStart = pCurr.x - (dx1 / len1) * r;
      const yStart = pCurr.y - (dy1 / len1) * r;
      const xEnd = pCurr.x + (dx2 / len2) * r;
      const yEnd = pCurr.y + (dy2 / len2) * r;
      d += ` L ${xStart},${yStart} Q ${pCurr.x},${pCurr.y} ${xEnd},${yEnd}`;
    }
  }
  return d;
}

function resolveGridCount(input: Pick<CompactLayoutInput, "hasGrid" | "gridCount">): number {
  return input.gridCount !== undefined ? Math.max(0, input.gridCount) : input.hasGrid ? 1 : 0;
}

function getSideAndBottomMetrics(
  width: number,
  hasNonFossil: boolean,
  hasBattery: boolean,
  hasSolar: boolean,
  gridCount: number
) {
  const padX = hasNonFossil && gridCount > 1 ? MULTI_GRID_NON_FOSSIL_PAD_X : PAD_X;
  const innerW = Math.max(200, width - padX * 2);
  const coreGap = Math.min(88, Math.max(68, Math.round(innerW * 0.11)));
  const coreW = CIRCLE_DIAMETER * 2 + coreGap;
  const busGap = Math.min(60, Math.max(40, Math.round(innerW * 0.07)));
  const availRightW = innerW - coreW - busGap;
  const maxRightCols = Math.floor(
    (availRightW + MIN_RIGHT_COL_GAP) / (CIRCLE_DIAMETER + MIN_RIGHT_COL_GAP)
  );
  const hasTopCoreRow = hasNonFossil || hasSolar;
  const coreRowCount = (hasTopCoreRow ? 1 : 0) + Math.max(gridCount, 1) + (hasBattery ? 1 : 0);
  const bottomCols = Math.max(
    2,
    Math.floor((innerW + MIN_BOTTOM_COL_GAP) / (CIRCLE_DIAMETER + MIN_BOTTOM_COL_GAP))
  );

  return {
    padX,
    innerW,
    coreGap,
    coreW,
    busGap,
    availRightW,
    maxRightCols,
    hasTopCoreRow,
    coreRowCount,
    bottomCols,
  };
}

function normalizeMaxDevicesPerRow(maxDevicesPerRow?: number): number | undefined {
  if (typeof maxDevicesPerRow !== "number" || !Number.isFinite(maxDevicesPerRow)) {
    return undefined;
  }
  const rounded = Math.floor(maxDevicesPerRow);
  return rounded >= 1 ? Math.min(20, rounded) : undefined;
}

/**
 * Compute how many auto-discovered devices fit cleanly without leaving partial trailing rows.
 */
export function computeAutoFitDeviceCount(
  input: Omit<CompactLayoutInput, "individualCount"> & {
    configuredMax?: number;
    autoFit?: boolean;
  }
): number {
  const MAX_HARD_CAP = 30;
  if (!input.autoFit) {
    return Math.min(MAX_HARD_CAP, Math.max(1, input.configuredMax ?? 12));
  }

  const gridCount = resolveGridCount(input);
  const metrics = getSideAndBottomMetrics(
    input.width,
    input.hasNonFossil,
    input.hasBattery,
    input.hasSolar,
    gridCount
  );
  const maxPerRow = normalizeMaxDevicesPerRow(input.maxDevicesPerRow);
  const effRightCols =
    metrics.maxRightCols >= 2 && maxPerRow
      ? Math.max(1, Math.min(metrics.maxRightCols, maxPerRow))
      : metrics.maxRightCols;
  const effBottomCols = maxPerRow
    ? Math.max(1, Math.min(metrics.bottomCols, maxPerRow))
    : metrics.bottomCols;

  if (metrics.maxRightCols >= 2) {
    const defaultUpperRows = Math.max(metrics.coreRowCount, 2);
    const upperCap = effRightCols * defaultUpperRows;
    if (input.configuredMax === undefined) {
      return Math.min(MAX_HARD_CAP, upperCap + effBottomCols);
    }
    const target = Math.max(1, input.configuredMax);
    if (metrics.coreRowCount === 1 && target <= effRightCols) {
      return Math.min(MAX_HARD_CAP, effRightCols);
    }
    if (target <= upperCap) {
      return Math.min(MAX_HARD_CAP, upperCap);
    }
    const overflow = target - upperCap;
    const bottomRows = Math.ceil(overflow / effBottomCols);
    return Math.min(MAX_HARD_CAP, upperCap + bottomRows * effBottomCols);
  }

  // Stacked-compact mode (narrow screens)
  if (input.configuredMax === undefined) {
    return Math.min(MAX_HARD_CAP, effBottomCols * 3);
  }
  const target = Math.max(1, input.configuredMax);
  const rows = Math.ceil(target / effBottomCols);
  return Math.min(MAX_HARD_CAP, rows * effBottomCols);
}

/**
 * Compute deterministic coordinates for all core and individual nodes and routing rails.
 */
export function computeCompactLayout(input: CompactLayoutInput): CompactLayoutResult {
  const width = Math.max(240, Math.round(input.width));
  const labelH = input.noLabels ? 0 : LABEL_HEIGHT;
  const gridCount = resolveGridCount(input);
  const metrics = getSideAndBottomMetrics(
    width,
    input.hasNonFossil,
    input.hasBattery,
    input.hasSolar,
    gridCount
  );

  let rawLayout: RawCompactLayoutResult;
  if (input.floors && input.floors.length > 0) {
    if (input.floors.some((f) => f.rooms && f.rooms.length > 0)) {
      rawLayout = computeFloorAndRoomCompactLayout(input, width, labelH, gridCount, metrics);
    } else {
      rawLayout = computeFloorCompactLayout(input, width, labelH, gridCount, metrics);
    }
  } else if (input.rooms && input.rooms.length > 0) {
    const roomAsFloor = computeFloorCompactLayout(
      { ...input, floors: input.rooms, rooms: undefined },
      width,
      labelH,
      gridCount,
      metrics
    );
    rawLayout = {
      ...roomAsFloor,
      floors: [],
      rooms: roomAsFloor.floors.map((f) => ({
        id: f.id,
        index: f.index,
        zone: f.zone,
        cx: f.cx,
        cy: f.cy,
        labelPosition: f.labelPosition,
        bandTop: f.bandTop,
        bandBottom: f.bandBottom,
        roomBusX: f.floorBusX,
        deviceStartIndex: f.deviceStartIndex,
        deviceCount: f.deviceCount,
        railYs: f.railYs,
        dropX: f.dropX,
      })),
      individuals: roomAsFloor.individuals.map((ind) => ({
        ...ind,
        roomIndex: ind.floorIndex,
        floorIndex: undefined,
      })),
    };
  } else {
    rawLayout =
      metrics.maxRightCols >= 2
        ? computeSideAndBottomLayout(input, width, labelH, gridCount, metrics)
        : computeStackedCompactLayout(input, width, labelH, gridCount, metrics);
  }

  return finalizeCompactLayout(rawLayout, input);
}

type RawCompactLayoutResult = Omit<
  CompactLayoutResult,
  "stageWidth" | "contentWidth" | "scale" | "offsetX" | "scaledHeight"
>;

function hasManualCardScale(input: Pick<CompactLayoutInput, "cardScale">): boolean {
  return (
    typeof input.cardScale === "number" && Number.isFinite(input.cardScale) && input.cardScale > 0
  );
}

function finalizeCompactLayout(
  raw: RawCompactLayoutResult,
  input: CompactLayoutInput
): CompactLayoutResult {
  const labelOverhang = input.noLabels ? 0 : 11;
  let maxRight = raw.padX + CIRCLE_DIAMETER;
  const considerNode = (node?: NodePlacement) => {
    if (!node) return;
    const edge = node.cx + CIRCLE_RADIUS + labelOverhang;
    if (edge > maxRight) maxRight = edge;
  };
  considerNode(raw.core.nonFossil);
  for (const g of raw.core.grids) considerNode(g);
  considerNode(raw.core.home);
  considerNode(raw.core.battery);
  considerNode(raw.core.solar);
  for (const f of raw.floors) considerNode(f);
  for (const r of raw.rooms) {
    considerNode(r);
    if (r.subTrunkX !== undefined) maxRight = Math.max(maxRight, r.subTrunkX + 6);
  }
  for (const ind of raw.individuals) considerNode(ind);

  const hasBottomInds = raw.individuals.some((ind) => ind.zone === "bottom");
  if (hasBottomInds) {
    maxRight = Math.max(maxRight, raw.busX + 8);
  }
  if (
    raw.rightTrunkX !== undefined &&
    (raw.individuals.length > 0 || raw.floors.length > 0 || raw.rooms.length > 0)
  ) {
    maxRight = Math.max(maxRight, raw.rightTrunkX + 8);
  }

  const contentWidth = Math.min(raw.width, Math.max(1, Math.ceil(maxRight + raw.padX)));
  const hasCardScale = hasManualCardScale(input);
  const scaleToFit = Boolean(input.scaleToFit);
  const useCompactStage = scaleToFit || hasCardScale;
  const stageWidth = useCompactStage ? contentWidth : raw.width;
  const maxFitScale = stageWidth > 0 ? raw.width / stageWidth : 1;
  let scale = 1;
  if (hasCardScale) {
    const requested = Math.max(0.5, Math.min(2.5, input.cardScale! / 100));
    scale = Math.floor(Math.min(requested, Math.max(1, maxFitScale)) * 100) / 100;
  } else if (scaleToFit && maxFitScale > 1.02) {
    scale = Math.min(MAX_LAYOUT_SCALE, Math.floor(maxFitScale * 100) / 100);
  }
  const offsetX =
    useCompactStage && scale !== 1
      ? Math.max(0, Math.floor((raw.width - stageWidth * scale) / 2))
      : 0;
  const scaledHeight = Math.ceil(raw.height * scale);

  return {
    ...raw,
    stageWidth,
    contentWidth,
    scale,
    offsetX,
    scaledHeight,
  };
}

function buildCorePlacementsForZone(params: {
  col0Cx: number;
  col1Cx: number;
  rowYs: number[];
  r0: number;
  rowStepStd: number;
  gridCount: number;
  hasTopCoreRow: boolean;
  input: CompactLayoutInput;
}): CorePlacements {
  const { col0Cx, col1Cx, rowYs, r0, rowStepStd, gridCount, hasTopCoreRow, input } = params;
  const gridStartRow = hasTopCoreRow ? 1 : 0;
  const grids: NodePlacement[] = [];
  for (let g = 0; g < gridCount; g++) {
    const cy = rowYs[gridStartRow + g] ?? r0 + (gridStartRow + g) * rowStepStd;
    grids.push({
      cx: col0Cx,
      cy,
      labelPosition: "bottom",
    });
  }

  const core: CorePlacements = { grids };
  if (grids[0]) core.grid = grids[0];
  if (input.hasNonFossil) {
    core.nonFossil = { cx: col0Cx, cy: rowYs[0] ?? r0, labelPosition: "top" };
  }
  if (input.hasSolar) {
    core.solar = { cx: col1Cx, cy: rowYs[0] ?? r0, labelPosition: "top" };
  }
  if (input.hasBattery) {
    const batRow = gridStartRow + Math.max(gridCount, 1);
    core.battery = {
      cx: col0Cx,
      cy: rowYs[batRow] ?? r0 + batRow * rowStepStd,
      labelPosition: "bottom",
    };
  }
  if (input.hasHome) {
    const homeCy =
      grids.length >= 2
        ? Math.round((grids[0]!.cy + grids[grids.length - 1]!.cy) / 2)
        : (grids[0]?.cy ?? rowYs[gridStartRow] ?? r0);
    core.home = { cx: col1Cx, cy: homeCy, labelPosition: "bottom" };
  }
  return core;
}

function computeFloorCompactLayout(
  input: CompactLayoutInput,
  width: number,
  labelH: number,
  gridCount: number,
  metrics: ReturnType<typeof getSideAndBottomMetrics>
): RawCompactLayoutResult {
  const { padX, innerW, coreGap, coreW, hasTopCoreRow, coreRowCount, bottomCols } = metrics;
  const floorSpecs = input.floors ?? [];
  const maxPerRow = normalizeMaxDevicesPerRow(input.maxDevicesPerRow);
  const scaleToFit = Boolean(input.scaleToFit) || hasManualCardScale(input);
  const usedCoreGap = scaleToFit ? Math.min(76, Math.max(68, Math.round(innerW * 0.08))) : coreGap;
  const usedCoreW = CIRCLE_DIAMETER * 2 + usedCoreGap;
  const homeToFloorGap = scaleToFit
    ? Math.min(48, Math.max(36, Math.round(innerW * 0.05)))
    : Math.min(54, Math.max(36, Math.round(innerW * 0.06)));
  const floorToDevGap = scaleToFit
    ? Math.min(38, Math.max(30, Math.round(innerW * 0.04)))
    : Math.min(44, Math.max(30, Math.round(innerW * 0.05)));
  const availFloorDevW = innerW - usedCoreW - homeToFloorGap - CIRCLE_DIAMETER - floorToDevGap;
  const naturalFloorDevCols = Math.floor(
    (availFloorDevW + MIN_RIGHT_COL_GAP) / (CIRCLE_DIAMETER + MIN_RIGHT_COL_GAP)
  );
  const floorDevCols = maxPerRow
    ? Math.max(1, Math.min(naturalFloorDevCols, maxPerRow))
    : naturalFloorDevCols;
  const rowStepStd = CIRCLE_DIAMETER + labelH + RIGHT_CORRIDOR_GAP;
  const BAND_GAP = 16;

  if (naturalFloorDevCols >= 2) {
    const maxFloorDevices = Math.max(0, ...floorSpecs.map((s) => s.deviceCount));
    const usedCols = Math.max(1, Math.min(floorDevCols, maxFloorDevices || 1));

    let devColGap: number;
    let extraGap = 0;
    if (scaleToFit) {
      devColGap =
        usedCols < naturalFloorDevCols
          ? 22
          : Math.min(
              26,
              Math.max(
                MIN_RIGHT_COL_GAP,
                floorDevCols > 1
                  ? (availFloorDevW - floorDevCols * CIRCLE_DIAMETER) / (floorDevCols - 1)
                  : MIN_RIGHT_COL_GAP
              )
            );
    } else {
      devColGap =
        floorDevCols > 1
          ? (availFloorDevW - floorDevCols * CIRCLE_DIAMETER) / (floorDevCols - 1)
          : MIN_RIGHT_COL_GAP;
      if (devColGap > MAX_RIGHT_COL_GAP) {
        extraGap = (devColGap - MAX_RIGHT_COL_GAP) * Math.max(0, floorDevCols - 1);
        if (maxPerRow) extraGap = Math.min(extraGap, 120);
        devColGap = MAX_RIGHT_COL_GAP;
      }
      devColGap = Math.max(MIN_RIGHT_COL_GAP, devColGap);
    }

    const effHomeToFloorGap = scaleToFit ? homeToFloorGap : homeToFloorGap + extraGap * 0.3;
    const effFloorToDevGap = scaleToFit ? floorToDevGap : floorToDevGap + extraGap * 0.3;
    const coreCol0Cx = padX + CIRCLE_RADIUS;
    const coreCol1Cx = coreCol0Cx + CIRCLE_DIAMETER + usedCoreGap;
    const busX = coreCol1Cx + CIRCLE_RADIUS + effHomeToFloorGap / 2;
    const floorColCx = coreCol1Cx + CIRCLE_RADIUS + effHomeToFloorGap + CIRCLE_RADIUS;
    const floorBusX = floorColCx + CIRCLE_RADIUS + effFloorToDevGap / 2;
    const devGridStartX = floorColCx + CIRCLE_RADIUS + effFloorToDevGap;

    const r0 = PAD_TOP + labelH + CIRCLE_RADIUS;
    const coreRowYs: number[] = [];
    for (let r = 0; r < coreRowCount; r++) {
      coreRowYs.push(r0 + r * rowStepStd);
    }

    const core = buildCorePlacementsForZone({
      col0Cx: coreCol0Cx,
      col1Cx: coreCol1Cx,
      rowYs: coreRowYs,
      r0,
      rowStepStd,
      gridCount,
      hasTopCoreRow,
      input,
    });

    let coreBottom = 0;
    const considerCore = (n?: NodePlacement) => {
      if (!n) return;
      const b = n.cy + CIRCLE_RADIUS + (n.labelPosition === "bottom" ? labelH : 0);
      if (b > coreBottom) coreBottom = b;
    };
    considerCore(core.nonFossil);
    for (const g of core.grids) considerCore(g);
    considerCore(core.home);
    considerCore(core.battery);
    considerCore(core.solar);

    const floors: FloorPlacement[] = [];
    const individuals: IndividualPlacement[] = [];
    let curTop = PAD_TOP;
    let runningDeviceIdx = 0;

    for (let fIdx = 0; fIdx < floorSpecs.length; fIdx++) {
      const spec = floorSpecs[fIdx]!;
      const rows = Math.max(1, Math.ceil(spec.deviceCount / floorDevCols));
      const firstRowCy = curTop + labelH + CIRCLE_RADIUS;
      const bandRowYs: number[] = [];
      for (let r = 0; r < rows; r++) {
        bandRowYs.push(firstRowCy + r * rowStepStd);
      }

      const floorCy =
        rows > 1
          ? Math.round((bandRowYs[0]! + bandRowYs[bandRowYs.length - 1]!) / 2)
          : bandRowYs[0]!;
      const bandStartIdx = runningDeviceIdx;

      for (let i = 0; i < spec.deviceCount; i++) {
        const r = Math.floor(i / floorDevCols);
        const c = i % floorDevCols;
        const cx = devGridStartX + c * (CIRCLE_DIAMETER + devColGap) + CIRCLE_RADIUS;
        const cy = bandRowYs[r]!;
        const channelX = cx - CIRCLE_RADIUS - devColGap / 2;

        let yCorridor = cy;
        if (c >= 1) {
          if (rows === 1) {
            yCorridor = cy + CIRCLE_RADIUS + 8;
          } else if (cy <= floorCy) {
            const nextCy = bandRowYs[r + 1];
            if (nextCy !== undefined) {
              const corridorTop = cy + CIRCLE_RADIUS;
              const corridorBot = nextCy - CIRCLE_RADIUS - labelH;
              yCorridor = corridorTop + Math.max(6, (corridorBot - corridorTop) * 0.35);
            } else {
              yCorridor = cy + CIRCLE_RADIUS + 8;
            }
          } else {
            const prevCy = bandRowYs[r - 1];
            if (prevCy !== undefined) {
              const corridorTop = prevCy + CIRCLE_RADIUS;
              const corridorBot = cy - CIRCLE_RADIUS - labelH;
              yCorridor = corridorTop + Math.max(6, (corridorBot - corridorTop) * 0.65);
            } else {
              yCorridor = cy - CIRCLE_RADIUS - labelH - 8;
            }
          }
        }

        individuals.push({
          index: runningDeviceIdx++,
          floorIndex: fIdx,
          zone: "right",
          row: r,
          col: c,
          cx,
          cy,
          labelPosition: "top",
          channelX,
          yCorridor,
        });
      }

      const lastRowBottom =
        bandRowYs[bandRowYs.length - 1]! +
        CIRCLE_RADIUS +
        (rows === 1 && spec.deviceCount > 1 ? 14 : 0);
      const floorBottom = floorCy + CIRCLE_RADIUS + labelH;
      const bandBottom = Math.max(lastRowBottom, floorBottom);

      floors.push({
        id: spec.id,
        index: fIdx,
        zone: "side",
        cx: floorColCx,
        cy: floorCy,
        labelPosition: "bottom",
        bandTop: curTop,
        bandBottom,
        floorBusX,
        deviceStartIndex: bandStartIdx,
        deviceCount: spec.deviceCount,
        railYs: [],
      });

      curTop = bandBottom + BAND_GAP;
    }

    const lastBandBottom = floors.length > 0 ? floors[floors.length - 1]!.bandBottom : coreBottom;
    const topZoneBottom = Math.max(coreBottom, lastBandBottom);

    return {
      mode: "side-and-bottom",
      width,
      height: Math.max(Math.round(topZoneBottom + PAD_BOTTOM), 120),
      padX,
      coreGap: usedCoreGap,
      rightCols: floorDevCols,
      upperRows: coreRowCount,
      bottomCols,
      busX,
      colGap: devColGap,
      bottomColGap: MIN_BOTTOM_COL_GAP,
      topZoneBottom,
      core,
      floors,
      rooms: [],
      individuals,
      bottomRailYs: [],
      coreRowSingleLine: false,
    };
  }

  // Narrow / mobile stacked floor layout: core on top, then each floor circle above its device grid
  const stackedBase = computeStackedCompactLayout(
    { ...input, floors: undefined, individualCount: 1 },
    width,
    labelH,
    gridCount,
    metrics
  );
  const coreOnly = stackedBase.core;
  const topZoneBottom = stackedBase.topZoneBottom;
  const rightTrunkX =
    stackedBase.rightTrunkX ??
    Math.min(
      width - 8,
      ((coreOnly.home ?? coreOnly.grids[0])?.cx ?? width / 2) + CIRCLE_RADIUS + 14
    );

  const effBottomCols = maxPerRow ? Math.max(1, Math.min(bottomCols, maxPerRow)) : bottomCols;
  const effectiveInnerW =
    scaleToFit && effBottomCols < bottomCols
      ? Math.max(200, effBottomCols * CIRCLE_DIAMETER + Math.max(0, effBottomCols - 1) * 24)
      : innerW;
  const floors: FloorPlacement[] = [];
  const individuals: IndividualPlacement[] = [];
  let curTop = topZoneBottom + BAND_GAP;
  let runningDeviceIdx = 0;
  let lastBottomColGap = MIN_BOTTOM_COL_GAP;

  for (let fIdx = 0; fIdx < floorSpecs.length; fIdx++) {
    const spec = floorSpecs[fIdx]!;
    const floorCx = Math.round(width / 2);
    const floorCy = curTop + CIRCLE_RADIUS;
    const floorLabelBottom = floorCy + CIRCLE_RADIUS + labelH;
    const bandStartIdx = runningDeviceIdx;

    if (spec.deviceCount > 0) {
      const subGrid = layoutBottomGrid({
        startIndex: bandStartIdx,
        bottomCount: spec.deviceCount,
        bottomCols: effBottomCols,
        width,
        padX,
        innerW: effectiveInnerW,
        labelH,
        topZoneBottom: floorLabelBottom,
        trunkX: floorCx,
        rowStartPadX:
          scaleToFit && effBottomCols < bottomCols
            ? padX + (innerW - effectiveInnerW) / 2
            : undefined,
      });
      lastBottomColGap = subGrid.bottomColGap;
      for (const ind of subGrid.individuals) {
        individuals.push({
          ...ind,
          floorIndex: fIdx,
        });
      }
      runningDeviceIdx += spec.deviceCount;
      floors.push({
        id: spec.id,
        index: fIdx,
        zone: "stacked",
        cx: floorCx,
        cy: floorCy,
        labelPosition: "bottom",
        bandTop: curTop,
        bandBottom: subGrid.bottomEndY,
        floorBusX: floorCx,
        deviceStartIndex: bandStartIdx,
        deviceCount: spec.deviceCount,
        railYs: subGrid.railYs,
        dropX: subGrid.dropX,
      });
      curTop = subGrid.bottomEndY + BAND_GAP;
    } else {
      floors.push({
        id: spec.id,
        index: fIdx,
        zone: "stacked",
        cx: floorCx,
        cy: floorCy,
        labelPosition: "bottom",
        bandTop: curTop,
        bandBottom: floorLabelBottom,
        floorBusX: floorCx,
        deviceStartIndex: bandStartIdx,
        deviceCount: 0,
        railYs: [],
      });
      curTop = floorLabelBottom + BAND_GAP;
    }
  }

  const finalBottom = floors.length > 0 ? floors[floors.length - 1]!.bandBottom : topZoneBottom;
  return {
    mode: "stacked-compact",
    width,
    height: Math.max(Math.round(finalBottom + PAD_BOTTOM), 120),
    padX,
    coreGap: stackedBase.coreGap,
    rightCols: 0,
    upperRows: 0,
    bottomCols: effBottomCols,
    busX: rightTrunkX,
    rightTrunkX,
    colGap: 0,
    bottomColGap: lastBottomColGap,
    topZoneBottom,
    core: coreOnly,
    floors,
    rooms: [],
    individuals,
    bottomRailYs: [],
    coreRowSingleLine: stackedBase.coreRowSingleLine,
  };
}

function computeSideAndBottomLayout(
  input: CompactLayoutInput,
  width: number,
  labelH: number,
  gridCount: number,
  metrics: ReturnType<typeof getSideAndBottomMetrics>
): RawCompactLayoutResult {
  const {
    padX,
    innerW,
    coreGap,
    busGap,
    availRightW,
    maxRightCols,
    hasTopCoreRow,
    coreRowCount,
    bottomCols,
  } = metrics;
  const maxPerRow = normalizeMaxDevicesPerRow(input.maxDevicesPerRow);
  const scaleToFit = Boolean(input.scaleToFit) || hasManualCardScale(input);
  const usedCoreGap = scaleToFit ? Math.min(76, Math.max(68, Math.round(innerW * 0.08))) : coreGap;
  const usedCoreW = CIRCLE_DIAMETER * 2 + usedCoreGap;
  const usedBusGapBase = scaleToFit
    ? Math.min(50, Math.max(40, Math.round(innerW * 0.05)))
    : busGap;
  const usedAvailRightW = scaleToFit ? innerW - usedCoreW - usedBusGapBase : availRightW;
  const naturalRightCols = scaleToFit
    ? Math.floor((usedAvailRightW + MIN_RIGHT_COL_GAP) / (CIRCLE_DIAMETER + MIN_RIGHT_COL_GAP))
    : maxRightCols;
  const rightCols = maxPerRow
    ? Math.max(1, Math.min(naturalRightCols, maxPerRow))
    : naturalRightCols;
  const effBottomCols = maxPerRow ? Math.max(1, Math.min(bottomCols, maxPerRow)) : bottomCols;

  const upperRows =
    coreRowCount === 1 && input.individualCount <= rightCols ? 1 : Math.max(coreRowCount, 2);
  const rightCap = rightCols * upperRows;
  const rightCount = Math.min(input.individualCount, rightCap);
  const usedRightCols = rightCount > 0 ? Math.min(rightCols, rightCount) : Math.min(rightCols, 1);

  let colGap: number;
  let extraBus = 0;
  if (scaleToFit) {
    colGap =
      usedRightCols < naturalRightCols
        ? 22
        : Math.min(
            26,
            Math.max(
              MIN_RIGHT_COL_GAP,
              rightCols > 1
                ? (usedAvailRightW - rightCols * CIRCLE_DIAMETER) / (rightCols - 1)
                : MIN_RIGHT_COL_GAP
            )
          );
  } else {
    colGap =
      rightCols > 1
        ? (availRightW - rightCols * CIRCLE_DIAMETER) / (rightCols - 1)
        : MIN_RIGHT_COL_GAP;
    if (colGap > MAX_RIGHT_COL_GAP) {
      extraBus = (colGap - MAX_RIGHT_COL_GAP) * Math.max(0, rightCols - 1);
      if (maxPerRow) extraBus = Math.min(extraBus, 120);
      colGap = MAX_RIGHT_COL_GAP;
    }
    colGap = Math.max(MIN_RIGHT_COL_GAP, colGap);
  }

  const effectiveBusGap = scaleToFit ? usedBusGapBase : busGap + extraBus * 0.35;
  const coreCol0Cx = padX + CIRCLE_RADIUS;
  const coreCol1Cx = coreCol0Cx + CIRCLE_DIAMETER + usedCoreGap;
  const busX = coreCol1Cx + CIRCLE_RADIUS + effectiveBusGap / 2;
  const rightGridStartX = coreCol1Cx + CIRCLE_RADIUS + effectiveBusGap;

  // Build row center-Ys for the upper zone
  const rowStepStd = CIRCLE_DIAMETER + labelH + RIGHT_CORRIDOR_GAP;
  const r0 = PAD_TOP + labelH + CIRCLE_RADIUS;
  const rowYs: number[] = [];
  for (let r = 0; r < upperRows; r++) {
    rowYs.push(r0 + r * rowStepStd);
  }

  const gridStartRow = hasTopCoreRow ? 1 : 0;
  const grids: NodePlacement[] = [];
  for (let g = 0; g < gridCount; g++) {
    const cy = rowYs[gridStartRow + g] ?? r0 + (gridStartRow + g) * rowStepStd;
    grids.push({
      cx: coreCol0Cx,
      cy,
      labelPosition: "bottom",
    });
  }

  const core: CorePlacements = { grids };
  if (grids[0]) {
    core.grid = grids[0];
  }
  if (input.hasNonFossil) {
    core.nonFossil = {
      cx: coreCol0Cx,
      cy: rowYs[0] ?? r0,
      labelPosition: "top",
    };
  }
  if (input.hasSolar) {
    core.solar = {
      cx: coreCol1Cx,
      cy: rowYs[0] ?? r0,
      labelPosition: "top",
    };
  }
  if (input.hasBattery) {
    const batRow = gridStartRow + Math.max(gridCount, 1);
    core.battery = {
      cx: coreCol0Cx,
      cy: rowYs[batRow] ?? r0 + batRow * rowStepStd,
      labelPosition: "bottom",
    };
  }
  if (input.hasHome) {
    const homeCy =
      grids.length >= 2
        ? Math.round((grids[0]!.cy + grids[grids.length - 1]!.cy) / 2)
        : (grids[0]?.cy ?? rowYs[gridStartRow] ?? r0);
    core.home = {
      cx: coreCol1Cx,
      cy: homeCy,
      labelPosition: "bottom",
    };
  }

  const bottomCount = Math.max(0, input.individualCount - rightCap);

  const individuals: IndividualPlacement[] = [];
  const homeCy = core.home?.cy ?? grids[0]?.cy ?? rowYs[gridStartRow] ?? r0;

  for (let i = 0; i < rightCount; i++) {
    const r = Math.floor(i / rightCols);
    const c = i % rightCols;
    const cx = rightGridStartX + c * (CIRCLE_DIAMETER + colGap) + CIRCLE_RADIUS;
    const cy = rowYs[r] ?? rowYs[rowYs.length - 1] ?? homeCy;
    const channelX = cx - CIRCLE_RADIUS - colGap / 2;

    let yCorridor = cy;
    if (c >= 1) {
      if (upperRows === 1) {
        // Single-row upper layout routes c>=1 cleanly under Row 0
        yCorridor = cy + CIRCLE_RADIUS + 10;
      } else if (cy <= homeCy) {
        // Node is above or level with Home -> route in corridor below row r
        const nextCy = rowYs[r + 1];
        if (nextCy !== undefined) {
          const corridorTop = cy + CIRCLE_RADIUS;
          const corridorBot = nextCy - CIRCLE_RADIUS - labelH;
          const corridorH = corridorBot - corridorTop;
          yCorridor = corridorTop + Math.max(6, corridorH * 0.35);
        } else {
          yCorridor = cy + CIRCLE_RADIUS + 10;
        }
      } else {
        // Node is below Home -> route in corridor above row r
        const prevCy = rowYs[r - 1];
        if (prevCy !== undefined) {
          const corridorTop = prevCy + CIRCLE_RADIUS;
          const corridorBot = cy - CIRCLE_RADIUS - labelH;
          const corridorH = corridorBot - corridorTop;
          yCorridor = corridorTop + Math.max(6, corridorH * 0.65);
        } else {
          yCorridor = cy - CIRCLE_RADIUS - labelH - 10;
        }
      }
    }

    individuals.push({
      index: i,
      zone: "right",
      row: r,
      col: c,
      cx,
      cy,
      labelPosition: "top",
      channelX,
      yCorridor,
    });
  }

  let topZoneBottom = 0;
  const considerTopNode = (node?: NodePlacement) => {
    if (!node) return;
    const bottom = node.cy + CIRCLE_RADIUS + (node.labelPosition === "bottom" ? labelH : 0);
    if (bottom > topZoneBottom) topZoneBottom = bottom;
  };
  considerTopNode(core.nonFossil);
  for (const g of core.grids) considerTopNode(g);
  considerTopNode(core.home);
  considerTopNode(core.battery);
  considerTopNode(core.solar);
  for (const ind of individuals) {
    considerTopNode(ind);
  }
  if (upperRows === 1 && rightCount > 1) {
    topZoneBottom = Math.max(topZoneBottom, (rowYs[0] ?? 70) + CIRCLE_RADIUS + 18);
  }

  const bottomSpanCols = bottomCount <= effBottomCols ? bottomCount : effBottomCols;
  const bottomNeededW =
    bottomSpanCols > 0
      ? bottomSpanCols * CIRCLE_DIAMETER + Math.max(0, bottomSpanCols - 1) * 24
      : 0;
  const upperRightEdge =
    rightCount > 0
      ? rightGridStartX + usedRightCols * CIRCLE_DIAMETER + Math.max(0, usedRightCols - 1) * colGap
      : coreCol1Cx + CIRCLE_RADIUS;
  const effectiveBottomInnerW = scaleToFit
    ? Math.min(innerW, Math.max(upperRightEdge - padX, bottomNeededW))
    : innerW;

  const bottomLayout = layoutBottomGrid({
    startIndex: rightCount,
    bottomCount,
    bottomCols: effBottomCols,
    width,
    padX,
    innerW: effectiveBottomInnerW,
    labelH,
    topZoneBottom,
    trunkX: busX,
  });

  individuals.push(...bottomLayout.individuals);

  const height =
    bottomCount > 0
      ? bottomLayout.bottomEndY + PAD_BOTTOM
      : Math.max(topZoneBottom + PAD_BOTTOM, 120);

  return {
    mode: "side-and-bottom",
    width,
    height: Math.round(height),
    padX,
    coreGap: usedCoreGap,
    rightCols,
    upperRows,
    bottomCols: effBottomCols,
    busX,
    colGap,
    bottomColGap: bottomLayout.bottomColGap,
    topZoneBottom,
    core,
    floors: [],
    rooms: [],
    individuals,
    bottomDropX: bottomLayout.dropX,
    bottomRailYs: bottomLayout.railYs,
    coreRowSingleLine: false,
  };
}

function computeStackedCompactLayout(
  input: CompactLayoutInput,
  width: number,
  labelH: number,
  gridCount: number,
  metrics: ReturnType<typeof getSideAndBottomMetrics>
): RawCompactLayoutResult {
  const { padX, innerW, bottomCols } = metrics;
  const maxPerRow = normalizeMaxDevicesPerRow(input.maxDevicesPerRow);
  const scaleToFit = Boolean(input.scaleToFit) || hasManualCardScale(input);
  const effBottomCols = maxPerRow ? Math.max(1, Math.min(bottomCols, maxPerRow)) : bottomCols;
  const hasDevices = input.individualCount > 0;
  const rightTrunkReserve = hasDevices ? 18 : 0;
  const canSingleRowCore =
    gridCount === 1 &&
    !input.hasSolar &&
    !input.hasBattery &&
    input.hasNonFossil &&
    input.hasHome &&
    innerW - rightTrunkReserve >= 280;

  const grids: NodePlacement[] = [];
  const core: CorePlacements = { grids };
  let topZoneBottom = 0;
  let effectiveCoreGap = 52;

  if (canSingleRowCore) {
    const coreInnerW = innerW - rightTrunkReserve;
    const singleGap = Math.max(20, (coreInnerW - CIRCLE_DIAMETER * 3) / 2);
    effectiveCoreGap = singleGap;
    const cy = PAD_TOP + labelH + CIRCLE_RADIUS;
    const c0 = padX + CIRCLE_RADIUS;
    const c1 = c0 + CIRCLE_DIAMETER + singleGap;
    const c2 = c1 + CIRCLE_DIAMETER + singleGap;

    core.nonFossil = { cx: c0, cy, labelPosition: "top" };
    grids.push({ cx: c1, cy, labelPosition: "bottom" });
    core.grid = grids[0];
    core.home = { cx: c2, cy, labelPosition: "bottom" };
    topZoneBottom = cy + CIRCLE_RADIUS + labelH;
  } else {
    const coreGap = Math.min(68, Math.max(52, Math.round(innerW * 0.16)));
    effectiveCoreGap = coreGap;
    const coreW = CIRCLE_DIAMETER * 2 + coreGap;
    const availCoreW = innerW - rightTrunkReserve;
    const startX = padX + Math.max(0, (availCoreW - coreW) / 2);
    const col0Cx = startX + CIRCLE_RADIUS;
    const col1Cx = col0Cx + CIRCLE_DIAMETER + coreGap;

    const rowStepStd = CIRCLE_DIAMETER + labelH + RIGHT_CORRIDOR_GAP;
    const hasTopCoreRow = input.hasNonFossil || input.hasSolar;
    let curY = PAD_TOP + labelH + CIRCLE_RADIUS;

    if (hasTopCoreRow) {
      if (input.hasNonFossil) {
        core.nonFossil = { cx: col0Cx, cy: curY, labelPosition: "top" };
      }
      if (input.hasSolar) {
        core.solar = { cx: col1Cx, cy: curY, labelPosition: "top" };
      }
      curY += rowStepStd;
    }

    const firstGridY = curY;
    for (let g = 0; g < gridCount; g++) {
      grids.push({
        cx: col0Cx,
        cy: curY,
        labelPosition: "bottom",
      });
      curY += rowStepStd;
    }
    if (grids[0]) {
      core.grid = grids[0];
    }

    if (input.hasHome) {
      const homeCy =
        grids.length >= 2
          ? Math.round((grids[0]!.cy + grids[grids.length - 1]!.cy) / 2)
          : (grids[0]?.cy ?? firstGridY);
      core.home = { cx: col1Cx, cy: homeCy, labelPosition: "bottom" };
    }

    if (input.hasBattery) {
      const batY = gridCount > 0 ? curY : firstGridY;
      core.battery = { cx: col0Cx, cy: batY, labelPosition: "bottom" };
    }

    const consider = (n?: NodePlacement) => {
      if (!n) return;
      const b = n.cy + CIRCLE_RADIUS + (n.labelPosition === "bottom" ? labelH : 0);
      if (b > topZoneBottom) topZoneBottom = b;
    };
    consider(core.nonFossil);
    for (const g of core.grids) consider(g);
    consider(core.home);
    consider(core.battery);
    consider(core.solar);
  }

  const origin = core.home ?? core.grids[0];
  const originRight = (origin?.cx ?? width / 2) + CIRCLE_RADIUS;
  const rightTrunkX = Math.min(width - 8, originRight + 14);

  const stackedBottomSpan =
    input.individualCount <= effBottomCols ? input.individualCount : effBottomCols;
  const stackedNeededW =
    stackedBottomSpan * CIRCLE_DIAMETER + Math.max(0, stackedBottomSpan - 1) * 24;
  const effectiveStackedInnerW = scaleToFit
    ? Math.min(innerW, Math.max(originRight + 14 - padX, stackedNeededW))
    : innerW;

  const bottomLayout = layoutBottomGrid({
    startIndex: 0,
    bottomCount: input.individualCount,
    bottomCols: effBottomCols,
    width,
    padX,
    innerW: effectiveStackedInnerW,
    labelH,
    topZoneBottom,
    trunkX: rightTrunkX,
  });

  const height =
    input.individualCount > 0
      ? bottomLayout.bottomEndY + PAD_BOTTOM
      : Math.max(topZoneBottom + PAD_BOTTOM, 120);

  return {
    mode: "stacked-compact",
    width,
    height: Math.round(height),
    padX,
    coreGap: effectiveCoreGap,
    rightCols: 0,
    upperRows: 0,
    bottomCols: effBottomCols,
    busX: rightTrunkX,
    rightTrunkX,
    colGap: 0,
    bottomColGap: bottomLayout.bottomColGap,
    topZoneBottom,
    core,
    floors: [],
    rooms: [],
    individuals: bottomLayout.individuals,
    bottomDropX: bottomLayout.dropX,
    bottomRailYs: bottomLayout.railYs,
    coreRowSingleLine: canSingleRowCore,
  };
}

function computeFloorAndRoomCompactLayout(
  input: CompactLayoutInput,
  width: number,
  labelH: number,
  gridCount: number,
  metrics: ReturnType<typeof getSideAndBottomMetrics>
): RawCompactLayoutResult {
  const { padX, innerW, coreGap, hasTopCoreRow, coreRowCount, bottomCols } = metrics;
  const floorSpecs = input.floors ?? [];
  const maxPerRow = normalizeMaxDevicesPerRow(input.maxDevicesPerRow);
  const scaleToFit = Boolean(input.scaleToFit) || hasManualCardScale(input);
  const usedCoreGap = scaleToFit ? Math.min(74, Math.max(64, Math.round(innerW * 0.07))) : coreGap;
  const usedCoreW = CIRCLE_DIAMETER * 2 + usedCoreGap;
  const homeToFloorGap = scaleToFit
    ? Math.min(44, Math.max(32, Math.round(innerW * 0.04)))
    : Math.min(48, Math.max(34, Math.round(innerW * 0.05)));
  const floorToRoomGap = scaleToFit
    ? Math.min(40, Math.max(30, Math.round(innerW * 0.035)))
    : Math.min(44, Math.max(30, Math.round(innerW * 0.045)));
  const roomToDevGap = scaleToFit
    ? Math.min(36, Math.max(28, Math.round(innerW * 0.035)))
    : Math.min(40, Math.max(28, Math.round(innerW * 0.04)));

  const availRoomDevW =
    innerW -
    usedCoreW -
    homeToFloorGap -
    CIRCLE_DIAMETER -
    floorToRoomGap -
    CIRCLE_DIAMETER -
    roomToDevGap;
  const naturalRoomDevCols = Math.floor(
    (availRoomDevW + MIN_RIGHT_COL_GAP) / (CIRCLE_DIAMETER + MIN_RIGHT_COL_GAP)
  );
  const roomDevCols = maxPerRow
    ? Math.max(1, Math.min(naturalRoomDevCols, maxPerRow))
    : naturalRoomDevCols;
  const rowStepStd = CIRCLE_DIAMETER + labelH + RIGHT_CORRIDOR_GAP;
  const ROOM_BAND_GAP = 14;
  const FLOOR_BAND_GAP = 22;

  if (naturalRoomDevCols >= 1) {
    const allRooms = floorSpecs.flatMap((f) => f.rooms ?? []);
    const maxRoomDevices = Math.max(0, ...allRooms.map((r) => r.deviceCount));
    const usedCols = Math.max(1, Math.min(roomDevCols, maxRoomDevices || 1));

    let devColGap: number;
    let extraGap = 0;
    if (scaleToFit) {
      devColGap =
        usedCols < naturalRoomDevCols
          ? 20
          : Math.min(
              24,
              Math.max(
                MIN_RIGHT_COL_GAP,
                roomDevCols > 1
                  ? (availRoomDevW - roomDevCols * CIRCLE_DIAMETER) / (roomDevCols - 1)
                  : MIN_RIGHT_COL_GAP
              )
            );
    } else {
      devColGap =
        roomDevCols > 1
          ? (availRoomDevW - roomDevCols * CIRCLE_DIAMETER) / (roomDevCols - 1)
          : MIN_RIGHT_COL_GAP;
      if (devColGap > MAX_RIGHT_COL_GAP) {
        extraGap = (devColGap - MAX_RIGHT_COL_GAP) * Math.max(0, roomDevCols - 1);
        if (maxPerRow) extraGap = Math.min(extraGap, 100);
        devColGap = MAX_RIGHT_COL_GAP;
      }
      devColGap = Math.max(MIN_RIGHT_COL_GAP, devColGap);
    }

    const effHomeToFloorGap = scaleToFit ? homeToFloorGap : homeToFloorGap + extraGap * 0.25;
    const effFloorToRoomGap = scaleToFit ? floorToRoomGap : floorToRoomGap + extraGap * 0.25;
    const effRoomToDevGap = scaleToFit ? roomToDevGap : roomToDevGap + extraGap * 0.25;

    const coreCol0Cx = padX + CIRCLE_RADIUS;
    const coreCol1Cx = coreCol0Cx + CIRCLE_DIAMETER + usedCoreGap;
    const busX = coreCol1Cx + CIRCLE_RADIUS + effHomeToFloorGap / 2;
    const floorColCx = coreCol1Cx + CIRCLE_RADIUS + effHomeToFloorGap + CIRCLE_RADIUS;
    const floorBusX = floorColCx + CIRCLE_RADIUS + effFloorToRoomGap / 2;
    const roomColCx = floorColCx + CIRCLE_RADIUS + effFloorToRoomGap + CIRCLE_RADIUS;
    const roomBusX = roomColCx + CIRCLE_RADIUS + effRoomToDevGap / 2;
    const devGridStartX = roomColCx + CIRCLE_RADIUS + effRoomToDevGap;

    const r0 = PAD_TOP + labelH + CIRCLE_RADIUS;
    const coreRowYs: number[] = [];
    for (let r = 0; r < coreRowCount; r++) {
      coreRowYs.push(r0 + r * rowStepStd);
    }

    const core = buildCorePlacementsForZone({
      col0Cx: coreCol0Cx,
      col1Cx: coreCol1Cx,
      rowYs: coreRowYs,
      r0,
      rowStepStd,
      gridCount,
      hasTopCoreRow,
      input,
    });

    let coreBottom = 0;
    const considerCore = (n?: NodePlacement) => {
      if (!n) return;
      const b = n.cy + CIRCLE_RADIUS + (n.labelPosition === "bottom" ? labelH : 0);
      if (b > coreBottom) coreBottom = b;
    };
    considerCore(core.nonFossil);
    for (const g of core.grids) considerCore(g);
    considerCore(core.home);
    considerCore(core.battery);
    considerCore(core.solar);

    const floors: FloorPlacement[] = [];
    const rooms: RoomPlacement[] = [];
    const individuals: IndividualPlacement[] = [];
    let curTop = PAD_TOP;
    let runningDeviceIdx = 0;

    for (let fIdx = 0; fIdx < floorSpecs.length; fIdx++) {
      const fSpec = floorSpecs[fIdx]!;
      const rSpecs = fSpec.rooms ?? [];
      const floorBandTop = curTop;
      const floorDeviceStart = runningDeviceIdx;
      const childRoomsStartIdx = rooms.length;
      let roomCurTop = curTop;

      if (rSpecs.length === 0) {
        const floorCy = roomCurTop + labelH + CIRCLE_RADIUS;
        const floorBottom = floorCy + CIRCLE_RADIUS + labelH;
        floors.push({
          id: fSpec.id,
          index: fIdx,
          zone: "side",
          cx: floorColCx,
          cy: floorCy,
          labelPosition: "bottom",
          bandTop: floorBandTop,
          bandBottom: floorBottom,
          floorBusX,
          deviceStartIndex: floorDeviceStart,
          deviceCount: 0,
          railYs: [],
        });
        curTop = floorBottom + FLOOR_BAND_GAP;
        continue;
      }

      for (let rLocalIdx = 0; rLocalIdx < rSpecs.length; rLocalIdx++) {
        const rSpec = rSpecs[rLocalIdx]!;
        const rIdx = rooms.length;
        const devCount = rSpec.deviceCount;
        const rows = devCount > 0 ? Math.max(1, Math.ceil(devCount / roomDevCols)) : 0;
        const firstRowCy = roomCurTop + labelH + CIRCLE_RADIUS;
        const bandRowYs: number[] = [];
        for (let r = 0; r < Math.max(1, rows); r++) {
          bandRowYs.push(firstRowCy + r * rowStepStd);
        }
        const roomCy =
          rows > 1
            ? Math.round((bandRowYs[0]! + bandRowYs[bandRowYs.length - 1]!) / 2)
            : bandRowYs[0]!;
        const roomStartIdx = runningDeviceIdx;

        for (let i = 0; i < devCount; i++) {
          const r = Math.floor(i / roomDevCols);
          const c = i % roomDevCols;
          const cx = devGridStartX + c * (CIRCLE_DIAMETER + devColGap) + CIRCLE_RADIUS;
          const cy = bandRowYs[r]!;
          const channelX = cx - CIRCLE_RADIUS - devColGap / 2;

          let yCorridor = cy;
          if (c >= 1) {
            if (rows === 1) {
              yCorridor = cy + CIRCLE_RADIUS + 8;
            } else if (cy <= roomCy) {
              const nextCy = bandRowYs[r + 1];
              if (nextCy !== undefined) {
                const corridorTop = cy + CIRCLE_RADIUS;
                const corridorBot = nextCy - CIRCLE_RADIUS - labelH;
                yCorridor = corridorTop + Math.max(6, (corridorBot - corridorTop) * 0.35);
              } else {
                yCorridor = cy + CIRCLE_RADIUS + 8;
              }
            } else {
              const prevCy = bandRowYs[r - 1];
              if (prevCy !== undefined) {
                const corridorTop = prevCy + CIRCLE_RADIUS;
                const corridorBot = cy - CIRCLE_RADIUS - labelH;
                yCorridor = corridorTop + Math.max(6, (corridorBot - corridorTop) * 0.65);
              } else {
                yCorridor = cy - CIRCLE_RADIUS - labelH - 8;
              }
            }
          }

          individuals.push({
            index: runningDeviceIdx++,
            floorIndex: fIdx,
            roomIndex: rIdx,
            zone: "right",
            row: r,
            col: c,
            cx,
            cy,
            labelPosition: "top",
            channelX,
            yCorridor,
          });
        }

        const lastRowBottom =
          devCount > 0
            ? bandRowYs[bandRowYs.length - 1]! +
              CIRCLE_RADIUS +
              (rows === 1 && devCount > 1 ? 14 : 0)
            : firstRowCy + CIRCLE_RADIUS;
        const roomBottom = roomCy + CIRCLE_RADIUS + labelH;
        const roomBandBottom = Math.max(lastRowBottom, roomBottom);

        rooms.push({
          id: rSpec.id,
          index: rIdx,
          floorIndex: fIdx,
          zone: "side",
          cx: roomColCx,
          cy: roomCy,
          labelPosition: "bottom",
          bandTop: roomCurTop,
          bandBottom: roomBandBottom,
          roomBusX,
          deviceStartIndex: roomStartIdx,
          deviceCount: devCount,
          railYs: [],
        });

        roomCurTop = roomBandBottom + ROOM_BAND_GAP;
      }

      const firstChildRoom = rooms[childRoomsStartIdx]!;
      const lastChildRoom = rooms[rooms.length - 1]!;
      const floorCy = Math.round((firstChildRoom.cy + lastChildRoom.cy) / 2);
      const floorBottom = floorCy + CIRCLE_RADIUS + labelH;
      const floorBandBottom = Math.max(lastChildRoom.bandBottom, floorBottom);

      floors.push({
        id: fSpec.id,
        index: fIdx,
        zone: "side",
        cx: floorColCx,
        cy: floorCy,
        labelPosition: "bottom",
        bandTop: floorBandTop,
        bandBottom: floorBandBottom,
        floorBusX,
        deviceStartIndex: floorDeviceStart,
        deviceCount: runningDeviceIdx - floorDeviceStart,
        railYs: [],
      });

      curTop = floorBandBottom + FLOOR_BAND_GAP;
    }

    const lastBandBottom = floors.length > 0 ? floors[floors.length - 1]!.bandBottom : coreBottom;
    const topZoneBottom = Math.max(coreBottom, lastBandBottom);

    return {
      mode: "side-and-bottom",
      width,
      height: Math.max(Math.round(topZoneBottom + PAD_BOTTOM), 120),
      padX,
      coreGap: usedCoreGap,
      rightCols: roomDevCols,
      upperRows: coreRowCount,
      bottomCols,
      busX,
      colGap: devColGap,
      bottomColGap: MIN_BOTTOM_COL_GAP,
      topZoneBottom,
      core,
      floors,
      rooms,
      individuals,
      bottomRailYs: [],
      coreRowSingleLine: false,
    };
  }

  // Narrow / mobile stacked Floor -> Room -> Devices layout
  const stackedBase = computeStackedCompactLayout(
    { ...input, floors: undefined, rooms: undefined, individualCount: 1 },
    width,
    labelH,
    gridCount,
    metrics
  );
  const coreOnly = stackedBase.core;
  const topZoneBottom = stackedBase.topZoneBottom;
  const rightTrunkX = width - 6;
  const subTrunkX = width - 16;

  const effBottomCols = maxPerRow ? Math.max(1, Math.min(bottomCols, maxPerRow)) : bottomCols;
  const stackedAvailW = Math.max(180, innerW - 14);
  const effectiveInnerW =
    scaleToFit && effBottomCols < bottomCols
      ? Math.min(
          stackedAvailW,
          Math.max(180, effBottomCols * CIRCLE_DIAMETER + Math.max(0, effBottomCols - 1) * 24)
        )
      : stackedAvailW;
  const rowStartPadX = padX + (stackedAvailW - effectiveInnerW) / 2;

  const floors: FloorPlacement[] = [];
  const rooms: RoomPlacement[] = [];
  const individuals: IndividualPlacement[] = [];
  let curTop = topZoneBottom + FLOOR_BAND_GAP;
  let runningDeviceIdx = 0;
  let lastBottomColGap = MIN_BOTTOM_COL_GAP;

  for (let fIdx = 0; fIdx < floorSpecs.length; fIdx++) {
    const fSpec = floorSpecs[fIdx]!;
    const rSpecs = fSpec.rooms ?? [];
    const floorCx = Math.round(width / 2);
    const floorCy = curTop + CIRCLE_RADIUS;
    const floorLabelBottom = floorCy + CIRCLE_RADIUS + labelH;
    const floorBandTop = curTop;
    const floorDeviceStart = runningDeviceIdx;

    let roomCurTop = floorLabelBottom + 16;
    if (rSpecs.length === 0) {
      floors.push({
        id: fSpec.id,
        index: fIdx,
        zone: "stacked",
        cx: floorCx,
        cy: floorCy,
        labelPosition: "bottom",
        bandTop: floorBandTop,
        bandBottom: floorLabelBottom,
        floorBusX: floorCx,
        deviceStartIndex: floorDeviceStart,
        deviceCount: 0,
        railYs: [],
      });
      curTop = floorLabelBottom + FLOOR_BAND_GAP;
      continue;
    }

    for (let rLocalIdx = 0; rLocalIdx < rSpecs.length; rLocalIdx++) {
      const rSpec = rSpecs[rLocalIdx]!;
      const rIdx = rooms.length;
      const roomCx = Math.round(width / 2);
      const roomCy = roomCurTop + CIRCLE_RADIUS;
      const roomLabelBottom = roomCy + CIRCLE_RADIUS + labelH;
      const roomStartIdx = runningDeviceIdx;

      if (rSpec.deviceCount > 0) {
        const subGrid = layoutBottomGrid({
          startIndex: roomStartIdx,
          bottomCount: rSpec.deviceCount,
          bottomCols: effBottomCols,
          width,
          padX,
          innerW: effectiveInnerW,
          labelH,
          topZoneBottom: roomLabelBottom,
          trunkX: roomCx,
          rowStartPadX,
        });
        lastBottomColGap = subGrid.bottomColGap;
        for (const ind of subGrid.individuals) {
          individuals.push({
            ...ind,
            floorIndex: fIdx,
            roomIndex: rIdx,
          });
        }
        runningDeviceIdx += rSpec.deviceCount;
        rooms.push({
          id: rSpec.id,
          index: rIdx,
          floorIndex: fIdx,
          zone: "stacked",
          cx: roomCx,
          cy: roomCy,
          labelPosition: "bottom",
          bandTop: roomCurTop,
          bandBottom: subGrid.bottomEndY,
          roomBusX: roomCx,
          deviceStartIndex: roomStartIdx,
          deviceCount: rSpec.deviceCount,
          railYs: subGrid.railYs,
          dropX: subGrid.dropX,
          subTrunkX,
        });
        roomCurTop = subGrid.bottomEndY + ROOM_BAND_GAP;
      } else {
        rooms.push({
          id: rSpec.id,
          index: rIdx,
          floorIndex: fIdx,
          zone: "stacked",
          cx: roomCx,
          cy: roomCy,
          labelPosition: "bottom",
          bandTop: roomCurTop,
          bandBottom: roomLabelBottom,
          roomBusX: roomCx,
          deviceStartIndex: roomStartIdx,
          deviceCount: 0,
          railYs: [],
          subTrunkX,
        });
        roomCurTop = roomLabelBottom + ROOM_BAND_GAP;
      }
    }

    const lastRoom = rooms[rooms.length - 1]!;
    floors.push({
      id: fSpec.id,
      index: fIdx,
      zone: "stacked",
      cx: floorCx,
      cy: floorCy,
      labelPosition: "bottom",
      bandTop: floorBandTop,
      bandBottom: lastRoom.bandBottom,
      floorBusX: floorCx,
      deviceStartIndex: floorDeviceStart,
      deviceCount: runningDeviceIdx - floorDeviceStart,
      railYs: [],
    });
    curTop = lastRoom.bandBottom + FLOOR_BAND_GAP;
  }

  const finalBottom = floors.length > 0 ? floors[floors.length - 1]!.bandBottom : topZoneBottom;
  return {
    mode: "stacked-compact",
    width,
    height: Math.max(Math.round(finalBottom + PAD_BOTTOM), 120),
    padX,
    coreGap: stackedBase.coreGap,
    rightCols: 0,
    upperRows: 0,
    bottomCols: effBottomCols,
    busX: rightTrunkX,
    rightTrunkX,
    colGap: 0,
    bottomColGap: lastBottomColGap,
    topZoneBottom,
    core: coreOnly,
    floors,
    rooms,
    individuals,
    bottomRailYs: [],
    coreRowSingleLine: stackedBase.coreRowSingleLine,
  };
}

function layoutBottomGrid(params: {
  startIndex: number;
  bottomCount: number;
  bottomCols: number;
  width: number;
  padX: number;
  innerW: number;
  labelH: number;
  topZoneBottom: number;
  trunkX: number;
  rowStartPadX?: number;
}): {
  individuals: IndividualPlacement[];
  bottomColGap: number;
  railYs: number[];
  dropX?: number;
  bottomEndY: number;
} {
  const { startIndex, bottomCount, bottomCols, padX, innerW, labelH, topZoneBottom, trunkX } =
    params;
  const basePadX = params.rowStartPadX ?? padX;
  if (bottomCount <= 0) {
    return {
      individuals: [],
      bottomColGap: MIN_BOTTOM_COL_GAP,
      railYs: [],
      bottomEndY: topZoneBottom,
    };
  }

  const bottomRows = Math.ceil(bottomCount / bottomCols);
  const fullRowSpanCount = bottomRows > 1 ? bottomCols : bottomCount;
  const fullColGap =
    fullRowSpanCount > 1
      ? Math.min(
          44,
          Math.max(
            MIN_BOTTOM_COL_GAP,
            (innerW - fullRowSpanCount * CIRCLE_DIAMETER) / (fullRowSpanCount - 1)
          )
        )
      : 0;
  const fullRowW =
    fullRowSpanCount * CIRCLE_DIAMETER + Math.max(0, fullRowSpanCount - 1) * fullColGap;
  const fullRowStartX = basePadX + (innerW - fullRowW) / 2;

  // Compute safe inter-column gap X centers from row 0 for vertical drops to rows >= 1
  let dropX: number | undefined;
  if (bottomRows > 1 && fullRowSpanCount > 1) {
    let bestDist = Infinity;
    for (let g = 0; g < fullRowSpanCount - 1; g++) {
      const gapCenterX =
        fullRowStartX + (g + 1) * CIRCLE_DIAMETER + g * fullColGap + fullColGap / 2;
      const dist = Math.abs(gapCenterX - trunkX);
      if (dist < bestDist) {
        bestDist = dist;
        dropX = gapCenterX;
      }
    }
  }

  const railYs: number[] = [];
  const individuals: IndividualPlacement[] = [];
  const bottomRowStep = CIRCLE_DIAMETER + labelH + BOTTOM_RAIL_GAP;

  for (let b = 0; b < bottomRows; b++) {
    const railY = topZoneBottom + BOTTOM_RAIL_GAP / 2 + b * bottomRowStep;
    const cy = topZoneBottom + BOTTOM_RAIL_GAP + CIRCLE_RADIUS + b * bottomRowStep;
    railYs.push(railY);

    const rowStartIdx = b * bottomCols;
    const rowItems = Math.min(bottomCols, bottomCount - rowStartIdx);

    // Full rows align to fullRowStartX so dropX passes strictly between columns;
    // the final row centers cleanly since nothing drops through it.
    const isFinalPartial = b === bottomRows - 1 && rowItems < bottomCols;
    const rowW = rowItems * CIRCLE_DIAMETER + Math.max(0, rowItems - 1) * fullColGap;
    const rowStartX = isFinalPartial ? basePadX + (innerW - rowW) / 2 : fullRowStartX;

    for (let c = 0; c < rowItems; c++) {
      const idx = startIndex + rowStartIdx + c;
      const cx = rowStartX + c * (CIRCLE_DIAMETER + fullColGap) + CIRCLE_RADIUS;
      individuals.push({
        index: idx,
        zone: "bottom",
        row: b,
        col: c,
        cx,
        cy,
        labelPosition: "bottom",
        channelX: dropX ?? cx,
        yCorridor: railY,
      });
    }
  }

  const lastRowCy =
    topZoneBottom + BOTTOM_RAIL_GAP + CIRCLE_RADIUS + (bottomRows - 1) * bottomRowStep;
  const bottomEndY = lastRowCy + CIRCLE_RADIUS + labelH;

  return {
    individuals,
    bottomColGap: fullColGap,
    railYs,
    dropX,
    bottomEndY,
  };
}

export interface FlowPathGeometry {
  d: string;
  length: number;
}

/**
 * Compute an attachment point on a node's circular perimeter at vertical offset `dy` from center.
 */
function circlePort(node: NodePlacement, side: "left" | "right", dy: number): Point {
  const clampedDy = Math.max(-28, Math.min(28, dy));
  const dx = Math.round(Math.sqrt(CIRCLE_RADIUS * CIRCLE_RADIUS - clampedDy * clampedDy) * 10) / 10;
  return {
    x: node.cx + (side === "right" ? dx : -dx),
    y: node.cy + clampedDy,
  };
}

/**
 * Compute polyline length in pixels after collapsing duplicate/collinear points.
 */
export function computePathLength(points: Point[]): number {
  const pts = cleanPoints(points);
  if (pts.length < 2) return 0;
  let total = 0;
  for (let i = 1; i < pts.length; i++) {
    const prev = pts[i - 1];
    const curr = pts[i];
    if (!prev || !curr) continue;
    total += Math.hypot(curr.x - prev.x, curr.y - prev.y);
  }
  return total;
}

/**
 * Compute SMIL animation duration (seconds) normalized by exact pixel path length
 * so visual dot velocity (px/s) depends on power rather than distance from Home.
 */
export function computeVelocityDuration(params: {
  pathLength: number;
  watts: number;
  referenceTotalWatts: number;
  minFlowRate?: number;
  maxFlowRate?: number;
  fixedDuration?: number | false;
}): number {
  if (typeof params.fixedDuration === "number") {
    return params.fixedDuration;
  }

  let speed: number;
  if (params.fixedDuration === false) {
    speed = 60;
  } else {
    const rawMinRate =
      typeof params.minFlowRate === "number" && params.minFlowRate > 0 ? params.minFlowRate : 0.75;
    const rawMaxRate =
      typeof params.maxFlowRate === "number" && params.maxFlowRate > 0 ? params.maxFlowRate : 6;
    const fastestRate = Math.min(rawMinRate, rawMaxRate);
    const slowestRate = Math.max(rawMinRate, rawMaxRate);
    const minSpeed = Math.max(1, Math.min(1000, REFERENCE_PATH_LENGTH / slowestRate));
    const maxSpeed = Math.max(minSpeed, Math.min(1000, REFERENCE_PATH_LENGTH / fastestRate));
    const ratio =
      params.watts > 0 && params.referenceTotalWatts > 0
        ? Math.min(1, Math.max(0, params.watts / params.referenceTotalWatts))
        : 0;
    speed = minSpeed + Math.sqrt(ratio) * (maxSpeed - minSpeed);
  }

  return Math.max(0.05, Math.round((Math.max(1, params.pathLength) / speed) * 100) / 100);
}

/**
 * Compute orthogonal rounded SVG path geometries (path string + length) for core flows,
 * assigning distinct corridor lanes and perimeter ports so lines never overlap.
 */
export function buildCoreFlowGeometries(layout: CompactLayoutResult): {
  solarToHome?: FlowPathGeometry;
  batteryToHome?: FlowPathGeometry;
  gridToHome?: FlowPathGeometry;
  gridToHomeList: FlowPathGeometry[];
  solarToGrid?: FlowPathGeometry;
  solarToGridList: FlowPathGeometry[];
  batteryToGrid?: FlowPathGeometry;
  batteryToGridList: FlowPathGeometry[];
  solarToBattery?: FlowPathGeometry;
  nonFossilToGrid?: FlowPathGeometry;
  nonFossilToGridList: FlowPathGeometry[];
} {
  const { core, coreRowSingleLine } = layout;
  const grids = core.grids;
  const gridToHomeList: FlowPathGeometry[] = [];
  const nonFossilToGridList: FlowPathGeometry[] = [];
  const solarToGridList: FlowPathGeometry[] = [];
  const batteryToGridList: FlowPathGeometry[] = [];

  const geoms: {
    solarToHome?: FlowPathGeometry;
    batteryToHome?: FlowPathGeometry;
    gridToHome?: FlowPathGeometry;
    gridToHomeList: FlowPathGeometry[];
    solarToGrid?: FlowPathGeometry;
    solarToGridList: FlowPathGeometry[];
    batteryToGrid?: FlowPathGeometry;
    batteryToGridList: FlowPathGeometry[];
    solarToBattery?: FlowPathGeometry;
    nonFossilToGrid?: FlowPathGeometry;
    nonFossilToGridList: FlowPathGeometry[];
  } = {
    gridToHomeList,
    solarToGridList,
    batteryToGridList,
    nonFossilToGridList,
  };

  // Determine the horizontal corridor bounds between Col 0 and Col 1
  const col0Anchor = grids[0] ?? core.battery ?? core.nonFossil;
  const col1Anchor = core.home ?? core.solar;
  const col0Right = (col0Anchor?.cx ?? layout.padX + CIRCLE_RADIUS) + CIRCLE_RADIUS;
  const col1Left = (col1Anchor?.cx ?? col0Right + layout.coreGap) - CIRCLE_RADIUS;
  const corridorW = Math.max(24, col1Left - col0Right);

  // Dedicated non-overlapping vertical lanes inside the supply corridor
  const laneX1 = Math.round(col0Right + corridorW * 0.2); // Upper Solar->Grid & lower Battery<->Grid
  const laneX2 = Math.round(col0Right + corridorW * 0.5); // Center Solar->Battery
  const laneX3 = Math.round(col1Left - corridorW * 0.2); // Lower Battery->Home

  // 1. Solar -> Home: straight vertical drop (Solar label top, Home label bottom => zero label crossings)
  if (core.solar && core.home) {
    const pts: Point[] = [
      { x: core.solar.cx, y: core.solar.cy + CIRCLE_RADIUS },
      { x: core.home.cx, y: core.home.cy - CIRCLE_RADIUS },
    ];
    geoms.solarToHome = {
      d: `M ${pts[0]!.x},${pts[0]!.y} L ${pts[1]!.x},${pts[1]!.y}`,
      length: computePathLength(pts),
    };
  }

  // 2. Non-Fossil -> Grids: straight down to Grid 0, plus clean outer-left rail for extra grids
  if (core.nonFossil && grids.length > 0) {
    const nf = core.nonFossil;
    const leftRailX = Math.max(6, nf.cx - CIRCLE_RADIUS - 12);
    for (let i = 0; i < grids.length; i++) {
      const g = grids[i]!;
      let pts: Point[];
      if (i === 0) {
        pts = coreRowSingleLine
          ? [
              { x: nf.cx + CIRCLE_RADIUS, y: nf.cy },
              { x: g.cx - CIRCLE_RADIUS, y: g.cy },
            ]
          : [
              { x: nf.cx, y: nf.cy + CIRCLE_RADIUS },
              { x: g.cx, y: g.cy - CIRCLE_RADIUS },
            ];
        nonFossilToGridList.push({
          d: `M ${pts[0]!.x},${pts[0]!.y} L ${pts[1]!.x},${pts[1]!.y}`,
          length: computePathLength(pts),
        });
      } else {
        pts = [
          { x: nf.cx - CIRCLE_RADIUS, y: nf.cy },
          { x: leftRailX, y: nf.cy },
          { x: leftRailX, y: g.cy },
          { x: g.cx - CIRCLE_RADIUS, y: g.cy },
        ];
        nonFossilToGridList.push({
          d: drawRoundedSteppedPath(pts, 10),
          length: computePathLength(pts),
        });
      }
    }
    geoms.nonFossilToGrid = nonFossilToGridList[0];
  }

  // 3. Grid_i -> Home: straight horizontal for single grid; staggered ports + distinct lanes for multiple grids
  if (core.home && grids.length > 0) {
    const home = core.home;
    const m = grids.length;
    if (m === 1) {
      const g = grids[0]!;
      const pts: Point[] = [
        { x: g.cx + CIRCLE_RADIUS, y: g.cy },
        { x: home.cx - CIRCLE_RADIUS, y: home.cy },
      ];
      gridToHomeList.push({
        d: `M ${pts[0]!.x},${pts[0]!.y} L ${pts[1]!.x},${pts[1]!.y}`,
        length: computePathLength(pts),
      });
    } else {
      const portSpan = core.battery ? 24 : 32;
      const portTop = core.battery ? -18 : -16;
      // Place multi-grid corridor lanes strictly inside [0.32, 0.70] so they never share X with laneX1 (0.20), laneX2 (0.50), or laneX3 (0.80)
      const candidates =
        m === 2
          ? [0.34, 0.66]
          : Array.from({ length: m }, (_, idx) => {
              const t = 0.28 + (idx / (m - 1)) * 0.44;
              return Math.abs(t - 0.5) < 0.04 ? t + 0.06 : t;
            });
      for (let i = 0; i < m; i++) {
        const g = grids[i]!;
        const dy = m === 1 ? 0 : Math.round(portTop + (i / (m - 1)) * portSpan);
        const homePort = circlePort(home, "left", dy);
        const laneX = Math.round(col0Right + corridorW * (candidates[i] ?? 0.5));
        const pts: Point[] = [
          { x: g.cx + CIRCLE_RADIUS, y: g.cy },
          { x: laneX, y: g.cy },
          { x: laneX, y: homePort.y },
          homePort,
        ];
        gridToHomeList.push({
          d: drawRoundedSteppedPath(pts, 12),
          length: computePathLength(pts),
        });
      }
    }
    geoms.gridToHome = gridToHomeList[0];
  }

  // 4. Solar -> Grids: exits Solar left edge via Lane x1 above grids into Grid upper-right rim
  if (core.solar && grids.length > 0) {
    const solar = core.solar;
    for (let i = 0; i < grids.length; i++) {
      const g = grids[i]!;
      const gridPort = circlePort(g, "right", -14);
      const pts: Point[] = [
        { x: solar.cx - CIRCLE_RADIUS, y: solar.cy },
        { x: laneX1, y: solar.cy },
        { x: laneX1, y: gridPort.y },
        gridPort,
      ];
      solarToGridList.push({
        d: drawRoundedSteppedPath(pts, 14),
        length: computePathLength(pts),
      });
    }
    geoms.solarToGrid = solarToGridList[0];
  }

  // 5. Battery <-> Grids: runs via Lane x1 into Grid lower-right rim (never crosses Grid label)
  if (core.battery && grids.length > 0) {
    const battery = core.battery;
    const batPort = circlePort(battery, "right", -12);
    for (let i = 0; i < grids.length; i++) {
      const g = grids[i]!;
      const gridPort = circlePort(g, "right", 14);
      const pts: Point[] = [
        batPort,
        { x: laneX1, y: batPort.y },
        { x: laneX1, y: gridPort.y },
        gridPort,
      ];
      batteryToGridList.push({
        d: drawRoundedSteppedPath(pts, 14),
        length: computePathLength(pts),
      });
    }
    geoms.batteryToGrid = batteryToGridList[0];
  }

  // 6. Battery -> Home: uses dedicated right-side Lane x3 into Home lower-left rim
  if (core.battery && core.home) {
    const battery = core.battery;
    const home = core.home;
    const homePort = circlePort(home, "left", grids.length >= 2 ? 22 : 14);
    const pts: Point[] = [
      { x: battery.cx + CIRCLE_RADIUS, y: battery.cy },
      { x: laneX3, y: battery.cy },
      { x: laneX3, y: homePort.y },
      homePort,
    ];
    geoms.batteryToHome = {
      d: drawRoundedSteppedPath(pts, 14),
      length: computePathLength(pts),
    };
  }

  // 7. Solar -> Battery: runs vertically down center Lane x2, below Solar's equator so zero parallel overlap with Solar->Grid
  if (core.solar && core.battery) {
    const solar = core.solar;
    const battery = core.battery;
    const solarPort = circlePort(solar, "left", 14);
    const batPort = circlePort(battery, "right", 14);
    const pts: Point[] = [
      solarPort,
      { x: laneX2, y: solarPort.y },
      { x: laneX2, y: batPort.y },
      batPort,
    ];
    geoms.solarToBattery = {
      d: drawRoundedSteppedPath(pts, 14),
      length: computePathLength(pts),
    };
  }

  return geoms;
}

/**
 * Compute orthogonal rounded SVG path strings for core flows.
 */
export function buildCoreFlowPaths(layout: CompactLayoutResult): {
  solarToHome?: string;
  batteryToHome?: string;
  gridToHome?: string;
  gridToHomeList: string[];
  solarToGrid?: string;
  solarToGridList: string[];
  batteryToGrid?: string;
  batteryToGridList: string[];
  solarToBattery?: string;
  nonFossilToGrid?: string;
  nonFossilToGridList: string[];
} {
  const geoms = buildCoreFlowGeometries(layout);
  return {
    solarToHome: geoms.solarToHome?.d,
    batteryToHome: geoms.batteryToHome?.d,
    gridToHome: geoms.gridToHome?.d,
    gridToHomeList: geoms.gridToHomeList.map((g) => g.d),
    solarToGrid: geoms.solarToGrid?.d,
    solarToGridList: geoms.solarToGridList.map((g) => g.d),
    batteryToGrid: geoms.batteryToGrid?.d,
    batteryToGridList: geoms.batteryToGridList.map((g) => g.d),
    solarToBattery: geoms.solarToBattery?.d,
    nonFossilToGrid: geoms.nonFossilToGrid?.d,
    nonFossilToGridList: geoms.nonFossilToGridList.map((g) => g.d),
  };
}

export function buildFloorFlowGeometry(
  floor: FloorPlacement,
  layout: CompactLayoutResult
): FlowPathGeometry {
  const origin = layout.core.home ?? layout.core.grids[0];
  if (!origin) return { d: "", length: 0 };

  if (floor.zone === "side") {
    const startX = origin.cx + CIRCLE_RADIUS;
    const startY = origin.cy;
    const endX = floor.cx - CIRCLE_RADIUS;
    const endY = floor.cy;
    if (Math.abs(endY - startY) < 1) {
      const pts: Point[] = [
        { x: startX, y: startY },
        { x: endX, y: endY },
      ];
      return {
        d: `M ${startX},${startY} L ${endX},${endY}`,
        length: computePathLength(pts),
      };
    }
    const pts: Point[] = [
      { x: startX, y: startY },
      { x: layout.busX, y: startY },
      { x: layout.busX, y: endY },
      { x: endX, y: endY },
    ];
    return {
      d: drawRoundedSteppedPath(pts, 14),
      length: computePathLength(pts),
    };
  }

  // Stacked mobile floor routing: exit Home right edge down rightTrunkX into Floor right edge
  const exitX = origin.cx + CIRCLE_RADIUS;
  const exitY = origin.cy;
  const trunkX = layout.rightTrunkX ?? Math.min(layout.width - 8, exitX + 14);
  const pts: Point[] = [
    { x: exitX, y: exitY },
    { x: trunkX, y: exitY },
    { x: trunkX, y: floor.cy },
    { x: floor.cx + CIRCLE_RADIUS, y: floor.cy },
  ];
  return {
    d: drawRoundedSteppedPath(pts, 12),
    length: computePathLength(pts),
  };
}

export function buildRoomFlowGeometry(
  room: RoomPlacement,
  layout: CompactLayoutResult
): FlowPathGeometry {
  if (room.floorIndex !== undefined && layout.floors[room.floorIndex]) {
    const floor = layout.floors[room.floorIndex]!;
    if (room.zone === "side") {
      const startX = floor.cx + CIRCLE_RADIUS;
      const startY = floor.cy;
      const endX = room.cx - CIRCLE_RADIUS;
      const endY = room.cy;
      if (Math.abs(endY - startY) < 1) {
        const pts: Point[] = [
          { x: startX, y: startY },
          { x: endX, y: endY },
        ];
        return {
          d: `M ${startX},${startY} L ${endX},${endY}`,
          length: computePathLength(pts),
        };
      }
      const pts: Point[] = [
        { x: startX, y: startY },
        { x: floor.floorBusX, y: startY },
        { x: floor.floorBusX, y: endY },
        { x: endX, y: endY },
      ];
      return {
        d: drawRoundedSteppedPath(pts, 12),
        length: computePathLength(pts),
      };
    }

    // Stacked Floor -> Room
    const isFirstRoomInFloor =
      layout.rooms.findIndex((r) => r.floorIndex === room.floorIndex) === room.index;
    if (isFirstRoomInFloor) {
      const pts: Point[] = [
        { x: floor.cx, y: room.bandTop - 16 },
        { x: room.cx, y: room.cy - CIRCLE_RADIUS },
      ];
      return {
        d: `M ${pts[0]!.x},${pts[0]!.y} L ${pts[1]!.x},${pts[1]!.y}`,
        length: computePathLength(pts),
      };
    }
    const trunkX = room.subTrunkX ?? Math.max(room.cx + CIRCLE_RADIUS + 10, layout.width - 16);
    const pts: Point[] = [
      { x: floor.cx + CIRCLE_RADIUS, y: floor.cy },
      { x: trunkX, y: floor.cy },
      { x: trunkX, y: room.cy },
      { x: room.cx + CIRCLE_RADIUS, y: room.cy },
    ];
    return {
      d: drawRoundedSteppedPath(pts, 10),
      length: computePathLength(pts),
    };
  }

  // Rooms-only: Home -> Room (identical to buildFloorFlowGeometry)
  return buildFloorFlowGeometry(
    {
      id: room.id,
      index: room.index,
      zone: room.zone,
      cx: room.cx,
      cy: room.cy,
      labelPosition: room.labelPosition,
      bandTop: room.bandTop,
      bandBottom: room.bandBottom,
      floorBusX: room.roomBusX,
      deviceStartIndex: room.deviceStartIndex,
      deviceCount: room.deviceCount,
      railYs: room.railYs,
      dropX: room.dropX,
    },
    layout
  );
}

/**
 * Build collision-free orthogonal rounded SVG geometry (path string + length) to an individual device.
 * Bottom overflow devices ALWAYS exit Home from its right edge down the external bus/trunk,
 * never re-entering the power-supply corridor on the left.
 */
export function buildIndividualSplineGeometry(
  ind: IndividualPlacement,
  layout: CompactLayoutResult,
  _hasSolar = false
): FlowPathGeometry {
  if (ind.roomIndex !== undefined && layout.rooms[ind.roomIndex]) {
    const room = layout.rooms[ind.roomIndex]!;
    if (room.zone === "side") {
      const startX = room.cx + CIRCLE_RADIUS;
      const startY = room.cy;
      const endX = ind.cx - CIRCLE_RADIUS;
      const endY = ind.cy;
      if (ind.col === 0) {
        if (Math.abs(endY - startY) < 1) {
          const pts: Point[] = [
            { x: startX, y: startY },
            { x: endX, y: endY },
          ];
          return {
            d: `M ${startX},${startY} L ${endX},${endY}`,
            length: computePathLength(pts),
          };
        }
        const pts: Point[] = [
          { x: startX, y: startY },
          { x: room.roomBusX, y: startY },
          { x: room.roomBusX, y: endY },
          { x: endX, y: endY },
        ];
        return {
          d: drawRoundedSteppedPath(pts, 14),
          length: computePathLength(pts),
        };
      }
      const pts: Point[] = [
        { x: startX, y: startY },
        { x: room.roomBusX, y: startY },
        { x: room.roomBusX, y: ind.yCorridor },
        { x: ind.channelX, y: ind.yCorridor },
        { x: ind.channelX, y: endY },
        { x: endX, y: endY },
      ];
      return {
        d: drawRoundedSteppedPath(pts, 12),
        length: computePathLength(pts),
      };
    }

    // Stacked mobile Room -> Child device
    const exitX = room.cx;
    const exitY =
      room.cy +
      CIRCLE_RADIUS +
      (room.railYs[0] ? Math.max(0, room.railYs[0] - room.cy - CIRCLE_RADIUS - 12) : 0);
    const targetX = ind.cx;
    const targetY = ind.cy - CIRCLE_RADIUS;
    const rail0Y = room.railYs[0] ?? ind.yCorridor;
    const pts: Point[] = [
      { x: exitX, y: exitY },
      { x: exitX, y: rail0Y },
    ];
    if (ind.row === 0) {
      pts.push({ x: targetX, y: rail0Y });
      pts.push({ x: targetX, y: targetY });
    } else {
      const dropX = room.dropX ?? exitX;
      pts.push({ x: dropX, y: rail0Y });
      pts.push({ x: dropX, y: ind.yCorridor });
      pts.push({ x: targetX, y: ind.yCorridor });
      pts.push({ x: targetX, y: targetY });
    }
    return {
      d: drawRoundedSteppedPath(pts, 12),
      length: computePathLength(pts),
    };
  }

  if (ind.floorIndex !== undefined && layout.floors[ind.floorIndex]) {
    const floor = layout.floors[ind.floorIndex]!;
    if (floor.zone === "side") {
      const startX = floor.cx + CIRCLE_RADIUS;
      const startY = floor.cy;
      const endX = ind.cx - CIRCLE_RADIUS;
      const endY = ind.cy;
      if (ind.col === 0) {
        if (Math.abs(endY - startY) < 1) {
          const pts: Point[] = [
            { x: startX, y: startY },
            { x: endX, y: endY },
          ];
          return {
            d: `M ${startX},${startY} L ${endX},${endY}`,
            length: computePathLength(pts),
          };
        }
        const pts: Point[] = [
          { x: startX, y: startY },
          { x: floor.floorBusX, y: startY },
          { x: floor.floorBusX, y: endY },
          { x: endX, y: endY },
        ];
        return {
          d: drawRoundedSteppedPath(pts, 14),
          length: computePathLength(pts),
        };
      }
      const pts: Point[] = [
        { x: startX, y: startY },
        { x: floor.floorBusX, y: startY },
        { x: floor.floorBusX, y: ind.yCorridor },
        { x: ind.channelX, y: ind.yCorridor },
        { x: ind.channelX, y: endY },
        { x: endX, y: endY },
      ];
      return {
        d: drawRoundedSteppedPath(pts, 12),
        length: computePathLength(pts),
      };
    }

    // Stacked mobile Floor -> Child device
    const exitX = floor.cx;
    const exitY =
      floor.cy +
      CIRCLE_RADIUS +
      (floor.railYs[0] ? Math.max(0, floor.railYs[0] - floor.cy - CIRCLE_RADIUS - 12) : 0);
    const targetX = ind.cx;
    const targetY = ind.cy - CIRCLE_RADIUS;
    const rail0Y = floor.railYs[0] ?? ind.yCorridor;
    const pts: Point[] = [
      { x: exitX, y: exitY },
      { x: exitX, y: rail0Y },
    ];
    if (ind.row === 0) {
      pts.push({ x: targetX, y: rail0Y });
      pts.push({ x: targetX, y: targetY });
    } else {
      const dropX = floor.dropX ?? exitX;
      pts.push({ x: dropX, y: rail0Y });
      pts.push({ x: dropX, y: ind.yCorridor });
      pts.push({ x: targetX, y: ind.yCorridor });
      pts.push({ x: targetX, y: targetY });
    }
    return {
      d: drawRoundedSteppedPath(pts, 12),
      length: computePathLength(pts),
    };
  }

  const origin = layout.core.home ?? layout.core.grids[0];
  if (!origin) return { d: "", length: 0 };

  if (ind.zone === "right") {
    const startX = origin.cx + CIRCLE_RADIUS;
    const startY = origin.cy;
    const endX = ind.cx - CIRCLE_RADIUS;
    const endY = ind.cy;

    if (ind.col === 0) {
      if (Math.abs(endY - startY) < 1) {
        const pts: Point[] = [
          { x: startX, y: startY },
          { x: endX, y: endY },
        ];
        return {
          d: `M ${startX},${startY} L ${endX},${endY}`,
          length: computePathLength(pts),
        };
      }
      const pts: Point[] = [
        { x: startX, y: startY },
        { x: layout.busX, y: startY },
        { x: layout.busX, y: endY },
        { x: endX, y: endY },
      ];
      return {
        d: drawRoundedSteppedPath(pts, 16),
        length: computePathLength(pts),
      };
    }

    const pts: Point[] = [
      { x: startX, y: startY },
      { x: layout.busX, y: startY },
      { x: layout.busX, y: ind.yCorridor },
      { x: ind.channelX, y: ind.yCorridor },
      { x: ind.channelX, y: endY },
      { x: endX, y: endY },
    ];
    return {
      d: drawRoundedSteppedPath(pts, 14),
      length: computePathLength(pts),
    };
  }

  // Bottom grid routing: exit Home's right edge and drop straight down the external right bus/trunk
  const exitX = origin.cx + CIRCLE_RADIUS;
  const exitY = origin.cy;
  const trunkX =
    layout.mode === "side-and-bottom"
      ? layout.busX
      : (layout.rightTrunkX ?? Math.min(layout.width - 8, exitX + 14));
  const targetX = ind.cx;
  const targetY = ind.cy - CIRCLE_RADIUS;
  const rail0Y = layout.bottomRailYs[0] ?? ind.yCorridor;

  const pts: Point[] = [
    { x: exitX, y: exitY },
    { x: trunkX, y: exitY },
    { x: trunkX, y: rail0Y },
  ];

  if (ind.row === 0) {
    pts.push({ x: targetX, y: rail0Y });
    pts.push({ x: targetX, y: targetY });
  } else {
    const dropX = layout.bottomDropX ?? trunkX;
    pts.push({ x: dropX, y: rail0Y });
    pts.push({ x: dropX, y: ind.yCorridor });
    pts.push({ x: targetX, y: ind.yCorridor });
    pts.push({ x: targetX, y: targetY });
  }

  return {
    d: drawRoundedSteppedPath(pts, 14),
    length: computePathLength(pts),
  };
}

/**
 * Build collision-free orthogonal rounded SVG path string from Home (or Grid fallback) to an individual device.
 */
export function buildIndividualSplinePath(
  ind: IndividualPlacement,
  layout: CompactLayoutResult,
  hasSolar = false
): string {
  return buildIndividualSplineGeometry(ind, layout, hasSolar).d;
}
