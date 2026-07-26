import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { cn } from "@/lib/utils";

type Toast = { id: number; message: string; kind: "info" | "error"; action?: { label: string; onClick: () => void } };

let push: ((t: Omit<Toast, "id">) => void) | null = null;
let seq = 1;

/** Module-level toast helper — render <ToastHost /> once on the page. */
export function toast(message: string, kind: "info" | "error" = "info", action?: Toast["action"]) {
  push?.({ message, kind, action });
}

export function ToastHost() {
  const [items, setItems] = useState<Toast[]>([]);

  useEffect(() => {
    push = (t) => {
      const id = seq++;
      setItems((prev) => [...prev, { ...t, id }]);
      setTimeout(() => setItems((prev) => prev.filter((x) => x.id !== id)), 5000);
    };
    return () => {
      push = null;
    };
  }, []);

  return (
    <div className="pointer-events-none fixed bottom-6 right-6 z-[100] flex w-[340px] flex-col gap-2">
      <AnimatePresence>
        {items.map((t) => (
          <motion.div
            key={t.id}
            layout="position"
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.96 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            className={cn(
              "pointer-events-auto flex items-center justify-between gap-3 rounded-[12px] border px-4 py-3 text-[13px] shadow-card",
              t.kind === "error"
                ? "border-signal-down/40 bg-ink-900 text-signal-down"
                : "border-hairline bg-ink-900 text-ink-100"
            )}
          >
            <span className="min-w-0">{t.message}</span>
            {t.action && (
              <button
                onClick={() => {
                  t.action!.onClick();
                  setItems((prev) => prev.filter((x) => x.id !== t.id));
                }}
                className="shrink-0 font-medium text-brass transition-colors hover:text-brass-soft"
              >
                {t.action.label}
              </button>
            )}
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
