import {
  type FloorOverrideConfig,
  type FloorsConfig,
  type PowerFlowCardPlusConfig,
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
  floor_id?: string | null;
}

const floorOverrideSchema = [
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

export class FloorsEditor extends LitElement {
  @property({ attribute: false }) public hass!: HomeAssistant;
  @property({ attribute: false }) public config!: PowerFlowCardPlusConfig;
  @state() private _expandedOverrides: Record<string, boolean> = {};
  @state() private _otherExpanded = false;
  @state() private _wsFloors: Record<string, HaFloorEntry> = {};
  @state() private _wsAreas: Record<string, HaAreaEntry> = {};
  @state() private _newFloorInput = "";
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

  private _getFloorsConfig(): FloorsConfig {
    return this.config?.entities?.floors ?? {};
  }

  private _emitFloors(nextFloors: FloorsConfig): void {
    const config: PowerFlowCardPlusConfig = {
      ...this.config,
      entities: {
        ...this.config.entities,
        floors: nextFloors,
      },
    };
    fireEvent(this, "config-changed", { config });
  }

  private _getSortedFloors(): Array<HaFloorEntry & { areaCount: number; missing?: boolean }> {
    const hassFloors = this._getMergedFloors();
    const hassAreas = this._getMergedAreas();

    const areaCounts: Record<string, number> = {};
    for (const area of Object.values(hassAreas)) {
      if (area?.floor_id) {
        areaCounts[area.floor_id] = (areaCounts[area.floor_id] ?? 0) + 1;
      }
    }

    const list: Array<HaFloorEntry & { areaCount: number; missing?: boolean }> = Object.values(
      hassFloors
    ).map((f) => ({
      ...f,
      areaCount: areaCounts[f.floor_id] ?? 0,
    }));

    const selected = this._getFloorsConfig().selected_floors ?? [];
    for (const fid of selected) {
      if (!hassFloors[fid]) {
        list.push({ floor_id: fid, name: fid, areaCount: 0, missing: true });
      }
    }

    list.sort((a, b) => {
      const aHas = typeof a.level === "number";
      const bHas = typeof b.level === "number";
      if (aHas && bHas && a.level !== b.level) return b.level! - a.level!;
      if (aHas !== bHas) return aHas ? -1 : 1;
      return (a.name || a.floor_id).localeCompare(b.name || b.floor_id);
    });

    return list;
  }

  private _toggleEnable(checked: boolean): void {
    const current = this._getFloorsConfig();
    this._emitFloors({
      ...current,
      enable: checked,
    });
  }

  private _toggleFloor(floorId: string, checked: boolean): void {
    const current = this._getFloorsConfig();
    const prev = Array.isArray(current.selected_floors) ? [...current.selected_floors] : [];
    const nextSelected = checked
      ? prev.includes(floorId)
        ? prev
        : [...prev, floorId]
      : prev.filter((id) => id !== floorId);

    this._emitFloors({
      ...current,
      enable: current.enable !== undefined ? current.enable : checked ? true : current.enable,
      selected_floors: nextSelected,
    });
  }

  private _selectAllFloors(selectAll: boolean): void {
    const current = this._getFloorsConfig();
    const allIds = selectAll ? this._getSortedFloors().map((f) => f.floor_id) : [];
    this._emitFloors({
      ...current,
      enable: current.enable !== undefined ? current.enable : selectAll ? true : current.enable,
      selected_floors: allIds,
    });
  }

  private _addCustomFloor(): void {
    const raw = this._newFloorInput.trim();
    if (!raw) return;
    const hassFloors = this._getMergedFloors();
    const lower = raw.toLowerCase();
    const matched = Object.values(hassFloors).find(
      (f) => f.floor_id.toLowerCase() === lower || (f.name && f.name.toLowerCase() === lower)
    );
    const floorId = matched ? matched.floor_id : lower.replace(/\s+/g, "_");
    this._newFloorInput = "";
    this._toggleFloor(floorId, true);
  }

  private _toggleShowOther(checked: boolean): void {
    const current = this._getFloorsConfig();
    this._emitFloors({
      ...current,
      show_other: checked,
    });
  }

  private _updateFloorOverride(floorId: string, val: FloorOverrideConfig): void {
    const current = this._getFloorsConfig();
    const nextOverrides: Record<string, FloorOverrideConfig> = {
      ...(current.overrides ?? {}),
      [floorId]: val,
    };
    this._emitFloors({
      ...current,
      overrides: nextOverrides,
    });
  }

  private _updateOtherOverrides(val: Partial<FloorsConfig>): void {
    const current = this._getFloorsConfig();
    this._emitFloors({
      ...current,
      ...val,
    });
  }

  private _computeLabelCallback = (schema: any) => schema?.label || schema?.name || "";

  protected render() {
    if (!this.hass || !this.config) return nothing;
    const floorsCfg = this._getFloorsConfig();
    const isEnabled = floorsCfg.enable === true;
    const selectedSet = new Set(floorsCfg.selected_floors ?? []);
    const showOther = floorsCfg.show_other !== false;
    const haFloors = this._getSortedFloors();

    return html`
      <div class="floors-editor">
        <label class="toggle-row master-row">
          <input
            type="checkbox"
            class="enable-checkbox"
            .checked=${isEnabled}
            @change=${(e: Event) => this._toggleEnable((e.target as HTMLInputElement).checked)}
          />
          <div class="row-text">
            <span class="row-title">Separate Home into Floors</span>
            <span class="row-subtitle">
              Route power from Home into checked Floor circles, then to each floor's devices.
            </span>
          </div>
        </label>

        <div class="section-header">
          <div class="section-title">
            <ha-icon icon="mdi:layers-triple-outline"></ha-icon>
            <span>Floors to Display</span>
          </div>
          ${haFloors.length > 0
            ? html`
                <div class="bulk-actions">
                  <button
                    type="button"
                    class="override-toggle"
                    @click=${() => this._selectAllFloors(true)}
                  >
                    Select all
                  </button>
                  <button
                    type="button"
                    class="override-toggle"
                    @click=${() => this._selectAllFloors(false)}
                  >
                    Clear
                  </button>
                </div>
              `
            : nothing}
        </div>
        ${haFloors.length === 0
          ? html`
              <ha-alert alert-type="info">
                No Home Assistant floors found in your registry yet. Add floors under Settings →
                Areas, labels &amp; zones → Floors, or enter a floor ID below.
              </ha-alert>
            `
          : html`
              <div class="floor-list">
                ${haFloors.map((floor) => {
                  const checked = selectedSet.has(floor.floor_id);
                  const overrideData = floorsCfg.overrides?.[floor.floor_id] ?? {};
                  const isExpanded = !!this._expandedOverrides[floor.floor_id];
                  const icon = floor.icon || getDefaultFloorIcon(floor.level);
                  const displayName = floor.name || floor.floor_id;

                  return html`
                    <div class="floor-card ${checked ? "checked" : ""}">
                      <div class="floor-row">
                        <label class="floor-check-label">
                          <input
                            type="checkbox"
                            class="floor-checkbox"
                            data-floor-id=${floor.floor_id}
                            .checked=${checked}
                            @change=${(e: Event) =>
                              this._toggleFloor(
                                floor.floor_id,
                                (e.target as HTMLInputElement).checked
                              )}
                          />
                          <ha-icon class="floor-icon" .icon=${icon}></ha-icon>
                          <div class="row-text">
                            <span class="row-title">${displayName}</span>
                            <span class="row-subtitle">
                              ${floor.missing
                                ? `${floor.floor_id} (custom ID / not in HA registry)`
                                : `${floor.areaCount} ${floor.areaCount === 1 ? "area" : "areas"}`}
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
                                      [floor.floor_id]: !isExpanded,
                                    };
                                  }}
                                >
                                  ${isExpanded ? "Hide options" : "Options"}
                                </button>
                              `
                            : nothing}
                          ${floor.missing
                            ? html`
                                <button
                                  type="button"
                                  class="override-toggle remove-btn"
                                  title="Remove floor ID"
                                  @click=${() => this._toggleFloor(floor.floor_id, false)}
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
                                .schema=${floorOverrideSchema}
                                .computeLabel=${this._computeLabelCallback}
                                @value-changed=${(ev: CustomEvent) => {
                                  ev.stopPropagation();
                                  if (ev.detail?.value) {
                                    this._updateFloorOverride(floor.floor_id, ev.detail.value);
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
            `}

        <div class="add-row">
          <input
            type="text"
            class="add-input"
            placeholder="Add floor ID (e.g. second_floor)"
            .value=${this._newFloorInput}
            @input=${(e: Event) => {
              this._newFloorInput = (e.target as HTMLInputElement).value;
            }}
            @keydown=${(e: KeyboardEvent) => {
              if (e.key === "Enter") {
                e.preventDefault();
                this._addCustomFloor();
              }
            }}
          />
          <button
            type="button"
            class="override-toggle add-btn"
            @click=${() => this._addCustomFloor()}
          >
            + Add Floor
          </button>
        </div>

        <div class="section-title">
          <ha-icon icon="mdi:dots-grid"></ha-icon>
          <span>Unassigned &amp; Unchecked Devices</span>
        </div>
        <div class="floor-card ${showOther ? "checked" : ""}">
          <div class="floor-row">
            <label class="floor-check-label">
              <input
                type="checkbox"
                class="other-checkbox"
                .checked=${showOther}
                @change=${(e: Event) =>
                  this._toggleShowOther((e.target as HTMLInputElement).checked)}
              />
              <ha-icon
                class="floor-icon"
                .icon=${floorsCfg.other_icon || "mdi:dots-grid"}
              ></ha-icon>
              <div class="row-text">
                <span class="row-title">Show "${floorsCfg.other_name || "Other"}" group</span>
                <span class="row-subtitle">
                  Group devices with no floor or on unchecked floors under an Other circle. Uncheck
                  to hide them.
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
                      other_name: floorsCfg.other_name ?? "",
                      other_entity: floorsCfg.other_entity ?? "",
                      other_icon: floorsCfg.other_icon ?? "",
                      other_color: floorsCfg.other_color ?? "",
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
    .floors-editor {
      display: flex;
      flex-direction: column;
      gap: 12px;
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
      margin-top: 4px;
    }
    .section-title ha-icon {
      --mdc-icon-size: 16px;
    }
    .floor-list {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .toggle-row,
    .floor-card {
      border: 1px solid var(--divider-color, rgba(255, 255, 255, 0.14));
      border-radius: 12px;
      background: var(--secondary-background-color, rgba(255, 255, 255, 0.04));
      padding: 10px 12px;
    }
    .floor-card.checked {
      border-color: var(--primary-color, #41bdf5);
    }
    .master-row,
    .floor-check-label {
      display: flex;
      align-items: center;
      gap: 12px;
      cursor: pointer;
      flex: 1;
      min-width: 0;
    }
    .floor-row {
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
    .floor-icon {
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
    .section-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      margin-top: 4px;
    }
    .bulk-actions,
    .row-actions {
      display: flex;
      align-items: center;
      gap: 6px;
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

if (!customElements.get("floors-editor")) {
  customElements.define("floors-editor", FloorsEditor);
}

declare global {
  interface HTMLElementTagNameMap {
    "floors-editor": FloorsEditor;
  }
}
