import { useEffect, useState } from "react";
import { Link } from "react-router";
import {
  motion,
  useMotionValue,
  useTransform,
  animate,
  AnimatePresence,
} from "framer-motion";
import { Check, ChevronDown, Brain, ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";
import SectionHeader from "@/components/SectionHeader";
import ChangePill from "@/components/ChangePill";
import ScoreDial from "@/components/ScoreDial";
import GoalRing from "@/components/GoalRing";
import Sparkline from "@/components/Sparkline";
import RiskFlag from "@/components/RiskFlag";
import ConfidenceStack from "@/components/ConfidenceStack";
import CommitteePipeline from "@/components/CommitteePipeline";
import TimelineNode from "@/components/TimelineNode";

const EASE = [0.22, 1, 0.36, 1] as [number, number, number, number];

/* ---------- Net worth count-up ---------- */
function NetWorth() {
  const mv = useMotionValue(0);
  const text = useTransform(mv, (v) => Math.round(v).toLocaleString("en-US"));
  useEffect(() => {
    const controls = animate(mv, 412850, { duration: 1.1, ease: EASE });
    return controls.stop;
  }, [mv]);
  return (
    <div className="font-serif text-[44px] leading-none tracking-[-0.02em] text-ink-100 lg:text-[56px]">
      <span className="mr-2 text-[0.55em] text-ink-400">AED</span>
      <motion.span className="tabular-nums">{text}</motion.span>
    </div>
  );
}

/* ---------- Section 1: Greeting hero band ---------- */
function HeroBand() {
  const words = ["Good", "morning,", "Ashwin."];
  return (
    <motion.section
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, ease: EASE }}
      className="relative overflow-hidden rounded-[18px] border border-hairline bg-ink-950 p-8 lg:p-10"
    >
      {/* breathing glow backdrop */}
      <div
        className="pointer-events-none absolute inset-0 animate-breathe bg-cover bg-center"
        style={{ backgroundImage: "url(/dashboard-glow.png)", opacity: 0.3 }}
        aria-hidden
      />
      <div className="relative flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="fm-eyebrow">Tuesday, 14 May · Dubai, 8:02 AM</p>
          <h1 className="mt-3 font-serif text-[40px] leading-[1.05] tracking-[-0.02em] text-ink-100 lg:text-[56px]">
            {words.map((w, i) => (
              <motion.span
                key={w}
                className="inline-block"
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.7, delay: 0.1 + i * 0.07, ease: EASE }}
              >
                {w}
                {i < words.length - 1 ? " " : ""}
              </motion.span>
            ))}
          </h1>
          <p className="mt-3 max-w-md text-[16px] leading-relaxed text-ink-400">
            Your committee reviewed 3 markets overnight. Here's what matters today.
          </p>
        </div>
        <div className="lg:text-right">
          <p className="fm-eyebrow">Net worth</p>
          <div className="mt-2">
            <NetWorth />
          </div>
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.9, ease: EASE }}
            className="mt-3 flex items-center gap-3 lg:justify-end"
          >
            <ChangePill value={1.24} suffix="+5,060 today" />
            <span className="font-mono text-[12px] tabular-nums text-ink-500">≈ $112,430</span>
          </motion.div>
        </div>
      </div>
    </motion.section>
  );
}

/* ---------- Section 2: Vital signs ---------- */
function VitalCard({
  title,
  caption,
  children,
  delay,
}: {
  title: string;
  caption: string;
  children: React.ReactNode;
  delay: number;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-15% 0px" }}
      transition={{ duration: 0.6, delay, ease: EASE }}
      className="fm-card p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-ink-700"
    >
      <p className="fm-eyebrow text-[11px]">{title}</p>
      <div className="mt-4 flex items-center gap-4">{children}</div>
      <p className="mt-3 font-mono text-[11px] tabular-nums text-ink-500">{caption}</p>
    </motion.div>
  );
}

function VitalSigns() {
  return (
    <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <VitalCard title="Portfolio Risk" caption="Beta 1.21 · Vol 18.6%" delay={0}>
        <ScoreDial value={6.8} max={10} size={64} />
        <div>
          <p className="text-[16px] font-semibold text-ink-100">Moderate-High</p>
          <p className="font-mono text-[13px] tabular-nums text-ink-400">6.8 / 10</p>
        </div>
      </VitalCard>
      <VitalCard title="Emergency Fund" caption="AED 34,400 saved" delay={0.07}>
        <GoalRing percent={70} size={64} />
        <div>
          <p className="text-[16px] font-semibold text-ink-100">4.2 of 6 months</p>
          <p className="text-[13px] text-ink-400">Target 6 months</p>
        </div>
      </VitalCard>
      <VitalCard title="Top Goal · House Down Payment" caption="On track · est. Jun 2031" delay={0.14}>
        <GoalRing percent={34} size={64} />
        <div>
          <p className="font-mono text-[15px] font-medium tabular-nums text-ink-100">84,000 / 250,000</p>
          <p className="text-[13px] text-ink-400">AED saved</p>
        </div>
      </VitalCard>
      <VitalCard title="Today's Stance" caption="2 buys · 1 hold · 1 avoid" delay={0.21}>
        <div>
          <span className="inline-block rounded-full border border-brass/40 bg-brass/10 px-3 py-1.5 text-[12px] font-semibold tracking-[0.12em] text-brass">
            CONSTRUCTIVE
          </span>
          <p className="mt-2 text-[13px] text-ink-400">Committee mood</p>
        </div>
      </VitalCard>
    </section>
  );
}

/* ---------- Section 3: Recommendations ---------- */
type RecState = "open" | "accepted" | "declined";

interface Rec {
  id: string;
  kind: "INCREASE" | "AVOID" | "ACTION";
  title: string;
  score: number;
  confidence?: number;
  why: string;
  suggested?: string;
  tone: "brass" | "red" | "amber";
  cta?: string;
}

const RECS: Rec[] = [
  {
    id: "vwo",
    kind: "INCREASE",
    title: "Emerging Markets ETF (VWO)",
    score: 84,
    confidence: 78,
    why: "EM valuations at 11.2× forward PE vs 15-yr avg 13.8×; your EM weight is 6% vs 10% target.",
    suggested: "Shift AED 1,470 of monthly budget",
    tone: "brass",
  },
  {
    id: "tsla",
    kind: "AVOID",
    title: "Tesla (TSLA)",
    score: 41,
    why: "Valuation 68× forward earnings with decelerating deliveries; committee suggests delaying.",
    tone: "red",
  },
  {
    id: "loan",
    kind: "ACTION",
    title: "Pay off Loan X",
    score: 0,
    why: "AED 12,400 @ 6.9% guaranteed return beats expected cash yield. Pay before next month's investment.",
    tone: "amber",
    cta: "Add to plan",
  },
];

const kindStyles: Record<Rec["kind"], string> = {
  INCREASE: "border-signal-up/40 bg-signal-up/10 text-signal-up",
  AVOID: "border-signal-down/40 bg-signal-down/10 text-signal-down",
  ACTION: "border-amber/40 bg-amber/10 text-amber",
};

function RecCard({ rec, delay }: { rec: Rec; delay: number }) {
  const [state, setState] = useState<RecState>("open");
  const [expanded, setExpanded] = useState(false);

  return (
    <motion.div
      layout="position"
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-15% 0px" }}
      transition={{ duration: 0.55, delay, ease: EASE }}
      className={cn(
        "fm-card p-5 transition-colors duration-200 hover:border-ink-700",
        rec.tone === "amber" && "border-l-2 border-l-amber",
        state === "declined" && "opacity-50"
      )}
    >
      {state !== "open" ? (
        <div className="flex items-center gap-3">
          <span
            className={cn(
              "flex h-7 w-7 items-center justify-center rounded-full",
              state === "accepted" ? "bg-signal-up/15 text-signal-up" : "bg-ink-800 text-ink-500"
            )}
          >
            <Check className="h-4 w-4" />
          </span>
          <p className={cn("text-[14px] font-medium text-ink-100", state === "declined" && "line-through")}>
            {rec.title}
          </p>
          <span className="ml-auto text-[12px] text-ink-400">
            {state === "accepted" ? "Added to today's plan ✓" : "Declined — logged to memory"}
          </span>
        </div>
      ) : (
        <>
          <div className="flex items-start gap-4">
            {rec.tone !== "amber" ? (
              <ScoreDial
                value={rec.score}
                size={60}
                tone={rec.tone === "red" ? "red" : "brass"}
              />
            ) : (
              <span className="flex h-[60px] w-[60px] shrink-0 items-center justify-center rounded-full border border-amber/30 bg-amber/10 font-mono text-[11px] font-semibold text-amber">
                ACT
              </span>
            )}
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className={cn("rounded-full border px-2 py-0.5 text-[10.5px] font-semibold tracking-[0.1em]", kindStyles[rec.kind])}>
                  {rec.kind}
                </span>
                <h3 className="text-[16px] font-semibold text-ink-100">{rec.title}</h3>
                {rec.confidence && (
                  <span className="ml-auto font-mono text-[12px] tabular-nums text-confidence-blue">
                    conf {rec.confidence}
                  </span>
                )}
              </div>
              <p className="mt-1.5 text-[13.5px] leading-relaxed text-ink-400">{rec.why}</p>
              {rec.suggested && (
                <p className="mt-1 font-mono text-[12px] tabular-nums text-brass">Suggested: {rec.suggested}</p>
              )}
            </div>
          </div>

          <div className="mt-4 flex items-center gap-2">
            <button
              onClick={() => setState("accepted")}
              className="rounded-md bg-brass px-4 py-1.5 text-[13px] font-semibold text-ink-950 transition-colors hover:bg-brass-soft"
            >
              {rec.cta ?? "Accept"}
            </button>
            <button
              onClick={() => setExpanded((v) => !v)}
              className="flex items-center gap-1 rounded-md border border-ink-700 px-3 py-1.5 text-[13px] font-medium text-ink-100 transition-colors hover:border-brass/50"
            >
              Details
              <ChevronDown className={cn("h-3.5 w-3.5 transition-transform", expanded && "rotate-180")} />
            </button>
            {rec.kind !== "ACTION" && (
              <button
                onClick={() => setState("declined")}
                className="px-2 py-1.5 text-[13px] text-ink-500 transition-colors hover:text-signal-down"
              >
                Decline
              </button>
            )}
          </div>

          <AnimatePresence initial={false}>
            {expanded && (
              <motion.div
                key="details"
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.3, ease: EASE }}
                className="overflow-hidden"
              >
                <div className="mt-4 grid gap-5 border-t border-hairline pt-4 md:grid-cols-2">
                  <ConfidenceStack />
                  <div>
                    <p className="fm-eyebrow mb-2 text-[11px]">Committee pipeline</p>
                    <CommitteePipeline
                      stages={
                        rec.tone === "red"
                          ? [
                              { label: "CIO", state: "pass" },
                              { label: "Analysts", state: "veto" },
                              { label: "Risk", state: "veto" },
                              { label: "Devil's Advocate", state: "pass" },
                              { label: "Compliance", state: "pass" },
                              { label: "Verdict", state: "veto" },
                            ]
                          : undefined
                      }
                    />
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </>
      )}
    </motion.div>
  );
}

/* ---------- Right column stack ---------- */
const ASMPT_SPARK = [10, 12, 11, 14, 15, 14, 17, 18, 20, 22, 21, 24];

function RightColumn() {
  return (
    <div className="space-y-4">
      {/* New opportunity */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-15% 0px" }}
        transition={{ duration: 0.55, delay: 0.08, ease: EASE }}
        className="fm-card border-t-2 border-t-brass p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-ink-700"
      >
        <p className="fm-eyebrow text-[11px] text-brass">New opportunity detected</p>
        <div className="mt-3 flex items-start justify-between gap-3">
          <div>
            <p className="font-mono text-[15px] font-semibold tabular-nums text-ink-100">ASMPT</p>
            <p className="text-[13px] text-ink-400">Asian Semiconductor ETF</p>
          </div>
          <ScoreDial value={81} size={52} />
        </div>
        <div className="mt-3">
          <Sparkline data={ASMPT_SPARK} width={140} height={32} />
          <p className="mt-1 font-mono text-[11px] tabular-nums text-ink-500">3-mo trend · confidence 78</p>
        </div>
        <p className="mt-3 text-[13px] leading-relaxed text-ink-400">
          Fits your Asia growth thesis; 0.4% expense, 22% discount to NAV peers.
        </p>
        <Link
          to="/research"
          className="mt-3 inline-flex items-center gap-1 text-[13px] font-medium text-brass transition-colors hover:text-brass-soft"
        >
          Open research <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </motion.div>

      {/* Concentration warning */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-15% 0px" }}
        transition={{ duration: 0.55, delay: 0.16, ease: EASE }}
      >
        <motion.div
          initial={{ boxShadow: "0 0 0 0 rgba(240,101,90,0)" }}
          whileInView={{ boxShadow: ["0 0 0 0 rgba(240,101,90,0)", "0 0 0 3px rgba(240,101,90,0.18)", "0 0 0 0 rgba(240,101,90,0)"] }}
          viewport={{ once: true }}
          transition={{ duration: 1, delay: 0.3 }}
          className="rounded-[14px]"
        >
          <RiskFlag
            title="34% of your portfolio is US Tech — above your 25% policy limit."
            actionLabel="Review risk →"
            actionHref="/risk"
          >
            <div className="relative mt-3 h-1.5 rounded-full bg-ink-700">
              <div className="h-full w-[34%] rounded-full bg-signal-down/80" />
              <span className="absolute top-[-3px] h-3 w-px bg-ink-100" style={{ left: "25%" }} aria-hidden />
            </div>
            <div className="mt-1 flex justify-between font-mono text-[10.5px] tabular-nums text-ink-500">
              <span className="text-signal-down">34% current</span>
              <span>25% limit</span>
            </div>
          </RiskFlag>
        </motion.div>
      </motion.div>

      {/* Memory nudge */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-15% 0px" }}
        transition={{ duration: 0.55, delay: 0.24, ease: EASE }}
        className="fm-card border-l-2 border-l-ink-400 p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-ink-700"
      >
        <div className="flex items-start gap-3">
          <Brain className="mt-0.5 h-4 w-4 shrink-0 text-ink-400" />
          <div>
            <p className="fm-eyebrow text-[11px]">Memory</p>
            <p className="mt-1.5 text-[13.5px] leading-relaxed text-ink-100">
              In March you declined my recommendation to trim Nvidia. It's down{" "}
              <span className="font-mono tabular-nums text-signal-down">18%</span> since.
            </p>
            <Link
              to="/memory"
              className="mt-2 inline-flex items-center gap-1 text-[13px] font-medium text-ink-400 transition-colors hover:text-ink-100"
            >
              Review why <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

/* ---------- Section 4: Overnight strip ---------- */
const INDICES: { name: string; value: string; change: number; spark: number[] }[] = [
  { name: "S&P 500", value: "5,308.15", change: 0.6, spark: [4, 5, 5, 6, 7, 6, 8] },
  { name: "NASDAQ", value: "16,742.39", change: 0.9, spark: [3, 4, 5, 5, 7, 8, 9] },
  { name: "NIFTY 50", value: "22,055.20", change: -0.3, spark: [8, 7, 7, 6, 6, 5, 5] },
  { name: "SENSEX", value: "72,664.47", change: -0.2, spark: [7, 7, 6, 6, 5, 6, 5] },
  { name: "DFMGI", value: "4,210.33", change: 0.4, spark: [5, 5, 6, 6, 7, 7, 7] },
  { name: "ADX", value: "9,065.12", change: 0.1, spark: [6, 6, 6, 7, 6, 7, 7] },
  { name: "FTSE 100", value: "8,433.76", change: 0.2, spark: [5, 6, 6, 6, 7, 6, 7] },
  { name: "NIKKEI", value: "38,617.10", change: 1.1, spark: [4, 5, 6, 7, 8, 8, 9] },
  { name: "GOLD", value: "$2,357.90", change: 0.3, spark: [6, 6, 7, 6, 7, 7, 8] },
  { name: "BTC", value: "$61,840", change: -1.2, spark: [9, 8, 8, 7, 6, 6, 5] },
];

function OvernightStrip() {
  const items = [...INDICES, ...INDICES]; // duplicate for seamless marquee
  return (
    <motion.section
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-15% 0px" }}
      transition={{ duration: 0.6, ease: EASE }}
    >
      <SectionHeader title="Overnight" />
      <div className="overflow-hidden rounded-[14px] border border-hairline bg-ink-900 py-3">
        <div className="marquee-track flex w-max gap-3 px-3">
          {items.map((ix, i) => (
            <div
              key={`${ix.name}-${i}`}
              className="flex w-[180px] shrink-0 items-center justify-between gap-2 rounded-lg border border-hairline bg-ink-950/60 px-3 py-2.5"
            >
              <div>
                <p className="text-[11px] font-medium uppercase tracking-wide text-ink-500">{ix.name}</p>
                <p className="mt-0.5 font-mono text-[13px] font-medium tabular-nums text-ink-100">{ix.value}</p>
                <p
                  className={cn(
                    "font-mono text-[12px] tabular-nums",
                    ix.change >= 0 ? "text-signal-up" : "text-signal-down"
                  )}
                >
                  {ix.change >= 0 ? "+" : "−"}
                  {Math.abs(ix.change).toFixed(1)}%
                </p>
              </div>
              <Sparkline
                data={ix.spark}
                width={40}
                height={24}
                stroke={ix.change >= 0 ? "#3DDC97" : "#F0655A"}
                drawOnView
              />
            </div>
          ))}
        </div>
      </div>
    </motion.section>
  );
}

/* ---------- Section 5: Bottom row ---------- */
function BottomRow() {
  return (
    <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      {/* Daily Brief teaser */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-20% 0px" }}
        transition={{ duration: 0.6, ease: EASE }}
        className="fm-card overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:border-ink-700"
      >
        <div className="h-1 bg-brass/80" />
        <div className="p-6">
          <p className="fm-eyebrow text-[11px] text-brass">Daily Brief</p>
          <h3 className="mt-2 font-serif text-[22px] leading-snug text-ink-100">
            Your Morning Brief is ready — 4 min read.
          </h3>
          <p className="mt-2 text-[14px] leading-relaxed text-ink-400">
            Fed speakers today, Reliance earnings Thursday, oil{" "}
            <span className="font-mono tabular-nums text-signal-up">+2%</span> overnight.
          </p>
          <Link
            to="/brief"
            className="mt-4 inline-flex items-center gap-1 text-[13px] font-medium text-brass transition-colors hover:text-brass-soft"
          >
            Read brief <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </motion.div>

      {/* This week's timeline */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-20% 0px" }}
        transition={{ duration: 0.6, delay: 0.08, ease: EASE }}
        className="fm-card p-6 transition-all duration-200 hover:-translate-y-0.5 hover:border-ink-700"
      >
        <SectionHeader title="This week" action={{ label: "Full timeline →", href: "/timeline" }} className="mb-3" />
        <div>
          <TimelineNode type="buy" title="Dividend received" detail="VTI quarterly dividend" time="+AED 312" />
          <TimelineNode type="goal" title="Rebalanced portfolio" detail="Trimmed US Tech 36% → 34%" time="Mon" />
          <TimelineNode type="macro" title="Fed held rates" detail="FOMC kept 5.25–5.50%, hawkish tone" time="Wed" />
          <TimelineNode type="goal" title="Goal milestone" detail="House down payment 30% → 34%" time="Sun" last />
        </div>
      </motion.div>
    </section>
  );
}

/* ---------- Page ---------- */
export default function Home() {
  return (
    <div className="space-y-8">
      <HeroBand />
      <VitalSigns />
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="xl:col-span-8">
          <SectionHeader title="Today's Recommendations — from your Investment Committee" />
          <div className="space-y-4">
            {RECS.map((r, i) => (
              <RecCard key={r.id} rec={r} delay={i * 0.09} />
            ))}
          </div>
        </div>
        <div className="xl:col-span-4">
          <RightColumn />
        </div>
      </div>
      <OvernightStrip />
      <BottomRow />
    </div>
  );
}
