import { useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { ContactShadows, Float, OrbitControls } from "@react-three/drei";
import * as THREE from "three";
import { BatteryCharging, RotateCw, Sun, Sunset, Sunrise } from "lucide-react";
import type { SimulationResponse } from "../types/solar";

interface SolarHouse3DProps {
  sim: SimulationResponse;
  activePeriodIndex: number;
  onSelectPeriod: (idx: number) => void;
  autoRotate?: boolean;
  onToggleAutoRotate?: () => void;
  compact?: boolean;
}

function EnergyPulses({ intensity }: { intensity: number }) {
  const ref1 = useRef<THREE.Mesh>(null);
  const ref2 = useRef<THREE.Mesh>(null);
  const ref3 = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    const t = state.clock.getElapsedTime() * (0.7 + Math.min(intensity, 10) * 0.1);
    const items = [ref1.current, ref2.current, ref3.current];
    items.forEach((mesh, idx) => {
      if (!mesh) return;
      const p = (t + idx * 0.33) % 1;
      // Travel from roof panel edge (0.6, 2.35, 0.2) -> conduit (1.85, 1.8, 0.2) -> battery (1.85, 0.85, 0.2)
      if (p < 0.5) {
        const k = p * 2;
        mesh.position.set(0.4 + k * 1.48, 2.25 - k * 0.45, 0.15);
      } else {
        const k = (p - 0.5) * 2;
        mesh.position.set(1.88, 1.8 - k * 0.95, 0.15);
      }
      const s = intensity > 0.05 ? 0.075 : 0.03;
      mesh.scale.setScalar(s * (0.85 + Math.sin(p * Math.PI) * 0.45));
    });
  });

  const color = intensity > 0.05 ? "#22D3EE" : "#64748B";
  return (
    <>
      <mesh ref={ref1}>
        <sphereGeometry args={[1, 14, 14]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={intensity > 0.05 ? 2.4 : 0.3} />
      </mesh>
      <mesh ref={ref2}>
        <sphereGeometry args={[1, 14, 14]} />
        <meshStandardMaterial color="#10B981" emissive="#10B981" emissiveIntensity={intensity > 0.05 ? 2.2 : 0.3} />
      </mesh>
      <mesh ref={ref3}>
        <sphereGeometry args={[1, 14, 14]} />
        <meshStandardMaterial color="#FBBF24" emissive="#FBBF24" emissiveIntensity={intensity > 0.05 ? 2.0 : 0.2} />
      </mesh>
    </>
  );
}

function HouseModel({
  numPanels,
  periodGen,
  batteryPct,
  periodIndex,
}: {
  numPanels: number;
  periodGen: number;
  batteryPct: number;
  periodIndex: number;
}) {
  const glowRatio = Math.min(1, periodGen / 8);
  const clampedBattery = Math.max(0.05, Math.min(1, batteryPct / 100));

  const panelCoords = useMemo(() => {
    const count = Math.min(Math.max(numPanels, 1), 10);
    const cols = Math.min(count, 5);
    const rows = Math.ceil(count / cols);
    const list: [number, number][] = [];
    for (let i = 0; i < count; i++) {
      const r = Math.floor(i / cols);
      const c = i % cols;
      const x = (c - (cols - 1) / 2) * 0.62;
      const z = (r - (rows - 1) / 2) * 0.92;
      list.push([x, z]);
    }
    return list;
  }, [numPanels]);

  const sunPosition: [number, number, number] =
    periodIndex === 0 ? [-4.8, 3.2, -2.0] : periodIndex === 1 ? [0.4, 5.2, -2.4] : [4.6, 2.3, -2.2];
  const sunColor = periodIndex === 0 ? "#F59E0B" : periodIndex === 1 ? "#FDE047" : "#8B5CF6";
  const windowGlow = periodIndex === 2 ? "#FBBF24" : "#38BDF8";
  const windowIntensity = periodIndex === 2 ? 1.45 : 0.55;
  const batColor = batteryPct < 20 ? "#F87171" : batteryPct >= 90 ? "#10B981" : "#FBBF24";

  return (
    <group position={[0, -0.4, 0]}>
      {/* Architectural plinth / lawn base */}
      <mesh position={[0, -0.16, 0]} receiveShadow>
        <boxGeometry args={[6.4, 0.32, 5.2]} />
        <meshStandardMaterial color="#0F1B2E" roughness={0.65} metalness={0.25} />
      </mesh>
      {/* Subtle cyan glowing perimeter ring */}
      <mesh position={[0, 0.005, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[2.85, 2.94, 64]} />
        <meshBasicMaterial color="#22D3EE" transparent opacity={0.35} />
      </mesh>

      {/* Main House Volume */}
      <mesh position={[-0.25, 0.92, 0]} castShadow receiveShadow>
        <boxGeometry args={[3.7, 1.84, 2.75]} />
        <meshStandardMaterial color="#DCE6F2" roughness={0.45} metalness={0.1} />
      </mesh>

      {/* Side Garage / Tech Wing */}
      <mesh position={[1.38, 0.65, 0.25]} castShadow receiveShadow>
        <boxGeometry args={[0.92, 1.3, 2.15]} />
        <meshStandardMaterial color="#C8D6E5" roughness={0.5} metalness={0.15} />
      </mesh>

      {/* Dark Garage Door */}
      <mesh position={[1.38, 0.48, 1.34]}>
        <boxGeometry args={[0.72, 0.88, 0.05]} />
        <meshStandardMaterial color="#18263D" roughness={0.4} metalness={0.6} />
      </mesh>

      {/* Upper Floor Terrace Slab */}
      <mesh position={[-0.25, 1.88, 0]} castShadow receiveShadow>
        <boxGeometry args={[3.95, 0.14, 3.0]} />
        <meshStandardMaterial color="#1E293B" roughness={0.4} metalness={0.5} />
      </mesh>

      {/* Sloped Solar Roof Base */}
      <group position={[-0.25, 2.28, -0.05]} rotation={[0.28, 0, 0]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[3.85, 0.18, 2.65]} />
          <meshStandardMaterial color="#0F172A" roughness={0.35} metalness={0.65} />
        </mesh>

        {/* Dynamic Rooftop Solar Panels mapped to matrix S */}
        {panelCoords.map(([x, z], i) => (
          <group key={i} position={[x, 0.12, z]}>
            <mesh castShadow>
              <boxGeometry args={[0.54, 0.05, 0.8]} />
              <meshStandardMaterial
                color="#0B2545"
                emissive={periodGen > 0 ? "#22D3EE" : "#0F172A"}
                emissiveIntensity={0.12 + glowRatio * 0.65}
                roughness={0.18}
                metalness={0.85}
              />
            </mesh>
            {/* Panel grid highlight */}
            <mesh position={[0, 0.028, 0]}>
              <boxGeometry args={[0.48, 0.01, 0.74]} />
              <meshStandardMaterial
                color="#1E3A5F"
                emissive={periodGen > 0 ? "#10B981" : "#1E293B"}
                emissiveIntensity={0.1 + glowRatio * 0.4}
                metalness={0.9}
                roughness={0.12}
              />
            </mesh>
          </group>
        ))}
      </group>

      {/* Glowing Panoramic Front Windows */}
      <mesh position={[-1.05, 0.88, 1.39]}>
        <boxGeometry args={[1.35, 0.95, 0.05]} />
        <meshStandardMaterial
          color={windowGlow}
          emissive={windowGlow}
          emissiveIntensity={windowIntensity}
          roughness={0.15}
          metalness={0.3}
        />
      </mesh>
      <mesh position={[0.45, 1.05, 1.39]}>
        <boxGeometry args={[0.85, 0.62, 0.05]} />
        <meshStandardMaterial
          color={windowGlow}
          emissive={windowGlow}
          emissiveIntensity={windowIntensity}
          roughness={0.15}
        />
      </mesh>

      {/* Front Entry Door */}
      <mesh position={[0.45, 0.36, 1.39]}>
        <boxGeometry args={[0.46, 0.72, 0.06]} />
        <meshStandardMaterial color="#0F172A" roughness={0.3} metalness={0.5} />
      </mesh>

      {/* Entrance Steps */}
      <mesh position={[0.45, 0.05, 1.62]} receiveShadow>
        <boxGeometry args={[0.9, 0.1, 0.42]} />
        <meshStandardMaterial color="#334155" roughness={0.7} />
      </mesh>

      {/* Wall-Mounted Smart Battery Storage Unit */}
      <group position={[1.9, 0.78, 0.25]}>
        <mesh castShadow>
          <boxGeometry args={[0.2, 0.92, 0.56]} />
          <meshStandardMaterial color="#0B1324" roughness={0.3} metalness={0.7} />
        </mesh>
        {/* Animated LED charge bar */}
        <mesh position={[0.11, -0.34 + 0.34 * clampedBattery, 0]}>
          <boxGeometry args={[0.02, 0.68 * clampedBattery, 0.18]} />
          <meshStandardMaterial color={batColor} emissive={batColor} emissiveIntensity={1.6} />
        </mesh>
        {/* Frame border */}
        <mesh position={[0.105, 0, 0]}>
          <boxGeometry args={[0.01, 0.74, 0.24]} />
          <meshStandardMaterial color="#1E293B" transparent opacity={0.45} />
        </mesh>
      </group>

      {/* Energy Pulse Conduit Line */}
      <EnergyPulses intensity={periodGen} />

      {/* Orbiting Sun / Moon Orb */}
      <Float speed={2} rotationIntensity={0.2} floatIntensity={0.35}>
        <mesh position={sunPosition}>
          <sphereGeometry args={[0.42, 24, 24]} />
          <meshStandardMaterial color={sunColor} emissive={sunColor} emissiveIntensity={periodIndex === 2 ? 1.5 : 2.6} />
        </mesh>
      </Float>
      <pointLight position={sunPosition} intensity={periodIndex === 2 ? 1.4 : 2.8} color={sunColor} distance={14} />

      {/* Stylish minimalist trees */}
      {[-2.35, 2.38].map((tx, i) => (
        <group key={tx} position={[tx, 0, i === 0 ? -1.45 : -1.55]}>
          <mesh position={[0, 0.35, 0]} castShadow>
            <cylinderGeometry args={[0.06, 0.08, 0.7, 10]} />
            <meshStandardMaterial color="#334155" roughness={0.8} />
          </mesh>
          <mesh position={[0, 0.92, 0]} castShadow>
            <dodecahedronGeometry args={[0.38, 0]} />
            <meshStandardMaterial color={i === 0 ? "#10B981" : "#059669"} roughness={0.6} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

export function SolarHouse3D({
  sim,
  activePeriodIndex,
  onSelectPeriod,
  autoRotate = true,
  onToggleAutoRotate,
  compact = false,
}: SolarHouse3DProps) {
  const safeIdx = Math.min(Math.max(activePeriodIndex, 0), sim.periods.length - 1);
  const currentPeriod = sim.periods[safeIdx] ?? sim.periods[0];
  const batteryPct = sim.battery_capacity_kwh > 0 ? (currentPeriod.battery_charge_after_kwh / sim.battery_capacity_kwh) * 100 : 0;

  return (
    <div
      className={`relative w-full overflow-hidden rounded-2xl border border-cyan-400/20 bg-gradient-to-br from-[#071324] via-[#0B1B33] to-[#080F1E] ${
        compact ? "h-[340px]" : "h-[520px]"
      }`}
    >
      {/* Subtle blueprint grid overlay */}
      <div className="pointer-events-none absolute inset-0 solar-grid-bg opacity-45" />

      <Canvas shadows camera={{ position: [5.4, 3.8, 5.8], fov: 38 }}>
        <color attach="background" args={["#071120"]} />
        <ambientLight intensity={0.55} />
        <directionalLight position={[6, 9, 4]} intensity={1.35} castShadow shadow-mapSize={[1024, 1024]} />
        <hemisphereLight args={["#38BDF8", "#0F172A", 0.45]} />

        <HouseModel
          numPanels={sim.linear_algebra.num_panels}
          periodGen={currentPeriod.generation_kwh}
          batteryPct={batteryPct}
          periodIndex={safeIdx}
        />

        <ContactShadows position={[0, -0.55, 0]} opacity={0.5} scale={12} blur={2.4} far={5} />
        <OrbitControls
          enablePan={false}
          minDistance={5.2}
          maxDistance={12}
          maxPolarAngle={Math.PI / 2.15}
          autoRotate={autoRotate}
          autoRotateSpeed={0.85}
        />
      </Canvas>

      {/* Top Left Title Pill */}
      <div className="pointer-events-none absolute left-4 top-4 flex items-center gap-2 rounded-full border border-white/10 bg-[#080F1E]/75 px-3 py-1.5 backdrop-blur-md">
        <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
        <span className="font-display text-xs font-semibold tracking-wide text-slate-100">
          3D Digital Twin · {sim.linear_algebra.num_panels} Panels
        </span>
      </div>

      {/* Top Right Auto-rotate Toggle */}
      {onToggleAutoRotate && (
        <button
          onClick={onToggleAutoRotate}
          className="absolute right-4 top-4 flex items-center gap-1.5 rounded-full border border-white/10 bg-[#080F1E]/75 px-3 py-1.5 text-xs font-medium text-slate-200 backdrop-blur-md transition hover:border-cyan-400/50 hover:text-cyan-300"
        >
          <RotateCw className={`h-3.5 w-3.5 ${autoRotate ? "animate-spin text-cyan-400" : ""}`} style={{ animationDuration: "5s" }} />
          {autoRotate ? "Orbit On" : "Orbit Off"}
        </button>
      )}

      {/* GrindSync-style Floating Battery Callout */}
      <div className="pointer-events-none absolute bottom-16 right-4 rounded-2xl border border-emerald-400/30 bg-[#080F1E]/85 px-3.5 py-2.5 shadow-lg backdrop-blur-md">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
            <BatteryCharging className="h-4 w-4" />
          </div>
          <div>
            <p className="text-[9px] uppercase tracking-wider text-slate-400">
              {currentPeriod.period} Snapshot
            </p>
            <p className="font-display text-sm font-bold text-slate-50">
              {currentPeriod.battery_charge_after_kwh.toFixed(2)}{" "}
              <span className="text-xs font-medium text-slate-400">
                / {sim.battery_capacity_kwh.toFixed(1)} kWh
              </span>
            </p>
            <p className="text-[11px] text-emerald-400">
              {batteryPct.toFixed(1)}% SOC · {currentPeriod.status}
            </p>
            <p className="text-[10px] text-slate-400">
              Day End: {sim.final_charge_kwh.toFixed(2)} kWh ({sim.metrics.final_soc_pct.toFixed(1)}%)
            </p>
          </div>
        </div>
      </div>

      {/* Floating Generation / Net Callout */}
      <div className="pointer-events-none absolute bottom-16 left-4 rounded-2xl border border-cyan-400/25 bg-[#080F1E]/85 px-3.5 py-2 backdrop-blur-md">
        <p className="text-[10px] uppercase tracking-wider text-slate-400">{currentPeriod.period} Telemetry</p>
        <div className="mt-1 flex flex-wrap items-center gap-3 text-xs">
          <span className="font-semibold text-amber-400">G: {currentPeriod.generation_kwh.toFixed(2)} kWh</span>
          <span className="font-semibold text-cyan-400">D: {currentPeriod.demand_kwh.toFixed(2)} kWh</span>
          <span className={`font-semibold ${currentPeriod.net_kwh >= 0 ? "text-emerald-400" : "text-rose-400"}`}>
            N: {currentPeriod.net_kwh >= 0 ? "+" : ""}{currentPeriod.net_kwh.toFixed(2)} kWh
          </span>
        </div>
      </div>

      {/* Bottom Period Selector Bar */}
      <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 items-center gap-1 rounded-full border border-white/10 bg-[#080F1E]/85 p-1 backdrop-blur-md">
        {sim.periods.map((p, idx) => {
          const Icon = idx === 0 ? Sunrise : idx === 1 ? Sun : Sunset;
          const active = idx === safeIdx;
          return (
            <button
              key={p.period}
              onClick={() => onSelectPeriod(idx)}
              className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition ${
                active
                  ? "bg-gradient-to-r from-cyan-500 to-emerald-500 text-slate-950 shadow-md"
                  : "text-slate-300 hover:bg-white/10"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {p.period}
            </button>
          );
        })}
      </div>
    </div>
  );
}
