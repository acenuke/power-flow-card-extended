import localize from "@acenuke-cards/shared/i18n";
import { mdiBatteryCharging, mdiFlare, mdiGestureTap, mdiPaletteOutline, mdiTune } from "@mdi/js";
import {
  actionSchema,
  customColorsSchema,
  getBaseMainConfigSchema,
  getEntityCombinedSelectionSchema,
  getEntitySeparatedSelectionSchema,
  glowConfigSchema,
} from "./_schema-base";

const mainSchema = {
  ...getBaseMainConfigSchema("battery"),

  schema: [
    ...getBaseMainConfigSchema("battery").schema,
    {
      name: "invert_state",
      label: "Invert State",
      selector: { boolean: {} },
    },
    {
      name: "color_value",
      label: "Color of Value",
      selector: { boolean: {} },
      default: true,
    },
    {
      name: "display_zero",
      label: "Display Zero",
      selector: { boolean: {} },
      default: true,
    },
  ],
};

const stateOfChargeSchema = [
  {
    name: "state_of_charge",
    label: "State of Charge Entity",
    selector: { entity: {} },
  },
  {
    name: "",
    type: "grid",
    column_min_width: "200px",
    schema: [
      {
        name: "state_of_charge_unit",
        label: "Unit",
        selector: { text: {} },
      },
      {
        name: "state_of_charge_unit_white_space",
        label: "Unit White Space",
        default: true,
        selector: { boolean: {} },
      },
      {
        name: "state_of_charge_decimals",
        label: "Decimals",
        selector: { number: { mode: "box", min: 0, max: 4, step: 1 } },
      },
      {
        name: "show_state_of_charge",
        label: "Show State of Charge",
        selector: { boolean: {} },
        default: true,
      },
      {
        name: "color_state_of_charge_value",
        label: "Color of Value",
        selector: {
          select: {
            options: [
              { value: "no_color", label: localize("editor.no_color") },
              { value: "color_dynamically", label: localize("editor.color_dynamically") },
              { value: "production", label: localize("editor.production") },
              { value: "consumption", label: localize("editor.consumption") },
            ],
            mode: "dropdown",
          },
        },
      },
    ],
  },
];

export const batterySchema = [
  getEntityCombinedSelectionSchema(),
  getEntitySeparatedSelectionSchema(),
  {
    title: localize("editor.state_of_charge"),
    iconPath: mdiBatteryCharging,
    type: "expandable",
    flatten: true,
    schema: stateOfChargeSchema,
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
            label: "Enable State Animations (Outer ring charge/discharge breathing)",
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
  customColorsSchema,
  {
    title: localize("editor.action"),
    iconPath: mdiGestureTap,
    type: "expandable",
    flatten: true,
    schema: actionSchema,
  },
] as const;
