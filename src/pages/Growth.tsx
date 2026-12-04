import { useState } from "react";
import { Store, ShieldCheck, Plus, Check, Star, ThumbsUp, Wrench, Target, Sparkles, PiggyBank, MessageSquare } from "lucide-react";
import AppShell from "../shell/AppShell";
import { CardHead, WrongLink, Ring, Modal, Field, useMoney } from "../components/ui";
import { PageHeader, Disclaimer } from "../components/ops";
import { panel, toast, formatDate } from "../app";
import { useLedger, balanceAt, metrics, TODAY, addDays } from "../ledger";
import { MENU, REVIEWS, plateCost, useRecipes } from "../ops";

interface Goal { id: string; name: string; desc: string; icon: typeof Store; target: number; saved: number; by: string; color: string }
const weeksUntil = (iso: string) => Math.max(1, Math.round((new Date(iso + "T12:00:00").getTime() - new Date(TODAY + "T12:00:00").getTime()) / (7 * 86400000)));

export default function Growth() {
  const s = useLedger();
  const money = useMoney();
  const recipes = useRecipes();
  const oct = metrics(s, "2026-10-01", "2026-10-31");
  const fixedMonthly = oct.labour + oct.opex;
  const savings = balanceAt(s, "1010", TODAY);
  const hst = balanceAt(s, "2200", TODAY);
  const [goals, setGoals] = useState<Goal[]>([
    { id: "shop", name: "Open my first shop", desc: "Retail bakery counter, 600 sq ft", icon: Store, target: 60000, saved: 18400, by: "2027-09-01", color: "var(--green-600)" },
    { id: "buffer", name: "Build a 3-month buffer", desc: `3 × ${money(fixedMonthly)} monthly fixed costs`, icon: ShieldCheck, target: Math.round(fixedMonthly * 3 / 100) * 100, saved: savings, by: "2027-06-30", color: "var(--ai)" },
  ]);
  const [adding, setAdding] = useState(false);
  const [ng, setNg] = useState({ name: "", target: "", by: "2027-12-31" });
  const [checks, setChecks] = useState<Record<string, boolean>>({});
  const setAsides = [
    { k: "hst", l: "HST / sales tax due Jan 31", amt: hst / 9, sub: `${money(hst)} collected and owed for Q4` },
    { k: "payroll", l: "Payroll remittance Dec 15", amt: balanceAt(s, "2300", TODAY) / 3, sub: "Source deductions withheld" },
    { k: "emergency", l: "Emergency fund", amt: 250, sub: "Toward your 3-month buffer" },
    { k: "tax", l: "Income tax instalment", amt: 180, sub: "Based on fiscal-year profit to date" },
  ];
  const totalWeekly = setAsides.reduce((t, a) => t + a.amt, 0);
  const reviewItems = REVIEWS.mentions.map((r) => { const m = MENU.find((x) => x.id === r.item)!; const pc = plateCost(m.id, recipes); return { ...r, m, margin: (m.price - pc) / m.price }; });
  const distMax = Math.max(...REVIEWS.dist);

  return (
    <AppShell title="Growth">
      <div style={{ display: "grid", gap: 16, maxWidth: 1280 }}>
        <PageHeader title="Growth & CFO" sub={<>Plan the next move · last updated {formatDate(TODAY)}</>}
          right={<button className="btn btn-primary btn-sm" onClick={() => setAdding(true)}><Plus /> New goal</button>} />

        <div className="grid gap-4 md:grid-cols-2">
          {goals.map((g, i) => {
            const pct = Math.min(1, g.saved / g.target);
            const weeks = weeksUntil(g.by);
            const weekly = Math.max(0, (g.target - g.saved) / weeks);
            return (
              <div key={g.id} className={`card fade-rise d-${i + 1}`} style={{ display: "flex", flexDirection: "column" }}>
                <CardHead title={g.name} sub={g.desc} question={`How can I reach "${g.name}" faster? I've saved ${money(g.saved)} of ${money(g.target)}.`} />
                <div style={{ padding: "16px 20px 0", display: "flex", gap: 20, alignItems: "center", flexWrap: "wrap" }}>
                  <Ring value={pct} size={120} stroke={12} color={g.color}>
                    <div><div className="serif num" style={{ fontSize: 24, fontWeight: 600 }}>{Math.round(pct * 100)}%</div><div className="xs muted">funded</div></div>
                  </Ring>
                  <div style={{ flex: "1 1 160px", display: "grid", gap: 8 }}>
                    <div className="small" style={{ display: "flex", justifyContent: "space-between" }}><span className="muted">Saved</span><span className="num" style={{ fontWeight: 650 }}>{money(g.saved)}</span></div>
                    <div className="small" style={{ display: "flex", justifyContent: "space-between" }}><span className="muted">Target</span><span className="num">{money(g.target)}</span></div>
                    <div className="small" style={{ display: "flex", justifyContent: "space-between" }}><span className="muted">By</span><span>{formatDate(g.by)}</span></div>
                    <div style={{ padding: "10px 12px", borderRadius: 12, background: "var(--green-50)", border: "1px solid var(--green-200)" }}>
                      <div className="xs" style={{ fontWeight: 600, color: "var(--green-800)" }}>Suggested weekly set-aside</div>
                      <div className="serif num" style={{ fontSize: 22, fontWeight: 600, color: "var(--green-900)" }}>{money(weekly)}<span className="small muted" style={{ fontFamily: "var(--font-sans)" }}>/week</span></div>
                      <div className="xs muted">{weeks} weeks to go</div>
                    </div>
                  </div>
                </div>
                <div style={{ padding: "12px 20px 0", display: "flex", gap: 8 }}>
                  <button className="btn btn-secondary btn-sm" onClick={() => { setGoals(goals.map((x) => x.id === g.id ? { ...x, saved: x.saved + Math.round(weekly) } : x)); toast(`${money(weekly)} moved toward "${g.name}" (demo)`); }}><PiggyBank /> Set aside this week</button>
                </div>
                <div className="card-foot" style={{ flexWrap: "wrap" }}><Disclaimer /><WrongLink context={g.name} /></div>
              </div>
            );
          })}
        </div>

        <div className="grid gap-4 lg:grid-cols-[1fr_1.3fr]">
          <div className="card fade-rise d-3" style={{ display: "flex", flexDirection: "column" }}>
            <CardHead title="Set-aside suggestions" sub={`About ${money(totalWeekly)}/week so nothing surprises you`} question="Which set-asides matter most for my cash flow this month?" />
            <div style={{ padding: "8px 0 0" }}>
              {setAsides.map((a) => (
                <div key={a.k} className="check-row">
                  <button className={`checkbox ${checks[a.k] ? "on" : ""}`} aria-label={a.l} onClick={() => { setChecks({ ...checks, [a.k]: !checks[a.k] }); if (!checks[a.k]) toast(`${money(a.amt)} earmarked: ${a.l}`); }}>{checks[a.k] && <Check />}</button>
                  <div style={{ flex: 1, minWidth: 0 }}><div className="small" style={{ fontWeight: 600, textDecoration: checks[a.k] ? "line-through" : "none" }}>{a.l}</div><div className="xs muted">{a.sub}</div></div>
                  <span className="small num" style={{ fontWeight: 650 }}>{money(a.amt)}<span className="xs muted">/wk</span></span>
                </div>
              ))}
            </div>
            <div className="card-foot" style={{ flexWrap: "wrap" }}><Disclaimer /><WrongLink context="Set-aside suggestions" /></div>
          </div>

          <div className="card fade-rise d-4" style={{ display: "flex", flexDirection: "column" }}>
            <CardHead title={<span style={{ display: "inline-flex", gap: 8, alignItems: "center" }}>Customer reviews <span className="badge badge-neutral">Google</span></span>} sub={`${REVIEWS.count} reviews · ${REVIEWS.last30} in the last 30 days`} question="What are customers saying, and which items should I fix based on reviews and profit?" />
            <div style={{ padding: "14px 20px 0", display: "grid", gap: 16 }} className="sm:grid-cols-[150px_1fr]">
              <div>
                <div className="serif num" style={{ fontSize: 44, fontWeight: 600, lineHeight: 1 }}>{REVIEWS.rating}</div>
                <div style={{ display: "flex", gap: 2, margin: "6px 0" }}>{[1, 2, 3, 4, 5].map((i) => <Star key={i} size={16} fill={i <= Math.round(REVIEWS.rating) ? "#f5b301" : "none"} color="#f5b301" />)}</div>
                {REVIEWS.dist.map((n, i) => (
                  <div key={i} className="xs" style={{ display: "flex", alignItems: "center", gap: 6 }}><span className="muted" style={{ width: 8 }}>{5 - i}</span><div style={{ flex: 1, height: 5, borderRadius: 4, background: "var(--bg-2)" }}><div style={{ height: "100%", width: `${(n / distMax) * 100}%`, background: "#f5b301", borderRadius: 4 }} /></div></div>
                ))}
              </div>
              <div style={{ display: "grid", gap: 8 }}>
                {reviewItems.map((r) => (
                  <div key={r.item} style={{ display: "flex", gap: 10, padding: 8, borderRadius: 12, border: "1px solid var(--line-2)" }}>
                    <img className="thumb" src={r.m.img} alt="" />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div className="small" style={{ display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap" }}><strong>{r.m.name}</strong><span className="xs muted">{r.count} mentions · {r.stars}★</span></div>
                      <div className="xs muted truncate" style={{ fontStyle: "italic" }}>"{r.quote}"</div>
                      <div style={{ display: "flex", gap: 6, marginTop: 4 }}>
                        <span className={`badge ${r.margin >= 0.65 ? "badge-human" : r.margin >= 0.55 ? "badge-draft" : "badge-danger"}`}>{(r.margin * 100).toFixed(0)}% margin</span>
                        <span className={`badge ${r.stars >= 4.5 && r.margin >= 0.6 ? "badge-human" : r.stars < 4 ? "badge-danger" : "badge-draft"}`}>{r.stars >= 4.5 && r.margin >= 0.6 ? "Promote" : r.stars < 4 ? "Fix or reprice" : "Watch delivery quality"}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div className="card-foot" style={{ flexWrap: "wrap" }}><Disclaimer /><WrongLink context="Customer reviews" /></div>
          </div>
        </div>

        <div className="card fade-rise d-5" style={{ display: "flex", flexDirection: "column", background: "linear-gradient(180deg, var(--ai-50), var(--surface) 35%)" }}>
          <CardHead title={<span style={{ display: "inline-flex", gap: 8, alignItems: "center" }}>Quarterly growth check-up <span className="badge badge-ai"><Sparkles /> AI</span><span className="badge badge-human">Reviewed by Dana</span></span>} sub={`Q1 FY2027 · Sep 1 – ${formatDate(TODAY)}`} question="Expand on my quarterly growth check-up. How do I execute the one move?" />
          <div className="grid gap-4 md:grid-cols-3" style={{ padding: "16px 20px 0" }}>
            {[
              { t: "What's working", icon: ThumbsUp, c: "var(--green-700)", bg: "var(--green-50)", items: ["Prime cost held under 60% for 3 straight months", "Flat white and avocado toast: top-rated and high margin", "Catering adds ~3% of sales at strong margin"] },
              { t: "What to fix", icon: Wrench, c: "var(--amber)", bg: "var(--amber-100)", items: ["Avocado case price up 19% since September", "Delivery orders keep less per dollar after commissions", "Afternoon labour runs above 30% of sales"] },
              { t: "One move to make", icon: Target, c: "var(--ai)", bg: "var(--ai-100)", items: ["Add a 12% delivery markup on Skip and match it on Uber Eats and DoorDash. Estimated +" + money(oct.sales * 0.012) + "/month profit with little volume risk."] },
            ].map((col) => (
              <div key={col.t} style={{ padding: 16, borderRadius: 16, background: col.bg }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, fontWeight: 700, color: col.c }}><col.icon size={17} /> {col.t}</div>
                <ul style={{ margin: "10px 0 0", paddingLeft: 18, display: "grid", gap: 6 }} className="small">{col.items.map((x) => <li key={x}>{x}</li>)}</ul>
              </div>
            ))}
          </div>
          <div className="card-foot" style={{ flexWrap: "wrap" }}>
            <Disclaimer />
            <button className="btn btn-secondary btn-sm" onClick={() => panel.ask("Can we discuss the quarterly check-up on our next call?", true)}><MessageSquare /> Discuss with bookkeeper</button>
          </div>
        </div>
      </div>

      <Modal open={adding} onClose={() => setAdding(false)} title="New goal" sub="We'll suggest a weekly set-aside to get there."
        footer={<><button className="btn btn-ghost" onClick={() => setAdding(false)}>Cancel</button><button className="btn btn-primary" disabled={!ng.name || !Number(ng.target)} onClick={() => {
          setGoals([...goals, { id: String(Date.now()), name: ng.name, desc: "Custom goal", icon: Target, target: Number(ng.target), saved: 0, by: ng.by, color: "var(--amber)" }]);
          setAdding(false); setNg({ name: "", target: "", by: "2027-12-31" }); toast("Goal added");
        }}>Add goal</button></>}>
        <div style={{ display: "grid", gap: 12 }}>
          <Field label="Goal"><input className="input" value={ng.name} onChange={(e) => setNg({ ...ng, name: e.target.value })} placeholder="e.g. Buy a second combi oven" /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Target amount"><input className="input" inputMode="numeric" value={ng.target} onChange={(e) => setNg({ ...ng, target: e.target.value.replace(/\D/g, "") })} placeholder="15000" /></Field>
            <Field label="Target date"><input type="date" className="input" value={ng.by} min={addDays(TODAY, 7)} onChange={(e) => setNg({ ...ng, by: e.target.value })} /></Field>
          </div>
          {Number(ng.target) > 0 && <div className="small" style={{ padding: 12, borderRadius: 12, background: "var(--green-50)" }}>Suggested set-aside: <strong>{money(Number(ng.target) / weeksUntil(ng.by))}/week</strong></div>}
          <Disclaimer />
        </div>
      </Modal>
    </AppShell>
  );
}
