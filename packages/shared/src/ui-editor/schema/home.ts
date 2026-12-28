import localize from "@acenuke-cards/shared/i18n";
import {
  mdiFlare,
  mdiGestureTap,
  mdiInformationOutline,
  mdiPaletteOutline,
  mdiTune,
} from "@mdi/js";
import {
  actionSchema,
  getBaseMainConfigSchema,
  glowConfigSchema,
  secondaryInfoSchema,
} from "./_schema-base";

const mainSchema = {
  ...getBaseMainConfigSchema(),
  schema: [
    ...getBaseMainConfigSchema().schema,
    {
      name: "color_value",
      label: "Color Value",
      selector: {
        select: {
          options: [
            { value: true, label: "Color dynamically" },
            { value: false, label: "Do Not Color" },
            { value: "solar", label: "Solar" },
            { value: "grid", label: "Grid" },
            { value: "battery", label: "Battery" },
          ],
          mode: "dropdown",
        },
      },
    },
    {
      name: "color_icon",
      label: "Color Icon",
      selector: {
        select: {
          options: [
            { value: true, label: "Color dynamically" },
            { value: false, label: "Do Not Color" },
            { value: "solar", label: "Solar" },
            { value: "grid", label: "Grid" },
            { value: "battery", label: "Battery" },
          ],
          mode: "dropdown",
        },
      },
    },
    {
      name: "subtract_individual",
      label: "Subtract Individual",
      selector: { boolean: {} },
    },
    {
      name: "override_state",
      label: "Override State (With Home Entity)",
      selector: { boolean: {} },
    },
    {
      name: "show_non_fossil_color",
      label: "Show Fossil Fuel / Low-Carbon in Circle Colors",
      selector: { boolean: {} },
      default: true,
    },
    {
      name: "hide",
      label: "Hide Home",
      selector: { boolean: {} },
    },
  ],
};

export const homeSchema = [
  {
    name: "entity",
    selector: { entity: {} },
  },
  {
    title: "Core Parameters & Behaviors",
    iconPath: mdiTune,
    type: "expandable",
    flatten: true,
    schema: [mainSchema],
  },
  {
    title: "Glow & Visual Animations",
    iconPath: mdiFlare,
    type: "expandable",
    flatten: true,
    schema: [
      {
        type: "grid",
        column_min_width: "200px",
        schema: [
          {
            name: "enable_glow",
            label: "Enable Glow Aura",
            selector: { boolean: {} },
            default: true,
          },
          {
            name: "enable_animations",
            label: "Enable High-Load Alert Pulse (when above high threshold)",
            selector: { boolean: {} },
            default: true,
          },
          {
            name: "circle_animation",
            label: "Circle Ring Animation Enabled",
            default: true,
            selector: { boolean: {} },
          },
        ],
      },
      {
        title: "Glow Thresholds & Colors",
        iconPath: mdiPaletteOutline,
        type: "expandable",
        flatten: true,
        schema: [
          {
            type: "grid",
            column_min_width: "200px",
            schema: [...glowConfigSchema],
          },
        ],
      },
    ],
  },
  {
    title: localize("editor.secondary_info"),
    iconPath: mdiInformationOutline,
    name: "secondary_info",
    type: "expandable",
    schema: secondaryInfoSchema,
  },
  {
    title: localize("editor.action"),
    iconPath: mdiGestureTap,
    type: "expandable",
    flatten: true,
    schema: actionSchema,
  },
] as const;
