import { type ConfigEntity } from "@acenuke-cards/shared/types";
import { type HomeAssistant } from "custom-card-helpers";
import { getEntityStateObj } from "../states/utils/get-entity-state-obj";

export const computeFieldIcon = (
  _hass: HomeAssistant,
  field: ConfigEntity | undefined,
  fallback: string
): string => {
  if (field?.icon) return field.icon;

  return fallback;
};

export const computeFieldName = (
  hass: HomeAssistant,
  field: ConfigEntity | undefined,
  fallback: string
): string => {
  if (field?.name) return field.name;

  const entityId =
    typeof field?.entity === "string"
      ? field.entity
      : field?.entity?.consumption || field?.entity?.production;

  if (entityId) {
    const friendlyName = getEntityStateObj(hass, entityId)?.attributes?.friendly_name;
    if (friendlyName) return friendlyName;
  }

  return fallback;
};
