import { convertColorListToHex } from "@acenuke-cards/shared/style";
import {
  type CardMainContext,
  type ConfigEntities,
  type FlowCardPlusConfig,
  type Grid,
  type PowerFlowConfigEntities,
  type TemplatesObj,
} from "@acenuke-cards/shared/types";
import { displayValue } from "@acenuke-cards/shared/utils/display-value";
import { html, nothing } from "lit";
import { generalSecondarySpan } from "./spans/general-secondary-span";

const resolveCssColor = (value: unknown): string | undefined => {
  if (typeof value === "string" && value.trim()) return value;
  if (Array.isArray(value)) return convertColorListToHex(value as number[]);
  return undefined;
};

const getGridTarget = (cfg: Grid | undefined, kind: "consumption" | "production") => {
  if (!cfg?.entity) return undefined;
  if (typeof cfg.entity === "string") return cfg.entity;
  return kind === "production" ? cfg.entity.production : cfg.entity.consumption;
};

export const gridElement = (
  main: CardMainContext,
  config: FlowCardPlusConfig,
  {
    entities,
    grid,
    templatesObj,
    gridConfig,
    gridIndex,
  }: {
    entities: ConfigEntities | PowerFlowConfigEntities;
    grid: any;
    templatesObj: TemplatesObj;
    gridConfig?: Grid;
    gridIndex?: number;
  }
) => {
  const cfg = gridConfig ?? (Array.isArray(entities.grid) ? entities.grid[0] : entities.grid);
  const disableEntityClick = config.clickable_entities === false;
  const displayState =
    grid.displayState ?? cfg?.display_state ?? (cfg as any)?.main_params?.display_state;

  const customFromColor = resolveCssColor(grid.color?.fromGrid ?? cfg?.color?.consumption);
  const customToColor = resolveCssColor(grid.color?.toGrid ?? cfg?.color?.production);
  const fromColorVar = customFromColor || "var(--energy-grid-consumption-color, #488fc2)";
  const toColorVar = customToColor || "var(--energy-grid-return-color, #8353d1)";

  const isImportDominant = (grid.state.fromGrid ?? 0) >= (grid.state.toGrid ?? 0);
  const iconType = grid.color?.icon_type ?? cfg?.color_icon;
  const circleType = grid.color?.circle_type ?? cfg?.color_circle;
  const secondaryColorType = grid.secondary?.color?.type ?? cfg?.secondary_info?.color_value;

  const iconColor =
    iconType === "consumption"
      ? fromColorVar
      : iconType === "production"
        ? toColorVar
        : iconType === "color_dynamically"
          ? isImportDominant
            ? fromColorVar
            : toColorVar
          : "var(--primary-text-color)";

  const circleColor =
    circleType === "consumption"
      ? fromColorVar
      : circleType === "production"
        ? toColorVar
        : circleType !== "no_color"
          ? isImportDominant
            ? fromColorVar
            : toColorVar
          : fromColorVar;

  const secondaryColor =
    secondaryColorType === "consumption"
      ? fromColorVar
      : secondaryColorType === "production"
        ? toColorVar
        : secondaryColorType === true
          ? isImportDominant
            ? fromColorVar
            : toColorVar
          : "var(--primary-text-color)";

  const colorValueEnabled = (grid.colorValue ?? cfg?.color_value) !== false;
  const containerVars: string[] = [];
  if (customFromColor) {
    containerVars.push(`--energy-grid-consumption-color: ${customFromColor};`);
  }
  if (customToColor) {
    containerVars.push(`--energy-grid-return-color: ${customToColor};`);
  }
  if (gridConfig !== undefined || customFromColor || customToColor) {
    containerVars.push(
      `--circle-grid-color: ${circleColor};`,
      `--icon-grid-color: ${iconColor};`,
      `--secondary-text-grid-color: ${secondaryColor};`,
      `--text-grid-consumption-color: ${colorValueEnabled ? fromColorVar : "var(--primary-text-color)"};`,
      `--text-grid-return-color: ${colorValueEnabled ? toColorVar : "var(--primary-text-color)"};`
    );
  }
  const containerStyle = containerVars.join(" ");

  const lowThresh = cfg?.glow_low_threshold ?? config.glow_low_threshold ?? 150;
  const highThresh = cfg?.glow_high_threshold ?? config.glow_high_threshold ?? 2000;
  const lowColor =
    cfg?.glow_low_color ?? config.glow_low_color ?? "var(--circle-grid-color, #488fc2)";
  const highColor = cfg?.glow_high_color ?? config.glow_high_color ?? "#ef5350";
  const watts = Math.max(grid.state.toGrid || 0, grid.state.fromGrid || 0);

  let glowStyle = "";
  let glowClass = "";

  const isGlowEnabled =
    config.enable_glow_master !== false &&
    config.glow_master_toggle !== false &&
    cfg?.enable_glow !== false;
  const isAnimEnabled =
    config.enable_state_animations_master !== false && cfg?.enable_animations !== false;

  if (isGlowEnabled) {
    if (watts < lowThresh) {
      glowStyle = `box-shadow: 0 0 10px 2px ${lowColor}, 0 0 22px 4px color-mix(in srgb, ${lowColor} 45%, transparent);`;
    } else if (watts >= highThresh) {
      glowStyle = `--glow-color: ${highColor};`;
      if (isAnimEnabled) {
        glowClass = "grid-alert";
      } else {
        glowStyle += ` box-shadow: 0 0 16px 4px ${highColor}, 0 0 34px 9px color-mix(in srgb, ${highColor} 80%, transparent), inset 0 0 14px 2px color-mix(in srgb, ${highColor} 55%, transparent);`;
      }
    } else {
      glowStyle =
        "box-shadow: 0 0 14px 3px var(--circle-grid-color), 0 0 28px 6px color-mix(in srgb, var(--circle-grid-color) 60%, transparent), inset 0 0 10px 1px color-mix(in srgb, var(--circle-grid-color) 35%, transparent);";
    }
  }

  const scopedTemplatesObj: TemplatesObj =
    gridIndex !== undefined && templatesObj.gridSecondaries
      ? { ...templatesObj, gridSecondary: templatesObj.gridSecondaries[gridIndex] }
      : templatesObj;

  const circleTarget = () => {
    const outageTarget = grid.powerOutage?.entityGenerator ?? cfg?.power_outage?.entity;
    return grid.powerOutage?.isOutage && outageTarget
      ? outageTarget
      : getGridTarget(cfg, "consumption");
  };

  return html`<div class="circle-container grid" style=${containerStyle}>
    <div
      class="circle ${glowClass} ${disableEntityClick ? "pointer-events-none" : ""}"
      style=${glowStyle}
      @click=${(e: MouseEvent) => {
        main.onEntityClick(e, grid, circleTarget());
      }}
      @dblclick=${(e: MouseEvent) => {
        main.onEntityDoubleClick(e, grid, circleTarget());
      }}
      @pointerdown=${(e: PointerEvent) => {
        main.onEntityPointerDown(e, cfg, circleTarget());
      }}
      @pointerup=${(e: PointerEvent) => {
        main.onEntityPointerUp(e);
      }}
      @pointercancel=${(e: PointerEvent) => {
        main.onEntityPointerUp(e);
      }}
      @keyDown=${(e: { key: string; stopPropagation: () => void; target: HTMLElement }) => {
        if (e.key === "Enter") {
          main.openDetails(e, cfg, circleTarget(), "tap");
        }
      }}
    >
      <ha-ripple .disabled=${disableEntityClick}></ha-ripple>
      ${generalSecondarySpan(main.hass, main, config, scopedTemplatesObj, grid, "grid")}
      ${grid.icon !== " " ? html` <ha-icon id="grid-icon" .icon=${grid.icon}></ha-icon>` : nothing}
      ${grid.hasReturnToGrid !== false &&
      (displayState === "two_way" ||
        displayState === undefined ||
        (displayState === "one_way_no_zero" && (grid.state.toGrid ?? 0) > 0) ||
        (displayState === "one_way" &&
          (grid.state.fromGrid === null || grid.state.fromGrid === 0) &&
          grid.state.toGrid !== 0)) &&
      grid.state.toGrid !== null &&
      !grid.powerOutage.isOutage
        ? html`<span
            class="return"
            @click=${(e: MouseEvent) => {
              main.onEntityClick(e, grid, getGridTarget(cfg, "production"));
            }}
            @dblclick=${(e: MouseEvent) => {
              main.onEntityDoubleClick(e, grid, getGridTarget(cfg, "production"));
            }}
            @pointerdown=${(e: PointerEvent) => {
              main.onEntityPointerDown(e, cfg, getGridTarget(cfg, "production"));
            }}
            @pointerup=${(e: PointerEvent) => {
              main.onEntityPointerUp(e);
            }}
            @pointercancel=${(e: PointerEvent) => {
              main.onEntityPointerUp(e);
            }}
            @keyDown=${(e: { key: string; stopPropagation: () => void; target: HTMLElement }) => {
              if (e.key === "Enter") {
                main.openDetails(e, cfg, getGridTarget(cfg, "production"), "tap");
              }
            }}
          >
            <ha-icon class="small" .icon=${"mdi:arrow-left"}></ha-icon>

            ${displayValue(main.hass, config, grid.state.toGrid, {
              unit: grid.unit,
              unitWhiteSpace: grid.unit_white_space,
              decimals: grid.decimals,
            })}
          </span>`
        : nothing}
      ${((displayState === "two_way" ||
        displayState === undefined ||
        (displayState === "one_way_no_zero" && (grid.state.fromGrid ?? 0) > 0) ||
        (displayState === "one_way" && (grid.state.toGrid === null || grid.state.toGrid === 0))) &&
        grid.state.fromGrid !== null &&
        !grid.powerOutage.isOutage) ||
      (grid.powerOutage.isOutage && !!grid.powerOutage.entityGenerator)
        ? html` <span
            class="consumption"
            @click=${(e: MouseEvent) => {
              main.onEntityClick(e, grid, getGridTarget(cfg, "consumption"));
            }}
            @dblclick=${(e: MouseEvent) => {
              main.onEntityDoubleClick(e, grid, getGridTarget(cfg, "consumption"));
            }}
            @pointerdown=${(e: PointerEvent) => {
              main.onEntityPointerDown(e, cfg, getGridTarget(cfg, "consumption"));
            }}
            @pointerup=${(e: PointerEvent) => {
              main.onEntityPointerUp(e);
            }}
            @pointercancel=${(e: PointerEvent) => {
              main.onEntityPointerUp(e);
            }}
            @keyDown=${(e: { key: string; stopPropagation: () => void; target: HTMLElement }) => {
              if (e.key === "Enter") {
                main.openDetails(e, cfg, getGridTarget(cfg, "consumption"), "tap");
              }
            }}
          >
            <ha-icon class="small" .icon=${"mdi:arrow-right"}></ha-icon>
            ${displayValue(main.hass, config, grid.state.fromGrid, {
              unit: grid.unit,
              unitWhiteSpace: grid.unit_white_space,
              decimals: grid.decimals,
            })}
          </span>`
        : nothing}
      ${grid.powerOutage?.isOutage && !grid.powerOutage?.entityGenerator
        ? html`<span class="grid power-outage">${grid.powerOutage.name}</span>`
        : nothing}
    </div>
    <span class="label" title=${grid.name}>${grid.name}</span>
  </div>`;
};
