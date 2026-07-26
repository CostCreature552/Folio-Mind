import { useRef } from "react";
import { motion, useInView } from "framer-motion";
import { EASE } from "./format";

export interface ExposureDatum {
  key: string;
  pct: number;
}

function BarPanel({
  title,
  data,
  policyLinePct,
}: {
  title: string;
  data: ExposureDatum[];
  policyLinePct?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "-10% 0px" });
  const max = Math.max(...data.map((d) => d.pct), policyLinePct ?? 0, 1);

  return (
    <div ref={ref} className="fm-card p-5">
      <p className="fm-eyebrow mb-4">{title}</p>
      <div className="space-y-3">
        {data.map((d, i) => (
          <div key={d.key}>
            <div className="mb-1 flex items-baseline justify-between text-[13px]">
              <span className="text-ink-400">{d.key}</span>
              <span className="font-mono tabular-nums text-ink-100">{d.pct}%</span>
            </div>
            <div className="relative h-2 overflow-visible rounded-full bg-ink-800">
              <motion.div
                className="h-2 rounded-full"
                style={{
                  background:
                    policyLinePct && d.pct > policyLinePct ? "#F0655A" : "#C9A45C",
                }}
                initial={{ width: 0 }}
                animate={inView ? { width: `${(d.pct / max) * 100}%` } : {}}
                transition={{ duration: 0.8, delay: i * 0.06, ease: EASE }}
              />
              {policyLinePct && (
                <motion.span
                  className="absolute -top-1 h-4 border-l border-dashed border-signal-down/70"
                  style={{ left: `${(policyLinePct / max) * 100}%` }}
                  initial={{ opacity: 0 }}
                  animate={inView ? { opacity: 1 } : {}}
                  transition={{ duration: 0.2, delay: 0.9 }}
                />
              )}
            </div>
          </div>
        ))}
      </div>
      {policyLinePct && (
        <p className="mt-4 text-[12px] text-ink-500">
          Dashed line = {policyLinePct}% policy limit
        </p>
      )}
    </div>
  );
}

export default function ExposurePanels({
  bySector,
  byCountry,
  byCurrency,
}: {
  bySector: ExposureDatum[];
  byCountry: ExposureDatum[];
  byCurrency: ExposureDatum[];
}) {
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
      <BarPanel title="Sector" data={bySector} policyLinePct={25} />
      <BarPanel title="Country / Region" data={byCountry} />
      <BarPanel title="Currency" data={byCurrency} />
    </div>
  );
}
