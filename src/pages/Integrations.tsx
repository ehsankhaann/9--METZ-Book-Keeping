import { useState } from "react";
import { Plug, FileUp, CheckCircle2, Loader2, ShieldCheck, ArrowRight, Zap, Lock, Unplug } from "lucide-react";
import AppShell from "../shell/AppShell";
import { Modal } from "../components/ui";
import { PageHeader } from "../components/ops";
import { navigate, toast } from "../app";

type Status = "Connected" | "File import" | "Apply now" | "Later";
interface Integration { id: string; name: string; mark: string; color: string; status: Status; desc: string; note?: string; scopes: string[] }
const CATS: { title: string; sub: string; items: Integration[] }[] = [
  { title: "POS & payments", sub: "Sales, tips, refunds and payouts", items: [
    { id: "square", name: "Square", mark: "Sq", color: "#111111", status: "Connected", desc: "Item sales, tips, refunds and daily payouts sync every hour.", scopes: ["Read orders & items", "Read payouts", "Read locations"] },
    { id: "stripe", name: "Stripe", mark: "St", color: "#635bff", status: "Connected", desc: "Online and catering card payments, fees and payouts.", scopes: ["Read charges & fees", "Read balance transactions"] },
    { id: "clover", name: "Clover", mark: "Cl", color: "#1f8a3b", status: "Apply now", desc: "API access needs Clover partner approval.", note: "P2 · use file import until approved", scopes: ["Read orders", "Read payments"] },
    { id: "toast", name: "Toast", mark: "To", color: "#ff6a3d", status: "File import", desc: "Upload the monthly Sales Summary export; we map it automatically.", scopes: ["Read sales summary"] },
    { id: "skip", name: "Skip", mark: "Sk", color: "#e8590c", status: "File import", desc: "Upload Skip payout statements (CSV or PDF).", scopes: ["Read payouts"] },
  ] },
  { title: "Delivery", sub: "Orders, commissions, promotions and adjustments", items: [
    { id: "uber", name: "Uber Eats", mark: "UE", color: "#06c167", status: "Apply now", desc: "Payout and promotion data via the Uber Eats Marketplace API.", note: "P2 · file import until then", scopes: ["Read payouts", "Read promotions", "Read order adjustments"] },
    { id: "doordash", name: "DoorDash", mark: "DD", color: "#eb1700", status: "Apply now", desc: "Commission and payout detail via DoorDash Drive & Merchant APIs.", note: "P2 · file import until then", scopes: ["Read payouts", "Read error charges"] },
  ] },
  { title: "Banks", sub: "Your bank and card statements", items: [
    { id: "statements", name: "Monthly statement upload", mark: "PDF", color: "#17573f", status: "File import", desc: "Upload or email PDF/CSV statements; every row is tied out to opening and closing balances.", scopes: ["Read uploaded statements"] },
    { id: "feeds", name: "Bank feeds", mark: "BF", color: "#1d5fd1", status: "Later", desc: "Direct daily feeds from RBC, TD, Chase and others through a regulated aggregator.", note: "Planned", scopes: ["Read transactions", "Read balances"] },
  ] },
  { title: "Accounting import", sub: "Bring your history with you", items: [
    { id: "qbo", name: "QuickBooks Online", mark: "QB", color: "#2ca01c", status: "File import", desc: "Import chart of accounts, opening balances and prior-year journals.", scopes: ["Read chart of accounts", "Read journals"] },
    { id: "xero", name: "Xero", mark: "X", color: "#13b5ea", status: "File import", desc: "Import trial balance and account mappings.", scopes: ["Read accounts", "Read trial balance"] },
    { id: "excel", name: "Excel / Google Sheets", mark: "XL", color: "#1d6f42", status: "File import", desc: "Any spreadsheet. Column detection, preview and saved mappings.", scopes: ["Read uploaded files"] },
  ] },
  { title: "Google", sub: "Reviews and file copies", items: [
    { id: "gbp", name: "Business Profile reviews", mark: "G", color: "#4285f4", status: "Connected", desc: "Star ratings and review mentions, linked to item profit in Growth.", scopes: ["Read reviews", "Read location info"] },
    { id: "drive", name: "Drive receipt copy", mark: "Dr", color: "#0f9d58", status: "Connected", desc: "A read-only copy of every original file in your Drive folder.", scopes: ["Create files in one METZ folder"] },
  ] },
  { title: "Voice", sub: "Talk to your books in your language", items: [
    { id: "voice", name: "Speech-to-text & translation", mark: "Vo", color: "#5b4bdb", status: "Connected", desc: "Voice notes are transcribed and translated for you and your bookkeeper. US processing, disclosed.", scopes: ["Process voice notes (not stored by provider)"] },
  ] },
];
const BADGE: Record<Status, string> = { Connected: "badge-human", "File import": "badge-neutral", "Apply now": "badge-draft", Later: "badge-neutral" };
let saved: Record<string, Status> = {};

export default function Integrations() {
  const [status, setStatus] = useState<Record<string, Status>>(() => ({ ...Object.fromEntries(CATS.flatMap((c) => c.items.map((i) => [i.id, i.status]))), ...saved }));
  const [modal, setModal] = useState<Integration | null>(null);
  const [step, setStep] = useState<"consent" | "working" | "done">("consent");
  const set = (id: string, st: Status) => { saved = { ...saved, [id]: st }; setStatus((s) => ({ ...s, [id]: st })); };
  const connected = Object.values(status).filter((s) => s === "Connected").length;
  const total = Object.keys(status).length;

  const authorize = () => {
    if (!modal) return;
    setStep("working");
    setTimeout(() => { setStep("done"); set(modal.id, "Connected"); toast(`${modal.name} connected`); }, 1300);
  };

  return (
    <AppShell title="Integrations">
      <div style={{ display: "grid", gap: 16, maxWidth: 1280 }}>
        <PageHeader title="Integrations" sub={<>{connected} of {total} connected</>} right={<button className="btn btn-secondary btn-sm" onClick={() => navigate("upload.html")}><FileUp /> Import a file</button>} />
        <div className="card fade-rise" style={{ padding: 16, display: "flex", gap: 14, alignItems: "flex-start", background: "var(--green-50)", borderColor: "var(--green-200)" }}>
          <span className="icon-tile" style={{ background: "#fff" }}><Zap /></span>
          <div className="small" style={{ color: "var(--green-950)" }}>
            <strong>API-first, with a file fallback.</strong> Where a partner offers an API, we connect directly and sync automatically. Where they don't, or while we're waiting on approval, you upload the export file and we preview, map and tie it out before anything is saved. Your books stay complete either way.
          </div>
        </div>
        {CATS.map((cat, ci) => (
          <section key={cat.title} className={`fade-rise d-${Math.min(ci + 1, 6)}`} aria-labelledby={`cat-${ci}`}>
            <div style={{ display: "flex", alignItems: "baseline", gap: 10, margin: "6px 0 10px" }}><h3 id={`cat-${ci}`} className="h4" style={{ margin: 0 }}>{cat.title}</h3><span className="xs muted">{cat.sub}</span></div>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {cat.items.map((it) => {
                const st = status[it.id];
                return (
                  <div key={it.id} className="card card-hover" style={{ padding: 16, display: "flex", flexDirection: "column", gap: 12 }}>
                    <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
                      <span aria-hidden style={{ width: 42, height: 42, borderRadius: 12, background: it.color, color: "#fff", display: "grid", placeItems: "center", fontWeight: 800, fontSize: it.mark.length > 2 ? 11 : 14, letterSpacing: "-.02em", flexShrink: 0 }}>{it.mark}</span>
                      <div style={{ flex: 1, minWidth: 0 }}><div style={{ fontWeight: 650 }}>{it.name}</div>{it.note && st !== "Connected" && <div className="xs muted">{it.note}</div>}</div>
                      <span className={`badge ${BADGE[st]}`}>{st === "Connected" && <CheckCircle2 />}{st}</span>
                    </div>
                    <p className="small muted" style={{ margin: 0, flex: 1 }}>{it.desc}</p>
                    <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                      {st === "Connected" ? (
                        <>
                          <button className="btn btn-secondary btn-sm" onClick={() => toast(`${it.name} synced just now`)}><CheckCircle2 /> Synced</button>
                          <button className="btn btn-ghost btn-sm" onClick={() => { set(it.id, it.status === "Connected" ? "File import" : it.status); toast(`${it.name} disconnected. File import still works.`); }}><Unplug /> Disconnect</button>
                        </>
                      ) : (
                        <>
                          <button className="btn btn-primary btn-sm" onClick={() => { setModal(it); setStep("consent"); }}><Plug /> {st === "Apply now" ? "Apply & connect" : "Connect"}</button>
                          {(st === "File import" || st === "Apply now") && <button className="btn btn-ghost btn-sm" onClick={() => navigate("upload.html")}><FileUp /> Upload file</button>}
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        ))}
      </div>

      <Modal open={!!modal} onClose={() => setModal(null)} title={modal ? `Connect ${modal.name}` : ""} sub={step === "consent" ? "You'll be asked to sign in to the partner and approve read-only access." : undefined}
        footer={step === "consent" ? <><button className="btn btn-ghost" onClick={() => setModal(null)}>Cancel</button><button className="btn btn-primary" onClick={authorize}>Allow read-only access <ArrowRight /></button></>
          : step === "done" ? <button className="btn btn-primary" onClick={() => setModal(null)}>Done</button> : undefined}>
        {modal && step === "consent" && (
          <div style={{ display: "grid", gap: 14 }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 14, padding: 12 }}>
              <span style={{ width: 48, height: 48, borderRadius: 14, background: "var(--green-900)", color: "#fff", display: "grid", placeItems: "center", fontWeight: 800 }}>M</span>
              <span className="muted" aria-hidden>⇄</span>
              <span style={{ width: 48, height: 48, borderRadius: 14, background: modal.color, color: "#fff", display: "grid", placeItems: "center", fontWeight: 800 }}>{modal.mark}</span>
            </div>
            <div className="card-muted" style={{ padding: 14 }}>
              <div className="small" style={{ fontWeight: 650, marginBottom: 6 }}>METZ will be able to:</div>
              <ul className="small" style={{ margin: 0, paddingLeft: 18, display: "grid", gap: 4 }}>{modal.scopes.map((s) => <li key={s}>{s}</li>)}</ul>
            </div>
            <div className="xs muted" style={{ display: "flex", gap: 6 }}><Lock size={13} style={{ flexShrink: 0 }} /> Read-only. METZ can't move money or change anything in {modal.name}. Disconnect anytime.</div>
            {modal.status === "Apply now" && <div className="xs" style={{ color: "var(--amber)", display: "flex", gap: 6 }}><ShieldCheck size={13} /> Prototype: partner approval is simulated.</div>}
          </div>
        )}
        {step === "working" && <div className="small muted" style={{ display: "flex", gap: 8, alignItems: "center", padding: 20, justifyContent: "center" }}><Loader2 size={18} className="animate-spin" /> Waiting for {modal?.name} to confirm…</div>}
        {step === "done" && <div className="fade-rise" style={{ display: "grid", justifyItems: "center", gap: 8, padding: 16, textAlign: "center" }}><CheckCircle2 size={36} color="var(--green-600)" /><div style={{ fontWeight: 650 }}>{modal?.name} is connected</div><div className="small muted">The first sync runs in the background. We'll let you know when history is in.</div></div>}
      </Modal>
    </AppShell>
  );
}
