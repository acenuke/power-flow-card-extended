import localize from "@acenuke-cards/shared/i18n";
import {
  mdiFlare,
  mdiGestureTap,
  mdiInformationOutline,
  mdiPaletteOutline,
  mdiTransmissionTowerOff,
  mdiTune,
} from "@mdi/js";
import {
  actionSchema,
  customColorsSchema,
  getBaseMainConfigSchema,
  getEntityCombinedSelectionSchema,
  getEntitySeparatedSelectionSchema,
  glowConfigSchema,
  secondaryInfoSchema,
} from "./_schema-base";

const mainSchema = {
  ...getBaseMainConfigSchema("grid"),
  schema: [
    ...getBaseMainConfigSchema("grid").schema,
    {
      name: "invert_state",
      label: "Invert State (Default: false)",
      selector: { boolean: {} },
    },
    {
      name: "color_value",
      label: "Color of Value (Default: true)",
      selector: { boolean: {} },
      default: true,
    },
    {
      name: "display_zero",
      label: "Display Zero (Default: true)",
      selector: { boolean: {} },
      default: true,
    },
  ],
};

const powerOutageGridSchema = [
  {
    type: "grid",
    column_min_width: "200px",
    schema: [
      { name: "entity", selector: { entity: {} } },
      {
        name: "entity_generator",
        label: "Generator Entity (Default: none)",
        selector: { entity: {} },
      },
      {
        name: "label_alert",
        label: "Outage Label (Default: Power Outage)",
        selector: { text: {} },
      },
      {
        name: "icon_alert",
        label: "Outage Icon (Default: mdi:transmission-tower-off)",
        selector: { icon: {} },
      },
      { name: "state_alert", label: "Outage State (Default: on)", selector: { text: {} } },
    ],
  },
] as const;

export const gridSchema = [
  getEntityCombinedSelectionSchema(),
  getEntitySeparatedSelectionSchema(),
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
            label: "Enable Glow Aura (Default: true)",
            selector: { boolean: {} },
            default: true,
          },
          {
            name: "enable_animations",
            label: "Enable State Animations (Pulsing high-import grid alerts) (Default: true)",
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
    title: localize("editor.secondary_info"),
    iconPath: mdiInformationOutline,
    name: "secondary_info",
    type: "expandable",
    schema: secondaryInfoSchema,
  },
  {
    title: localize("editor.power_outage"),
    iconPath: mdiTransmissionTowerOff,
    name: "power_outage",
    type: "expandable",
    schema: powerOutageGridSchema,
  },
  {
    title: localize("editor.action"),
    iconPath: mdiGestureTap,
    type: "expandable",
    flatten: true,
    schema: actionSchema,
  },
] as const;
