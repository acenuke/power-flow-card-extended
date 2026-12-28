const isPlainObject = (value: unknown): value is Record<string, any> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/**
 * Flatten legacy `main_params` and `visual_glow_effects` nested objects into the parent entity
 * config while preserving precedence for any top-level keys already set.
 */
export const flattenLegacyEditorGroups = <T extends Record<string, any>>(
  obj: T | undefined
): T | undefined => {
  if (!isPlainObject(obj)) return obj;

  const hasMainParams = Object.prototype.hasOwnProperty.call(obj, "main_params");
  const hasVisualGlow = Object.prototype.hasOwnProperty.call(obj, "visual_glow_effects");
  if (!hasMainParams && !hasVisualGlow) return obj;

  const { main_params, visual_glow_effects, ...rest } = obj;
  return {
    ...(isPlainObject(main_params) ? main_params : {}),
    ...(isPlainObject(visual_glow_effects) ? visual_glow_effects : {}),
    ...rest,
  } as T;
};
