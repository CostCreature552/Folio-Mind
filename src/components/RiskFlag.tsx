import { AlertTriangle } from "lucide-react";
import { cn } from "@/lib/utils";

interface RiskFlagProps {
  title: string;
  body?: string;
  actionLabel?: string;
  actionHref?: string;
  className?: string;
  children?: React.ReactNode;
}

/** Warning card with red left border, icon, title, body, ghost "Review" action. */
export default function RiskFlag({ title, body, actionLabel = "Review", actionHref = "#", className, children }: RiskFlagProps) {
  return (
    <div className={cn("fm-card border-l-2 border-l-signal-down p-5", className)}>
      <div className="flex items-start gap-3">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-signal-down" />
        <div className="min-w-0 flex-1">
          <p className="text-[14px] font-medium leading-snug text-ink-100">{title}</p>
          {body && <p className="mt-1 text-[13px] leading-relaxed text-ink-400">{body}</p>}
          {children}
          <a
            href={actionHref}
            className="mt-3 inline-block rounded-md border border-ink-700 px-3 py-1.5 text-[12px] font-medium text-ink-100 transition-colors hover:border-signal-down/50 hover:text-signal-down"
          >
            {actionLabel}
          </a>
        </div>
      </div>
    </div>
  );
}
