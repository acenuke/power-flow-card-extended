# ⚡ Power Flow Card Extended

[![ko-fi support](https://img.shields.io/badge/support-me-ff5e5b?style=flat-square&logo=ko-fi)](https://ko-fi.com/flixlix)
[![hacs_badge](https://img.shields.io/badge/HACS-Default-41BDF5.svg?style=flat-square)](https://github.com/hacs/integration)

A real-time energy flow card for your Home Assistant dashboard. This card visualizes your household energy distribution—including solar generation, grid import/export, battery storage, and individual appliance loads—in a single, cohesive, and modern interface.

![Power Flow Card Extended](docs/images/power_flow_card_only.png)

---

## Why Use This Card?

Power Flow Card Extended consolidates multiple energy sensors into a single animated diagram. It helps you:

* **Understand Distribution**: View where your electricity originates (Solar panels, Battery, or the Grid) and exactly where it goes (your EV charger, HVAC, or household appliances) in real time.
* **Visualize Load Intensity**: Active elements scale dynamically. Solar icons rotate faster during high production, batteries show breathing charging rings, and load paths emit soft background glows proportional to current energy usage.
* **Save Setup Time**: An intelligent auto-discovery engine automatically scans active power sensors and smart plugs, arranging them in a clean layout of up to 12 devices without manual YAML mapping.
* **Adapt to Any Screen**: Supports both vertical and horizontal layouts. It automatically wraps and realigns components so that your dashboard looks clean on mobile, wall tablets, and desktop screens.

---

> [!IMPORTANT]
> **Acknowledgement & Thanks:** This card is a fork of and heavily based on the excellent [**Power Flow Card Plus**](https://github.com/flixlix/power-flow-card-plus) created by [**flixlix**](https://github.com/flixlix). We express our deepest gratitude to flixlix for building the incredible foundation of this integration.

---

## ✨ Extended Layout & Features

Building on top of the original energy card, this extended version introduces:
* **Horizontal Layout (`layout: left-to-right`):** Positions auto-discovered and custom individual entities side-by-side in structured, beautifully aligned columns on the right.
* **Fully Synchronized Colors:** Circle borders, icons, and text automatically inherit and render configured colors instead of reverting to default white or primary text.
* **Dynamic Spline Animations:** Independent SVG layering for paths and bubble animations prevents browser rendering stutters. Bubble speeds adjust fluidly as power metrics change.
* **Ambient Scaling Load Glows:** Active circles emit subtle background light halos that scale in intensity relative to current energy consumption.
* **Solar Icon Rotation:** The solar SVG icon rotates dynamically based on solar generation intensity.
* **Breathing Battery Rings:** Displays breathing charging/discharging pulses around the battery boundary (frequency changes based on amp-hour rates).
* **12-Slots Flex Grid Layout:** Supports wrapping configurations for up to 12 active devices in a premium responsive flex grid.
* **Collapsible Editor Subpages:** Visual Lovelace card editor fields are grouped into collapsible categories (Grid, Solar, Battery, Auto-Discovery).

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
display_zero_lines:
  mode: grey_out
  transparency: 60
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
    secondary_info:
      entity: sensor.grid_voltage
      unit_of_measurement: V
      decimals: 1
    power_outage:
      entity: binary_sensor.grid_connected
      state_alert: "off"
      label_alert: "GRID OFFLINE"
  solar:
    entity: sensor.solar_power_output
    name: Photovoltaics
    icon: mdi:solar-power-variant
    color: "#fdcb6e"
    color_icon: true
    color_value: true
    secondary_info:
      template: "{{ states('sensor.solar_peak_today') }} W Peak"
  battery:
    entity:
      consumption: sensor.battery_charge_power
      production: sensor.battery_discharge_power
    state_of_charge: sensor.battery_soc
    state_of_charge_decimals: 0
    name: Storage Bank
    color:
      consumption: "#00b894"
      production: "#0984e3"
    color_circle: color_dynamically
    color_icon: color_dynamically
  home:
    entity: sensor.home_power_consumption
    name: Household Load
    icon: mdi:home-lightning-bolt
    color_value: solar
    color_icon: solar
    subtract_individual: true
  fossil_fuel_percentage:
    entity: sensor.grid_fossil_fuel_percentage
    name: Fossil Energy
    icon: mdi:factory
    color: "#d63031"
    state_type: percentage
    calculate_flow_rate: true
  individual:
    - entity: sensor.tesla_charging_power
      name: Tesla Model 3
      icon: mdi:car-electric
      color: "#0984e3"
      color_icon: true
      color_value: true
      calculate_flow_rate: true
      show_direction: true
      tap_action:
        action: navigate
        navigation_path: /lovelace-car/charging
    - entity: sensor.heat_pump_power
      name: Climate Control
      icon: mdi:heat-pump
      color: "#e17055"
      color_icon: true
      color_value: true
  individual_auto_discovery:
    enable: true
    max_devices: 12
    refresh_interval: 30
    display_zero: false
    exclude:
      - "*total*"
      - sensor.bedroom_air_conditioner_power
    exclude_keywords:
      - "total"
      - "sum"
      - "group"
      - "all"
```

---

## 🎛️ Detailed Configuration Reference

Below are descriptions and options for every configuration table, alongside direct usage examples.

### 1. Card Options Table
These settings configure the core card behavior, layout options, sizing, and decimal rounding.

| Name | Type | Default | Description |
| :--- | :--- | :---: | :--- |
| **type** | `string` | **required** | Must be `custom:power-flow-card-extended`. |
| **entities** | `object` | **required** | One or more sensor entities. See [Entities Object](#2-entities-object-table) below. |
| **layout** | `string` | `default` | Layout style. Set to `left-to-right` to position individual entities in a side-by-side column format on the right. |
| **title** | `string` | | Displays a title header at the top of the card. |
| **dashboard_link** | `string` | | Renders a link to an Energy Dashboard (e.g. `/energy`). |
| **dashboard_link_label** | `string` | Go To Energy Dashboard | Label override for the first dashboard link. |
| **second_dashboard_link** | `string` | | Renders a second link to another Energy Dashboard. |
| **second_dashboard_link_label** | `string` | Go To Energy Dashboard | Label override for the second dashboard link. |
| **kilo_decimals** | `number` | `1` | Number of decimal places to display when power is in kilowatts (kW). |
| **mega_decimals** | `number` | `1` | Number of decimal places to display when power is in megawatts (MW). |
| **base_decimals** | `number` | `1` | Number of decimal places to display when power is in watts (W). |
| **min_flow_rate** | `number` | `1` | Fastest travel time for animation bubbles (in seconds). |
| **max_flow_rate** | `number` | `6` | Slowest travel time for animation bubbles (in seconds). |
| **kilo_threshold** | `number` | `0` | Watt threshold before converting display values to kW. `0` always displays in kW. |
| **mega_threshold** | `number` | | Watt threshold before converting display values to MW. |
| **clickable_entities** | `boolean` | `false` | If true, clicking on circles opens their Home Assistant more-info dialog. |
| **min_expected_power** | `number` | `100` | Minimum power (Watts) representing the lowest speed in the flow formula. |
| **max_expected_power** | `number` | `2000` | Maximum power (Watts) representing the highest speed in the flow formula. |
| **display_zero_lines** | `object` | `{mode: "show"}`| Inactive flow lines display options. See [Display Zero Lines](#13-display-zero-lines-configuration) below. |
| **full_size** | `boolean` | `false` | Experimental panel-mode full-height layout centering override. |
| **style_ha_card** | `css` | | Custom CSS styling to apply to the card container. |
| **style_card_content** | `css` | | Custom CSS styling to apply to SVGs and circles. |
| **use_new_flow_rate_model**| `boolean` | `false` | Set `true` to scale bubble speed absolutely based on actual watt values. |
| **sort_individual_devices**| `boolean` | `true` | Set `true` to sort individual devices automatically by power consumption. |
| **allow_layout_break** | `boolean` | `false` | Always force up to 4 devices to render even when screen space is restricted. |
| **disable_dots** | `boolean` | `false` | Disables moving flow bubbles entirely. |
| **no_labels** | `boolean` | `false` | Hides text labels below bubbles. |

**Card Options Example:**
```yaml
type: custom:power-flow-card-extended
layout: left-to-right
clickable_entities: true
kilo_decimals: 2
use_new_flow_rate_model: true
min_flow_rate: 2
max_flow_rate: 8
```

---

### 2. Entities Object Table
Configures which core energy components (solar, battery, grid, auto-discovery) are mapped.

| Name | Type | Description |
| :--- | :--- | :--- |
| **grid** | `object` | Utility Grid options. See [Grid Configuration](#3-grid-configuration-table). |
| **solar** | `object` | Solar Generation options. See [Solar Configuration](#4-solar-configuration-table). |
| **battery** | `object` | Battery Storage options. See [Battery Configuration](#5-battery-configuration-table). |
| **individual** | `array` | Explicitly configured individual appliances. See [Individual Configuration](#6-individual-configuration-table). |
| **individual_auto_discovery** | `object` | Automated appliance discovery options. See [Auto-Discovery](#7-individual-auto-discovery-table). |
| **home** | `object` | Home load options. See [Home Configuration](#8-home-configuration-table). |
| **fossil_fuel_percentage**| `object` | Grid low-carbon percentage options. See [Fossil Fuel Configuration](#9-fossil-fuel-configuration-table). |

**Entities Example:**
```yaml
entities:
  grid: { entity: sensor.grid_power }
  solar: { entity: sensor.solar_power }
  home: { entity: sensor.home_power }
```

---

### 3. Grid Configuration Table
Handles the power import/export states, color styling, outages, and voltage stats.

| Name | Type | Default | Description |
| :--- | :--- | :---: | :--- |
| **entity** | `string` \| `object`| *required* | Power entity (negative for export, positive for import) or a [Split Entities](#11-split-entities-configuration) object. |
| **name** | `string` | `Grid` | Label displayed below the Grid circle. |
| **icon** | `string` | `mdi:transmission-tower` | Center icon path. |
| **color** | `object` | | Import/export color overrides. See [Color Object](#12-color-object-table). |
| **color_icon** | `string` | `no_color` | Options: `color_dynamically`, `no_color`, `production`, `consumption`. |
| **display_state** | `string` | `two_way` | Options: `two_way`, `one_way`, `one_way_no_zero`. Configures inactive arrow lines behavior. |
| **color_circle** | `string` | `consumption` | Options: `color_dynamically`, `production`, `consumption`. Circle border color mode. |
| **secondary_info** | `object` | | Extra text displayed inside the bubble. See [Secondary Info](#10-secondary-info-configuration-table). |
| **display_zero_tolerance** | `number` | `0` | Watt values lower than this are treated as 0 to filter noise. |
| **power_outage** | `object` | | Outage tracking and warning triggers. See [Power Outage](#14-power-outage-configuration) below. |
| **color_value** | `boolean` | `true` | If false, power numbers remain in primary text color. |
| **invert_state** | `boolean` | `false` | Reverses the +/- sign values and corresponding flow directions. |

**Grid Example:**
```yaml
grid:
  entity: sensor.grid_power
  name: Grid Power
  color_circle: color_dynamically
  color_icon: color_dynamically
  secondary_info:
    entity: sensor.grid_voltage
    unit_of_measurement: V
```

---

### 4. Solar Configuration Table
Handles solar production tracking, dynamic panel icons, and solar peak tracking.

| Name | Type | Default | Description |
| :--- | :--- | :---: | :--- |
| **entity** | `string` | *required* | Entity providing real-time solar production. |
| **name** | `string` | `Solar` | Label displayed below the Solar circle. |
| **icon** | `string` | `mdi:solar-power` | Center icon path. |
| **color** | `string` | | HEX code color for lines, circles, and labels. |
| **color_icon** | `boolean` | `false` | Match the center icon color to the Solar HEX color. |
| **color_value** | `boolean` | `false` | Match the value text color to the Solar HEX color. |
| **secondary_info** | `object` | | Additional info inside the circle. See [Secondary Info](#10-secondary-info-configuration-table). |
| **display_zero** | `boolean` | `true` | Display the solar bubble even when production is 0W. |
| **display_zero_state** | `boolean` | `true` | If false, hides the state number when exactly `0`. |
| **invert_state** | `boolean` | `false` | Inverts negative solar readings to positive (treats negative as 0). |

**Solar Example:**
```yaml
solar:
  entity: sensor.solar_production
  name: Solar PV
  color: "#f1c40f"
  color_icon: true
  secondary_info:
    entity: sensor.solar_today_kwh
    unit_of_measurement: kWh
```

---

### 5. Battery Configuration Table
Tracks battery power charge/discharge states, charging percentages (SoC), and breathing ring behaviors.

| Name | Type | Default | Description |
| :--- | :--- | :---: | :--- |
| **entity** | `string` \| `object`| *required* | Battery sensor (negative for discharge, positive for charge) or [Split Entities](#11-split-entities-configuration). |
| **state_of_charge** | `string` | *required* | Entity providing battery charge percentage (0-100). |
| **state_of_charge_unit** | `string` | `%` | Unit appended to charge percentage. |
| **state_of_charge_unit_white_space**| `boolean` | `true` | Add a space between charge value and unit percentage symbol. |
| **state_of_charge_decimals** | `number` | `0` | Decimal precision for charge percentage. |
| **name** | `string` | `Battery` | Label displayed below the Battery circle. |
| **icon** | `string` | dynamic | Center icon path. Defaults to dynamic battery capacity icon. |
| **color** | `object` | | Custom colors for charging/discharging. See [Color Object](#12-color-object-table). |
| **color_icon** | `string` | `no_color` | Options: `color_dynamically`, `no_color`, `production`, `consumption`. |
| **display_state** | `string` | `two_way` | Options: `two_way`, `one_way`, `one_way_no_zero`. |
| **color_state_of_charge_value**| `string` | `no_color` | Color battery charge percentage dynamically or by state. |
| **color_circle** | `string` | `consumption` | Options: `color_dynamically`, `production`, `consumption`. |
| **color_value** | `boolean` | `true` | Match power values to flow state color. |
| **invert_state** | `boolean` | `false` | Reverses charge/discharge flow directions and positive/negative values. |

**Battery Example:**
```yaml
battery:
  entity: sensor.battery_power
  state_of_charge: sensor.battery_percentage
  color:
    consumption: "#2ecc71"
    production: "#3498db"
  color_circle: color_dynamically
```

---

### 6. Individual Configuration Table
Configures explicit individual appliances that occupy custom bubbles inside the layout.

| Name | Type | Default | Description |
| :--- | :--- | :---: | :--- |
| **entity** | `string` | *required* | Entity providing individual appliance power draw. |
| **name** | `string` | `Car` / `Motorcycle` | Label displayed below the appliance circle. |
| **icon** | `string` | dynamic | Center icon path. |
| **color** | `string` | `#d0cc5b` \| `#964cb5` | Custom HEX color code. |
| **color_icon** | `boolean` | `false` | Match the center icon to the appliance HEX color. |
| **color_label** | `boolean` | `false` | Match the label text to the appliance HEX color. |
| **unit_of_measurement** | `string` | dynamic | Custom unit to display in the circle. |
| **inverted_animation** | `boolean` | `false` | Reverse the travel direction of the flow bubbles. |
| **secondary_info** | `object` | | Extra stats inside the circle. See [Secondary Info](#10-secondary-info-configuration-table). |
| **display_zero** | `boolean` | `false` | Display the appliance bubble even when usage is 0W. |
| **display_zero_tolerance** | `number` | `0` | Automatically hides bubble when power drops below this value. |
| **display_zero_state** | `boolean` | `true` | Hides the state number when exactly 0. |
| **color_value** | `boolean` | `false` | Match value numbers to the appliance HEX color. |
| **decimals** | `number` | `0` | Decimal precision of the power value. |
| **calculate_flow_rate** | `boolean` | `false` | Scales animation speed dynamically based on this appliance's draw. |
| **use_metadata** | `boolean` | `false` | Extract friendly names and icons from Home Assistant automatically. |
| **show_direction** | `boolean` | `false` | Renders small directional arrows along the connecting spline. |

**Individual Appliance Example:**
```yaml
individual:
  - entity: sensor.refrigerator_power
    name: Fridge
    icon: mdi:fridge
    color: "#1abc9c"
    color_icon: true
    calculate_flow_rate: true
```

---

### 7. Individual Auto-Discovery Table
Manages the automated background scanner that identifies and populates active power plugs.

| Name | Type | Default | Description |
| :--- | :--- | :---: | :--- |
| **enable** | `boolean` | `false` | Enable automatic scanning of active power sensors. |
| **max_devices** | `number` | `12` | Maximum number of discovered devices to display on the card. |
| **refresh_interval** | `number` | `30` | Time interval in seconds between sensor scans. |
| **display_zero** | `boolean` | `false` | Display discovered sensors even when power is 0W. |
| **include** | `list` of `string` | `[]` | List of glob patterns to explicitly include in auto-discovery (overriding room exclusions). |
| **exclude** | `list` of `string` | `[]` | List of glob patterns (`*total*`, `sensor.bedroom_power`) to exclude from scans. |
| **exclude_keywords** | `list` of `string` | `["total", "sum", "group", "all"]` | List of keywords used to automatically filter out total/sum sensors from discovery. |
| **exclude_device_classes** | `list` of `string` | `[]` | List of device classes (e.g. `battery`, `energy`) to exclude from scans. |
| **include_device_classes** | `list` of `string` | `[]` | List of device classes to exclusively scan. |
| **strip_patterns** | `list` of `string` | `[]` | List of string or regex patterns (e.g. `/_power$/i`) to strip from sensor names. |
| **rename_rules** | `object` | `{}` | Dictionary mapping of sensor pattern match to new friendly name. |
| **custom_icons** | `object` | `{}` | Dictionary mapping of sensor pattern match to standard `mdi:` icons. |
| **custom_colors** | `object` | `{}` | Dictionary mapping of sensor pattern match to HEX color codes. |

**Auto-Discovery Example:**
```yaml
individual_auto_discovery:
  enable: true
  max_devices: 8
  refresh_interval: 60
  exclude:
    - sensor.whole_house_power
    - "*backup*"
  exclude_keywords:
    - "total"
    - "all"
```

> [!TIP]
> **Understanding `exclude` vs `exclude_keywords`:**
> * **`exclude` (Glob Patterns & Specific IDs)**: Used for explicit user-level overrides. Use this to hide specific devices or entire classes of sensors using wildcards (e.g., `sensor.bedroom_ac_power` or `*backup*`).
> * **`exclude_keywords` (Substring Discovery Rules)**: Controls the automated scanner's classification heuristic. It filters out aggregate or totalized group sensors (defaulting to `["total", "sum", "group", "all"]`). If a sensor's ID or friendly name contains any of these keywords, it is automatically skipped. The scanner includes built-in protection to prevent false positives (like matching the `sum` in `consumption`) and to keep light/fan groups even if they match keywords.

---

### 8. Home Configuration Table
Controls the primary household load bubble that displays aggregate consumption.

| Name | Type | Default | Description |
| :--- | :--- | :---: | :--- |
| **entity** | `string` | *required* | Entity providing main home consumption. |
| **name** | `string` | `Home` | Label displayed below the Home circle. |
| **icon** | `string` | `mdi:home` | Center icon path. |
| **color_icon** | `boolean` \| `string`| `false` | Color the home icon dynamically (`solar`, `grid`, `battery`, or `true`). |
| **color_value** | `boolean` \| `string`| `false` | Color the home value dynamically (`solar`, `grid`, `battery`, or `true`). |
| **secondary_info** | `object` | | See [Secondary Info](#10-secondary-info-configuration-table). |
| **subtract_individual** | `boolean` | `false` | Subtract the sum of all individual devices from the home consumption display value. |
| **override_state** | `boolean` | `false` | Displays the exact entity state directly instead of calculating home sum. |

**Home Example:**
```yaml
home:
  entity: sensor.home_power
  name: Home Load
  subtract_individual: true
  color_icon: solar
```

---

### 9. Fossil Fuel Configuration Table
Tracks low-carbon vs. high-carbon grid makeup, displaying clean energy stats.

| Name | Type | Default | Description |
| :--- | :--- | :---: | :--- |
| **entity** | `string` | *required* | Entity providing clean/fossil percentage (0-100). |
| **name** | `string` | `Low-carbon` | Label displayed below the clean energy circle. |
| **icon** | `string` | `mdi:leaf` | Center icon path. |
| **color** | `string` | `#0f9d58` | Custom HEX color code for borders and lines. |
| **color_icon** | `boolean` | `false` | Match the center icon color to configured HEX color. |
| **display_zero** | `boolean` | `true` | Display the clean energy bubble even when low-carbon percentage is 0. |
| **display_zero_state** | `boolean` | `true` | Display state values when exactly 0. |
| **state_type** | `string` | `power` | Options: `power` (displays clean power in Watts) or `percentage` (displays percent). |
| **unit_white_space** | `boolean` | `true` | Add a space before the unit percentage symbol. |
| **calculate_flow_rate** | `boolean` \| `number`| `false` | Scale animation bubble speed dynamically. |

**Fossil Fuel Example:**
```yaml
fossil_fuel_percentage:
  entity: sensor.grid_fossil_fuel_percentage
  name: Clean Grid
  color: "#2ecc71"
  state_type: percentage
  calculate_flow_rate: true
```

---

### 10. Secondary Info Configuration Table
Maps additional stats, battery statuses, or templates inside circle boundaries.

| Name | Type | Description |
| :--- | :--- | :--- |
| **entity** | `string` | Entity providing the secondary value (required if template is not used). |
| **unit_of_measurement** | `string` | Custom text unit appended to the state value. |
| **icon** | `string` | Small icon next to the secondary text. |
| **unit_white_space** | `boolean` | Set false to remove the spacing before the unit. |
| **display_zero** | `boolean` | Display secondary stats even when 0 or unavailable. |
| **display_zero_tolerance** | `number` | Hides info unless the value exceeds this number. |
| **decimals** | `number` | Decimal rounding precision. |
| **template** | `string` | Home Assistant Jinja2 template string (keep output text short). |
| **accept_negative** | `boolean` | Set true to show negative sensor values. |
| **sum_total** | `boolean` | (Solar bubble only) Sums secondary values with primary solar output. |
| **tap_action** | `object` | Action on click. See [Actions](#15-action-configuration-table) below. |
| **hold_action** | `object` | Action on long-press. |
| **double_tap_action** | `object` | Action on double-click. |

**Secondary Info Example:**
```yaml
secondary_info:
  entity: sensor.battery_temperature
  unit_of_measurement: °C
  decimals: 1
  icon: mdi:thermometer
```

---

### 11. Split Entities Configuration
Used under `grid` or `battery` objects if you import/export or charge/discharge via separate sensors:

| Name | Type | Description |
| :--- | :--- | :--- |
| **consumption** | `string` | Sensor for imports or charging. |
| **production** | `string` | Sensor for exports or discharging. |

**Split Entities Example:**
```yaml
grid:
  entity:
    consumption: sensor.grid_power_import
    production: sensor.grid_power_export
```

---

### 12. Color Object Table
Defines separate import/export or charging/discharging styling.

| Name | Type | Description |
| :--- | :--- | :--- |
| **production** | `string` | HEX code for exports or discharging state. |
| **consumption** | `string` | HEX code for imports or charging state. |

**Color Object Example:**
```yaml
color:
  production: "#74b9ff"
  consumption: "#ff7675"
```

---

### 13. Display Zero Lines Configuration
Controls styling and visibility of paths during inactive periods.

| Name | Type | Default | Description |
| :--- | :--- | :---: | :--- |
| **mode** | `string` | `show` | Options: `show`, `hide`, `transparency`, `grey_out`, `custom`. |
| **transparency** | `number` | `50` | Opacity percent from 0 (solid) to 100 (hidden). |
| **grey_color** | `string` \| `list` | | HEX value or RGB list (`[128,128,128]`) for inactive paths. |

**Zero Lines Example:**
```yaml
display_zero_lines:
  mode: transparency
  transparency: 70
```

---

### 14. Power Outage Configuration
Triggers custom outage styles and generator flow visuals when grid connection fails.

| Name | Type | Description |
| :--- | :--- | :--- |
| **entity** | `string` | Grid status tracking entity (e.g. `binary_sensor.grid_active`). |
| **entity_generator** | `string` | Backup generator wattage sensor showing secondary load flows. |
| **state_alert** | `string` | State value representing an outage (default is `on`). |
| **icon_alert** | `string` | Outage grid icon path (defaults to `mdi:transmission-tower-off`). |
| **label_alert** | `string` | Warning text displayed below the grid bubble during outage. |
| **calculate_flow_rate** | `boolean` \| `number`| Scales animation speed of the generator path. |

**Power Outage Example:**
```yaml
power_outage:
  entity: binary_sensor.grid_status
  state_alert: "offline"
  label_alert: "BACKUP GENERATOR RUNNING"
  entity_generator: sensor.generator_power_watts
```

---

### 15. Action Configuration Table
Standardizes click, hold, and double-tap actions using standard Home Assistant Lovelace action schemas.

| Property | Type | Required | Description |
| :--- | :--- | :---: | :--- |
| **action** | `string` | **Yes** | Action type. Options: `more-info`, `navigate`, `url`, `call-service`, `none`, or `fire-dom-event`. |
| **entity** | `string` | No | Overrides target entity context for standard actions. |
| **navigation_path** | `string` | No | Target path when `action` is `navigate`. |
| **url_path** | `string` | No | Target URL when `action` is `url`. |
| **service** | `string` | No | Service name to execute when `action` is `call-service`. |
| **service_data** | `object` | No | Key-value service parameters. |
| **target** | `object` | No | Target area, device, or entity. |

**Actions Example:**
```yaml
tap_action:
  action: navigate
  navigation_path: /lovelace/kitchen
double_tap_action:
  action: call-service
  service: light.toggle
  target:
    entity_id: light.kitchen_lights
```

---

## 🎛️ Flow Velocity Models

Tweak how fast energy bubble animation dots travel by adjusting these root variables:

```yaml
use_new_flow_rate_model: true
min_flow_rate: 1            # 1 second to travel line (fastest speed)
max_flow_rate: 6            # 6 seconds to travel line (slowest speed)
min_expected_power: 10      # Standby power loads (lowest speed threshold)
max_expected_power: 1000    # Velocity caps out at 1000W
```

### 1. Default Flow Model (Relative)
Dot velocity scales relative to the total combined power active across the entire card.
```js
max_flow_rate - (value / totalLines) * (max_flow_rate - min_flow_rate);
```

### 2. New Flow Model (Absolute)
Dot velocity scales absolutely for each path independent of others. Highly intuitive for judging exact load sizes visually.
```js
if (value > max_expected_power) return min_flow_rate;
return ((value - min_expected_power) * (min_flow_rate - max_flow_rate)) / (max_expected_power - min_expected_power) + max_flow_rate;
```

---

## 🛠️ Installation & Setup

1. Copy the compiled bundle `power-flow-card-extended.js` to your Home Assistant config local directory:
   ```bash
   \\<your-ha-ip>\config\www\power-flow-card-extended.js
   ```
2. Register the module as a Lovelace resource in your Home Assistant configuration:
   * **URL:** `/local/power-flow-card-extended.js?v=4.17`
   * **Resource Type:** `JavaScript Module`
