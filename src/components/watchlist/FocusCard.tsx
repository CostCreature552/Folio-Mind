import { useMemo } from "react";
import { Link } from "react-router";
import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import ScoreDial from "@/components/ScoreDial";
import SectionHeader from "@/components/SectionHeader";
import { EASE, type WatchRow } from "./types";
import { currencyOf, fmtPrice, genSeries } from "@/components/markets/utils";

/** Section 3 — spotlight on the asset closest to its entry target. */
export default function FocusCard({ rows }: { rows: WatchRow[] }) {
  const focus = useMemo(() => {
    const withDist = rows.filter((r) => r.distanceToTargetPct != null && r.quote);
    if (withDist.length === 0) return null;
    // nearest above zero (smallest positive distance), else the triggered one
    const sorted = [...withDist].sort(
      (a, b) => Math.abs(a.distanceToTargetPct ?? 999) - Math.abs(b.distanceToTargetPct ?? 999)
    );
    return sorted[0];
  }, [rows]);

  if (!focus || !focus.quote) return null;

  const q = focus.quote;
  const cur = currencyOf(focus.ticker, q.market);
  const series = genSeries(`focus:${focus.ticker}`, 40, q.dayChangePct);
  const min = Math.min(...series);
  const max = Math.max(...series);
  const range = max - min || 1;
  const W = 560;
  const H = 140;
  const stepX = W / (series.length - 1);
  const path = series
    .map((v, i) => `${i === 0 ? "M" : "L"}${(i * stepX).toFixed(1)},${(H - 8 - ((v - min) / range) * (H - 16)).toFixed(1)}`)
    .join(" ");
  // target line position: assume threshold sits ~8% below the last point of the series
  const targetY = H - 8 - 0.18 * (H - 16);

  return (
    <motion.section
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-15% 0px" }}
      transition={{ duration: 0.6, ease: EASE }}
      className="fm-card p-6"
    >
      <SectionHeader title="Closest to entry" />
      <div className="flex flex-col gap-6 lg:flex-row lg:items-center">
        <div className="flex items-center gap-5 lg:w-[320px] lg:shrink-0">
          {focus.score != null && <ScoreDial value={focus.score} size={96} tone="brass" />}
          <div className="min-w-0">
            <p className="font-mono text-[15px] font-semibold text-ink-100">{focus.ticker}</p>
            <p className="truncate text-[13px] text-ink-400">{q.name}</p>
            <p className="mt-2 font-mono text-[13px] tabular-nums text-ink-100">
              {fmtPrice(q.price, cur)}{" "}
              <span className="text-ink-500">→ target</span>{" "}
              <span className="text-brass">{focus.alertThreshold != null ? fmtPrice(focus.alertThreshold, cur) : "—"}</span>
            </p>
            <p className="mt-0.5 font-mono text-[12px] tabular-nums text-signal-up">
              {focus.distanceToTargetPct != null && focus.distanceToTargetPct > 0 ? "+" : "−"}
              {Math.abs(focus.distanceToTargetPct ?? 0).toFixed(1)}% {focus.triggered ? "· entry zone reached" : "away"}
            </p>
          </div>
        </div>
        <div className="min-w-0 flex-1">
          <div className="relative overflow-hidden rounded-xl border border-hairline bg-ink-950 p-3">
            <svg viewBox={`0 0 ${W} ${H}`} className="h-[140px] w-full" preserveAspectRatio="none">
              <path d={path} fill="none" stroke="#C9A45C" strokeWidth={1.6} strokeLinejoin="round" style={{ strokeDasharray: 1200, animation: "fm-draw 1.6s ease-out forwards" }} />
              <motion.line
                x1={0}
                x2={W}
                y1={targetY}
                y2={targetY}
                stroke="#C9A45C"
                strokeWidth={1}
                strokeDasharray="5 5"
                animate={{ opacity: [0.9, 0.4, 0.9] }}
                transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
              />
            </svg>
            <span
              className="absolute right-3 font-mono text-[10px] tabular-nums text-brass"
              style={{ top: `${(targetY / H) * 100}%`, transform: "translateY(-100%)" }}
            >
              target {focus.alertThreshold != null ? fmtPrice(focus.alertThreshold, cur) : ""}
            </span>
          </div>
          <p className="mt-3 text-[13px] leading-relaxed text-ink-400">
            <span className="text-ink-500">Committee:</span> “{q.name} — nearest your entry zone of all
            tracked assets; a modest pullback brings it into range. Watch the next earnings print before
            committing.”
          </p>
          <Link
            to={`/research?ticker=${encodeURIComponent(focus.ticker)}`}
            className="mt-3 inline-flex items-center gap-1.5 text-[13px] font-medium text-brass transition-colors hover:text-brass-soft"
          >
            Open research <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </motion.section>
  );
}
