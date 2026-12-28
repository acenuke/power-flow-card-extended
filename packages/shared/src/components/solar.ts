import { getEntityStateWatts } from "@acenuke-cards/shared/states/utils/get-entity-state-watts";
import {
  type CardMainContext,
  type ConfigEntities,
  type FlowCardPlusConfig,
  type PowerFlowConfigEntities,
  type TemplatesObj,
} from "@acenuke-cards/shared/types";
import { displayValue } from "@acenuke-cards/shared/utils/display-value";
import { isNumberValue } from "@acenuke-cards/shared/utils/utils";
import { html, nothing } from "lit";
import { generalSecondarySpan } from "./spans/general-secondary-span";

export const solarElement = (
  main: CardMainContext,
  config: FlowCardPlusConfig,
  {
    entities,
    solar,
    templatesObj,
  }: {
    entities: ConfigEntities | PowerFlowConfigEntities;
    solar: any;
    templatesObj: TemplatesObj;
  }
) => {
  const disableEntityClick = config.clickable_entities === false;
  const templateResult = templatesObj.solarSecondary;
  const shouldShowSecondary = () => {
    if (templateResult) return true;
    if (config.entities.solar?.secondary_info?.display_zero === true) return true;
    if (!solar?.secondary?.state) return false;
    if (!isNumberValue(solar?.secondary?.state)) return true;

    const toleranceSet = config.entities.solar?.secondary_info?.display_zero_tolerance ?? 0;
    return (
      Number(solar.secondary.state) >= toleranceSet ||
      (config.entities.solar?.secondary_info?.accept_negative &&
        typeof Number(+solar.secondary.state) === "number")
    );
  };
  const sumTotalConfig = entities.solar?.secondary_info?.sum_total;
  const secondaryEntity = config.entities.solar?.secondary_info?.entity;
  const secondarySolarStateWatts = secondaryEntity
    ? Math.max(getEntityStateWatts(main.hass, secondaryEntity), 0)
    : 0;
  const bottomSolarState = sumTotalConfig
    ? solar.state.total - secondarySolarStateWatts
    : solar.state.total;

  const lowThresh = entities.solar?.glow_low_threshold ?? config.glow_low_threshold ?? 150;
  const highThresh = entities.solar?.glow_high_threshold ?? config.glow_high_threshold ?? 2000;
  const lowColor =
    entities.solar?.glow_low_color ?? config.glow_low_color ?? "var(--energy-solar-color, #ff9800)";
  const highColor = entities.solar?.glow_high_color ?? config.glow_high_color ?? "#ef5350";
  const watts = bottomSolarState || 0;

  let glowStyle = "";
  let glowClass = "";

  const isGlowEnabled =
    config.enable_glow_master !== false &&
    config.glow_master_toggle !== false &&
    entities.solar?.enable_glow !== false;
  const isAnimEnabled =
    config.enable_state_animations_master !== false && entities.solar?.enable_animations !== false;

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
        "box-shadow: 0 0 14px 3px var(--energy-solar-color), 0 0 28px 6px color-mix(in srgb, var(--energy-solar-color) 60%, transparent), inset 0 0 10px 1px color-mix(in srgb, var(--energy-solar-color) 35%, transparent);";
    }
  }

  const speedFactor = Math.min(watts / highThresh, 1);
  const spinDuration = speedFactor > 0 ? (3 / speedFactor).toFixed(1) : "0";
  const spinStyle =
    spinDuration !== "0" && isAnimEnabled
      ? `animation: spin ${spinDuration}s linear infinite;`
      : "";

  return html`<div class="circle-container solar">
    <span class="label">${solar.name}</span>
    <div
      class="circle ${glowClass} ${disableEntityClick ? "pointer-events-none" : ""}"
      style="${glowStyle}"
      @click=${(e: MouseEvent) => {
        main.onEntityClick(e, solar, solar.entity);
      }}
      @dblclick=${(e: MouseEvent) => {
        main.onEntityDoubleClick(e, solar, solar.entity);
      }}
      @pointerdown=${(e: PointerEvent) => {
        main.onEntityPointerDown(e, solar, solar.entity);
      }}
      @pointerup=${(e: PointerEvent) => {
        main.onEntityPointerUp(e);
      }}
      @pointercancel=${(e: PointerEvent) => {
        main.onEntityPointerUp(e);
      }}
      @keyDown=${(e: { key: string; stopPropagation: () => void; target: HTMLElement }) => {
        if (e.key === "Enter") {
          main.openDetails(e, solar, solar.entity, "tap");
        }
      }}
    >
      <ha-ripple .disabled=${disableEntityClick}></ha-ripple>
      ${shouldShowSecondary()
        ? generalSecondarySpan(main.hass, main, config, templatesObj, solar, "solar")
        : nothing}
      ${solar.icon !== " "
        ? html` <ha-icon
            class="spin-rotate"
            style="${spinStyle}"
            id="solar-icon"
            .icon=${solar.icon}
          ></ha-icon>`
        : nothing}
      ${entities.solar?.display_zero_state !== false || (bottomSolarState || 0) > 0
        ? html` <span class="solar">
            ${displayValue(main.hass, config, bottomSolarState, {
              unit: solar.state.unit,
              unitWhiteSpace: solar.state.unit_white_space,
              decimals: solar.state.decimals,
            })}
          </span>`
        : nothing}
    </div>
  </div>`;
};
