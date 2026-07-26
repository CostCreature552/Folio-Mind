import { motion } from "framer-motion";
import type { LifeEvent } from "./engine";
import { EVENT_ICON, EVENT_COLOR, eventIconKey } from "./FanChart";
import { HelpCircle } from "lucide-react";
import { cn } from "@/lib/utils";

interface LifeEventChipProps {
  event: LifeEvent;
  lane: number; // 0 | 1 staggered lanes
  selected: boolean;
  xFor: (year: number) => number; // px position within rail
  yearFor: (px: number) => number;
  minYear: number;
  maxYear: number; // rubber-band cap (retirement year)
  onSelect: (id: number) => void;
  onDragLive: (id: number, year: number) => void;
  onDrop: (id: number, year: number) => void;
}

/**
 * Draggable unit of the Life Simulator (design-p4 3.5).
 * Horizontal drag scrubs the event's year live; release snaps to the
 * nearest 6-month gridline with a spring.
 */
export default function LifeEventChip({
  event,
  lane,
  selected,
  xFor,
  yearFor,
  minYear,
  maxYear,
  onSelect,
  onDragLive,
  onDrop,
}: LifeEventChipProps) {
  const key = eventIconKey(event);
  const Icon = EVENT_ICON[key] ?? HelpCircle;
  const color = EVENT_COLOR[key] ?? "#9AA3B2";
  const terminal = event.type === "retirement";

  return (
    <motion.div
      drag="x"
      dragMomentum={false}
      dragElastic={0}
      onDragStart={() => onSelect(event.id)}
      onDrag={(_, info) => {
        const yr = Math.round((yearFor(xFor(event.year) + info.offset.x)) * 2) / 2;
        const clamped = Math.max(minYear, Math.min(maxYear, yr));
        onDragLive(event.id, clamped);
      }}
      onDragEnd={(_, info) => {
        const yr = Math.round((yearFor(xFor(event.year) + info.offset.x)) * 2) / 2;
        const clamped = Math.max(minYear, Math.min(maxYear, yr));
        onDrop(event.id, clamped);
      }}
      animate={{ left: xFor(event.year), top: 18 + lane * 64 }}
      transition={{ type: "spring", stiffness: 300, damping: 25 }}
      whileDrag={{ scale: 1.05, boxShadow: "0 8px 24px rgba(0,0,0,0.45)" }}
      whileHover={{ scale: 1.03 }}
      onClick={() => onSelect(event.id)}
      title={event.impact.note}
      className={cn(
        "absolute flex h-10 min-w-[120px] cursor-grab items-center gap-2 rounded-[20px] border bg-ink-800 px-3.5 active:cursor-grabbing",
        selected ? "border-brass" : "border-hairline hover:border-ink-700",
      )}
      style={{ touchAction: "none" }}
    >
      <Icon className="h-4 w-4 shrink-0" style={{ color }} strokeWidth={1.8} />
      <span className="whitespace-nowrap text-[13px] font-medium text-ink-100">{event.name}</span>
      <span className="fm-mono whitespace-nowrap text-[11px] text-ink-500">
        {Number.isInteger(event.year) ? event.year : event.year.toFixed(1)}
      </span>
      {terminal && <span className="fm-mono text-[9px] uppercase tracking-[0.1em] text-ink-500">FI</span>}
      {/* 2px bottom rail accent */}
      <span
        className="absolute inset-x-4 bottom-0 h-[2px] rounded-full"
        style={{ background: selected ? "#C9A45C" : color, opacity: selected ? 1 : 0.8 }}
      />
    </motion.div>
  );
}
