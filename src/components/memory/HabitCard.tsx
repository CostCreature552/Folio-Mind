import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

interface Props {
  title: string;
  index?: number;
  onCorrected?: (note: string) => void;
}

/** Learned habit card with violet quote bar + "That's wrong" correction input. */
export default function HabitCard({ title, index = 0, onCorrected }: Props) {
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState("");

  return (
    <motion.div
      initial={{ opacity: 0, x: 24 }}
      whileInView={{ opacity: 1, x: 0 }}
      viewport={{ once: true, margin: "-15% 0px" }}
      transition={{ duration: 0.5, delay: index * 0.09, ease: [0.22, 1, 0.36, 1] }}
      className="fm-card flex gap-4 p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-ink-700"
    >
      <span className="w-[3px] shrink-0 rounded-full bg-[#8B7FD4]" aria-hidden />
      <div className="min-w-0 flex-1">
        <p className="text-[14px] leading-relaxed text-ink-100">{title}</p>
        <div className="mt-3">
          <button
            onClick={() => setOpen((o) => !o)}
            className="text-[12px] font-medium text-ink-500 transition-colors hover:text-[#8B7FD4]"
          >
            That's wrong
          </button>
          <AnimatePresence>
            {open && (
              <motion.form
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.25 }}
                className="overflow-hidden"
                onSubmit={(e) => {
                  e.preventDefault();
                  onCorrected?.(note);
                  setOpen(false);
                  setNote("");
                }}
              >
                <div className="mt-2 flex gap-2">
                  <input
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="What should I learn instead?"
                    className="h-8 flex-1 rounded-md border border-hairline bg-ink-800 px-3 text-[13px] text-ink-100 outline-none placeholder:text-ink-500 focus:border-[#8B7FD4]/60"
                  />
                  <button
                    type="submit"
                    className="h-8 rounded-md bg-[#8B7FD4] px-3 text-[12px] font-medium text-ink-950"
                  >
                    Teach
                  </button>
                </div>
              </motion.form>
            )}
          </AnimatePresence>
        </div>
      </div>
    </motion.div>
  );
}
