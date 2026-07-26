import { useMemo, useRef, useState } from "react";
import { motion, useInView } from "framer-motion";
import { Home, Baby, TrendingDown, Palmtree, GraduationCap, Coins, HelpCircle } from "lucide-react";
import type { FanPoint, LifeEvent } from "./engine";
import { HORIZON, FI_TARGET_M, AEDM } from "./engine";
import { cn } from "@/lib/utils";

const EASE = [0.22, 1, 0.36, 1] as [number, number, number, number];

export const EVENT_ICON: Record<string, typeof Home> = {
  house: Home,
  children: Baby,
  crash: TrendingDown,
  sabbatical: Palmtree,
  retirement: Coins,
  university: GraduationCap,
  custom: HelpCircle,
};

export const EVENT_COLOR: Record<string, string> = {
  house: "#C9A45C",
  children: "#4FB3A9",
  crash: "#F0655A",
  sabbatical: "#5B8DEF",
  retirement: "#3DDC97",
  university: "#8B7FD4",
  custom: "#9AA3B2",
};

export function eventIconKey(ev: LifeEvent): string {
  if (ev.name.toLowerCase().includes("university")) return "university";
  return ev.type;
}

interface FanChartProps {
  fan: FanPoint[];
  events: LifeEvent[];
  crashYear: number | null;
  fiCrossingYear: number;
  includeProperty: boolean;
  realAed: boolean;
  showCrashPaths: boolean;
  inflPct: number;
  onSelectEvent?: (id: number) => void;
  height?: number;
}

const W = 1200;
const H = 380;
const PAD = { t: 34, r: 24, b: 30, l: 64 };

export default function FanChart({
  fan,
  events,
  crashYear,
  fiCrossingYear,
  includeProperty,
  realAed,
  showCrashPaths,
  inflPct,
  onSelectEvent,
  height = H,
}: FanChartProps) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "-10% 0px" });
  const [hover, setHover] = useState<number | null>(null); // year

  const { x, y, paths, yTicks } = useMemo(() => {
    const yMax = 9.5;
    const x = (year: number) =>
      PAD.l + ((year - HORIZON.start) / (HORIZON.end - HORIZON.start)) * (W - PAD.l - PAD.r);
    // real AED toggle: deflate by inflation (2026 base)
    const deflate = (year: number) =>
      realAed ? Math.pow(1 + inflPct / 100, -(year - HORIZON.start)) : 1;
    const y = (m: number, year: number) =>
      H - PAD.b - (Math.min(m * deflate(year), yMax) / yMax) * (H - PAD.t - PAD.b);
    const seg = (key: keyof FanPoint, from = 0, to = fan.length) => {
      let d = "";
      for (let i = from; i < to && i < fan.length; i++) {
        const p = fan[i];
        d += `${i === from ? "M" : "L"}${x(p.year).toFixed(1)},${y(p[key] as number, p.year).toFixed(1)} `;
      }
      return d;
    };
    const band = (hi: keyof FanPoint, lo: keyof FanPoint) => {
      const top = seg(hi);
      let bottom = "";
      for (let i = fan.length - 1; i >= 0; i--) {
        const p = fan[i];
        bottom += `L${x(p.year).toFixed(1)},${y(p[lo] as number, p.year).toFixed(1)} `;
      }
      return `${top}${bottom}Z`;
    };
    const property = seg("p50");
    const p10 = seg("p10");
    const p50 = seg("p50");
    const p90 = seg("p90");
    const yTicks = [0, 2, 4, 6, 8];
    return { x, y, yMax, yTicks, paths: { outer: band("p90", "p10"), inner: band("p75", "p25"), p50, p10, p90, property } };
  }, [fan, realAed, inflPct]);

  const fiDeflatedY = (year: number) =>
    y(realAed ? FI_TARGET_M * Math.pow(1 + inflPct / 100, year - HORIZON.start) : FI_TARGET_M, year);

  const handleMove = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / rect.width) * W;
    const year = HORIZON.start + ((px - PAD.l) / (W - PAD.l - PAD.r)) * (HORIZON.end - HORIZON.start);
    setHover(Math.round(Math.max(HORIZON.start, Math.min(HORIZON.end, year))));
  };

  const hoverPoint = hover !== null ? fan.find((p) => p.year === hover) ?? null : null;
  const yearTicks = [2026, 2030, 2035, 2040, 2045, 2050, 2055, 2060];

  return (
    <div ref={ref} className="relative w-full overflow-x-auto">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        style={{ width: "100%", minWidth: 720, height }}
        onMouseMove={handleMove}
        onMouseLeave={() => setHover(null)}
      >
        <defs>
          <clipPath id="fm-fan-clip">
            <motion.rect
              x={0}
              y={0}
              height={H}
              initial={{ width: 0 }}
              animate={inView ? { width: W } : {}}
              transition={{ duration: 0.9, ease: EASE }}
            />
          </clipPath>
        </defs>

        {/* gridlines + y labels */}
        {yTicks.map((t) => (
          <g key={t}>
            <line x1={PAD.l} x2={W - PAD.r} y1={y(t, 2026)} y2={y(t, 2026)} stroke="#1E2531" strokeWidth={1} />
            <text x={PAD.l - 8} y={y(t, 2026) + 4} textAnchor="end" fontSize={11} className="fill-ink-500" fontFamily="'IBM Plex Mono', monospace">
              {t === 0 ? "0" : `${t}M`}
            </text>
          </g>
        ))}
        {yearTicks.map((yr) => (
          <text key={yr} x={x(yr)} y={H - 8} textAnchor="middle" fontSize={11} className="fill-ink-500" fontFamily="'IBM Plex Mono', monospace">
            {yr}
          </text>
        ))}

        <g clipPath="url(#fm-fan-clip)">
          {/* crash paths overlay: worst-decile strokes (max 12) */}
          {showCrashPaths &&
            Array.from({ length: 8 }).map((_, i) => (
              <path
                key={i}
                d={paths.p10}
                fill="none"
                stroke="#F0655A"
                strokeOpacity={0.14 - i * 0.012}
                strokeWidth={1}
                transform={`translate(0, ${i * 7})`}
              />
            ))}

          {/* p10-p90 outer band */}
          <motion.path d={paths.outer} fill="#C9A45C" fillOpacity={0.08} transition={{ duration: 0.4 }} />
          {/* p25-p75 inner band */}
          <motion.path d={paths.inner} fill="#C9A45C" fillOpacity={0.14} transition={{ duration: 0.4 }} />
          {/* property equity under-band (teal, faint) */}
          {includeProperty && (
            <motion.path
              d={`${paths.property} L${x(HORIZON.end)},${y(0, HORIZON.end)} L${x(HORIZON.start)},${y(0, HORIZON.start)} Z`}
              fill="#4FB3A9"
              fillOpacity={0.05}
              transition={{ duration: 0.4 }}
            />
          )}
          {/* p50 median line */}
          <motion.path
            d={paths.p50}
            fill="none"
            stroke="#C9A45C"
            strokeWidth={2}
            initial={{ pathLength: 0 }}
            animate={inView ? { pathLength: 1 } : {}}
            transition={{ duration: 0.9, ease: EASE }}
          />

          {/* FI target dashed line (inflation-adjusted in nominal mode) */}
          <path
            d={`M${PAD.l},${fiDeflatedY(HORIZON.start)} ${fan
              .map((p) => `L${x(p.year)},${fiDeflatedY(p.year)}`)
              .join(" ")}`}
            fill="none"
            stroke="#6B7484"
            strokeWidth={1.5}
            strokeDasharray="6 5"
          />
        </g>

        {/* event markers */}
        {events.map((ev) => {
          const key = eventIconKey(ev);
          const Icon = EVENT_ICON[key] ?? HelpCircle;
          const c = EVENT_COLOR[key] ?? "#9AA3B2";
          return (
            <g key={ev.id} className="cursor-pointer" onClick={() => onSelectEvent?.(ev.id)}>
              <line x1={x(ev.year)} x2={x(ev.year)} y1={PAD.t + 12} y2={H - PAD.b} stroke="#232A38" strokeWidth={1} />
              <circle cx={x(ev.year)} cy={PAD.t + 6} r={10} fill="#171C27" stroke={c} strokeWidth={1.2} />
              <Icon x={x(ev.year) - 5.5} y={PAD.t + 0.5} width={11} height={11} color={c} strokeWidth={1.8} />
            </g>
          );
        })}

        {/* crash notch annotation */}
        {crashYear !== null && (
          <g>
            <line x1={x(crashYear)} x2={x(crashYear)} y1={PAD.t + 12} y2={H - PAD.b} stroke="#F0655A" strokeOpacity={0.35} strokeWidth={1} />
            <text x={x(crashYear) + 6} y={y(0.5, crashYear) - 8} fontSize={10} fill="#F0655A" fontFamily="'IBM Plex Mono', monospace">
              -35% · recovery by {crashYear + 3}
            </text>
          </g>
        )}

        {/* FI crossing pill */}
        <motion.g
          initial={{ opacity: 0, scale: 0.9 }}
          animate={inView ? { opacity: 1, scale: 1 } : {}}
          transition={{ delay: 1.0, duration: 0.4, ease: EASE }}
        >
          <rect
            x={x(fiCrossingYear) - 62}
            y={fiDeflatedY(fiCrossingYear) - 30}
            width={124}
            height={22}
            rx={11}
            fill="#C9A45C"
            fillOpacity={0.16}
            stroke="#C9A45C"
            strokeWidth={1}
          />
          <text
            x={x(fiCrossingYear)}
            y={fiDeflatedY(fiCrossingYear) - 15}
            textAnchor="middle"
            fontSize={11}
            fill="#C9A45C"
            fontFamily="'IBM Plex Mono', monospace"
          >
            FI reached · {fiCrossingYear}
          </text>
        </motion.g>

        {/* crosshair */}
        {hoverPoint && (
          <g>
            <line x1={x(hoverPoint.year)} x2={x(hoverPoint.year)} y1={PAD.t} y2={H - PAD.b} stroke="#9AA3B2" strokeOpacity={0.4} strokeWidth={1} />
            <circle cx={x(hoverPoint.year)} cy={y(hoverPoint.p50, hoverPoint.year)} r={3.5} fill="#C9A45C" />
          </g>
        )}
      </svg>

      {/* tooltip */}
      {hoverPoint && (
        <div
          className="pointer-events-none absolute top-3 z-10 rounded-[10px] border border-hairline bg-ink-900/95 px-3 py-2 shadow-card"
          style={{
            left: `${Math.min(78, Math.max(4, ((hoverPoint.year - HORIZON.start) / (HORIZON.end - HORIZON.start)) * 100))}%`,
          }}
        >
          <p className="fm-mono text-[11px] text-ink-500">{hoverPoint.year}</p>
          <p className="fm-mono text-[12px] text-brass">median {AEDM(hoverPoint.p50)}</p>
          <p className="fm-mono text-[11px] text-ink-400">
            p10 {AEDM(hoverPoint.p10)} · p90 {AEDM(hoverPoint.p90)}
          </p>
          <p className={cn("mt-1 max-w-[210px] text-[11px] leading-snug text-ink-400")}>
            In {hoverPoint.year}: median household wealth {AEDM(hoverPoint.p50)} · worst-decile{" "}
            {AEDM(hoverPoint.p10)}
          </p>
        </div>
      )}
    </div>
  );
}
