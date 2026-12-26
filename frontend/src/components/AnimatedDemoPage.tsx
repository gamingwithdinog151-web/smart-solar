import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  Play,
  Pause,
  RotateCcw,
  SkipBack,
  SkipForward,
  Sun,
  Sunrise,
  Moon,
  Gauge,
} from "lucide-react";
import type { SimulationResponse } from "../types/solar";

interface AnimatedDemoPageProps {
  sim: SimulationResponse;
}

export function AnimatedDemoPage({ sim }: AnimatedDemoPageProps) {
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<number>(1);

  const periods = sim.periods;
  const current = periods[step] ?? periods[0];
  const prevCharge = current.battery_charge_before_kwh ?? sim.initial_charge_kwh;
  const cap = Math.max(0.1, sim.battery_capacity_kwh);
  const socPct = Math.min(100, (current.battery_charge_after_kwh / cap) * 100);

  useEffect(() => {
    if (!playing) return;
    const ms = 2600 / speed;
    const timer = setInterval(() => {
      setStep((s) => (s + 1) % periods.length);
    }, ms);
    return () => clearInterval(timer);
  }, [playing, speed, periods.length]);

  const stageMeta =
    step === 0
      ? {
          sky: "from-[#0F2744] via-[#1B3A5C] to-[#080F1E]",
          sunPos: { cx: 140, cy: 110 },
          sunColor: "#F59E0B",
          weather: "Clear Sunrise · Moderate Irradiance",
          icon: Sunrise,
        }
      : step === 1
      ? {
          sky: "from-[#0D3252] via-[#14476E] to-[#080F1E]",
          sunPos: { cx: 380, cy: 52 },
          sunColor: "#FDE047",
          weather: "Peak Sunlight · Maximum Irradiance",
          icon: Sun,
        }
      : {
          sky: "from-[#120F2E] via-[#1B1740] to-[#080F1E]",
          sunPos: { cx: 620, cy: 105 },
          sunColor: "#A78BFA",
          weather: "Evening / Night · Zero Solar Input",
          icon: Moon,
        };

  const StageIcon = stageMeta.icon;
  const isCharging = current.net_kwh > 0;
  const isDischarging = current.net_kwh < 0;

  return (
    <div className="space-y-6">
      <div className="glass-card animated-border rounded-2xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-xl font-bold">Animated Working Demonstration</h2>
            <p className="mt-1 text-xs text-slate-400">
              Interactive timeline synced to your live simulation results — watch sunlight, panel generation, house usage, and battery state evolve step by step.
            </p>
          </div>

          <div className="flex items-center gap-2 rounded-full border border-white/10 bg-navy-900/70 px-3 py-1.5 text-xs">
            <Gauge className="h-3.5 w-3.5 text-cyan-400" />
            <span className="text-slate-400">Speed:</span>
            {[0.5, 1, 2].map((s) => (
              <button
                key={s}
                onClick={() => setSpeed(s)}
                className={`rounded-full px-2 py-0.5 font-mono font-bold transition ${
                  speed === s ? "bg-cyan-400 text-slate-950" : "text-slate-300 hover:bg-white/10"
                }`}
              >
                {s}×
              </button>
            ))}
          </div>
        </div>

        {/* Animated Daylight Scene SVG */}
        <div className={`relative mt-5 overflow-hidden rounded-2xl border border-cyan-400/20 bg-gradient-to-b ${stageMeta.sky} p-4 transition-all duration-700`}>
          <div className="mb-2 flex items-center justify-between text-xs">
            <span className="flex items-center gap-1.5 rounded-full bg-black/35 px-3 py-1 font-semibold text-white backdrop-blur-sm">
              <StageIcon className="h-3.5 w-3.5 text-amber-300" />
              {current.period} · {stageMeta.weather}
            </span>
            <span
              className={`rounded-full px-3 py-1 font-semibold ${
                current.shortage_kwh > 0
                  ? "bg-rose-500/25 text-rose-300"
                  : isCharging
                  ? "bg-emerald-500/25 text-emerald-300"
                  : "bg-cyan-500/25 text-cyan-300"
              }`}
            >
              {current.status}
            </span>
          </div>

          <svg viewBox="0 0 760 280" className="w-full h-[260px]">
            {/* Sun Orbit Arc */}
            <path d="M 100 180 Q 380 -10 660 180" stroke="rgba(255,255,255,0.12)" strokeDasharray="6 6" fill="none" />

            {/* Moving Sun / Moon */}
            <motion.g
              animate={{ x: stageMeta.sunPos.cx, y: stageMeta.sunPos.cy }}
              transition={{ type: "spring", stiffness: 80, damping: 16 }}
            >
              <circle r="44" fill={stageMeta.sunColor} opacity="0.18" />
              <circle r="24" fill={stageMeta.sunColor} />
            </motion.g>

            {/* Solar Rays hitting Panels */}
            {current.generation_kwh > 0 && (
              <motion.line
                x1={stageMeta.sunPos.cx}
                y1={stageMeta.sunPos.cy + 26}
                x2="210"
                y2="175"
                stroke="#FDE047"
                strokeWidth="3"
                className="animate-dash-flow"
                opacity="0.7"
              />
            )}

            {/* Ground */}
            <rect x="0" y="232" width="760" height="48" fill="#0A1628" />
            <line x1="0" y1="232" x2="760" y2="232" stroke="rgba(34,211,238,0.35)" strokeWidth="2" />

            {/* Solar Panel Array */}
            <g transform="translate(130, 170)">
              <polygon points="0,35 120,0 145,25 25,60" fill="#0B2D4F" stroke="#22D3EE" strokeWidth="2" />
              <line x1="62" y1="18" x2="86" y2="42" stroke="#22D3EE" opacity="0.5" />
              <line x1="30" y1="27" x2="54" y2="51" stroke="#22D3EE" opacity="0.5" />
              <text x="72" y="78" textAnchor="middle" fill="#FDE047" fontSize="13" fontWeight="700">
                {current.generation_kwh.toFixed(2)} kWh Solar
              </text>
            </g>

            {/* Energy Flow Path: Panels -> House */}
            <path
              d="M 272 200 L 348 200"
              stroke={current.generation_kwh > 0 ? "#22D3EE" : "#475569"}
              strokeWidth="4"
              className={current.generation_kwh > 0 ? "animate-dash-flow" : ""}
            />

            {/* Smart House */}
            <g transform="translate(348, 138)">
              <polygon points="0,42 58,0 116,42" fill="#1E293B" stroke="#38BDF8" strokeWidth="2" />
              <rect x="12" y="42" width="92" height="52" rx="4" fill="#111C2E" stroke="#475569" strokeWidth="2" />
              <rect
                x="28"
                y="56"
                width="26"
                height="24"
                rx="3"
                fill={step === 2 ? "#FBBF24" : "#38BDF8"}
                opacity={step === 2 ? 0.95 : 0.7}
              />
              <rect x="66" y="60" width="22" height="34" rx="2" fill="#0F172A" stroke="#64748B" />
              <text x="58" y="112" textAnchor="middle" fill="#38BDF8" fontSize="13" fontWeight="700">
                {current.demand_kwh.toFixed(2)} kWh Load
              </text>
            </g>

            {/* Energy Flow Path: House <-> Battery */}
            <path
              d={isDischarging ? "M 548 200 L 466 200" : "M 466 200 L 548 200"}
              stroke={isCharging ? "#10B981" : isDischarging ? "#FBBF24" : "#64748B"}
              strokeWidth="4"
              className={isCharging || isDischarging ? "animate-dash-flow" : ""}
            />
            <text x="506" y="188" textAnchor="middle" fill={isCharging ? "#34D399" : isDischarging ? "#FBBF24" : "#94A3B8"} fontSize="10" fontWeight="700">
              {isCharging ? "CHARGING →" : isDischarging ? "← SUPPLYING" : "IDLE"}
            </text>

            {/* Battery Tank */}
            <g transform="translate(550, 146)">
              <rect x="18" y="-8" width="38" height="8" rx="3" fill="#475569" />
              <rect x="0" y="0" width="74" height="86" rx="10" fill="#0B1324" stroke="#10B981" strokeWidth="2.5" />
              <motion.rect
                x="6"
                width="62"
                rx="6"
                animate={{
                  y: 80 - (socPct / 100) * 74,
                  height: Math.max(4, (socPct / 100) * 74),
                  fill: socPct < 20 ? "#F87171" : socPct >= 95 ? "#10B981" : "#FBBF24",
                }}
                transition={{ duration: 0.7 }}
              />
              <text x="37" y="48" textAnchor="middle" fill="#FFFFFF" fontSize="14" fontWeight="800">
                {socPct.toFixed(0)}%
              </text>
              <text x="37" y="106" textAnchor="middle" fill="#34D399" fontSize="12" fontWeight="700">
                {current.battery_charge_after_kwh.toFixed(2)} kWh
              </text>
            </g>
          </svg>
        </div>

        {/* Timeline Controls */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                setPlaying(false);
                setStep((s) => (s - 1 + periods.length) % periods.length);
              }}
              className="rounded-xl border border-white/10 bg-white/5 p-2.5 text-slate-300 hover:bg-white/10"
              title="Previous Step"
            >
              <SkipBack className="h-4 w-4" />
            </button>
            <button
              onClick={() => setPlaying((p) => !p)}
              className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-400 to-emerald-400 px-5 py-2.5 text-xs font-bold text-slate-950 shadow-glowCyan"
            >
              {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              {playing ? "Pause Demo" : "Play Timeline"}
            </button>
            <button
              onClick={() => {
                setPlaying(false);
                setStep((s) => (s + 1) % periods.length);
              }}
              className="rounded-xl border border-white/10 bg-white/5 p-2.5 text-slate-300 hover:bg-white/10"
              title="Next Step"
            >
              <SkipForward className="h-4 w-4" />
            </button>
            <button
              onClick={() => {
                setPlaying(false);
                setStep(0);
              }}
              className="rounded-xl border border-white/10 bg-white/5 p-2.5 text-slate-300 hover:bg-white/10"
              title="Reset"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
          </div>

          <div className="flex items-center gap-2">
            {periods.map((p, idx) => (
              <button
                key={p.period}
                onClick={() => {
                  setPlaying(false);
                  setStep(idx);
                }}
                className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                  idx === step
                    ? "bg-amber-400 text-slate-950"
                    : "bg-white/5 text-slate-400 hover:bg-white/10"
                }`}
              >
                {idx + 1}. {p.period}
              </button>
            ))}
          </div>
        </div>

        {/* Live Step Readout Cards */}
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-5">
          {[
            { label: "Solar Gen G", val: `${current.generation_kwh.toFixed(2)} kWh`, col: "text-amber-400" },
            { label: "Demand D", val: `${current.demand_kwh.toFixed(2)} kWh`, col: "text-cyan-400" },
            { label: "Net (G − D)", val: `${current.net_kwh >= 0 ? "+" : ""}${current.net_kwh.toFixed(2)} kWh`, col: current.net_kwh >= 0 ? "text-emerald-400" : "text-rose-400" },
            { label: "Battery Transition", val: `${prevCharge.toFixed(2)} → ${current.battery_charge_after_kwh.toFixed(2)} kWh`, col: "text-emerald-300" },
            { label: "Unmet Demand", val: `${current.shortage_kwh.toFixed(2)} kWh`, col: current.shortage_kwh > 0 ? "text-rose-400" : "text-slate-200" },
          ].map((item) => (
            <div key={item.label} className="rounded-xl border border-white/10 bg-navy-900/60 p-3">
              <p className="text-[10px] uppercase tracking-wider text-slate-400">{item.label}</p>
              <p className={`mt-1 font-display text-sm font-bold ${item.col}`}>{item.val}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
