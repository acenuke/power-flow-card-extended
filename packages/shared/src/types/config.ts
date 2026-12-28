import {
  type BaseConfigEntity,
  type ComboEntity,
  type GridPowerOutage,
  type IndividualDeviceType,
  type LovelaceCardConfig,
  type SecondaryInfoType,
} from "./type";

export type DisplayZeroLinesMode = "show" | "grey_out" | "transparency" | "hide" | "custom";

interface mainConfigOptions {
  glow_master_toggle?: boolean;
  enable_glow_master?: boolean;
  enable_state_animations_master?: boolean;
  enable_liquid_splines_master?: boolean;
  glow_low_threshold?: number;
  glow_high_threshold?: number;
  glow_low_color?: string;
  glow_high_color?: string;
  dashboard_link?: string;
  dashboard_link_label?: string;
  second_dashboard_link?: string;
  second_dashboard_link_label?: string;
  min_flow_rate: number;
  max_flow_rate: number;
  clickable_entities: boolean;
  max_expected_power: number;
  min_expected_power: number;
  use_new_flow_rate_model?: boolean;
  base_decimals: number;
  kilo_decimals: number;
  kilo_threshold: number;
  mega_decimals: number;
  mega_threshold: number;
  full_size?: boolean;
  style_ha_card?: any;
  style_card_content?: any;
  disable_dots?: boolean;
  no_labels?: boolean;
  display_zero_lines?: {
    mode?: DisplayZeroLinesMode;
    transparency?: number;
    grey_color?: string | number[];
  };
  sort_individual_devices?: boolean;
  allow_layout_break?: boolean;
  layout?: "left-to-right" | "top-to-bottom" | "tree" | "horizontal" | "vertical";
  show_controls?: boolean;
  scale_to_fit?: boolean;
  card_scale?: number;
  max_devices_per_row?: number;
  /* LEGACY - JUST TO AVOID ERRORS */
  w_threshold?: number;
  w_decimals?: number;
  kw_decimals?: number;
  wh_threshold?: number;
  wh_kwh_threshold?: number;
  wh_decimals?: number;
  kwh_decimals?: number;
  mwh_decimals?: number;
}

export type PowerFlowConfigEntities = Omit<ConfigEntities, "grid"> & {
  grid?: Grid | Grid[];
};

export interface FlowCardPlusConfig extends LovelaceCardConfig, mainConfigOptions {
  entities: ConfigEntities | PowerFlowConfigEntities;
}

export interface PowerFlowCardPlusConfig extends LovelaceCardConfig, mainConfigOptions {
  entities: PowerFlowConfigEntities;
}

export interface EnergyFlowCardPlusConfig extends LovelaceCardConfig, mainConfigOptions {
  entities: ConfigEntities;
  collection_key?: string;
}

export type IndividualField = IndividualDeviceType[];

interface Battery extends BaseConfigEntity {
  enable_glow?: boolean;
  state_of_charge?: string;
  state_of_charge_unit?: string;
  state_of_charge_unit_white_space?: boolean;
  state_of_charge_decimals?: number;
  show_state_of_charge?: boolean;
  display_zero?: boolean;
  color_state_of_charge_value?: "no_color" | "color_dynamically" | "production" | "consumption";
  color_circle: "color_dynamically" | "production" | "consumption";
  color_value?: boolean;
  color?: ComboEntity;
}

export interface Grid extends BaseConfigEntity {
  enable_glow?: boolean;
  power_outage: GridPowerOutage;
  secondary_info?: SecondaryInfoType;
  display_zero?: boolean;
  color_circle: "color_dynamically" | "production" | "consumption";
  color_value?: boolean;
  color?: ComboEntity;
}

interface Solar extends BaseConfigEntity {
  enable_glow?: boolean;
  entity: string;
  color?: any;
  color_icon?: boolean;
  color_value?: boolean;
  color_label?: boolean;
  secondary_info?: SecondaryInfoType & {
    sum_total?: boolean;
  };
  display_zero?: boolean;
  display_zero_state?: boolean;
}

interface Home extends BaseConfigEntity {
  enable_glow?: boolean;
  entity: string;
  override_state?: boolean;
  color_icon?: boolean | "solar" | "grid" | "battery";
  color_value?: boolean | "solar" | "grid" | "battery";
  subtract_individual?: boolean;
  secondary_info?: SecondaryInfoType;
  circle_animation?: boolean;
  show_non_fossil_color?: boolean;
  hide?: boolean;
}

interface FossilFuelPercentage extends BaseConfigEntity {
  enable_glow?: boolean;
  entity: string;
  color?: string;
  state_type?: "percentage" | "power";
  color_icon?: boolean;
  display_zero?: boolean;
  display_zero_state?: boolean;
  display_zero_tolerance?: number;
  color_value?: boolean;
  color_label?: boolean;
  unit_white_space?: boolean;
  calculate_flow_rate?: boolean | number;
  secondary_info: SecondaryInfoType;
}

export interface FloorOverrideConfig {
  entity?: string;
  name?: string;
  icon?: string;
  color?: string;
}

export interface FloorsConfig {
  enable?: boolean;
  selected_floors?: string[];
  show_other?: boolean;
  other_name?: string;
  other_icon?: string;
  other_color?: string;
  other_entity?: string;
  overrides?: Record<string, FloorOverrideConfig>;
}

export interface RoomOverrideConfig {
  entity?: string;
  name?: string;
  icon?: string;
  color?: string;
}

export interface RoomsConfig {
  enable?: boolean;
  selected_rooms?: string[];
  hide_empty?: boolean;
  show_other?: boolean;
  other_name?: string;
  other_icon?: string;
  other_color?: string;
  other_entity?: string;
  overrides?: Record<string, RoomOverrideConfig>;
}

export type ConfigEntities = {
  battery?: Battery;
  grid?: Grid;
  solar?: Solar;
  home?: Home;
  fossil_fuel_percentage?: FossilFuelPercentage;
  individual?: IndividualField;
  individual1?: IndividualField;
  individual2?: IndividualField;
  floors?: FloorsConfig;
  rooms?: RoomsConfig;
  individual_auto_discovery?: {
    enable?: boolean;
    refresh_interval?: number;
    max_devices?: number;
    auto_fit_devices?: boolean;
    display_zero?: boolean;
    min_power?: number;
    include?: string | string[];
    exclude?: string | string[];
    exclude_keywords?: string | string[];
    include_rooms?: string | string[];
    exclude_rooms?: string | string[];
    include_device_classes?: string | string[];
    exclude_device_classes?: string | string[];
    custom_icons?: Record<string, string>;
    custom_colors?: Record<string, string>;
    strip_patterns?: string | string[] | Record<string, unknown>;
    rename_rules?: Record<string, string>;
    enable_glow?: boolean;
    enable_animations?: boolean;
    glow_low_threshold?: number;
    glow_high_threshold?: number;
    glow_low_color?: string;
    glow_high_color?: string;
  };
};

export type ConfigEntity =
  | Battery
  | Grid
  | Solar
  | Home
  | FossilFuelPercentage
  | IndividualDeviceType;
