import {
  type PowerFlowCardPlusConfig,
  type RoomOverrideConfig,
  type RoomsConfig,
} from "@acenuke-cards/shared/types";
import { fireEvent, type HomeAssistant } from "custom-card-helpers";
import { LitElement, css, html, nothing, type PropertyValues } from "lit";
import { property, state } from "lit/decorators.js";
import { getDefaultFloorIcon } from "../../layout/compact-layout";

interface HaFloorEntry {
  floor_id: string;
  name?: string;
  icon?: string | null;
  level?: number | null;
}

interface HaAreaEntry {
  area_id: string;
  name?: string;
  icon?: string | null;
  floor_id?: string | null;
}

const roomOverrideSchema = [
  {
    type: "grid",
    column_min_width: "200px",
    schema: [
      {
        name: "entity",
        label: "Optional Total Power Sensor Override",
        selector: { entity: { domain: "sensor" } },
      },
      { name: "name", label: "Custom Label", selector: { text: {} } },
      { name: "icon", label: "Custom Icon", selector: { icon: {} } },
      { name: "color", label: "Custom Color (hex or CSS)", selector: { text: {} } },
    ],
  },
] as const;

const otherOverrideSchema = [
  {
    type: "grid",
    column_min_width: "200px",
    schema: [
      { name: "other_name", label: "Label (Default: Other)", selector: { text: {} } },
      {
        name: "other_entity",
        label: "Optional Total Power Sensor Override",
        selector: { entity: { domain: "sensor" } },
      },
      {
        name: "other_icon",
        label: "Icon (Default: mdi:dots-grid)",
        selector: { icon: {} },
      },
      { name: "other_color", label: "Color (hex or CSS)", selector: { text: {} } },
    ],
  },
] as const;

export class RoomsEditor extends LitElement {
  @property({ attribute: false }) public hass!: HomeAssistant;
  @property({ attribute: false }) public config!: PowerFlowCardPlusConfig;
  @state() private _expandedOverrides: Record<string, boolean> = {};
  @state() private _otherExpanded = false;
  @state() private _wsFloors: Record<string, HaFloorEntry> = {};
  @state() private _wsAreas: Record<string, HaAreaEntry> = {};
  @state() private _newRoomInput = "";
  private _registryLoaded = false;

  connectedCallback(): void {
    super.connectedCallback();
    void this._loadRegistries();
  }

  protected updated(changedProps: PropertyValues): void {
    super.updated(changedProps);
    if (changedProps.has("hass") && !this._registryLoaded) {
      void this._loadRegistries();
    }
  }

  private async _loadRegistries(): Promise<void> {
    if (this._registryLoaded || !this.hass || typeof (this.hass as any).callWS !== "function") {
      return;
    }
    this._registryLoaded = true;
    try {
      const [floorsList, areasList] = await Promise.all([
        (this.hass as any).callWS({ type: "config/floor_registry/list" }).catch(() => null),
        (this.hass as any).callWS({ type: "config/area_registry/list" }).catch(() => null),
      ]);
      if (Array.isArray(floorsList)) {
        const map: Record<string, HaFloorEntry> = {};
        for (const f of floorsList) {
          if (f?.floor_id) map[f.floor_id] = f;
        }
        this._wsFloors = map;
      }
      if (Array.isArray(areasList)) {
        const map: Record<string, HaAreaEntry> = {};
        for (const a of areasList) {
          if (a?.area_id) map[a.area_id] = a;
        }
        this._wsAreas = map;
      }
    } catch {
      // Ignore WS errors in unit tests or restricted sessions
    }
  }

  private _getMergedFloors(): Record<string, HaFloorEntry> {
    return {
      ...this._wsFloors,
      ...(((this.hass as any)?.floors ?? {}) as Record<string, HaFloorEntry>),
    };
  }

  private _getMergedAreas(): Record<string, HaAreaEntry> {
    return {
      ...this._wsAreas,
      ...(((this.hass as any)?.areas ?? {}) as Record<string, HaAreaEntry>),
    };
  }

  private _getRoomsConfig(): RoomsConfig {
    return this.config?.entities?.rooms ?? {};
  }

  private _emitRooms(nextRooms: RoomsConfig): void {
    const config: PowerFlowCardPlusConfig = {
      ...this.config,
      entities: {
        ...this.config.entities,
        rooms: nextRooms,
      },
    };
    fireEvent(this, "config-changed", { config });
  }

  private _getGroupedAreas(): Array<{
    floorId: string | null;
    floorName: string;
    floorIcon: string;
    areas: Array<HaAreaEntry & { missing?: boolean }>;
  }> {
    const hassFloors = this._getMergedFloors();
    const hassAreas = this._getMergedAreas();
    const list: Array<HaAreaEntry & { missing?: boolean }> = Object.values(hassAreas).map((a) => ({
      ...a,
    }));

    const selected = this._getRoomsConfig().selected_rooms ?? [];
    for (const rid of selected) {
      if (!hassAreas[rid]) {
        list.push({ area_id: rid, name: rid, missing: true });
      }
    }

    const buckets = new Map<string, Array<HaAreaEntry & { missing?: boolean }>>();
    for (const area of list) {
      const key = area.floor_id && hassFloors[area.floor_id] ? area.floor_id : "__unassigned__";
      if (!buckets.has(key)) buckets.set(key, []);
      buckets.get(key)!.push(area);
    }

    const sortedKeys = Array.from(buckets.keys()).sort((a, b) => {
      if (a === "__unassigned__") return 1;
      if (b === "__unassigned__") return -1;
      const fa = hassFloors[a];
      const fb = hassFloors[b];
      const la = typeof fa?.level === "number" ? fa.level : -999;
      const lb = typeof fb?.level === "number" ? fb.level : -999;
      if (la !== lb) return lb - la;
      return (fa?.name || a).localeCompare(fb?.name || b);
    });

    return sortedKeys.map((key) => {
      const areas = buckets.get(key)!;
      areas.sort((a, b) => (a.name || a.area_id).localeCompare(b.name || b.area_id));
      if (key === "__unassigned__") {
        return {
          floorId: null,
          floorName: "Other / Unassigned Floor",
          floorIcon: "mdi:home-outline",
          areas,
        };
      }
      const floor = hassFloors[key];
      return {
        floorId: key,
        floorName: floor?.name || key,
        floorIcon: floor?.icon || getDefaultFloorIcon(floor?.level),
        areas,
      };
    });
  }

  private _toggleEnable(checked: boolean): void {
    const current = this._getRoomsConfig();
    this._emitRooms({
      ...current,
      enable: checked,
    });
  }

  private _toggleHideEmpty(checked: boolean): void {
    const current = this._getRoomsConfig();
    this._emitRooms({
      ...current,
      hide_empty: checked,
    });
  }

  private _toggleRoom(areaId: string, checked: boolean): void {
    const current = this._getRoomsConfig();
    const prev = Array.isArray(current.selected_rooms) ? [...current.selected_rooms] : [];
    const nextSelected = checked
      ? prev.includes(areaId)
        ? prev
        : [...prev, areaId]
      : prev.filter((id) => id !== areaId);

    this._emitRooms({
      ...current,
      enable: current.enable !== undefined ? current.enable : checked ? true : current.enable,
      selected_rooms: nextSelected,
    });
  }

  private _selectAllRooms(selectAll: boolean): void {
    const current = this._getRoomsConfig();
    const allIds = selectAll
      ? this._getGroupedAreas().flatMap((g) => g.areas.map((a) => a.area_id))
      : [];
    this._emitRooms({
      ...current,
      enable: current.enable !== undefined ? current.enable : selectAll ? true : current.enable,
      selected_rooms: allIds,
    });
  }

  private _addCustomRoom(): void {
    const raw = this._newRoomInput.trim();
    if (!raw) return;
    const hassAreas = this._getMergedAreas();
    const lower = raw.toLowerCase();
    const matched = Object.values(hassAreas).find(
      (a) => a.area_id.toLowerCase() === lower || (a.name && a.name.toLowerCase() === lower)
    );
    const areaId = matched ? matched.area_id : lower.replace(/\s+/g, "_");
    this._newRoomInput = "";
    this._toggleRoom(areaId, true);
  }

  private _toggleShowOther(checked: boolean): void {
    const current = this._getRoomsConfig();
    this._emitRooms({
      ...current,
      show_other: checked,
    });
  }

  private _updateRoomOverride(areaId: string, val: RoomOverrideConfig): void {
    const current = this._getRoomsConfig();
    const nextOverrides: Record<string, RoomOverrideConfig> = {
      ...(current.overrides ?? {}),
      [areaId]: val,
    };
    this._emitRooms({
      ...current,
      overrides: nextOverrides,
    });
  }

  private _updateOtherOverrides(val: Partial<RoomsConfig>): void {
    const current = this._getRoomsConfig();
    this._emitRooms({
      ...current,
      ...val,
    });
  }

  private _computeLabelCallback = (schema: any) => schema?.label || schema?.name || "";

  protected render() {
    if (!this.hass || !this.config) return nothing;
    const roomsCfg = this._getRoomsConfig();
    const floorsCfg = this.config.entities?.floors;
    const floorsActive = floorsCfg?.enable === true && (floorsCfg.selected_floors?.length ?? 0) > 0;
    const isEnabled = roomsCfg.enable === true;
    const hideEmpty = roomsCfg.hide_empty !== false;
    const selectedSet = new Set(roomsCfg.selected_rooms ?? []);
    const showOther = roomsCfg.show_other !== false;
    const grouped = this._getGroupedAreas();
    const totalAreas = grouped.reduce((s, g) => s + g.areas.length, 0);

    return html`
      <div class="rooms-editor">
        <label class="toggle-row master-row">
          <input
            type="checkbox"
            class="enable-checkbox"
            .checked=${isEnabled}
            @change=${(e: Event) => this._toggleEnable((e.target as HTMLInputElement).checked)}
          />
          <div class="row-text">
            <span class="row-title">Separate into Rooms</span>
            <span class="row-subtitle">
              ${floorsActive
                ? "Floors is active: checked Rooms connect to their Floor, then to each room's devices."
                : "Floors is off: checked Rooms connect directly to Home, then to each room's devices."}
            </span>
          </div>
        </label>

        <label class="toggle-row master-row">
          <input
            type="checkbox"
            class="hide-empty-checkbox"
            .checked=${hideEmpty}
            @change=${(e: Event) => this._toggleHideEmpty((e.target as HTMLInputElement).checked)}
          />
          <div class="row-text">
            <span class="row-title">Hide Empty Rooms</span>
            <span class="row-subtitle">
              Automatically hide checked rooms with 0 visible devices (unless a custom power sensor
              is set).
            </span>
          </div>
        </label>

        <div class="section-header">
          <div class="section-title">
            <ha-icon icon="mdi:door-open"></ha-icon>
            <span>Rooms (HA Areas) to Display</span>
          </div>
          ${totalAreas > 0
            ? html`
                <div class="bulk-actions">
                  <button
                    type="button"
                    class="override-toggle"
                    @click=${() => this._selectAllRooms(true)}
                  >
                    Select all
                  </button>
                  <button
                    type="button"
                    class="override-toggle"
                    @click=${() => this._selectAllRooms(false)}
                  >
                    Clear
                  </button>
                </div>
              `
            : nothing}
        </div>

        ${totalAreas === 0
          ? html`
              <ha-alert alert-type="info">
                No Home Assistant areas found in your registry yet. Add areas under Settings →
                Areas, labels &amp; zones, or enter an area ID below.
              </ha-alert>
            `
          : html`
              <div class="room-groups">
                ${grouped.map(
                  (grp) => html`
                    <div class="floor-group-header">
                      <ha-icon .icon=${grp.floorIcon}></ha-icon>
                      <span>${grp.floorName}</span>
                    </div>
                    <div class="room-list">
                      ${grp.areas.map((area) => {
                        const checked = selectedSet.has(area.area_id);
                        const overrideData = roomsCfg.overrides?.[area.area_id] ?? {};
                        const isExpanded = !!this._expandedOverrides[area.area_id];
                        const icon = area.icon || "mdi:door-open";
                        const displayName = area.name || area.area_id;

                        return html`
                          <div class="room-card ${checked ? "checked" : ""}">
                            <div class="room-row">
                              <label class="room-check-label">
                                <input
                                  type="checkbox"
                                  class="room-checkbox"
                                  data-area-id=${area.area_id}
                                  .checked=${checked}
                                  @change=${(e: Event) =>
                                    this._toggleRoom(
                                      area.area_id,
                                      (e.target as HTMLInputElement).checked
                                    )}
                                />
                                <ha-icon class="room-icon" .icon=${icon}></ha-icon>
                                <div class="row-text">
                                  <span class="row-title">${displayName}</span>
                                  <span class="row-subtitle">
                                    ${area.missing
                                      ? `${area.area_id} (custom ID / not in HA registry)`
                                      : area.area_id}
                                    ${overrideData.entity ? ` · ${overrideData.entity}` : ""}
                                  </span>
                                </div>
                              </label>
                              <div class="row-actions">
                                ${checked
                                  ? html`
                                      <button
                                        type="button"
                                        class="override-toggle"
                                        @click=${() => {
                                          this._expandedOverrides = {
                                            ...this._expandedOverrides,
                                            [area.area_id]: !isExpanded,
                                          };
                                        }}
                                      >
                                        ${isExpanded ? "Hide options" : "Options"}
                                      </button>
                                    `
                                  : nothing}
                                ${area.missing
                                  ? html`
                                      <button
                                        type="button"
                                        class="override-toggle remove-btn"
                                        title="Remove room ID"
                                        @click=${() => this._toggleRoom(area.area_id, false)}
                                      >
                                        ✕
                                      </button>
                                    `
                                  : nothing}
                              </div>
                            </div>
                            ${checked && isExpanded
                              ? html`
                                  <div class="override-panel">
                                    <ha-form
                                      .hass=${this.hass}
                                      .data=${overrideData}
                                      .schema=${roomOverrideSchema}
                                      .computeLabel=${this._computeLabelCallback}
                                      @value-changed=${(ev: CustomEvent) => {
                                        ev.stopPropagation();
                                        if (ev.detail?.value) {
                                          this._updateRoomOverride(area.area_id, ev.detail.value);
                                        }
                                      }}
                                    ></ha-form>
                                  </div>
                                `
                              : nothing}
                          </div>
                        `;
                      })}
                    </div>
                  `
                )}
              </div>
            `}

        <div class="add-row">
          <input
            type="text"
            class="add-input"
            placeholder="Add room / area ID (e.g. kitchen)"
            .value=${this._newRoomInput}
            @input=${(e: Event) => {
              this._newRoomInput = (e.target as HTMLInputElement).value;
            }}
            @keydown=${(e: KeyboardEvent) => {
              if (e.key === "Enter") {
                e.preventDefault();
                this._addCustomRoom();
              }
            }}
          />
          <button
            type="button"
            class="override-toggle add-btn"
            @click=${() => this._addCustomRoom()}
          >
            + Add Room
          </button>
        </div>

        <div class="section-title">
          <ha-icon icon="mdi:dots-grid"></ha-icon>
          <span>Unassigned &amp; Unchecked Rooms</span>
        </div>
        <div class="room-card ${showOther ? "checked" : ""}">
          <div class="room-row">
            <label class="room-check-label">
              <input
                type="checkbox"
                class="other-checkbox"
                .checked=${showOther}
                @change=${(e: Event) =>
                  this._toggleShowOther((e.target as HTMLInputElement).checked)}
              />
              <ha-icon class="room-icon" .icon=${roomsCfg.other_icon || "mdi:dots-grid"}></ha-icon>
              <div class="row-text">
                <span class="row-title">Show "${roomsCfg.other_name || "Other"}" group</span>
                <span class="row-subtitle">
                  Group devices with no room or in unchecked rooms under an Other circle. Uncheck to
                  hide them.
                </span>
              </div>
            </label>
            ${showOther
              ? html`
                  <button
                    type="button"
                    class="override-toggle"
                    @click=${() => {
                      this._otherExpanded = !this._otherExpanded;
                    }}
                  >
                    ${this._otherExpanded ? "Hide options" : "Options"}
                  </button>
                `
              : nothing}
          </div>
          ${showOther && this._otherExpanded
            ? html`
                <div class="override-panel">
                  <ha-form
                    .hass=${this.hass}
                    .data=${{
                      other_name: roomsCfg.other_name ?? "",
                      other_entity: roomsCfg.other_entity ?? "",
                      other_icon: roomsCfg.other_icon ?? "",
                      other_color: roomsCfg.other_color ?? "",
                    }}
                    .schema=${otherOverrideSchema}
                    .computeLabel=${this._computeLabelCallback}
                    @value-changed=${(ev: CustomEvent) => {
                      ev.stopPropagation();
                      if (ev.detail?.value) {
                        this._updateOtherOverrides(ev.detail.value);
                      }
                    }}
                  ></ha-form>
                </div>
              `
            : nothing}
        </div>
      </div>
    `;
  }

  static styles = css`
    .rooms-editor {
      display: flex;
      flex-direction: column;
      gap: 12px;
    }
    .section-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      margin-top: 4px;
    }
    .section-title {
      display: flex;
      align-items: center;
      gap: 6px;
      font-size: 13px;
      font-weight: 600;
      color: var(--secondary-text-color);
      text-transform: uppercase;
      letter-spacing: 0.04em;
    }
    .section-title ha-icon {
      --mdc-icon-size: 16px;
    }
    .bulk-actions,
    .row-actions {
      display: flex;
      align-items: center;
      gap: 6px;
      flex-shrink: 0;
    }
    .floor-group-header {
      display: flex;
      align-items: center;
      gap: 6px;
      font-size: 12px;
      font-weight: 600;
      color: var(--primary-color);
      margin-top: 6px;
      margin-bottom: 4px;
    }
    .floor-group-header ha-icon {
      --mdc-icon-size: 15px;
    }
    .room-groups,
    .room-list {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .toggle-row,
    .room-card {
      border: 1px solid var(--divider-color, rgba(255, 255, 255, 0.14));
      border-radius: 12px;
      background: var(--secondary-background-color, rgba(255, 255, 255, 0.04));
      padding: 10px 12px;
    }
    .room-card.checked {
      border-color: var(--primary-color, #41bdf5);
    }
    .master-row,
    .room-check-label {
      display: flex;
      align-items: center;
      gap: 12px;
      cursor: pointer;
      flex: 1;
      min-width: 0;
    }
    .room-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
    }
    input[type="checkbox"] {
      width: 18px;
      height: 18px;
      accent-color: var(--primary-color);
      flex-shrink: 0;
      cursor: pointer;
    }
    .room-icon {
      color: var(--primary-color);
      flex-shrink: 0;
    }
    .row-text {
      display: flex;
      flex-direction: column;
      gap: 2px;
      min-width: 0;
    }
    .row-title {
      font-size: 14px;
      font-weight: 500;
      color: var(--primary-text-color);
    }
    .row-subtitle {
      font-size: 12px;
      color: var(--secondary-text-color);
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .override-toggle {
      border: 1px solid var(--divider-color, rgba(255, 255, 255, 0.2));
      background: transparent;
      color: var(--primary-text-color);
      border-radius: 8px;
      padding: 4px 10px;
      font: inherit;
      font-size: 12px;
      cursor: pointer;
      flex-shrink: 0;
    }
    .add-row {
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .add-input {
      flex: 1;
      min-width: 0;
      padding: 8px 10px;
      border-radius: 8px;
      border: 1px solid var(--divider-color, rgba(255, 255, 255, 0.2));
      background: var(--card-background-color, rgba(0, 0, 0, 0.2));
      color: var(--primary-text-color);
      font: inherit;
      font-size: 13px;
    }
    .add-btn {
      padding: 7px 12px;
      border-color: var(--primary-color, #41bdf5);
    }
    .override-panel {
      margin-top: 10px;
      padding-top: 10px;
      border-top: 1px solid var(--divider-color, rgba(255, 255, 255, 0.12));
    }
  `;
}

if (!customElements.get("rooms-editor")) {
  customElements.define("rooms-editor", RoomsEditor);
}

declare global {
  interface HTMLElementTagNameMap {
    "rooms-editor": RoomsEditor;
  }
}
