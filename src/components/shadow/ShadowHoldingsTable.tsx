import { Link } from "react-router";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import type { HoldingRow } from "./fallback";

const EASE = [0.22, 1, 0.36, 1] as [number, number, number, number];

interface Props {
  rows: HoldingRow[];
  totals: { virtualValueAed: number; cashAed: number; totalReturnPct: number };
}

/**
 * The shadow's live book — weight, entry/current, P&L, origin rec count,
 * and the rightmost weight-delta-vs-you column (brass — where the books disagree).
 */
export default function ShadowHoldingsTable({ rows, totals }: Props) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[760px] border-collapse text-left">
        <thead>
          <tr className="border-b border-hairline">
            {["Asset", "Weight", "Avg entry", "Now", "P&L", "Origin", "Δ vs you"].map((h, i) => (
              <th
                key={h}
                className={cn(
                  "px-4 py-2.5 text-[11px] font-medium uppercase tracking-[0.12em] text-ink-500",
                  i >= 4 && "text-right"
                )}
              >
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => {
            const isCash = r.ticker === "CASH";
            const pnl = r.returnPct;
            return (
              <motion.tr
                key={r.id}
                initial={{ opacity: 0, y: 6 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-5%" }}
                transition={{ duration: 0.3, delay: i * 0.04, ease: EASE }}
                className="border-b border-hairline transition-colors hover:bg-ink-800"
              >
                <td className="px-4 py-3">
                  {isCash || r.ticker === "OTHER" ? (
                    <span className="font-mono text-[14px] font-medium text-ink-100">{r.name}</span>
                  ) : (
                    <>
                      <Link to="/research" className="font-mono text-[14px] font-medium text-ink-100 hover:text-brass">
                        {r.ticker}
                      </Link>
                      <span className="ml-2 text-[12px] text-ink-400">{r.name}</span>
                    </>
                  )}
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[13px] tabular-nums text-ink-100">{r.weightPct}%</span>
                    <span className="relative h-1 w-12 overflow-hidden rounded-full bg-ink-700">
                      <motion.span
                        className="absolute inset-y-0 left-0 rounded-full bg-brass"
                        initial={{ width: 0 }}
                        whileInView={{ width: `${Math.min(100, r.weightPct * 4)}%` }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.6, delay: i * 0.04 }}
                      />
                    </span>
                  </div>
                </td>
                <td className="px-4 py-3 font-mono text-[13px] tabular-nums text-ink-400">
                  {r.entryPrice != null ? r.entryPrice.toFixed(2) : "—"}
                </td>
                <td className="px-4 py-3 font-mono text-[13px] tabular-nums text-ink-400">
                  {r.currentPrice != null ? r.currentPrice.toFixed(2) : "—"}
                </td>
                <td
                  className={cn(
                    "px-4 py-3 text-right font-mono text-[13px] tabular-nums",
                    pnl == null ? "text-ink-500" : pnl >= 0 ? "text-signal-up" : "text-signal-down"
                  )}
                >
                  {pnl == null ? "—" : `${pnl >= 0 ? "+" : "−"}${Math.abs(pnl).toFixed(1)}%${r.ticker === "OTHER" ? " avg" : ""}`}
                </td>
                <td className="px-4 py-3 text-right">
                  {r.recCount > 0 ? (
                    <Link
                      to="/accuracy"
                      className="rounded-full border border-hairline px-2 py-0.5 font-mono text-[11px] text-ink-400 transition-colors hover:border-brass/40 hover:text-brass"
                    >
                      {r.recCount} rec{r.recCount === 1 ? "" : "s"}
                    </Link>
                  ) : (
                    <span className="font-mono text-[11px] text-ink-500">advised floor</span>
                  )}
                </td>
                <td className="px-4 py-3 text-right font-mono text-[12px] tabular-nums text-brass">
                  {r.diffPp != null
                    ? `${r.diffPp >= 0 ? "+" : "−"}${Math.abs(r.diffPp).toFixed(1)}pp vs you`
                    : "—"}
                </td>
              </motion.tr>
            );
          })}
        </tbody>
        <tfoot>
          <tr className="border-t border-ink-700">
            <td className="px-4 py-3.5 text-[13px] font-semibold text-ink-100">Total</td>
            <td colSpan={3} className="px-4 py-3.5 font-mono text-[13px] tabular-nums text-ink-400">
              cash AED {totals.cashAed.toLocaleString("en-US")}
            </td>
            <td className="px-4 py-3.5 text-right font-mono text-[13px] tabular-nums text-brass">
              +{totals.totalReturnPct.toFixed(1)}% since inception
            </td>
            <td colSpan={2} className="px-4 py-3.5 text-right font-mono text-[14px] font-semibold tabular-nums text-ink-100">
              AED {totals.virtualValueAed.toLocaleString("en-US")}
            </td>
          </tr>
        </tfoot>
      </table>
    </div>
  );
}
