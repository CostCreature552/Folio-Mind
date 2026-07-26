import { memo } from "react";
import { motion } from "framer-motion";
import {
  ShoppingCart,
  ArrowUpRight,
  Landmark,
  Coins,
  Target,
  ClipboardList,
  Check,
  X,
  RefreshCcw,
  Brain,
  AlertTriangle,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import ScoreDial from "@/components/ScoreDial";

export interface TimelineEvent {
  id: number;
  type: string;
  title: string;
  body: string | null;
  amountAed: number | null;
  ticker: string | null;
  occurredAt: string | Date;
}

export const EASE = [0.22, 1, 0.36, 1] as [number, number, number, number];

/* Per-type node styling (design/timeline.md §Layout) */
const TYPE_STYLE: Record<
  string,
  { color: string; outline: boolean; icon: LucideIcon; label: string }
> = {
  buy: { color: "#3DDC97", outline: false, icon: ShoppingCart, label: "Trade" },
  sell: { color: "#F0655A", outline: false, icon: ArrowUpRight, label: "Trade" },
  macro: { color: "#5B8DEF", outline: false, icon: Landmark, label: "Market event" },
  dividend: { color: "#C9A45C", outline: false, icon: Coins, label: "Dividend" },
  goal: { color: "#C9A45C", outline: true, icon: Target, label: "Milestone" },
  rebalance: { color: "#3DDC97", outline: true, icon: RefreshCcw, label: "Rebalance" },
  recommendation: { color: "#9AA3B2", outline: false, icon: ClipboardList, label: "Recommendation" },
  recommendation_accepted: { color: "#3DDC97", outline: false, icon: Check, label: "Accepted" },
  recommendation_declined: { color: "#F0655A", outline: true, icon: X, label: "Declined" },
  opportunity: { color: "#5B8DEF", outline: true, icon: ArrowUpRight, label: "Opportunity" },
  memory: { color: "#8B7FD4", outline: false, icon: Brain, label: "Memory" },
  warning: { color: "#F0655A", outline: true, icon: AlertTriangle, label: "Warning" },
};

export function typeStyle(type: string) {
  return TYPE_STYLE[type] ?? TYPE_STYLE.memory;
}

function formatDay(d: string | Date) {
  return new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

interface Props {
  event: TimelineEvent;
  last?: boolean;
  index?: number;
  onOpen?: (event: TimelineEvent) => void;
}

/** One timeline event card on the vertical rail — node dot colored per type. */
const TimelineEventCard = memo(function TimelineEventCard({ event, last, index = 0, onOpen }: Props) {
  const style = typeStyle(event.type);
  const Icon = style.icon;
  const isRec = event.type.startsWith("recommendation");
  const clickable = event.type === "recommendation_declined";
  const scoreMatch = event.title.match(/score\s+(\d+)/i);
  const score = scoreMatch ? Number(scoreMatch[1]) : null;
  const reflectionTag = event.body?.includes("NVDA −18%") ? "NVDA −18% since" : null;

  return (
    <motion.div
      initial={{ opacity: 0, x: -12 }}
      whileInView={{ opacity: 1, x: 0 }}
      viewport={{ once: true, margin: "-20% 0px" }}
      transition={{ duration: 0.45, delay: Math.min(index * 0.06, 0.4), ease: EASE }}
      className={cn("relative flex gap-4 pb-5", last && "pb-0")}
    >
      {!last && <span className="absolute left-[5px] top-4 h-full w-px bg-ink-700" aria-hidden />}
      <span
        className="relative z-10 mt-[22px] h-[11px] w-[11px] shrink-0 rounded-full"
        style={
          style.outline
            ? { backgroundColor: "#0B0E14", border: `2px solid ${style.color}` }
            : { backgroundColor: style.color, border: "2px solid #0B0E14" }
        }
        aria-hidden
      />
      <div
        role={clickable ? "button" : undefined}
        tabIndex={clickable ? 0 : undefined}
        onClick={clickable ? () => onOpen?.(event) : undefined}
        className={cn(
          "fm-card min-w-0 flex-1 p-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-ink-700",
          clickable && "cursor-pointer",
        )}
      >
        <div className="flex items-start gap-3">
          <span
            className="mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-hairline bg-ink-800"
            style={{ color: style.color }}
          >
            <Icon className="h-3.5 w-3.5" />
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
              <p className="text-[14px] font-medium leading-snug text-ink-100">{event.title}</p>
              <span className="shrink-0 font-mono text-[11px] tabular-nums text-ink-500">
                {formatDay(event.occurredAt)}
              </span>
            </div>
            {event.body && (
              <p className="mt-1 text-[13px] leading-relaxed text-ink-400">{event.body}</p>
            )}
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <span
                className="rounded-full border px-2 py-0.5 text-[11px] font-medium"
                style={{ color: style.color, borderColor: `${style.color}40`, backgroundColor: `${style.color}12` }}
              >
                {style.label}
              </span>
              {event.amountAed != null && (
                <span
                  className={cn(
                    "font-mono text-[12px] font-medium tabular-nums",
                    event.type === "sell" ? "text-signal-down" : event.type === "buy" ? "text-signal-up" : "text-brass",
                  )}
                >
                  AED {Math.round(event.amountAed).toLocaleString("en-US")}
                </span>
              )}
              {event.ticker && (
                <span className="font-mono text-[12px] tabular-nums text-ink-500">{event.ticker}</span>
              )}
              {event.type === "recommendation" && (
                <span className="rounded-full border border-amber/25 bg-amber/10 px-2 py-0.5 text-[11px] font-medium text-amber">
                  Pending
                </span>
              )}
              {reflectionTag && (
                <span className="rounded-full border border-signal-down/25 bg-signal-down/10 px-2 py-0.5 text-[11px] font-medium text-signal-down">
                  {reflectionTag} — linked to Memory
                </span>
              )}
            </div>
          </div>
          {isRec && score != null && (
            <ScoreDial value={score} size={52} tone={event.type === "recommendation_declined" ? "red" : "brass"} />
          )}
        </div>
      </div>
    </motion.div>
  );
});

export default TimelineEventCard;
