import { glowConfigSchema } from "@acenuke-cards/shared/ui-editor/schema/_schema-base";
import { batterySchema } from "@acenuke-cards/shared/ui-editor/schema/battery";
import { displayZeroLinesSchema } from "@acenuke-cards/shared/ui-editor/schema/display-zero-lines";
import { nonFossilSchema } from "@acenuke-cards/shared/ui-editor/schema/fossil-fuel-percentage";
import { gridSchema } from "@acenuke-cards/shared/ui-editor/schema/grid";
import { homeSchema } from "@acenuke-cards/shared/ui-editor/schema/home";
import { individualSchema } from "@acenuke-cards/shared/ui-editor/schema/individual";
import { solarSchema } from "@acenuke-cards/shared/ui-editor/schema/solar";
import {
  mdiBatteryHigh,
  mdiDecimal,
  mdiEyeOffOutline,
  mdiFlare,
  mdiHome,
  mdiLeaf,
  mdiPaletteOutline,
  mdiSpeedometer,
  mdiTransmissionTower,
  mdiViewDashboardOutline,
  mdiWeatherSunny,
} from "@mdi/js";
import memoizeOne from "memoize-one";
import { any, assign, boolean, integer, number, object, optional, string } from "superstruct";

const baseLovelaceCardConfig = object({
  type: string(),
  view_layout: optional(any()),
  layout_options: optional(any()),
  grid_options: optional(any()),
  visibility: optional(any()),
  disabled: optional(boolean()),
  card_mod: optional(any()),
});

export const cardConfigStruct = assign(
  baseLovelaceCardConfig,
  object({
    title: optional(string()),
    theme: optional(string()),
    dashboard_link: optional(string()),
    dashboard_link_label: optional(string()),
    second_dashboard_link: optional(string()),
    second_dashboard_link_label: optional(string()),
    inverted_entities: optional(any()),
    base_decimals: optional(integer()),
    kilo_decimals: optional(integer()),
    mega_decimals: optional(integer()),
    mega_threshold: optional(number()),
    min_flow_rate: optional(number()),
    max_flow_rate: optional(number()),
    min_expected_power: optional(number()),
    max_expected_power: optional(number()),
    kilo_threshold: optional(number()),
    clickable_entities: optional(boolean()),
    transparency_zero_lines: optional(number()),
    greyout_zero_lines: optional(boolean()),
    display_zero_lines: optional(any()),
    use_new_flow_rate_model: optional(boolean()),
    full_size: optional(boolean()),
    style_ha_card: optional(any()),
    style_card_content: optional(any()),
    disable_dots: optional(boolean()),
    no_labels: optional(boolean()),
    entities: object({
      battery: optional(any()),
      grid: optional(any()),
      solar: optional(any()),
      home: optional(any()),
      fossil_fuel_percentage: optional(any()),
      floors: optional(any()),
      rooms: optional(any()),
      individual: optional(any()),
      individual1: optional(any()),
      individual2: optional(any()),
      individual_auto_discovery: optional(any()),
    }),
    sort_individual_devices: optional(boolean()),
    allow_layout_break: optional(boolean()),
    layout: optional(string()),
    show_controls: optional(boolean()),
    scale_to_fit: optional(boolean()),
    card_scale: optional(number()),
    max_devices_per_row: optional(number()),
    glow_master_toggle: optional(boolean()),
    enable_glow_master: optional(boolean()),
    enable_state_animations_master: optional(boolean()),
    enable_liquid_splines_master: optional(boolean()),
    glow_low_threshold: optional(number()),
    glow_high_threshold: optional(number()),
    glow_low_color: optional(string()),
    glow_high_color: optional(string()),

    /* LEGACY - JUST TO AVOID ERRORS */
    watt_threshold: optional(number()),
    w_decimals: optional(number()),
    kw_decimals: optional(number()),
  })
);

export const generalConfigSchema = [
  {
    name: "title",
    label: "Title",
    selector: { text: {} },
  },
] as const;

export const entitiesSchema = memoizeOne((localize) => [
  {
    name: "entities",
    type: "grid",
    column_min_width: "400px",
    schema: [
      {
        title: localize("editor.grid"),
        name: "grid",
        type: "expandable",
        iconPath: mdiTransmissionTower,
        schema: gridSchema,
      },
      {
        title: localize("editor.solar"),
        name: "solar",
        type: "expandable",
        iconPath: mdiWeatherSunny,
        schema: solarSchema,
      },
      {
        title: localize("editor.battery"),
        name: "battery",
        type: "expandable",
        iconPath: mdiBatteryHigh,
        schema: batterySchema,
      },
      {
        title: localize("editor.fossil_fuel_percentage"),
        name: "fossil_fuel_percentage",
        type: "expandable",
        iconPath: mdiLeaf,
        schema: nonFossilSchema,
      },
      {
        title: localize("editor.home"),
        name: "home",
        type: "expandable",
        iconPath: mdiHome,
        schema: homeSchema,
      },
    ],
  },
]);

export const individualDevicesSchema = memoizeOne((localize) => [
  {
    name: "entities",
    type: "grid",
    column_min_width: "400px",
    schema: [
      {
        title: `${localize("editor.individual")} 1`,
        name: "individual1",
        type: "expandable",
        schema: individualSchema,
      },
      {
        title: `${localize("editor.individual")} 2`,
        name: "individual2",
        type: "expandable",
        schema: individualSchema,
      },
    ],
  },
]);

export const advancedOptionsSchema = memoizeOne((localize, displayZeroLinesMode: string) => [
  {
    type: "expandable",
    flatten: true,
    iconPath: mdiDecimal,
    title: "Decimal Precision & Value Thresholds",
    schema: [
      {
        type: "grid",
        column_min_width: "200px",
        schema: [
          {
            name: "base_decimals",
            label: "Watt Decimals (Decimals for display when units are W)",
            selector: { number: { mode: "box", min: 0, max: 5, step: 1 } },
          },
          {
            name: "kilo_decimals",
            label: "kW Decimals (Decimals for display when units are kW)",
            selector: { number: { mode: "box", min: 0, max: 5, step: 1 } },
          },
          {
            name: "mega_decimals",
            label: "MW Decimals (Decimals for display when units are MW)",
            selector: { number: { mode: "box", min: 0, max: 5, step: 1 } },
          },
          {
            name: "kilo_threshold",
            label: "Kilowatt Threshold (W) (Power level above which display switches to kW)",
            selector: { number: { mode: "box", min: 0, max: 1000000, step: 1 } },
          },
          {
            name: "mega_threshold",
            label: "Megawatt Threshold (W) (Power level above which display switches to MW)",
            selector: { number: { mode: "box", min: 0, max: 10000000, step: 1 } },
          },
        ],
      },
    ],
  },
  {
    type: "expandable",
    flatten: true,
    iconPath: mdiSpeedometer,
    title: "Moving Dot Flow Speeds & Splines",
    schema: [
      {
        type: "grid",
        column_min_width: "200px",
        schema: [
          {
            name: "disable_dots",
            label: "Disable All Flowing Dots (Completely hide spline animation bubbles)",
            selector: { boolean: {} },
            default: false,
          },
          {
            name: "min_flow_rate",
            label: "Min Flow Rate — Fastest (Sec, default: 0.75)",
            selector: { number: { mode: "box", min: 0.05, max: 120, step: 0.01 } },
            default: 0.75,
          },
          {
            name: "max_flow_rate",
            label: "Max Flow Rate — Slowest (Sec, default: 6)",
            selector: { number: { mode: "box", min: 0.05, max: 120, step: 0.01 } },
            default: 6,
          },
        ],
      },
    ],
  },
  {
    type: "expandable",
    flatten: true,
    iconPath: mdiFlare,
    title: "Global Master Visual & Glow Effects",
    schema: [
      {
        type: "grid",
        column_min_width: "200px",
        schema: [
          {
            name: "enable_glow_master",
            label: "Enable Glowing Effects (Master Switch for outer aura glows)",
            selector: { boolean: {} },
            default: true,
          },
          {
            name: "enable_state_animations_master",
            label:
              "Enable State Animations (Master Switch for solar spinning, battery/grid breathing)",
            selector: { boolean: {} },
            default: true,
          },
        ],
      },
      {
        title: "Global Glow Thresholds & Colors",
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
    type: "expandable",
    flatten: true,
    iconPath: mdiViewDashboardOutline,
    title: "Interaction & Layout Constraints",
    schema: [
      {
        type: "grid",
        column_min_width: "200px",
        schema: [
          {
            name: "layout",
            label: "Orientation",
            selector: {
              select: {
                mode: "dropdown",
                options: [
                  { value: "left-to-right", label: "Left to right (devices on the right)" },
                  { value: "top-to-bottom", label: "Top to bottom (devices below home)" },
                  {
                    value: "tree",
                    label: "Tree (sources top-to-bottom, floors/rooms across, devices down)",
                  },
                ],
              },
            },
            default: "left-to-right",
          },
          {
            name: "show_controls",
            label:
              "Show Quick Controls Bar (On-card buttons for Orientation, Floors, Rooms & Zoom)",
            selector: { boolean: {} },
            default: true,
          },
          {
            name: "scale_to_fit",
            label:
              "Auto-Scale to Fill Width (Enlarge circles & text when extra width is available)",
            selector: { boolean: {} },
            default: true,
          },
          {
            name: "card_scale",
            label: "Custom Scale Override (%) (Optional: leave empty for Auto-Fit)",
            selector: {
              number: { mode: "box", min: 50, max: 200, step: 5, unit_of_measurement: "%" },
            },
          },
          {
            name: "max_devices_per_row",
            label: "Max Devices Per Row (Optional: wrap extra devices onto new lines)",
            selector: { number: { mode: "box", min: 1, max: 20, step: 1 } },
          },
          {
            name: "dashboard_link",
            label: "Primary Dashboard Link (Navigation path on tap)",
            selector: { navigation: {} },
          },
          {
            name: "dashboard_link_label",
            label: "Dashboard Link Button Label",
            selector: { text: {} },
          },
          {
            name: "clickable_entities",
            label: "Clickable Circles (Enables more-info details popups)",
            selector: { boolean: {} },
            default: true,
          },
          {
            name: "no_labels",
            label: "Hide labels (Hide helper text beneath node circles)",
            selector: { boolean: {} },
          },
          {
            name: "sort_individual_devices",
            label: "Sort Manual Individual Devices by Power",
            selector: { boolean: {} },
            default: false,
          },
        ],
      },
    ],
  },
  {
    type: "expandable",
    flatten: true,
    iconPath: mdiEyeOffOutline,
    title: localize("editor.display_zero_lines"),
    schema: [...displayZeroLinesSchema(localize, displayZeroLinesMode)],
  },
]);
