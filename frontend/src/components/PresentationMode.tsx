import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronLeft, ChevronRight, X, Zap, ArrowRight } from "lucide-react";
import type { SimulationParams, SimulationResponse } from "../types/solar";
import { MathTex } from "./MathTex";

interface PresentationModeProps {
  open: boolean;
  onClose: () => void;
  params: SimulationParams;
  sim: SimulationResponse;
}

export function PresentationMode({ open, onClose, params, sim }: PresentationModeProps) {
  const [slide, setSlide] = useState(0);

  const S = sim.solar_matrix;
  const G = sim.generation_vector;
  const D = sim.demand_vector;
  const N = sim.net_energy_vector;
  const fmtP = (v: number) => Number(v).toFixed(2);
  const matrixTex = `S = \\begin{bmatrix}${S.map((r) => r.map(fmtP).join(" & ")).join(" \\\\ ")}\\end{bmatrix}`;

  const slides = [
    {
      tag: "Slide 1 · Introduction",
      title: "Smart Solar Energy Optimization & Power Management",
      subtitle: "Project LG-15 · Using Linear Algebra, Python (NumPy/FastAPI) & Interactive React Visualization",
      body: (
        <div className="mx-auto max-w-2xl space-y-5 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400 via-emerald-400 to-cyan-400 text-slate-950 shadow-glowSolar">
            <Zap className="h-9 w-9 fill-slate-950" />
          </div>
          <p className="text-base leading-relaxed text-slate-300">
            An interactive software simulation demonstrating how <strong className="text-cyan-300">matrices, vectors, and rule-based battery modeling</strong> balance rooftop solar generation with household electricity demand throughout the day.
          </p>
          <div className="flex flex-wrap justify-center gap-3 text-xs">
            <span className="rounded-full bg-cyan-500/15 px-3 py-1 text-cyan-300">Linear Algebra (1ᵀS, G−D)</span>
            <span className="rounded-full bg-emerald-500/15 px-3 py-1 text-emerald-300">Battery Storage Physics</span>
            <span className="rounded-full bg-amber-500/15 px-3 py-1 text-amber-300">Interactive 3D & KaTeX</span>
          </div>
        </div>
      ),
    },
    {
      tag: "Slide 2 · Problem Statement",
      title: "Why Do We Need Smart Solar Management?",
      subtitle: "Sunlight peaks in the afternoon, while home electricity demand peaks in the evening.",
      body: (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {[
            { title: "Timing Mismatch", desc: "Solar panels generate maximum power at noon when many homes are empty, and zero power at night." },
            { title: "Wasted Surplus", desc: "Without battery management, excess daytime solar energy is lost or curtailed once storage fills up." },
            { title: "Evening Shortages", desc: "Poor planning leaves batteries empty during evening peaks, forcing reliance on grid electricity." },
          ].map((c) => (
            <div key={c.title} className="rounded-2xl border border-rose-400/25 bg-rose-500/5 p-5">
              <h4 className="font-display text-lg font-bold text-rose-300">{c.title}</h4>
              <p className="mt-2 text-sm leading-relaxed text-slate-300">{c.desc}</p>
            </div>
          ))}
        </div>
      ),
    },
    {
      tag: "Slide 3 · Objectives",
      title: "Project Objectives",
      subtitle: "Clear engineering and mathematical goals for LG-15.",
      body: (
        <ul className="mx-auto max-w-3xl space-y-3 text-sm text-slate-200">
          {[
            "Represent multi-panel solar generation across time periods as a clean 2D matrix S.",
            "Compute total solar output vector G using matrix multiplication (G = 1ᵀS) in NumPy.",
            "Find surplus and deficit periods instantly using vector subtraction (N = G − D).",
            "Simulate realistic battery charging, discharging, capacity limits, and conversion losses (ηc, ηd).",
            "Visualize every formula, energy flow, and battery transition interactively for easy explanation.",
          ].map((obj, idx) => (
            <li key={idx} className="flex items-start gap-3 rounded-xl border border-white/10 bg-white/5 p-3.5">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-500/20 font-mono text-xs font-bold text-emerald-300">
                {idx + 1}
              </span>
              <span>{obj}</span>
            </li>
          ))}
        </ul>
      ),
    },
    {
      tag: "Slide 4 · System Architecture",
      title: "End-to-End Energy Pipeline",
      subtitle: "How power moves from sunlight to household loads and storage.",
      body: (
        <div className="flex flex-wrap items-center justify-center gap-3">
          {["Sunlight", "Solar Panels (Matrix S)", "EMS Controller (G−D)", "House Load (Vector D)", "Battery Storage (C_t)"].map((step, i, arr) => (
            <div key={step} className="flex items-center gap-3">
              <div className="rounded-2xl border border-cyan-400/35 bg-cyan-500/10 px-5 py-4 text-center font-display text-sm font-bold text-white">
                {step}
              </div>
              {i < arr.length - 1 && <ArrowRight className="h-5 w-5 text-emerald-400" />}
            </div>
          ))}
        </div>
      ),
    },
    {
      tag: "Slide 5 · Linear Algebra Concepts",
      title: "Matrices & Vectors in Action",
      subtitle: "Every panel row and time-period column aligns for fast, scalable computation.",
      body: (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <div className="rounded-2xl border border-cyan-400/25 bg-navy-900/80 p-5">
            <p className="mb-2 text-xs uppercase tracking-wider text-cyan-400">Live Solar Matrix S ({S.length}×{G.length})</p>
            <MathTex tex={matrixTex} block className="text-lg text-white" />
            <p className="mt-3 text-center text-xs text-slate-400">Rows = Panels · Columns = Morning, Afternoon, Evening</p>
          </div>
          <div className="space-y-3">
            <div className="rounded-xl border border-amber-400/25 bg-amber-500/10 p-4">
              <p className="text-xs text-amber-300">Matrix Rank</p>
              <p className="font-display text-2xl font-bold text-white">{sim.linear_algebra.rank}</p>
            </div>
            <div className="rounded-xl border border-violet-400/25 bg-violet-500/10 p-4">
              <p className="text-xs text-violet-300">Frobenius Norm ‖S‖F</p>
              <p className="font-display text-2xl font-bold text-white">{sim.linear_algebra.frobenius_norm.toFixed(4)}</p>
            </div>
          </div>
        </div>
      ),
    },
    {
      tag: "Slide 6 · Core Formulas",
      title: "Governing Mathematical Equations",
      subtitle: "Rendered in real time with KaTeX.",
      body: (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {[
            { name: "Total Generation", tex: "G = \\mathbf{1}^T S" },
            { name: "Net Energy Balance", tex: "N = G - D" },
            { name: "Battery Charging", tex: "E_{\\text{stored}} = \\min(C_{\\max}-C,\\; \\text{Surplus}\\cdot\\eta_c)" },
            { name: "Battery Discharging", tex: "E_{\\text{with}} = \\frac{\\min(\\text{Deficit},\\; C\\cdot\\eta_d)}{\\eta_d}" },
          ].map((f) => (
            <div key={f.name} className="rounded-2xl border border-white/10 bg-navy-900/75 p-4 text-center">
              <p className="mb-2 text-xs font-semibold text-cyan-300">{f.name}</p>
              <MathTex tex={f.tex} block className="text-base text-white" />
            </div>
          ))}
        </div>
      ),
    },
    {
      tag: "Slide 7 · Step-by-Step Working",
      title: "Live Calculated Vectors",
      subtitle: "Directly computed by the NumPy engine from your current inputs.",
      body: (
        <div className="mx-auto max-w-2xl space-y-4">
          <div className="rounded-xl border border-amber-400/25 bg-amber-500/10 p-4 text-center">
            <MathTex tex={`G = [${G.map(fmtP).join(",\\;")}]\\text{ kWh}`} block className="text-xl text-amber-200" />
          </div>
          <div className="rounded-xl border border-cyan-400/25 bg-cyan-500/10 p-4 text-center">
            <MathTex tex={`D = [${D.map(fmtP).join(",\\;")}]\\text{ kWh}`} block className="text-xl text-cyan-200" />
          </div>
          <div className="rounded-xl border border-emerald-400/25 bg-emerald-500/10 p-4 text-center">
            <MathTex tex={`N = G - D = [${N.map(fmtP).join(",\\;")}]\\text{ kWh}`} block className="text-xl text-emerald-200" />
          </div>
        </div>
      ),
    },
    {
      tag: "Slide 8 · Simulation Demo",
      title: "Period-by-Period Battery Transition",
      subtitle: `Capacity: ${sim.battery_capacity_kwh} kWh · Initial: ${sim.initial_charge_kwh} kWh · ηc=${params.charge_efficiency}, ηd=${params.discharge_efficiency}`,
      body: (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {sim.periods.map((p) => (
            <div key={p.period} className="rounded-2xl border border-white/10 bg-navy-900/70 p-4">
              <p className="font-display text-lg font-bold text-white">{p.period}</p>
              <p className="text-xs text-cyan-300">{p.status}</p>
              <div className="mt-3 space-y-1 text-xs text-slate-300 font-mono">
                <p>Gen G: {p.generation_kwh.toFixed(2)} kWh</p>
                <p>Demand D: {p.demand_kwh.toFixed(2)} kWh</p>
                <p>Net N: {p.net_kwh >= 0 ? "+" : ""}{p.net_kwh.toFixed(2)} kWh</p>
                <p className="pt-1 font-bold text-emerald-400">
                  Battery After: {p.battery_charge_after_kwh.toFixed(2)} kWh
                </p>
              </div>
            </div>
          ))}
        </div>
      ),
    },
    {
      tag: "Slide 9 · Results",
      title: "Key Exhibition Results",
      subtitle: "Live metrics from the current simulation configuration.",
      body: (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {[
            { label: "Total Solar Gen", val: `${sim.total_generation_kwh.toFixed(2)} kWh`, col: "text-amber-400" },
            { label: "Demand Coverage", val: `${sim.metrics.self_sufficiency_pct.toFixed(1)}%`, col: "text-emerald-400" },
            { label: "Final Battery", val: `${sim.final_charge_kwh.toFixed(2)} kWh`, col: "text-cyan-400" },
            { label: "Unmet Shortage", val: `${sim.total_shortage_kwh.toFixed(2)} kWh`, col: sim.total_shortage_kwh > 0 ? "text-rose-400" : "text-emerald-300" },
          ].map((k) => (
            <div key={k.label} className="rounded-2xl border border-white/10 bg-navy-900/75 p-5 text-center">
              <p className="text-xs text-slate-400">{k.label}</p>
              <p className={`mt-2 font-display text-3xl font-bold ${k.col}`}>{k.val}</p>
            </div>
          ))}
        </div>
      ),
    },
    {
      tag: "Slide 10 · Advantages",
      title: "Strengths of the SmartSolar System",
      subtitle: "Why matrix-based simulation shines in engineering education & design.",
      body: (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {[
            "Scales cleanly to any number of solar panels and time periods using NumPy arrays.",
            "Instant visual feedback links abstract Linear Algebra directly to physical energy outcomes.",
            "Includes realistic charging/discharging conversion efficiencies and strict capacity bounds.",
            "Interactive 3D Digital Twin, Sankey flows, and KaTeX equations make explaining effortless.",
          ].map((a) => (
            <div key={a} className="rounded-xl border border-emerald-400/25 bg-emerald-500/10 p-4 text-sm text-slate-200">
              ✓ {a}
            </div>
          ))}
        </div>
      ),
    },
    {
      tag: "Slide 11 · Limitations",
      title: "Honest Scope & Limitations",
      subtitle: "Academic transparency for teachers and judges.",
      body: (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {[
            "Uses deterministic rule-based energy management rather than LP/MILP or predictive AI optimization.",
            "Inputs represent illustrative simulation scenarios rather than live physical IoT sensor hardware.",
            "Models discrete periods (Morning, Afternoon, Evening) rather than continuous second-by-second power.",
            "Grid export tariffs and dynamic battery degradation over years are not yet modeled.",
          ].map((l) => (
            <div key={l} className="rounded-xl border border-amber-400/25 bg-amber-500/10 p-4 text-sm text-slate-200">
              • {l}
            </div>
          ))}
        </div>
      ),
    },
    {
      tag: "Slide 12 · Conclusion",
      title: "Thank You — Questions?",
      subtitle: "LG-15: Smart Solar Energy Optimization and Power Management System Using Linear Algebra",
      body: (
        <div className="mx-auto max-w-2xl space-y-4 text-center">
          <p className="text-base leading-relaxed text-slate-300">
            By combining <strong className="text-cyan-300">Linear Algebra (G = 1ᵀS, N = G − D)</strong> with battery constraint modeling, SmartSolar clearly demonstrates how mathematics enables cleaner, more reliable renewable energy systems.
          </p>
          <p className="font-mono text-xs text-emerald-400">
            Press Esc or click Close to return to the live interactive dashboard.
          </p>
        </div>
      ),
    },
  ];

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") setSlide((s) => Math.min(slides.length - 1, s + 1));
      if (e.key === "ArrowLeft") setSlide((s) => Math.max(0, s - 1));
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, slides.length, onClose]);

  if (!open) return null;
  const active = slides[slide];

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-[#060C18] solar-grid-bg text-white">
      {/* Top Bar */}
      <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
        <div className="flex items-center gap-3">
          <span className="rounded-full bg-cyan-500/20 px-3 py-1 font-mono text-xs font-semibold text-cyan-300">
            Presentation Mode
          </span>
          <span className="text-xs text-slate-400">{active.tag}</span>
        </div>
        <button
          onClick={onClose}
          className="flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3.5 py-1.5 text-xs font-semibold text-slate-200 hover:bg-rose-500/20 hover:text-rose-300"
        >
          <X className="h-4 w-4" />
          Exit Presentation
        </button>
      </div>

      {/* Main Slide Area */}
      <div className="flex flex-1 items-center justify-center px-6 py-8">
        <AnimatePresence mode="wait">
          <motion.div
            key={slide}
            initial={{ opacity: 0, x: 40 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -40 }}
            transition={{ duration: 0.28 }}
            className="glass-card animated-border w-full max-w-5xl rounded-3xl p-8 sm:p-12"
          >
            <p className="mb-2 text-center font-mono text-xs uppercase tracking-widest text-cyan-400">
              {active.tag}
            </p>
            <h2 className="text-center font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
              {active.title}
            </h2>
            <p className="mx-auto mt-2 max-w-3xl text-center text-sm text-slate-400">
              {active.subtitle}
            </p>
            <div className="mt-8">{active.body}</div>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Bottom Controls */}
      <div className="flex items-center justify-between border-t border-white/10 px-6 py-4">
        <button
          onClick={() => setSlide((s) => Math.max(0, s - 1))}
          disabled={slide === 0}
          className="flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-xs font-semibold text-white disabled:opacity-30"
        >
          <ChevronLeft className="h-4 w-4" />
          Previous
        </button>

        <div className="flex items-center gap-1.5">
          {slides.map((_, i) => (
            <button
              key={i}
              onClick={() => setSlide(i)}
              className={`h-2 rounded-full transition-all ${
                i === slide ? "w-6 bg-cyan-400" : "w-2 bg-white/25 hover:bg-white/50"
              }`}
              aria-label={`Go to slide ${i + 1}`}
            />
          ))}
        </div>

        <button
          onClick={() => setSlide((s) => Math.min(slides.length - 1, s + 1))}
          disabled={slide === slides.length - 1}
          className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-cyan-400 to-emerald-400 px-4 py-2 text-xs font-bold text-slate-950 disabled:opacity-30"
        >
          Next
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
