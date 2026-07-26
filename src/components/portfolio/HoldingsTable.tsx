import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { ArrowUpDown, X } from "lucide-react";
import { cn } from "@/lib/utils";
import ScoreDial from "@/components/ScoreDial";
import Sparkline from "@/components/Sparkline";
import ChangePill from "@/components/ChangePill";
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerClose,
} from "@/components/ui/drawer";
import { EASE, fmtAed, fmtSigned, seededSeries } from "./format";

export interface HoldingRow {
  ticker: string;
  name: string;
  exchange: string;
  sector: string;
  country: string;
  currency: string;
  quantity: number;
  avgCost: number;
  currentPrice: number;
  dayChangePct: number;
  valueAed: number;
  costBasisAed: number;
  gainLossAed: number;
  gainLossPct: number;
  weightPct: number;
}

type SortKey = "ticker" | "currentPrice" | "dayChangePct" | "valueAed" | "weightPct" | "gainLossPct";

/** Deterministic committee score 35–95 from ticker. */
function scoreOf(ticker: string): number {
  const s = seededSeries(ticker, 1);
  return Math.round(35 + (s[0] % 60));
}

const MEMORY_NOTES: Record<string, string> = {
  NVDA: "Bought NVDA Jan 2024 — thesis: AI infrastructure spend.",
  AAPL: "Core compounder — services margin expansion.",
  MSFT: "Azure + Copilot monetisation; long hold.",
  VOO: "Default monthly DCA vehicle (S&P 500).",
  GLD: "Inflation / geopolitical hedge, target 8%.",
  "EMAAR.AE": "Local UAE exposure — Dubai real-estate cycle.",
};

const HEADERS: { key: SortKey | null; label: string; right?: boolean }[] = [
  { key: "ticker", label: "Ticker" },
  { key: null, label: "Market" },
  { key: null, label: "Qty", right: true },
  { key: null, label: "Avg cost", right: true },
  { key: "currentPrice", label: "Price", right: true },
  { key: "dayChangePct", label: "Day Δ%", right: true },
  { key: "valueAed", label: "Value (AED)", right: true },
  { key: "weightPct", label: "Weight", right: true },
  { key: "gainLossPct", label: "Gain/Loss", right: true },
  { key: null, label: "Score", right: true },
];

export default function HoldingsTable({ holdings }: { holdings: HoldingRow[] }) {
  const [sortKey, setSortKey] = useState<SortKey>("valueAed");
  const [asc, setAsc] = useState(false);
  const [selected, setSelected] = useState<HoldingRow | null>(null);

  const rows = useMemo(() => {
    const sorted = [...holdings].sort((a, b) => {
      const av = a[sortKey];
      const bb = b[sortKey];
      const cmp =
        typeof av === "string" ? av.localeCompare(String(bb)) : Number(av) - Number(bb);
      return asc ? cmp : -cmp;
    });
    return sorted;
  }, [holdings, sortKey, asc]);

  const toggleSort = (k: SortKey | null) => {
    if (!k) return;
    if (k === sortKey) setAsc((v) => !v);
    else {
      setSortKey(k);
      setAsc(false);
    }
  };

  return (
    <>
      <div className="fm-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-[13px]">
            <thead className="sticky top-0 z-10 bg-ink-900">
              <tr className="border-b border-hairline">
                {HEADERS.map((h) => (
                  <th
                    key={h.label}
                    onClick={() => toggleSort(h.key)}
                    className={cn(
                      "h-11 px-3 text-[11px] font-medium uppercase tracking-[0.1em] text-ink-500",
                      h.right ? "text-right" : "text-left",
                      h.key && "cursor-pointer select-none hover:text-ink-100"
                    )}
                  >
                    <span className="inline-flex items-center gap-1">
                      {h.label}
                      {h.key && (
                        <motion.span
                          animate={{ rotate: sortKey === h.key && asc ? 180 : 0 }}
                          transition={{ duration: 0.18 }}
                          className={cn(sortKey === h.key ? "text-brass" : "text-ink-700")}
                        >
                          <ArrowUpDown className="h-3 w-3" />
                        </motion.span>
                      )}
                    </span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => {
                const score = scoreOf(r.ticker);
                return (
                  <motion.tr
                    key={r.ticker}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.4, delay: i * 0.04, ease: EASE }}
                    onClick={() => setSelected(r)}
                    className="group h-11 cursor-pointer border-b border-hairline/60 transition-colors hover:bg-ink-800"
                  >
                    <td className="px-3">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-medium text-ink-100">{r.ticker}</span>
                        <span className="hidden max-w-[180px] truncate text-ink-500 lg:inline">
                          {r.name}
                        </span>
                      </div>
                    </td>
                    <td className="px-3 text-ink-400">{r.exchange}</td>
                    <td className="px-3 text-right font-mono tabular-nums text-ink-400">
                      {r.quantity}
                    </td>
                    <td className="px-3 text-right font-mono tabular-nums text-ink-400">
                      {r.avgCost.toFixed(2)}
                    </td>
                    <td className="px-3 text-right font-mono tabular-nums text-ink-100">
                      {r.currentPrice.toFixed(2)}
                    </td>
                    <td className="px-3 text-right">
                      <span
                        className={cn(
                          "font-mono tabular-nums",
                          r.dayChangePct >= 0 ? "text-signal-up" : "text-signal-down"
                        )}
                      >
                        {fmtSigned(r.dayChangePct, 2)}%
                      </span>
                    </td>
                    <td className="px-3 text-right font-mono tabular-nums text-ink-100">
                      {fmtAed(r.valueAed)}
                    </td>
                    <td className="px-3">
                      <div className="flex items-center justify-end gap-2">
                        <span className="font-mono tabular-nums text-ink-400">
                          {r.weightPct.toFixed(1)}%
                        </span>
                        <span className="hidden h-1 w-12 overflow-hidden rounded-full bg-ink-700 md:block">
                          <motion.span
                            className="block h-full rounded-full bg-brass"
                            initial={{ width: 0 }}
                            animate={{ width: `${Math.min(100, r.weightPct * 4)}%` }}
                            transition={{ duration: 0.8, delay: 0.2 + i * 0.04, ease: EASE }}
                          />
                        </span>
                      </div>
                    </td>
                    <td className="px-3 text-right">
                      <span
                        className={cn(
                          "font-mono tabular-nums",
                          r.gainLossPct >= 0 ? "text-signal-up" : "text-signal-down"
                        )}
                      >
                        {fmtSigned(r.gainLossPct)}%
                      </span>
                    </td>
                    <td className="px-3">
                      <div className="flex items-center justify-end gap-2">
                        <span className="opacity-0 transition-opacity group-hover:opacity-100">
                          <Sparkline data={seededSeries(r.ticker, 20)} width={52} height={18} />
                        </span>
                        <ScoreDial value={score} size={36} tone={score >= 70 ? "brass" : "blue"} />
                      </div>
                    </td>
                  </motion.tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <Drawer
        direction="right"
        open={selected !== null}
        onOpenChange={(o) => !o && setSelected(null)}
      >
        <DrawerContent className="!w-[420px] !max-w-[90vw] border-hairline bg-ink-900 sm:!max-w-[420px]">
          {selected && (
            <div className="flex h-full flex-col overflow-y-auto p-6">
              <DrawerHeader className="flex-row items-start justify-between p-0">
                <div>
                  <DrawerTitle className="font-mono text-[20px] text-ink-100">
                    {selected.ticker}
                  </DrawerTitle>
                  <p className="mt-1 text-[13px] text-ink-500">
                    {selected.name} · {selected.exchange}
                  </p>
                </div>
                <DrawerClose className="rounded-md p-1.5 text-ink-500 hover:bg-ink-800 hover:text-ink-100">
                  <X className="h-4 w-4" />
                </DrawerClose>
              </DrawerHeader>

              <div className="mt-6 flex items-end justify-between">
                <div>
                  <p className="fm-eyebrow">Position value</p>
                  <p className="mt-1 font-mono text-[28px] tabular-nums text-ink-100">
                    AED {fmtAed(selected.valueAed)}
                  </p>
                </div>
                <ChangePill value={selected.gainLossPct} />
              </div>

              <div className="mt-6 grid grid-cols-2 gap-3">
                {[
                  ["Quantity", `${selected.quantity}`],
                  ["Avg cost", `${selected.avgCost.toFixed(2)} ${selected.currency}`],
                  ["Price", `${selected.currentPrice.toFixed(2)} ${selected.currency}`],
                  ["Weight", `${selected.weightPct.toFixed(1)}%`],
                  ["Cost basis", `AED ${fmtAed(selected.costBasisAed)}`],
                  ["Gain/Loss", `${fmtSigned(selected.gainLossAed)} AED`],
                ].map(([k, v]) => (
                  <div key={k} className="rounded-lg border border-hairline bg-ink-950 p-3">
                    <p className="text-[11px] uppercase tracking-[0.1em] text-ink-500">{k}</p>
                    <p className="mt-1 font-mono text-[14px] tabular-nums text-ink-100">{v}</p>
                  </div>
                ))}
              </div>

              <div className="mt-6">
                <p className="fm-eyebrow mb-2">Cost basis vs price</p>
                <div className="rounded-lg border border-hairline bg-ink-950 p-4">
                  <Sparkline
                    data={seededSeries(`${selected.ticker}-cb`, 40)}
                    width={340}
                    height={90}
                    className="w-full"
                    drawOnView
                  />
                  <div className="mt-2 flex justify-between font-mono text-[11px] tabular-nums text-ink-500">
                    <span>avg {selected.avgCost.toFixed(2)}</span>
                    <span className="text-brass">{selected.currentPrice.toFixed(2)}</span>
                  </div>
                </div>
              </div>

              <div className="mt-6 flex items-center gap-4 rounded-lg border border-hairline bg-ink-950 p-4">
                <ScoreDial value={scoreOf(selected.ticker)} size={64} />
                <div>
                  <p className="text-[13px] font-medium text-ink-100">Committee score</p>
                  <p className="mt-0.5 text-[12px] leading-relaxed text-ink-500">
                    Composite of 9 components — valuation, momentum, quality, macro fit.
                  </p>
                </div>
              </div>

              <div className="mt-4 rounded-lg border-l-2 border-l-brass bg-ink-950 p-4">
                <p className="fm-eyebrow mb-1">Why you hold this</p>
                <p className="text-[13px] leading-relaxed text-ink-400">
                  {MEMORY_NOTES[selected.ticker] ??
                    `Recorded thesis for ${selected.ticker}: long-horizon compounder within policy.`}
                </p>
              </div>
            </div>
          )}
        </DrawerContent>
      </Drawer>
    </>
  );
}
