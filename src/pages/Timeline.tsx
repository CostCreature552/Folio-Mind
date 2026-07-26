import { useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Search } from "lucide-react";
import { cn } from "@/lib/utils";
import { trpc } from "@/providers/trpc";
import { Skeleton } from "@/components/ui/skeleton";
import TimelineEventCard from "@/components/timeline/TimelineEventCard";
import type { TimelineEvent } from "@/components/timeline/TimelineEventCard";
import WasIRightDrawer from "@/components/timeline/WasIRightDrawer";

const EASE = [0.22, 1, 0.36, 1] as [number, number, number, number];

const FILTERS: { id: string; label: string; types: string[] }[] = [
  { id: "all", label: "All", types: [] },
  { id: "trades", label: "Trades", types: ["buy", "sell", "rebalance"] },
  { id: "market", label: "Market events", types: ["macro", "warning"] },
  { id: "goals", label: "Goals", types: ["goal"] },
  { id: "dividends", label: "Dividends", types: ["dividend"] },
  {
    id: "recommendations",
    label: "Recommendations",
    types: ["recommendation", "recommendation_accepted", "recommendation_declined", "opportunity"],
  },
  { id: "milestones", label: "Milestones", types: ["goal", "memory"] },
];

function monthKey(d: string | Date) {
  return new Date(d).toLocaleDateString("en-US", { month: "long", year: "numeric" });
}

export default function Timeline() {
  const [filter, setFilter] = useState("all");
  const [query, setQuery] = useState("");
  const [drawerEvent, setDrawerEvent] = useState<TimelineEvent | null>(null);
  const { data, isLoading } = trpc.timeline.list.useQuery();

  const active = FILTERS.find((f) => f.id === filter) ?? FILTERS[0];

  const groups = useMemo(() => {
    const events = (data ?? []) as TimelineEvent[];
    const q = query.trim().toLowerCase();
    const filtered = events.filter((e) => {
      const typeOk = active.types.length === 0 || active.types.includes(e.type);
      const qOk = q === "" || `${e.title} ${e.body ?? ""} ${e.ticker ?? ""}`.toLowerCase().includes(q);
      return typeOk && qOk;
    });
    const map = new Map<string, TimelineEvent[]>();
    for (const e of filtered) {
      const k = monthKey(e.occurredAt);
      if (!map.has(k)) map.set(k, []);
      map.get(k)!.push(e);
    }
    return [...map.entries()];
  }, [data, active, query]);

  return (
    <div className="mx-auto max-w-[760px]">
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: EASE }}
        className="space-y-2"
      >
        <p className="fm-eyebrow">FolioMind</p>
        <h1 className="font-serif text-[34px] tracking-[-0.02em] text-ink-100">Timeline</h1>
        <p className="text-[14px] text-ink-400">
          Your complete financial story — every decision, event, and milestone in one feed.
        </p>
      </motion.div>

      {/* Filters + search */}
      <div className="sticky top-14 z-20 -mx-2 mt-6 bg-ink-950/90 px-2 py-3 backdrop-blur">
        <div className="flex flex-wrap items-center gap-2">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              onClick={() => setFilter(f.id)}
              className={cn(
                "rounded-full border px-3 py-1.5 text-[12px] font-medium transition-colors duration-200",
                filter === f.id
                  ? "border-brass/40 bg-brass/10 text-brass"
                  : "border-hairline bg-ink-900 text-ink-400 hover:border-ink-700 hover:text-ink-100",
              )}
            >
              {f.label}
            </button>
          ))}
          <div className="relative ml-auto">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-500" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search events…"
              className="h-8 w-48 rounded-md border border-hairline bg-ink-900 pl-8 pr-3 text-[13px] text-ink-100 outline-none transition-colors placeholder:text-ink-500 focus:border-brass/50"
            />
          </div>
        </div>
      </div>

      {/* Feed */}
      <div className="mt-6">
        {isLoading ? (
          <div className="space-y-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="flex gap-4">
                <Skeleton className="mt-5 h-[11px] w-[11px] rounded-full" />
                <Skeleton className="h-24 flex-1 rounded-[14px]" />
              </div>
            ))}
          </div>
        ) : groups.length === 0 ? (
          <div className="fm-card p-10 text-center">
            <p className="font-serif text-[20px] text-ink-100">No events match</p>
            <p className="mt-2 text-[13px] text-ink-400">
              Try a different filter or clear the search — your history will appear here as it happens.
            </p>
          </div>
        ) : (
          <AnimatePresence mode="popLayout">
            {groups.map(([month, events]) => (
              <motion.section
                key={`${filter}-${month}`}
                layout="position"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.25, ease: EASE }}
                className="mb-8"
              >
                <div className="sticky top-[104px] z-10 -ml-2 bg-ink-950/90 px-2 py-2 backdrop-blur">
                  <h2 className="font-serif text-[20px] tracking-[-0.01em] text-ink-100">{month}</h2>
                </div>
                <div className="mt-3">
                  {events.map((e, i) => (
                    <TimelineEventCard
                      key={e.id}
                      event={e}
                      index={i}
                      last={i === events.length - 1}
                      onOpen={setDrawerEvent}
                    />
                  ))}
                </div>
              </motion.section>
            ))}
          </AnimatePresence>
        )}
      </div>

      <WasIRightDrawer
        event={drawerEvent}
        open={drawerEvent != null}
        onOpenChange={(o) => !o && setDrawerEvent(null)}
      />
    </div>
  );
}
