// @vitest-environment happy-dom
import { gridElement } from "@acenuke-cards/shared/components/grid";
import { nonFossilElement } from "@acenuke-cards/shared/components/non-fossil";
import { CIRCLE_CIRCUMFERENCE } from "@acenuke-cards/shared/const/circle";
import { computeColor } from "@acenuke-cards/shared/style";
import { batterySchema } from "@acenuke-cards/shared/ui-editor/schema/battery";
import { displayZeroLinesSchema } from "@acenuke-cards/shared/ui-editor/schema/display-zero-lines";
import { nonFossilSchema } from "@acenuke-cards/shared/ui-editor/schema/fossil-fuel-percentage";
import { gridSchema } from "@acenuke-cards/shared/ui-editor/schema/grid";
import { homeSchema } from "@acenuke-cards/shared/ui-editor/schema/home";
import { individualSchema } from "@acenuke-cards/shared/ui-editor/schema/individual";
import { autoDiscoverySchema } from "@acenuke-cards/shared/ui-editor/schema/individual-auto-discovery";
import { solarSchema } from "@acenuke-cards/shared/ui-editor/schema/solar";
import { checkShouldShowDots } from "@acenuke-cards/shared/utils/check-should-show-dots";
import { flattenLegacyEditorGroups } from "@acenuke-cards/shared/utils/flatten-legacy-groups";
import { styleLine } from "@acenuke-cards/shared/utils/style-line";
import { render } from "lit";
import { beforeEach, describe, expect, test, vi } from "vitest";

import {
  buildCoreFlowPaths,
  buildIndividualSplinePath,
  CIRCLE_RADIUS,
  computeAutoFitDeviceCount,
  computeCompactLayout,
  computeVelocityDuration,
  type CompactLayoutResult,
  type NodePlacement,
} from "../src/layout/compact-layout";
import { PowerFlowCardPlus, resolveEntityAreaId } from "../src/power-flow-card-extended";
import { FloorsEditor } from "../src/ui-editor/components/floors-editor";
import { RoomsEditor } from "../src/ui-editor/components/rooms-editor";
import { advancedOptionsSchema } from "../src/ui-editor/schema/_schema-all";
import { PowerFlowCardPlusEditor } from "../src/ui-editor/ui-editor";

const { loadHaFormMock } = vi.hoisted(() => ({
  loadHaFormMock: vi.fn(),
}));

vi.mock("@acenuke-cards/shared/ui-editor/utils/load-ha-form", () => ({
  loadHaForm: loadHaFormMock,
}));

describe("power flow ui editor", () => {
  beforeEach(() => {
    loadHaFormMock.mockReset();
  });

  test("connectedCallback triggers ha-form loader", () => {
    const editor = new PowerFlowCardPlusEditor();

    editor.connectedCallback();

    expect(loadHaFormMock).toHaveBeenCalledTimes(1);
  });

  test("migrateLegacyFields maps legacy power decimal and threshold fields", () => {
    const editor = new PowerFlowCardPlusEditor();
    const configChanged = vi.fn();
    editor.addEventListener("config-changed", configChanged);
    (editor as any)._config = {
      type: "custom:power-flow-card-plus",
      entities: {},
      watt_threshold: 900,
      w_decimals: 1,
      kw_decimals: 2,
    };

    (editor as any)._migrateLegacyFields();

    const config = configChanged.mock.calls[0]?.[0]?.detail?.config;
    expect(config.kilo_threshold).toBe(900);
    expect(config.base_decimals).toBe(1);
    expect(config.kilo_decimals).toBe(2);
    expect(config.watt_threshold).toBeUndefined();
    expect(config.w_decimals).toBeUndefined();
    expect(config.kw_decimals).toBeUndefined();
  });

  test("migrateLegacyIndividualFields moves legacy slots into entities.individual", () => {
    const editor = new PowerFlowCardPlusEditor();
    const configChanged = vi.fn();
    editor.addEventListener("config-changed", configChanged);
    (editor as any)._config = {
      type: "custom:power-flow-card-plus",
      entities: {
        individual: [{ entity: "sensor.existing" }],
        individual1: { entity: "sensor.legacy_1" },
        individual2: [{ entity: "sensor.legacy_2" }, { entity: "sensor.legacy_3" }],
      },
    };

    (editor as any)._migrateLegacyIndividualFields();

    const config = configChanged.mock.calls[0]?.[0]?.detail?.config;
    expect(config.entities.individual).toEqual([
      { entity: "sensor.existing" },
      { entity: "sensor.legacy_1" },
      { entity: "sensor.legacy_2" },
      { entity: "sensor.legacy_3" },
    ]);
    expect(config.entities.individual1).toBeUndefined();
    expect(config.entities.individual2).toBeUndefined();
  });

  test("valueChanged nests updates into current entity page", () => {
    const editor = new PowerFlowCardPlusEditor();
    const configChanged = vi.fn();
    editor.addEventListener("config-changed", configChanged);
    (editor as any).hass = { localize: vi.fn() };
    (editor as any)._config = {
      type: "custom:power-flow-card-plus",
      entities: {
        grid: { entity: "sensor.old_grid" },
      },
    };
    (editor as any)._currentConfigPage = "grid";

    (editor as any)._valueChanged({
      detail: {
        value: { entity: "sensor.new_grid" },
      },
    });

    const config = configChanged.mock.calls[0]?.[0]?.detail?.config;
    expect(config.entities.grid).toEqual({ entity: "sensor.new_grid" });
  });
});

describe("power flow auto discovery room-level filters", () => {
  let card: any;

  beforeEach(() => {
    card = new PowerFlowCardPlus();
    card.hass = {
      states: {
        "sensor.kitchen_fridge_power": {
          state: "150",
          attributes: {
            device_class: "power",
            friendly_name: "Kitchen Fridge Power",
          },
        },
        "sensor.living_room_tv_power": {
          state: "100",
          attributes: {
            device_class: "power",
            friendly_name: "Living Room TV Power",
          },
        },
        "sensor.bedroom_ac_power": {
          state: "800",
          attributes: {
            device_class: "power",
            friendly_name: "Bedroom AC Power",
          },
        },
      },
      entities: {
        "sensor.kitchen_fridge_power": { area_id: "kitchen" },
        "sensor.living_room_tv_power": { area_id: "living_room" },
        "sensor.bedroom_ac_power": { area_id: "bedroom" },
      },
      areas: {
        kitchen: { name: "Kitchen" },
        living_room: { name: "Living Room" },
        bedroom: { name: "Bedroom" },
      },
    } as any;
  });

  test("exclude_rooms filters out entities in matched areas", () => {
    card.setConfig({
      entities: {
        grid: { entity: "sensor.grid_power" },
        individual_auto_discovery: {
          enable: true,
          exclude_rooms: ["living_room"],
        },
      },
    } as any);

    card._runAutoDiscovery();

    expect(card._autoDiscoveredEntityIds).toContain("sensor.bedroom_ac_power");
    expect(card._autoDiscoveredEntityIds).toContain("sensor.kitchen_fridge_power");
    expect(card._autoDiscoveredEntityIds).not.toContain("sensor.living_room_tv_power");
  });

  test("include_rooms matches only entities in included areas", () => {
    card.setConfig({
      entities: {
        grid: { entity: "sensor.grid_power" },
        individual_auto_discovery: {
          enable: true,
          include_rooms: ["Bedroom"],
        },
      },
    } as any);

    card._runAutoDiscovery();

    expect(card._autoDiscoveredEntityIds).toEqual(["sensor.bedroom_ac_power"]);
  });

  test("explicit entity include overrides room exclusions", () => {
    card.setConfig({
      entities: {
        grid: { entity: "sensor.grid_power" },
        individual_auto_discovery: {
          enable: true,
          exclude_rooms: ["living_room"],
          include: ["sensor.living_room_tv_power"],
        },
      },
    } as any);

    card._runAutoDiscovery();

    expect(card._autoDiscoveredEntityIds).toContain("sensor.living_room_tv_power");
  });

  test("explicit entity exclude overrides room inclusions", () => {
    card.setConfig({
      entities: {
        grid: { entity: "sensor.grid_power" },
        individual_auto_discovery: {
          enable: true,
          include_rooms: ["Bedroom", "Kitchen"],
          exclude: ["sensor.kitchen_fridge_power"],
        },
      },
    } as any);

    card._runAutoDiscovery();

    expect(card._autoDiscoveredEntityIds).toContain("sensor.bedroom_ac_power");
    expect(card._autoDiscoveredEntityIds).not.toContain("sensor.kitchen_fridge_power");
  });

  test("supports more than 12 auto-discovered sensors and auto_fit_devices", () => {
    const manyStates: Record<string, any> = {
      "sensor.grid_power": { state: "1500", attributes: { device_class: "power" } },
    };
    for (let i = 1; i <= 18; i++) {
      manyStates[`sensor.device_${i}_power`] = {
        state: String(100 + i * 10),
        attributes: { device_class: "power", friendly_name: `Device ${i} power` },
      };
    }
    card.hass = {
      states: manyStates,
      localize: (key: string) => key,
      locale: { language: "en" },
    } as any;
    (card as any)._width = 680;

    card.setConfig({
      type: "custom:power-flow-card-extended",
      entities: {
        grid: { entity: "sensor.grid_power" },
        fossil_fuel_percentage: { entity: "sensor.fossil" },
        individual_auto_discovery: {
          enable: true,
          max_devices: 16,
        },
      },
    } as any);
    card._runAutoDiscovery();
    expect(card._autoDiscoveredEntityIds).toHaveLength(16);
    expect((card as any)._computeRenderData().individualObjs).toHaveLength(16);

    // With auto_fit_devices=true and configuredMax=12 at width=680, it rounds up to 14 (8 right + 6 bottom)
    card.setConfig({
      type: "custom:power-flow-card-extended",
      entities: {
        grid: { entity: "sensor.grid_power" },
        fossil_fuel_percentage: { entity: "sensor.fossil" },
        individual_auto_discovery: {
          enable: true,
          max_devices: 12,
          auto_fit_devices: true,
        },
      },
    } as any);
    card._runAutoDiscovery();
    expect(card._autoDiscoveredEntityIds).toHaveLength(14);
  });
});

function assertNoOverlapsAndInBounds(layout: CompactLayoutResult) {
  const nodes: NodePlacement[] = [];
  if (layout.core.nonFossil) nodes.push(layout.core.nonFossil);
  if (layout.core.grid) nodes.push(layout.core.grid);
  if (layout.core.home) nodes.push(layout.core.home);
  if (layout.core.battery) nodes.push(layout.core.battery);
  if (layout.core.solar) nodes.push(layout.core.solar);
  nodes.push(...layout.individuals);

  for (const node of nodes) {
    expect(node.cx - CIRCLE_RADIUS).toBeGreaterThanOrEqual(0);
    expect(node.cx + CIRCLE_RADIUS).toBeLessThanOrEqual(layout.width);
    expect(node.cy - CIRCLE_RADIUS).toBeGreaterThanOrEqual(0);
    expect(node.cy + CIRCLE_RADIUS).toBeLessThanOrEqual(layout.height);
  }

  for (let i = 0; i < nodes.length; i++) {
    for (let j = i + 1; j < nodes.length; j++) {
      const a = nodes[i]!;
      const b = nodes[j]!;
      const dist = Math.hypot(a.cx - b.cx, a.cy - b.cy);
      expect(dist).toBeGreaterThanOrEqual(CIRCLE_RADIUS * 2 - 0.5);
    }
  }
}

describe("compact responsive layout engine", () => {
  test("desktop 680px (rtl-check/home config) compacts 12, 14, and 20 devices without overlaps", () => {
    const base = {
      width: 680,
      hasNonFossil: true,
      hasGrid: true,
      hasHome: true,
      hasBattery: false,
      hasSolar: false,
      noLabels: false,
    };

    const l12 = computeCompactLayout({ ...base, individualCount: 12 });
    expect(l12.mode).toBe("side-and-bottom");
    expect(l12.rightCols).toBe(4);
    expect(l12.bottomCols).toBe(6);
    expect(l12.height).toBeLessThanOrEqual(390);
    assertNoOverlapsAndInBounds(l12);

    const l14 = computeCompactLayout({ ...base, individualCount: 14 });
    expect(l14.height).toBe(l12.height);
    assertNoOverlapsAndInBounds(l14);

    const l20 = computeCompactLayout({ ...base, individualCount: 20 });
    expect(l20.height).toBeLessThanOrEqual(520);
    assertNoOverlapsAndInBounds(l20);
    expect(l20.bottomDropX).toBeDefined();
    for (const ind of l20.individuals) {
      expect(buildIndividualSplinePath(ind, l20, false)).toMatch(/^M /);
    }
  });

  test("mobile 326px (rtl-check/home config) uses 1-row core and 3-col bottom grid with zero clipping", () => {
    const mobile = computeCompactLayout({
      width: 326,
      hasNonFossil: true,
      hasGrid: true,
      hasHome: true,
      hasBattery: false,
      hasSolar: false,
      individualCount: 12,
      noLabels: false,
    });

    expect(mobile.mode).toBe("stacked-compact");
    expect(mobile.coreRowSingleLine).toBe(true);
    expect(mobile.core.nonFossil!.cy).toBe(mobile.core.grid!.cy);
    expect(mobile.core.grid!.cy).toBe(mobile.core.home!.cy);
    expect(mobile.core.grid!.cx - mobile.core.nonFossil!.cx).toBeGreaterThanOrEqual(100);
    expect(mobile.core.home!.cx - mobile.core.grid!.cx).toBeGreaterThanOrEqual(100);
    expect(mobile.bottomCols).toBe(3);
    assertNoOverlapsAndInBounds(mobile);

    const corePaths = buildCoreFlowPaths(mobile);
    expect(corePaths.nonFossilToGrid).toMatch(/^M /);
    expect(corePaths.gridToHome).toMatch(/^M /);
  });

  test("full solar + battery + non-fossil + grid + home layouts stay collision-free on desktop and mobile", () => {
    const fullDesktop = computeCompactLayout({
      width: 680,
      hasNonFossil: true,
      hasGrid: true,
      hasHome: true,
      hasBattery: true,
      hasSolar: true,
      individualCount: 16,
      noLabels: false,
    });
    expect(fullDesktop.mode).toBe("side-and-bottom");
    expect(fullDesktop.upperRows).toBe(3);
    assertNoOverlapsAndInBounds(fullDesktop);
    const paths = buildCoreFlowPaths(fullDesktop);
    expect(paths.solarToHome).toMatch(/^M /);
    expect(paths.batteryToHome).toMatch(/^M /);
    expect(paths.solarToGrid).toMatch(/^M /);
    for (const ind of fullDesktop.individuals) {
      expect(buildIndividualSplinePath(ind, fullDesktop, true)).toMatch(/^M /);
    }

    const fullMobile = computeCompactLayout({
      width: 326,
      hasNonFossil: true,
      hasGrid: true,
      hasHome: true,
      hasBattery: true,
      hasSolar: true,
      individualCount: 9,
      noLabels: false,
    });
    expect(fullMobile.mode).toBe("stacked-compact");
    expect(fullMobile.coreRowSingleLine).toBe(false);
    assertNoOverlapsAndInBounds(fullMobile);
  });

  test("computeAutoFitDeviceCount fills available grid rows cleanly", () => {
    expect(
      computeAutoFitDeviceCount({
        width: 680,
        hasNonFossil: true,
        hasGrid: true,
        hasHome: true,
        hasBattery: false,
        hasSolar: false,
        noLabels: false,
        configuredMax: 12,
        autoFit: true,
      })
    ).toBe(14);

    expect(
      computeAutoFitDeviceCount({
        width: 326,
        hasNonFossil: true,
        hasGrid: true,
        hasHome: true,
        hasBattery: false,
        hasSolar: false,
        noLabels: false,
        autoFit: true,
      })
    ).toBe(9);
  });

  test("computeVelocityDuration keeps visual dot speed proportional to watts regardless of path distance", () => {
    const durShort6W = computeVelocityDuration({
      pathLength: 80,
      watts: 6,
      referenceTotalWatts: 550,
    });
    const durLong6W = computeVelocityDuration({
      pathLength: 560,
      watts: 6,
      referenceTotalWatts: 550,
    });
    expect(durLong6W / durShort6W).toBeCloseTo(560 / 80, 1);

    const speedShort6W = 80 / durShort6W;
    const speedLong6W = 560 / durLong6W;
    expect(speedLong6W).toBeCloseTo(speedShort6W, 0);

    const durHigh224W = computeVelocityDuration({
      pathLength: 300,
      watts: 224,
      referenceTotalWatts: 550,
    });
    const speedHigh224W = 300 / durHigh224W;
    expect(speedHigh224W).toBeGreaterThan(speedLong6W * 1.5);

    // Explicit numeric calculate_flow_rate override is honored
    expect(
      computeVelocityDuration({
        pathLength: 400,
        watts: 100,
        referenceTotalWatts: 550,
        fixedDuration: 2.5,
      })
    ).toBe(2.5);
  });
});

describe("grid return-to-grid display suppression", () => {
  test("hides <- 0 W when only consumption entity is configured and main_params.display_state is one_way_no_zero", () => {
    const card = new PowerFlowCardPlus() as any;
    card.hass = {
      states: {
        "sensor.total_house_power": {
          state: "552",
          attributes: { unit_of_measurement: "W", device_class: "power" },
        },
      },
      localize: (k: string) => k,
      locale: { language: "en" },
    };
    card.setConfig({
      type: "custom:power-flow-card-extended",
      entities: {
        grid: {
          entity: { consumption: "sensor.total_house_power" },
          main_params: { display_state: "one_way_no_zero" },
        },
      },
    });

    const data = card._computeRenderData();
    expect(data.grid.hasReturnToGrid).toBe(false);
    expect(data.grid.state.toGrid).toBeNull();

    const container = document.createElement("div");
    render(
      gridElement(card, card._config, {
        entities: data.entities,
        grid: data.grid,
        templatesObj: data.templatesObj,
      }),
      container
    );
    expect(container.innerHTML).not.toContain('class="return"');
    expect(container.innerHTML).not.toContain("mdi:arrow-left");
    expect(container.innerHTML).toContain('class="consumption"');
  });

  test("hides <- 0 W for single string entity when main_params.display_state is one_way_no_zero and consumption > 0", () => {
    const card = new PowerFlowCardPlus() as any;
    card.hass = {
      states: {
        "sensor.total_house_power": {
          state: "552",
          attributes: { unit_of_measurement: "W", device_class: "power" },
        },
      },
      localize: (k: string) => k,
      locale: { language: "en" },
    };
    card.setConfig({
      type: "custom:power-flow-card-extended",
      entities: {
        grid: {
          entity: "sensor.total_house_power",
          main_params: { display_state: "one_way_no_zero" },
        },
      },
    });

    const data = card._computeRenderData();
    const container = document.createElement("div");
    render(
      gridElement(card, card._config, {
        entities: data.entities,
        grid: data.grid,
        templatesObj: data.templatesObj,
      }),
      container
    );
    expect(container.innerHTML).not.toContain('class="return"');
    expect(container.innerHTML).toContain('class="consumption"');
  });
});

function createZeroPowerFlowHass() {
  return {
    states: {
      "sensor.grid_power": { state: "0", attributes: { device_class: "power" } },
      "sensor.solar_power": { state: "0", attributes: { device_class: "power" } },
      "sensor.battery_power": { state: "0", attributes: { device_class: "power" } },
      "sensor.co2_signal": { state: "50", attributes: { unit_of_measurement: "%" } },
      "sensor.heater_power": {
        state: "2500",
        attributes: { device_class: "power", friendly_name: "Heater" },
      },
      "sensor.lamp_power": {
        state: "50",
        attributes: { device_class: "power", friendly_name: "Lamp" },
      },
      "sensor.idle_plug_power": {
        state: "0",
        attributes: { device_class: "power", friendly_name: "Idle Plug" },
      },
    },
    localize: (k: string) => k,
    locale: { language: "en" },
  };
}

describe("bug fixes: vertical layout, display_zero_lines, and individual glow masters", () => {
  test("top-to-bottom and vertical layouts render pixel-positioned vertical nodes and flows", () => {
    for (const layoutMode of ["top-to-bottom", "vertical"] as const) {
      const card = new PowerFlowCardPlus() as any;
      card.hass = createZeroPowerFlowHass();
      card._width = 500;
      card.setConfig({
        type: "custom:power-flow-card-extended",
        layout: layoutMode,
        entities: {
          grid: { entity: "sensor.grid_power" },
          solar: { entity: "sensor.solar_power", display_zero: true },
          battery: { entity: "sensor.battery_power" },
          fossil_fuel_percentage: { entity: "sensor.co2_signal", display_zero: true },
          individual: [
            { entity: "sensor.heater_power", display_zero: true },
            { entity: "sensor.lamp_power", display_zero: true },
          ],
        },
      });
      card._renderData = card._computeRenderData();

      const container = document.createElement("div");
      render(card.render(), container);

      expect(container.querySelector(".vertical-wrapper")).not.toBeNull();
      expect(container.querySelectorAll(".vertical-node").length).toBe(7);
      expect(container.querySelector("#v-solar-home-500")).not.toBeNull();
      expect(container.querySelector("#v-grid-home-500")).not.toBeNull();
      expect(container.querySelector("#v-battery-home-500")).not.toBeNull();
      expect(container.querySelector("#v-individual-0-500")).not.toBeNull();
      expect(container.querySelector("#v-individual-1-500")).not.toBeNull();
      expect(container.innerHTML).not.toContain('viewBox="0 0 100 100"');
    }
  });

  test("display_zero_lines grey_out, transparency, and custom style all zero-power core and device lines", () => {
    const coreFlowIds = [
      "solar-home-flow",
      "battery-home-flow",
      "grid-home-flow",
      "solar-grid-flow",
      "battery-grid-flow",
      "solar-battery-flow",
      "non-fossil-grid-flow",
    ];

    const greyCard = new PowerFlowCardPlus() as any;
    greyCard.hass = createZeroPowerFlowHass();
    greyCard._width = 680;
    greyCard.setConfig({
      type: "custom:power-flow-card-extended",
      display_zero_lines: { mode: "grey_out", grey_color: "#778899" },
      entities: {
        grid: { entity: "sensor.grid_power" },
        solar: { entity: "sensor.solar_power", display_zero: true },
        battery: { entity: "sensor.battery_power" },
        fossil_fuel_percentage: { entity: "sensor.co2_signal", display_zero: true },
        individual: [{ entity: "sensor.idle_plug_power", display_zero: true }],
      },
    });
    greyCard._renderData = greyCard._computeRenderData();
    const greyContainer = document.createElement("div");
    render(greyCard.render(), greyContainer);

    for (const id of coreFlowIds) {
      const path = greyContainer.querySelector(`#${id} path`);
      expect(path).not.toBeNull();
      expect(path!.classList.contains("grey")).toBe(true);
    }
    const greyIndPath = greyContainer.querySelector("#individual-flows-svg path");
    expect(greyIndPath).not.toBeNull();
    expect(greyIndPath!.classList.contains("grey")).toBe(true);
    expect(greyCard.style.getPropertyValue("--greyed-out--line-color")).toBe("#778899");

    const customCard = new PowerFlowCardPlus() as any;
    customCard.hass = createZeroPowerFlowHass();
    customCard._width = 680;
    customCard.setConfig({
      type: "custom:power-flow-card-extended",
      display_zero_lines: { mode: "custom", transparency: 65, grey_color: "#654321" },
      entities: {
        grid: { entity: "sensor.grid_power" },
        solar: { entity: "sensor.solar_power", display_zero: true },
        battery: { entity: "sensor.battery_power" },
        fossil_fuel_percentage: { entity: "sensor.co2_signal", display_zero: true },
        individual: [{ entity: "sensor.idle_plug_power", display_zero: true }],
      },
    });
    customCard._renderData = customCard._computeRenderData();
    const customContainer = document.createElement("div");
    render(customCard.render(), customContainer);

    for (const id of coreFlowIds) {
      const path = customContainer.querySelector(`#${id} path`);
      expect(path).not.toBeNull();
      expect(path!.classList.contains("grey")).toBe(true);
      expect(path!.classList.contains("transparency")).toBe(true);
    }
    expect(customCard.style.getPropertyValue("--transparency-unused-lines")).toBe("65");
    expect(customCard.style.getPropertyValue("--greyed-out--line-color")).toBe("#654321");

    expect(
      styleLine(0, {
        display_zero_lines: { mode: "transparency", transparency: 0 },
      } as any)
    ).toBe("");
  });

  test("individual devices and low-carbon honor enable_glow_master and enable_state_animations_master", () => {
    const noGlowCard = new PowerFlowCardPlus() as any;
    noGlowCard.hass = createZeroPowerFlowHass();
    noGlowCard._width = 680;
    noGlowCard.setConfig({
      type: "custom:power-flow-card-extended",
      enable_glow_master: false,
      entities: {
        grid: { entity: "sensor.grid_power" },
        fossil_fuel_percentage: { entity: "sensor.co2_signal" },
        individual: [{ entity: "sensor.heater_power" }, { entity: "sensor.lamp_power" }],
      },
    });
    noGlowCard._renderData = noGlowCard._computeRenderData();
    const noGlowContainer = document.createElement("div");
    render(noGlowCard.render(), noGlowContainer);

    const indCircles = noGlowContainer.querySelectorAll(".individual-column-node .circle");
    expect(indCircles.length).toBe(2);
    for (const circle of indCircles) {
      const styleAttr = circle.getAttribute("style") || "";
      expect(styleAttr).not.toContain("box-shadow");
      expect(circle.classList.contains("grid-alert")).toBe(false);
      expect(circle.classList.contains("ambient-pulse")).toBe(false);
    }

    const nonFossilContainer = document.createElement("div");
    render(
      nonFossilElement(noGlowCard, noGlowCard._config, {
        entities: noGlowCard._renderData.entities,
        grid: noGlowCard._renderData.grid,
        newDur: noGlowCard._renderData.newDur,
        nonFossil: noGlowCard._renderData.nonFossil,
        templatesObj: noGlowCard._renderData.templatesObj,
      }),
      nonFossilContainer
    );
    expect(nonFossilContainer.querySelector(".circle")?.getAttribute("style") || "").not.toContain(
      "box-shadow"
    );

    const noAnimCard = new PowerFlowCardPlus() as any;
    noAnimCard.hass = createZeroPowerFlowHass();
    noAnimCard._width = 680;
    noAnimCard.setConfig({
      type: "custom:power-flow-card-extended",
      enable_glow_master: true,
      enable_state_animations_master: false,
      entities: {
        grid: { entity: "sensor.grid_power" },
        individual: [{ entity: "sensor.heater_power" }],
      },
    });
    noAnimCard._renderData = noAnimCard._computeRenderData();
    const noAnimContainer = document.createElement("div");
    render(noAnimCard.render(), noAnimContainer);

    const heaterCircle = noAnimContainer.querySelector(".individual-column-node .circle")!;
    expect(heaterCircle.getAttribute("style") || "").toContain("box-shadow");
    expect(heaterCircle.classList.contains("grid-alert")).toBe(false);
    expect(heaterCircle.classList.contains("ambient-pulse")).toBe(false);
  });
});

describe("multi-grid meters and core line hierarchy", () => {
  test("renders multiple grid meters feeding Home, sums into Home, and excludes all grid entities from auto-discovery", () => {
    const card = new PowerFlowCardPlus() as any;
    card.hass = {
      states: {
        "sensor.upstairs_total_power": {
          state: "387",
          attributes: {
            unit_of_measurement: "W",
            device_class: "power",
            friendly_name: "Upstairs Total Power",
          },
        },
        "sensor.downstairs_total_power": {
          state: "191",
          attributes: {
            unit_of_measurement: "W",
            device_class: "power",
            friendly_name: "Downstairs Total Power",
          },
        },
        "sensor.electricity_maps_grid_fossil_fuel_percentage": {
          state: "40",
          attributes: { unit_of_measurement: "%" },
        },
        "sensor.fridge_power": {
          state: "90",
          attributes: { unit_of_measurement: "W", device_class: "power", friendly_name: "Fridge" },
        },
        "sensor.tv_power": {
          state: "70",
          attributes: { unit_of_measurement: "W", device_class: "power", friendly_name: "TV" },
        },
        "sensor.heater_power": {
          state: "400",
          attributes: { unit_of_measurement: "W", device_class: "power", friendly_name: "Heater" },
        },
      },
      localize: (k: string) => k,
      locale: { language: "en" },
    };
    card._width = 680;
    card.setConfig({
      type: "custom:power-flow-card-extended",
      entities: {
        grid: [
          {
            entity: { consumption: "sensor.upstairs_total_power" },
            name: "Upstairs Grid",
            display_state: "one_way_no_zero",
            color: { consumption: "#488fc2" },
          },
          {
            entity: { consumption: "sensor.downstairs_total_power" },
            name: "Downstairs Grid",
            display_state: "one_way_no_zero",
            color: { consumption: "#ff7043" },
          },
        ],
        fossil_fuel_percentage: {
          entity: "sensor.electricity_maps_grid_fossil_fuel_percentage",
        },
        individual_auto_discovery: {
          enable: true,
          exclude: [],
        },
      },
    });

    card._runAutoDiscovery();
    expect(card._autoDiscoveredEntityIds).not.toContain("sensor.upstairs_total_power");
    expect(card._autoDiscoveredEntityIds).not.toContain("sensor.downstairs_total_power");
    expect(card._autoDiscoveredEntityIds).toContain("sensor.heater_power");

    card._renderData = card._computeRenderData();
    expect(card._renderData.grids).toHaveLength(2);
    expect(card._renderData.grid.state.fromGrid).toBe(578);
    expect(card._renderData.homeUsageToDisplay).toContain("578");
    expect(card._renderData.gridSegments).toHaveLength(2);

    const container = document.createElement("div");
    render(card.render(), container);

    const gridNodes = container.querySelectorAll(".circle-container.grid");
    expect(gridNodes).toHaveLength(2);
    expect(gridNodes[0]!.textContent).toContain("Upstairs Grid");
    expect(gridNodes[1]!.textContent).toContain("Downstairs Grid");

    const gridFlow0 = container.querySelector("#grid-home-flow path");
    const gridFlow1 = container.querySelector("#grid-home-flow-1 path");
    const nfFlow0 = container.querySelector("#non-fossil-grid-flow path");
    const nfFlow1 = container.querySelector("#non-fossil-grid-flow-1 path");
    expect(gridFlow0).not.toBeNull();
    expect(gridFlow1).not.toBeNull();
    expect(nfFlow0).not.toBeNull();
    expect(nfFlow1).not.toBeNull();

    // Core lines render heavier than individual device lines, and right-side individual colors stay consistent
    expect(gridFlow0!.getAttribute("style")).toContain("stroke-width: 2.5");
    const indPath = container.querySelector("#individual-flows-svg path");
    expect(indPath).not.toBeNull();
    expect(indPath!.getAttribute("style")).toContain("stroke-width: 1.25");
  });

  test("renders multiple grid meters in top-to-bottom layout and matches manual right-side individual colors", () => {
    const card = new PowerFlowCardPlus() as any;
    card.hass = {
      states: {
        "sensor.grid_1": { state: "400", attributes: { device_class: "power" } },
        "sensor.grid_2": { state: "200", attributes: { device_class: "power" } },
        "sensor.plug_1": { state: "100", attributes: { device_class: "power" } },
      },
      localize: (k: string) => k,
      locale: { language: "en" },
    };
    card._width = 500;
    card.setConfig({
      type: "custom:power-flow-card-extended",
      layout: "top-to-bottom",
      entities: {
        grid: [
          { entity: "sensor.grid_1", name: "Meter A" },
          { entity: "sensor.grid_2", name: "Meter B" },
        ],
        individual: [{ entity: "sensor.plug_1", name: "Plug 1" }],
      },
    });
    card._renderData = card._computeRenderData();

    const container = document.createElement("div");
    render(card.render(), container);

    expect(container.querySelectorAll(".vertical-wrapper .circle-container.grid")).toHaveLength(2);
    expect(container.querySelector("#v-grid-home-500")?.getAttribute("style")).toContain(
      "stroke-width: 2.5"
    );
    expect(container.querySelector("#v-grid-home-1-500")?.getAttribute("style")).toContain(
      "stroke-width: 2.5"
    );
    expect(container.querySelector("#v-individual-0-500")?.getAttribute("style")).toContain(
      "stroke-width: 1.25"
    );

    // Also verify default left-to-right color consistency for right-side manual individual without explicit color
    card.setConfig({
      type: "custom:power-flow-card-extended",
      layout: "left-to-right",
      entities: {
        grid: { entity: "sensor.grid_1" },
        individual: [{ entity: "sensor.plug_1", name: "Plug 1" }],
      },
    });
    card._width = 680;
    card._renderData = card._computeRenderData();
    const ltrContainer = document.createElement("div");
    render(card.render(), ltrContainer);

    const circleStyle = ltrContainer
      .querySelector(".individual-column-node .circle")!
      .getAttribute("style");
    const lineStyle = ltrContainer
      .querySelector("#individual-flows-svg path")!
      .getAttribute("style");
    expect(circleStyle).toContain("var(--individual-right-top-color)");
    expect(lineStyle).toContain("var(--individual-right-top-color)");
  });
});

describe("auto-discovery min_power and enhanced feeding/peak glows", () => {
  test("individual_auto_discovery.min_power hides entities below threshold and preserves max_devices slots", () => {
    const card = new PowerFlowCardPlus() as any;
    card.hass = {
      states: {
        "sensor.grid_power": { state: "600", attributes: { device_class: "power" } },
        "sensor.pump_power": {
          state: "250",
          attributes: { unit_of_measurement: "W", device_class: "power", friendly_name: "Pump" },
        },
        "sensor.fridge_power": {
          state: "65",
          attributes: { unit_of_measurement: "W", device_class: "power", friendly_name: "Fridge" },
        },
        "sensor.light_power": {
          state: "8",
          attributes: { unit_of_measurement: "W", device_class: "power", friendly_name: "Light" },
        },
        "sensor.standby_power": {
          state: "2",
          attributes: { unit_of_measurement: "W", device_class: "power", friendly_name: "Standby" },
        },
      },
      localize: (k: string) => k,
      locale: { language: "en" },
    };
    card._width = 680;
    card.setConfig({
      type: "custom:power-flow-card-extended",
      entities: {
        grid: { entity: "sensor.grid_power" },
        individual_auto_discovery: {
          enable: true,
          max_devices: 10,
          min_power: 15,
          exclude: [],
        },
      },
    });

    card._runAutoDiscovery();
    expect(card._autoDiscoveredEntityIds).toEqual(["sensor.pump_power", "sensor.fridge_power"]);

    // Live state drop below min_power hides immediately before next discovery scan
    card.hass.states["sensor.fridge_power"].state = "5";
    const data = card._computeRenderData();
    expect(data.individualObjs.map((o: any) => o.entity)).toEqual(["sensor.pump_power"]);
  });

  test("core feeding lines/Home receive active glow, while peak threshold entities receive stronger peak glow", () => {
    const card = new PowerFlowCardPlus() as any;
    card.hass = {
      states: {
        "sensor.grid_power": { state: "2400", attributes: { device_class: "power" } },
        "sensor.hot_tub_power": {
          state: "250",
          attributes: { unit_of_measurement: "W", device_class: "power", friendly_name: "Hot Tub" },
        },
      },
      localize: (k: string) => k,
      locale: { language: "en" },
    };
    card._width = 680;
    card.setConfig({
      type: "custom:power-flow-card-extended",
      glow_high_threshold: 2000,
      entities: {
        grid: { entity: "sensor.grid_power" },
        individual_auto_discovery: {
          enable: true,
          glow_low_threshold: 10,
          glow_high_threshold: 250,
          exclude: [],
        },
      },
    });
    card._runAutoDiscovery();
    card._renderData = card._computeRenderData();
    expect(card._renderData.home.state).toBe(2400);

    const container = document.createElement("div");
    render(card.render(), container);

    const gridToHomePath = container.querySelector("#grid-home-flow path")!;
    expect(gridToHomePath.getAttribute("style")).toContain("drop-shadow");
    expect(container.querySelector("#home-circle")!.classList.contains("grid-alert")).toBe(true);
    expect(
      container.querySelector(".individual-column-node .circle")!.classList.contains("grid-alert")
    ).toBe(true);

    // Master glow toggle disables core feeding line drop-shadow too
    card.setConfig({
      type: "custom:power-flow-card-extended",
      enable_glow_master: false,
      entities: {
        grid: { entity: "sensor.grid_power" },
        individual: [{ entity: "sensor.hot_tub_power" }],
      },
    });
    card._renderData = card._computeRenderData();
    const disabledContainer = document.createElement("div");
    render(card.render(), disabledContainer);
    expect(
      disabledContainer.querySelector("#grid-home-flow path")!.getAttribute("style")
    ).not.toContain("drop-shadow");
  });
});

describe("floor grouping and floors-editor checklist", () => {
  function createFloorHass() {
    return {
      states: {
        "sensor.grid_power": { state: "600", attributes: { device_class: "power" } },
        "sensor.fridge_power": {
          state: "120",
          attributes: { unit_of_measurement: "W", device_class: "power", friendly_name: "Fridge" },
        },
        "sensor.living_ac_power": {
          state: "200",
          attributes: {
            unit_of_measurement: "W",
            device_class: "power",
            friendly_name: "Living AC",
          },
        },
        "sensor.water_heater_power": {
          state: "90",
          attributes: {
            unit_of_measurement: "W",
            device_class: "power",
            friendly_name: "Water Heater",
          },
        },
        "sensor.hot_tub_power": {
          state: "250",
          attributes: { unit_of_measurement: "W", device_class: "power", friendly_name: "Hot Tub" },
        },
        "sensor.upstairs_floor_override": {
          state: "345",
          attributes: { unit_of_measurement: "W", device_class: "power" },
        },
      },
      floors: {
        first_floor: { floor_id: "first_floor", name: "First Floor", level: 0 },
        basement_floor: { floor_id: "basement_floor", name: "Basement Floor", level: -1 },
      },
      areas: {
        kitchen: { area_id: "kitchen", name: "Kitchen", floor_id: "first_floor" },
        living_room: { area_id: "living_room", name: "Living Room", floor_id: "first_floor" },
        basement: { area_id: "basement", name: "Basement", floor_id: "basement_floor" },
        outdoor: { area_id: "outdoor", name: "Outdoor", floor_id: null },
      },
      entities: {
        // Direct area assignment
        "sensor.fridge_power": { area_id: "kitchen" },
        // Device-level fallback area assignment
        "sensor.living_ac_power": { device_id: "dev_living_ac" },
        "sensor.water_heater_power": { area_id: "basement" },
        "sensor.hot_tub_power": { area_id: "outdoor" },
      },
      devices: {
        dev_living_ac: { area_id: "living_room" },
      },
      localize: (k: string) => k,
      locale: { language: "en" },
    } as any;
  }

  test("groups auto-discovered devices into HA floors + Other, sums watts, supports sensor overrides, and toggles Other visibility", () => {
    const card = new PowerFlowCardPlus() as any;
    card.hass = createFloorHass();
    card._width = 760;

    card.setConfig({
      type: "custom:power-flow-card-extended",
      entities: {
        grid: { entity: "sensor.grid_power" },
        floors: {
          enable: true,
          selected_floors: ["basement_floor", "first_floor"],
          show_other: true,
        },
        individual_auto_discovery: {
          enable: true,
          max_devices: 4,
          exclude: ["sensor.upstairs_floor_override"],
        },
      },
    });
    card._runAutoDiscovery();
    card._renderData = card._computeRenderData();

    // Sorted by HA level descending: First Floor (0) before Basement Floor (-1), then Other
    expect(card._renderData.floorGroups.map((g: any) => g.id)).toEqual([
      "first_floor",
      "basement_floor",
      "__other__",
    ]);
    expect(card._renderData.floorGroups[0].watts).toBe(320); // Fridge 120 + Living AC 200
    expect(card._renderData.floorGroups[1].watts).toBe(90); // Water Heater 90
    expect(card._renderData.floorGroups[2].watts).toBe(250); // Hot Tub 250

    const container = document.createElement("div");
    render(card.render(), container);
    expect(container.querySelectorAll(".circle-container.floor-node")).toHaveLength(3);
    expect(container.querySelector("#floor-flow-0")).not.toBeNull();
    expect(container.querySelector("#floor-flow-2")).not.toBeNull();

    // Per-floor override + show_other: false excludes unassigned Hot Tub before max_devices cap
    card.setConfig({
      type: "custom:power-flow-card-extended",
      entities: {
        grid: { entity: "sensor.grid_power" },
        floors: {
          enable: true,
          selected_floors: ["first_floor", "basement_floor"],
          show_other: false,
          overrides: {
            first_floor: { entity: "sensor.upstairs_floor_override", name: "Main Level" },
          },
        },
        individual_auto_discovery: {
          enable: true,
          max_devices: 3,
          exclude: [],
        },
      },
    });
    card._runAutoDiscovery();
    card._renderData = card._computeRenderData();

    expect(card._autoDiscoveredEntityIds).not.toContain("sensor.hot_tub_power");
    expect(card._autoDiscoveredEntityIds).toHaveLength(3);
    expect(card._renderData.floorGroups.map((g: any) => g.id)).toEqual([
      "first_floor",
      "basement_floor",
    ]);
    expect(card._renderData.floorGroups[0].name).toBe("Main Level");
    expect(card._renderData.floorGroups[0].watts).toBe(345);
  });

  test("renders floor groups cleanly in top-to-bottom layout", () => {
    const card = new PowerFlowCardPlus() as any;
    card.hass = createFloorHass();
    card._width = 500;
    card.setConfig({
      type: "custom:power-flow-card-extended",
      layout: "top-to-bottom",
      entities: {
        grid: { entity: "sensor.grid_power" },
        floors: {
          enable: true,
          selected_floors: ["first_floor", "basement_floor"],
          show_other: true,
        },
        individual_auto_discovery: {
          enable: true,
          exclude: [],
        },
      },
    });
    card._runAutoDiscovery();
    card._renderData = card._computeRenderData();

    const container = document.createElement("div");
    render(card.render(), container);
    expect(
      container.querySelectorAll(".vertical-wrapper .circle-container.floor-node")
    ).toHaveLength(3);
    expect(container.querySelector("#v-floor-0-500")).not.toBeNull();
    expect(container.querySelector("#v-floor-1-500")).not.toBeNull();
    expect(container.querySelector("#v-floor-2-500")).not.toBeNull();
  });

  test("floors-editor displays HA floors checklist and toggles floors and Other group", () => {
    const editor = new FloorsEditor() as any;
    const hass = createFloorHass();
    editor.hass = hass;
    editor.config = {
      type: "custom:power-flow-card-extended",
      entities: {
        grid: { entity: "sensor.grid_power" },
        floors: {
          enable: true,
          selected_floors: ["first_floor"],
          show_other: true,
        },
      },
    };
    const events: any[] = [];
    editor.addEventListener("config-changed", (ev: any) => events.push(ev.detail.config));

    const host = document.createElement("div");
    render(editor.render(), host);

    const floorCheckboxes = host.querySelectorAll<HTMLInputElement>("input.floor-checkbox");
    expect(floorCheckboxes).toHaveLength(2);
    expect(floorCheckboxes[0]!.dataset.floorId).toBe("first_floor");
    expect(floorCheckboxes[0]!.checked).toBe(true);
    expect(floorCheckboxes[1]!.dataset.floorId).toBe("basement_floor");
    expect(floorCheckboxes[1]!.checked).toBe(false);

    editor._toggleFloor("basement_floor", true);
    expect(events[0].entities.floors.selected_floors).toEqual(["first_floor", "basement_floor"]);

    editor._toggleShowOther(false);
    expect(events[1].entities.floors.show_other).toBe(false);
  });
});

describe("visual editor audit & runtime option fixes", () => {
  const collectFieldNames = (schema: readonly any[]): string[] => {
    const names: string[] = [];
    for (const item of schema) {
      if (!item || typeof item !== "object") continue;
      if (typeof item.name === "string" && item.name) {
        names.push(item.name);
      }
      if (Array.isArray(item.schema)) {
        names.push(...collectFieldNames(item.schema));
      }
    }
    return names;
  };

  const collectExpandables = (schema: readonly any[]): any[] => {
    const expandables: any[] = [];
    for (const item of schema) {
      if (!item || typeof item !== "object") continue;
      if (item.type === "expandable") {
        expandables.push(item);
      }
      if (Array.isArray(item.schema)) {
        expandables.push(...collectExpandables(item.schema));
      }
    }
    return expandables;
  };

  test("entity schemas flatten grouping expandables and never nest main_params or visual_glow_effects", () => {
    const schemas = [
      gridSchema,
      solarSchema,
      batterySchema,
      homeSchema,
      individualSchema,
      nonFossilSchema,
    ];
    const allowedNamedExpandables = new Set(["entity", "color", "secondary_info", "power_outage"]);

    for (const schema of schemas) {
      const names = collectFieldNames(schema);
      expect(names).not.toContain("main_params");
      expect(names).not.toContain("visual_glow_effects");

      for (const exp of collectExpandables(schema)) {
        if (!allowedNamedExpandables.has(exp.name)) {
          expect(exp.flatten).toBe(true);
        }
      }
    }

    const dzCustom = displayZeroLinesSchema((k: string) => k, "custom");
    const dzFields = collectFieldNames(dzCustom);
    expect(dzFields).toContain("mode");
    expect(dzFields).toContain("transparency");
    expect(dzFields).toContain("grey_color");
  });

  test("advancedOptionsSchema removes dead/duplicate and old/new flow rate model options", () => {
    const names = collectFieldNames(advancedOptionsSchema((k: string) => k, "show"));
    expect(names).not.toContain("allow_layout_break");
    expect(names).not.toContain("glow_master_toggle");
    expect(names).not.toContain("enable_liquid_splines_master");
    expect(names).not.toContain("use_new_flow_rate_model");
    expect(names).not.toContain("min_expected_power");
    expect(names).not.toContain("max_expected_power");
    expect(names).toContain("disable_dots");
    expect(names).toContain("min_flow_rate");
    expect(names).toContain("max_flow_rate");
    expect(names).toContain("enable_glow_master");
    expect(names).toContain("sort_individual_devices");
  });

  test("all editor expandable categories define iconPath and contain no emoji titles", () => {
    const schemas = [
      gridSchema,
      solarSchema,
      batterySchema,
      homeSchema,
      individualSchema,
      nonFossilSchema,
      autoDiscoverySchema,
      advancedOptionsSchema((k: string) => k, "show"),
    ];
    const emojiPattern = /[\u{1F300}-\u{1FAFF}\u2600-\u27BF]/u;
    for (const schema of schemas) {
      const expandables = collectExpandables(schema);
      expect(expandables.length).toBeGreaterThan(0);
      for (const exp of expandables) {
        expect(typeof exp.iconPath).toBe("string");
        expect(exp.iconPath.length).toBeGreaterThan(0);
        expect(emojiPattern.test(String(exp.title ?? ""))).toBe(false);
      }
    }
  });

  test("ui-editor accepts card_mod, flattens legacy groups with top-level precedence, and handles individual-devices-editor events", async () => {
    const flattened = flattenLegacyEditorGroups({
      display_state: "one_way_no_zero",
      main_params: {
        display_state: "two_way",
        color_value: false,
      },
      visual_glow_effects: {
        enable_glow: false,
      },
    } as any);
    expect(flattened).toEqual({
      display_state: "one_way_no_zero",
      color_value: false,
      enable_glow: false,
    });

    const editor = new PowerFlowCardPlusEditor() as any;
    await editor.setConfig({
      type: "custom:power-flow-card-extended",
      card_mod: { style: "ha-card { color: red; }" },
      entities: {
        grid: {
          entity: "sensor.grid",
          main_params: { invert_state: true },
        },
        individual: [],
      },
    });
    expect(editor._config.card_mod).toEqual({ style: "ha-card { color: red; }" });

    editor.hass = { localize: vi.fn((k: string) => k) };
    const configChanged = vi.fn();
    editor.addEventListener("config-changed", configChanged);
    editor._currentConfigPage = "individual";

    document.body.appendChild(editor);
    await editor.updateComplete;
    const indEditor = editor.shadowRoot?.querySelector("individual-devices-editor");
    expect(indEditor).not.toBeNull();

    indEditor!.dispatchEvent(
      new CustomEvent("config-changed", {
        detail: {
          config: {
            ...editor._config,
            entities: {
              ...editor._config.entities,
              individual: [{ entity: "sensor.dryer" }],
            },
          },
        },
      })
    );

    const emitted = configChanged.mock.calls[0]?.[0]?.detail?.config;
    expect(emitted).toBeTruthy();
    expect(emitted.entities.individual).toEqual([{ entity: "sensor.dryer" }]);
    editor.remove();
  });

  test("_renderIndividualNode honors color_icon: false and color_value: false", () => {
    const card = new PowerFlowCardPlus() as any;
    card.hass = {
      states: {
        "sensor.dryer": {
          entity_id: "sensor.dryer",
          state: "450",
          attributes: { unit_of_measurement: "W", friendly_name: "Dryer" },
        },
      },
      localize: (k: string) => k,
    };
    card.setConfig({
      type: "custom:power-flow-card-extended",
      entities: {
        grid: { entity: "sensor.grid" },
        individual: [
          {
            entity: "sensor.dryer",
            color: "#ff0000",
            color_icon: false,
            color_value: false,
          },
        ],
      },
    });
    card._renderData = {
      templatesObj: { individual: [] },
      newDur: { individual: [1.5] },
    };

    const tpl = card._renderIndividualNode(
      {
        field: { entity: "sensor.dryer", color_icon: false, color_value: false },
        entity: "sensor.dryer",
        has: true,
        state: 450,
        displayZero: false,
        displayZeroTolerance: 0,
        icon: "mdi:tumble-dryer",
        name: "Dryer",
        color: "#ff0000",
        unit: "W",
        unit_white_space: true,
        invertAnimation: false,
        showDirection: false,
        secondary: { has: false, entity: null, state: null },
      },
      0,
      "right"
    );
    const host = document.createElement("div");
    render(tpl, host);
    const iconEl = host.querySelector("ha-icon") as HTMLElement | null;
    const valueEl = host.querySelector("span.individual-value") as HTMLElement | null;
    expect(iconEl?.getAttribute("style")).toContain("var(--primary-text-color)");
    expect(valueEl?.getAttribute("style")).toContain("var(--primary-text-color)");
  });

  test('computeColor accepts "true" string and checkShouldShowDots stays enabled when glow_master_toggle is false', () => {
    const dynamicColor = computeColor(
      "true",
      {
        solar: { color: "var(--energy-solar-color)" },
        grid: { color: "var(--energy-grid-consumption-color)" },
      },
      "solar"
    );
    expect(dynamicColor).toBe("var(--energy-solar-color)");

    expect(
      checkShouldShowDots({
        type: "custom:power-flow-card-extended",
        glow_master_toggle: false,
        entities: {},
      } as any)
    ).toBe(true);
    expect(
      checkShouldShowDots({
        type: "custom:power-flow-card-extended",
        disable_dots: true,
        entities: {},
      } as any)
    ).toBe(false);
  });

  test("entities.home.show_non_fossil_color toggles low-carbon ring arc and dominant glow", () => {
    const homeFields = collectFieldNames(homeSchema);
    expect(homeFields).toContain("show_non_fossil_color");

    const hass = {
      states: {
        "sensor.grid_upstairs": {
          entity_id: "sensor.grid_upstairs",
          state: "380",
          attributes: { unit_of_measurement: "W", friendly_name: "Upstairs Grid" },
        },
        "sensor.grid_downstairs": {
          entity_id: "sensor.grid_downstairs",
          state: "190",
          attributes: { unit_of_measurement: "W", friendly_name: "Downstairs Grid" },
        },
        "sensor.home_total": {
          entity_id: "sensor.home_total",
          state: "570",
          attributes: { unit_of_measurement: "W", friendly_name: "Home" },
        },
        "sensor.co2_fossil": {
          entity_id: "sensor.co2_fossil",
          state: "40",
          attributes: { unit_of_measurement: "%", friendly_name: "Fossil Fuel" },
        },
      },
      localize: (k: string) => k,
    };

    const cardDefault = new PowerFlowCardPlus() as any;
    cardDefault.hass = hass;
    cardDefault.setConfig({
      type: "custom:power-flow-card-extended",
      entities: {
        grid: [
          { entity: "sensor.grid_upstairs", color: { consumption: "#488fc2" } },
          { entity: "sensor.grid_downstairs", color: { consumption: "#acd539" } },
        ],
        home: { entity: "sensor.home_total" },
        fossil_fuel_percentage: { entity: "sensor.co2_fossil" },
      },
    });
    const dataDefault = cardDefault._computeRenderData();
    expect(dataDefault.homeNonFossilCircumference).toBeGreaterThan(0);
    expect(dataDefault.homeGlowColor).toBe("var(--energy-non-fossil-color)");

    const containerDefault = document.createElement("div");
    render(cardDefault.render(), containerDefault);
    expect(
      containerDefault.querySelector(".home-circle-sections circle.low-carbon")
    ).not.toBeNull();
    expect(containerDefault.querySelectorAll(".home-circle-sections circle.grid")).toHaveLength(2);

    const cardHidden = new PowerFlowCardPlus() as any;
    cardHidden.hass = hass;
    cardHidden.setConfig({
      type: "custom:power-flow-card-extended",
      entities: {
        grid: [
          { entity: "sensor.grid_upstairs", color: { consumption: "#488fc2" } },
          { entity: "sensor.grid_downstairs", color: { consumption: "#acd539" } },
        ],
        home: { entity: "sensor.home_total", show_non_fossil_color: false },
        fossil_fuel_percentage: { entity: "sensor.co2_fossil" },
      },
    });
    const dataHidden = cardHidden._computeRenderData();
    expect(dataHidden.homeNonFossilCircumference).toBe(0);
    expect(dataHidden.homeGlowColor).toBe("#488fc2");
    const segSum = (dataHidden.gridSegments ?? []).reduce(
      (sum: number, s: { circumference: number }) => sum + s.circumference,
      0
    );
    expect(segSum).toBeCloseTo(CIRCLE_CIRCUMFERENCE, 2);

    const containerHidden = document.createElement("div");
    render(cardHidden.render(), containerHidden);
    expect(containerHidden.querySelector(".home-circle-sections circle.low-carbon")).toBeNull();
    expect(containerHidden.querySelectorAll(".home-circle-sections circle.grid")).toHaveLength(2);
  });
});

describe("use_metadata removal and min/max flow rate behavior", () => {
  const collectFieldNames = (schema: readonly any[]): string[] =>
    schema.flatMap((item) => [
      ...(typeof item?.name === "string" ? [item.name] : []),
      ...(Array.isArray(item?.schema) ? collectFieldNames(item.schema) : []),
    ]);

  test("use_metadata is removed from all entity visual editor schemas", () => {
    const schemas = [
      gridSchema,
      solarSchema,
      batterySchema,
      nonFossilSchema,
      homeSchema,
      individualSchema,
    ];
    for (const schema of schemas) {
      expect(collectFieldNames(schema as readonly any[])).not.toContain("use_metadata");
    }
  });

  test("computeVelocityDuration respects full range of min_flow_rate and max_flow_rate without clamping out changes", () => {
    // At full power (watts === referenceTotalWatts) on a 100px path, duration equals min_flow_rate
    expect(
      computeVelocityDuration({
        pathLength: 100,
        watts: 1000,
        referenceTotalWatts: 1000,
        minFlowRate: 0.25,
        maxFlowRate: 6,
      })
    ).toBeCloseTo(0.25, 2);
    expect(
      computeVelocityDuration({
        pathLength: 100,
        watts: 1000,
        referenceTotalWatts: 1000,
        minFlowRate: 0.75,
        maxFlowRate: 6,
      })
    ).toBeCloseTo(0.75, 2);
    expect(
      computeVelocityDuration({
        pathLength: 100,
        watts: 1000,
        referenceTotalWatts: 1000,
        minFlowRate: 3,
        maxFlowRate: 12,
      })
    ).toBeCloseTo(3, 2);

    // At near-zero power on a 100px path, duration approaches max_flow_rate without clamping at 80px/s or 15px/s
    expect(
      computeVelocityDuration({
        pathLength: 100,
        watts: 0,
        referenceTotalWatts: 1000,
        minFlowRate: 0.75,
        maxFlowRate: 20,
      })
    ).toBeCloseTo(20, 2);
    expect(
      computeVelocityDuration({
        pathLength: 100,
        watts: 0,
        referenceTotalWatts: 1000,
        minFlowRate: 0.75,
        maxFlowRate: 2,
      })
    ).toBeCloseTo(2, 2);

    // Equal min and max flow rate produces uniform speed
    expect(
      computeVelocityDuration({
        pathLength: 100,
        watts: 250,
        referenceTotalWatts: 1000,
        minFlowRate: 4,
        maxFlowRate: 4,
      })
    ).toBeCloseTo(4, 2);

    // Swapped min/max still assigns fastest speed to slowest/fastest bounds gracefully
    expect(
      computeVelocityDuration({
        pathLength: 100,
        watts: 1000,
        referenceTotalWatts: 1000,
        minFlowRate: 10,
        maxFlowRate: 2,
      })
    ).toBeCloseTo(2, 2);
  });

  test("updating min_flow_rate and max_flow_rate updates rendered animateMotion dur in both layouts", () => {
    const hass = {
      states: {
        "sensor.grid_power": {
          entity_id: "sensor.grid_power",
          state: "1000",
          attributes: { unit_of_measurement: "W", device_class: "power", friendly_name: "Grid" },
        },
        "sensor.lamp_power": {
          entity_id: "sensor.lamp_power",
          state: "100",
          attributes: { unit_of_measurement: "W", device_class: "power", friendly_name: "Lamp" },
        },
      },
      localize: (k: string) => k,
      locale: { language: "en" },
    };

    for (const layoutMode of ["left-to-right", "top-to-bottom"] as const) {
      const card = new PowerFlowCardPlus() as any;
      card.hass = hass;
      card._width = 500;
      card.setConfig({
        type: "custom:power-flow-card-extended",
        layout: layoutMode,
        min_flow_rate: 0.5,
        max_flow_rate: 4,
        entities: {
          grid: { entity: "sensor.grid_power" },
          individual: [{ entity: "sensor.lamp_power" }],
        },
      });
      card._renderData = card._computeRenderData();
      const containerFast = document.createElement("div");
      render(card.render(), containerFast);
      const fastDurs = Array.from(containerFast.querySelectorAll("animateMotion")).map((el) =>
        parseFloat(el.getAttribute("dur") || "0")
      );
      expect(fastDurs.length).toBeGreaterThan(0);

      card.setConfig({
        type: "custom:power-flow-card-extended",
        layout: layoutMode,
        min_flow_rate: 5,
        max_flow_rate: 20,
        entities: {
          grid: { entity: "sensor.grid_power" },
          individual: [{ entity: "sensor.lamp_power" }],
        },
      });
      card._renderData = card._computeRenderData();
      const containerSlow = document.createElement("div");
      render(card.render(), containerSlow);
      const slowDurs = Array.from(containerSlow.querySelectorAll("animateMotion")).map((el) =>
        parseFloat(el.getAttribute("dur") || "0")
      );
      expect(slowDurs.length).toBe(fastDurs.length);
      for (let i = 0; i < fastDurs.length; i++) {
        expect(slowDurs[i]).toBeGreaterThan(fastDurs[i]! * 2);
      }
    }
  });
});

describe("scale_to_fit and max_devices_per_row UI & rendering", () => {
  test("advancedOptionsSchema exposes scale_to_fit and max_devices_per_row", () => {
    const schema = advancedOptionsSchema((k: string) => k, "show");
    const collectFieldNames = (items: readonly any[]): string[] =>
      items.flatMap((item) => [
        ...(typeof item?.name === "string" ? [item.name] : []),
        ...(Array.isArray(item?.schema) ? collectFieldNames(item.schema) : []),
      ]);
    const names = collectFieldNames(schema as readonly any[]);
    expect(names).toContain("scale_to_fit");
    expect(names).toContain("max_devices_per_row");
  });

  test("renders scaled stage on wide cards by default and honors scale_to_fit: false and max_devices_per_row in horizontal and vertical layouts", () => {
    const hass = {
      states: {
        "sensor.grid_power": {
          entity_id: "sensor.grid_power",
          state: "1000",
          attributes: { unit_of_measurement: "W", device_class: "power", friendly_name: "Grid" },
        },
        "sensor.d1_power": {
          entity_id: "sensor.d1_power",
          state: "100",
          attributes: { unit_of_measurement: "W", device_class: "power", friendly_name: "D1" },
        },
        "sensor.d2_power": {
          entity_id: "sensor.d2_power",
          state: "100",
          attributes: { unit_of_measurement: "W", device_class: "power", friendly_name: "D2" },
        },
        "sensor.d3_power": {
          entity_id: "sensor.d3_power",
          state: "100",
          attributes: { unit_of_measurement: "W", device_class: "power", friendly_name: "D3" },
        },
        "sensor.d4_power": {
          entity_id: "sensor.d4_power",
          state: "100",
          attributes: { unit_of_measurement: "W", device_class: "power", friendly_name: "D4" },
        },
      },
      localize: (k: string) => k,
      locale: { language: "en" },
    };

    const makeDevices = () => [
      { entity: "sensor.d1_power" },
      { entity: "sensor.d2_power" },
      { entity: "sensor.d3_power" },
      { entity: "sensor.d4_power" },
    ];

    // Horizontal wide card scales by default
    const hCard = new PowerFlowCardPlus() as any;
    hCard.hass = hass;
    hCard._width = 1600;
    hCard.setConfig({
      type: "custom:power-flow-card-extended",
      layout: "left-to-right",
      max_devices_per_row: 2,
      entities: { grid: { entity: "sensor.grid_power" }, individual: makeDevices() },
    });
    hCard._renderData = hCard._computeRenderData();
    const hContainer = document.createElement("div");
    render(hCard.render(), hContainer);
    const hStage = hContainer.querySelector(".compact-flow-stage") as HTMLElement;
    expect(hStage).not.toBeNull();
    expect(hStage.getAttribute("style") || "").toContain("scale(");

    // Disabled scale_to_fit removes scale()
    hCard.setConfig({
      type: "custom:power-flow-card-extended",
      layout: "left-to-right",
      scale_to_fit: false,
      max_devices_per_row: 2,
      entities: { grid: { entity: "sensor.grid_power" }, individual: makeDevices() },
    });
    hCard._renderData = hCard._computeRenderData();
    const hUnscaled = document.createElement("div");
    render(hCard.render(), hUnscaled);
    expect(
      hUnscaled.querySelector(".compact-flow-stage")?.getAttribute("style") || ""
    ).not.toContain("scale(");

    // Vertical wide card scales and wraps rows at max_devices_per_row
    const vCard = new PowerFlowCardPlus() as any;
    vCard.hass = hass;
    vCard._width = 1200;
    vCard.setConfig({
      type: "custom:power-flow-card-extended",
      layout: "top-to-bottom",
      max_devices_per_row: 2,
      entities: { grid: { entity: "sensor.grid_power" }, individual: makeDevices() },
    });
    vCard._renderData = vCard._computeRenderData();
    const geo = vCard._verticalGeometry(vCard._renderData);
    expect(geo.scale).toBeGreaterThan(1);
    expect(geo.nodes.filter((n: { row: number }) => n.row === 0)).toHaveLength(2);
    expect(geo.nodes.filter((n: { row: number }) => n.row === 1)).toHaveLength(2);

    const vContainer = document.createElement("div");
    render(vCard.render(), vContainer);
    expect(vContainer.querySelector(".vertical-stage")?.getAttribute("style") || "").toContain(
      "scale("
    );
  });

  test("advancedOptionsSchema exposes card_scale percentage override and card applies scale < 1 and > 1", () => {
    const schema = advancedOptionsSchema((k: string) => k, "show");
    const collectFieldNames = (items: readonly any[]): string[] =>
      items.flatMap((item) => [
        ...(typeof item?.name === "string" ? [item.name] : []),
        ...(Array.isArray(item?.schema) ? collectFieldNames(item.schema) : []),
      ]);
    expect(collectFieldNames(schema as readonly any[])).toContain("card_scale");

    const card = new PowerFlowCardPlus() as any;
    card.hass = {
      states: {
        "sensor.grid_power": {
          entity_id: "sensor.grid_power",
          state: "500",
          attributes: { unit_of_measurement: "W", device_class: "power", friendly_name: "Grid" },
        },
        "sensor.plug_power": {
          entity_id: "sensor.plug_power",
          state: "100",
          attributes: { unit_of_measurement: "W", device_class: "power", friendly_name: "Plug" },
        },
      },
      localize: (k: string) => k,
      locale: { language: "en" },
    };
    card._width = 1000;
    card.setConfig({
      type: "custom:power-flow-card-extended",
      card_scale: 75,
      entities: {
        grid: { entity: "sensor.grid_power" },
        individual: [{ entity: "sensor.plug_power" }],
      },
    });
    card._renderData = card._computeRenderData();
    const container = document.createElement("div");
    render(card.render(), container);
    expect(container.querySelector(".compact-flow-stage")?.getAttribute("style") || "").toContain(
      "scale(0.75)"
    );
  });
});

describe("per-room grouping, 2-tier floor -> room hierarchy, and visual editors", () => {
  test("resolveEntityAreaId resolves area from entity entry or device fallback", () => {
    const hass = {
      entities: {
        "sensor.a_power": { area_id: "kitchen", device_id: "dev1" },
        "sensor.b_power": { device_id: "dev2" },
      },
      devices: {
        dev1: { area_id: "living_room" },
        dev2: { area_id: "basement" },
      },
    } as any;
    expect(resolveEntityAreaId(hass, "sensor.a_power")).toBe("kitchen");
    expect(resolveEntityAreaId(hass, "sensor.b_power")).toBe("basement");
    expect(resolveEntityAreaId(hass, "sensor.missing")).toBeUndefined();
  });

  test("FloorsEditor loads registries via callWS and adds custom floors without YAML", async () => {
    const callWS = vi.fn().mockImplementation(({ type }: { type: string }) => {
      if (type === "config/floor_registry/list") {
        return Promise.resolve([{ floor_id: "second_floor", name: "Second Floor", level: 2 }]);
      }
      if (type === "config/area_registry/list") {
        return Promise.resolve([{ area_id: "office", name: "Office", floor_id: "second_floor" }]);
      }
      return Promise.resolve([]);
    });

    const editor = new FloorsEditor();
    editor.hass = { callWS } as any;
    editor.config = {
      type: "custom:power-flow-card-extended",
      entities: { grid: { entity: "sensor.grid" } },
    };
    const changes: any[] = [];
    editor.addEventListener("config-changed", (e: any) => changes.push(e.detail.config));

    document.body.appendChild(editor);
    await new Promise((r) => setTimeout(r, 0));
    await editor.updateComplete;

    expect(editor.shadowRoot?.textContent).toContain("Second Floor");

    const input = editor.shadowRoot?.querySelector(".add-input") as HTMLInputElement;
    input.value = "Attic Space";
    input.dispatchEvent(new Event("input"));
    (editor.shadowRoot?.querySelector(".add-btn") as HTMLButtonElement).click();

    expect(changes.at(-1).entities.floors.enable).toBe(true);
    expect(changes.at(-1).entities.floors.selected_floors).toContain("attic_space");
    editor.remove();
  });

  test("RoomsEditor hydrates areas, supports Select All / Clear and per-room toggles", async () => {
    const callWS = vi.fn().mockImplementation(({ type }: { type: string }) => {
      if (type === "config/floor_registry/list") {
        return Promise.resolve([{ floor_id: "first_floor", name: "First Floor", level: 0 }]);
      }
      if (type === "config/area_registry/list") {
        return Promise.resolve([
          { area_id: "kitchen", name: "Kitchen", floor_id: "first_floor", icon: "mdi:stove" },
          { area_id: "living_room", name: "Living Room", floor_id: "first_floor" },
        ]);
      }
      return Promise.resolve([]);
    });

    const editor = new RoomsEditor();
    editor.hass = { callWS } as any;
    editor.config = {
      type: "custom:power-flow-card-extended",
      entities: { grid: { entity: "sensor.grid" } },
    };
    const changes: any[] = [];
    editor.addEventListener("config-changed", (e: any) => changes.push(e.detail.config));

    document.body.appendChild(editor);
    await new Promise((r) => setTimeout(r, 0));
    await editor.updateComplete;

    expect(editor.shadowRoot?.textContent).toContain("Kitchen");
    expect(editor.shadowRoot?.textContent).toContain("Living Room");

    const buttons = Array.from(
      editor.shadowRoot?.querySelectorAll(".bulk-actions button") ?? []
    ) as HTMLButtonElement[];
    buttons[0]!.click(); // Select all
    expect(changes.at(-1).entities.rooms.selected_rooms).toEqual(["kitchen", "living_room"]);

    editor.config = changes.at(-1);
    buttons[1]!.click(); // Clear
    expect(changes.at(-1).entities.rooms.selected_rooms).toEqual([]);
    editor.remove();
  });

  test("renders rooms-only and 2-tier floors -> rooms hierarchy across horizontal and vertical layouts", () => {
    const hass = {
      floors: {
        first_floor: { floor_id: "first_floor", name: "First Floor", level: 0 },
        basement_floor: { floor_id: "basement_floor", name: "Basement", level: -1 },
      },
      areas: {
        kitchen: {
          area_id: "kitchen",
          name: "Kitchen",
          floor_id: "first_floor",
          icon: "mdi:stove",
        },
        living_room: { area_id: "living_room", name: "Living Room", floor_id: "first_floor" },
        empty_bath: { area_id: "empty_bath", name: "Empty Bath", floor_id: "first_floor" },
        basement_main: {
          area_id: "basement_main",
          name: "Basement Main",
          floor_id: "basement_floor",
        },
      },
      entities: {
        "sensor.fridge_power": { area_id: "kitchen" },
        "sensor.tv_power": { area_id: "living_room" },
        "sensor.water_heater_power": { area_id: "basement_main" },
        "sensor.hall_light_power": { area_id: "unselected_hall" },
      },
      states: {
        "sensor.grid_power": { state: "500", attributes: { unit_of_measurement: "W" } },
        "sensor.fridge_power": { state: "120", attributes: { unit_of_measurement: "W" } },
        "sensor.tv_power": { state: "80", attributes: { unit_of_measurement: "W" } },
        "sensor.water_heater_power": { state: "250", attributes: { unit_of_measurement: "W" } },
        "sensor.hall_light_power": { state: "50", attributes: { unit_of_measurement: "W" } },
      },
      localize: (k: string) => k,
      locale: { language: "en" },
    } as any;

    const baseEntities = {
      grid: { entity: "sensor.grid_power" },
      individual: [
        { entity: "sensor.fridge_power", name: "Fridge" },
        { entity: "sensor.tv_power", name: "TV" },
        { entity: "sensor.water_heater_power", name: "Water Heater" },
        { entity: "sensor.hall_light_power", name: "Hall Light" },
      ],
    };

    // 1. Rooms only (floors off), hide_empty: true hides empty_bath
    const roomsOnlyCard = new PowerFlowCardPlus() as any;
    roomsOnlyCard.hass = hass;
    roomsOnlyCard._width = 900;
    roomsOnlyCard.setConfig({
      type: "custom:power-flow-card-extended",
      entities: {
        ...baseEntities,
        rooms: {
          enable: true,
          hide_empty: true,
          selected_rooms: ["kitchen", "living_room", "empty_bath"],
        },
      },
    });
    const rData = (roomsOnlyCard._renderData = roomsOnlyCard._computeRenderData());
    expect(rData.floorGroups).toHaveLength(0);
    expect(rData.roomGroups.map((r: any) => r.id)).toEqual(["kitchen", "living_room", "__other__"]);
    const rDom = document.createElement("div");
    render(roomsOnlyCard.render(), rDom);
    expect(rDom.querySelectorAll(".circle-container.room-node")).toHaveLength(3);
    expect(rDom.querySelector("#room-flow-0")).not.toBeNull();

    // 2. Both Floors + Rooms (2-tier), plus vertical layout check
    for (const layoutMode of ["left-to-right", "top-to-bottom"] as const) {
      const twoTierCard = new PowerFlowCardPlus() as any;
      twoTierCard.hass = hass;
      twoTierCard._width = 1000;
      twoTierCard.setConfig({
        type: "custom:power-flow-card-extended",
        layout: layoutMode,
        entities: {
          ...baseEntities,
          floors: {
            enable: true,
            selected_floors: ["first_floor", "basement_floor"],
          },
          rooms: {
            enable: true,
            hide_empty: true,
            selected_rooms: ["kitchen", "living_room", "basement_main", "empty_bath"],
          },
        },
      });
      const tData = (twoTierCard._renderData = twoTierCard._computeRenderData());
      expect(tData.floorGroups).toHaveLength(3); // first_floor, basement_floor, __other__
      expect(tData.roomGroups.map((r: any) => r.id)).toEqual([
        "kitchen",
        "living_room",
        "basement_main",
        "__other__:__other__",
      ]);
      const tDom = document.createElement("div");
      render(twoTierCard.render(), tDom);
      expect(tDom.querySelectorAll(".circle-container.floor-node")).toHaveLength(3);
      expect(tDom.querySelectorAll(".circle-container.room-node")).toHaveLength(4);
      if (layoutMode === "left-to-right") {
        expect(tDom.querySelector("#floor-flow-0")).not.toBeNull();
        expect(tDom.querySelector("#room-flow-0")).not.toBeNull();
      } else {
        expect(tDom.querySelector("#v-floor-0-1000")).not.toBeNull();
        expect(tDom.querySelector("#v-room-0-1000")).not.toBeNull();
      }
    }
  });

  test("renders layout: tree with Floors-only, Rooms-only, Floors + Rooms, and ungrouped fallback", () => {
    const hass = {
      floors: {
        first_floor: { floor_id: "first_floor", name: "First Floor", level: 0 },
        basement_floor: { floor_id: "basement_floor", name: "Basement", level: -1 },
      },
      areas: {
        kitchen: { area_id: "kitchen", name: "Kitchen", floor_id: "first_floor" },
        living_room: { area_id: "living_room", name: "Living Room", floor_id: "first_floor" },
        basement_main: {
          area_id: "basement_main",
          name: "Basement Main",
          floor_id: "basement_floor",
        },
      },
      entities: {
        "sensor.fridge_power": { area_id: "kitchen" },
        "sensor.tv_power": { area_id: "living_room" },
        "sensor.water_heater_power": { area_id: "basement_main" },
      },
      states: {
        "sensor.grid_power": { state: "450", attributes: { unit_of_measurement: "W" } },
        "sensor.fridge_power": { state: "120", attributes: { unit_of_measurement: "W" } },
        "sensor.tv_power": { state: "80", attributes: { unit_of_measurement: "W" } },
        "sensor.water_heater_power": { state: "250", attributes: { unit_of_measurement: "W" } },
      },
      localize: (k: string) => k,
      locale: { language: "en" },
    } as any;

    const baseEntities = {
      grid: { entity: "sensor.grid_power" },
      individual: [
        { entity: "sensor.fridge_power", name: "Fridge" },
        { entity: "sensor.tv_power", name: "TV" },
        { entity: "sensor.water_heater_power", name: "Water Heater" },
      ],
    };

    // 1. Floors-only tree
    const floorsCard = new PowerFlowCardPlus() as any;
    floorsCard.hass = hass;
    floorsCard._width = 900;
    floorsCard.setConfig({
      type: "custom:power-flow-card-extended",
      layout: "tree",
      entities: {
        ...baseEntities,
        floors: { enable: true, selected_floors: ["first_floor", "basement_floor"] },
      },
    });
    floorsCard._renderData = floorsCard._computeRenderData();
    const fDom = document.createElement("div");
    render(floorsCard.render(), fDom);
    expect(fDom.querySelectorAll(".vertical-wrapper .circle-container.floor-node")).toHaveLength(2);
    expect(fDom.querySelectorAll(".vertical-wrapper .circle-container.room-node")).toHaveLength(0);
    expect(fDom.querySelectorAll("path[id^='t-floor-']").length).toBe(2);
    expect(fDom.querySelectorAll("path[id^='t-individual-']").length).toBe(3);

    // 2. Rooms-only tree
    const roomsCard = new PowerFlowCardPlus() as any;
    roomsCard.hass = hass;
    roomsCard._width = 900;
    roomsCard.setConfig({
      type: "custom:power-flow-card-extended",
      layout: "tree",
      entities: {
        ...baseEntities,
        rooms: {
          enable: true,
          selected_rooms: ["kitchen", "living_room", "basement_main"],
        },
      },
    });
    roomsCard._renderData = roomsCard._computeRenderData();
    const rDom = document.createElement("div");
    render(roomsCard.render(), rDom);
    expect(rDom.querySelectorAll(".vertical-wrapper .circle-container.floor-node")).toHaveLength(0);
    expect(rDom.querySelectorAll(".vertical-wrapper .circle-container.room-node")).toHaveLength(3);
    expect(rDom.querySelectorAll("path[id^='t-room-']").length).toBe(3);
    expect(rDom.querySelectorAll("path[id^='t-individual-']").length).toBe(3);

    // 3. 2-tier Floors + Rooms tree
    const bothCard = new PowerFlowCardPlus() as any;
    bothCard.hass = hass;
    bothCard._width = 1100;
    bothCard.setConfig({
      type: "custom:power-flow-card-extended",
      layout: "tree",
      entities: {
        ...baseEntities,
        floors: { enable: true, selected_floors: ["first_floor", "basement_floor"] },
        rooms: {
          enable: true,
          selected_rooms: ["kitchen", "living_room", "basement_main"],
        },
      },
    });
    bothCard._renderData = bothCard._computeRenderData();
    const bDom = document.createElement("div");
    render(bothCard.render(), bDom);
    expect(bDom.querySelectorAll(".vertical-wrapper .circle-container.floor-node")).toHaveLength(2);
    expect(bDom.querySelectorAll(".vertical-wrapper .circle-container.room-node")).toHaveLength(3);
    expect(bDom.querySelectorAll("path[id^='t-floor-']").length).toBe(2);
    expect(bDom.querySelectorAll("path[id^='t-room-']").length).toBe(3);
    expect(bDom.querySelectorAll("path[id^='t-individual-']").length).toBe(3);

    // 4. Ungrouped fallback delegates cleanly to vertical layout
    const fallbackCard = new PowerFlowCardPlus() as any;
    fallbackCard.hass = hass;
    fallbackCard._width = 600;
    fallbackCard.setConfig({
      type: "custom:power-flow-card-extended",
      layout: "tree",
      entities: baseEntities,
    });
    fallbackCard._renderData = fallbackCard._computeRenderData();
    const uDom = document.createElement("div");
    render(fallbackCard.render(), uDom);
    expect(uDom.querySelector("path[id^='v-individual-']")).not.toBeNull();
    expect(uDom.querySelector("path[id^='t-individual-']")).toBeNull();
  });

  test("renders optional quick controls bar when show_controls is true and toggles layout, floors, and rooms", async () => {
    const hass = {
      floors: {
        first_floor: { floor_id: "first_floor", name: "First Floor", level: 0 },
        basement_floor: { floor_id: "basement_floor", name: "Basement", level: -1 },
      },
      areas: {
        kitchen: { area_id: "kitchen", name: "Kitchen", floor_id: "first_floor" },
        basement_main: {
          area_id: "basement_main",
          name: "Basement Main",
          floor_id: "basement_floor",
        },
      },
      entities: {
        "sensor.fridge_power": { area_id: "kitchen" },
        "sensor.water_heater_power": { area_id: "basement_main" },
      },
      states: {
        "sensor.grid_power": { state: "370", attributes: { unit_of_measurement: "W" } },
        "sensor.fridge_power": { state: "120", attributes: { unit_of_measurement: "W" } },
        "sensor.water_heater_power": { state: "250", attributes: { unit_of_measurement: "W" } },
      },
      localize: (k: string) => k,
      locale: { language: "en" },
    } as any;

    const baseConfig = {
      type: "custom:power-flow-card-extended",
      entities: {
        grid: { entity: "sensor.grid_power" },
        individual: [
          { entity: "sensor.fridge_power", name: "Fridge" },
          { entity: "sensor.water_heater_power", name: "Water Heater" },
        ],
      },
    };

    // 1. Setting show_controls: false hides the bar
    const hiddenCard = new PowerFlowCardPlus() as any;
    hiddenCard.hass = hass;
    hiddenCard._width = 800;
    hiddenCard.setConfig({ ...baseConfig, show_controls: false });
    document.body.appendChild(hiddenCard);
    await hiddenCard.updateComplete;
    expect(hiddenCard.shadowRoot?.querySelector(".pfc-controls-bar")).toBeNull();
    hiddenCard.remove();

    // 2. Omitting show_controls shows the bar by default and allows live orientation, floor, and room toggling
    const card = new PowerFlowCardPlus() as any;
    card.hass = hass;
    card._width = 900;
    card.setConfig(baseConfig);
    document.body.appendChild(card);
    await card.updateComplete;

    expect(card.shadowRoot?.querySelector(".pfc-controls-bar")).not.toBeNull();
    expect(card.shadowRoot?.querySelector(".compact-flow-canvas")).not.toBeNull();

    // Switch orientation to top-to-bottom
    const tbBtn = card.shadowRoot?.querySelector(
      'button[data-layout="top-to-bottom"]'
    ) as HTMLButtonElement;
    tbBtn.click();
    await card.updateComplete;
    expect(card.shadowRoot?.querySelector(".vertical-wrapper")).not.toBeNull();
    expect(card.shadowRoot?.querySelector("path[id^='v-individual-']")).not.toBeNull();

    // Toggle Floors on (falls back to all HA floors when entities.floors is omitted)
    const floorsBtn = card.shadowRoot?.querySelector(
      'button[data-control="floors"]'
    ) as HTMLButtonElement;
    floorsBtn.click();
    await card.updateComplete;
    expect(card.shadowRoot?.querySelectorAll(".circle-container.floor-node")).toHaveLength(2);

    // Toggle Rooms on alongside Floors, and switch orientation to tree
    const roomsBtn = card.shadowRoot?.querySelector(
      'button[data-control="rooms"]'
    ) as HTMLButtonElement;
    roomsBtn.click();
    const treeBtn = card.shadowRoot?.querySelector(
      'button[data-layout="tree"]'
    ) as HTMLButtonElement;
    treeBtn.click();
    await card.updateComplete;
    expect(card.shadowRoot?.querySelectorAll(".circle-container.floor-node")).toHaveLength(2);
    expect(card.shadowRoot?.querySelectorAll(".circle-container.room-node")).toHaveLength(2);
    expect(card.shadowRoot?.querySelector("path[id^='t-floor-']")).not.toBeNull();
    expect(card.shadowRoot?.querySelector("path[id^='t-room-']")).not.toBeNull();

    // Toggle Zoom off/on and drag zoom slider
    const zoomBtn = card.shadowRoot?.querySelector(
      'button[data-control="zoom"]'
    ) as HTMLButtonElement;
    const zoomSlider = card.shadowRoot?.querySelector(
      'input[data-control="zoom-slider"]'
    ) as HTMLInputElement;
    expect(zoomBtn.getAttribute("aria-pressed")).toBe("true");
    zoomBtn.click();
    await card.updateComplete;
    expect(zoomBtn.getAttribute("aria-pressed")).toBe("false");
    expect(card.shadowRoot?.querySelector(".pfc-zoom-value")?.textContent).toBe("100%");
    expect(card._lastRenderedScale).toBe(1);

    zoomBtn.click();
    await card.updateComplete;
    expect(zoomBtn.getAttribute("aria-pressed")).toBe("true");
    expect(card.shadowRoot?.querySelector(".pfc-zoom-value")?.textContent).toBe("Auto");

    zoomSlider.value = "75";
    zoomSlider.dispatchEvent(new Event("input"));
    await card.updateComplete;
    expect(card._cardScaleOverride).toBe(75);
    expect(card.shadowRoot?.querySelector(".pfc-zoom-value")?.textContent).toBe("75%");
    expect(
      (card.shadowRoot?.querySelector(".vertical-stage") as HTMLElement | null)?.getAttribute(
        "style"
      )
    ).toContain("scale(0.75)");

    // Changing YAML config resets matching runtime overrides
    card.setConfig({
      ...baseConfig,
      show_controls: true,
      layout: "left-to-right",
      scale_to_fit: false,
      card_scale: 90,
      entities: {
        ...baseConfig.entities,
        floors: { enable: false },
      },
    });
    await card.updateComplete;
    expect(card._layoutOverride).toBeUndefined();
    expect(card._floorsEnabledOverride).toBeUndefined();
    expect(card._scaleToFitOverride).toBeUndefined();
    expect(card._cardScaleOverride).toBeUndefined();
    card.remove();
  });
});
