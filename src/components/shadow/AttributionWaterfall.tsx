import { useMemo, useState } from "react";
import { Link } from "react-router";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import type { AttributionData, AttributionStepLike } from "./fallback";

const EASE = [0.22, 1, 0.36, 1] as [number, number, number, number];

const COLOR_BY_DIRECTION: Record<AttributionStepLike["direction"], string> = {
  widened: "rgba(240,101,90,0.8)", // signal-down @80% — user loss vs AI
  narrowed: "#3DDC97", // signal-up — user win
  neutral: "#6B7484",
};
const AMBER = "#E8B64C";

function barColor(step: AttributionStepLike, index: number): string {
  // Cash step is amber per shadow.md §4 even though it widened the gap
  if (step.key === "held_cash_longer") return AMBER;
  return COLOR_BY_DIRECTION[step.direction];
}

interface Props {
  data: AttributionData;
}

/**
 * Gap attribution waterfall: You +14.2% → steps → AI +18.9%.
 * Custom SVG, 100% × 300px; hover isolates the active bar (others 40%).
 */
export default function AttributionWaterfall({ data }: Props) {
  const [hovered, setHovered] = useState<string | null>(null);

  const W = 1000;
  const H = 300;
  const PAD_T = 34;
  const PAD_B = 64;
  const chartH = H - PAD_T - PAD_B;
  const yMax = data.end_ai_pct + 1.5;

  const bars = useMemo(() => {
    const n = data.steps.length + 2; // start + steps + end
    const slot = W / n;
    const bw = Math.min(96, slot * 0.62);
    const y = (v: number) => PAD_T + chartH * (1 - v / yMax);
    let cum = data.start_user_pct;
    const out: Array<{
      key: string;
      label: string;
      sublabel: string;
      value: string;
      x: number;
      w: number;
      top: number;
      bottom: number;
      color: string;
      step?: AttributionStepLike;
      cumAfter: number;
    }> = [];
    // start bar
    out.push({
      key: "start",
      label: "You",
      sublabel: `+${data.start_user_pct.toFixed(1)}%`,
      value: `+${data.start_user_pct.toFixed(1)}%`,
      x: slot * 0 + (slot - bw) / 2,
      w: bw,
      top: y(data.start_user_pct),
      bottom: y(0),
      color: "#EDEFF4",
      cumAfter: data.start_user_pct,
    });
    data.steps.forEach((s, i) => {
      const before = cum;
      cum = Math.round((cum + s.contributionPp) * 10) / 10;
      const hi = Math.max(before, cum);
      const lo = Math.min(before, cum);
      out.push({
        key: s.key,
        label: s.label,
        sublabel: s.sublabel,
        value: `${s.contributionPp >= 0 ? "+" : "−"}${Math.abs(s.contributionPp).toFixed(1)}pp`,
        x: slot * (i + 1) + (slot - bw) / 2,
        w: bw,
        top: y(hi),
        bottom: y(lo),
        color: barColor(s, i),
        step: s,
        cumAfter: cum,
      });
    });
    out.push({
      key: "end",
      label: "AI Shadow",
      sublabel: `+${data.end_ai_pct.toFixed(1)}%`,
      value: `+${data.end_ai_pct.toFixed(1)}%`,
      x: slot * (data.steps.length + 1) + (slot - bw) / 2,
      w: bw,
      top: y(data.end_ai_pct),
      bottom: y(0),
      color: "#8A744A",
      cumAfter: data.end_ai_pct,
    });
    return { out, slot, y };
  }, [data, chartH, yMax]);

  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Gap attribution waterfall">
        {/* connectors (dashed cumulative edges) */}
        {bars.out.slice(0, -1).map((b, i) => {
          const next = bars.out[i + 1];
          return (
            <motion.line
              key={`c-${b.key}`}
              x1={b.x + b.w}
              y1={bars.y(b.cumAfter)}
              x2={next.x}
              y2={bars.y(b.cumAfter)}
              stroke="#6B7484"
              strokeWidth="1"
              strokeDasharray="4 4"
              initial={{ opacity: 0 }}
              whileInView={{ opacity: 0.7 }}
              viewport={{ once: true, margin: "-20%" }}
              transition={{ duration: 0.3, delay: i * 0.12 }}
            />
          );
        })}
        {/* zero baseline */}
        <line x1="0" x2={W} y1={bars.y(0)} y2={bars.y(0)} stroke="#1E2531" strokeWidth="1" />

        {bars.out.map((b, i) => {
          const dim = hovered !== null && hovered !== b.key;
          return (
            <g
              key={b.key}
              opacity={dim ? 0.4 : 1}
              style={{ transition: "opacity 200ms" }}
              onMouseEnter={() => setHovered(b.key)}
              onMouseLeave={() => setHovered(null)}
            >
              <motion.rect
                x={b.x}
                width={b.w}
                rx="4"
                fill={b.color}
                initial={{ y: b.bottom, height: 0 }}
                whileInView={{ y: b.top, height: Math.max(2, b.bottom - b.top) }}
                viewport={{ once: true, margin: "-20%" }}
                transition={{ duration: 0.5, delay: 0.2 + i * 0.12, ease: EASE }}
              />
              {/* value above */}
              <text
                x={b.x + b.w / 2}
                y={b.top - 8}
                textAnchor="middle"
                className="fill-ink-100"
                fontFamily="'IBM Plex Mono', monospace"
                fontSize="12"
              >
                {b.value}
              </text>
              {/* reason below */}
              <text
                x={b.x + b.w / 2}
                y={H - PAD_B + 18}
                textAnchor="middle"
                fontSize="12"
                className="fill-ink-400"
                fontFamily="Inter, sans-serif"
              >
                {b.label.length > 26 ? `${b.label.slice(0, 24)}…` : b.label}
              </text>
              <text
                x={b.x + b.w / 2}
                y={H - PAD_B + 36}
                textAnchor="middle"
                fontSize="11"
                className="fill-ink-500"
                fontFamily="Inter, sans-serif"
              >
                {b.sublabel.length > 34 ? `${b.sublabel.slice(0, 32)}…` : b.sublabel}
              </text>
            </g>
          );
        })}
      </svg>

      {/* hover evidence strip */}
      <div className="mt-2 flex min-h-[28px] items-center justify-between gap-4">
        {hovered && hovered !== "start" && hovered !== "end" ? (
          (() => {
            const b = bars.out.find((x) => x.key === hovered);
            if (!b?.step) return null;
            const s = b.step;
            return (
              <>
                <p className="text-[13px] text-ink-400">
                  <span className="font-medium text-ink-100">{s.label}</span> — {s.sublabel}
                  {s.aed ? ` · ≈ AED ${s.aed.toLocaleString("en-US")}` : ""}
                </p>
                {s.evidenceLink ? (
                  <Link to="/accuracy" className="shrink-0 text-[13px] font-medium text-confidence-blue hover:underline">
                    View evidence →
                  </Link>
                ) : (
                  <Link to="/timeline" className="shrink-0 text-[13px] font-medium text-confidence-blue hover:underline">
                    View evidence →
                  </Link>
                )}
              </>
            );
          })()
        ) : (
          <p className={cn("text-[12px] text-ink-500")}>{data.caption}</p>
        )}
      </div>
    </div>
  );
}
