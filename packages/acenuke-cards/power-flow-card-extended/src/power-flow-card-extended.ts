import { batteryElement } from "@acenuke-cards/shared/components/battery";
import { gridElement } from "@acenuke-cards/shared/components/grid";
import { homeElement } from "@acenuke-cards/shared/components/home";
import { dashboardLinkElement } from "@acenuke-cards/shared/components/misc/dashboard-link";
import { nonFossilElement } from "@acenuke-cards/shared/components/non-fossil";
import { solarElement } from "@acenuke-cards/shared/components/solar";
import { individualSecondarySpan } from "@acenuke-cards/shared/components/spans/individual-secondary-span";
import { CIRCLE_CIRCUMFERENCE } from "@acenuke-cards/shared/const/circle";
import { handleAction } from "@acenuke-cards/shared/ha/panels/lovelace/common/handle-action";
import {
  subscribeRenderTemplate,
  type RenderTemplateResult,
} from "@acenuke-cards/shared/ha/template/ha-websocket";
import localize from "@acenuke-cards/shared/i18n";
import {
  getBatteryInState,
  getBatteryOutState,
  getBatteryStateOfCharge,
} from "@acenuke-cards/shared/states/raw/battery";
import {
  getGridConsumptionState,
  getGridProductionState,
  getGridSecondaryState,
  getSingleGridConsumptionState,
  getSingleGridProductionState,
  getSingleGridSecondaryState,
  normalizeGridConfigs,
} from "@acenuke-cards/shared/states/raw/grid";
import { getHomeSecondaryState } from "@acenuke-cards/shared/states/raw/home";
import {
  getIndividualObject,
  type IndividualObject,
} from "@acenuke-cards/shared/states/raw/individual/get-individual-object";
import {
  getNonFossilHas,
  getNonFossilHasPercentage,
  getNonFossilSecondaryState,
} from "@acenuke-cards/shared/states/raw/non-fossil";
import { getSolarSecondaryState, getSolarState } from "@acenuke-cards/shared/states/raw/solar";
import { adjustZeroTolerance } from "@acenuke-cards/shared/states/tolerance/base";
import { doesEntityExist } from "@acenuke-cards/shared/states/utils/existence-entity";
import { getEntityState } from "@acenuke-cards/shared/states/utils/get-entity-state";
import { getEntityStateWatts } from "@acenuke-cards/shared/states/utils/get-entity-state-watts";
import { allDynamicStyles, convertColorListToHex, styles } from "@acenuke-cards/shared/style";
import {
  type ActionConfigSet,
  type Grid,
  type GridObject,
  type HomeSources,
  type NewDur,
  type PowerFlowCardPlusConfig,
  type TemplatesObj,
} from "@acenuke-cards/shared/types";
import { checkShouldShowDots } from "@acenuke-cards/shared/utils/check-should-show-dots";
import {
  computeFieldIcon,
  computeFieldName,
} from "@acenuke-cards/shared/utils/compute-field-attributes";
import { computePowerDistributionAfterSolarAndBattery } from "@acenuke-cards/shared/utils/compute-power-distribution";
import { displayValue } from "@acenuke-cards/shared/utils/display-value";
import { flattenLegacyEditorGroups } from "@acenuke-cards/shared/utils/flatten-legacy-groups";
import { defaultValues, getDefaultConfig } from "@acenuke-cards/shared/utils/get-default-config";
import { registerCustomCard } from "@acenuke-cards/shared/utils/register-custom-card";
import { showLine } from "@acenuke-cards/shared/utils/show-line";
import { sortIndividualObjects } from "@acenuke-cards/shared/utils/sort-individual-objects";
import { styleLine } from "@acenuke-cards/shared/utils/style-line";
import { coerceNumber } from "@acenuke-cards/shared/utils/utils";
import {
  type ActionConfig,
  type HomeAssistant,
  type LovelaceCardEditor,
} from "custom-card-helpers";
import { type UnsubscribeFunc } from "home-assistant-js-websocket";
import { css, html, LitElement, nothing, svg, type PropertyValues, type TemplateResult } from "lit";
import { customElement, property, query, state } from "lit/decorators.js";
import { keyed } from "lit/directives/keyed.js";
import packageJson from "../package.json" with { type: "json" };
import {
  DOT_SPACING,
  drawRoundedSteppedPath as drawVerticalSteppedPath,
  polylineLength,
  REFERENCE_PATH_LENGTH,
  type Point,
} from "./flow-paths";
import {
  buildCoreFlowGeometries,
  buildFloorFlowGeometry,
  buildIndividualSplineGeometry,
  buildRoomFlowGeometry,
  CIRCLE_RADIUS,
  computeAutoFitDeviceCount,
  computeCompactLayout,
  computeVelocityDuration,
  getDefaultFloorIcon,
  LABEL_HEIGHT,
  MAX_LAYOUT_SCALE,
  type CompactLayoutResult,
  type IndividualPlacement,
  type NodePlacement,
} from "./layout/compact-layout";
import {
  buildTreeCoreFlows,
  buildTreeDeviceFlow,
  buildTreeFloorFlow,
  buildTreeRoomFlow,
  computeTreeLayout,
  type TreeLayoutResult,
} from "./layout/tree-layout";

export interface RoomRenderGroup {
  id: string;
  areaId: string;
  floorIndex?: number;
  name: string;
  icon: string;
  color: string;
  entity?: string;
  watts: number;
  isOther: boolean;
  children: IndividualObject[];
}

export interface FloorRenderGroup {
  id: string;
  name: string;
  icon: string;
  color: string;
  entity?: string;
  watts: number;
  isOther: boolean;
  children: IndividualObject[];
  rooms?: RoomRenderGroup[];
}

export function resolveEntityAreaId(hass: HomeAssistant, entityId: string): string | undefined {
  const entitiesMap = (hass as any)?.entities;
  const devicesMap = (hass as any)?.devices;
  const entityEntry = entitiesMap?.[entityId];
  const deviceEntry = entityEntry?.device_id ? devicesMap?.[entityEntry.device_id] : undefined;
  return entityEntry?.area_id ?? deviceEntry?.area_id ?? undefined;
}

export function resolveEntityFloorId(hass: HomeAssistant, entityId: string): string | undefined {
  const areaId = resolveEntityAreaId(hass, entityId);
  if (!areaId) return undefined;
  const areasMap = (hass as any)?.areas;
  return areasMap?.[areaId]?.floor_id ?? undefined;
}

const FLOOR_COLORS = ["#42a5f5", "#ab47bc", "#26a69a", "#ffa726", "#ec407a", "#66bb6a"];
const ROOM_COLORS = ["#26c6da", "#7e57c2", "#66bb6a", "#ffca28", "#ec407a", "#29b6f6"];

/** `layout: top-to-bottom` (or `vertical`) stacks sources, home and devices vertically. */
const isVerticalLayout = (layout?: string) => layout === "top-to-bottom" || layout === "vertical";

/** `layout: tree` stacks power inputs top-to-bottom, spreads floors/rooms across, and stacks devices vertically. */
const isTreeLayout = (layout?: string) => layout === "tree";

const compactFlowStyles = css`
  #power-flow-card-extended {
    padding: 14px 14px;
  }

  .compact-flow-canvas {
    position: relative;
    width: 100%;
    overflow: visible;
  }

  .compact-flow-stage {
    position: relative;
    overflow: visible;
  }

  .compact-flow-canvas .flow-node {
    position: absolute;
    width: 80px;
    z-index: 2;
  }

  .compact-flow-canvas .circle-container {
    height: auto !important;
    justify-content: flex-start !important;
    margin: 0 !important;
    position: static !important;
    top: auto !important;
  }

  .compact-flow-canvas .circle-container.low-carbon > svg {
    display: none !important;
  }

  .compact-flow-canvas .label {
    height: 20px;
    line-height: 20px;
    min-height: 20px;
    max-width: 102px;
    text-align: center;
    flex-shrink: 0;
  }

  .compact-flow-canvas .core-node .label {
    max-width: 112px;
  }

  .compact-flow-canvas.no-labels .label {
    display: none;
    height: 0;
    min-height: 0;
  }

  .vertical-wrapper {
    position: relative;
    width: 100%;
    overflow: visible;
  }

  .vertical-stage {
    position: relative;
    overflow: visible;
  }

  .vertical-node {
    position: absolute;
    width: 80px;
    display: flex;
    justify-content: center;
    z-index: 2;
  }

  .vertical-node > .circle-container {
    height: auto !important;
    justify-content: flex-start !important;
    position: static !important;
    margin: 0 !important;
  }

  .vertical-wrapper .circle-container.low-carbon > svg {
    display: none !important;
  }

  .vertical-wrapper .label {
    height: 20px;
    line-height: 20px;
    min-height: 20px;
    max-width: 102px;
    text-align: center;
    flex-shrink: 0;
  }

  .vertical-wrapper.no-labels .label {
    display: none;
    height: 0;
    min-height: 0;
  }

  .pfc-controls-bar {
    display: flex;
    flex-wrap: wrap;
    justify-content: flex-end;
    align-items: center;
    gap: 6px;
    margin-bottom: 10px;
  }

  .pfc-segmented {
    display: inline-flex;
    align-items: center;
    gap: 2px;
    padding: 2px;
    border-radius: 14px;
    background: rgba(128, 128, 128, 0.12);
    border: 1px solid var(--divider-color, rgba(255, 255, 255, 0.12));
  }

  .pfc-seg-btn,
  .pfc-toggle-btn {
    appearance: none;
    font: inherit;
    display: inline-flex;
    align-items: center;
    gap: 4px;
    height: 26px;
    padding: 0 9px;
    border-radius: 12px;
    font-size: 12px;
    font-weight: 500;
    line-height: 1;
    cursor: pointer;
    color: var(--secondary-text-color);
    background: transparent;
    border: 1px solid transparent;
    transition:
      background 0.15s ease,
      border-color 0.15s ease,
      color 0.15s ease;
  }

  .pfc-toggle-btn {
    height: 30px;
    border-radius: 14px;
    background: rgba(128, 128, 128, 0.12);
    border-color: var(--divider-color, rgba(255, 255, 255, 0.12));
  }

  .pfc-seg-btn:hover:not(:disabled),
  .pfc-toggle-btn:hover:not(:disabled) {
    background: rgba(128, 128, 128, 0.2);
    color: var(--primary-text-color);
  }

  .pfc-seg-btn.active,
  .pfc-toggle-btn.active {
    background: color-mix(in srgb, var(--primary-color) 20%, transparent);
    border-color: var(--primary-color);
    color: var(--primary-text-color);
  }

  .pfc-seg-btn:disabled,
  .pfc-toggle-btn:disabled {
    opacity: 0.45;
    cursor: not-allowed;
  }

  .pfc-seg-btn ha-icon,
  .pfc-toggle-btn ha-icon {
    --mdc-icon-size: 15px;
    display: inline-flex;
  }

  .pfc-zoom-group {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    height: 30px;
    padding: 0 9px 0 2px;
    border-radius: 14px;
    background: rgba(128, 128, 128, 0.12);
    border: 1px solid var(--divider-color, rgba(255, 255, 255, 0.12));
  }

  .pfc-zoom-group.active {
    border-color: color-mix(in srgb, var(--primary-color) 55%, transparent);
  }

  .pfc-zoom-btn {
    appearance: none;
    font: inherit;
    display: inline-flex;
    align-items: center;
    gap: 4px;
    height: 26px;
    padding: 0 8px;
    border-radius: 12px;
    font-size: 12px;
    font-weight: 500;
    line-height: 1;
    cursor: pointer;
    color: var(--secondary-text-color);
    background: transparent;
    border: 1px solid transparent;
    transition:
      background 0.15s ease,
      border-color 0.15s ease,
      color 0.15s ease;
  }

  .pfc-zoom-btn:hover {
    background: rgba(128, 128, 128, 0.2);
    color: var(--primary-text-color);
  }

  .pfc-zoom-btn.active {
    background: color-mix(in srgb, var(--primary-color) 20%, transparent);
    border-color: var(--primary-color);
    color: var(--primary-text-color);
  }

  .pfc-zoom-btn ha-icon {
    --mdc-icon-size: 15px;
    display: inline-flex;
  }

  .pfc-zoom-slider {
    width: 76px;
    height: 4px;
    margin: 0;
    accent-color: var(--primary-color);
    cursor: pointer;
  }

  .pfc-zoom-group:not(.active) .pfc-zoom-slider {
    opacity: 0.45;
  }

  .pfc-zoom-value {
    min-width: 34px;
    text-align: right;
    font-size: 11px;
    font-weight: 600;
    font-variant-numeric: tabular-nums;
    color: var(--secondary-text-color);
  }
`;

const wildcardMatch = (str: string, pattern: string): boolean => {
  const escapeRegex = (s: string) => s.replace(/([.*+?^=!:${}()|\[\]\/\\])/g, "\\$1");
  const regexStr = "^" + pattern.split("*").map(escapeRegex).join(".*") + "$";
  return new RegExp(regexStr, "i").test(str);
};

registerCustomCard({
  type: "power-flow-card-extended",
  name: "Power Flow Card Extended",
  description:
    "An extended version of the power flow card with richer options, advanced features and a few small UI enhancements. Inspired by the Energy Dashboard.",
  version: packageJson.version,
});

@customElement("power-flow-card-extended")
export class PowerFlowCardPlus extends LitElement {
  @property({ attribute: false }) public hass!: HomeAssistant;
  @state() private _config = {} as PowerFlowCardPlusConfig;

  @state() private _templateResults: Partial<Record<string, RenderTemplateResult>> = {};
  @state() private _unsubRenderTemplates?: Map<string, Promise<UnsubscribeFunc>> = new Map();
  @state() private _width = 0;
  @state() private _autoDiscoveredEntityIds: string[] = [];
  @state() private _wsFloors: Record<string, any> = {};
  @state() private _wsAreas: Record<string, any> = {};
  @state() private _layoutOverride?: "left-to-right" | "top-to-bottom" | "tree";
  @state() private _floorsEnabledOverride?: boolean;
  @state() private _roomsEnabledOverride?: boolean;
  @state() private _scaleToFitOverride?: boolean;
  @state() private _cardScaleOverride?: number | null;
  private _lastRenderedScale = 1;
  private _registriesLoaded = false;
  private _autoDiscoveryInterval?: ReturnType<typeof setInterval>;
  private _resizeObserver?: ResizeObserver;
  private _observedWrapper?: HTMLElement;
  private _dotDurations = new WeakMap<Element, number>();
  private _handleVisibilityChange = () => {
    if (typeof document !== "undefined" && document.visibilityState === "visible") {
      this.requestUpdate();
    }
  };

  @query("#battery-grid-flow") batteryGridFlow?: SVGSVGElement;
  @query("#battery-home-flow") batteryToHomeFlow?: SVGSVGElement;
  @query("#grid-home-flow") gridToHomeFlow?: SVGSVGElement;
  @query("#solar-battery-flow") solarToBatteryFlow?: SVGSVGElement;
  @query("#solar-grid-flow") solarToGridFlow?: SVGSVGElement;
  @query("#solar-home-flow") solarToHomeFlow?: SVGSVGElement;
  private _renderData?:
    | {
        entities: PowerFlowCardPlusConfig["entities"];
        grid: GridObject;
        grids: Array<{
          config: Grid;
          index: number;
          obj: GridObject;
          consumptionColor: string;
          returnColor: string;
        }>;
        gridSegments?: Array<{ circumference: number; color: string }>;
        solar: any;
        battery: any;
        home: any;
        nonFossil: any;
        individualObjs: IndividualObject[];
        floorGroups: FloorRenderGroup[];
        roomGroups: RoomRenderGroup[];
        newDur: NewDur;
        templatesObj: TemplatesObj;
        homeBatteryCircumference: number;
        homeSolarCircumference: number;
        homeNonFossilCircumference: number;
        homeGridCircumference: number;
        homeGlowColor?: string;
        homeUsageToDisplay: string;
        sortedIndividualObjects: IndividualObject[];
        leftColumnIndividuals?: IndividualObject[];
        rightColumnIndividuals?: IndividualObject[];
        overflowColumnIndividuals?: IndividualObject[];
        individualFieldLeftTop?: IndividualObject;
        individualFieldLeftBottom?: IndividualObject;
        individualFieldRightTop?: IndividualObject;
        individualFieldRightBottom?: IndividualObject;
      }
    | undefined;

  setConfig(config: PowerFlowCardPlusConfig): void {
    if ((config.entities as any).individual1 || (config.entities as any).individual2) {
      throw new Error(
        "You are using an outdated configuration. Please update your configuration to the latest version. The individual1 and individual2 properties are now just a single individual array property. The easiest way to do this is to remove the individual1 and individual2 properties and replace them in the UI Editor."
      );
    }
    const rawEntities = config.entities ?? {};
    const normalizedGrid = Array.isArray(rawEntities.grid)
      ? rawEntities.grid.map((g) => flattenLegacyEditorGroups(g) ?? g)
      : flattenLegacyEditorGroups(rawEntities.grid);
    const normalizedEntities = {
      ...rawEntities,
      ...(rawEntities.grid !== undefined ? { grid: normalizedGrid } : {}),
      ...(rawEntities.solar !== undefined
        ? { solar: flattenLegacyEditorGroups(rawEntities.solar) }
        : {}),
      ...(rawEntities.battery !== undefined
        ? { battery: flattenLegacyEditorGroups(rawEntities.battery) }
        : {}),
      ...(rawEntities.home !== undefined
        ? { home: flattenLegacyEditorGroups(rawEntities.home) }
        : {}),
      ...(rawEntities.fossil_fuel_percentage !== undefined
        ? {
            fossil_fuel_percentage: flattenLegacyEditorGroups(rawEntities.fossil_fuel_percentage),
          }
        : {}),
      ...(Array.isArray(rawEntities.individual)
        ? {
            individual: rawEntities.individual.map((ind) =>
              typeof ind === "object" && ind !== null
                ? (flattenLegacyEditorGroups(ind) ?? ind)
                : ind
            ),
          }
        : {}),
    };
    const gridConfigs = normalizeGridConfigs(normalizedEntities.grid);
    if (
      !config.entities ||
      (!normalizedEntities?.battery?.entity &&
        !gridConfigs.some((g) => Boolean(g?.entity)) &&
        !normalizedEntities?.solar?.entity)
    ) {
      throw new Error("At least one entity for battery, grid or solar must be defined");
    }
    const prevLayout = this._config?.layout;
    const prevFloorsEnable = this._config?.entities?.floors?.enable;
    const prevRoomsEnable = this._config?.entities?.rooms?.enable;
    const prevScaleToFit = this._config?.scale_to_fit;
    const prevCardScale = this._config?.card_scale;
    this._config = {
      ...config,
      entities: normalizedEntities,
      min_flow_rate: coerceNumber(config.min_flow_rate, defaultValues.minFlowRate),
      max_flow_rate: coerceNumber(config.max_flow_rate, defaultValues.maxFlowRate),
      base_decimals: coerceNumber(config.base_decimals, defaultValues.baseDecimals),
      kilo_decimals: coerceNumber(config.kilo_decimals, defaultValues.kiloDecimals),
      kilo_threshold: coerceNumber(config.kilo_threshold, defaultValues.kiloThreshold),
      display_zero_lines: {
        mode: config.display_zero_lines?.mode ?? defaultValues.displayZeroLines.mode,
        transparency: coerceNumber(
          config.display_zero_lines?.transparency,
          defaultValues.displayZeroLines.transparency
        ),
        grey_color:
          config.display_zero_lines?.grey_color ?? defaultValues.displayZeroLines.grey_color,
      },
    };
    if (prevLayout !== this._config.layout) {
      this._layoutOverride = undefined;
    }
    if (prevFloorsEnable !== this._config.entities?.floors?.enable) {
      this._floorsEnabledOverride = undefined;
    }
    if (prevRoomsEnable !== this._config.entities?.rooms?.enable) {
      this._roomsEnabledOverride = undefined;
    }
    if (prevScaleToFit !== this._config.scale_to_fit) {
      this._scaleToFitOverride = undefined;
    }
    if (prevCardScale !== this._config.card_scale) {
      this._cardScaleOverride = undefined;
    }
  }

  public connectedCallback() {
    super.connectedCallback();
    if (typeof document !== "undefined") {
      document.addEventListener("visibilitychange", this._handleVisibilityChange);
    }
    void this._loadRegistriesIfNeeded();
    this._tryConnectAll();
    this._startAutoDiscovery();
  }

  private _getEffectiveLayout(): "left-to-right" | "top-to-bottom" | "tree" {
    if (this._layoutOverride) return this._layoutOverride;
    if (isTreeLayout(this._config.layout)) return "tree";
    if (isVerticalLayout(this._config.layout)) return "top-to-bottom";
    return "left-to-right";
  }

  private _getEffectiveFloorsEnabled(): boolean {
    return this._floorsEnabledOverride !== undefined
      ? this._floorsEnabledOverride
      : this._config.entities?.floors?.enable === true;
  }

  private _getEffectiveRoomsEnabled(): boolean {
    return this._roomsEnabledOverride !== undefined
      ? this._roomsEnabledOverride
      : this._config.entities?.rooms?.enable === true;
  }

  private _getEffectiveSelectedFloors(): string[] {
    const selected = this._config.entities?.floors?.selected_floors;
    if (selected && selected.length > 0) return selected;
    if (this._getEffectiveFloorsEnabled()) return Object.keys(this._getMergedFloorsMap());
    return [];
  }

  private _getEffectiveSelectedRooms(): string[] {
    const selected = this._config.entities?.rooms?.selected_rooms;
    if (selected && selected.length > 0) return selected;
    if (this._getEffectiveRoomsEnabled()) return Object.keys(this._getMergedAreasMap());
    return [];
  }

  private _getEffectiveScaleToFit(): boolean {
    return this._scaleToFitOverride !== undefined
      ? this._scaleToFitOverride
      : this._config.scale_to_fit !== false;
  }

  private _getEffectiveCardScale(): number | undefined {
    if (this._cardScaleOverride !== undefined) {
      return this._cardScaleOverride === null ? undefined : this._cardScaleOverride;
    }
    return this._config.card_scale;
  }

  private async _loadRegistriesIfNeeded() {
    if (this._registriesLoaded || !this.hass || typeof (this.hass as any).callWS !== "function") {
      return;
    }
    const shouldLoad =
      this._config.show_controls !== false ||
      this._getEffectiveFloorsEnabled() ||
      this._getEffectiveRoomsEnabled();
    if (!shouldLoad) return;
    const hasHassFloors = Object.keys((this.hass as any)?.floors ?? {}).length > 0;
    const hasHassAreas = Object.keys((this.hass as any)?.areas ?? {}).length > 0;
    if (hasHassFloors && hasHassAreas) {
      this._registriesLoaded = true;
      return;
    }
    this._registriesLoaded = true;
    try {
      const [floorsList, areasList] = await Promise.all([
        (this.hass as any).callWS({ type: "config/floor_registry/list" }).catch(() => null),
        (this.hass as any).callWS({ type: "config/area_registry/list" }).catch(() => null),
      ]);
      let updated = false;
      if (Array.isArray(floorsList)) {
        const map: Record<string, any> = {};
        for (const f of floorsList) {
          if (f?.floor_id) map[f.floor_id] = f;
        }
        this._wsFloors = map;
        updated = true;
      }
      if (Array.isArray(areasList)) {
        const map: Record<string, any> = {};
        for (const a of areasList) {
          if (a?.area_id) map[a.area_id] = a;
        }
        this._wsAreas = map;
        updated = true;
      }
      if (updated) {
        this._runAutoDiscovery();
        this.requestUpdate();
      }
    } catch {
      // Ignore WS errors in restricted contexts/tests
    }
  }

  private _getMergedFloorsMap(): Record<string, any> {
    return {
      ...this._wsFloors,
      ...((this.hass as any)?.floors ?? {}),
    };
  }

  private _getMergedAreasMap(): Record<string, any> {
    return {
      ...this._wsAreas,
      ...((this.hass as any)?.areas ?? {}),
    };
  }

  public disconnectedCallback() {
    this._resizeObserver?.disconnect();
    this._resizeObserver = undefined;
    this._observedWrapper = undefined;
    if (typeof document !== "undefined") {
      document.removeEventListener("visibilitychange", this._handleVisibilityChange);
    }
    this._tryDisconnectAll();
    this._stopAutoDiscovery();
    super.disconnectedCallback();
  }

  private _startAutoDiscovery() {
    this._stopAutoDiscovery();
    const intervalSec = this._config.entities?.individual_auto_discovery?.refresh_interval ?? 30;
    this._runAutoDiscovery();
    this._autoDiscoveryInterval = setInterval(() => {
      this._runAutoDiscovery();
    }, intervalSec * 1000);
  }

  private _stopAutoDiscovery() {
    if (this._autoDiscoveryInterval) {
      clearInterval(this._autoDiscoveryInterval);
      this._autoDiscoveryInterval = undefined;
    }
  }

  private _runAutoDiscovery() {
    if (!this.hass || !this._config) return;
    const autoDiscoveryConfig = this._config.entities?.individual_auto_discovery;
    const enabled = autoDiscoveryConfig?.enable ?? false;
    if (!enabled) {
      if (this._autoDiscoveredEntityIds.length > 0) {
        this._autoDiscoveredEntityIds = [];
      }
      return;
    }

    const entities = this._config.entities;
    const hasSolarEntity = entities.solar?.entity !== undefined;
    const isProducingSolar = (getSolarState(this.hass, this._config) ?? 0) > 0;
    const hasSolar = hasSolarEntity && (entities.solar?.display_zero !== false || isProducingSolar);
    const hasBattery = Boolean(
      typeof entities.battery?.entity === "object"
        ? entities.battery.entity.consumption || entities.battery.entity.production
        : entities.battery?.entity !== undefined
    );
    const hasNonFossil = Boolean(entities.fossil_fuel_percentage?.entity !== undefined);
    const gridConfigs = normalizeGridConfigs(entities.grid).filter((g) => Boolean(g?.entity));
    const hasGrid = gridConfigs.length > 0;
    const floorsConfig = entities.floors;
    const effectiveSelectedFloors = this._getEffectiveSelectedFloors();
    const floorsEnabled = this._getEffectiveFloorsEnabled() && effectiveSelectedFloors.length > 0;
    const roomsConfig = entities.rooms;
    const effectiveSelectedRooms = this._getEffectiveSelectedRooms();
    const roomsEnabled = this._getEffectiveRoomsEnabled() && effectiveSelectedRooms.length > 0;
    const maxDevices =
      floorsEnabled || roomsEnabled
        ? Math.min(30, Math.max(1, autoDiscoveryConfig?.max_devices ?? 20))
        : computeAutoFitDeviceCount({
            width: this._width || 470,
            hasNonFossil,
            hasGrid,
            gridCount: gridConfigs.length,
            hasHome: !entities.home?.hide,
            hasBattery,
            hasSolar,
            noLabels: !!this._config.no_labels,
            configuredMax: autoDiscoveryConfig?.max_devices,
            autoFit: autoDiscoveryConfig?.auto_fit_devices,
            maxDevicesPerRow: this._config.max_devices_per_row,
          });
    const rawExclude = autoDiscoveryConfig?.exclude;
    const excludePatterns = Array.isArray(rawExclude)
      ? rawExclude
      : typeof rawExclude === "string"
        ? [rawExclude]
        : [];

    // Collect all core entity IDs to exclude
    const excludeEntities = new Set<string>();

    for (const gridCfg of normalizeGridConfigs(this._config.entities.grid)) {
      const gridEnt = gridCfg?.entity;
      if (typeof gridEnt === "string") excludeEntities.add(gridEnt);
      else if (gridEnt && typeof gridEnt === "object") {
        if (gridEnt.consumption) excludeEntities.add(gridEnt.consumption);
        if (gridEnt.production) excludeEntities.add(gridEnt.production);
      }
    }

    const solarEnt = this._config.entities.solar?.entity;
    if (solarEnt) excludeEntities.add(solarEnt);

    const batteryEnt = this._config.entities.battery?.entity;
    if (typeof batteryEnt === "string") excludeEntities.add(batteryEnt);
    else if (typeof batteryEnt === "object") {
      if (batteryEnt.consumption) excludeEntities.add(batteryEnt.consumption);
      if (batteryEnt.production) excludeEntities.add(batteryEnt.production);
    }

    const homeEnt = this._config.entities.home?.entity;
    if (homeEnt) excludeEntities.add(homeEnt);

    const fossilEnt = this._config.entities.fossil_fuel_percentage?.entity;
    if (fossilEnt) excludeEntities.add(fossilEnt);

    if (floorsConfig?.other_entity) excludeEntities.add(floorsConfig.other_entity);
    if (floorsConfig?.overrides) {
      for (const ov of Object.values(floorsConfig.overrides)) {
        if (ov?.entity) excludeEntities.add(ov.entity);
      }
    }
    if (roomsConfig?.other_entity) excludeEntities.add(roomsConfig.other_entity);
    if (roomsConfig?.overrides) {
      for (const ov of Object.values(roomsConfig.overrides)) {
        if (ov?.entity) excludeEntities.add(ov.entity);
      }
    }

    const rawKeywords = autoDiscoveryConfig?.exclude_keywords;
    const excludeKeywords = Array.isArray(rawKeywords)
      ? rawKeywords
      : typeof rawKeywords === "string"
        ? [rawKeywords]
        : ["total", "sum", "group", "all"];
    const rawMinPower = autoDiscoveryConfig?.min_power;
    const minPower =
      typeof rawMinPower === "number" && !Number.isNaN(rawMinPower) && rawMinPower > 0
        ? rawMinPower
        : 0;
    const powerEntities: { entity_id: string; value: number }[] = [];

    const isTotalOrGroup = (entityId: string, friendlyName?: string): boolean => {
      const idLower = entityId.toLowerCase();
      const nameLower = (friendlyName || "").toLowerCase();
      const keywords = excludeKeywords;
      for (const keyword of keywords) {
        let matchesId = idLower.includes(keyword);
        let matchesName = nameLower.includes(keyword);

        // Exclude "consumption" false positive for "sum" keyword
        if (keyword === "sum") {
          if (matchesId && idLower.includes("consumption")) {
            matchesId = idLower.replace(/consumption/g, "").includes("sum");
          }
          if (matchesName && nameLower.includes("consumption")) {
            matchesName = nameLower.replace(/consumption/g, "").includes("sum");
          }
        }

        if (matchesId || matchesName) {
          // Keep if it represents lights or fans
          if (
            idLower.includes("light") ||
            nameLower.includes("light") ||
            idLower.includes("fan") ||
            nameLower.includes("fan")
          ) {
            return false;
          }
          return true;
        }
      }
      return false;
    };

    for (const [entityId, stateObj] of Object.entries(this.hass.states)) {
      if (!entityId.startsWith("sensor.")) continue;
      if (excludeEntities.has(entityId)) continue;

      const attrs = stateObj.attributes;
      const friendlyName = attrs.friendly_name || "";

      const rawInclude = autoDiscoveryConfig?.include;
      const includePatterns = Array.isArray(rawInclude)
        ? rawInclude
        : typeof rawInclude === "string"
          ? [rawInclude]
          : [];

      const rawExcludeRooms = autoDiscoveryConfig?.exclude_rooms;
      const excludeRooms = Array.isArray(rawExcludeRooms)
        ? rawExcludeRooms
        : typeof rawExcludeRooms === "string"
          ? [rawExcludeRooms]
          : [];

      const rawIncludeRooms = autoDiscoveryConfig?.include_rooms;
      const includeRooms = Array.isArray(rawIncludeRooms)
        ? rawIncludeRooms
        : typeof rawIncludeRooms === "string"
          ? [rawIncludeRooms]
          : [];

      // 1. Check explicit entity inclusion
      let isExplicitlyIncluded = false;
      for (const pattern of includePatterns) {
        if (wildcardMatch(entityId, pattern) || wildcardMatch(friendlyName, pattern)) {
          isExplicitlyIncluded = true;
          break;
        }
      }

      // 2. Check explicit entity exclusion
      let isExplicitlyExcluded = false;
      for (const pattern of excludePatterns) {
        if (wildcardMatch(entityId, pattern) || wildcardMatch(friendlyName, pattern)) {
          isExplicitlyExcluded = true;
          break;
        }
      }

      // Precedence 1: Explicit entity exclude always wins
      if (isExplicitlyExcluded) continue;

      // Precedence 2: Explicit entity include overrides room filters and standard filters
      let isIncluded = false;
      if (isExplicitlyIncluded) {
        isIncluded = true;
      } else {
        // If include patterns are defined, but this entity did not match any,
        // and it is not explicitly included, it cannot be included.
        if (includePatterns.length > 0) {
          continue;
        }

        // Room/Area filters
        const entityEntry = (this.hass as any).entities?.[entityId];
        const deviceEntry = entityEntry?.device_id
          ? (this.hass as any).devices?.[entityEntry.device_id]
          : undefined;
        const areaId = entityEntry?.area_id ?? deviceEntry?.area_id;
        const areaObj = areaId ? (this.hass as any).areas?.[areaId] : undefined;
        const areaName = areaObj?.name || "";

        let isRoomExcluded = false;
        for (const pattern of excludeRooms) {
          if (
            (areaId && wildcardMatch(areaId, pattern)) ||
            (areaName && wildcardMatch(areaName, pattern))
          ) {
            isRoomExcluded = true;
            break;
          }
        }
        if (isRoomExcluded) continue;

        if (includeRooms.length > 0) {
          let isRoomIncluded = false;
          for (const pattern of includeRooms) {
            if (
              (areaId && wildcardMatch(areaId, pattern)) ||
              (areaName && wildcardMatch(areaName, pattern))
            ) {
              isRoomIncluded = true;
              break;
            }
          }
          if (!isRoomIncluded) continue;
        }

        // 3. Check automatic total/group exclusions (unless it represents lights or fans)
        if (isTotalOrGroup(entityId, friendlyName)) continue;

        // 4. Check device class inclusions and exclusions
        const devClass = attrs.device_class || "";
        const rawExcludeDeviceClasses = autoDiscoveryConfig?.exclude_device_classes;
        const excludeDeviceClasses = Array.isArray(rawExcludeDeviceClasses)
          ? rawExcludeDeviceClasses
          : typeof rawExcludeDeviceClasses === "string"
            ? [rawExcludeDeviceClasses]
            : [];
        if (excludeDeviceClasses.length > 0) {
          if (excludeDeviceClasses.includes(devClass)) {
            continue;
          }
        }

        const rawIncludeDeviceClasses = autoDiscoveryConfig?.include_device_classes;
        const includeDeviceClasses = Array.isArray(rawIncludeDeviceClasses)
          ? rawIncludeDeviceClasses
          : typeof rawIncludeDeviceClasses === "string"
            ? [rawIncludeDeviceClasses]
            : [];
        if (includeDeviceClasses.length > 0) {
          if (!includeDeviceClasses.includes(devClass)) {
            continue;
          }
        }

        // Default power criteria signature
        isIncluded =
          attrs.device_class === "power" ||
          attrs.unit_of_measurement === "W" ||
          attrs.unit_of_measurement === "kW" ||
          entityId.endsWith("_power");
      }

      if (!isIncluded) continue;

      const stateVal = stateObj.state;
      if (stateVal === "unavailable" || stateVal === "unknown") continue;

      let val = parseFloat(stateVal);
      if (isNaN(val)) continue;

      if (attrs.unit_of_measurement === "kW") {
        val = val * 1000;
      }

      if (minPower > 0 && Math.abs(val) < minPower) continue;
      if (autoDiscoveryConfig?.display_zero === false && Math.abs(val) === 0) continue;
      const mergedAreas = this._getMergedAreasMap();
      if (floorsEnabled && floorsConfig?.show_other === false) {
        const areaId = resolveEntityAreaId(this.hass, entityId);
        const floorId = areaId ? mergedAreas?.[areaId]?.floor_id : undefined;
        if (!floorId || !effectiveSelectedFloors.includes(floorId)) continue;
      }
      if (roomsEnabled && roomsConfig?.show_other === false) {
        const areaId = resolveEntityAreaId(this.hass, entityId);
        if (!areaId || !effectiveSelectedRooms.includes(areaId)) continue;
      }

      powerEntities.push({ entity_id: entityId, value: val });
    }

    powerEntities.sort((a, b) => b.value - a.value);
    const topEntities = powerEntities.slice(0, maxDevices).map((e) => e.entity_id);

    if (JSON.stringify(this._autoDiscoveredEntityIds) !== JSON.stringify(topEntities)) {
      this._autoDiscoveredEntityIds = topEntities;
      this.requestUpdate();
    }
  }

  public static async getConfigElement(): Promise<LovelaceCardEditor> {
    await import("./ui-editor/ui-editor");
    return document.createElement("power-flow-card-extended-editor");
  }

  public static getStubConfig(hass: HomeAssistant): object {
    // get available power entities
    return getDefaultConfig(hass, "power");
  }

  public getCardSize(): Promise<number> | number {
    return 3;
  }

  private previousDur: { [name: string]: number } = {};
  private _pendingTapTimeouts = new WeakMap<HTMLElement, ReturnType<typeof setTimeout>>();
  private _holdTimeouts = new WeakMap<HTMLElement, ReturnType<typeof setTimeout>>();
  private _holdTriggered = new WeakMap<HTMLElement, boolean>();
  private readonly _doubleTapDelay = 250;
  private readonly _holdDelay = 500;

  private _normalizeActionConfig(
    config?: ActionConfig | ActionConfigSet
  ): ActionConfigSet | undefined {
    if (!config) return undefined;
    if ("tap_action" in config || "hold_action" in config || "double_tap_action" in config) {
      return config as ActionConfigSet;
    }
    return {
      tap_action: {
        action: "more-info",
      } as ActionConfig,
    };
  }

  public openDetails(
    event: { stopPropagation: () => void; key?: string; target: HTMLElement },
    config?: ActionConfig | ActionConfigSet,
    entityId?: string | undefined,
    action: "tap" | "hold" | "double_tap" = "tap"
  ): void {
    event.stopPropagation();
    const normalizedConfig = this._normalizeActionConfig(config);
    const hasAnyAction = !!(
      normalizedConfig?.tap_action ||
      normalizedConfig?.hold_action ||
      normalizedConfig?.double_tap_action
    );

    if (!hasAnyAction) {
      if (!entityId || !this._config.clickable_entities) return;
      if (!doesEntityExist(this.hass, entityId)) return;
      const e = new CustomEvent("hass-more-info", {
        composed: true,
        detail: { entityId },
      });
      this.dispatchEvent(e);
      return;
    }

    handleAction(
      event.target,
      this.hass!,
      {
        entity: entityId,
        tap_action: normalizedConfig?.tap_action,
        hold_action: normalizedConfig?.hold_action,
        double_tap_action: normalizedConfig?.double_tap_action,
      },
      action
    );
  }

  public onEntityClick(
    event: MouseEvent,
    config?: ActionConfig | ActionConfigSet,
    entityId?: string
  ): void {
    event.stopPropagation();
    const target = event.currentTarget as HTMLElement | null;
    const normalizedConfig = this._normalizeActionConfig(config);
    if (!target) return;
    if (this._holdTriggered.get(target)) {
      this._holdTriggered.set(target, false);
      return;
    }
    if (normalizedConfig?.double_tap_action) {
      const existing = this._pendingTapTimeouts.get(target);
      if (existing) clearTimeout(existing);
      const timeout = setTimeout(() => {
        this.openDetails(
          { stopPropagation: () => event.stopPropagation(), target },
          normalizedConfig,
          entityId,
          "tap"
        );
        this._pendingTapTimeouts.delete(target);
      }, this._doubleTapDelay);
      this._pendingTapTimeouts.set(target, timeout);
      return;
    }
    this.openDetails(
      { stopPropagation: () => event.stopPropagation(), target },
      normalizedConfig,
      entityId,
      "tap"
    );
  }

  public onEntityDoubleClick(
    event: MouseEvent,
    config?: ActionConfig | ActionConfigSet,
    entityId?: string
  ): void {
    const target = event.currentTarget as HTMLElement | null;
    const normalizedConfig = this._normalizeActionConfig(config);
    if (!target) return;
    const existing = this._pendingTapTimeouts.get(target);
    if (existing) {
      clearTimeout(existing);
      this._pendingTapTimeouts.delete(target);
    }
    if (!normalizedConfig?.double_tap_action) return;
    this.openDetails(
      { stopPropagation: () => event.stopPropagation(), target },
      normalizedConfig,
      entityId,
      "double_tap"
    );
  }

  public onEntityPointerDown(
    event: PointerEvent,
    config?: ActionConfig | ActionConfigSet,
    entityId?: string
  ): void {
    const target = event.currentTarget as HTMLElement | null;
    const normalizedConfig = this._normalizeActionConfig(config);
    if (!target || !normalizedConfig?.hold_action) return;
    const existing = this._holdTimeouts.get(target);
    if (existing) clearTimeout(existing);
    this._holdTriggered.set(target, false);
    const timeout = setTimeout(() => {
      this._holdTriggered.set(target, true);
      this.openDetails(
        { stopPropagation: () => event.stopPropagation(), target },
        normalizedConfig,
        entityId,
        "hold"
      );
      this._holdTimeouts.delete(target);
    }, this._holdDelay);
    this._holdTimeouts.set(target, timeout);
  }

  public onEntityPointerUp(event: PointerEvent): void {
    const target = event.currentTarget as HTMLElement | null;
    if (!target) return;
    const holdTimeout = this._holdTimeouts.get(target);
    if (holdTimeout) {
      clearTimeout(holdTimeout);
      this._holdTimeouts.delete(target);
    }
  }

  private _resolveIndividualColor(
    ind: IndividualObject,
    indexInAll: number,
    sideKey: "left" | "right" | "bottom"
  ): string {
    return (
      ind.color ||
      (sideKey === "left" || sideKey === "bottom"
        ? indexInAll % 2 === 0
          ? "var(--individual-left-top-color)"
          : "var(--individual-left-bottom-color)"
        : indexInAll % 2 === 0
          ? "var(--individual-right-top-color)"
          : "var(--individual-right-bottom-color)")
    );
  }

  private _renderGroupNode(
    group: FloorRenderGroup | RoomRenderGroup,
    extraClass = "floor-node"
  ): TemplateResult {
    const entityId = group.entity;
    const isClickable = Boolean(entityId && this._config.clickable_entities !== false);
    const lowThresh = this._config.glow_low_threshold ?? 150;
    const highThresh = this._config.glow_high_threshold ?? 2000;
    const lowColor = this._config.glow_low_color ?? group.color;
    const highColor = this._config.glow_high_color ?? "#ef5350";
    const watts = group.watts || 0;

    let glowStyle = `border-color: ${group.color}; color: ${group.color};`;
    let glowClass = "";
    const isGlowEnabled =
      this._config.enable_glow_master !== false && this._config.glow_master_toggle !== false;
    const isAnimEnabled = this._config.enable_state_animations_master !== false;

    if (isGlowEnabled) {
      if (watts < lowThresh) {
        glowStyle += ` box-shadow: 0 0 10px 2px ${lowColor}, 0 0 22px 4px color-mix(in srgb, ${lowColor} 45%, transparent);`;
      } else if (watts >= highThresh) {
        glowStyle += ` --glow-color: ${highColor};`;
        if (isAnimEnabled) {
          glowClass = "grid-alert";
        } else {
          glowStyle += ` box-shadow: 0 0 16px 4px ${highColor}, 0 0 34px 9px color-mix(in srgb, ${highColor} 80%, transparent), inset 0 0 14px 2px color-mix(in srgb, ${highColor} 55%, transparent);`;
        }
      } else {
        glowStyle += ` box-shadow: 0 0 14px 3px ${group.color}, 0 0 26px 5px color-mix(in srgb, ${group.color} 55%, transparent), inset 0 0 10px 1px color-mix(in srgb, ${group.color} 35%, transparent);`;
      }
    }

    const displayState = displayValue(this.hass, this._config, watts, {});

    return html`
      <div
        class="circle-container ${extraClass}"
        style=${`--border-color: ${group.color}; --text-color: ${group.color};`}
      >
        <div
          class="circle ${glowClass} ${isClickable ? "" : "pointer-events-none"}"
          style=${glowStyle}
          @click=${(e: MouseEvent) => {
            if (!isClickable) return;
            this.onEntityClick(e, undefined, entityId);
          }}
        >
          <ha-ripple .disabled=${!isClickable}></ha-ripple>
          <ha-icon style=${`color: ${group.color}`} .icon=${group.icon}></ha-icon>
          <span class="floor-value" style=${`color: ${group.color}`}>${displayState}</span>
        </div>
        <span class="label" title=${group.name}>${group.name}</span>
      </div>
    `;
  }

  private _renderIndividualNode(
    individualObj: IndividualObject,
    indexInAll: number,
    sideKey: "left" | "right" | "bottom"
  ): TemplateResult | typeof nothing {
    if (!individualObj || !individualObj.has) return nothing;
    const disableEntityClick = this._config.clickable_entities === false;
    const duration = this._renderData?.newDur.individual[indexInAll] || 0;

    const color = this._resolveIndividualColor(individualObj, indexInAll, sideKey);

    const displayState = displayValue(this.hass, this._config, individualObj.state, {
      decimals: individualObj.decimals,
      unit: individualObj.unit,
      unitWhiteSpace: individualObj.unit_white_space,
    });

    const lowThresh =
      individualObj?.field?.glow_low_threshold ?? this._config.glow_low_threshold ?? 150;
    const highThresh =
      individualObj?.field?.glow_high_threshold ?? this._config.glow_high_threshold ?? 2000;
    const lowColor =
      individualObj?.field?.glow_low_color ?? this._config.glow_low_color ?? "var(--primary-color)";
    const highColor =
      individualObj?.field?.glow_high_color ?? this._config.glow_high_color ?? "#ef5350";
    const watts = individualObj?.state || 0;

    let glowStyle = `border-color: ${color}; color: ${color};`;
    let glowClass = "";

    const isGlowEnabled =
      this._config.enable_glow_master !== false &&
      this._config.glow_master_toggle !== false &&
      individualObj?.field?.enable_glow !== false;
    const isAnimEnabled =
      this._config.enable_state_animations_master !== false &&
      individualObj?.field?.enable_animations !== false;

    if (isGlowEnabled) {
      if (watts < lowThresh) {
        glowStyle += ` box-shadow: 0 0 8px 1px ${lowColor};`;
      } else if (watts >= highThresh) {
        glowStyle += ` --glow-color: ${highColor};`;
        if (isAnimEnabled) {
          glowClass = "grid-alert";
        } else {
          glowStyle += ` box-shadow: 0 0 16px 4px ${highColor}, 0 0 34px 9px color-mix(in srgb, ${highColor} 80%, transparent), inset 0 0 14px 2px color-mix(in srgb, ${highColor} 55%, transparent);`;
        }
      } else {
        glowStyle += ` box-shadow: 0 0 10px 2px ${color}, 0 0 18px 3px color-mix(in srgb, ${color} 45%, transparent);`;
      }

      if (watts > 10 && glowClass === "" && isAnimEnabled) {
        glowStyle += ` --glow-color: ${color};`;
        glowClass = "ambient-pulse";
      }
    }

    return html`
      <div
        class="circle-container individual-column-node"
        style="--border-color: ${color}; --text-color: ${color};"
      >
        ${sideKey !== "bottom"
          ? html`<span class="label" title=${individualObj.name}>${individualObj.name}</span>`
          : nothing}
        <div
          class="circle ${glowClass} ${disableEntityClick ? "pointer-events-none" : ""}"
          style="${glowStyle}"
          @click=${(e: MouseEvent) => {
            this.onEntityClick(e, individualObj?.field, individualObj?.entity);
          }}
          @dblclick=${(e: MouseEvent) => {
            this.onEntityDoubleClick(e, individualObj?.field, individualObj?.entity);
          }}
          @pointerdown=${(e: PointerEvent) => {
            this.onEntityPointerDown(e, individualObj?.field, individualObj?.entity);
          }}
          @pointerup=${(e: PointerEvent) => {
            this.onEntityPointerUp(e);
          }}
          @pointercancel=${(e: PointerEvent) => {
            this.onEntityPointerUp(e);
          }}
        >
          <ha-ripple .disabled=${disableEntityClick}></ha-ripple>
          ${individualSecondarySpan(
            this.hass,
            this as any,
            this._config,
            this._renderData!.templatesObj,
            individualObj,
            indexInAll,
            sideKey === "bottom" ? "left-bottom" : sideKey === "left" ? "left-top" : "right-top"
          )}
          ${individualObj.icon !== " "
            ? html` <ha-icon
                style="color: ${individualObj.field?.color_icon !== false
                  ? color
                  : "var(--primary-text-color)"}"
                .icon=${individualObj.icon}
              ></ha-icon>`
            : nothing}
          ${individualObj?.field?.display_zero_state !== false ||
          (individualObj.state || 0) > (individualObj.displayZeroTolerance ?? 0)
            ? html` <span
                class="individual-value"
                style="color: ${individualObj.field?.color_value !== false
                  ? color
                  : "var(--primary-text-color)"}"
              >
                ${individualObj?.showDirection
                  ? html`<ha-icon
                      class="small"
                      .icon=${individualObj.invertAnimation ? "mdi:arrow-down" : "mdi:arrow-up"}
                    ></ha-icon>`
                  : nothing}${displayState}
              </span>`
            : nothing}
        </div>
        ${sideKey === "bottom"
          ? html`<span class="label" title=${individualObj.name}>${individualObj.name}</span>`
          : nothing}
      </div>
    `;
  }

  private _isIndividualFlowing(ind: IndividualObject) {
    const power = Math.abs(ind.state ?? 0);
    return power > 0 && power >= (ind.displayZeroTolerance ?? 0);
  }

  /**
   * One flow line and its moving dots, drawn in card pixel coordinates.
   * Dot speed is normalised by path length, so equal power moves at equal speed on
   * short and long paths, and long paths get extra dots to keep an even density.
   */
  private _renderFlow(opts: {
    id: string;
    points: Point[];
    radius?: number;
    color: string;
    lineClass?: string;
    watts: number;
    referenceTotalWatts: number;
    fixedDuration?: number | false;
    showLine: boolean;
    showDots: boolean;
    reverse?: boolean;
    isCore?: boolean;
    isZero?: boolean;
    width: number;
    height: number;
  }): TemplateResult | typeof nothing {
    if (!opts.showLine) return nothing;
    const d = drawVerticalSteppedPath(opts.points, opts.radius ?? 20);
    if (!d) return nothing;
    const pathLength = polylineLength(opts.points);
    const duration = computeVelocityDuration({
      pathLength,
      watts: opts.watts,
      referenceTotalWatts: opts.referenceTotalWatts,
      minFlowRate: this._config.min_flow_rate,
      maxFlowRate: this._config.max_flow_rate,
      fixedDuration: opts.fixedDuration,
    });
    const count = Math.max(1, Math.min(4, Math.round(Math.max(pathLength, 1) / DOT_SPACING)));
    const keyPoints = opts.reverse ? "1;0" : "0;1";
    const isCore = opts.isCore !== false;
    const strokeWidth = isCore ? (opts.isZero ? 1.5 : 2.5) : 1.25;
    const strokeOpacity = isCore ? 1 : 0.72;
    const dotRadius = isCore ? 4.2 : 3.2;
    const isGlowActive =
      isCore &&
      !opts.isZero &&
      this._config.enable_glow_master !== false &&
      this._config.glow_master_toggle !== false;
    const pathGlowFilter = isGlowActive ? `filter: drop-shadow(0 0 4px ${opts.color});` : "";
    const dotGlowFilter = isGlowActive ? `filter: drop-shadow(0 0 5px ${opts.color});` : "";
    const dots = opts.showDots
      ? Array.from(
          { length: count },
          (_, i) => svg`
            <circle
              cx="0"
              cy="0"
              r="${dotRadius}"
              style=${`fill: ${opts.color}; stroke: ${opts.color}; stroke-width: 1.5; ${dotGlowFilter} display: block !important; visibility: visible !important; opacity: 1 !important;`}
              vector-effect="non-scaling-stroke"
            >
              <animateMotion
                dur="${duration}s"
                begin="${-((duration * i) / count).toFixed(2)}s"
                repeatCount="indefinite"
                calcMode="linear"
                keyPoints="${keyPoints}"
                keyTimes="0;1"
              >
                <mpath href="#${opts.id}" xlink:href="#${opts.id}" />
              </animateMotion>
            </circle>
          `
        )
      : nothing;
    return html`
      <svg
        class="bezier-lines-svg flow-lines-svg"
        viewBox="0 0 ${opts.width} ${opts.height}"
        preserveAspectRatio="none"
        width="100%"
        height="100%"
      >
        <path
          id="${opts.id}"
          d="${d}"
          style=${`stroke: ${opts.color}; stroke-width: ${strokeWidth}; stroke-opacity: ${strokeOpacity}; stroke-linecap: round; fill: none; ${pathGlowFilter}`}
          class="${opts.lineClass ?? ""}"
          vector-effect="non-scaling-stroke"
        />
        ${dots}
      </svg>
    `;
  }

  /**
   * Changing an animateMotion's `dur` makes the browser recompute the dot position from
   * the start of the timeline, so the dot jumps. Rescale each flow's clock so every dot
   * keeps its current position and only its speed changes.
   */
  private _preserveDotPhases() {
    const flows = this.shadowRoot?.querySelectorAll<SVGSVGElement>("svg.flow-lines-svg");
    flows?.forEach((flow) => {
      const anim = flow.querySelector("animateMotion");
      if (!anim || typeof flow.setCurrentTime !== "function") return;
      const dur = parseFloat(anim.getAttribute("dur") ?? "");
      const previous = this._dotDurations.get(anim);
      if (previous && dur > 0 && previous !== dur) {
        flow.setCurrentTime(flow.getCurrentTime() * (dur / previous));
      }
      if (dur > 0) this._dotDurations.set(anim, dur);
    });
  }

  /** Card geometry for the top-to-bottom layout: sources on top, home in the middle, devices below. */
  private _verticalGeometry(data: any) {
    const width = this._width || 470;
    const labelHeight = this._config.no_labels ? 0 : 20;
    const cx = width / 2;
    const grids: any[] = data.grids || [];
    const isMultiGrid = grids.length >= 2;
    const spread = Math.max(Math.min(width / 2 - 45, 150), 95);
    const gridX = cx - spread;
    const batteryX = cx + spread;

    let nfY = 10 + labelHeight + 40;
    let nfX = cx;
    let sourcesRowY = nfY;
    let multiGridXs: number[] = [];
    let multiSolarX: number | undefined;
    let midY: number;

    if (isMultiGrid) {
      const slotCount = grids.length + (data.solar.has ? 1 : 0);
      const slotPitch = Math.min(
        130,
        Math.max(92, Math.floor((width - 24 - 80) / Math.max(1, slotCount - 1)))
      );
      const rowStart = cx - ((slotCount - 1) * slotPitch) / 2;
      if (data.nonFossil.hasPercentage) {
        sourcesRowY = nfY + 130;
      }
      multiGridXs = grids.map((_, idx) => Math.round(rowStart + idx * slotPitch));
      nfX =
        multiGridXs.length > 0
          ? Math.round((multiGridXs[0]! + multiGridXs[multiGridXs.length - 1]!) / 2)
          : cx;
      if (data.solar.has) {
        multiSolarX = Math.round(rowStart + grids.length * slotPitch);
      }
      midY = sourcesRowY + 150;
    } else {
      const hasTopRow = data.solar.has || data.nonFossil.hasPercentage;
      const topY = 10 + labelHeight + 40;
      midY = hasTopRow ? topY + 140 : 50;
    }

    const topY = isMultiGrid ? sourcesRowY : 10 + labelHeight + 40;
    const underMidLabels = midY + 40 + labelHeight;
    const batteryGridY = underMidLabels + 12;
    const busY = underMidLabels + 35;

    const individuals: IndividualObject[] = data.individualObjs || [];
    const floorGroups: FloorRenderGroup[] = data.floorGroups || [];
    const roomGroups: RoomRenderGroup[] = data.roomGroups || [];
    const nodePitch = 100;
    const rawMaxPerRow = this._config.max_devices_per_row;
    const maxPerRow =
      typeof rawMaxPerRow === "number" && Number.isFinite(rawMaxPerRow) && rawMaxPerRow >= 1
        ? Math.min(20, Math.floor(rawMaxPerRow))
        : undefined;
    const maxFitPerRow = Math.max(1, Math.floor((width + 10) / nodePitch));
    const naturalPerRow = Math.max(1, Math.min(6, maxFitPerRow));
    const perRow = maxPerRow ? Math.max(1, Math.min(maxFitPerRow, maxPerRow)) : naturalPerRow;
    const rowPitch = 80 + labelHeight + 40;
    const firstRowY = busY + 25 + 40;
    const rowStartX = (count: number) => cx - ((count - 1) * nodePitch) / 2;

    const scaleToFit = this._getEffectiveScaleToFit();
    const computeVerticalScale = (contentW: number) => {
      const rawCardScale = this._getEffectiveCardScale();
      const hasManual =
        typeof rawCardScale === "number" && Number.isFinite(rawCardScale) && rawCardScale > 0;
      const maxFit = contentW > 0 ? width / contentW : 1;
      if (hasManual) {
        const requested = Math.max(0.5, Math.min(2.5, rawCardScale / 100));
        return Math.floor(Math.min(requested, Math.max(1, maxFit)) * 100) / 100;
      }
      return scaleToFit && maxFit > 1.02
        ? Math.min(MAX_LAYOUT_SCALE, Math.floor(maxFit * 100) / 100)
        : 1;
    };
    const labelPad = labelHeight > 0 ? 11 : 0;
    let minNodeLeft = cx - 40 - labelPad;
    let maxNodeRight = cx + 40 + labelPad;
    const considerVertX = (x?: number) => {
      if (x === undefined) return;
      minNodeLeft = Math.min(minNodeLeft, x - 40 - labelPad);
      maxNodeRight = Math.max(maxNodeRight, x + 40 + labelPad);
    };
    if (data.nonFossil.hasPercentage) {
      considerVertX(isMultiGrid ? nfX : gridX);
    }
    if (data.solar.has) {
      considerVertX(isMultiGrid && multiSolarX !== undefined ? multiSolarX : cx);
    }
    if (isMultiGrid) {
      for (const gx of multiGridXs) considerVertX(gx);
    } else if (data.grid.has) {
      considerVertX(gridX);
    }
    if (data.battery.has) {
      considerVertX(batteryX);
    }

    type VerticalRoomBand = {
      group: RoomRenderGroup;
      globalRoomIdx: number;
      x: number;
      y: number;
      bottom: number;
      subRightLaneX: number;
      railY: number;
      rowPitch: number;
      lanes: number[];
      childNodes: Array<{
        ind: IndividualObject;
        globalIdx: number;
        row: number;
        x: number;
        y: number;
      }>;
    };
    type VerticalFloorBand = {
      group: FloorRenderGroup | RoomRenderGroup;
      kind: "floor" | "room";
      x: number;
      y: number;
      bottom: number;
      rightLaneX: number;
      railY: number;
      rowPitch: number;
      lanes: number[];
      roomBands: VerticalRoomBand[];
      childNodes: Array<{
        ind: IndividualObject;
        globalIdx: number;
        row: number;
        x: number;
        y: number;
      }>;
    };

    const topGroups: Array<{ group: FloorRenderGroup | RoomRenderGroup; kind: "floor" | "room" }> =
      floorGroups.length > 0
        ? floorGroups.map((g) => ({ group: g, kind: "floor" as const }))
        : roomGroups.map((g) => ({ group: g, kind: "room" as const }));

    if (topGroups.length > 0) {
      const BAND_GAP = 24;
      const ROOM_GAP = 18;
      let curFloorY = firstRowY;
      const verticalFloorBands: VerticalFloorBand[] = [];
      let globalIdx = 0;
      let globalRoomIdx = 0;

      for (const { group, kind } of topGroups) {
        const floorY = curFloorY;
        const floorBottom = floorY + 40 + labelHeight;
        const nestedRooms = kind === "floor" ? (group as FloorRenderGroup).rooms : undefined;

        if (nestedRooms && nestedRooms.length > 0) {
          let curRoomY = floorBottom + 36 + 40;
          const roomBands: VerticalRoomBand[] = [];
          for (const rGroup of nestedRooms) {
            const rY = curRoomY;
            const rBottom = rY + 40 + labelHeight;
            const rRailY = rBottom + 20;
            const rChildStartY = rBottom + 36 + 40;
            const fullRowCount = Math.min(perRow, rGroup.children.length);
            const rLanes = Array.from(
              { length: Math.max(1, fullRowCount + 1) },
              (_, i) => rowStartX(Math.max(1, fullRowCount)) + (i - 0.5) * nodePitch
            ).map((x) => Math.min(Math.max(x, 4), width - 22));

            const childNodes = rGroup.children.map((ind, i) => {
              const row = Math.floor(i / perRow);
              const col = i % perRow;
              const countInRow = Math.min(perRow, rGroup.children.length - row * perRow);
              const nodeX = rowStartX(countInRow) + col * nodePitch;
              considerVertX(nodeX);
              return {
                ind,
                globalIdx: globalIdx++,
                row,
                x: nodeX,
                y: rChildStartY + row * rowPitch,
              };
            });
            const lastChildBottom =
              childNodes.length > 0
                ? childNodes[childNodes.length - 1]!.y + 40 + labelHeight
                : rBottom;
            roomBands.push({
              group: rGroup,
              globalRoomIdx: globalRoomIdx++,
              x: cx,
              y: rY,
              bottom: rBottom,
              subRightLaneX: 0,
              railY: rRailY,
              rowPitch,
              lanes: rLanes,
              childNodes,
            });
            curRoomY = lastChildBottom + ROOM_GAP + 40;
          }
          const lastRoomBottom =
            roomBands[roomBands.length - 1]!.childNodes.length > 0
              ? roomBands[roomBands.length - 1]!.childNodes[
                  roomBands[roomBands.length - 1]!.childNodes.length - 1
                ]!.y +
                40 +
                labelHeight
              : roomBands[roomBands.length - 1]!.bottom;
          verticalFloorBands.push({
            group,
            kind,
            x: cx,
            y: floorY,
            bottom: floorBottom,
            rightLaneX: 0,
            railY: floorBottom + 20,
            rowPitch,
            lanes: [],
            roomBands,
            childNodes: [],
          });
          curFloorY = lastRoomBottom + BAND_GAP + 40;
        } else {
          const railY = floorBottom + 20;
          const childStartY = floorBottom + 36 + 40;
          const fullRowCount = Math.min(perRow, group.children.length);
          const bandLanes = Array.from(
            { length: Math.max(1, fullRowCount + 1) },
            (_, i) => rowStartX(Math.max(1, fullRowCount)) + (i - 0.5) * nodePitch
          ).map((x) => Math.min(Math.max(x, 4), width - 22));

          const childNodes = group.children.map((ind, i) => {
            const row = Math.floor(i / perRow);
            const col = i % perRow;
            const countInRow = Math.min(perRow, group.children.length - row * perRow);
            const nodeX = rowStartX(countInRow) + col * nodePitch;
            considerVertX(nodeX);
            return {
              ind,
              globalIdx: globalIdx++,
              row,
              x: nodeX,
              y: childStartY + row * rowPitch,
            };
          });

          const lastChildBottom =
            childNodes.length > 0
              ? childNodes[childNodes.length - 1]!.y + 40 + labelHeight
              : floorBottom;
          verticalFloorBands.push({
            group,
            kind,
            x: cx,
            y: floorY,
            bottom: floorBottom,
            rightLaneX: 0,
            railY,
            rowPitch,
            lanes: bandLanes,
            roomBands: [],
            childNodes,
          });
          curFloorY = lastChildBottom + BAND_GAP + 40;
        }
      }

      const hasNestedRooms = verticalFloorBands.some((b) => b.roomBands.length > 0);
      const rightLaneX = Math.min(
        width - 10,
        Math.max(cx + 68, Math.ceil(maxNodeRight + (hasNestedRooms ? 22 : 14)))
      );
      const subRightLaneX = Math.max(cx + 56, rightLaneX - 10);
      maxNodeRight = Math.max(maxNodeRight, rightLaneX + 8);
      for (const band of verticalFloorBands) {
        band.rightLaneX = rightLaneX;
        for (const rb of band.roomBands) {
          rb.subRightLaneX = subRightLaneX;
        }
      }

      const lastBand = verticalFloorBands[verticalFloorBands.length - 1]!;
      let lastContentBottom = lastBand.bottom;
      if (lastBand.roomBands.length > 0) {
        const lastRb = lastBand.roomBands[lastBand.roomBands.length - 1]!;
        lastContentBottom =
          lastRb.childNodes.length > 0
            ? lastRb.childNodes[lastRb.childNodes.length - 1]!.y + 40 + labelHeight
            : lastRb.bottom;
      } else if (lastBand.childNodes.length > 0) {
        lastContentBottom =
          lastBand.childNodes[lastBand.childNodes.length - 1]!.y + 40 + labelHeight;
      }
      const height = Math.ceil(Math.max(lastContentBottom + 10, underMidLabels + 10));
      const halfSpan = Math.max(cx - minNodeLeft, maxNodeRight - cx) + 12;
      const contentWidth = Math.min(width, Math.max(1, Math.ceil(halfSpan * 2)));
      const scale = computeVerticalScale(contentWidth);
      const scaledHeight = Math.ceil(height * scale);
      this._lastRenderedScale = scale;

      return {
        width,
        height,
        scale,
        scaledHeight,
        contentWidth,
        labelHeight,
        cx,
        gridX,
        batteryX,
        topY,
        nfY,
        nfX,
        sourcesRowY,
        multiGridXs,
        multiSolarX,
        isMultiGrid,
        midY,
        underMidLabels,
        batteryGridY,
        busY,
        rowPitch,
        lanes: [],
        nodes: [],
        verticalFloorBands,
      };
    }

    const fullRowCount = Math.min(perRow, individuals.length);
    // Vertical lanes between the nodes of a full row, used to reach the rows below it
    const lanes = Array.from(
      { length: fullRowCount + 1 },
      (_, i) => rowStartX(fullRowCount) + (i - 0.5) * nodePitch
    ).map((x) => Math.min(Math.max(x, 4), width - 4));

    const nodes = individuals.map((ind, i) => {
      const row = Math.floor(i / perRow);
      const col = i % perRow;
      const countInRow = Math.min(perRow, individuals.length - row * perRow);
      const nodeX = rowStartX(countInRow) + col * nodePitch;
      considerVertX(nodeX);
      return {
        ind,
        row,
        x: nodeX,
        y: firstRowY + row * rowPitch,
      };
    });
    const lastRowY = nodes.length ? nodes[nodes.length - 1]!.y : 0;
    const height = Math.ceil(
      nodes.length ? lastRowY + 40 + labelHeight + 10 : Math.max(underMidLabels, batteryGridY) + 10
    );
    const halfSpan = Math.max(cx - minNodeLeft, maxNodeRight - cx) + 12;
    const contentWidth = Math.min(width, Math.max(1, Math.ceil(halfSpan * 2)));
    const scale = computeVerticalScale(contentWidth);
    const scaledHeight = Math.ceil(height * scale);
    this._lastRenderedScale = scale;

    return {
      width,
      height,
      scale,
      scaledHeight,
      contentWidth,
      labelHeight,
      cx,
      gridX,
      batteryX,
      topY,
      nfY,
      nfX,
      sourcesRowY,
      multiGridXs,
      multiSolarX,
      isMultiGrid,
      midY,
      underMidLabels,
      batteryGridY,
      busY,
      rowPitch,
      lanes,
      nodes,
      verticalFloorBands: [] as VerticalFloorBand[],
    };
  }

  private _renderVerticalFlows(data: any, geo: ReturnType<PowerFlowCardPlus["_verticalGeometry"]>) {
    const {
      width,
      height,
      labelHeight,
      cx,
      gridX,
      batteryX,
      topY,
      nfY,
      nfX,
      sourcesRowY,
      multiGridXs,
      multiSolarX,
      isMultiGrid,
      midY,
      underMidLabels,
      batteryGridY,
      busY,
    } = geo;
    const size = { width, height };
    const showDots = checkShouldShowDots(this._config);
    const { solar, battery, grid, grids = [], nonFossil } = data;
    const homeHidden = !!this._config.entities.home?.hide;

    const renderChildFlowList = (
      parentX: number,
      parentBottom: number,
      railY: number,
      bandRowPitch: number,
      lanes: number[],
      childNodes: Array<{
        ind: IndividualObject;
        globalIdx: number;
        row: number;
        x: number;
        y: number;
      }>
    ) =>
      childNodes.map(({ ind, globalIdx, row, x, y }) => {
        const lane = lanes.reduce((best, l) => (Math.abs(l - x) < Math.abs(best - x) ? l : best));
        const channelY = y - 40 - (bandRowPitch - 80 - geo.labelHeight) / 2;
        const points =
          row === 0
            ? [
                { x: parentX, y: parentBottom },
                { x: parentX, y: railY },
                { x, y: railY },
                { x, y: y - 40 },
              ]
            : [
                { x: parentX, y: parentBottom },
                { x: parentX, y: railY },
                { x: lane, y: railY },
                { x: lane, y: channelY },
                { x, y: channelY },
                { x, y: y - 40 },
              ];
        const fixedDuration =
          typeof ind?.field?.calculate_flow_rate === "number" ||
          ind?.field?.calculate_flow_rate === false
            ? ind.field.calculate_flow_rate
            : undefined;
        return this._renderFlow({
          ...size,
          id: `v-individual-${globalIdx}-${width}`,
          points,
          radius: 12,
          color: this._resolveIndividualColor(ind, globalIdx, "left"),
          lineClass: styleLine(Math.abs(ind.state || 0), this._config),
          watts: Math.abs(ind.state || 0),
          referenceTotalWatts,
          fixedDuration,
          showLine: showLine(this._config, Math.abs(ind.state || 0)),
          showDots: showDots && this._isIndividualFlowing(ind),
          reverse: ind.invertAnimation,
          isCore: false,
        });
      });

    const totalIndividualConsumption =
      geo.verticalFloorBands.length > 0
        ? geo.verticalFloorBands.reduce((a, b) => a + b.group.watts, 0)
        : geo.nodes.reduce((a, n) => a + (n.ind.has ? Math.abs(n.ind.state || 0) : 0), 0);
    const referenceTotalWatts = Math.max(
      grid.state.fromGrid || 0,
      solar.state.total || 0,
      battery.state.fromBattery || 0,
      totalIndividualConsumption,
      1
    );

    const individualFlows =
      geo.verticalFloorBands.length > 0
        ? geo.verticalFloorBands.map((band, fIdx) => {
            const hasNestedRooms = band.roomBands.length > 0;
            const floorTargetY = hasNestedRooms && fIdx > 0 ? band.y - 8 : band.y;
            const floorFlowPoints =
              fIdx === 0
                ? [
                    { x: cx, y: underMidLabels },
                    { x: band.x, y: band.y - 40 },
                  ]
                : [
                    { x: cx, y: underMidLabels },
                    { x: cx, y: busY - 10 },
                    { x: band.rightLaneX, y: busY - 10 },
                    { x: band.rightLaneX, y: floorTargetY },
                    { x: band.x + 40, y: floorTargetY },
                  ];
            const floorFeed = this._renderFlow({
              ...size,
              id: `v-${band.kind}-${fIdx}-${width}`,
              points: floorFlowPoints,
              radius: 12,
              color: band.group.color,
              lineClass: styleLine(band.group.watts, this._config),
              watts: band.group.watts,
              referenceTotalWatts,
              showLine: showLine(this._config, band.group.watts),
              showDots: showDots && band.group.watts > 0,
              isCore: true,
              isZero: band.group.watts <= 0,
            });
            const nestedFlows = hasNestedRooms
              ? band.roomBands.map((rb, rLocalIdx) => {
                  const roomFeedPts =
                    rLocalIdx === 0
                      ? [
                          { x: band.x, y: band.bottom },
                          { x: rb.x, y: rb.y - 40 },
                        ]
                      : [
                          { x: band.x + 40, y: band.y + 8 },
                          { x: rb.subRightLaneX, y: band.y + 8 },
                          { x: rb.subRightLaneX, y: rb.y },
                          { x: rb.x + 40, y: rb.y },
                        ];
                  const roomFeed = this._renderFlow({
                    ...size,
                    id: `v-room-${rb.globalRoomIdx}-${width}`,
                    points: roomFeedPts,
                    radius: 10,
                    color: rb.group.color,
                    lineClass: styleLine(rb.group.watts, this._config),
                    watts: rb.group.watts,
                    referenceTotalWatts,
                    showLine: showLine(this._config, rb.group.watts),
                    showDots: showDots && rb.group.watts > 0,
                    isCore: true,
                    isZero: rb.group.watts <= 0,
                  });
                  const rChildren = renderChildFlowList(
                    rb.x,
                    rb.bottom,
                    rb.railY,
                    rb.rowPitch,
                    rb.lanes,
                    rb.childNodes
                  );
                  return html`${roomFeed} ${rChildren}`;
                })
              : renderChildFlowList(
                  band.x,
                  band.bottom,
                  band.railY,
                  band.rowPitch,
                  band.lanes,
                  band.childNodes
                );
            return html`${floorFeed} ${nestedFlows}`;
          })
        : geo.nodes.map(({ ind, row, x, y }, idx) => {
            const lane = geo.lanes.reduce((best, l) =>
              Math.abs(l - x) < Math.abs(best - x) ? l : best
            );
            const channelY = y - 40 - (geo.rowPitch - 80 - geo.labelHeight) / 2;
            const points =
              row === 0
                ? [
                    { x: cx, y: underMidLabels },
                    { x: cx, y: busY },
                    { x, y: busY },
                    { x, y: y - 40 },
                  ]
                : [
                    { x: cx, y: underMidLabels },
                    { x: cx, y: busY },
                    { x: lane, y: busY },
                    { x: lane, y: channelY },
                    { x, y: channelY },
                    { x, y: y - 40 },
                  ];
            const fixedDuration =
              typeof ind?.field?.calculate_flow_rate === "number" ||
              ind?.field?.calculate_flow_rate === false
                ? ind.field.calculate_flow_rate
                : undefined;
            return this._renderFlow({
              ...size,
              id: `v-individual-${idx}-${width}`,
              points,
              radius: 12,
              color: this._resolveIndividualColor(ind, idx, "left"),
              lineClass: styleLine(Math.abs(ind.state || 0), this._config),
              watts: Math.abs(ind.state || 0),
              referenceTotalWatts,
              fixedDuration,
              showLine: showLine(this._config, Math.abs(ind.state || 0)),
              showDots: showDots && this._isIndividualFlowing(ind),
              reverse: ind.invertAnimation,
              isCore: false,
            });
          });

    if (isMultiGrid) {
      const gridExitY = sourcesRowY + 40 + labelHeight;
      const collectBaseY = gridExitY + 14;
      const slotTotal = grids.length + (solar.has && multiSolarX !== undefined ? 1 : 0);

      const multiGridToHome = grids.map((entry: any, idx: number) => {
        const gx = multiGridXs[idx] ?? cx;
        const portX =
          slotTotal <= 1 ? cx : Math.round(cx - 18 + (idx / Math.max(1, slotTotal - 1)) * 36);
        const power = entry.obj.state.toHome || 0;
        const laneY = collectBaseY + idx * 10;
        return this._renderFlow({
          ...size,
          id: idx === 0 ? `v-grid-home-${width}` : `v-grid-home-${idx}-${width}`,
          points: [
            { x: gx, y: gridExitY },
            { x: gx, y: laneY },
            { x: portX, y: laneY },
            { x: portX, y: midY - 40 },
          ],
          radius: 10,
          color: entry.consumptionColor || "var(--energy-grid-consumption-color)",
          lineClass: `grid ${styleLine(power, this._config)}`,
          watts: power,
          referenceTotalWatts,
          showLine: showLine(this._config, power) && !homeHidden,
          showDots: showDots && power > 0,
          isCore: true,
          isZero: power <= 0,
        });
      });

      const solarPortX =
        slotTotal <= 1
          ? cx
          : Math.round(cx - 18 + (grids.length / Math.max(1, slotTotal - 1)) * 36);
      const solarToHomePower = solar.state.toHome || 0;
      const solarToHome =
        solar.has && multiSolarX !== undefined
          ? this._renderFlow({
              ...size,
              id: `v-solar-home-${width}`,
              points: [
                { x: multiSolarX, y: sourcesRowY + 40 },
                { x: multiSolarX, y: collectBaseY + grids.length * 10 },
                { x: solarPortX, y: collectBaseY + grids.length * 10 },
                { x: solarPortX, y: midY - 40 },
              ],
              radius: 10,
              color: "var(--energy-solar-color)",
              lineClass: `solar ${styleLine(solarToHomePower, this._config)}`,
              watts: solarToHomePower,
              referenceTotalWatts,
              showLine: showLine(this._config, solarToHomePower) && !homeHidden,
              showDots: showDots && solarToHomePower > 0,
              isCore: true,
              isZero: solarToHomePower <= 0,
            })
          : nothing;

      const batteryToHomePower = battery.state.toHome || 0;
      const batteryToHome = this._renderFlow({
        ...size,
        id: `v-battery-home-${width}`,
        points: [
          { x: batteryX - 40, y: midY },
          { x: cx + 40, y: midY },
        ],
        color: "var(--energy-battery-out-color)",
        lineClass: `battery ${styleLine(batteryToHomePower, this._config)}`,
        watts: batteryToHomePower,
        referenceTotalWatts,
        showLine: battery.has && showLine(this._config, batteryToHomePower) && !homeHidden,
        showDots: showDots && batteryToHomePower > 0,
        isCore: true,
        isZero: batteryToHomePower <= 0,
      });

      const solarToBatteryPower = solar.state.toBattery || 0;
      const solarToBattery =
        solar.has && battery.has && multiSolarX !== undefined
          ? this._renderFlow({
              ...size,
              id: `v-solar-battery-${width}`,
              points: [
                { x: multiSolarX + 40, y: sourcesRowY },
                { x: batteryX, y: sourcesRowY },
                { x: batteryX, y: midY - 40 },
              ],
              radius: 10,
              color: "var(--energy-solar-color)",
              lineClass: `solar ${styleLine(solarToBatteryPower, this._config)}`,
              watts: solarToBatteryPower,
              referenceTotalWatts,
              showLine: showLine(this._config, solarToBatteryPower),
              showDots: showDots && solarToBatteryPower > 0,
              isCore: true,
              isZero: solarToBatteryPower <= 0,
            })
          : nothing;

      const nfSplitY = nfY + 40 + 26;
      const nonFossilFlows = grids.map((entry: any, idx: number) => {
        const gx = multiGridXs[idx] ?? cx;
        const sharePower =
          (nonFossil.state.power || 0) *
          ((grid.state.fromGrid || 0) > 0
            ? (entry.obj.state.fromGrid || 0) / (grid.state.fromGrid || 1)
            : 0);
        return this._renderFlow({
          ...size,
          id: idx === 0 ? `v-non-fossil-grid-${width}` : `v-non-fossil-grid-${idx}-${width}`,
          points: [
            { x: nfX, y: nfY + 40 },
            { x: nfX, y: nfSplitY },
            { x: gx, y: nfSplitY },
            { x: gx, y: sourcesRowY - 40 },
          ],
          radius: 10,
          color: "var(--non-fossil-color)",
          lineClass: `low-carbon ${styleLine(sharePower, this._config)}`,
          watts: sharePower,
          referenceTotalWatts,
          showLine: nonFossil.hasPercentage && showLine(this._config, sharePower),
          showDots: showDots && sharePower > 0,
          isCore: true,
          isZero: sharePower <= 0,
        });
      });

      const flowRateKey = `${this._config.min_flow_rate}-${this._config.max_flow_rate}`.replace(
        /\./g,
        "_"
      );

      return keyed(
        `${width}-${flowRateKey}`,
        html`
          ${solarToHome} ${multiGridToHome} ${batteryToHome} ${solarToBattery} ${nonFossilFlows}
          ${individualFlows}
        `
      );
    }

    const solarToHomePower = solar.state.toHome || 0;
    const solarToHome = this._renderFlow({
      ...size,
      id: `v-solar-home-${width}`,
      points: [
        { x: cx, y: topY + 40 },
        { x: cx, y: midY - 40 },
      ],
      color: "var(--energy-solar-color)",
      lineClass: `solar ${styleLine(solarToHomePower, this._config)}`,
      watts: solarToHomePower,
      referenceTotalWatts,
      showLine: solar.has && showLine(this._config, solarToHomePower) && !homeHidden,
      showDots: showDots && solarToHomePower > 0,
      isCore: true,
      isZero: solarToHomePower <= 0,
    });

    const gridToHomePower = grid.state.toHome || 0;
    const gridToHome = this._renderFlow({
      ...size,
      id: `v-grid-home-${width}`,
      points: [
        { x: gridX + 40, y: midY },
        { x: cx - 40, y: midY },
      ],
      color: grids[0]?.consumptionColor || "var(--energy-grid-consumption-color)",
      lineClass: `grid ${styleLine(gridToHomePower, this._config)}`,
      watts: gridToHomePower,
      referenceTotalWatts,
      showLine: grid.has && showLine(this._config, gridToHomePower) && !homeHidden,
      showDots: showDots && gridToHomePower > 0,
      isCore: true,
      isZero: gridToHomePower <= 0,
    });

    const batteryToHomePower = battery.state.toHome || 0;
    const batteryToHome = this._renderFlow({
      ...size,
      id: `v-battery-home-${width}`,
      points: [
        { x: batteryX - 40, y: midY },
        { x: cx + 40, y: midY },
      ],
      color: "var(--energy-battery-out-color)",
      lineClass: `battery ${styleLine(batteryToHomePower, this._config)}`,
      watts: batteryToHomePower,
      referenceTotalWatts,
      showLine: battery.has && showLine(this._config, batteryToHomePower) && !homeHidden,
      showDots: showDots && batteryToHomePower > 0,
      isCore: true,
      isZero: batteryToHomePower <= 0,
    });

    // With the low-carbon node above the grid, solar reaches the grid through the gap between rows.
    const rowGapY = (topY + midY) / 2;
    const solarToGridPoints = nonFossil.hasPercentage
      ? [
          { x: cx - 40, y: topY },
          { x: (gridX + cx) / 2, y: topY },
          { x: (gridX + cx) / 2, y: rowGapY },
          { x: gridX + 20, y: rowGapY },
          { x: gridX + 20, y: midY - 35 },
        ]
      : [
          { x: cx - 40, y: topY },
          { x: gridX, y: topY },
          { x: gridX, y: midY - 40 },
        ];
    const solarToGridPower = solar.state.toGrid || 0;
    const solarToGrid = this._renderFlow({
      ...size,
      id: `v-solar-grid-${width}`,
      points: solarToGridPoints,
      color: "var(--energy-solar-color)",
      lineClass: `solar ${styleLine(solarToGridPower, this._config)}`,
      watts: solarToGridPower,
      referenceTotalWatts,
      showLine: solar.has && grid.has && showLine(this._config, solarToGridPower),
      showDots: showDots && solarToGridPower > 0,
      isCore: true,
      isZero: solarToGridPower <= 0,
    });

    const solarToBatteryPower = solar.state.toBattery || 0;
    const solarToBattery = this._renderFlow({
      ...size,
      id: `v-solar-battery-${width}`,
      points: [
        { x: cx + 40, y: topY },
        { x: batteryX, y: topY },
        { x: batteryX, y: midY - 40 },
      ],
      color: "var(--energy-solar-color)",
      lineClass: `solar ${styleLine(solarToBatteryPower, this._config)}`,
      watts: solarToBatteryPower,
      referenceTotalWatts,
      showLine: solar.has && battery.has && showLine(this._config, solarToBatteryPower),
      showDots: showDots && solarToBatteryPower > 0,
      isCore: true,
      isZero: solarToBatteryPower <= 0,
    });

    // Battery <-> Grid runs underneath the middle row.
    const gridToBatteryPower = grid.state.toBattery || 0;
    const batteryToGridPower = battery.state.toGrid || 0;
    const batteryGridPower = Math.max(gridToBatteryPower, batteryToGridPower);
    const batteryGrid = this._renderFlow({
      ...size,
      id: `v-battery-grid-${width}`,
      points: [
        { x: batteryX, y: underMidLabels },
        { x: batteryX, y: batteryGridY },
        { x: gridX, y: batteryGridY },
        { x: gridX, y: underMidLabels },
      ],
      radius: 10,
      color:
        gridToBatteryPower > batteryToGridPower
          ? "var(--energy-grid-consumption-color)"
          : "var(--energy-grid-return-color)",
      lineClass: `battery ${styleLine(batteryGridPower, this._config)}`,
      watts: batteryGridPower,
      referenceTotalWatts,
      showLine: battery.has && grid.has && showLine(this._config, batteryGridPower),
      showDots: showDots && batteryGridPower > 0,
      reverse: gridToBatteryPower > batteryToGridPower,
      isCore: true,
      isZero: batteryGridPower <= 0,
    });

    const nonFossilPower = nonFossil.state.power || 0;
    const nonFossilToGrid = this._renderFlow({
      ...size,
      id: `v-non-fossil-grid-${width}`,
      points: [
        { x: gridX, y: topY + 40 },
        { x: gridX, y: midY - 40 },
      ],
      color: "var(--non-fossil-color)",
      lineClass: `low-carbon ${styleLine(nonFossilPower, this._config)}`,
      watts: nonFossilPower,
      referenceTotalWatts,
      showLine: nonFossil.hasPercentage && grid.has && showLine(this._config, nonFossilPower),
      showDots: showDots && nonFossilPower > 0,
      isCore: true,
      isZero: nonFossilPower <= 0,
    });

    const flowRateKey = `${this._config.min_flow_rate}-${this._config.max_flow_rate}`.replace(
      /\./g,
      "_"
    );

    return keyed(
      `${width}-${flowRateKey}`,
      html`
        ${solarToHome} ${gridToHome} ${batteryToHome} ${solarToGrid} ${solarToBattery}
        ${batteryGrid} ${nonFossilToGrid} ${individualFlows}
      `
    );
  }

  private _renderVerticalLayout(data: any): TemplateResult {
    const geo = this._verticalGeometry(data);
    const {
      entities,
      grid,
      grids = [],
      gridSegments,
      solar,
      battery,
      home,
      nonFossil,
      newDur,
      templatesObj,
    } = data;
    const place = (x: number, y: number, content: unknown, labelAbove = false) => html`
      <div
        class="vertical-node"
        style=${`left: ${x - 40}px; top: ${y - 40 - (labelAbove ? geo.labelHeight : 0)}px;`}
      >
        ${content}
      </div>
    `;
    return html`
      <div
        class="flow-wrapper vertical-wrapper ${this._config.no_labels ? "no-labels" : ""}"
        style=${`height: ${geo.scaledHeight}px;`}
      >
        <div
          class="vertical-stage"
          style=${geo.scale !== 1
            ? `width: ${geo.width}px; height: ${geo.height}px; transform: scale(${geo.scale}); transform-origin: top center;`
            : `width: 100%; height: ${geo.height}px;`}
        >
          ${nonFossil.hasPercentage
            ? place(
                geo.isMultiGrid ? geo.nfX : geo.gridX,
                geo.isMultiGrid ? geo.nfY : geo.topY,
                nonFossilElement(this, this._config, {
                  entities,
                  grid,
                  newDur,
                  nonFossil,
                  templatesObj,
                }),
                true
              )
            : nothing}
          ${solar.has
            ? place(
                geo.isMultiGrid && geo.multiSolarX !== undefined ? geo.multiSolarX : geo.cx,
                geo.isMultiGrid ? geo.sourcesRowY : geo.topY,
                solarElement(this, this._config, { entities, solar, templatesObj }),
                true
              )
            : nothing}
          ${geo.isMultiGrid
            ? grids.map((entry: any, idx: number) =>
                place(
                  geo.multiGridXs[idx] ?? geo.cx,
                  geo.sourcesRowY,
                  gridElement(this, this._config, {
                    entities,
                    grid: entry.obj,
                    gridConfig: entry.config,
                    gridIndex: entry.index,
                    templatesObj,
                  })
                )
              )
            : grid.has && grids[0]
              ? place(
                  geo.gridX,
                  geo.midY,
                  gridElement(this, this._config, {
                    entities,
                    grid: grids[0].obj,
                    gridConfig: grids[0].config,
                    gridIndex: grids[0].index,
                    templatesObj,
                  })
                )
              : nothing}
          ${!entities.home?.hide
            ? place(
                geo.cx,
                geo.midY,
                homeElement(this, this._config, {
                  CIRCLE_CIRCUMFERENCE,
                  entities,
                  grid,
                  home,
                  homeBatteryCircumference: data.homeBatteryCircumference,
                  homeGridCircumference: data.homeGridCircumference,
                  homeNonFossilCircumference: data.homeNonFossilCircumference,
                  homeSolarCircumference: data.homeSolarCircumference,
                  homeGlowColor: data.homeGlowColor,
                  gridSegments,
                  newDur,
                  templatesObj,
                  homeUsageToDisplay: data.homeUsageToDisplay,
                  individual: [],
                })
              )
            : nothing}
          ${battery.has
            ? place(
                geo.batteryX,
                geo.midY,
                batteryElement(this, this._config, { battery, entities })
              )
            : nothing}
          ${geo.verticalFloorBands.length > 0
            ? geo.verticalFloorBands.map(
                (band) => html`
                  ${place(
                    band.x,
                    band.y,
                    this._renderGroupNode(
                      band.group,
                      band.kind === "room" ? "room-node" : "floor-node"
                    )
                  )}
                  ${band.roomBands.length > 0
                    ? band.roomBands.map(
                        (rb) => html`
                          ${place(rb.x, rb.y, this._renderGroupNode(rb.group, "room-node"))}
                          ${rb.childNodes.map((child) =>
                            place(
                              child.x,
                              child.y,
                              this._renderIndividualNode(child.ind, child.globalIdx, "bottom")
                            )
                          )}
                        `
                      )
                    : band.childNodes.map((child) =>
                        place(
                          child.x,
                          child.y,
                          this._renderIndividualNode(child.ind, child.globalIdx, "bottom")
                        )
                      )}
                `
              )
            : geo.nodes.map(({ ind, x, y }, idx) =>
                place(x, y, this._renderIndividualNode(ind, idx, "bottom"))
              )}
          ${this._renderVerticalFlows(data, geo)}
        </div>
      </div>
    `;
  }

  private _renderTreeFlows(data: any, layout: TreeLayoutResult) {
    const size = { width: layout.stageWidth, height: layout.height };
    const showDots = checkShouldShowDots(this._config);
    const {
      solar,
      battery,
      grid,
      grids = [],
      nonFossil,
      individualObjs = [],
      floorGroups = [],
      roomGroups = [],
    } = data;
    const homeHidden = !!this._config.entities.home?.hide;
    const totalIndividualConsumption =
      individualObjs.reduce(
        (a: number, b: IndividualObject) => a + (b.has ? Math.abs(b.state || 0) : 0),
        0
      ) || 0;
    const referenceTotalWatts = Math.max(
      grid.state.fromGrid || 0,
      solar.state.total || 0,
      battery.state.fromBattery || 0,
      totalIndividualConsumption,
      1
    );

    const coreFlows = buildTreeCoreFlows(layout);
    const totalActiveGridImport = grids.reduce(
      (s: number, e: any) => s + Math.max(0, e.obj.state.fromGrid ?? 0),
      0
    );

    const nonFossilFlows = grids.map((entry: any, idx: number) => {
      const pts = coreFlows.nonFossilToGrid[idx];
      if (!pts) return nothing;
      const sharePower =
        grids.length <= 1
          ? nonFossil.state.power || 0
          : totalActiveGridImport > 0
            ? (nonFossil.state.power || 0) *
              (Math.max(0, entry.obj.state.fromGrid ?? 0) / totalActiveGridImport)
            : 0;
      return this._renderFlow({
        ...size,
        id: `t-non-fossil-grid-${idx}-${layout.stageWidth}`,
        points: pts,
        radius: 10,
        color: "var(--non-fossil-color)",
        lineClass: `low-carbon ${styleLine(sharePower, this._config)}`,
        watts: sharePower,
        referenceTotalWatts,
        showLine: nonFossil.hasPercentage && grid.has && showLine(this._config, sharePower),
        showDots: showDots && sharePower > 0,
        isCore: true,
        isZero: sharePower <= 0,
      });
    });

    const gridToHomeFlows = grids.map((entry: any, idx: number) => {
      const pts = coreFlows.gridToHome[idx];
      if (!pts) return nothing;
      const power = grids.length <= 1 ? grid.state.toHome || 0 : entry.obj.state.toHome || 0;
      return this._renderFlow({
        ...size,
        id: `t-grid-home-${idx}-${layout.stageWidth}`,
        points: pts,
        radius: 10,
        color: entry.consumptionColor || "var(--energy-grid-consumption-color)",
        lineClass: `grid ${styleLine(power, this._config)}`,
        watts: power,
        referenceTotalWatts,
        showLine: showLine(this._config, power) && !homeHidden,
        showDots: showDots && power > 0,
        isCore: true,
        isZero: power <= 0,
      });
    });

    const solarToHomePower = solar.state.toHome || 0;
    const solarToHome =
      solar.has && coreFlows.solarToHome
        ? this._renderFlow({
            ...size,
            id: `t-solar-home-${layout.stageWidth}`,
            points: coreFlows.solarToHome,
            radius: 10,
            color: "var(--energy-solar-color)",
            lineClass: `solar ${styleLine(solarToHomePower, this._config)}`,
            watts: solarToHomePower,
            referenceTotalWatts,
            showLine: showLine(this._config, solarToHomePower) && !homeHidden,
            showDots: showDots && solarToHomePower > 0,
            isCore: true,
            isZero: solarToHomePower <= 0,
          })
        : nothing;

    const solarToGridFlows = grids.map((entry: any, idx: number) => {
      const pts = coreFlows.solarToGrid[idx];
      if (!pts) return nothing;
      const power = grids.length <= 1 ? solar.state.toGrid || 0 : entry.obj.state.solarToGrid || 0;
      const shouldRender = idx === 0 || power > 0 || (entry.obj.state.toGrid ?? 0) > 0;
      if (!shouldRender) return nothing;
      return this._renderFlow({
        ...size,
        id: `t-solar-grid-${idx}-${layout.stageWidth}`,
        points: pts,
        radius: 10,
        color: "var(--energy-solar-color)",
        lineClass: `solar ${styleLine(power, this._config)}`,
        watts: power,
        referenceTotalWatts,
        showLine: solar.has && grid.has && showLine(this._config, power),
        showDots: showDots && power > 0,
        isCore: true,
        isZero: power <= 0,
      });
    });

    const solarToBatteryPower = solar.state.toBattery || 0;
    const solarToBattery =
      solar.has && battery.has && coreFlows.solarToBattery
        ? this._renderFlow({
            ...size,
            id: `t-solar-battery-${layout.stageWidth}`,
            points: coreFlows.solarToBattery,
            radius: 10,
            color: "var(--energy-solar-color)",
            lineClass: `solar ${styleLine(solarToBatteryPower, this._config)}`,
            watts: solarToBatteryPower,
            referenceTotalWatts,
            showLine: showLine(this._config, solarToBatteryPower),
            showDots: showDots && solarToBatteryPower > 0,
            isCore: true,
            isZero: solarToBatteryPower <= 0,
          })
        : nothing;

    const batteryToHomePower = battery.state.toHome || 0;
    const batteryToHome =
      battery.has && coreFlows.batteryToHome
        ? this._renderFlow({
            ...size,
            id: `t-battery-home-${layout.stageWidth}`,
            points: coreFlows.batteryToHome,
            radius: 10,
            color: "var(--energy-battery-out-color)",
            lineClass: `battery ${styleLine(batteryToHomePower, this._config)}`,
            watts: batteryToHomePower,
            referenceTotalWatts,
            showLine: showLine(this._config, batteryToHomePower) && !homeHidden,
            showDots: showDots && batteryToHomePower > 0,
            isCore: true,
            isZero: batteryToHomePower <= 0,
          })
        : nothing;

    const batteryGridFlows = grids.map((entry: any, idx: number) => {
      const pts = coreFlows.batteryToGrid[idx];
      if (!pts) return nothing;
      const gridToBatPower =
        grids.length <= 1 ? grid.state.toBattery || 0 : entry.obj.state.toBattery || 0;
      const batToGridPower =
        grids.length <= 1 ? battery.state.toGrid || 0 : entry.obj.state.batteryToGrid || 0;
      const power = Math.max(gridToBatPower, batToGridPower);
      const shouldRender = idx === 0 || power > 0;
      if (!shouldRender) return nothing;
      return this._renderFlow({
        ...size,
        id: `t-battery-grid-${idx}-${layout.stageWidth}`,
        points: pts,
        radius: 10,
        color:
          gridToBatPower > batToGridPower
            ? entry.consumptionColor || "var(--energy-grid-consumption-color)"
            : entry.returnColor || "var(--energy-grid-return-color)",
        lineClass: `battery ${styleLine(power, this._config)}`,
        watts: power,
        referenceTotalWatts,
        showLine: battery.has && grid.has && showLine(this._config, power),
        showDots: showDots && power > 0,
        reverse: gridToBatPower > batToGridPower,
        isCore: true,
        isZero: power <= 0,
      });
    });

    const floorFlows = layout.floors.map((fp, idx) => {
      const group: FloorRenderGroup | undefined = floorGroups[idx];
      if (!group) return nothing;
      return this._renderFlow({
        ...size,
        id: `t-floor-${idx}-${layout.stageWidth}`,
        points: buildTreeFloorFlow(fp, layout),
        radius: 10,
        color: group.color,
        lineClass: styleLine(group.watts, this._config),
        watts: group.watts,
        referenceTotalWatts,
        showLine: showLine(this._config, group.watts) && !homeHidden,
        showDots: showDots && group.watts > 0,
        isCore: true,
        isZero: group.watts <= 0,
      });
    });

    const roomFlows = layout.rooms.map((rp, idx) => {
      const group: RoomRenderGroup | undefined = roomGroups[idx];
      if (!group) return nothing;
      return this._renderFlow({
        ...size,
        id: `t-room-${idx}-${layout.stageWidth}`,
        points: buildTreeRoomFlow(rp, layout),
        radius: 10,
        color: group.color,
        lineClass: styleLine(group.watts, this._config),
        watts: group.watts,
        referenceTotalWatts,
        showLine: showLine(this._config, group.watts) && !homeHidden,
        showDots: showDots && group.watts > 0,
        isCore: true,
        isZero: group.watts <= 0,
      });
    });

    const individualFlows = layout.individuals.map((placement) => {
      const ind: IndividualObject | undefined = individualObjs[placement.index];
      if (!ind || !ind.has) return nothing;
      const fixedDuration =
        typeof ind?.field?.calculate_flow_rate === "number" ||
        ind?.field?.calculate_flow_rate === false
          ? ind.field.calculate_flow_rate
          : undefined;
      return this._renderFlow({
        ...size,
        id: `t-individual-${placement.index}-${layout.stageWidth}`,
        points: buildTreeDeviceFlow(placement),
        radius: 8,
        color: this._resolveIndividualColor(ind, placement.index, "bottom"),
        lineClass: styleLine(Math.abs(ind.state || 0), this._config),
        watts: Math.abs(ind.state || 0),
        referenceTotalWatts,
        fixedDuration,
        showLine: showLine(this._config, Math.abs(ind.state || 0)),
        showDots: showDots && this._isIndividualFlowing(ind),
        reverse: ind.invertAnimation,
        isCore: false,
      });
    });

    const flowRateKey = `${this._config.min_flow_rate}-${this._config.max_flow_rate}`.replace(
      /\./g,
      "_"
    );

    return keyed(
      `${layout.stageWidth}-${layout.height}-${layout.scale}-${flowRateKey}`,
      html`
        ${nonFossilFlows} ${gridToHomeFlows} ${solarToHome} ${solarToGridFlows} ${solarToBattery}
        ${batteryToHome} ${batteryGridFlows} ${floorFlows} ${roomFlows} ${individualFlows}
      `
    );
  }

  private _renderTreeLayout(data: any): TemplateResult {
    const {
      entities,
      grid,
      grids = [],
      gridSegments,
      solar,
      battery,
      home,
      nonFossil,
      individualObjs = [],
      floorGroups = [],
      roomGroups = [],
      newDur,
      templatesObj,
    } = data;

    if (floorGroups.length === 0 && roomGroups.length === 0) {
      return this._renderVerticalLayout(data);
    }

    const layout = computeTreeLayout({
      width: this._width || 470,
      hasNonFossil: !!nonFossil.hasPercentage,
      gridCount: grids.length,
      hasHome: !entities.home?.hide,
      hasBattery: !!battery.has,
      hasSolar: !!solar.has,
      noLabels: !!this._config.no_labels,
      scaleToFit: this._getEffectiveScaleToFit(),
      cardScale: this._getEffectiveCardScale(),
      floors:
        floorGroups.length > 0
          ? floorGroups.map((g: FloorRenderGroup) => ({
              id: g.id,
              deviceCount: g.children.length,
              rooms: g.rooms?.map((r) => ({ id: r.id, deviceCount: r.children.length })),
            }))
          : undefined,
      rooms:
        floorGroups.length === 0 && roomGroups.length > 0
          ? roomGroups.map((r: RoomRenderGroup) => ({
              id: r.id,
              deviceCount: r.children.length,
            }))
          : undefined,
    });

    const place = (x: number, y: number, content: unknown, labelAbove = false) => html`
      <div
        class="vertical-node"
        style=${`left: ${x - 40}px; top: ${y - 40 - (labelAbove ? layout.labelHeight : 0)}px;`}
      >
        ${content}
      </div>
    `;

    const stageStyle =
      layout.scale !== 1
        ? `width: ${layout.stageWidth}px; height: ${layout.height}px; transform: translateX(${layout.offsetX}px) scale(${layout.scale}); transform-origin: top left;`
        : `width: ${layout.stageWidth}px; height: ${layout.height}px; margin-left: ${layout.offsetX}px;`;
    this._lastRenderedScale = layout.scale;

    return html`
      <div
        class="flow-wrapper vertical-wrapper ${this._config.no_labels ? "no-labels" : ""}"
        style=${`height: ${layout.scaledHeight}px;${layout.needsHorizontalScroll ? " overflow-x: auto; overflow-y: hidden;" : ""}`}
      >
        <div class="vertical-stage" style=${stageStyle}>
          ${layout.core.nonFossil
            ? place(
                layout.core.nonFossil.x,
                layout.core.nonFossil.y,
                nonFossilElement(this, this._config, {
                  entities,
                  grid,
                  newDur,
                  nonFossil,
                  templatesObj,
                }),
                true
              )
            : nothing}
          ${layout.core.solar
            ? place(
                layout.core.solar.x,
                layout.core.solar.y,
                solarElement(this, this._config, { entities, solar, templatesObj }),
                true
              )
            : nothing}
          ${layout.core.grids.map((pt, idx) => {
            const entry = grids[idx];
            if (!entry) return nothing;
            return place(
              pt.x,
              pt.y,
              gridElement(this, this._config, {
                entities,
                grid: entry.obj,
                gridConfig: entry.config,
                gridIndex: entry.index,
                templatesObj,
              })
            );
          })}
          ${layout.core.home
            ? place(
                layout.core.home.x,
                layout.core.home.y,
                homeElement(this, this._config, {
                  CIRCLE_CIRCUMFERENCE,
                  entities,
                  grid,
                  home,
                  homeBatteryCircumference: data.homeBatteryCircumference,
                  homeGridCircumference: data.homeGridCircumference,
                  homeNonFossilCircumference: data.homeNonFossilCircumference,
                  homeSolarCircumference: data.homeSolarCircumference,
                  homeGlowColor: data.homeGlowColor,
                  gridSegments,
                  newDur,
                  templatesObj,
                  homeUsageToDisplay: data.homeUsageToDisplay,
                  individual: [],
                })
              )
            : nothing}
          ${layout.core.battery
            ? place(
                layout.core.battery.x,
                layout.core.battery.y,
                batteryElement(this, this._config, { battery, entities })
              )
            : nothing}
          ${layout.floors.map((fp, idx) => {
            const group = floorGroups[idx];
            if (!group) return nothing;
            return place(fp.x, fp.y, this._renderGroupNode(group, "floor-node"));
          })}
          ${layout.rooms.map((rp, idx) => {
            const group = roomGroups[idx];
            if (!group) return nothing;
            return place(rp.x, rp.y, this._renderGroupNode(group, "room-node"));
          })}
          ${layout.individuals.map((placement) => {
            const ind = individualObjs[placement.index];
            if (!ind) return nothing;
            return place(
              placement.x,
              placement.y,
              this._renderIndividualNode(ind, placement.index, "bottom")
            );
          })}
          ${this._renderTreeFlows(data, layout)}
        </div>
      </div>
    `;
  }
  private _renderPositionedNode(
    placement: NodePlacement,
    content: unknown,
    extraClass = ""
  ): TemplateResult | typeof nothing {
    if (!content || content === nothing) return nothing;
    const labelH = this._config.no_labels ? 0 : LABEL_HEIGHT;
    const top =
      placement.labelPosition === "top"
        ? placement.cy - CIRCLE_RADIUS - labelH
        : placement.cy - CIRCLE_RADIUS;
    const left = placement.cx - CIRCLE_RADIUS;
    return html`
      <div class="flow-node ${extraClass}" style=${`left: ${left}px; top: ${top}px;`}>
        ${content}
      </div>
    `;
  }

  private _renderCoreFlowSvg(opts: {
    svgId: string;
    pathId: string;
    pathD?: string;
    show: boolean;
    showDot: boolean;
    dur: number;
    cssClass: string;
    strokeColor: string;
    width: number;
    height: number;
    pathExtraClass?: string;
    reverse?: boolean;
    isZero?: boolean;
  }): TemplateResult | typeof nothing {
    if (!opts.show || !opts.pathD) return nothing;
    const strokeW = opts.isZero ? 1.5 : 2.5;
    const isGlowActive =
      !opts.isZero &&
      this._config.enable_glow_master !== false &&
      this._config.glow_master_toggle !== false;
    const pathGlowFilter = isGlowActive ? `filter: drop-shadow(0 0 4px ${opts.strokeColor});` : "";
    const dotGlowFilter = isGlowActive ? `filter: drop-shadow(0 0 5px ${opts.strokeColor});` : "";
    const dot = opts.showDot
      ? svg`
        <circle
          cx="0"
          cy="0"
          r="4.2"
          class="${opts.cssClass}"
          style=${`fill: ${opts.strokeColor}; stroke: ${opts.strokeColor}; stroke-width: 1.5; ${dotGlowFilter} display: block !important; visibility: visible !important; opacity: 1 !important;`}
          vector-effect="non-scaling-stroke"
        >
          ${
            opts.reverse
              ? svg`
                <animateMotion
                  dur="${opts.dur}s"
                  repeatCount="indefinite"
                  calcMode="linear"
                  keyPoints="1;0"
                  keyTimes="0;1"
                >
                  <mpath href="#${opts.pathId}" xlink:href="#${opts.pathId}" />
                </animateMotion>
              `
              : svg`
                <animateMotion dur="${opts.dur}s" repeatCount="indefinite" calcMode="paced">
                  <mpath href="#${opts.pathId}" xlink:href="#${opts.pathId}" />
                </animateMotion>
              `
          }
        </circle>
      `
      : nothing;

    return svg`
      <svg
        id="${opts.svgId}"
        class="bezier-lines-svg flow-lines-svg"
        viewBox="0 0 ${opts.width} ${opts.height}"
        preserveAspectRatio="none"
        width="100%"
        height="100%"
      >
        <path
          id="${opts.pathId}"
          d="${opts.pathD}"
          style=${`stroke: ${opts.strokeColor}; stroke-width: ${strokeW}; stroke-linecap: round; fill: none; ${pathGlowFilter}`}
          class="${opts.cssClass} ${opts.pathExtraClass ?? ""}"
          vector-effect="non-scaling-stroke"
        />
        ${dot}
      </svg>
    `;
  }

  private _renderCompactSplines(data: any, layout: CompactLayoutResult): unknown {
    const coreGeoms = buildCoreFlowGeometries(layout);
    const width = layout.stageWidth;
    const { height } = layout;
    const layoutKey = `${width}-${height}-${layout.scale}-${layout.individuals.length}-${layout.core.grids.length}-${layout.floors.length}-${layout.rooms.length}`;
    const flowRateKey = `${this._config.min_flow_rate}-${this._config.max_flow_rate}`.replace(
      /\./g,
      "_"
    );
    const showDots = checkShouldShowDots(this._config);
    const floorGroups: FloorRenderGroup[] = data.floorGroups || [];
    const roomGroups: RoomRenderGroup[] = data.roomGroups || [];
    const totalIndividualConsumption =
      data.individualObjs?.reduce(
        (a: number, b: IndividualObject) => a + (b.has ? b.state || 0 : 0),
        0
      ) || 0;
    const referenceTotalWatts = Math.max(
      data.grid.state.fromGrid || 0,
      data.solar.state.total || 0,
      data.battery.state.fromBattery || 0,
      totalIndividualConsumption,
      1
    );
    const velDur = (pathLength: number | undefined, watts: number, fixed?: number | false) =>
      computeVelocityDuration({
        pathLength: pathLength ?? 0,
        watts,
        referenceTotalWatts,
        minFlowRate: this._config.min_flow_rate,
        maxFlowRate: this._config.max_flow_rate,
        fixedDuration: fixed,
      });

    const grids: Array<{
      config: Grid;
      index: number;
      obj: GridObject;
      consumptionColor: string;
      returnColor: string;
    }> = data.grids || [];
    const totalActiveGridImport = grids.reduce(
      (s, e) => s + Math.max(0, e.obj.state.fromGrid ?? 0),
      0
    );
    const solarToHomePower = data.solar.state.toHome || 0;
    const batteryToHomePower = data.battery.state.toHome || 0;
    const solarToBatteryPower = data.solar.state.toBattery || 0;

    return keyed(
      `${layoutKey}-${flowRateKey}`,
      html`
        ${this._renderCoreFlowSvg({
          svgId: "solar-home-flow",
          pathId: `solar-home-flow-line-${layoutKey}`,
          pathD: coreGeoms.solarToHome?.d,
          show:
            data.solar.has &&
            showLine(this._config, solarToHomePower) &&
            !this._config.entities.home?.hide,
          showDot: showDots && solarToHomePower > 0,
          dur: velDur(coreGeoms.solarToHome?.length, solarToHomePower),
          cssClass: "solar",
          strokeColor: "var(--energy-solar-color)",
          width,
          height,
          pathExtraClass: styleLine(solarToHomePower, this._config),
          isZero: solarToHomePower <= 0,
        })}
        ${this._renderCoreFlowSvg({
          svgId: "battery-home-flow",
          pathId: `battery-home-flow-line-${layoutKey}`,
          pathD: coreGeoms.batteryToHome?.d,
          show:
            data.battery.has &&
            showLine(this._config, batteryToHomePower) &&
            !this._config.entities.home?.hide,
          showDot: showDots && batteryToHomePower > 0,
          dur: velDur(coreGeoms.batteryToHome?.length, batteryToHomePower),
          cssClass: "battery",
          strokeColor: "var(--energy-battery-out-color)",
          width,
          height,
          pathExtraClass: styleLine(batteryToHomePower, this._config),
          isZero: batteryToHomePower <= 0,
        })}
        ${grids.map((entry, idx) => {
          const geom = coreGeoms.gridToHomeList[idx];
          const gridToHomePower = entry.obj.state.toHome || 0;
          return this._renderCoreFlowSvg({
            svgId: idx === 0 ? "grid-home-flow" : `grid-home-flow-${idx}`,
            pathId: `grid-home-flow-line-${idx}-${layoutKey}`,
            pathD: geom?.d,
            show: showLine(this._config, gridToHomePower) && !this._config.entities.home?.hide,
            showDot: showDots && gridToHomePower > 0,
            dur: velDur(geom?.length, gridToHomePower),
            cssClass: "grid",
            strokeColor: entry.consumptionColor || "var(--energy-grid-consumption-color)",
            width,
            height,
            pathExtraClass: styleLine(gridToHomePower, this._config),
            isZero: gridToHomePower <= 0,
          });
        })}
        ${grids.map((entry, idx) => {
          const geom = coreGeoms.solarToGridList[idx];
          const solarToGridPower =
            grids.length <= 1 ? data.solar.state.toGrid || 0 : entry.obj.state.solarToGrid || 0;
          const shouldRender =
            idx === 0 || solarToGridPower > 0 || (entry.obj.state.toGrid ?? 0) > 0;
          if (!shouldRender) return nothing;
          return this._renderCoreFlowSvg({
            svgId: idx === 0 ? "solar-grid-flow" : `solar-grid-flow-${idx}`,
            pathId: `solar-grid-flow-line-${idx}-${layoutKey}`,
            pathD: geom?.d,
            show: data.solar.has && showLine(this._config, solarToGridPower) && data.grid.has,
            showDot: showDots && solarToGridPower > 0,
            dur: velDur(geom?.length, solarToGridPower),
            cssClass: "solar",
            strokeColor: "var(--energy-solar-color)",
            width,
            height,
            pathExtraClass: styleLine(solarToGridPower, this._config),
            isZero: solarToGridPower <= 0,
          });
        })}
        ${grids.map((entry, idx) => {
          const geom = coreGeoms.batteryToGridList[idx];
          const gridToBatPower =
            grids.length <= 1 ? data.grid.state.toBattery || 0 : entry.obj.state.toBattery || 0;
          const batToGridPower =
            grids.length <= 1 ? data.battery.state.toGrid || 0 : entry.obj.state.batteryToGrid || 0;
          const batteryGridPower = Math.max(gridToBatPower, batToGridPower);
          const shouldRender = idx === 0 || batteryGridPower > 0;
          if (!shouldRender) return nothing;
          return this._renderCoreFlowSvg({
            svgId: idx === 0 ? "battery-grid-flow" : `battery-grid-flow-${idx}`,
            pathId: `battery-grid-flow-line-${idx}-${layoutKey}`,
            pathD: geom?.d,
            show: data.battery.has && showLine(this._config, batteryGridPower) && data.grid.has,
            showDot: showDots && batteryGridPower > 0,
            dur: velDur(geom?.length, batteryGridPower),
            cssClass: "battery",
            strokeColor:
              gridToBatPower > batToGridPower
                ? entry.consumptionColor || "var(--energy-grid-consumption-color)"
                : entry.returnColor || "var(--energy-grid-return-color)",
            width,
            height,
            pathExtraClass: styleLine(batteryGridPower, this._config),
            reverse: gridToBatPower > batToGridPower,
            isZero: batteryGridPower <= 0,
          });
        })}
        ${this._renderCoreFlowSvg({
          svgId: "solar-battery-flow",
          pathId: `solar-battery-flow-line-${layoutKey}`,
          pathD: coreGeoms.solarToBattery?.d,
          show: data.solar.has && showLine(this._config, solarToBatteryPower) && data.battery.has,
          showDot: showDots && solarToBatteryPower > 0,
          dur: velDur(coreGeoms.solarToBattery?.length, solarToBatteryPower),
          cssClass: "solar",
          strokeColor: "var(--energy-solar-color)",
          width,
          height,
          pathExtraClass: styleLine(solarToBatteryPower, this._config),
          isZero: solarToBatteryPower <= 0,
        })}
        ${grids.map((entry, idx) => {
          const geom = coreGeoms.nonFossilToGridList[idx];
          const sharePower =
            grids.length <= 1
              ? data.nonFossil.state.power || 0
              : totalActiveGridImport > 0
                ? (data.nonFossil.state.power || 0) *
                  (Math.max(0, entry.obj.state.fromGrid ?? 0) / totalActiveGridImport)
                : 0;
          return this._renderCoreFlowSvg({
            svgId: idx === 0 ? "non-fossil-grid-flow" : `non-fossil-grid-flow-${idx}`,
            pathId: `non-fossil-grid-flow-line-${idx}-${layoutKey}`,
            pathD: geom?.d,
            show:
              data.nonFossil.hasPercentage && showLine(this._config, sharePower) && data.grid.has,
            showDot: showDots && sharePower > 0,
            dur: velDur(geom?.length, sharePower),
            cssClass: "low-carbon",
            strokeColor: "var(--non-fossil-color)",
            width,
            height,
            pathExtraClass: styleLine(sharePower, this._config),
            isZero: sharePower <= 0,
          });
        })}
        ${layout.floors.map((fp, idx) => {
          const group = floorGroups[idx];
          if (!group) return nothing;
          const geom = buildFloorFlowGeometry(fp, layout);
          return this._renderCoreFlowSvg({
            svgId: `floor-flow-${idx}`,
            pathId: `floor-flow-line-${idx}-${layoutKey}`,
            pathD: geom.d,
            show: showLine(this._config, group.watts) && !this._config.entities.home?.hide,
            showDot: showDots && group.watts > 0,
            dur: velDur(geom.length, group.watts),
            cssClass: "floor-flow",
            strokeColor: group.color,
            width,
            height,
            pathExtraClass: styleLine(group.watts, this._config),
            isZero: group.watts <= 0,
          });
        })}
        ${layout.rooms.map((rp, idx) => {
          const group = roomGroups[idx];
          if (!group) return nothing;
          const geom = buildRoomFlowGeometry(rp, layout);
          return this._renderCoreFlowSvg({
            svgId: `room-flow-${idx}`,
            pathId: `room-flow-line-${idx}-${layoutKey}`,
            pathD: geom.d,
            show: showLine(this._config, group.watts) && !this._config.entities.home?.hide,
            showDot: showDots && group.watts > 0,
            dur: velDur(geom.length, group.watts),
            cssClass: "room-flow",
            strokeColor: group.color,
            width,
            height,
            pathExtraClass: styleLine(group.watts, this._config),
            isZero: group.watts <= 0,
          });
        })}
        ${layout.individuals.length > 0
          ? svg`
              <svg
                id="individual-flows-svg"
                class="bezier-lines-svg"
                viewBox="0 0 ${width} ${height}"
                preserveAspectRatio="none"
                width="100%"
                height="100%"
              >
                ${layout.individuals.map((placement: IndividualPlacement) => {
                  const ind: IndividualObject | undefined = data.individualObjs[placement.index];
                  if (!ind || !ind.has) return nothing;
                  const geom = buildIndividualSplineGeometry(placement, layout, !!data.solar.has);
                  if (!geom.d || !showLine(this._config, Math.abs(ind.state || 0))) return nothing;

                  const pathId = `compact-ind-${placement.index}-${layoutKey}`;
                  const isFlowing = Boolean(
                    ind.state && ind.state >= (ind.displayZeroTolerance ?? 0)
                  );
                  const fixedRate =
                    typeof ind?.field?.calculate_flow_rate === "number" ||
                    ind?.field?.calculate_flow_rate === false
                      ? ind.field.calculate_flow_rate
                      : undefined;
                  const duration = velDur(geom.length, ind.state ?? 0, fixedRate);
                  const sideKey = placement.labelPosition === "bottom" ? "bottom" : "right";
                  const color = this._resolveIndividualColor(ind, placement.index, sideKey);

                  const dot =
                    showDots && isFlowing
                      ? ind.invertAnimation
                        ? svg`
                            <circle
                              cx="0"
                              cy="0"
                              r="3.2"
                              style="fill: ${color}; stroke: ${color}; stroke-width: 1.5; display: block !important; visibility: visible !important; opacity: 1 !important;"
                              vector-effect="non-scaling-stroke"
                            >
                              <animateMotion
                                dur="${duration}s"
                                repeatCount="indefinite"
                                calcMode="linear"
                                keyPoints="1;0"
                                keyTimes="0;1"
                              >
                                <mpath href="#${pathId}" xlink:href="#${pathId}" />
                              </animateMotion>
                            </circle>
                          `
                        : svg`
                            <circle
                              cx="0"
                              cy="0"
                              r="3.2"
                              style="fill: ${color}; stroke: ${color}; stroke-width: 1.5; display: block !important; visibility: visible !important; opacity: 1 !important;"
                              vector-effect="non-scaling-stroke"
                            >
                              <animateMotion dur="${duration}s" repeatCount="indefinite" calcMode="paced">
                                <mpath href="#${pathId}" xlink:href="#${pathId}" />
                              </animateMotion>
                            </circle>
                          `
                      : nothing;

                  return svg`
                    <path
                      id="${pathId}"
                      d="${geom.d}"
                      style=${`stroke: ${color}; stroke-width: 1.25; stroke-opacity: 0.72; stroke-linecap: round; fill: none;`}
                      class="${styleLine(Math.abs(ind.state || 0), this._config)}"
                      vector-effect="non-scaling-stroke"
                    />
                    ${dot}
                  `;
                })}
              </svg>
            `
          : nothing}
      `
    );
  }

  private _renderHorizontalLayout(data: any): TemplateResult {
    const {
      entities,
      grid,
      grids = [],
      gridSegments,
      solar,
      battery,
      home,
      nonFossil,
      individualObjs,
      floorGroups = [],
      roomGroups = [],
      newDur,
      templatesObj,
      homeBatteryCircumference,
      homeGridCircumference,
      homeNonFossilCircumference,
      homeSolarCircumference,
      homeUsageToDisplay,
    } = data as any;

    const compactLayout = computeCompactLayout({
      width: this._width || 470,
      hasNonFossil: !!nonFossil.hasPercentage,
      hasGrid: !!grid.has,
      gridCount: grids.length,
      hasHome: !entities.home?.hide,
      hasBattery: !!battery.has,
      hasSolar: !!solar.has,
      individualCount: individualObjs.length,
      noLabels: !!this._config.no_labels,
      maxDevicesPerRow: this._config.max_devices_per_row,
      scaleToFit: this._getEffectiveScaleToFit(),
      cardScale: this._getEffectiveCardScale(),
      floors:
        floorGroups.length > 0
          ? floorGroups.map((g: FloorRenderGroup) => ({
              id: g.id,
              deviceCount: g.children.length,
              rooms: g.rooms?.map((r) => ({ id: r.id, deviceCount: r.children.length })),
            }))
          : undefined,
      rooms:
        floorGroups.length === 0 && roomGroups.length > 0
          ? roomGroups.map((r: RoomRenderGroup) => ({
              id: r.id,
              deviceCount: r.children.length,
            }))
          : undefined,
    });

    const stageStyle =
      compactLayout.scale !== 1
        ? `width: ${compactLayout.stageWidth}px; height: ${compactLayout.height}px; transform: translateX(${compactLayout.offsetX}px) scale(${compactLayout.scale}); transform-origin: top left;`
        : `width: ${compactLayout.stageWidth}px; height: ${compactLayout.height}px; margin-left: ${compactLayout.offsetX}px;`;
    this._lastRenderedScale = compactLayout.scale;

    return html`
      <div
        class="compact-flow-canvas ${this._config.no_labels ? "no-labels" : ""}"
        style=${`height: ${compactLayout.scaledHeight}px;`}
      >
        <div class="compact-flow-stage" style=${stageStyle}>
          ${compactLayout.core.nonFossil
            ? this._renderPositionedNode(
                compactLayout.core.nonFossil,
                nonFossilElement(this, this._config, {
                  entities,
                  grid,
                  newDur,
                  nonFossil,
                  templatesObj,
                }),
                "core-node"
              )
            : nothing}
          ${compactLayout.core.grids.map((placement, idx) => {
            const entry = grids[idx];
            if (!entry) return nothing;
            return this._renderPositionedNode(
              placement,
              gridElement(this, this._config, {
                entities,
                grid: entry.obj,
                gridConfig: entry.config,
                gridIndex: entry.index,
                templatesObj,
              }),
              "core-node"
            );
          })}
          ${compactLayout.core.home
            ? this._renderPositionedNode(
                compactLayout.core.home,
                homeElement(this, this._config, {
                  CIRCLE_CIRCUMFERENCE,
                  entities,
                  grid,
                  home,
                  homeBatteryCircumference,
                  homeGridCircumference,
                  homeNonFossilCircumference,
                  homeSolarCircumference,
                  homeGlowColor: data.homeGlowColor,
                  gridSegments,
                  newDur,
                  templatesObj,
                  homeUsageToDisplay,
                  individual: [],
                }),
                "core-node"
              )
            : nothing}
          ${compactLayout.core.battery
            ? this._renderPositionedNode(
                compactLayout.core.battery,
                batteryElement(this, this._config, { battery, entities }),
                "core-node"
              )
            : nothing}
          ${compactLayout.core.solar
            ? this._renderPositionedNode(
                compactLayout.core.solar,
                solarElement(this, this._config, { entities, solar, templatesObj }),
                "core-node"
              )
            : nothing}
          ${compactLayout.floors.map((fp, idx) => {
            const group = floorGroups[idx];
            if (!group) return nothing;
            return this._renderPositionedNode(
              fp,
              this._renderGroupNode(group, "floor-node"),
              "floor-node"
            );
          })}
          ${compactLayout.rooms.map((rp, idx) => {
            const group = roomGroups[idx];
            if (!group) return nothing;
            return this._renderPositionedNode(
              rp,
              this._renderGroupNode(group, "room-node"),
              "room-node"
            );
          })}
          ${compactLayout.individuals.map((placement) => {
            const ind = individualObjs[placement.index];
            if (!ind) return nothing;
            return this._renderPositionedNode(
              placement,
              this._renderIndividualNode(
                ind,
                placement.index,
                placement.labelPosition === "bottom" ? "bottom" : "right"
              ),
              "individual-node"
            );
          })}
          ${this._renderCompactSplines(data, compactLayout)}
        </div>
      </div>
    `;
  }

  private _renderControlsBar(): TemplateResult {
    const effectiveLayout = this._getEffectiveLayout();
    const floorsOn = this._getEffectiveFloorsEnabled();
    const roomsOn = this._getEffectiveRoomsEnabled();
    const hasAnyFloors =
      (this._config.entities?.floors?.selected_floors?.length ?? 0) > 0 ||
      Object.keys(this._getMergedFloorsMap()).length > 0;
    const hasAnyRooms =
      (this._config.entities?.rooms?.selected_rooms?.length ?? 0) > 0 ||
      Object.keys(this._getMergedAreasMap()).length > 0;

    const layouts: Array<{
      id: "left-to-right" | "top-to-bottom" | "tree";
      icon: string;
      label: string;
      title: string;
    }> = [
      { id: "left-to-right", icon: "mdi:arrow-right", label: "L→R", title: "Left to right" },
      { id: "top-to-bottom", icon: "mdi:arrow-down", label: "T→B", title: "Top to bottom" },
      {
        id: "tree",
        icon: "mdi:sitemap",
        label: "Tree",
        title: "Tree (inputs top-down, floors/rooms across, devices down)",
      },
    ];

    const effectiveScaleToFit = this._getEffectiveScaleToFit();
    const effectiveCardScale = this._getEffectiveCardScale();
    const hasManualScale =
      typeof effectiveCardScale === "number" &&
      Number.isFinite(effectiveCardScale) &&
      effectiveCardScale > 0;
    const zoomOn = effectiveScaleToFit || hasManualScale;
    const sliderValue = hasManualScale
      ? Math.max(50, Math.min(200, Math.round(effectiveCardScale)))
      : zoomOn
        ? Math.max(50, Math.min(200, Math.round(this._lastRenderedScale * 100)))
        : 100;
    const zoomValueLabel = hasManualScale ? `${sliderValue}%` : zoomOn ? "Auto" : "100%";

    return html`
      <div class="pfc-controls-bar">
        <div class="pfc-segmented" role="group" aria-label="Layout orientation">
          ${layouts.map(
            (opt) => html`
              <button
                type="button"
                class="pfc-seg-btn ${effectiveLayout === opt.id ? "active" : ""}"
                data-layout=${opt.id}
                aria-pressed=${String(effectiveLayout === opt.id)}
                title=${opt.title}
                @click=${() => {
                  this._layoutOverride = opt.id;
                }}
              >
                <ha-icon .icon=${opt.icon}></ha-icon>
                <span>${opt.label}</span>
              </button>
            `
          )}
        </div>
        <button
          type="button"
          class="pfc-toggle-btn ${floorsOn ? "active" : ""}"
          data-control="floors"
          aria-pressed=${String(floorsOn)}
          ?disabled=${this._registriesLoaded && !hasAnyFloors}
          title=${this._registriesLoaded && !hasAnyFloors
            ? "No Home Assistant floors found"
            : "Toggle grouping by floor"}
          @click=${() => {
            this._floorsEnabledOverride = !floorsOn;
            void this._loadRegistriesIfNeeded();
            this._runAutoDiscovery();
          }}
        >
          <ha-icon icon="mdi:layers-triple"></ha-icon>
          <span>Floors</span>
        </button>
        <button
          type="button"
          class="pfc-toggle-btn ${roomsOn ? "active" : ""}"
          data-control="rooms"
          aria-pressed=${String(roomsOn)}
          ?disabled=${this._registriesLoaded && !hasAnyRooms}
          title=${this._registriesLoaded && !hasAnyRooms
            ? "No Home Assistant areas found"
            : "Toggle grouping by room"}
          @click=${() => {
            this._roomsEnabledOverride = !roomsOn;
            void this._loadRegistriesIfNeeded();
            this._runAutoDiscovery();
          }}
        >
          <ha-icon icon="mdi:door-open"></ha-icon>
          <span>Rooms</span>
        </button>
        <div class="pfc-zoom-group ${zoomOn ? "active" : ""}">
          <button
            type="button"
            class="pfc-zoom-btn ${zoomOn ? "active" : ""}"
            data-control="zoom"
            aria-pressed=${String(zoomOn)}
            title=${zoomOn ? "Turn off auto-zoom (reset to 100%)" : "Enable auto-fit zoom"}
            @click=${() => {
              if (zoomOn) {
                this._scaleToFitOverride = false;
                this._cardScaleOverride = null;
              } else {
                this._scaleToFitOverride = true;
                this._cardScaleOverride = null;
              }
            }}
          >
            <ha-icon .icon=${zoomOn ? "mdi:magnify" : "mdi:magnify-remove-outline"}></ha-icon>
            <span>Zoom</span>
          </button>
          <input
            type="range"
            class="pfc-zoom-slider"
            data-control="zoom-slider"
            min="50"
            max="200"
            step="5"
            aria-label="Zoom scale percentage"
            title="Adjust card zoom (%)"
            .value=${String(sliderValue)}
            @input=${(e: Event) => {
              const val = Number((e.target as HTMLInputElement).value);
              if (Number.isFinite(val)) {
                this._scaleToFitOverride = true;
                this._cardScaleOverride = val;
              }
            }}
          />
          <span class="pfc-zoom-value">${zoomValueLabel}</span>
        </div>
      </div>
    `;
  }

  protected render(): TemplateResult | typeof nothing {
    if (!this._config || !this.hass) {
      return nothing;
    }
    const data = this._renderData ?? this._computeRenderData();
    const effectiveLayout = this._getEffectiveLayout();
    const isTree = effectiveLayout === "tree";
    const isVertical = effectiveLayout === "top-to-bottom";
    const flowContent = isTree
      ? this._renderTreeLayout(data)
      : isVertical
        ? this._renderVerticalLayout(data)
        : this._renderHorizontalLayout(data);

    return html`
      <svg style="position: absolute; width: 0; height: 0;">
        <defs>
          <filter id="glass-shadow" x="-20%" y="-20%" width="140%" height="140%">
            <feDropShadow
              dx="0"
              dy="1.5"
              stdDeviation="2.5"
              flood-opacity="0.12"
              flood-color="#000"
            />
          </filter>
        </defs>
      </svg>
      <ha-card
        .header=${this._config.title}
        class=${this._config.full_size ? "full-size" : ""}
        style=${this._config.style_ha_card ? this._config.style_ha_card : ""}
      >
        <div
          class="card-content ${this._config.full_size ? "full-size" : ""} ${this._config.no_labels
            ? "no-labels"
            : ""}"
          id="power-flow-card-extended"
          style=${this._config.style_card_content ? this._config.style_card_content : ""}
        >
          ${this._config.show_controls !== false ? this._renderControlsBar() : nothing}
          ${flowContent}
        </div>
        ${dashboardLinkElement(this._config, this.hass)}
      </ha-card>
    `;
  }

  protected updated(changedProps: PropertyValues): void {
    super.updated(changedProps);
    if (!this._config || !this.hass) {
      return;
    }

    if (!this._registriesLoaded) {
      void this._loadRegistriesIfNeeded();
    }

    const elem = this.shadowRoot?.querySelector(
      ".compact-flow-canvas, .vertical-wrapper"
    ) as HTMLElement | null;
    if (elem) {
      if (!this._resizeObserver) {
        this._resizeObserver = new ResizeObserver((entries) => {
          const entry = entries[0];
          if (!entry) return;
          const width = Math.round(entry.contentRect.width);
          // Round to nearest 10px to prevent sub-pixel layout oscillation from resetting animations
          const roundedWidth = Math.max(240, Math.round(width / 10) * 10);
          if (roundedWidth !== this._width) {
            this._width = roundedWidth;
            if (this._config.entities?.individual_auto_discovery?.auto_fit_devices) {
              this._runAutoDiscovery();
            }
          }
        });
      }
      if (this._observedWrapper !== elem) {
        if (this._observedWrapper) this._resizeObserver.unobserve(this._observedWrapper);
        this._resizeObserver.observe(elem);
        this._observedWrapper = elem;
      }
      const width = Math.round(elem.getBoundingClientRect().width);
      if (width > 0) {
        const roundedWidth = Math.max(240, Math.round(width / 10) * 10);
        if (roundedWidth !== this._width) {
          this._width = roundedWidth;
          if (this._config.entities?.individual_auto_discovery?.auto_fit_devices) {
            this._runAutoDiscovery();
          }
        }
      }
    }

    this._preserveDotPhases();
    this._tryConnectAll();
  }
  protected willUpdate(changedProps: PropertyValues): void {
    super.willUpdate(changedProps);
    if (!this._config || !this.hass) {
      return;
    }
    if (changedProps.has("_config")) {
      this._startAutoDiscovery();
    }
    if (changedProps.has("_floorsEnabledOverride") || changedProps.has("_roomsEnabledOverride")) {
      void this._loadRegistriesIfNeeded();
      this._runAutoDiscovery();
    }
    if (
      this._config.entities?.individual_auto_discovery?.enable &&
      this._autoDiscoveredEntityIds.length === 0
    ) {
      this._runAutoDiscovery();
    }
    if (
      changedProps.has("hass") ||
      changedProps.has("_config") ||
      changedProps.has("_templateResults") ||
      changedProps.has("_width") ||
      changedProps.has("_autoDiscoveredEntityIds") ||
      changedProps.has("_layoutOverride") ||
      changedProps.has("_floorsEnabledOverride") ||
      changedProps.has("_roomsEnabledOverride") ||
      this._renderData === undefined
    ) {
      this.style.setProperty(
        "--clickable-cursor",
        this._config.clickable_entities !== false ? "pointer" : "default"
      );
      this._renderData = this._computeRenderData();
    }
  }

  private _resolveGridCssColor(value: unknown, fallback: string): string {
    if (typeof value === "string" && value.trim()) return value;
    if (Array.isArray(value)) return convertColorListToHex(value as number[]) || fallback;
    return fallback;
  }

  private _computeRenderData() {
    const { entities } = this._config;
    const initialNumericState = null as null | number;
    const localizedGrid = this.hass.localize(
      "ui.panel.lovelace.cards.energy.energy_distribution.grid"
    );
    const configuredGrids = normalizeGridConfigs(entities.grid).filter((g) => Boolean(g?.entity));
    const allGridEntries = configuredGrids.map((gCfg, index) => {
      const rawFrom = getSingleGridConsumptionState(this.hass, gCfg);
      const rawTo = getSingleGridProductionState(this.hass, gCfg);
      let fromVal =
        rawFrom !== null ? adjustZeroTolerance(rawFrom, gCfg.display_zero_tolerance) : null;
      let toVal = rawTo !== null ? adjustZeroTolerance(rawTo, gCfg.display_zero_tolerance) : null;
      const hasOutageEntity = gCfg.power_outage?.entity !== undefined;
      const isOutage =
        hasOutageEntity &&
        this.hass.states[gCfg.power_outage!.entity]?.state ===
          (gCfg.power_outage?.state_alert ?? "on");
      const outageIcon = gCfg.power_outage?.icon_alert || "mdi:transmission-tower-off";
      const entityGenerator = gCfg.power_outage?.entity_generator;
      if (isOutage) {
        fromVal = entityGenerator
          ? Math.max(getEntityStateWatts(this.hass, entityGenerator), 0)
          : 0;
        toVal = 0;
      }
      const hasFlow = (fromVal ?? 0) !== 0 || (toVal ?? 0) !== 0;
      const visible = gCfg.display_zero !== false || hasFlow;
      const defaultName =
        configuredGrids.length > 1 ? `${localizedGrid} ${index + 1}` : localizedGrid;
      const consumptionColor = this._resolveGridCssColor(
        gCfg.color?.consumption,
        "var(--energy-grid-consumption-color)"
      );
      const returnColor = this._resolveGridCssColor(
        gCfg.color?.production,
        "var(--energy-grid-return-color)"
      );
      const gObj: GridObject = {
        entity: gCfg.entity,
        has: visible,
        hasReturnToGrid: typeof gCfg.entity === "string" || Boolean(gCfg.entity?.production),
        state: {
          fromGrid: fromVal,
          toGrid: toVal,
          toBattery: initialNumericState,
          toHome: initialNumericState,
          solarToGrid: initialNumericState,
          batteryToGrid: initialNumericState,
        },
        unit: gCfg.unit_of_measurement,
        unit_white_space: gCfg.unit_white_space,
        decimals: (gCfg as any).decimals,
        displayState: gCfg.display_state ?? (gCfg as any)?.main_params?.display_state,
        colorValue: gCfg.color_value,
        powerOutage: {
          has: hasOutageEntity,
          isOutage,
          icon: outageIcon,
          name: gCfg.power_outage?.label_alert ?? html`Power<br />Outage`,
          entityGenerator,
        },
        icon: isOutage ? outageIcon : computeFieldIcon(this.hass, gCfg, "mdi:transmission-tower"),
        name: computeFieldName(this.hass, gCfg, defaultName),
        mainEntity:
          typeof gCfg.entity === "object"
            ? gCfg.entity.consumption || gCfg.entity.production
            : gCfg.entity,
        color: {
          fromGrid: gCfg.color?.consumption,
          toGrid: gCfg.color?.production,
          icon_type: gCfg.color_icon as
            | "color_dynamically"
            | "no_color"
            | "production"
            | "consumption"
            | undefined,
          circle_type: gCfg.color_circle,
        },
        tap_action: gCfg.tap_action,
        hold_action: gCfg.hold_action,
        double_tap_action: gCfg.double_tap_action,
        secondary: {
          entity: gCfg.secondary_info?.entity,
          decimals: gCfg.secondary_info?.decimals,
          template: gCfg.secondary_info?.template,
          has: gCfg.secondary_info?.entity !== undefined,
          state: getSingleGridSecondaryState(this.hass, gCfg),
          icon: gCfg.secondary_info?.icon,
          unit: gCfg.secondary_info?.unit_of_measurement,
          unit_white_space: gCfg.secondary_info?.unit_white_space,
          displayZero: gCfg.secondary_info?.display_zero,
          displayZeroTolerance: gCfg.secondary_info?.display_zero_tolerance,
          accept_negative: gCfg.secondary_info?.accept_negative || false,
          color: {
            type: gCfg.secondary_info?.color_value,
          },
          tap_action: gCfg.secondary_info?.tap_action,
          hold_action: gCfg.secondary_info?.hold_action,
          double_tap_action: gCfg.secondary_info?.double_tap_action,
        },
      };
      return { config: gCfg, index, obj: gObj, consumptionColor, returnColor };
    });

    const activeGrids = allGridEntries.filter((e) => e.obj.has);
    const primaryGrid = activeGrids[0] ?? allGridEntries[0];
    const hasAnyFrom = activeGrids.some((e) => e.obj.state.fromGrid !== null);
    const hasAnyTo = activeGrids.some((e) => e.obj.state.toGrid !== null);
    const totalRawFromGrid = hasAnyFrom
      ? activeGrids.reduce((s, e) => s + (e.obj.state.fromGrid ?? 0), 0)
      : null;
    const totalRawToGrid = hasAnyTo
      ? activeGrids.reduce((s, e) => s + (e.obj.state.toGrid ?? 0), 0)
      : null;

    const grid: GridObject = primaryGrid
      ? {
          ...primaryGrid.obj,
          has: activeGrids.length > 0,
          hasReturnToGrid: activeGrids.some((e) => e.obj.hasReturnToGrid),
          state: {
            fromGrid: totalRawFromGrid,
            toGrid: totalRawToGrid,
            toBattery: initialNumericState,
            toHome: initialNumericState,
          },
          powerOutage: {
            ...primaryGrid.obj.powerOutage,
            isOutage:
              activeGrids.length > 0 && activeGrids.every((e) => e.obj.powerOutage.isOutage),
          },
        }
      : {
          entity: undefined,
          has: false,
          hasReturnToGrid: false,
          state: {
            fromGrid: getGridConsumptionState(this.hass, this._config),
            toGrid: getGridProductionState(this.hass, this._config),
            toBattery: initialNumericState,
            toHome: initialNumericState,
          },
          powerOutage: {
            has: false,
            isOutage: false,
            icon: "mdi:transmission-tower-off",
            name: html`Power<br />Outage`,
            entityGenerator: undefined,
          },
          icon: "mdi:transmission-tower",
          name: localizedGrid,
          mainEntity: undefined,
          color: {
            fromGrid: undefined,
            toGrid: undefined,
            icon_type: undefined,
            circle_type: undefined,
          },
          secondary: {
            entity: undefined,
            decimals: undefined,
            template: undefined,
            has: false,
            state: getGridSecondaryState(this.hass, this._config),
            icon: undefined,
            unit: undefined,
            unit_white_space: undefined,
            accept_negative: false,
            color: { type: undefined },
          },
        };
    const hasSolarEntity = entities.solar?.entity !== undefined;
    const isProducingSolar = (getSolarState(this.hass, this._config) ?? 0) > 0;
    const displayZero = entities.solar?.display_zero !== false || isProducingSolar;
    const solar = {
      entity: entities.solar?.entity as string | undefined,
      has: hasSolarEntity && displayZero,
      state: {
        total: getSolarState(this.hass, this._config),
        toHome: initialNumericState,
        toGrid: initialNumericState,
        toBattery: initialNumericState,
      },
      icon: computeFieldIcon(this.hass, entities.solar, "mdi:solar-power"),
      name: computeFieldName(
        this.hass,
        entities.solar,
        this.hass.localize("ui.panel.lovelace.cards.energy.energy_distribution.solar")
      ),
      tap_action: entities.solar?.tap_action,
      hold_action: entities.solar?.hold_action,
      double_tap_action: entities.solar?.double_tap_action,
      secondary: {
        entity: entities.solar?.secondary_info?.entity,
        decimals: entities.solar?.secondary_info?.decimals,
        template: entities.solar?.secondary_info?.template,
        has: entities.solar?.secondary_info?.entity !== undefined,
        accept_negative: entities.solar?.secondary_info?.accept_negative || false,
        state: getSolarSecondaryState(this.hass, this._config),
        icon: entities.solar?.secondary_info?.icon,
        unit: entities.solar?.secondary_info?.unit_of_measurement,
        unit_white_space: entities.solar?.secondary_info?.unit_white_space,
        tap_action: entities.solar?.secondary_info?.tap_action,
        hold_action: entities.solar?.secondary_info?.hold_action,
        double_tap_action: entities.solar?.secondary_info?.double_tap_action,
      },
    };
    const checkIfHasBattery = () => {
      if (!entities.battery?.entity) return false;
      if (typeof entities.battery?.entity === "object")
        return entities.battery?.entity.consumption || entities.battery?.entity.production;
      return entities.battery?.entity !== undefined;
    };
    const battery = {
      entity: entities.battery?.entity,
      has: checkIfHasBattery(),
      mainEntity:
        typeof entities.battery?.entity === "object"
          ? entities.battery.entity.consumption
          : entities.battery?.entity,
      name: computeFieldName(
        this.hass,
        entities.battery,
        this.hass.localize("ui.panel.lovelace.cards.energy.energy_distribution.battery")
      ),
      icon: computeFieldIcon(this.hass, entities.battery, "mdi:battery-high"),
      state_of_charge: {
        state: getBatteryStateOfCharge(this.hass, this._config),
        unit: entities?.battery?.state_of_charge_unit ?? "%",
        unit_white_space: entities?.battery?.state_of_charge_unit_white_space ?? true,
        decimals: entities?.battery?.state_of_charge_decimals || 0,
      },
      state: {
        toBattery: getBatteryInState(this.hass, this._config),
        fromBattery: getBatteryOutState(this.hass, this._config),
        toGrid: 0,
        toHome: 0,
      },
      tap_action: entities.battery?.tap_action,
      hold_action: entities.battery?.hold_action,
      double_tap_action: entities.battery?.double_tap_action,
      color: {
        fromBattery: entities.battery?.color?.consumption,
        toBattery: entities.battery?.color?.production,
        icon_type: undefined as string | boolean | undefined,
        circle_type: entities.battery?.color_circle,
      },
    };
    const home = {
      entity: entities.home?.entity,
      has: entities?.home?.entity !== undefined,
      state: initialNumericState,
      icon: computeFieldIcon(this.hass, entities?.home, "mdi:home"),
      name: computeFieldName(this.hass, entities?.home, localize("editor.home")),
      tap_action: entities.home?.tap_action,
      hold_action: entities.home?.hold_action,
      double_tap_action: entities.home?.double_tap_action,
      secondary: {
        entity: entities.home?.secondary_info?.entity,
        template: entities.home?.secondary_info?.template,
        has: entities.home?.secondary_info?.entity !== undefined,
        state: getHomeSecondaryState(this.hass, this._config),
        accept_negative: entities.home?.secondary_info?.accept_negative || false,
        unit: entities.home?.secondary_info?.unit_of_measurement,
        unit_white_space: entities.home?.secondary_info?.unit_white_space,
        displayZero: entities.home?.secondary_info?.display_zero,
        displayZeroTolerance: entities.home?.secondary_info?.display_zero_tolerance,
        icon: entities.home?.secondary_info?.icon,
        decimals: entities.home?.secondary_info?.decimals,
        tap_action: entities.home?.secondary_info?.tap_action,
        hold_action: entities.home?.secondary_info?.hold_action,
        double_tap_action: entities.home?.secondary_info?.double_tap_action,
      },
    };
    const autoDiscoveryConfig = entities.individual_auto_discovery;
    let individualObjs: IndividualObject[] = [];

    if (autoDiscoveryConfig?.enable && this._autoDiscoveredEntityIds.length > 0) {
      const colors = [
        "#ff3366",
        "#33ff57",
        "#3357ff",
        "#f3ff33",
        "#ff33f3",
        "#33fff3",
        "#ff9f33",
        "#9f33ff",
        "#33ff9f",
        "#ff3333",
        "#00bcd4",
        "#ff7043",
        "#8bc34a",
        "#ec407a",
        "#42a5f5",
        "#ffa726",
        "#ab47bc",
        "#26a69a",
        "#ef5350",
        "#d4e157",
      ];
      individualObjs = this._autoDiscoveredEntityIds.map((entityId, index) => {
        const stateObj = this.hass.states[entityId];
        const friendlyName = stateObj?.attributes.friendly_name;
        let cleanedName = friendlyName || entityId.split(".").pop()?.replace(/_/g, " ") || "Device";
        cleanedName = cleanedName.replace(/\s+power$/i, ""); // Strip trailing ' power' or ' Power'

        // Capitalize first letters for clean presentation if it came from the entity ID
        if (!friendlyName) {
          cleanedName = cleanedName
            .split(" ")
            .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
            .join(" ");
        }

        // Apply advanced strip patterns (supports regexes or exact matches)
        const rawStrip = autoDiscoveryConfig.strip_patterns;
        const stripPatterns = Array.isArray(rawStrip)
          ? rawStrip
          : typeof rawStrip === "string"
            ? [rawStrip]
            : [];
        if (stripPatterns.length > 0) {
          for (const pattern of stripPatterns) {
            try {
              if (pattern.startsWith("/") && pattern.slice(1).includes("/")) {
                const lastSlash = pattern.lastIndexOf("/");
                const expr = pattern.slice(1, lastSlash);
                const flags = pattern.slice(lastSlash + 1);
                const regex = new RegExp(expr, flags || "gi");
                cleanedName = cleanedName.replace(regex, "");
              } else {
                const regex = new RegExp(pattern, "gi");
                cleanedName = cleanedName.replace(regex, "");
              }
            } catch (e) {
              cleanedName = cleanedName.split(pattern).join("");
            }
          }
          cleanedName = cleanedName.replace(/\s+/g, " ").trim();
        }

        // Apply rename rules dictionary mapping
        if (
          autoDiscoveryConfig.rename_rules &&
          typeof autoDiscoveryConfig.rename_rules === "object"
        ) {
          const matchKey = Object.keys(autoDiscoveryConfig.rename_rules).find(
            (k) =>
              wildcardMatch(entityId, k) ||
              wildcardMatch(cleanedName, k) ||
              (friendlyName && wildcardMatch(friendlyName, k))
          );
          if (matchKey) {
            cleanedName = autoDiscoveryConfig.rename_rules[matchKey] || cleanedName;
          }
        }

        let icon = stateObj?.attributes.icon || "mdi:flash";
        if (
          autoDiscoveryConfig.custom_icons &&
          typeof autoDiscoveryConfig.custom_icons === "object"
        ) {
          for (const [pattern, customIcon] of Object.entries(autoDiscoveryConfig.custom_icons)) {
            if (
              wildcardMatch(entityId, pattern) ||
              (friendlyName && wildcardMatch(friendlyName, pattern))
            ) {
              icon = customIcon;
              break;
            }
          }
        }

        let color = colors[index % colors.length];
        if (
          autoDiscoveryConfig.custom_colors &&
          typeof autoDiscoveryConfig.custom_colors === "object"
        ) {
          for (const [pattern, customColor] of Object.entries(autoDiscoveryConfig.custom_colors)) {
            if (
              wildcardMatch(entityId, pattern) ||
              (friendlyName && wildcardMatch(friendlyName, pattern))
            ) {
              color = customColor;
              break;
            }
          }
        }

        return getIndividualObject({
          hass: this.hass,
          config: this._config,
          field: {
            entity: entityId,
            name: cleanedName,
            icon: icon,
            color: color,
            display_zero: autoDiscoveryConfig.display_zero ?? true,
            enable_glow: autoDiscoveryConfig.enable_glow,
            enable_animations: autoDiscoveryConfig.enable_animations,
            glow_low_threshold: autoDiscoveryConfig.glow_low_threshold,
            glow_high_threshold: autoDiscoveryConfig.glow_high_threshold,
            glow_low_color: autoDiscoveryConfig.glow_low_color,
            glow_high_color: autoDiscoveryConfig.glow_high_color,
          },
        });
      });
      const rawMinPower = autoDiscoveryConfig?.min_power;
      const minPower =
        typeof rawMinPower === "number" && !Number.isNaN(rawMinPower) && rawMinPower > 0
          ? rawMinPower
          : 0;
      if (minPower > 0) {
        individualObjs = individualObjs.filter((ind) => Math.abs(ind.state ?? 0) >= minPower);
      }
    } else {
      individualObjs =
        entities.individual?.map((individual) =>
          getIndividualObject({
            hass: this.hass,
            config: this._config,
            field: individual,
          })
        ) || [];
    }
    const nonFossil = {
      entity: entities.fossil_fuel_percentage?.entity,
      name: computeFieldName(
        this.hass,
        entities.fossil_fuel_percentage,
        this.hass.localize("card.label.non_fossil_fuel_percentage")
      ),
      icon: computeFieldIcon(this.hass, entities.fossil_fuel_percentage, "mdi:leaf"),
      has: getNonFossilHas(this.hass, this._config),
      hasPercentage: getNonFossilHasPercentage(this.hass, this._config),
      state: {
        power: initialNumericState,
      },
      color: entities.fossil_fuel_percentage?.color,
      color_value: entities.fossil_fuel_percentage?.color_value,
      tap_action: entities.fossil_fuel_percentage?.tap_action,
      hold_action: entities.fossil_fuel_percentage?.hold_action,
      double_tap_action: entities.fossil_fuel_percentage?.double_tap_action,
      secondary: {
        entity: entities.fossil_fuel_percentage?.secondary_info?.entity,
        decimals: entities.fossil_fuel_percentage?.secondary_info?.decimals,
        template: entities.fossil_fuel_percentage?.secondary_info?.template,
        has: entities.fossil_fuel_percentage?.secondary_info?.entity !== undefined,
        state: getNonFossilSecondaryState(this.hass, this._config),
        accept_negative: entities.fossil_fuel_percentage?.secondary_info?.accept_negative || false,
        icon: entities.fossil_fuel_percentage?.secondary_info?.icon,
        unit: entities.fossil_fuel_percentage?.secondary_info?.unit_of_measurement,
        unit_white_space: entities.fossil_fuel_percentage?.secondary_info?.unit_white_space,
        displayZero: entities.fossil_fuel_percentage?.secondary_info?.display_zero,
        displayZeroTolerance:
          entities.fossil_fuel_percentage?.secondary_info?.display_zero_tolerance,
        color_value: entities.fossil_fuel_percentage?.secondary_info?.color_value,
        tap_action: entities.fossil_fuel_percentage?.secondary_info?.tap_action,
        hold_action: entities.fossil_fuel_percentage?.secondary_info?.hold_action,
        double_tap_action: entities.fossil_fuel_percentage?.secondary_info?.double_tap_action,
      },
    };
    const maxGridZeroTolerance = configuredGrids.reduce(
      (maxTol, gCfg) => Math.max(maxTol, gCfg.display_zero_tolerance ?? 0),
      0
    );
    solar.state.total = adjustZeroTolerance(
      solar.state.total,
      entities.solar?.display_zero_tolerance
    );
    battery.state.fromBattery = adjustZeroTolerance(
      battery.state.fromBattery,
      entities.battery?.display_zero_tolerance
    );
    battery.state.toBattery = adjustZeroTolerance(
      battery.state.toBattery,
      entities.battery?.display_zero_tolerance
    );
    const hasBatteryFlow =
      (battery.state.fromBattery ?? 0) !== 0 || (battery.state.toBattery ?? 0) !== 0;
    if (entities.battery?.display_zero === false && !hasBatteryFlow) {
      battery.has = false;
    }
    if (grid.state.fromGrid === 0) {
      grid.state.toHome = 0;
      grid.state.toBattery = 0;
    }
    if (solar.state.total === 0) {
      solar.state.toGrid = 0;
      solar.state.toBattery = 0;
      solar.state.toHome = 0;
    }
    if (battery.state.fromBattery === 0) {
      battery.state.toGrid = 0;
      battery.state.toHome = 0;
    }
    computePowerDistributionAfterSolarAndBattery({
      entities: {
        grid: { display_zero_tolerance: maxGridZeroTolerance },
        battery: entities.battery,
        solar: entities.solar,
        fossil_fuel_percentage: entities.fossil_fuel_percentage,
      },
      grid,
      solar,
      battery,
      nonFossil,
      getEntityStateWatts: (entityId) => getEntityStateWatts(this.hass, entityId),
      getEntityState: (entityId) => getEntityState(this.hass, entityId),
    });
    if (!grid.has) {
      grid.state.fromGrid = 0;
      grid.state.toGrid = 0;
      grid.state.toHome = 0;
      grid.state.toBattery = 0;
      solar.state.toGrid = 0;
      battery.state.toGrid = 0;
      nonFossil.has = false;
      nonFossil.hasPercentage = false;
      nonFossil.state.power = 0;
    }

    // Allocate aggregate grid inflows/outflows proportionally to each active grid meter
    const totalActiveImport = activeGrids.reduce(
      (sum, entry) => sum + Math.max(0, entry.obj.state.fromGrid ?? 0),
      0
    );
    const totalActiveExport = activeGrids.reduce(
      (sum, entry) => sum + Math.max(0, entry.obj.state.toGrid ?? 0),
      0
    );
    for (const entry of activeGrids) {
      const importShare =
        totalActiveImport > 0 ? Math.max(0, entry.obj.state.fromGrid ?? 0) / totalActiveImport : 0;
      const exportShare =
        totalActiveExport > 0 ? Math.max(0, entry.obj.state.toGrid ?? 0) / totalActiveExport : 0;
      entry.obj.state.toHome = (grid.state.toHome ?? 0) * importShare;
      entry.obj.state.toBattery = (grid.state.toBattery ?? 0) * importShare;
      entry.obj.state.solarToGrid = (solar.state.toGrid ?? 0) * exportShare;
      entry.obj.state.batteryToGrid = (battery.state.toGrid ?? 0) * exportShare;
    }
    const totalIndividualConsumption =
      individualObjs?.reduce((a, b) => a + (b.has ? b.state || 0 : 0), 0) || 0;
    const totalHomeConsumption = Math.max(
      (grid.state.toHome ?? 0) + (solar.state.toHome ?? 0) + (battery.state.toHome ?? 0),
      0
    );
    home.state =
      entities.home?.override_state && entities.home.entity
        ? getEntityStateWatts(this.hass, entities.home.entity)
        : totalHomeConsumption;
    const homeBatteryCircumference = battery.state.toHome
      ? CIRCLE_CIRCUMFERENCE * (battery.state.toHome / totalHomeConsumption)
      : 0;
    const homeSolarCircumference = solar.state.toHome
      ? CIRCLE_CIRCUMFERENCE * (solar.state.toHome / totalHomeConsumption)
      : 0;
    const includeNonFossilInHomeRing = entities.home?.show_non_fossil_color !== false;
    const homeNonFossilPower = includeNonFossilInHomeRing ? (nonFossil.state.power ?? 0) : 0;
    const homeNonFossilCircumference = homeNonFossilPower
      ? CIRCLE_CIRCUMFERENCE * (homeNonFossilPower / totalHomeConsumption)
      : 0;
    const homeGridCircumference =
      CIRCLE_CIRCUMFERENCE *
      ((totalHomeConsumption -
        homeNonFossilPower -
        (battery.state.toHome ?? 0) -
        (solar.state.toHome ?? 0)) /
        totalHomeConsumption);
    const homeUsageToDisplay =
      entities.home?.override_state && entities.home.entity
        ? entities.home?.subtract_individual
          ? displayValue(
              this.hass,
              this._config,
              getEntityStateWatts(this.hass, entities.home.entity) - totalIndividualConsumption,
              {
                unit: entities.home?.unit_of_measurement,
                unitWhiteSpace: entities.home?.unit_white_space,
              }
            )
          : displayValue(
              this.hass,
              this._config,
              getEntityStateWatts(this.hass, entities.home.entity),
              {
                unit: entities.home?.unit_of_measurement,
                unitWhiteSpace: entities.home?.unit_white_space,
              }
            )
        : entities.home?.subtract_individual
          ? displayValue(
              this.hass,
              this._config,
              totalHomeConsumption - totalIndividualConsumption || 0,
              {
                unit: entities.home?.unit_of_measurement,
                unitWhiteSpace: entities.home?.unit_white_space,
              }
            )
          : displayValue(this.hass, this._config, totalHomeConsumption, {
              unit: entities.home?.unit_of_measurement,
              unitWhiteSpace: entities.home?.unit_white_space,
            });
    if (battery.state_of_charge.state === null) {
      battery.icon = "mdi:battery";
    } else if (battery.state_of_charge.state <= 72 && battery.state_of_charge.state > 44) {
      battery.icon = "mdi:battery-medium";
    } else if (battery.state_of_charge.state <= 44 && battery.state_of_charge.state > 16) {
      battery.icon = "mdi:battery-low";
    } else if (battery.state_of_charge.state <= 16) {
      battery.icon = "mdi:battery-outline";
    }
    if (entities.battery?.icon !== undefined) battery.icon = entities.battery?.icon;
    const referenceTotalWatts = Math.max(
      grid.state.fromGrid || 0,
      solar.state.total || 0,
      battery.state.fromBattery || 0,
      totalIndividualConsumption,
      1
    );
    const refVel = (watts: number, fixed?: number | false) =>
      computeVelocityDuration({
        pathLength: REFERENCE_PATH_LENGTH,
        watts,
        referenceTotalWatts,
        minFlowRate: this._config.min_flow_rate,
        maxFlowRate: this._config.max_flow_rate,
        fixedDuration: fixed,
      });
    const newDur: NewDur = {
      batteryGrid: refVel(Math.max(grid.state.toBattery ?? 0, battery.state.toGrid ?? 0, 0)),
      batteryToHome: refVel(battery.state.toHome ?? 0),
      gridToHome: refVel(grid.state.toHome ?? 0),
      solarToBattery: refVel(solar.state.toBattery ?? 0),
      solarToGrid: refVel(solar.state.toGrid ?? 0),
      solarToHome: refVel(solar.state.toHome ?? 0),
      individual:
        individualObjs?.map((individual) => {
          const fixedRate =
            typeof individual?.field?.calculate_flow_rate === "number" ||
            individual?.field?.calculate_flow_rate === false
              ? individual.field.calculate_flow_rate
              : undefined;
          return refVel(individual.state ?? 0, fixedRate);
        }) || [],
      nonFossil: refVel(nonFossil.state.power ?? 0),
    };
    if (checkShouldShowDots(this._config)) {
      type AnimatedFlowName =
        | "batteryGrid"
        | "batteryToHome"
        | "gridToHome"
        | "solarToBattery"
        | "solarToGrid"
        | "solarToHome";
      const flowNames: AnimatedFlowName[] = [
        "batteryGrid",
        "batteryToHome",
        "gridToHome",
        "solarToBattery",
        "solarToGrid",
        "solarToHome",
      ];
      flowNames.forEach((flowName) => {
        const flowSVGElement = this[`${flowName}Flow`] as SVGSVGElement;
        if (
          flowSVGElement &&
          this.previousDur[flowName] &&
          this.previousDur[flowName] !== newDur[flowName]
        ) {
          flowSVGElement.pauseAnimations();
          flowSVGElement.setCurrentTime(
            flowSVGElement.getCurrentTime() * (newDur[flowName] / this.previousDur[flowName])
          );
          flowSVGElement.unpauseAnimations();
        }
        this.previousDur[flowName] = newDur[flowName];
      });
    } else {
      this.previousDur = {};
    }
    const dominantGridColor =
      activeGrids.length > 0
        ? activeGrids.reduce((best, curr) =>
            (curr.obj.state.fromGrid ?? 0) > (best.obj.state.fromGrid ?? 0) ? curr : best
          ).consumptionColor
        : "var(--energy-grid-consumption-color)";
    const hasDistinctGridColors =
      activeGrids.length > 1 && new Set(activeGrids.map((e) => e.consumptionColor)).size > 1;
    const gridSegments = hasDistinctGridColors
      ? activeGrids.map((e) => ({
          circumference:
            totalActiveImport > 0
              ? homeGridCircumference * (Math.max(0, e.obj.state.fromGrid ?? 0) / totalActiveImport)
              : homeGridCircumference / activeGrids.length,
          color: e.consumptionColor,
        }))
      : undefined;

    const homeSources: HomeSources = {
      battery: {
        value: homeBatteryCircumference,
        color: "var(--energy-battery-out-color)",
      },
      solar: {
        value: homeSolarCircumference,
        color: "var(--energy-solar-color)",
      },
      grid: {
        value: homeGridCircumference,
        color: dominantGridColor,
      },
      gridNonFossil: {
        value: homeNonFossilCircumference,
        color: "var(--energy-non-fossil-color)",
      },
    };
    const homeSourceKeys = Object.keys(homeSources) as (keyof HomeSources)[];
    const homeLargestSource = homeSourceKeys.reduce((a, b) =>
      homeSources[a].value > homeSources[b].value ? a : b
    );
    const individualKeys = ["left-top", "left-bottom", "right-top", "right-bottom"];
    const gridSecondaries = configuredGrids.map(
      (_, index) => this._templateResults[`grid-${index}Secondary`]?.result
    );
    const templatesObj: TemplatesObj = {
      gridSecondary: gridSecondaries[0] ?? this._templateResults.gridSecondary?.result,
      gridSecondaries,
      solarSecondary: this._templateResults.solarSecondary?.result,
      homeSecondary: this._templateResults.homeSecondary?.result,
      nonFossilFuelSecondary: this._templateResults.nonFossilFuelSecondary?.result,
      individual:
        individualObjs?.map(
          (_, index) => this._templateResults[`individual-${index}Secondary`]?.result
        ) || [],
    };

    const isCardWideEnough = this._width > 420;
    const sortedIndividualObjects = this._config.sort_individual_devices
      ? sortIndividualObjects(individualObjs)
      : individualObjs;
    const filteredNotShownIndividualObjects = sortedIndividualObjects.filter(
      (individual) => individual.has
    );
    let visibleIndividualObjects = filteredNotShownIndividualObjects.slice(0, 30);

    const floorGroups: FloorRenderGroup[] = [];
    const roomGroups: RoomRenderGroup[] = [];
    const floorsConfig = entities.floors ?? {};
    const roomsConfig = entities.rooms ?? {};
    const haFloors = this._getMergedFloorsMap() as Record<
      string,
      { floor_id: string; name?: string; icon?: string | null; level?: number | null }
    >;
    const haAreas = this._getMergedAreasMap() as Record<
      string,
      { area_id: string; name?: string; icon?: string | null; floor_id?: string | null }
    >;
    const resolveArea = (entityId: string) => resolveEntityAreaId(this.hass, entityId);
    const resolveFloor = (entityId: string) => {
      const aid = resolveArea(entityId);
      return aid ? (haAreas?.[aid]?.floor_id ?? undefined) : undefined;
    };

    const effectiveSelectedFloors = this._getEffectiveSelectedFloors();
    const effectiveSelectedRooms = this._getEffectiveSelectedRooms();
    const floorsActive = this._getEffectiveFloorsEnabled() && effectiveSelectedFloors.length > 0;
    const roomsActive = this._getEffectiveRoomsEnabled() && effectiveSelectedRooms.length > 0;

    if (floorsActive) {
      const selectedIds = [...effectiveSelectedFloors];
      selectedIds.sort((a, b) => {
        const la = haFloors[a]?.level;
        const lb = haFloors[b]?.level;
        if (typeof la === "number" && typeof lb === "number" && la !== lb) return lb - la;
        if (typeof la === "number" && typeof lb !== "number") return -1;
        if (typeof la !== "number" && typeof lb === "number") return 1;
        return 0;
      });
      const selectedSet = new Set(selectedIds);
      const bucket = new Map<string, IndividualObject[]>();
      for (const fid of selectedIds) bucket.set(fid, []);
      const otherChildren: IndividualObject[] = [];

      for (const ind of visibleIndividualObjects) {
        const fid = resolveFloor(ind.entity);
        if (fid && selectedSet.has(fid)) {
          bucket.get(fid)!.push(ind);
        } else {
          otherChildren.push(ind);
        }
      }

      selectedIds.forEach((fid, idx) => {
        const haFloor = haFloors[fid];
        const ov = floorsConfig.overrides?.[fid];
        const children = bucket.get(fid) ?? [];
        const overrideWatts =
          ov?.entity && this.hass.states[ov.entity]
            ? Math.max(0, getEntityStateWatts(this.hass, ov.entity))
            : undefined;
        const sumWatts = children.reduce((s, c) => s + Math.max(0, c.state ?? 0), 0);
        floorGroups.push({
          id: fid,
          name: ov?.name || haFloor?.name || fid,
          icon: ov?.icon || haFloor?.icon || getDefaultFloorIcon(haFloor?.level),
          color: ov?.color || FLOOR_COLORS[idx % FLOOR_COLORS.length]!,
          entity: ov?.entity,
          watts: overrideWatts ?? sumWatts,
          isOther: false,
          children,
        });
      });

      if (
        floorsConfig.show_other !== false &&
        (otherChildren.length > 0 || Boolean(floorsConfig.other_entity))
      ) {
        const otherOverrideWatts =
          floorsConfig.other_entity && this.hass.states[floorsConfig.other_entity]
            ? Math.max(0, getEntityStateWatts(this.hass, floorsConfig.other_entity))
            : undefined;
        const otherSumWatts = otherChildren.reduce((s, c) => s + Math.max(0, c.state ?? 0), 0);
        floorGroups.push({
          id: "__other__",
          name: floorsConfig.other_name || "Other",
          icon: floorsConfig.other_icon || "mdi:dots-grid",
          color: floorsConfig.other_color || "#78909c",
          entity: floorsConfig.other_entity,
          watts: otherOverrideWatts ?? otherSumWatts,
          isOther: true,
          children: otherChildren,
        });
      }

      if (roomsActive) {
        const selectedRoomIds = [...effectiveSelectedRooms];
        const hideEmpty = roomsConfig.hide_empty !== false;
        let colorIdx = 0;

        floorGroups.forEach((fg, fIdx) => {
          const floorRoomIds = selectedRoomIds.filter((rid) => {
            const areaFloorId = haAreas[rid]?.floor_id;
            if (!fg.isOther) {
              return (
                areaFloorId === fg.id || fg.children.some((c) => resolveArea(c.entity) === rid)
              );
            }
            return !areaFloorId || !selectedSet.has(areaFloorId);
          });
          floorRoomIds.sort((a, b) => (haAreas[a]?.name || a).localeCompare(haAreas[b]?.name || b));
          const floorRoomSet = new Set(floorRoomIds);
          const rBucket = new Map<string, IndividualObject[]>();
          for (const rid of floorRoomIds) rBucket.set(rid, []);
          const floorUnmatched: IndividualObject[] = [];

          for (const ind of fg.children) {
            const aid = resolveArea(ind.entity);
            if (aid && floorRoomSet.has(aid)) {
              rBucket.get(aid)!.push(ind);
            } else {
              floorUnmatched.push(ind);
            }
          }

          const fgRooms: RoomRenderGroup[] = [];
          for (const rid of floorRoomIds) {
            const haArea = haAreas[rid];
            const ov = roomsConfig.overrides?.[rid];
            const children = rBucket.get(rid) ?? [];
            const hasOverrideSensor = Boolean(ov?.entity && this.hass.states[ov.entity]);
            if (hideEmpty && children.length === 0 && !hasOverrideSensor) continue;
            const overrideWatts = hasOverrideSensor
              ? Math.max(0, getEntityStateWatts(this.hass, ov!.entity!))
              : undefined;
            const sumWatts = children.reduce((s, c) => s + Math.max(0, c.state ?? 0), 0);
            const rGroup: RoomRenderGroup = {
              id: rid,
              areaId: rid,
              floorIndex: fIdx,
              name: ov?.name || haArea?.name || rid,
              icon: ov?.icon || haArea?.icon || "mdi:door-open",
              color: ov?.color || ROOM_COLORS[colorIdx++ % ROOM_COLORS.length]!,
              entity: ov?.entity,
              watts: overrideWatts ?? sumWatts,
              isOther: false,
              children,
            };
            fgRooms.push(rGroup);
            roomGroups.push(rGroup);
          }

          if (
            roomsConfig.show_other !== false &&
            (floorUnmatched.length > 0 || (fg.isOther && Boolean(roomsConfig.other_entity)))
          ) {
            const otherOverrideWatts =
              fg.isOther && roomsConfig.other_entity && this.hass.states[roomsConfig.other_entity]
                ? Math.max(0, getEntityStateWatts(this.hass, roomsConfig.other_entity))
                : undefined;
            const otherSumWatts = floorUnmatched.reduce((s, c) => s + Math.max(0, c.state ?? 0), 0);
            const otherRoom: RoomRenderGroup = {
              id: `__other__:${fg.id}`,
              areaId: "__other__",
              floorIndex: fIdx,
              name: roomsConfig.other_name || "Other",
              icon: roomsConfig.other_icon || "mdi:dots-grid",
              color: roomsConfig.other_color || "#78909c",
              entity: fg.isOther ? roomsConfig.other_entity : undefined,
              watts: otherOverrideWatts ?? otherSumWatts,
              isOther: true,
              children: floorUnmatched,
            };
            fgRooms.push(otherRoom);
            roomGroups.push(otherRoom);
          } else if (roomsConfig.show_other === false) {
            fg.children = fgRooms.flatMap((r) => r.children);
            const floorOv = !fg.isOther ? floorsConfig.overrides?.[fg.id] : undefined;
            const hasFloorOverride = Boolean(
              (floorOv?.entity && this.hass.states[floorOv.entity]) ||
              (fg.isOther &&
                floorsConfig.other_entity &&
                this.hass.states[floorsConfig.other_entity])
            );
            if (!hasFloorOverride) {
              fg.watts = fg.children.reduce((s, c) => s + Math.max(0, c.state ?? 0), 0);
            }
          }

          fg.rooms = fgRooms;
          fg.children = fgRooms.flatMap((r) => r.children);
        });
      }

      visibleIndividualObjects = floorGroups.flatMap((g) => g.children);
    } else if (roomsActive) {
      const selectedRoomIds = [...effectiveSelectedRooms];
      selectedRoomIds.sort((a, b) => {
        const fa = haAreas[a]?.floor_id ? haFloors[haAreas[a]!.floor_id!] : undefined;
        const fb = haAreas[b]?.floor_id ? haFloors[haAreas[b]!.floor_id!] : undefined;
        const la = typeof fa?.level === "number" ? fa.level : -999;
        const lb = typeof fb?.level === "number" ? fb.level : -999;
        if (la !== lb) return lb - la;
        return (haAreas[a]?.name || a).localeCompare(haAreas[b]?.name || b);
      });
      const selectedRoomSet = new Set(selectedRoomIds);
      const rBucket = new Map<string, IndividualObject[]>();
      for (const rid of selectedRoomIds) rBucket.set(rid, []);
      const otherChildren: IndividualObject[] = [];

      for (const ind of visibleIndividualObjects) {
        const aid = resolveArea(ind.entity);
        if (aid && selectedRoomSet.has(aid)) {
          rBucket.get(aid)!.push(ind);
        } else {
          otherChildren.push(ind);
        }
      }

      const hideEmpty = roomsConfig.hide_empty !== false;
      let colorIdx = 0;
      for (const rid of selectedRoomIds) {
        const haArea = haAreas[rid];
        const ov = roomsConfig.overrides?.[rid];
        const children = rBucket.get(rid) ?? [];
        const hasOverrideSensor = Boolean(ov?.entity && this.hass.states[ov.entity]);
        if (hideEmpty && children.length === 0 && !hasOverrideSensor) continue;
        const overrideWatts = hasOverrideSensor
          ? Math.max(0, getEntityStateWatts(this.hass, ov!.entity!))
          : undefined;
        const sumWatts = children.reduce((s, c) => s + Math.max(0, c.state ?? 0), 0);
        roomGroups.push({
          id: rid,
          areaId: rid,
          name: ov?.name || haArea?.name || rid,
          icon: ov?.icon || haArea?.icon || "mdi:door-open",
          color: ov?.color || ROOM_COLORS[colorIdx++ % ROOM_COLORS.length]!,
          entity: ov?.entity,
          watts: overrideWatts ?? sumWatts,
          isOther: false,
          children,
        });
      }

      if (
        roomsConfig.show_other !== false &&
        (otherChildren.length > 0 || Boolean(roomsConfig.other_entity))
      ) {
        const otherOverrideWatts =
          roomsConfig.other_entity && this.hass.states[roomsConfig.other_entity]
            ? Math.max(0, getEntityStateWatts(this.hass, roomsConfig.other_entity))
            : undefined;
        const otherSumWatts = otherChildren.reduce((s, c) => s + Math.max(0, c.state ?? 0), 0);
        roomGroups.push({
          id: "__other__",
          areaId: "__other__",
          name: roomsConfig.other_name || "Other",
          icon: roomsConfig.other_icon || "mdi:dots-grid",
          color: roomsConfig.other_color || "#78909c",
          entity: roomsConfig.other_entity,
          watts: otherOverrideWatts ?? otherSumWatts,
          isOther: true,
          children: otherChildren,
        });
      }

      visibleIndividualObjects = roomGroups.flatMap((g) => g.children);
    }

    const columnIndividuals = visibleIndividualObjects.slice(0, 8);
    const leftColumnIndividuals = columnIndividuals.filter((_, idx) => idx % 2 === 0);
    const rightColumnIndividuals = columnIndividuals.filter((_, idx) => idx % 2 !== 0);
    const overflowColumnIndividuals = visibleIndividualObjects.slice(8);

    allDynamicStyles(
      this as any,
      {
        grid,
        solar,
        battery,
        display_zero_lines_grey_color:
          this._config.display_zero_lines?.mode === "grey_out" ||
          this._config.display_zero_lines?.mode === "custom"
            ? this._config.display_zero_lines?.grey_color
            : undefined,
        display_zero_lines_transparency:
          this._config.display_zero_lines?.mode === "transparency" ||
          this._config.display_zero_lines?.mode === "custom"
            ? this._config.display_zero_lines?.transparency
            : undefined,
        entities,
        homeLargestSource,
        homeSources,
        individual: sortedIndividualObjects as any,
        nonFossil,
        isCardWideEnough,
      } as any
    );
    return {
      entities,
      grid,
      grids: activeGrids,
      gridSegments,
      solar,
      battery,
      home,
      nonFossil,
      individualObjs: visibleIndividualObjects,
      floorGroups,
      roomGroups,
      newDur,
      templatesObj,
      homeBatteryCircumference,
      homeSolarCircumference,
      homeNonFossilCircumference,
      homeGridCircumference,
      homeUsageToDisplay,
      homeGlowColor: homeSources[homeLargestSource]?.color,
      sortedIndividualObjects: visibleIndividualObjects,
      leftColumnIndividuals,
      rightColumnIndividuals,
      overflowColumnIndividuals,
    };
  }

  private _tryConnectAll() {
    const { entities } = this._config;
    const gridConfigs = normalizeGridConfigs(entities.grid);
    const templatesObj = {
      gridSecondary: gridConfigs.map((g) => g?.secondary_info?.template),
      solarSecondary: entities.solar?.secondary_info?.template,
      homeSecondary: entities.home?.secondary_info?.template,
      individualSecondary: entities.individual?.map(
        (individual) => individual.secondary_info?.template
      ),
      nonFossilFuelSecondary: entities.fossil_fuel_percentage?.secondary_info?.template,
    };

    for (const [key, value] of Object.entries(templatesObj)) {
      if (value) {
        if (Array.isArray(value)) {
          value.forEach((template, index) => {
            if (template) {
              const topic =
                key === "gridSecondary" ? `grid-${index}Secondary` : `individual-${index}Secondary`;
              this._tryConnect(template, topic);
            }
          });
        } else {
          this._tryConnect(value, key);
        }
      }
    }
  }

  private async _tryConnect(inputTemplate: string, topic: string): Promise<void> {
    if (
      !this.hass ||
      !this._config ||
      this._unsubRenderTemplates?.get(topic) !== undefined ||
      inputTemplate === ""
    ) {
      return;
    }

    try {
      const configEntityIds = this._config.entity_id;
      const templateEntityIds =
        typeof configEntityIds === "string" ||
        (Array.isArray(configEntityIds) &&
          configEntityIds.every((entityId) => typeof entityId === "string"))
          ? configEntityIds
          : undefined;
      const sub = subscribeRenderTemplate(
        this.hass.connection,
        (result) => {
          this._templateResults[topic] = result;
        },
        {
          template: inputTemplate,
          entity_ids: templateEntityIds,
          variables: {
            config: this._config,
            user: this.hass.user!.name,
          },
          strict: true,
        }
      );
      this._unsubRenderTemplates?.set(topic, sub);
      await sub;
    } catch {
      this._templateResults = {
        ...this._templateResults,
        [topic]: {
          result: inputTemplate,
          listeners: { all: false, domains: [], entities: [], time: false },
        },
      };
      this._unsubRenderTemplates?.delete(topic);
    }
  }

  private async _tryDisconnectAll() {
    const { entities } = this._config;
    const gridConfigs = normalizeGridConfigs(entities.grid);
    const templatesObj = {
      gridSecondary: gridConfigs.map((g) => g?.secondary_info?.template),
      solarSecondary: entities.solar?.secondary_info?.template,
      homeSecondary: entities.home?.secondary_info?.template,
      individualSecondary: entities.individual?.map(
        (individual) => individual.secondary_info?.template
      ),
      nonFossilFuelSecondary: entities.fossil_fuel_percentage?.secondary_info?.template,
    };

    for (const [key, value] of Object.entries(templatesObj)) {
      if (value) {
        if (Array.isArray(value)) {
          value.forEach((template, index) => {
            if (!template) return;
            const topic =
              key === "gridSecondary" ? `grid-${index}Secondary` : `individual-${index}Secondary`;
            this._tryDisconnect(topic);
          });
        } else {
          this._tryDisconnect(key);
        }
      }
    }
  }

  private async _tryDisconnect(topic: string): Promise<void> {
    const unsubRenderTemplate = this._unsubRenderTemplates?.get(topic);
    if (!unsubRenderTemplate) {
      return;
    }

    try {
      const unsub = await unsubRenderTemplate;
      unsub();
      this._unsubRenderTemplates?.delete(topic);
    } catch (err: any) {
      if (err.code === "not_found" || err.code === "template_error") {
        // If we get here, the connection was probably already closed. Ignore.
      } else {
        throw err;
      }
    }
  }

  static styles = [styles as any, compactFlowStyles];
}
