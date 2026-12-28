import { type FlowCardPlusConfig } from "@acenuke-cards/shared/types";

type InvertibleEntityType = Exclude<
  keyof FlowCardPlusConfig["entities"],
  "individual" | "individual1" | "individual2" | "individual_auto_discovery" | "floors" | "rooms"
>;

export const isEntityInverted = (config: FlowCardPlusConfig, entityType: InvertibleEntityType) => {
  const rawField = config.entities[entityType];
  const fieldConfig = Array.isArray(rawField) ? rawField[0] : rawField;
  return !!fieldConfig?.invert_state;
};
