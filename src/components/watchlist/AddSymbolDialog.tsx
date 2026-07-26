import { useMemo, useState } from "react";
import { Plus } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { trpc } from "@/providers/trpc";
import { currencyOf, fmtPrice } from "@/components/markets/utils";

interface AddSymbolDialogProps {
  existing: Set<string>;
  onAdd: (ticker: string, threshold?: number) => void;
  pending: boolean;
}

/** "+ Add symbol" dialog — searchable across the known quote universe. */
export default function AddSymbolDialog({ existing, onAdd, pending }: AddSymbolDialogProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [threshold, setThreshold] = useState("");
  const [selected, setSelected] = useState<string | null>(null);

  const quotes = trpc.markets.quotes.useQuery(undefined, { enabled: open });

  const matches = useMemo(() => {
    const all = quotes.data ?? [];
    const q = query.trim().toLowerCase();
    return all
      .filter((r) => !existing.has(r.ticker))
      .filter((r) => !q || r.ticker.toLowerCase().includes(q) || r.name.toLowerCase().includes(q))
      .slice(0, 8);
  }, [quotes.data, query, existing]);

  const selectedQuote = (quotes.data ?? []).find((r) => r.ticker === selected);

  const submit = () => {
    if (!selected) return;
    const t = threshold.trim() ? Number(threshold) : undefined;
    onAdd(selected, t != null && !Number.isNaN(t) ? t : undefined);
    setOpen(false);
    setQuery("");
    setThreshold("");
    setSelected(null);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <button className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-brass px-3.5 text-[13px] font-semibold text-ink-950 transition-colors hover:bg-brass-soft">
          <Plus className="h-4 w-4" /> Add symbol
        </button>
      </DialogTrigger>
      <DialogContent className="border-hairline bg-ink-900 sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-serif text-[22px] tracking-[-0.02em] text-ink-100">
            Track a new asset
          </DialogTitle>
        </DialogHeader>
        <input
          autoFocus
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setSelected(null);
          }}
          placeholder="Search ticker or name — e.g. NVDA, EMAAR…"
          className="h-10 w-full rounded-lg border border-hairline bg-ink-950 px-3 text-[13px] text-ink-100 outline-none transition-colors placeholder:text-ink-500 focus:border-brass/60"
        />
        <div className="max-h-56 overflow-y-auto rounded-lg border border-hairline">
          {matches.length === 0 ? (
            <p className="px-3 py-6 text-center text-[13px] text-ink-500">
              {quotes.isLoading ? "Loading instruments…" : "No untracked instruments match."}
            </p>
          ) : (
            matches.map((r) => (
              <button
                key={r.ticker}
                onClick={() => setSelected(r.ticker)}
                className={`flex w-full items-center justify-between gap-3 border-b border-hairline/50 px-3 py-2.5 text-left transition-colors last:border-0 hover:bg-ink-800 ${
                  selected === r.ticker ? "bg-ink-800 ring-1 ring-inset ring-brass/50" : ""
                }`}
              >
                <span className="min-w-0">
                  <span className="block font-mono text-[13px] font-semibold text-ink-100">{r.ticker}</span>
                  <span className="block truncate text-[12px] text-ink-500">
                    {r.name} · {r.market}
                  </span>
                </span>
                <span className="font-mono text-[12px] tabular-nums text-ink-400">
                  {fmtPrice(r.price, currencyOf(r.ticker, r.market))}
                </span>
              </button>
            ))
          )}
        </div>
        <label className="block">
          <span className="text-[11px] uppercase tracking-[0.1em] text-ink-500">
            Target entry (optional{selectedQuote ? `, ${currencyOf(selectedQuote.ticker, selectedQuote.market)}` : ""})
          </span>
          <input
            value={threshold}
            onChange={(e) => setThreshold(e.target.value)}
            inputMode="decimal"
            placeholder={selectedQuote ? selectedQuote.price.toFixed(2) : "e.g. 110.00"}
            className="mt-1.5 h-10 w-full rounded-lg border border-hairline bg-ink-950 px-3 font-mono text-[13px] tabular-nums text-ink-100 outline-none transition-colors placeholder:text-ink-500 focus:border-brass/60"
          />
        </label>
        <button
          disabled={!selected || pending}
          onClick={submit}
          className="h-10 w-full rounded-lg bg-brass text-[13px] font-semibold text-ink-950 transition-colors hover:bg-brass-soft disabled:cursor-not-allowed disabled:opacity-50"
        >
          {pending ? "Adding…" : selected ? `Add ${selected} to watchlist` : "Select a symbol"}
        </button>
      </DialogContent>
    </Dialog>
  );
}
