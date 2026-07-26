import {
  ComposedChart,
  Area,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  ReferenceDot,
} from "recharts";

export interface PayoffPoint {
  month: number;
  payoffPathAed: number;
  investPathAed: number;
  gapAed: number;
}

const AED = (n: number) => `AED ${Math.round(n).toLocaleString("en-US")}`;

function ScrubTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: { payload: PayoffPoint }[];
  label?: number;
}) {
  if (!active || !payload || payload.length === 0) return null;
  const d = payload[0].payload;
  return (
    <div className="rounded-[10px] border border-hairline bg-ink-800 px-3 py-2 text-[12px] shadow-card">
      <p className="fm-mono text-[11px] text-ink-500">Month {label}</p>
      <p className="mt-1 fm-mono text-signal-up">Pay off first · {AED(d.payoffPathAed)}</p>
      <p className="fm-mono text-brass-soft">Invest instead · {AED(d.investPathAed)}</p>
      <p className="mt-1 fm-mono text-ink-400">Gap · {AED(d.gapAed)}</p>
    </div>
  );
}

/**
 * PayoffCurve (design-p4 §3.10) — debt payoff-vs-invest comparison.
 * Green payoff line with 12% fill; brass-soft dashed hypothetical invest line;
 * gap area fills between them; debt-free dot pops at month 5.
 */
export default function PayoffCurve({ data }: { data: PayoffPoint[] }) {
  const debtFree = data.find((d) => d.month === 5);
  return (
    <div className="relative h-[300px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={data} margin={{ top: 12, right: 12, bottom: 0, left: -8 }}>
          <XAxis
            dataKey="month"
            tick={{ fill: "#6B7484", fontSize: 11, fontFamily: "'IBM Plex Mono', monospace" }}
            tickLine={false}
            axisLine={{ stroke: "#1E2531" }}
            tickFormatter={(m: number) => `M${m}`}
          />
          <YAxis
            tick={{ fill: "#6B7484", fontSize: 11, fontFamily: "'IBM Plex Mono', monospace" }}
            tickLine={false}
            axisLine={false}
            tickFormatter={(v: number) => `${Math.round(v / 1000)}k`}
          />
          <Tooltip content={<ScrubTooltip />} cursor={{ stroke: "#232A38" }} />
          {/* gap area: stacked on invest line, fills after lines draw */}
          <Area
            dataKey="investPathAed"
            stackId="gap"
            stroke="none"
            fill="transparent"
            isAnimationActive={false}
          />
          <Area
            dataKey="gapAed"
            stackId="gap"
            stroke="none"
            fill="#3DDC97"
            fillOpacity={0.08}
            animationDuration={300}
            animationBegin={900}
          />
          <Line
            type="monotone"
            dataKey="payoffPathAed"
            stroke="#3DDC97"
            strokeWidth={2}
            dot={false}
            animationDuration={900}
          />
          <Line
            type="monotone"
            dataKey="investPathAed"
            stroke="#8A744A"
            strokeWidth={2}
            strokeDasharray="6 4"
            dot={false}
            animationDuration={900}
          />
          {debtFree && (
            <ReferenceDot
              x={5}
              y={debtFree.payoffPathAed}
              r={5}
              fill="#3DDC97"
              stroke="#0B0E14"
              strokeWidth={2}
            />
          )}
        </ComposedChart>
      </ResponsiveContainer>
      {/* crossover pill pinned top-right */}
      <div className="absolute right-2 top-0 rounded-full border border-brass/40 bg-ink-900/90 px-3 py-1 text-[11px] font-medium text-brass">
        Payoff wins from month 1 — guaranteed 6.9% vs uncertain 8%
      </div>
      {debtFree && (
        <div className="pointer-events-none absolute left-[26%] top-[26%] fm-mono text-[10px] text-signal-up">
          debt-free · M5
        </div>
      )}
    </div>
  );
}
