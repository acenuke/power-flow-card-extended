import { type FlowCardPlusConfig } from "@acenuke-cards/shared/types";

export const isEnergyCard = (config: FlowCardPlusConfig) => {
  return config.type.includes("energy-flow-card-plus");
};
