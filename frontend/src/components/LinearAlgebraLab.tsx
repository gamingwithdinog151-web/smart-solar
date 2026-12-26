import { motion } from "framer-motion";
import { Plus, Trash2, Sigma, RotateCcw } from "lucide-react";
import type { SimulationParams, SimulationResponse } from "../types/solar";

interface LinearAlgebraLabProps {
  params: SimulationParams;
  sim: SimulationResponse;
  onChangeParams: (next: SimulationParams) => void;
  onReset: () => void;
}

export function LinearAlgebraLab({ params, sim, onChangeParams, onReset }: LinearAlgebraLabProps) {
  const labels = params.period_labels ?? ["Morning", "Afternoon", "Evening"];
  const maxCell = Math.max(1, ...params.solar_matrix.flat());

  const updateSolarCell = (r: number, c: number, val: number) => {
    const clean = Number.isFinite(val) ? Math.max(0, val) : 0;
    const nextMatrix = params.solar_matrix.map((row, ri) =>
      ri === r ? row.map((cell, ci) => (ci === c ? clean : cell)) : [...row],
    );
    onChangeParams({ ...params, solar_matrix: nextMatrix });
  };

  const updateDemand = (c: number, val: number) => {
    const clean = Number.isFinite(val) ? Math.max(0, val) : 0;
    const nextDemand = params.demand_vector.map((d, ci) => (ci === c ? clean : d));
    onChangeParams({ ...params, demand_vector: nextDemand });
  };

  const addPanel = () => {
    if (params.solar_matrix.length >= 10) return;
    onChangeParams({
      ...params,
      solar_matrix: [...params.solar_matrix, [1.0, 2.5, 0.0]],
    });
  };

  const removePanel = (idx: number) => {
    if (params.solar_matrix.length <= 1) return;
    onChangeParams({
      ...params,
      solar_matrix: params.solar_matrix.filter((_, ri) => ri !== idx),
    });
  };

  const heatColor = (val: number) => {
    const ratio = Math.min(1, val / maxCell);
    if (val === 0) return "rgba(15, 23, 42, 0.45)";
    return `rgba(34, 211, 238, ${0.12 + ratio * 0.34})`;
  };

  return (
    <div className="space-y-6">
      {/* Formula Header Banner */}
      <div className="glass-card animated-border p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500/30 to-cyan-500/30 text-cyan-300">
              <Sigma className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-semibold">Interactive Linear Algebra Engine</h2>
              <p className="text-xs text-slate-400">
                Edit matrix <span className="font-semibold text-cyan-400">S</span> and demand vector{" "}
                <span className="font-semibold text-amber-400">D</span> — every change recomputes{" "}
                <span className="font-mono text-emerald-400">G = Σ(S, axis=0)</span> and{" "}
                <span className="font-mono text-violet-400">N = G - D</span> in real time.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={addPanel}
              disabled={params.solar_matrix.length >= 10}
              className="flex items-center gap-1.5 rounded-xl bg-emerald-500/15 px-3.5 py-2 text-xs font-semibold text-emerald-400 transition hover:bg-emerald-500/25 disabled:opacity-40"
            >
              <Plus className="h-4 w-4" />
              Add Panel
            </button>
            <button
              onClick={onReset}
              className="flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3.5 py-2 text-xs font-medium text-slate-300 transition hover:bg-white/10"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Default
            </button>
          </div>
        </div>

        {/* Matrix Stats Pills */}
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {[
            { label: "Shape (m × n)", value: `${sim.linear_algebra.matrix_shape[0]} × ${sim.linear_algebra.matrix_shape[1]}`, color: "text-cyan-400" },
            { label: "Matrix Rank", value: `${sim.linear_algebra.rank}`, color: "text-emerald-400" },
            { label: "Frobenius ‖S‖F", value: sim.linear_algebra.frobenius_norm.toFixed(2), color: "text-violet-400" },
            { label: "Net Sum 1ᵀN", value: `${sim.linear_algebra.dot_product_balance >= 0 ? "+" : ""}${sim.linear_algebra.dot_product_balance.toFixed(2)}`, color: sim.linear_algebra.dot_product_balance >= 0 ? "text-emerald-400" : "text-rose-400" },
            { label: "Peak Gen max(G)", value: `${sim.linear_algebra.peak_generation.toFixed(2)} kWh`, color: "text-amber-400" },
            { label: "Peak Load max(D)", value: `${sim.linear_algebra.peak_demand.toFixed(2)} kWh`, color: "text-sky-400" },
          ].map((stat) => (
            <div key={stat.label} className="rounded-xl border border-white/10 bg-navy-900/60 px-3 py-2.5">
              <p className="text-[10px] uppercase tracking-wider text-slate-400">{stat.label}</p>
              <p className={`mt-0.5 font-display text-base font-bold ${stat.color}`}>{stat.value}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Side-by-side Matrix Editor & Derived Vector Display */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Editable Solar Matrix S */}
        <div className="glass-card rounded-2xl p-5 xl:col-span-7">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="font-display text-base font-semibold">Solar Generation Matrix S (kWh)</h3>
              <p className="text-xs text-slate-400">Rows = Solar Panels · Columns = Time Periods</p>
            </div>
            <span className="rounded-full bg-cyan-500/15 px-2.5 py-1 font-mono text-xs text-cyan-300">
              S ∈ ℝ^{params.solar_matrix.length}×{labels.length}
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full border-separate border-spacing-y-2 text-sm">
              <thead>
                <tr className="text-left text-xs uppercase tracking-wider text-slate-400">
                  <th className="px-2 pb-1">Panel</th>
                  {labels.map((l) => (
                    <th key={l} className="px-2 pb-1 text-center">{l}</th>
                  ))}
                  <th className="px-2 pb-1 text-right">Row Sum</th>
                  <th className="w-9 pb-1"></th>
                </tr>
              </thead>
              <tbody>
                {params.solar_matrix.map((row, ri) => (
                  <motion.tr
                    key={ri}
                    layout
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="rounded-xl"
                  >
                    <td className="px-2 font-medium text-slate-300">P{ri + 1}</td>
                    {row.map((cell, ci) => (
                      <td key={ci} className="px-1.5">
                        <input
                          type="number"
                          min={0}
                          step={0.5}
                          value={cell}
                          onChange={(e) => updateSolarCell(ri, ci, parseFloat(e.target.value))}
                          style={{ backgroundColor: heatColor(cell) }}
                          className="w-full min-w-[76px] rounded-xl border border-cyan-400/20 px-3 py-2 text-center font-mono text-sm font-semibold text-white outline-none transition focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/25"
                        />
                      </td>
                    ))}
                    <td className="px-2 text-right font-mono text-xs font-semibold text-emerald-400">
                      {(sim.panel_totals[ri] ?? 0).toFixed(2)} kWh
                    </td>
                    <td className="text-right">
                      <button
                        onClick={() => removePanel(ri)}
                        disabled={params.solar_matrix.length <= 1}
                        className="rounded-lg p-1.5 text-slate-500 transition hover:bg-rose-500/15 hover:text-rose-400 disabled:opacity-25"
                        title="Remove panel"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Demand Vector Editor */}
          <div className="mt-6 border-t border-white/10 pt-5">
            <div className="mb-3 flex items-center justify-between">
              <h4 className="font-display text-sm font-semibold">Electricity Demand Vector D (kWh)</h4>
              <span className="font-mono text-xs text-amber-400">D ∈ ℝ^{labels.length}</span>
            </div>
            <div className="grid grid-cols-3 gap-3">
              {labels.map((label, ci) => (
                <div key={label} className="rounded-xl border border-amber-400/20 bg-amber-500/5 p-3">
                  <label className="mb-1.5 block text-[11px] font-medium text-amber-300">{label}</label>
                  <input
                    type="number"
                    min={0}
                    step={0.5}
                    value={params.demand_vector[ci]}
                    onChange={(e) => updateDemand(ci, parseFloat(e.target.value))}
                    className="w-full rounded-lg border border-white/10 bg-navy-900/70 px-3 py-1.5 font-mono text-sm font-bold text-white outline-none focus:border-amber-400"
                  />
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Computed Vectors G, D, N = G - D */}
        <div className="glass-card rounded-2xl p-5 xl:col-span-5">
          <h3 className="font-display text-base font-semibold">Computed Vector Output</h3>
          <p className="mb-4 text-xs text-slate-400">Column-wise summation & net energy balance</p>

          <div className="space-y-3">
            {[
              { name: "Generation Vector G = ΣS", vals: sim.generation_vector, color: "text-amber-300 border-amber-400/25 bg-amber-500/10" },
              { name: "Demand Vector D", vals: sim.demand_vector, color: "text-cyan-300 border-cyan-400/25 bg-cyan-500/10" },
              { name: "Net Balance N = G - D", vals: sim.net_energy_vector, color: "text-emerald-300 border-emerald-400/25 bg-emerald-500/10" },
              { name: "Surplus max(G - D, 0)", vals: sim.surplus_vector, color: "text-sky-300 border-sky-400/20 bg-sky-500/10" },
              { name: "Deficit max(D - G, 0)", vals: sim.deficit_vector, color: "text-violet-300 border-violet-400/20 bg-violet-500/10" },
            ].map((vec) => (
              <div key={vec.name} className={`rounded-xl border p-3 ${vec.color}`}>
                <div className="mb-2 flex items-center justify-between text-xs font-medium">
                  <span>{vec.name}</span>
                  <span className="font-mono opacity-80">kWh</span>
                </div>
                <div className="grid grid-cols-3 gap-2 text-center font-mono text-sm font-bold">
                  {vec.vals.map((v, i) => (
                    <div key={i} className="rounded-lg bg-navy-900/60 py-1.5">
                      <span className="block text-[9px] font-sans font-normal text-slate-400">{labels[i]}</span>
                      <span className={vec.name.includes("Net") ? (v >= 0 ? "text-emerald-400" : "text-rose-400") : "text-white"}>
                        {vec.name.includes("Net") && v > 0 ? "+" : ""}
                        {v.toFixed(2)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Step-by-Step Battery State Transition Table */}
      <div className="glass-card rounded-2xl p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-base font-semibold">Step-by-Step Battery Optimization Table</h3>
            <p className="text-xs text-slate-400">
              Charging efficiency ηc = {(params.charge_efficiency * 100).toFixed(0)}% · Discharging efficiency ηd = {(params.discharge_efficiency * 100).toFixed(0)}%
            </p>
          </div>
          <span className="rounded-full bg-white/5 px-3 py-1 text-xs text-slate-300">
            Capacity: {sim.battery_capacity_kwh.toFixed(1)} kWh
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-white/10 text-[11px] uppercase tracking-wider text-slate-400">
                <th className="py-2.5 pr-3">Period</th>
                <th className="py-2.5 pr-3">Gen G</th>
                <th className="py-2.5 pr-3">Demand D</th>
                <th className="py-2.5 pr-3">Net N</th>
                <th className="py-2.5 pr-3">Stored</th>
                <th className="py-2.5 pr-3">Withdrawn</th>
                <th className="py-2.5 pr-3">Curtailed</th>
                <th className="py-2.5 pr-3">Shortage</th>
                <th className="py-2.5 pr-3">Charge After</th>
                <th className="py-2.5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 font-mono">
              {sim.periods.map((p) => (
                <tr key={p.period} className="hover:bg-white/[0.03]">
                  <td className="py-3 pr-3 font-sans font-semibold text-white">{p.period}</td>
                  <td className="py-3 pr-3 text-amber-400">{p.generation_kwh.toFixed(2)}</td>
                  <td className="py-3 pr-3 text-cyan-400">{p.demand_kwh.toFixed(2)}</td>
                  <td className={`py-3 pr-3 font-bold ${p.net_kwh >= 0 ? "text-emerald-400" : "text-rose-400"}`}>
                    {p.net_kwh >= 0 ? "+" : ""}{p.net_kwh.toFixed(2)}
                  </td>
                  <td className="py-3 pr-3 text-emerald-300">{p.energy_stored_kwh.toFixed(2)}</td>
                  <td className="py-3 pr-3 text-orange-300">{p.energy_withdrawn_kwh.toFixed(2)}</td>
                  <td className="py-3 pr-3 text-violet-300">{p.curtailed_kwh.toFixed(2)}</td>
                  <td className="py-3 pr-3 text-rose-400">{p.shortage_kwh.toFixed(2)}</td>
                  <td className="py-3 pr-3 font-bold text-white">{p.battery_charge_after_kwh.toFixed(2)} kWh</td>
                  <td className="py-3 font-sans">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                        p.shortage_kwh > 0
                          ? "bg-rose-500/15 text-rose-400"
                          : p.status.includes("Full")
                          ? "bg-amber-500/15 text-amber-300"
                          : p.status.includes("Charging")
                          ? "bg-emerald-500/15 text-emerald-400"
                          : "bg-cyan-500/15 text-cyan-300"
                      }`}
                    >
                      {p.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
