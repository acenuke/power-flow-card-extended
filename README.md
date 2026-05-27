# ⚡ Power Flow Card Extended

An enhanced, high-performance custom Lovelace card for Home Assistant power flow dashboards. 

[![hacs_badge](https://img.shields.io/badge/HACS-Default-41BDF5.svg?style=flat-square)](https://github.com/hacs/integration)

> [!NOTE]
> **Acknowledgement & Thanks:** This card is a fork of and heavily based on the excellent [**Power Flow Card Plus**](https://github.com/flixlix/power-flow-card-plus) created by [**flixlix**](https://github.com/flixlix). We express our deepest gratitude to flixlix for building the incredible foundation of this integration.

---

## ✨ Extended Layout & Enhancements

Building on top of the original power-flow-card-plus, the **Extended** version introduces:

* **↔️ Extended Horizontal Layout (`layout: left-to-right`):** Places auto-discovered and custom individual entities side-by-side in structured, beautifully aligned columns on the right.
* **🌈 Fully Synchronized Colors:** Circle borders, icons, and values of individual devices automatically inherit and render in their configured or dynamically assigned colors instead of falling back to default white/primary text.
* **🏃 Dynamic Overlay Spline Animations:** Spline paths and motion bubbles are rendered in independent SVG layers. This isolates their document fragments, ensuring the browser's SVG SMIL engine renders bubble speeds dynamically and smoothly as your power telemetry changes without freezing.
* **📦 Smart Individual Auto-Discovery:** Automatically scans active sensors starting with `sensor.` and ending with `_power` (or matching power classes/units) to display up to 10 devices, complete with customizable refresh intervals and glob exclusions.

---

## 📦 HACS Installation

To install **Power Flow Card Extended** using the Home Assistant Community Store (HACS):

1. Open **HACS** in your Home Assistant panel.
2. Click on **Frontend**.
3. In the top-right corner, click on the **three dots** and select **Custom repositories**.
4. Add the following repository URL:
   * **URL:** `https://github.com/acenuke/power-flow-card-extended`
   * **Category:** `Lovelace`
5. Click **Add**.
6. Find and click on **Power Flow Card Extended** in the list, then click **Download** in the bottom-right corner.
7. Reload your dashboard to register the new Lovelace custom card resource!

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
    max_devices: 10
    refresh_interval: 30
    display_zero: false
    exclude:
      - "*total*"
      - sensor.bedroom_power
```

---

## 🎛️ Detailed Configuration Options

For advanced configuration options including relative/absolute flow speed math models, action events, and secondary info templates, please review the complete options documentation.
