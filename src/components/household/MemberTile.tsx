import { useState } from "react";
import { motion } from "framer-motion";
import { Eye, Shield } from "lucide-react";
import ChangePill from "@/components/ChangePill";
import { cn } from "@/lib/utils";
import { ROLE_BADGE, TEAL, type ViewMember } from "./data";

const EASE = [0.22, 1, 0.36, 1] as [number, number, number, number];

interface MemberTileProps {
  member: ViewMember;
  index: number;
  flash?: boolean;
  onClick?: () => void;
}

/** One household member in the roster grid (design-p4 §3.1). */
export default function MemberTile({ member, index, flash, onClick }: MemberTileProps) {
  const [imgOk, setImgOk] = useState(Boolean(member.avatarSrc));
  const badge = ROLE_BADGE[member.role] ?? ROLE_BADGE.member;

  return (
    <motion.button
      type="button"
      id={`member-tile-${member.key}`}
      onClick={onClick}
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-10%" }}
      transition={{ duration: 0.5, delay: index * 0.06, ease: EASE }}
      animate={flash ? { boxShadow: [`0 0 0 0 ${TEAL}00`, `0 0 0 3px ${TEAL}`, `0 0 0 0 ${TEAL}00`] } : undefined}
      className={cn(
        "fm-card group w-full border-t-2 p-5 text-left transition-all duration-200",
        "hover:-translate-y-0.5 hover:border-ink-700",
        flash && "border-ink-700"
      )}
      style={{ borderTopColor: flash ? TEAL : `${TEAL}66` }}
    >
      <div className="flex items-start gap-3.5">
        {/* avatar — 48px, teal ring at 30% */}
        <motion.div
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.4, delay: index * 0.06 + 0.25 }}
          className="relative h-12 w-12 shrink-0 overflow-hidden rounded-full"
          style={{ boxShadow: `0 0 0 2px ${TEAL}4D` }}
        >
          {imgOk && member.avatarSrc ? (
            <img
              src={member.avatarSrc}
              alt={member.name}
              className="h-full w-full object-cover"
              onError={() => setImgOk(false)}
            />
          ) : (
            <span
              className="flex h-full w-full items-center justify-center bg-ink-800 font-serif text-[18px]"
              style={{ color: badge.color }}
            >
              {member.initial}
            </span>
          )}
        </motion.div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="truncate text-[15px] font-semibold text-ink-100">{member.name}</p>
            {/* RoleBadge — pops 0.8→1 with per-tile delay */}
            <motion.span
              initial={{ scale: 0.8, opacity: 0 }}
              whileInView={{ scale: 1, opacity: 1 }}
              viewport={{ once: true }}
              transition={{ duration: 0.25, delay: index * 0.06 + 0.1 + 0.1 }}
              className="rounded-md border px-2 py-[2px] text-[10px] font-semibold uppercase tracking-[0.12em]"
              style={{ borderColor: `${badge.color}66`, color: badge.color }}
            >
              {badge.label}
            </motion.span>
            {member.role === "child" && <Shield className="h-3.5 w-3.5" style={{ color: "#8B7FD4" }} />}
            {member.role === "advisor" && <Eye className="h-3.5 w-3.5" style={{ color: "#5B8DEF" }} />}
          </div>
          <p className="mt-0.5 text-[12px] text-ink-500">{member.relationship}</p>
        </div>
      </div>

      {/* mini stat row */}
      <div className="mt-4 flex items-center justify-between gap-3">
        <p className="truncate font-mono text-[13px] tabular-nums text-ink-100">{member.portfolioLine}</p>
        {member.dayChangePct != null && <ChangePill value={member.dayChangePct} />}
      </div>

      <div className="mt-2.5 flex items-center gap-1.5 text-[12px] text-ink-500">
        {member.lastActive === "Active now" && (
          <span className="inline-block h-1.5 w-1.5 rounded-full bg-signal-up" />
        )}
        <span className="truncate">{member.lastActive}</span>
      </div>

      {member.note && (
        <p className="mt-3 border-t border-hairline pt-3 text-[11px] leading-relaxed text-ink-500">
          {member.note}
        </p>
      )}
      {member.status === "invited" && (
        <p className="mt-3 border-t border-hairline pt-3 text-[11px] uppercase tracking-[0.1em]" style={{ color: "#5B8DEF" }}>
          Invited · read-only access
        </p>
      )}
    </motion.button>
  );
}
