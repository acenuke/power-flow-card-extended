# power-flow-card-extended

## 4.4.1

### Patch Changes

- Updated card registration documentation URL and console banner link to point to `acenuke/power-flow-card-extended`.
- Added HACS / Home Assistant Marketplace validation metadata and workflow for catalog readiness.

## 4.4.0

### Minor Changes

- Added **multiple grid meters** (`entities.grids`) feeding Home cleanly without overlapping lines.
- Added **Floors** (`entities.floors`) and **Rooms** (`entities.rooms`) grouping with Home Assistant registry hydration, inline add/remove in the visual editor, and optional `Other` buckets.
- Added **`layout: tree`** orientation (power inputs stacked top-to-bottom, floors and rooms spread horizontally, devices stacked vertically along a tree spine) alongside `left-to-right` and `top-to-bottom`.
- Added an **on-card Quick Controls Bar** (`show_controls`, enabled by default) for switching Orientation, Floors, Rooms, and Zoom (`Auto` / manual slider `50%`–`200%`) live without editing YAML.
- Added **`card_scale`** (`50`–`200%`) manual scaling override alongside auto-fit (`scale_to_fit`) and `max_devices_per_row`.
- Added **`min_power`** threshold for auto-discovered devices and **`show_non_fossil_color`** toggle for the Home circle ring.
- Improved power-flow routing, glow visibility, flow dot speed controls (`min_flow_rate` / `max_flow_rate`), and visual editor icons and options.
- Removed deprecated/unused `use_metadata` references across the card, editor, translations, and documentation.
- Updated documentation and screenshots for all new features and Home Assistant Marketplace installation.

## 4.3.0

### Minor Changes

- Compact responsive layout, velocity-normalized flow dots, and improved Home/Grid power display.
