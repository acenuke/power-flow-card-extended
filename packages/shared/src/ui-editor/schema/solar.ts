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
      selector: { boolean: {} },
    },
    {
      name: "color_icon",
      label: "Color Icon",
      selector: { boolean: {} },
    },
    {
      name: "display_zero",
      label: "Display Zero",
      selector: { boolean: {} },
      default: true,
    },
    {
      name: "display_zero_state",
      label: "Display State When Zero?",
      selector: { boolean: {} },
      default: true,
    },
    {
      name: "display_zero_tolerance",
      label: "Display Zero Tolerance",
      selector: { number: { mode: "box", min: 0, max: 1000000, step: 0.1 } },
    },
    {
      name: "invert_state",
      label: "Invert State",
      selector: { boolean: {} },
    },
  ],
};

export const solarSchema = [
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
            label: "Enable State Animations (Solar icon spin proportional to generation)",
            selector: { boolean: {} },
            default: true,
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
    name: "color",
    label: "Color",
    selector: { color_rgb: {} },
  },
  {
    title: localize("editor.secondary_info"),
    iconPath: mdiInformationOutline,
    name: "secondary_info",
    type: "expandable",
    schema: [
      ...secondaryInfoSchema,
      { name: "sum_total", label: "Sum Total", selector: { boolean: {} } },
    ],
  },
  {
    title: localize("editor.action"),
    iconPath: mdiGestureTap,
    type: "expandable",
    flatten: true,
    schema: actionSchema,
  },
] as const;
