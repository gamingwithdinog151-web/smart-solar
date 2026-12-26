import { useState } from "react";
import { motion } from "framer-motion";
import {
  Sun,
  Grid,
  Cpu,
  Home,
  BatteryCharging,
  ArrowRight,
  CheckCircle2,
  AlertTriangle,
  Lightbulb,
  ShieldCheck,
} from "lucide-react";
import type { SimulationParams, SimulationResponse } from "../types/solar";
import { MathTex } from "./MathTex";

interface HowItWorksPageProps {
  params: SimulationParams;
  sim: SimulationResponse;
}

interface ArchNode {
  id: string;
  step: string;
  title: string;
  short: string;
  icon: typeof Sun;
  color: string;
  ring: string;
  functionText: string;
  formulaTex: string;
  inputs: { label: string; value: string }[];
  outputs: { label: string; value: string }[];
  simpleEnglish: string;
}

export function HowItWorksPage({ params, sim }: HowItWorksPageProps) {
  const [selectedId, setSelectedId] = useState<string>("ems");
  const m = sim.linear_algebra.num_panels;
  const n = sim.linear_algebra.num_periods;

  const nodes: ArchNode[] = [
    {
      id: "sun",
      step: "01",
      title: "Sunlight",
      short: "Irradiance source",
      icon: Sun,
      color: "text-amber-400 bg-amber-500/15",
      ring: "border-amber-400/50 shadow-glowSolar",
      functionText:
        "Provides solar irradiance across three distinct time periods of the day: Morning (moderate), Afternoon (peak), and Evening (zero/minimal).",
      formulaTex: "I = [\\text{Morning},\\; \\text{Afternoon},\\; \\text{Evening}]",
      inputs: [
        { label: "Time Periods", value: `${n} periods` },
        { label: "Active Peak Period", value: `Period ${sim.generation_vector.indexOf(Math.max(...sim.generation_vector)) + 1}` },
      ],
      outputs: [
        { label: "Peak Generation", value: `${sim.linear_algebra.peak_generation.toFixed(2)} kWh` },
        { label: "Mean / Period", value: `${sim.linear_algebra.mean_generation_per_period.toFixed(2)} kWh` },
      ],
      simpleEnglish:
        "Just like sunlight powers a calculator, stronger afternoon sunlight lets every solar panel produce more electricity.",
    },
    {
      id: "panels",
      step: "02",
      title: "Solar Panels",
      short: `Matrix S (${m}×${n})`,
      icon: Grid,
      color: "text-cyan-400 bg-cyan-500/15",
      ring: "border-cyan-400/50 shadow-glowCyan",
      functionText:
        "Converts sunlight into electrical energy. Each panel's output over Morning, Afternoon, and Evening forms one row of the Solar Generation Matrix S.",
      formulaTex: "G = \\mathbf{1}^T S = \\sum_{i=1}^{m} S_{i,j}",
      inputs: [
        { label: "Matrix Shape", value: `${m} panels × ${n} periods` },
        { label: "Matrix Rank", value: `${sim.linear_algebra.rank}` },
      ],
      outputs: [
        { label: "Generation Vector G", value: `[${sim.generation_vector.map((v) => v.toFixed(1)).join(", ")}] kWh` },
        { label: "Total Solar Output", value: `${sim.total_generation_kwh.toFixed(2)} kWh` },
      ],
      simpleEnglish:
        "We stack each panel's electricity in a table (matrix). Adding each column gives the total solar power generated in that time period.",
    },
    {
      id: "ems",
      step: "03",
      title: "Energy Management System",
      short: "Rule-based controller",
      icon: Cpu,
      color: "text-violet-400 bg-violet-500/15",
      ring: "border-violet-400/50 shadow-glowPurple",
      functionText:
        "The brain of SmartSolar. Compares total solar generation G against demand D using vector subtraction, then routes power in strict priority order: Direct Solar → Battery Charging → Battery Discharging.",
      formulaTex: "N = G - D",
      inputs: [
        { label: "Vector G", value: `[${sim.generation_vector.map((v) => v.toFixed(1)).join(", ")}]` },
        { label: "Vector D", value: `[${sim.demand_vector.map((v) => v.toFixed(1)).join(", ")}]` },
      ],
      outputs: [
        { label: "Net Vector N", value: `[${sim.net_energy_vector.map((v) => (v > 0 ? `+${v.toFixed(1)}` : v.toFixed(1))).join(", ")}]` },
        { label: "Control Mode", value: "Rule-Based Priority" },
      ],
      simpleEnglish:
        "If solar makes more than the house needs, the extra goes to the battery. If the house needs more than solar makes, the battery fills the gap.",
    },
    {
      id: "house",
      step: "04",
      title: "House Load",
      short: "Demand Vector D",
      icon: Home,
      color: "text-sky-400 bg-sky-500/15",
      ring: "border-sky-400/50 shadow-glowCyan",
      functionText:
        "Represents household appliances consuming electricity across the day. Direct solar power always satisfies house demand first before charging storage.",
      formulaTex: "\\text{Coverage} = \\frac{\\sum D - \\text{Shortage}}{\\sum D} \\times 100\\%",
      inputs: [
        { label: "Total Demand ΣD", value: `${sim.total_demand_kwh.toFixed(2)} kWh` },
        { label: "Direct Solar Used", value: `${sim.metrics.direct_solar_used_kwh.toFixed(2)} kWh` },
      ],
      outputs: [
        { label: "Demand Coverage", value: `${sim.metrics.self_sufficiency_pct.toFixed(1)}%` },
        { label: "Unmet Shortage", value: `${sim.total_shortage_kwh.toFixed(2)} kWh` },
      ],
      simpleEnglish:
        "The house uses fresh solar energy first because using it directly avoids battery charging and discharging losses.",
    },
    {
      id: "battery",
      step: "05",
      title: "Battery Storage",
      short: `${sim.battery_capacity_kwh.toFixed(1)} kWh bank`,
      icon: BatteryCharging,
      color: "text-emerald-400 bg-emerald-500/15",
      ring: "border-emerald-400/50 shadow-glowEmerald",
      functionText:
        "Stores surplus solar electricity during sunny hours and discharges during deficits (like Evening), respecting capacity limits and conversion efficiencies ηc and ηd.",
      formulaTex: "0 \\le C_t \\le C_{\\max}",
      inputs: [
        { label: "Initial Charge", value: `${sim.initial_charge_kwh.toFixed(2)} kWh` },
        { label: "Efficiencies ηc / ηd", value: `${(params.charge_efficiency * 100).toFixed(0)}% / ${(params.discharge_efficiency * 100).toFixed(0)}%` },
      ],
      outputs: [
        { label: "Final Charge", value: `${sim.final_charge_kwh.toFixed(2)} kWh (${sim.metrics.final_soc_pct}%)` },
        { label: "Curtailed Overflow", value: `${sim.total_curtailed_kwh.toFixed(2)} kWh` },
      ],
      simpleEnglish:
        "Think of the battery like a water tank with a fixed size: it can never drop below empty (0) or hold more than its max capacity.",
    },
  ];

  const activeNode = nodes.find((x) => x.id === selectedId) ?? nodes[0];
  const recs = sim.recommendations ?? [];

  return (
    <div className="space-y-6">
      {/* Architecture Header */}
      <div className="glass-card animated-border rounded-2xl p-5">
        <h2 className="font-display text-xl font-bold">How SmartSolar (LG-15) Works</h2>
        <p className="mt-1 text-xs text-slate-400">
          Click any component in the animated architecture below to inspect its function, mathematical formula, live input values, and outputs.
        </p>

        {/* Animated Architecture Pipeline */}
        <div className="mt-6 flex flex-col items-stretch gap-3 lg:flex-row lg:items-center">
          {nodes.map((node, idx) => {
            const Icon = node.icon;
            const isSelected = node.id === selectedId;
            return (
              <div key={node.id} className="flex flex-1 items-center gap-2">
                <motion.button
                  onClick={() => setSelectedId(node.id)}
                  whileHover={{ y: -4 }}
                  whileTap={{ scale: 0.98 }}
                  className={`flex w-full flex-col items-center rounded-2xl border p-4 text-center transition ${
                    isSelected
                      ? `bg-navy-800/90 ${node.ring}`
                      : "border-white/10 bg-navy-900/50 hover:border-white/25"
                  }`}
                >
                  <span className="mb-2 font-mono text-[10px] tracking-widest text-slate-500">
                    STEP {node.step}
                  </span>
                  <div className={`mb-2.5 flex h-12 w-12 items-center justify-center rounded-xl ${node.color}`}>
                    <Icon className="h-6 w-6" />
                  </div>
                  <p className="font-display text-sm font-bold text-white">{node.title}</p>
                  <p className="mt-0.5 text-[11px] text-slate-400">{node.short}</p>
                </motion.button>

                {idx < nodes.length - 1 && (
                  <motion.div
                    animate={{ x: [0, 5, 0], opacity: [0.4, 1, 0.4] }}
                    transition={{ repeat: Infinity, duration: 1.8, delay: idx * 0.2 }}
                    className="hidden shrink-0 text-cyan-400 lg:block"
                  >
                    <ArrowRight className="h-5 w-5" />
                  </motion.div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Interactive Selected Component Details */}
      <motion.div
        key={activeNode.id}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass-card grid grid-cols-1 gap-6 rounded-2xl p-6 lg:grid-cols-12"
      >
        <div className="space-y-4 lg:col-span-7">
          <div className="flex items-center gap-3">
            <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${activeNode.color}`}>
              <activeNode.icon className="h-5 w-5" />
            </div>
            <div>
              <p className="font-mono text-[10px] uppercase tracking-wider text-cyan-400">
                Component {activeNode.step} · Interactive Inspector
              </p>
              <h3 className="font-display text-lg font-bold text-white">{activeNode.title}</h3>
            </div>
          </div>

          <p className="text-sm leading-relaxed text-slate-300">{activeNode.functionText}</p>

          <div className="rounded-xl border border-emerald-400/20 bg-emerald-500/5 p-3.5">
            <p className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-emerald-400">
              <Lightbulb className="h-3.5 w-3.5" />
              Simple English Explanation
            </p>
            <p className="text-xs leading-relaxed text-slate-300">{activeNode.simpleEnglish}</p>
          </div>

          <div className="rounded-xl border border-white/10 bg-navy-900/70 p-4">
            <p className="mb-2 text-[10px] uppercase tracking-wider text-slate-400">Governing Equation</p>
            <MathTex tex={activeNode.formulaTex} block className="text-lg text-cyan-300" />
          </div>
        </div>

        <div className="flex flex-col justify-between gap-4 lg:col-span-5">
          <div className="rounded-xl border border-cyan-400/20 bg-cyan-500/5 p-4">
            <p className="mb-2.5 text-xs font-semibold text-cyan-300">Live Input Values</p>
            <div className="space-y-2">
              {activeNode.inputs.map((inp) => (
                <div key={inp.label} className="flex items-center justify-between text-xs">
                  <span className="text-slate-400">{inp.label}</span>
                  <span className="font-mono font-semibold text-white">{inp.value}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-amber-400/20 bg-amber-500/5 p-4">
            <p className="mb-2.5 text-xs font-semibold text-amber-300">Live Output Values</p>
            <div className="space-y-2">
              {activeNode.outputs.map((out) => (
                <div key={out.label} className="flex items-center justify-between text-xs">
                  <span className="text-slate-400">{out.label}</span>
                  <span className="font-mono font-semibold text-emerald-300">{out.value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </motion.div>

      {/* Rule-Based Energy Optimization & Dynamic Recommendations */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="glass-card rounded-2xl p-5 lg:col-span-6">
          <div className="mb-3 flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-emerald-400" />
            <h3 className="font-display text-base font-semibold">Rule-Based Energy Management Strategy</h3>
          </div>
          <p className="mb-4 text-xs leading-relaxed text-slate-400">
            <strong className="text-amber-300">Transparency Note:</strong> This project currently uses a deterministic{" "}
            <strong className="text-white">rule-based energy management</strong> algorithm rather than an advanced LP/MILP or AI optimizer. It evaluates each time step sequentially in this exact priority order:
          </p>

          <ol className="space-y-2.5 text-xs">
            {[
              { n: "1", title: "Direct Solar Consumption", desc: "Use solar generation G first to satisfy demand D immediately (zero storage loss)." },
              { n: "2", title: "Battery Charging (If G > D)", desc: "Route surplus energy into the battery respecting charging efficiency ηc and available space." },
              { n: "3", title: "Battery Discharging (If D > G)", desc: "Withdraw stored energy to cover deficit using discharging efficiency ηd until empty." },
            ].map((item) => (
              <li key={item.n} className="flex gap-3 rounded-xl border border-white/10 bg-navy-900/50 p-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-cyan-500/20 font-mono font-bold text-cyan-300">
                  {item.n}
                </span>
                <div>
                  <p className="font-semibold text-white">{item.title}</p>
                  <p className="text-slate-400">{item.desc}</p>
                </div>
              </li>
            ))}
          </ol>

          <div className="mt-4 rounded-xl border border-violet-400/25 bg-violet-500/10 p-3 text-center">
            <p className="mb-1 text-[10px] uppercase tracking-wider text-violet-300">Active Operating Constraint</p>
            <MathTex tex="0 \le C_t \le C_{\max} \quad \text{where } C_{\max} = \text{Battery Capacity}" className="text-sm text-white" />
          </div>
        </div>

        <div className="glass-card rounded-2xl p-5 lg:col-span-6">
          <h3 className="mb-1 font-display text-base font-semibold">Live System Recommendations</h3>
          <p className="mb-4 text-xs text-slate-400">
            Dynamically generated from your current shortage, unused solar overflow, and battery reserve.
          </p>

          <div className="space-y-3">
            {recs.map((rec, idx) => {
              const isWarn = rec.type === "shortage" || rec.type === "overflow" || rec.type === "low_soc";
              return (
                <div
                  key={idx}
                  className={`flex gap-3 rounded-xl border p-3.5 ${
                    isWarn
                      ? "border-amber-400/25 bg-amber-500/10"
                      : "border-emerald-400/25 bg-emerald-500/10"
                  }`}
                >
                  {isWarn ? (
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                  ) : (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                  )}
                  <div>
                    <p className="text-xs font-semibold text-white">{rec.title}</p>
                    <p className="mt-0.5 text-xs leading-relaxed text-slate-300">{rec.detail}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
