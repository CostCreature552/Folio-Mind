import { useMemo, useState } from "react";
import { useNavigate } from "react-router";
import { motion, AnimatePresence } from "framer-motion";
import { Star } from "lucide-react";
import { cn } from "@/lib/utils";
import Sparkline from "@/components/Sparkline";
import { Skeleton } from "@/components/ui/skeleton";
import { HoverCard, HoverCardContent, HoverCardTrigger } from "@/components/ui/hover-card";
import {
  EASE,
  currencyOf,
  fmtMcap,
  fmtPrice,
  genSeries,
  peColor,
  type QuoteRow,
} from "./utils";

interface QuoteTableProps {
  rows?: QuoteRow[];
  loading: boolean;
  filter: string;
  watched: Set<string>;
  watchPending: boolean;
  onToggleWatch: (ticker: string) => void;
}

/** Per-market quote table with sticky header, 52-wk slider, sparkline popovers. */
export default function QuoteTable({
  rows,
  loading,
  filter,
  watched,
  watchPending,
  onToggleWatch,
}: QuoteTableProps) {
  const navigate = useNavigate();

  const filtered = useMemo(() => {
    if (!rows) return [];
    const q = filter.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter(
      (r) => r.ticker.toLowerCase().includes(q) || r.name.toLowerCase().includes(q)
    );
  }, [rows, filter]);

  return (
    <div className="fm-card overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[1080px] border-collapse text-[13px]">
          <thead className="sticky top-0 z-10">
            <tr className="border-b border-hairline bg-ink-900 text-left">
              {["Symbol", "Name", "Price", "Day Δ", "Day Δ%", "PE", "Mkt Cap", "Div Yield", "52-wk range", "30d", ""].map(
                (h, i) => (
                  <th
                    key={h + i}
                    className={cn(
                      "px-3 py-3 text-[11px] font-medium uppercase tracking-[0.1em] text-ink-500",
                      i >= 2 && i <= 7 && "text-right",
                      i === 8 && "text-center",
                      i === 9 && "text-center"
                    )}
                  >
                    {h}
                  </th>
                )
              )}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              Array.from({ length: 8 }).map((_, i) => (
                <tr key={i} className="border-b border-hairline/60">
                  <td colSpan={11} className="px-3 py-2.5">
                    <Skeleton className="h-6 w-full bg-ink-800" />
                  </td>
                </tr>
              ))
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={11} className="px-4 py-14 text-center">
                  <p className="font-serif text-[20px] text-ink-100">No matches</p>
                  <p className="mt-1 text-[13px] text-ink-500">
                    No instrument matches “{filter}” in this market.
                  </p>
                </td>
              </tr>
            ) : (
              <AnimatePresence initial={false}>
                {filtered.map((q, i) => (
                  <QuoteRowLine
                    key={q.ticker}
                    q={q}
                    index={i}
                    isWatched={watched.has(q.ticker)}
                    watchPending={watchPending}
                    onToggleWatch={onToggleWatch}
                    onOpen={() => navigate(`/research?ticker=${encodeURIComponent(q.ticker)}`)}
                  />
                ))}
              </AnimatePresence>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function QuoteRowLine({
  q,
  index,
  isWatched,
  watchPending,
  onToggleWatch,
  onOpen,
}: {
  q: QuoteRow;
  index: number;
  isWatched: boolean;
  watchPending: boolean;
  onToggleWatch: (ticker: string) => void;
  onOpen: () => void;
}) {
  const cur = currencyOf(q.ticker, q.market);
  const up = q.dayChangePct >= 0;
  const dayDelta = (q.price * q.dayChangePct) / 100;
  const series = useMemo(() => genSeries(`q30:${q.ticker}`, 30, q.dayChangePct), [q.ticker, q.dayChangePct]);
  const [starPop, setStarPop] = useState(false);

  return (
    <motion.tr
      layout="position"
      initial={{ opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.3, delay: Math.min(index * 0.025, 0.5), ease: EASE }}
      onClick={onOpen}
      className="group h-11 cursor-pointer border-b border-hairline/60 transition-colors last:border-0 hover:bg-ink-800"
    >
      <td className="px-3">
        <span className="font-mono text-[13px] font-semibold tabular-nums text-ink-100">{q.ticker}</span>
      </td>
      <td className="max-w-[220px] truncate px-3 text-ink-400">{q.name}</td>
      <td className="px-3 text-right font-mono font-medium tabular-nums text-ink-100">
        {fmtPrice(q.price, cur)}
      </td>
      <td
        className={cn(
          "px-3 text-right font-mono tabular-nums",
          up ? "text-signal-up" : "text-signal-down"
        )}
      >
        {up ? "+" : "−"}
        {fmtPrice(Math.abs(dayDelta), cur)}
      </td>
      <td
        className={cn(
          "px-3 text-right font-mono tabular-nums",
          up ? "text-signal-up" : "text-signal-down"
        )}
      >
        {up ? "+" : "−"}
        {Math.abs(q.dayChangePct).toFixed(2)}%
      </td>
      <td className={cn("px-3 text-right font-mono tabular-nums", peColor(q.pe))}>
        {q.pe == null ? "—" : q.pe.toFixed(1)}
      </td>
      <td className="px-3 text-right font-mono tabular-nums text-ink-400">{fmtMcap(q.marketCap)}</td>
      <td className="px-3 text-right font-mono tabular-nums text-ink-400">
        {q.dividendYield == null || q.dividendYield === 0 ? "—" : `${q.dividendYield.toFixed(2)}%`}
      </td>
      <td className="px-3">
        <WeekRange low={q.week52Low} high={q.week52High} price={q.price} />
      </td>
      <td className="px-3 text-center" onClick={(e) => e.stopPropagation()}>
        <HoverCard openDelay={120} closeDelay={80}>
          <HoverCardTrigger asChild>
            <button className="rounded-md p-1 outline-none transition-colors hover:bg-ink-700/60 focus-visible:ring-1 focus-visible:ring-brass">
              <Sparkline data={series} width={60} height={20} stroke={up ? "#3DDC97" : "#F0655A"} />
            </button>
          </HoverCardTrigger>
          <HoverCardContent className="w-64 border-hairline bg-ink-900 p-4">
            <p className="font-mono text-[13px] font-semibold text-ink-100">{q.ticker}</p>
            <p className="mt-0.5 text-[12px] text-ink-500">{q.name} · {q.exchange}</p>
            <div className="mt-3 rounded-lg border border-hairline bg-ink-950 p-2">
              <Sparkline data={series} width={208} height={56} stroke={up ? "#3DDC97" : "#F0655A"} />
            </div>
            <div className="mt-3 flex items-center justify-between font-mono text-[12px] tabular-nums">
              <span className="text-ink-500">30-day trend</span>
              <span className={up ? "text-signal-up" : "text-signal-down"}>
                {up ? "+" : "−"}
                {Math.abs(q.dayChangePct).toFixed(2)}% today
              </span>
            </div>
          </HoverCardContent>
        </HoverCard>
      </td>
      <td className="px-3 text-center" onClick={(e) => e.stopPropagation()}>
        <motion.button
          aria-label={isWatched ? `Remove ${q.ticker} from watchlist` : `Add ${q.ticker} to watchlist`}
          disabled={watchPending}
          onClick={() => {
            setStarPop(true);
            onToggleWatch(q.ticker);
            setTimeout(() => setStarPop(false), 350);
          }}
          animate={starPop ? { scale: [1, 1.3, 1] } : { scale: 1 }}
          transition={{ type: "spring", stiffness: 500, damping: 18 }}
          className="rounded-md p-1.5 outline-none transition-colors hover:bg-ink-700/60 focus-visible:ring-1 focus-visible:ring-brass disabled:opacity-50"
        >
          <Star
            className={cn(
              "h-4 w-4 transition-colors",
              isWatched ? "fill-brass text-brass" : "text-ink-500 group-hover:text-ink-400"
            )}
          />
        </motion.button>
      </td>
    </motion.tr>
  );
}

/** Dual-dot 52-week range mini slider. */
function WeekRange({ low, high, price }: { low: number | null; high: number | null; price: number }) {
  if (low == null || high == null || high <= low) {
    return <span className="block text-center font-mono text-ink-500">—</span>;
  }
  const pos = Math.min(1, Math.max(0, (price - low) / (high - low)));
  return (
    <div className="mx-auto flex w-[120px] flex-col gap-1">
      <div className="relative h-[3px] rounded-full bg-ink-700">
        <div
          className="absolute inset-y-0 left-0 rounded-full bg-brass-soft/70"
          style={{ width: `${pos * 100}%` }}
        />
        <div
          className="absolute top-1/2 h-[7px] w-[7px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-ink-950 bg-brass"
          style={{ left: `${pos * 100}%` }}
        />
      </div>
      <div className="flex justify-between font-mono text-[10px] tabular-nums text-ink-500">
        <span>{low >= 1000 ? Math.round(low).toLocaleString("en-US") : low.toFixed(0)}</span>
        <span>{high >= 1000 ? Math.round(high).toLocaleString("en-US") : high.toFixed(0)}</span>
      </div>
    </div>
  );
}
