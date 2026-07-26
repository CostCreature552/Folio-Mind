import { cn } from "@/lib/utils";

export type TimelineEventType = "buy" | "sell" | "macro" | "goal" | "memory";

interface TimelineNodeProps {
  type: TimelineEventType;
  title: string;
  detail?: string;
  time?: string;
  last?: boolean;
  className?: string;
}

const dotColor: Record<TimelineEventType, string> = {
  buy: "#3DDC97",
  sell: "#F0655A",
  macro: "#5B8DEF",
  goal: "#C9A45C",
  memory: "#9AA3B2",
};

/** Vertical-rail timeline node with colored dot per event type + connector line. */
export default function TimelineNode({ type, title, detail, time, last = false, className }: TimelineNodeProps) {
  return (
    <div className={cn("relative flex gap-3 pb-5", last && "pb-0", className)}>
      {/* rail */}
      {!last && <span className="absolute left-[5px] top-4 h-full w-px bg-ink-700" aria-hidden />}
      <span
        className="relative z-10 mt-1.5 h-[11px] w-[11px] shrink-0 rounded-full border-2 border-ink-950"
        style={{ backgroundColor: dotColor[type] }}
        aria-hidden
      />
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline justify-between gap-3">
          <p className="text-[14px] font-medium text-ink-100">{title}</p>
          {time && <span className="shrink-0 font-mono text-[11px] tabular-nums text-ink-500">{time}</span>}
        </div>
        {detail && <p className="mt-0.5 text-[13px] text-ink-400">{detail}</p>}
      </div>
    </div>
  );
}
