import { type FlowCardPlusConfig } from "@acenuke-cards/shared/types";

export const checkShouldShowDots = (config: FlowCardPlusConfig) => {
  if (config.enable_liquid_splines_master === false) {
    return false;
  }
  if (config.disable_dots === true) {
    return false;
  }
  if (typeof document !== "undefined" && document.visibilityState === "hidden") {
    return false;
  }
  return true;
};
