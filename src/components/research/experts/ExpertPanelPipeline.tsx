import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  AlertTriangle,
  Bitcoin,
  Building2,
  Car,
  Check,
  ClipboardCheck,
  Coins,
  Cpu,
  FileText,
  GitBranch,
  Globe,
  Link as LinkIcon,
  MessageCircle,
  OctagonX,
  Percent,
  RotateCcw,
  Scale,
  Shield,
  Stamp,
  TrendingUp,
  Truck,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { trpc } from "@/providers/trpc";
import SectionHeader from "@/components/SectionHeader";
import {
  assemblePanelFallback,
  type AssembledPanelData,
  type ExpertMemo,
  type ExpertVote,
} from "./panelFallback";

const EASE = [0.22, 1, 0.36, 1] as [number, number, number, number];

const DOMAIN_ICONS: Record<string, LucideIcon> = {
  car: Car,
  "git-branch": GitBranch,
  "message-circle": MessageCircle,
  bitcoin: Bitcoin,
  link: LinkIcon,
  "building-2": Building2,
  percent: Percent,
  coins: Coins,
  cpu: Cpu,
  truck: Truck,
  "file-text": FileText,
  "trending-up": TrendingUp,
  globe: Globe,
};

/** planner-mark.svg rendered inline (brass hexagon + dashed connector stubs). */
function PlannerMark({ size = 16, className }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      className={className}
      aria-hidden
    >
      <path
        d="M32 10 L50 21 V43 L32 54 L14 43 V21 Z"
        stroke="#C9A45C"
        strokeWidth="3"
        fill="none"
        strokeLinejoin="round"
      />
      <circle cx="32" cy="32" r="5" fill="#C9A45C" />
      <path d="M32 5 V10" stroke="#C9A45C" strokeWidth="2.5" strokeDasharray="3 4" strokeLinecap="round" />
      <path d="M55 49 L51 45" stroke="#C9A45C" strokeWidth="2.5" strokeDasharray="3 4" strokeLinecap="round" />
      <path d="M9 49 L13 45" stroke="#C9A45C" strokeWidth="2.5" strokeDasharray="3 4" strokeLinecap="round" />
    </svg>
  );
}

const VOTE_STYLE: Record<ExpertVote, string> = {
  PASS: "border-brass/40 bg-brass/10 text-brass",
  FLAG: "border-amber/40 bg-amber/10 text-amber",
  VETO: "border-signal-down/40 bg-signal-down/10 text-signal-down",
};

function stateColor(state: "pass" | "flag" | "red" | "amber" | "brass") {
  switch (state) {
    case "pass":
    case "brass":
      return { border: "border-brass/50", icon: "#C9A45C" };
    case "flag":
    case "amber":
      return { border: "border-amber/50", icon: "#E8B64C" };
    case "red":
      return { border: "border-signal-down/60", icon: "#F0655A" };
  }
}

/* ---------------- chip model ---------------- */
interface ChipModel {
  key: string;
  label: string;
  kind: "planner" | "expert" | "fixed" | "verdict";
  icon?: LucideIcon;
  state: "pass" | "flag" | "red" | "amber" | "brass";
  vote?: ExpertVote;
  expert?: ExpertMemo;
  fixedMemo?: string[];
  verdictNote?: string;
  verdictScore?: number;
  verdictAction?: string;
}

function buildChips(panel: AssembledPanelData): ChipModel[] {
  const chips: ChipModel[] = [
    { key: "planner", label: "Planner", kind: "planner", state: "pass", vote: "PASS" },
  ];
  for (const e of panel.summonedExperts) {
    chips.push({
      key: e.key,
      label: e.name,
      kind: "expert",
      icon: DOMAIN_ICONS[e.icon],
      state: e.state,
      vote: e.vote,
      expert: e,
    });
  }
  const fixedIcons: Record<string, LucideIcon> = {
    risk_manager: Shield,
    devils_advocate: Scale,
    compliance: ClipboardCheck,
  };
  for (const f of panel.fixedStages) {
    chips.push({
      key: f.key,
      label: f.name,
      kind: "fixed",
      icon: fixedIcons[f.key] ?? Shield,
      state: f.state,
      vote: f.vote,
      fixedMemo: f.memo,
    });
  }
  chips.push({
    key: "verdict",
    label: "Verdict",
    kind: "verdict",
    icon: Stamp,
    state: panel.verdict.state,
    verdictNote: panel.verdict.note,
    verdictScore: panel.verdict.score,
    verdictAction: panel.verdict.action,
  });
  return chips;
}

/* ---------------- accuracy badge ---------------- */
function AccuracyBadge({ expert, className }: { expert: ExpertMemo; className?: string }) {
  const isNew = expert.accuracyPct === null;
  const label = isNew ? "new" : `${expert.accuracyPct}%`;
  const tip = isNew
    ? `${expert.name}: record building — ${expert.n} calls so far`
    : `${expert.name}: ${Math.round((expert.accuracyPct! / 100) * expert.n)} of ${expert.n} calls correct (3/6/12M checkpoints)`;
  return (
    <Link
      to="/accuracy"
      title={tip}
      onClick={(e) => e.stopPropagation()}
      className={cn(
        "rounded border border-hairline bg-ink-900 px-1 py-px font-mono text-[10px] tabular-nums text-ink-500 transition-colors hover:border-brass/40 hover:text-brass",
        className
      )}
    >
      {label}
    </Link>
  );
}

/* ---------------- confidence meter ---------------- */
function ConfidenceMeter({ value }: { value: number }) {
  return (
    <span className="inline-flex items-center gap-2">
      <span className="relative h-1 w-12 overflow-hidden rounded-full bg-ink-700">
        <motion.span
          className="absolute inset-y-0 left-0 rounded-full bg-confidence-blue"
          initial={{ width: 0 }}
          animate={{ width: `${value}%` }}
          transition={{ duration: 0.6, ease: EASE }}
        />
      </span>
      <span className="font-mono text-[11px] tabular-nums text-ink-400">conf {value}</span>
    </span>
  );
}

/* ---------------- why-this-panel popover ---------------- */
function WhyPanelPopover({ rationale }: { rationale: string[] }) {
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
        className="text-[12px] font-medium text-confidence-blue transition-colors hover:text-ink-100"
      >
        why this panel?
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: -4 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: -4 }}
            transition={{ duration: 0.2, ease: EASE }}
            className="absolute right-0 top-full z-40 mt-2 w-[400px] max-w-[85vw] rounded-xl border border-hairline bg-ink-800 p-4 shadow-xl origin-top-right"
          >
            <div className="mb-3 flex items-center gap-2">
              <PlannerMark size={24} />
              <p className="text-[13px] font-semibold text-ink-100">Planner reasoning</p>
            </div>
            <ul className="space-y-2">
              {rationale.map((r, i) => (
                <motion.li
                  key={r}
                  initial={{ opacity: 0, x: -6 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.25, delay: i * 0.04 }}
                  className="flex gap-2 text-[13px] leading-snug text-ink-400"
                >
                  <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-brass" />
                  {r}
                </motion.li>
              ))}
            </ul>
            <p className="mt-3 border-t border-hairline pt-3 text-[11px] leading-relaxed text-ink-500">
              Panels are re-assembled on every analysis. Fixed stages (Risk, Devil's Advocate, Compliance) never change.
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ---------------- memo accordion content ---------------- */
function MemoContent({ chip, panelKey }: { chip: ChipModel; panelKey: string }) {
  const sc = stateColor(chip.state);
  const isVerdict = chip.kind === "verdict";
  const expert = chip.expert;
  const Icon = chip.icon;
  const bullets = isVerdict ? [] : expert ? expert.memo : chip.fixedMemo ?? [];
  const scrollToWhyNot = () => {
    document.getElementById("why-not-panel")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-2">
        {chip.kind === "planner" ? (
          <PlannerMark size={20} />
        ) : Icon ? (
          <Icon size={18} style={{ color: sc.icon }} />
        ) : null}
        <p className="text-[15px] font-semibold text-ink-100">
          {isVerdict ? `Verdict — ${chip.verdictScore} · ${chip.verdictAction}` : chip.label}
        </p>
        {expert && <AccuracyBadge expert={expert} />}
        {expert && <ConfidenceMeter value={expert.confidence} />}
        {!isVerdict && chip.vote && (
          <span className={cn("rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide", VOTE_STYLE[chip.vote])}>
            vote: {chip.vote}
          </span>
        )}
        {expert && (
          <Link to="/accuracy" className="text-[11px] text-confidence-blue hover:underline">
            full accuracy record →
          </Link>
        )}
      </div>
      {expert && <p className="mb-2 text-[12px] italic text-ink-500">{expert.speciality}</p>}
      {isVerdict ? (
        <div className="flex items-start gap-5">
          <span
            className="font-mono text-[28px] font-semibold leading-none tabular-nums"
            style={{ color: sc.icon }}
          >
            {chip.verdictScore}
            <span className="ml-2 text-[14px] font-medium">{chip.verdictAction}</span>
          </span>
          <p className="max-w-2xl text-[13px] leading-relaxed text-ink-400">{chip.verdictNote}</p>
        </div>
      ) : chip.kind === "planner" ? (
        <p className="text-[13px] leading-relaxed text-ink-400">
          The Planner reads the asset's class, revenue mix and market microstructure, then summons the
          domain experts above. Fixed stages never change — open “why this panel?” for the full reasoning.
        </p>
      ) : (
        <ul className="space-y-1.5">
          {bullets.map((b, i) => (
            <motion.li
              key={b}
              initial={{ opacity: 0, x: -6 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.25, delay: i * 0.04 }}
              className="flex gap-2 text-[13px] leading-relaxed text-ink-400"
            >
              <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-ink-500" />
              <span className="max-w-3xl">{b}</span>
            </motion.li>
          ))}
        </ul>
      )}
      {(expert || chip.key === "risk_manager" || chip.key === "interest_rate_specialist" || chip.key === "supply_chain_analyst") && (
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-hairline pt-3">
          {expert?.sources.map((s) => (
            <span key={s} className="text-[12px] text-confidence-blue">
              {s}
            </span>
          ))}
          {chip.key === "interest_rate_specialist" && (
            <Link to="/graph" className="rounded-full border border-confidence-blue/40 px-2.5 py-0.5 text-[11px] font-medium text-confidence-blue transition-colors hover:bg-confidence-blue/10">
              Run this in Knowledge Graph → (+1.8% est.)
            </Link>
          )}
          {chip.key === "supply_chain_analyst" && (
            <Link to="/graph" className="rounded-full border border-confidence-blue/40 px-2.5 py-0.5 text-[11px] font-medium text-confidence-blue transition-colors hover:bg-confidence-blue/10">
              See TSMC node →
            </Link>
          )}
          {chip.key === "risk_manager" && panelKey === "ev_growth" && (
            <button
              type="button"
              onClick={scrollToWhyNot}
              className="rounded-full border border-confidence-blue/40 px-2.5 py-0.5 text-[11px] font-medium text-confidence-blue transition-colors hover:bg-confidence-blue/10"
            >
              See Why-Not reasons → (34% tech concentration)
            </button>
          )}
          {chip.key === "risk_manager" && panelKey === "semiconductor" && (
            <Link to="/accuracy" className="rounded-full border border-confidence-blue/40 px-2.5 py-0.5 text-[11px] font-medium text-confidence-blue transition-colors hover:bg-confidence-blue/10">
              NVDA MISSED-CALL case →
            </Link>
          )}
        </div>
      )}
    </div>
  );
}

/* ---------------- main component ---------------- */
interface Props {
  ticker: string;
  /** composite score from the page (used for general-panel verdict) */
  score: number;
  /** instant restore (panel-history chip): no summon animation */
  instant?: boolean;
}

export default function ExpertPanelPipeline({ ticker, score, instant = false }: Props) {
  const reduceMotion = useReducedMotion();
  const skipAnim = instant || reduceMotion;

  const panelQ = trpc.experts.panel.useQuery({ ticker }, { retry: false });
  const panel: AssembledPanelData = useMemo(
    () => panelQ.data ?? assemblePanelFallback(ticker, score),
    [panelQ.data, ticker, score]
  );

  const chips = useMemo(() => buildChips(panel), [panel]);
  const total = chips.length;

  const [runId, setRunId] = useState(0);
  const [litCount, setLitCount] = useState(0);
  const [openKey, setOpenKey] = useState<string | null>(null);
  const panelNums = useRef<Record<string, number>>({});
  const [panelNum, setPanelNum] = useState(1);

  /* summon / re-assembly timeline: planner lights → experts drop → left→right light-up → badges */
  useEffect(() => {
    setOpenKey(null);
    panelNums.current[panel.ticker] = (panelNums.current[panel.ticker] ?? 0) + 1;
    setPanelNum(panelNums.current[panel.ticker]);
    if (skipAnim) {
      setLitCount(total);
      return;
    }
    setLitCount(0);
    const timers: ReturnType<typeof setTimeout>[] = [];
    timers.push(setTimeout(() => setLitCount(1), 300)); // Planner lights first
    for (let i = 2; i <= total; i++) {
      timers.push(setTimeout(() => setLitCount(i), 950 + (i - 1) * 150));
    }
    return () => timers.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [panel.ticker, panel.panelKey, total, runId, skipAnim]);

  const playing = litCount < total;
  const openChip = chips.find((c) => c.key === openKey) ?? null;

  return (
    <div>
      <SectionHeader
        title="AI Investment Committee"
        action={{ label: `assembled in 1.2s · panel #${panel.ticker}-${panelNum}`, href: undefined, onClick: () => {} }}
      />

      {/* Assembly line */}
      <motion.div
        key={`al-${panel.ticker}-${runId}`}
        initial={skipAnim ? false : { opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.3, delay: skipAnim ? 0 : 2.0 }}
        className="mb-5 flex flex-wrap items-center gap-x-2 gap-y-2 text-[12px] text-ink-400"
      >
        <PlannerMark size={16} />
        <span>
          Expert panel assembled for: <span className="font-semibold text-ink-100">{panel.assetClassLabel}</span>
          {" · "}
          {panel.summonedExperts.length} domain experts summoned by the Planner
        </span>
        <span className="ml-auto flex items-center gap-4">
          <button
            type="button"
            disabled={playing && !skipAnim}
            onClick={() => setRunId((r) => r + 1)}
            className="flex items-center gap-1 text-[12px] text-ink-500 transition-colors hover:text-brass disabled:cursor-not-allowed disabled:opacity-40"
            title="Replay panel assembly"
          >
            <RotateCcw size={11} />
            re-assemble
          </button>
          <WhyPanelPopover rationale={panel.plannerRationale} />
        </span>
      </motion.div>

      {/* Pipeline chip row */}
      <div className="relative overflow-x-auto pb-4 [scroll-snap-type:x_mandatory]">
        {/* connecting hairline */}
        <motion.span
          aria-hidden
          key={`line-${panel.ticker}-${runId}`}
          className="absolute left-6 top-[26px] hidden h-px bg-ink-700 md:block"
          initial={skipAnim ? { width: "calc(100% - 3rem)" } : { width: 0 }}
          animate={{ width: "calc(100% - 3rem)" }}
          transition={{ duration: 0.15 * total, delay: skipAnim ? 0 : 0.95, ease: "linear" }}
        />
        <div className="flex min-w-max items-start gap-3">
          {chips.map((chip, i) => {
            const sc = stateColor(chip.state);
            const lit = litCount > i;
            const isExpert = chip.kind === "expert";
            const isVerdict = chip.kind === "verdict";
            const isPlanner = chip.kind === "planner";
            const Icon = chip.icon;
            const dropDelay = isExpert ? 0.45 + (i - 1) * 0.1 : 0;
            return (
              <div key={`${panel.ticker}-${runId}-${chip.key}`} className="relative flex w-[132px] shrink-0 flex-col items-stretch [scroll-snap-align:start]">
                {isExpert && (
                  <span className="mb-1 text-center text-[9px] font-medium uppercase tracking-[0.12em] text-ink-500">
                    summoned
                  </span>
                )}
                {!isExpert && <span className="mb-1 text-[9px]">&nbsp;</span>}
                <motion.button
                  type="button"
                  onClick={() => setOpenKey(openKey === chip.key ? null : chip.key)}
                  initial={
                    skipAnim
                      ? false
                      : isExpert
                        ? { opacity: 0, y: -12 }
                        : { opacity: 0.4 }
                  }
                  animate={{
                    opacity: isExpert || lit ? 1 : 0.4,
                    y: 0,
                  }}
                  transition={
                    skipAnim
                      ? { duration: 0.15 }
                      : isExpert
                        ? { duration: 0.4, delay: dropDelay, ease: EASE }
                        : { duration: 0.3 }
                  }
                  className={cn(
                    "relative flex min-h-[64px] flex-col items-center justify-center gap-1 rounded-xl border bg-ink-800/60 px-2 py-2 text-center transition-colors hover:bg-ink-800",
                    isExpert && "border-dashed",
                    lit ? sc.border : "border-hairline",
                    openKey === chip.key && "shadow-[inset_0_-2px_0_0_#C9A45C]"
                  )}
                >
                  {isPlanner ? (
                    <PlannerMark size={18} />
                  ) : Icon ? (
                    <Icon size={15} style={{ color: lit ? sc.icon : "#6B7484" }} />
                  ) : null}
                  <span className="text-[10px] font-semibold uppercase leading-tight tracking-[0.08em] text-ink-400">
                    {chip.label}
                  </span>
                  {isVerdict && (
                    <span
                      className="font-mono text-[11px] font-semibold tabular-nums"
                      style={{ color: lit ? sc.icon : "#6B7484" }}
                    >
                      {chip.verdictScore} · {chip.verdictAction}
                    </span>
                  )}
                  {isExpert && chip.expert && (
                    <motion.span
                      initial={skipAnim ? false : { opacity: 0 }}
                      animate={{ opacity: litCount >= total ? 1 : skipAnim ? 1 : 0 }}
                      transition={{ duration: 0.3 }}
                      className="absolute -bottom-2.5 right-1"
                    >
                      <AccuracyBadge expert={chip.expert} />
                    </motion.span>
                  )}
                </motion.button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Expanded memo area */}
      <AnimatePresence mode="wait">
        {openChip && (
          <motion.div
            key={`memo-${panel.ticker}-${openChip.key}`}
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.3, ease: EASE }}
            className="overflow-hidden"
          >
            <div className="relative mt-2 rounded-xl border border-hairline bg-ink-800 p-5">
              <span
                aria-hidden
                className="absolute -top-[5px] left-16 h-2.5 w-2.5 rotate-45 border-l border-t border-hairline bg-ink-800"
              />
              <MemoContent chip={openChip} panelKey={panel.panelKey} />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
