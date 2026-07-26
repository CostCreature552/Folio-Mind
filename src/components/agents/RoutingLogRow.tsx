import { Fragment } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, ChevronDown, AlertTriangle } from "lucide-react";
import { cn } from "@/lib/utils";
import type { RoutingRow } from "./fallback";
import { agentIcon, agentName, isContract } from "./common";

const FACTORS = [
  { key: "accuracy", label: "Accuracy" },
  { key: "asset_class", label: "Asset-class" },
  { key: "market_context", label: "Mkt context" },
  { key: "latency", label: "Latency" },
  { key: "confidence", label: "Confidence" },
  { key: "cost", label: "Cost" },
] as const;

function AgentChip({ agentKey, skipped }: { agentKey: string; skipped?: boolean }) {
  const Icon = agentIcon(agentKey);
  const contract = isContract(agentKey);
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px]",
        skipped
          ? "border-hairline text-ink-500 line-through opacity-60"
          : contract
            ? "border-dashed border-brass/50 text-brass"
            : "border-brass/40 text-brass"
      )}
    >
      <Icon className="h-3 w-3" strokeWidth={1.75} />
      {agentName(agentKey)}
    </span>
  );
}

/** RoutingTracePanel — the Planner's scored shortlist for one routed request. */
function TracePanel({ row }: { row: RoutingRow }) {
  const winner = row.shortlist.reduce(
    (best, c) => (c.score > best.score && !c.skipped ? c : best),
    row.shortlist[0]
  );
  return (
    <div className="px-4 pb-4 pt-1">
      <div className="rounded-lg border border-hairline bg-ink-800/50 p-4">
        <div className="grid gap-3 sm:grid-cols-3">
          {row.shortlist.map((c, ci) => {
            const isWinner = c.agent === winner.agent && !c.skipped;
            return (
              <div
                key={c.agent}
                className={cn(
                  "rounded-lg border p-3",
                  isWinner
                    ? "border-brass/70 ring-1 ring-brass/50"
                    : c.skipped
                      ? "border-amber/40 opacity-70"
                      : "border-hairline"
                )}
              >
                <div className="mb-2 flex items-center justify-between gap-2">
                  <AgentChip agentKey={c.agent} skipped={c.skipped} />
                  <span className="fm-mono text-[12px] text-ink-100">{c.score.toFixed(2)}</span>
                </div>
                <div className="space-y-1.5">
                  {FACTORS.map((f, fi) => (
                    <div key={f.key} className="flex items-center gap-2">
                      <span className="w-[72px] shrink-0 text-[10px] text-ink-500">{f.label}</span>
                      <div className="h-1 flex-1 overflow-hidden rounded-full bg-ink-700">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${c.factors[f.key] * 100}%` }}
                          transition={{ duration: 0.15, delay: ci * 0.05 + fi * 0.03 }}
                          className={cn("h-full rounded-full", isWinner ? "bg-brass" : "bg-brass/50")}
                        />
                      </div>
                    </div>
                  ))}
                </div>
                {c.skipped && (
                  <p className="mt-2 flex items-start gap-1 text-[10.5px] leading-snug text-amber">
                    <AlertTriangle className="mt-0.5 h-3 w-3 shrink-0" />
                    {c.skipReason}
                  </p>
                )}
                {isWinner && (
                  <p className="mt-2 text-[10.5px] font-semibold uppercase tracking-[0.1em] text-brass">
                    Winner
                  </p>
                )}
              </div>
            );
          })}
        </div>
        <p className="mt-3 text-[12px] text-ink-400">
          Routed like an institutional desk: the best available specialist for this task — not the
          same agent every time.
        </p>
      </div>
    </div>
  );
}

interface RoutingLogRowProps {
  row: RoutingRow;
  expanded: boolean;
  onToggle: () => void;
}

/** One row in the Planner's live routing log (design-p4 §3.9). */
export default function RoutingLogRow({ row, expanded, onToggle }: RoutingLogRowProps) {
  const skippedKey = row.rerouted?.from;
  return (
    <div className="border-b border-hairline last:border-b-0">
      <button
        onClick={onToggle}
        className="flex w-full flex-wrap items-center gap-x-3 gap-y-1.5 px-4 py-3 text-left transition-colors hover:bg-ink-800"
      >
        <span className="fm-mono w-[62px] shrink-0 text-[11px] text-ink-500">{row.time}</span>
        <span className="min-w-[180px] flex-1 truncate text-[13px] text-ink-100">
          {row.requestSummary}
        </span>
        <span className="flex flex-wrap items-center gap-1">
          {skippedKey && (
            <>
              <AgentChip agentKey={skippedKey} skipped />
              <span className="rounded border border-amber/50 px-1 py-0.5 text-[9px] font-semibold uppercase tracking-[0.08em] text-amber">
                rerouted
              </span>
              <ArrowRight className="h-3 w-3 text-ink-500" />
            </>
          )}
          {row.agentsCalled.map((k, i) => (
            <Fragment key={`${k}-${i}`}>
              {i > 0 && <ArrowRight className="h-3 w-3 text-ink-500" />}
              <AgentChip agentKey={k} />
            </Fragment>
          ))}
        </span>
        <span className="hidden min-w-[200px] flex-1 truncate text-[11px] text-ink-400 lg:inline">
          {row.why}
        </span>
        <span className="fm-mono w-[48px] text-right text-[12px] text-ink-100">
          {row.latencyMs >= 1000 ? `${(row.latencyMs / 1000).toFixed(1)}s` : `${row.latencyMs}ms`}
        </span>
        <span className="fm-mono w-[76px] text-right text-[12px] text-[#8B7FD4]">
          AED {row.costAed.toFixed(2)}
        </span>
        <ChevronDown
          className={cn("h-3.5 w-3.5 shrink-0 text-ink-500 transition-transform", expanded && "rotate-180")}
        />
      </button>
      <AnimatePresence initial={false}>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden"
          >
            <TracePanel row={row} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
