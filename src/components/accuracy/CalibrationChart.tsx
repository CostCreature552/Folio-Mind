import { useRef, useState } from "react";
import { motion, useInView } from "framer-motion";
import { cn } from "@/lib/utils";
import type { CalibrationBucketLike } from "./fallback";

const W = 640;
const H = 280;
const PAD = { l: 40, r: 20, t: 16, b: 34 };
const IW = W - PAD.l - PAD.r;
const IH = H - PAD.t - PAD.b;

const x = (predicted: number) => PAD.l + (predicted / 100) * IW;
const y = (realized: number) => PAD.t + (1 - realized / 100) * IH;

/** Predicted confidence (x) vs realized accuracy (y), dashed perfect-calibration diagonal. */
export default function CalibrationChart({ buckets }: { buckets: CalibrationBucketLike[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "-15% 0px" });
  const [hover, setHover] = useState<number | null>(null);

  const pts = buckets.filter((b) => b.n > 0);
  const path = pts.map((b, i) => `${i === 0 ? "M" : "L"}${x(b.predicted)},${y(b.realized)}`).join(" ");

  return (
    <div ref={ref} className="relative w-full">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" style={{ height: 280 }}>
        {/* gridlines */}
        {[0, 25, 50, 75, 100].map((g) => (
          <g key={g}>
            <line x1={x(0)} x2={x(100)} y1={y(g)} y2={y(g)} stroke="#1E2531" strokeWidth={1} />
            <text x={x(0) - 8} y={y(g) + 3} textAnchor="end" fontSize={10} fill="#6B7484" fontFamily="'IBM Plex Mono', monospace">
              {g}
            </text>
          </g>
        ))}
        {/* perfect-calibration diagonal */}
        <motion.line
          x1={x(0)}
          y1={y(0)}
          x2={x(100)}
          y2={y(100)}
          stroke="#6B7484"
          strokeWidth={1}
          strokeDasharray="5 5"
          initial={{ opacity: 0 }}
          animate={inView ? { opacity: 0.7 } : {}}
          transition={{ duration: 0.3 }}
        />
        {/* realized curve */}
        <motion.path
          d={path}
          fill="none"
          stroke="#C9A45C"
          strokeWidth={2}
          initial={{ pathLength: 0 }}
          animate={inView ? { pathLength: 1 } : {}}
          transition={{ duration: 0.9, ease: "easeInOut", delay: 0.2 }}
        />
        {/* bucket dots */}
        {pts.map((b, i) => {
          const r = 5 + Math.min(8, b.n * 0.35);
          const over = b.predicted > b.realized;
          return (
            <g key={b.band}>
              {over && (
                <motion.circle
                  cx={x(b.predicted)}
                  cy={y(b.realized)}
                  r={r + 7}
                  fill="#F0655A"
                  initial={{ opacity: 0 }}
                  animate={inView ? { opacity: 0.14 } : {}}
                  transition={{ duration: 0.5, delay: 0.9 + i * 0.06 }}
                />
              )}
              <motion.circle
                cx={x(b.predicted)}
                cy={y(b.realized)}
                r={r}
                fill="#C9A45C"
                stroke="#0B0E14"
                strokeWidth={2}
                initial={{ scale: 0, opacity: 0 }}
                animate={inView ? { scale: 1, opacity: 1 } : {}}
                transition={{ duration: 0.25, delay: 0.4 + i * 0.06 }}
                style={{ transformOrigin: `${x(b.predicted)}px ${y(b.realized)}px`, cursor: "pointer" }}
                onMouseEnter={() => setHover(i)}
                onMouseLeave={() => setHover(null)}
              />
              <text
                x={x(b.predicted)}
                y={PAD.t + IH + 16}
                textAnchor="middle"
                fontSize={10}
                fill="#6B7484"
                fontFamily="'IBM Plex Mono', monospace"
              >
                {b.band}
              </text>
              <text
                x={x(b.predicted)}
                y={y(b.realized) + r + 13}
                textAnchor="middle"
                fontSize={10}
                fill="#6B7484"
                fontFamily="'IBM Plex Mono', monospace"
              >
                n={b.n}
              </text>
            </g>
          );
        })}
      </svg>

      {/* hover tooltip */}
      {hover != null && pts[hover] && (
        <div
          className="pointer-events-none absolute rounded-lg border border-ink-700 bg-ink-800 px-3 py-1.5 font-mono text-[11px] tabular-nums text-ink-100 shadow-lg"
          style={{
            left: `${(x(pts[hover].predicted) / W) * 100}%`,
            top: `${(y(pts[hover].realized) / H) * 100 - 14}%`,
            transform: "translate(-50%, -100%)",
          }}
        >
          Predicted {pts[hover].predicted}% → Realized {pts[hover].realized}% (n={pts[hover].n})
        </div>
      )}

      {/* annotation chip on the 70–80 band */}
      <div className="mt-1 flex justify-center">
        <span
          className={cn(
            "rounded-full border border-signal-down/30 bg-signal-down/5 px-3 py-1 text-[11px] text-signal-down"
          )}
        >
          Predicted 78% → realized 74% (n=19) — over-confident band
        </span>
      </div>
    </div>
  );
}
