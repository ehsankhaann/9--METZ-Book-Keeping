import { useEffect, useMemo, useState } from "react";
import { Clock, Pause, Play, Download, FileDown, Lock, Send, Sparkles, CheckCircle2, Circle, MessageSquare, ListChecks, Landmark, ShieldAlert, Loader2, Pencil, Eye, Check } from "lucide-react";
import AppShell from "../shell/AppShell";
import { Modal, Ring, useMoney } from "../components/ui";
import { PageHeader } from "../components/ops";
import { DrillDrawer, drill, StatusBadge } from "../components/Drill";
import { currentUser, navigate, setAuth, toast, setBusiness, formatDate } from "../app";
import { ledger, useLedger, txnSummary, metrics, TODAY } from "../ledger";
import { CLIENTS, threads, type Client } from "../hub";
import { useAcctUi } from "./accounting/state";

const ST_CLS: Record<string, string> = { "Close in progress": "badge-info", "Waiting on client": "badge-draft", "Ready to publish": "badge-human", "On track": "badge-neutral", Published: "badge-human" };
const fmtT = (s: number) => `${Math.floor(s / 3600)}:${String(Math.floor((s % 3600) / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;

function Watermark({ name }: { name: string }) {
  const [now, setNow] = useState(new Date());
  useEffect(() => { const id = setInterval(() => setNow(new Date()), 30000); return () => clearInterval(id); }, []);
  const text = `${name} · ${TODAY} ${now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })} · METZ staff`;
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='360' height='200'><text x='20' y='120' transform='rotate(-24 180 100)' font-family='Inter, sans-serif' font-size='14' font-weight='600' fill='rgba(11,12,13,0.07)'>${text}</text></svg>`;
  return <div aria-hidden style={{ position: "absolute", inset: 0, pointerEvents: "none", zIndex: 5, backgroundImage: `url("data:image/svg+xml;utf8,${encodeURIComponent(svg)}")`, borderRadius: 20 }} />;
}
const NoExport = ({ label, icon: I }: { label: string; icon: typeof Download }) => (
  <span title="Staff can't download or export client data. Ask the client to export from their account." style={{ display: "inline-flex" }}>
    <button className="btn btn-secondary btn-sm" disabled style={{ pointerEvents: "none" }}><I /> {label} <Lock size={12} /></button>
  </span>
);

export default function Staff() {
  const user = currentUser();
  const s = useLedger();
  const ui = useAcctUi();
  const money = useMoney();
  const [sel, setSel] = useState("mv");
  const [status, setStatus] = useState<Record<string, string>>(() => Object.fromEntries(CLIENTS.map((c) => [c.id, c.status])));
  const [secs, setSecs] = useState<Record<string, number>>({ mv: 2160, cs: 720, lb: 5040, rp: 1080 });
  const [paused, setPaused] = useState(false);
  const [kind, setKind] = useState<"close" | "advisory">("close");
  const [pub, setPub] = useState<null | "drafting" | "edit" | "preview">(null);
  const [draft, setDraft] = useState("");
  const client = CLIENTS.find((c) => c.id === sel)!;

  useEffect(() => {
    if (paused || user.role === "Owner") return;
    const id = setInterval(() => { if (document.visibilityState === "visible") setSecs((x) => ({ ...x, [sel]: (x[sel] ?? 0) + 1 })); }, 1000);
    return () => clearInterval(id);
  }, [sel, paused, user.role]);

  const nov = useMemo(() => s.txns.filter((t) => t.date >= "2026-11-01"), [s]);
  const queue = sel === "mv" ? nov.filter((t) => t.status === "AI-sorted" || t.status === "Needs review") : [];
  const recon = sel === "mv" ? [{ a: "RBC Chequing", done: !!ui.uploaded["1000-2026-11"] }, { a: "TD Savings", done: !!ui.uploaded["1010-2026-11"] }, { a: "RBC Avion Visa", done: !!ui.uploaded["2100-2026-11"] }]
    : Array.from({ length: 3 }, (_, i) => ({ a: ["Chequing", "Savings", "Business card"][i], done: i >= client.recon }));
  const questions = sel === "mv" ? threads.get().filter((t) => t.request && !t.request.done).map((t) => t.subject) : Array.from({ length: client.questions }, (_, i) => ["Missing Sysco invoice #88214", "Personal or business: Costco $212", "Confirm new hire start date", "Square payout gap Nov 14", "Vehicle mileage log"][i]);
  const closeItems = sel === "mv"
    ? [["Reconcile accounts", recon.every((r) => r.done)], ["Review AI-sorted transactions", queue.length === 0], ["Tie out sales to POS", !!ui.checks.sales], ["Post depreciation", nov.some((t) => t.description.startsWith("Depreciation"))], ["Review payables", !!ui.checks.ap]] as [string, boolean][]
    : (["Reconcile accounts", "Review AI-sorted transactions", "Tie out sales to POS", "Post depreciation", "Review payables"].map((l, i) => [l, i < Math.round(client.close * 5)]) as [string, boolean][]);
  const closePct = closeItems.filter(([, d]) => d).length / closeItems.length;
  const m = metrics(s, "2026-11-01", TODAY);

  const approve = (id: string) => ledger.set((L) => ({ txns: L.txns.map((t) => t.id === id ? { ...t, status: t.receipt ? "Matched to receipt" : "Approved", history: [...t.history, { who: user.name, kind: "Human", action: "Approved (staff workspace)", when: TODAY }] } : t) }));
  const startPublish = () => {
    setPub("drafting");
    setTimeout(() => {
      setDraft(sel === "mv"
        ? `Hi Priya,\n\nNovember is closed and your statements are published. Highlights:\n\n• Sales of ${money(m.sales)} month-to-date, with prime cost at ${(m.primePct * 100).toFixed(1)}%, inside your 60% target.\n• Food cost ${(m.foodPct * 100).toFixed(1)}%. Avocado prices are still the biggest pressure (+19% since September).\n• Delivery apps keep less per dollar than in-store after commissions. Worth discussing a delivery markup.\n\nOne thing to do: confirm the Amazon.ca charge so I can finalize categories.\n\n— Dana`
        : `Hi ${client.name.split(" ")[0]} team,\n\nYour books for November are closed and published. Revenue and margins are steady versus October. Details are in the attached statements.\n\n— Dana`);
      setPub("edit");
    }, 1300);
  };

  if (user.role === "Owner") return (
    <AppShell title="Bookkeeper workspace">
      <div className="card fade-rise" style={{ maxWidth: 520, margin: "40px auto", padding: 28, textAlign: "center", display: "grid", gap: 12 }}>
        <div className="icon-tile" style={{ margin: "0 auto", width: 52, height: 52 }}><ShieldAlert /></div>
        <div style={{ fontWeight: 700, fontSize: "1.1rem" }}>Staff only</div>
        <div className="small muted">The bookkeeper workspace is for METZ staff. For this demo, switch roles to see it.</div>
        <div style={{ display: "flex", gap: 8, justifyContent: "center" }}>
          <button className="btn btn-primary" onClick={() => { setAuth("Bookkeeper", "dana@metz.app"); window.location.reload(); }}>Switch to Bookkeeper</button>
        </div>
      </div>
    </AppShell>
  );

  return (
    <AppShell title="Bookkeeper workspace">
      <div style={{ display: "grid", gap: 16, maxWidth: 1320 }}>
        <PageHeader title="My clients" sub={<>{CLIENTS.length} assigned to you · only assigned clients are visible</>} right={<><NoExport label="Download" icon={Download} /><NoExport label="Export" icon={FileDown} /></>} />
        <div className="grid gap-4 lg:grid-cols-[300px_1fr]">
          <div style={{ display: "grid", gap: 8, alignContent: "start" }}>
            {CLIENTS.map((c: Client) => (
              <button key={c.id} onClick={() => setSel(c.id)} className="card" style={{ textAlign: "left", padding: 14, display: "grid", gap: 8, borderColor: sel === c.id ? "var(--green-600)" : undefined, boxShadow: sel === c.id ? "0 0 0 3px rgba(42,138,99,.15)" : undefined }}>
                <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                  <span className="biz-avatar" style={{ background: c.color }}>{c.initials}</span>
                  <div style={{ flex: 1, minWidth: 0 }}><div className="small truncate" style={{ fontWeight: 650 }}>{c.name}</div><div className="xs muted">{c.city} · {c.plan}</div></div>
                </div>
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                  <span className={`badge ${ST_CLS[status[c.id]]}`}>{status[c.id]}</span>
                  {(c.id === "mv" ? questions.length : c.questions) > 0 && <span className="badge badge-draft"><MessageSquare /> {c.id === "mv" ? questions.length : c.questions}</span>}
                </div>
                <div>
                  <div className="xs muted" style={{ display: "flex", justifyContent: "space-between" }}><span>Plan hours</span><span>{c.used.toFixed(1)} / {c.included} h</span></div>
                  <div style={{ height: 5, borderRadius: 4, background: "var(--bg-2)", marginTop: 3 }}><div style={{ height: "100%", borderRadius: 4, width: `${(c.used / c.included) * 100}%`, background: c.used / c.included > 0.8 ? "var(--amber)" : "var(--green-600)" }} /></div>
                </div>
              </button>
            ))}
          </div>

          <div className="card" style={{ position: "relative", padding: 20, display: "grid", gap: 16, alignContent: "start", overflow: "hidden" }} key={sel}>
            <Watermark name={user.name} />
            <div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap", position: "relative", zIndex: 6 }}>
              <span className="biz-avatar" style={{ background: client.color, width: 44, height: 44, fontSize: 14 }}>{client.initials}</span>
              <div style={{ flex: 1, minWidth: 0 }}><div style={{ fontWeight: 700, fontSize: "1.15rem" }}>{client.name}</div><div className="xs muted">{client.city} · {client.plan} plan · November 2026 close</div></div>
              <span className={`badge ${ST_CLS[status[sel]]}`}>{status[sel]}</span>
              {sel === "mv" && <button className="btn btn-ghost btn-sm" onClick={() => { setBusiness("mv"); navigate("accounting.html"); }}><Eye /> Open books</button>}
              <button className="btn btn-primary btn-sm" onClick={startPublish}><Send /> Publish with summary</button>
            </div>

            <div className="grid gap-3 sm:grid-cols-3" style={{ position: "relative", zIndex: 6 }}>
              <div className="card-muted" style={{ padding: 14, display: "flex", gap: 12, alignItems: "center" }}>
                <Ring value={closePct} size={64} stroke={7} color={closePct === 1 ? "var(--green-600)" : "var(--amber)"}><span className="small num" style={{ fontWeight: 700 }}>{Math.round(closePct * 100)}%</span></Ring>
                <div><div className="small" style={{ fontWeight: 650 }}>Close checklist</div><div className="xs muted">{closeItems.filter(([, d]) => d).length}/{closeItems.length} done</div></div>
              </div>
              <div className="card-muted" style={{ padding: 14 }}>
                <div className="small" style={{ fontWeight: 650 }}>Hours meter</div>
                <div className="serif num" style={{ fontSize: 22, fontWeight: 600 }}>{client.used.toFixed(1)} <span className="small muted" style={{ fontFamily: "var(--font-sans)" }}>/ {client.included} h plan</span></div>
                <div className="xs muted">Close work never counts toward plan hours</div>
              </div>
              <div className="card-muted" style={{ padding: 14, background: paused ? "var(--bg-2)" : "var(--green-50)", border: `1px solid ${paused ? "var(--line)" : "var(--green-200)"}` }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span className="small" style={{ fontWeight: 650, display: "flex", gap: 6, alignItems: "center" }}><Clock size={14} /> Active time</span>
                  {!paused && <span className="pulse-dot" style={{ width: 8, height: 8, borderRadius: 9, background: "var(--green-600)", color: "var(--green-600)" }} />}
                </div>
                <div className="serif num" style={{ fontSize: 24, fontWeight: 600 }}>{fmtT(secs[sel] ?? 0)}</div>
                <div style={{ display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap" }}>
                  <button className="btn btn-ghost btn-sm" style={{ height: 26, padding: "0 8px" }} onClick={() => { setPaused(!paused); toast(paused ? "Timer resumed" : "Timer paused"); }}>{paused ? <Play size={13} /> : <Pause size={13} />}{paused ? "Resume" : "Pause"}</button>
                  <select className="input input-sm" style={{ height: 26, fontSize: 11, width: 130, padding: "0 24px 0 8px" }} value={kind} onChange={(e) => setKind(e.target.value as "close" | "advisory")}><option value="close">Close (included)</option><option value="advisory">Advisory (plan hours)</option></select>
                </div>
                <div className="xs muted" style={{ marginTop: 2 }}>Logged automatically while this client is open</div>
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2" style={{ position: "relative", zIndex: 6 }}>
              <div className="card" style={{ padding: 14 }}>
                <div className="small" style={{ fontWeight: 700, display: "flex", gap: 6, alignItems: "center", marginBottom: 8 }}><Sparkles size={15} color="var(--ai)" /> Review queue <span className="badge badge-ai">{sel === "mv" ? queue.length : client.reviews}</span></div>
                {sel === "mv" ? (queue.length ? queue.map((t) => (
                  <div key={t.id} style={{ display: "flex", gap: 8, alignItems: "center", padding: "7px 0", borderBottom: "1px solid var(--line-2)" }}>
                    <button className="num-btn" style={{ flex: 1, minWidth: 0, textAlign: "left" }} onClick={() => drill.txn(t.id)}><div className="small truncate" style={{ fontWeight: 600 }}>{t.description}</div><div className="xs muted">{formatDate(t.date).replace(", 2026", "")} · <StatusBadge s={t.status} /></div></button>
                    <span className="small num">{money(txnSummary(t).amount, true)}</span>
                    <button className="btn btn-secondary btn-sm" style={{ height: 28 }} onClick={() => { approve(t.id); toast("Approved"); }}><Check size={13} /></button>
                  </div>
                )) : <div className="small muted"><CheckCircle2 size={14} style={{ display: "inline" }} color="var(--green-600)" /> Queue is clear.</div>)
                  : Array.from({ length: Math.min(4, client.reviews) }, (_, i) => <div key={i} className="small" style={{ padding: "7px 0", borderBottom: "1px solid var(--line-2)" }}>{["Sysco Indiana · $1,842.10", "Kroger · $214.55", "Square deposit · $4,120.00", "Shell fuel · $86.40"][i]}</div>)}
              </div>
              <div style={{ display: "grid", gap: 12, alignContent: "start" }}>
                <div className="card" style={{ padding: 14 }}>
                  <div className="small" style={{ fontWeight: 700, display: "flex", gap: 6, alignItems: "center", marginBottom: 8 }}><MessageSquare size={15} /> Open questions <span className="badge badge-draft">{questions.length}</span></div>
                  {questions.length ? questions.map((q) => <div key={q} className="small" style={{ padding: "5px 0", borderBottom: "1px solid var(--line-2)" }}>{q}</div>) : <div className="small muted">No open questions.</div>}
                  {sel === "mv" && <button className="btn btn-ghost btn-sm" style={{ marginTop: 6 }} onClick={() => navigate("inbox.html")}>Open inbox</button>}
                </div>
                <div className="card" style={{ padding: 14 }}>
                  <div className="small" style={{ fontWeight: 700, display: "flex", gap: 6, alignItems: "center", marginBottom: 8 }}><Landmark size={15} /> Reconciliation tasks</div>
                  {recon.map((r) => <div key={r.a} className="small" style={{ display: "flex", gap: 8, alignItems: "center", padding: "4px 0" }}>{r.done ? <CheckCircle2 size={15} color="var(--green-600)" /> : <Circle size={15} color="var(--subtle)" />}{r.a}{!r.done && <span className="badge badge-draft" style={{ marginLeft: "auto" }}>Statement missing</span>}</div>)}
                </div>
                <div className="card" style={{ padding: 14 }}>
                  <div className="small" style={{ fontWeight: 700, display: "flex", gap: 6, alignItems: "center", marginBottom: 8 }}><ListChecks size={15} /> Close checklist</div>
                  {closeItems.map(([l, d]) => <div key={l} className="small" style={{ display: "flex", gap: 8, alignItems: "center", padding: "4px 0", color: d ? "var(--muted)" : undefined }}>{d ? <CheckCircle2 size={15} color="var(--green-600)" /> : <Circle size={15} color="var(--subtle)" />}{l}</div>)}
                  {sel === "mv" && <button className="btn btn-ghost btn-sm" style={{ marginTop: 6 }} onClick={() => navigate("accounting.html?tab=close")}>Open period close</button>}
                </div>
              </div>
            </div>
            <div className="xs muted" style={{ display: "flex", gap: 6, alignItems: "center", position: "relative", zIndex: 6 }}><ShieldAlert size={13} /> Screens are watermarked with your name and time. Downloads and exports are disabled for staff; every view is audit-logged.</div>
          </div>
        </div>
      </div>

      <Modal open={!!pub} onClose={() => setPub(null)} size="lg" title={`Publish November with summary · ${client.name}`} sub={pub === "preview" ? "Preview: this is what the client will see" : "AI drafted this from the closed books. Edit before sending."}
        footer={pub === "edit" ? <><button className="btn btn-ghost" onClick={() => setPub(null)}>Cancel</button><button className="btn btn-primary" onClick={() => setPub("preview")}><Eye /> Preview</button></>
          : pub === "preview" ? <><button className="btn btn-ghost" onClick={() => setPub("edit")}><Pencil /> Edit</button><button className="btn btn-primary" onClick={() => { setStatus({ ...status, [sel]: "Published" }); setPub(null); toast(`November published and summary sent to ${client.name}`); }}><Send /> Publish & send</button></> : undefined}>
        {pub === "drafting" && <div className="small muted" style={{ display: "flex", gap: 8, alignItems: "center", padding: 20 }}><Loader2 size={16} className="animate-spin" /> Drafting insights from November's closed books…</div>}
        {pub === "edit" && (
          <div style={{ display: "grid", gap: 10 }}>
            <span className="badge badge-ai" style={{ justifySelf: "start" }}><Sparkles /> AI draft · review before sending</span>
            <textarea className="textarea" rows={12} value={draft} onChange={(e) => setDraft(e.target.value)} style={{ fontSize: 14, lineHeight: 1.6 }} />
            {closePct < 1 && <div className="xs" style={{ color: "var(--amber)" }}>Close checklist is {Math.round(closePct * 100)}% complete. You can still publish, and the client will see the edition as "Published with open items".</div>}
          </div>
        )}
        {pub === "preview" && (
          <div style={{ display: "grid", gap: 12 }}>
            <div className="ai-banner human"><CheckCircle2 size={16} /> November 2026 statements · Published by {user.name}</div>
            <div style={{ whiteSpace: "pre-wrap", fontSize: 14, lineHeight: 1.65, padding: 16, borderRadius: 12, background: "var(--bg)", border: "1px solid var(--line)" }}>{draft}</div>
            <div className="xs muted">Attached: Balance Sheet, Income Statement, Cash Flow (PDF)</div>
          </div>
        )}
      </Modal>
      <DrillDrawer />
    </AppShell>
  );
}
