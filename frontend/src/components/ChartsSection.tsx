import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { SimulationResponse } from "../types/solar";

interface ChartsSectionProps {
  sim: SimulationResponse;
}

const tooltipStyle = {
  backgroundColor: "rgba(8, 15, 30, 0.92)",
  border: "1px solid rgba(34, 211, 238, 0.35)",
  borderRadius: "12px",
  color: "#F8FAFC",
  fontSize: "12px",
  boxShadow: "0 12px 30px rgba(0,0,0,0.45)",
};

export function GenerationDemandChart({ sim }: ChartsSectionProps) {
  const data = sim.periods.map((p) => ({
    name: p.period,
    Generation: p.generation_kwh,
    Demand: p.demand_kwh,
    Net: p.net_kwh,
  }));

  return (
    <div className="h-[250px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} barGap={6}>
          <defs>
            <linearGradient id="barGen" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#FBBF24" />
              <stop offset="100%" stopColor="#F59E0B" stopOpacity={0.65} />
            </linearGradient>
            <linearGradient id="barDem" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#22D3EE" />
              <stop offset="100%" stopColor="#0284C7" stopOpacity={0.65} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" vertical={false} />
          <XAxis dataKey="name" stroke="#94A3B8" fontSize={12} tickLine={false} axisLine={false} />
          <YAxis stroke="#94A3B8" fontSize={11} tickLine={false} axisLine={false} unit=" kWh" width={54} />
          <Tooltip contentStyle={tooltipStyle} cursor={{ fill: "rgba(34,211,238,0.06)" }} />
          <Bar dataKey="Generation" fill="url(#barGen)" radius={[8, 8, 2, 2]} animationDuration={650} />
          <Bar dataKey="Demand" fill="url(#barDem)" radius={[8, 8, 2, 2]} animationDuration={650} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function BatteryTrajectoryChart({ sim }: ChartsSectionProps) {
  const data = [
    { name: "Initial", Charge: sim.initial_charge_kwh },
    ...sim.periods.map((p) => ({ name: p.period, Charge: p.battery_charge_after_kwh })),
  ];

  return (
    <div className="h-[250px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data}>
          <defs>
            <linearGradient id="batArea" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#10B981" stopOpacity={0.55} />
              <stop offset="100%" stopColor="#10B981" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" vertical={false} />
          <XAxis dataKey="name" stroke="#94A3B8" fontSize={12} tickLine={false} axisLine={false} />
          <YAxis
            stroke="#94A3B8"
            fontSize={11}
            tickLine={false}
            axisLine={false}
            domain={[0, Math.max(sim.battery_capacity_kwh * 1.15, 1)]}
            unit=" kWh"
            width={54}
          />
          <Tooltip contentStyle={tooltipStyle} />
          <ReferenceLine
            y={sim.battery_capacity_kwh}
            stroke="#F43F5E"
            strokeDasharray="5 5"
            label={{ value: `Max ${sim.battery_capacity_kwh.toFixed(1)} kWh`, fill: "#FB7185", fontSize: 10, position: "insideTopRight" }}
          />
          <Area
            type="monotone"
            dataKey="Charge"
            stroke="#10B981"
            strokeWidth={3}
            fill="url(#batArea)"
            dot={{ r: 5, fill: "#10B981", stroke: "#080F1E", strokeWidth: 2 }}
            activeDot={{ r: 7, fill: "#34D399" }}
            animationDuration={750}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function PanelContributionChart({ sim }: ChartsSectionProps) {
  const palette = ["#22D3EE", "#10B981", "#FBBF24", "#8B5CF6", "#38BDF8", "#34D399", "#F59E0B", "#A78BFA", "#2DD4BF", "#F472B6"];
  const data = sim.panel_totals.map((total, idx) => ({
    name: `P${idx + 1}`,
    Total: total,
  }));

  return (
    <div className="h-[220px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" vertical={false} />
          <XAxis dataKey="name" stroke="#94A3B8" fontSize={12} tickLine={false} axisLine={false} />
          <YAxis stroke="#94A3B8" fontSize={11} tickLine={false} axisLine={false} unit=" kWh" width={54} />
          <Tooltip contentStyle={tooltipStyle} />
          <Bar dataKey="Total" radius={[8, 8, 2, 2]} animationDuration={600}>
            {data.map((_, i) => (
              <Cell key={i} fill={palette[i % palette.length]} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
