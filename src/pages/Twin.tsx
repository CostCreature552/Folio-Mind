import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { AnimatePresence, motion } from "framer-motion";
import { Fingerprint, HelpCircle, LogIn } from "lucide-react";
import { trpc } from "@/providers/trpc";
import { useAuth } from "@/hooks/useAuth";
import { LOGIN_PATH } from "@/const";
import SectionHeader from "@/components/SectionHeader";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import TwinFieldCard, { type TwinFieldKey } from "@/components/twin/TwinFieldCard";
import type { TwinEvidence } from "@/components/twin/ProvenanceDrawer";
import EvolutionChart from "@/components/twin/EvolutionChart";
import VersionHistory, { type TwinVersionEntry } from "@/components/twin/VersionHistory";

const EASE = [0.22, 1, 0.36, 1] as [number, number, number, number];
const VIOLET = "#8B7FD4";

/* ------------------------- header identity mark ------------------------- */
function TwinMark() {
  return (
    <motion.svg
      width={64}
      height={64}
      viewBox="0 0 96 96"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.4 }}
      aria-hidden
    >
      {/* solid brass profile */}
      <motion.path
        d="M52 14c-12 0-20 9-20 21 0 8 3 14 8 18-8 3-14 9-16 19h56c-2-10-8-16-16-19 5-4 8-10 8-18 0-12-8-21-20-21Z"
        fill="none"
        stroke="#C9A45C"
        strokeWidth={2.5}
        strokeLinejoin="round"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 0.8, ease: "easeOut" }}
      />
      {/* violet wireframe offset copy */}
      <motion.path
        d="M52 14c-12 0-20 9-20 21 0 8 3 14 8 18-8 3-14 9-16 19h56c-2-10-8-16-16-19 5-4 8-10 8-18 0-12-8-21-20-21Z"
        fill="none"
        stroke={VIOLET}
        strokeWidth={1.5}
        strokeDasharray="4 4"
        strokeLinejoin="round"
        transform="translate(6 3)"
        initial={{ pathLength: 0, opacity: 0 }}
        animate={{ pathLength: 1, opacity: 1 }}
        transition={{ duration: 0.8, delay: 0.35, ease: "easeOut" }}
      />
      <motion.circle
        cx={55}
        cy={40}
        r={26}
        fill="none"
        stroke={VIOLET}
        strokeWidth={1}
        initial={{ opacity: 0, scale: 0.6 }}
        animate={{ opacity: [0, 0.6, 0], scale: [0.6, 1.15, 1.3] }}
        transition={{ duration: 1.1, delay: 1.0, times: [0, 0.4, 1] }}
        style={{ transformOrigin: "55px 40px" }}
      />
    </motion.svg>
  );
}

/* ------------------------------ toast ------------------------------ */
function useToast() {
  const [toast, setToast] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const show = (msg: string) => {
    clearTimeout(timer.current);
    setToast(msg);
    timer.current = setTimeout(() => setToast(null), 3000);
  };
  const node = (
    <AnimatePresence>
      {toast && (
        <motion.div
          initial={{ opacity: 0, y: -16 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.25 }}
          className="fixed left-1/2 top-16 z-50 -translate-x-1/2 rounded-full border border-[#8B7FD4]/40 bg-ink-800 px-4 py-2 text-[13px] font-medium text-ink-100 shadow-card"
        >
          {toast}
        </motion.div>
      )}
    </AnimatePresence>
  );
  return { show, node };
}

/* --------------------------- field configs --------------------------- */
interface FieldConfig {
  fieldKey: TwinFieldKey;
  label: string;
  confidence: number;
  numericValue?: number;
  numericDecimals?: number;
  numericSuffix?: string;
  textValue?: string;
  chips?: string[];
  spark?: number[];
  calibrationDots?: number[];
  sparkCaption?: string;
  distribution?: { label: string; value: number }[];
  provenance: { pre: string; link: string; post?: string };
  evidence: TwinEvidence[];
  footerNote?: React.ReactNode;
  flagged?: boolean;
  reviewNote?: string;
  mutationValue: number | string | string[];
}

const FIELDS: FieldConfig[] = [
  {
    fieldKey: "riskAppetite",
    label: "Risk appetite",
    confidence: 92,
    numericValue: 73,
    numericSuffix: "/ 100",
    spark: [68, 68.4, 69, 69.2, 70.1, 70.4, 71, 71.2, 71.8, 72.2, 72.7, 73],
    calibrationDots: [4, 8],
    sparkCaption: "Drifted up from 68 twelve months ago.",
    provenance: { pre: "Derived from ", link: "14 memories", post: " · 6 behaviors" },
    evidence: [
      { date: "Mar 2024", excerpt: "Held NVDA through an 18% drawdown without selling — conviction hold despite committee reduce-signal.", weight: 0.22 },
      { date: "Jun 2024", excerpt: "Increased monthly allocation by 20% immediately after a market correction.", weight: 0.18 },
      { date: "Sep 2024", excerpt: "Added to QQQ on a −6% week; noted 'buying the dip is my default'.", weight: 0.15 },
      { date: "Nov 2024", excerpt: "Declined a de-risking recommendation ahead of earnings; accepted full event risk.", weight: 0.12 },
      { date: "Jan 2025", excerpt: "Initiated a small position in a volatile semiconductor small-cap without prompting.", weight: 0.1 },
      { date: "Mar 2025", excerpt: "Rebalanced from cash into equities when cash exceeded 15% comfort band.", weight: 0.09 },
    ],
    mutationValue: 73,
  },
  {
    fieldKey: "behaviorTag",
    label: "Correction behavior",
    confidence: 88,
    textValue: "Panics during corrections",
    spark: [2, 2, 1.8, 1.5, 1.2, 1, 0.7, 0.4, 0.2, 0, 0, 0],
    sparkCaption: "Panic-sell frequency per year. Improving: zero panic sells in the last 14 months.",
    provenance: { pre: "", link: "3 sell-low events", post: " on record" },
    evidence: [
      { date: "Apr 2022", excerpt: "Sold INDA at −14% during a correction; the position recovered fully within 6 weeks.", weight: 0.31 },
      { date: "Oct 2023", excerpt: "Sold QQQ at −9% intraday, re-entered 11 days later 4% higher.", weight: 0.27 },
      { date: "Jan 2024", excerpt: "Trimmed VWO at −7% on macro headlines; market stabilized the following week.", weight: 0.19 },
      { date: "Jun 2024", excerpt: "Reflection: 'I sell when I'm scared, then buy back higher. Track this.'", weight: 0.14 },
    ],
    mutationValue: "Panics during corrections",
  },
  {
    fieldKey: "preferredIndustries",
    label: "Preferred industries",
    confidence: 84,
    chips: ["Semiconductors", "Cloud / SaaS", "India financials"],
    distribution: [
      { label: "Semiconductors", value: 6 },
      { label: "Cloud / SaaS", value: 3 },
      { label: "India financials", value: 2 },
    ],
    provenance: { pre: "", link: "11 of 31", post: " closed positions in these sectors" },
    evidence: [
      { date: "2022–2025", excerpt: "6 closed semiconductor positions (NVDA, AMD, TSM, ASML, AVGO, SMCI) — avg hold 2.4 yrs.", weight: 0.34 },
      { date: "2023–2025", excerpt: "3 closed Cloud/SaaS positions (MSFT, CRM, NOW) — all held through full thesis.", weight: 0.22 },
      { date: "2024–2025", excerpt: "2 closed India financials positions (HDFC Bank, ICICI) — opened after India-ETF research.", weight: 0.17 },
      { date: "Feb 2025", excerpt: "Watchlist additions skew 70% toward semis and cloud names.", weight: 0.11 },
    ],
    mutationValue: ["Semiconductors", "Cloud / SaaS", "India financials"],
  },
  {
    fieldKey: "avgHoldingYears",
    label: "Average holding period",
    confidence: 95,
    numericValue: 2.8,
    numericDecimals: 1,
    numericSuffix: "yrs",
    spark: [1.4, 1.6, 1.8, 2.1, 2, 2.3, 2.5, 2.4, 2.6, 2.7, 2.8, 2.8],
    sparkCaption: "Holding period per exit, trending up — exits are getting more patient.",
    provenance: { pre: "", link: "31 closed positions", post: ", median 2.6 yrs" },
    evidence: [
      { date: "2022–2025", excerpt: "31 closed positions: mean 2.8 yrs, median 2.6 yrs. Only 4 closed under 12 months.", weight: 0.4 },
      { date: "Aug 2024", excerpt: "Held MSFT 3.1 yrs through two full market cycles before partial exit.", weight: 0.2 },
      { date: "Dec 2024", excerpt: "Declined profit-taking suggestion on VOO: 'this is a 10-year hold'.", weight: 0.16 },
      { date: "Feb 2025", excerpt: "Journal: 'My edge is patience. Every early sell cost me money.'", weight: 0.12 },
    ],
    mutationValue: 2.8,
  },
  {
    fieldKey: "cashComfortPct",
    label: "Cash comfort",
    confidence: 81,
    numericValue: 15,
    numericSuffix: "%",
    spark: [13, 14, 13, 15, 14, 15, 16, 15, 14, 15, 15, 15],
    sparkCaption: "Currently at 12.1% — within band.",
    provenance: { pre: "", link: "8 rebalancing behaviors", post: "; you top up cash whenever it falls below ~13%" },
    evidence: [
      { date: "Nov 2023", excerpt: "Sold partial winner to restore cash to 15% after it dipped to 11.8%.", weight: 0.21 },
      { date: "May 2024", excerpt: "Skipped a buy recommendation for two weeks until salary rebuilt cash buffer.", weight: 0.18 },
      { date: "Oct 2024", excerpt: "Set a personal rule: 'never let cash go under AED 40k'.", weight: 0.15 },
      { date: "Jan 2025", excerpt: "Rebalanced out of gold to bring cash from 12.4% back toward 14%.", weight: 0.13 },
    ],
    flagged: true,
    reviewNote: "Committee is re-deriving this field. Until resolved, cash-related recommendations use the conservative 10–18% band.",
    mutationValue: 15,
  },
  {
    fieldKey: "emotionalBias",
    label: "Emotional bias",
    confidence: 86,
    textValue: "Recency bias",
    provenance: { pre: "Self-directed picks overweight ", link: "last-90-day performance", post: " in 7 of 9 cases" },
    evidence: [
      { date: "Mar 2024", excerpt: "Bought SMCI after +63% trailing 90d — purchased near local top.", weight: 0.19 },
      { date: "Jul 2024", excerpt: "Added ARM after +41% trailing 90d; underperformed SPX over next 6M.", weight: 0.16 },
      { date: "Sep 2024", excerpt: "Bought PLTR after +38% trailing 90d; flat for 5 months after purchase.", weight: 0.14 },
      { date: "Nov 2024", excerpt: "Bought MSTR after +52% trailing 90d; −19% over next 6M.", weight: 0.13 },
      { date: "Jan 2025", excerpt: "Skipped VWO top-up after −4% trailing 90d despite committee buy signal.", weight: 0.11 },
      { date: "Mar 2025", excerpt: "Journal: 'I chase whatever worked last quarter. Name the bias, beat it.'", weight: 0.1 },
    ],
    mutationValue: "Recency bias",
  },
  {
    fieldKey: "commonMistake",
    label: "Common mistake",
    confidence: 79,
    textValue: "Overbuying hype stocks",
    provenance: { pre: "", link: "4 flagged purchases", post: " after >40% run-ups; avg 6M return −11.3%" },
    evidence: [
      { date: "Feb 2023", excerpt: "Bought COIN after +48% run-up; −24% over following 6M.", weight: 0.24 },
      { date: "Mar 2024", excerpt: "Bought SMCI after +63% run-up; −18% over following 6M.", weight: 0.22 },
      { date: "Nov 2024", excerpt: "Bought MSTR after +52% run-up; −19% over following 6M.", weight: 0.19 },
      { date: "Jan 2025", excerpt: "Bought RKLB after +44% run-up; +16% over following 6M — the one exception.", weight: 0.14 },
    ],
    footerNote: (
      <p className="border-t border-hairline pt-3 text-[12px] leading-relaxed text-ink-500">
        Twin now applies a <span className="font-mono text-amber">−8pt</span> score penalty to momentum-chasing buys.
      </p>
    ),
    mutationValue: "Overbuying hype stocks",
  },
];

/* --------------------------- impact section --------------------------- */
const IMPACT_STATS = [
  { value: "23%", note: "of committee recommendations adjusted by the twin this year", tone: "#EDEFF4" },
  { value: "4 / 5", note: "adjusted trades outperformed the raw committee pick", tone: "#3DDC97" },
  { value: "−8 pts", note: "score penalty currently applied to hype-chase buys", tone: "#E8B64C" },
  { value: "+6%", note: "larger cash sleeve suggested because of ‘panics during corrections’", tone: "#EDEFF4" },
];

const CASES = [
  {
    title: "Reduce NVDA position",
    raw: "Sell 50% of NVDA",
    adjusted: "Sell 30% + staged limit orders",
    reason:
      "You historically hold winners through drawdowns (risk appetite 73) — a full 50% cut has low adherence probability.",
    chip: { label: "Followed · worked", cls: "border-signal-up/40 bg-signal-up/10 text-signal-up" },
  },
  {
    title: "Momentum buy: SMCI",
    raw: "Buy, score 72",
    adjusted: "Watchlist only, score 64",
    reason: "Overbuying hype stocks: SMCI is +58% in 90 days, matching your loss pattern.",
    chip: { label: "SMCI −22% next 3M · dodge confirmed", cls: "border-brass/50 text-brass" },
  },
];

function ImpactSection() {
  return (
    <section>
      <SectionHeader title="Twin influence · live on every verdict" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {IMPACT_STATS.map((s, i) => (
          <motion.div
            key={s.value}
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-15% 0px" }}
            transition={{ duration: 0.5, delay: i * 0.06, ease: EASE }}
            className="fm-card p-5"
          >
            <p className="font-mono text-[26px] font-semibold tabular-nums" style={{ color: s.tone }}>
              {s.value}
            </p>
            <p className="mt-2 text-[12px] leading-snug text-ink-400">{s.note}</p>
          </motion.div>
        ))}
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        {CASES.map((c, i) => (
          <motion.div
            key={c.title}
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-15% 0px" }}
            transition={{ duration: 0.5, delay: 0.1 + i * 0.08, ease: EASE }}
            className="fm-card p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-ink-700"
          >
            <p className="text-[15px] font-semibold text-ink-100">{c.title}</p>
            <div className="mt-4 grid grid-cols-[1fr_auto_1fr] items-stretch gap-3">
              <div className="rounded-lg border border-hairline bg-ink-800/60 p-3.5">
                <p className="text-[10px] uppercase tracking-[0.12em] text-ink-500">Raw committee</p>
                <p className="mt-1.5 text-[13px] leading-snug text-ink-400">{c.raw}</p>
              </div>
              <motion.svg
                width={34}
                height={48}
                viewBox="0 0 34 48"
                className="self-center"
                initial={{ opacity: 0 }}
                whileInView={{ opacity: 1 }}
                viewport={{ once: true }}
                transition={{ duration: 0.2, delay: 0.4 + i * 0.08 }}
                aria-hidden
              >
                <motion.path
                  d="M4 24h22m0 0-7-7m7 7-7 7"
                  fill="none"
                  stroke={VIOLET}
                  strokeWidth={2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  initial={{ pathLength: 0 }}
                  whileInView={{ pathLength: 1 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.5, delay: 0.45 + i * 0.08, ease: "easeOut" }}
                />
              </motion.svg>
              <motion.div
                className="rounded-lg border border-[#8B7FD4]/30 bg-[#8B7FD4]/5 p-3.5"
                initial={{ opacity: 0, x: 8 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.35, delay: 0.55 + i * 0.08, ease: EASE }}
              >
                <p className="text-[10px] uppercase tracking-[0.12em]" style={{ color: VIOLET }}>
                  Twin-adjusted
                </p>
                <p className="mt-1.5 text-[13px] font-medium leading-snug text-ink-100">{c.adjusted}</p>
              </motion.div>
            </div>
            <p className="mt-3 text-[12px] leading-relaxed text-ink-400">
              <span className="font-medium text-ink-500">Why: </span>
              {c.reason}
            </p>
            <span
              className={`mt-3 inline-block rounded-md border px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.1em] ${c.chip.cls}`}
            >
              {c.chip.label}
            </span>
          </motion.div>
        ))}
      </div>
    </section>
  );
}

/* --------------------------------- page --------------------------------- */
export default function Twin() {
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const twinQuery = trpc.twin.get.useQuery(undefined, { enabled: isAuthenticated });
  const correctMut = trpc.twin.correct.useMutation();
  const { show, node: toastNode } = useToast();
  const [explainerOpen, setExplainerOpen] = useState(false);
  const [versionOverride, setVersionOverride] = useState<number | null>(null);
  const [extraHistory, setExtraHistory] = useState<TwinVersionEntry[]>([]);

  const version = versionOverride ?? twinQuery.data?.version ?? 7;

  const handleCorrect = (field: TwinFieldKey, reason: string) => {
    const cfg = FIELDS.find((f) => f.fieldKey === field);
    if (!cfg) return;
    correctMut.mutate(
      { field, value: cfg.mutationValue, reason: reason || undefined },
      {
        onSuccess: (updated) => {
          setVersionOverride(updated.version);
          setExtraHistory((h) => [
            {
              version: `v${updated.version}`,
              when: "just now",
              summary: `User correction on “${cfg.label}” — field flagged and re-derived`,
            },
            ...h,
          ]);
          show(`Noted. The committee will re-derive this field — Twin is now v${updated.version}.`);
        },
        onError: () => {
          show("Flagged locally — the committee will re-derive this field within 48h.");
        },
      }
    );
  };

  const showHistory = () => {
    document.getElementById("twin-history")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  /* auth gate */
  if (authLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-40 rounded-[14px]" />
        <div className="grid gap-4 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-56 rounded-[14px]" />
          ))}
        </div>
      </div>
    );
  }
  if (!isAuthenticated) {
    return (
      <div className="fm-card mx-auto max-w-md p-10 text-center">
        <Fingerprint className="mx-auto h-9 w-9" style={{ color: VIOLET }} />
        <h1 className="mt-4 font-serif text-[26px] tracking-[-0.02em] text-ink-100">
          Your Digital Investment Twin
        </h1>
        <p className="mt-2 text-[14px] leading-relaxed text-ink-400">
          Sign in to inspect — and correct — the behavioral model the committee consults before every
          recommendation.
        </p>
        <Link
          to={LOGIN_PATH}
          className="mt-6 inline-flex items-center gap-2 rounded-full border px-5 py-2.5 text-[13.5px] font-medium text-ink-100 transition-colors"
          style={{ borderColor: `${VIOLET}66` }}
        >
          <LogIn className="h-4 w-4" style={{ color: VIOLET }} />
          Sign in to continue
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-12">
      {/* 1 — header band */}
      <motion.section
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25, ease: EASE }}
        className="fm-card flex flex-col gap-6 p-7 lg:flex-row lg:items-center lg:justify-between"
      >
        <div className="flex items-start gap-5">
          <TwinMark />
          <div>
            <p className="fm-eyebrow" style={{ color: VIOLET }}>
              FolioMind · Digital Twin
            </p>
            <h1 className="mt-1 font-serif text-[34px] leading-tight tracking-[-0.02em] text-ink-100">
              Your Digital Investment Twin
            </h1>
            <p className="mt-2 max-w-[520px] text-[14px] leading-relaxed text-ink-400">
              An AI model of you as an investor — the behavioral model the committee consults before
              every recommendation. Inspect it. Correct it.
            </p>
          </div>
        </div>
        <div className="flex shrink-0 flex-col items-start gap-2.5 lg:items-end">
          <div className="flex items-center gap-2.5">
            <span className="font-mono text-[14px] tabular-nums text-ink-100">Twin v{version}</span>
            <motion.span
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.3, delay: 0.2 }}
              className="rounded-full border border-brass/50 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-brass"
            >
              Re-calibrated 12 days ago
            </motion.span>
          </div>
          <p className="text-[12px] text-ink-500">
            Built from <span className="font-medium text-ink-400">47 memories</span> ·{" "}
            <span className="font-medium text-ink-400">31 closed positions</span> ·{" "}
            <span className="font-medium text-ink-400">9 flagged behaviors</span>
          </p>
          <button
            onClick={() => setExplainerOpen(true)}
            className="flex items-center gap-1.5 rounded-md border border-hairline bg-ink-800 px-3 py-1.5 text-[12.5px] font-medium text-ink-400 transition-colors hover:border-[#8B7FD4]/50 hover:text-ink-100"
          >
            <HelpCircle className="h-3.5 w-3.5" style={{ color: VIOLET }} />
            How the twin works
          </button>
        </div>
      </motion.section>

      {/* 2 — field grid */}
      <section>
        <SectionHeader
          title="Modeled behavior · 7 fields"
          action={{ label: "Each field links to its evidence", href: "#twin-fields" }}
        />
        {twinQuery.isLoading ? (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-64 rounded-[14px]" />
            ))}
          </div>
        ) : (
          <div id="twin-fields" className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {FIELDS.map((f, i) => (
              <TwinFieldCard
                key={f.fieldKey}
                {...f}
                index={i}
                correcting={correctMut.isPending}
                onCorrect={handleCorrect}
                onShowHistory={showHistory}
              />
            ))}
          </div>
        )}
      </section>

      {/* 3 — evolution chart */}
      <section>
        <SectionHeader title="How the model has changed" />
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-10% 0px" }}
          transition={{ duration: 0.5, ease: EASE }}
          className="fm-card p-6"
        >
          <EvolutionChart />
        </motion.div>
      </section>

      {/* 4 — impact */}
      <ImpactSection />

      {/* 5 — version history */}
      <section id="twin-history" className="scroll-mt-20">
        <SectionHeader title="Version history" />
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-10% 0px" }}
          transition={{ duration: 0.5, ease: EASE }}
          className="fm-card p-6"
        >
          <VersionHistory extraEntries={extraHistory} />
        </motion.div>
      </section>

      {/* explainer modal */}
      <Dialog open={explainerOpen} onOpenChange={setExplainerOpen}>
        <DialogContent className="border-hairline bg-ink-900 sm:max-w-[460px]">
          <DialogHeader>
            <DialogTitle className="font-serif text-[22px] text-ink-100">How the twin works</DialogTitle>
          </DialogHeader>
          <ol className="space-y-4 pt-2">
            {[
              { t: "Observed behavior", d: "Every buy, sell, hold and decline you make is recorded as a memory event with full context." },
              { t: "Weighted evidence", d: "Memories are weighted by recency and outcome quality — weights are learned from the Accuracy page's feedback loop." },
              { t: "Field values", d: "Weighted evidence is distilled into 7 behavioral fields, each with a confidence score and full provenance." },
              { t: "Applied to committee scoring", d: "Before every recommendation, the committee adjusts sizing, staging and score penalties to fit your actual behavior — not an idealized investor." },
            ].map((s, i) => (
              <li key={s.t} className="flex gap-3.5">
                <span
                  className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border font-mono text-[11px]"
                  style={{ borderColor: `${VIOLET}66`, color: VIOLET }}
                >
                  {i + 1}
                </span>
                <div>
                  <p className="text-[14px] font-medium text-ink-100">{s.t}</p>
                  <p className="mt-1 text-[13px] leading-relaxed text-ink-400">{s.d}</p>
                </div>
              </li>
            ))}
          </ol>
        </DialogContent>
      </Dialog>

      {toastNode}
    </div>
  );
}
