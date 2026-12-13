<div align="center">

# ⚡ Power Flow Card Extended

**See where every watt comes from and where it goes, in one animated card.**

[![Home Assistant Marketplace](https://img.shields.io/badge/Marketplace-Custom-41BDF5.svg?style=for-the-badge&logo=home-assistant)](https://github.com/acenuke/power-flow-card-extended)
[![Version](https://img.shields.io/badge/version-4.3.0-blue.svg?style=for-the-badge)](https://github.com/acenuke/power-flow-card-extended/releases)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg?style=for-the-badge)](https://github.com/acenuke/power-flow-card-extended/blob/main/LICENSE)

[![Open your Home Assistant instance and open a repository in the Marketplace.](https://my.home-assistant.io/badges/marketplace_repository.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=acenuke&repository=power-flow-card-extended&category=plugin)

<img src="docs/images/power_flow_card_only.png" alt="Power Flow Card Extended" width="520">

</div>

Power Flow Card Extended is a real-time energy flow card for Home Assistant. Solar generation, grid import and export, battery storage and every appliance you care about are drawn as circles connected to your home, with animated dots that move faster as more power flows. It adapts from a wide desktop dashboard down to a phone, can find your power sensors on its own, and can group devices by floor and by room.

> [!IMPORTANT]
> **Acknowledgement & Thanks:** This card is a fork of and heavily based on the excellent [**Power Flow Card Plus**](https://github.com/flixlix/power-flow-card-plus) created by [**flixlix**](https://github.com/flixlix). We express our deepest gratitude to flixlix for building the incredible foundation of this integration.

## Contents

- [✨ Highlights](#-highlights)
- [📦 Installation](#-installation)
- [🚀 Quick start](#-quick-start)
- [📸 Gallery](#-gallery)
- [📐 Layouts](#-layouts)
- [🔌 Multiple grid meters](#-multiple-grid-meters)
- [🏢 Floors & rooms](#-floors--rooms)
- [🔍 Auto-discovery](#-auto-discovery)
- [🎮 Quick controls & scaling](#-quick-controls--scaling)
- [💡 Glows & animations](#-glows--animations)
- [🌊 Flow speed](#-flow-speed)
- [📖 Configuration reference](#-configuration-reference)
- [🧩 Full example](#-full-example)
- [🙏 Credits & license](#-credits--license)

---

## ✨ Highlights

|     | Feature                    | What it does                                                                                                                             |
| :-: | :------------------------- | :--------------------------------------------------------------------------------------------------------------------------------------- |
| 📱  | **Responsive layout**      | A compact core block with devices beside and below it on wide cards, and a stacked layout on phones. No clipped circles.                 |
| 🛣️  | **Clean feeding lanes**    | Grid, solar, battery and low-carbon lines into Home run in their own lanes, so they never cross each other or pass over a circle.        |
| 🔌  | **Multiple grid meters**   | `entities.grid` accepts a list. Each utility connection gets its own circle and Home shows the combined power.                           |
| 🏢  | **Floors & rooms**         | One circle per Home Assistant floor or room, with its devices connected to it and an optional **Other** circle for the rest.             |
| 🌳  | **Three layouts**          | Responsive left-to-right, vertical top-to-bottom, and a tree that fans floors and rooms out below Home.                                  |
| 🎮  | **Quick controls**         | Switch layout, floors, rooms and zoom right on the card, and let circles scale up to fill wide dashboards.                               |
| 🔍  | **Auto-discovery**         | Finds your power sensors and smart plugs, filters out totals, and shows the biggest consumers. `min_power` hides standby loads.          |
| 💡  | **Load glows**             | Circles and feeding lines glow with their load and pulse above a high threshold. The solar icon spins and the battery pulses with power. |
| 🌊  | **Honest flow speed**      | Dot speed reflects the power on each line, not how far the device sits from Home.                                                        |
| 🎨  | **Your colors everywhere** | Circle borders, icons, values and lines all follow the colors you set.                                                                   |
| 🧰  | **Visual editor**          | Every option is available in collapsible editor sections, including a grid meters list and floor and room pickers.                       |

---

## 📦 Installation

### Home Assistant Marketplace (recommended)

Click the button to add the repository to your Home Assistant in one step:

[![Open your Home Assistant instance and open a repository in the Marketplace.](https://my.home-assistant.io/badges/marketplace_repository.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=acenuke&repository=power-flow-card-extended&category=plugin)

Or add it by hand:

1. In Home Assistant, go to **Settings** → **Marketplace**. _(Before Home Assistant 2026.11, open **HACS** → **Frontend** instead.)_
2. Open the `⋮` menu in the top-right corner and choose **Custom repositories**.
3. Enter `https://github.com/acenuke/power-flow-card-extended` and pick **Dashboard** (`plugin`) as the category.
4. Click **Add**, find **Power Flow Card Extended** in the catalog and click **Download**.
5. Refresh your browser.

### Manual

1. Download `power-flow-card-extended.js` from the [releases page](https://github.com/acenuke/power-flow-card-extended/releases).
2. Copy it into your Home Assistant `www/` folder, for example `/config/www/power-flow-card-extended.js`.
3. Add it as a resource under **Settings** → **Dashboards** → `⋮` → **Resources**:
   - **URL:** `/local/power-flow-card-extended.js?v=4.3.0`
   - **Resource type:** `JavaScript Module`

---

## 🚀 Quick start

Add a card to your dashboard and paste this. At least one of `grid`, `solar` or `battery` is required.

<table>
<tr>
<td width="50%">

```yaml
type: custom:power-flow-card-extended
entities:
  grid:
    # positive = importing, negative = exporting
    entity: sensor.grid_power
  solar:
    entity: sensor.solar_power
  home:
    entity: sensor.home_power
```

</td>
<td width="50%">

<img src="docs/images/example-basic.png" alt="Basic grid, solar and home example">

</td>
</tr>
</table>

> [!NOTE]
> The **Home** value is calculated from the flows between grid, solar and battery. `home.entity` is used for tap actions and the more-info dialog. Set `override_state: true` under `home` to display that entity's own value instead.

---

## 📸 Gallery

<table>
<tr>
<td align="center" width="33%"><a href="#11-split-entities-configuration"><img src="docs/images/example-split-entities.png" alt="Split entities and custom colors"></a><br><b>Split entities & colors</b></td>
<td align="center" width="33%"><a href="#-multiple-grid-meters"><img src="docs/images/example-multi-grid.png" alt="Two grid meters feeding Home"></a><br><b>Multiple grid meters</b></td>
<td align="center" width="33%"><a href="#-glows--animations"><img src="docs/images/example-glow.png" alt="Load glows"></a><br><b>Load glows</b></td>
</tr>
<tr>
<td align="center"><a href="#10-secondary-info-configuration-table"><img src="docs/images/example-secondary-info.png" alt="Secondary info"></a><br><b>Secondary info</b></td>
<td align="center"><a href="#14-power-outage-configuration"><img src="docs/images/example-power-outage.png" alt="Grid power outage"></a><br><b>Power outage</b></td>
<td align="center"><a href="#13-display-zero-lines-configuration"><img src="docs/images/example-zero-lines.png" alt="Inactive lines hidden"></a><br><b>Hidden idle lines</b></td>
</tr>
<tr>
<td align="center"><a href="#-auto-discovery"><img src="docs/images/example-auto-discovery.png" alt="Auto-discovered devices"></a><br><b>Auto-discovery</b></td>
<td align="center"><a href="#minimum-power"><img src="docs/images/example-min-power.png" alt="Auto-discovery with min_power"></a><br><b>Minimum power</b></td>
<td align="center"><a href="#vertical-layout-top-to-bottom"><img src="docs/images/example-top-to-bottom.png" alt="Vertical layout"></a><br><b>Vertical layout</b></td>
</tr>
<tr>
<td align="center"><a href="#-floors--rooms"><img src="docs/images/example-floors.png" alt="Devices grouped by floor"></a><br><b>Floors</b></td>
<td align="center"><a href="#rooms"><img src="docs/images/example-rooms.png" alt="Devices grouped by room"></a><br><b>Rooms</b></td>
<td align="center"><a href="#tree-layout-tree"><img src="docs/images/example-tree.png" alt="Tree layout"></a><br><b>Tree layout</b></td>
</tr>
</table>

---

## 📐 Layouts

### Responsive layout (default)

With `layout: left-to-right` (or no `layout` at all), Grid, Home, Solar, Battery and the low-carbon circle sit in a compact block. The card then picks an arrangement from its own width:

| Wide card (about 480 px and up)                                                                                     | Narrow card, such as a phone                                                                 |
| :------------------------------------------------------------------------------------------------------------------ | :------------------------------------------------------------------------------------------- |
| Devices fill a grid to the right of the core block and continue in full-width rows below it.                        | The core block moves to the top and every device goes into a grid below it.                  |
| <img src="docs/images/example-auto-discovery.png" alt="Wide layout with devices on the side and below" width="380"> | <img src="docs/images/example-mobile.png" alt="Stacked layout on a narrow card" width="220"> |

Up to 30 devices are shown. With auto-discovery, `auto_fit_devices: true` picks a device count that completes the last grid row for the current width.

### Vertical layout (top-to-bottom)

`layout: top-to-bottom` (or `vertical`) puts Solar and the low-carbon circle at the top, Grid, Home and Battery in the middle, and the devices in rows below. Dots use the same velocity model described under [Flow speed](#-flow-speed).

<img src="docs/images/example-top-to-bottom.png" alt="Vertical layout" width="460">

```yaml
type: custom:power-flow-card-extended
layout: top-to-bottom
entities:
  grid:
    entity: sensor.grid_power
  solar:
    entity: sensor.solar_power
  battery:
    entity: sensor.battery_power
    state_of_charge: sensor.battery_soc
  home:
    entity: sensor.home_power
  individual:
    - entity: sensor.ev_charger_power
      icon: mdi:car-electric
    - entity: sensor.heat_pump_power
      icon: mdi:heat-pump
```

### Tree layout (`tree`)

`layout: tree` stacks the sources (low-carbon, Grid, Solar and Battery) above Home, fans your [floors and rooms](#-floors--rooms) out side by side below it, and hangs each group's devices underneath in a column. It needs `floors` or `rooms` to be enabled; without them it falls back to `top-to-bottom`.

<img src="docs/images/example-tree.png" alt="Tree layout with three floors" width="420">

```yaml
type: custom:power-flow-card-extended
layout: tree
entities:
  grid:
    entity: sensor.grid_power
  home:
    entity: sensor.home_power
  floors:
    enable: true
    selected_floors: [first_floor, ground_floor, basement]
    show_other: false
  individual_auto_discovery:
    enable: true
```

You can also switch between the three layouts on the card itself with the [quick controls](#-quick-controls--scaling).

---

## 🔌 Multiple grid meters

If your home has more than one utility connection, for example a main panel and a separate garage feed, list them under `entities.grid`. Each meter gets its own circle and its own line into Home, and Home shows the combined power.

<img src="docs/images/example-multi-grid.png" alt="Two grid meters feeding Home" width="460">

```yaml
type: custom:power-flow-card-extended
entities:
  grid:
    - entity: sensor.main_panel_power
      name: Main panel
    - entity: sensor.garage_panel_power
      name: Garage
      icon: mdi:garage
  home:
    entity: sensor.home_power
```

Each item takes the same options as a single [grid](#3-grid-configuration-table): split entities, colors, units, secondary info and outage detection. Give every meter a `name` so the circles are easy to tell apart. In the visual editor, the **Grid meters** list lets you add, remove and reorder them. A single `grid` object keeps working as before.

---

## 🏢 Floors & rooms

### Floors

Group your devices by Home Assistant floor. Each selected floor gets one circle that shows the combined power of its devices and feeds Home, and the devices connect to their floor instead of directly to Home.

<img src="docs/images/example-floors.png" alt="Devices grouped by floor" width="360">

```yaml
type: custom:power-flow-card-extended
entities:
  grid:
    entity: sensor.grid_power
  home:
    entity: sensor.home_power
  individual_auto_discovery:
    enable: true
  floors:
    enable: true
    selected_floors:
      - first_floor
      - ground_floor
      - basement
    other_name: Outdoor
    other_icon: mdi:tree
    overrides:
      ground_floor:
        entity: sensor.ground_floor_power # a real meter instead of the sum
```

How it works:

- A device belongs to a floor through its entity's area, or else its device's area. Assign areas to floors under **Settings** → **Areas, labels & zones** first.
- Floors are ordered by their Home Assistant level, highest first. Each floor gets a level-based icon and a color from a built-in palette unless you override them.
- Leave `selected_floors` empty to show every floor. Devices that are not on a selected floor go into an **Other** circle. Set `show_other: false` to drop them instead.
- Floors work with auto-discovery and with a manual `individual` list. With auto-discovery, `max_devices` defaults to `20` and `auto_fit_devices` is ignored.
- In the visual editor, the **Floors** section lists every floor of your instance so you can tick the ones to show.

All options are listed under [Floors options](#17-floors).

### Rooms

Rooms work the same way, one level down: each selected Home Assistant area gets a circle that sums its devices. With floors on, rooms hang under their floor (Home → Floor → Room → devices). With floors off, they connect straight to Home.

<img src="docs/images/example-rooms.png" alt="Devices grouped by room" width="520">

```yaml
type: custom:power-flow-card-extended
entities:
  grid:
    entity: sensor.grid_power
  home:
    entity: sensor.home_power
  individual_auto_discovery:
    enable: true
  rooms:
    enable: true
    selected_rooms: [kitchen, living_room, bedroom, utility_room]
```

- Leave `selected_rooms` empty to show every area.
- Rooms with no visible devices are hidden (`hide_empty: true`), unless you give them a power `entity` in `overrides`.
- Devices in other areas, or in none, go into an **Other** circle, here the hot tub and the office PC. Set `show_other: false` to drop them.
- In the visual editor, the **Rooms** section lists your areas grouped by floor.

All options are listed under [Rooms options](#18-rooms).

---

## 🔍 Auto-discovery

Instead of listing every appliance by hand, let the card find them. It scans your `sensor.*` entities for power sensors, skips the ones already used for grid, solar, battery, home or the low-carbon circle, drops totals and groups, and shows the biggest consumers sorted by power.

<img src="docs/images/example-auto-discovery.png" alt="Auto-discovered devices" width="520">

```yaml
type: custom:power-flow-card-extended
entities:
  grid:
    entity: sensor.grid_power
  solar:
    entity: sensor.solar_power
  home:
    entity: sensor.home_power
  individual_auto_discovery:
    enable: true
    max_devices: 12
    exclude:
      - "*backup*"
    rename_rules:
      "*refrigerator*": Fridge
    custom_icons:
      "*refrigerator*": mdi:fridge
```

### Minimum power

`min_power` hides discovered devices that draw less than the given number of watts, so phone chargers and standby loads stay off the card. Here, `min_power: 50` keeps 7 of 9 sensors.

<img src="docs/images/example-min-power.png" alt="Auto-discovery with min_power" width="520">

```yaml
individual_auto_discovery:
  enable: true
  min_power: 50
```

`display_zero: false` works the same way for devices at 0 W: they are filtered out before the card picks which devices to show.

> [!IMPORTANT]
> When auto-discovery is enabled and finds at least one sensor, the discovered devices **replace** the `individual` list. Use one or the other.

Every filter (`include`, `exclude`, rooms, keywords, `include_device_classes`, `exclude_device_classes`) and every naming option (`strip_patterns`, `rename_rules`, `custom_icons`, `custom_colors`) is described under [Auto-discovery options](#7-individual-auto-discovery-table).

---

## 🎮 Quick controls & scaling

A small control bar sits at the top of the card (you can see it in the first screenshot). It lets you try things out without opening the editor:

| Control                 | What it does                                                        |
| :---------------------- | :------------------------------------------------------------------ |
| **L→R · T→B · Tree**    | Switches between the three [layouts](#-layouts).                    |
| **Floors** / **Rooms**  | Turns floor or room grouping on and off.                            |
| **Zoom** and its slider | Turns automatic scaling on or off, or sets a zoom from 50 to 200 %. |

These choices last until the page reloads; your saved configuration does not change. Hide the bar with `show_controls: false`.

Three options control size in the saved configuration:

```yaml
scale_to_fit: true # default: circles, text and lines grow (up to 1.85×) to fill a wide card
card_scale: 120 # optional fixed zoom in %, from 50 to 200 (reduced on narrow screens)
max_devices_per_row: 5 # optional: wrap devices onto a new row after 5 circles
```

---

## 💡 Glows & animations

Every circle reacts to its current power:

| Power                       | Effect                                                                                                   |
| :-------------------------- | :------------------------------------------------------------------------------------------------------- |
| Below `glow_low_threshold`  | A soft glow in `glow_low_color` (default 150 W).                                                         |
| Between the thresholds      | A glow in the circle's own color. The solar icon spins and the battery pulses faster as power rises.     |
| Above `glow_high_threshold` | A strong pulsing glow in `glow_high_color` (default 2000 W, `#ef5350`), so the heaviest loads stand out. |

Feeding lines glow along with their circles.

<img src="docs/images/example-glow.png" alt="Load glow thresholds" width="460">

```yaml
type: custom:power-flow-card-extended
glow_low_threshold: 50
glow_high_threshold: 2000
glow_low_color: "#03a9f4"
glow_high_color: "#ef5350"
entities:
  grid:
    entity: sensor.grid_power
  home:
    entity: sensor.home_power
  individual:
    - entity: sensor.kettle_power
      icon: mdi:kettle-steam
      color: "#e17055"
    - entity: sensor.oven_power
      icon: mdi:stove
      color: "#fdcb6e"
```

The card-level thresholds and colors apply to every circle. Override them per entity with `glow_low_threshold`, `glow_high_threshold`, `glow_low_color` and `glow_high_color` under `grid`, `solar`, `battery`, `home`, any `individual` device or `individual_auto_discovery`. Turn one entity's glow off with `enable_glow: false`, and its spin or pulse with `enable_animations: false`.

The master switches apply to the core circles and to every device:

| Card option                             | Effect                                                        |
| :-------------------------------------- | :------------------------------------------------------------ |
| `enable_glow_master: false`             | All glows off, lines included.                                |
| `glow_master_toggle: false`             | All glows off (same as `enable_glow_master: false`).          |
| `enable_state_animations_master: false` | Solar spin, battery pulse, breathing and high-load pulse off. |
| `enable_liquid_splines_master: false`   | Flow dots off (same as `disable_dots: true`).                 |

---

## 🌊 Flow speed

Across both `left-to-right` and `top-to-bottom` layouts, each dot's speed in pixels per second depends on the power on its line compared with the largest of grid import, solar production, battery discharge and the device total. The animation time is the path length divided by that speed, so a long line to a far-away device moves as fast as a short one carrying the same power, and long lines carry extra dots (one per 140 px, up to four).

| Setting         | Effect                                                                                                     |
| :-------------- | :--------------------------------------------------------------------------------------------------------- |
| `max_flow_rate` | Slowest speed (seconds per 100 px reference path): `100 / max_flow_rate` px/s (default `6`, ~17 px/s).     |
| `min_flow_rate` | Fastest speed (seconds per 100 px reference path): `100 / min_flow_rate` px/s (default `0.75`, ~133 px/s). |

Speed grows with the square root of the power share, so small loads still look different from each other. For a device, `calculate_flow_rate: false` uses a fixed 60 px/s and a number sets a fixed animation time in seconds.

```yaml
min_flow_rate: 0.5 # faster dots on busy lines
max_flow_rate: 8 # slower dots on quiet lines
```

---

## 📖 Configuration reference

Every option, with its default and a short example.

- [1. Card options](#1-card-options-table)
- [2. Entities](#2-entities-object-table)
- [3. Grid](#3-grid-configuration-table)
- [4. Solar](#4-solar-configuration-table)
- [5. Battery](#5-battery-configuration-table)
- [6. Individual devices](#6-individual-configuration-table)
- [7. Auto-discovery options](#7-individual-auto-discovery-table)
- [8. Home](#8-home-configuration-table)
- [9. Low-carbon (fossil fuel)](#9-fossil-fuel-configuration-table)
- [10. Secondary info](#10-secondary-info-configuration-table)
- [11. Split entities](#11-split-entities-configuration)
- [12. Colors](#12-color-object-table)
- [13. Display zero lines](#13-display-zero-lines-configuration)
- [14. Power outage](#14-power-outage-configuration)
- [15. Actions](#15-action-configuration-table)
- [16. Multiple grid meters](#16-multiple-grid-meters)
- [17. Floors](#17-floors)
- [18. Rooms](#18-rooms)

### 1. Card Options Table

These settings configure the core card behavior, layout options, sizing, and decimal rounding.

| Name                               | Type      |        Default         | Description                                                                                                                                                                                                                                                                                         |
| :--------------------------------- | :-------- | :--------------------: | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **type**                           | `string`  |      **required**      | Must be `custom:power-flow-card-extended`.                                                                                                                                                                                                                                                          |
| **entities**                       | `object`  |      **required**      | Sensor configuration. At least one of `grid`, `solar` or `battery` must have an `entity`. See [Entities Object](#2-entities-object-table).                                                                                                                                                          |
| **layout**                         | `string`  |    `left-to-right`     | `left-to-right` (or omitted) uses the compact responsive layout. `top-to-bottom` (or `vertical`) stacks sources above Grid, Home and Battery, with devices in rows below. `tree` keeps inputs top-to-bottom, spreads Floors and Rooms horizontally, and stacks devices vertically below each group. |
| **show_controls**                  | `boolean` |         `true`         | Show a compact quick-controls bar on the card with buttons to switch **Orientation** (`L→R`, `T→B`, `Tree`), toggle **Floors** / **Rooms**, and toggle or adjust **Zoom** (`50%`–`200%`) live (set `false` to hide).                                                                                |
| **scale_to_fit**                   | `boolean` |         `true`         | Automatically scales circles, text and flow lines up (up to `1.85x`) to fill extra horizontal card width when available.                                                                                                                                                                            |
| **card_scale**                     | `number`  |                        | Optional custom scale override (%) from `50` to `200` (leave empty for Auto-Fit; auto-capped to available width on narrow screens).                                                                                                                                                                 |
| **max_devices_per_row**            | `number`  |                        | Optional maximum number of device circles shown per row before wrapping onto additional lines.                                                                                                                                                                                                      |
| **title**                          | `string`  |                        | Displays a title header at the top of the card.                                                                                                                                                                                                                                                     |
| **dashboard_link**                 | `string`  |                        | Shows a link button below the diagram (e.g. `/energy`).                                                                                                                                                                                                                                             |
| **dashboard_link_label**           | `string`  | Go To Energy Dashboard | Label for the first link.                                                                                                                                                                                                                                                                           |
| **second_dashboard_link**          | `string`  |                        | Shows a second link button.                                                                                                                                                                                                                                                                         |
| **second_dashboard_link_label**    | `string`  | Go To Energy Dashboard | Label for the second link.                                                                                                                                                                                                                                                                          |
| **base_decimals**                  | `number`  |          `0`           | Decimal places for values shown in W.                                                                                                                                                                                                                                                               |
| **kilo_decimals**                  | `number`  |          `1`           | Decimal places for values shown in kW.                                                                                                                                                                                                                                                              |
| **mega_decimals**                  | `number`  |          `2`           | Decimal places for values shown in MW.                                                                                                                                                                                                                                                              |
| **kilo_threshold**                 | `number`  |         `1000`         | Values (in W) at or above this are shown in kW. Set `0` to always show kW.                                                                                                                                                                                                                          |
| **mega_threshold**                 | `number`  |       `1000000`        | Values (in W) at or above this are shown in MW.                                                                                                                                                                                                                                                     |
| **min_flow_rate**                  | `number`  |         `0.75`         | Controls the fastest dot speed. Lower values make busy lines faster. See [Flow speed](#-flow-speed).                                                                                                                                                                                                |
| **max_flow_rate**                  | `number`  |          `6`           | Controls the slowest dot speed. Higher values make quiet lines slower. See [Flow speed](#-flow-speed).                                                                                                                                                                                              |
| **clickable_entities**             | `boolean` |         `true`         | Set `false` to make circles non-interactive. When `true`, tapping a circle runs its `tap_action` (more-info by default).                                                                                                                                                                            |
| **display_zero_lines**             | `object`  |   `{ mode: "show" }`   | How lines with no power are drawn. See [Display Zero Lines](#13-display-zero-lines-configuration).                                                                                                                                                                                                  |
| **full_size**                      | `boolean` |        `false`         | Experimental: stretches the card to the full height of a panel view.                                                                                                                                                                                                                                |
| **style_ha_card**                  | `string`  |                        | Inline CSS applied to the `ha-card` element.                                                                                                                                                                                                                                                        |
| **style_card_content**             | `string`  |                        | Inline CSS applied to the card content container.                                                                                                                                                                                                                                                   |
| **sort_individual_devices**        | `boolean` |        `false`         | Sort individual devices by current power, highest first. Auto-discovered devices are always sorted by power.                                                                                                                                                                                        |
| **disable_dots**                   | `boolean` |        `false`         | Hides the moving flow dots. Lines are still drawn.                                                                                                                                                                                                                                                  |
| **no_labels**                      | `boolean` |        `false`         | Hides the name labels next to the circles.                                                                                                                                                                                                                                                          |
| **enable_glow_master**             | `boolean` |         `true`         | Set `false` to turn off load glows across core and device circles. See [Glows & animations](#-glows--animations).                                                                                                                                                                                   |
| **glow_master_toggle**             | `boolean` |         `true`         | Set `false` to turn off all glows. Kept for older configurations; same effect as `enable_glow_master: false`.                                                                                                                                                                                       |
| **enable_state_animations_master** | `boolean` |         `true`         | Set `false` to stop the solar spin, battery pulse, ambient breathing and high-load pulse animations across core and device circles.                                                                                                                                                                 |
| **enable_liquid_splines_master**   | `boolean` |         `true`         | Set `false` to hide the moving flow dots (same effect as `disable_dots: true`).                                                                                                                                                                                                                     |
| **glow_low_threshold**             | `number`  |         `150`          | Below this power (W) a circle shows a soft glow in `glow_low_color`. Can be overridden per entity.                                                                                                                                                                                                  |
| **glow_high_threshold**            | `number`  |         `2000`         | Above this power (W) a circle pulses in `glow_high_color`. Can be overridden per entity.                                                                                                                                                                                                            |
| **glow_low_color**                 | `string`  |   varies per circle    | Color of the low-load glow (by default the circle's own color, or the theme primary color for devices). Can be overridden per entity.                                                                                                                                                               |
| **glow_high_color**                | `string`  |       `#ef5350`        | Color of the high-load pulse. Can be overridden per entity.                                                                                                                                                                                                                                         |
| **allow_layout_break**             | `boolean` |        `false`         | Legacy option kept for compatibility. It has no effect.                                                                                                                                                                                                                                             |

**Card Options Example:**

```yaml
# Core card type definition
type: custom:power-flow-card-extended
# Title shown at the top of the card
title: Energy
# Compact responsive layout (this is the default)
layout: left-to-right
# Round kilowatt (kW) values to two decimal digits
kilo_decimals: 2
# Show values in kW from 500 W upwards
kilo_threshold: 500
# Sort manually configured devices by power, highest first
sort_individual_devices: true
```

[⬆ Back to the reference](#-configuration-reference)

---

### 2. Entities Object Table

Configures which energy components are shown on the card.

| Name                          | Type     | Description                                                                                                                           |
| :---------------------------- | :------- | :------------------------------------------------------------------------------------------------------------------------------------ |
| **grid**                      | `object` | Utility grid options. See [Grid Configuration](#3-grid-configuration-table).                                                          |
| **solar**                     | `object` | Solar generation options. See [Solar Configuration](#4-solar-configuration-table).                                                    |
| **battery**                   | `object` | Battery storage options. See [Battery Configuration](#5-battery-configuration-table).                                                 |
| **individual**                | `array`  | Manually configured appliances, up to 30. See [Individual Configuration](#6-individual-configuration-table).                          |
| **individual_auto_discovery** | `object` | Automatic appliance discovery. Replaces `individual` when it finds devices. See [Auto-Discovery](#7-individual-auto-discovery-table). |
| **home**                      | `object` | Home load options. See [Home Configuration](#8-home-configuration-table).                                                             |
| **fossil_fuel_percentage**    | `object` | Low-carbon circle fed by a grid fossil-fuel percentage sensor. See [Fossil Fuel Configuration](#9-fossil-fuel-configuration-table).   |
| **floors**                    | `object` | Group devices by Home Assistant floor. See [Floors](#17-floors).                                                                      |
| **rooms**                     | `object` | Group devices by Home Assistant room/area (under Floors or Home). See [Rooms](#18-rooms).                                             |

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

[⬆ Back to the reference](#-configuration-reference)

---

### 3. Grid Configuration Table

Handles the power import/export states, color styling, outages, and voltage stats.

| Name                                                   | Type                 |         Default          | Description                                                                                                                                                                                                                              |
| :----------------------------------------------------- | :------------------- | :----------------------: | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **entity**                                             | `string` \| `object` |        _required_        | Power entity (positive for import, negative for export) or a [Split Entities](#11-split-entities-configuration) object. `entities.grid` itself can also be a list of grid objects, see [Multiple Grid Meters](#16-multiple-grid-meters). |
| **name**                                               | `string`             |  entity's friendly name  | Label displayed next to the Grid circle. Falls back to `Grid`.                                                                                                                                                                           |
| **icon**                                               | `string`             | `mdi:transmission-tower` | Icon in the circle.                                                                                                                                                                                                                      |
| **color**                                              | `object`             |                          | Import/export colors. See [Color Object](#12-color-object-table).                                                                                                                                                                        |
| **color_icon**                                         | `string`             |        `no_color`        | Options: `color_dynamically` (import or export color, whichever is larger), `no_color`, `production`, `consumption`.                                                                                                                     |
| **color_circle**                                       | `string`             |   `color_dynamically`    | Options: `color_dynamically`, `production`, `consumption`. Circle border color.                                                                                                                                                          |
| **color_value**                                        | `boolean`            |          `true`          | Set `false` to show values in the normal text color.                                                                                                                                                                                     |
| **display_state**                                      | `string`             |        `two_way`         | `two_way` always shows import and export values. `one_way` shows only the direction that is currently active. `one_way_no_zero` shows only directions with a non-zero value.                                                             |
| **display_zero**                                       | `boolean`            |          `true`          | Set `false` to hide the Grid circle while there is no import or export.                                                                                                                                                                  |
| **display_zero_tolerance**                             | `number`             |           `0`            | Values (W) below this are treated as 0, to filter noise.                                                                                                                                                                                 |
| **invert_state**                                       | `boolean`            |         `false`          | Reverses the sign of the sensor, for meters that report export as positive.                                                                                                                                                              |
| **unit_of_measurement**                                | `string`             |   W / kW automatically   | Unit to display. When set, the raw value is shown with this unit and is not converted.                                                                                                                                                   |
| **unit_white_space**                                   | `boolean`            |          `true`          | Add a space between the value and the unit.                                                                                                                                                                                              |
| **decimals**                                           | `number`             |   card-level decimals    | Decimal places for the values.                                                                                                                                                                                                           |
| **use_metadata**                                       | `boolean`            |         `false`          | Use the entity's own icon from Home Assistant when `icon` is not set.                                                                                                                                                                    |
| **secondary_info**                                     | `object`             |                          | Extra value shown in the circle. See [Secondary Info](#10-secondary-info-configuration-table).                                                                                                                                           |
| **power_outage**                                       | `object`             |                          | Outage indicator. See [Power Outage](#14-power-outage-configuration).                                                                                                                                                                    |
| **tap_action**, **hold_action**, **double_tap_action** | `object`             |     more-info on tap     | See [Actions](#15-action-configuration-table).                                                                                                                                                                                           |
| **enable_glow**, **enable_animations**, **glow\_\***   |                      |                          | Per-entity glow overrides. See [Glows & animations](#-glows--animations).                                                                                                                                                                |

**Grid Example:**

```yaml
grid:
  # Power sensor (positive for import, negative for export)
  entity: sensor.grid_power
  # Custom label displayed next to the grid circle
  name: Grid Power
  # Switch the circle border color between import and export colors
  color_circle: color_dynamically
  # Switch the icon color between import and export colors
  color_icon: color_dynamically
  # Display grid line voltage inside the circle as secondary information
  secondary_info:
    entity: sensor.grid_voltage
    unit_of_measurement: V
```

[⬆ Back to the reference](#-configuration-reference)

---

### 4. Solar Configuration Table

Handles solar production tracking and the spinning solar icon.

| Name                                                   | Type      |        Default         | Description                                                                                    |
| :----------------------------------------------------- | :-------- | :--------------------: | :--------------------------------------------------------------------------------------------- |
| **entity**                                             | `string`  |       _required_       | Entity providing real-time solar production.                                                   |
| **name**                                               | `string`  | entity's friendly name | Label displayed next to the Solar circle. Falls back to `Solar`.                               |
| **icon**                                               | `string`  |   `mdi:solar-power`    | Icon in the circle.                                                                            |
| **color**                                              | `string`  |       `#ff9800`        | Color of the circle, lines and (optionally) icon and value.                                    |
| **color_icon**                                         | `boolean` |        `false`         | Color the icon with the solar color.                                                           |
| **color_value**                                        | `boolean` |        `false`         | Color the value with the solar color.                                                          |
| **display_zero**                                       | `boolean` |         `true`         | Set `false` to hide the Solar circle while production is 0.                                    |
| **display_zero_state**                                 | `boolean` |         `true`         | Set `false` to hide the value text while production is 0.                                      |
| **display_zero_tolerance**                             | `number`  |          `0`           | Values (W) below this are treated as 0.                                                        |
| **invert_state**                                       | `boolean` |        `false`         | Use for inverters that report production as a negative number.                                 |
| **use_metadata**                                       | `boolean` |        `false`         | Use the entity's own icon from Home Assistant when `icon` is not set.                          |
| **secondary_info**                                     | `object`  |                        | Extra value shown in the circle. See [Secondary Info](#10-secondary-info-configuration-table). |
| **tap_action**, **hold_action**, **double_tap_action** | `object`  |    more-info on tap    | See [Actions](#15-action-configuration-table).                                                 |
| **enable_glow**, **enable_animations**, **glow\_\***   |           |                        | Per-entity glow and spin overrides. See [Glows & animations](#-glows--animations).             |

**Solar Example:**

```yaml
solar:
  # Real-time solar production entity ID
  entity: sensor.solar_production
  # Label displayed next to the solar circle
  name: Solar PV
  # Custom color for the solar circle border, lines and text
  color: "#f1c40f"
  # Color the icon with the solar color
  color_icon: true
  # Display today's solar energy inside the circle
  secondary_info:
    entity: sensor.solar_today_kwh
    unit_of_measurement: kWh
```

[⬆ Back to the reference](#-configuration-reference)

---

### 5. Battery Configuration Table

Tracks battery charge/discharge power and state of charge (SoC).

| Name                                                   | Type                 |        Default         | Description                                                                                                                                                                            |
| :----------------------------------------------------- | :------------------- | :--------------------: | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **entity**                                             | `string` \| `object` |       _required_       | Battery power sensor (**positive for discharging, negative for charging**) or a [Split Entities](#11-split-entities-configuration) object.                                             |
| **state_of_charge**                                    | `string`             |                        | Optional entity providing the battery charge percentage (0-100).                                                                                                                       |
| **show_state_of_charge**                               | `boolean`            |         `true`         | Set `false` to hide the SoC value.                                                                                                                                                     |
| **state_of_charge_unit**                               | `string`             |          `%`           | Unit appended to the SoC value.                                                                                                                                                        |
| **state_of_charge_unit_white_space**                   | `boolean`            |         `true`         | Add a space between the SoC value and its unit.                                                                                                                                        |
| **state_of_charge_decimals**                           | `number`             |          `0`           | Decimal places for the SoC value.                                                                                                                                                      |
| **name**                                               | `string`             | entity's friendly name | Label displayed next to the Battery circle. Falls back to `Battery`.                                                                                                                   |
| **icon**                                               | `string`             |        dynamic         | Icon in the circle. By default it follows the SoC: `mdi:battery-high` above 72 %, `-medium` above 44 %, `-low` above 16 %, `-outline` otherwise, and `mdi:battery` with no SoC sensor. |
| **color**                                              | `object`             |                        | Charging/discharging colors. See [Color Object](#12-color-object-table).                                                                                                               |
| **color_icon**                                         | `string`             |       `no_color`       | Options: `color_dynamically`, `no_color`, `production` (discharging color), `consumption` (charging color).                                                                            |
| **color_circle**                                       | `string`             |  `color_dynamically`   | Options: `color_dynamically`, `production` (discharging color), `consumption` (charging color).                                                                                        |
| **color_state_of_charge_value**                        | `string`             |       `no_color`       | Options: `color_dynamically`, `no_color`, `production`, `consumption`.                                                                                                                 |
| **color_value**                                        | `boolean`            |         `true`         | Set `false` to show values in the normal text color.                                                                                                                                   |
| **display_state**                                      | `string`             |       `two_way`        | Options: `two_way`, `one_way`, `one_way_no_zero`. Same behaviour as for the grid.                                                                                                      |
| **display_zero**                                       | `boolean`            |         `true`         | Set `false` to hide the Battery circle while it is neither charging nor discharging.                                                                                                   |
| **display_zero_tolerance**                             | `number`             |          `0`           | Values (W) below this are treated as 0.                                                                                                                                                |
| **invert_state**                                       | `boolean`            |        `false`         | Reverses the sign of the sensor, for batteries that report charging as positive.                                                                                                       |
| **use_metadata**                                       | `boolean`            |        `false`         | Use the entity's own icon from Home Assistant when `icon` is not set.                                                                                                                  |
| **tap_action**, **hold_action**, **double_tap_action** | `object`             |    more-info on tap    | See [Actions](#15-action-configuration-table).                                                                                                                                         |
| **enable_glow**, **enable_animations**, **glow\_\***   |                      |                        | Per-entity glow and pulse overrides. See [Glows & animations](#-glows--animations).                                                                                                    |

**Battery Example:**

```yaml
battery:
  # Battery power sensor (positive for discharging, negative for charging)
  entity: sensor.battery_power
  # State of charge (SoC) sensor providing a percentage (0-100)
  state_of_charge: sensor.battery_percentage
  color:
    consumption: "#3498db" # discharging (battery → home)
    production: "#2ecc71" # charging (→ battery)
  # Border color follows the current direction
  color_circle: color_dynamically
```

[⬆ Back to the reference](#-configuration-reference)

---

### 6. Individual Configuration Table

Configures manually added appliances. Each one gets its own circle connected to Home.

| Name                                                   | Type                  |        Default         | Description                                                                                                                     |
| :----------------------------------------------------- | :-------------------- | :--------------------: | :------------------------------------------------------------------------------------------------------------------------------ |
| **entity**                                             | `string`              |       _required_       | Entity providing the appliance's power.                                                                                         |
| **name**                                               | `string`              | entity's friendly name | Label displayed next to the circle.                                                                                             |
| **icon**                                               | `string`              |      `mdi:flash`       | Icon in the circle.                                                                                                             |
| **color**                                              | `string`              | `#d0cc5b` / `#964cb5`  | Color of the circle, icon, value and line. Devices without a color alternate between the two defaults.                          |
| **unit_of_measurement**                                | `string`              |  W / kW automatically  | Unit to display. When set, the raw value is shown with this unit and is not converted.                                          |
| **unit_white_space**                                   | `boolean`             |         `true`         | Add a space between the value and the unit.                                                                                     |
| **decimals**                                           | `number`              |  card-level decimals   | Decimal places for the value.                                                                                                   |
| **display_zero**                                       | `boolean`             |        `false`         | Show the circle even when the appliance uses 0 W.                                                                               |
| **display_zero_tolerance**                             | `number`              |          `0`           | Values (W) below this are treated as 0, so the circle hides unless `display_zero` is `true`.                                    |
| **display_zero_state**                                 | `boolean`             |         `true`         | Set `false` to hide the value text while it is 0.                                                                               |
| **inverted_animation**                                 | `boolean`             |        `false`         | Reverse the dot direction (for devices that feed power back, e.g. a second inverter). Negative values reverse it automatically. |
| **show_direction**                                     | `boolean`             |        `false`         | Show a small up/down arrow before the value.                                                                                    |
| **calculate_flow_rate**                                | `boolean` \| `number` |         `true`         | `true` scales dot speed with power. `false` uses a fixed medium speed. A number sets a fixed animation time in seconds.         |
| **secondary_info**                                     | `object`              |                        | Extra value shown in the circle. See [Secondary Info](#10-secondary-info-configuration-table).                                  |
| **tap_action**, **hold_action**, **double_tap_action** | `object`              |    more-info on tap    | See [Actions](#15-action-configuration-table).                                                                                  |
| **enable_glow**, **glow\_\***                          |                       |                        | Per-device glow overrides. See [Glows & animations](#-glows--animations).                                                       |

> [!NOTE]
> `color_icon`, `color_value` and `color_label` are accepted for compatibility with Power Flow Card Plus configurations, but the device circles in this card always use the device color for the icon and value.

**Individual Appliance Example:**

```yaml
individual:
  - entity: sensor.refrigerator_power
    # Label displayed next to the appliance circle
    name: Fridge
    # Icon rendered in the center of the circle
    icon: mdi:fridge
    # Color of the circle, icon, value and line
    color: "#1abc9c"
    # Keep the circle visible when the fridge is idle
    display_zero: true
```

[⬆ Back to the reference](#-configuration-reference)

---

### 7. Individual Auto-Discovery Table

Scans your `sensor.*` entities for power sensors and shows the highest consumers as device circles. A sensor qualifies when its `device_class` is `power`, its unit is `W` or `kW`, or its entity ID ends in `_power`. Sensors already used for grid, solar, battery, home or fossil fuel are skipped, and `unavailable`/`unknown` sensors are ignored.

| Name                                                                                                      | Type               |              Default               | Description                                                                                                                                                                                                                                |
| :-------------------------------------------------------------------------------------------------------- | :----------------- | :--------------------------------: | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **enable**                                                                                                | `boolean`          |              `false`               | Enable automatic discovery. When devices are found they replace the `individual` list.                                                                                                                                                     |
| **max_devices**                                                                                           | `number`           |      `12` (`20` with floors)       | Maximum number of discovered devices (capped at `30`). The highest consumers are kept.                                                                                                                                                     |
| **auto_fit_devices**                                                                                      | `boolean`          |              `false`               | Round the device count up so the last grid row is complete for the current card width. Ignored when floors are enabled. Without `max_devices`, it fills the area next to the core circles plus one row below (three rows on narrow cards). |
| **refresh_interval**                                                                                      | `number`           |                `30`                | Seconds between scans.                                                                                                                                                                                                                     |
| **display_zero**                                                                                          | `boolean`          |               `true`               | Set `false` to hide discovered devices while they use 0 W. They are filtered out before `max_devices` is applied.                                                                                                                          |
| **min_power**                                                                                             | `number`           |                `0`                 | Hide discovered devices that draw less than this many watts. `0` keeps everything. Use it to declutter the card from standby loads.                                                                                                        |
| **include**                                                                                               | `list` of `string` |                `[]`                | Glob patterns matched against the entity ID or friendly name. When set, **only** matching sensors are discovered, and they skip the room, keyword, device class and power checks.                                                          |
| **exclude**                                                                                               | `list` of `string` |                `[]`                | Glob patterns (`*total*`, `sensor.bedroom_power`) matched against the entity ID or friendly name. Always wins, even over `include`.                                                                                                        |
| **exclude_keywords**                                                                                      | `list` of `string` | `["total", "sum", "group", "all"]` | Sensors whose ID or name contains any of these words are skipped. Setting this list **replaces** the defaults.                                                                                                                             |
| **exclude_rooms**                                                                                         | `list` of `string` |                `[]`                | Area name or area ID patterns (`Guest Room`, `bedroom*`) to skip.                                                                                                                                                                          |
| **include_rooms**                                                                                         | `list` of `string` |                `[]`                | Area name or area ID patterns. When set, only sensors in matching areas are discovered.                                                                                                                                                    |
| **exclude_device_classes**                                                                                | `list` of `string` |                `[]`                | Skip sensors with these exact `device_class` values.                                                                                                                                                                                       |
| **include_device_classes**                                                                                | `list` of `string` |                `[]`                | When set, only sensors with these exact `device_class` values are discovered.                                                                                                                                                              |
| **strip_patterns**                                                                                        | `list` of `string` |                `[]`                | Text or regular expressions removed from discovered names. Use `/pattern/flags` to set regex flags; other strings are also treated as case-insensitive regular expressions. A trailing ` power` is always removed.                         |
| **rename_rules**                                                                                          | `map`              |                `{}`                | `pattern: New name` pairs. The first pattern matching the entity ID or name sets the displayed name.                                                                                                                                       |
| **custom_icons**                                                                                          | `map`              |                `{}`                | `pattern: mdi:icon` pairs. Default icon is the entity's own icon, or `mdi:flash`.                                                                                                                                                          |
| **custom_colors**                                                                                         | `map`              |                `{}`                | `pattern: color` pairs. Devices without a match get a color from a built-in palette.                                                                                                                                                       |
| **enable_glow**, **glow_low_threshold**, **glow_high_threshold**, **glow_low_color**, **glow_high_color** |                    |                                    | Glow overrides applied to every discovered device. See [Glows & animations](#-glows--animations).                                                                                                                                          |

**Auto-Discovery Example:**

```yaml
individual_auto_discovery:
  # Enable automatic scanning of power sensors and plugs
  enable: true
  # Show at most 20 devices (hard limit is 30)
  max_devices: 20
  # Round the count up to complete the last grid row
  auto_fit_devices: true
  # Rescan every 30 seconds
  refresh_interval: 30
  # Hide discovered devices while they use 0 W
  display_zero: false
  # Never show these sensors
  exclude:
    - "*backup*"
    - sensor.bedroom_air_conditioner_power
  # Skip aggregate sensors whose ID or name contains these words
  exclude_keywords:
    - "total"
    - "sum"
    - "group"
  # Skip whole areas
  exclude_rooms:
    - "Guest Room"
  # Only discover sensors in these areas
  include_rooms:
    - "Living Room"
    - "Kitchen"
  # Ignore sensors with these device classes
  exclude_device_classes:
    - "battery"
  # Only discover sensors with these device classes
  include_device_classes:
    - "power"
  # Clean up names: a regex and a plain string
  strip_patterns:
    - "/_power$/i"
    - " Smart Plug"
  # Rename by entity ID or by glob pattern
  rename_rules:
    sensor.living_room_tv_power: "Living Room TV"
    "*refrigerator*": "Fridge"
  # Icons and colors by glob pattern
  custom_icons:
    "*refrigerator*": "mdi:fridge"
    "*tv*": "mdi:television"
  custom_colors:
    "*refrigerator*": "#1abc9c"
    "*tv*": "#3498db"
  # Glow settings for all discovered devices
  enable_glow: true
  glow_low_threshold: 50
  glow_high_threshold: 1000
  glow_low_color: "#00b894"
  glow_high_color: "#d63031"
```

[⬆ Back to the reference](#-configuration-reference)

> [!IMPORTANT]
> **How the filters are applied, in order:**
>
> 1. **`exclude`** always wins: a matching sensor is never shown, even if it also matches `include`.
> 2. **`include`**: if this list is set, only matching sensors are shown, and they skip every check below (including the power check).
> 3. **`exclude_rooms`** removes sensors in matching areas, then **`include_rooms`** keeps only sensors in matching areas (if set).
> 4. **`exclude_keywords`** removes aggregate sensors.
> 5. **`exclude_device_classes`** / **`include_device_classes`** filter by device class.
> 6. The sensor must look like a power sensor (device class `power`, unit `W`/`kW`, or ID ending in `_power`).
>
> The remaining sensors are sorted by current power and the top `max_devices` are shown.

> [!TIP]
> **Understanding `exclude` vs `exclude_keywords`:**
>
> - **`exclude` (glob patterns & specific IDs)**: explicit overrides. Use it to hide specific devices or groups of sensors with wildcards (e.g. `sensor.bedroom_ac_power` or `*backup*`).
> - **`exclude_keywords` (substring rules)**: filters aggregate sensors. If a sensor's ID or friendly name contains any keyword, it is skipped. Two built-in exceptions avoid false positives: `sum` does not match inside `consumption`, and sensors with `light` or `fan` in their ID or name are kept even when they match a keyword.

---

### 8. Home Configuration Table

Controls the Home circle, which shows the household consumption.

| Name                                                   | Type                  |        Default         | Description                                                                                                               |
| :----------------------------------------------------- | :-------------------- | :--------------------: | :------------------------------------------------------------------------------------------------------------------------ |
| **entity**                                             | `string`              |                        | Home consumption entity. Used for tap actions and more-info, and for the displayed value when `override_state` is `true`. |
| **name**                                               | `string`              | entity's friendly name | Label displayed next to the Home circle. Falls back to `Home`.                                                            |
| **icon**                                               | `string`              |       `mdi:home`       | Icon in the circle.                                                                                                       |
| **color_icon**                                         | `boolean` \| `string` |        `false`         | Color the icon: `solar`, `grid` or `battery` uses that source's color; `true` uses the color of the largest source.       |
| **color_value**                                        | `boolean` \| `string` |        `false`         | Color the value, with the same options as `color_icon`.                                                                   |
| **override_state**                                     | `boolean`             |        `false`         | Show the `entity` value instead of the value calculated from grid, solar and battery.                                     |
| **subtract_individual**                                | `boolean`             |        `false`         | Subtract the total of the visible individual devices from the displayed Home value.                                       |
| **circle_animation**                                   | `boolean`             |         `true`         | Set `false` to stop the animated source ring around the Home circle.                                                      |
| **show_non_fossil_color**                              | `boolean`             |         `true`         | Include the low-carbon / fossil-fuel share as a colored segment on the Home ring (and glow source).                       |
| **hide**                                               | `boolean`             |        `false`         | Hide the Home circle and the lines into it.                                                                               |
| **unit_of_measurement**                                | `string`              |                        | Unit to display instead of the automatic W/kW.                                                                            |
| **unit_white_space**                                   | `boolean`             |         `true`         | Add a space between the value and the unit.                                                                               |
| **use_metadata**                                       | `boolean`             |        `false`         | Use the entity's own icon from Home Assistant when `icon` is not set.                                                     |
| **secondary_info**                                     | `object`              |                        | See [Secondary Info](#10-secondary-info-configuration-table).                                                             |
| **tap_action**, **hold_action**, **double_tap_action** | `object`              |    more-info on tap    | See [Actions](#15-action-configuration-table).                                                                            |
| **enable_glow**, **enable_animations**, **glow\_\***   |                       |                        | Per-entity glow overrides. See [Glows & animations](#-glows--animations).                                                 |

**Home Example:**

```yaml
home:
  # Home consumption entity (used for the more-info popup)
  entity: sensor.home_power
  # Label displayed next to the home circle
  name: Home Load
  # Subtract the individual devices from the displayed total
  subtract_individual: true
  # Color the icon with the solar color
  color_icon: solar
```

[⬆ Back to the reference](#-configuration-reference)

---

### 9. Fossil Fuel Configuration Table

Shows how much of your grid import is low-carbon. The sensor must report the grid's **fossil fuel** percentage (for example the Electricity Maps integration's `sensor.grid_fossil_fuel_percentage`); the card displays the low-carbon share, `100 − fossil %`.

| Name                                                   | Type      |        Default         | Description                                                                                      |
| :----------------------------------------------------- | :-------- | :--------------------: | :----------------------------------------------------------------------------------------------- |
| **entity**                                             | `string`  |       _required_       | Entity providing the grid's fossil fuel percentage (0-100).                                      |
| **name**                                               | `string`  | entity's friendly name | Label displayed next to the circle.                                                              |
| **icon**                                               | `string`  |       `mdi:leaf`       | Icon in the circle.                                                                              |
| **color**                                              | `string`  |       `#0f9d58`        | Color of the circle border and line.                                                             |
| **color_icon**                                         | `boolean` |        `false`         | Color the icon with `color`.                                                                     |
| **color_value**                                        | `boolean` |        `false`         | Color the value with `color`.                                                                    |
| **state_type**                                         | `string`  |        `power`         | `power` shows the low-carbon part of your grid import in W. `percentage` shows the low-carbon %. |
| **display_zero**                                       | `boolean` |        `false`         | Set `true` to keep the circle visible when there is no low-carbon import.                        |
| **display_zero_state**                                 | `boolean` |         `true`         | Set `false` to hide the value text while it is 0.                                                |
| **display_zero_tolerance**                             | `number`  |          `0`           | Values below this are treated as 0.                                                              |
| **unit_white_space**                                   | `boolean` |         `true`         | Add a space between the value and the unit.                                                      |
| **secondary_info**                                     | `object`  |                        | See [Secondary Info](#10-secondary-info-configuration-table).                                    |
| **tap_action**, **hold_action**, **double_tap_action** | `object`  |    more-info on tap    | See [Actions](#15-action-configuration-table).                                                   |

**Fossil Fuel Example:**

```yaml
fossil_fuel_percentage:
  # Grid fossil fuel percentage (0-100); the card shows 100 minus this value
  entity: sensor.grid_fossil_fuel_percentage
  # Custom label displayed next to the circle
  name: Clean Grid
  # Custom color for the circle border and connection line
  color: "#2ecc71"
  # Display the low-carbon share as a percentage (e.g. 62 %) instead of Watts
  state_type: percentage
```

[⬆ Back to the reference](#-configuration-reference)

---

### 10. Secondary Info Configuration Table

Shows an additional value inside a circle, such as a voltage, daily energy or an EV's battery level.

![Secondary info on grid, solar and an EV](docs/images/example-secondary-info.png)

| Name                                                   | Type                  | Description                                                                                                            |
| :----------------------------------------------------- | :-------------------- | :--------------------------------------------------------------------------------------------------------------------- |
| **entity**                                             | `string`              | Entity providing the secondary value.                                                                                  |
| **template**                                           | `string`              | Home Assistant template rendered instead of an entity (keep the output short).                                         |
| **unit_of_measurement**                                | `string`              | Unit appended to the value.                                                                                            |
| **unit_white_space**                                   | `boolean`             | Set `false` to remove the space before the unit. Default `true`.                                                       |
| **icon**                                               | `string`              | Small icon shown before the value.                                                                                     |
| **decimals**                                           | `number`              | Decimal places.                                                                                                        |
| **display_zero**                                       | `boolean`             | Set `false` to hide the value while it is 0 (or below `display_zero_tolerance`).                                       |
| **display_zero_tolerance**                             | `number`              | Hide the value unless it reaches this number.                                                                          |
| **accept_negative**                                    | `boolean`             | Show negative values as negative. Default `false` (the absolute value is shown).                                       |
| **color_value**                                        | `boolean` \| `string` | Color the value with the entity's color. For the grid, `production` or `consumption` picks the export or import color. |
| **sum_total**                                          | `boolean`             | Solar only. Adds the secondary entity's power to the solar total, for a second inverter or array.                      |
| **tap_action**, **hold_action**, **double_tap_action** | `object`              | Actions for the secondary value. See [Actions](#15-action-configuration-table).                                        |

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

[⬆ Back to the reference](#-configuration-reference)

---

### 11. Split Entities Configuration

Use under `grid` or `battery` when you have separate sensors for each direction. Both sensors should report positive values.

![Split grid and battery entities with custom colors](docs/images/example-split-entities.png)

| Name            | Grid                      | Battery                                |
| :-------------- | :------------------------ | :------------------------------------- |
| **consumption** | Power imported from grid. | Power **discharged** from the battery. |
| **production**  | Power exported to grid.   | Power **charging** the battery.        |

If you only have an import sensor, configure only `consumption`; the export line and value are then hidden.

**Split Entities Example** (the configuration used for the screenshot above):

```yaml
type: custom:power-flow-card-extended
entities:
  grid:
    name: Utility
    entity:
      consumption: sensor.grid_import_power
      production: sensor.grid_export_power
    color:
      consumption: "#ff7675"
      production: "#74b9ff"
    color_icon: color_dynamically
    color_circle: color_dynamically
  battery:
    name: Powerwall
    entity:
      consumption: sensor.battery_discharge_power
      production: sensor.battery_charge_power
    state_of_charge: sensor.battery_soc
    color:
      consumption: "#0984e3"
      production: "#00b894"
    color_icon: color_dynamically
    color_circle: color_dynamically
    color_state_of_charge_value: color_dynamically
  home:
    entity: sensor.home_power
    name: House
```

[⬆ Back to the reference](#-configuration-reference)

---

### 12. Color Object Table

Sets separate colors for the two directions of the grid or battery. Values can be a HEX string or an RGB list such as `[255, 118, 117]`.

| Name            | Grid          | Battery            |
| :-------------- | :------------ | :----------------- |
| **consumption** | Import color. | Discharging color. |
| **production**  | Export color. | Charging color.    |

> [!NOTE]
> For the battery, the `production`/`consumption` options of `color_icon`, `color_circle` and `color_state_of_charge_value` follow the direction of the flow: `production` uses the discharging color and `consumption` uses the charging color.

**Color Object Example:**

```yaml
color:
  # Grid: import color / Battery: discharging color
  consumption: "#ff7675"
  # Grid: export color / Battery: charging color
  production: "#74b9ff"
```

[⬆ Back to the reference](#-configuration-reference)

---

### 13. Display Zero Lines Configuration

Controls how lines with no power flowing are drawn.

![Inactive lines hidden](docs/images/example-zero-lines.png)

| Name             | Type               |      Default      | Description                                                                                      |
| :--------------- | :----------------- | :---------------: | :----------------------------------------------------------------------------------------------- |
| **mode**         | `string`           |      `show`       | `show`, `hide`, `transparency`, `grey_out` or `custom` (combines `grey_color` + `transparency`). |
| **transparency** | `number`           |       `50`        | Used by `transparency` and `custom`. 0 is fully visible, 100 is invisible.                       |
| **grey_color**   | `string` \| `list` | `[189, 189, 189]` | Used by `grey_out` and `custom`. HEX value or RGB list.                                          |

**Zero Lines Example** (the configuration used for the screenshot above, at night with an idle battery):

```yaml
type: custom:power-flow-card-extended
display_zero_lines:
  mode: hide
entities:
  grid:
    entity: sensor.grid_power
  solar:
    entity: sensor.solar_power
    display_zero: true
  battery:
    entity: sensor.battery_power
    state_of_charge: sensor.battery_soc
  home:
    entity: sensor.home_power
```

[⬆ Back to the reference](#-configuration-reference)

---

### 14. Power Outage Configuration

Shows an outage icon and label in the Grid circle while a sensor reports a power outage.

![Grid power outage](docs/images/example-power-outage.png)

| Name                 | Type     | Description                                                                                         |
| :------------------- | :------- | :-------------------------------------------------------------------------------------------------- |
| **entity**           | `string` | Entity that reports the grid status (e.g. `binary_sensor.grid_connected`).                          |
| **state_alert**      | `string` | State that means an outage. Default `on`.                                                           |
| **icon_alert**       | `string` | Grid icon during an outage. Default `mdi:transmission-tower-off`.                                   |
| **label_alert**      | `string` | Text shown inside the Grid circle during an outage, in place of the values. Default `Power Outage`. |
| **entity_generator** | `string` | Optional generator entity. During an outage, tapping the Grid circle opens this entity.             |

**Power Outage Example** (the configuration used for the screenshot above):

```yaml
grid:
  entity: sensor.grid_power
  power_outage:
    # Entity tracking the grid connection
    entity: binary_sensor.grid_connected
    # The grid is down when this entity is "off"
    state_alert: "off"
    # Text shown in the grid circle during the outage
    label_alert: Grid offline
```

[⬆ Back to the reference](#-configuration-reference)

---

### 15. Action Configuration Table

Every circle (and every secondary value) accepts the standard Home Assistant `tap_action`, `hold_action` and `double_tap_action`. Without any action, a tap opens the more-info dialog.

| Property            | Type     | Required | Description                                                                                                                 |
| :------------------ | :------- | :------: | :-------------------------------------------------------------------------------------------------------------------------- |
| **action**          | `string` | **Yes**  | `more-info`, `toggle`, `navigate`, `url`, `perform-action` (formerly `call-service`), `assist`, `fire-dom-event` or `none`. |
| **entity**          | `string` |    No    | Entity to use for `more-info` or `toggle` instead of the circle's own entity.                                               |
| **navigation_path** | `string` |    No    | Target path when `action` is `navigate`.                                                                                    |
| **url_path**        | `string` |    No    | Target URL when `action` is `url`.                                                                                          |
| **perform_action**  | `string` |    No    | Action to run when `action` is `perform-action` (e.g. `light.toggle`). `service` is accepted for `call-service`.            |
| **data**            | `object` |    No    | Action data (`service_data` for `call-service`).                                                                            |
| **target**          | `object` |    No    | Target area, device, or entity.                                                                                             |

**Actions Example:**

```yaml
# Triggered when single-tapping the circle
tap_action:
  action: navigate
  navigation_path: /lovelace/kitchen
# Triggered when double-tapping the circle
double_tap_action:
  action: perform-action
  perform_action: light.toggle
  target:
    entity_id: light.kitchen_lights
```

[⬆ Back to the reference](#-configuration-reference)

---

### 16. Multiple Grid Meters

Use a list under `entities.grid` (see the [overview](#-multiple-grid-meters)) when your home has more than one utility connection (for example two service panels or an upstairs and a downstairs meter). Each meter gets its own circle and its own line into Home, and Home shows the combined power.

Each item accepts the same options as the [Grid Configuration](#3-grid-configuration-table), including split `consumption` / `production` entities, colors, secondary info and outage detection. Give each meter a `name` so the circles are easy to tell apart. The card editor has a dedicated **Grid meters** list where you can add, remove and reorder meters.

```yaml
type: custom:power-flow-card-extended
entities:
  grid:
    - entity: sensor.upstairs_total_power
      name: Upstairs
    - entity: sensor.downstairs_total_power
      name: Downstairs
  home:
    entity: sensor.total_house_power
    name: Home
```

A single `grid` object keeps working exactly as before.

[⬆ Back to the reference](#-configuration-reference)

---

### 17. Floors

Group your devices by Home Assistant floor (see the [Floors](#floors) overview). Each selected floor gets one circle, which shows the combined power of its devices and feeds Home, and the devices connect to their floor instead of directly to Home. A device belongs to a floor through its area (or its device's area) in Home Assistant, so assign areas to floors in **Settings → Areas, labels & zones** first.

In the visual editor, the **Floors** section lists every floor from your Home Assistant instance. Tick the floors you want to display. Devices that are not on a selected floor are collected in an **Other** circle (switch it off with `show_other: false`). Floors are ordered by their Home Assistant level, highest first. Floor circles get a level-based icon and a color from a built-in palette unless overridden. With auto-discovery, `max_devices` defaults to `20`; with `show_other: false`, discovery only looks at devices on the selected floors.

| Name                | Type      |     Default     | Description                                                                                                                               |
| :------------------ | :-------- | :-------------: | :---------------------------------------------------------------------------------------------------------------------------------------- |
| **enable**          | `boolean` |     `false`     | Turn floor grouping on.                                                                                                                   |
| **selected_floors** | `list`    |      `[]`       | Floor IDs to display (for example `first_floor`). Empty shows every floor.                                                                |
| **show_other**      | `boolean` |     `true`      | Show an extra circle for devices that are not on a selected floor.                                                                        |
| **other_name**      | `string`  |     `Other`     | Name of the extra circle.                                                                                                                 |
| **other_icon**      | `string`  | `mdi:dots-grid` | Icon of the extra circle.                                                                                                                 |
| **other_color**     | `string`  |    `#78909c`    | Color of the extra circle.                                                                                                                |
| **other_entity**    | `string`  |                 | Power entity to show on the extra circle instead of the sum of its devices.                                                               |
| **overrides**       | `map`     |      `{}`       | Per-floor overrides keyed by floor ID. Each accepts `name`, `icon`, `color` and `entity` (a real power sensor to use instead of the sum). |

```yaml
type: custom:power-flow-card-extended
entities:
  grid:
    entity: sensor.grid_power
  home:
    entity: sensor.home_power
  individual_auto_discovery:
    enable: true
    max_devices: 20
  floors:
    enable: true
    selected_floors:
      - first_floor
      - basement_floor
    show_other: true
    overrides:
      first_floor:
        name: Ground floor
        entity: sensor.first_floor_power # real meter instead of the sum
```

[⬆ Back to the reference](#-configuration-reference)

---

### 18. Rooms

Group your devices by Home Assistant room (area); see the [Rooms](#rooms) overview. When `floors` is enabled, each room connects to its parent Floor (`Home → Floor → Room → Devices`); when `floors` is off, rooms connect directly to **Home** (`Home → Room → Devices`).

In the visual editor, the **Rooms** section fetches and lists every Home Assistant Area (grouped by floor), lets you toggle rooms on/off or add room IDs directly, and defaults `hide_empty: true` so rooms with no active devices stay hidden unless overridden with an `entity`.

| Name               | Type      |     Default     | Description                                                                                                                             |
| :----------------- | :-------- | :-------------: | :-------------------------------------------------------------------------------------------------------------------------------------- |
| **enable**         | `boolean` |     `false`     | Turn room grouping on.                                                                                                                  |
| **selected_rooms** | `list`    |      `[]`       | Area IDs to display (for example `kitchen`, `living_room`). Empty shows every area.                                                     |
| **hide_empty**     | `boolean` |     `true`      | Automatically hide checked rooms that have 0 visible devices (unless an `entity` override sensor is set).                               |
| **show_other**     | `boolean` |     `true`      | Group devices with no room or unchecked rooms into an **Other** circle (under their Floor when Floors is active, or under Home).        |
| **other_name**     | `string`  |     `Other`     | Name of the extra circle.                                                                                                               |
| **other_icon**     | `string`  | `mdi:dots-grid` | Icon of the extra circle.                                                                                                               |
| **other_color**    | `string`  |    `#78909c`    | Color of the extra circle.                                                                                                              |
| **other_entity**   | `string`  |                 | Power entity to show on the extra circle instead of the sum of its devices.                                                             |
| **overrides**      | `map`     |      `{}`       | Per-room overrides keyed by area ID. Each accepts `name`, `icon`, `color` and `entity` (a real power sensor to use instead of the sum). |

```yaml
type: custom:power-flow-card-extended
entities:
  grid:
    entity: sensor.grid_power
  home:
    entity: sensor.home_power
  individual_auto_discovery:
    enable: true
    max_devices: 20
  floors:
    enable: true
    selected_floors:
      - first_floor
      - basement_floor
  rooms:
    enable: true
    hide_empty: true
    selected_rooms:
      - kitchen
      - living_room
      - basement
```

[⬆ Back to the reference](#-configuration-reference)

---

## 🧩 Full example

<details>
<summary>A configuration that uses most of the options (click to expand)</summary>

Custom colors, split grid and battery entities, glows, secondary info, outage detection, tap actions and individual devices. Entity IDs are examples; replace them with your own.

```yaml
type: custom:power-flow-card-extended
title: Home Energy Map
layout: left-to-right
clickable_entities: true
min_flow_rate: 0.75
max_flow_rate: 6
sort_individual_devices: true
disable_dots: false
no_labels: false
enable_glow_master: true
enable_state_animations_master: true
enable_liquid_splines_master: true
glow_low_threshold: 150
glow_high_threshold: 2000
glow_low_color: "var(--primary-color)"
glow_high_color: "#ef5350"
dashboard_link: /energy
dashboard_link_label: Go To Energy Dashboard
second_dashboard_link: /lovelace/power
second_dashboard_link_label: Power Monitor
base_decimals: 0
kilo_decimals: 1
mega_decimals: 2
kilo_threshold: 1000
mega_threshold: 1000000
style_ha_card: |
  border-radius: 12px;
style_card_content: |
  padding: 16px;
display_zero_lines:
  mode: transparency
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
    color_value: true
    display_zero: true
    display_zero_tolerance: 5
    display_state: two_way
    enable_glow: true
    enable_animations: true
    glow_high_threshold: 4000
    secondary_info:
      entity: sensor.grid_voltage
      unit_of_measurement: V
      decimals: 0
      icon: mdi:sine-wave
      tap_action:
        action: navigate
        navigation_path: /lovelace/grid
    power_outage:
      entity: binary_sensor.grid_connected
      state_alert: "off"
      label_alert: Grid offline
      icon_alert: mdi:transmission-tower-off
      entity_generator: sensor.backup_generator_power
  solar:
    entity: sensor.solar_power
    name: Photovoltaics
    icon: mdi:solar-power-variant
    color: "#fdcb6e"
    color_icon: true
    color_value: true
    display_zero: true
    display_zero_state: true
    display_zero_tolerance: 5
    secondary_info:
      entity: sensor.solar_energy_today
      unit_of_measurement: kWh
      decimals: 1
      icon: mdi:weather-sunny
  battery:
    entity:
      consumption: sensor.battery_discharge_power
      production: sensor.battery_charge_power
    state_of_charge: sensor.battery_soc
    state_of_charge_unit: "%"
    state_of_charge_decimals: 0
    show_state_of_charge: true
    name: Storage Bank
    color:
      consumption: "#0984e3" # discharging
      production: "#00b894" # charging
    color_circle: color_dynamically
    color_icon: color_dynamically
    color_state_of_charge_value: color_dynamically
    color_value: true
    display_zero: true
    display_zero_tolerance: 5
  home:
    entity: sensor.home_power
    name: Household Load
    icon: mdi:home-lightning-bolt
    color_icon: solar
    color_value: true
    subtract_individual: false
    circle_animation: true
    secondary_info:
      entity: sensor.active_appliances_count
      unit_of_measurement: " active"
      decimals: 0
  fossil_fuel_percentage:
    entity: sensor.grid_fossil_fuel_percentage
    name: Low-carbon
    icon: mdi:leaf
    color: "#0f9d58"
    color_icon: true
    color_value: true
    display_zero: true
    state_type: percentage
  individual:
    - entity: sensor.ev_charger_power
      name: EV Charger
      icon: mdi:car-electric
      color: "#0984e3"
      display_zero: false
      display_zero_tolerance: 10
      unit_of_measurement: kW
      decimals: 2
      show_direction: true
      glow_high_threshold: 4000
      secondary_info:
        entity: sensor.ev_battery_level
        unit_of_measurement: "%"
        icon: mdi:battery-charging
      tap_action:
        action: navigate
        navigation_path: /lovelace/car
      hold_action:
        action: perform-action
        perform_action: switch.toggle
        target:
          entity_id: switch.ev_charger
      double_tap_action:
        action: more-info
    - entity: sensor.heat_pump_power
      name: Heat Pump
      icon: mdi:heat-pump
      color: "#e17055"
      display_zero: true
```

</details>

---

## 🙏 Credits & license

- Built on Power Flow Card Plus by [flixlix](https://github.com/flixlix). Thank you for the foundation this card stands on.
- More examples and explanations are in the guides in [`docs/`](docs/).
- Released under the [MIT License](https://github.com/acenuke/power-flow-card-extended/blob/main/LICENSE).

<div align="center">

If this card helps you understand your energy use, a ⭐ on GitHub is always appreciated.

</div>
