import {
  type ActionConfigSet,
  type CardMainContext,
  type FlowCardPlusConfig,
  type TemplatesObj,
} from "@acenuke-cards/shared/types";
import { displayValue } from "@acenuke-cards/shared/utils/display-value";
import { isNumberValue } from "@acenuke-cards/shared/utils/utils";
import { type HomeAssistant } from "custom-card-helpers";
import { nothing } from "lit";
import { baseSecondarySpan } from "./base-secondary-span";

type SecondaryKey = "grid" | "solar" | "home" | "nonFossilFuel";

export const generalSecondarySpan = (
  hass: HomeAssistant,
  main: CardMainContext,
  config: FlowCardPlusConfig,
  templatesObj: TemplatesObj,
  field: {
    secondary: {
      has: any;
      template: any;
      entity: any;
      icon: any;
      state: string | number | null;
      unit: string | undefined;
      unit_white_space: boolean | undefined;
      decimals: number | undefined;
      accept_negative: boolean | undefined;
      displayZero?: boolean;
      displayZeroTolerance?: number;
      tap_action?: ActionConfigSet["tap_action"];
      hold_action?: ActionConfigSet["hold_action"];
      double_tap_action?: ActionConfigSet["double_tap_action"];
    };
  },
  key: SecondaryKey
) => {
  if (!field?.secondary?.has && !field?.secondary?.template) return nothing;
  if (!field.secondary.template && isNumberValue(field.secondary.state)) {
    const numericState = Number(field.secondary.state);
    const tolerance = field.secondary.displayZeroTolerance ?? 0;
    if (
      field.secondary.displayZero === false &&
      (field.secondary.accept_negative ? numericState === 0 : numericState <= tolerance)
    ) {
      return nothing;
    }
    if (tolerance > 0 && field.secondary.displayZero !== true && numericState < tolerance) {
      return nothing;
    }
  }

  return baseSecondarySpan({
    main,
    className: key,
    entityId: field.secondary.entity,
    icon: field.secondary.icon,
    value: displayValue(hass, config, field.secondary.state, {
      unit: field.secondary.unit,
      unitWhiteSpace: field.secondary.unit_white_space,
      decimals: field.secondary.decimals,
      accept_negative: field.secondary.accept_negative,
    }),
    actions: {
      tap_action: field.secondary.tap_action,
      hold_action: field.secondary.hold_action,
      double_tap_action: field.secondary.double_tap_action,
    },
    template: templatesObj[`${key}Secondary`],
  });
};
