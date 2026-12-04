import { useMemo, useState } from "react";
import { Sparkles, AlertTriangle, Plus, Search, Users, Clock, DollarSign, Percent, Send } from "lucide-react";
import AppShell from "../shell/AppShell";
import { SubTabs, CardHead, WrongLink, useMoney, Field } from "../components/ui";
import { PageHeader, ComingSoon, Initials, SalesHeatmap, LineChart, Disclaimer } from "../components/ops";
import { toast, useBusiness, countUp } from "../app";
import { useLedger, metrics, locationNames, TODAY, addDays } from "../ledger";
import { STAFF } from "../ops";
import { formatDate } from "../app";
import { useEffect } from "react";

type Tab = "staff" | "labour" | "hours" | "contractor";
const TABS: { key: Tab; label: string }[] = [{ key: "staff", label: "Staff" }, { key: "labour", label: "Labour cost" }, { key: "hours", label: "Sales by hour" }, { key: "contractor", label: "Contractor view" }];
const ST_CLS = { Active: "badge-human", "On leave": "badge-draft", Onboarding: "badge-info", Inactive: "badge-neutral" } as const;

function ChangedCard() {
  const [ans, setAns] = useState<null | "yes" | "no">(null);
  const [picks, setPicks] = useState<string[]>([]);
  const [note, setNote] = useState("");
  const [sent, setSent] = useState(false);
  const opts = ["New hire", "Someone left", "Pay rate change", "Role change", "New contractor", "Leave of absence"];
  if (sent) return <div className="ai-banner human fade-in"><span className="badge badge-human">Sent</span>Thanks! Dana will update payroll records before the next pay run on Dec 4.</div>;
  return (
    <div className="card fade-rise" style={{ padding: 18, background: "linear-gradient(180deg, var(--ai-50), var(--surface))", borderColor: "#dcd6ff" }}>
      <div style={{ display: "flex", gap: 12, alignItems: "flex-start", flexWrap: "wrap" }}>
        <span className="badge badge-ai"><Sparkles /> AI · Monthly check-in</span>
        <div style={{ flex: "1 1 260px" }}>
          <div style={{ fontWeight: 650 }}>Has anything changed with your team in November?</div>
          <div className="small muted">New hires, departures, raises, contractors… We'll keep payroll and labour costs accurate.</div>
        </div>
        <div style={{ display: "flex", gap: 6 }}>
          <button className={`chip ${ans === "yes" ? "active" : ""}`} onClick={() => setAns("yes")}>Yes</button>
          <button className={`chip ${ans === "no" ? "active" : ""}`} onClick={() => { setAns("no"); setSent(true); toast("Got it, nothing changed this month."); }}>No changes</button>
        </div>
      </div>
      {ans === "yes" && (
        <div className="fade-in" style={{ marginTop: 14, display: "grid", gap: 10 }}>
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>{opts.map((o) => <button key={o} className={`chip ${picks.includes(o) ? "active" : ""}`} onClick={() => setPicks(picks.includes(o) ? picks.filter((p) => p !== o) : [...picks, o])}>{o}</button>)}</div>
          <textarea className="textarea" rows={2} placeholder="Tell us more, e.g. 'Riya started Nov 18 at $17.60/hr'" value={note} onChange={(e) => setNote(e.target.value)} />
          <button className="btn btn-primary btn-sm" style={{ justifySelf: "start" }} disabled={!picks.length} onClick={() => { setSent(true); toast("Sent to your bookkeeper"); }}><Send /> Send to bookkeeper</button>
        </div>
      )}
    </div>
  );
}

function StaffTab() {
  const biz = useBusiness();
  const locs = locationNames(biz.id);
  const [q, setQ] = useState("");
  const [kind, setKind] = useState<"All" | "Employee" | "Contractor">("All");
  const rows = STAFF.filter((s) => (kind === "All" || s.kind === kind) && `${s.name} ${s.role}`.toLowerCase().includes(q.toLowerCase()));
  return (
    <div style={{ display: "grid", gap: 14 }}>
      <ChangedCard />
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
        <div className="input-icon" style={{ flex: "1 1 200px", maxWidth: 300 }}><Search /><input className="input input-sm" style={{ paddingLeft: 36 }} placeholder="Search staff" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        {(["All", "Employee", "Contractor"] as const).map((k) => <button key={k} className={`chip ${kind === k ? "active" : ""}`} onClick={() => setKind(k)}>{k === "All" ? "Everyone" : `${k}s`}</button>)}
        <button className="btn btn-primary btn-sm" style={{ marginLeft: "auto" }} onClick={() => toast("Invite sent. They'll fill in their own details (no SIN stored in METZ).")}><Plus /> Add person</button>
      </div>
      <div className="table-wrap hidden md:block">
        <table className="table">
          <thead><tr><th>Name</th><th>Role</th><th>Type</th><th>Pay rate</th><th>Location</th><th>Status</th></tr></thead>
          <tbody>{rows.map((s) => (
            <tr key={s.name}>
              <td><div style={{ display: "flex", alignItems: "center", gap: 10 }}><Initials name={s.name} /><div><div style={{ fontWeight: 600 }}>{s.name}</div><div className="xs muted">Since {formatDate(s.since + "-01").replace(/ \d+,/, "")}</div></div></div></td>
              <td>{s.role}</td>
              <td><span className={`badge ${s.kind === "Employee" ? "badge-neutral" : "badge-info"}`}>{s.kind}</span></td>
              <td className="num small">{s.rate}</td><td className="small">{locs[s.loc]}</td>
              <td><span className={`badge ${ST_CLS[s.status]}`}>{s.status}</span></td>
            </tr>
          ))}</tbody>
        </table>
      </div>
      <div className="table-wrap md:hidden">{rows.map((s) => (
        <div key={s.name} className="m-item"><Initials name={s.name} />
          <div style={{ flex: 1, minWidth: 0 }}><div className="small" style={{ fontWeight: 600 }}>{s.name}</div><div className="xs muted">{s.role} · {s.rate}</div></div>
          <div style={{ display: "grid", gap: 4, justifyItems: "end" }}><span className={`badge ${ST_CLS[s.status]}`}>{s.status}</span><span className="xs muted">{s.kind}</span></div>
        </div>
      ))}</div>
      <div className="grid gap-3 md:grid-cols-2">
        <ComingSoon title="Staffing suggestions" desc="AI-suggested shifts based on your sales-by-hour pattern and labour target." />
        <ComingSoon title="Payroll processing" desc="Run payroll inside METZ. For now we sync with Wagepoint, ADP and Gusto." />
      </div>
    </div>
  );
}

function Kpi({ icon: I, label, value, fmt, sub, color }: { icon: typeof Users; label: string; value: number; fmt: (v: number) => string; sub: string; color?: string }) {
  const [v, setV] = useState(0);
  useEffect(() => countUp(0, value, 900, setV), [value]);
  return (
    <div className="card" style={{ padding: 16 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}><div className="icon-tile" style={{ width: 32, height: 32, borderRadius: 9 }}><I size={16} /></div><span className="xs muted" style={{ fontWeight: 600 }}>{label}</span></div>
      <div className="serif num" style={{ fontSize: 26, fontWeight: 600, marginTop: 8, color }}>{fmt(v)}</div>
      <div className="xs muted">{sub}</div>
    </div>
  );
}

function LabourTab() {
  const s = useLedger();
  const money = useMoney();
  const m = metrics(s, "2026-11-01", TODAY);
  const oct = metrics(s, "2026-10-01", "2026-10-31");
  const emp = STAFF.filter((x) => x.kind === "Employee" && x.hours);
  const hours = emp.reduce((t, x) => t + x.hours, 0);
  const avg = emp.reduce((t, x) => t + x.hourly * x.hours, 0) / hours;
  const trend = useMemo(() => {
    let a = 5; const r = () => { a = (a * 9301 + 49297) % 233280; return a / 233280; };
    return Array.from({ length: 13 }, (_, i) => ({ w: formatDate(addDays(TODAY, -(12 - i) * 7)).replace(/, \d{4}/, ""), pct: (m.labourPct * 100) * (1.08 - i * 0.006 + (r() - 0.5) * 0.06) }));
  }, [m.labourPct]);
  const groups = [
    { n: "Kitchen", roles: ["Head chef", "Line cook", "Dishwasher"], c: "#17573f" },
    { n: "Front of house", roles: ["Barista lead", "Barista", "Server"], c: "#2a8a63" },
    { n: "Bakery", roles: ["Pastry lead"], c: "#b7791f" },
  ].map((g) => ({ ...g, cost: emp.filter((x) => g.roles.includes(x.role)).reduce((t, x) => t + x.hourly * x.hours, 0) }));
  const gTot = groups.reduce((t, g) => t + g.cost, 0);
  return (
    <div style={{ display: "grid", gap: 14 }}>
      <div className="grid gap-3 grid-cols-2 lg:grid-cols-4">
        <Kpi icon={DollarSign} label="Labour cost · Nov MTD" value={m.labour} fmt={(v) => money(v)} sub={`Oct: ${money(oct.labour)}`} />
        <Kpi icon={Percent} label="Labour % of sales" value={m.labourPct * 100} fmt={(v) => `${v.toFixed(1)}%`} sub="Target 25–30%" color={m.labourPct <= 0.3 ? "var(--green-700)" : "var(--red)"} />
        <Kpi icon={Clock} label="Scheduled hours" value={hours} fmt={(v) => Math.round(v).toLocaleString()} sub="12 overtime hours flagged" />
        <Kpi icon={Users} label="Avg hourly rate" value={avg} fmt={(v) => money(v, true)} sub={`${emp.length} paid employees`} />
      </div>
      <div className="grid gap-4 lg:grid-cols-[1.6fr_1fr]">
        <div className="card" style={{ display: "flex", flexDirection: "column" }}>
          <CardHead title="Labour % trend" sub="Weekly labour as % of sales · green band = target" question="Why has my labour % changed over the last 13 weeks?" />
          <div style={{ padding: "16px 20px 0" }}><LineChart series={[{ name: "Labour %", color: "var(--green-700)", data: trend.map((t) => t.pct), area: true }]} labels={trend.map((t) => t.w)} band={[25, 30]} format={(v) => `${v.toFixed(1)}%`} /></div>
          <div className="card-foot"><WrongLink context="Labour % trend" /></div>
        </div>
        <div className="card" style={{ display: "flex", flexDirection: "column" }}>
          <CardHead title="Labour by team" sub="Scheduled wages this month" question="Is my kitchen vs front-of-house labour split healthy?" />
          <div style={{ padding: "16px 20px 0", display: "grid", gap: 12 }}>
            <div style={{ display: "flex", height: 12, borderRadius: 8, overflow: "hidden", gap: 2 }}>{groups.map((g) => <div key={g.n} style={{ flexGrow: g.cost, background: g.c }} />)}</div>
            {groups.map((g) => (
              <div key={g.n} style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <i style={{ width: 10, height: 10, borderRadius: 3, background: g.c }} /><span className="small" style={{ flex: 1 }}>{g.n}</span>
                <span className="xs muted">{((g.cost / gTot) * 100).toFixed(0)}%</span><span className="small num" style={{ fontWeight: 650, width: 80, textAlign: "right" }}>{money(g.cost)}</span>
              </div>
            ))}
          </div>
          <div className="card-foot"><WrongLink context="Labour by team" /></div>
        </div>
      </div>
    </div>
  );
}

function HoursTab() {
  const s = useLedger();
  const money = useMoney();
  const m = metrics(s, "2026-11-01", TODAY);
  const staffAt = (h: number) => (h < 7 ? 0 : h < 9 ? 4 : h < 11 ? 5 : h < 14 ? 7 : h < 17 ? 4 : h < 20 ? 3 : 2);
  const dayparts = [
    { n: "Breakfast 7–11", sales: 0.34, labour: 0.29 }, { n: "Lunch 11–2", sales: 0.38, labour: 0.36 },
    { n: "Afternoon 2–5", sales: 0.14, labour: 0.2 }, { n: "Evening 5–10", sales: 0.14, labour: 0.15 },
  ];
  return (
    <div style={{ display: "grid", gap: 14 }}>
      <SalesHeatmap total={m.sales} days={26} sub="Average sales per hour, November to date · staff on shift below" question="Am I overstaffed in the afternoon based on sales by hour?"
        overlay={(h) => <span className="badge badge-neutral" style={{ height: 20, padding: "0 6px", fontSize: 10 }}>{staffAt(h)}</span>} />
      <div className="card" style={{ display: "flex", flexDirection: "column" }}>
        <CardHead title="Labour % by daypart" sub="Share of sales vs share of labour hours" question="Which daypart has the worst labour efficiency?" />
        <div style={{ padding: "12px 20px 0", display: "grid", gap: 10 }}>
          {dayparts.map((d) => {
            const pct = (m.labourPct * d.labour) / d.sales;
            return (
              <div key={d.n} className="grid grid-cols-[120px_1fr_70px] sm:grid-cols-[150px_1fr_90px] gap-3" style={{ alignItems: "center" }}>
                <span className="small" style={{ fontWeight: 550 }}>{d.n}</span>
                <div style={{ display: "grid", gap: 3 }}>
                  <div style={{ height: 7, borderRadius: 5, background: "var(--green-600)", width: `${d.sales * 200}%` }} title={`Sales ${(d.sales * 100).toFixed(0)}%`} />
                  <div style={{ height: 7, borderRadius: 5, background: "var(--amber)", width: `${d.labour * 200}%` }} title={`Labour ${(d.labour * 100).toFixed(0)}%`} />
                </div>
                <span className={`badge ${pct <= 0.3 ? "badge-human" : pct <= 0.36 ? "badge-draft" : "badge-danger"}`} style={{ justifySelf: "end" }}>{(pct * 100).toFixed(0)}% labour</span>
              </div>
            );
          })}
          <div className="xs muted" style={{ display: "flex", gap: 14 }}><span><i style={{ display: "inline-block", width: 10, height: 6, background: "var(--green-600)", borderRadius: 3 }} /> Share of sales</span><span><i style={{ display: "inline-block", width: 10, height: 6, background: "var(--amber)", borderRadius: 3 }} /> Share of labour</span><span>Sales {money(m.sales)} MTD</span></div>
        </div>
        <div className="card-foot"><WrongLink context="Labour by daypart" /></div>
      </div>
    </div>
  );
}

function ContractorTab() {
  const money = useMoney();
  const biz = useBusiness();
  const ca = biz.country === "CA";
  const [rate, setRate] = useState(22);
  const [hours, setHours] = useState(120);
  const wages = rate * hours;
  const empLines = ca
    ? [["Gross wages", wages], ["CPP employer (5.95%)", wages * 0.0595], ["EI employer (2.32%)", wages * 0.0232], ["Vacation pay (4%)", wages * 0.04], ["WSIB premium (~1.6%)", wages * 0.016], ["EHT / benefits", wages * 0.0195]]
    : [["Gross wages", wages], ["Social Security (6.2%)", wages * 0.062], ["Medicare (1.45%)", wages * 0.0145], ["FUTA / SUTA (~2.5%)", wages * 0.025], ["Workers' comp (~1.8%)", wages * 0.018], ["Benefits", wages * 0.02]];
  const empTotal = empLines.reduce((t, [, v]) => t + (v as number), 0);
  const conRate = rate * 1.25;
  const conBase = conRate * hours;
  const conLines = [["Invoice (" + money(conRate, true) + "/hr)", conBase], [ca ? "HST 13% (recoverable if registered)" : "No payroll tax", ca ? conBase * 0.13 : 0], ["Recovered input tax credit", ca ? -conBase * 0.13 : 0]];
  const conTotal = conLines.reduce((t, [, v]) => t + (v as number), 0);
  return (
    <div style={{ display: "grid", gap: 14 }}>
      <div className="fade-rise" style={{ display: "flex", gap: 12, padding: 16, borderRadius: 14, background: "var(--red-100)", border: "1px solid #f5c2bd", color: "#7a1a12" }}>
        <AlertTriangle size={20} style={{ flexShrink: 0 }} />
        <div className="small"><strong>Classification is a legal test, not a cost choice.</strong> {ca ? "The CRA looks at control, tools, chance of profit and integration." : "The IRS and Indiana DWD look at behavioural control, financial control and the relationship."} Treating an employee as a contractor can mean back payroll taxes, penalties and interest. Talk to your bookkeeper or an employment lawyer before changing anyone's status.</div>
      </div>
      <div className="card" style={{ padding: 16, display: "grid", gap: 12 }} >
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={`Hourly wage equivalent: ${money(rate, true)}`}><input type="range" min={16} max={45} step={0.5} value={rate} onChange={(e) => setRate(Number(e.target.value))} style={{ accentColor: "var(--green-700)" }} /></Field>
          <Field label={`Hours per month: ${hours}`}><input type="range" min={20} max={180} step={5} value={hours} onChange={(e) => setHours(Number(e.target.value))} style={{ accentColor: "var(--green-700)" }} /></Field>
        </div>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        {[{ t: "Employee", lines: empLines, total: empTotal, c: "var(--green-700)", note: "You withhold tax and remit source deductions." }, { t: "Contractor", lines: conLines, total: conTotal, c: "var(--blue)", note: "Contractors typically charge ~25% more to cover their own taxes and benefits." }].map((col) => (
          <div key={col.t} className="card fade-rise" style={{ padding: 18, borderTop: `4px solid ${col.c}` }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}><span style={{ fontWeight: 700 }}>{col.t}</span><span className="serif num" style={{ fontSize: 26, fontWeight: 600, color: col.c }}>{money(col.total)}</span></div>
            <div className="xs muted">Total monthly cost to you</div>
            <div style={{ display: "grid", gap: 6, marginTop: 14 }}>
              {col.lines.map(([l, v]) => <div key={l as string} className="small" style={{ display: "flex", justifyContent: "space-between" }}><span className="muted">{l as string}</span><span className="num">{(v as number) < 0 ? "−" : ""}{money(Math.abs(v as number), true)}</span></div>)}
            </div>
            <div className="xs muted" style={{ marginTop: 12 }}>{col.note}</div>
          </div>
        ))}
      </div>
      <div className="small" style={{ textAlign: "center" }}>Difference: <strong>{money(Math.abs(empTotal - conTotal))}</strong>/month {empTotal > conTotal ? "more for an employee" : "more for a contractor"}</div>
      <Disclaimer style={{ justifyContent: "center" }} />
    </div>
  );
}

export default function People() {
  const [tab, setTab] = useState<Tab>("staff");
  return (
    <AppShell title="People">
      <div style={{ display: "grid", gap: 16, maxWidth: 1280 }}>
        <PageHeader title="People & labour" sub={<>{STAFF.filter((s) => s.status !== "Inactive").length} active people · payroll via Wagepoint</>} />
        <div className="card" style={{ padding: "0 6px", position: "sticky", top: 64, zIndex: 20 }}><SubTabs tabs={TABS} value={tab} onChange={setTab} /></div>
        <div key={tab} className="fade-in">
          {tab === "staff" && <StaffTab />}
          {tab === "labour" && <LabourTab />}
          {tab === "hours" && <HoursTab />}
          {tab === "contractor" && <ContractorTab />}
        </div>
      </div>
    </AppShell>
  );
}
