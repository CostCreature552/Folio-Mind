import { useState } from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

const EASE = [0.22, 1, 0.36, 1] as [number, number, number, number];

export interface CashflowMonth {
  month: string; // "2025-10"
  forecast: boolean;
  incomeAed: number;
  expensesAed: number;
  surplusAed: number;
  savingsRatePct: number;
}

export type SeriesKey = "income" | "expenses" | "surplus" | "rate";

const AED = (n: number) => `AED ${Math.round(n).toLocaleString("en-US")}`;
const MONTH_LABEL: Record<string, string> = {
  "01": "Jan", "02": "Feb", "03": "Mar", "04": "Apr", "05": "May", "06": "Jun",
  "07": "Jul", "08": "Aug", "09": "Sep", "10": "Oct", "11": "Nov", "12": "Dec",
};

/**
 * CashflowBars (design-p4 §3.11) — 12-month income vs expenses with floating
 * surplus bars + savings-rate dashed overlay. Forecast months at 55% opacity
 * with dashed top borders. Series isolation via `active` prop.
 */
export default function CashflowBars({
  months,
  active,
}: {
  months: CashflowMonth[];
  active: SeriesKey | null;
}) {
  const H = 280;
  const PAD_T = 20;
  const PAD_B = 28;
  const plotH = H - PAD_T - PAD_B;
  const maxV = Math.max(...months.map((m) => m.incomeAed)) * 1.08;
  const y = (v: number) => PAD_T + plotH - (v / maxV) * plotH;
  const yRate = (pct: number) => PAD_T + plotH - (Math.min(pct, 40) / 40) * plotH;

  const groupW = 100 / months.length;
  const [hover, setHover] = useState<number | null>(null);

  const dim = (key: SeriesKey) => active !== null && active !== key;

  const ratePath = months
    .map((m, i) => {
      const xPct = i * groupW + groupW / 2;
      return `${i === 0 ? "M" : "L"} ${xPct} ${yRate(m.savingsRatePct)}`;
    })
    .join(" ");

  return (
    <div className="relative w-full overflow-x-auto">
      <div className="min-w-[720px]">
        <svg
          viewBox={`0 0 100 ${H}`}
          preserveAspectRatio="none"
          className="h-[280px] w-full"
          onMouseLeave={() => setHover(null)}
        >
          {/* baseline */}
          <line x1={0} x2={100} y1={PAD_T + plotH} y2={PAD_T + plotH} stroke="#1E2531" strokeWidth={0.4} vectorEffect="non-scaling-stroke" />
          {months.map((m, i) => {
            const gx = i * groupW;
            const bw = groupW * 0.26;
            const incomeX = gx + groupW * 0.16;
            const expX = gx + groupW * 0.5;
            const surplusX = gx + groupW * 0.44;
            const opacity = m.forecast ? 0.55 : 1;
            return (
              <g
                key={m.month}
                opacity={opacity}
                onMouseEnter={() => setHover(i)}
                className="cursor-pointer"
              >
                {/* hover hit area */}
                <rect x={gx} y={0} width={groupW} height={H} fill="transparent" />
                {/* income bar — household teal @ 80% */}
                <motion.rect
                  x={incomeX}
                  width={bw}
                  fill="#4FB3A9"
                  fillOpacity={dim("income") ? 0.25 * 0.8 : 0.8}
                  initial={{ y: PAD_T + plotH, height: 0 }}
                  whileInView={{ y: y(m.incomeAed), height: PAD_T + plotH - y(m.incomeAed) }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.7, delay: i * 0.03, ease: EASE }}
                />
                {/* expense bar — signal-down @ 70% */}
                <motion.rect
                  x={expX}
                  width={bw}
                  fill="#F0655A"
                  fillOpacity={dim("expenses") ? 0.25 * 0.7 : 0.7}
                  initial={{ y: PAD_T + plotH, height: 0 }}
                  whileInView={{ y: y(m.expensesAed), height: PAD_T + plotH - y(m.expensesAed) }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.7, delay: i * 0.03 + 0.02, ease: EASE }}
                />
                {/* floating surplus bar — brass */}
                <motion.rect
                  x={surplusX}
                  width={bw * 0.4}
                  fill="#C9A45C"
                  fillOpacity={dim("surplus") ? 0.25 : 1}
                  initial={{ y: y(m.expensesAed), height: 0 }}
                  whileInView={{ y: y(m.incomeAed), height: y(m.expensesAed) - y(m.incomeAed) }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.7, delay: i * 0.03 + 0.05, ease: EASE }}
                />
                {/* forecast dashed top border */}
                {m.forecast && (
                  <line
                    x1={incomeX}
                    x2={expX + bw}
                    y1={y(m.incomeAed)}
                    y2={y(m.incomeAed)}
                    stroke="#6B7484"
                    strokeWidth={0.5}
                    strokeDasharray="1.5 1"
                    vectorEffect="non-scaling-stroke"
                  />
                )}
              </g>
            );
          })}
          {/* savings-rate dashed overlay */}
          <motion.path
            d={ratePath}
            fill="none"
            stroke="#C9A45C"
            strokeWidth={0.7}
            strokeDasharray="2.5 2"
            vectorEffect="non-scaling-stroke"
            strokeOpacity={dim("rate") ? 0.25 : 1}
            initial={{ pathLength: 0 }}
            whileInView={{ pathLength: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.9, delay: 0.5, ease: EASE }}
          />
          {months.map((m, i) => (
            <circle
              key={`dot-${m.month}`}
              cx={i * groupW + groupW / 2}
              cy={yRate(m.savingsRatePct)}
              r={0.8}
              fill="#C9A45C"
              fillOpacity={dim("rate") ? 0.25 : 1}
            />
          ))}
        </svg>
        {/* month labels */}
        <div className="mt-1 flex">
          {months.map((m, i) => (
            <div key={m.month} className="flex-1 text-center fm-mono text-[10px] text-ink-500">
              {MONTH_LABEL[m.month.slice(5)] ?? m.month}
              {i === 0 || i === 11 ? ` ’${m.month.slice(2, 4)}` : ""}
            </div>
          ))}
        </div>
      </div>
      {/* hover tooltip */}
      {hover !== null && months[hover] && (
        <div
          className={cn(
            "pointer-events-none absolute top-2 rounded-[10px] border border-hairline bg-ink-800 px-3 py-2 text-[12px] shadow-card",
            hover > months.length / 2 ? "left-2" : "right-2",
          )}
        >
          <p className="fm-mono text-[11px] text-ink-500">
            {MONTH_LABEL[months[hover].month.slice(5)]} {months[hover].month.slice(0, 4)}
            {months[hover].forecast ? " · forecast" : ""}
          </p>
          <p className="mt-1 fm-mono" style={{ color: "#4FB3A9" }}>
            income {AED(months[hover].incomeAed)}
          </p>
          <p className="fm-mono text-signal-down">expenses {AED(months[hover].expensesAed)}</p>
          <p className="fm-mono text-brass">surplus {AED(months[hover].surplusAed)}</p>
          <p className="fm-mono text-ink-400">savings rate {months[hover].savingsRatePct}%</p>
        </div>
      )}
    </div>
  );
}
