import { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import { trpc } from "@/providers/trpc";
import { useAuth } from "@/hooks/useAuth";
import SectionHeader from "@/components/SectionHeader";
import { EASE, fmtAed } from "@/components/portfolio/format";
import ScenarioCard from "./ScenarioCard";
import DrawdownReplayChart from "./DrawdownReplayChart";
import SectorImpactPanel from "./SectorImpactPanel";
import ActionTimeline from "./ActionTimeline";
import ComparisonTable from "./ComparisonTable";
import type { CrisisReplay, ScenarioMeta } from "./data";
import { FALLBACK_REPLAYS, FALLBACK_SCENARIO_META, PORTFOLIO_AED } from "./data";

export default function CrisisSection() {
  const { isAuthenticated } = useAuth();
  const [selectedKey, setSelectedKey] = useState("gfc_2008");
  const [committeeOn, setCommitteeOn] = useState(false);
  const [playhead, setPlayhead] = useState(0);
  const [replayKey, setReplayKey] = useState(0);
  const [computing, setComputing] = useState(false);
  const computeTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const scenariosQuery = trpc.stress.scenarios.useQuery(undefined, {
    enabled: isAuthenticated,
    retry: false,
  });
  const replayQuery = trpc.stress.replay.useQuery(
    { scenarioKey: selectedKey },
    { enabled: isAuthenticated, retry: false }
  );

  const scenarios: ScenarioMeta[] =
    isAuthenticated && scenariosQuery.data?.length
      ? scenariosQuery.data
      : FALLBACK_SCENARIO_META;

  const replay: CrisisReplay | null = useMemo(() => {
    if (isAuthenticated && replayQuery.data) return replayQuery.data as CrisisReplay;
    if (isAuthenticated && replayQuery.isLoading) return null;
    return FALLBACK_REPLAYS.find((r) => r.scenarioKey === selectedKey) ?? FALLBACK_REPLAYS[0];
  }, [isAuthenticated, replayQuery.data, replayQuery.isLoading, selectedKey]);

  /* Simulated 400ms compute delay → skeleton shimmer over chart */
  useEffect(() => {
    setComputing(true);
    clearTimeout(computeTimer.current);
    computeTimer.current = setTimeout(() => setComputing(false), 400);
    return () => clearTimeout(computeTimer.current);
  }, [selectedKey]);

  const loading = computing || (isAuthenticated && replayQuery.isLoading) || !replay;

  const onSelect = (key: string) => {
    if (key === selectedKey) return;
    setSelectedKey(key);
    setPlayhead(0);
  };

  const isInflation = selectedKey === "inflation_1970s";

  return (
    <section id="crisis" className="scroll-mt-6 space-y-6">
      {/* intro */}
      <div>
        <SectionHeader title="Crisis stress testing · historical replay" />
        <motion.h2
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-10% 0px" }}
          transition={{ duration: 0.25, ease: EASE }}
          className="font-serif text-[28px] tracking-[-0.01em] text-ink-100"
        >
          Your AED {fmtAed(PORTFOLIO_AED)} portfolio, replayed through six crises.
        </motion.h2>
        <motion.p
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-10% 0px" }}
          transition={{ duration: 0.25, delay: 0.1, ease: EASE }}
          className="mt-2 max-w-3xl text-[14px] leading-relaxed text-ink-400"
        >
          Each scenario maps your current holdings to 1:1 historical proxies and replays the
          crisis month by month. Gold and your 12.1% cash buffer are included — they're why
          your curve bends less than the index.
        </motion.p>
      </div>

      {isInflation && (
        <div className="inline-flex items-center gap-2 rounded-full border border-brass/40 bg-brass/10 px-3 py-1 text-[12px] text-brass">
          Synthetic 1970s-style regime — real (inflation-adjusted) returns; nominal line
          available in tooltip.
        </div>
      )}

      {/* scenario grid */}
      <div className="flex snap-x snap-mandatory gap-4 overflow-x-auto pb-1 sm:grid sm:grid-cols-2 sm:overflow-visible lg:grid-cols-3">
        {scenarios.map((s, i) => (
          <ScenarioCard
            key={s.key}
            scenario={s}
            index={i}
            selected={s.key === selectedKey}
            onSelect={onSelect}
          />
        ))}
      </div>

      {/* hero replay chart */}
      <DrawdownReplayChart
        replay={replay}
        loading={loading}
        committeeOn={committeeOn}
        onCommitteeOn={setCommitteeOn}
        playhead={playhead}
        onPlayhead={setPlayhead}
        replayKey={replayKey}
        onReplay={() => setReplayKey((k) => k + 1)}
      />

      {/* sector impact + committee actions */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <SectorImpactPanel impacts={replay?.sectorImpacts ?? []} />
        </div>
        <div className="lg:col-span-7">
          <ActionTimeline actions={replay?.committeeActions ?? []} playhead={playhead} />
        </div>
      </div>

      {/* comparison table */}
      <ComparisonTable scenarios={scenarios} selectedKey={selectedKey} onSelect={onSelect} />
    </section>
  );
}
