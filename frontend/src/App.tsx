import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Activity,
  AlertTriangle,
  BatteryCharging,
  Box,
  CheckCircle2,
  Cpu,
  DollarSign,
  Leaf,
  LayoutDashboard,
  Moon,
  Sigma,
  Sparkles,
  Sun,
  Zap,
  GitBranch,
  Sliders,
  BookOpen,
  Calculator,
  PlayCircle,
  Presentation,
} from "lucide-react";

import type { ActiveTab, PresetScenario, SimulationParams, SimulationResponse } from "./types/solar";
import { DEFAULT_PARAMS, FALLBACK_PRESETS, fetchDefaults, runSimulation, simulateLocally } from "./lib/solarEngine";
import { BatteryGauge } from "./components/BatteryGauge";
import { EnergyFlowSankey } from "./components/EnergyFlowSankey";
import { SolarHouse3D } from "./components/SolarHouse3D";
import { LinearAlgebraLab } from "./components/LinearAlgebraLab";
import { BatteryTrajectoryChart, GenerationDemandChart, PanelContributionChart } from "./components/ChartsSection";
import { HowItWorksPage } from "./components/HowItWorksPage";
import { FormulaLabPage } from "./components/FormulaLabPage";
import { AnimatedDemoPage } from "./components/AnimatedDemoPage";
import { PresentationMode } from "./components/PresentationMode";

const NAV_ITEMS: { id: ActiveTab; label: string; icon: typeof LayoutDashboard }[] = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "howitworks", label: "How It Works", icon: BookOpen },
  { id: "formulas", label: "Formulas", icon: Calculator },
  { id: "demo", label: "Live Demo", icon: PlayCircle },
  { id: "twin3d", label: "3D Twin", icon: Box },
  { id: "algebra", label: "Editor", icon: Sigma },
  { id: "flow", label: "Energy Flow", icon: GitBranch },
  { id: "battery", label: "Battery", icon: BatteryCharging },
];

export default function App() {
  const [darkMode, setDarkMode] = useState(true);
  const [activeTab, setActiveTab] = useState<ActiveTab>("overview");
  const [params, setParams] = useState<SimulationParams>(DEFAULT_PARAMS);
  const [sim, setSim] = useState<SimulationResponse>(() => simulateLocally(DEFAULT_PARAMS));
  const [presets, setPresets] = useState<PresetScenario[]>(FALLBACK_PRESETS);
  const [selectedPreset, setSelectedPreset] = useState<string>("default");
  const [apiOnline, setApiOnline] = useState<boolean>(false);
  // Default to Evening (end-of-day) so 3D Twin matches Final Battery Reserve & Battery Status on first load
  const [activePeriodIndex, setActivePeriodIndex] = useState<number>(2);
  const [autoRotate, setAutoRotate] = useState<boolean>(true);
  const [presenting, setPresenting] = useState<boolean>(false);

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) root.classList.add("dark");
    else root.classList.remove("dark");
  }, [darkMode]);

  useEffect(() => {
    let mounted = true;
    fetchDefaults().then(({ data, online }) => {
      if (!mounted) return;
      setApiOnline(online);
      setPresets(data.presets);
      setParams({ ...data.default_params, period_labels: data.period_labels, eco_mode: false });
      setSim(data.simulation);
    });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    // Immediate optimistic local calculation for zero-lag sliders/matrix edits
    setSim(simulateLocally(params));
    const timer = setTimeout(() => {
      runSimulation(params).then(({ data, online }) => {
        setApiOnline(online);
        setSim(data);
      });
    }, 180);
    return () => clearTimeout(timer);
  }, [params]);

  const applyPreset = (presetId: string) => {
    setSelectedPreset(presetId);
    const p = presets.find((x) => x.id === presetId);
    if (!p) return;
    setParams({
      solar_matrix: p.solar_matrix.map((r) => [...r]),
      demand_vector: [...p.demand_vector],
      battery_capacity: p.battery_capacity,
      initial_charge: p.initial_charge,
      charge_efficiency: p.charge_efficiency,
      discharge_efficiency: p.discharge_efficiency,
      period_labels: params.period_labels,
      eco_mode: params.eco_mode,
    });
  };

  const toggleEcoMode = () => {
    setParams((prev) => ({ ...prev, eco_mode: !prev.eco_mode }));
  };

  const resetDefaults = () => {
    applyPreset("default");
  };

  const finalStatus =
    sim.total_shortage_kwh > 0
      ? "Deficit Alert"
      : sim.total_curtailed_kwh > 0
      ? "Saturated"
      : "Optimal";

  return (
    <div className="relative min-h-screen solar-grid-bg transition-colors duration-300">
      {/* Ambient Radial Neon Glows */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -left-28 -top-28 h-[420px] w-[420px] rounded-full bg-cyan-500/15 blur-[110px]" />
        <div className="absolute right-[-120px] top-10 h-[380px] w-[380px] rounded-full bg-emerald-500/12 blur-[120px]" />
        <div className="absolute bottom-[-120px] left-1/3 h-[360px] w-[360px] rounded-full bg-violet-500/12 blur-[120px]" />
      </div>

      <div className="relative z-10 mx-auto max-w-[1440px] px-4 pb-10 pt-4 sm:px-6">
        {/* Top Ekova-style Glass Navbar */}
        <header className="glass-card mb-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl px-4 py-3 sm:px-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400 via-emerald-400 to-cyan-400 text-slate-950 shadow-glowSolar">
              <Zap className="h-5 w-5 fill-slate-950" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-display text-lg font-bold tracking-tight">SmartSolar</h1>
                <span className="rounded-full bg-cyan-500/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-cyan-400">
                  LG-15
                </span>
              </div>
              <p className="text-[11px] text-slate-400">Linear Algebra Energy Optimization</p>
            </div>
          </div>

          {/* Pill Navigation Tabs */}
          <nav className="flex flex-wrap items-center gap-1 rounded-full border border-white/10 bg-navy-900/50 p-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`relative flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                    active ? "text-slate-950" : "text-slate-400 hover:text-slate-100"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="navPill"
                      className="absolute inset-0 rounded-full bg-gradient-to-r from-cyan-400 via-emerald-400 to-amber-300 shadow-glowCyan"
                      transition={{ type: "spring", stiffness: 380, damping: 32 }}
                    />
                  )}
                  <Icon className="relative z-10 h-3.5 w-3.5" />
                  <span className="relative z-10">{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Right Controls: Presentation Mode, API Status, Theme Toggle */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => setPresenting(true)}
              className="flex items-center gap-1.5 rounded-full bg-gradient-to-r from-violet-500 to-cyan-500 px-3.5 py-1.5 text-xs font-bold text-white shadow-glowPurple transition hover:opacity-90"
            >
              <Presentation className="h-3.5 w-3.5" />
              <span>Present</span>
            </button>

            <div
              className={`hidden items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-medium xl:flex ${
                apiOnline
                  ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-400"
                  : "border-amber-500/30 bg-amber-500/10 text-amber-400"
              }`}
              title={apiOnline ? "Connected to FastAPI NumPy backend" : "Running instant client-side fallback"}
            >
              <Cpu className="h-3.5 w-3.5" />
              <span>{apiOnline ? "FastAPI · NumPy" : "Local Engine"}</span>
            </div>

            <button
              onClick={() => setDarkMode((d) => !d)}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-slate-300 transition hover:border-cyan-400/50 hover:text-cyan-300"
              title="Toggle Dark / Light mode"
            >
              {darkMode ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4 text-slate-700" />}
            </button>
          </div>
        </header>

        {/* Preset Scenario Bar + Alert Banner */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="flex items-center gap-1 text-xs font-medium text-slate-400">
              <Sparkles className="h-3.5 w-3.5 text-amber-400" />
              Presets:
            </span>
            {presets.map((preset) => (
              <button
                key={preset.id}
                onClick={() => applyPreset(preset.id)}
                className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                  selectedPreset === preset.id
                    ? "bg-cyan-500/20 text-cyan-300 ring-1 ring-cyan-400/50"
                    : "bg-white/5 text-slate-400 hover:bg-white/10 hover:text-slate-200"
                }`}
              >
                {preset.name}
              </button>
            ))}
          </div>

          <div
            className={`flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-semibold ${
              sim.total_shortage_kwh > 0
                ? "bg-rose-500/15 text-rose-400 ring-1 ring-rose-500/30"
                : sim.total_curtailed_kwh > 0
                ? "bg-amber-500/15 text-amber-300 ring-1 ring-amber-400/30"
                : "bg-emerald-500/15 text-emerald-400 ring-1 ring-emerald-500/30"
            }`}
          >
            {sim.total_shortage_kwh > 0 ? (
              <>
                <AlertTriangle className="h-3.5 w-3.5" />
                Deficit Alert: -{sim.total_shortage_kwh.toFixed(2)} kWh Unmet
              </>
            ) : sim.total_curtailed_kwh > 0 ? (
              <>
                <AlertTriangle className="h-3.5 w-3.5" />
                Battery Full · {sim.total_curtailed_kwh.toFixed(2)} kWh Curtailed
              </>
            ) : (
              <>
                <CheckCircle2 className="h-3.5 w-3.5" />
                Balanced · 0.00 kWh Shortage
              </>
            )}
          </div>
        </div>

        {/* Main Tab Content with Smooth Framer Motion Transitions */}
        <AnimatePresence mode="wait">
          <motion.main
            key={activeTab}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.24 }}
          >
            {activeTab === "overview" && (
              <div className="space-y-6">
                {/* KPI Cards Row */}
                <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                  {[
                    {
                      label: "Total Solar Generation (ΣG)",
                      value: `${sim.total_generation_kwh.toFixed(2)} kWh`,
                      sub: `${sim.linear_algebra.num_panels} panels · Peak ${sim.linear_algebra.peak_generation.toFixed(1)} kWh`,
                      icon: Sun,
                      accent: "from-amber-400/20 to-amber-500/5 text-amber-400 border-amber-400/25",
                    },
                    {
                      label: "Total Demand (ΣD)",
                      value: `${sim.total_demand_kwh.toFixed(2)} kWh`,
                      sub: `Self-sufficiency: ${sim.metrics.self_sufficiency_pct.toFixed(1)}%`,
                      icon: Activity,
                      accent: "from-cyan-400/20 to-cyan-500/5 text-cyan-400 border-cyan-400/25",
                    },
                    {
                      label: "Final Battery Reserve",
                      value: `${sim.final_charge_kwh.toFixed(2)} kWh`,
                      sub: `Day-End SOC: ${sim.metrics.final_soc_pct.toFixed(1)}% of ${sim.battery_capacity_kwh.toFixed(1)} kWh`,
                      icon: BatteryCharging,
                      accent: "from-emerald-400/20 to-emerald-500/5 text-emerald-400 border-emerald-400/25",
                    },
                    {
                      label: "Carbon & Cost Impact",
                      value: `${sim.metrics.co2_saved_kg.toFixed(1)} kg CO₂`,
                      sub: `Est. saved $${sim.metrics.cost_saved_usd.toFixed(2)}`,
                      icon: Leaf,
                      accent: "from-violet-400/20 to-violet-500/5 text-violet-400 border-violet-400/25",
                    },
                  ].map((kpi) => {
                    const Icon = kpi.icon;
                    return (
                      <motion.div
                        key={kpi.label}
                        whileHover={{ y: -3 }}
                        className={`glass-card rounded-2xl border bg-gradient-to-br p-4 ${kpi.accent}`}
                      >
                        <div className="flex items-start justify-between">
                          <span className="text-xs font-medium text-slate-400">{kpi.label}</span>
                          <div className="rounded-xl bg-white/10 p-2">
                            <Icon className="h-4 w-4" />
                          </div>
                        </div>
                        <p className="mt-2 font-display text-2xl font-bold tracking-tight text-white">
                          {kpi.value}
                        </p>
                        <p className="mt-1 text-[11px] text-slate-400">{kpi.sub}</p>
                      </motion.div>
                    );
                  })}
                </div>

                {/* Main Grid: Energy Flow Sankey + Right Sidebar Cards (Eco Mode & Battery Gauge) */}
                <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
                  <div className="glass-card animated-border rounded-2xl p-5 xl:col-span-8">
                    <div className="mb-3 flex items-center justify-between">
                      <div>
                        <h2 className="font-display text-lg font-semibold">Live Energy Flow</h2>
                        <p className="text-xs text-slate-400">Sources → Allocation → Time-Period Usage</p>
                      </div>
                      <button
                        onClick={() => setActiveTab("flow")}
                        className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-cyan-300 transition hover:bg-cyan-500/15"
                      >
                        Expand Flow ↗
                      </button>
                    </div>
                    <EnergyFlowSankey sim={sim} />
                  </div>

                  <div className="space-y-4 xl:col-span-4">
                    {/* SolarSync-inspired Eco Mode Card */}
                    <div
                      className={`rounded-2xl p-4 transition-all ${
                        params.eco_mode
                          ? "bg-gradient-to-r from-amber-400 via-orange-400 to-amber-500 text-slate-950 shadow-glowSolar"
                          : "glass-card"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <h3 className="font-display text-base font-bold">Eco Mode</h3>
                          <p className={`text-xs ${params.eco_mode ? "text-slate-900/80" : "text-slate-400"}`}>
                            {params.eco_mode
                              ? "Solar self-consumption prioritized (+8% savings)"
                              : "Enable smart peak-shaving optimization"}
                          </p>
                        </div>
                        <button
                          onClick={toggleEcoMode}
                          className={`relative h-7 w-13 rounded-full p-1 transition ${
                            params.eco_mode ? "bg-emerald-500" : "bg-slate-700"
                          }`}
                          style={{ width: "52px" }}
                          aria-label="Toggle Eco Mode"
                        >
                          <motion.div
                            animate={{ x: params.eco_mode ? 24 : 0 }}
                            transition={{ type: "spring", stiffness: 500, damping: 30 }}
                            className="h-5 w-5 rounded-full bg-white shadow"
                          />
                        </button>
                      </div>
                    </div>

                    {/* Ekova-inspired Battery Status Gauge */}
                    <div className="glass-card rounded-2xl p-4">
                      <div className="mb-1 flex items-center justify-between">
                        <div>
                          <h3 className="font-display text-sm font-semibold">Battery Status</h3>
                          <p className="text-[10px] text-slate-400">End-of-Day Reserve</p>
                        </div>
                        <button
                          onClick={() => setActiveTab("battery")}
                          className="text-[11px] text-cyan-400 hover:underline"
                        >
                          Tune Params ↗
                        </button>
                      </div>
                      <BatteryGauge
                        percent={sim.metrics.final_soc_pct}
                        chargeKwh={sim.final_charge_kwh}
                        capacityKwh={sim.battery_capacity_kwh}
                        status={finalStatus}
                      />
                    </div>
                  </div>
                </div>

                {/* Second Row: Interactive 3D Preview + Animated Charts */}
                <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
                  <div className="xl:col-span-5">
                    <SolarHouse3D
                      sim={sim}
                      activePeriodIndex={activePeriodIndex}
                      onSelectPeriod={setActivePeriodIndex}
                      autoRotate={autoRotate}
                      onToggleAutoRotate={() => setAutoRotate((r) => !r)}
                      compact
                    />
                  </div>
                  <div className="glass-card rounded-2xl p-5 xl:col-span-7">
                    <div className="mb-3 flex items-center justify-between">
                      <div>
                        <h3 className="font-display text-base font-semibold">
                          Generation (G) vs. Demand (D)
                        </h3>
                        <p className="text-xs text-slate-400">Net energy balance N = G - D across periods</p>
                      </div>
                      <div className="flex items-center gap-3 text-[11px] text-slate-400">
                        <span className="flex items-center gap-1.5">
                          <span className="h-2.5 w-2.5 rounded-sm bg-amber-400" /> Generation
                        </span>
                        <span className="flex items-center gap-1.5">
                          <span className="h-2.5 w-2.5 rounded-sm bg-cyan-400" /> Demand
                        </span>
                      </div>
                    </div>
                    <GenerationDemandChart sim={sim} />
                  </div>
                </div>
              </div>
            )}

            {activeTab === "howitworks" && <HowItWorksPage params={params} sim={sim} />}

            {activeTab === "formulas" && <FormulaLabPage params={params} sim={sim} />}

            {activeTab === "demo" && <AnimatedDemoPage sim={sim} />}

            {activeTab === "twin3d" && (
              <div className="space-y-6">
                <div className="glass-card rounded-2xl p-5">
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="font-display text-xl font-bold">Interactive 3D Smart Solar House</h2>
                      <p className="text-xs text-slate-400">
                        Drag to orbit · Scroll to zoom · Switch Morning / Afternoon / Evening to animate sun irradiance & battery LED level
                      </p>
                    </div>
                    <div className="flex items-center gap-3 text-xs">
                      <span className="rounded-full bg-cyan-500/15 px-3 py-1 text-cyan-300">
                        Panels Active: {sim.linear_algebra.num_panels}
                      </span>
                      <span className="rounded-full bg-emerald-500/15 px-3 py-1 text-emerald-300">
                        Battery Cap: {sim.battery_capacity_kwh.toFixed(1)} kWh
                      </span>
                    </div>
                  </div>
                  <SolarHouse3D
                    sim={sim}
                    activePeriodIndex={activePeriodIndex}
                    onSelectPeriod={setActivePeriodIndex}
                    autoRotate={autoRotate}
                    onToggleAutoRotate={() => setAutoRotate((r) => !r)}
                  />
                </div>
              </div>
            )}

            {activeTab === "algebra" && (
              <LinearAlgebraLab
                params={params}
                sim={sim}
                onChangeParams={setParams}
                onReset={resetDefaults}
              />
            )}

            {activeTab === "flow" && (
              <div className="space-y-6">
                <div className="glass-card animated-border rounded-2xl p-6">
                  <h2 className="font-display text-xl font-bold">Sankey Energy Distribution</h2>
                  <p className="mb-5 text-xs text-slate-400">
                    Real-time visualization tracing solar generation matrix S and initial battery storage into direct load, stored energy, and period demands.
                  </p>
                  <EnergyFlowSankey sim={sim} />
                </div>

                <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                  <div className="glass-card rounded-2xl p-5">
                    <h3 className="mb-1 font-display text-base font-semibold">Per-Panel Total Contribution</h3>
                    <p className="mb-4 text-xs text-slate-400">Row summation of Solar Matrix S</p>
                    <PanelContributionChart sim={sim} />
                  </div>
                  <div className="glass-card rounded-2xl p-5">
                    <h3 className="mb-1 font-display text-base font-semibold">Energy Balance Summary</h3>
                    <p className="mb-4 text-xs text-slate-400">Derived economic & environmental metrics</p>
                    <div className="grid grid-cols-2 gap-3">
                      {[
                        { label: "Direct Solar Used", val: `${sim.metrics.direct_solar_used_kwh.toFixed(2)} kWh`, icon: Sun, col: "text-amber-400" },
                        { label: "Battery Delivered", val: `${sim.metrics.battery_delivered_kwh.toFixed(2)} kWh`, icon: BatteryCharging, col: "text-emerald-400" },
                        { label: "CO₂ Avoided", val: `${sim.metrics.co2_saved_kg.toFixed(2)} kg`, icon: Leaf, col: "text-cyan-400" },
                        { label: "Est. Cost Savings", val: `$${sim.metrics.cost_saved_usd.toFixed(2)}`, icon: DollarSign, col: "text-violet-400" },
                      ].map((m) => {
                        const Icon = m.icon;
                        return (
                          <div key={m.label} className="rounded-xl border border-white/10 bg-navy-900/50 p-4">
                            <Icon className={`mb-2 h-4 w-4 ${m.col}`} />
                            <p className="text-[11px] text-slate-400">{m.label}</p>
                            <p className="font-display text-lg font-bold text-white">{m.val}</p>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeTab === "battery" && (
              <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
                {/* Interactive Parameter Sliders */}
                <div className="glass-card rounded-2xl p-5 xl:col-span-5">
                  <div className="mb-4 flex items-center gap-2">
                    <Sliders className="h-4 w-4 text-cyan-400" />
                    <h2 className="font-display text-lg font-semibold">Battery Storage Controls</h2>
                  </div>

                  <div className="space-y-5">
                    <div>
                      <div className="mb-1.5 flex justify-between text-xs">
                        <span className="text-slate-300">Battery Capacity</span>
                        <span className="font-mono font-bold text-cyan-400">{params.battery_capacity.toFixed(1)} kWh</span>
                      </div>
                      <input
                        type="range"
                        min={1}
                        max={30}
                        step={0.5}
                        value={params.battery_capacity}
                        onChange={(e) => {
                          const cap = parseFloat(e.target.value);
                          setParams((prev) => ({
                            ...prev,
                            battery_capacity: cap,
                            initial_charge: Math.min(prev.initial_charge, cap),
                          }));
                        }}
                        className="solar-slider w-full"
                      />
                    </div>

                    <div>
                      <div className="mb-1.5 flex justify-between text-xs">
                        <span className="text-slate-300">Initial Charge</span>
                        <span className="font-mono font-bold text-emerald-400">{params.initial_charge.toFixed(1)} kWh</span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={params.battery_capacity}
                        step={0.1}
                        value={Math.min(params.initial_charge, params.battery_capacity)}
                        onChange={(e) =>
                          setParams((prev) => ({ ...prev, initial_charge: parseFloat(e.target.value) }))
                        }
                        className="solar-slider w-full"
                      />
                    </div>

                    <div>
                      <div className="mb-1.5 flex justify-between text-xs">
                        <span className="text-slate-300">Charging Efficiency (ηc)</span>
                        <span className="font-mono font-bold text-amber-400">
                          {(params.charge_efficiency * 100).toFixed(0)}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0.5}
                        max={1}
                        step={0.01}
                        value={params.charge_efficiency}
                        onChange={(e) =>
                          setParams((prev) => ({ ...prev, charge_efficiency: parseFloat(e.target.value) }))
                        }
                        className="solar-slider w-full"
                      />
                    </div>

                    <div>
                      <div className="mb-1.5 flex justify-between text-xs">
                        <span className="text-slate-300">Discharging Efficiency (ηd)</span>
                        <span className="font-mono font-bold text-violet-400">
                          {(params.discharge_efficiency * 100).toFixed(0)}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0.5}
                        max={1}
                        step={0.01}
                        value={params.discharge_efficiency}
                        onChange={(e) =>
                          setParams((prev) => ({ ...prev, discharge_efficiency: parseFloat(e.target.value) }))
                        }
                        className="solar-slider w-full"
                      />
                    </div>
                  </div>

                  <div className="mt-6 rounded-xl border border-white/10 bg-navy-900/50 p-3.5 text-xs text-slate-400">
                    <p className="font-semibold text-slate-200">Simulation Equation</p>
                    <p className="mt-1 font-mono text-[11px] text-cyan-300">
                      C(t+1) = min(C_max, C(t) + ηc · max(G_t - D_t, 0))
                    </p>
                    <p className="mt-0.5 font-mono text-[11px] text-emerald-300">
                      C(t+1) = max(0, C(t) - max(D_t - G_t, 0) / ηd)
                    </p>
                  </div>
                </div>

                {/* Battery Charge Trajectory & Gauge */}
                <div className="space-y-6 xl:col-span-7">
                  <div className="glass-card rounded-2xl p-5">
                    <h3 className="mb-1 font-display text-base font-semibold">Battery Charge Trajectory</h3>
                    <p className="mb-3 text-xs text-slate-400">State of charge across Initial → Morning → Afternoon → Evening</p>
                    <BatteryTrajectoryChart sim={sim} />
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="glass-card flex items-center justify-center rounded-2xl p-4">
                      <BatteryGauge
                        percent={sim.metrics.final_soc_pct}
                        chargeKwh={sim.final_charge_kwh}
                        capacityKwh={sim.battery_capacity_kwh}
                        status={finalStatus}
                      />
                    </div>
                    <div className="glass-card flex flex-col justify-center gap-3 rounded-2xl p-5 text-sm">
                      <div className="flex justify-between">
                        <span className="text-slate-400">Total Stored</span>
                        <span className="font-mono font-bold text-emerald-400">+{sim.total_stored_kwh.toFixed(2)} kWh</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">Battery Delivered</span>
                        <span className="font-mono font-bold text-cyan-400">{sim.metrics.battery_delivered_kwh.toFixed(2)} kWh</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">Curtailed Surplus</span>
                        <span className="font-mono font-bold text-amber-400">{sim.total_curtailed_kwh.toFixed(2)} kWh</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">Unmet Shortage</span>
                        <span className="font-mono font-bold text-rose-400">{sim.total_shortage_kwh.toFixed(2)} kWh</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </motion.main>
        </AnimatePresence>

        {/* Footer */}
        <footer className="mt-8 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-4 text-[11px] text-slate-500">
          <span>LG-15 · Smart Solar Energy Optimization & Power Management System Using Linear Algebra</span>
          <span>Powered by React · Vite · Tailwind · Framer Motion · KaTeX · Three.js · FastAPI · NumPy</span>
        </footer>
      </div>

      {/* Full-Screen Presentation Mode Overlay */}
      <PresentationMode
        open={presenting}
        onClose={() => setPresenting(false)}
        params={params}
        sim={sim}
      />
    </div>
  );
}
