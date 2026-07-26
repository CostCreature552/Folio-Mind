import { useMemo, useState } from "react";
import { useNavigate } from "react-router";
import { motion, AnimatePresence } from "framer-motion";
import { Bell, BellRing, Star, X } from "lucide-react";
import { cn } from "@/lib/utils";
import Sparkline from "@/components/Sparkline";
import ScoreDial from "@/components/ScoreDial";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { EASE, type WatchRow } from "./types";
import { confidenceOf, currencyOf, fmtPrice, genSeries } from "@/components/markets/utils";

export type SortKey = "score" | "dayChange" | "distance" | "added";

interface WatchlistTableProps {
  rows: WatchRow[];
  sort: SortKey;
  onRemove: (row: WatchRow) => void;
  onSaveAlert: (row: WatchRow, threshold: number) => void;
  alertPending: boolean;
}

/** Section 2 — watchlist table with mini dials, alert bells, animated remove. */
export default function WatchlistTable({ rows, sort, onRemove, onSaveAlert, alertPending }: WatchlistTableProps) {
  const sorted = useMemo(() => {
    const list = [...rows];
    switch (sort) {
      case "score":
        return list.sort((a, b) => (b.score ?? 0) - (a.score ?? 0));
      case "dayChange":
        return list.sort((a, b) => (b.quote?.dayChangePct ?? 0) - (a.quote?.dayChangePct ?? 0));
      case "distance":
        return list.sort((a, b) => (a.distanceToTargetPct ?? 999) - (b.distanceToTargetPct ?? 999));
      default:
        return list;
    }
  }, [rows, sort]);

  return (
    <div className="fm-card overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[1120px] border-collapse text-[13px]">
          <thead>
            <tr className="border-b border-hairline bg-ink-900 text-left">
              {["", "Symbol", "Name", "Market", "Price", "Day Δ%", "1M", "Score", "Conf.", "Target entry", "To target", "Alerts", ""].map(
                (h, i) => (
                  <th
                    key={h + i}
                    className={cn(
                      "px-3 py-3 text-[11px] font-medium uppercase tracking-[0.1em] text-ink-500",
                      [4, 5, 8, 9, 10].includes(i) && "text-right",
                      [6, 7, 11].includes(i) && "text-center"
                    )}
                  >
                    {h}
                  </th>
                )
              )}
            </tr>
          </thead>
          <tbody>
            <AnimatePresence initial={false}>
              {sorted.map((row, i) => (
                <WatchRowLine
                  key={row.id}
                  row={row}
                  index={i}
                  onRemove={onRemove}
                  onSaveAlert={onSaveAlert}
                  alertPending={alertPending}
                />
              ))}
            </AnimatePresence>
          </tbody>
        </table>
      </div>
    </div>
  );
}

function WatchRowLine({
  row,
  index,
  onRemove,
  onSaveAlert,
  alertPending,
}: {
  row: WatchRow;
  index: number;
  onRemove: (row: WatchRow) => void;
  onSaveAlert: (row: WatchRow, threshold: number) => void;
  alertPending: boolean;
}) {
  const navigate = useNavigate();
  const q = row.quote;
  const cur = currencyOf(row.ticker, q?.market ?? "");
  const up = (q?.dayChangePct ?? 0) >= 0;
  const series = useMemo(
    () => genSeries(`w1m:${row.ticker}`, 30, q?.dayChangePct ?? 0),
    [row.ticker, q?.dayChangePct]
  );
  const conf = confidenceOf(row.score, row.ticker);
  const dist = row.distanceToTargetPct;
  const score = row.score;

  return (
    <motion.tr
      layout="position"
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, height: 0, transition: { duration: 0.25 } }}
      transition={{ duration: 0.3, delay: Math.min(index * 0.035, 0.5), ease: EASE }}
      onClick={() => navigate(`/research?ticker=${encodeURIComponent(row.ticker)}`)}
      className={cn(
        "group h-12 cursor-pointer border-b border-hairline/60 transition-colors last:border-0 hover:bg-ink-800",
        row.triggered && "bg-signal-up/[0.04]"
      )}
    >
      <td className="px-3">
        <Star className="h-4 w-4 fill-brass text-brass" />
      </td>
      <td className="px-3">
        <span className="font-mono text-[13px] font-semibold tabular-nums text-ink-100">{row.ticker}</span>
      </td>
      <td className="max-w-[200px] truncate px-3 text-ink-400">{q?.name ?? "—"}</td>
      <td className="px-3">
        {q ? (
          <span className="rounded-full border border-hairline bg-ink-950 px-2 py-0.5 text-[11px] font-medium text-ink-400">
            {q.market}
          </span>
        ) : (
          "—"
        )}
      </td>
      <td className="px-3 text-right font-mono font-medium tabular-nums text-ink-100">
        {q ? fmtPrice(q.price, cur) : "—"}
      </td>
      <td className={cn("px-3 text-right font-mono tabular-nums", up ? "text-signal-up" : "text-signal-down")}>
        {q ? `${up ? "+" : "−"}${Math.abs(q.dayChangePct).toFixed(2)}%` : "—"}
      </td>
      <td className="px-3 text-center">
        <div className="flex justify-center">
          <Sparkline data={series} width={60} height={20} stroke={up ? "#3DDC97" : "#F0655A"} drawOnView />
        </div>
      </td>
      <td className="px-3">
        <div className="flex justify-center">
          {score != null ? (
            <ScoreDial value={score} size={44} tone={score < 50 ? "red" : "brass"} />
          ) : (
            <span className="font-mono text-ink-500">—</span>
          )}
        </div>
      </td>
      <td className="px-3 text-right font-mono tabular-nums text-confidence-blue">{conf}</td>
      <td className="px-3 text-right font-mono tabular-nums text-ink-100">
        {row.alertThreshold != null ? fmtPrice(row.alertThreshold, cur) : "—"}
      </td>
      <td className="px-3 text-right">
        {dist != null ? (
          <span
            className={cn(
              "relative inline-flex items-center gap-1.5 font-mono tabular-nums",
              row.triggered ? "text-signal-up" : dist < 0 ? "text-ink-100" : "text-signal-up"
            )}
          >
            {row.triggered && (
              <motion.span
                className="h-1.5 w-1.5 rounded-full bg-signal-up"
                animate={{ opacity: [1, 0.3, 1] }}
                transition={{ duration: 1.4, repeat: Infinity }}
              />
            )}
            {dist > 0 ? "+" : "−"}
            {Math.abs(dist).toFixed(1)}%{row.triggered ? " · triggered" : ""}
          </span>
        ) : (
          <span className="font-mono text-ink-500">—</span>
        )}
      </td>
      <td className="px-3 text-center" onClick={(e) => e.stopPropagation()}>
        <AlertBell row={row} cur={cur} onSave={onSaveAlert} pending={alertPending} />
      </td>
      <td className="px-3 text-center" onClick={(e) => e.stopPropagation()}>
        <button
          aria-label={`Remove ${row.ticker}`}
          onClick={() => onRemove(row)}
          className="rounded-md p-1.5 text-ink-500 opacity-0 outline-none transition-all hover:bg-signal-down/10 hover:text-signal-down focus-visible:opacity-100 group-hover:opacity-100"
        >
          <X className="h-4 w-4" />
        </button>
      </td>
    </motion.tr>
  );
}

function AlertBell({
  row,
  cur,
  onSave,
  pending,
}: {
  row: WatchRow;
  cur: ReturnType<typeof currencyOf>;
  onSave: (row: WatchRow, threshold: number) => void;
  pending: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState(row.alertThreshold?.toString() ?? "");
  const [pop, setPop] = useState(false);
  const active = row.alertType != null && row.alertThreshold != null;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <motion.button
          aria-label={`Alert settings for ${row.ticker}`}
          animate={pop ? { scale: [1, 1.3, 1] } : { scale: 1 }}
          transition={{ type: "spring", stiffness: 500, damping: 16 }}
          className="rounded-md p-1.5 outline-none transition-colors hover:bg-ink-700/60 focus-visible:ring-1 focus-visible:ring-brass"
        >
          {active ? (
            <BellRing className={cn("h-4 w-4", row.triggered ? "text-signal-up" : "fill-brass/20 text-brass")} />
          ) : (
            <Bell className="h-4 w-4 text-ink-500" />
          )}
        </motion.button>
      </PopoverTrigger>
      <PopoverContent className="w-72 border-hairline bg-ink-900 p-4" align="end">
        <p className="text-[13px] font-medium text-ink-100">Price alert — {row.ticker}</p>
        <p className="mt-1 text-[12px] leading-snug text-ink-500">
          Alert me when the price falls to or below your target entry.
        </p>
        <label className="mt-3 block">
          <span className="text-[11px] uppercase tracking-[0.1em] text-ink-500">Target price ({cur})</span>
          <input
            value={value}
            onChange={(e) => setValue(e.target.value)}
            inputMode="decimal"
            placeholder={row.quote ? row.quote.price.toFixed(2) : "0.00"}
            className="mt-1.5 h-9 w-full rounded-lg border border-hairline bg-ink-950 px-3 font-mono text-[13px] tabular-nums text-ink-100 outline-none transition-colors placeholder:text-ink-500 focus:border-brass/60"
          />
        </label>
        <button
          disabled={pending || !value || Number.isNaN(Number(value))}
          onClick={() => {
            onSave(row, Number(value));
            setPop(true);
            setOpen(false);
            setTimeout(() => setPop(false), 350);
          }}
          className="mt-3 h-9 w-full rounded-lg bg-brass text-[13px] font-semibold text-ink-950 transition-colors hover:bg-brass-soft disabled:cursor-not-allowed disabled:opacity-50"
        >
          {pending ? "Saving…" : "Save alert"}
        </button>
      </PopoverContent>
    </Popover>
  );
}
