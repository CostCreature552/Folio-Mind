import { useEffect } from "react";
import { Link, Outlet, useLocation, useNavigate } from "react-router";
import { Search, Newspaper } from "lucide-react";
import Lenis from "lenis";
import { AnimatePresence, motion } from "framer-motion";
import Navbar from "@/components/Navbar";
import { useAuth } from "@/hooks/useAuth";
import { LOGIN_PATH } from "@/const";
import { cn } from "@/lib/utils";

function MarketPill({ label, open }: { label: string; open: boolean }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border border-hairline bg-ink-900 px-2.5 py-1 font-mono text-[11px] tabular-nums",
        open ? "text-signal-up" : "text-ink-500"
      )}
    >
      <span className={cn("h-1.5 w-1.5 rounded-full", open ? "bg-signal-up" : "bg-signal-down")} />
      {label} {open ? "OPEN" : "CLOSED"}
    </span>
  );
}

/** App shell: fixed 232px left sidebar + 56px TopBar + routed content (<Outlet/>). */
export default function Layout() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, isAuthenticated, isLoading, logout } = useAuth();

  // Lenis smooth scrolling for the app content
  useEffect(() => {
    const lenis = new Lenis({ duration: 1.0 });
    let raf = 0;
    const loop = (time: number) => {
      lenis.raf(time);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      lenis.destroy();
    };
  }, []);

  // ⌘K / Ctrl+K jumps to search (routes to markets for now)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        navigate("/markets");
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [navigate]);

  return (
    <div className="min-h-[100dvh] bg-ink-950">
      {/* Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[232px] border-r border-hairline bg-ink-900/60 md:block">
        <Navbar />
      </aside>

      <div className="md:pl-[232px]">
        {/* TopBar */}
        <header className="sticky top-0 z-30 flex h-14 items-center gap-4 border-b border-hairline bg-ink-950/85 px-6 backdrop-blur">
          <span className="font-mono text-[12px] tabular-nums text-ink-500">Tuesday, 14 May</span>
          <div className="hidden items-center gap-2 lg:flex">
            <MarketPill label="US" open />
            <MarketPill label="NSE" open={false} />
            <MarketPill label="DFM" open />
          </div>
          <div className="flex-1" />
          <button
            onClick={() => navigate("/markets")}
            className="flex items-center gap-2 rounded-md border border-hairline bg-ink-900 px-3 py-1.5 text-[12px] text-ink-500 transition-colors hover:border-ink-700 hover:text-ink-400"
          >
            <Search className="h-3.5 w-3.5" />
            Search
            <kbd className="rounded border border-ink-700 px-1 font-mono text-[10px] text-ink-500">⌘K</kbd>
          </button>
          <Link
            to="/brief"
            className="flex items-center gap-1.5 text-[13px] font-medium text-brass transition-colors hover:text-brass-soft"
          >
            <Newspaper className="h-4 w-4" />
            <span className="hidden sm:inline">Daily Brief</span>
          </Link>
          {/* AUTH-SLOT: wired to useAuth() */}
          {isLoading ? (
            <span className="h-8 w-20 animate-pulse rounded-full border border-hairline bg-ink-800" />
          ) : isAuthenticated && user ? (
            <div className="flex items-center gap-2.5">
              {user.avatar ? (
                <img
                  src={user.avatar}
                  alt={user.name ?? "Account"}
                  className="h-7 w-7 rounded-full border border-hairline object-cover"
                />
              ) : (
                <span className="flex h-7 w-7 items-center justify-center rounded-full border border-brass/40 bg-ink-800 font-serif text-[12px] text-brass">
                  {(user.name ?? "A").charAt(0).toUpperCase()}
                </span>
              )}
              <span className="hidden max-w-[140px] truncate text-[12.5px] font-medium text-ink-100 sm:inline">
                {user.name ?? "Account"}
              </span>
              <button
                onClick={() => logout()}
                className="rounded-full border border-hairline bg-ink-800 px-3 py-1.5 text-[12px] font-medium text-ink-400 transition-colors hover:border-brass/50 hover:text-brass"
              >
                Log out
              </button>
            </div>
          ) : (
            <Link
              to={LOGIN_PATH}
              className="rounded-full border border-hairline bg-ink-800 px-3.5 py-1.5 text-[12.5px] font-medium text-ink-100 transition-colors hover:border-brass/50 hover:text-brass"
            >
              Sign in
            </Link>
          )}
        </header>

        {/* Routed content */}
        <main className="mx-auto w-full max-w-[1280px] px-6 py-8 lg:px-8">
          <AnimatePresence mode="wait">
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            >
              <Outlet />
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
}
