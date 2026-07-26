import { useMemo, useState } from "react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import { AnimatePresence, motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { EASE, fmtAed, seededSeries } from "./format";

const RANGES = ["1D", "1W", "1M", "6M", "1Y", "ALL"] as const;
type Range = (typeof RANGES)[number];

const RANGE_POINTS: Record<Range, { n: number; label: (i: number) => string; drift: number }> = {
  "1D": { n: 24, label: (i) => `${9 + Math.floor(i / 2)}:${i % 2 ? "30" : "00"}`, drift: 0.1 },
  "1W": { n: 7, label: (i) => ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"][i] ?? "", drift: 0.4 },
  "1M": { n: 30, label: (i) => `${i + 1} Apr`, drift: 0.5 },
  "6M": { n: 26, label: (i) => `W${i + 1}`, drift: 0.8 },
  "1Y": { n: 12, label: (i) => ["Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec", "Jan", "Feb", "Mar", "Apr", "May"][i] ?? "", drift: 1.2 },
  ALL: { n: 36, label: (i) => `M${i + 1}`, drift: 1.5 },
};

/** Scale a unit series into AED values ending at `endValue`. */
function toValues(seed: string, n: number, endValue: number, drift: number): number[] {
  const s = seededSeries(seed, n, drift);
  const first = s[0];
  const last = s[s.length - 1];
  return s.map((v) => Math.round(((v - first) / (last - first || 1)) * 0 + (v / last) * endValue));
}

export default function PerfChart({ endValue }: { endValue: number }) {
  const [range, setRange] = useState<Range>("1M");
  const [benchmark, setBenchmark] = useState(true);

  const data = useMemo(() => {
    const cfg = RANGE_POINTS[range];
    const mine = toValues(`pf-${range}`, cfg.n, endValue, cfg.drift);
    const bench = toValues(`sp-${range}`, cfg.n, Math.round(endValue * 0.97), cfg.drift * 0.7);
    return mine.map((v, i) => ({
      label: cfg.label(i),
      value: v,
      benchmark: bench[i],
    }));
  }, [range, endValue]);

  const dayDelta = data.length > 1 ? data[data.length - 1].value - data[data.length - 2].value : 0;

  return (
    <div className="fm-card p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 rounded-lg border border-hairline bg-ink-950 p-1">
          {RANGES.map((r) => (
            <button
              key={r}
              onClick={() => setRange(r)}
              className={cn(
                "rounded-md px-2.5 py-1 font-mono text-[12px] tabular-nums transition-colors duration-200",
                range === r ? "bg-ink-800 text-brass" : "text-ink-500 hover:text-ink-100"
              )}
            >
              {r}
            </button>
          ))}
        </div>
        <button
          onClick={() => setBenchmark((b) => !b)}
          className={cn(
            "rounded-md border px-3 py-1.5 text-[12px] font-medium transition-colors duration-200",
            benchmark
              ? "border-ink-700 text-ink-100"
              : "border-hairline text-ink-500 hover:text-ink-100"
          )}
        >
          vs S&amp;P 500
        </button>
      </div>
      <AnimatePresence mode="wait">
        <motion.div
          key={range + String(benchmark)}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.3, ease: EASE }}
          className="h-[300px]"
        >
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data} margin={{ top: 4, right: 4, bottom: 0, left: 4 }}>
              <defs>
                <linearGradient id="pfFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#C9A45C" stopOpacity={0.14} />
                  <stop offset="100%" stopColor="#C9A45C" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid vertical={false} stroke="#1E2531" strokeDasharray="3 3" />
              <XAxis
                dataKey="label"
                tick={{ fill: "#6B7484", fontSize: 11, fontFamily: "IBM Plex Mono" }}
                axisLine={false}
                tickLine={false}
                minTickGap={32}
              />
              <YAxis
                domain={["auto", "auto"]}
                tick={{ fill: "#6B7484", fontSize: 11, fontFamily: "IBM Plex Mono" }}
                axisLine={false}
                tickLine={false}
                width={70}
                tickFormatter={(v: number) => `${Math.round(v / 1000)}k`}
              />
              <Tooltip
                cursor={{ stroke: "#232A38", strokeWidth: 1 }}
                content={({ active, payload, label }) => {
                  if (!active || !payload?.length) return null;
                  const v = payload[0]?.payload as { value: number; benchmark: number };
                  return (
                    <div className="rounded-lg border border-ink-700 bg-ink-900 px-3 py-2 shadow-card">
                      <p className="font-mono text-[11px] text-ink-500">{label}</p>
                      <p className="font-mono text-[13px] tabular-nums text-ink-100">
                        AED {fmtAed(v.value)}
                      </p>
                      <p
                        className={cn(
                          "font-mono text-[11px] tabular-nums",
                          dayDelta >= 0 ? "text-signal-up" : "text-signal-down"
                        )}
                      >
                        {dayDelta >= 0 ? "+" : "−"}AED {fmtAed(Math.abs(dayDelta))} prev
                      </p>
                      {benchmark && (
                        <p className="mt-1 font-mono text-[11px] tabular-nums text-ink-500">
                          S&amp;P {fmtAed(v.benchmark)}
                        </p>
                      )}
                    </div>
                  );
                }}
              />
              {benchmark && (
                <Area
                  type="monotone"
                  dataKey="benchmark"
                  stroke="#6B7484"
                  strokeWidth={1.25}
                  strokeDasharray="5 4"
                  fill="none"
                  isAnimationActive
                  animationDuration={1000}
                  animationEasing="ease-out"
                />
              )}
              <Area
                type="monotone"
                dataKey="value"
                stroke="#C9A45C"
                strokeWidth={2}
                fill="url(#pfFill)"
                isAnimationActive
                animationDuration={1000}
                animationEasing="ease-out"
              />
            </AreaChart>
          </ResponsiveContainer>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
