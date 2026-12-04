import { Fragment, useState } from "react";
import { Check, Minus, Plus, Info, ArrowRight, Sparkles, UserCheck } from "lucide-react";
import PublicLayout from "../components/PublicLayout";
import { href } from "../app";

type Cell = string | boolean;
const PLANS = [
  { key: "free", name: "Free", price: "$0", unit: "", sub: "Year-end statements", cta: "Get free statements" },
  { key: "q", name: "Quarterly", price: "$99", unit: "/mo", sub: "Human review each quarter", cta: "Start Quarterly" },
  { key: "m", name: "Monthly", price: "$150", unit: "/mo", sub: "Monthly close & call", cta: "Start Monthly", popular: true },
  { key: "d", name: "Dedicated", price: "$199", unit: "/mo", sub: "Your own bookkeeper-analyst", cta: "Start Dedicated" },
  { key: "ml", name: "Multi-location", price: "$250–$299", unit: "/mo", sub: "From, depending on locations", cta: "Talk to us", from: true },
];

const GROUPS: { title: string; rows: { label: string; cells: Cell[] }[] }[] = [
  {
    title: "What's included",
    rows: [
      { label: "Price", cells: ["$0", "$99/mo", "$150/mo", "$199/mo", "From $250–$299/mo"] },
      { label: "AI books", cells: ["Year-end only", true, true, true, "All locations"] },
      { label: "Human review frequency", cells: [false, "Quarterly", "Monthly", "Weekly + monthly close", "Monthly, per location"] },
      { label: "Statements frequency", cells: ["Year-end (AI-prepared)", "Quarterly", "Monthly", "Monthly + on demand", "Monthly, consolidated + per location"] },
    ],
  },
  {
    title: "Support & insight",
    rows: [
      { label: "Bookkeeper hours", cells: [false, "1 hr / quarter", "1 hr / month", "2 hrs / month", "3 hrs / month, pooled"] },
      { label: "Calls", cells: [false, "Quarterly review call", "Monthly 30-min call", "Monthly call + on-demand", "Monthly group call"] },
      { label: "Shared AI + human inbox", cells: ["AI only", true, true, "Priority", "Priority"] },
      { label: "Menu & channel profit", cells: [false, false, true, true, true] },
    ],
  },
];

const FAQ = [
  { q: "What's actually free?", a: "Upload last year's bank and card statements and METZ's AI prepares draft year-end statements (income statement and balance sheet) at no cost. They're clearly labelled AI-prepared and not reviewed by a person, and you can download them anytime." },
  { q: "Do plan hours get used up by month-end close?", a: "Never. Month-end reconciliation and close are always included in paid plans. Bookkeeper hours are reserved for questions, analysis, clean-up projects and advice." },
  { q: "Can I switch plans or cancel?", a: "Yes. Upgrade, downgrade or cancel anytime from Company setup. Changes take effect at your next billing date, and you can export all of your data on any plan, including Free." },
  { q: "Do you file my taxes?", a: "We prepare tax-ready books and sales tax (HST in Ontario, sales tax in Indiana) summaries. Income tax returns can be prepared by our partner CPAs or your own accountant, who get read-only access." },
  { q: "Are prices in CAD or USD?", a: "Ontario businesses are billed in CAD and Indiana businesses in USD, at the same listed numbers. Taxes may apply." },
];

function CellView({ v }: { v: Cell }) {
  if (v === true) return <Check size={18} color="var(--green-600)" strokeWidth={2.5} />;
  if (v === false) return <Minus size={18} color="var(--subtle)" />;
  return <span>{v}</span>;
}

export default function Pricing() {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <PublicLayout>
      <section style={{ position: "relative", overflow: "hidden" }}>
        <div className="hero-bg" />
        <div className="container" style={{ textAlign: "center", padding: "72px 24px 40px" }}>
          <span className="eyebrow fade-rise">Pricing</span>
          <h1 className="h1 fade-rise d-1" style={{ margin: "12px auto 16px", maxWidth: 760 }}>Flat pricing. Real people. No surprises.</h1>
          <p className="lead fade-rise d-2" style={{ maxWidth: 600, margin: "0 auto" }}>Start with free AI year-end statements. Add a bookkeeper-analyst when you're ready for books you can bank on.</p>
        </div>
      </section>

      <section className="container" style={{ paddingBottom: 32 }}>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {PLANS.map((p, i) => (
            <div key={p.key} className={`card card-pad fade-rise d-${i + 1}`} style={{ position: "relative", borderColor: p.popular ? "var(--green-600)" : undefined, boxShadow: p.popular ? "0 0 0 3px rgba(42,138,99,.15), var(--sh-lg)" : undefined, display: "flex", flexDirection: "column" }}>
              {p.popular && <span className="badge badge-dark" style={{ position: "absolute", top: -11, left: "50%", transform: "translateX(-50%)" }}><Sparkles /> Most popular</span>}
              <div style={{ fontWeight: 650 }}>{p.name}</div>
              <div style={{ display: "flex", alignItems: "baseline", gap: 3, marginTop: 10, flexWrap: "wrap" }}>
                {p.from && <span className="xs muted">from</span>}
                <span className="serif num" style={{ fontSize: p.from ? 26 : 38, fontWeight: 600, letterSpacing: "-.02em" }}>{p.price}</span>
                <span className="muted small">{p.unit}</span>
              </div>
              <div className="small muted" style={{ marginTop: 4, flex: 1 }}>{p.sub}</div>
              <div style={{ marginTop: 14 }}>
                {p.key === "free" ? <span className="badge badge-ai"><Sparkles /> AI-prepared</span> : <span className="badge badge-human"><UserCheck /> Human-reviewed</span>}
              </div>
              <a href={href("login.html")} className={`btn btn-block ${p.popular ? "btn-primary" : "btn-secondary"}`} style={{ marginTop: 18 }}>{p.cta}</a>
            </div>
          ))}
        </div>
      </section>

      <section className="container" style={{ paddingBottom: 24 }}>
        <div className="table-wrap reveal">
          <table className="table" style={{ minWidth: 880 }}>
            <thead>
              <tr>
                <th style={{ width: "20%" }}>Compare plans</th>
                {PLANS.map((p) => (
                  <th key={p.key} style={{ background: p.popular ? "var(--green-50)" : undefined, color: p.popular ? "var(--green-800)" : undefined }}>
                    {p.name} {p.popular && <span className="badge badge-dark" style={{ marginLeft: 6, height: 18, fontSize: 10, textTransform: "none", letterSpacing: 0 }}>Most popular</span>}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {GROUPS.map((g) => (
                <Fragment key={g.title}>
                  <tr>
                    <td colSpan={6} style={{ background: "var(--bg-2)", fontWeight: 700, fontSize: 12, letterSpacing: ".08em", textTransform: "uppercase", color: "var(--ink-2)", padding: "10px 16px" }}>{g.title}</td>
                  </tr>
                  {g.rows.map((r) => (
                    <tr key={g.title + r.label}>
                      <td style={{ fontWeight: 600 }}>{r.label}</td>
                      {r.cells.map((c, i) => (
                        <td key={i} style={{ background: PLANS[i].popular ? "rgba(241,248,244,.7)" : undefined, fontWeight: r.label === "Price" ? 650 : 400 }}><CellView v={c} /></td>
                      ))}
                    </tr>
                  ))}
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>
        <div className="reveal" style={{ marginTop: 16, display: "flex", gap: 12, alignItems: "flex-start", padding: "14px 18px", borderRadius: 14, background: "var(--green-50)", border: "1px solid var(--green-200)", color: "var(--green-900)" }}>
          <Info size={18} style={{ flexShrink: 0, marginTop: 2 }} />
          <span className="small"><strong>Month-end reconciliation and close are always included, never taken from plan hours.</strong> Bookkeeper hours are yours for questions, analysis and advice.</span>
        </div>
      </section>

      <section className="section">
        <div className="container grid gap-12 lg:grid-cols-[1fr_1.6fr]">
          <div className="reveal">
            <span className="eyebrow">FAQ</span>
            <h2 className="h2" style={{ margin: "10px 0 12px" }}>Questions, answered.</h2>
            <p className="muted">Still unsure which plan fits? Most single-location restaurants start on Monthly.</p>
            <a href={href("login.html")} className="link" style={{ marginTop: 8 }}>Talk to a bookkeeper-analyst <ArrowRight size={16} /></a>
          </div>
          <div className="reveal">
            {FAQ.map((f, i) => (
              <div key={f.q} className={`accordion-item ${open === i ? "open" : ""}`}>
                <button className="accordion-btn" onClick={() => setOpen(open === i ? null : i)} aria-expanded={open === i}>
                  {f.q} <Plus size={20} />
                </button>
                <div className="accordion-body"><div><p className="muted" style={{ margin: "0 0 22px", maxWidth: 620 }}>{f.a}</p></div></div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
