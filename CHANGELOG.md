# power-flow-card-extended

## 1.0.0

### Initial Public Release

- Compact responsive layout (`left-to-right`), vertical layout (`top-to-bottom`), and `tree` layout (sources top-to-bottom, floors and rooms spread horizontally, devices stacked vertically along a tree spine).
- Multiple grid meters (`entities.grid` list) feeding Home in dedicated non-overlapping lanes.
- Home Assistant **Floors** (`entities.floors`) and **Rooms** (`entities.rooms`) grouping with registry hydration, inline add/remove in the visual editor, and optional `Other` buckets.
- On-card **Quick Controls Bar** (`show_controls`, enabled by default) for switching Orientation, Floors, Rooms, and Zoom (`Auto` or manual slider `50%`–`200%`).
- Auto-fit scaling (`scale_to_fit`), manual `card_scale` (`50%`–`200%`), and `max_devices_per_row` controls.
- Smart auto-discovery (`entities.individual_auto_discovery`) with `min_power` threshold, rename/strip rules, and custom icons/colors.
- Dynamic load glows, threshold pulsing, velocity-normalized flow dots (`min_flow_rate` / `max_flow_rate`), `show_non_fossil_color` Home ring toggle, and power outage alerts.
- Full visual editor support and updated documentation for Home Assistant Marketplace.
