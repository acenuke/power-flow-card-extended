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
      default: true,
    },
    {
      name: "color_icon",
      label: "Color Icon",
      selector: { boolean: {} },
      default: true,
    },
    {
      name: "display_zero",
      label: "Display Zero",
      selector: { boolean: {} },
      default: false,
    },
    {
      name: "display_zero_state",
      label: "Display Zero State",
      selector: { boolean: {} },
      default: true,
    },
    {
      name: "display_zero_tolerance",
      label: "Display Zero Tolerance",
      selector: { number: { mode: "box", min: 0, max: 1000000, step: 0.1 } },
    },
    {
      name: "unit_of_measurement",
      label: "Unit of Measurement",
      selector: { text: {} },
    },
    {
      name: "decimals",
      label: "Decimals",
      selector: { number: { mode: "box", min: 0, max: 4, step: 1 } },
    },
  ],
};

const animationsSchema = [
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
        label: "Enable State Animations (Ambient slow breathing pulse when active)",
        selector: { boolean: {} },
        default: true,
      },
      {
        name: "calculate_flow_rate",
        label: "Calculate Flow Rate",
        selector: { boolean: {} },
      },
      {
        name: "inverted_animation",
        label: "Invert Flow Animation",
        selector: { boolean: {} },
      },
      {
        name: "show_direction",
        label: "Show Flow Direction Arrow",
        selector: { boolean: {} },
      },
      {
        name: "unit_white_space",
        label: "Unit White Space",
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
];

export const individualSchema = [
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
    schema: animationsSchema,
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
