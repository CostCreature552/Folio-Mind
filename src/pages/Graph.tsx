/**
 * Knowledge Graph explorer (`/graph`) — graph.md.
 * Typed entity graph + impact queries with animated propagation playback.
 * Data: tRPC graph router; design-number fallbacks when unauthenticated.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { AlertTriangle, Brain, Database, RefreshCw } from "lucide-react";
import { trpc } from "@/providers/trpc";
import { useAuth } from "@/hooks/useAuth";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import GraphCanvas from "@/components/graph/GraphCanvas";
import ImpactQueryBox from "@/components/graph/ImpactQueryBox";
import NodeEvidencePanel from "@/components/graph/NodeEvidencePanel";
import {
  GRAPH_EDGES,
  GRAPH_ENTITIES,
  PRESET_EVENT_META,
  localImpactQuery,
  localNeighborhood,
  mapTextToPreset,
} from "@/components/graph/graphData";
import type { GraphNodeDef, ImpactResult } from "@/components/graph/graphData";

const EASE = [0.22, 1, 0.36, 1] as [number, number, number, number];

/* --------------------------------- toast -------------------------------- */
function useToast() {
  const [toast, setToast] = useState<{ msg: string; tone: "violet" | "amber" } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const show = (msg: string, tone: "violet" | "amber" = "violet") => {
    clearTimeout(timer.current);
    setToast({ msg, tone });
    timer.current = setTimeout(() => setToast(null), 3200);
  };
  return { toast, show };
}

/* --------------------------- honesty strip card -------------------------- */
function StripCard({
  icon,
  title,
  body,
  delay,
  action,
}: {
  icon: React.ReactNode;
  title: string;
  body: string;
  delay: number;
  action?: React.ReactNode;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.45, delay, ease: EASE }}
      className="fm-card p-5"
    >
      <div className="flex items-center gap-2.5">
        {icon}
        <h3 className="text-[13.5px] font-semibold text-ink-100">{title}</h3>
      </div>
      <p className="mt-2 text-[13px] leading-relaxed text-ink-400">{body}</p>
      {action}
    </motion.div>
  );
}

/* --------------------------------- page ---------------------------------- */
export default function Graph() {
  const { isAuthenticated } = useAuth();
  const { toast, show } = useToast();
  const reducedMotion = useMemo(
    () =>
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches,
    [],
  );

  /* ------------------------------- data ---------------------------------- */
  const entitiesQuery = trpc.graph.entities.useQuery(undefined, { enabled: isAuthenticated });
  const eventsQuery = trpc.graph.events.useQuery(undefined, { enabled: isAuthenticated });

  const nodes: GraphNodeDef[] = entitiesQuery.data?.nodes ?? GRAPH_ENTITIES;
  const edges = entitiesQuery.data?.edges ?? GRAPH_EDGES;
  const stats = entitiesQuery.data?.stats ?? {
    entities: GRAPH_ENTITIES.length,
    edges: GRAPH_EDGES.length,
    coverageNote: "β — 48 of 480 entities targeted",
  };
  const presets = eventsQuery.data ?? PRESET_EVENT_META;

  /* --------------------------- selection state ---------------------------- */
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [focusRequest, setFocusRequest] = useState<{ key: string; nonce: number } | null>(null);
  const hoodQuery = trpc.graph.neighborhood.useQuery(
    { key: selectedKey ?? "" },
    { enabled: isAuthenticated && selectedKey !== null },
  );
  const neighborhood =
    selectedKey !== null
      ? hoodQuery.data ?? localNeighborhood(selectedKey)
      : { nodes: [], edges: [] };
  const selectedNode = selectedKey ? nodes.find((n) => n.key === selectedKey) ?? null : null;

  /* ---------------------------- impact state ------------------------------ */
  const [selectedPreset, setSelectedPreset] = useState<string | null>(null);
  const [previewKey, setPreviewKey] = useState<string | null>(null);
  const [runEventKey, setRunEventKey] = useState<string | null>(null);
  const [chainIdx, setChainIdx] = useState(0);
  const [step, setStep] = useState(-1);
  const [done, setDone] = useState(false);

  const impactQueryResult = trpc.graph.impact.useQuery(
    { eventKey: runEventKey ?? "" },
    { enabled: isAuthenticated && runEventKey !== null },
  );
  const impact: ImpactResult | null = runEventKey
    ? ((impactQueryResult.data as ImpactResult | undefined) ?? localImpactQuery(runEventKey))
    : null;
  const activeChain = impact?.chains[Math.min(chainIdx, (impact?.chains.length ?? 1) - 1)] ?? null;

  const previewPath = useMemo(() => {
    const key = previewKey ?? selectedPreset;
    if (!key || runEventKey) return null;
    return localImpactQuery(key)?.chains[0]?.hops.map((h) => h.entityKey) ?? null;
  }, [previewKey, selectedPreset, runEventKey]);

  // playback clock: 500ms per hop + settle
  useEffect(() => {
    if (!runEventKey || !activeChain || done) return;
    const total = activeChain.hops.length;
    const t = setInterval(() => {
      setStep((s) => {
        if (s >= total - 1) {
          clearInterval(t);
          setDone(true);
          return s;
        }
        return s + 1;
      });
    }, 620);
    return () => clearInterval(t);
  }, [runEventKey, chainIdx, activeChain, done]);

  const startRun = (eventKey: string, chain = 0) => {
    setSelectedPreset(eventKey);
    setRunEventKey(eventKey);
    setChainIdx(chain);
    setStep(reducedMotion ? -1 : 0);
    setDone(false);
    setSelectedKey(null);
  };

  const handleRunText = (text: string) => {
    const key = mapTextToPreset(text);
    if (!key) {
      show("Event not yet in graph — try a preset", "amber");
      return;
    }
    startRun(key);
  };

  const handleClear = () => {
    setRunEventKey(null);
    setStep(-1);
    setDone(false);
    setChainIdx(0);
  };

  const handleRunImpactFrom = (nodeKey: string) => {
    const preset = presets.find((p) => p.sourceKey === nodeKey);
    startRun(preset?.key ?? "fed_cuts_50bp");
  };

  const focusNode = (key: string) =>
    setFocusRequest((f) => ({ key, nonce: (f?.nonce ?? 0) + 1 }));

  const [learnOpen, setLearnOpen] = useState(false);

  /* ------------------------------ loading --------------------------------- */
  const loading = isAuthenticated && entitiesQuery.isLoading;
  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-16 w-full rounded-[14px]" />
        <Skeleton className="h-24 w-full rounded-xl" />
        <div className="flex h-[480px] flex-col items-center justify-center gap-4 rounded-[14px] border border-hairline bg-ink-950">
          {/* graph-empty inline (public asset is owned by another workstream) */}
          <svg width={240} height={150} viewBox="0 0 480 300" aria-hidden>
            <line x1={120} y1={90} x2={250} y2={150} stroke="#1E2531" strokeDasharray="5 5" />
            <line x1={250} y1={150} x2={370} y2={80} stroke="#1E2531" strokeDasharray="5 5" />
            <circle cx={120} cy={90} r={22} fill="none" stroke="#5B8DEF" strokeOpacity={0.5} />
            <circle cx={250} cy={150} r={28} fill="none" stroke="#C9A45C" strokeOpacity={0.5} />
            <circle cx={370} cy={80} r={18} fill="none" stroke="#E8B64C" strokeOpacity={0.5} />
            <circle cx={185} cy={120} r={3} fill="#C9A45C" />
          </svg>
          <p className="font-mono text-[12px] text-ink-500">Learning new relationships…</p>
        </div>
      </div>
    );
  }

  const running = runEventKey !== null && !done;

  return (
    <div className="space-y-4">
      {/* 1 — compact header */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.25 }}
        className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2"
      >
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="font-serif text-[26px] tracking-[-0.02em] text-ink-100">
              Knowledge Graph
            </h1>
            <span className="rounded border border-hairline px-1.5 py-0.5 font-mono text-[9px] text-ink-500">
              β
            </span>
          </div>
          <p className="mt-1 text-[13px] text-ink-400">
            How the world connects to your money. Click any entity. Ask what-if.
          </p>
        </div>
        <div className="flex flex-col items-end gap-1.5">
          <span className="font-mono text-[11px] tabular-nums text-ink-500">
            {stats.entities} entities · {stats.edges} edges · updated 2h ago
          </span>
          <span className="flex items-center gap-2">
            <span className="h-1 w-12 overflow-hidden rounded-full bg-ink-800">
              <span className="block h-full w-[10%] rounded-full bg-brass" />
            </span>
            <span className="font-mono text-[10px] text-ink-500">coverage 10% of 480-entity target</span>
          </span>
        </div>
      </motion.div>

      {/* 2 — ImpactQueryBox (sticky) */}
      <div className="sticky top-[72px] z-20">
        <ImpactQueryBox
          presets={presets}
          selectedKey={selectedPreset}
          onSelect={(k) => {
            setSelectedPreset(k);
            setPreviewKey(null);
          }}
          onPreview={setPreviewKey}
          onRun={(k) => startRun(k)}
          onRunText={handleRunText}
          onClear={handleClear}
          running={running}
          hasResult={runEventKey !== null}
          chainsFound={impact?.chainsFound ?? 0}
          chainLabels={impact?.chains.map((c) => c.label) ?? []}
          activeChain={chainIdx}
          onChainSelect={(i) => runEventKey && startRun(runEventKey, i)}
        />
      </div>

      {/* 3 — GraphCanvas + inline NodeEvidencePanel */}
      <div
        className="relative flex overflow-hidden rounded-[14px] border border-hairline bg-ink-950"
        style={{ height: "clamp(480px, calc(100dvh - 56px - 230px), 720px)" }}
      >
        <div className="relative min-w-0 flex-1">
          <GraphCanvas
            nodes={nodes}
            edges={edges}
            selectedKey={selectedKey}
            onSelectNode={setSelectedKey}
            previewPath={previewPath}
            playback={
              runEventKey && activeChain
                ? { hops: activeChain.hops, step: reducedMotion ? activeChain.hops.length - 1 : step, done }
                : null
            }
            focusRequest={focusRequest}
            driftPaused={selectedKey !== null || runEventKey !== null}
            reducedMotion={reducedMotion}
          />

          {/* 5 — verdict card */}
          <AnimatePresence>
            {done && impact ? (
              <motion.div
                key={`verdict-${impact.event.key}`}
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 12 }}
                transition={{ duration: 0.3, ease: EASE }}
                className="absolute bottom-5 left-1/2 z-20 w-[min(560px,calc(100%-32px))] -translate-x-1/2 rounded-[14px] border border-hairline border-l-[3px] border-l-brass bg-ink-900 p-5 shadow-card"
              >
                <h3 className="text-[16px] font-semibold leading-snug text-ink-100">
                  {impact.event.label}: your portfolio est.{" "}
                  <span
                    style={{
                      color: impact.verdict.portfolio_impact_pct >= 0 ? "#3DDC97" : "#F0655A",
                    }}
                  >
                    {impact.verdict.portfolio_impact_pct >= 0 ? "+" : ""}
                    {impact.verdict.portfolio_impact_pct.toFixed(1)}%
                  </span>
                </h3>
                <p className="mt-2 text-[13px] leading-relaxed text-ink-400">{impact.verdict.summary}</p>
                {impact.verdict.goal_impacts.length > 0 ? (
                  <ul className="mt-2 space-y-1">
                    {impact.verdict.goal_impacts.map((g) => (
                      <li key={g.goalKey} className="text-[12.5px] text-ink-400">
                        <span className="text-amber">{g.goal}</span> — {g.effect}
                      </li>
                    ))}
                  </ul>
                ) : null}
                <div className="mt-3 flex items-center gap-2.5">
                  <span className="h-1.5 w-28 overflow-hidden rounded-full bg-ink-800">
                    <motion.span
                      className="block h-full rounded-full bg-brass"
                      initial={{ width: 0 }}
                      animate={{ width: `${impact.verdict.confidence}%` }}
                      transition={{ duration: 0.7, ease: "easeOut" }}
                    />
                  </span>
                  <span className="font-mono text-[11px] text-ink-500">
                    confidence {impact.verdict.confidence}%
                    {impact.verdict.detail ? ` · ${impact.verdict.detail}` : ""}
                  </span>
                </div>
                <div className="mt-4 flex items-center gap-2.5">
                  <button
                    onClick={() => show("Saved to Memory")}
                    className="flex items-center gap-2 rounded-md border px-3.5 py-2 text-[13px] font-medium text-ink-100 transition-colors hover:bg-ink-800"
                    style={{ borderColor: "rgba(139,127,212,0.4)" }}
                  >
                    <Brain className="h-4 w-4" style={{ color: "#8B7FD4" }} />
                    Save to Memory
                  </button>
                  <button
                    onClick={handleClear}
                    className="rounded-md border border-hairline px-3.5 py-2 text-[13px] font-medium text-ink-400 transition-colors hover:text-ink-100"
                  >
                    Run another
                  </button>
                </div>
              </motion.div>
            ) : null}
          </AnimatePresence>
        </div>

        {/* inline right panel (not overlay) */}
        <AnimatePresence>
          {selectedNode ? (
            <NodeEvidencePanel
              key={selectedNode.key}
              node={selectedNode}
              neighborhood={neighborhood}
              onClose={() => setSelectedKey(null)}
              onFocusNode={focusNode}
              onRunImpactFrom={handleRunImpactFrom}
            />
          ) : null}
        </AnimatePresence>
      </div>

      {/* 6 — "How this graph is built" honesty strip */}
      <section className="grid gap-4 pt-2 md:grid-cols-3">
        <StripCard
          delay={0}
          icon={<Database className="h-4 w-4 text-confidence-blue" />}
          title="Sources"
          body="Edges are estimated from 10 years of market correlations, FOMC/earnings documents, and your actual holdings."
        />
        <StripCard
          delay={0.06}
          icon={<RefreshCw className="h-4 w-4 text-brass" />}
          title="Learning"
          body="Edge strengths re-fit monthly. 9 edges changed weight last month."
          action={
            <button
              onClick={() => setLearnOpen(true)}
              className="mt-2 text-[12.5px] font-medium text-brass underline-offset-2 hover:underline"
            >
              See the diff →
            </button>
          }
        />
        <StripCard
          delay={0.12}
          icon={<AlertTriangle className="h-4 w-4 text-amber" />}
          title="Limits"
          body={`β: ${stats.entities} of 480 entities. Correlation isn't causation; chains are estimates with confidence, not prophecy.`}
        />
      </section>

      {/* learning diff modal */}
      <Dialog open={learnOpen} onOpenChange={setLearnOpen}>
        <DialogContent className="border-hairline bg-ink-900 sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-serif text-[20px] text-ink-100">
              Edges re-fit last month
            </DialogTitle>
          </DialogHeader>
          <ul className="space-y-2.5 pt-1">
            {[
              ["USD → EM Equities", "0.6", "0.7"],
              ["Fed Rate → Tech Stocks", "−0.6", "−0.7"],
              ["Liquidity → BTC", "0.5", "0.6"],
              ["Oil → Energy", "0.7", "0.8"],
              ["US 10Y → Real Estate", "−0.6", "−0.7"],
              ["Tech → NVDA", "0.8", "0.9"],
              ["EM Equities → INDA", "0.6", "0.7"],
              ["Gold Demand → GLD", "0.8", "0.9"],
              ["US CPI → Fed Rate", "0.6", "0.7"],
            ].map(([label, from, to]) => (
              <li
                key={label}
                className="flex items-center justify-between border-b border-hairline pb-2 text-[13px] last:border-0"
              >
                <span className="text-ink-100">{label}</span>
                <span className="font-mono text-[11.5px] tabular-nums text-ink-500">
                  {from} <span className="text-brass">→ {to}</span>
                </span>
              </li>
            ))}
          </ul>
          <p className="pt-2 font-mono text-[11px] text-ink-500">
            Re-fit monthly against rolling 10-yr correlations. {stats.coverageNote}
          </p>
        </DialogContent>
      </Dialog>

      {/* toast */}
      <AnimatePresence>
        {toast ? (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.25, ease: EASE }}
            className="fixed bottom-6 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 rounded-full border bg-ink-900 px-4 py-2.5 text-[13px] text-ink-100 shadow-card"
            style={{
              borderColor:
                toast.tone === "violet" ? "rgba(139,127,212,0.5)" : "rgba(232,182,76,0.5)",
            }}
          >
            {toast.tone === "amber" ? (
              <AlertTriangle className="h-3.5 w-3.5 text-amber" />
            ) : (
              <Brain className="h-3.5 w-3.5" style={{ color: "#8B7FD4" }} />
            )}
            {toast.msg}
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
