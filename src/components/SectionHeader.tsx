import { cn } from "@/lib/utils";

interface SectionHeaderProps {
  title: string;
  action?: { label: string; href?: string; onClick?: () => void };
  className?: string;
}

/** Uppercase micro-label + optional right-aligned action link. */
export default function SectionHeader({ title, action, className }: SectionHeaderProps) {
  return (
    <div className={cn("mb-4 flex items-baseline justify-between", className)}>
      <h2 className="fm-eyebrow">{title}</h2>
      {action && (
        <a
          href={action.href ?? "#"}
          onClick={action.onClick}
          className="text-[13px] font-medium text-brass transition-colors hover:text-brass-soft"
        >
          {action.label}
        </a>
      )}
    </div>
  );
}
