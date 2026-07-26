import { useMemo, useState } from "react";
import { Link } from "react-router";
import { motion } from "framer-motion";
import { ArrowUpDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { trpc } from "@/providers/trpc";
import { useAuth } from "@/hooks/useAuth";
import { LOGIN_PATH } from "@/const";
import SectionHeader from "@/components/SectionHeader";
import AlertBand from "@/components/watchlist/AlertBand";
import WatchlistTable, { type SortKey } from "@/components/watchlist/WatchlistTable";
import FocusCard from "@/components/watchlist/FocusCard";
import AddSymbolDialog from "@/components/watchlist/AddSymbolDialog";
import { ToastHost, toast } from "@/components/watchlist/MiniToast";
import { EASE, type WatchRow } from "@/components/watchlist/types";
import { Skeleton } from "@/components/ui/skeleton";

const FILTERS = ["All", "US", "India", "UAE", "Japan"] as const;
type Filter = (typeof FILTERS)[number];

const SORTS: { key: SortKey; label: string }[] = [
  { key: "added", label: "Recently added" },
  { key: "score", label: "Score (high → low)" },
  { key: "dayChange", label: "Day change" },
  { key: "distance", label: "Closest to target" },
];

export default function Watchlist() {
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const utils = trpc.useUtils();
  const [filter, setFilter] = useState<Filter>("All");
  const [sort, setSort] = useState<SortKey>("added");

  const list = trpc.watchlist.list.useQuery(undefined, {
    enabled: isAuthenticated,
    retry: false,
  });

  const addMutation = trpc.watchlist.add.useMutation({
    onSuccess: (_d, vars) => {
      toast(`${vars.ticker} added to watchlist`);
      void utils.watchlist.list.invalidate();
    },
    onError: () => toast("Could not add symbol", "error"),
  });
  const removeMutation = trpc.watchlist.remove.useMutation({
    onSuccess: () => void utils.watchlist.list.invalidate(),
    onError: () => toast("Could not update watchlist", "error"),
  });

  const rows = (list.data ?? []) as WatchRow[];

  const filtered = useMemo(() => {
    if (filter === "All") return rows;
    return rows.filter((r) => r.quote?.market === filter);
  }, [rows, filter]);

  const markets = useMemo(() => new Set(rows.map((r) => r.quote?.market).filter(Boolean)), [rows]);

  const handleAdd = (ticker: string, threshold?: number) => {
    addMutation.mutate(
      threshold != null
        ? { ticker, alertType: "price_below", alertThreshold: threshold }
        : { ticker }
    );
  };

  const handleRemove = (row: WatchRow) => {
    removeMutation.mutate({ id: row.id });
    toast(`${row.ticker} removed`, "info", {
      label: "Undo",
      onClick: () =>
        addMutation.mutate({
          ticker: row.ticker,
          alertType: row.alertType ?? undefined,
          alertThreshold: row.alertThreshold ?? undefined,
          notes: row.notes ?? undefined,
        }),
    });
  };

  const handleSaveAlert = (row: WatchRow, threshold: number) => {
    // No update mutation exists — replace the item atomically enough for the demo.
    removeMutation.mutate(
      { id: row.id },
      {
        onSuccess: () =>
          addMutation.mutate(
            { ticker: row.ticker, alertType: "price_below", alertThreshold: threshold, notes: row.notes ?? undefined },
            { onSuccess: () => toast(`Alert set on ${row.ticker}`) }
          ),
      }
    );
  };

  /* ---------- unauthenticated gate ---------- */
  if (!authLoading && !isAuthenticated) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25, ease: EASE }}
        className="space-y-2"
      >
        <p className="fm-eyebrow">FolioMind</p>
        <h1 className="mt-1 font-serif text-[34px] tracking-[-0.02em] text-ink-100">Watchlist</h1>
        <div className="fm-card mt-6 flex flex-col items-center px-6 py-16 text-center">
          <img src="/empty-watchlist.svg" alt="" className="h-36 w-auto opacity-90" />
          <p className="mt-6 font-serif text-[22px] text-ink-100">Your watchlist lives behind sign-in</p>
          <p className="mt-2 max-w-sm text-[14px] leading-relaxed text-ink-400">
            Sign in to track assets across exchanges, set entry alerts, and let the committee watch
            your targets.
          </p>
          <Link
            to={LOGIN_PATH}
            className="mt-6 inline-flex h-10 items-center rounded-lg bg-brass px-5 text-[13px] font-semibold text-ink-950 transition-colors hover:bg-brass-soft"
          >
            Sign in
          </Link>
        </div>
      </motion.div>
    );
  }

  const loading = authLoading || (isAuthenticated && list.isLoading);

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
          <h1 className="mt-1 font-serif text-[34px] tracking-[-0.02em] text-ink-100">Watchlist</h1>
          <p className="mt-1.5 text-[13px] text-ink-400">
            {loading
              ? "Loading tracked assets…"
              : `${rows.length} asset${rows.length === 1 ? "" : "s"} tracked across ${markets.size} market${markets.size === 1 ? "" : "s"}`}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {/* Filter chips */}
          <div className="flex items-center gap-1 rounded-lg border border-hairline bg-ink-900 p-1">
            {FILTERS.map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={cn(
                  "rounded-md px-2.5 py-1 text-[12px] font-medium transition-colors",
                  filter === f ? "bg-ink-800 text-brass" : "text-ink-400 hover:text-ink-100"
                )}
              >
                {f}
              </button>
            ))}
          </div>
          {/* Sort dropdown */}
          <label className="relative inline-flex items-center">
            <ArrowUpDown className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-ink-500" />
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as SortKey)}
              className="h-9 appearance-none rounded-lg border border-hairline bg-ink-900 pl-8 pr-7 text-[12px] font-medium text-ink-100 outline-none transition-colors focus:border-brass/60"
            >
              {SORTS.map((s) => (
                <option key={s.key} value={s.key} className="bg-ink-900">
                  {s.label}
                </option>
              ))}
            </select>
          </label>
          <AddSymbolDialog
            existing={new Set(rows.map((r) => r.ticker))}
            onAdd={handleAdd}
            pending={addMutation.isPending}
          />
        </div>
      </header>

      {loading ? (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-[86px] rounded-[14px] bg-ink-800" />
            ))}
          </div>
          <Skeleton className="h-[380px] rounded-[14px] bg-ink-800" />
        </div>
      ) : rows.length === 0 ? (
        /* Empty state (no assets at all) */
        <div className="fm-card flex flex-col items-center px-6 py-16 text-center">
          <img src="/empty-watchlist.svg" alt="" className="h-40 w-auto opacity-90" />
          <p className="mt-6 font-serif text-[22px] text-ink-100">Nothing tracked yet</p>
          <p className="mt-2 max-w-sm text-[14px] leading-relaxed text-ink-400">
            Add your first symbol and FolioMind will watch the price, score and your entry target
            around the clock.
          </p>
          <div className="mt-6">
            <AddSymbolDialog existing={new Set()} onAdd={handleAdd} pending={addMutation.isPending} />
          </div>
        </div>
      ) : (
        <>
          {/* Section 1 — alert summary */}
          <AlertBand rows={rows} />

          {/* Section 2 — table */}
          <section>
            <SectionHeader title="Tracked assets" />
            {filtered.length === 0 ? (
              <div className="fm-card flex flex-col items-center px-6 py-14 text-center">
                <img src="/empty-watchlist.svg" alt="" className="h-32 w-auto opacity-90" />
                <p className="mt-5 font-serif text-[20px] text-ink-100">
                  No assets in this market yet — add one.
                </p>
                <p className="mt-2 max-w-sm text-[13px] leading-relaxed text-ink-400">
                  Switch back to “All” or use “+ Add symbol” to track something on{" "}
                  {filter === "US" ? "NYSE/NASDAQ" : filter === "India" ? "NSE" : filter === "UAE" ? "DFM/ADX" : "TSE"}.
                </p>
              </div>
            ) : (
              <WatchlistTable
                rows={filtered}
                sort={sort}
                onRemove={handleRemove}
                onSaveAlert={handleSaveAlert}
                alertPending={addMutation.isPending || removeMutation.isPending}
              />
            )}
          </section>

          {/* Section 3 — closest to entry */}
          <FocusCard rows={rows} />
        </>
      )}
      <ToastHost />
    </motion.div>
  );
}
