import { Link } from "react-router";
import type { WhyNotReasonLike } from "./fallback";

const BLUE = "#5B8DEF";
const BRASS = "#C9A45C";
const RED = "#F0655A";
const AMBER = "#E8B64C";
const INK500 = "#6B7484";

function num(v: unknown, fallback = 0): number {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

/** Sector donut with the ticker sector slice highlighted + threshold marker. */
function ConcentrationVisual({ ev }: { ev: Record<string, unknown> }) {
  const exposure = num(ev.exposure_pct, 34);
  const limit = num(ev.limit_pct, 25);
  const sector = String(ev.sector ?? "Sector");
  const r = 34;
  const c = 2 * Math.PI * r;
  const frac = exposure / 100;
  return (
    <div className="flex items-center gap-4">
      <svg width={84} height={84} className="-rotate-90">
        <circle cx={42} cy={42} r={r} fill="none" stroke="#232A38" strokeWidth={10} />
        <circle
          cx={42}
          cy={42}
          r={r}
          fill="none"
          stroke={AMBER}
          strokeWidth={10}
          strokeDasharray={`${c * frac} ${c * (1 - frac)}`}
        />
        {/* threshold marker at limit% */}
        <circle
          cx={42 + r * Math.cos((limit / 100) * 2 * Math.PI)}
          cy={42 + r * Math.sin((limit / 100) * 2 * Math.PI)}
          r={4}
          fill={RED}
          className="rotate-90"
          style={{ transformOrigin: "42px 42px" }}
        />
      </svg>
      <div className="space-y-1 text-[12px]">
        <p className="text-ink-100">
          {sector}: <span className="font-mono tabular-nums text-amber">{exposure}%</span>
        </p>
        <p className="text-ink-500">
          Limit <span className="font-mono tabular-nums text-signal-down">{limit}%</span> (red pin)
        </p>
        <p className="font-mono text-[11px] tabular-nums text-signal-down">+{(exposure - limit).toFixed(0)}pp over</p>
      </div>
    </div>
  );
}

/** Side-by-side score bars: alternative (brass) vs queried ticker (grey). */
function AlternativeVisual({ ev }: { ev: Record<string, unknown> }) {
  const alt = String(ev.alternative_ticker ?? "MSFT");
  const altScore = num(ev.alternative_score, 78);
  const tick = String(ev.ticker ?? "TSLA");
  const tickScore = num(ev.ticker_score, 41);
  return (
    <div className="space-y-2.5">
      {[
        { label: alt, score: altScore, color: BRASS },
        { label: tick, score: tickScore, color: INK500 },
      ].map((b) => (
        <div key={b.label}>
          <div className="mb-1 flex justify-between font-mono text-[11px] tabular-nums">
            <span className="text-ink-400">{b.label}</span>
            <span style={{ color: b.color }}>{b.score}</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-ink-700">
            <div className="h-full rounded-full" style={{ width: `${b.score}%`, background: b.color }} />
          </div>
        </div>
      ))}
      <p className="pt-1 text-[11px] text-ink-500">
        Gap driven by <span className="text-ink-100">valuation</span> and <span className="text-ink-100">momentum</span> components.
      </p>
    </div>
  );
}

/** Historical P/E percentile band with current point pinned. */
function ValuationVisual({ ev }: { ev: Record<string, unknown> }) {
  const pct = num(ev.pe_percentile, 96);
  const pe = num(ev.forward_pe, 58);
  return (
    <div>
      <div className="relative mt-3 h-2.5 rounded-full" style={{ background: "linear-gradient(90deg,#3DDC97,#E8B64C,#F0655A)" }}>
        <span
          className="absolute -top-1.5 h-5 w-[3px] rounded bg-ink-100"
          style={{ left: `calc(${pct}% - 1.5px)` }}
        />
      </div>
      <div className="mt-2 flex justify-between font-mono text-[10px] tabular-nums text-ink-500">
        <span>0th</span>
        <span>50th</span>
        <span>100th pct</span>
      </div>
      <p className="mt-2 text-[12px] text-ink-400">
        Forward P/E <span className="font-mono tabular-nums text-ink-100">{pe}×</span> —{" "}
        <span className="font-mono tabular-nums text-amber">{pct}th percentile</span> of its own history.
      </p>
    </div>
  );
}

/** Macro regime card with favored sectors tagged. */
function MacroVisual({ ev }: { ev: Record<string, unknown> }) {
  const regime = String(ev.regime ?? "risk-selective");
  const favored = Array.isArray(ev.favored_sectors) ? (ev.favored_sectors as string[]) : ["Healthcare", "EM value"];
  return (
    <div className="space-y-2.5">
      <div className="flex items-center gap-2">
        <span className="rounded-md border px-2 py-0.5 font-mono text-[11px] tabular-nums" style={{ borderColor: `${BLUE}66`, color: BLUE }}>
          regime: {regime}
        </span>
      </div>
      <p className="text-[12px] text-ink-400">Favoured this cycle (rate path + credit spreads):</p>
      <div className="flex flex-wrap gap-1.5">
        {favored.map((s) => (
          <span key={s} className="rounded-full border border-signal-up/30 bg-signal-up/5 px-2.5 py-0.5 text-[11px] text-signal-up">
            {s}
          </span>
        ))}
      </div>
      <p className="text-[11px] text-ink-500">Same data that powers the Daily Brief macro section.</p>
    </div>
  );
}

/** Efficient-frontier mini: portfolio point (brass) vs ticker point (red). */
function RiskVisual({ ev }: { ev: Record<string, unknown> }) {
  const tickSharpe = num(ev.ticker_sharpe, 0.31);
  const portSharpe = num(ev.portfolio_sharpe, 1.34);
  return (
    <div>
      <svg width={240} height={120}>
        <path d="M20,100 Q120,20 220,30" fill="none" stroke="#232A38" strokeWidth={1.5} strokeDasharray="4 4" />
        {/* portfolio */}
        <circle cx={170} cy={34} r={5} fill={BRASS} />
        <text x={178} y={38} fontSize={10} fill={BRASS} fontFamily="'IBM Plex Mono', monospace">
          Portfolio {portSharpe}
        </text>
        {/* ticker */}
        <circle cx={110} cy={92} r={5} fill={RED} />
        <text x={118} y={96} fontSize={10} fill={RED} fontFamily="'IBM Plex Mono', monospace">
          TSLA {tickSharpe}
        </text>
        <text x={14} y={112} fontSize={9} fill={INK500}>
          risk →
        </text>
        <text x={4} y={14} fontSize={9} fill={INK500}>
          return
        </text>
      </svg>
      <p className="text-[11px] text-ink-500">Projected Sharpe vs portfolio frontier — dilutive below/left.</p>
    </div>
  );
}

const FULL_VIEW: Record<string, { label: string; to: string }> = {
  CONCENTRATION: { label: "Open Portfolio", to: "/portfolio" },
  HIGHER_SCORING_ALTERNATIVE: { label: "Open MSFT research", to: "/research" },
  VALUATION: { label: "Open valuation detail", to: "/research" },
  MACRO_REGIME: { label: "Open Daily Brief", to: "/brief" },
  RISK_ADJUSTED: { label: "Open Risk", to: "/risk" },
};

/** Popover body: mini visual per reason code + live numbers + full-view link. */
export default function VerifyContent({ reason }: { reason: WhyNotReasonLike }) {
  const ev = reason.evidence;
  const link = FULL_VIEW[reason.reason_code];
  return (
    <div className="space-y-3">
      <p className="text-[11px] uppercase tracking-[0.12em]" style={{ color: BLUE }}>
        Live verification
      </p>
      {reason.reason_code === "CONCENTRATION" && <ConcentrationVisual ev={ev} />}
      {reason.reason_code === "HIGHER_SCORING_ALTERNATIVE" && <AlternativeVisual ev={ev} />}
      {reason.reason_code === "VALUATION" && <ValuationVisual ev={ev} />}
      {reason.reason_code === "MACRO_REGIME" && <MacroVisual ev={ev} />}
      {reason.reason_code === "RISK_ADJUSTED" && <RiskVisual ev={ev} />}
      {link && (
        <div className="border-t border-hairline pt-2">
          <Link to={link.to} className="text-[12px] font-medium" style={{ color: BLUE }}>
            {link.label} →
          </Link>
        </div>
      )}
    </div>
  );
}
