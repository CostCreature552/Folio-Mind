import { motion } from "framer-motion";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import ConfidenceMeter from "@/components/twin/ConfidenceMeter";

export interface TwinEvidence {
  date: string;
  excerpt: string;
  weight: number;
}

interface ProvenanceDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  fieldLabel: string;
  confidence: number;
  evidence: TwinEvidence[];
}

/** Right-side drawer listing the exact memories/behaviors a twin field is derived from. */
export default function ProvenanceDrawer({
  open,
  onOpenChange,
  fieldLabel,
  confidence,
  evidence,
}: ProvenanceDrawerProps) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="w-full border-l border-hairline bg-ink-900 p-0 sm:max-w-[480px]"
      >
        <SheetHeader className="border-b border-hairline px-6 py-5 text-left">
          <SheetTitle className="font-serif text-[20px] tracking-[-0.01em] text-ink-100">
            {fieldLabel}
          </SheetTitle>
          <SheetDescription className="text-[13px] text-ink-500">
            Why the model believes this
          </SheetDescription>
          <ConfidenceMeter value={confidence} className="pt-1" />
        </SheetHeader>

        <div className="max-h-[calc(100dvh-190px)] overflow-y-auto px-6 py-5">
          <ul className="space-y-4">
            {evidence.map((e, i) => (
              <motion.li
                key={`${e.date}-${i}`}
                initial={{ opacity: 0, x: 12 }}
                animate={open ? { opacity: 1, x: 0 } : {}}
                transition={{ duration: 0.3, delay: 0.05 + i * 0.04, ease: [0.22, 1, 0.36, 1] }}
                className="flex gap-3"
              >
                <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#8B7FD4]" aria-hidden />
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="font-mono text-[12px] tabular-nums text-ink-500">{e.date}</span>
                    <span className="shrink-0 rounded border border-[#8B7FD4]/40 px-1.5 py-0.5 font-mono text-[11px] tabular-nums text-[#8B7FD4]">
                      weight {e.weight.toFixed(2)}
                    </span>
                  </div>
                  <p className="mt-1 line-clamp-2 text-[13px] leading-relaxed text-ink-400">{e.excerpt}</p>
                </div>
              </motion.li>
            ))}
          </ul>
        </div>

        <p className="border-t border-hairline px-6 py-4 text-[12px] text-ink-500">
          Weights are learned from outcome feedback on the Accuracy page.
        </p>
      </SheetContent>
    </Sheet>
  );
}
