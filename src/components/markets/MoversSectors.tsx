import { useMemo } from "react";
import { useNavigate } from "react-router";
import { motion } from "framer-motion";
import SectionHeader from "@/components/SectionHeader";
import ChangePill from "@/components/ChangePill";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { EASE, type QuoteRow } from "./utils";

const SECTORS: { name: string; weight: number; changePct: number }[] = [
  { name: "Technology", weight: 28, changePct: 1.4 },
  { name: "Semiconductors", weight: 12, changePct: 2.1 },
  { name: "Financials", weight: 14, changePct: 0.4 },
  { name: "Energy", weight: 10, changePct: -1.2 },
  { name: "Healthcare", weight: 9, changePct: 0.2 },
  { name: "Consumer Disc.", weight: 8, changePct: -0.6 },
  { name: "Industrials", weight: 7, changePct: 0.8 },
  { name: "Real Estate", weight: 5, changePct: -1.6 },
  { name: "Utilities", weight: 4, changePct: 0.1 },
  { name: "Materials", weight: 3, changePct: -0.9 },
];

function heatColor(pct: number): string {
  // −2% red → 0 neutral → +2% green
  const t = Math.max(-1, Math.min(1, pct / 2));
  if (t >= 0) {
    const a = 0.08 + t * 0.32;
    return `rgba(61, 220, 151, ${a.toFixed(2)})`;
  }
  const a = 0.08 + -t * 0.32;
  return `rgba(240, 101, 90, ${a.toFixed(2)})`;
}

/** Section 3 — Top movers + sector heatmap (6/6 grid). */
export default function MoversSectors({ rows }: { rows?: QuoteRow[] }) {
  const navigate = useNavigate();
  const { gainers, losers } = useMemo(() => {
    const list = [...(rows ?? [])].sort((a, b) => b.dayChangePct - a.dayChangePct);
    return { gainers: list.slice(0, 4), losers: list.slice(-4).reverse() };
  }, [rows]);

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      {/* Top movers */}
      <motion.section
        initial={{ opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-15% 0px" }}
        transition={{ duration: 0.6, ease: EASE }}
        className="fm-card p-5"
      >
        <SectionHeader title="Top movers today" />
        <div className="grid grid-cols-2 gap-4">
          <div>
            <p className="mb-2 text-[11px] font-medium uppercase tracking-[0.1em] text-signal-up">Gainers</p>
            <ul className="space-y-2">
              {gainers.map((q) => (
                <li key={q.ticker}>
                  <button
                    onClick={() => navigate(`/research?ticker=${encodeURIComponent(q.ticker)}`)}
                    className="flex w-full items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-left transition-colors hover:bg-ink-800"
                  >
                    <span className="min-w-0">
                      <span className="block truncate font-mono text-[13px] font-semibold text-ink-100">{q.ticker}</span>
                      <span className="block truncate text-[11px] text-ink-500">{q.name}</span>
                    </span>
                    <ChangePill value={q.dayChangePct} />
                  </button>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className="mb-2 text-[11px] font-medium uppercase tracking-[0.1em] text-signal-down">Losers</p>
            <ul className="space-y-2">
              {losers.map((q) => (
                <li key={q.ticker}>
                  <button
                    onClick={() => navigate(`/research?ticker=${encodeURIComponent(q.ticker)}`)}
                    className="flex w-full items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-left transition-colors hover:bg-ink-800"
                  >
                    <span className="min-w-0">
                      <span className="block truncate font-mono text-[13px] font-semibold text-ink-100">{q.ticker}</span>
                      <span className="block truncate text-[11px] text-ink-500">{q.name}</span>
                    </span>
                    <ChangePill value={q.dayChangePct} />
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </motion.section>

      {/* Sector heatmap */}
      <motion.section
        initial={{ opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-15% 0px" }}
        transition={{ duration: 0.6, delay: 0.08, ease: EASE }}
        className="fm-card p-5"
      >
        <SectionHeader title="Sector heatmap" action={{ label: "Global · 1D", href: "#" }} />
        <TooltipProvider delayDuration={120}>
          <div className="grid auto-rows-[64px] grid-cols-6 gap-1.5">
            {SECTORS.map((s, i) => (
              <Tooltip key={s.name}>
                <TooltipTrigger asChild>
                  <motion.div
                    initial={{ opacity: 0 }}
                    whileInView={{ opacity: 1 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.4, delay: i * 0.03 }}
                    whileHover={{ scale: 1.02 }}
                    className="flex cursor-default flex-col justify-between rounded-lg border border-hairline/60 p-2 transition-colors hover:border-ink-700"
                    style={{
                      backgroundColor: heatColor(s.changePct),
                      gridColumn: `span ${s.weight >= 14 ? 3 : s.weight >= 8 ? 2 : 2}`,
                      gridRow: `span ${s.weight >= 20 ? 2 : 1}`,
                    }}
                  >
                    <span className="text-[11px] font-medium leading-tight text-ink-100">{s.name}</span>
                    <span className="font-mono text-[11px] tabular-nums text-ink-400">
                      {s.changePct >= 0 ? "+" : "−"}
                      {Math.abs(s.changePct).toFixed(1)}%
                    </span>
                  </motion.div>
                </TooltipTrigger>
                <TooltipContent className="border-hairline bg-ink-900 font-mono text-[12px] tabular-nums text-ink-100">
                  {s.name}: {s.changePct >= 0 ? "+" : "−"}
                  {Math.abs(s.changePct).toFixed(2)}% · weight {s.weight}%
                </TooltipContent>
              </Tooltip>
            ))}
          </div>
        </TooltipProvider>
        <div className="mt-3 flex items-center gap-2 text-[11px] text-ink-500">
          <span>−2%</span>
          <div className="h-1.5 flex-1 rounded-full" style={{ background: "linear-gradient(90deg, rgba(240,101,90,0.5), rgba(35,42,56,0.6), rgba(61,220,151,0.5))" }} />
          <span>+2%</span>
        </div>
      </motion.section>
    </div>
  );
}
