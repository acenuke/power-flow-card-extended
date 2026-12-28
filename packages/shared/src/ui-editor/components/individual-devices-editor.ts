import {
  type IndividualDeviceType,
  type LovelaceRowConfig,
  type PowerFlowCardPlusConfig,
} from "@acenuke-cards/shared/types";
import { fireEvent, type HomeAssistant } from "custom-card-helpers";
import { css, type CSSResultGroup, html, LitElement, type TemplateResult } from "lit";
import { property, state } from "lit-element";
import "./individual-row-editor";

export function processEditorEntities(
  entities: Array<string | IndividualDeviceType>
): IndividualDeviceType[] {
  return entities.map((entityConf) => {
    if (typeof entityConf === "string") {
      return { entity: entityConf };
    }
    return entityConf;
  });
}

export class IndividualDevicesEditor extends LitElement {
  public hass!: HomeAssistant;
  @property({ attribute: false }) public config!: PowerFlowCardPlusConfig;

  @state() private _configEntities?: LovelaceRowConfig[];

  protected render(): TemplateResult {
    if (!this.config || !this.hass) {
      return html`<div>no config</div>`;
    }

    this._configEntities = this.config.entities.individual;

    return html`
      <ha-alert alert-type="info" style="margin-bottom: 16px; display: block;">
        Note: When Auto-Discovery is enabled and finds devices, auto-discovered devices replace the
        manual list below.
      </ha-alert>
      <individual-row-editor
        .hass=${this.hass}
        .config=${this.config}
        .entities=${this._configEntities || []}
        @entities-changed=${this._entitiesChanged}
        style="width: 100%;"
      ></individual-row-editor>
    `;
  }

  private _entitiesChanged(ev: CustomEvent): void {
    let config = this.config!;

    config = {
      ...config,
      entities: {
        ...config.entities,
        individual: ev.detail.entities,
      },
    };
    this._configEntities = processEditorEntities(config.entities.individual ?? []);

    fireEvent(this, "config-changed", { config });
  }

  static get styles(): CSSResultGroup {
    return css``;
  }
}

if (!customElements.get("individual-devices-editor")) {
  customElements.define("individual-devices-editor", IndividualDevicesEditor);
}

declare global {
  interface HTMLElementTagNameMap {
    "individual-devices-editor": IndividualDevicesEditor;
  }
}
