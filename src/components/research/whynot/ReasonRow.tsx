import { forwardRef } from "react";
import { motion } from "framer-motion";
import { PieChart, Gauge, Scale, Globe, Shield } from "lucide-react";
import { cn } from "@/lib/utils";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import VerifyContent from "./VerifyContent";
import type { WhyNotReasonCode, WhyNotReasonLike } from "./fallback";

const ICONS: Record<WhyNotReasonCode, typeof PieChart> = {
  CONCENTRATION: PieChart,
  HIGHER_SCORING_ALTERNATIVE: Gauge,
  VALUATION: Scale,
  MACRO_REGIME: Globe,
  RISK_ADJUSTED: Shield,
};

function chipTone(code: WhyNotReasonCode): string {
  switch (code) {
    case "CONCENTRATION":
    case "HIGHER_SCORING_ALTERNATIVE":
    case "RISK_ADJUSTED":
      return "border-signal-down/40 bg-signal-down/10 text-signal-down";
    case "VALUATION":
      return "border-amber/40 bg-amber/10 text-amber";
    case "MACRO_REGIME":
      return "border-confidence-blue/40 bg-confidence-blue/10 text-confidence-blue";
  }
}

interface Props {
  reason: WhyNotReasonLike;
  index: number;
  highlighted: boolean;
  onHover: (i: number | null) => void;
}

/** One machine-verifiable reason row — icon, text, delta chip, weight, Verify popover. */
const ReasonRow = forwardRef<HTMLDivElement, Props>(function ReasonRow({ reason, index, highlighted, onHover }, ref) {
  const Icon = ICONS[reason.reason_code];
  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay: index * 0.07 }}
      onMouseEnter={() => onHover(index)}
      onMouseLeave={() => onHover(null)}
      className={cn(
        "flex items-start gap-4 border-b border-hairline py-4 transition-colors duration-150 last:border-b-0",
        highlighted && "bg-ink-800"
      )}
    >
      <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-hairline bg-ink-800">
        <Icon size={15} className="text-confidence-blue" strokeWidth={1.75} />
      </span>
      <p className="flex-1 text-[14px] leading-relaxed text-ink-100">{reason.text}</p>
      <motion.span
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.2, delay: index * 0.07 + 0.15 }}
        className={cn("mt-0.5 shrink-0 rounded-md border px-2 py-0.5 font-mono text-[11px] tabular-nums", chipTone(reason.reason_code))}
      >
        {reason.deltaChip}
      </motion.span>
      <span className="mt-1 w-8 shrink-0 text-right font-mono text-[11px] tabular-nums text-confidence-blue">
        {reason.weightPct}%
      </span>
      <Popover>
        <PopoverTrigger asChild>
          <button
            type="button"
            className="group mt-0.5 shrink-0 text-[12px] font-medium text-confidence-blue"
          >
            <span className="bg-gradient-to-r from-confidence-blue to-confidence-blue bg-[length:0%_1px] bg-left-bottom bg-no-repeat transition-[background-size] duration-200 group-hover:bg-[length:100%_1px]">
              Verify →
            </span>
          </button>
        </PopoverTrigger>
        <PopoverContent
          side="top"
          align="end"
          className="w-[320px] border-ink-700 bg-ink-800 p-4"
          style={{ borderTopWidth: 1, borderTopColor: "#5B8DEF" }}
        >
          <VerifyContent reason={reason} />
        </PopoverContent>
      </Popover>
    </motion.div>
  );
});

export default ReasonRow;
