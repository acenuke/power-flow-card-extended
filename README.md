# ⚡ Power Flow Card Extended

[![ko-fi support](https://img.shields.io/badge/support-me-ff5e5b?style=flat-square&logo=ko-fi)](https://ko-fi.com/flixlix)
[![hacs_badge](https://img.shields.io/badge/HACS-Default-41BDF5.svg?style=flat-square)](https://github.com/hacs/integration)

An enhanced, high-performance custom Lovelace card for Home Assistant power flow dashboards. 

![Power Flow Card Extended](docs/images/power_flow_card_only.png) 

> [!IMPORTANT]
> **Acknowledgement & Thanks:** This card is a fork of and heavily based on the excellent [**Power Flow Card Plus**](https://github.com/flixlix/power-flow-card-plus) created by [**flixlix**](https://github.com/flixlix). We express our deepest gratitude to flixlix for building the incredible foundation of this integration.

---

## ✨ Extended Layout & Enhancements

Building on top of the original energy card, the **Extended** version introduces:

* **↔️ Extended Horizontal Layout (`layout: left-to-right`):** Places auto-discovered and custom individual entities side-by-side in structured, beautifully aligned columns on the right.
* **🌈 Fully Synchronized Colors:** Circle borders, icons, and values of individual devices automatically inherit and render in their configured or dynamically assigned colors instead of falling back to default white/primary text.
* **🏃 Dynamic Overlay Spline Animations:** Spline paths and motion bubbles are rendered in independent SVG layers. This isolates their document fragments, ensuring the browser's SVG SMIL engine renders bubble speeds dynamically and smoothly as your power telemetry changes without freezing.
* **📦 Smart Individual Auto-Discovery:** Automatically scans active sensors starting with `sensor.` and ending with `_power` (or matching power classes/units) to display up to 12 devices, complete with customizable refresh intervals and glob exclusions.
* **🌟 Ambient Scaling Load Glows (v4.1):** Active circles dynamically emit soft background glows that pulse and scale in real-time intensity proportional to current active watt loads.
* **☀️ Rotating Solar Icon (v4.1):** Animates the solar SVG icon to rotate dynamically with solar generation intensity (faster production = faster rotation).
* **🔋 Breathing Battery Outer Rings (v4.1):** Renders breathing charging/discharging pulses around the battery boundary (frequency changes based on amp-hour rates).
* **🎛️ 12-Slots Wrapping Splines Flex Layout (v4.1):** Supports wrapping layout configurations for up to 12 active devices in a premium responsive flex grid without clipping.
* **📂 Collapsible Editor Subpages (v4.1):** Visual Lovelace editor fields are grouped into elegant collapsible subpages for Grid, Solar, Battery, and Auto-Discovery configurations.

---

## 🚀 Lovelace Configuration Example

Here is a fully optimized Lovelace card configuration demonstrating layout options, fossil fuel tracking, and individual auto-discovery with exclusions:

```yaml
type: custom:power-flow-card-extended
title: Extended Power Flow (Horizontal Layout)
layout: left-to-right
entities:
  grid:
    entity: sensor.total_house_power
    display_zero: false
  home:
    entity: sensor.all_standby_power
  battery:
    state_of_charge: sensor.battery_state_of_charge
    display_zero: false
  solar:
    entity: sensor.solar_production
    display_zero: false
  fossil_fuel_percentage:
    entity: sensor.electricity_maps_grid_fossil_fuel_percentage
  individual_auto_discovery:
    enable: true
    max_devices: 12
    refresh_interval: 30
    display_zero: false
    exclude:
      - "*total*"
      - sensor.bedroom_power
```

---

## 🎛️ Detailed Configuration Tables

Here is the complete reference guide detailing every available configuration parameter for the YAML editor.

### Card Options

| Name | Type | Default | Description |
| :--- | :--- | :---: | :--- |
| **type** | `string` | **required** | Must be `custom:power-flow-card-extended`. |
| **entities** | `object` | **required** | One or more sensor entities. See [Entities Object](#entities-object) options below. |
| **layout** | `string` | `default` | Layout direction. Set to `left-to-right` to enable the extended horizontal layout column on the right for individual entities. |
| **title** | `string` | | Shows a title at the top of the card. |
| **dashboard_link** | `string` | | Shows a link to an Energy Dashboard (e.g. `/energy` to link to built-in dashboard). |
| **dashboard_link_label** | `string` | Go To Energy Dashboard | Custom override for the first dashboard link label. |
| **second_dashboard_link** | `string` | | Shows another link to an Energy Dashboard (YAML Editor only). |
| **second_dashboard_link_label** | `string` | Go To Energy Dashboard | Custom override for the second dashboard link label. |
| **kilo_decimals** | `number` | `1` | Number of decimals rounded to when kilowatts (kW) are displayed. |
| **mega_decimals** | `number` | `1` | Number of decimals rounded to when megawatts (MW) are displayed. |
| **base_decimals** | `number` | `1` | Number of decimals rounded to when watts (W) are displayed. |
| **min_flow_rate** | `number` | `1` | Represents how much time (in seconds) it takes for the quickest dot to travel from one end to the other. |
| **max_flow_rate** | `number` | `6` | Represents how much time (in seconds) it takes for the slowest dot to travel from one end to the other. |
| **kilo_threshold** | `number` | `0` | The number of watts to display before converting to and displaying kilowatts. Setting of `0` will always display in kilowatts. |
| **mega_threshold** | `number` | | The number of watts to display before converting to and displaying megawatts. |
| **clickable_entities** | `boolean` | `false` | If true, clicking on the entity will open the entity's more info dialog (when tap/hold actions aren't configured). |
| **min_expected_power** | `number` | `100` | Minimum power (in Watts) representing the lowest speed in the flow formula. |
| **max_expected_power** | `number` | `2000` | Maximum power (in Watts) representing the highest speed in the flow formula. |
| **display_zero_lines** | `object` | `{mode: "show"}`| Control behavior of flow lines that are inactive. See [Display Zero Lines](#display-zero-lines-configuration). |
| **full_size** | `boolean` | `false` | Experimental panel-mode full height viewport centering override. |
| **style_ha_card** | `css` | | CSS styles to apply to the card container. |
| **style_card_content** | `css` | | CSS styles to apply to all SVGs and circles of the card. |
| **use_new_flow_rate_model**| `boolean` | `false` | If `true`, flow bubble velocity scales absolutely based on actual watt values. See [Flow Formula](#flow-formula-models). |
| **sort_individual_devices**| `boolean` | `true` | If `true`, sorts individual devices in order of power consumption. |
| **allow_layout_break** | `boolean` | `false` | Always allow up to 4 individual devices to show, even when there is not enough space. |
| **disable_dots** | `boolean` | `false` | Disables moving animation dots entirely. |
| **no_labels** | `boolean` | `false` | Hides all text labels under bubbles. |

---

### Entities Object

At least one of `grid`, `battery`, or `solar` is required. All power entities should have a `unit_of_measurement` attribute of W (watts) or kW (kilowatts).

| Name | Type | Description |
| :--- | :--- | :--- |
| **grid** | `object` | Grid options. See [Grid Configuration](#grid-configuration). |
| **solar** | `object` | Solar options. See [Solar Configuration](#solar-configuration). |
| **battery** | `object` | Battery options. See [Battery Configuration](#battery-configuration). |
| **individual** | `array` | Custom individual device options. See [Individual Configuration](#individual-configuration). |
| **individual_auto_discovery** | `object` | Settings for smart automatic power sensor discovery. See [Individual Auto-Discovery](#individual-auto-discovery). |
| **home** | `object` | Home options. See [Home Configuration](#home-configuration). |
| **fossil_fuel_percentage**| `object` | Low-carbon / fossil percentage options. See [Fossil Fuel Configuration](#fossil-fuel-configuration). |

---

### Grid Configuration

| Name | Type | Default | Description |
| :--- | :--- | :---: | :--- |
| **entity** | `string` \| `object`| *required* | Entity ID supporting negative values for production (export) and positive for consumption (import), or a [Split Entities](#split-entities-configuration) object. |
| **name** | `string` | `Grid` | Label displayed below the circle. Supports automatic translation. |
| **icon** | `string` | `mdi:transmission-tower` | Icon inside the Grid Circle. |
| **color** | `object` | | Custom HEX colors for grid imports/exports. See [Color Object](#color-object). |
| **color_icon** | `string` | `no_color` | Options: `color_dynamically`, `no_color`, `production`, `consumption`. |
| **display_state** | `string` | `two_way` | Options: `two_way`, `one_way`, `one_way_no_zero`. Configures whether both import and export lines show simultaneously. |
| **color_circle** | `string` | `consumption` | Options: `color_dynamically`, `production`, `consumption`. Circle border color behavior. |
| **secondary_info** | `object` | | Extra text displayed inside the Grid circle. See [Secondary Info Configuration](#secondary-info-configuration). |
| **display_zero_tolerance** | `number` | `0` | Values lower than this are rounded to 0 to prevent noise. |
| **power_outage** | `object` | | Settings for grid power outage states. See [Power Outage](#power-outage). |
| **color_value** | `boolean` | `true` | If false, power values will remain in primary text color instead of matching flow direction color. |
| **invert_state** | `boolean` | `false` | Inverts the state representation (+/- values and flow direction). |

---

### Solar Configuration

| Name | Type | Default | Description |
| :--- | :--- | :---: | :--- |
| **entity** | `string` | *required* | Entity ID providing the value of solar production. |
| **name** | `string` | `Solar` | Label displayed below the circle. Supports automatic translation. |
| **icon** | `string` | `mdi:solar-power` | Icon inside the Solar Circle. |
| **color** | `string` | | Custom HEX color for Solar circle, labels, and lines. |
| **color_icon** | `boolean` | `false` | If true, the icon color will match the Solar circle's color. |
| **color_value** | `boolean` | `false` | If true, the state's text color will match the Solar circle's color. |
| **secondary_info** | `object` | | Extra text inside the circle. See [Secondary Info Configuration](#secondary-info-configuration). |
| **display_zero** | `boolean` | `true` | If true, the Solar bubble is displayed even when producing 0W. Otherwise, it hides. |
| **display_zero_state** | `boolean` | `true` | If false, hides the state value if it is exactly `0`. |
| **invert_state** | `boolean` | `false` | Inverts negative solar readings to positive, treating negative values as 0. |

---

### Battery Configuration

| Name | Type | Default | Description |
| :--- | :--- | :---: | :--- |
| **entity** | `string` \| `object`| *required* | Entity ID with negative values for battery production (discharging) and positive for consumption (charging), or [Split Entities](#split-entities-configuration). |
| **state_of_charge** | `string` | *required* | Entity ID providing the current battery charge percentage (0-100). |
| **state_of_charge_unit** | `string` | `%` | Unit appended to state of charge. |
| **state_of_charge_unit_white_space**| `boolean` | `true` | Adds a whitespace between the state of charge value and unit. |
| **state_of_charge_decimals** | `number` | `0` | Decimal precision for state of charge. |
| **name** | `string` | `Battery` | Label displayed below the circle. Supports automatic translation. |
| **icon** | `string` | dynamic | Icon inside the Battery Circle (dynamic based on charge level by default). |
| **color** | `object` | | Custom colors for charging/discharging. See [Color Object](#color-object). |
| **color_icon** | `string` | `no_color` | Options: `color_dynamically`, `no_color`, `production`, `consumption`. |
| **display_state** | `string` | `two_way` | Options: `two_way`, `one_way`, `one_way_no_zero`. |
| **color_state_of_charge_value**| `string` | `no_color` | Color battery charge percentage dynamically or by state. |
| **color_circle** | `string` | `consumption` | Options: `color_dynamically`, `production`, `consumption`. |
| **color_value** | `boolean` | `true` | If false, power values will remain in primary text color. |
| **invert_state** | `boolean` | `false` | Inverts charge/discharge directions and signs. |

---

### Individual Configuration

The `individual` field is a custom array of devices to display inside your flow. Under `layout: left-to-right`, these are beautifully displayed in columns on the right.

| Name | Type | Default | Description |
| :--- | :--- | :---: | :--- |
| **entity** | `string` | *required* | Entity ID providing individual device consumption. |
| **name** | `string` | `Car` / `Motorcycle` | Label displayed below the circle. |
| **icon** | `string` | dynamic | Custom icon path. Defaults based on name index. |
| **color** | `string` | `#d0cc5b` \| `#964cb5` | Custom HEX color for circles, labels, lines, and text. |
| **color_icon** | `boolean` | `false` | If true, the icon color will match the circle's color. |
| **color_label** | `boolean` | `false` | If true, the bubble's label text color will match the circle's color. |
| **unit_of_measurement** | `string` | dynamic | Custom unit to display in the circle. |
| **inverted_animation** | `boolean` | `false` | Reverses the direction of the flow dots. |
| **secondary_info** | `object` | | See [Secondary Info Configuration](#secondary-info-configuration). |
| **display_zero** | `boolean` | `false` | Displays the device bubble even when consumption is `0` or unavailable. |
| **display_zero_tolerance** | `number` | `0` | Automatically shows the bubble only when consumption is above this value. |
| **display_zero_state** | `boolean` | `true` | Hides the state number when exactly `0`. |
| **color_value** | `boolean` | `false` | Synchronizes the text value color with the circle's color. |
| **decimals** | `number` | `0` | Number of decimal places. |
| **calculate_flow_rate** | `boolean` | `false` | Scales the animation flow speed dynamically based on actual consumption for this device. |
| **use_metadata** | `boolean` | `false` | Automatically extracts entity friendly name and icon metadata from HA settings instead of overriding them. |
| **show_direction** | `boolean` | `false` | Show direction flow indicators/arrows next to individual load splines. |

---

### Individual Auto-Discovery

Smart automatic sensor discovery to scan active home appliances.

| Name | Type | Default | Description |
| :--- | :--- | :---: | :--- |
| **enable** | `boolean` | `false` | Enable automatic scanning of active power sensors. |
| **max_devices** | `number` | `12` | Maximum number of discovered devices to display. |
| **refresh_interval** | `number` | `30` | Interval in seconds between background sensor scans. |
| **display_zero** | `boolean` | `false` | Show auto-discovered entities even when active load is 0W. |
| **exclude** | `list` of `string` | `[]` | List of glob patterns (`*total*`, `sensor.bedroom_power`) to exclude from scans (highest precedence). |
| **include** | `list` of `string` | `[]` | List of glob patterns (`sensor.living_room_tv_power`) to explicitly include in scans, overriding room-level exclusions. |
| **exclude_keywords** | `list` of `string` | `["total", "sum", "group", "all"]` | List of keywords used to automatically filter out total/sum sensors from discovery. |
| **exclude_rooms** | `list` of `string` | `[]` | List of Area/Room name or ID patterns (`Living Room`, `bedroom*`) to exclude from scans. |
| **include_rooms** | `list` of `string` | `[]` | List of Area/Room name or ID patterns (`Kitchen`, `bedroom*`) to exclusively include in scans. |

> [!IMPORTANT]
> **Precedence and Overrides:**
> 1. **Per-Entity Include (`include`)**: Explicitly included entities will **always be included**, bypassing any room-level exclusions (`exclude_rooms`).
> 2. **Per-Entity Exclude (`exclude`)**: Explicitly excluded entities will **always be excluded**, bypassing any room-level inclusions (`include_rooms`).
> 3. **Room Filters**: If not overridden, entities in rooms matching `exclude_rooms` are filtered out, and only entities in rooms matching `include_rooms` are kept.

---

### Home Configuration

| Name | Type | Default | Description |
| :--- | :--- | :---: | :--- |
| **entity** | `string` | *required* | Entity ID providing home consumption (used for more-info click). |
| **name** | `string` | `Home` | Label displayed below the circle. Supports automatic translation. |
| **icon** | `string` | `mdi:home` | Custom icon path. |
| **color_icon** | `boolean` \| `string`| `false` | Color home icon dynamically (`solar`, `grid`, `battery`, `true`). |
| **color_value** | `boolean` \| `string`| `false` | Color home state text dynamically (`solar`, `grid`, `battery`, `true`). |
| **secondary_info** | `object` | | See [Secondary Info Configuration](#secondary-info-configuration). |
| **subtract_individual** | `boolean` | `false` | Subtracts the sum of all individual devices from the home consumption value. |
| **override_state** | `boolean` | `false` | If true, displays the exact entity state directly instead of calculating home sum. |

---

### Fossil Fuel Configuration

| Name | Type | Default | Description |
| :--- | :--- | :---: | :--- |
| **entity** | `string` | *required* | Entity ID providing grid fossil/low-carbon fuel percentage (0-100). |
| **name** | `string` | `Low-carbon` | Label displayed below the circle. |
| **icon** | `string` | `mdi:leaf` | Custom icon path. |
| **color** | `string` | `#0f9d58` | Custom HEX color for circle border and line. |
| **color_icon** | `boolean` | `false` | Color icon with configured color. |
| **display_zero** | `boolean` | `true` | Display the fossil fuel bubble even when low-carbon percentage is 0. |
| **display_zero_state** | `boolean` | `true` | Shows state numbers even when exactly 0. |
| **state_type** | `string` | `power` | Options: `power` (displays raw grid low-carbon watts) or `percentage` (displays percent). |
| **unit_white_space** | `boolean` | `true` | Adds whitespace between percentage value and `%`. |
| **calculate_flow_rate** | `boolean` \| `number`| `false` | Set true to scale the speed of this line dynamically. |

---

### Secondary Info Configuration

Configure a second line of text (like EV charging status, battery health, temperature, or templates) inside bubbles.

| Name | Type | Description |
| :--- | :--- | :--- |
| **entity** | `string` | Entity ID providing secondary info values (required if template is not used). |
| **unit_of_measurement** | `string` | Custom string unit of measurement. |
| **icon** | `string` | Icon path to display next to the secondary info text. |
| **unit_white_space** | `boolean` | Set false to remove whitespace before the unit. |
| **display_zero** | `boolean` | Set true to display secondary info even when `0` or unavailable. |
| **display_zero_tolerance** | `number` | Hides the info unless the value is strictly above this number. |
| **decimals** | `number` | Decimals to round to. |
| **template** | `string` | Home Assistant [Jinja2 Template](https://www.home-assistant.io/docs/configuration/templating/) string. Space is limited, so keep output concise. |
| **accept_negative** | `boolean` | Default is false. If true, displays negative values. |
| **sum_total** | `boolean` | (Solar bubble only) Sums the secondary info value with the main entity state. |
| **tap_action** | `object` | Action triggered on click. See [Action Configuration](#action-configuration). |
| **hold_action** | `object` | Action triggered on long press. |
| **double_tap_action** | `object` | Action triggered on double click. |

### Action Configuration

Every primary bubble (**Grid, Solar, Battery, Home, and Individual Devices**) as well as all **Secondary Info** text blocks natively inherit Home Assistant action configurations. 

This enables you to override default click behaviors with custom actions:

| Name | Type | Description |
| :--- | :--- | :--- |
| **tap_action** | `object` | Action triggered on standard click or tap. |
| **hold_action** | `object` | Action triggered on holding/long-press. |
| **double_tap_action** | `object` | Action triggered on double click or double tap. |

If no custom action is configured, clicking an element falls back to opening the standard more-info dialog *only* if `clickable_entities: true` is configured.

#### Action Object Specification

Each action configuration block (`tap_action`, `hold_action`, `double_tap_action`) is defined using standard Home Assistant Lovelace action schemas:

| Property | Type | Required | Description |
| :--- | :--- | :---: | :--- |
| **action** | `string` | **Yes** | Action type. Options: `more-info`, `navigate`, `url`, `call-service`, `none`, or `fire-dom-event`. |
| **entity** | `string` | No | Overrides the target entity context for standard actions. |
| **navigation_path** | `string` | No | Target path (e.g., `/lovelace/living-room`) when `action` is `navigate`. |
| **url_path** | `string` | No | Target URL (e.g., `https://google.com`) when `action` is `url`. |
| **service** | `string` | No | Service name to execute (e.g., `light.toggle`, `homeassistant.restart`) when `action` is `call-service`. |
| **service_data** | `object` | No | Key-value service parameters when `action` is `call-service`. |
| **target** | `object` | No | Targets specific areas, devices, or entities when `action` is `call-service`. |

#### Action Configuration Examples

##### 1. Call a Service (Toggle a smart switch)
Triggered when double-tapping the individual car bubble:
```yaml
type: custom:power-flow-card-extended
entities:
  individual:
    - entity: sensor.ev_charging_power
      name: Tesla Charger
      color: "#388e3c"
      double_tap_action:
        action: call-service
        service: switch.toggle
        target:
          entity_id: switch.tesla_charger_switch
```

##### 2. Navigate to another Dashboard
Clicking the Solar bubble opens your dedicated solar analysis view:
```yaml
type: custom:power-flow-card-extended
entities:
  solar:
    entity: sensor.solar_production
    tap_action:
      action: navigate
      navigation_path: /lovelace-solar/production
```

##### 3. Custom Browser Mod Popup (fire-dom-event)
Holding the home bubble triggers a custom browser-mod card popup:
```yaml
type: custom:power-flow-card-extended
entities:
  home:
    entity: sensor.home_power
    hold_action:
      action: fire-dom-event
      browser_mod:
        service: browser_mod.popup
        data:
          title: Device Loads
          content:
            type: grid
            cards:
              - type: entity
                entity: sensor.dryer_power
              - type: entity
                entity: sensor.ac_power
```

---

### Power Outage

Control card behavior when grid connectivity is lost.

| Name | Type | Description |
| :--- | :--- | :--- |
| **entity** | `string` | Entity ID representing grid state (e.g. `binary_sensor.grid_connection`). |
| **entity_generator** | `string` | Optional generator wattage sensor to show active standby generator flow. |
| **state_alert** | `string` | State value representing outage (default is `on`). |
| **icon_alert** | `string` | Custom outage grid icon. Defaults to `mdi:transmission-tower-off`. |
| **label_alert** | `string` | Text displayed below Grid bubble during outage. |
| **calculate_flow_rate** | `boolean` \| `number`| Scales flow rate of generator to home. |

---

### Display Zero Lines Configuration

Allows you to control the styling of flow lines when they are inactive.

| Name | Type | Default | Description |
| :--- | :--- | :---: | :--- |
| **mode** | `string` | `show` | Options: `show`, `hide`, `transparency`, `grey_out`, `custom`. |
| **transparency** | `number` | `50` | Value from 0 (solid) to 100 (hidden) for transparency modes. |
| **grey_color** | `string` \| `list` | | HEX value or RGB list (`[128,128,128]`) for inactive flow lines. |

---

### Split Entities Configuration

Used under `grid` or `battery` objects to track charge/discharge or import/export via two separate sensors:

| Name | Type | Description |
| :--- | :--- | :--- |
| **consumption** | `string` | Sensor entity for consumption/import/charging. |
| **production** | `string` | Sensor entity for production/export/discharging. |

---

### Color Object

Used under `grid` or `battery` custom color declarations:

| Name | Type | Description |
| :--- | :--- | :--- |
| **production** | `string` | HEX color code for exports/discharging. |
| **consumption** | `string` | HEX color code for imports/charging. |

---

### Individual Auto-Discovery Table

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

---

### Action Configuration

The card supports custom actions on circles and secondary info elements:

| Name | Type | Description |
| :--- | :--- | :--- |
| **action** | `string` | Options: `more-info`, `navigate`, `url`, `call-service`, `none`. |
| **navigation_path** | `string` | Lovelace dashboard path for `navigate` action. |
| **url_path** | `string` | External URL path for `url` action. |
| **service** | `string` | Home Assistant service name for `call-service`. |
| **service_data** | `object` | Action parameters or payload. |

---

## 🎛️ Flow Formula Models

To tune the velocity of your flow bubbles, add these variables at the root of your Lovelace card config:

```yaml
# Example absolute speed customization:
use_new_flow_rate_model: true
min_flow_rate: 1            # 1 second to travel line (fastest)
max_flow_rate: 6            # 6 seconds to travel line (slowest)
min_expected_power: 10      # Standby power loads (lowest speed)
max_expected_power: 1000    # Velocity caps out at 1000W
```

### 1. Default Flow Model (Relative)
Dot travel velocity is calculated in relation to the overall total power circulating throughout the card.

```js
max_flow_rate - (value / totalLines) * (max_flow_rate - min_flow_rate);
```

### 2. New Flow Model (Absolute)
Dot travel velocity is calculated absolutely for each individual line independent of others, making it highly intuitive to judge exact load levels by visual speed.

```js
if (value > max_expected_power) return min_flow_rate;
return ((value - min_expected_power) * (min_flow_rate - max_flow_rate)) / (max_expected_power - min_expected_power) + max_flow_rate;
```

---

## 🛠️ Installation & Resources Setup

1. Copy the compiled bundle `power-flow-card-extended.js` to your Home Assistant config's local folder:
   ```bash
   \\<your-ha-ip>\config\www\power-flow-card-extended.js
   ```
2. In Home Assistant, register the card as a Lovelace resource:
   * **URL:** `/local/power-flow-card-extended.js?v=4.17`
   * **Resource Type:** `JavaScript Module`
