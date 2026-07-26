import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useInView } from "framer-motion";
import { ChevronDown, Check, TrendingUp, TrendingDown, Compass, Search, MessageCircleQuestion } from "lucide-react";
import { cn } from "@/lib/utils";
import { trpc } from "@/providers/trpc";
import SectionHeader from "@/components/SectionHeader";
import ChangePill from "@/components/ChangePill";
import ScoreDial from "@/components/ScoreDial";
import ConfidenceStack from "@/components/ConfidenceStack";
import ScoreBreakdown from "@/components/research/ScoreBreakdown";
import ExpertPanelPipeline from "@/components/research/experts/ExpertPanelPipeline";
import { expertCountForTicker } from "@/components/research/experts/panelFallback";
import WhyNotPanel from "@/components/research/whynot/WhyNotPanel";
import {
  FALLBACK_DETAILS,
  genericDetail,
  mergeRecommendation,
  committeeFromQuote,
  type ResearchDetail,
} from "@/components/research/fallback";

const EASE = [0.22, 1, 0.36, 1] as [number, number, number, number];

/* Static price fallbacks when the quote API has no row for the ticker. */
const PRICE_FALLBACK: Record<string, { name: string; exchange: string; price: number; dayChangePct: number }> = {
  VWO: { name: "Vanguard Emerging Markets ETF", exchange: "NYSE Arca · USD", price: 43.1, dayChangePct: -0.2 },
  TSLA: { name: "Tesla, Inc.", exchange: "NASDAQ · USD", price: 248.5, dayChangePct: -2.4 },
  NVDA: { name: "NVIDIA Corporation", exchange: "NASDAQ · USD", price: 131.2, dayChangePct: 3.0 },
};

const ACTION_CHIP: Record<ResearchDetail["action"], string> = {
  buy: "border-signal-up/30 bg-signal-up/10 text-signal-up",
  hold: "border-amber/30 bg-amber/10 text-amber",
  avoid: "border-signal-down/30 bg-signal-down/10 text-signal-down",
};

/* ---------- word-level fade paragraph ---------- */
function FadeParagraph({ text, className }: { text: string; className?: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  const inView = useInView(ref, { once: true, margin: "-10% 0px" });
  return (
    <p ref={ref} className={className}>
      {text.split(" ").map((w, i) => (
        <motion.span
          key={i}
          className="inline-block"
          initial={{ opacity: 0 }}
          animate={inView ? { opacity: 1 } : {}}
          transition={{ duration: 0.4, delay: i * 0.008 }}
        >
          {w}&nbsp;
        </motion.span>
      ))}
    </p>
  );
}

/* ---------- skeleton ---------- */
function ResearchSkeleton() {
  return (
    <div className="animate-pulse space-y-6">
      <div className="h-28 rounded-[14px] border border-hairline bg-ink-900" />
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="h-80 rounded-[14px] border border-hairline bg-ink-900 lg:col-span-7" />
        <div className="h-80 rounded-[14px] border border-hairline bg-ink-900 lg:col-span-5" />
      </div>
      <div className="h-40 rounded-[14px] border border-hairline bg-ink-900" />
    </div>
  );
}

/* ---------- symbol switcher ---------- */
interface PickerOption {
  ticker: string;
  name: string;
  score: number;
}

function SymbolSwitcher({
  options,
  value,
  onChange,
}: {
  options: PickerOption[];
  value: string;
  onChange: (t: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);
  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-2 rounded-lg border border-hairline bg-ink-900 px-3 py-1.5 font-mono text-[13px] tabular-nums text-ink-100 transition-colors hover:border-ink-700"
      >
        <Search size={13} className="text-ink-500" />
        {value}
        <ChevronDown size={13} className={cn("text-ink-500 transition-transform", open && "rotate-180")} />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.15 }}
            className="absolute left-0 top-full z-30 mt-2 max-h-72 w-72 overflow-y-auto rounded-xl border border-ink-700 bg-ink-800 p-1 shadow-xl"
          >
            {options.map((o) => (
              <button
                key={o.ticker}
                type="button"
                onClick={() => {
                  onChange(o.ticker);
                  setOpen(false);
                }}
                className={cn(
                  "flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-[13px] transition-colors hover:bg-ink-700/60",
                  o.ticker === value && "bg-ink-700/40"
                )}
              >
                <span>
                  <span className="font-mono font-medium text-ink-100">{o.ticker}</span>
                  <span className="ml-2 text-ink-500">{o.name}</span>
                </span>
                <span className="font-mono text-[12px] tabular-nums text-brass">{o.score}</span>
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ---------- portfolio impact before/after ---------- */
function ImpactBarRow({ label, before, after, unit, accepted }: { label: string; before: number; after: number; unit: string; accepted: boolean }) {
  const max = Math.max(before, after, 1) * 1.15;
  return (
    <div>
      <div className="mb-1 flex items-baseline justify-between text-[12px]">
        <span className="text-ink-400">{label}</span>
        <span className="font-mono tabular-nums text-ink-500">
          {before.toFixed(1)}
          {unit} →{" "}
          <motion.span
            key={String(accepted)}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-brass"
          >
            {(accepted ? after : before).toFixed(1)}
            {unit}
          </motion.span>
        </span>
      </div>
      <div className="relative h-1.5 overflow-hidden rounded-full bg-ink-700">
        <motion.div
          className="absolute inset-y-0 left-0 rounded-full bg-ink-500/60"
          initial={false}
          animate={{ width: `${(before / max) * 100}%` }}
          transition={{ duration: 0.6, ease: EASE }}
        />
        <motion.div
          className="absolute inset-y-0 left-0 rounded-full bg-brass/80"
          initial={false}
          animate={{ width: `${((accepted ? after : before) / max) * 100}%` }}
          transition={{ duration: 0.6, ease: EASE }}
        />
      </div>
    </div>
  );
}

export default function Research() {
  const [ticker, setTicker] = useState("VWO");
  /* Phase 3 — expert panel history chip: restore previous panel instantly */
  const [prevTicker, setPrevTicker] = useState<string | null>(null);
  const [instantRestore, setInstantRestore] = useState(false);
  const switchTicker = (t: string, instant = false) => {
    if (t === ticker) return;
    setPrevTicker(ticker);
    setInstantRestore(instant);
    setTicker(t);
  };

  /* --- full-stack wiring --- */
  const quotesQ = trpc.markets.quotes.useQuery(undefined, { retry: false });
  const quoteQ = trpc.markets.quote.useQuery({ ticker }, { retry: false });
  const recsQ = trpc.recommendations.list.useQuery(undefined, { retry: false });
  const respond = trpc.recommendations.respond.useMutation({
    onSuccess: () => {
      void recsQ.refetch();
    },
  });

  const pickerOptions: PickerOption[] = useMemo(() => {
    const rows = quotesQ.data ?? [];
    const opts = rows.map((q) => ({
      ticker: q.ticker,
      name: q.name,
      score: q.computedScore,
    }));
    const have = new Set(opts.map((o) => o.ticker));
    for (const t of Object.keys(FALLBACK_DETAILS)) {
      if (!have.has(t)) opts.unshift({ ticker: t, name: PRICE_FALLBACK[t]?.name ?? t, score: FALLBACK_DETAILS[t].compositeScore });
    }
    opts.sort((a, b) => b.score - a.score);
    return opts;
  }, [quotesQ.data]);

  const detail: ResearchDetail = useMemo(() => {
    const score = quoteQ.data?.computedScore ?? FALLBACK_DETAILS[ticker]?.compositeScore ?? 60;
    let d = genericDetail(ticker, score);
    if (quoteQ.data?.committee) d = { ...d, committee: committeeFromQuote(quoteQ.data.committee, d.committee) };
    const rec = (recsQ.data ?? []).find((r) => r.ticker === ticker);
    if (rec) d = mergeRecommendation(d, rec as unknown as Record<string, unknown>);
    return d;
  }, [ticker, quoteQ.data, recsQ.data]);

  const quote = quoteQ.data;
  const name = quote?.name ?? PRICE_FALLBACK[ticker]?.name ?? ticker;
  const exchange = quote ? `${quote.exchange} · ${quote.market === "US" ? "USD" : quote.market}` : PRICE_FALLBACK[ticker]?.exchange ?? "";
  const price = quote?.price ?? PRICE_FALLBACK[ticker]?.price ?? 0;
  const dayChange = quote?.dayChangePct ?? PRICE_FALLBACK[ticker]?.dayChangePct ?? 0;
  const isUsd = (quote?.market ?? "US") === "US" || !quote;
  const priceStr = `${isUsd ? "$" : ""}${price.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

  const [localStatus, setLocalStatus] = useState<"pending" | "accepted" | "declined">("pending");
  const [declining, setDeclining] = useState(false);
  const [reason, setReason] = useState("");
  useEffect(() => {
    setLocalStatus(detail.status ?? "pending");
    setDeclining(false);
    setReason("");
  }, [ticker, detail.status]);
  const status = localStatus;

  const submit = (action: "accepted" | "declined", r?: string) => {
    setLocalStatus(action);
    setDeclining(false);
    if (detail.recommendationId) {
      respond.mutate({ id: detail.recommendationId, action, reason: r });
    }
  };

  const loading = quotesQ.isLoading && quoteQ.isLoading;
  if (loading) {
    return (
      <div className="space-y-6">
        <Header />
        <ResearchSkeleton />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <Header />

      {/* Section 1 — Asset header */}
      <motion.section
        key={`hdr-${ticker}`}
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, ease: EASE }}
        className="fm-card flex flex-col gap-6 p-6 lg:flex-row lg:items-center lg:justify-between"
      >
        <div className="flex items-start gap-4">
          <div>
            <div className="flex items-center gap-3">
              {prevTicker && (
                <button
                  type="button"
                  onClick={() => switchTicker(prevTicker, true)}
                  title="Restore previous expert panel (instant)"
                  className="rounded-full border border-hairline px-2.5 py-1 font-mono text-[10px] tabular-nums text-ink-500 transition-colors hover:border-brass/40 hover:text-brass"
                >
                  last: {prevTicker} panel · {expertCountForTicker(prevTicker)} experts
                </button>
              )}
              <SymbolSwitcher options={pickerOptions} value={ticker} onChange={(t) => switchTicker(t)} />
              <span className="rounded-full border border-hairline px-2.5 py-0.5 text-[11px] text-ink-500">{exchange}</span>
            </div>
            <h2 className="mt-2 font-serif text-[30px] leading-tight tracking-[-0.01em] text-ink-100">{name}</h2>
            <div className="mt-2 flex items-end gap-3">
              <span className="font-serif text-[40px] leading-none tabular-nums text-ink-100">{priceStr}</span>
              <ChangePill value={dayChange} />
            </div>
          </div>
        </div>
        <div className="flex items-center gap-5">
          <span className={cn("rounded-full border px-3 py-1 text-[12px] font-semibold tracking-wide", ACTION_CHIP[detail.action])}>
            {detail.verdictLabel}
          </span>
          <div className="text-center">
            <ScoreDial value={detail.compositeScore} size={112} tone="brass" />
            <p className="fm-eyebrow mt-1 !text-[10px]">Committee score</p>
          </div>
        </div>
      </motion.section>

      {/* Sections 2 — Score breakdown + Confidence */}
      <div className="grid gap-6 lg:grid-cols-12">
        <motion.section
          key={`sb-${ticker}`}
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-15%" }}
          transition={{ duration: 0.5, ease: EASE }}
          className="fm-card p-6 lg:col-span-7"
        >
          <SectionHeader title={`Why ${detail.compositeScore}? — Score breakdown`} />
          <ScoreBreakdown components={detail.scoreBreakdown} composite={detail.compositeScore} />
        </motion.section>
        <motion.section
          key={`cf-${ticker}`}
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-15%" }}
          transition={{ duration: 0.5, delay: 0.08, ease: EASE }}
          className="fm-card p-6 lg:col-span-5"
        >
          <SectionHeader title={`Confidence — ${detail.confidenceFinal}`} />
          <ConfidenceStack bars={detail.confidence} final={detail.confidenceFinal} />
          {detail.confidence.some((c) => c.value < 70) && (
            <p className="mt-3 rounded-lg border border-amber/25 bg-amber/5 px-3 py-2 text-[12px] text-amber">
              Weakest link: {detail.confidence.find((c) => c.value < 70)?.label} ({detail.confidence.find((c) => c.value < 70)?.value}) — macro uncertainty.
            </p>
          )}
          <p className="mt-3 text-[12px] leading-relaxed text-ink-500">{detail.confidenceCaption}</p>
        </motion.section>
      </div>

      {/* Section 3 — The Why */}
      <motion.section
        key={`why-${ticker}`}
        initial={{ opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-15%" }}
        transition={{ duration: 0.5, ease: EASE }}
        className="fm-card p-6 lg:p-8"
      >
        <div className="mb-5 h-0.5 w-12 bg-brass" />
        <SectionHeader title="The why" className="!mb-5" />
        <div className="max-w-3xl space-y-4">
          {detail.whyParagraphs.map((p, i) => (
            <FadeParagraph
              key={i}
              text={p}
              className={i === 0 ? "font-serif text-[19px] leading-relaxed text-ink-100" : "text-[14px] leading-relaxed text-ink-400"}
            />
          ))}
        </div>
        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.4, delay: 0.3 }}
          className="mt-6 flex flex-wrap gap-2"
        >
          {detail.supportingMetrics.map((m) => (
            <span key={m.label} className="rounded-full border border-hairline bg-ink-800 px-3 py-1 text-[12px] text-ink-400">
              {m.label} <span className="font-mono tabular-nums text-brass">{m.value}</span>
            </span>
          ))}
        </motion.div>
      </motion.section>

      {/* Section 4 — Dynamic Expert Panel (Phase 3, replaces static committee pipeline) */}
      <motion.section
        key={`cm-${ticker}`}
        initial={{ opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-15%" }}
        transition={{ duration: 0.5, ease: EASE }}
        className="fm-card p-6"
      >
        <ExpertPanelPipeline ticker={ticker} score={detail.compositeScore} instant={instantRestore} />
      </motion.section>

      {/* Section 4.5 — Why Not? panel (Phase 2 addition) */}
      <WhyNotPanel />

      {/* Section 5 — Bull / Bear / Horizon */}
      <div className="grid gap-6 md:grid-cols-3">
        {[
          { icon: TrendingUp, color: "#3DDC97", title: "Bull case", body: detail.bullCase },
          { icon: TrendingDown, color: "#F0655A", title: "Bear case", body: detail.bearCase },
          { icon: Compass, color: "#C9A45C", title: "Horizon & sizing", body: detail.horizon },
        ].map((c, i) => (
          <motion.section
            key={`${c.title}-${ticker}`}
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-15%" }}
            transition={{ duration: 0.5, delay: i * 0.1, ease: EASE }}
            className="fm-card p-5"
            style={{ borderTopWidth: 2, borderTopColor: c.color }}
          >
            <div className="mb-2 flex items-center gap-2">
              <c.icon size={15} style={{ color: c.color }} />
              <h3 className="text-[13px] font-semibold uppercase tracking-[0.12em] text-ink-400">{c.title}</h3>
            </div>
            <p className="text-[13px] leading-relaxed text-ink-400">{c.body}</p>
          </motion.section>
        ))}
      </div>

      {/* Section 6 — Why not the alternatives */}
      <motion.section
        key={`alt-${ticker}`}
        initial={{ opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-15%" }}
        transition={{ duration: 0.5, ease: EASE }}
        className="fm-card p-6"
      >
        <SectionHeader title="Why not the alternatives?" />
        <div className="divide-y divide-hairline">
          {detail.alternatives.map((a, i) => (
            <motion.div
              key={a.name}
              initial={{ opacity: 0, x: -8 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.4, delay: i * 0.05, ease: EASE }}
              className="flex items-center justify-between gap-4 py-3 transition-colors hover:bg-ink-800/50"
            >
              <div className="flex items-center gap-4">
                <span className="w-40 shrink-0 font-mono text-[13px] font-medium text-ink-100">{a.name}</span>
                <span className="text-[13px] text-ink-400">{a.reason}</span>
              </div>
              <span
                className={cn(
                  "shrink-0 font-mono text-[13px] tabular-nums",
                  a.score >= 70 ? "text-brass" : a.score < 50 ? "text-signal-down" : "text-ink-400"
                )}
              >
                {a.score}
              </span>
            </motion.div>
          ))}
        </div>
      </motion.section>

      {/* Section 7 — Portfolio impact */}
      <motion.section
        key={`pi-${ticker}`}
        initial={{ opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-15%" }}
        transition={{ duration: 0.5, ease: EASE }}
        className="fm-card p-6"
      >
        <SectionHeader title="Portfolio impact — before / after" />
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="space-y-4">
            {detail.portfolioImpact.map((b) => (
              <ImpactBarRow key={b.label} {...b} accepted={status === "accepted"} />
            ))}
          </div>
          <div className="flex flex-col justify-center gap-3">
            {status === "pending" ? (
              <>
                <button
                  type="button"
                  onClick={() => submit("accepted")}
                  className="rounded-lg bg-brass px-4 py-2.5 text-[13px] font-semibold text-ink-950 transition-colors hover:bg-brass-soft"
                >
                  Accept recommendation
                </button>
                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={() => setLocalStatus("pending")}
                    className="flex-1 rounded-lg border border-hairline px-4 py-2.5 text-[13px] text-ink-400 transition-colors hover:border-ink-700 hover:text-ink-100"
                  >
                    Add to watchlist
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeclining((d) => !d)}
                    className="flex-1 rounded-lg border border-signal-down/30 px-4 py-2.5 text-[13px] text-signal-down transition-colors hover:bg-signal-down/10"
                  >
                    Decline with reason
                  </button>
                </div>
                <AnimatePresence>
                  {declining && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.3 }}
                      className="overflow-hidden"
                    >
                      <textarea
                        value={reason}
                        onChange={(e) => setReason(e.target.value)}
                        placeholder="Why are you declining? This is saved to Memory."
                        className="mt-1 w-full rounded-lg border border-hairline bg-ink-800 p-3 text-[13px] text-ink-100 placeholder:text-ink-500 focus:border-brass/50 focus:outline-none"
                        rows={3}
                      />
                      <button
                        type="button"
                        onClick={() => submit("declined", reason || undefined)}
                        className="mt-2 rounded-lg border border-signal-down/40 bg-signal-down/10 px-4 py-2 text-[13px] font-medium text-signal-down"
                      >
                        Confirm decline — log to Memory
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </>
            ) : (
              <motion.div
                initial={{ opacity: 0, scale: 0.97 }}
                animate={{ opacity: 1, scale: 1 }}
                className={cn(
                  "flex items-center gap-3 rounded-xl border p-4",
                  status === "accepted" ? "border-signal-up/30 bg-signal-up/5" : "border-signal-down/30 bg-signal-down/5"
                )}
              >
                <Check size={16} className={status === "accepted" ? "text-signal-up" : "text-signal-down"} />
                <div>
                  <p className="text-[13px] font-semibold text-ink-100">
                    Recommendation {status === "accepted" ? "accepted" : "declined"}
                  </p>
                  <p className="text-[12px] text-ink-500">Logged to Timeline & Memory{respond.isError ? " (local demo — sign in to persist)" : ""}.</p>
                </div>
              </motion.div>
            )}
          </div>
        </div>
        {detail.risks.length > 0 && (
          <div className="mt-6 border-t border-hairline pt-4">
            <p className="fm-eyebrow mb-2 !text-[11px]">Key risks</p>
            <ul className="space-y-1">
              {detail.risks.map((r) => (
                <li key={r} className="flex gap-2 text-[12px] text-ink-500">
                  <span className="text-signal-down">·</span>
                  {r}
                </li>
              ))}
            </ul>
          </div>
        )}
      </motion.section>
    </div>
  );
}

function Header() {
  const scrollToWhyNot = () => {
    document.getElementById("why-not-panel")?.scrollIntoView({ behavior: "smooth", block: "start" });
    window.setTimeout(() => document.getElementById("why-not-ticker-input")?.focus(), 600);
  };
  return (
    <div className="flex items-start justify-between gap-4">
      <div>
        <p className="fm-eyebrow">FolioMind</p>
        <h1 className="font-serif text-[34px] tracking-[-0.02em] text-ink-100">Research</h1>
        <p className="mt-1 text-[14px] text-ink-400">
          Asset deep-dive — every verdict explained, component by component.
        </p>
      </div>
      <button
        type="button"
        onClick={scrollToWhyNot}
        className="group mt-2 flex shrink-0 items-center gap-1.5 rounded-lg border border-hairline bg-ink-900 px-3 py-1.5 text-[12px] text-ink-500 transition-colors hover:border-confidence-blue/40 hover:text-confidence-blue"
      >
        <MessageCircleQuestion size={14} className="text-ink-500 transition-colors group-hover:text-confidence-blue" />
        Why not…?
      </button>
    </div>
  );
}
