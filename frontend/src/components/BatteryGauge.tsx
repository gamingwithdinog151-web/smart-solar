import { motion } from "framer-motion";
import { Zap } from "lucide-react";

interface BatteryGaugeProps {
  percent: number;
  chargeKwh: number;
  capacityKwh: number;
  status: string;
}

export function BatteryGauge({ percent, chargeKwh, capacityKwh, status }: BatteryGaugeProps) {
  const clamped = Math.max(0, Math.min(100, percent));
  const segments = 40;
  const activeCount = Math.round((clamped / 100) * segments);
  const radius = 78;
  const cx = 100;
  const cy = 100;

  const isLow = clamped < 20;
  const isFull = clamped >= 95;
  const activeColor = isLow ? "#F87171" : isFull ? "#10B981" : "#FBBF24";

  return (
    <div className="flex flex-col items-center justify-center">
      <div className="relative h-[200px] w-[200px]">
        <svg viewBox="0 0 200 200" className="h-full w-full -rotate-90">
          <defs>
            <filter id="gaugeGlow" x="-30%" y="-30%" width="160%" height="160%">
              <feGaussianBlur stdDeviation="3" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>
          {Array.from({ length: segments }).map((_, i) => {
            const angle = (i / segments) * Math.PI * 2;
            const innerR = radius - 10;
            const outerR = radius + 6;
            const x1 = cx + Math.cos(angle) * innerR;
            const y1 = cy + Math.sin(angle) * innerR;
            const x2 = cx + Math.cos(angle) * outerR;
            const y2 = cy + Math.sin(angle) * outerR;
            const active = i < activeCount;

            return (
              <motion.line
                key={i}
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke={active ? activeColor : "rgba(148, 163, 184, 0.2)"}
                strokeWidth={active ? 4.5 : 3}
                strokeLinecap="round"
                filter={active ? "url(#gaugeGlow)" : undefined}
                initial={{ opacity: 0.2 }}
                animate={{ opacity: active ? 1 : 0.3 }}
                transition={{ duration: 0.25, delay: i * 0.01 }}
              />
            );
          })}
        </svg>

        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
          <div className="mb-1 flex items-center gap-1 rounded-full bg-white/5 px-2.5 py-0.5 text-[11px] font-medium text-emerald-400">
            <Zap className="h-3 w-3" />
            <span>SOC</span>
          </div>
          <motion.span
            key={clamped.toFixed(1)}
            initial={{ scale: 0.9, opacity: 0.6 }}
            animate={{ scale: 1, opacity: 1 }}
            className="font-display text-3xl font-bold tracking-tight"
          >
            {clamped.toFixed(1)}%
          </motion.span>
          <span className="mt-0.5 text-xs text-slate-400">{status}</span>
          <span className="mt-1 text-[11px] font-medium text-cyan-400">
            {chargeKwh.toFixed(2)} / {capacityKwh.toFixed(1)} kWh
          </span>
        </div>
      </div>
    </div>
  );
}
