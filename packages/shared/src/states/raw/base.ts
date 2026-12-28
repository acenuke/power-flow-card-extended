import { getEntityStateWatts } from "@acenuke-cards/shared/states/utils/get-entity-state-watts";
import { isEntityInverted } from "@acenuke-cards/shared/states/utils/is-entity-inverted";
import { getFirstEntityName } from "@acenuke-cards/shared/states/utils/mutli-entity";
import { onlyNegative, onlyPositive } from "@acenuke-cards/shared/states/utils/negative-positive";
import { type FlowCardPlusConfig } from "@acenuke-cards/shared/types";
import { isNumberValue } from "@acenuke-cards/shared/utils/utils";
import { type HomeAssistant } from "custom-card-helpers";

type BaseEntityField = Exclude<
  keyof FlowCardPlusConfig["entities"],
  "individual" | "individual1" | "individual2" | "individual_auto_discovery" | "floors" | "rooms"
>;

export const getSecondaryState = (
  hass: HomeAssistant,
  config: FlowCardPlusConfig,
  field: BaseEntityField
) => {
  const rawField = config.entities?.[field];
  const fieldConfig = Array.isArray(rawField) ? rawField[0] : rawField;
  const entity = fieldConfig?.secondary_info?.entity;

  if (typeof entity !== "string") return null;

  const entityObj = hass.states[getFirstEntityName(entity)];
  if (!entityObj) return null;
  const secondaryState = entityObj.state;

  if (isNumberValue(secondaryState)) return Number(secondaryState);

  return secondaryState;
};

export const getFieldInState = (
  hass: HomeAssistant,
  config: FlowCardPlusConfig,
  field: BaseEntityField
) => {
  const rawField = config.entities[field];
  const fieldConfig = Array.isArray(rawField) ? rawField[0] : rawField;
  const entity = fieldConfig?.entity;

  if (entity === undefined) return null;

  if (typeof entity === "string") {
    const state = getEntityStateWatts(hass, entity);

    if (isEntityInverted(config, field)) return onlyPositive(state);

    return onlyNegative(state);
  }
  if (!entity?.production) return null;
  return getEntityStateWatts(hass, entity.production);
};

export const getFieldOutState = (
  hass: HomeAssistant,
  config: FlowCardPlusConfig,
  field: BaseEntityField
) => {
  const rawField = config.entities[field];
  const fieldConfig = Array.isArray(rawField) ? rawField[0] : rawField;
  const entity = fieldConfig?.entity;

  if (entity === undefined) return null;

  if (typeof entity === "string") {
    const state = getEntityStateWatts(hass, entity);

    if (isEntityInverted(config, field)) return onlyNegative(state);

    return onlyPositive(state);
  }
  if (!entity?.consumption) return null;
  return getEntityStateWatts(hass, entity.consumption);
};
