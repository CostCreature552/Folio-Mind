import { useEffect, useRef } from "react";
import { motion, useInView, useMotionValue, useSpring, useTransform } from "framer-motion";

/** Horizontal 0–10 risk gauge with needle, policy band (green) and red zone. */
export default function RiskGauge({ value, band }: { value: number; band: [number, number] }) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "-15% 0px" });
  const mv = useMotionValue(0);
  const spring = useSpring(mv, { stiffness: 60, damping: 14 });

  useEffect(() => {
    if (inView) mv.set(value);
  }, [inView, value, mv]);

  const width = 720;
  const height = 120;
  const pad = 24;
  const cx = (v: number) => pad + (v / 10) * (width - pad * 2);
  const baseY = 96;

  const needleX = useTransform(spring, (v) => cx(Math.max(0, Math.min(10, v))));
  const readout = useTransform(spring, (v) => v.toFixed(1));

  return (
    <div ref={ref} className="fm-card p-6">
      <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <p className="fm-eyebrow">Portfolio risk score</p>
          <div className="mt-2 flex items-baseline gap-2">
            <motion.span className="font-mono text-[44px] leading-none tabular-nums text-brass">
              {readout}
            </motion.span>
            <span className="font-mono text-[18px] text-ink-500">/10</span>
          </div>
          <p className="mt-2 text-[13px] text-ink-400">
            Moderate-High · within your {band[0]}–{band[1]} policy band
          </p>
        </div>
        <div className="w-full max-w-[720px]">
          <svg viewBox={`0 0 ${width} ${height}`} className="w-full">
            {/* track */}
            <line x1={pad} x2={width - pad} y1={baseY} y2={baseY} stroke="#232A38" strokeWidth={10} strokeLinecap="round" />
            {/* green policy band */}
            <line
              x1={cx(band[0])}
              x2={cx(band[1])}
              y1={baseY}
              y2={baseY}
              stroke="#3DDC97"
              strokeOpacity={0.35}
              strokeWidth={10}
            />
            {/* red zone */}
            <line
              x1={cx(8)}
              x2={cx(10)}
              y1={baseY}
              y2={baseY}
              stroke="#F0655A"
              strokeOpacity={0.45}
              strokeWidth={10}
            />
            {/* ticks */}
            {Array.from({ length: 11 }, (_, i) => (
              <g key={i}>
                <line x1={cx(i)} x2={cx(i)} y1={baseY - 12} y2={baseY - 8} stroke="#6B7484" strokeWidth={1} />
                <text
                  x={cx(i)}
                  y={baseY + 20}
                  textAnchor="middle"
                  fill="#6B7484"
                  fontSize={10}
                  fontFamily="IBM Plex Mono"
                >
                  {i}
                </text>
              </g>
            ))}
            {/* needle */}
            <motion.g style={{ x: needleX }}>
              <line x1={0} x2={0} y1={baseY - 46} y2={baseY - 4} stroke="#C9A45C" strokeWidth={3} strokeLinecap="round" />
              <circle cx={0} cy={baseY} r={5} fill="#C9A45C" />
              <text
                x={0}
                y={baseY - 56}
                textAnchor="middle"
                fill="#C9A45C"
                fontSize={13}
                fontFamily="IBM Plex Mono"
                fontWeight={600}
              >
                ▲
              </text>
            </motion.g>
            {/* band labels */}
            <text x={cx((band[0] + band[1]) / 2)} y={baseY - 18} textAnchor="middle" fill="#3DDC97" fontSize={10} fontFamily="Inter">
              your band
            </text>
            <text x={cx(9)} y={baseY - 18} textAnchor="middle" fill="#F0655A" fontSize={10} fontFamily="Inter">
              aggressive
            </text>
          </svg>
        </div>
      </div>
    </div>
  );
}
