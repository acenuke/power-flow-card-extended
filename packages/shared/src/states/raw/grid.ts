import { getEntityStateWatts } from "@acenuke-cards/shared/states/utils/get-entity-state-watts";
import { getFirstEntityName } from "@acenuke-cards/shared/states/utils/mutli-entity";
import { onlyNegative, onlyPositive } from "@acenuke-cards/shared/states/utils/negative-positive";
import { type FlowCardPlusConfig, type Grid } from "@acenuke-cards/shared/types";
import { isNumberValue } from "@acenuke-cards/shared/utils/utils";
import { type HomeAssistant } from "custom-card-helpers";
import { getFieldInState, getFieldOutState, getSecondaryState } from "./base";

export const normalizeGridConfigs = (grid?: Grid | Grid[]): Grid[] => {
  if (!grid) return [];
  return Array.isArray(grid) ? grid : [grid];
};

export const getSingleGridConsumptionState = (
  hass: HomeAssistant,
  gridConfig: Grid | undefined
): number | null => {
  const entity = gridConfig?.entity;
  if (entity === undefined) return null;
  if (typeof entity === "string") {
    const state = getEntityStateWatts(hass, entity);
    if (gridConfig?.invert_state) return onlyNegative(state);
    return onlyPositive(state);
  }
  if (!entity?.consumption) return null;
  return getEntityStateWatts(hass, entity.consumption);
};

export const getSingleGridProductionState = (
  hass: HomeAssistant,
  gridConfig: Grid | undefined
): number | null => {
  const entity = gridConfig?.entity;
  if (entity === undefined) return null;
  if (typeof entity === "string") {
    const state = getEntityStateWatts(hass, entity);
    if (gridConfig?.invert_state) return onlyPositive(state);
    return onlyNegative(state);
  }
  if (!entity?.production) return null;
  return getEntityStateWatts(hass, entity.production);
};

export const getSingleGridSecondaryState = (
  hass: HomeAssistant,
  gridConfig: Grid | undefined
): string | number | null => {
  const entity = gridConfig?.secondary_info?.entity;
  if (typeof entity !== "string") return null;
  const entityObj = hass.states[getFirstEntityName(entity)];
  if (!entityObj) return null;
  const secondaryState = entityObj.state;
  if (isNumberValue(secondaryState)) return Number(secondaryState);
  return secondaryState;
};

export const getGridConsumptionState = (hass: HomeAssistant, config: FlowCardPlusConfig) => {
  const gridConfigs = normalizeGridConfigs(config.entities?.grid);
  if (gridConfigs.length <= 1) {
    return getFieldOutState(hass, config, "grid");
  }
  let hasAny = false;
  let sum = 0;
  for (const gridCfg of gridConfigs) {
    const val = getSingleGridConsumptionState(hass, gridCfg);
    if (val !== null) {
      hasAny = true;
      sum += val;
    }
  }
  return hasAny ? sum : null;
};

export const getGridProductionState = (hass: HomeAssistant, config: FlowCardPlusConfig) => {
  const gridConfigs = normalizeGridConfigs(config.entities?.grid);
  if (gridConfigs.length <= 1) {
    return getFieldInState(hass, config, "grid");
  }
  let hasAny = false;
  let sum = 0;
  for (const gridCfg of gridConfigs) {
    const val = getSingleGridProductionState(hass, gridCfg);
    if (val !== null) {
      hasAny = true;
      sum += val;
    }
  }
  return hasAny ? sum : null;
};

export const getGridSecondaryState = (hass: HomeAssistant, config: FlowCardPlusConfig) =>
  getSecondaryState(hass, config, "grid");
