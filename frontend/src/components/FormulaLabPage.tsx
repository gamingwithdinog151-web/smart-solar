import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown, BookOpen, Calculator } from "lucide-react";
import type { SimulationParams, SimulationResponse } from "../types/solar";
import { MathTex } from "./MathTex";

interface FormulaLabPageProps {
  params: SimulationParams;
  sim: SimulationResponse;
}

type Category = "All" | "Linear Algebra" | "Energy Balance" | "Battery Model" | "Losses & KPIs";

interface FormulaEntry {
  id: string;
  category: Exclude<Category, "All">;
  name: string;
  equationTex: string;
  variables: string;
  purpose: string;
  inputsText: string;
  substitutionTex: string;
  resultText: string;
  simpleEnglish: string;
  application: string;
}

const fmt = (v: number) => (Number.isInteger(v) ? v.toString() : v.toFixed(2));

export function FormulaLabPage({ params, sim }: FormulaLabPageProps) {
  const [category, setCategory] = useState<Category>("All");
  const [expandedId, setExpandedId] = useState<string>("mat-mul");

  const S = sim.solar_matrix;
  const m = S.length;
  const n = sim.generation_vector.length;
  const G = sim.generation_vector;
  const D = sim.demand_vector;
  const N = sim.net_energy_vector;
  const cap = sim.battery_capacity_kwh;
  const etaC = params.charge_efficiency;
  const etaD = params.discharge_efficiency;

  const matrixLatex = `\\begin{bmatrix}${S.map((r) => r.map(fmt).join(" & ")).join(" \\\\ ")}\\end{bmatrix}`;
  const onesLatex = `\\begin{bmatrix}${Array(m).fill("1").join(" & ")}\\end{bmatrix}`;
  const colSumsExpr = G.map((_, j) => S.map((r) => fmt(r[j])).join("+")).join(",\\;");

  const p0 = sim.periods[0];
  const p1 = sim.periods[1] ?? sim.periods[0];
  const p2 = sim.periods[sim.periods.length - 1];

  const cBefore0 = p0.battery_charge_before_kwh ?? sim.initial_charge_kwh;
  const chargeIn0 = p0.charging_input_kwh ?? Math.max(0, p0.surplus_kwh - p0.curtailed_kwh);
  const chargeLoss0 = p0.charging_loss_kwh ?? Math.max(0, chargeIn0 - p0.energy_stored_kwh);
  const dischargeLossLast = p2.discharging_loss_kwh ?? Math.max(0, p2.energy_withdrawn_kwh - p2.demand_supplied_by_battery_kwh);
  const totalChargeLoss = sim.metrics.total_charging_loss_kwh ?? sim.periods.reduce((a, p) => a + (p.charging_loss_kwh ?? 0), 0);
  const totalDischargeLoss = sim.metrics.total_discharging_loss_kwh ?? sim.periods.reduce((a, p) => a + (p.discharging_loss_kwh ?? 0), 0);

  const formulas: FormulaEntry[] = [
    {
      id: "solar-matrix",
      category: "Linear Algebra",
      name: "1. Solar Generation Matrix",
      equationTex: "S = [S_{ij}]_{m \\times n}",
      variables: "i = panel index (1..m), j = time period index (1..n), Sᵢⱼ = energy from panel i during period j (kWh).",
      purpose: "Organizes every solar panel's energy output across time periods into a clean 2D grid for vectorized math.",
      inputsText: `${m} panels × ${n} periods`,
      substitutionTex: `S = ${matrixLatex}`,
      resultText: `${sim.total_generation_kwh.toFixed(2)} kWh total matrix sum`,
      simpleEnglish: "A table where each row is one solar panel and each column is a time of day.",
      application: "Scales effortlessly from 3 rooftop panels to 1,000 utility-scale solar farm arrays.",
    },
    {
      id: "matrix-dim",
      category: "Linear Algebra",
      name: "2. Matrix Dimensions",
      equationTex: "\\dim(S) = m \\times n",
      variables: "m = number of rows (solar panels), n = number of columns (time periods).",
      purpose: "Ensures compatibility before performing matrix multiplication or vector subtraction.",
      inputsText: `m = ${m} rows, n = ${n} columns`,
      substitutionTex: `\\dim(S) = ${m} \\times ${n}`,
      resultText: `${m * n} total data entries (Rank = ${sim.linear_algebra.rank})`,
      simpleEnglish: "Tells us how tall and wide our solar table is.",
      application: "Validates sensor arrays automatically before running NumPy computations.",
    },
    {
      id: "mat-mul",
      category: "Linear Algebra",
      name: "3. Matrix Multiplication (Total Generation)",
      equationTex: "G = \\mathbf{1}^T S",
      variables: "1ᵀ = row vector of ones (1×m), S = solar matrix (m×n), G = total generation row vector (1×n).",
      purpose: "Uses linear algebra matrix multiplication to sum all panels simultaneously for every period.",
      inputsText: `1ᵀ (1×${m}) multiplied by S (${m}×${n})`,
      substitutionTex: `G = ${onesLatex}${matrixLatex} = [${colSumsExpr}]`,
      resultText: `G = [${G.map(fmt).join(", ")}] kWh`,
      simpleEnglish: "Multiplying by a row of 1s adds up every column in one fast matrix step.",
      application: "Core operation in NumPy, MATLAB, and smart grid SCADA forecasting.",
    },
    {
      id: "col-sum",
      category: "Linear Algebra",
      name: "4. Column-Wise Summation",
      equationTex: "G_j = \\sum_{i=1}^{m} S_{ij}",
      variables: "Gⱼ = combined solar output in period j (kWh).",
      purpose: "Shows the exact algebraic equivalent of each column total inside 1ᵀS.",
      inputsText: `Columns j = 1..${n}`,
      substitutionTex: sim.periods.map((p, j) => `G_{${j + 1}} = ${S.map((r) => fmt(r[j])).join("+")} = ${fmt(p.generation_kwh)}`).join(", \\quad "),
      resultText: `Total = ${sim.total_generation_kwh.toFixed(2)} kWh`,
      simpleEnglish: "Add down each column (Morning, Afternoon, Evening) to get total solar power.",
      application: "Aggregates distributed rooftop generation into microgrid totals.",
    },
    {
      id: "demand-vec",
      category: "Linear Algebra",
      name: "5. Electricity Demand Vector",
      equationTex: "D = [D_1,\\; D_2,\\; \\dots,\\; D_n]",
      variables: "Dⱼ = electricity consumed by the house in period j (kWh).",
      purpose: "Stores load requirements in a vector matching the columns of G.",
      inputsText: `D = [${D.map(fmt).join(", ")}] kWh`,
      substitutionTex: `D = [${D.map(fmt).join(",\\;")}]`,
      resultText: `Total Demand ΣD = ${sim.total_demand_kwh.toFixed(2)} kWh`,
      simpleEnglish: "A simple list showing how much electricity the home needs during each part of the day.",
      application: "Models home appliances, EV chargers, HVAC, and campus building loads.",
    },
    {
      id: "vec-sub",
      category: "Linear Algebra",
      name: "6. Vector Subtraction",
      equationTex: "N = G - D",
      variables: "G = generation vector, D = demand vector, N = net energy balance vector.",
      purpose: "Instantly reveals surplus (> 0), deficit (< 0), or exact balance (= 0) for every period.",
      inputsText: `G = [${G.map(fmt).join(", ")}], D = [${D.map(fmt).join(", ")}]`,
      substitutionTex: `N = [${G.map((g, j) => `${fmt(g)}-${fmt(D[j])}`).join(",\\;")}] = [${N.map(fmt).join(",\\;")}]`,
      resultText: `N = [${N.map((v) => (v > 0 ? `+${fmt(v)}` : fmt(v))).join(", ")}] kWh`,
      simpleEnglish: "Subtract what you use from what you make. Positive means leftover; negative means shortage.",
      application: "Decides immediately when batteries should charge or discharge.",
    },
    {
      id: "net-balance",
      category: "Energy Balance",
      name: "7. Total Net Energy Balance",
      equationTex: "\\sum N = \\mathbf{1}^T (G - D)",
      variables: "1ᵀN = dot product summing net energy across all periods.",
      purpose: "Checks whether the system produced enough total energy over the full day.",
      inputsText: `N = [${N.map(fmt).join(", ")}]`,
      substitutionTex: `\\sum N = ${N.map((v) => (v < 0 ? `(${fmt(v)})` : fmt(v))).join("+")}`,
      resultText: `${sim.linear_algebra.dot_product_balance >= 0 ? "+" : ""}${sim.linear_algebra.dot_product_balance.toFixed(2)} kWh`,
      simpleEnglish: "Adds up all leftovers and shortages to see the whole day's overall balance.",
      application: "Used for daily grid export/import billing and net-metering checks.",
    },
    {
      id: "surplus",
      category: "Energy Balance",
      name: "8. Energy Surplus",
      equationTex: "\\text{Surplus}_j = \\max(G_j - D_j,\\; 0)",
      variables: "Surplusⱼ = excess solar energy available to charge the battery (kWh).",
      purpose: "Extracts only positive net values so negative deficits don't accidentally count as charging.",
      inputsText: `N = [${N.map(fmt).join(", ")}]`,
      substitutionTex: `\\text{Surplus} = [${sim.surplus_vector.map(fmt).join(",\\;")}]`,
      resultText: `Total Surplus = ${sim.surplus_vector.reduce((a, b) => a + b, 0).toFixed(2)} kWh`,
      simpleEnglish: "Keeps only the extra electricity left after powering the house.",
      application: "Determines how much solar power can be stored or sold back to the grid.",
    },
    {
      id: "deficit",
      category: "Energy Balance",
      name: "9. Energy Deficit",
      equationTex: "\\text{Deficit}_j = \\max(D_j - G_j,\\; 0)",
      variables: "Deficitⱼ = extra electricity needed from the battery (kWh).",
      purpose: "Extracts only shortfall amounts when demand exceeds solar generation.",
      inputsText: `D − G across ${n} periods`,
      substitutionTex: `\\text{Deficit} = [${sim.deficit_vector.map(fmt).join(",\\;")}]`,
      resultText: `Total Deficit = ${sim.deficit_vector.reduce((a, b) => a + b, 0).toFixed(2)} kWh`,
      simpleEnglish: "Shows how much extra power the battery needs to supply.",
      application: "Critical for sizing backup batteries for evening/nighttime loads.",
    },
    {
      id: "bat-charge",
      category: "Battery Model",
      name: "10. Battery Charging & Stored Energy",
      equationTex: "E_{\\text{in}} = \\min\\!\\left(\\text{Surplus},\\; \\frac{C_{\\max} - C_{\\text{prev}}}{\\eta_c}\\right), \\quad E_{\\text{stored}} = E_{\\text{in}} \\cdot \\eta_c",
      variables: "ηc = charging efficiency, Cmax = battery capacity, Cprev = previous charge.",
      purpose: "Prevents overcharging past battery capacity while modeling real conversion loss.",
      inputsText: `${p0.period}: Surplus=${fmt(p0.surplus_kwh)}, Cap=${fmt(cap)}, Cprev=${fmt(cBefore0)}, ηc=${etaC}`,
      substitutionTex: `E_{\\text{in}} = \\min(${fmt(p0.surplus_kwh)},\\; \\frac{${fmt(cap)}-${fmt(cBefore0)}}{${etaC}}) = ${chargeIn0.toFixed(2)}, \\quad E_{\\text{stored}} = ${chargeIn0.toFixed(2)}\\times${etaC}`,
      resultText: `Stored = ${p0.energy_stored_kwh.toFixed(2)} kWh (Total stored: ${sim.total_stored_kwh.toFixed(2)} kWh)`,
      simpleEnglish: "Puts extra solar into the battery, stops when full, and accounts for small charging loss.",
      application: "Prevents lithium-ion overcharge damage in real BMS firmware.",
    },
    {
      id: "bat-discharge",
      category: "Battery Model",
      name: "11. Battery Discharging & Withdrawn Energy",
      equationTex: "E_{\\text{deliv}} = \\min(\\text{Deficit},\\; C_{\\text{prev}}\\cdot\\eta_d), \\quad E_{\\text{with}} = \\frac{E_{\\text{deliv}}}{\\eta_d}",
      variables: "ηd = discharging efficiency, Cprev = charge before discharging.",
      purpose: "Supplies house deficits without ever letting battery charge drop below 0 kWh.",
      inputsText: `${p2.period}: Deficit=${fmt(p2.deficit_kwh)}, Cprev=${fmt(p2.battery_charge_before_kwh ?? 0)}, ηd=${etaD}`,
      substitutionTex: `E_{\\text{with}} = \\frac{${p2.demand_supplied_by_battery_kwh.toFixed(2)}}{${etaD}} = ${p2.energy_withdrawn_kwh.toFixed(2)}`,
      resultText: `Delivered = ${p2.demand_supplied_by_battery_kwh.toFixed(2)} kWh | Withdrawn = ${p2.energy_withdrawn_kwh.toFixed(2)} kWh`,
      simpleEnglish: "Pulls slightly more energy from the battery than the house receives because inverters lose a little as heat.",
      application: "Models inverter round-trip losses in home solar batteries.",
    },
    {
      id: "bat-soc",
      category: "Battery Model",
      name: "12. Battery State of Charge (SOC %)",
      equationTex: "\\text{SOC} = \\frac{C_{\\text{current}}}{C_{\\max}} \\times 100\\%",
      variables: "Ccurrent = current energy inside battery (kWh), Cmax = total capacity (kWh).",
      purpose: "Translates stored kWh into a human-friendly battery percentage.",
      inputsText: `Final charge = ${sim.final_charge_kwh.toFixed(2)} kWh, Capacity = ${cap.toFixed(1)} kWh`,
      substitutionTex: `\\text{SOC} = \\frac{${sim.final_charge_kwh.toFixed(2)}}{${cap.toFixed(1)}} \\times 100\\%`,
      resultText: `${sim.metrics.final_soc_pct.toFixed(1)}%`,
      simpleEnglish: "Same percentage bar you see on your phone battery.",
      application: "Triggers low-battery alerts and grid-switchover rules.",
    },
    {
      id: "losses",
      category: "Losses & KPIs",
      name: "13. Energy Conversion Losses",
      equationTex: "L_c = E_{\\text{in}} - E_{\\text{stored}}, \\qquad L_d = E_{\\text{with}} - E_{\\text{deliv}}",
      variables: "Lc = charging heat loss, Ld = discharging inverter loss.",
      purpose: "Quantifies the exact kWh lost to non-ideal efficiency (ηc, ηd < 1.0).",
      inputsText: `ηc = ${(etaC * 100).toFixed(0)}%, ηd = ${(etaD * 100).toFixed(0)}%`,
      substitutionTex: `L_c = ${totalChargeLoss.toFixed(2)}\\text{ kWh}, \\quad L_d = ${totalDischargeLoss.toFixed(2)}\\text{ kWh}`,
      resultText: `Total Conversion Loss = ${(totalChargeLoss + totalDischargeLoss).toFixed(2)} kWh`,
      simpleEnglish: "The small bit of energy turned into heat whenever power enters or leaves the battery.",
      application: "Explains why direct solar use is always more efficient than storing first.",
    },
    {
      id: "unused",
      category: "Losses & KPIs",
      name: "14. Unused (Curtailed) Solar Energy",
      equationTex: "E_{\\text{unused}} = \\text{Surplus} - E_{\\text{in}}",
      variables: "Eunused = surplus solar that cannot fit into a full battery (kWh).",
      purpose: "Measures wasted solar potential caused by undersized battery storage.",
      inputsText: `Afternoon Surplus = ${p1.surplus_kwh.toFixed(2)} kWh`,
      substitutionTex: `E_{\\text{unused, total}} = \\sum(\\text{Surplus}_j - E_{\\text{in},j})`,
      resultText: `${sim.total_curtailed_kwh.toFixed(2)} kWh curtailed`,
      simpleEnglish: "Extra sunlight that spills over when the battery tank is already 100% full.",
      application: "Helps engineers decide whether to add a bigger battery or export to the grid.",
    },
    {
      id: "unmet",
      category: "Losses & KPIs",
      name: "15. Unmet Electricity Demand",
      equationTex: "E_{\\text{unmet}} = \\text{Deficit} - E_{\\text{deliv}}",
      variables: "Eunmet = demand that neither solar nor battery could supply (kWh).",
      purpose: "Detects blackouts or grid backup requirements when the battery hits 0 kWh.",
      inputsText: `Total Deficit = ${sim.deficit_vector.reduce((a, b) => a + b, 0).toFixed(2)} kWh`,
      substitutionTex: `E_{\\text{unmet}} = ${sim.deficit_vector.reduce((a, b) => a + b, 0).toFixed(2)} - ${sim.metrics.battery_delivered_kwh.toFixed(2)}`,
      resultText: `${sim.total_shortage_kwh.toFixed(2)} kWh unmet`,
      simpleEnglish: "Shows how much electricity would still need to come from the city grid.",
      application: "Measures microgrid reliability during peak night loads.",
    },
    {
      id: "coverage",
      category: "Losses & KPIs",
      name: "16. Demand Coverage Percentage",
      equationTex: "\\text{Coverage} = \\frac{\\sum D - E_{\\text{unmet}}}{\\sum D} \\times 100\\%",
      variables: "ΣD = total demand (kWh), Eunmet = unmet shortage (kWh).",
      purpose: "Summarizes overall solar self-sufficiency as a single exhibition KPI.",
      inputsText: `ΣD = ${sim.total_demand_kwh.toFixed(2)} kWh, Eunmet = ${sim.total_shortage_kwh.toFixed(2)} kWh`,
      substitutionTex: `\\text{Coverage} = \\frac{${sim.total_demand_kwh.toFixed(2)} - ${sim.total_shortage_kwh.toFixed(2)}}{${sim.total_demand_kwh.toFixed(2)}} \\times 100\\%`,
      resultText: `${sim.metrics.self_sufficiency_pct.toFixed(1)}% covered`,
      simpleEnglish: "Out of all the electricity the house needed today, what percentage came from solar + battery?",
      application: "Primary KPI for comparing different panel and battery configurations.",
    },
  ];

  const categories: Category[] = ["All", "Linear Algebra", "Energy Balance", "Battery Model", "Losses & KPIs"];
  const visible = category === "All" ? formulas : formulas.filter((f) => f.category === category);

  return (
    <div className="space-y-6">
      <div className="glass-card animated-border rounded-2xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-cyan-500/15 text-cyan-400">
              <Calculator className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-xl font-bold">Interactive Formula Laboratory (KaTeX)</h2>
              <p className="text-xs text-slate-400">
                All 16 mathematical equations dynamically update with your live Matrix S, Demand D, and Battery parameters.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setCategory(cat)}
                className={`rounded-full px-3 py-1.5 text-xs font-medium transition ${
                  category === cat
                    ? "bg-gradient-to-r from-cyan-400 to-emerald-400 text-slate-950 font-semibold"
                    : "bg-white/5 text-slate-400 hover:bg-white/10 hover:text-white"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="space-y-3">
        {visible.map((f) => {
          const isOpen = expandedId === f.id;
          return (
            <div
              key={f.id}
              className={`glass-card overflow-hidden rounded-2xl border transition ${
                isOpen ? "border-cyan-400/40" : "border-white/10"
              }`}
            >
              <button
                onClick={() => setExpandedId(isOpen ? "" : f.id)}
                className="flex w-full flex-wrap items-center justify-between gap-3 px-5 py-4 text-left hover:bg-white/[0.02]"
              >
                <div className="flex items-center gap-3">
                  <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[10px] font-medium text-cyan-300">
                    {f.category}
                  </span>
                  <h3 className="font-display text-sm font-bold text-white sm:text-base">{f.name}</h3>
                </div>
                <div className="flex items-center gap-3">
                  <span className="hidden rounded-full bg-emerald-500/15 px-2.5 py-0.5 font-mono text-xs text-emerald-300 sm:inline-block">
                    {f.resultText}
                  </span>
                  <ChevronDown className={`h-4 w-4 text-slate-400 transition-transform ${isOpen ? "rotate-180 text-cyan-400" : ""}`} />
                </div>
              </button>

              <AnimatePresence initial={false}>
                {isOpen && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.2 }}
                    className="border-t border-white/10 px-5 pb-5 pt-4"
                  >
                    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                      <div className="rounded-xl border border-cyan-400/20 bg-navy-900/75 p-4">
                        <p className="mb-1 text-[10px] uppercase tracking-wider text-cyan-400">Symbolic Equation</p>
                        <MathTex tex={f.equationTex} block className="text-base text-white" />
                      </div>
                      <div className="rounded-xl border border-emerald-400/20 bg-emerald-500/5 p-4">
                        <p className="mb-1 text-[10px] uppercase tracking-wider text-emerald-400">Live Substitution</p>
                        <MathTex tex={f.substitutionTex} block className="text-sm text-emerald-200" />
                      </div>
                    </div>

                    <div className="mt-4 grid grid-cols-1 gap-3 text-xs sm:grid-cols-2 lg:grid-cols-3">
                      <div className="rounded-xl border border-white/10 bg-white/[0.02] p-3">
                        <p className="mb-1 font-semibold text-cyan-300">Variables</p>
                        <p className="leading-relaxed text-slate-300">{f.variables}</p>
                      </div>
                      <div className="rounded-xl border border-white/10 bg-white/[0.02] p-3">
                        <p className="mb-1 font-semibold text-amber-300">Purpose & Inputs</p>
                        <p className="text-slate-300">{f.purpose}</p>
                        <p className="mt-1 font-mono text-[11px] text-amber-200">Inputs: {f.inputsText}</p>
                      </div>
                      <div className="rounded-xl border border-white/10 bg-white/[0.02] p-3">
                        <p className="mb-1 flex items-center gap-1 font-semibold text-emerald-300">
                          <BookOpen className="h-3.5 w-3.5" /> Simple English
                        </p>
                        <p className="leading-relaxed text-slate-300">{f.simpleEnglish}</p>
                      </div>
                    </div>

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white/[0.03] px-4 py-2.5 text-xs">
                      <span className="text-slate-400">
                        <strong className="text-violet-300">Practical Application:</strong> {f.application}
                      </span>
                      <span className="font-mono font-bold text-emerald-400">Result: {f.resultText}</span>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </div>
    </div>
  );
}
