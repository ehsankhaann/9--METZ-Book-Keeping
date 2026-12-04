import { useState, useSyncExternalStore } from "react";
import { ArrowLeft, Sparkles, UserCheck, Check, MessageSquare, FileText, Landmark, Paperclip, Lock, Bot, Cog, ZoomIn, Link2 } from "lucide-react";
import { Drawer, Modal, useMoney } from "./ui";
import { ledger, useLedger, accountActivity, accountMap, txnSummary, displayName, locationNames, type Txn, type TxnStatus } from "../ledger";
import { currentUser, panel, toast, useBusiness, formatDate } from "../app";

type View = { kind: "account"; code: string; from: string | null; to: string; label: string; readOnly?: boolean } | { kind: "txn"; id: string; readOnly?: boolean };
let st: { stack: View[] } = { stack: [] };
const subs = new Set<() => void>();
const set = (s: typeof st) => { st = s; subs.forEach((f) => f()); };
export const drill = {
  account: (code: string, from: string | null, to: string, label: string, readOnly = false) => set({ stack: [{ kind: "account", code, from, to, label, readOnly }] }),
  txn: (id: string, readOnly = false) => set({ stack: [{ kind: "txn", id, readOnly }] }),
  push: (v: View) => set({ stack: [...st.stack, v] }),
  back: () => set({ stack: st.stack.slice(0, -1) }),
  close: () => set({ stack: [] }),
};
const useDrill = () => useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f); }; }, () => st);

export function StatusBadge({ s }: { s: TxnStatus }) {
  const map: Record<TxnStatus, [string, React.ReactNode]> = {
    "AI-sorted": ["badge-ai", <Sparkles key="a" />],
    "Needs review": ["badge-draft", null],
    Approved: ["badge-human", <Check key="c" />],
    "Matched to receipt": ["badge-info", <Link2 key="l" />],
  };
  const [cls, icon] = map[s];
  return <span className={`badge ${cls} ${s === "Needs review" ? "badge-dot" : ""}`}>{icon}{s}</span>;
}

/** Mock "original file" thumbnail. */
export function ReceiptThumb({ t, large = false }: { t: Txn; large?: boolean }) {
  const money = useMoney();
  const sum = txnSummary(t);
  const total = Math.abs(sum.amount);
  const tax = t.lines.find((l) => l.account === "2200");
  const taxAmt = tax ? tax.debit || tax.credit : 0;
  return (
    <div className="receipt-paper" style={{ width: large ? "100%" : 150, fontSize: large ? ".82rem" : ".6rem", padding: large ? 22 : 10 }}>
      <div style={{ textAlign: "center", fontWeight: 700, letterSpacing: ".06em" }}>{t.vendor.toUpperCase()}</div>
      <div style={{ textAlign: "center", opacity: 0.6, marginBottom: 6 }}>{formatDate(t.date)} · #{t.id.slice(3)}</div>
      <div style={{ borderTop: "1px dashed #c9c4b5", margin: "4px 0" }} />
      {t.lines.filter((l) => l.debit > 0 && l.account !== "2200" && l.account !== t.bank).slice(0, large ? 6 : 3).map((l, i) => (
        <div key={i} style={{ display: "flex", justifyContent: "space-between", gap: 6 }}><span className="truncate">{(t.description.split("—")[1] ?? "Item").trim().slice(0, large ? 40 : 16)}</span><span>{money(l.debit, true)}</span></div>
      ))}
      {taxAmt > 0 && <div style={{ display: "flex", justifyContent: "space-between" }}><span>HST 13%</span><span>{money(taxAmt, true)}</span></div>}
      <div style={{ borderTop: "1px dashed #c9c4b5", margin: "4px 0" }} />
      <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 700 }}><span>TOTAL</span><span>{money(total, true)}</span></div>
      {large && <div style={{ textAlign: "center", marginTop: 14, opacity: 0.55 }}>VISA **** 4417 · APPROVED<br />THANK YOU</div>}
    </div>
  );
}

function TxnView({ id, readOnly }: { id: string; readOnly?: boolean }) {
  const s = useLedger();
  const biz = useBusiness();
  const money = useMoney();
  const user = currentUser();
  const [zoom, setZoom] = useState(false);
  const t = s.txns.find((x) => x.id === id);
  if (!t) return <p className="muted">Transaction not found.</p>;
  const map = accountMap(s);
  const sum = txnSummary(t);
  const locs = locationNames(biz.id);
  const approved = t.status === "Approved" || t.status === "Matched to receipt";
  const locked = !!s.closed[t.date.slice(0, 7)];

  const approve = () => {
    ledger.set((L) => ({ txns: L.txns.map((x) => x.id === id ? { ...x, status: x.receipt ? "Matched to receipt" : "Approved", history: [...x.history, { who: user.name, kind: "Human", action: "Approved", when: new Date().toISOString().slice(0, 10) }] } : x) }));
    toast("Transaction approved");
  };
  const recat = (code: string) => {
    ledger.set((L) => ({ txns: L.txns.map((x) => {
      if (x.id !== id) return x;
      const lines = x.lines.map((l) => (l.account === sum.main ? { ...l, account: code } : l));
      return { ...x, lines, status: "Needs review", history: [...x.history, { who: user.name, kind: "Human", action: `Re-categorized to ${code} ${map[code].name}`, when: new Date().toISOString().slice(0, 10) }] };
    }) }));
    toast(`Moved to ${map[code].name}`);
  };

  return (
    <div style={{ display: "grid", gap: 18 }}>
      <div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
          <StatusBadge s={t.status} />
          <span className="badge badge-neutral">{t.source}</span>
          {locked && <span className="badge badge-neutral"><Lock /> Period locked</span>}
        </div>
        <div style={{ fontWeight: 700, fontSize: "1.1rem", marginTop: 10 }}>{t.description}</div>
        <div className="small muted">{formatDate(t.date, "long")} · {locs[t.loc]}{t.channel ? ` · ${t.channel}` : ""}</div>
        <div className="serif num" style={{ fontSize: 32, fontWeight: 600, marginTop: 6, color: sum.signed && sum.amount > 0 ? "var(--green-700)" : undefined }}>{money(sum.amount, true)}</div>
      </div>

      <div className="grid grid-cols-[auto_1fr] gap-4 items-start">
        <button onClick={() => setZoom(true)} style={{ border: 0, background: "none", padding: 0, position: "relative", cursor: "zoom-in" }} aria-label="Preview original file">
          {t.receipt || t.attachment ? <ReceiptThumb t={t} /> : (
            <div style={{ width: 150, height: 150, borderRadius: 10, border: "1.5px dashed var(--line)", display: "grid", placeItems: "center", color: "var(--subtle)", textAlign: "center", fontSize: 12, padding: 10 }}>
              <div><Paperclip size={20} style={{ margin: "0 auto 6px" }} />No file attached</div>
            </div>
          )}
          {(t.receipt || t.attachment) && <span className="badge badge-dark" style={{ position: "absolute", right: 6, bottom: 6 }}><ZoomIn /> View</span>}
        </button>
        <div style={{ display: "grid", gap: 10, minWidth: 0 }}>
          <div className="xs muted" style={{ fontWeight: 600, textTransform: "uppercase", letterSpacing: ".08em" }}>Original file</div>
          <div className="small" style={{ display: "flex", alignItems: "center", gap: 6 }}><FileText size={14} /> {t.attachment ?? (t.receipt ? `receipt-${t.id}.jpg` : "None")}</div>
          {t.bank && (
            <div className="card-muted" style={{ padding: 10 }}>
              <div className="xs muted" style={{ display: "flex", alignItems: "center", gap: 6, fontWeight: 600 }}><Landmark size={13} /> Bank line · {displayName(map[t.bank], biz.country)}</div>
              <div className="xs" style={{ fontFamily: "ui-monospace, monospace", marginTop: 4 }}>{t.description.toUpperCase().slice(0, 34)}</div>
              <div className="small num" style={{ fontWeight: 650 }}>{money(sum.amount, true)}</div>
            </div>
          )}
          <div className="xs" style={{ display: "flex", alignItems: "center", gap: 6, color: t.receipt ? "var(--blue)" : "var(--muted)", fontWeight: 600 }}>
            <Link2 size={13} /> {t.receipt ? "Matched: receipt ↔ bank line" : t.bank ? "No receipt matched yet" : "Journal entry (no bank line)"}
          </div>
        </div>
      </div>

      <div>
        <div className="xs muted" style={{ fontWeight: 600, textTransform: "uppercase", letterSpacing: ".08em", marginBottom: 6 }}>Journal lines</div>
        <div className="table-wrap" style={{ borderRadius: 12 }}>
          <table className="table" style={{ fontSize: ".82rem" }}>
            <thead><tr><th>Account</th><th className="num">Debit</th><th className="num">Credit</th></tr></thead>
            <tbody>
              {t.lines.map((l, i) => (
                <tr key={i}>
                  <td><span className="muted num">{l.account}</span> {displayName(map[l.account], biz.country)}</td>
                  <td className="num">{l.debit ? money(l.debit, true) : ""}</td>
                  <td className="num">{l.credit ? money(l.credit, true) : ""}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {!readOnly && !locked && (
        <label className="field">
          <span className="label">Category</span>
          <select className="input input-sm" value={sum.main} onChange={(e) => recat(e.target.value)}>
            {s.accounts.filter((a) => a.active).map((a) => <option key={a.code} value={a.code}>{a.code} · {displayName(a, biz.country)}</option>)}
          </select>
        </label>
      )}

      <div>
        <div className="xs muted" style={{ fontWeight: 600, textTransform: "uppercase", letterSpacing: ".08em", marginBottom: 10 }}>Approval history</div>
        <ol className="timeline">
          {t.history.map((h, i) => (
            <li key={i}>
              <span className="tl-dot" style={{ background: h.kind === "AI" ? "var(--ai)" : h.kind === "Human" ? "var(--green-600)" : "var(--subtle)" }} />
              <div className="small" style={{ fontWeight: 600, display: "flex", alignItems: "center", gap: 6 }}>
                {h.kind === "AI" ? <Bot size={13} color="var(--ai)" /> : h.kind === "Human" ? <UserCheck size={13} color="var(--green-600)" /> : <Cog size={13} color="var(--muted)" />}
                {h.action}
              </div>
              <div className="xs muted">{h.who} · {formatDate(h.when)}</div>
            </li>
          ))}
        </ol>
      </div>

      <div style={{ display: "flex", gap: 8, position: "sticky", bottom: -16, background: "var(--surface)", padding: "12px 0", borderTop: "1px solid var(--line-2)" }}>
        {!readOnly && !approved && !locked && <button className="btn btn-primary" style={{ flex: 1 }} onClick={approve}><Check /> Approve</button>}
        <button className="btn btn-secondary" style={{ flex: 1 }} onClick={() => { drill.close(); panel.ask(`Can you check ${t.description} (${t.id}) on ${formatDate(t.date)}?`, true); }}><MessageSquare /> Ask bookkeeper</button>
      </div>

      <Modal open={zoom} onClose={() => setZoom(false)} title="Original file" sub={t.attachment ?? `receipt-${t.id}.jpg`}>
        <div style={{ background: "var(--bg-2)", padding: 24, borderRadius: 14 }}><div style={{ maxWidth: 320, margin: "0 auto" }}><ReceiptThumb t={t} large /></div></div>
      </Modal>
    </div>
  );
}

function AccountView({ v }: { v: Extract<View, { kind: "account" }> }) {
  const s = useLedger();
  const biz = useBusiness();
  const money = useMoney();
  const map = accountMap(s);
  const a = map[v.code];
  const rows = accountActivity(s, v.code, v.from, v.to);
  const total = rows.reduce((x, r) => x + r.amt, 0);
  const byVendor = Object.entries(rows.reduce<Record<string, number>>((m, r) => ((m[r.t.vendor] = (m[r.t.vendor] ?? 0) + r.amt), m), {})).sort((x, y) => Math.abs(y[1]) - Math.abs(x[1])).slice(0, 5);
  const locs = locationNames(biz.id);
  const byLoc = [0, 1].map((l) => rows.filter((r) => r.t.loc === l).reduce((x, r) => x + r.amt, 0));
  const maxV = Math.max(...byVendor.map(([, x]) => Math.abs(x)), 1);
  return (
    <div style={{ display: "grid", gap: 18 }}>
      <div>
        <div className="xs muted">{a.code} · {a.type} · {v.label}</div>
        <div style={{ fontWeight: 700, fontSize: "1.1rem" }}>{displayName(a, biz.country)}</div>
        <div className="serif num" style={{ fontSize: 32, fontWeight: 600, marginTop: 4 }}>{money(total, true)}</div>
        <div className="xs muted">{rows.length} transactions · {v.from ? "activity in period" : "balance to date"}</div>
      </div>
      <div className="card-muted" style={{ padding: 14 }}>
        <div className="xs muted" style={{ fontWeight: 600, textTransform: "uppercase", letterSpacing: ".08em", marginBottom: 10 }}>Breakdown</div>
        <div style={{ display: "grid", gap: 8 }}>
          {byVendor.map(([name, val]) => (
            <div key={name}>
              <div className="small" style={{ display: "flex", justifyContent: "space-between", gap: 8 }}><span className="truncate">{name}</span><span className="num" style={{ fontWeight: 600 }}>{money(val, true)}</span></div>
              <div style={{ height: 5, borderRadius: 4, background: "var(--line)", marginTop: 4 }}><div className="grow-x" style={{ height: "100%", width: `${(Math.abs(val) / maxV) * 100}%`, background: "var(--green-600)", borderRadius: 4 }} /></div>
            </div>
          ))}
        </div>
        <div style={{ display: "flex", gap: 8, marginTop: 12, flexWrap: "wrap" }}>
          {locs.map((l, i) => <span key={l} className="badge badge-neutral">{l}: {money(byLoc[i])}</span>)}
        </div>
      </div>
      <div>
        <div className="xs muted" style={{ fontWeight: 600, textTransform: "uppercase", letterSpacing: ".08em", marginBottom: 6 }}>Transactions</div>
        <div className="table-wrap" style={{ borderRadius: 12 }}>
          {rows.slice().reverse().map(({ t, amt }) => (
            <button key={t.id} className="m-item" onClick={() => drill.push({ kind: "txn", id: t.id, readOnly: v.readOnly })}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div className="small truncate" style={{ fontWeight: 600 }}>{t.description}</div>
                <div className="xs muted" style={{ display: "flex", gap: 6, alignItems: "center", marginTop: 2 }}>{formatDate(t.date)} · <StatusBadge s={t.status} /></div>
              </div>
              <div className="small num" style={{ fontWeight: 650 }}>{money(amt, true)}</div>
            </button>
          ))}
          {!rows.length && <div className="small muted" style={{ padding: 16 }}>No transactions.</div>}
        </div>
      </div>
    </div>
  );
}

export function DrillDrawer() {
  const { stack } = useDrill();
  const v = stack[stack.length - 1];
  return (
    <Drawer open={!!v} onClose={drill.close}
      head={stack.length > 1 ? <button className="icon-btn" onClick={drill.back} aria-label="Back"><ArrowLeft /></button> : undefined}
      title={v?.kind === "txn" ? "Transaction" : "Drill-down"}>
      {v?.kind === "account" && <AccountView v={v} />}
      {v?.kind === "txn" && <TxnView id={v.id} readOnly={v.readOnly} />}
    </Drawer>
  );
}
