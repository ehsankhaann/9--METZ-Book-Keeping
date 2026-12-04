import { useEffect, useRef, useState } from "react";
import { Check, ChevronLeft, ChevronRight, Cloud, Loader2, Plus, Trash2, UploadCloud, Sparkles, UserCheck, AlertTriangle, FileText, CheckCircle2, Circle, Rocket, ShieldCheck, Languages, HardDrive } from "lucide-react";
import AppShell from "../shell/AppShell";
import { Field, useMoney } from "../components/ui";
import { navigate, toast } from "../app";
import { loadOnboard, saveOnboard, buildChecklist, type OnboardData } from "../onboard";

const STEPS = ["Business basics", "Registrations", "How you sell", "Your systems", "Locations", "People", "Money accounts", "Vehicles & home use", "Prior-year documents", "Language", "Google Drive copy", "Document checklist"];
const Chips = ({ opts, value, onChange, multi = false }: { opts: string[]; value: string | string[]; onChange: (v: string | string[]) => void; multi?: boolean }) => (
  <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
    {opts.map((o) => {
      const on = multi ? (value as string[]).includes(o) : value === o;
      return <button type="button" key={o} className={`chip ${on ? "active" : ""}`} onClick={() => onChange(multi ? (on ? (value as string[]).filter((x) => x !== o) : [...(value as string[]), o]) : o)}>{on && multi && <Check size={13} />}{o}</button>;
    })}
  </div>
);
const Toggle = ({ label, sub, on, set }: { label: string; sub?: string; on: boolean; set: (v: boolean) => void }) => (
  <div style={{ display: "flex", gap: 12, alignItems: "center", padding: "12px 14px", borderRadius: 12, border: "1px solid var(--line)", background: on ? "var(--green-50)" : "var(--surface)" }}>
    <div style={{ flex: 1 }}><div className="small" style={{ fontWeight: 600 }}>{label}</div>{sub && <div className="xs muted">{sub}</div>}</div>
    <button type="button" className={`switch ${on ? "on" : ""}`} onClick={() => set(!on)} aria-pressed={on} aria-label={label} />
  </div>
);

type Conf = "High" | "Medium" | "Low";
const ConfBadge = ({ c }: { c: Conf }) => <span className={`badge ${c === "High" ? "badge-human" : c === "Medium" ? "badge-draft" : "badge-danger"}`}>{c}</span>;
const STARTER: Record<string, { conf: Conf; rows: [string, number, Conf][]; missing: string[] }> = {
  "Opening balances": { conf: "High", rows: [["Cash — RBC Chequing", 38000, "High"], ["Cash — TD Savings", 15000, "High"], ["Accounts receivable", 2400, "Medium"], ["Inventory (food + beverage)", 10000, "Medium"], ["Prepaid insurance", 4800, "Medium"], ["Equipment, furniture & leaseholds (net)", 131500, "High"], ["Accounts payable", -9600, "High"], ["HST payable", -6900, "Medium"], ["BDC term loan", -52000, "High"], ["Owner's capital", -60000, "High"]], missing: ["Petty cash count at Aug 31", "Payroll liabilities breakdown (CPP/EI vs tax)"] },
  "Balance sheet": { conf: "High", rows: [["Total current assets", 70700, "Medium"], ["Fixed assets (net)", 131500, "High"], ["Total assets", 202200, "High"], ["Current liabilities", -27700, "Medium"], ["Long-term debt", -52000, "High"], ["Equity", -122500, "High"]], missing: ["Visa statement at year-end to confirm $4,200 balance"] },
  "Income statement": { conf: "Medium", rows: [["Revenue", 912400, "High"], ["Cost of goods sold", -271300, "Medium"], ["Labour", -262800, "High"], ["Operating costs", -301200, "Medium"], ["Net income", 77100, "Medium"]], missing: ["Split of delivery commissions vs card fees (combined in PDF)", "Owner salary vs draws for FY2025"] },
  "Cash flow": { conf: "Low", rows: [["Operating activities", 98400, "Low"], ["Investing activities", -36000, "Medium"], ["Financing activities", -48200, "Medium"], ["Net change in cash", 14200, "High"]], missing: ["Prior-year (FY2024) balance sheet to compute working-capital changes", "Equipment purchase invoices for the $36,000 additions"] },
};

function StarterStatements({ uploaded, onUpload, reviewed, onReview }: { uploaded: boolean; onUpload: () => void; reviewed: boolean; onReview: () => void }) {
  const money = useMoney();
  const [stage, setStage] = useState(uploaded ? 4 : -1);
  const [tab, setTab] = useState("Opening balances");
  const stages = ["Reading 14 pages", "Finding the balance sheet & income statement", "Matching lines to your chart of accounts", "Drafting starter statements"];
  const go = () => { setStage(0); [1, 2, 3, 4].forEach((n) => setTimeout(() => { setStage(n); if (n === 4) onUpload(); }, n * 700)); };
  if (stage < 0) return (
    <label style={{ display: "grid", placeItems: "center", gap: 8, padding: 32, borderRadius: 16, border: "2px dashed var(--line)", background: "var(--bg)", cursor: "pointer", textAlign: "center" }}>
      <UploadCloud size={28} color="var(--green-600)" />
      <div style={{ fontWeight: 650 }}>Upload last year's financial statements (PDF)</div>
      <div className="xs muted">AI drafts opening balances and starter statements in about a minute</div>
      <input type="file" accept=".pdf" style={{ display: "none" }} onChange={go} />
      <button type="button" className="btn btn-secondary btn-sm" onClick={(e) => { e.preventDefault(); go(); }}>Use sample: FY2025-yearend.pdf</button>
    </label>
  );
  if (stage < 4) return (
    <div className="card-muted" style={{ padding: 18, display: "grid", gap: 10 }}>
      {stages.map((s, i) => <div key={s} className="small" style={{ display: "flex", gap: 10, alignItems: "center", opacity: i <= stage ? 1 : 0.4 }}>{i < stage ? <CheckCircle2 size={16} color="var(--green-600)" /> : i === stage ? <Loader2 size={16} className="animate-spin" color="var(--ai)" /> : <Circle size={16} />} {s}</div>)}
    </div>
  );
  const sec = STARTER[tab];
  return (
    <div className="fade-rise" style={{ display: "grid", gap: 12 }}>
      <div className="ai-banner ai"><span className="badge badge-ai"><Sparkles /> AI</span><span>Drafted from <strong>FY2025-yearend.pdf</strong>. AI-prepared, not reviewed by a person.</span></div>
      <div className="segmented" style={{ overflowX: "auto", maxWidth: "100%" }}>{Object.keys(STARTER).map((k) => <button type="button" key={k} className={tab === k ? "active" : ""} onClick={() => setTab(k)} style={{ whiteSpace: "nowrap" }}>{k}</button>)}</div>
      <div className="table-wrap">
        <div style={{ padding: "10px 14px", display: "flex", justifyContent: "space-between", alignItems: "center", background: "var(--bg)", borderBottom: "1px solid var(--line)" }}><span className="small" style={{ fontWeight: 650 }}>{tab} · FY2025</span><span className="xs" style={{ display: "flex", gap: 6, alignItems: "center" }}>Overall confidence <ConfBadge c={sec.conf} /></span></div>
        <table className="table" style={{ fontSize: ".86rem" }}>
          <tbody>{sec.rows.map(([l, v, c]) => <tr key={l}><td>{l}</td><td className="num" style={{ fontWeight: 600 }}>{money(v)}</td><td style={{ width: 90 }}><ConfBadge c={c} /></td></tr>)}</tbody>
        </table>
      </div>
      <div style={{ padding: 14, borderRadius: 12, background: "var(--amber-100)", border: "1px solid #f1d39a" }}>
        <div className="small" style={{ fontWeight: 700, color: "#7a4f0e", display: "flex", gap: 6, alignItems: "center" }}><AlertTriangle size={15} /> What's missing</div>
        <ul className="small" style={{ margin: "6px 0 0", paddingLeft: 18, color: "#7a4f0e" }}>{sec.missing.map((m) => <li key={m}>{m}</li>)}</ul>
      </div>
      <button type="button" className={`btn ${reviewed ? "btn-secondary" : "btn-primary"}`} style={{ justifySelf: "start" }} disabled={reviewed} onClick={onReview}>{reviewed ? <><CheckCircle2 /> Review requested: Dana will reply within 1 business day</> : <><UserCheck /> Have a METZ bookkeeper review this</>}</button>
    </div>
  );
}

export default function Onboarding() {
  const init = useRef(loadOnboard());
  const [step, setStep] = useState(init.current.step);
  const [d, setD] = useState<OnboardData>(init.current.data);
  const [finished, setFinished] = useState(init.current.done);
  const [saving, setSaving] = useState<"saved" | "saving">("saved");
  const [lastSaved, setLastSaved] = useState<Date>(new Date());
  const [switched, setSwitched] = useState(0);
  const first = useRef(true);

  useEffect(() => {
    if (first.current) { first.current = false; return; }
    setSaving("saving");
    const t = setTimeout(() => { saveOnboard(step, d, finished); setSaving("saved"); setLastSaved(new Date()); }, 500);
    return () => clearTimeout(t);
  }, [d, step, finished]);
  const up = <K extends keyof OnboardData>(k: K, v: OnboardData[K]) => setD((x) => ({ ...x, [k]: v }));
  const MODULES = ["Home dashboard", "Financials", "Accounting", "Sales & menu", "Inventory", "People", "Documents", "Inbox", "Growth"];
  useEffect(() => {
    if (!finished) return;
    setSwitched(0);
    const id = setInterval(() => setSwitched((n) => (n >= MODULES.length ? (clearInterval(id), n) : n + 1)), 280);
    return () => clearInterval(id);
  }, [finished]); // eslint-disable-line react-hooks/exhaustive-deps

  const checklist = buildChecklist(d);
  const tax = d.region === "Indiana" ? "Sales tax" : "HST";

  const body = () => {
    switch (step) {
      case 0: return (<>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Legal name"><input className="input" value={d.legalName} onChange={(e) => up("legalName", e.target.value)} /></Field>
          <Field label="Operating name"><input className="input" value={d.operatingName} onChange={(e) => up("operatingName", e.target.value)} /></Field>
        </div>
        <Field label="Business structure"><Chips opts={["Sole proprietor", "Partnership", "Corporation", "LLC"]} value={d.entity} onChange={(v) => up("entity", v as string)} /></Field>
        <Field label="What kind of business?"><Chips opts={["Restaurant", "Café", "Food truck", "Bakery", "Franchise", "Other"]} value={d.industry} onChange={(v) => up("industry", v as string)} /></Field>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Province / state"><select className="input" value={d.region} onChange={(e) => up("region", e.target.value)}><option>Ontario</option><option>Indiana</option></select></Field>
          <Field label="Fiscal year end"><select className="input" value={d.yearEnd} onChange={(e) => up("yearEnd", e.target.value)}><option value="12-31">December 31</option><option value="08-31">August 31</option><option value="03-31">March 31</option></select></Field>
        </div>
      </>);
      case 1: return (<>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label={d.region === "Indiana" ? "EIN" : "Business number (BN)"} hint="Last 4 digits shown after saving"><input className="input" value={d.bn} onChange={(e) => up("bn", e.target.value.replace(/[^\d-]/g, "").slice(0, 12))} placeholder={d.region === "Indiana" ? "12-3456789" : "123456789"} /></Field>
          <Field label={`${tax} account number`}><input className="input" value={d.taxNo} onChange={(e) => up("taxNo", e.target.value)} placeholder={d.region === "Indiana" ? "IN-0012345678" : "123456789 RT0001"} /></Field>
        </div>
        <Field label={`${tax} filing frequency`}><Chips opts={["Monthly", "Quarterly", "Annually"]} value={d.taxFreq} onChange={(v) => up("taxFreq", v as string)} /></Field>
        <Toggle label="Payroll account registered" sub={d.region === "Indiana" ? "IRS + Indiana DOR withholding" : "CRA RP account"} on={d.payrollAcct} set={(v) => up("payrollAcct", v)} />
        <Toggle label="Liquor licence" sub={d.region === "Indiana" ? "Alcohol & Tobacco Commission permit" : "AGCO licence"} on={d.liquor} set={(v) => up("liquor", v)} />
        <div className="xs muted" style={{ display: "flex", gap: 6 }}><ShieldCheck size={13} /> METZ never asks for or stores SINs or SSNs.</div>
      </>);
      case 2: return (<>
        <Field label="Where do customers buy from you?"><Chips multi opts={["In-store", "Uber Eats", "DoorDash", "Skip", "Square Online", "Catering", "Farmers markets"]} value={d.channels} onChange={(v) => up("channels", v as string[])} /></Field>
        <Toggle label="Do staff receive tips?" sub="Card tips are tracked as a liability until paid out" on={d.tips} set={(v) => up("tips", v)} />
        <Toggle label="Do you invoice catering clients?" sub="We'll track receivables and send reminders" on={d.catering} set={(v) => up("catering", v)} />
      </>);
      case 3: return (<>
        {([["POS", "pos", ["Square", "Toast", "Lightspeed", "Clover", "Other"]], ["Payroll", "payroll", ["Wagepoint", "ADP", "Gusto", "Payworks", "None yet"]], ["Main bank", "bank", ["RBC", "TD", "Scotiabank", "BMO", "Chase", "Fifth Third"]], ["Previous accounting software", "prevSoftware", ["QuickBooks Online", "Xero", "Wave", "Spreadsheets", "None"]]] as const).map(([l, k, opts]) => (
          <Field key={k} label={l}><Chips opts={[...opts]} value={d[k] as string} onChange={(v) => up(k, v as string)} /></Field>
        ))}
        <div className="grid gap-2 sm:grid-cols-3">{[d.pos, d.payroll, d.bank].map((x) => <button type="button" key={x} className="btn btn-secondary btn-sm" onClick={() => toast(`${x} connected (demo)`)}><Cloud /> Connect {x}</button>)}</div>
      </>);
      case 4: return (<>
        {d.locations.map((l, i) => (
          <div key={i} className="grid gap-2 sm:grid-cols-[1fr_1.6fr_40px] fade-in" style={{ alignItems: "end" }}>
            <Field label={`Location ${i + 1}`}><input className="input" value={l.name} onChange={(e) => up("locations", d.locations.map((x, j) => j === i ? { ...x, name: e.target.value } : x))} /></Field>
            <Field label="Address"><input className="input" value={l.address} onChange={(e) => up("locations", d.locations.map((x, j) => j === i ? { ...x, address: e.target.value } : x))} /></Field>
            <button type="button" className="icon-btn" style={{ height: 44, width: 40 }} disabled={d.locations.length < 2} onClick={() => up("locations", d.locations.filter((_, j) => j !== i))} aria-label="Remove location"><Trash2 size={16} /></button>
          </div>
        ))}
        <button type="button" className="btn btn-ghost btn-sm" style={{ justifySelf: "start" }} onClick={() => up("locations", [...d.locations, { name: "", address: "" }])}><Plus /> Add location</button>
        {d.locations.length >= 3 && <div className="ai-banner ai small"><Sparkles size={15} /> 3+ locations qualifies for Multi-location pricing.</div>}
      </>);
      case 5: return (<>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Employees"><input type="number" min={0} className="input" value={d.employees} onChange={(e) => up("employees", Number(e.target.value))} /></Field>
          <Field label="Contractors"><input type="number" min={0} className="input" value={d.contractors} onChange={(e) => up("contractors", Number(e.target.value))} /></Field>
        </div>
        <Field label="Pay frequency"><Chips opts={["Weekly", "Bi-weekly", "Semi-monthly", "Monthly"]} value={d.payFreq} onChange={(v) => up("payFreq", v as string)} /></Field>
      </>);
      case 6: return (<>
        {d.accounts.map((a, i) => (
          <div key={i} className="grid gap-2 grid-cols-[1fr_150px_40px] fade-in" style={{ alignItems: "end" }}>
            <Field label={i === 0 ? "Account name" : ""}><input className="input" value={a.name} onChange={(e) => up("accounts", d.accounts.map((x, j) => j === i ? { ...x, name: e.target.value } : x))} /></Field>
            <Field label={i === 0 ? "Type" : ""}><select className="input" value={a.kind} onChange={(e) => up("accounts", d.accounts.map((x, j) => j === i ? { ...x, kind: e.target.value } : x))}><option>Bank</option><option>Credit card</option><option>Line of credit</option><option>Payment processor</option></select></Field>
            <button type="button" className="icon-btn" style={{ height: 44, width: 40 }} onClick={() => up("accounts", d.accounts.filter((_, j) => j !== i))} aria-label="Remove account"><Trash2 size={16} /></button>
          </div>
        ))}
        <button type="button" className="btn btn-ghost btn-sm" style={{ justifySelf: "start" }} onClick={() => up("accounts", [...d.accounts, { name: "", kind: "Bank" }])}><Plus /> Add account</button>
        <Toggle label="Business loans" sub="Term loans, equipment financing, CEBA" on={d.loans} set={(v) => up("loans", v)} />
      </>);
      case 7: return (<>
        <Toggle label="Vehicle used for the business" on={d.vehicle} set={(v) => up("vehicle", v)} />
        {d.vehicle && <Field label={`Business use: ${d.vehicleUse}%`} hint="Keep a mileage log; we'll remind you monthly"><input type="range" min={0} max={100} step={5} value={d.vehicleUse} onChange={(e) => up("vehicleUse", Number(e.target.value))} style={{ accentColor: "var(--green-700)" }} /></Field>}
        <Toggle label="Home office" sub="Admin work done from home" on={d.homeOffice} set={(v) => up("homeOffice", v)} />
        {d.homeOffice && <Field label={`Share of home used: ${d.homePct}%`}><input type="range" min={0} max={50} value={d.homePct} onChange={(e) => up("homePct", Number(e.target.value))} style={{ accentColor: "var(--green-700)" }} /></Field>}
      </>);
      case 8: return <StarterStatements uploaded={d.priorUploaded} onUpload={() => { up("priorUploaded", true); if (!d.received.includes("Prior-year financial statements")) up("received", [...d.received, "Prior-year financial statements"]); }} reviewed={d.reviewRequested} onReview={() => { up("reviewRequested", true); toast("Sent to Dana for review"); }} />;
      case 9: return (<>
        <Field label="App language"><Chips opts={["English", "Français", "Español", "ਪੰਜਾਬੀ", "中文", "Tagalog", "Tiếng Việt"]} value={d.language} onChange={(v) => up("language", v as string)} /></Field>
        <Field label="Statements language"><Chips opts={["English", "Français"]} value={d.statementLang} onChange={(v) => up("statementLang", v as string)} /></Field>
        <Toggle label="Transcribe & translate voice notes" sub="Speak in your language; your bookkeeper reads it in theirs" on={d.translateVoice} set={(v) => up("translateVoice", v)} />
        <div className="xs muted" style={{ display: "flex", gap: 6 }}><Languages size={13} /> Official statements are always available in English.</div>
      </>);
      case 10: return (<>
        <Toggle label="Keep a copy of every file in my Google Drive" sub="Read-only copies; your books stay in METZ" on={d.drive} set={(v) => up("drive", v)} />
        {d.drive && (<>
          <Field label="Folder"><input className="input" value={d.driveFolder} onChange={(e) => up("driveFolder", e.target.value)} /></Field>
          <button type="button" className="btn btn-secondary btn-sm" style={{ justifySelf: "start" }} onClick={() => toast("Google account connected (demo)")}><HardDrive /> Connect Google account</button>
        </>)}
      </>);
      case 11: return (<>
        <div className="small muted">Based on your answers, here's what we'll need. Tick off what you already have.</div>
        <div className="table-wrap">{checklist.map((c) => {
          const ok = d.received.includes(c.doc);
          return (
            <button type="button" key={c.doc} className="m-item" onClick={() => up("received", ok ? d.received.filter((x) => x !== c.doc) : [...d.received, c.doc])}>
              {ok ? <CheckCircle2 size={18} color="var(--green-600)" /> : <Circle size={18} color="var(--subtle)" />}
              <div style={{ flex: 1 }}><div className="small" style={{ fontWeight: 600 }}>{c.doc}</div><div className="xs muted">{c.why}</div></div>
              <FileText size={15} color="var(--muted)" />
            </button>
          );
        })}</div>
      </>);
    }
  };

  if (finished) return (
    <AppShell title="Onboarding">
      <div className="card fade-rise" style={{ maxWidth: 760, margin: "0 auto", padding: 28, display: "grid", gap: 18 }}>
        <div style={{ textAlign: "center" }}>
          <div className="icon-tile" style={{ margin: "0 auto", width: 60, height: 60, borderRadius: 20 }}><Rocket size={26} /></div>
          <h2 className="serif" style={{ fontSize: "1.8rem", margin: "12px 0 4px", fontWeight: 600 }}>You're all set, {d.operatingName}!</h2>
          <div className="muted small">We're switching on your workspace. Dana will review your starter statements and reach out within one business day.</div>
        </div>
        <div className="grid gap-2 sm:grid-cols-3">
          {MODULES.map((m, i) => (
            <div key={m} style={{ display: "flex", alignItems: "center", gap: 10, padding: "12px 14px", borderRadius: 12, border: "1px solid var(--line)", background: i < switched ? "var(--green-50)" : "var(--surface)", transition: "background .3s" }}>
              <span className="small" style={{ flex: 1, fontWeight: 600 }}>{m}</span>
              <span className={`switch ${i < switched ? "on" : ""}`} />
            </div>
          ))}
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          {[["Locations", d.locations.length], ["Channels", d.channels.length], ["Documents", `${d.received.length}/${checklist.length}`]].map(([l, v]) => <div key={l as string} className="card-muted" style={{ padding: 14, textAlign: "center" }}><div className="serif num" style={{ fontSize: 26, fontWeight: 600 }}>{v}</div><div className="xs muted">{l}</div></div>)}
        </div>
        <div style={{ display: "flex", gap: 8, justifyContent: "center", flexWrap: "wrap" }}>
          <button className="btn btn-ghost" onClick={() => { setFinished(false); setStep(0); }}>Review answers</button>
          <button className="btn btn-primary btn-lg" disabled={switched < MODULES.length} onClick={() => navigate("dashboard.html")}>Go to dashboard <ChevronRight /></button>
        </div>
      </div>
    </AppShell>
  );

  return (
    <AppShell title="Onboarding">
      <div className="grid gap-5 lg:grid-cols-[260px_1fr]" style={{ maxWidth: 1100 }}>
        <aside className="card hidden lg:block" style={{ padding: 16, alignSelf: "start", position: "sticky", top: 84 }}>
          <div className="xs muted" style={{ fontWeight: 700, textTransform: "uppercase", letterSpacing: ".08em" }}>Setup · {Math.round((step / STEPS.length) * 100)}%</div>
          <div style={{ height: 6, borderRadius: 6, background: "var(--bg-2)", margin: "8px 0 14px", overflow: "hidden" }}><div style={{ height: "100%", width: `${(step / STEPS.length) * 100}%`, background: "var(--green-600)", transition: "width .4s var(--ease-out)" }} /></div>
          <ol style={{ listStyle: "none", margin: 0, padding: 0, position: "relative" }}>
            {STEPS.map((s, i) => (
              <li key={s}>
                <button onClick={() => setStep(i)} style={{ display: "flex", alignItems: "center", gap: 10, width: "100%", border: 0, background: i === step ? "var(--green-50)" : "none", padding: "7px 8px", borderRadius: 10, textAlign: "left" }}>
                  <span style={{ width: 24, height: 24, borderRadius: 99, display: "grid", placeItems: "center", fontSize: 11, fontWeight: 700, flexShrink: 0, background: i < step ? "var(--green-600)" : i === step ? "var(--surface)" : "var(--bg-2)", color: i < step ? "#fff" : i === step ? "var(--green-700)" : "var(--muted)", border: i === step ? "2px solid var(--green-600)" : "none" }}>{i < step ? <Check size={13} /> : i + 1}</span>
                  <span className="small" style={{ fontWeight: i === step ? 700 : 500, color: i > step ? "var(--muted)" : undefined }}>{s}</span>
                </button>
              </li>
            ))}
          </ol>
        </aside>

        <div style={{ display: "grid", gap: 12, alignContent: "start" }}>
          <div className="lg:hidden" style={{ display: "grid", gap: 6 }}>
            <div className="small" style={{ display: "flex", justifyContent: "space-between" }}><strong>Step {step + 1} of {STEPS.length}</strong><span className="muted">{STEPS[step]}</span></div>
            <div style={{ height: 6, borderRadius: 6, background: "var(--bg-2)", overflow: "hidden" }}><div style={{ height: "100%", width: `${((step + 1) / STEPS.length) * 100}%`, background: "var(--green-600)", transition: "width .4s" }} /></div>
          </div>
          <div className="card fade-rise" key={step} style={{ padding: 24, display: "grid", gap: 16 }}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 10, alignItems: "flex-start", flexWrap: "wrap" }}>
              <div>
                <div className="xs muted" style={{ fontWeight: 600 }}>Step {step + 1} of {STEPS.length}</div>
                <h2 className="serif" style={{ fontSize: "1.6rem", margin: "2px 0 0", fontWeight: 600 }}>{STEPS[step]}</h2>
              </div>
              <span className="badge badge-neutral" style={{ height: 26 }} title="Your progress is saved automatically">
                {saving === "saving" ? <><Loader2 className="animate-spin" /> Saving…</> : <><Cloud /> Saved · {lastSaved.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}</>}
              </span>
            </div>
            {body()}
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
            <button className="btn btn-ghost" disabled={step === 0} onClick={() => setStep(step - 1)}><ChevronLeft /> Back</button>
            <div style={{ display: "flex", gap: 8 }}>
              <button className="btn btn-secondary hidden sm:inline-flex" onClick={() => { saveOnboard(step, d); toast("Progress saved. Pick up where you left off anytime."); navigate("dashboard.html"); }}>Save & finish later</button>
              {step < STEPS.length - 1
                ? <button className="btn btn-primary" onClick={() => setStep(step + 1)}>Continue <ChevronRight /></button>
                : <button className="btn btn-primary" onClick={() => { setFinished(true); toast("Onboarding complete!"); }}><Check /> Finish setup</button>}
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
