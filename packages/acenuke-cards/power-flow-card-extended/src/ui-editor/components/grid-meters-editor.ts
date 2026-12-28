import localize from "@acenuke-cards/shared/i18n";
import { normalizeGridConfigs } from "@acenuke-cards/shared/states/raw/grid";
import { type Grid, type PowerFlowCardPlusConfig } from "@acenuke-cards/shared/types";
import { gridSchema } from "@acenuke-cards/shared/ui-editor/schema/grid";
import { flattenLegacyEditorGroups } from "@acenuke-cards/shared/utils/flatten-legacy-groups";
import { fireEvent, type HomeAssistant } from "custom-card-helpers";
import { LitElement, css, html, nothing } from "lit";
import { property, state } from "lit/decorators.js";

export class GridMetersEditor extends LitElement {
  @property({ attribute: false }) public hass!: HomeAssistant;
  @property({ attribute: false }) public config!: PowerFlowCardPlusConfig;
  @state() private _selectedIndex = 0;

  private _getMeters(): Grid[] {
    const meters = normalizeGridConfigs(this.config?.entities?.grid).map(
      (m) => flattenLegacyEditorGroups(m) ?? m
    );
    return meters.length > 0 ? meters : ([{ entity: "" }] as Grid[]);
  }

  private _emitMeters(meters: Grid[]): void {
    const nextGrid: Grid | Grid[] =
      meters.length <= 1 ? (meters[0] ?? ({ entity: "" } as Grid)) : meters;
    const config: PowerFlowCardPlusConfig = {
      ...this.config,
      entities: {
        ...this.config.entities,
        grid: nextGrid,
      },
    };
    fireEvent(this, "config-changed", { config });
  }

  private _addMeter(): void {
    const meters = [...this._getMeters(), { entity: "" } as Grid];
    this._selectedIndex = meters.length - 1;
    this._emitMeters(meters);
  }

  private _removeMeter(index: number): void {
    const meters = [...this._getMeters()];
    if (meters.length <= 1) return;
    meters.splice(index, 1);
    this._selectedIndex = Math.max(0, Math.min(this._selectedIndex, meters.length - 1));
    this._emitMeters(meters);
  }

  private _onFormChanged(ev: CustomEvent): void {
    ev.stopPropagation();
    const updated = ev.detail?.value as Grid | undefined;
    if (!updated) return;
    const meters = [...this._getMeters()];
    const idx = Math.max(0, Math.min(this._selectedIndex, meters.length - 1));
    meters[idx] = flattenLegacyEditorGroups(updated) ?? updated;
    this._emitMeters(meters);
  }

  private _computeLabelCallback = (schema: any) => {
    const customVal = localize(`editor.${schema?.name}`);
    if (customVal && customVal !== `editor.${schema?.name}`) {
      return customVal;
    }
    return (
      this.hass?.localize(`ui.panel.lovelace.editor.card.generic.${schema?.name}`) ||
      schema?.label ||
      schema?.name
    );
  };

  protected render() {
    if (!this.hass || !this.config) return nothing;
    const meters = this._getMeters();
    const activeIndex = Math.max(0, Math.min(this._selectedIndex, meters.length - 1));
    const activeMeter = meters[activeIndex];

    return html`
      <div class="grid-meters-editor">
        ${meters.length > 1
          ? html`
              <div class="meter-tabs">
                ${meters.map(
                  (m, idx) => html`
                    <button
                      type="button"
                      class="meter-tab ${idx === activeIndex ? "active" : ""}"
                      @click=${() => {
                        this._selectedIndex = idx;
                      }}
                    >
                      ${m.name || `Grid ${idx + 1}`}
                    </button>
                  `
                )}
                <button type="button" class="meter-tab add" @click=${this._addMeter}>
                  + Add Grid Meter
                </button>
              </div>
            `
          : html`
              <div class="single-meter-bar">
                <button type="button" class="meter-tab add" @click=${this._addMeter}>
                  + Add Another Grid Meter
                </button>
              </div>
            `}
        <ha-form
          .hass=${this.hass}
          .data=${activeMeter}
          .schema=${gridSchema}
          .computeLabel=${this._computeLabelCallback}
          @value-changed=${this._onFormChanged}
        ></ha-form>
        ${meters.length > 1
          ? html`
              <div class="meter-footer">
                <button
                  type="button"
                  class="remove-btn"
                  @click=${() => this._removeMeter(activeIndex)}
                >
                  Remove ${activeMeter?.name || `Grid ${activeIndex + 1}`}
                </button>
              </div>
            `
          : nothing}
      </div>
    `;
  }

  static styles = css`
    .grid-meters-editor {
      display: flex;
      flex-direction: column;
      gap: 12px;
    }
    .meter-tabs,
    .single-meter-bar {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      align-items: center;
    }
    .meter-tab {
      border: 1px solid var(--divider-color, rgba(255, 255, 255, 0.2));
      background: var(--secondary-background-color, rgba(255, 255, 255, 0.05));
      color: var(--primary-text-color);
      border-radius: 999px;
      padding: 6px 14px;
      cursor: pointer;
      font: inherit;
      font-size: 13px;
    }
    .meter-tab.active {
      background: var(--primary-color);
      color: var(--text-primary-color, #fff);
      border-color: var(--primary-color);
    }
    .meter-tab.add {
      border-style: dashed;
    }
    .meter-footer {
      display: flex;
      justify-content: flex-end;
    }
    .remove-btn {
      border: 1px solid var(--error-color, #ef5350);
      background: transparent;
      color: var(--error-color, #ef5350);
      border-radius: 8px;
      padding: 6px 12px;
      cursor: pointer;
      font: inherit;
      font-size: 13px;
    }
  `;
}

if (!customElements.get("grid-meters-editor")) {
  customElements.define("grid-meters-editor", GridMetersEditor);
}

declare global {
  interface HTMLElementTagNameMap {
    "grid-meters-editor": GridMetersEditor;
  }
}
