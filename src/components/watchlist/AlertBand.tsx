import { motion } from "framer-motion";
import { BellRing, Crosshair, ArrowDownRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { EASE, type WatchRow } from "./types";
import { currencyOf, fmtPrice } from "@/components/markets/utils";

/** Section 1 — alert summary band (amber / green / red mini cards). */
export default function AlertBand({ rows }: { rows: WatchRow[] }) {
  const triggered = rows.filter((r) => r.triggered);
  const dropped = rows.filter((r) => (r.score ?? 100) < 50);

  const cards = [
    {
      icon: BellRing,
      tone: "amber" as const,
      title: `${triggered.length + dropped.length} price alert${triggered.length + dropped.length === 1 ? "" : "s"} triggered this week`,
      body: triggered.length > 0 ? "Review your target entries before the next session." : "No entries breached — targets holding.",
      pulse: triggered.length + dropped.length > 0,
    },
    {
      icon: Crosshair,
      tone: "green" as const,
      title:
        triggered.length > 0
          ? `${triggered[0].ticker} crossed your target entry ${triggered[0].alertThreshold != null && triggered[0].quote ? fmtPrice(triggered[0].alertThreshold, currencyOf(triggered[0].ticker, triggered[0].quote.market)) : ""}`
          : "No targets crossed yet",
      body: triggered.length > 0 ? "Price is at or below your entry zone." : "Your committee will flag the first breach here.",
      pulse: triggered.length > 0,
    },
    {
      icon: ArrowDownRight,
      tone: "red" as const,
      title:
        dropped.length > 0
          ? `${dropped[0].ticker} score dropped below 50 → moved to Avoid`
          : "No assets in Avoid territory",
      body: dropped.length > 0 ? `Composite score ${dropped[0].score}. Consider removing or re-rating.` : "All tracked scores are above the avoid line.",
      pulse: dropped.length > 0,
    },
  ];

  const toneCls = {
    amber: "border-amber/30 bg-amber/5",
    green: "border-signal-up/30 bg-signal-up/5",
    red: "border-signal-down/30 bg-signal-down/5",
  };
  const iconCls = {
    amber: "text-amber",
    green: "text-signal-up",
    red: "text-signal-down",
  };

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
      {cards.map((c, i) => (
        <motion.div
          key={c.title}
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: i * 0.06, ease: EASE }}
          className={cn("fm-card flex items-start gap-3 p-4", toneCls[c.tone])}
        >
          <span className="relative mt-0.5">
            <c.icon className={cn("h-4 w-4", iconCls[c.tone])} />
            {c.pulse && (
              <motion.span
                className={cn("absolute -right-1 -top-1 h-2 w-2 rounded-full", c.tone === "amber" ? "bg-amber" : c.tone === "green" ? "bg-signal-up" : "bg-signal-down")}
                animate={{ opacity: [1, 0.3, 1], scale: [1, 1.25, 1] }}
                transition={{ duration: 1.6, repeat: Infinity, ease: "easeInOut" }}
              />
            )}
          </span>
          <div className="min-w-0">
            <p className="text-[13px] font-medium leading-snug text-ink-100">{c.title}</p>
            <p className="mt-1 text-[12px] leading-snug text-ink-400">{c.body}</p>
          </div>
        </motion.div>
      ))}
    </div>
  );
}
