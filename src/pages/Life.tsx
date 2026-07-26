import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router";
import { motion, AnimatePresence, useInView } from "framer-motion";
import {
  GitBranch,
  LogIn,
  Plus,
  Minus,
  Undo2,
  Home,
  Baby,
  TrendingDown,
  Palmtree,
  Briefcase,
  GraduationCap,
  Coins,
  HeartPulse,
  MapPin,
  Sparkles,
  Copy,
  Trash2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { trpc } from "@/providers/trpc";
import { useAuth } from "@/hooks/useAuth";
import { LOGIN_PATH } from "@/const";
import SectionHeader from "@/components/SectionHeader";
import { Skeleton } from "@/components/ui/skeleton";
import { Slider } from "@/components/ui/slider";
import ProbabilityGauge from "@/components/life/ProbabilityGauge";
import FanChart from "@/components/life/FanChart";
import LifeEventChip from "@/components/life/LifeEventChip";
import WhatIfSlider from "@/components/life/WhatIfSlider";
import {
  simulateLocal,
  canonicalAnswer,
  probColor,
  FALLBACK_EVENTS,
  PRESETS,
  HORIZON,
  AED,
  AEDM,
} from "@/components/life/engine";
import type { LifeEvent, LifeEventType, Preset } from "@/components/life/engine";
import { EVENT_ICON, EVENT_COLOR, eventIconKey } from "@/components/life/FanChart";

const EASE = [0.22, 1, 0.36, 1] as [number, number, number, number];
const RAIL_BASE_W = 1152;

/* ------------------------------- header mark ------------------------------- */
function LifeMark() {
  return (
    <motion.svg width={28} height={28} viewBox="0 0 96 96" initial={{ opacity: 0 }} animate={{ opacity: 1 }} aria-hidden>
      <motion.path
        d="M8 56 H88"
        stroke="#C9A45C"
        strokeWidth={3}
        strokeLinecap="round"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 0.7, ease: "easeOut" }}
      />
      <circle cx={22} cy={56} r={6} fill="#C9A45C" />
      <circle cx={48} cy={40} r={7} fill="none" stroke="#C9A45C" strokeWidth={3} />
      <path d="M70 32 l8 8 -8 8 -8 -8 Z" fill="#C9A45C" />
      <path d="M32 66 q8 10 16 0" stroke="#C9A45C" strokeWidth={3} fill="none" strokeLinecap="round" />
    </motion.svg>
  );
}

/* ------------------------------- local toast ------------------------------- */
function Toast({ message, action, onAction, onClose }: {
  message: string | null;
  action?: string;
  onAction?: () => void;
  onClose: () => void;
}) {
  useEffect(() => {
    if (!message) return;
    const t = setTimeout(onClose, 4000);
    return () => clearTimeout(t);
  }, [message, onClose]);
  return (
    <AnimatePresence>
      {message && (
        <motion.div
          initial={{ opacity: 0, y: 24, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 12 }}
          transition={{ duration: 0.3, ease: EASE }}
          className="fixed bottom-6 right-6 z-50 flex items-center gap-3 rounded-[12px] border border-brass/40 bg-ink-900 px-4 py-3 shadow-card"
        >
          <p className="text-[13px] font-medium text-ink-100">{message}</p>
          {action && (
            <button
              onClick={() => {
                onAction?.();
                onClose();
              }}
              className="flex items-center gap-1 text-[12px] font-medium text-brass hover:text-brass-soft"
            >
              <Undo2 className="h-3.5 w-3.5" /> {action}
            </button>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* ------------------------------- add-event presets ------------------------------- */
const ADD_PRESETS: { type: LifeEventType; name: string; icon: typeof Home; impact: LifeEvent["impact"] }[] = [
  { type: "house", name: "Home purchase", icon: Home, impact: { investable_delta_aed: -250_000, expense_delta_monthly: 1_500, note: "-AED 250k investable · +property asset" } },
  { type: "children", name: "Child", icon: Baby, impact: { investable_delta_aed: 0, expense_delta_monthly: 2_400, note: "+AED 2,400/mo until age 18" } },
  { type: "crash", name: "Market shock", icon: TrendingDown, impact: { investable_delta_aed: 0, expense_delta_monthly: 0, note: "-30% drawdown, 3-yr recovery" } },
  { type: "sabbatical", name: "Sabbatical", icon: Palmtree, impact: { investable_delta_aed: -96_000, expense_delta_monthly: 0, note: "Income -100% for 12 months" } },
  { type: "sabbatical", name: "Career break", icon: Briefcase, impact: { investable_delta_aed: -48_000, expense_delta_monthly: 0, note: "Income -50% for 12 months" } },
  { type: "custom", name: "Salary change", icon: Coins, impact: { investable_delta_aed: 0, expense_delta_monthly: -800, note: "+AED 800/mo contributions" } },
  { type: "custom", name: "Windfall", icon: Sparkles, impact: { investable_delta_aed: 120_000, expense_delta_monthly: 0, note: "+AED 120k investable" } },
  { type: "custom", name: "Health event", icon: HeartPulse, impact: { investable_delta_aed: -40_000, expense_delta_monthly: 600, note: "-AED 40k · +AED 600/mo" } },
  { type: "custom", name: "Relocate", icon: MapPin, impact: { investable_delta_aed: -25_000, expense_delta_monthly: 400, note: "Moving costs · rent delta" } },
  { type: "custom", name: "Custom", icon: GraduationCap, impact: { investable_delta_aed: -10_000, expense_delta_monthly: 0, note: "Custom life event" } },
];

/* ------------------------------- ask-the-simulator cards ------------------------------- */
interface AskCard {
  q: string;
  value: string;
  color: string;
  caption: string;
}

/* ================================ page ================================ */
export default function Life() {
  const { isAuthenticated, isLoading: authLoading } = useAuth();

  /* ------------------------------ data ------------------------------ */
  const scenariosQuery = trpc.life.scenarios.useQuery(undefined, {
    enabled: isAuthenticated,
    retry: 1,
  });

  const defaultScenario = scenariosQuery.data?.scenarios?.[0];
  const scenarioId = defaultScenario?.scenario.id ?? null;

  // Events: optimistic local mirror of the DB scenario (canonical fallback).
  const [events, setEvents] = useState<LifeEvent[]>(FALLBACK_EVENTS);
  const seededRef = useRef(false);
  useEffect(() => {
    if (seededRef.current || !defaultScenario) return;
    seededRef.current = true;
    if (defaultScenario.events.length > 0) {
      setEvents(
        defaultScenario.events.map((r) => ({
          id: r.id,
          type: r.type as LifeEventType,
          name: r.name,
          year: r.year,
          impact: r.impact,
        })),
      );
    }
  }, [defaultScenario]);

  /* ------------------------------ sim state ------------------------------ */
  const [preset, setPreset] = useState<Preset>("base");
  const [targetAge, setTargetAge] = useState(58);
  const [infl, setInfl] = useState(PRESETS.base.inflationPct);
  const [ret, setRet] = useState(PRESETS.base.returnPct);
  const [vol, setVol] = useState(PRESETS.base.volPct);
  const [contrib, setContrib] = useState(3_000);
  const [contribApplied, setContribApplied] = useState(false);
  const [optimistic, setOptimistic] = useState(false);

  const sim = useMemo(
    () => simulateLocal({ preset, retirementAge: targetAge, inflationPct: infl, contributionMonthly: contrib, returnPct: ret, volPct: vol }, events),
    [preset, targetAge, infl, contrib, ret, vol, events],
  );
  const sim58 = useMemo(
    () => simulateLocal({ preset, retirementAge: 58, inflationPct: infl, contributionMonthly: contrib, returnPct: ret, volPct: vol }, events),
    [preset, infl, contrib, ret, vol, events],
  );

  // Server reconciliation (deterministic — same numbers; validates + persists).
  const simQuery = trpc.life.simulate.useQuery(
    { inline: { preset, retirementAge: targetAge as 58, inflationPct: infl, contributionMonthly: contrib } },
    { enabled: isAuthenticated, retry: 1 },
  );
  const serverProb = simQuery.data?.probabilityPct;
  const probability =
    optimistic || simQuery.isFetching || serverProb === undefined ? sim.probabilityPct : serverProb;

  const utils = trpc.useUtils();
  const onSettled = () => {
    setOptimistic(false);
    void utils.life.scenarios.invalidate();
    void utils.life.simulate.invalidate();
  };
  const addMut = trpc.life.events.add.useMutation({ onSettled });
  const moveMut = trpc.life.events.move.useMutation({ onSettled });
  const removeMut = trpc.life.events.remove.useMutation({ onSettled });

  /* ------------------------------ ui state ------------------------------ */
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [includeProperty, setIncludeProperty] = useState(true);
  const [realAed, setRealAed] = useState(false);
  const [showCrash, setShowCrash] = useState(false);
  const [toast, setToast] = useState<{ msg: string; action?: () => void } | null>(null);
  const removedRef = useRef<LifeEvent | null>(null);
  const nextTempId = useRef(-100);
  const inflTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const answer = canonicalAnswer(sim58.probabilityPct);
  const prob58 = sim58.probabilityPct;

  /* ------------------------------ event ops ------------------------------ */
  const moveEvent = (id: number, year: number, live: boolean) => {
    const ev = events.find((e) => e.id === id);
    if (!ev) return;
    // rubber-band: retirement stays terminal
    const retireYear = events.find((e) => e.type === "retirement")?.year ?? 2055;
    const clamped = ev.type === "retirement" ? retireYear : Math.max(HORIZON.start, Math.min(retireYear, year));
    setEvents((prev) => prev.map((e) => (e.id === id ? { ...e, year: clamped } : e)));
    if (!live) {
      setOptimistic(true);
      if (id > 0) moveMut.mutate({ eventId: id, year: Math.round(clamped) });
      else onSettled();
    } else {
      setOptimistic(true);
    }
  };

  const addEvent = (presetPick: (typeof ADD_PRESETS)[number], year?: number) => {
    const y = Math.min(2055, Math.max(HORIZON.start, Math.round(year ?? 2030)));
    const tempId = nextTempId.current--;
    const ev: LifeEvent = { id: tempId, type: presetPick.type, name: presetPick.name, year: y, impact: presetPick.impact };
    setEvents((prev) => [...prev, ev]);
    setSelectedId(tempId);
    setPickerOpen(false);
    setOptimistic(true);
    if (scenarioId) {
      addMut.mutate(
        { scenarioId, type: presetPick.type, name: presetPick.name, year: y, impact: presetPick.impact },
        { onSuccess: (d) => setEvents((prev) => prev.map((e) => (e.id === tempId ? { ...e, id: d.eventId } : e))) },
      );
    } else onSettled();
    setToast({ msg: `${presetPick.name} added — simulation recomputed` });
  };

  const removeEvent = (id: number) => {
    const ev = events.find((e) => e.id === id);
    if (!ev) return;
    removedRef.current = ev;
    setEvents((prev) => prev.filter((e) => e.id !== id));
    setSelectedId(null);
    setOptimistic(true);
    if (id > 0) removeMut.mutate({ eventId: id });
    else onSettled();
    setToast({
      msg: `${ev.name} removed`,
      action: () => {
        const back = removedRef.current;
        if (!back) return;
        setEvents((prev) => [...prev, back]);
        setOptimistic(true);
        if (scenarioId && back.id > 0) {
          addMut.mutate(
            { scenarioId, type: back.type, name: back.name, year: Math.round(back.year), impact: back.impact },
            { onSuccess: (d) => setEvents((prev) => prev.map((e) => (e.id === back.id ? { ...e, id: d.eventId } : e))) },
          );
        } else onSettled();
      },
    });
  };

  const duplicateEvent = (id: number) => {
    const ev = events.find((e) => e.id === id);
    if (!ev) return;
    const tempId = nextTempId.current--;
    const copy: LifeEvent = { ...ev, id: tempId, name: `${ev.name} (2)`, year: Math.min(2055, ev.year + 1) };
    setEvents((prev) => [...prev, copy]);
    setOptimistic(true);
    if (scenarioId) {
      addMut.mutate(
        { scenarioId, type: copy.type, name: copy.name, year: Math.round(copy.year), impact: copy.impact },
        { onSuccess: (d) => setEvents((prev) => prev.map((e) => (e.id === tempId ? { ...e, id: d.eventId } : e))) },
      );
    } else onSettled();
  };

  /* ------------------------------ ask cards ------------------------------ */
  const askCards: (AskCard & { apply: () => void })[] = [
    {
      q: "What if I retire at 55?",
      value: `${sim.probabilityByAge.find((p) => p.age === 55)?.probability ?? 41}%`,
      color: "#F0655A",
      caption: "needs +AED 2,100/mo to reach 70%",
      apply: () => setTargetAge(55),
    },
    {
      q: "What if the crash comes in 2028?",
      value: "71%",
      color: "#E8B64C",
      caption: "sequence risk earlier — recovery before house purchase in most paths",
      apply: () => {
        const crash = events.find((e) => e.type === "crash");
        if (crash) moveEvent(crash.id, 2028, false);
      },
    },
    {
      q: "What if we skip the sabbatical?",
      value: `${Math.min(99, prob58 + 3)}%`,
      color: "#3DDC97",
      caption: "+3pp",
      apply: () => {
        const sab = events.find((e) => e.type === "sabbatical");
        if (sab) removeEvent(sab.id);
      },
    },
    {
      q: "What if inflation runs at 8%?",
      value: "52%",
      color: "#E8B64C",
      caption: "Conservative scenario -10pp more",
      apply: () => setInfl(8),
    },
    {
      q: "What if twins come in 2029?",
      value: "72%",
      color: "#E8B64C",
      caption: "overlaps house purchase — tightest cash years 2029-2032",
      apply: () => {
        const twins = events.find((e) => e.type === "children" && e.name.toLowerCase().includes("twins"));
        if (twins) moveEvent(twins.id, 2029, false);
      },
    },
  ];

  /* ------------------------------ impact list ------------------------------ */
  const impactRows = useMemo(() => {
    const rows: { key: string; name: string; pp: number; color: string; icon: typeof Home }[] = [];
    const twins = events.find((e) => e.type === "children" && e.name.toLowerCase().includes("twins"));
    const sab = events.find((e) => e.type === "sabbatical");
    const house = events.find((e) => e.type === "house");
    const crash = events.find((e) => e.type === "crash");
    if (twins) rows.push({ key: "twins", name: `Twins ${twins.year}`, pp: -5, color: EVENT_COLOR.children, icon: EVENT_ICON.children });
    if (sab) rows.push({ key: "sab", name: `Sabbatical ${sab.year}`, pp: -3, color: EVENT_COLOR.sabbatical, icon: EVENT_ICON.sabbatical });
    if (house) rows.push({ key: "house", name: `House ${house.year}`, pp: -2, color: EVENT_COLOR.house, icon: EVENT_ICON.house });
    if (crash) rows.push({ key: "crash", name: `Crash ${crash.year}`, pp: -2, color: EVENT_COLOR.crash, icon: EVENT_ICON.crash });
    rows.push({ key: "contrib", name: `Base contributions +${(contrib / 1000).toFixed(1)}k/mo`, pp: 18 + Math.round(((contrib - 3000) / 900) * 8), color: "#6B7484", icon: Coins });
    return rows.sort((a, b) => Math.abs(b.pp) - Math.abs(a.pp));
  }, [events, contrib]);

  /* ------------------------------ rail geometry ------------------------------ */
  const railW = RAIL_BASE_W * zoom;
  const retireYear = events.find((e) => e.type === "retirement")?.year ?? 2055;
  const xFor = (year: number) => ((year - HORIZON.start) / (HORIZON.end - HORIZON.start)) * railW;
  const yearFor = (px: number) => HORIZON.start + (px / railW) * (HORIZON.end - HORIZON.start);
  const sortedEvents = useMemo(() => [...events].sort((a, b) => a.year - b.year), [events]);
  const laneOf = (id: number) => sortedEvents.findIndex((e) => e.id === id) % 2;

  const commitInfl = (v: number) => {
    setInfl(v);
    if (inflTimer.current) clearTimeout(inflTimer.current);
    inflTimer.current = setTimeout(() => void simQuery.refetch(), 300);
  };

  /* ============================== gates ============================== */
  if (authLoading || (isAuthenticated && scenariosQuery.isLoading)) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-36 rounded-[14px]" />
        <div className="grid gap-4 lg:grid-cols-12">
          <Skeleton className="h-80 rounded-[14px] lg:col-span-5" />
          <Skeleton className="h-80 rounded-[14px] lg:col-span-7" />
        </div>
        <Skeleton className="h-56 rounded-[14px]" />
        <Skeleton className="h-[420px] rounded-[14px]" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="fm-card mx-auto max-w-md p-10 text-center">
        <GitBranch className="mx-auto h-9 w-9 text-brass" />
        <h1 className="mt-4 font-serif text-[26px] tracking-[-0.02em] text-ink-100">Life Simulator</h1>
        <p className="mt-2 text-[14px] leading-relaxed text-ink-400">
          Simulate life, not just returns. Sign in to place life events on your 2026-2060 timeline
          and watch your retirement probability recompute live.
        </p>
        <Link
          to={LOGIN_PATH}
          className="mt-6 inline-flex items-center gap-2 rounded-full border border-brass/40 px-5 py-2.5 text-[13.5px] font-medium text-ink-100 transition-colors hover:border-brass"
        >
          <LogIn className="h-4 w-4 text-brass" />
          Sign in to continue
        </Link>
      </div>
    );
  }

  const selectedEvent = events.find((e) => e.id === selectedId) ?? null;

  /* ============================== render ============================== */
  return (
    <div className="space-y-12">
      {/* ---------------- Section 1: header + question band ---------------- */}
      <motion.section initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease: EASE }}>
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <LifeMark />
            <h1 className="font-serif text-[34px] tracking-[-0.02em] text-ink-100">Life Simulator</h1>
          </div>
          {/* scenario presets segmented control */}
          <div className="flex items-center gap-1 rounded-full border border-hairline bg-ink-900 p-1">
            {(["conservative", "base", "optimistic"] as Preset[]).map((p) => (
              <button
                key={p}
                onClick={() => {
                  setPreset(p);
                  setInfl(PRESETS[p].inflationPct);
                  setRet(PRESETS[p].returnPct);
                  setVol(PRESETS[p].volPct);
                }}
                className={cn(
                  "rounded-full px-4 py-1.5 text-[12.5px] font-medium capitalize transition-colors",
                  preset === p ? "border border-brass text-brass" : "text-ink-400 hover:text-ink-100",
                )}
              >
                {p} <span className="fm-mono text-[11px] opacity-70">{PRESETS[p].probability58}%</span>
              </button>
            ))}
          </div>
        </div>

        {/* paper question band */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.1, ease: EASE }}
          className="rounded-[14px] bg-paper px-8 py-6 text-center shadow-card"
        >
          <p className="text-[11px] uppercase tracking-[0.14em] text-[#6B7280]">THE QUESTION</p>
          <h2 className="mx-auto mt-3 max-w-3xl font-serif text-[28px] leading-snug tracking-[-0.01em] text-[#16181D]">
            {"If you buy a house in 2029, have twins, markets crash in 2031, and inflation averages 5% — can you still retire at 58?"
              .split(" ")
              .map((w, i) => (
                <motion.span
                  key={i}
                  className="inline-block"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.25 + i * 0.03, duration: 0.35 }}
                >
                  {w}&nbsp;
                </motion.span>
              ))}
          </h2>
          <motion.p
            key={answer.line}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4, duration: 0.6, ease: EASE }}
            className="mt-4 text-[16px] font-semibold text-[#16181D]"
          >
            {answer.line}{" "}
            {answer.altAge !== 58 && (
              <span
                className="cursor-help underline decoration-dotted underline-offset-4"
                title="raise monthly contributions from AED 3,000 to AED 3,900"
              >
                +AED {answer.contribDelta}/mo
              </span>
            )}
          </motion.p>
          <p className="mt-2 text-[12px] text-[#6B7280]">
            {preset} scenario · 2,000 simulated paths · updated live as you move events.
          </p>
        </motion.div>
      </motion.section>

      {/* ---------------- Section 2: gauge + what moves it ---------------- */}
      <section className="grid gap-4 lg:grid-cols-12">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-10% 0px" }}
          transition={{ duration: 0.6, ease: EASE }}
          className="fm-card flex flex-col items-center p-6 lg:col-span-5"
        >
          <ProbabilityGauge value={probability} caption={`probability of retiring at ${targetAge}`} />
          {/* target-age pills */}
          <div className="mt-6 flex items-center gap-2">
            {sim.probabilityByAge.map((b, i) => (
              <motion.button
                key={b.age}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.5 + i * 0.06 }}
                onClick={() => setTargetAge(b.age)}
                className={cn(
                  "fm-mono rounded-full border px-3 py-1.5 text-[12px] transition-colors",
                  targetAge === b.age
                    ? "border-brass text-brass ring-1 ring-brass/40"
                    : "border-hairline text-ink-400 hover:border-ink-700",
                )}
                style={{ color: targetAge === b.age ? undefined : probColor(b.probability) }}
              >
                at {b.age} · {b.probability}%
              </motion.button>
            ))}
          </div>
          {/* contribution delta chip */}
          <div className="mt-4 flex items-center gap-2 rounded-full bg-ink-800 px-4 py-2 text-[12px] text-ink-400">
            {contribApplied ? (
              <>
                <span className="text-ink-100">AED 3,900/mo applied · {Math.min(99, prob58)}% at 58</span>
                <button
                  className="text-brass hover:text-brass-soft"
                  onClick={() => {
                    setContrib(3_000);
                    setContribApplied(false);
                  }}
                >
                  undo
                </button>
              </>
            ) : (
              <>
                <span>
                  AED {contrib.toLocaleString()}/mo contributions — +AED 900 →{" "}
                  <span className="fm-mono text-ink-100">{Math.min(99, prob58 + 8)}%</span>
                </span>
                <button
                  className="font-medium text-brass hover:text-brass-soft"
                  onClick={() => {
                    setContrib(3_900);
                    setContribApplied(true);
                  }}
                >
                  + apply
                </button>
              </>
            )}
          </div>
        </motion.div>

        {/* what moves your probability */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-10% 0px" }}
          transition={{ duration: 0.6, delay: 0.08, ease: EASE }}
          className="fm-card p-6 lg:col-span-7"
        >
          <h3 className="text-[16px] font-semibold text-ink-100">What moves your probability</h3>
          <div className="mt-4 space-y-1">
            {impactRows.map((r, i) => (
              <motion.div
                layout="position"
                key={r.key}
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.3 + i * 0.08, duration: 0.5, ease: EASE }}
                className="flex h-[52px] items-center gap-3 rounded-[10px] px-2 hover:bg-ink-800"
              >
                <span
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border"
                  style={{ borderColor: `${r.color}55`, background: `${r.color}14` }}
                >
                  <r.icon className="h-4 w-4" style={{ color: r.color }} strokeWidth={1.8} />
                </span>
                <span className="w-[190px] shrink-0 truncate text-[14px] text-ink-100">{r.name}</span>
                {/* impact bar from center baseline */}
                <div className="relative h-4 flex-1">
                  <div className="absolute left-1/2 top-0 h-full w-px bg-ink-700" />
                  <motion.div
                    className="absolute top-1 h-2 rounded-full"
                    initial={{ width: 0 }}
                    animate={{
                      width: `${Math.min(48, Math.abs(r.pp) * 2.4)}%`,
                      left: r.pp < 0 ? `${50 - Math.min(48, Math.abs(r.pp) * 2.4)}%` : "50%",
                    }}
                    transition={{ duration: 0.7, delay: 0.4 + i * 0.08, ease: EASE }}
                    style={{ background: r.pp < 0 ? "#F0655A" : r.key === "contrib" ? "#6B7484" : "#3DDC97" }}
                  />
                </div>
                <span
                  className="fm-mono w-[72px] shrink-0 text-right text-[13px]"
                  style={{ color: r.pp < 0 ? "#F0655A" : r.key === "contrib" ? "#9AA3B2" : "#3DDC97" }}
                >
                  {r.pp > 0 ? `+${r.pp}` : r.pp}pp
                </span>
              </motion.div>
            ))}
          </div>
          <p className="mt-4 text-[11px] text-ink-500">
            Impacts are ceteris paribus — one event moved at a time.
          </p>
        </motion.div>
      </section>
      {/* sections 3-6 rendered below */}
      <LifeTimeline
        sortedEvents={sortedEvents}
        laneOf={laneOf}
        xFor={xFor}
        yearFor={yearFor}
        railW={railW}
        zoom={zoom}
        setZoom={setZoom}
        retireYear={retireYear}
        selectedId={selectedId}
        setSelectedId={setSelectedId}
        pickerOpen={pickerOpen}
        setPickerOpen={setPickerOpen}
        moveEvent={moveEvent}
        addEvent={addEvent}
        removeEvent={removeEvent}
        duplicateEvent={duplicateEvent}
        selectedEvent={selectedEvent}
        setEvents={setEvents}
      />

      <FanSection
        sim={sim}
        events={events}
        includeProperty={includeProperty}
        setIncludeProperty={setIncludeProperty}
        realAed={realAed}
        setRealAed={setRealAed}
        showCrash={showCrash}
        setShowCrash={setShowCrash}
        infl={infl}
        onSelectEvent={(id) => setSelectedId(id)}
      />

      <AssumptionsSection
        infl={infl}
        ret={ret}
        vol={vol}
        contrib={contrib}
        preset={preset}
        commitInfl={commitInfl}
        setRet={setRet}
        setVol={setVol}
        setContrib={setContrib}
        prob58={prob58}
        sim={sim}
      />

      <AskSection askCards={askCards} setToast={setToast} />

      <Toast message={toast?.msg ?? null} action={toast?.action ? "Undo" : undefined} onAction={toast?.action} onClose={() => setToast(null)} />
    </div>
  );
}


/* ============================ Section 3: timeline rail ============================ */
function LifeTimeline({
  sortedEvents,
  laneOf,
  xFor,
  yearFor,
  railW,
  zoom,
  setZoom,
  retireYear,
  selectedId,
  setSelectedId,
  pickerOpen,
  setPickerOpen,
  moveEvent,
  addEvent,
  removeEvent,
  duplicateEvent,
  selectedEvent,
  setEvents,
}: {
  sortedEvents: LifeEvent[];
  laneOf: (id: number) => number;
  xFor: (year: number) => number;
  yearFor: (px: number) => number;
  railW: number;
  zoom: number;
  setZoom: (z: number) => void;
  retireYear: number;
  selectedId: number | null;
  setSelectedId: (id: number | null) => void;
  pickerOpen: boolean;
  setPickerOpen: (o: boolean) => void;
  moveEvent: (id: number, year: number, live: boolean) => void;
  addEvent: (p: (typeof ADD_PRESETS)[number], year?: number) => void;
  removeEvent: (id: number) => void;
  duplicateEvent: (id: number) => void;
  selectedEvent: LifeEvent | null;
  setEvents: React.Dispatch<React.SetStateAction<LifeEvent[]>>;
}) {
  const yearTicks: number[] = [];
  for (let y = HORIZON.start; y <= HORIZON.end; y += 5) yearTicks.push(y);
  const minorTicks: number[] = [];
  for (let y = HORIZON.start; y <= HORIZON.end; y++) minorTicks.push(y);

  return (
    <motion.section
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-10% 0px" }}
      transition={{ duration: 0.6, ease: EASE }}
    >
      <SectionHeader
        title="YOUR LIFE, 2026-2060"
        action={{ label: "+ Add life event", onClick: () => setPickerOpen(!pickerOpen) }}
      />
      <div className="fm-card relative p-6">
        {/* zoom control */}
        <div className="absolute right-6 top-5 z-10 flex items-center gap-1 rounded-full border border-hairline bg-ink-800 p-0.5">
          <button
            aria-label="Zoom out"
            className="rounded-full p-1 text-ink-400 hover:text-brass disabled:opacity-40"
            disabled={zoom <= 1}
            onClick={() => setZoom(Math.max(1, zoom - 0.5))}
          >
            <Minus className="h-3.5 w-3.5" />
          </button>
          <span className="fm-mono px-1 text-[10px] text-ink-500">{zoom.toFixed(1)}x</span>
          <button
            aria-label="Zoom in"
            className="rounded-full p-1 text-ink-400 hover:text-brass disabled:opacity-40"
            disabled={zoom >= 3}
            onClick={() => setZoom(Math.min(3, zoom + 0.5))}
          >
            <Plus className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* add-event picker */}
        <AnimatePresence>
          {pickerOpen && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.25, ease: EASE }}
              className="absolute right-6 top-14 z-20 w-[360px] rounded-[14px] border border-hairline bg-ink-900 p-4 shadow-card"
            >
              <p className="fm-eyebrow mb-3 !text-[11px]">ADD A LIFE EVENT</p>
              <div className="grid grid-cols-2 gap-2">
                {ADD_PRESETS.map((p) => (
                  <button
                    key={p.name}
                    onClick={() => addEvent(p)}
                    className="flex items-center gap-2 rounded-[10px] border border-hairline px-3 py-2 text-left text-[12.5px] text-ink-100 transition-colors hover:border-brass/50 hover:bg-ink-800"
                  >
                    <p.icon className="h-4 w-4 shrink-0" style={{ color: EVENT_COLOR[p.type] }} strokeWidth={1.8} />
                    {p.name}
                  </button>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* the rail */}
        <div className="overflow-x-auto pb-2">
          <div className="relative h-[200px]" style={{ width: railW }}>
            {/* minor + major gridlines */}
            {minorTicks.map((y) => (
              <div
                key={y}
                className="absolute bottom-8 top-2 w-px"
                style={{ left: xFor(y), background: "#232A38", opacity: y % 5 === 0 ? 0 : 0.4 }}
              />
            ))}
            {yearTicks.map((y) => (
              <div key={y}>
                <div className="absolute bottom-8 top-2 w-px bg-ink-700" style={{ left: xFor(y) }} />
                <span className="fm-mono absolute bottom-2 -translate-x-1/2 text-[12px] text-ink-500" style={{ left: xFor(y) }}>
                  {y}
                </span>
                <span className="fm-mono absolute -bottom-0 -translate-x-1/2 text-[9px] text-ink-500/60" style={{ left: xFor(y) }}>
                  age {y - 1997 - 7}
                </span>
              </div>
            ))}
            {/* today marker */}
            <div className="absolute bottom-8 top-0 w-px bg-brass/70" style={{ left: xFor(HORIZON.start) }}>
              <span className="fm-mono absolute -top-1 left-1 rounded-full bg-brass/15 px-1.5 py-0.5 text-[9px] uppercase tracking-[0.1em] text-brass">
                now
              </span>
            </div>

            {/* chips */}
            {sortedEvents.map((ev) => (
              <LifeEventChip
                key={ev.id}
                event={ev}
                lane={laneOf(ev.id)}
                selected={ev.id === selectedId}
                xFor={xFor}
                yearFor={yearFor}
                minYear={HORIZON.start}
                maxYear={retireYear}
                onSelect={(id) => setSelectedId(id === selectedId ? null : id)}
                onDragLive={(id, yr) => moveEvent(id, yr, true)}
                onDrop={(id, yr) => moveEvent(id, yr, false)}
              />
            ))}
          </div>
        </div>

        {/* event editor popover (inline panel anchored below rail) */}
        <AnimatePresence>
          {selectedEvent && (
            <motion.div
              key={selectedEvent.id}
              initial={{ opacity: 0, y: 8, height: 0 }}
              animate={{ opacity: 1, y: 0, height: "auto" }}
              exit={{ opacity: 0, y: 8, height: 0 }}
              transition={{ duration: 0.3, ease: EASE }}
              className="mt-4 overflow-hidden rounded-[14px] border border-hairline bg-ink-900"
            >
              <EventEditor
                event={selectedEvent}
                onChange={(patch) => setEvents((prev) => prev.map((e) => (e.id === selectedEvent.id ? { ...e, ...patch } : e)))}
                onDuplicate={() => duplicateEvent(selectedEvent.id)}
                onRemove={() => removeEvent(selectedEvent.id)}
                onClose={() => setSelectedId(null)}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.section>
  );
}

/* ------------------------- event editor popover content ------------------------- */
function EventEditor({
  event,
  onChange,
  onDuplicate,
  onRemove,
  onClose,
}: {
  event: LifeEvent;
  onChange: (patch: Partial<LifeEvent>) => void;
  onDuplicate: () => void;
  onRemove: () => void;
  onClose: () => void;
}) {
  const key = eventIconKey(event);
  const color = EVENT_COLOR[key] ?? "#9AA3B2";
  const Icon = EVENT_ICON[key] ?? GraduationCap;
  const isHouse = event.type === "house";
  const downPayment = Math.abs(event.impact.investable_delta_aed);

  return (
    <div className="w-full max-w-[560px] p-5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-full border" style={{ borderColor: `${color}55`, background: `${color}14` }}>
            <Icon className="h-4.5 w-4.5" style={{ color }} strokeWidth={1.8} />
          </span>
          <div>
            <p className="text-[15px] font-semibold text-ink-100">
              {event.name} · <span className="fm-mono text-[13px] text-ink-500">{event.year}</span>
            </p>
            {event.name.toLowerCase().includes("university") && (
              <p className="text-[11px] text-[#8B7FD4]">from Household education fund</p>
            )}
          </div>
        </div>
        <button className="text-[12px] text-ink-500 hover:text-ink-100" onClick={onClose}>
          close
        </button>
      </div>

      {isHouse && (
        <div className="mt-4">
          <div className="flex items-baseline justify-between">
            <span className="text-[12px] text-ink-400">Down payment</span>
            <span className="fm-mono text-[13px] text-brass">{AED(downPayment)}</span>
          </div>
          <Slider
            value={[downPayment]}
            min={100_000}
            max={500_000}
            step={10_000}
            onValueChange={([v]) =>
              onChange({ impact: { ...event.impact, investable_delta_aed: -v } })
            }
            className="mt-2 [&_[data-slot=slider-range]]:bg-brass [&_[data-slot=slider-thumb]]:border-brass [&_[data-slot=slider-track]]:bg-ink-700"
          />
          <p className="mt-2 text-[11px] text-ink-500">Property AED 1.25M @3%/yr appreciation</p>
          <p className="text-[11px] text-ink-500">rent -3,100 → mortgage 4,600/mo</p>
        </div>
      )}
      {event.impact.expense_delta_monthly !== 0 && !isHouse && (
        <p className="fm-mono mt-3 text-[12px] text-ink-400">
          {event.impact.expense_delta_monthly > 0 ? "+" : ""}
          {AED(event.impact.expense_delta_monthly)}/mo expenses
        </p>
      )}

      <p className="mt-3 text-[13px] leading-relaxed text-ink-400">{event.impact.note}</p>

      <div className="mt-4 flex items-center gap-2">
        <button
          onClick={onDuplicate}
          className="flex items-center gap-1.5 rounded-full border border-hairline px-3.5 py-1.5 text-[12px] text-ink-400 transition-colors hover:border-ink-700 hover:text-ink-100"
        >
          <Copy className="h-3.5 w-3.5" /> Duplicate
        </button>
        <button
          onClick={onRemove}
          className="flex items-center gap-1.5 rounded-full border border-hairline px-3.5 py-1.5 text-[12px] text-signal-down/80 transition-colors hover:border-signal-down/50 hover:text-signal-down"
        >
          <Trash2 className="h-3.5 w-3.5" /> Remove
        </button>
      </div>
    </div>
  );
}

/* ============================ Section 4: fan chart ============================ */
function FanSection({
  sim,
  events,
  includeProperty,
  setIncludeProperty,
  realAed,
  setRealAed,
  showCrash,
  setShowCrash,
  infl,
  onSelectEvent,
}: {
  sim: ReturnType<typeof simulateLocal>;
  events: LifeEvent[];
  includeProperty: boolean;
  setIncludeProperty: (b: boolean) => void;
  realAed: boolean;
  setRealAed: (b: boolean) => void;
  showCrash: boolean;
  setShowCrash: (b: boolean) => void;
  infl: number;
  onSelectEvent: (id: number) => void;
}) {
  const toggles: { label: string; on: boolean; set: (b: boolean) => void }[] = [
    { label: "include property", on: includeProperty, set: setIncludeProperty },
    { label: "real AED (inflation-adjusted)", on: realAed, set: setRealAed },
    { label: "show crash paths", on: showCrash, set: setShowCrash },
  ];
  return (
    <motion.section
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-10% 0px" }}
      transition={{ duration: 0.6, ease: EASE }}
    >
      <SectionHeader title="WEALTH PROJECTION — 2,000 PATHS" />
      <div className="fm-card p-6">
        {/* toggles + legend */}
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {toggles.map((t) => (
              <button
                key={t.label}
                onClick={() => t.set(!t.on)}
                className={cn(
                  "fm-mono rounded-full border px-3 py-1 text-[11px] transition-colors",
                  t.on ? "border-brass text-brass" : "border-hairline text-ink-500 hover:border-ink-700",
                )}
              >
                {t.label}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1.5 text-[10px] text-ink-500">
              <span className="h-2.5 w-4 rounded-sm bg-brass/10" /> p10-90
            </span>
            <span className="flex items-center gap-1.5 text-[10px] text-ink-500">
              <span className="h-2.5 w-4 rounded-sm bg-brass/25" /> p25-75
            </span>
            <span className="flex items-center gap-1.5 text-[10px] text-ink-500">
              <span className="h-[2px] w-4 bg-brass" /> p50
            </span>
            <span className="flex items-center gap-1.5 text-[10px] text-ink-500">
              <span className="h-0 w-4 border-t border-dashed border-ink-500" /> FI target
            </span>
          </div>
        </div>

        <FanChart
          fan={sim.fan}
          events={events}
          crashYear={sim.crashYear}
          fiCrossingYear={sim.fiCrossingYear}
          includeProperty={includeProperty}
          realAed={realAed}
          showCrashPaths={showCrash}
          inflPct={infl}
          onSelectEvent={onSelectEvent}
        />

        <p className="mt-3 text-[11px] text-ink-500">
          2,000 simulated paths · inflation {sim.params.inflationPct.toFixed(1)}% · returns{" "}
          {sim.params.returnPct.toFixed(1)}% ± {sim.params.volPct.toFixed(1)}% · annual rebalancing ·
          updated live.
        </p>
      </div>
    </motion.section>
  );
}

/* ============================ Section 5: assumptions ============================ */
function FlashValue({ value, className }: { value: string; className?: string }) {
  const [flash, setFlash] = useState(false);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    setFlash(true);
    const t = setTimeout(() => setFlash(false), 700);
    return () => clearTimeout(t);
  }, [value]);
  return (
    <span className={cn("fm-mono transition-colors duration-700", flash ? "text-brass" : "text-ink-100", className)}>
      {value}
    </span>
  );
}

function AssumptionsSection({
  infl,
  ret,
  vol,
  contrib,
  preset,
  commitInfl,
  setRet,
  setVol,
  setContrib,
  prob58,
  sim,
}: {
  infl: number;
  ret: number;
  vol: number;
  contrib: number;
  preset: Preset;
  commitInfl: (v: number) => void;
  setRet: (v: number) => void;
  setVol: (v: number) => void;
  setContrib: (v: number) => void;
  prob58: number;
  sim: ReturnType<typeof simulateLocal>;
}) {
  const medianAt60 = sim.fan.find((p) => p.year === 2057)?.p50 ?? 3.1;
  const worstAt60 = sim.fan.find((p) => p.year === 2057)?.p10 ?? 1.6;
  return (
    <motion.section
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-10% 0px" }}
      transition={{ duration: 0.6, ease: EASE }}
    >
      <SectionHeader title="ASSUMPTIONS" />
      <div className="fm-card grid gap-6 p-6 lg:grid-cols-4">
        <WhatIfSlider
          label="Inflation"
          value={infl}
          defaultValue={PRESETS[preset].inflationPct}
          min={1}
          max={9}
          step={0.1}
          format={(v) => `${v.toFixed(1)}%`}
          caption="1970s-style regime = 8%+."
          onCommit={commitInfl}
        />
        <WhatIfSlider
          label="Expected return"
          value={ret}
          defaultValue={PRESETS[preset].returnPct}
          min={3}
          max={11}
          step={0.1}
          format={(v) => `${v.toFixed(1)}%`}
          caption="S&P 500 real ~7% historical; your Sharpe 1.34."
          onCommit={setRet}
        />
        <WhatIfSlider
          label="Volatility"
          value={vol}
          defaultValue={PRESETS[preset].volPct}
          min={8}
          max={24}
          step={0.1}
          format={(v) => `${v.toFixed(1)}%`}
          onCommit={setVol}
        />
        <WhatIfSlider
          label="Monthly contribution"
          value={contrib}
          defaultValue={3_000}
          min={0}
          max={8_000}
          step={100}
          format={(v) => `AED ${v.toLocaleString()}`}
          onCommit={setContrib}
        />
        {/* derived stats */}
        <div className="rounded-[12px] bg-ink-800 p-4 lg:col-span-4">
          <div className="grid gap-3 sm:grid-cols-4">
            <div>
              <p className="text-[11px] text-ink-500">Success at 58</p>
              <FlashValue value={`${prob58}%`} className="text-[18px]" />
            </div>
            <div>
              <p className="text-[11px] text-ink-500">Median wealth at 60</p>
              <FlashValue value={AEDM(medianAt60)} className="text-[18px]" />
            </div>
            <div>
              <p className="text-[11px] text-ink-500">Worst-decile at 60</p>
              <FlashValue value={AEDM(worstAt60)} className="text-[18px]" />
            </div>
            <div>
              <p className="text-[11px] text-ink-500">FI year</p>
              <FlashValue value={`${sim.fiCrossingYear}`} className="text-[18px]" />
            </div>
          </div>
        </div>
      </div>
    </motion.section>
  );
}

/* ============================ Section 6: ask the simulator ============================ */
function AskSection({
  askCards,
  setToast,
}: {
  askCards: (AskCard & { apply: () => void })[];
  setToast: (t: { msg: string } | null) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "-10% 0px" });
  const [applied, setApplied] = useState<number | null>(null);
  return (
    <motion.section
      ref={ref}
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-10% 0px" }}
      transition={{ duration: 0.6, ease: EASE }}
    >
      <SectionHeader title="ASK THE SIMULATOR" />
      <div className="fm-card p-6">
        <div className="flex snap-x gap-3 overflow-x-auto pb-2">
          {askCards.map((c, i) => (
            <motion.button
              key={c.q}
              initial={{ opacity: 0, y: 12 }}
              animate={inView ? { opacity: 1, y: 0 } : {}}
              transition={{ delay: i * 0.06, duration: 0.5, ease: EASE }}
              whileTap={{ scale: 0.97 }}
              onClick={() => {
                c.apply();
                setApplied(i);
                setTimeout(() => setApplied(null), 900);
                setToast({ msg: `Applied: ${c.q}` });
              }}
              className={cn(
                "h-[120px] w-[200px] shrink-0 snap-start rounded-[12px] border p-4 text-left transition-all hover:-translate-y-0.5",
                applied === i ? "border-brass bg-ink-800" : "border-hairline bg-ink-900 hover:border-ink-700",
              )}
            >
              <p className="text-[13px] font-medium leading-snug text-ink-100">{c.q}</p>
              <p className="fm-mono mt-2 text-[20px]" style={{ color: c.color }}>
                {c.value}
              </p>
              <p className="mt-1 text-[10.5px] leading-snug text-ink-500">{c.caption}</p>
            </motion.button>
          ))}
        </div>
      </div>
    </motion.section>
  );
}
