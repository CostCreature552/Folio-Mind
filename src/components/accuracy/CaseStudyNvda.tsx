import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { motion, useInView } from "framer-motion";
import VerdictBadge from "./VerdictBadge";

const EASE = [0.22, 1, 0.36, 1] as [number, number, number, number];

/* Synthetic 6-month NVDA path: flat pre-rec, then −18% slide. */
const PRICES = [100, 102, 101, 103, 102, 101, 99, 97, 95, 93, 90, 87, 85, 83, 82];
const REC_IDX = 5; // reduce recommendation issued here
const W = 420;
const H = 220;
const PAD = { l: 8, r: 8, t: 12, b: 22 };
const MIN = 78;
const MAX = 106;

const px = (i: number) => PAD.l + (i / (PRICES.length - 1)) * (W - PAD.l - PAD.r);
const py = (v: number) => PAD.t + (1 - (v - MIN) / (MAX - MIN)) * (H - PAD.t - PAD.b);

function NvdaChart() {
  const ref = useRef<SVGSVGElement>(null);
  const inView = useInView(ref, { once: true, margin: "-15% 0px" });
  const path = PRICES.map((p, i) => `${i === 0 ? "M" : "L"}${px(i)},${py(p)}`).join(" ");
  const dropArea = `${PRICES.slice(REC_IDX).map((p, i) => `${i === 0 ? "M" : "L"}${px(REC_IDX + i)},${py(p)}`).join(" ")} L${px(PRICES.length - 1)},${py(MIN)} L${px(REC_IDX)},${py(MIN)} Z`;
  const protectedY = py(PRICES[REC_IDX] * 0.965); // dashed "if 30% had been sold" blended line

  return (
    <svg ref={ref} viewBox={`0 0 ${W} ${H}`} className="w-full" style={{ height: 220 }}>
      {/* red shaded post-recommendation region */}
      <motion.path
        d={dropArea}
        fill="#F0655A"
        initial={{ opacity: 0 }}
        animate={inView ? { opacity: 0.12 } : {}}
        transition={{ duration: 0.5, delay: 1.0 }}
      />
      {/* protected price (dashed) */}
      <motion.line
        x1={px(REC_IDX)}
        x2={px(PRICES.length - 1)}
        y1={protectedY}
        y2={protectedY}
        stroke="#C9A45C"
        strokeWidth={1.25}
        strokeDasharray="4 4"
        initial={{ opacity: 0 }}
        animate={inView ? { opacity: 0.9 } : {}}
        transition={{ duration: 0.4, delay: 1.2 }}
      />
      {/* price line */}
      <motion.path
        d={path}
        fill="none"
        stroke="#6B7484"
        strokeWidth={2}
        initial={{ pathLength: 0 }}
        animate={inView ? { pathLength: 1 } : {}}
        transition={{ duration: 0.9, ease: "easeInOut" }}
      />
      {/* recommendation marker */}
      <motion.g initial={{ opacity: 0 }} animate={inView ? { opacity: 1 } : {}} transition={{ duration: 0.4, delay: 0.6 }}>
        <line x1={px(REC_IDX)} x2={px(REC_IDX)} y1={PAD.t} y2={H - PAD.b} stroke="#C9A45C" strokeWidth={1.5} />
        <circle cx={px(REC_IDX)} cy={py(PRICES[REC_IDX])} r={4} fill="#C9A45C" />
      </motion.g>
      <text x={px(REC_IDX) + 6} y={PAD.t + 10} fontSize={10} fill="#C9A45C" fontFamily="'IBM Plex Mono', monospace">
        reduce rec issued
      </text>
      <text x={px(PRICES.length - 1) - 4} y={py(PRICES[PRICES.length - 1]) + 16} textAnchor="end" fontSize={11} fill="#F0655A" fontFamily="'IBM Plex Mono', monospace">
        −18% over 6M
      </text>
      <text x={px(PRICES.length - 1) - 4} y={protectedY - 5} textAnchor="end" fontSize={9.5} fill="#C9A45C" fontFamily="'IBM Plex Mono', monospace">
        if 30% sold
      </text>
      <text x={PAD.l} y={H - 6} fontSize={10} fill="#6B7484" fontFamily="'IBM Plex Mono', monospace">
        Mar 2025
      </text>
      <text x={W - PAD.r} y={H - 6} textAnchor="end" fontSize={10} fill="#6B7484" fontFamily="'IBM Plex Mono', monospace">
        Sep 2025
      </text>
    </svg>
  );
}

/** Count-down from 0 to −9,400 (1s) for the opportunity cost figure. */
function CostFigure() {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "-10% 0px" });
  const [v, setV] = useState(0);
  useEffect(() => {
    if (!inView) return;
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / 1000);
      setV(Math.round((1 - Math.pow(1 - t, 3)) * 9400));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [inView]);
  return (
    <span ref={ref} className="font-mono text-[20px] font-medium tabular-nums text-signal-down">
      AED {v.toLocaleString("en-US")}
    </span>
  );
}

/** NVDA missed-call case study — the failure showcase (red left rail). */
export default function CaseStudyNvda() {
  const headline = "The committee said reduce NVDA. You didn't. NVDA fell 18%.";
  return (
    <motion.section
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-15%" }}
      transition={{ duration: 0.5, ease: EASE }}
      className="fm-card relative overflow-hidden p-6 pl-7 lg:p-8 lg:pl-9"
    >
      {/* red left rail */}
      <motion.span
        className="absolute inset-y-0 left-0 w-[2px] bg-signal-down"
        initial={{ scaleY: 0 }}
        whileInView={{ scaleY: 1 }}
        viewport={{ once: true }}
        transition={{ duration: 0.4, ease: EASE }}
        style={{ transformOrigin: "top" }}
        aria-hidden
      />

      <div className="grid gap-8 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <div className="flex items-center gap-3">
            <VerdictBadge verdict="MISSED-CALL" />
            <span className="font-mono text-[12px] tabular-nums text-ink-500">March 2025</span>
          </div>
          <h3 className="mt-4 text-[18px] font-semibold leading-snug text-ink-100">
            {headline.split(" ").map((w, i) => (
              <motion.span
                key={i}
                className="inline-block"
                initial={{ opacity: 0, y: 6 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.3, delay: i * 0.03 }}
              >
                {w}&nbsp;
              </motion.span>
            ))}
          </h3>

          <div className="mt-5 space-y-4 text-[14px] leading-relaxed text-ink-400">
            <p>
              <span className="font-medium text-ink-100">What was recommended:</span> reduce NVDA by 30% —
              score 34 (avoid), driven by valuation percentile 96 and an insider-selling cluster.
            </p>
            <p>
              <span className="font-medium text-ink-100">What happened:</span> the position was held; NVDA
              fell 18% over the following 6 months. Opportunity cost ≈ <CostFigure />.
            </p>
            <p>
              <span className="font-medium text-ink-100">What changed:</span> this event is now a twin memory
              ("ignored reduce-rec, March") — it raised 'panics during corrections' confidence and triggered
              the adherence-aware sizing rule on all future reduce recommendations.
            </p>
          </div>

          <Link
            to="/memory"
            className="mt-5 inline-block text-[13px] font-medium text-[#8B7FD4] transition-colors hover:text-[#A79BE3]"
          >
            View in Memory →
          </Link>
        </div>

        <div className="lg:col-span-5">
          <div className="rounded-xl border border-hairline bg-ink-800/40 p-4">
            <p className="mb-2 font-mono text-[11px] uppercase tracking-[0.12em] text-ink-500">NVDA · 6 months</p>
            <NvdaChart />
          </div>
        </div>
      </div>
    </motion.section>
  );
}
