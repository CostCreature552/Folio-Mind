import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, animate, motion } from "framer-motion";
import { RotateCcw } from "lucide-react";
import { cn } from "@/lib/utils";
import { EASE, fmtAed } from "@/components/portfolio/format";
import { Skeleton } from "@/components/ui/skeleton";
import type { CrisisReplay, ReplayPoint } from "./data";
import { ANNOTATIONS, PORTFOLIO_AED } from "./data";

const CRISIS_RED = "#A63A33";
const BRASS = "#C9A45C";
const VIOLET = "#8B7FD4";
const INK_500 = "#6B7484";

const W = 860;
const H = 360;
const PAD = { t: 30, r: 16, b: 34, l: 48 };
const Y_MIN = -55;
const Y_MAX = 8;

function Tween({
  value,
  decimals = 1,
  prefix = "",
  suffix = "",
  className,
}: {
  value: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  className?: string;
}) {
  const [display, setDisplay] = useState(0);
  useEffect(() => {
    const c = animate(0, value, {
      duration: 0.6,
      ease: EASE,
      onUpdate: (v) => setDisplay(v),
    });
    return () => c.stop();
  }, [value]);
  return (
    <span className={cn("tabular-nums", className)}>
      {prefix}
      {display.toLocaleString("en-US", {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
      })}
      {suffix}
    </span>
  );
}

interface DrawdownReplayChartProps {
  replay: CrisisReplay | null;
  loading: boolean;
  committeeOn: boolean;
  onCommitteeOn: (v: boolean) => void;
  playhead: number; // months (float)
  onPlayhead: (month: number) => void;
  replayKey: number; // bump to restart the sweep
  onReplay: () => void;
}

export default function DrawdownReplayChart({
  replay,
  loading,
  committeeOn,
  onCommitteeOn,
  playhead,
  onPlayhead,
  replayKey,
  onReplay,
}: DrawdownReplayChartProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const [dragging, setDragging] = useState(false);
  const [speed, setSpeed] = useState<1 | 2>(1);
  const [sweepDone, setSweepDone] = useState(false);
  const [troughPulse, setTroughPulse] = useState(false);
  const pulsedRef = useRef(false);

  const maxMonth = useMemo(
    () =>
      replay
        ? Math.max(...replay.benchmarkCurve.map((p) => p.month))
        : 15,
    [replay]
  );

  const scales = useMemo(() => {
    const x = (m: number) => PAD.l + (m / maxMonth) * (W - PAD.l - PAD.r);
    const y = (p: number) =>
      PAD.t + ((Y_MAX - p) / (Y_MAX - Y_MIN)) * (H - PAD.t - PAD.b);
    return { x, y };
  }, [maxMonth]);

  const pathFor = useCallback(
    (curve: ReplayPoint[], upToMonth?: number) => {
      if (!curve.length) return "";
      let d = `M${scales.x(curve[0].month)},${scales.y(curve[0].pct)}`;
      for (let i = 1; i < curve.length; i++) {
        const p = curve[i];
        if (upToMonth !== undefined && p.month > upToMonth) {
          // interpolate to the playhead
          const prev = curve[i - 1];
          const t = (upToMonth - prev.month) / Math.max(1, p.month - prev.month);
          if (t > 0) {
            const m = prev.month + t * (p.month - prev.month);
            const pct = prev.pct + t * (p.pct - prev.pct);
            d += ` L${scales.x(m)},${scales.y(pct)}`;
          }
          break;
        }
        d += ` L${scales.x(p.month)},${scales.y(p.pct)}`;
      }
      return d;
    },
    [scales]
  );

  const areaFor = useCallback(
    (curve: ReplayPoint[], upToMonth?: number) => {
      const line = pathFor(curve, upToMonth);
      if (!line) return "";
      const endMonth = upToMonth !== undefined ? Math.min(upToMonth, curve[curve.length - 1].month) : curve[curve.length - 1].month;
      return `${line} L${scales.x(endMonth)},${scales.y(0)} L${scales.x(0)},${scales.y(0)} Z`;
    },
    [pathFor, scales]
  );

  /* Autoplay sweep on scenario select / replay button */
  useEffect(() => {
    if (!replay) return;
    setSweepDone(false);
    pulsedRef.current = false;
    setTroughPulse(false);
    const duration = 4 / speed;
    const c = animate(0, maxMonth, {
      duration,
      ease: "linear",
      onUpdate: (v) => {
        onPlayhead(v);
        const troughMonth = Math.max(1, Math.round(replay.recoveryMonths * 0.4));
        if (!pulsedRef.current && v >= troughMonth) {
          pulsedRef.current = true;
          setTroughPulse(true);
          setTimeout(() => setTroughPulse(false), 1200);
        }
      },
      onComplete: () => setSweepDone(true),
    });
    return () => c.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [replay?.scenarioKey, replayKey, speed, maxMonth]);

  const monthFromEvent = useCallback(
    (e: React.PointerEvent) => {
      const svg = svgRef.current;
      if (!svg) return 0;
      const rect = svg.getBoundingClientRect();
      const px = ((e.clientX - rect.left) / rect.width) * W;
      const m = ((px - PAD.l) / (W - PAD.l - PAD.r)) * maxMonth;
      return Math.min(maxMonth, Math.max(0, m));
    },
    [maxMonth]
  );

  const onPointerDown = (e: React.PointerEvent) => {
    setDragging(true);
    (e.target as Element).setPointerCapture?.(e.pointerId);
    onPlayhead(monthFromEvent(e));
  };
  const onPointerMove = (e: React.PointerEvent) => {
    if (!dragging) return;
    onPlayhead(monthFromEvent(e));
  };
  const onPointerUp = (e: React.PointerEvent) => {
    if (!dragging) return;
    setDragging(false);
    onPlayhead(Math.round(monthFromEvent(e))); // snap to month on release
  };

  const playheadMonth = Math.min(playhead, maxMonth);
  const shownPortfolio = replay?.portfolioCurve ?? [];
  const shownBenchmark = replay?.benchmarkCurve ?? [];
  const shownCommittee = replay?.committeeCurve ?? [];
  const annotations = replay ? ANNOTATIONS[replay.scenarioKey] ?? [] : [];

  const troughMonth = replay ? Math.max(1, Math.round(replay.recoveryMonths * 0.4)) : 0;

  /* Stats: morph between buy&hold and committee numbers */
  const stats = replay
    ? {
        peakDD: committeeOn ? replay.committeeDrawdownPct : replay.peakDrawdownPct,
        peakLoss: (PORTFOLIO_AED * (committeeOn ? replay.committeeDrawdownPct : replay.peakDrawdownPct)) / 100,
        recovery: committeeOn ? replay.committeeRecoveryMonths : replay.recoveryMonths,
        benchDD: replay.benchmarkDrawdownPct,
        benchRecovery: Math.max(
          replay.recoveryMonths + 2,
          Math.round(replay.recoveryMonths * 2.6)
        ),
        deltaPp: replay.peakDrawdownPct - replay.committeeDrawdownPct, // 6.3 for GFC
        deltaAed:
          (PORTFOLIO_AED * (replay.peakDrawdownPct - replay.committeeDrawdownPct)) / 100,
        gold: replay.goldSleevePct,
      }
    : null;

  return (
    <div className="fm-card relative p-6">
      {/* header row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[18px] font-semibold text-ink-100">
            {replay?.name ?? "…"}
          </p>
          <p className="mt-0.5 font-mono text-[12px] text-ink-500">{replay?.period}</p>
        </div>
        <div className="flex items-center gap-2">
          {/* segmented mode toggle */}
          <div className="flex rounded-lg border border-ink-700 p-0.5 text-[12px] font-medium">
            {[
              { label: "Buy & hold", on: false },
              { label: "With committee actions", on: true },
            ].map((opt) => (
              <button
                key={opt.label}
                onClick={() => onCommitteeOn(opt.on)}
                className={cn(
                  "rounded-md px-3 py-1.5 transition-colors",
                  committeeOn === opt.on
                    ? "bg-brass text-ink-950"
                    : "text-ink-400 hover:text-ink-100"
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>
          <div className="flex rounded-lg border border-ink-700 p-0.5 text-[12px] font-medium">
            {([1, 2] as const).map((s) => (
              <button
                key={s}
                onClick={() => setSpeed(s)}
                className={cn(
                  "rounded-md px-2.5 py-1.5 font-mono transition-colors",
                  speed === s ? "bg-ink-700 text-ink-100" : "text-ink-500 hover:text-ink-100"
                )}
              >
                {s}×
              </button>
            ))}
          </div>
          <button
            onClick={onReplay}
            className="rounded-md p-2 text-ink-500 transition-colors hover:text-brass"
            title="Replay"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* chart */}
      <div className="relative mt-4">
        {loading || !replay ? (
          <div className="relative h-[360px] w-full overflow-hidden rounded-lg bg-ink-950/40">
            <Skeleton className="absolute inset-x-10 top-8 h-px" />
            <Skeleton className="absolute inset-x-10 top-1/2 h-px" />
            <Skeleton className="absolute inset-x-10 bottom-10 h-px" />
            <svg viewBox="0 0 400 240" className="absolute inset-0 m-auto h-40 w-64 opacity-60">
              <line x1="30" y1="150" x2="370" y2="150" stroke={BRASS} strokeWidth="1" opacity="0.5" />
              <path d="M185,150 L200,150 L205,120 L210,168 L215,150 L230,150" stroke={BRASS} strokeWidth="1.5" fill="none" />
              <circle cx="205" cy="150" r="3" fill={BRASS} />
            </svg>
            <p className="absolute inset-x-0 bottom-6 text-center text-[12px] text-ink-500">
              Computing replay…
            </p>
          </div>
        ) : (
          <motion.div
            key={replay.scenarioKey}
            initial={{ opacity: 0.4 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.35, ease: EASE }}
          >
            <svg
              ref={svgRef}
              viewBox={`0 0 ${W} ${H}`}
              className="w-full touch-none select-none"
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
            >
              {/* gridlines */}
              {[0, -15, -30, -45].map((g) => (
                <g key={g}>
                  <line
                    x1={PAD.l}
                    x2={W - PAD.r}
                    y1={scales.y(g)}
                    y2={scales.y(g)}
                    stroke="#1E2531"
                    strokeWidth="1"
                  />
                  <text
                    x={PAD.l - 8}
                    y={scales.y(g) + 4}
                    textAnchor="end"
                    className="fill-ink-500"
                    fontSize="11"
                    fontFamily="IBM Plex Mono, monospace"
                  >
                    {g}%
                  </text>
                </g>
              ))}
              {/* x axis months */}
              {Array.from({ length: Math.floor(maxMonth / 3) + 1 }, (_, i) => i * 3).map((m) => (
                <text
                  key={m}
                  x={scales.x(m)}
                  y={H - 12}
                  textAnchor="middle"
                  className="fill-ink-500"
                  fontSize="11"
                  fontFamily="IBM Plex Mono, monospace"
                >
                  {m}
                </text>
              ))}
              <text
                x={W - PAD.r}
                y={H - 12}
                textAnchor="end"
                fontSize="10"
                className="fill-ink-500"
              >
                months
              </text>

              {/* benchmark (SPX) */}
              <path
                d={pathFor(shownBenchmark, playheadMonth)}
                fill="none"
                stroke={INK_500}
                strokeWidth="1.5"
                strokeDasharray="5 4"
              />
              {/* portfolio fill + line */}
              <path d={areaFor(shownPortfolio, playheadMonth)} fill={CRISIS_RED} opacity={0.15} />
              <path
                d={pathFor(shownPortfolio, playheadMonth)}
                fill="none"
                stroke={CRISIS_RED}
                strokeWidth="2.5"
                strokeLinejoin="round"
              />
              {/* committee line */}
              <AnimatePresence>
                {committeeOn && (
                  <motion.path
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.6, ease: EASE }}
                    d={pathFor(shownCommittee, playheadMonth)}
                    fill="none"
                    stroke={BRASS}
                    strokeWidth="2"
                    strokeLinejoin="round"
                  />
                )}
              </AnimatePresence>

              {/* recovery marker (violet) */}
              {playheadMonth >= replay.recoveryMonths && (
                <g>
                  <line
                    x1={scales.x(replay.recoveryMonths)}
                    x2={scales.x(replay.recoveryMonths)}
                    y1={PAD.t}
                    y2={H - PAD.b}
                    stroke={VIOLET}
                    strokeWidth="1"
                    strokeDasharray="3 3"
                    opacity="0.8"
                  />
                  <rect
                    x={scales.x(replay.recoveryMonths) - 52}
                    y={PAD.t - 22}
                    width="118"
                    height="16"
                    rx="8"
                    fill="rgba(139,127,212,0.12)"
                    stroke="rgba(139,127,212,0.4)"
                    strokeWidth="1"
                  />
                  <text
                    x={scales.x(replay.recoveryMonths) + 7}
                    y={PAD.t - 10}
                    fontSize="10"
                    fill={VIOLET}
                    textAnchor="middle"
                    transform={`translate(0,0)`}
                  >
                    {`Recovered · month ${replay.recoveryMonths}`}
                  </text>
                </g>
              )}

              {/* trough pulse */}
              {troughPulse && (
                <circle
                  cx={scales.x(troughMonth)}
                  cy={scales.y(replay.peakDrawdownPct)}
                  r="6"
                  fill="none"
                  stroke={CRISIS_RED}
                  strokeWidth="2"
                >
                  <animate attributeName="r" from="6" to="22" dur="0.9s" repeatCount="1" />
                  <animate attributeName="opacity" from="0.9" to="0" dur="0.9s" repeatCount="1" />
                </circle>
              )}

              {/* annotations */}
              {annotations.map((a) =>
                playheadMonth >= a.month ? (
                  <g key={a.label} opacity={sweepDone || playheadMonth >= a.month ? 1 : 0}>
                    <line
                      x1={scales.x(a.month)}
                      x2={scales.x(a.month)}
                      y1={PAD.t + 4}
                      y2={H - PAD.b}
                      stroke="#232A38"
                      strokeWidth="1"
                      strokeDasharray="2 3"
                    />
                    <text
                      x={scales.x(a.month) + 4}
                      y={PAD.t + 14}
                      fontSize="10"
                      className="fill-ink-400"
                    >
                      {a.label}
                    </text>
                  </g>
                ) : null
              )}

              {/* playhead */}
              <line
                x1={scales.x(playheadMonth)}
                x2={scales.x(playheadMonth)}
                y1={PAD.t - 6}
                y2={H - PAD.b}
                stroke={BRASS}
                strokeWidth="1.5"
              />
              <circle
                cx={scales.x(playheadMonth)}
                cy={PAD.t - 10}
                r="6"
                fill={BRASS}
                stroke="#0B0E14"
                strokeWidth="2"
                style={{ cursor: "grab" }}
              />
              {/* playhead tooltip */}
              {(() => {
                const val = (curve: ReplayPoint[]) => {
                  for (let i = curve.length - 1; i >= 0; i--) {
                    if (curve[i].month <= Math.round(playheadMonth)) return curve[i].pct;
                  }
                  return 0;
                };
                const pv = val(shownPortfolio);
                const bv = val(shownBenchmark);
                const gap = pv - bv;
                const tx = Math.min(Math.max(scales.x(playheadMonth), 150), W - 150);
                return (
                  <g transform={`translate(${tx},${H - PAD.b + 26})`}>
                    <text textAnchor="middle" fontSize="11" fontFamily="IBM Plex Mono, monospace">
                      <tspan className="fill-ink-400">{`mo ${Math.round(playheadMonth)}  `}</tspan>
                      <tspan fill={CRISIS_RED}>{`Portfolio ${pv.toFixed(1)}%  `}</tspan>
                      <tspan className="fill-ink-400">{`SPX ${bv.toFixed(1)}%  `}</tspan>
                      <tspan fill={gap >= 0 ? "#3DDC97" : "#F0655A"}>
                        {`${gap >= 0 ? "+" : "−"}${Math.abs(gap).toFixed(1)}pp ${gap >= 0 ? "better" : "worse"}`}
                      </tspan>
                    </text>
                  </g>
                );
              })()}
            </svg>
          </motion.div>
        )}
      </div>

      {/* stats row */}
      {stats && (
        <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4">
          <div>
            <p className="font-mono text-[24px] leading-none" style={{ color: "#F0655A" }}>
              <Tween value={stats.peakDD} suffix="%" />
            </p>
            <p className="mt-1.5 text-[11px] uppercase tracking-[0.1em] text-ink-500">
              Peak drawdown
            </p>
            <p className="mt-0.5 text-[11px] text-signal-up">
              vs SPX {stats.benchDD.toFixed(1)}% · +{(stats.benchDD - stats.peakDD).toFixed(1)}pp
              better
            </p>
            <AnimatePresence>
              {committeeOn && (
                <motion.p
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="mt-1 inline-block rounded-md border border-signal-up/30 bg-signal-up/10 px-1.5 py-0.5 text-[10px] text-signal-up"
                >
                  committee actions would have saved {stats.deltaPp.toFixed(1)}pp ≈ AED{" "}
                  {fmtAed(stats.deltaAed)}
                </motion.p>
              )}
            </AnimatePresence>
          </div>
          <div>
            <p className="font-mono text-[24px] leading-none" style={{ color: "#F0655A" }}>
              −AED <Tween value={Math.abs(stats.peakLoss)} decimals={0} />
            </p>
            <p className="mt-1.5 text-[11px] uppercase tracking-[0.1em] text-ink-500">
              Peak loss
            </p>
            <p className="mt-0.5 text-[11px] text-ink-500">portfolio value at trough</p>
          </div>
          <div>
            <p className="font-mono text-[24px] leading-none text-brass">
              <Tween value={stats.recovery} decimals={0} suffix=" mo" />
            </p>
            <p className="mt-1.5 text-[11px] uppercase tracking-[0.1em] text-ink-500">Recovery</p>
            <p className="mt-0.5 text-[11px] text-ink-500">SPX: {stats.benchRecovery} mo</p>
          </div>
          <div>
            <p className="font-mono text-[24px] leading-none text-signal-up">
              {stats.gold !== null ? (
                <Tween value={stats.gold} prefix="+" suffix="%" />
              ) : (
                "—"
              )}
            </p>
            <p className="mt-1.5 text-[11px] uppercase tracking-[0.1em] text-ink-500">
              Gold sleeve
            </p>
            <p className="mt-0.5 text-[11px] text-ink-500">your dampener</p>
          </div>
        </div>
      )}
    </div>
  );
}
