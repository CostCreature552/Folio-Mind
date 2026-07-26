import { NavLink } from "react-router";
import {
  LayoutDashboard,
  PieChart,
  Globe2,
  Microscope,
  Eye,
  Target,
  Newspaper,
  History,
  Brain,
  Fingerprint,
  BadgeCheck,
  Ghost,
  Network,
  Users,
  GitBranch,
  Bot,
  Wallet,
  Rss,
  ShieldAlert,
  Settings,
} from "lucide-react";
import { cn } from "@/lib/utils";

export const NAV_ITEMS = [
  { label: "Dashboard", to: "/", icon: LayoutDashboard },
  { label: "Portfolio", to: "/portfolio", icon: PieChart },
  { label: "Markets", to: "/markets", icon: Globe2 },
  { label: "Research", to: "/research", icon: Microscope },
  { label: "Watchlist", to: "/watchlist", icon: Eye },
  { label: "Goals", to: "/goals", icon: Target },
  { label: "Daily Brief", to: "/brief", icon: Newspaper },
  { label: "Timeline", to: "/timeline", icon: History },
  { label: "Memory", to: "/memory", icon: Brain },
  { label: "Digital Twin", to: "/twin", icon: Fingerprint },
  { label: "Accuracy", to: "/accuracy", icon: BadgeCheck },
  { label: "Shadow Portfolio", to: "/shadow", icon: Ghost },
  { label: "Knowledge Graph", to: "/graph", icon: Network },
  { label: "Household", to: "/household", icon: Users },
  { label: "Life Simulator", to: "/life", icon: GitBranch },
  { label: "Agents", to: "/agents", icon: Bot },
  { label: "Money", to: "/money", icon: Wallet },
  { label: "News", to: "/news", icon: Rss },
  { label: "Risk", to: "/risk", icon: ShieldAlert },
  { label: "Settings", to: "/settings", icon: Settings },
] as const;

const MARKET_DOTS = [
  { label: "US open", on: true },
  { label: "India closed", on: false },
  { label: "UAE open", on: true },
];

/** Sidebar nav content: logo mark, 12-route nav, market status dots. */
export default function Navbar() {
  return (
    <div className="flex h-full flex-col">
      {/* Logo */}
      <div className="flex h-14 items-center gap-2.5 border-b border-hairline px-5">
        <img src="/logo.svg" alt="FolioMind" className="h-6 w-6" />
        <span className="font-serif text-[18px] font-medium tracking-tight text-ink-100">FolioMind</span>
      </div>

      {/* Nav */}
      <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 py-4">
        {NAV_ITEMS.map(({ label, to, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === "/"}
            className={({ isActive }) =>
              cn(
                "relative flex items-center gap-3 rounded-md px-3 py-2 text-[13.5px] font-medium transition-colors duration-200",
                isActive
                  ? "bg-ink-800 text-brass before:absolute before:left-0 before:top-1.5 before:h-[calc(100%-12px)] before:w-[2px] before:rounded-full before:bg-brass"
                  : "text-ink-400 hover:bg-ink-800/60 hover:text-ink-100"
              )
            }
          >
            <Icon className="h-4 w-4 shrink-0" strokeWidth={1.75} />
            {label}
          </NavLink>
        ))}
      </nav>

      {/* Market status dots */}
      <div className="border-t border-hairline px-5 py-4">
        <p className="fm-eyebrow mb-2.5 text-[11px]">Markets</p>
        <ul className="space-y-1.5">
          {MARKET_DOTS.map((m) => (
            <li key={m.label} className="flex items-center gap-2 text-[12px] text-ink-400">
              <span
                className={cn("h-1.5 w-1.5 rounded-full", m.on ? "bg-signal-up" : "bg-signal-down")}
                aria-hidden
              />
              {m.label}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
