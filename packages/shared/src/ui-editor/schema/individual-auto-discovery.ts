import { mdiFilterOutline, mdiFlare, mdiPalette, mdiPencilOutline } from "@mdi/js";

export const autoDiscoverySchema = [
  {
    name: "enable",
    label: "Enable Auto-Discovery (Dynamically find active consumption devices)",
    selector: { boolean: {} },
    default: false,
  },
  {
    title: "Discovery Rules & Parameters",
    iconPath: mdiFilterOutline,
    type: "expandable",
    flatten: true,
    schema: [
      {
        type: "grid",
        column_min_width: "200px",
        schema: [
          {
            name: "max_devices",
            label: "Max Discovered Devices (Up to 30 slots)",
            selector: { number: { mode: "box", min: 1, max: 30, step: 1 } },
            default: 12,
          },
          {
            name: "auto_fit_devices",
            label: "Auto-Fit Extra Devices to Available Space",
            selector: { boolean: {} },
            default: false,
          },
          {
            name: "refresh_interval",
            label: "Scan Interval (Seconds)",
            selector: { number: { mode: "box", min: 5, max: 3600, step: 1 } },
            default: 30,
          },
          {
            name: "display_zero",
            label: "Display Discovered Devices with Zero Power",
            selector: { boolean: {} },
            default: true,
          },
          {
            name: "min_power",
            label: "Minimum Power to Display (W)",
            selector: { number: { mode: "box", min: 0, max: 100000, step: 1 } },
            default: 0,
          },
        ],
      },
      {
        name: "include",
        label: "Include Wildcard Pattern list (e.g. sensor.*_power)",
        selector: { object: {} },
      },
      {
        name: "exclude",
        label: "Exclude Wildcard Pattern list",
        selector: { object: {} },
      },
      {
        name: "include_rooms",
        label: "Include Rooms/Areas list (e.g. kitchen, living_room)",
        selector: { object: {} },
      },
      {
        name: "exclude_rooms",
        label: "Exclude Rooms/Areas list",
        selector: { object: {} },
      },
      {
        name: "include_device_classes",
        label: "Include Device Classes (e.g. power)",
        selector: { object: {} },
      },
      {
        name: "exclude_device_classes",
        label: "Exclude Device Classes",
        selector: { object: {} },
      },
    ],
  },
  {
    title: "Auto-Discovered Styling Overrides & Glows",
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
            label: "Enable Glow on Discovered Devices",
            selector: { boolean: {} },
            default: true,
          },
          {
            name: "enable_animations",
            label: "Enable State Animations (Slow ambient breathing pulse when active)",
            selector: { boolean: {} },
            default: true,
          },
          {
            name: "glow_low_threshold",
            label: "Glow Low Threshold (W) (Standby limit)",
            selector: { number: { mode: "box", min: 0, max: 1000000, step: 1 } },
          },
          {
            name: "glow_high_threshold",
            label: "Glow High Threshold (W) (Peak limit)",
            selector: { number: { mode: "box", min: 0, max: 1000000, step: 1 } },
          },
          {
            name: "glow_low_color",
            label: "Glow Low Color",
            selector: { text: {} },
          },
          {
            name: "glow_high_color",
            label: "Glow High Color",
            selector: { text: {} },
          },
        ],
      },
    ],
  },
  {
    title: "Rename & Text Cleanup Rules",
    iconPath: mdiPencilOutline,
    type: "expandable",
    flatten: true,
    schema: [
      {
        name: "strip_patterns",
        label: "Remove/Strip Text Patterns (exact or regex to clean up sensor labels)",
        selector: { object: {} },
      },
      {
        name: "rename_rules",
        label: "Rename Rules Map (pattern: new name)",
        selector: { object: {} },
      },
    ],
  },
  {
    title: "Custom Icons & Color Mappings",
    iconPath: mdiPalette,
    type: "expandable",
    flatten: true,
    schema: [
      {
        name: "custom_icons",
        label: "Custom Icons Map (wildcard pattern: icon, e.g. *ac*: mdi:air-conditioner)",
        selector: { object: {} },
      },
      {
        name: "custom_colors",
        label: "Custom Colors Map (wildcard pattern: color hex)",
        selector: { object: {} },
      },
    ],
  },
] as const;
