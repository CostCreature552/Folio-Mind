import { useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Link } from "react-router";
import { cn } from "@/lib/utils";
import { trpc } from "@/providers/trpc";
import { Skeleton } from "@/components/ui/skeleton";
import { Slider } from "@/components/ui/slider";
import {
  Field,
  TextInput,
  ToggleRow,
  Segmented,
  ChipSelect,
  LimitEditor,
} from "@/components/settings/controls";

const EASE = [0.22, 1, 0.36, 1] as [number, number, number, number];

const SECTIONS = [
  { id: "profile", label: "Investor Profile" },
  { id: "financials", label: "Financials" },
  { id: "goals", label: "Goals & Horizon" },
  { id: "preferences", label: "Preferences" },
  { id: "committee", label: "Committee" },
] as const;

type SectionId = (typeof SECTIONS)[number]["id"];

const RISK_LABELS = ["Conservative", "Moderate", "Balanced", "Moderate-Aggressive", "Aggressive"];
const EXPERIENCE = ["<1 year", "1–3 years", "3–10 years", "10+ years"];
const MARKETS = ["US", "India", "UAE", "UK/EU", "Japan"];
const INDUSTRIES = ["Technology", "Semiconductors", "Energy", "Real Estate", "Financials", "Healthcare", "Industrials", "Gold"];

/* ------------------------------- toast ------------------------------- */
function useToast() {
  const [toast, setToast] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const show = (msg: string) => {
    clearTimeout(timer.current);
    setToast(msg);
    timer.current = setTimeout(() => setToast(null), 2400);
  };
  const node = (
    <AnimatePresence>
      {toast && (
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 8 }}
          transition={{ duration: 0.25 }}
          className="fixed bottom-24 left-1/2 z-50 -translate-x-1/2 rounded-full border border-brass/40 bg-ink-800 px-4 py-2 text-[13px] font-medium text-brass shadow-card"
        >
          {toast}
        </motion.div>
      )}
    </AnimatePresence>
  );
  return { show, node };
}

/* --------------------------- profile form state --------------------------- */
interface ProfileForm {
  age: string;
  country: string;
  taxResidency: string;
  occupation: string;
  experience: string;
  riskTolerance: number; // 1..5
  style: string;
  monthlyIncome: string;
  monthlyExpenses: string;
  savings: string;
  emergencyFundMonths: string;
  debtTotal: string;
  monthlyBudget: string;
  horizonYears: string;
  liquidityNeeds: string;
  preferredMarkets: string[];
  preferredIndustries: string[];
}

const EMPTY_FORM: ProfileForm = {
  age: "",
  country: "",
  taxResidency: "",
  occupation: "AI Engineer",
  experience: "1–3 years",
  riskTolerance: 4,
  style: "Growth",
  monthlyIncome: "",
  monthlyExpenses: "",
  savings: "",
  emergencyFundMonths: "",
  debtTotal: "",
  monthlyBudget: "",
  horizonYears: "",
  liquidityNeeds: "Low — none expected 3 yrs",
  preferredMarkets: [],
  preferredIndustries: [],
};

const num = (s: string) => {
  const n = Number(s);
  return s === "" || Number.isNaN(n) ? undefined : n;
};

export default function Settings() {
  const { data: profile, isLoading } = trpc.profile.get.useQuery();
  const utils = trpc.useUtils();
  const upsert = trpc.profile.upsert.useMutation({
    onSuccess: () => {
      utils.profile.get.invalidate();
      show("Saved ✓");
      setDirty(false);
    },
  });
  const { show, node: toastNode } = useToast();

  const [active, setActive] = useState<SectionId>("profile");
  const [form, setForm] = useState<ProfileForm>(EMPTY_FORM);
  const [dirty, setDirty] = useState(false);

  // preferences (local demo state)
  const [prefs, setPrefs] = useState({
    briefTime: "06:30",
    currency: "AED",
    notifRecs: true,
    notifWarnings: true,
    notifNews: false,
    notifReflection: true,
    memorize: true,
  });
  const [policy, setPolicy] = useState({ sectorMax: 25, stockMax: 15, cashMin: 8, betaMax: 1.4 });
  const [intensity, setIntensity] = useState(1); // 0 lenient, 1 standard, 2 ruthless

  const set = <K extends keyof ProfileForm>(k: K, v: ProfileForm[K]) => {
    setForm((f) => ({ ...f, [k]: v }));
    setDirty(true);
  };

  useEffect(() => {
    if (!profile) return;
    setForm({
      age: profile.age?.toString() ?? "",
      country: profile.country ?? "",
      taxResidency: profile.taxResidency ?? "",
      occupation: "AI Engineer",
      experience: profile.experience ?? "1–3 years",
      riskTolerance: Math.max(1, RISK_LABELS.indexOf(profile.riskTolerance ?? "Moderate-Aggressive") + 1),
      style: profile.style ?? "Growth",
      monthlyIncome: profile.annualIncome ? Math.round(profile.annualIncome / 12).toString() : "",
      monthlyExpenses: profile.monthlyExpenses?.toString() ?? "",
      savings: profile.savings?.toString() ?? "",
      emergencyFundMonths: profile.emergencyFundMonths?.toString() ?? "",
      debtTotal: profile.debtTotal?.toString() ?? "",
      monthlyBudget: profile.monthlyBudget?.toString() ?? "",
      horizonYears: profile.horizonYears?.toString() ?? "",
      liquidityNeeds: profile.liquidityNeeds ?? "Low — none expected 3 yrs",
      preferredMarkets: profile.preferredMarkets ?? [],
      preferredIndustries: profile.preferredIndustries ?? [],
    });
  }, [profile]);

  const completeness = useMemo(() => {
    const values = [
      form.age, form.country, form.taxResidency, form.experience, form.style,
      form.monthlyIncome, form.monthlyExpenses, form.savings, form.emergencyFundMonths,
      form.monthlyBudget, form.horizonYears, form.liquidityNeeds,
    ];
    const filled = values.filter((v) => v !== "" && v != null).length
      + (form.preferredMarkets.length ? 1 : 0)
      + (form.preferredIndustries.length ? 1 : 0);
    return Math.round((filled / (values.length + 2)) * 100);
  }, [form]);

  const derived = useMemo(() => {
    const inc = Number(form.monthlyIncome) || 0;
    const exp = Number(form.monthlyExpenses) || 0;
    const debt = Number(form.debtTotal) || 0;
    const sav = Number(form.savings) || 0;
    const rate = inc > 0 ? Math.round(((inc - exp) / inc) * 100) : 0;
    const dti = inc > 0 ? Math.round((debt / (inc * 12)) * 100) : 0;
    const surplus = Math.max(0, inc - exp);
    return { rate, dti, surplus, sav };
  }, [form.monthlyIncome, form.monthlyExpenses, form.debtTotal, form.savings]);

  const save = () => {
    upsert.mutate({
      age: num(form.age),
      country: form.country || undefined,
      taxResidency: form.taxResidency || undefined,
      annualIncome: num(form.monthlyIncome) != null ? num(form.monthlyIncome)! * 12 : undefined,
      monthlyExpenses: num(form.monthlyExpenses),
      savings: num(form.savings),
      emergencyFundMonths: num(form.emergencyFundMonths),
      debtTotal: num(form.debtTotal),
      monthlyBudget: num(form.monthlyBudget),
      experience: form.experience,
      riskTolerance: RISK_LABELS[form.riskTolerance - 1] ?? "Moderate-Aggressive",
      style: form.style,
      horizonYears: num(form.horizonYears),
      preferredMarkets: form.preferredMarkets,
      preferredIndustries: form.preferredIndustries,
      liquidityNeeds: form.liquidityNeeds,
    });
  };

  const discard = () => {
    setDirty(false);
    if (profile) {
      // re-trigger hydration effect
      setForm((f) => ({ ...f }));
      utils.profile.get.refetch();
    }
  };

  const panelProps = {
    initial: { opacity: 0, y: 6 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.2, ease: EASE },
  } as const;

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-4 w-full max-w-xl" />
        <Skeleton className="h-96 rounded-[14px]" />
      </div>
    );
  }

  return (
    <div>
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: EASE }}
        className="space-y-2"
      >
        <p className="fm-eyebrow">FolioMind</p>
        <h1 className="font-serif text-[34px] tracking-[-0.02em] text-ink-100">Profile &amp; Settings</h1>
        <div className="flex items-center gap-3 pt-1">
          <div className="h-1.5 w-48 overflow-hidden rounded-full bg-ink-700">
            <motion.div
              className="h-full rounded-full bg-brass"
              animate={{ width: `${completeness}%` }}
              transition={{ duration: 0.5, ease: EASE }}
            />
          </div>
          <span className="font-mono text-[12px] tabular-nums text-ink-400">
            Profile completeness {completeness}%
          </span>
        </div>
      </motion.div>

      <div className="mt-8 flex gap-10">
        {/* Sub-nav */}
        <nav className="sticky top-24 hidden w-[200px] shrink-0 self-start space-y-1 md:block">
          {SECTIONS.map((s) => (
            <button
              key={s.id}
              onClick={() => setActive(s.id)}
              className={cn(
                "block w-full rounded-md px-3 py-2 text-left text-[13px] font-medium transition-colors",
                active === s.id
                  ? "border-l-2 border-brass bg-ink-800 text-ink-100"
                  : "border-l-2 border-transparent text-ink-400 hover:text-ink-100",
              )}
            >
              {s.label}
            </button>
          ))}
        </nav>

        {/* Panels */}
        <div className="min-w-0 max-w-[720px] flex-1 pb-28">
          {/* Panel 1 — Investor Profile */}
          {active === "profile" && (
            <motion.section key="profile" {...panelProps} className="space-y-6">
              <div className="fm-card flex items-center gap-5 p-6">
                <img
                  src="/avatar-ashwin.png"
                  alt="Ashwin"
                  className="h-24 w-24 rounded-full border-2 border-brass object-cover"
                />
                <div>
                  <p className="font-serif text-[24px] text-ink-100">Ashwin</p>
                  <p className="text-[13px] text-ink-400">Member since Nov 2024 · Dubai, UAE</p>
                </div>
              </div>
              <div className="fm-card grid gap-5 p-6 sm:grid-cols-2">
                <Field label="Age"><TextInput type="number" value={form.age} onChange={(e) => set("age", e.target.value)} /></Field>
                <Field label="Country"><TextInput value={form.country} onChange={(e) => set("country", e.target.value)} /></Field>
                <Field label="Tax residency"><TextInput value={form.taxResidency} onChange={(e) => set("taxResidency", e.target.value)} /></Field>
                <Field label="Occupation"><TextInput value={form.occupation} onChange={(e) => set("occupation", e.target.value)} /></Field>
                <Field label="Experience">
                  <Segmented options={EXPERIENCE} value={form.experience} onChange={(v) => set("experience", v)} />
                </Field>
                <Field label="Investment style">
                  <Segmented options={["Value", "Growth", "Income", "Balanced"]} value={form.style} onChange={(v) => set("style", v)} />
                </Field>
                <Field label={`Risk tolerance — ${RISK_LABELS[form.riskTolerance - 1]}`} className="sm:col-span-2">
                  <Slider
                    min={1}
                    max={5}
                    step={1}
                    value={[form.riskTolerance]}
                    onValueChange={([v]) => set("riskTolerance", v ?? 1)}
                    className="mt-2 [&_[data-slot=slider-range]]:bg-brass [&_[data-slot=slider-thumb]]:border-brass"
                  />
                  <div className="mt-1.5 flex justify-between text-[11px] text-ink-500">
                    <span>Conservative</span><span>Aggressive</span>
                  </div>
                </Field>
              </div>
            </motion.section>
          )}

          {/* Panel 2 — Financials */}
          {active === "financials" && (
            <motion.section key="financials" {...panelProps} className="space-y-6">
              <div className="fm-card grid gap-5 p-6 sm:grid-cols-2">
                <Field label="Monthly income (AED)"><TextInput type="number" value={form.monthlyIncome} onChange={(e) => set("monthlyIncome", e.target.value)} /></Field>
                <Field label="Monthly expenses (AED)"><TextInput type="number" value={form.monthlyExpenses} onChange={(e) => set("monthlyExpenses", e.target.value)} /></Field>
                <Field label="Monthly savings (AED)"><TextInput type="number" value={form.savings} onChange={(e) => set("savings", e.target.value)} /></Field>
                <Field label="Emergency fund (months)"><TextInput type="number" value={form.emergencyFundMonths} onChange={(e) => set("emergencyFundMonths", e.target.value)} /></Field>
                <Field label="Total debt (AED)"><TextInput type="number" value={form.debtTotal} onChange={(e) => set("debtTotal", e.target.value)} /></Field>
                <Field label="Monthly investment budget (AED)"><TextInput type="number" value={form.monthlyBudget} onChange={(e) => set("monthlyBudget", e.target.value)} /></Field>
              </div>
              <motion.div layout className="fm-card border-brass/25 p-5">
                <p className="fm-eyebrow">Derived — computed live</p>
                <p className="mt-2 font-mono text-[15px] tabular-nums text-ink-100">
                  Savings rate <span className="text-brass">{derived.rate}%</span>
                  {"  ·  "}Debt-to-income <span className="text-brass">{derived.dti}%</span>
                  {"  ·  "}Investable surplus <span className="text-brass">AED {derived.surplus.toLocaleString()}/mo</span>
                </p>
                {Number(form.monthlyBudget) > 0 && derived.surplus > Number(form.monthlyBudget) * 2 && (
                  <motion.span
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="mt-3 inline-block rounded-full border border-brass/30 bg-brass/10 px-3 py-1 text-[12px] font-medium text-brass"
                  >
                    Budget is conservative — consider raising your monthly budget
                  </motion.span>
                )}
              </motion.div>
            </motion.section>
          )}

          {/* Panel 3 — Goals & Horizon */}
          {active === "goals" && (
            <motion.section key="goals" {...panelProps} className="space-y-6">
              <div className="fm-card grid gap-5 p-6 sm:grid-cols-2">
                <Field label="Investment horizon (years)"><TextInput type="number" value={form.horizonYears} onChange={(e) => set("horizonYears", e.target.value)} placeholder="25" /></Field>
                <Field label="Liquidity needs"><TextInput value={form.liquidityNeeds} onChange={(e) => set("liquidityNeeds", e.target.value)} /></Field>
                <Field label="Preferred markets" className="sm:col-span-2">
                  <ChipSelect
                    options={MARKETS}
                    selected={form.preferredMarkets}
                    onToggle={(v) => set("preferredMarkets", form.preferredMarkets.includes(v) ? form.preferredMarkets.filter((m) => m !== v) : [...form.preferredMarkets, v])}
                  />
                </Field>
                <Field label="Preferred industries" className="sm:col-span-2">
                  <ChipSelect
                    options={INDUSTRIES}
                    selected={form.preferredIndustries}
                    onToggle={(v) => set("preferredIndustries", form.preferredIndustries.includes(v) ? form.preferredIndustries.filter((m) => m !== v) : [...form.preferredIndustries, v])}
                  />
                </Field>
              </div>
              <div className="fm-card divide-y divide-hairline">
                <div className="px-6 pt-5 pb-3"><p className="fm-eyebrow">Linked goals</p></div>
                {[
                  { name: "House Down Payment", pct: 34 },
                  { name: "Emergency Fund", pct: 70 },
                  { name: "Financial Independence", pct: 9 },
                ].map((g) => (
                  <div key={g.name} className="flex items-center justify-between px-6 py-3.5">
                    <p className="text-[14px] text-ink-100">{g.name}</p>
                    <div className="flex items-center gap-4">
                      <span className="font-mono text-[12px] tabular-nums text-brass">{g.pct}%</span>
                      <Link to="/goals" className="text-[12px] font-medium text-ink-400 hover:text-brass">Edit →</Link>
                    </div>
                  </div>
                ))}
              </div>
            </motion.section>
          )}

          {/* Panel 4 — Preferences */}
          {active === "preferences" && (
            <motion.section key="preferences" {...panelProps} className="space-y-6">
              <div className="fm-card grid gap-5 p-6 sm:grid-cols-2">
                <Field label="Daily brief delivery">
                  <TextInput type="time" value={prefs.briefTime} onChange={(e) => { setPrefs((p) => ({ ...p, briefTime: e.target.value })); show("Saved ✓"); }} />
                </Field>
                <Field label="Currency display">
                  <Segmented options={["AED", "USD"]} value={prefs.currency} onChange={(v) => { setPrefs((p) => ({ ...p, currency: v })); show("Saved ✓"); }} />
                </Field>
              </div>
              <div className="fm-card divide-y divide-hairline px-6 py-2">
                <ToggleRow label="New recommendations" detail="Committee verdicts as they're issued" checked={prefs.notifRecs} onChange={(v) => { setPrefs((p) => ({ ...p, notifRecs: v })); show("Saved ✓"); }} />
                <ToggleRow label="Warnings" detail="Concentration, drift, risk flags" checked={prefs.notifWarnings} onChange={(v) => { setPrefs((p) => ({ ...p, notifWarnings: v })); show("Saved ✓"); }} />
                <ToggleRow label="News digest" checked={prefs.notifNews} onChange={(v) => { setPrefs((p) => ({ ...p, notifNews: v })); show("Saved ✓"); }} />
                <ToggleRow label="Weekly reflection" detail="Memory recap every Sunday" checked={prefs.notifReflection} onChange={(v) => { setPrefs((p) => ({ ...p, notifReflection: v })); show("Saved ✓"); }} />
              </div>
              <div className="fm-card border-[#8B7FD4]/25 px-6 py-2">
                <ToggleRow
                  violet
                  label="Memorize my decisions"
                  detail="Powers the Memory page — reasons, outcomes, learned habits"
                  checked={prefs.memorize}
                  onChange={(v) => { setPrefs((p) => ({ ...p, memorize: v })); show("Saved ✓"); }}
                />
              </div>
            </motion.section>
          )}

          {/* Panel 5 — Committee */}
          {active === "committee" && (
            <motion.section key="committee" {...panelProps} className="space-y-6">
              <div className="fm-card p-6">
                <p className="text-[15px] font-medium text-ink-100">How strict should your committee be?</p>
                <p className="mt-1 text-[13px] text-ink-400">Policy limits the risk stage enforces before any recommendation reaches you.</p>
                <div className="mt-5 grid gap-4 sm:grid-cols-2">
                  <LimitEditor label="US Tech max weight" value={policy.sectorMax} max={40} onChange={(v) => setPolicy((p) => ({ ...p, sectorMax: v }))} />
                  <LimitEditor label="Single stock max" value={policy.stockMax} max={30} onChange={(v) => setPolicy((p) => ({ ...p, stockMax: v }))} />
                  <LimitEditor label="Minimum cash" value={policy.cashMin} max={20} onChange={(v) => setPolicy((p) => ({ ...p, cashMin: v }))} />
                  <LimitEditor label="Max beta" value={policy.betaMax} min={0.5} max={2} unit="β" onChange={(v) => setPolicy((p) => ({ ...p, betaMax: v }))} />
                </div>
              </div>
              <div className="fm-card p-6">
                <p className="text-[15px] font-medium text-ink-100">Devil's Advocate intensity</p>
                <div className="mt-4">
                  <Slider
                    min={0}
                    max={2}
                    step={1}
                    value={[intensity]}
                    onValueChange={([v]) => { setIntensity(v ?? 1); show("Saved ✓"); }}
                    className="[&_[data-slot=slider-range]]:bg-brass [&_[data-slot=slider-thumb]]:border-brass"
                  />
                  <div className="mt-2 flex justify-between text-[12px]">
                    {["Lenient", "Standard", "Ruthless"].map((l, i) => (
                      <span key={l} className={i === intensity ? "font-medium text-brass" : "text-ink-500"}>{l}</span>
                    ))}
                  </div>
                </div>
              </div>
              <div className="fm-card p-6">
                <p className="fm-eyebrow">Scoring weights</p>
                <div className="mt-4 space-y-3">
                  {[
                    { k: "Valuation", w: 25 },
                    { k: "Momentum", w: 20 },
                    { k: "Quality", w: 20 },
                    { k: "Macro fit", w: 15 },
                    { k: "Risk fit", w: 12 },
                    { k: "Diversification", w: 8 },
                  ].map((r, i) => (
                    <div key={r.k} className="flex items-center gap-3">
                      <span className="w-28 text-[13px] text-ink-400">{r.k}</span>
                      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-ink-700">
                        <motion.div
                          className="h-full rounded-full bg-brass"
                          initial={{ width: 0 }}
                          animate={{ width: `${r.w * 3}%` }}
                          transition={{ duration: 0.8, delay: i * 0.06, ease: EASE }}
                        />
                      </div>
                      <span className="w-10 text-right font-mono text-[12px] tabular-nums text-brass">{r.w}%</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="fm-card border-brass/25 p-5">
                <p className="text-[13px] leading-relaxed text-ink-400">
                  <span className="font-medium text-brass">Note:</span> Stricter rules → fewer, higher-confidence recommendations.
                </p>
              </div>
            </motion.section>
          )}
        </div>
      </div>

      {/* Unsaved changes bar */}
      <AnimatePresence>
        {dirty && (
          <motion.div
            initial={{ y: 80, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 80, opacity: 0 }}
            transition={{ duration: 0.2, ease: EASE }}
            className="fixed bottom-0 left-0 right-0 z-40 border-t border-hairline bg-ink-900/95 backdrop-blur"
          >
            <div className="mx-auto flex max-w-[1280px] items-center justify-between px-8 py-3">
              <p className="text-[13px] text-ink-400">You have unsaved changes</p>
              <div className="flex gap-3">
                <button onClick={discard} className="rounded-md border border-ink-700 px-4 py-2 text-[13px] font-medium text-ink-400 hover:text-ink-100">
                  Discard
                </button>
                <button
                  onClick={save}
                  disabled={upsert.isPending}
                  className="rounded-md bg-brass px-4 py-2 text-[13px] font-medium text-ink-950 transition-colors hover:bg-brass-soft disabled:opacity-60"
                >
                  {upsert.isPending ? "Saving…" : "Save"}
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      {toastNode}
    </div>
  );
}
