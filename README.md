# ⚡ Power Flow Card Extended

[![ko-fi support](https://img.shields.io/badge/support-me-ff5e5b?style=flat-square&logo=ko-fi)](https://ko-fi.com/flixlix)
[![Home Assistant Marketplace](https://img.shields.io/badge/Marketplace-Custom-41BDF5.svg?style=flat-square&logo=home-assistant)](https://github.com/acenuke/power-flow-card-extended)
[![Open your Home Assistant instance and open a repository in the Marketplace.](https://my.home-assistant.io/badges/marketplace_repository.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=acenuke&repository=power-flow-card-extended&category=plugin)

A real-time energy flow card for your Home Assistant dashboard. This card visualizes your household energy distribution—including solar generation, grid import/export, battery storage, and individual appliance loads—in a single, cohesive, and modern interface.

![Power Flow Card Extended](docs/images/power_flow_card_only.png)

---

## Why Use This Card?

Power Flow Card Extended consolidates multiple energy sensors into a single animated diagram. It helps you:

- **Understand Distribution**: View where your electricity originates (Solar panels, Battery, or the Grid) and exactly where it goes (your EV charger, HVAC, or household appliances) in real time.
- **Visualize Load Intensity**: Active elements scale dynamically. Solar icons rotate faster during high production, batteries show breathing charging rings, load paths emit soft background glows, and flowing dots move at power-proportional velocities (`px/s`) regardless of distance from Home.
- **Save Setup Time**: An intelligent auto-discovery engine automatically scans active power sensors and smart plugs, arranging up to **30 devices** in a space-efficient layout—with `auto_fit_devices` to automatically fill available grid rows on your screen without wasted space.
- **Adapt to Any Screen**: Automatically switches between a compact side-and-bottom grid on desktop/tablet and a 1-row horizontal Core + multi-column bottom grid on narrow mobile screens, eliminating clipping and unused gutters.

---

> [!IMPORTANT]
> **Acknowledgement & Thanks:** This card is a fork of and heavily based on the excellent [**Power Flow Card Plus**](https://github.com/flixlix/power-flow-card-plus) created by [**flixlix**](https://github.com/flixlix). We express our deepest gratitude to flixlix for building the incredible foundation of this integration.

---

## 🛠️ Installation & Setup

You can install this card via the **Home Assistant Marketplace** (built into Home Assistant 2026.11+, formerly HACS) or manually.

### Option 1: Via Home Assistant Marketplace (Recommended)

> [!TIP]
> **One-Click Add:** Click the **Open in Marketplace** badge at the top of this README to jump directly to the custom repository dialog in your Home Assistant instance.

1. In Home Assistant, go to **Settings** → **Marketplace**. _(On Home Assistant versions prior to 2026.11, open **HACS** → **Frontend** instead.)_
2. Click the three-dots menu (`⋮`) in the top-right corner and select **Custom repositories**.
3. Enter the repository URL and select **Dashboard** (`plugin`) as the category:
   ```
   https://github.com/acenuke/power-flow-card-extended
   ```
4. Click **Add**.
5. Find **Power Flow Card Extended** in the Marketplace catalog and click **Download**.
6. Refresh your browser or reload Lovelace resources.

### Option 2: Manual Installation

1. Download the compiled bundle `power-flow-card-extended.js` from the [releases page](https://github.com/acenuke/power-flow-card-extended/releases).
2. Copy `power-flow-card-extended.js` to your Home Assistant config directory under `www/`:
   ```bash
   \\<your-ha-ip>\config\www\power-flow-card-extended.js
   ```
3. Register the module as a Lovelace resource in your Home Assistant configuration (**Settings** → **Dashboards** → `⋮` → **Resources**):
   - **URL:** `/local/power-flow-card-extended.js?v=4.3.0`
   - **Resource Type:** `JavaScript Module`

---

## ✨ Extended Layout & Features

Building on top of the original flow card architecture, this extended version introduces:

- **Compact Responsive Grid (`layout: left-to-right`):** Eliminates empty center-column space by keeping Core nodes compact on the left and filling all remaining width with a multi-column right grid plus full-width bottom overflow rows on desktop/tablet. On narrow mobile viewports, it switches to an ultra-compact 1-row Core + multi-column bottom grid with zero circle clipping.
- **Expanded Capacity & `auto_fit_devices` (Up to 30 Devices):** Supports up to 30 individual or auto-discovered devices. Enabling `auto_fit_devices: true` automatically rounds up discovered sensors to complete trailing grid rows for your active screen width without adding vertical height.
- **Velocity-Normalized Flow Dots:** Normalizes `<animateMotion>` duration by each spline's exact pixel path length so dot speed (`px/s`) reflects real-time wattage rather than distance from Home.
- **Clean Consumption-Only Grid Display:** Automatically hides `← 0 W` return-to-grid clutter when no grid `production` entity is configured or when `display_state: one_way_no_zero` is set (both top-level and under `main_params`).
- **Fully Synchronized Colors:** Circle borders, icons, and text automatically inherit and render configured colors instead of reverting to default white or primary text.
- **Ambient Scaling Load Glows:** Active circles emit subtle background light halos that scale in intensity relative to current energy consumption.
- **Solar Icon Rotation & Breathing Battery Rings:** Solar icons spin dynamically based on generation intensity, and batteries pulse with breathing charging/discharging rings.
- **Collapsible Editor Subpages:** Visual Lovelace card editor fields are grouped into collapsible categories (Grid, Solar, Battery, Auto-Discovery).

---

## 🚀 Fully Loaded Configuration Example

This configuration demonstrates all major features, layout styles, custom colors, split grid/battery entities, auto-discovery exclusions, and dynamic tap actions:

```yaml
type: custom:power-flow-card-extended
title: Home Energy Map
layout: left-to-right
clickable_entities: true
use_new_flow_rate_model: true
min_flow_rate: 1
max_flow_rate: 6
min_expected_power: 100
max_expected_power: 3000
sort_individual_devices: true
allow_layout_break: true
disable_dots: false
no_labels: false
enable_glow_master: true
enable_state_animations_master: true
enable_liquid_splines_master: true
glow_master_toggle: true
glow_low_threshold: 150
glow_high_threshold: 2000
glow_low_color: "var(--primary-color)"
glow_high_color: "#ef5350"
dashboard_link: /energy
dashboard_link_label: Go To Energy Dashboard
second_dashboard_link: /lovelace/power-nyc
second_dashboard_link_label: NYC Power Monitor
kilo_decimals: 1
mega_decimals: 1
base_decimals: 1
kilo_threshold: 0
mega_threshold: 1000000
full_size: false
style_ha_card: |
  border-radius: 12px;
  box-shadow: 0px 4px 20px rgba(0, 0, 0, 0.05);
style_card_content: |
  padding: 16px;
display_zero_lines:
  mode: grey_out
  transparency: 60
  grey_color: [128, 128, 128]
entities:
  grid:
    entity:
      consumption: sensor.grid_import_power
      production: sensor.grid_export_power
    name: Public Utility
    icon: mdi:transmission-tower
    color:
      consumption: "#ff7675"
      production: "#74b9ff"
    color_circle: color_dynamically
    color_icon: color_dynamically
    color_value: true
    display_zero: true
    display_zero_tolerance: 5
    display_state: two_way
    invert_state: false
    use_metadata: false
    enable_glow: true
    enable_animations: true
    glow_low_threshold: 150
    glow_high_threshold: 2000
    glow_low_color: "#ff7675"
    glow_high_color: "#d63031"
    secondary_info:
      entity: sensor.grid_voltage
      unit_of_measurement: V
      decimals: 1
      icon: mdi:sine-wave
      unit_white_space: true
      display_zero: true
      accept_negative: false
      display_zero_tolerance: 0
      tap_action:
        action: navigate
        navigation_path: /lovelace-grid/details
    power_outage:
      entity: binary_sensor.grid_connected
      entity_generator: sensor.backup_generator_power
      state_alert: "off"
      label_alert: "GRID OFFLINE"
      icon_alert: "mdi:power-plug-off"
  solar:
    entity: sensor.solar_power_output
    name: Photovoltaics
    icon: mdi:solar-power-variant
    color: "#fdcb6e"
    color_icon: true
    color_value: true
    display_zero: true
    display_zero_state: true
    display_zero_tolerance: 5
    invert_state: false
    use_metadata: false
    enable_glow: true
    enable_animations: true
    glow_low_threshold: 150
    glow_high_threshold: 2000
    glow_low_color: "#fdcb6e"
    glow_high_color: "#ef5350"
    secondary_info:
      template: "{{ states('sensor.solar_peak_today') }} W Peak"
      decimals: 0
      icon: mdi:weather-sunny-alert
      sum_total: true
  battery:
    entity:
      consumption: sensor.battery_charge_power
      production: sensor.battery_discharge_power
    state_of_charge: sensor.battery_soc
    state_of_charge_unit: "%"
    state_of_charge_unit_white_space: true
    state_of_charge_decimals: 0
    show_state_of_charge: true
    color_state_of_charge_value: color_dynamically
    name: Storage Bank
    icon: mdi:battery
    color:
      consumption: "#00b894"
      production: "#0984e3"
    color_circle: color_dynamically
    color_icon: color_dynamically
    color_value: true
    display_zero: true
    display_zero_tolerance: 5
    display_state: two_way
    invert_state: false
    use_metadata: false
    enable_glow: true
    enable_animations: true
    glow_low_threshold: 150
    glow_high_threshold: 2000
    glow_low_color: "#00b894"
    glow_high_color: "#d63031"
  home:
    entity: sensor.home_power_consumption
    name: Household Load
    icon: mdi:home-lightning-bolt
    color_value: solar
    color_icon: solar
    subtract_individual: true
    override_state: false
    use_metadata: false
    hide: false
    enable_glow: true
    enable_animations: true
    circle_animation: true
    glow_low_threshold: 150
    glow_high_threshold: 2000
    glow_low_color: "#0984e3"
    glow_high_color: "#ef5350"
    secondary_info:
      entity: sensor.active_appliances_count
      unit_of_measurement: " active"
      decimals: 0
      icon: mdi:counter
  fossil_fuel_percentage:
    entity: sensor.grid_fossil_fuel_percentage
    name: Fossil Energy
    icon: mdi:factory
    color: "#d63031"
    color_icon: true
    color_value: true
    display_zero: true
    display_zero_state: true
    display_zero_tolerance: 1
    state_type: percentage
    unit_white_space: true
    calculate_flow_rate: true
    use_metadata: false
  individual:
    - entity: sensor.tesla_charging_power
      name: Tesla Model 3
      icon: mdi:car-electric
      color: "#0984e3"
      color_icon: true
      color_value: true
      display_zero: false
      display_zero_tolerance: 10
      display_zero_state: false
      unit_of_measurement: kW
      decimals: 2
      inverted_animation: false
      calculate_flow_rate: true
      show_direction: true
      use_metadata: false
      enable_glow: true
      enable_animations: true
      glow_low_threshold: 200
      glow_high_threshold: 4000
      glow_low_color: "#0984e3"
      glow_high_color: "#d63031"
      secondary_info:
        entity: sensor.tesla_battery_level
        unit_of_measurement: "%"
        decimals: 0
        icon: mdi:battery-car
        tap_action:
          action: more-info
        hold_action:
          action: call-service
          service: climate.turn_on
          target:
            entity_id: climate.tesla_climate
        double_tap_action:
          action: none
      tap_action:
        action: navigate
        navigation_path: /lovelace-car/charging
      hold_action:
        action: call-service
        service: charge_control.toggle
        target:
          entity_id: switch.tesla_charger
      double_tap_action:
        action: more-info
    - entity: sensor.heat_pump_power
      name: Climate Control
      icon: mdi:heat-pump
      color: "#e17055"
      color_icon: true
      color_value: true
      display_zero: true
      display_zero_tolerance: 5
      display_zero_state: true
      use_metadata: false
      enable_glow: true
      enable_animations: true
      glow_low_threshold: 150
      glow_high_threshold: 2000
      glow_low_color: "#e17055"
      glow_high_color: "#ef5350"
  individual_auto_discovery:
    enable: true
    max_devices: 20
    auto_fit_devices: true
    refresh_interval: 30
    display_zero: false
    exclude:
      - "*total*"
      - sensor.bedroom_air_conditioner_power
    include:
      - sensor.living_room_tv_power
    exclude_keywords:
      - "total"
      - "sum"
      - "group"
      - "all"
    exclude_rooms:
      - "Guest Room"
    include_rooms:
      - "Living Room"
      - "Kitchen"
    exclude_device_classes:
      - "battery"
    include_device_classes:
      - "power"
    strip_patterns:
      - "/_power$/i"
      - " Smart Plug"
    rename_rules:
      sensor.living_room_tv_power: "Living Room TV"
      "*refrigerator*": "Fridge"
    custom_icons:
      "*refrigerator*": "mdi:fridge"
    custom_colors:
      "*refrigerator*": "#1abc9c"
    enable_glow: true
    enable_animations: true
    glow_low_threshold: 50
    glow_high_threshold: 1000
    glow_low_color: "#00b894"
    glow_high_color: "#d63031"
```

[⬆️ Back to Table of Contents](#-detailed-configuration-reference)

---

## 🎛️ Detailed Configuration Reference

Below are descriptions and options for every configuration table, alongside direct usage examples.

### 📋 Table of Contents

- [1. Card Options Table](#1-card-options-table)
- [2. Entities Object Table](#2-entities-object-table)
- [3. Grid Configuration Table](#3-grid-configuration-table)
- [4. Solar Configuration Table](#4-solar-configuration-table)
- [5. Battery Configuration Table](#5-battery-configuration-table)
- [6. Individual Configuration Table](#6-individual-configuration-table)
- [7. Individual Auto-Discovery Table](#7-individual-auto-discovery-table)
- [8. Home Configuration Table](#8-home-configuration-table)
- [9. Fossil Fuel Configuration Table](#9-fossil-fuel-configuration-table)
- [10. Secondary Info Configuration Table](#10-secondary-info-configuration-table)
- [11. Split Entities Configuration](#11-split-entities-configuration)
- [12. Color Object Table](#12-color-object-table)
- [13. Display Zero Lines Configuration](#13-display-zero-lines-configuration)
- [14. Power Outage Configuration](#14-power-outage-configuration)
- [15. Action Configuration Table](#15-action-configuration-table)

Below are descriptions and options for every configuration table, alongside direct usage examples.

### 1. Card Options Table

These settings configure the core card behavior, layout options, sizing, and decimal rounding.

| Name                            | Type      |        Default         | Description                                                                                                        |
| :------------------------------ | :-------- | :--------------------: | :----------------------------------------------------------------------------------------------------------------- |
| **type**                        | `string`  |      **required**      | Must be `custom:power-flow-card-extended`.                                                                         |
| **entities**                    | `object`  |      **required**      | One or more sensor entities. See [Entities Object](#2-entities-object-table) below.                                |
| **layout**                      | `string`  |       `default`        | Layout style. Set to `left-to-right` to position individual entities in a side-by-side column format on the right. |
| **title**                       | `string`  |                        | Displays a title header at the top of the card.                                                                    |
| **dashboard_link**              | `string`  |                        | Renders a link to an Energy Dashboard (e.g. `/energy`).                                                            |
| **dashboard_link_label**        | `string`  | Go To Energy Dashboard | Label override for the first dashboard link.                                                                       |
| **second_dashboard_link**       | `string`  |                        | Renders a second link to another Energy Dashboard.                                                                 |
| **second_dashboard_link_label** | `string`  | Go To Energy Dashboard | Label override for the second dashboard link.                                                                      |
| **kilo_decimals**               | `number`  |          `1`           | Number of decimal places to display when power is in kilowatts (kW).                                               |
| **mega_decimals**               | `number`  |          `1`           | Number of decimal places to display when power is in megawatts (MW).                                               |
| **base_decimals**               | `number`  |          `1`           | Number of decimal places to display when power is in watts (W).                                                    |
| **min_flow_rate**               | `number`  |          `1`           | Fastest travel time for animation bubbles (in seconds).                                                            |
| **max_flow_rate**               | `number`  |          `6`           | Slowest travel time for animation bubbles (in seconds).                                                            |
| **kilo_threshold**              | `number`  |          `0`           | Watt threshold before converting display values to kW. `0` always displays in kW.                                  |
| **mega_threshold**              | `number`  |                        | Watt threshold before converting display values to MW.                                                             |
| **clickable_entities**          | `boolean` |        `false`         | If true, clicking on circles opens their Home Assistant more-info dialog.                                          |
| **min_expected_power**          | `number`  |         `100`          | Minimum power (Watts) representing the lowest speed in the flow formula.                                           |
| **max_expected_power**          | `number`  |         `2000`         | Maximum power (Watts) representing the highest speed in the flow formula.                                          |
| **display_zero_lines**          | `object`  |    `{mode: "show"}`    | Inactive flow lines display options. See [Display Zero Lines](#13-display-zero-lines-configuration) below.         |
| **full_size**                   | `boolean` |        `false`         | Experimental panel-mode full-height layout centering override.                                                     |
| **style_ha_card**               | `css`     |                        | Custom CSS styling to apply to the card container.                                                                 |
| **style_card_content**          | `css`     |                        | Custom CSS styling to apply to SVGs and circles.                                                                   |
| **use_new_flow_rate_model**     | `boolean` |        `false`         | Set `true` to scale bubble speed absolutely based on actual watt values.                                           |
| **sort_individual_devices**     | `boolean` |         `true`         | Set `true` to sort individual devices automatically by power consumption.                                          |
| **allow_layout_break**          | `boolean` |        `false`         | Always force up to 4 devices to render even when screen space is restricted.                                       |
| **disable_dots**                | `boolean` |        `false`         | Disables moving flow bubbles entirely.                                                                             |
| **no_labels**                   | `boolean` |        `false`         | Hides text labels below bubbles.                                                                                   |

**Card Options Example:**

```yaml
# Core card type definition
type: custom:power-flow-card-extended
# Renders auto-discovered/individual appliances in columns on the right side
layout: left-to-right
# Enable opening Home Assistant more-info popup upon tapping the circles
clickable_entities: true
# Round kilowatt (kW) values to two decimal digits
kilo_decimals: 2
# Scale speed absolutely based on actual watt readings rather than relative sum
use_new_flow_rate_model: true
# Animation bubbles travel along paths in minimum of 2 seconds (high loads)
min_flow_rate: 2
# Animation bubbles travel along paths in maximum of 8 seconds (standby loads)
max_flow_rate: 8
```

[⬆️ Back to Table of Contents](#-detailed-configuration-reference)

---

### 2. Entities Object Table

Configures which core energy components (solar, battery, grid, auto-discovery) are mapped.

| Name                          | Type     | Description                                                                                                     |
| :---------------------------- | :------- | :-------------------------------------------------------------------------------------------------------------- |
| **grid**                      | `object` | Utility Grid options. See [Grid Configuration](#3-grid-configuration-table).                                    |
| **solar**                     | `object` | Solar Generation options. See [Solar Configuration](#4-solar-configuration-table).                              |
| **battery**                   | `object` | Battery Storage options. See [Battery Configuration](#5-battery-configuration-table).                           |
| **individual**                | `array`  | Explicitly configured individual appliances. See [Individual Configuration](#6-individual-configuration-table). |
| **individual_auto_discovery** | `object` | Automated appliance discovery options. See [Auto-Discovery](#7-individual-auto-discovery-table).                |
| **home**                      | `object` | Home load options. See [Home Configuration](#8-home-configuration-table).                                       |
| **fossil_fuel_percentage**    | `object` | Grid low-carbon percentage options. See [Fossil Fuel Configuration](#9-fossil-fuel-configuration-table).        |

**Entities Example:**

```yaml
entities:
  # The utility grid connection sensor
  grid: { entity: sensor.grid_power }
  # The solar PV system production sensor
  solar: { entity: sensor.solar_power }
  # The aggregate household consumption sensor
  home: { entity: sensor.home_power }
```

[⬆️ Back to Table of Contents](#-detailed-configuration-reference)

---

### 3. Grid Configuration Table

Handles the power import/export states, color styling, outages, and voltage stats.

| Name                       | Type                 |         Default          | Description                                                                                                             |
| :------------------------- | :------------------- | :----------------------: | :---------------------------------------------------------------------------------------------------------------------- |
| **entity**                 | `string` \| `object` |        _required_        | Power entity (negative for export, positive for import) or a [Split Entities](#11-split-entities-configuration) object. |
| **name**                   | `string`             |          `Grid`          | Label displayed below the Grid circle.                                                                                  |
| **icon**                   | `string`             | `mdi:transmission-tower` | Center icon path.                                                                                                       |
| **color**                  | `object`             |                          | Import/export color overrides. See [Color Object](#12-color-object-table).                                              |
| **color_icon**             | `string`             |        `no_color`        | Options: `color_dynamically`, `no_color`, `production`, `consumption`.                                                  |
| **display_state**          | `string`             |        `two_way`         | Options: `two_way`, `one_way`, `one_way_no_zero`. Configures inactive arrow lines behavior.                             |
| **color_circle**           | `string`             |      `consumption`       | Options: `color_dynamically`, `production`, `consumption`. Circle border color mode.                                    |
| **secondary_info**         | `object`             |                          | Extra text displayed inside the bubble. See [Secondary Info](#10-secondary-info-configuration-table).                   |
| **display_zero_tolerance** | `number`             |           `0`            | Watt values lower than this are treated as 0 to filter noise.                                                           |
| **power_outage**           | `object`             |                          | Outage tracking and warning triggers. See [Power Outage](#14-power-outage-configuration) below.                         |
| **color_value**            | `boolean`            |          `true`          | If false, power numbers remain in primary text color.                                                                   |
| **invert_state**           | `boolean`            |         `false`          | Reverses the +/- sign values and corresponding flow directions.                                                         |

**Grid Example:**

```yaml
grid:
  # Power sensor (positive for import, negative for export)
  entity: sensor.grid_power
  # Custom label displayed beneath the grid circle
  name: Grid Power
  # Dynamically switch the circle border color based on import vs export
  color_circle: color_dynamically
  # Dynamically switch the center icon color based on import vs export
  color_icon: color_dynamically
  # Display grid line voltage inside the bubble as secondary information
  secondary_info:
    entity: sensor.grid_voltage
    unit_of_measurement: V
```

[⬆️ Back to Table of Contents](#-detailed-configuration-reference)

---

### 4. Solar Configuration Table

Handles solar production tracking, dynamic panel icons, and solar peak tracking.

| Name                   | Type      |      Default      | Description                                                                                      |
| :--------------------- | :-------- | :---------------: | :----------------------------------------------------------------------------------------------- |
| **entity**             | `string`  |    _required_     | Entity providing real-time solar production.                                                     |
| **name**               | `string`  |      `Solar`      | Label displayed below the Solar circle.                                                          |
| **icon**               | `string`  | `mdi:solar-power` | Center icon path.                                                                                |
| **color**              | `string`  |                   | HEX code color for lines, circles, and labels.                                                   |
| **color_icon**         | `boolean` |      `false`      | Match the center icon color to the Solar HEX color.                                              |
| **color_value**        | `boolean` |      `false`      | Match the value text color to the Solar HEX color.                                               |
| **secondary_info**     | `object`  |                   | Additional info inside the circle. See [Secondary Info](#10-secondary-info-configuration-table). |
| **display_zero**       | `boolean` |      `true`       | Display the solar bubble even when production is 0W.                                             |
| **display_zero_state** | `boolean` |      `true`       | If false, hides the state number when exactly `0`.                                               |
| **invert_state**       | `boolean` |      `false`      | Inverts negative solar readings to positive (treats negative as 0).                              |

**Solar Example:**

```yaml
solar:
  # Real-time solar production entity ID
  entity: sensor.solar_production
  # Label displayed beneath the solar circle
  name: Solar PV
  # Custom HEX color for the solar circle border, lines, and text
  color: "#f1c40f"
  # Force the center SVG solar icon to match the yellow theme color
  color_icon: true
  # Display total daily accumulated solar generation inside the bubble
  secondary_info:
    entity: sensor.solar_today_kwh
    unit_of_measurement: kWh
```

[⬆️ Back to Table of Contents](#-detailed-configuration-reference)

---

### 5. Battery Configuration Table

Tracks battery power charge/discharge states, charging percentages (SoC), and breathing ring behaviors.

| Name                                 | Type                 |    Default    | Description                                                                                                         |
| :----------------------------------- | :------------------- | :-----------: | :------------------------------------------------------------------------------------------------------------------ |
| **entity**                           | `string` \| `object` |  _required_   | Battery sensor (negative for discharge, positive for charge) or [Split Entities](#11-split-entities-configuration). |
| **state_of_charge**                  | `string`             |  _required_   | Entity providing battery charge percentage (0-100).                                                                 |
| **state_of_charge_unit**             | `string`             |      `%`      | Unit appended to charge percentage.                                                                                 |
| **state_of_charge_unit_white_space** | `boolean`            |    `true`     | Add a space between charge value and unit percentage symbol.                                                        |
| **state_of_charge_decimals**         | `number`             |      `0`      | Decimal precision for charge percentage.                                                                            |
| **name**                             | `string`             |   `Battery`   | Label displayed below the Battery circle.                                                                           |
| **icon**                             | `string`             |    dynamic    | Center icon path. Defaults to dynamic battery capacity icon.                                                        |
| **color**                            | `object`             |               | Custom colors for charging/discharging. See [Color Object](#12-color-object-table).                                 |
| **color_icon**                       | `string`             |  `no_color`   | Options: `color_dynamically`, `no_color`, `production`, `consumption`.                                              |
| **display_state**                    | `string`             |   `two_way`   | Options: `two_way`, `one_way`, `one_way_no_zero`.                                                                   |
| **color_state_of_charge_value**      | `string`             |  `no_color`   | Color battery charge percentage dynamically or by state.                                                            |
| **color_circle**                     | `string`             | `consumption` | Options: `color_dynamically`, `production`, `consumption`.                                                          |
| **color_value**                      | `boolean`            |    `true`     | Match power values to flow state color.                                                                             |
| **invert_state**                     | `boolean`            |    `false`    | Reverses charge/discharge flow directions and positive/negative values.                                             |

**Battery Example:**

```yaml
battery:
  # Battery power draw sensor (positive for charge, negative for discharge)
  entity: sensor.battery_power
  # State of charge (SoC) sensor ID providing percentage (0-100)
  state_of_charge: sensor.battery_percentage
  # Custom colors mapping consumption (charging) and production (discharging)
  color:
    consumption: "#2ecc71" # Green charging color
    production: "#3498db" # Blue discharging color
  # Border circle dynamically inherits the green/blue state color
  color_circle: color_dynamically
```

[⬆️ Back to Table of Contents](#-detailed-configuration-reference)

---

### 6. Individual Configuration Table

Configures explicit individual appliances that occupy custom bubbles inside the layout.

| Name                       | Type      |        Default         | Description                                                                                  |
| :------------------------- | :-------- | :--------------------: | :------------------------------------------------------------------------------------------- |
| **entity**                 | `string`  |       _required_       | Entity providing individual appliance power draw.                                            |
| **name**                   | `string`  |  `Car` / `Motorcycle`  | Label displayed below the appliance circle.                                                  |
| **icon**                   | `string`  |        dynamic         | Center icon path.                                                                            |
| **color**                  | `string`  | `#d0cc5b` \| `#964cb5` | Custom HEX color code.                                                                       |
| **color_icon**             | `boolean` |        `false`         | Match the center icon to the appliance HEX color.                                            |
| **color_label**            | `boolean` |        `false`         | Match the label text to the appliance HEX color.                                             |
| **unit_of_measurement**    | `string`  |        dynamic         | Custom unit to display in the circle.                                                        |
| **inverted_animation**     | `boolean` |        `false`         | Reverse the travel direction of the flow bubbles.                                            |
| **secondary_info**         | `object`  |                        | Extra stats inside the circle. See [Secondary Info](#10-secondary-info-configuration-table). |
| **display_zero**           | `boolean` |        `false`         | Display the appliance bubble even when usage is 0W.                                          |
| **display_zero_tolerance** | `number`  |          `0`           | Automatically hides bubble when power drops below this value.                                |
| **display_zero_state**     | `boolean` |         `true`         | Hides the state number when exactly 0.                                                       |
| **color_value**            | `boolean` |        `false`         | Match value numbers to the appliance HEX color.                                              |
| **decimals**               | `number`  |          `0`           | Decimal precision of the power value.                                                        |
| **calculate_flow_rate**    | `boolean` |        `false`         | Scales animation speed dynamically based on this appliance's draw.                           |
| **use_metadata**           | `boolean` |        `false`         | Extract friendly names and icons from Home Assistant automatically.                          |
| **show_direction**         | `boolean` |        `false`         | Renders small directional arrows along the connecting spline.                                |

**Individual Appliance Example:**

```yaml
individual:
  - entity: sensor.refrigerator_power
    # Label displayed under the appliance bubble
    name: Fridge
    # Icon rendered in the center of the bubble
    icon: mdi:fridge
    # Custom color theme for this device
    color: "#1abc9c"
    # Enable matching icon color to the circle theme color
    color_icon: true
    # Scale flow bubble velocity dynamically based on actual refrigerator draw
    calculate_flow_rate: true
```

[⬆️ Back to Table of Contents](#-detailed-configuration-reference)

---

### 7. Individual Auto-Discovery Table

Manages the automated background scanner that identifies and populates active power plugs.

| Name                 | Type               |              Default               | Description                                                                                                             |
| :------------------- | :----------------- | :--------------------------------: | :---------------------------------------------------------------------------------------------------------------------- |
| **enable**           | `boolean`          |              `false`               | Enable automatic scanning of active power sensors.                                                                      |
| **max_devices**      | `number`           |                `12`                | Maximum number of discovered devices to display on the card (up to `30`).                                               |
| **auto_fit_devices** | `boolean`          |              `false`               | Automatically add extra discovered sensors to complete partial grid rows based on available card width.                 |
| **refresh_interval** | `number`           |                `30`                | Time interval in seconds between sensor scans.                                                                          |
| **display_zero**     | `boolean`          |              `false`               | Display discovered sensors even when power is 0W.                                                                       |
| **exclude**          | `list` of `string` |                `[]`                | List of glob patterns (`*total*`, `sensor.bedroom_power`) to exclude from scans (highest precedence).                   |
| **include**          | `list` of `string` |                `[]`                | List of glob patterns (`sensor.living_room_tv_power`) to explicitly include in scans, overriding room-level exclusions. |
| **exclude_keywords** | `list` of `string` | `["total", "sum", "group", "all"]` | List of keywords used to automatically filter out total/sum sensors from discovery.                                     |
| **exclude_rooms**    | `list` of `string` |                `[]`                | List of Area/Room name or ID patterns (`Living Room`, `bedroom*`) to exclude from scans.                                |
| **include_rooms**    | `list` of `string` |                `[]`                | List of Area/Room name or ID patterns (`Kitchen`, `bedroom*`) to exclusively include in scans.                          |

**Auto-Discovery Example:**

```yaml
individual_auto_discovery:
  # Enable automatic scanning of active power sensors and plugs
  enable: true
  # Maximum number of discovered devices to place on the card layout (up to 30)
  max_devices: 20
  # Automatically round up discovered devices to fill available trailing grid rows
  auto_fit_devices: true
  # Rescan entity states for active status updates every 30 seconds
  refresh_interval: 30
  # Do not display discovered smart plugs if their real-time load is 0W
  display_zero: false
  # Specific list of sensors or glob patterns to explicitly exclude from discovery
  exclude:
    - "*total*"
    - sensor.bedroom_air_conditioner_power
  # Explicitly include specific sensors, overriding room-level exclusions
  include:
    - sensor.living_room_tv_power
  # Automated filters to skip aggregate or totalized group sensors from discovery
  exclude_keywords:
    - "total"
    - "sum"
    - "group"
    - "all"
  # Exclude entire Areas or Rooms from power sensor auto-discovery
  exclude_rooms:
    - "Guest Room"
  # Exclusively include sensors belonging to these specific Rooms/Areas
  include_rooms:
    - "Living Room"
    - "Kitchen"
  # Ignore discovered devices belonging to specific device classes
  exclude_device_classes:
    - "battery"
  # Restrict discovery only to sensors belonging to these specific classes
  include_device_classes:
    - "power"
  # Regex pattern to strip text suffixes or cleanup friendly names automatically
  strip_patterns:
    - "/_power$/i"
    - " Smart Plug"
  # Hardcode custom name overrides for discovered entity IDs
  rename_rules:
    sensor.living_room_tv_power: "Living Room TV"
    "*refrigerator*": "Fridge"
  # Assign custom icons dynamically to discovered devices matching search globs
  custom_icons:
    "*refrigerator*": "mdi:fridge"
    "*tv*": "mdi:television"
  # Assign custom colors dynamically to discovered devices matching search globs
  custom_colors:
    "*refrigerator*": "#1abc9c"
    "*tv*": "#3498db"
  # Enable subtle ambient glow effects around auto-discovered appliance circles
  enable_glow: true
  # Enable particle flow bubble animations for discovered appliance connection lines
  enable_animations: true
  # Power threshold (Watts) where low-intensity glow colors begin scaling
  glow_low_threshold: 50
  # Power threshold (Watts) where maximum-intensity glow colors cap out
  glow_high_threshold: 1000
  # Custom ambient glow color at low power levels
  glow_low_color: "#00b894"
  # Custom ambient glow color at high power levels
  glow_high_color: "#d63031"
```

[⬆️ Back to Table of Contents](#-detailed-configuration-reference)

> [!IMPORTANT]
> **Precedence and Overrides:**
>
> 1. **Per-Entity Include (`include`)**: Explicitly included entities will **always be included**, bypassing any room-level exclusions (`exclude_rooms`).
> 2. **Per-Entity Exclude (`exclude`)**: Explicitly excluded entities will **always be excluded**, bypassing any room-level inclusions (`include_rooms`).
> 3. **Room Filters**: If not overridden, entities in rooms matching `exclude_rooms` are filtered out, and only entities in rooms matching `include_rooms` are kept.

> [!TIP]
> **Understanding `exclude` vs `exclude_keywords`:**
>
> - **`exclude` (Glob Patterns & Specific IDs)**: Used for explicit user-level overrides. Use this to hide specific devices or entire classes of sensors using wildcards (e.g., `sensor.bedroom_ac_power` or `*backup*`).
> - **`exclude_keywords` (Substring Discovery Rules)**: Controls the automated scanner's classification heuristic. It filters out aggregate or totalized group sensors (defaulting to `["total", "sum", "group", "all"]`). If a sensor's ID or friendly name contains any of these keywords, it is automatically skipped. The scanner includes built-in protection to prevent false positives (like matching the `sum` in `consumption`) and to keep light/fan groups even if they match keywords.

---

### 8. Home Configuration Table

Controls the primary household load bubble that displays aggregate consumption.

| Name                    | Type                  |  Default   | Description                                                                         |
| :---------------------- | :-------------------- | :--------: | :---------------------------------------------------------------------------------- |
| **entity**              | `string`              | _required_ | Entity providing main home consumption.                                             |
| **name**                | `string`              |   `Home`   | Label displayed below the Home circle.                                              |
| **icon**                | `string`              | `mdi:home` | Center icon path.                                                                   |
| **color_icon**          | `boolean` \| `string` |  `false`   | Color the home icon dynamically (`solar`, `grid`, `battery`, or `true`).            |
| **color_value**         | `boolean` \| `string` |  `false`   | Color the home value dynamically (`solar`, `grid`, `battery`, or `true`).           |
| **secondary_info**      | `object`              |            | See [Secondary Info](#10-secondary-info-configuration-table).                       |
| **subtract_individual** | `boolean`             |  `false`   | Subtract the sum of all individual devices from the home consumption display value. |
| **override_state**      | `boolean`             |  `false`   | Displays the exact entity state directly instead of calculating home sum.           |

**Home Example:**

```yaml
home:
  # Main home consumption power entity ID (used for more-info popup)
  entity: sensor.home_power
  # Label displayed under the home circle
  name: Home Load
  # Subtracts the sum of all individual devices from this displayed bubble total
  subtract_individual: true
  # Sets the home icon color dynamically based on its largest energy source
  color_icon: solar
```

[⬆️ Back to Table of Contents](#-detailed-configuration-reference)

---

### 9. Fossil Fuel Configuration Table

Tracks low-carbon vs. high-carbon grid makeup, displaying clean energy stats.

| Name                    | Type                  |   Default    | Description                                                                          |
| :---------------------- | :-------------------- | :----------: | :----------------------------------------------------------------------------------- |
| **entity**              | `string`              |  _required_  | Entity providing clean/fossil percentage (0-100).                                    |
| **name**                | `string`              | `Low-carbon` | Label displayed below the clean energy circle.                                       |
| **icon**                | `string`              |  `mdi:leaf`  | Center icon path.                                                                    |
| **color**               | `string`              |  `#0f9d58`   | Custom HEX color code for borders and lines.                                         |
| **color_icon**          | `boolean`             |   `false`    | Match the center icon color to configured HEX color.                                 |
| **display_zero**        | `boolean`             |    `true`    | Display the clean energy bubble even when low-carbon percentage is 0.                |
| **display_zero_state**  | `boolean`             |    `true`    | Display state values when exactly 0.                                                 |
| **state_type**          | `string`              |   `power`    | Options: `power` (displays clean power in Watts) or `percentage` (displays percent). |
| **unit_white_space**    | `boolean`             |    `true`    | Add a space before the unit percentage symbol.                                       |
| **calculate_flow_rate** | `boolean` \| `number` |   `false`    | Scale animation bubble speed dynamically.                                            |

**Fossil Fuel Example:**

```yaml
fossil_fuel_percentage:
  # Entity providing clean/low-carbon fuel percentage (0-100)
  entity: sensor.grid_fossil_fuel_percentage
  # Custom label displayed below the clean energy circle
  name: Clean Grid
  # Custom HEX color for the circle border and connection line
  color: "#2ecc71"
  # Display the state value as a percentage (e.g. 45%) instead of Watts
  state_type: percentage
  # Scale flow speed dynamically based on the percentage value
  calculate_flow_rate: true
```

[⬆️ Back to Table of Contents](#-detailed-configuration-reference)

---

### 10. Secondary Info Configuration Table

Maps additional stats, battery statuses, or templates inside circle boundaries.

| Name                       | Type      | Description                                                              |
| :------------------------- | :-------- | :----------------------------------------------------------------------- |
| **entity**                 | `string`  | Entity providing the secondary value (required if template is not used). |
| **unit_of_measurement**    | `string`  | Custom text unit appended to the state value.                            |
| **icon**                   | `string`  | Small icon next to the secondary text.                                   |
| **unit_white_space**       | `boolean` | Set false to remove the spacing before the unit.                         |
| **display_zero**           | `boolean` | Display secondary stats even when 0 or unavailable.                      |
| **display_zero_tolerance** | `number`  | Hides info unless the value exceeds this number.                         |
| **decimals**               | `number`  | Decimal rounding precision.                                              |
| **template**               | `string`  | Home Assistant Jinja2 template string (keep output text short).          |
| **accept_negative**        | `boolean` | Set true to show negative sensor values.                                 |
| **sum_total**              | `boolean` | (Solar bubble only) Sums secondary values with primary solar output.     |
| **tap_action**             | `object`  | Action on click. See [Actions](#15-action-configuration-table) below.    |
| **hold_action**            | `object`  | Action on long-press.                                                    |
| **double_tap_action**      | `object`  | Action on double-click.                                                  |

**Secondary Info Example:**

```yaml
secondary_info:
  # Entity providing the secondary value to render
  entity: sensor.battery_temperature
  # Text unit appended to the state value
  unit_of_measurement: °C
  # Decimal rounding precision
  decimals: 1
  # Small icon next to the secondary text
  icon: mdi:thermometer
```

[⬆️ Back to Table of Contents](#-detailed-configuration-reference)

---

### 11. Split Entities Configuration

Used under `grid` or `battery` objects if you import/export or charge/discharge via separate sensors:

| Name            | Type     | Description                        |
| :-------------- | :------- | :--------------------------------- |
| **consumption** | `string` | Sensor for imports or charging.    |
| **production**  | `string` | Sensor for exports or discharging. |

**Split Entities Example:**

```yaml
grid:
  entity:
    # Sensor entity tracking imports (consumption from grid)
    consumption: sensor.grid_power_import
    # Sensor entity tracking exports (production returned to grid)
    production: sensor.grid_power_export
```

[⬆️ Back to Table of Contents](#-detailed-configuration-reference)

---

### 12. Color Object Table

Defines separate import/export or charging/discharging styling.

| Name            | Type     | Description                                |
| :-------------- | :------- | :----------------------------------------- |
| **production**  | `string` | HEX code for exports or discharging state. |
| **consumption** | `string` | HEX code for imports or charging state.    |

**Color Object Example:**

```yaml
color:
  # HEX color code for exports or discharging state
  production: "#74b9ff"
  # HEX color code for imports or charging state
  consumption: "#ff7675"
```

[⬆️ Back to Table of Contents](#-detailed-configuration-reference)

---

### 13. Display Zero Lines Configuration

Controls styling and visibility of paths during inactive periods.

| Name             | Type               | Default | Description                                                    |
| :--------------- | :----------------- | :-----: | :------------------------------------------------------------- |
| **mode**         | `string`           | `show`  | Options: `show`, `hide`, `transparency`, `grey_out`, `custom`. |
| **transparency** | `number`           |  `50`   | Opacity percent from 0 (solid) to 100 (hidden).                |
| **grey_color**   | `string` \| `list` |         | HEX value or RGB list (`[128,128,128]`) for inactive paths.    |

**Zero Lines Example:**

```yaml
display_zero_lines:
  # Mode of rendering inactive flow lines (transparency, show, hide, etc.)
  mode: transparency
  # Transparency percentage from 0 (solid) to 100 (hidden) for inactive lines
  transparency: 70
```

[⬆️ Back to Table of Contents](#-detailed-configuration-reference)

---

### 14. Power Outage Configuration

Triggers custom outage styles and generator flow visuals when grid connection fails.

| Name                    | Type                  | Description                                                       |
| :---------------------- | :-------------------- | :---------------------------------------------------------------- |
| **entity**              | `string`              | Grid status tracking entity (e.g. `binary_sensor.grid_active`).   |
| **entity_generator**    | `string`              | Backup generator wattage sensor showing secondary load flows.     |
| **state_alert**         | `string`              | State value representing an outage (default is `on`).             |
| **icon_alert**          | `string`              | Outage grid icon path (defaults to `mdi:transmission-tower-off`). |
| **label_alert**         | `string`              | Warning text displayed below the grid bubble during outage.       |
| **calculate_flow_rate** | `boolean` \| `number` | Scales animation speed of the generator path.                     |

**Power Outage Example:**

```yaml
power_outage:
  # Binary sensor entity tracking grid status
  entity: binary_sensor.grid_status
  # State value that indicates a power outage occurred
  state_alert: "offline"
  # Custom warning label displayed below the grid bubble during outage
  label_alert: "BACKUP GENERATOR RUNNING"
  # Standby generator wattage sensor showing secondary load flows to home
  entity_generator: sensor.generator_power_watts
```

[⬆️ Back to Table of Contents](#-detailed-configuration-reference)

---

### 15. Action Configuration Table

Standardizes click, hold, and double-tap actions using standard Home Assistant Lovelace action schemas.

| Property            | Type     | Required | Description                                                                                        |
| :------------------ | :------- | :------: | :------------------------------------------------------------------------------------------------- |
| **action**          | `string` | **Yes**  | Action type. Options: `more-info`, `navigate`, `url`, `call-service`, `none`, or `fire-dom-event`. |
| **entity**          | `string` |    No    | Overrides target entity context for standard actions.                                              |
| **navigation_path** | `string` |    No    | Target path when `action` is `navigate`.                                                           |
| **url_path**        | `string` |    No    | Target URL when `action` is `url`.                                                                 |
| **service**         | `string` |    No    | Service name to execute when `action` is `call-service`.                                           |
| **service_data**    | `object` |    No    | Key-value service parameters.                                                                      |
| **target**          | `object` |    No    | Target area, device, or entity.                                                                    |

**Actions Example:**

```yaml
# Triggered when single-tapping the circle/label
tap_action:
  action: navigate
  navigation_path: /lovelace/kitchen
# Triggered when double-tapping the circle/label
double_tap_action:
  action: call-service
  service: light.toggle
  target:
    entity_id: light.kitchen_lights
```

[⬆️ Back to Table of Contents](#-detailed-configuration-reference)

---

## 🎛️ Flow Velocity Models

Tweak how fast energy bubble animation dots travel by adjusting these root variables:

```yaml
use_new_flow_rate_model: true
min_flow_rate: 1 # 1 second to travel line (fastest speed)
max_flow_rate: 6 # 6 seconds to travel line (slowest speed)
min_expected_power: 10 # Standby power loads (lowest speed threshold)
max_expected_power: 1000 # Velocity caps out at 1000W
```

### 1. Default Flow Model (Relative)

Dot velocity scales relative to the total combined power active across the entire card.

```js
max_flow_rate - (value / totalLines) * (max_flow_rate - min_flow_rate);
```

[⬆️ Back to Table of Contents](#-detailed-configuration-reference)

### 2. New Flow Model (Absolute)

Dot velocity scales absolutely for each path independent of others. Highly intuitive for judging exact load sizes visually.

```js
if (value > max_expected_power) return min_flow_rate;
return (
  ((value - min_expected_power) * (min_flow_rate - max_flow_rate)) /
    (max_expected_power - min_expected_power) +
  max_flow_rate
);
```

[⬆️ Back to Table of Contents](#-detailed-configuration-reference)

---
