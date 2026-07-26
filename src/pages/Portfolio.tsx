import { useMemo, useState } from "react";
import { Link } from "react-router";
import { AnimatePresence, motion } from "framer-motion";
import { AlertTriangle, Check, Diamond, Scale } from "lucide-react";
import { cn } from "@/lib/utils";
import { trpc } from "@/providers/trpc";
import { useAuth } from "@/hooks/useAuth";
import { LOGIN_PATH } from "@/const";
import SectionHeader from "@/components/SectionHeader";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import PerfChart from "@/components/portfolio/PerfChart";
import AllocationDonut from "@/components/portfolio/AllocationDonut";
import HoldingsTable, { type HoldingRow } from "@/components/portfolio/HoldingsTable";
import ExposurePanels from "@/components/portfolio/ExposurePanels";
import IncomePanel from "@/components/portfolio/IncomePanel";
import { EASE, fmtAed } from "@/components/portfolio/format";

/* ---------- Fallback demo data (design.md §8) — used when API has no data ---------- */
const FALLBACK_HOLDINGS: HoldingRow[] = [
  { ticker: "AAPL", name: "Apple Inc.", exchange: "NASDAQ", sector: "Technology", country: "US", currency: "USD", quantity: 40, avgCost: 168.2, currentPrice: 191.4, dayChangePct: 0.84, valueAed: 28119, costBasisAed: 24704, gainLossAed: 3415, gainLossPct: 13.8, weightPct: 7.6 },
  { ticker: "MSFT", name: "Microsoft Corp.", exchange: "NASDAQ", sector: "Technology", country: "US", currency: "USD", quantity: 30, avgCost: 342.1, currentPrice: 416.8, dayChangePct: 1.12, valueAed: 45947, costBasisAed: 37709, gainLossAed: 8238, gainLossPct: 21.8, weightPct: 12.5 },
  { ticker: "NVDA", name: "NVIDIA Corp.", exchange: "NASDAQ", sector: "Technology", country: "US", currency: "USD", quantity: 60, avgCost: 402.5, currentPrice: 924.7, dayChangePct: 2.31, valueAed: 203799, costBasisAed: 88692, gainLossAed: 115107, gainLossPct: 129.8, weightPct: 15.2 },
  { ticker: "AMZN", name: "Amazon.com Inc.", exchange: "NASDAQ", sector: "Consumer", country: "US", currency: "USD", quantity: 50, avgCost: 142.8, currentPrice: 186.2, dayChangePct: -0.42, valueAed: 34204, costBasisAed: 26243, gainLossAed: 7961, gainLossPct: 30.3, weightPct: 9.3 },
  { ticker: "GOOGL", name: "Alphabet Inc.", exchange: "NASDAQ", sector: "Technology", country: "US", currency: "USD", quantity: 45, avgCost: 128.4, currentPrice: 171.9, dayChangePct: 0.64, valueAed: 28442, costBasisAed: 21231, gainLossAed: 7211, gainLossPct: 34.0, weightPct: 7.7 },
  { ticker: "VOO", name: "Vanguard S&P 500 ETF", exchange: "NYSE", sector: "Broad ETF", country: "US", currency: "USD", quantity: 60, avgCost: 402.3, currentPrice: 482.6, dayChangePct: 0.51, valueAed: 106348, costBasisAed: 88676, gainLossAed: 17672, gainLossPct: 19.9, weightPct: 12.4 },
  { ticker: "QQQ", name: "Invesco QQQ Trust", exchange: "NASDAQ", sector: "Broad ETF", country: "US", currency: "USD", quantity: 35, avgCost: 368.9, currentPrice: 442.1, dayChangePct: 0.92, valueAed: 56828, costBasisAed: 47418, gainLossAed: 9410, gainLossPct: 19.8, weightPct: 8.6 },
  { ticker: "VWO", name: "Vanguard EM ETF", exchange: "NYSE", sector: "Broad ETF", country: "Global EM", currency: "USD", quantity: 220, avgCost: 40.1, currentPrice: 43.6, dayChangePct: -0.18, valueAed: 35212, costBasisAed: 32385, gainLossAed: 2827, gainLossPct: 8.7, weightPct: 8.0 },
  { ticker: "INDY", name: "iShares India 50 ETF", exchange: "NASDAQ", sector: "India ETF", country: "India", currency: "USD", quantity: 180, avgCost: 46.8, currentPrice: 52.9, dayChangePct: 0.34, valueAed: 34976, costBasisAed: 30947, gainLossAed: 4029, gainLossPct: 13.0, weightPct: 9.0 },
  { ticker: "GLD", name: "SPDR Gold Shares", exchange: "NYSE", sector: "Gold", country: "US", currency: "USD", quantity: 40, avgCost: 186.4, currentPrice: 214.8, dayChangePct: 0.22, valueAed: 31566, costBasisAed: 27395, gainLossAed: 4171, gainLossPct: 15.2, weightPct: 8.0 },
  { ticker: "EMAAR.AE", name: "Emaar Properties", exchange: "DFM", sector: "Real Estate", country: "UAE", currency: "AED", quantity: 3200, avgCost: 6.4, currentPrice: 7.8, dayChangePct: -0.64, valueAed: 24960, costBasisAed: 20480, gainLossAed: 4480, gainLossPct: 21.9, weightPct: 5.9 },
  { ticker: "CASH", name: "Cash (AED)", exchange: "—", sector: "Cash", country: "UAE", currency: "AED", quantity: 1, avgCost: 44650, currentPrice: 44650, dayChangePct: 0, valueAed: 44650, costBasisAed: 44650, gainLossAed: 0, gainLossPct: 0, weightPct: 9.0 },
];

const FALLBACK_FLAGS = [
  { severity: "red", title: "Over-concentration", detail: "US Tech 34% > 25% policy limit. Top 3 names = 41% of portfolio." },
  { severity: "amber", title: "Portfolio drift", detail: "Equity weight 91% vs 85% target. Rebalance suggested." },
  { severity: "brass", title: "Duplicate exposure", detail: "AAPL held directly + inside VOO/QQQ — effective 8.2%." },
  { severity: "green", title: "Beta check", detail: "Beta 1.21 within your 1.0–1.4 band." },
];

const FALLBACK_DONUT = [
  { key: "US Stocks", pct: 46 },
  { key: "ETFs", pct: 28 },
  { key: "India", pct: 9 },
  { key: "Gold", pct: 8 },
  { key: "Cash", pct: 9 },
];

const FALLBACK_SECTOR = [
  { key: "Technology", pct: 34 },
  { key: "Broad/Other", pct: 24 },
  { key: "Financials", pct: 12 },
  { key: "Consumer", pct: 11 },
  { key: "Gold", pct: 8 },
  { key: "Energy", pct: 6 },
  { key: "Real Estate", pct: 5 },
];
const FALLBACK_COUNTRY = [
  { key: "US", pct: 62 },
  { key: "Other", pct: 14 },
  { key: "India", pct: 9 },
  { key: "Global EM", pct: 8 },
  { key: "UAE", pct: 7 },
];
const FALLBACK_CURRENCY = [
  { key: "USD", pct: 71 },
  { key: "AED", pct: 16 },
  { key: "INR", pct: 9 },
  { key: "Other", pct: 4 },
];

const TABS = ["Overview", "Holdings", "Exposure", "Income"] as const;
type Tab = (typeof TABS)[number];

const SEVERITY_STYLE: Record<string, { border: string; dot: string; icon: React.ReactNode }> = {
  red: { border: "border-l-signal-down", dot: "bg-signal-down", icon: <AlertTriangle className="h-4 w-4 text-signal-down" /> },
  amber: { border: "border-l-amber", dot: "bg-amber", icon: <AlertTriangle className="h-4 w-4 text-amber" /> },
  brass: { border: "border-l-brass", dot: "bg-brass", icon: <Diamond className="h-4 w-4 text-brass" /> },
  green: { border: "border-l-signal-up", dot: "bg-signal-up", icon: <Check className="h-4 w-4 text-signal-up" /> },
};

function FlagCard({
  flag,
  index,
  onRebalance,
}: {
  flag: { severity: string; title: string; detail: string };
  index: number;
  onRebalance: () => void;
}) {
  const s = SEVERITY_STYLE[flag.severity] ?? SEVERITY_STYLE.brass;
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{
        opacity: 1,
        y: 0,
        ...(flag.severity === "red"
          ? {
              boxShadow: [
                "inset 0 1px 0 rgba(255,255,255,0.03), 0 0 0 0 rgba(240,101,90,0.55)",
                "inset 0 1px 0 rgba(255,255,255,0.03), 0 0 0 8px rgba(240,101,90,0)",
              ],
            }
          : {}),
      }}
      transition={{ duration: 0.5, delay: index * 0.07, ease: EASE, boxShadow: { duration: 0.9, delay: index * 0.07 + 0.4, times: [0, 1] } }}
      className={cn("fm-card border-l-2 p-4", s.border)}
    >
      <div className="flex items-start gap-3">
        <span className="mt-0.5 shrink-0">{s.icon}</span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <p className="text-[14px] font-medium text-ink-100">{flag.title}</p>
            <span className={cn("h-1.5 w-1.5 rounded-full", s.dot)} />
          </div>
          <p className="mt-1 text-[13px] leading-relaxed text-ink-400">{flag.detail}</p>
          {flag.title.toLowerCase().includes("drift") && (
            <button
              onClick={onRebalance}
              className="mt-3 inline-flex items-center gap-1.5 rounded-md border border-ink-700 px-3 py-1.5 text-[12px] font-medium text-ink-100 transition-colors hover:border-brass/50 hover:text-brass"
            >
              <Scale className="h-3.5 w-3.5" /> Rebalance
            </button>
          )}
        </div>
      </div>
    </motion.div>
  );
}

function PageSkeleton() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-10 w-56" />
      <Skeleton className="h-[340px] w-full" />
      <div className="grid grid-cols-4 gap-4">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-24" />
        ))}
      </div>
      <Skeleton className="h-[420px] w-full" />
    </div>
  );
}

export default function Portfolio() {
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const query = trpc.portfolio.summary.useQuery(undefined, {
    enabled: isAuthenticated,
    retry: false,
  });
  const [tab, setTab] = useState<Tab>("Overview");
  const [rebalanceOpen, setRebalanceOpen] = useState(false);

  const loading = authLoading || (isAuthenticated && query.isLoading);

  const data = useMemo(() => {
    const d = query.data;
    if (!d || !d.portfolio || d.holdings.length === 0) {
      return {
        invested: 368200,
        cash: 44650,
        holdings: FALLBACK_HOLDINGS,
        flags: FALLBACK_FLAGS,
        donut: FALLBACK_DONUT,
        sector: FALLBACK_SECTOR,
        country: FALLBACK_COUNTRY,
        currency: FALLBACK_CURRENCY,
      };
    }
    const holdings: HoldingRow[] = d.holdings.map((h) => ({
      ticker: h.ticker,
      name: h.name,
      exchange: h.exchange,
      sector: h.sector,
      country: h.country,
      currency: h.currency,
      quantity: h.quantity,
      avgCost: h.avgCost,
      currentPrice: h.currentPrice,
      dayChangePct: h.dayChangePct,
      valueAed: h.valueAed,
      costBasisAed: h.costBasisAed,
      gainLossAed: h.gainLossAed,
      gainLossPct: h.gainLossPct,
      weightPct: h.weightPct,
    }));
    const donut = d.allocation.byAssetClass.map((s) => ({
      key: s.key === "cash" ? "Cash" : s.key,
      pct: Math.round(s.pct),
    }));
    return {
      invested: d.investedAed,
      cash: d.cashAed,
      holdings,
      flags: d.flags.length ? d.flags : FALLBACK_FLAGS,
      donut: donut.length ? donut : FALLBACK_DONUT,
      sector: d.allocation.bySector.map((s) => ({ key: s.key, pct: Math.round(s.pct) })),
      country: d.allocation.byCountry.map((s) => ({ key: s.key, pct: Math.round(s.pct) })),
      currency: d.allocation.byCurrency.map((s) => ({ key: s.key, pct: Math.round(s.pct) })),
    };
  }, [query.data]);

  if (loading) return <PageSkeleton />;

  if (!isAuthenticated) {
    return (
      <div className="fm-card mx-auto mt-16 max-w-md p-8 text-center">
        <p className="fm-eyebrow">Portfolio</p>
        <p className="mt-3 text-[15px] text-ink-400">
          Sign in to load your holdings, allocation and exposure analysis.
        </p>
        <Link
          to={LOGIN_PATH}
          className="mt-5 inline-block rounded-md bg-brass px-5 py-2 text-[14px] font-medium text-ink-950 transition-colors hover:bg-brass-soft"
        >
          Sign in
        </Link>
      </div>
    );
  }

  const investedHoldings = data.holdings;

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, ease: EASE }}
      className="space-y-6"
    >
      {/* Header */}
      <div className="space-y-2">
        <h1 className="font-serif text-[34px] tracking-[-0.02em] text-ink-100">Portfolio</h1>
        <p className="text-[14px] text-ink-400">
          AED <span className="font-mono tabular-nums">{fmtAed(data.invested)}</span> invested · AED{" "}
          <span className="font-mono tabular-nums">{fmtAed(data.cash)}</span> cash ·{" "}
          <span className="font-mono tabular-nums">{investedHoldings.length}</span> positions
        </p>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1 border-b border-hairline">
        {TABS.map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={cn(
              "relative px-4 py-2.5 text-[14px] font-medium transition-colors duration-200",
              tab === t ? "text-brass" : "text-ink-500 hover:text-ink-100"
            )}
          >
            {t}
            {tab === t && (
              <motion.span
                layoutId="pf-tab-underline"
                className="absolute inset-x-3 -bottom-px h-[2px] bg-brass"
                transition={{ duration: 0.25, ease: EASE }}
              />
            )}
          </button>
        ))}
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={tab}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.25, ease: EASE }}
        >
          {tab === "Overview" && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
                <div className="xl:col-span-2">
                  <PerfChart endValue={data.invested} />
                </div>
                <AllocationDonut slices={data.donut} centerLabel="12" />
              </div>

              <div>
                <SectionHeader title="Detection flags · auto-analysis" />
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
                  {data.flags.slice(0, 4).map((f, i) => (
                    <FlagCard key={f.title} flag={f} index={i} onRebalance={() => setRebalanceOpen(true)} />
                  ))}
                </div>
              </div>

              <div>
                <SectionHeader title="Holdings" />
                <HoldingsTable holdings={investedHoldings} />
              </div>
            </div>
          )}

          {tab === "Holdings" && <HoldingsTable holdings={investedHoldings} />}

          {tab === "Exposure" && (
            <ExposurePanels
              bySector={data.sector}
              byCountry={data.country}
              byCurrency={data.currency}
            />
          )}

          {tab === "Income" && <IncomePanel />}
        </motion.div>
      </AnimatePresence>

      {/* Rebalance modal */}
      <Dialog open={rebalanceOpen} onOpenChange={setRebalanceOpen}>
        <DialogContent className="border-ink-700 bg-ink-900 sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-ink-100">Suggested rebalance</DialogTitle>
            <DialogDescription className="text-ink-400">
              Brings equity weight back to the 85% target and reduces US Tech concentration.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            {[
              { side: "SELL", text: "Sell 4% US tech (QQQ)", detail: "≈ AED 14,700", tone: "text-signal-down" },
              { side: "BUY", text: "Buy VWO (Emerging Markets)", detail: "≈ AED 14,700", tone: "text-signal-up" },
            ].map((t) => (
              <div
                key={t.side}
                className="flex items-center justify-between rounded-lg border border-hairline bg-ink-950 p-3"
              >
                <div className="flex items-center gap-3">
                  <span className={cn("font-mono text-[12px] font-semibold", t.tone)}>{t.side}</span>
                  <span className="text-[13px] text-ink-100">{t.text}</span>
                </div>
                <span className="font-mono text-[12px] tabular-nums text-ink-500">{t.detail}</span>
              </div>
            ))}
            <p className="text-[12px] text-ink-500">
              Result: US Tech 34% → 30% · equity 91% → 87% · expected vol 18.6% → 18.1%
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setRebalanceOpen(false)}
                className="rounded-md border border-ink-700 px-4 py-2 text-[13px] font-medium text-ink-400 transition-colors hover:text-ink-100"
              >
                Dismiss
              </button>
              <button
                onClick={() => setRebalanceOpen(false)}
                className="rounded-md bg-brass px-4 py-2 text-[13px] font-medium text-ink-950 transition-colors hover:bg-brass-soft"
              >
                Accept
              </button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </motion.div>
  );
}
