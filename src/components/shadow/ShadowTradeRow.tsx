import { Link } from "react-router";
import { motion } from "framer-motion";
import { Check, Minus, X } from "lucide-react";
import { cn } from "@/lib/utils";
import type { TradeRow } from "./fallback";

const EASE = [0.22, 1, 0.36, 1] as [number, number, number, number];

const ACTION_CHIP: Record<string, string> = {
  BUY: "border-signal-up/40 text-signal-up",
  SELL: "border-signal-down/40 text-signal-down",
  TRIM: "border-amber/40 text-amber",
};

function fmtDate(iso: string): string {
  const d = new Date(`${iso}T00:00:00`);
  return d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "2-digit" });
}

interface Props {
  trade: TradeRow;
  index?: number;
}

/**
 * One virtual trade row linked to its triggering recommendation.
 * "Acted differently"/declined rows carry an amber left rail (divergence tell);
 * the losing small-cap call shows its red outcome with an amber "ignored (right)".
 */
export default function ShadowTradeRow({ trade, index = 0 }: Props) {
  const diverged = trade.userEcho === "different" || trade.userEcho === "declined" || trade.userEcho === "ignored_right";
  const outcome = trade.outcomePct;
  const losing = outcome != null && outcome < 0;

  return (
    <motion.tr
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: index * 0.04, ease: EASE }}
      className={cn(
        "border-b border-hairline transition-colors hover:bg-ink-800",
        diverged && "border-l-2 border-l-amber/60"
      )}
    >
      {/* date */}
      <td className="whitespace-nowrap px-4 py-3.5 font-mono text-[12px] tabular-nums text-ink-500">
        {fmtDate(trade.date)}
      </td>
      {/* action chip */}
      <td className="px-3 py-3.5">
        <span
          className={cn(
            "rounded border px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide",
            ACTION_CHIP[trade.action] ?? "border-ink-700 text-ink-400"
          )}
        >
          {trade.action}
        </span>
      </td>
      {/* asset */}
      <td className="px-3 py-3.5">
        <span className="font-mono text-[14px] font-medium text-ink-100">{trade.ticker}</span>
        {trade.name && <span className="ml-2 text-[12px] text-ink-400">{trade.name}</span>}
      </td>
      {/* virtual size */}
      <td className="whitespace-nowrap px-3 py-3.5 font-mono text-[13px] tabular-nums text-ink-400">
        AED {trade.amountAed.toLocaleString("en-US")}
        {trade.shares != null && (
          <span className="text-ink-500"> · {trade.shares > 0 ? "" : "−"}{Math.abs(trade.shares)} sh</span>
        )}
      </td>
      {/* trigger — brass rec chip */}
      <td className="px-3 py-3.5">
        {trade.recLabel ? (
          <Link
            to="/accuracy"
            className="inline-flex items-center rounded-full border border-brass/30 bg-brass/10 px-2.5 py-0.5 font-mono text-[11px] text-brass transition-colors hover:bg-brass/20"
            title={`Open ${trade.recLabel} on the Accuracy page`}
          >
            {trade.recLabel}
          </Link>
        ) : (
          <span className="font-mono text-[11px] text-ink-500">—</span>
        )}
      </td>
      {/* outcome to date */}
      <td
        className={cn(
          "whitespace-nowrap px-3 py-3.5 font-mono text-[13px] tabular-nums",
          outcome == null ? "text-ink-500" : losing ? "text-signal-down" : "text-signal-up"
        )}
      >
        {outcome == null ? "—" : `${outcome >= 0 ? "+" : "−"}${Math.abs(outcome).toFixed(1)}%`}
        {losing && <span className="ml-1 text-[11px] text-ink-500">(wrong)</span>}
      </td>
      {/* user echo */}
      <td className="whitespace-nowrap px-4 py-3.5 text-[12px]">
        <motion.span
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.2, delay: index * 0.04 + 0.2 }}
          className="inline-flex items-center gap-1.5"
        >
          {trade.userEcho === "acted" && (
            <>
              <Check className="h-3.5 w-3.5 text-ink-500" />
              <span className="text-ink-500">also acted</span>
            </>
          )}
          {trade.userEcho === "declined" && (
            <>
              <X className="h-3.5 w-3.5 text-amber" />
              <span className="text-amber">declined</span>
            </>
          )}
          {trade.userEcho === "different" && (
            <>
              <Minus className="h-3.5 w-3.5 text-amber" />
              <span className="text-amber">acted differently</span>
            </>
          )}
          {trade.userEcho === "ignored_right" && (
            <>
              <Minus className="h-3.5 w-3.5 text-amber" />
              <span className="font-medium text-amber">ignored (right)</span>
            </>
          )}
          {!trade.userEcho && <span className="text-ink-500">—</span>}
        </motion.span>
      </td>
    </motion.tr>
  );
}
