/* Household page — shared types, tokens and design-number fallbacks.
   Fallbacks mirror design-p4.md §4 so visuals stay alive without seed data. */

export const TEAL = "#4FB3A9";
export const TEAL_SOFT = "#3A7A74";
export const VIOLET = "#8B7FD4";
export const BLUE = "#5B8DEF";
export const BRASS = "#C9A45C";
export const AMBER = "#E8B64C";

export type MemberRole = "owner" | "parent" | "member" | "child" | "advisor";

export interface ViewMember {
  id: number;
  key: "ashwin" | "sara" | "ayaan" | "priya" | "other";
  name: string;
  relationship: string;
  role: MemberRole;
  netWorthAed: number;
  portfolioLine: string; // e.g. "Portfolio AED 368,200 + cash 44,650"
  dayChangePct: number | null;
  lastActive: string;
  avatarSrc: string | null;
  initial: string;
  note?: string;
  status: "active" | "invited";
  donut: Array<{ label: string; value: number; color: string }>;
}

export const ROLE_BADGE: Record<string, { label: string; color: string }> = {
  owner: { label: "ADMIN", color: BRASS },
  parent: { label: "ADMIN", color: BRASS },
  member: { label: "MEMBER", color: TEAL },
  child: { label: "PARENT-MANAGED", color: VIOLET },
  advisor: { label: "ADVISOR", color: BLUE },
};

export const FALLBACK_MEMBERS: ViewMember[] = [
  {
    id: 1, key: "ashwin", name: "Ashwin Nair", relationship: "Self · 22", role: "owner",
    netWorthAed: 412_850, portfolioLine: "Portfolio AED 368,200 + cash 44,650",
    dayChangePct: 1.24, lastActive: "Active now", avatarSrc: "/avatar-ashwin.png", initial: "A",
    status: "active",
    donut: [
      { label: "Portfolio", value: 368_200, color: TEAL },
      { label: "Cash", value: 44_650, color: "#6B7484" },
    ],
  },
  {
    id: 2, key: "sara", name: "Sara Nair", relationship: "Spouse", role: "member",
    netWorthAed: 244_450, portfolioLine: "AED 244,450",
    dayChangePct: 0.9, lastActive: "Active 2h ago", avatarSrc: "/avatar-sara.png", initial: "S",
    note: "Joint approval required over AED 10,000",
    status: "active",
    donut: [
      { label: "Portfolio", value: 218_300, color: TEAL },
      { label: "Cash", value: 26_150, color: "#6B7484" },
    ],
  },
  {
    id: 3, key: "ayaan", name: "Ayaan Nair", relationship: "Child · 4", role: "child",
    netWorthAed: 41_600, portfolioLine: "Education Fund AED 41,600",
    dayChangePct: 0.4, lastActive: "Managed by Ashwin until 18", avatarSrc: "/avatar-ayaan.png", initial: "A",
    status: "active",
    donut: [
      { label: "Global equity (60)", value: 24_960, color: BRASS },
      { label: "Global bond (40)", value: 16_640, color: "#6B7484" },
    ],
  },
  {
    id: 4, key: "priya", name: "Priya Menon", relationship: "Family advisor", role: "advisor",
    netWorthAed: 0, portfolioLine: "Read-only — no assets on platform",
    dayChangePct: null, lastActive: "Viewed Q1 review · 5h ago", avatarSrc: "/avatar-priya.png", initial: "P",
    status: "invited",
    donut: [],
  },
];

export interface MatrixRow {
  member: string;
  view: boolean;
  goals: boolean;
  propose: boolean;
  execute: boolean;
  manageMembers: boolean;
  memoryTwin: "self" | "locked";
  note?: string;
}

export const FALLBACK_MATRIX: MatrixRow[] = [
  { member: "Ashwin Nair", view: true, goals: true, propose: true, execute: true, manageMembers: true, memoryTwin: "self" },
  { member: "Sara Nair", view: true, goals: true, propose: true, execute: false, manageMembers: false, memoryTwin: "locked", note: "Joint approval required over AED 10,000" },
  { member: "Ayaan Nair", view: false, goals: false, propose: false, execute: false, manageMembers: false, memoryTwin: "locked", note: "Auto-unlocks: view at 13, propose at 18" },
  { member: "Priya Menon", view: true, goals: false, propose: false, execute: false, manageMembers: false, memoryTwin: "locked" },
];

export interface HouseholdTree {
  parentsPortfolioAed: number;
  educationFund: { currentAed: number; targetAed: number; monthlyAed: number; split: { ashwin: number; sara: number }; note: string };
  sharedEmergencyFund: { currentAed: number; targetAed: number; monthlyAed: number; note: string };
  retirementJointFi: { earmarkedAed: number; targetAed: number; note: string };
  thursdayClub: { totalAed: number; ashwinStakeAed: number; members: number; note: string };
}

export const FALLBACK_TREE: HouseholdTree = {
  parentsPortfolioAed: 631_150,
  educationFund: { currentAed: 41_600, targetAed: 120_000, monthlyAed: 1_500, split: { ashwin: 1_000, sara: 500 }, note: "60/40 · funded ~2033" },
  sharedEmergencyFund: { currentAed: 22_500, targetAed: 49_200, monthlyAed: 2_000, note: "4.2 → 6 months of AED 8,200" },
  retirementJointFi: { earmarkedAed: 96_400, targetAed: 2_600_000, note: "see Life Simulator" },
  thursdayClub: { totalAed: 18_000, ashwinStakeAed: 6_000, members: 4, note: "view-only · votes off-platform" },
};

export interface ViewGoal {
  id: number;
  name: string;
  currentAed: number;
  targetAed: number;
  fundedBy: string;
  eta: string;
  splits: Array<{ label: string; pct: number; monthly: string }>;
}

export const FALLBACK_GOALS: ViewGoal[] = [
  {
    id: 1, name: "Ayaan Education Fund", currentAed: 41_600, targetAed: 120_000,
    fundedBy: "Funded by: Ashwin + Sara", eta: "~2033",
    splits: [
      { label: "Ashwin", pct: 67, monthly: "AED 1,000/mo" },
      { label: "Sara", pct: 33, monthly: "AED 500/mo" },
    ],
  },
  {
    id: 2, name: "Shared Emergency Fund", currentAed: 22_500, targetAed: 49_200,
    fundedBy: "Funded by: Ashwin", eta: "~14 mo",
    splits: [{ label: "Ashwin", pct: 100, monthly: "AED 2,000/mo" }],
  },
  {
    id: 3, name: "Retirement (joint FI)", currentAed: 96_400, targetAed: 2_600_000,
    fundedBy: "Funded by: Ashwin + Sara", eta: "~2055",
    splits: [
      { label: "Ashwin", pct: 60, monthly: "AED 1,800/mo" },
      { label: "Sara", pct: 40, monthly: "AED 1,200/mo" },
    ],
  },
];

export type FeedType = "contribution" | "access" | "approval" | "rebalance";

export interface FeedItem {
  id: string;
  type: FeedType;
  text: string;
  time: string;
  memberKey?: string;
  link?: string;
}

export const FALLBACK_FEED: FeedItem[] = [
  { id: "f1", type: "contribution", text: "Sara contributed AED 500 to Ayaan Education Fund", time: "2h", memberKey: "sara" },
  { id: "f2", type: "access", text: "Priya viewed Household Q1 review", time: "5h", memberKey: "priya" },
  { id: "f3", type: "approval", text: "Joint approval requested: AED 12,000 VWO purchase — awaiting Sara", time: "1d", memberKey: "ashwin" },
  { id: "f4", type: "contribution", text: "Ashwin increased Shared EF contribution to AED 2,000/mo", time: "3d", memberKey: "ashwin" },
  { id: "f5", type: "rebalance", text: "Education fund rebalanced 60/40 by committee", time: "6d" },
  { id: "f6", type: "rebalance", text: "Sara accepted recommendation #61 (EM +4%)", time: "1w", memberKey: "sara", link: "/accuracy" },
  { id: "f7", type: "contribution", text: "Thursday Club dividend AED 210 received", time: "1w" },
  { id: "f8", type: "access", text: "Priya's read-only access renewed", time: "2w", memberKey: "priya" },
];

/** 12-month household net-worth sparkline series (AED thousands), design fallback. */
export const FALLBACK_SPARK = [612, 624, 619, 638, 652, 647, 669, 681, 675, 694, 708, 721.4];

export interface PendingApproval {
  id: string;
  title: string;
  amountAed: number;
  proposedBy: string;
  awaiting: string;
  reason: string;
  hoursRemaining: number;
}

export const FALLBACK_APPROVAL: PendingApproval = {
  id: "vwo-12000",
  title: "VWO purchase — AED 12,000",
  amountAed: 12_000,
  proposedBy: "Ashwin Nair",
  awaiting: "Sara Nair",
  reason: "Exceeds AED 10,000 joint-approval threshold",
  hoursRemaining: 22,
};

export function fmtAed(n: number): string {
  return n.toLocaleString("en-US", { maximumFractionDigits: 0 });
}

/** Classify a seeded activity row into a feed type by its action/detail text. */
export function classifyActivity(action: string, detail: string): FeedType {
  const s = `${action} ${detail}`.toLowerCase();
  if (s.includes("approv")) return "approval";
  if (s.includes("view") || s.includes("access") || s.includes("invit")) return "access";
  if (s.includes("rebalance") || s.includes("recommendation") || s.includes("dividend")) return "rebalance";
  return "contribution";
}
