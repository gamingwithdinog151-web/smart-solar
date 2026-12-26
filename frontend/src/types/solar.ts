export interface PeriodResult {
  period: string;
  generation_kwh: number;
  demand_kwh: number;
  net_kwh: number;
  surplus_kwh: number;
  deficit_kwh: number;
  status: string;
  energy_stored_kwh: number;
  energy_withdrawn_kwh: number;
  demand_supplied_by_battery_kwh: number;
  curtailed_kwh: number;
  shortage_kwh: number;
  battery_charge_after_kwh: number;
  battery_charge_before_kwh?: number;
  charging_input_kwh?: number;
  charging_loss_kwh?: number;
  discharging_loss_kwh?: number;
  battery_soc_after_pct?: number;
}

export interface Recommendation {
  type: "shortage" | "overflow" | "optimal" | "low_soc" | string;
  title: string;
  detail: string;
}

export interface LinearAlgebraStats {
  matrix_shape: [number, number];
  num_panels: number;
  num_periods: number;
  rank: number;
  frobenius_norm: number;
  dot_product_balance: number;
  mean_generation_per_period: number;
  peak_generation: number;
  peak_demand: number;
}

export interface DerivedMetrics {
  self_sufficiency_pct: number;
  direct_solar_used_kwh: number;
  battery_delivered_kwh: number;
  total_charging_loss_kwh?: number;
  total_discharging_loss_kwh?: number;
  co2_saved_kg: number;
  cost_saved_usd: number;
  final_soc_pct: number;
  eco_mode: boolean;
}

export interface SimulationResponse {
  solar_matrix: number[][];
  generation_vector: number[];
  demand_vector: number[];
  net_energy_vector: number[];
  surplus_vector: number[];
  deficit_vector: number[];
  panel_totals: number[];
  total_generation_kwh: number;
  total_demand_kwh: number;
  initial_charge_kwh: number;
  final_charge_kwh: number;
  total_stored_kwh: number;
  total_curtailed_kwh: number;
  total_shortage_kwh: number;
  battery_capacity_kwh: number;
  periods: PeriodResult[];
  linear_algebra: LinearAlgebraStats;
  metrics: DerivedMetrics;
  recommendations?: Recommendation[];
}

export interface SimulationParams {
  solar_matrix: number[][];
  demand_vector: number[];
  battery_capacity: number;
  initial_charge: number;
  charge_efficiency: number;
  discharge_efficiency: number;
  period_labels?: string[];
  eco_mode?: boolean;
}

export interface PresetScenario {
  id: string;
  name: string;
  subtitle: string;
  solar_matrix: number[][];
  demand_vector: number[];
  battery_capacity: number;
  initial_charge: number;
  charge_efficiency: number;
  discharge_efficiency: number;
}

export interface DefaultsResponse {
  period_labels: string[];
  default_params: SimulationParams;
  presets: PresetScenario[];
  simulation: SimulationResponse;
}

export type ActiveTab =
  | "overview"
  | "howitworks"
  | "formulas"
  | "demo"
  | "twin3d"
  | "algebra"
  | "flow"
  | "battery";
