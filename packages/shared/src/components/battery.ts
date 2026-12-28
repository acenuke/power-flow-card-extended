import {
  type CardMainContext,
  type ConfigEntities,
  type FlowCardPlusConfig,
  type PowerFlowConfigEntities,
} from "@acenuke-cards/shared/types";
import { displayValue } from "@acenuke-cards/shared/utils/display-value";
import { html, nothing } from "lit";

export const batteryElement = (
  main: CardMainContext,
  config: FlowCardPlusConfig,
  {
    battery,
    entities,
  }: {
    battery: any;
    entities: ConfigEntities | PowerFlowConfigEntities;
  }
) => {
  const disableEntityClick = config.clickable_entities === false;

  const lowThresh = entities.battery?.glow_low_threshold ?? config.glow_low_threshold ?? 150;
  const highThresh = entities.battery?.glow_high_threshold ?? config.glow_high_threshold ?? 2000;
  const lowColor =
    entities.battery?.glow_low_color ??
    config.glow_low_color ??
    "var(--circle-battery-color, #f06292)";
  const highColor = entities.battery?.glow_high_color ?? config.glow_high_color ?? "#ef5350";
  const watts = Math.max(battery.state.toBattery || 0, battery.state.fromBattery || 0);

  let glowStyle = "";
  let glowClass = "";

  const isGlowEnabled =
    config.enable_glow_master !== false &&
    config.glow_master_toggle !== false &&
    entities.battery?.enable_glow !== false;
  const isAnimEnabled =
    config.enable_state_animations_master !== false &&
    entities.battery?.enable_animations !== false;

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
      const chargeSpeedFactor = Math.min(watts / highThresh, 1);
      const pulseDuration = chargeSpeedFactor > 0 ? (2.5 / chargeSpeedFactor).toFixed(1) : "0";
      if (pulseDuration !== "0" && watts > 10 && isAnimEnabled) {
        glowStyle = `--glow-color: var(--circle-battery-color, #f06292); animation: battery-pulse ${pulseDuration}s infinite alternate ease-in-out;`;
      } else {
        glowStyle =
          "box-shadow: 0 0 14px 3px var(--circle-battery-color), 0 0 28px 6px color-mix(in srgb, var(--circle-battery-color) 60%, transparent), inset 0 0 10px 1px color-mix(in srgb, var(--circle-battery-color) 35%, transparent);";
      }
    }
  }

  return html`<div class="circle-container battery">
    <div
      class="circle ${glowClass} ${disableEntityClick ? "pointer-events-none" : ""}"
      style="${glowStyle}"
      @click=${(e: MouseEvent) => {
        const target = entities.battery?.state_of_charge
          ? entities.battery?.state_of_charge
          : typeof entities.battery?.entity === "string"
            ? entities.battery?.entity
            : entities.battery?.entity.production;
        main.onEntityClick(e, battery, target);
      }}
      @dblclick=${(e: MouseEvent) => {
        const target = entities.battery?.state_of_charge
          ? entities.battery?.state_of_charge
          : typeof entities.battery?.entity === "string"
            ? entities.battery?.entity
            : entities.battery?.entity.production;
        main.onEntityDoubleClick(e, battery, target);
      }}
      @pointerdown=${(e: PointerEvent) => {
        const target = entities.battery?.state_of_charge
          ? entities.battery?.state_of_charge
          : typeof entities.battery?.entity === "string"
            ? entities.battery?.entity
            : entities.battery?.entity.production;
        main.onEntityPointerDown(e, battery, target);
      }}
      @pointerup=${(e: PointerEvent) => {
        main.onEntityPointerUp(e);
      }}
      @pointercancel=${(e: PointerEvent) => {
        main.onEntityPointerUp(e);
      }}
      @keyDown=${(e: { key: string; stopPropagation: () => void; target: HTMLElement }) => {
        if (e.key === "Enter") {
          const target = entities.battery?.state_of_charge
            ? entities.battery?.state_of_charge
            : typeof entities.battery?.entity === "string"
              ? entities.battery.entity
              : entities.battery?.entity.production;
          main.openDetails(e, battery, target, "tap");
        }
      }}
    >
      <ha-ripple .disabled=${disableEntityClick}></ha-ripple>
      ${battery.state_of_charge.state !== null && entities.battery?.show_state_of_charge !== false
        ? html` <span
            @click=${(e: MouseEvent) => {
              main.onEntityClick(e, battery, entities.battery?.state_of_charge);
            }}
            @dblclick=${(e: MouseEvent) => {
              main.onEntityDoubleClick(e, battery, entities.battery?.state_of_charge);
            }}
            @pointerdown=${(e: PointerEvent) => {
              main.onEntityPointerDown(e, battery, entities.battery?.state_of_charge);
            }}
            @pointerup=${(e: PointerEvent) => {
              main.onEntityPointerUp(e);
            }}
            @pointercancel=${(e: PointerEvent) => {
              main.onEntityPointerUp(e);
            }}
            @keyDown=${(e: { key: string; stopPropagation: () => void; target: HTMLElement }) => {
              if (e.key === "Enter") {
                main.openDetails(e, battery, entities.battery?.state_of_charge, "tap");
              }
            }}
            id="battery-state-of-charge-text"
          >
            ${displayValue(main.hass, config, battery.state_of_charge.state, {
              unit: battery.state_of_charge.unit ?? "%",
              unitWhiteSpace: battery.state_of_charge.unit_white_space,
              decimals: battery.state_of_charge.decimals,
              accept_negative: true,
            })}
          </span>`
        : nothing}
      ${battery.icon !== " "
        ? html` <ha-icon
            id="battery-icon"
            .icon=${battery.icon}
            @click=${(e: MouseEvent) => {
              main.onEntityClick(e, battery, entities.battery?.state_of_charge);
            }}
            @dblclick=${(e: MouseEvent) => {
              main.onEntityDoubleClick(e, battery, entities.battery?.state_of_charge);
            }}
            @pointerdown=${(e: PointerEvent) => {
              main.onEntityPointerDown(e, battery, entities.battery?.state_of_charge);
            }}
            @pointerup=${(e: PointerEvent) => {
              main.onEntityPointerUp(e);
            }}
            @pointercancel=${(e: PointerEvent) => {
              main.onEntityPointerUp(e);
            }}
            @keyDown=${(e: { key: string; stopPropagation: () => void; target: HTMLElement }) => {
              if (e.key === "Enter") {
                main.openDetails(e, battery, entities.battery?.state_of_charge, "tap");
              }
            }}
          ></ha-icon>`
        : nothing}
      ${entities.battery?.display_state === "two_way" ||
      entities.battery?.display_state === undefined ||
      (entities.battery?.display_state === "one_way_no_zero" && battery.state.toBattery > 0) ||
      (entities.battery?.display_state === "one_way" && battery.state.toBattery !== 0)
        ? html`<span
            class="battery-in"
            @click=${(e: MouseEvent) => {
              const target =
                typeof entities.battery!.entity === "string"
                  ? entities.battery!.entity!
                  : entities.battery!.entity!.production!;

              main.onEntityClick(e, entities.battery, target);
            }}
            @dblclick=${(e: MouseEvent) => {
              const target =
                typeof entities.battery!.entity === "string"
                  ? entities.battery!.entity!
                  : entities.battery!.entity!.production!;
              main.onEntityDoubleClick(e, entities.battery, target);
            }}
            @pointerdown=${(e: PointerEvent) => {
              const target =
                typeof entities.battery!.entity === "string"
                  ? entities.battery!.entity!
                  : entities.battery!.entity!.production!;
              main.onEntityPointerDown(e, entities.battery, target);
            }}
            @pointerup=${(e: PointerEvent) => {
              main.onEntityPointerUp(e);
            }}
            @pointercancel=${(e: PointerEvent) => {
              main.onEntityPointerUp(e);
            }}
            @keyDown=${(e: { key: string; stopPropagation: () => void; target: HTMLElement }) => {
              if (e.key === "Enter") {
                const target =
                  typeof entities.battery!.entity === "string"
                    ? entities.battery!.entity!
                    : entities.battery!.entity!.production!;

                main.openDetails(e, entities.battery, target, "tap");
              }
            }}
          >
            <ha-icon class="small" .icon=${"mdi:arrow-down"}></ha-icon>
            ${displayValue(main.hass, config, battery.state.toBattery, {
              unit: battery.unit,
              unitWhiteSpace: battery.unit_white_space,
              decimals: battery.decimals,
            })}</span
          >`
        : nothing}
      ${entities.battery?.display_state === "two_way" ||
      entities.battery?.display_state === undefined ||
      (entities.battery?.display_state === "one_way_no_zero" && battery.state.fromBattery > 0) ||
      (entities.battery?.display_state === "one_way" &&
        (battery.state.toBattery === 0 || battery.state.fromBattery !== 0))
        ? html`<span
            class="battery-out"
            @click=${(e: MouseEvent) => {
              const target =
                typeof entities.battery!.entity === "string"
                  ? entities.battery!.entity!
                  : entities.battery!.entity!.consumption!;

              main.onEntityClick(e, entities.battery, target);
            }}
            @dblclick=${(e: MouseEvent) => {
              const target =
                typeof entities.battery!.entity === "string"
                  ? entities.battery!.entity!
                  : entities.battery!.entity!.consumption!;
              main.onEntityDoubleClick(e, entities.battery, target);
            }}
            @pointerdown=${(e: PointerEvent) => {
              const target =
                typeof entities.battery!.entity === "string"
                  ? entities.battery!.entity!
                  : entities.battery!.entity!.consumption!;
              main.onEntityPointerDown(e, entities.battery, target);
            }}
            @pointerup=${(e: PointerEvent) => {
              main.onEntityPointerUp(e);
            }}
            @pointercancel=${(e: PointerEvent) => {
              main.onEntityPointerUp(e);
            }}
            @keyDown=${(e: { key: string; stopPropagation: () => void; target: HTMLElement }) => {
              if (e.key === "Enter") {
                const target =
                  typeof entities.battery!.entity === "string"
                    ? entities.battery!.entity!
                    : entities.battery!.entity!.consumption!;

                main.openDetails(e, entities.battery, target, "tap");
              }
            }}
          >
            <ha-icon class="small" .icon=${"mdi:arrow-up"}></ha-icon>
            ${displayValue(main.hass, config, battery.state.fromBattery, {
              unit: battery.unit,
              unitWhiteSpace: battery.unit_white_space,
              decimals: battery.decimals,
            })}</span
          >`
        : nothing}
    </div>
    <span class="label">${battery.name}</span>
  </div>`;
};
