import type {
  DefaultsResponse,
  PeriodResult,
  PresetScenario,
  SimulationParams,
  SimulationResponse,
} from "../types/solar";

export const PERIOD_LABELS = ["Morning", "Afternoon", "Evening"];

export const DEFAULT_SOLAR_MATRIX: number[][] = [
  [1.0, 3.0, 0.0],
  [1.0, 3.0, 0.0],
  [0.0, 2.0, 0.0],
];

export const DEFAULT_DEMAND_VECTOR: number[] = [1.0, 3.0, 4.0];

export const DEFAULT_PARAMS: SimulationParams = {
  solar_matrix: DEFAULT_SOLAR_MATRIX,
  demand_vector: DEFAULT_DEMAND_VECTOR,
  battery_capacity: 5.0,
  initial_charge: 2.0,
  charge_efficiency: 0.9,
  discharge_efficiency: 0.9,
  period_labels: PERIOD_LABELS,
  eco_mode: false,
};

export const FALLBACK_PRESETS: PresetScenario[] = [
  {
    id: "default",
    name: "Standard Sunny Day",
    subtitle: "LG-15 reference matrix (3 panels × 3 periods)",
    solar_matrix: DEFAULT_SOLAR_MATRIX,
    demand_vector: DEFAULT_DEMAND_VECTOR,
    battery_capacity: 5.0,
    initial_charge: 2.0,
    charge_efficiency: 0.9,
    discharge_efficiency: 0.9,
  },
  {
    id: "peak_deficit",
    name: "Evening Peak Deficit",
    subtitle: "High night load exceeding stored battery reserves",
    solar_matrix: [
      [1.0, 2.0, 0.0],
      [0.5, 2.5, 0.0],
      [0.5, 1.5, 0.0],
    ],
    demand_vector: [2.0, 3.0, 7.5],
    battery_capacity: 5.0,
    initial_charge: 1.5,
    charge_efficiency: 0.9,
    discharge_efficiency: 0.9,
  },
  {
    id: "overflow",
    name: "High-Irradiance Overflow",
    subtitle: "Summer peak causing battery saturation & curtailment",
    solar_matrix: [
      [2.5, 4.5, 0.5],
      [2.0, 4.0, 0.5],
      [2.0, 3.5, 0.0],
    ],
    demand_vector: [1.5, 2.5, 2.0],
    battery_capacity: 6.0,
    initial_charge: 3.0,
    charge_efficiency: 0.92,
    discharge_efficiency: 0.92,
  },
  {
    id: "ev_campus",
    name: "EV & Campus Microgrid",
    subtitle: "Expanded 5-panel array powering EV charging loads",
    solar_matrix: [
      [1.8, 3.6, 0.2],
      [1.6, 3.4, 0.1],
      [1.5, 3.2, 0.2],
      [1.2, 2.8, 0.0],
      [1.4, 3.0, 0.1],
    ],
    demand_vector: [4.5, 9.0, 8.5],
    battery_capacity: 12.0,
    initial_charge: 4.5,
    charge_efficiency: 0.94,
    discharge_efficiency: 0.93,
  },
  {
    id: "cloudy",
    name: "Overcast Monsoon",
    subtitle: "Low irradiance requiring battery discharge support",
    solar_matrix: [
      [0.4, 1.1, 0.0],
      [0.3, 0.9, 0.0],
      [0.3, 1.0, 0.0],
    ],
    demand_vector: [1.2, 2.5, 3.2],
    battery_capacity: 5.0,
    initial_charge: 3.5,
    charge_efficiency: 0.88,
    discharge_efficiency: 0.88,
  },
];

const round4 = (n: number) => Math.round(n * 10000) / 10000;

/** Client-side fallback mirror of solar.py so UI remains functional offline. */
export function simulateLocally(params: SimulationParams): SimulationResponse {
  const S = params.solar_matrix;
  const D = params.demand_vector;
  const rows = S.length;
  const cols = D.length;
  const labels = params.period_labels?.length === cols ? params.period_labels : PERIOD_LABELS;
  const cap = Math.max(0.5, params.battery_capacity);
  const etaC = Math.min(1, Math.max(0.01, params.charge_efficiency));
  const etaD = Math.min(1, Math.max(0.01, params.discharge_efficiency));
  let charge = Math.min(cap, Math.max(0, params.initial_charge));

  const G = Array.from({ length: cols }, (_, j) => S.reduce((sum, row) => sum + (row[j] ?? 0), 0));
  const N = G.map((g, j) => g - D[j]);
  const surplus = N.map((n) => Math.max(n, 0));
  const deficit = N.map((n) => Math.max(-n, 0));
  const panelTotals = S.map((row) => round4(row.reduce((a, b) => a + b, 0)));

  let totalStored = 0;
  let totalCurtailed = 0;
  let totalShortage = 0;
  let batteryDelivered = 0;
  let totalChargingLoss = 0;
  let totalDischargingLoss = 0;

  const periods: PeriodResult[] = labels.map((label, j) => {
    const genJ = G[j];
    const demJ = D[j];
    const netJ = N[j];
    const surpJ = surplus[j];
    const defJ = deficit[j];
    const chargeBefore = charge;

    let stored = 0;
    let withdrawn = 0;
    let delivered = 0;
    let curtailed = 0;
    let shortage = 0;
    let chargingInput = 0;
    let chargingLoss = 0;
    let dischargingLoss = 0;
    let status = "Balanced";

    if (netJ > 0) {
      const avail = cap - charge;
      stored = Math.min(avail, surpJ * etaC);
      chargingInput = stored > 0 ? stored / etaC : 0;
      chargingLoss = Math.max(0, chargingInput - stored);
      curtailed = Math.max(0, surpJ - chargingInput);
      charge += stored;
      totalStored += stored;
      totalCurtailed += curtailed;
      totalChargingLoss += chargingLoss;
      status = Math.abs(charge - cap) < 1e-6 ? "Charging (Full)" : "Charging";
    } else if (netJ < 0) {
      const maxDeliv = charge * etaD;
      delivered = Math.min(defJ, maxDeliv);
      withdrawn = delivered > 0 ? delivered / etaD : 0;
      dischargingLoss = Math.max(0, withdrawn - delivered);
      shortage = Math.max(0, defJ - delivered);
      charge = Math.max(0, charge - withdrawn);
      totalShortage += shortage;
      batteryDelivered += delivered;
      totalDischargingLoss += dischargingLoss;
      status = shortage > 1e-9 ? "Shortage (Battery Empty)" : "Discharging";
    }

    const socAfter = cap > 0 ? Math.round((charge / cap) * 1000) / 10 : 0;

    return {
      period: label,
      generation_kwh: round4(genJ),
      demand_kwh: round4(demJ),
      net_kwh: round4(netJ),
      surplus_kwh: round4(surpJ),
      deficit_kwh: round4(defJ),
      status,
      energy_stored_kwh: round4(stored),
      energy_withdrawn_kwh: round4(withdrawn),
      demand_supplied_by_battery_kwh: round4(delivered),
      curtailed_kwh: round4(curtailed),
      shortage_kwh: round4(shortage),
      battery_charge_after_kwh: round4(charge),
      battery_charge_before_kwh: round4(chargeBefore),
      charging_input_kwh: round4(chargingInput),
      charging_loss_kwh: round4(chargingLoss),
      discharging_loss_kwh: round4(dischargingLoss),
      battery_soc_after_pct: socAfter,
    };
  });

  const totalGen = G.reduce((a, b) => a + b, 0);
  const totalDem = D.reduce((a, b) => a + b, 0);
  const directSolar = G.reduce((a, g, j) => a + Math.min(g, D[j]), 0);
  const frob = Math.sqrt(S.reduce((acc, r) => acc + r.reduce((s, v) => s + v * v, 0), 0));
  const eco = Boolean(params.eco_mode);
  const finalSocPct = cap > 0 ? Math.round((charge / cap) * 1000) / 10 : 0;

  const recommendations = [];
  if (totalShortage > 1e-6) {
    recommendations.push({
      type: "shortage",
      title: "Address Unmet Evening Demand",
      detail: `Unmet demand is ${totalShortage.toFixed(2)} kWh. Add solar panels or increase battery capacity / initial charge.`,
    });
  }
  if (totalCurtailed > 1e-6) {
    recommendations.push({
      type: "overflow",
      title: "Reduce Unused (Curtailed) Solar Energy",
      detail: `${totalCurtailed.toFixed(2)} kWh of surplus solar energy exceeded the ${cap.toFixed(1)} kWh battery limit. Increase capacity or shift loads.`,
    });
  }
  if (totalShortage <= 1e-6 && totalCurtailed <= 1e-6) {
    recommendations.push({
      type: "optimal",
      title: "Balanced Rule-Based Operation",
      detail: `All demand is satisfied with zero shortage and zero wasted solar energy. Final charge is ${charge.toFixed(2)} kWh (${finalSocPct.toFixed(1)}%).`,
    });
  }
  if (finalSocPct < 20) {
    recommendations.push({
      type: "low_soc",
      title: "Low End-of-Day Battery Reserve",
      detail: `Ending charge is ${finalSocPct.toFixed(1)}%. Maintain a higher initial reserve for backup reliability.`,
    });
  }

  return {
    solar_matrix: S,
    generation_vector: G.map(round4),
    demand_vector: D.map(round4),
    net_energy_vector: N.map(round4),
    surplus_vector: surplus.map(round4),
    deficit_vector: deficit.map(round4),
    panel_totals: panelTotals,
    total_generation_kwh: round4(totalGen),
    total_demand_kwh: round4(totalDem),
    initial_charge_kwh: round4(Math.min(cap, Math.max(0, params.initial_charge))),
    final_charge_kwh: round4(charge),
    total_stored_kwh: round4(totalStored),
    total_curtailed_kwh: round4(totalCurtailed),
    total_shortage_kwh: round4(totalShortage),
    battery_capacity_kwh: round4(cap),
    periods,
    linear_algebra: {
      matrix_shape: [rows, cols],
      num_panels: rows,
      num_periods: cols,
      rank: Math.min(rows, cols),
      frobenius_norm: round4(frob),
      dot_product_balance: round4(N.reduce((a, b) => a + b, 0)),
      mean_generation_per_period: round4(totalGen / cols),
      peak_generation: round4(Math.max(...G)),
      peak_demand: round4(Math.max(...D)),
    },
    metrics: {
      self_sufficiency_pct: totalDem > 0 ? Math.round(Math.min(100, ((totalDem - totalShortage) / totalDem) * 100) * 10) / 10 : 100,
      direct_solar_used_kwh: round4(directSolar),
      battery_delivered_kwh: round4(batteryDelivered),
      total_charging_loss_kwh: round4(totalChargingLoss),
      total_discharging_loss_kwh: round4(totalDischargingLoss),
      co2_saved_kg: Math.round((directSolar + batteryDelivered) * 0.71 * 100) / 100,
      cost_saved_usd: Math.round((directSolar + batteryDelivered) * 0.14 * (eco ? 1.08 : 1) * 100) / 100,
      final_soc_pct: finalSocPct,
      eco_mode: eco,
    },
    recommendations,
  };
}

export async function fetchDefaults(): Promise<{ data: DefaultsResponse; online: boolean }> {
  try {
    const res = await fetch("/api/defaults");
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = (await res.json()) as DefaultsResponse;
    return { data, online: true };
  } catch {
    return {
      online: false,
      data: {
        period_labels: PERIOD_LABELS,
        default_params: DEFAULT_PARAMS,
        presets: FALLBACK_PRESETS,
        simulation: simulateLocally(DEFAULT_PARAMS),
      },
    };
  }
}

export async function runSimulation(
  params: SimulationParams,
): Promise<{ data: SimulationResponse; online: boolean }> {
  try {
    const res = await fetch("/api/simulate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(params),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = (await res.json()) as SimulationResponse;
    return { data, online: true };
  } catch {
    return { data: simulateLocally(params), online: false };
  }
}
