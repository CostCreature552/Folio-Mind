import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

const EASE = [0.22, 1, 0.36, 1] as [number, number, number, number];
const MONTHS = ["Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec", "Jan", "Feb", "Mar", "Apr", "May"];

interface Series {
  key: string;
  label: string;
  color: string;
  data: number[]; // raw values (normalized for drawing)
  rangeLabel: string;
}

const SERIES: Series[] = [
  {
    key: "risk",
    label: "Risk appetite",
    color: "#8B7FD4",
    data: [68, 68.4, 69, 69.2, 70.1, 70.4, 71, 71.2, 71.8, 72.2, 72.7, 73],
    rangeLabel: "68 → 73",
  },
  {
    key: "panic",
    label: "Panic-sell tendency",
    color: "#F0655A",
    data: [0.42, 0.4, 0.36, 0.33, 0.29, 0.24, 0.2, 0.17, 0.14, 0.11, 0.09, 0.08],
    rangeLabel: "0.42 → 0.08",
  },
  {
    key: "hype",
    label: "Hype-chase tendency",
    color: "#E8B64C",
    data: [0.61, 0.6, 0.57, 0.55, 0.52, 0.48, 0.45, 0.42, 0.4, 0.37, 0.35, 0.33],
    rangeLabel: "0.61 → 0.33",
  },
];

const MARKERS: { month: number; version: string; note: string }[] = [
  { month: 0, version: "v1", note: "v1 — Jun: initial model from onboarding interview" },
  { month: 2, version: "v2", note: "v2 — Aug: holding period revised 2.1→2.8 yrs" },
  { month: 4, version: "v3", note: "v3 — Oct: hype-chase penalty introduced (−8pts)" },
  { month: 6, version: "v4", note: "v4 — Dec: panic-sell tendency lowered (14 clean months)" },
  { month: 8, version: "v5", note: "v5 — Feb: added India financials to preferred industries" },
  { month: 10, version: "v6", note: "v6 — Apr: recency-bias confidence 78→86%" },
  { month: 11, version: "v7", note: "v7 — May: cash comfort band widened after rebalancing behavior" },
];

const W = 960;
const H = 320;
const PAD = { l: 16, r: 16, t: 20, b: 34 };

/** 12-month multi-line chart of how the model has changed. */
export default function EvolutionChart() {
  const [active, setActive] = useState<Record<string, boolean>>({ risk: true, panic: true, hype: true });
  const [hover, setHover] = useState<{ x: number; y: number; note: string } | null>(null);

  const geom = useMemo(() => {
    const iw = W - PAD.l - PAD.r;
    const ih = H - PAD.t - PAD.b;
    const stepX = iw / (MONTHS.length - 1);
    const x = (i: number) => PAD.l + i * stepX;
    const paths = SERIES.map((s) => {
      const min = Math.min(...s.data);
      const max = Math.max(...s.data);
      const range = max - min || 1;
      // pad the normalized range so lines don't sit on the chart edges
      const pts = s.data.map((v, i) => {
        const ny = (v - min) / range;
        return { x: x(i), y: PAD.t + ih * 0.1 + (1 - ny) * ih * 0.8 };
      });
      const d = pts.map((p, i) => `${i === 0 ? "M" : "L"}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
      return { key: s.key, d, pts };
    });
    return { x, paths };
  }, []);

  return (
    <div>
      {/* legend chips */}
      <div className="mb-4 flex flex-wrap items-center gap-2">
        {SERIES.map((s) => (
          <button
            key={s.key}
            onClick={() => setActive((a) => ({ ...a, [s.key]: !a[s.key] }))}
            className={cn(
              "flex items-center gap-2 rounded-full border px-3 py-1.5 text-[12px] font-medium transition-all duration-300",
              active[s.key]
                ? "border-ink-700 bg-ink-800 text-ink-100"
                : "border-hairline bg-transparent text-ink-500 opacity-60"
            )}
          >
            <span className="h-2 w-2 rounded-full" style={{ backgroundColor: s.color }} />
            {s.label}
            <span className="font-mono text-[10px] tabular-nums text-ink-500">{s.rangeLabel}</span>
          </button>
        ))}
      </div>

      <div className="relative">
        <svg viewBox={`0 0 ${W} ${H}`} className="h-[320px] w-full" role="img" aria-label="Twin evolution over 12 months">
          {/* gridlines */}
          {[0.25, 0.5, 0.75].map((f) => (
            <line
              key={f}
              x1={PAD.l}
              x2={W - PAD.r}
              y1={PAD.t + (H - PAD.t - PAD.b) * f}
              y2={PAD.t + (H - PAD.t - PAD.b) * f}
              stroke="#1E2531"
              strokeWidth={1}
            />
          ))}

          {/* series */}
          {geom.paths.map((p, pi) => {
            const s = SERIES[pi];
            return (
              <motion.g
                key={s.key}
                animate={{ opacity: active[s.key] ? 1 : 0, y: active[s.key] ? 0 : 6 }}
                transition={{ duration: 0.3 }}
              >
                <motion.path
                  d={p.d}
                  fill="none"
                  stroke={s.color}
                  strokeWidth={2}
                  strokeLinecap="round"
                  initial={{ pathLength: 0 }}
                  whileInView={{ pathLength: 1 }}
                  viewport={{ once: true, margin: "-10% 0px" }}
                  transition={{ duration: 1.2, delay: pi * 0.15, ease: "easeOut" }}
                />
              </motion.g>
            );
          })}

          {/* re-calibration markers */}
          {MARKERS.map((m, i) => {
            const mx = geom.x(m.month);
            return (
              <motion.g
                key={m.version}
                initial={{ opacity: 0, scale: 0.5 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true, margin: "-10% 0px" }}
                transition={{ duration: 0.3, delay: 1.0 + i * 0.08, ease: EASE }}
                style={{ transformOrigin: `${mx}px ${PAD.t}px` }}
              >
                <line
                  x1={mx}
                  x2={mx}
                  y1={PAD.t}
                  y2={H - PAD.b}
                  stroke="#5A5187"
                  strokeWidth={1}
                  strokeDasharray="3 4"
                />
                <circle
                  cx={mx}
                  cy={PAD.t}
                  r={7}
                  fill="#10141D"
                  stroke="#8B7FD4"
                  strokeWidth={1.5}
                  className="cursor-pointer"
                  onMouseEnter={() => setHover({ x: mx, y: PAD.t, note: m.note })}
                  onMouseLeave={() => setHover(null)}
                />
                <text
                  x={mx}
                  y={PAD.t + 2.5}
                  textAnchor="middle"
                  fontSize={6.5}
                  fill="#8B7FD4"
                  fontFamily="'IBM Plex Mono', monospace"
                  pointerEvents="none"
                >
                  {m.version}
                </text>
              </motion.g>
            );
          })}

          {/* x labels */}
          {MONTHS.map((mo, i) => (
            <text
              key={mo}
              x={geom.x(i)}
              y={H - 12}
              textAnchor="middle"
              fontSize={11}
              fill="#6B7484"
              fontFamily="Inter, sans-serif"
            >
              {mo}
            </text>
          ))}
        </svg>

        {/* marker tooltip */}
        {hover && (
          <div
            className="pointer-events-none absolute z-10 max-w-[260px] rounded-md border border-[#8B7FD4]/40 bg-ink-800 px-3 py-2 text-[12px] text-ink-100 shadow-card"
            style={{
              left: `${(hover.x / W) * 100}%`,
              top: 0,
              transform: `translate(${hover.x > W * 0.6 ? "-105%" : "12px"}, -30%)`,
            }}
          >
            {hover.note}
          </div>
        )}
      </div>

      <p className="mt-3 border-t border-hairline pt-3 text-[12px] text-ink-500">
        The twin is converging — field volatility down 54% since v3. Fewer surprises, steadier recommendations.
      </p>
    </div>
  );
}
