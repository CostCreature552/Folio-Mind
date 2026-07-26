import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { Search } from "lucide-react";
import { cn } from "@/lib/utils";
import { trpc } from "@/providers/trpc";
import { useAuth } from "@/hooks/useAuth";
import SectionHeader from "@/components/SectionHeader";
import IndexStrip from "@/components/markets/IndexStrip";
import QuoteTable from "@/components/markets/QuoteTable";
import MoversSectors from "@/components/markets/MoversSectors";
import { EASE, type QuoteRow } from "@/components/markets/utils";
import { toast, ToastHost } from "@/components/watchlist/MiniToast";

const TABS = [
  { label: "United States", market: "US" },
  { label: "India", market: "India" },
  { label: "UAE", market: "UAE" },
  { label: "UK/EU", market: "UK/EU" },
  { label: "Japan", market: "Japan" },
  { label: "All", market: undefined },
] as const;

type SnapshotChip = { label: string; value: string; changePct: number };

export default function Markets() {
  const [tab, setTab] = useState<(typeof TABS)[number]["market"]>("US");
  const [search, setSearch] = useState("");
  const [debounced, setDebounced] = useState("");

  useEffect(() => {
    const t = setTimeout(() => setDebounced(search), 300);
    return () => clearTimeout(t);
  }, [search]);

  const { isAuthenticated } = useAuth();
  const utils = trpc.useUtils();

  const overview = trpc.markets.overview.useQuery();
  const quotes = trpc.markets.quotes.useQuery(
    tab ? { market: tab } : undefined,
    { placeholderData: (prev) => prev }
  );
  const watchlist = trpc.watchlist.list.useQuery(undefined, {
    enabled: isAuthenticated,
    retry: false,
  });

  const addMutation = trpc.watchlist.add.useMutation({
    onSuccess: (_d, vars) => {
      toast(`${vars.ticker} added to watchlist`);
      void utils.watchlist.list.invalidate();
    },
    onError: () => toast("Could not update watchlist — sign in first", "error"),
  });
  const removeMutation = trpc.watchlist.remove.useMutation({
    onSuccess: () => void utils.watchlist.list.invalidate(),
  });

  const watched = useMemo(
    () => new Map((watchlist.data ?? []).map((w) => [w.ticker, w.id])),
    [watchlist.data]
  );

  const toggleWatch = (ticker: string) => {
    const existing = watched.get(ticker);
    if (existing != null) {
      removeMutation.mutate({ id: existing });
      toast(`${ticker} removed from watchlist`);
    } else {
      addMutation.mutate({ ticker });
    }
  };

  const rows = quotes.data as QuoteRow[] | undefined;
  const statusLine = useMemo(() => {
    const s = overview.data?.status;
    if (!s) return "";
    return s
      .map((m) => {
        if (m.market === "US") return m.open ? "US: OPEN (closes in 3h 12m)" : "US: CLOSED";
        if (m.market === "NSE") return m.open ? "India: OPEN" : "India: CLOSED";
        if (m.market === "DFM") return m.open ? "UAE: OPEN" : "UAE: CLOSED";
        return `${m.market}: ${m.open ? "OPEN" : "CLOSED"}`;
      })
      .join(" · ");
  }, [overview.data]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, ease: EASE }}
      className="space-y-8"
    >
      {/* Header */}
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="fm-eyebrow">FolioMind</p>
          <h1 className="mt-1 font-serif text-[34px] tracking-[-0.02em] text-ink-100">Markets</h1>
          <p className="mt-1.5 flex flex-wrap items-center gap-x-2 text-[13px] text-ink-400">
            {overview.isLoading ? (
              <span className="inline-block h-4 w-64 animate-pulse rounded bg-ink-800" />
            ) : (
              statusLine.split(" · ").map((part, i) => (
                <span key={i} className="inline-flex items-center gap-1.5">
                  <span
                    className={cn(
                      "h-1.5 w-1.5 rounded-full",
                      part.includes("OPEN") ? "bg-signal-up" : "bg-ink-500"
                    )}
                  />
                  {part}
                  {i < statusLine.split(" · ").length - 1 && <span className="text-ink-700">·</span>}
                </span>
              ))
            )}
          </p>
        </div>
        {/* Search */}
        <label className="relative block">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-500" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter symbols…"
            className="h-9 w-64 rounded-lg border border-hairline bg-ink-900 pl-9 pr-3 text-[13px] text-ink-100 outline-none transition-colors placeholder:text-ink-500 focus:border-brass/60"
          />
        </label>
      </header>

      {/* Section 1 — Index strip */}
      <section>
        <SectionHeader title="Global indices" />
        <IndexStrip indices={overview.data?.indices} loading={overview.isLoading} />
      </section>

      {/* Section 2 — Tabs + quote table */}
      <section>
        <div className="mb-4 flex flex-wrap items-center gap-1 border-b border-hairline">
          {TABS.map((t) => (
            <button
              key={t.label}
              onClick={() => setTab(t.market)}
              className={cn(
                "relative px-3.5 py-2.5 text-[13px] font-medium transition-colors",
                tab === t.market ? "text-brass" : "text-ink-400 hover:text-ink-100"
              )}
            >
              {t.label}
              {tab === t.market && (
                <motion.span
                  layoutId="market-tab"
                  className="absolute inset-x-2 -bottom-px h-[2px] rounded-full bg-brass"
                  transition={{ type: "spring", stiffness: 500, damping: 35 }}
                />
              )}
            </button>
          ))}
        </div>
        <QuoteTable
          rows={rows}
          loading={quotes.isLoading}
          filter={debounced}
          watched={new Set(watched.keys())}
          watchPending={addMutation.isPending || removeMutation.isPending}
          onToggleWatch={toggleWatch}
        />
        <p className="mt-2 text-[12px] text-ink-500">
          Click a row to open its research brief. PE: <span className="text-signal-up">&lt;15</span> ·{" "}
          <span className="text-ink-100">15–35</span> · <span className="text-amber">35–60</span> ·{" "}
          <span className="text-signal-down">&gt;60</span>. LSE quotes in pence.
        </p>
      </section>

      {/* Section 3 — Movers & sectors */}
      <MoversSectors rows={rows} />

      {/* Section 4 — Economic snapshot */}
      <section>
        <SectionHeader title="Economic snapshot" />
        <div className="flex flex-wrap gap-2.5">
          {(overview.data?.snapshot ?? ([] as SnapshotChip[])).map((c, i) => (
            <motion.div
              key={c.label}
              initial={{ opacity: 0, y: 8 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.4, delay: i * 0.05, ease: EASE }}
              className="fm-card flex items-center gap-2.5 px-4 py-2.5"
            >
              <span className="text-[12px] font-medium text-ink-500">{c.label}</span>
              <span className="font-mono text-[13px] font-medium tabular-nums text-ink-100">{c.value}</span>
              {c.changePct !== 0 && (
                <span
                  className={cn(
                    "font-mono text-[12px] tabular-nums",
                    c.changePct > 0 ? "text-signal-up" : "text-signal-down"
                  )}
                >
                  {c.changePct > 0 ? "+" : "−"}
                  {Math.abs(c.changePct).toFixed(1)}%
                </span>
              )}
            </motion.div>
          ))}
          {overview.isLoading &&
            Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-10 w-36 animate-pulse rounded-[14px] border border-hairline bg-ink-900" />
            ))}
        </div>
      </section>
      <ToastHost />
    </motion.div>
  );
}
