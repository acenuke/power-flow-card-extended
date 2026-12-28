import { type IndividualObject } from "@acenuke-cards/shared/states/raw/individual/get-individual-object";
import {
  type CardMainContext,
  type ConfigEntities,
  type FlowCardPlusConfig,
  type NewDur,
  type PowerFlowConfigEntities,
  type TemplatesObj,
} from "@acenuke-cards/shared/types";
import { html, nothing, svg } from "lit";
import { generalSecondarySpan } from "./spans/general-secondary-span";

interface Home {
  home: any;
  entities: ConfigEntities | PowerFlowConfigEntities;
  templatesObj: TemplatesObj;
  grid: any;
  newDur: NewDur;
  homeUsageToDisplay: string;
  homeSolarCircumference: number;
  CIRCLE_CIRCUMFERENCE: number;
  homeBatteryCircumference: number;
  homeNonFossilCircumference: number;
  homeGridCircumference: number;
  homeGlowColor?: string;
  gridSegments?: Array<{ circumference: number; color: string }>;
  individual: IndividualObject[];
}

export const homeElement = (
  main: CardMainContext,
  config: FlowCardPlusConfig,
  {
    home,
    entities,
    templatesObj,
    homeUsageToDisplay,
    homeSolarCircumference,
    CIRCLE_CIRCUMFERENCE,
    homeBatteryCircumference,
    homeNonFossilCircumference,
    homeGridCircumference,
    homeGlowColor,
    gridSegments,
    individual,
  }: Home
) => {
  const showHomeLabel = individual.filter((i) => i.has).length <= 1;
  const isHomeEntityDefined = entities.home?.entity !== undefined;
  const noActionSet = ["none", undefined];
  const staticAction =
    !noActionSet.includes(entities.home?.tap_action?.action) ||
    !noActionSet.includes(entities.home?.hold_action?.action) ||
    !noActionSet.includes(entities.home?.double_tap_action?.action);
  const isClickable = isHomeEntityDefined || staticAction;
  const disableEntityClick = config.clickable_entities === false || !isClickable;

  const lowThresh = entities.home?.glow_low_threshold ?? config.glow_low_threshold ?? 150;
  const highThresh = entities.home?.glow_high_threshold ?? config.glow_high_threshold ?? 2000;
  const activeColor = homeGlowColor || "var(--text-home-color, var(--primary-color))";
  const lowColor =
    entities.home?.glow_low_color ??
    config.glow_low_color ??
    (homeGlowColor || "var(--text-home-color, var(--primary-color))");
  const highColor = entities.home?.glow_high_color ?? config.glow_high_color ?? "#ef5350";
  const watts = typeof home?.state === "number" ? home.state : Number(home?.state?.total || 0);

  let glowStyle = "";
  let glowClass = "";

  const isGlowEnabled =
    config.enable_glow_master !== false &&
    config.glow_master_toggle !== false &&
    entities.home?.enable_glow !== false;
  const isAnimEnabled =
    config.enable_state_animations_master !== false && entities.home?.enable_animations !== false;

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
      glowStyle = `box-shadow: 0 0 14px 3px ${activeColor}, 0 0 28px 6px color-mix(in srgb, ${activeColor} 55%, transparent), inset 0 0 10px 1px color-mix(in srgb, ${activeColor} 35%, transparent);`;
    }
  }

  return html`
    <div class="circle-container home">
      <div
        class="circle ${glowClass} ${disableEntityClick ? "pointer-events-none" : ""}"
        id="home-circle"
        style="${glowStyle}"
        @click=${(e: MouseEvent) => {
          main.onEntityClick(e, entities.home, entities.home?.entity);
        }}
        @dblclick=${(e: MouseEvent) => {
          main.onEntityDoubleClick(e, entities.home, entities.home?.entity);
        }}
        @pointerdown=${(e: PointerEvent) => {
          main.onEntityPointerDown(e, entities.home, entities.home?.entity);
        }}
        @pointerup=${(e: PointerEvent) => {
          main.onEntityPointerUp(e);
        }}
        @pointercancel=${(e: PointerEvent) => {
          main.onEntityPointerUp(e);
        }}
        @keyDown=${(e: { key: string; stopPropagation: () => void; target: HTMLElement }) => {
          if (e.key === "Enter") {
            main.openDetails(e, entities.home, entities.home?.entity, "tap");
          }
        }}
      >
        <ha-ripple .disabled=${disableEntityClick}></ha-ripple>
        ${generalSecondarySpan(main.hass, main, config, templatesObj, home, "home")}
        ${home.icon !== " " ? html`<ha-icon id="home-icon" .icon=${home.icon}></ha-icon>` : nothing}
        ${homeUsageToDisplay}
        <svg class="home-circle-sections">
          ${homeSolarCircumference !== undefined
            ? svg`<circle
                  class="solar"
                  cx="40"
                  cy="40"
                  r="38"
                  stroke-dasharray="${homeSolarCircumference} ${CIRCLE_CIRCUMFERENCE -
                  homeSolarCircumference}"
                  shape-rendering="geometricPrecision"
                  stroke-dashoffset="-${CIRCLE_CIRCUMFERENCE - homeSolarCircumference}"
                />`
            : nothing}
          ${homeBatteryCircumference
            ? svg`<circle
                  class="battery"
                  cx="40"
                  cy="40"
                  r="38"
                  stroke-dasharray="${homeBatteryCircumference} ${CIRCLE_CIRCUMFERENCE -
                  homeBatteryCircumference}"
                  stroke-dashoffset="-${CIRCLE_CIRCUMFERENCE -
                  homeBatteryCircumference -
                  (homeSolarCircumference || 0)}"
                  shape-rendering="geometricPrecision"
                />`
            : nothing}
          ${homeNonFossilCircumference > 0
            ? svg`<circle
                  class="low-carbon"
                  cx="40"
                  cy="40"
                  r="38"
                  stroke-dasharray="${homeNonFossilCircumference} ${CIRCLE_CIRCUMFERENCE -
                  homeNonFossilCircumference}"
                  stroke-dashoffset="-${CIRCLE_CIRCUMFERENCE -
                  homeNonFossilCircumference -
                  (homeBatteryCircumference || 0) -
                  (homeSolarCircumference || 0)}"
                  shape-rendering="geometricPrecision"
                />`
            : nothing}
          ${gridSegments && gridSegments.length > 1
            ? (() => {
                let offset = 0;
                return gridSegments.map((seg) => {
                  const node = svg`<circle
                      class="grid"
                      cx="40"
                      cy="40"
                      r="38"
                      style="${`stroke: ${seg.color};`}"
                      stroke-dasharray="${seg.circumference} ${CIRCLE_CIRCUMFERENCE -
                      seg.circumference}"
                      stroke-dashoffset="${-offset}"
                      shape-rendering="geometricPrecision"
                    />`;
                  offset += seg.circumference;
                  return node;
                });
              })()
            : svg`<circle
                  class="grid"
                  cx="40"
                  cy="40"
                  r="38"
                  stroke-dasharray="${homeGridCircumference ??
                  CIRCLE_CIRCUMFERENCE -
                    homeSolarCircumference! -
                    (homeBatteryCircumference || 0)} ${homeGridCircumference !== undefined
                    ? CIRCLE_CIRCUMFERENCE - homeGridCircumference
                    : homeSolarCircumference! + (homeBatteryCircumference || 0)}"
                  stroke-dashoffset="0"
                  shape-rendering="geometricPrecision"
                />`}
        </svg>
      </div>
      ${!showHomeLabel
        ? html`<span class="label"></span>`
        : html`<span class="label">${home.name}</span>`}
    </div>
  `;
};
