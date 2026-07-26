import { useMemo, useState } from "react";
import { Link } from "react-router";
import { AnimatePresence, motion } from "framer-motion";
import {
  Check, CheckCircle2, Eye, Lock, LogIn, MessageSquare, ShoppingCart, Users, UsersRound, X,
} from "lucide-react";
import { trpc } from "@/providers/trpc";
import { useAuth } from "@/hooks/useAuth";
import { LOGIN_PATH } from "@/const";
import SectionHeader from "@/components/SectionHeader";
import ChangePill from "@/components/ChangePill";
import GoalRing from "@/components/GoalRing";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { useCountUp } from "@/components/shadow/useCountUp";
import MemberTile from "@/components/household/MemberTile";
import PermissionMatrix, { useMatrixRows, type ScopeKey } from "@/components/household/PermissionMatrix";
import FamilyTreeChart from "@/components/household/FamilyTreeChart";
import HouseholdGoalRow from "@/components/household/HouseholdGoalRow";
import {
  AMBER, BLUE, BRASS, FALLBACK_APPROVAL, FALLBACK_FEED, FALLBACK_GOALS, FALLBACK_MATRIX,
  FALLBACK_MEMBERS, FALLBACK_SPARK, FALLBACK_TREE, TEAL, VIOLET,
  classifyActivity, fmtAed,
  type FeedItem, type FeedType, type MatrixRow, type ViewGoal, type ViewMember,
} from "@/components/household/data";

const EASE = [0.22, 1, 0.36, 1] as [number, number, number, number];

type FeedFilter = "all" | "contribution" | "approval" | "access";
type InviteRole = "member" | "advisor" | "child";

const FEED_DOT: Record<FeedType, string> = {
  contribution: TEAL,
  access: BLUE,
  approval: AMBER,
  rebalance: BRASS,
};

const INVITE_ROLES: Array<{ key: InviteRole; label: string; desc: string; color: string }> = [
  { key: "member", label: "Member", desc: "Sees balances and goals, can propose trades.", color: TEAL },
  { key: "advisor", label: "Advisor — read-only", desc: "Sees balances only. No trades, no edits.", color: BLUE },
  { key: "child", label: "Parent-managed child", desc: "No access — managed by a parent until 18.", color: VIOLET },
];

const INVITE_PREVIEW: Record<InviteRole, string[]> = {
  member: ["View balances", "View goals", "Propose trades"],
  advisor: ["View balances"],
  child: [],
};

/* ------------------------------ skeleton ------------------------------ */

function HouseholdSkeleton() {
  return (
    <div className="animate-pulse space-y-6">
      <Skeleton className="h-10 w-80" />
      <Skeleton className="h-[220px] rounded-[14px]" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-[180px] rounded-[14px]" />)}
      </div>
      <Skeleton className="h-[300px] rounded-[14px]" />
      <Skeleton className="h-[420px] rounded-[14px]" />
      <Skeleton className="h-[220px] rounded-[14px]" />
    </div>
  );
}

/* --------------------------- hero sparkline --------------------------- */

function HeroSpark({ series }: { series: number[] }) {
  const W = 220, H = 72, PAD = 4;
  const min = Math.min(...series) * 0.995;
  const max = Math.max(...series) * 1.002;
  const x = (i: number) => PAD + (i / (series.length - 1)) * (W - PAD * 2);
  const y = (v: number) => PAD + (H - PAD * 2) * (1 - (v - min) / (max - min));
  const line = series.map((v, i) => `${i === 0 ? "M" : "L"}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ");
  const area = `${line} L${x(series.length - 1).toFixed(1)},${H - PAD} L${x(0).toFixed(1)},${H - PAD} Z`;
  const markerI = 3; // "Household created · 8 months ago"

  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: 220, height: 72 }} role="img" aria-label="12-month household net worth">
        <motion.path d={area} fill={TEAL} fillOpacity="0.12" stroke="none" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.8, delay: 0.5 }} />
        <motion.path d={line} fill="none" stroke={TEAL} strokeWidth="1.5" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.8, ease: "easeOut" }} />
        <motion.circle
          cx={x(markerI)} cy={y(series[markerI])} r="3.5" fill={BRASS}
          initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ duration: 0.25, delay: 0.9 }}
        />
      </svg>
      <p className="mt-1 font-mono text-[10px] tabular-nums text-ink-500">
        <span className="text-brass">◆</span> Household created · 8 months ago
      </p>
    </div>
  );
}

/* ------------------------------ mini donut ---------------------------- */

function MiniDonut({ segments }: { segments: ViewMember["donut"] }) {
  const total = segments.reduce((s, x) => s + x.value, 0);
  const R = 26, C = 2 * Math.PI * R;
  let offset = 0;
  if (!total) return null;
  return (
    <div className="flex items-center gap-4">
      <svg width="72" height="72" viewBox="0 0 72 72" className="-rotate-90">
        {segments.map((s) => {
          const frac = s.value / total;
          const el = (
            <circle
              key={s.label} cx="36" cy="36" r={R} fill="none"
              stroke={s.color} strokeWidth="9"
              strokeDasharray={`${frac * C} ${C}`}
              strokeDashoffset={-offset * C}
            />
          );
          offset += frac;
          return el;
        })}
      </svg>
      <ul className="space-y-1.5">
        {segments.map((s) => (
          <li key={s.label} className="flex items-center gap-2 text-[12px] text-ink-400">
            <span className="h-2 w-2 rounded-full" style={{ backgroundColor: s.color }} />
            {s.label}
            <span className="font-mono tabular-nums text-ink-100">AED {fmtAed(s.value)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* -------------------------------- page -------------------------------- */

/** Household (/household) — the family office view: consolidated net worth, roles & permissions. */
export default function Household() {
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const enabled = isAuthenticated;

  const getQ = trpc.household.get.useQuery(undefined, { enabled, retry: false });
  const goalsQ = trpc.household.goals.useQuery(undefined, { enabled, retry: false });
  const activityQ = trpc.household.activity.useQuery(undefined, { enabled, retry: false });
  const utils = trpc.useUtils();
  const inviteMut = trpc.household.invite.useMutation({
    onSuccess: () => { void utils.household.get.invalidate(); },
  });
  const permMut = trpc.household.updatePermissions.useMutation();

  const [drawerKey, setDrawerKey] = useState<string | null>(null);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [flashKey, setFlashKey] = useState<string | null>(null);
  const [feedFilter, setFeedFilter] = useState<FeedFilter>("all");
  const [threadOpen, setThreadOpen] = useState(false);
  const [declined, setDeclined] = useState(false);
  const [overrides, setOverrides] = useState<Record<string, Partial<Record<ScopeKey, boolean>>>>({});

  /* invite modal state */
  const [inviteName, setInviteName] = useState("");
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<InviteRole>("member");
  const [inviteSent, setInviteSent] = useState(false);

  /* ---- normalize members (fallbacks keep visuals alive) ---- */
  const members: ViewMember[] = useMemo(() => {
    const rows = getQ.data?.members;
    if (!rows || rows.length === 0) return FALLBACK_MEMBERS;
    return rows.map((m) => {
      const key = (["ashwin", "sara", "ayaan", "priya"].find((k) => m.name.toLowerCase().startsWith(k)) ?? "other") as ViewMember["key"];
      const fb = FALLBACK_MEMBERS.find((f) => f.key === key);
      return {
        id: m.id,
        key,
        name: m.name,
        relationship: m.relationship ?? fb?.relationship ?? m.role,
        role: m.role,
        netWorthAed: m.netWorthAed,
        portfolioLine: fb?.portfolioLine ?? `AED ${fmtAed(m.netWorthAed)}`,
        dayChangePct: fb?.dayChangePct ?? null,
        lastActive: fb?.lastActive ?? (m.status === "invited" ? "Invite pending" : "Active"),
        avatarSrc: fb?.avatarSrc ?? null,
        initial: m.avatarInitial ?? m.name.slice(0, 1).toUpperCase(),
        note: fb?.note,
        status: m.status,
        donut: fb?.donut ?? (m.netWorthAed > 0 ? [{ label: "Net worth", value: m.netWorthAed, color: TEAL }] : []),
      };
    });
  }, [getQ.data]);

  const memberIds = useMemo(() => {
    const map: Record<string, number> = {};
    for (const m of members) map[m.name] = m.id;
    return map;
  }, [members]);

  const baseMatrix: MatrixRow[] = useMemo(() => {
    const d = getQ.data?.permissionMatrix;
    if (!d || d.length === 0) return FALLBACK_MATRIX;
    return d.map((r) => ({
      member: r.member,
      view: r.view, goals: r.goals, propose: r.propose, execute: r.execute,
      manageMembers: r.manageMembers,
      memoryTwin: r.memoryTwin === "self" ? "self" as const : "locked" as const,
      note: (r as { note?: string }).note,
    }));
  }, [getQ.data]);

  const matrixRows = useMatrixRows(baseMatrix, overrides);

  const goals: ViewGoal[] = useMemo(() => {
    const rows = goalsQ.data?.goals;
    if (!rows || rows.length === 0) return FALLBACK_GOALS;
    return rows.map((g) => {
      const fb = FALLBACK_GOALS.find((f) => f.name.toLowerCase() === g.name.toLowerCase())
        ?? FALLBACK_GOALS.find((f) => g.name.toLowerCase().includes(f.name.split(" ")[1]?.toLowerCase() ?? ""));
      return {
        id: g.id,
        name: g.name,
        currentAed: g.currentAed,
        targetAed: g.targetAed,
        fundedBy: fb?.fundedBy ?? "Funded by: household",
        eta: fb?.eta ?? "—",
        splits: fb?.splits ?? [{ label: "Household", pct: 100, monthly: "—" }],
      };
    });
  }, [goalsQ.data]);

  const feed: FeedItem[] = useMemo(() => {
    const rows = activityQ.data?.activity;
    if (!rows || rows.length === 0) return FALLBACK_FEED;
    return rows.slice(0, 12).map((r) => {
      const first = members.find((m) => m.id === r.memberId)?.key;
      const t = new Date(r.occurredAt);
      const hrs = Math.max(1, Math.round((Date.now() - t.getTime()) / 3_600_000));
      const time = hrs < 24 ? `${hrs}h` : hrs < 24 * 7 ? `${Math.round(hrs / 24)}d` : `${Math.round(hrs / 24 / 7)}w`;
      const detail = r.detail;
      return {
        id: String(r.id),
        type: classifyActivity(r.action, detail),
        text: detail,
        time,
        memberKey: first,
        link: detail.includes("#61") ? "/accuracy" : undefined,
      };
    });
  }, [activityQ.data, members]);

  const filteredFeed = useMemo(
    () => (feedFilter === "all" ? feed : feed.filter((f) => f.type === feedFilter)),
    [feed, feedFilter]
  );

  const tree = getQ.data?.tree ?? FALLBACK_TREE;
  const approval = getQ.data?.pendingApprovals?.[0] ?? FALLBACK_APPROVAL;
  const consolidated = getQ.data?.consolidatedNetWorthAed ?? 721_400;
  const dayChangePct = getQ.data?.dayChangePct ?? 1.1;
  const thisMonth = getQ.data?.thisMonth ?? { contributionsAed: 6_300, educationFundProgressPct: 35, pendingApprovals: 1 };
  const netWorthText = useCountUp(consolidated, 900, 0);

  const drawerMember = members.find((m) => m.key === drawerKey) ?? null;
  const drawerFeed = drawerMember ? feed.filter((f) => f.memberKey === drawerMember.key) : [];

  /* ---- optimistic permission toggle ---- */
  const onToggleScope = (member: string, key: ScopeKey, value: boolean) => {
    setOverrides((cur) => ({ ...cur, [member]: { ...cur[member], [key]: value } }));
    const id = memberIds[member];
    if (!id) return;
    const effective = { ...baseMatrix.find((r) => r.member === member), ...(overrides[member] ?? {}), [key]: value } as MatrixRow;
    permMut.mutate({
      memberId: id,
      permissions: {
        view: effective.view,
        manage: effective.manageMembers,
        readonly: !effective.propose,
        scopes: {
          viewBalances: effective.view,
          viewGoals: effective.goals,
          proposeTrades: effective.propose,
          executeTrades: effective.execute,
          manageMembers: effective.manageMembers,
        },
      },
    });
  };

  const scrollToMember = (key: string) => {
    setFlashKey(key);
    document.getElementById(`member-tile-${key}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
    window.setTimeout(() => setFlashKey(null), 1600);
  };

  const submitInvite = () => {
    if (!inviteEmail.includes("@") || inviteName.trim().length === 0) return;
    inviteMut.mutate(
      { email: inviteEmail.trim(), name: inviteName.trim(), role: inviteRole },
      { onSuccess: () => setInviteSent(true), onError: () => setInviteSent(true) }
    );
  };

  /* ---- auth gates ---- */
  if (authLoading) return <HouseholdSkeleton />;
  if (!isAuthenticated) {
    return (
      <div className="fm-card mx-auto max-w-md p-10 text-center">
        <UsersRound className="mx-auto h-9 w-9" style={{ color: TEAL }} strokeWidth={1.5} />
        <h1 className="mt-4 font-serif text-[26px] tracking-[-0.02em] text-ink-100">Household</h1>
        <p className="mt-2 text-[14px] leading-relaxed text-ink-400">
          Sign in to see your household as one family office — consolidated net worth, member roles,
          shared goals and a hard privacy boundary around Memory &amp; Twin.
        </p>
        <Link
          to={LOGIN_PATH}
          className="mt-6 inline-flex items-center gap-2 rounded-full border border-brass/40 px-5 py-2.5 text-[13.5px] font-medium text-ink-100 transition-colors hover:border-brass"
        >
          <LogIn className="h-4 w-4 text-brass" />
          Sign in to continue
        </Link>
      </div>
    );
  }
  if (getQ.isLoading) return <HouseholdSkeleton />;

  const pulsesPaused = drawerKey != null || inviteOpen;

  return (
    <div className="space-y-8">
      {/* ===================== 1 — header + consolidated hero ===================== */}
      <header>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.25 }} className="flex items-center gap-3">
            <img
              src="/household-mark.svg"
              alt=""
              className="h-7 w-7"
              onError={(e) => { e.currentTarget.style.display = "none"; }}
            />
            <h1 className="font-serif text-[34px] tracking-[-0.02em] text-ink-100">Al Nair Household</h1>
            <span
              className="rounded-full border px-2.5 py-0.5 text-[11px] font-medium"
              style={{ borderColor: `${TEAL}55`, backgroundColor: `${TEAL}14`, color: TEAL }}
            >
              4 members
            </span>
          </motion.div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => document.getElementById("household-activity")?.scrollIntoView({ behavior: "smooth" })}
              className="rounded-full border border-hairline px-4 py-2 text-[13px] font-medium text-ink-400 transition-colors hover:border-ink-700 hover:text-ink-100"
            >
              Activity
            </button>
            <button
              type="button"
              onClick={() => { setInviteOpen(true); setInviteSent(false); }}
              className="rounded-full bg-brass px-4 py-2 text-[13px] font-semibold text-ink-950 transition-colors hover:bg-brass-soft"
            >
              + Invite member
            </button>
          </div>
        </div>
      </header>

      <motion.section
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: EASE }}
        className="fm-card border-t-2 px-8 py-7"
        style={{ borderTopColor: TEAL }}
      >
        <div className="grid gap-8 lg:grid-cols-3">
          {/* col 1 — consolidated net worth */}
          <div>
            <p className="text-[12px] uppercase tracking-[0.14em] text-ink-500">Consolidated household net worth</p>
            <div className="mt-2 flex flex-wrap items-baseline gap-3">
              <p className="font-serif text-[48px] leading-none tracking-[-0.02em] text-ink-100">
                AED {fmtAed(Number(netWorthText))}
              </p>
              <span
                className="rounded-md border px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-[0.12em]"
                style={{ borderColor: `${TEAL}55`, color: TEAL }}
              >
                Shared
              </span>
            </div>
            <div className="mt-3"><ChangePill value={dayChangePct} suffix="+AED 7,840" /></div>
            <p className="mt-3 font-mono text-[12px] tabular-nums text-ink-500">
              <button type="button" onClick={() => scrollToMember("ashwin")} className="transition-colors hover:text-[#4FB3A9]">Ashwin 412,850</button>
              {" · "}
              <button type="button" onClick={() => scrollToMember("sara")} className="transition-colors hover:text-[#4FB3A9]">Sara 244,450</button>
              {" · "}
              <button type="button" onClick={() => scrollToMember("ayaan")} className="transition-colors hover:text-[#4FB3A9]">Ayaan 41,600</button>
              {" · Shared EF 22,500"}
            </p>
          </div>

          {/* col 2 — this month */}
          <div className="space-y-3.5 lg:border-l lg:border-hairline lg:pl-8">
            {[
              { cap: "Household contributions", val: `AED ${fmtAed(thisMonth.contributionsAed)}` },
              { cap: "Education fund progress", ring: true },
              { cap: "Pending approvals", val: String(thisMonth.pendingApprovals), amber: true },
            ].map((r, i) => (
              <motion.div
                key={r.cap}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, delay: 0.15 + i * 0.06 }}
                className="flex items-center justify-between gap-4"
              >
                <p className="text-[11px] uppercase tracking-[0.1em] text-ink-500">{r.cap}</p>
                {r.ring ? (
                  <span className="flex items-center gap-2">
                    <GoalRing percent={thisMonth.educationFundProgressPct} size={32} stroke={TEAL} centerLabel="" />
                    <span className="font-mono text-[13px] tabular-nums text-ink-100">{thisMonth.educationFundProgressPct}%</span>
                  </span>
                ) : (
                  <span className="flex items-center gap-2 font-mono text-[13px] tabular-nums text-ink-100">
                    {r.amber && <span className="inline-block h-1.5 w-1.5 rounded-full bg-amber" />}
                    {r.val}
                  </span>
                )}
              </motion.div>
            ))}
          </div>

          {/* col 3 — composition sparkline */}
          <div className="lg:border-l lg:border-hairline lg:pl-8">
            <p className="mb-2 text-[11px] uppercase tracking-[0.1em] text-ink-500">12-month composition</p>
            <HeroSpark series={FALLBACK_SPARK} />
          </div>
        </div>

        {/* privacy ribbon */}
        <motion.p
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.2 + 0.2, ease: EASE }}
          className="mt-6 flex items-start gap-2 border-t border-hairline pt-4 text-[12px] leading-relaxed text-ink-400"
        >
          <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" style={{ color: VIOLET }} />
          <span>
            Memory and Digital Twin data is <span style={{ color: VIOLET }}>never</span> shared — even within a
            household. Priya sees balances and goals, <span style={{ color: VIOLET }}>never</span> your behavioral model.
          </span>
        </motion.p>
      </motion.section>

      {/* ===================== 2 — members ===================== */}
      <section>
        <SectionHeader
          title="Members & roles"
          action={{ label: "Edit permissions →", onClick: (e) => { e.preventDefault(); document.getElementById("household-permissions")?.scrollIntoView({ behavior: "smooth" }); } }}
        />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {members.map((m, i) => (
            <MemberTile key={m.key + m.id} member={m} index={i} flash={flashKey === m.key} onClick={() => setDrawerKey(m.key)} />
          ))}
        </div>
      </section>

      {/* ===================== 3 — permission matrix ===================== */}
      <motion.section
        id="household-permissions"
        initial={{ opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-15%" }}
        transition={{ duration: 0.5, ease: EASE }}
        className="fm-card scroll-mt-20 p-6"
      >
        <SectionHeader title="Permissions" />
        <p className="-mt-2 mb-4 text-right text-[12px] text-ink-500">
          Changes require admin — and joint approval for new members.
        </p>
        <PermissionMatrix rows={matrixRows} onToggle={onToggleScope} />
        <p className="mt-4 text-[12px] text-ink-400">
          Ayaan's account auto-unlocks: view access at 13, propose at 18 — Ashwin receives a review prompt
          30 days before each unlock.
        </p>
      </motion.section>

      {/* ===================== 4 — family portfolio tree ===================== */}
      <motion.section
        initial={{ opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-15%" }}
        transition={{ duration: 0.5, ease: EASE }}
        className="fm-card p-6"
      >
        <SectionHeader title="Family portfolio" />
        <div className="-mt-2 mb-4 flex flex-wrap items-center justify-end gap-3 text-[11px] text-ink-500">
          {[
            { label: "Portfolios", color: TEAL },
            { label: "Goals", color: BRASS },
            { label: "Safety", color: AMBER },
            { label: "Club", color: "#9AA3B2" },
          ].map((l) => (
            <span key={l.label} className="flex items-center gap-1.5">
              <span className="inline-block h-2 w-2 rounded-sm" style={{ backgroundColor: l.color }} />
              {l.label}
            </span>
          ))}
        </div>
        <FamilyTreeChart tree={tree} paused={pulsesPaused} />
      </motion.section>

      {/* ===================== 5 — household goals ===================== */}
      <motion.section
        initial={{ opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-15%" }}
        transition={{ duration: 0.5, ease: EASE }}
        className="fm-card p-6"
      >
        <SectionHeader title="Shared goals" action={{ label: "Open Goals page →", href: "/goals" }} />
        <div className="divide-y divide-hairline rounded-xl border border-hairline">
          {goals.map((g, i) => (
            <HouseholdGoalRow
              key={g.id}
              goal={g}
              index={i}
              onClick={() => { window.location.href = "/goals"; }}
            />
          ))}
        </div>
      </motion.section>

      {/* ===================== 6 — approvals + activity ===================== */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* pending approvals */}
        <motion.section
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-15%" }}
          transition={{ duration: 0.5, ease: EASE }}
          className="fm-card border-l-2 p-6 lg:col-span-8"
          style={{ borderLeftColor: AMBER }}
        >
          <SectionHeader title="Pending approvals" />
          <div className="-mt-2 mb-4 flex justify-end">
            <span className="rounded-full border border-amber/40 bg-amber/10 px-2.5 py-0.5 font-mono text-[11px] tabular-nums text-amber">
              {declined ? 0 : 1}
            </span>
          </div>

          {declined ? (
            <p className="flex items-center gap-2 rounded-xl border border-hairline bg-ink-800/50 p-5 text-[14px] text-ink-400">
              <CheckCircle2 className="h-4 w-4 text-signal-up" />
              Nothing awaiting approval.
            </p>
          ) : (
            <div className="rounded-xl border border-hairline bg-ink-800/50 p-5">
              <div className="flex flex-wrap items-center gap-4">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-hairline bg-ink-900">
                  <ShoppingCart className="h-5 w-5 text-ink-400" strokeWidth={1.5} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[14px] font-medium text-ink-100">{approval.title}</p>
                  <p className="mt-0.5 text-[12px] text-ink-400">
                    Proposed by {approval.proposedBy.split(" ")[0]} · {approval.reason.toLowerCase()} · awaiting{" "}
                    {approval.awaiting.split(" ")[0]}
                  </p>
                </div>
                <motion.span
                  initial={{ scale: 1 }}
                  animate={{ scale: [1, 1.08, 1] }}
                  transition={{ duration: 0.5, delay: 0.6 }}
                  className="rounded-full border border-amber/40 bg-amber/10 px-2.5 py-1 font-mono text-[11px] tabular-nums text-amber"
                >
                  {approval.hoursRemaining}h left
                </motion.span>
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-2.5">
                <TooltipProvider delayDuration={150}>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <span>
                        <button
                          type="button"
                          disabled
                          className="cursor-not-allowed rounded-full bg-brass/40 px-4 py-2 text-[13px] font-semibold text-ink-950/60"
                        >
                          Approve
                        </button>
                      </span>
                    </TooltipTrigger>
                    <TooltipContent side="top" className="text-[12px]">Sara must approve</TooltipContent>
                  </Tooltip>
                </TooltipProvider>
                <button
                  type="button"
                  onClick={() => setDeclined(true)}
                  className="rounded-full border border-hairline px-4 py-2 text-[13px] font-medium text-ink-400 transition-colors hover:border-signal-down/50 hover:text-signal-down"
                >
                  Decline
                </button>
                <button
                  type="button"
                  onClick={() => setThreadOpen((v) => !v)}
                  className="flex items-center gap-1.5 rounded-full border border-hairline px-4 py-2 text-[13px] font-medium text-ink-400 transition-colors hover:border-ink-700 hover:text-ink-100"
                >
                  <MessageSquare className="h-3.5 w-3.5" />
                  Discuss →
                </button>
              </div>

              <AnimatePresence initial={false}>
                {threadOpen && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.3, ease: EASE }}
                    className="overflow-hidden"
                  >
                    <div className="mt-4 space-y-2.5 border-t border-hairline pt-4">
                      {[
                        { who: "Ashwin", color: TEAL, msg: "This is the EM add from recommendation #61 — sized inside the monthly budget.", when: "1d ago" },
                        { who: "Sara", color: BRASS, msg: "Can we split it 8k now / 4k next month? Keeps us under the threshold per tranche.", when: "20h ago" },
                      ].map((m) => (
                        <div key={m.who + m.when} className="flex items-start gap-2.5">
                          <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: m.color }} />
                          <div>
                            <p className="text-[12px] font-medium text-ink-100">
                              {m.who} <span className="ml-1.5 font-mono text-[10px] tabular-nums text-ink-500">{m.when}</span>
                            </p>
                            <p className="mt-0.5 text-[13px] leading-relaxed text-ink-400">{m.msg}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}
        </motion.section>

        {/* activity feed */}
        <motion.section
          id="household-activity"
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-15%" }}
          transition={{ duration: 0.5, delay: 0.06, ease: EASE }}
          className="fm-card scroll-mt-20 p-6 lg:col-span-4"
        >
          <SectionHeader title="Household activity" />
          <div className="-mt-2 mb-4 flex flex-wrap gap-1.5">
            {(["all", "contribution", "approval", "access"] as FeedFilter[]).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFeedFilter(f)}
                className={cn(
                  "rounded-full border px-2.5 py-1 text-[11px] font-medium capitalize transition-colors",
                  feedFilter === f
                    ? "border-brass/50 bg-brass/10 text-brass"
                    : "border-hairline text-ink-500 hover:text-ink-100"
                )}
              >
                {f === "all" ? "All" : `${f}s`}
              </button>
            ))}
          </div>
          <motion.ul layout className="divide-y divide-hairline">
            <AnimatePresence initial={false}>
              {filteredFeed.map((f, i) => {
                const isPriyaView = f.memberKey === "priya" && f.type === "access";
                const inner = (
                  <>
                    <span className="mt-1.5 shrink-0">
                      {isPriyaView ? (
                        <Eye className="h-3.5 w-3.5" style={{ color: BLUE }} />
                      ) : (
                        <span className="block h-2 w-2 rounded-full" style={{ backgroundColor: FEED_DOT[f.type] }} />
                      )}
                    </span>
                    <span className="flex-1 text-[13px] leading-snug text-ink-400">{f.text}</span>
                    <span className="shrink-0 font-mono text-[11px] tabular-nums text-ink-500">{f.time}</span>
                  </>
                );
                return (
                  <motion.li
                    key={f.id}
                    layout
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.2, delay: i * 0.04 }}
                    className="flex items-start gap-2.5 py-2.5"
                  >
                    {f.link ? <Link to={f.link} className="flex w-full items-start gap-2.5 hover:text-ink-100">{inner}</Link> : inner}
                  </motion.li>
                );
              })}
            </AnimatePresence>
            {filteredFeed.length === 0 && (
              <li className="py-8 text-center text-[13px] text-ink-500">No {feedFilter} activity yet.</li>
            )}
          </motion.ul>
        </motion.section>
      </div>

      {/* ===================== member detail drawer ===================== */}
      <Sheet open={drawerKey != null} onOpenChange={(o) => { if (!o) setDrawerKey(null); }}>
        <SheetContent side="right" className="w-[420px] overflow-y-auto border-l border-hairline bg-ink-900 p-6 sm:max-w-[420px]">
          {drawerMember && (
            <>
              <SheetHeader>
                <SheetTitle className="flex items-center gap-2 text-ink-100">
                  <Users className="h-4 w-4" style={{ color: TEAL }} />
                  {drawerMember.name}
                </SheetTitle>
                <p className="text-[12px] text-ink-500">{drawerMember.relationship} · {drawerMember.lastActive}</p>
              </SheetHeader>

              <div className="mt-6 space-y-6">
                {drawerMember.donut.length > 0 && (
                  <section>
                    <p className="fm-eyebrow mb-3 !text-[11px]">Balance breakdown</p>
                    <MiniDonut segments={drawerMember.donut} />
                    <p className="mt-3 font-mono text-[13px] tabular-nums text-ink-100">
                      Net AED {fmtAed(drawerMember.netWorthAed)}
                      {drawerMember.dayChangePct != null && (
                        <span className="ml-2"><ChangePill value={drawerMember.dayChangePct} /></span>
                      )}
                    </p>
                  </section>
                )}

                <section>
                  <p className="fm-eyebrow mb-3 !text-[11px]">{drawerMember.role === "advisor" ? "Visible goals" : "Goals"}</p>
                  {drawerMember.role === "advisor" ? (
                    <p className="text-[13px] text-ink-500">No goals visible — advisor scope is balances only.</p>
                  ) : (
                    <ul className="space-y-2">
                      {(drawerMember.key === "ayaan" ? goals.filter((g) => g.name.includes("Education")) : goals).map((g) => (
                        <li key={g.id} className="flex items-center justify-between rounded-lg border border-hairline bg-ink-800/50 px-3 py-2.5">
                          <span className="text-[13px] text-ink-100">{g.name}</span>
                          <span className="font-mono text-[12px] tabular-nums text-ink-400">
                            {Math.round((g.currentAed / g.targetAed) * 100)}%
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>

                <section>
                  <p className="fm-eyebrow mb-3 !text-[11px]">Recent activity</p>
                  {drawerFeed.length === 0 ? (
                    <p className="text-[13px] text-ink-500">No recent activity in the household feed.</p>
                  ) : (
                    <ul className="divide-y divide-hairline">
                      {drawerFeed.map((f) => (
                        <li key={f.id} className="flex items-start gap-2.5 py-2.5">
                          <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: FEED_DOT[f.type] }} />
                          <span className="flex-1 text-[13px] leading-snug text-ink-400">{f.text}</span>
                          <span className="font-mono text-[11px] tabular-nums text-ink-500">{f.time}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>

                {drawerMember.role === "advisor" && (
                  <section className="rounded-xl border p-4" style={{ borderColor: `${BLUE}44`, backgroundColor: `${BLUE}0A` }}>
                    <p className="fm-eyebrow mb-2 !text-[11px]" style={{ color: BLUE }}>Access scope</p>
                    <ul className="space-y-1.5 text-[12px] text-ink-400">
                      <li className="flex items-center gap-2"><Check className="h-3.5 w-3.5" style={{ color: TEAL }} /> View household balances</li>
                      <li className="flex items-center gap-2"><X className="h-3.5 w-3.5 text-ink-500" /> Goals, trades, member management</li>
                      <li className="flex items-center gap-2"><Lock className="h-3.5 w-3.5" style={{ color: VIOLET }} /> Memory &amp; Twin — never shared</li>
                    </ul>
                    <button
                      type="button"
                      onClick={() => {
                        setDrawerKey(null);
                        document.getElementById("household-permissions")?.scrollIntoView({ behavior: "smooth" });
                      }}
                      className="mt-3 rounded-full border border-hairline px-3.5 py-1.5 text-[12px] font-medium text-ink-400 transition-colors hover:border-ink-700 hover:text-ink-100"
                    >
                      Manage access
                    </button>
                  </section>
                )}
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>

      {/* ===================== invite modal ===================== */}
      <Dialog open={inviteOpen} onOpenChange={setInviteOpen}>
        <DialogContent className="w-[480px] border-hairline bg-ink-900 sm:max-w-[480px]">
          <DialogTitle className="font-serif text-[22px] tracking-[-0.02em] text-ink-100">
            Invite a member
          </DialogTitle>

          {inviteSent ? (
            <div className="py-4 text-center">
              <CheckCircle2 className="mx-auto h-9 w-9 text-signal-up" strokeWidth={1.5} />
              <p className="mt-3 text-[14px] text-ink-100">
                {inviteName || "They"} was invited as {INVITE_ROLES.find((r) => r.key === inviteRole)?.label.split(" —")[0]} —{" "}
                {inviteRole === "member" && "they'll see balances and goals, and can propose trades."}
                {inviteRole === "advisor" && "they'll see balances only, read-only."}
                {inviteRole === "child" && "the account is parent-managed until 18."}
              </p>
              <p className="mt-2 flex items-center justify-center gap-1.5 text-[12px] text-ink-500">
                <Lock className="h-3 w-3" style={{ color: VIOLET }} /> Memory &amp; Twin are never shared.
              </p>
              <button
                type="button"
                onClick={() => setInviteOpen(false)}
                className="mt-5 rounded-full bg-brass px-5 py-2 text-[13px] font-semibold text-ink-950 transition-colors hover:bg-brass-soft"
              >
                Done
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block">
                  <span className="mb-1 block text-[11px] uppercase tracking-[0.1em] text-ink-500">Name</span>
                  <input
                    value={inviteName}
                    onChange={(e) => setInviteName(e.target.value)}
                    placeholder="Full name"
                    className="w-full rounded-lg border border-hairline bg-ink-800 px-3 py-2 text-[13px] text-ink-100 outline-none placeholder:text-ink-500 focus:border-brass/60"
                  />
                </label>
                <label className="block">
                  <span className="mb-1 block text-[11px] uppercase tracking-[0.1em] text-ink-500">Email</span>
                  <input
                    type="email"
                    value={inviteEmail}
                    onChange={(e) => setInviteEmail(e.target.value)}
                    placeholder="name@email.com"
                    className="w-full rounded-lg border border-hairline bg-ink-800 px-3 py-2 text-[13px] text-ink-100 outline-none placeholder:text-ink-500 focus:border-brass/60"
                  />
                </label>
              </div>

              {/* role picker */}
              <div className="grid gap-2 sm:grid-cols-3">
                {INVITE_ROLES.map((r) => (
                  <motion.button
                    key={r.key}
                    type="button"
                    onClick={() => setInviteRole(r.key)}
                    animate={{ scale: inviteRole === r.key ? 1 : 0.97 }}
                    transition={{ type: "spring", stiffness: 300, damping: 22 }}
                    className={cn(
                      "rounded-xl border p-3 text-left transition-colors",
                      inviteRole === r.key ? "bg-ink-800" : "border-hairline hover:border-ink-700"
                    )}
                    style={inviteRole === r.key ? { borderColor: r.color } : undefined}
                  >
                    <p className="text-[12px] font-semibold" style={{ color: r.color }}>{r.label}</p>
                    <p className="mt-1 text-[11px] leading-snug text-ink-500">{r.desc}</p>
                  </motion.button>
                ))}
              </div>

              {/* live mini permission preview */}
              <div className="rounded-xl border border-hairline bg-ink-800/50 p-3">
                <p className="mb-2 text-[11px] uppercase tracking-[0.1em] text-ink-500">Scope preview</p>
                <div className="flex flex-wrap gap-1.5">
                  <AnimatePresence initial={false}>
                    {INVITE_PREVIEW[inviteRole].map((s) => (
                      <motion.span
                        key={s}
                        initial={{ scale: 0.8, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        exit={{ scale: 0.8, opacity: 0 }}
                        transition={{ duration: 0.18 }}
                        className="rounded-full border px-2.5 py-1 text-[11px] font-medium"
                        style={{ borderColor: `${TEAL}55`, backgroundColor: `${TEAL}14`, color: TEAL }}
                      >
                        {s}
                      </motion.span>
                    ))}
                  </AnimatePresence>
                  {INVITE_PREVIEW[inviteRole].length === 0 && (
                    <span className="text-[12px] text-ink-500">No direct access — parent-managed.</span>
                  )}
                  <span
                    className="inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-medium"
                    style={{ borderColor: `${VIOLET}44`, color: VIOLET }}
                  >
                    <Lock className="h-3 w-3" /> Memory &amp; Twin
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-between gap-3 border-t border-hairline pt-4">
                <p className="flex items-center gap-1.5 text-[11px] text-ink-500">
                  <Lock className="h-3 w-3" style={{ color: VIOLET }} />
                  Memory &amp; Twin are never shared.
                </p>
                <button
                  type="button"
                  onClick={submitInvite}
                  disabled={inviteMut.isPending || !inviteEmail.includes("@") || inviteName.trim().length === 0}
                  className="rounded-full bg-brass px-5 py-2 text-[13px] font-semibold text-ink-950 transition-colors hover:bg-brass-soft disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {inviteMut.isPending ? "Sending…" : "Send invite"}
                </button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* footer note */}
      <motion.footer
        initial={{ opacity: 0 }}
        whileInView={{ opacity: 1 }}
        viewport={{ once: true, margin: "-20%" }}
        transition={{ duration: 0.4 }}
        className="mt-12 text-center"
      >
        <p className="mx-auto max-w-[560px] text-[12px] leading-relaxed text-ink-500">
          One household, one balance sheet — but your Memory and Digital Twin stay yours. Shared money
          is teal; personal figures on your Dashboard are never restyled.
        </p>
        <Link to="/life" className="mt-2 inline-block text-[12px] font-medium text-brass transition-colors hover:text-brass-soft">
          Plan the household's next 35 years →
        </Link>
      </motion.footer>
    </div>
  );
}
