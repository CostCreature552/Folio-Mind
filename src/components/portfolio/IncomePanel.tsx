import { useEffect, useRef, useState } from "react";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Cell } from "recharts";
import { motion, useInView } from "framer-motion";
import { EASE, fmtAed } from "./format";

const MONTHS = ["Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec", "Jan", "Feb", "Mar", "Apr", "May"];
const DIVIDENDS = [420, 380, 510, 460, 590, 430, 720, 480, 520, 610, 560, 660];

const UPCOMING = [
  { ticker: "MSFT", date: "21 May", amount: 148 },
  { ticker: "AAPL", date: "29 May", amount: 96 },
  { ticker: "VOO", date: "28 Jun", amount: 412 },
  { ticker: "GLD", date: "—", amount: 0 },
];

function CountUp({ value }: { value: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "-10% 0px" });
  const [v, setV] = useState(0);
  useEffect(() => {
    if (!inView) return;
    const t0 = performance.now();
    let raf = 0;
    const tick = (t: number) => {
      const p = Math.min(1, (t - t0) / 800);
      setV(Math.round(value * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [inView, value]);
  return (
    <span ref={ref} className="tabular-nums">
      {fmtAed(v)}
    </span>
  );
}

export default function IncomePanel() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "-10% 0px" });
  const data = MONTHS.map((m, i) => ({ month: m, amount: DIVIDENDS[i] }));

  return (
    <div ref={ref} className="space-y-4">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {[
          { label: "TTM dividends", value: <>AED <CountUp value={6840} /></> },
          { label: "Portfolio yield", value: <span className="tabular-nums">1.9%</span> },
          {
            label: "Next payment",
            value: <span className="tabular-nums">MSFT · AED 148 · 21 May</span>,
          },
        ].map((c, i) => (
          <motion.div
            key={c.label}
            initial={{ opacity: 0, y: 16 }}
            animate={inView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.5, delay: i * 0.06, ease: EASE }}
            className="fm-card p-5"
          >
            <p className="fm-eyebrow">{c.label}</p>
            <p className="mt-2 font-mono text-[24px] text-ink-100">{c.value}</p>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="fm-card p-5 lg:col-span-2">
          <p className="fm-eyebrow mb-4">Dividends — last 12 months</p>
          <div className="h-[240px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data} margin={{ top: 4, right: 4, bottom: 0, left: 4 }}>
                <XAxis
                  dataKey="month"
                  tick={{ fill: "#6B7484", fontSize: 11, fontFamily: "IBM Plex Mono" }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: "#6B7484", fontSize: 11, fontFamily: "IBM Plex Mono" }}
                  axisLine={false}
                  tickLine={false}
                  width={48}
                />
                <Tooltip
                  cursor={{ fill: "rgba(255,255,255,0.03)" }}
                  content={({ active, payload, label }) =>
                    active && payload?.length ? (
                      <div className="rounded-lg border border-ink-700 bg-ink-900 px-3 py-2 font-mono text-[12px] tabular-nums text-ink-100">
                        {label}: AED {fmtAed(Number(payload[0].value))}
                      </div>
                    ) : null
                  }
                />
                <Bar dataKey="amount" radius={[3, 3, 0, 0]} isAnimationActive animationDuration={800}>
                  {data.map((_, i) => (
                    <Cell key={i} fill="#C9A45C" fillOpacity={0.55 + (i / data.length) * 0.45} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="fm-card p-5">
          <p className="fm-eyebrow mb-4">Upcoming payments</p>
          <ul className="divide-y divide-hairline">
            {UPCOMING.map((u) => (
              <li key={u.ticker} className="flex items-center justify-between py-2.5 text-[13px]">
                <span className="font-mono font-medium text-ink-100">{u.ticker}</span>
                <span className="text-ink-500">{u.date}</span>
                <span className="font-mono tabular-nums text-brass">
                  {u.amount > 0 ? `AED ${u.amount}` : "—"}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
