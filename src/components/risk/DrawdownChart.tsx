import { useMemo } from "react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ReferenceDot,
  ReferenceLine,
} from "recharts";
import { drawdownCurve } from "@/components/portfolio/format";

const MONTH_LABELS = [
  "Jun 23", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec", "Jan 24", "Feb", "Mar", "Apr", "May",
  "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec", "Jan 25", "Feb", "Mar 25", "Apr", "May 25",
];

export default function DrawdownChart({
  troughPct,
  troughDate,
}: {
  troughPct: number;
  troughDate: string;
}) {
  const data = useMemo(() => {
    const curve = drawdownCurve(24, troughPct, 14);
    return curve.map((v, i) => ({ label: MONTH_LABELS[i] ?? `M${i}`, depth: v }));
  }, [troughPct]);

  const troughIdx = data.findIndex((d) => d.depth === troughPct);

  return (
    <div className="fm-card h-full p-5">
      <p className="fm-eyebrow mb-1">Underwater curve — drawdown from peak</p>
      <p className="mb-4 text-[12px] text-ink-500">
        Deepest: <span className="font-mono tabular-nums text-signal-down">{troughPct}%</span> ·{" "}
        {troughDate} · NVDA-led
      </p>
      <div className="h-[260px]">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
            <defs>
              <linearGradient id="ddFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#F0655A" stopOpacity={0} />
                <stop offset="100%" stopColor="#F0655A" stopOpacity={0.3} />
              </linearGradient>
            </defs>
            <XAxis
              dataKey="label"
              tick={{ fill: "#6B7484", fontSize: 10, fontFamily: "IBM Plex Mono" }}
              axisLine={false}
              tickLine={false}
              minTickGap={40}
            />
            <YAxis
              domain={[Math.floor(troughPct * 1.15), 0]}
              tick={{ fill: "#6B7484", fontSize: 10, fontFamily: "IBM Plex Mono" }}
              axisLine={false}
              tickLine={false}
              width={44}
              tickFormatter={(v: number) => `${v}%`}
            />
            <Tooltip
              cursor={{ stroke: "#232A38" }}
              content={({ active, payload, label }) =>
                active && payload?.length ? (
                  <div className="rounded-lg border border-ink-700 bg-ink-900 px-3 py-2">
                    <p className="font-mono text-[11px] text-ink-500">{label}</p>
                    <p className="font-mono text-[13px] tabular-nums text-signal-down">
                      {Number(payload[0].value).toFixed(1)}% from peak
                    </p>
                    <p className="text-[11px] text-ink-500">
                      {Number(payload[0].value) < -5 ? "in drawdown" : "near recovery"}
                    </p>
                  </div>
                ) : null
              }
            />
            <ReferenceLine y={0} stroke="#232A38" strokeWidth={1} />
            <Area
              type="monotone"
              dataKey="depth"
              stroke="#F0655A"
              strokeWidth={1.75}
              fill="url(#ddFill)"
              isAnimationActive
              animationDuration={1200}
              animationEasing="ease-out"
            />
            {troughIdx >= 0 && (
              <ReferenceDot
                x={data[troughIdx].label}
                y={troughPct}
                r={4}
                fill="#F0655A"
                stroke="#0B0E14"
                strokeWidth={2}
              />
            )}
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
