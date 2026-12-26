import { motion } from "framer-motion";
import { useState } from "react";
import { CheckCircle2 } from "lucide-react";
import type { SimulationResponse } from "../types/solar";

interface EnergyFlowSankeyProps {
  sim: SimulationResponse;
}

interface FlowNode {
  id: string;
  label: string;
  value: number;
  displayValue: number;
  color: string;
  y: number;
  h: number;
}

/**
 * Largest-remainder rounding so displayed 2-decimal node values always sum
 * identically to the column header total (eliminating 12.01 vs 12.00 mismatches).
 */
function roundLargestRemainder(values: number[], targetTotal: number): number[] {
  const targetCents = Math.round(targetTotal * 100);
  const scaled = values.map((v) => Math.max(0, v) * 100);
  const floors = scaled.map((s) => Math.floor(s));
  const remainders = scaled.map((s, idx) => ({ idx, rem: s - floors[idx] }));
  let diff = targetCents - floors.reduce((a, b) => a + b, 0);

  remainders.sort((a, b) => b.rem - a.rem);
  for (let i = 0; i < remainders.length && diff > 0; i++) {
    if (values[remainders[i].idx] > 0) {
      floors[remainders[i].idx] += 1;
      diff -= 1;
    }
  }
  // If rounding overshot targetCents, subtract from smallest positive remainders
  if (diff < 0) {
    remainders.sort((a, b) => a.rem - b.rem);
    for (let i = 0; i < remainders.length && diff < 0; i++) {
      const idx = remainders[i].idx;
      if (floors[idx] > 0) {
        floors[idx] -= 1;
        diff += 1;
      }
    }
  }
  return floors.map((c) => c / 100);
}

export function EnergyFlowSankey({ sim }: EnergyFlowSankeyProps) {
  const [hovered, setHovered] = useState<string | null>(null);

  const solarTotal = Math.max(0, sim.total_generation_kwh);
  const batteryInit = Math.max(0, sim.initial_charge_kwh);
  const shortage = Math.max(0, sim.total_shortage_kwh);

  const directSolar = Math.max(0, sim.metrics.direct_solar_used_kwh);
  const batteryDelivered = Math.max(0, sim.metrics.battery_delivered_kwh);
  const finalBattery = Math.max(0, sim.final_charge_kwh);
  const curtailed = Math.max(0, sim.total_curtailed_kwh);
  const totalChargingLoss =
    sim.metrics.total_charging_loss_kwh ??
    sim.periods.reduce((a, p) => a + (p.charging_loss_kwh ?? 0), 0);
  const totalDischargingLoss =
    sim.metrics.total_discharging_loss_kwh ??
    sim.periods.reduce((a, p) => a + (p.discharging_loss_kwh ?? 0), 0);
  const totalLosses = Math.max(0, totalChargingLoss + totalDischargingLoss);

  // Strict Energy Conservation:
  // Inputs  = Solar (ΣG) + Initial Battery (C₀) + Grid / Unmet Shortage
  // Outputs = Demand (ΣD) + Final Battery Reserve + (Losses + Curtailed)
  const totalInputs = solarTotal + batteryInit + shortage;
  const totalDemand = Math.max(0, sim.total_demand_kwh);
  const lossesAndCurtailed = totalLosses + curtailed;
  const totalOutputs = totalDemand + finalBattery + lossesAndCurtailed;
  const conservedTarget = Math.round(totalInputs * 100) / 100;

  const svgHeight = 420;
  const topPad = 24;
  const bottomPad = 36;
  const usable = svgHeight - topPad - bottomPad;

  const layoutColumn = (
    items: { id: string; label: string; value: number; color: string }[],
    gap = 12,
  ): FlowNode[] => {
    const active = items.filter((item) => item.value > 0.0001);
    const list = active.length > 0 ? active : items.slice(0, 1);
    const rounded = roundLargestRemainder(
      list.map((it) => it.value),
      conservedTarget,
    );

    const totalGap = gap * Math.max(0, list.length - 1);
    const minH = 34;
    const pool = Math.max(minH * list.length, usable - totalGap);
    const sum = Math.max(0.01, list.reduce((a, b) => a + b.value, 0));

    const rawHeights = list.map((it) => Math.max(minH, (it.value / sum) * pool));
    const rawSum = rawHeights.reduce((a, b) => a + b, 0);
    const scale = rawSum > pool ? pool / rawSum : 1;

    let cursorY = topPad;
    return list.map((it, idx) => {
      const h = Math.max(28, rawHeights[idx] * scale);
      const node: FlowNode = { ...it, displayValue: rounded[idx], y: cursorY, h };
      cursorY += h + gap;
      return node;
    });
  };

  // Column 1: Sources
  const sourceNodes = layoutColumn([
    { id: "solar", label: "Solar Array (ΣG)", value: solarTotal, color: "#22D3EE" },
    { id: "bat-init", label: "Initial Battery (C₀)", value: batteryInit, color: "#10B981" },
    { id: "grid-short", label: "Grid / Shortage", value: shortage, color: "#F43F5E" },
  ]);

  // Column 2: Allocation (exact sum = conservedTarget using largest-remainder rounding)
  const allocNodes = layoutColumn(
    [
      { id: "direct", label: "Direct Solar", value: directSolar, color: "#10B981" },
      { id: "bat-deliv", label: "Battery → Load", value: batteryDelivered, color: "#FBBF24" },
      { id: "final-bat", label: "Final Battery", value: finalBattery, color: "#34D399" },
      { id: "losses", label: "Conv. Losses", value: totalLosses, color: "#F59E0B" },
      { id: "curtailed", label: "Curtailed / Unused", value: curtailed, color: "#8B5CF6" },
    ],
    10,
  );

  // Column 3: Usage & Balance (split useful Final Battery Reserve from wasted Losses & Curtailed)
  const usageNodes = layoutColumn(
    [
      ...sim.periods.map((p, i) => ({
        id: `period-${p.period}`,
        label: `${p.period} Load`,
        value: Math.max(0, p.demand_kwh),
        color: i === 0 ? "#22D3EE" : i === 1 ? "#FBBF24" : "#8B5CF6",
      })),
      { id: "final-reserve", label: "Final Battery Reserve", value: finalBattery, color: "#34D399" },
      { id: "loss-curtail", label: "Losses & Curtailed", value: lossesAndCurtailed, color: "#F59E0B" },
    ],
    12,
  );

  const ribbonPath = (x1: number, y1: number, h1: number, x2: number, y2: number, h2: number) => {
    const mx = (x1 + x2) / 2;
    return `M ${x1} ${y1} C ${mx} ${y1}, ${mx} ${y2}, ${x2} ${y2} L ${x2} ${y2 + h2} C ${mx} ${y2 + h2}, ${mx} ${y1 + h1}, ${x1} ${y1 + h1} Z`;
  };

  const centerPath = (x1: number, y1: number, h1: number, x2: number, y2: number, h2: number) => {
    const mx = (x1 + x2) / 2;
    return `M ${x1} ${y1 + h1 / 2} C ${mx} ${y1 + h1 / 2}, ${mx} ${y2 + h2 / 2}, ${x2} ${y2 + h2 / 2}`;
  };

  const findNode = (arr: FlowNode[], id: string) => arr.find((n) => n.id === id);

  const solarNode = findNode(sourceNodes, "solar");
  const batInitNode = findNode(sourceNodes, "bat-init");
  const gridNode = findNode(sourceNodes, "grid-short");

  const directNode = findNode(allocNodes, "direct");
  const batDelivNode = findNode(allocNodes, "bat-deliv");
  const finalBatNode = findNode(allocNodes, "final-bat");
  const lossNode = findNode(allocNodes, "losses");
  const curtNode = findNode(allocNodes, "curtailed");

  const reserveOutNode = findNode(usageNodes, "final-reserve");
  const lossCurtOutNode = findNode(usageNodes, "loss-curtail");

  const ribbons: { key: string; label: string; from: FlowNode; to: FlowNode; opacity?: number }[] = [];

  // Physically accurate Source -> Allocation routing:
  // 1. Direct solar satisfies immediate demand first.
  if (solarNode && directNode) {
    ribbons.push({ key: "s-d", label: "Solar → Direct Load", from: solarNode, to: directNode, opacity: 0.72 });
  }
  // 2. Initial Battery (C₀) feeds Battery → Load FIRST (never directly to Conv. Losses).
  //    Only unused portion of C₀ stays in Final Battery.
  const batInitToLoad = Math.min(batteryInit, batteryDelivered);
  const batInitUnused = Math.max(0, batteryInit - batInitToLoad);
  const solarToBatLoad = Math.max(0, batteryDelivered - batInitToLoad);

  if (batInitNode && batDelivNode && batInitToLoad > 0.0001) {
    ribbons.push({ key: "bi-bd", label: "Initial Battery → Load", from: batInitNode, to: batDelivNode, opacity: 0.72 });
  }
  if (batInitNode && finalBatNode && batInitUnused > 0.0001) {
    ribbons.push({ key: "bi-fb", label: "Unused Initial Battery → Final Reserve", from: batInitNode, to: finalBatNode, opacity: 0.55 });
  }
  // 3. Only newly charged solar excess routes into Battery → Load, Final Battery, Conv. Losses, and Curtailed.
  if (solarNode && batDelivNode && solarToBatLoad > 0.0001) {
    ribbons.push({ key: "s-bd", label: "Solar Excess → Battery → Load", from: solarNode, to: batDelivNode, opacity: 0.65 });
  }
  if (solarNode && finalBatNode && finalBattery > batInitUnused + 0.0001) {
    ribbons.push({ key: "s-fb", label: "Solar Excess → Final Battery", from: solarNode, to: finalBatNode, opacity: 0.55 });
  }
  if (solarNode && lossNode) {
    ribbons.push({ key: "s-l", label: "Cycle Conversion Losses (Lc + Ld)", from: solarNode, to: lossNode, opacity: 0.45 });
  }
  if (solarNode && curtNode) {
    ribbons.push({ key: "s-c", label: "Solar Excess → Curtailed / Unused", from: solarNode, to: curtNode, opacity: 0.55 });
  }
  if (gridNode) {
    const eveningTarget =
      usageNodes.find((u) => u.id.startsWith("period-") && u.label.toLowerCase().includes("evening")) ??
      usageNodes[0];
    if (eveningTarget) {
      ribbons.push({ key: "g-u", label: "Grid / Shortage Backup → Demand", from: gridNode, to: eveningTarget, opacity: 0.6 });
    }
  }

  // Allocation -> Usage & Balance routing:
  const demandTargets = usageNodes.filter((u) => u.id.startsWith("period-"));
  demandTargets.forEach((target, idx) => {
    const p = sim.periods[idx];
    const usedDirect = p ? Math.min(p.generation_kwh, p.demand_kwh) : 0;
    const usedBat = p ? p.demand_supplied_by_battery_kwh : 0;
    if (usedDirect > 0.0001 && directNode) {
      ribbons.push({
        key: `dir-${target.id}`,
        label: `Direct Solar → ${target.label}`,
        from: directNode,
        to: target,
        opacity: 0.58,
      });
    }
    if (usedBat > 0.0001 && batDelivNode) {
      ribbons.push({
        key: `bat-${target.id}`,
        label: `Battery → Load → ${target.label}`,
        from: batDelivNode,
        to: target,
        opacity: 0.6,
      });
    }
  });

  // Final Battery Reserve receives ONLY from Final Battery
  if (finalBatNode && reserveOutNode) {
    ribbons.push({
      key: "fb-res",
      label: "Final Battery → Final Battery Reserve",
      from: finalBatNode,
      to: reserveOutNode,
      opacity: 0.72,
    });
  }
  // Losses & Curtailed receives ONLY from Conv. Losses and Curtailed / Unused
  if (lossNode && lossCurtOutNode) {
    ribbons.push({
      key: "l-lc",
      label: "Conv. Losses → Losses & Curtailed",
      from: lossNode,
      to: lossCurtOutNode,
      opacity: 0.55,
    });
  }
  if (curtNode && lossCurtOutNode) {
    ribbons.push({
      key: "c-lc",
      label: "Curtailed / Unused → Losses & Curtailed",
      from: curtNode,
      to: lossCurtOutNode,
      opacity: 0.6,
    });
  }

  const col1X = 24;
  const col2X = 442;
  const col3X = 740;

  const sumCol = (nodes: FlowNode[]) =>
    nodes.reduce((acc, n) => acc + n.displayValue, 0);
  const col1Sum = sumCol(sourceNodes);
  const col2Sum = sumCol(allocNodes);
  const col3Sum = sumCol(usageNodes);
  const isConserved = Math.abs(col1Sum - col3Sum) < 0.001 && Math.abs(col1Sum - col2Sum) < 0.001;

  return (
    <div className="relative w-full">
      <div className="mb-3 grid grid-cols-3 text-xs">
        <div>
          <p className="text-slate-400">1. Sources (ΣG + C₀{shortage > 0 ? " + Grid" : ""})</p>
          <p className="font-display text-lg font-semibold text-cyan-400">
            {col1Sum.toFixed(2)} kWh
          </p>
        </div>
        <div className="text-center">
          <p className="text-slate-400">2. Allocation (Balanced)</p>
          <p className="font-display text-lg font-semibold text-emerald-400">
            {col2Sum.toFixed(2)} kWh
          </p>
        </div>
        <div className="text-right">
          <p className="text-slate-400">3. Usage & Balance (ΣD + Reserve + Loss)</p>
          <p className="font-display text-lg font-semibold text-amber-400">
            {col3Sum.toFixed(2)} kWh
          </p>
        </div>
      </div>

      <div className="overflow-x-auto pb-2">
        <svg viewBox={`0 0 928 ${svgHeight}`} className="min-w-[720px] w-full h-[380px]">
          <defs>
            {ribbons.map((r) => (
              <linearGradient key={`grad-${r.key}`} id={`grad-${r.key}`} x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor={r.from.color} stopOpacity={r.opacity ?? 0.6} />
                <stop offset="100%" stopColor={r.to.color} stopOpacity={r.opacity ?? 0.65} />
              </linearGradient>
            ))}
          </defs>

          {/* Animated Ribbons */}
          {ribbons.map((r) => {
            const isSourceToAlloc = sourceNodes.includes(r.from);
            const isAllocToUsage = allocNodes.includes(r.from);
            const x1 = isSourceToAlloc ? col1X + 14 : isAllocToUsage ? col2X + 18 : col1X + 14;
            const x2 = r.to.id.startsWith("period-") || r.to.id === "final-reserve" || r.to.id === "loss-curtail" ? col3X : col2X;
            const dimmed = hovered && hovered !== r.label;

            return (
              <g key={r.key}>
                <motion.path
                  d={ribbonPath(x1, r.from.y, r.from.h * 0.85, x2, r.to.y, r.to.h * 0.85)}
                  fill={`url(#grad-${r.key})`}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: dimmed ? 0.12 : 0.78 }}
                  onMouseEnter={() => setHovered(r.label)}
                  onMouseLeave={() => setHovered(null)}
                  className="cursor-pointer transition-opacity"
                />
                <path
                  d={centerPath(x1, r.from.y, r.from.h * 0.85, x2, r.to.y, r.to.h * 0.85)}
                  stroke={r.to.color}
                  strokeWidth="1.6"
                  fill="none"
                  opacity={dimmed ? 0.15 : 0.8}
                  className="animate-dash-flow pointer-events-none"
                />
              </g>
            );
          })}

          {/* Column 1 Nodes: Sources */}
          {sourceNodes.map((n) => (
            <g key={n.id}>
              <rect x={col1X} y={n.y} width="14" height={n.h} rx="7" fill={n.color} />
              <g transform={`translate(${col1X + 24}, ${n.y + n.h / 2 - 20})`}>
                <rect width="154" height="40" rx="10" fill="rgba(8,15,30,0.92)" stroke={n.color} strokeOpacity="0.45" />
                <text x="10" y="15" fill="#94A3B8" fontSize="10">{n.label}</text>
                <text x="10" y="31" fill="#F8FAFC" fontSize="13" fontWeight="700">{n.displayValue.toFixed(2)} kWh</text>
              </g>
            </g>
          ))}

          {/* Column 2 Nodes: Allocation */}
          {allocNodes.map((n) => (
            <g key={n.id}>
              <rect x={col2X} y={n.y} width="18" height={n.h} rx="9" fill={n.color} />
              <g transform={`translate(${col2X - 150}, ${n.y + n.h / 2 - 18})`}>
                <rect width="140" height="36" rx="9" fill="rgba(8,15,30,0.94)" stroke={n.color} strokeOpacity="0.45" />
                <text x="10" y="14" fill="#94A3B8" fontSize="10">{n.label}</text>
                <text x="10" y="28" fill="#F8FAFC" fontSize="12" fontWeight="700">{n.displayValue.toFixed(2)} kWh</text>
              </g>
            </g>
          ))}

          {/* Column 3 Nodes: Usage & Balance */}
          {usageNodes.map((n) => (
            <g key={n.id}>
              <rect x={col3X} y={n.y} width="14" height={n.h} rx="7" fill={n.color} />
              <g transform={`translate(${col3X + 22}, ${n.y + n.h / 2 - 20})`}>
                <rect width="156" height="40" rx="10" fill="rgba(8,15,30,0.92)" stroke={n.color} strokeOpacity="0.45" />
                <text x="10" y="15" fill="#94A3B8" fontSize="10">{n.label}</text>
                <text x="10" y="31" fill="#F8FAFC" fontSize="13" fontWeight="700">{n.displayValue.toFixed(2)} kWh</text>
              </g>
            </g>
          ))}
        </svg>
      </div>

      {/* Footer Conservation Check & Hover Pill */}
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
        <span>
          {hovered
            ? `Flow path: ${hovered}`
            : "Hover any ribbon to trace flow · ΣG + C₀ + Shortage = ΣD + Reserve + Losses & Curtailed"}
        </span>
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`flex items-center gap-1 rounded-full px-3 py-1 font-mono text-[11px] font-semibold ${
              isConserved
                ? "bg-emerald-500/15 text-emerald-400"
                : "bg-amber-500/15 text-amber-300"
            }`}
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            In {totalInputs.toFixed(2)} = Out {totalOutputs.toFixed(2)} kWh
          </span>
          {shortage > 0 ? (
            <span className="rounded-full bg-rose-500/15 px-3 py-1 font-medium text-rose-400">
              Unmet Deficit: {shortage.toFixed(2)} kWh
            </span>
          ) : (
            <span className="rounded-full bg-cyan-500/15 px-3 py-1 font-medium text-cyan-300">
              100% Demand Covered
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
