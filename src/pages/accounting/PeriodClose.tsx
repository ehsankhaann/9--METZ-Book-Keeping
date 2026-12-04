import { useState } from "react";
import { Check, Lock, Unlock, ArrowRight, ShieldAlert, History } from "lucide-react";
import { Modal, Ring, Field } from "../../components/ui";
import { currentUser, toast, formatDate } from "../../app";
import { ledger, useLedger, depreciationByMonth, TODAY, PERIODS } from "../../ledger";
import { acctUi, useAcctUi } from "./state";

export default function PeriodClose({ goTo }: { goTo: (tab: "transactions" | "reconciliation" | "payables" | "journal") => void }) {
  const s = useLedger();
  const ui = useAcctUi();
  const user = currentUser();
  const reviewer = user.role !== "Owner";
  const period = "2026-11";
  const locked = s.closed[period];
  const [confirm, setConfirm] = useState(false);
  const [reopen, setReopen] = useState<string | null>(null);
  const [reason, setReason] = useState("");

  const nov = s.txns.filter((t) => t.date.startsWith(period));
  const unreviewed = nov.filter((t) => t.status === "AI-sorted" || t.status === "Needs review").length;
  const receiptsPending = nov.filter((t) => t.receipt && t.status !== "Matched to receipt" && t.status !== "Approved").length;
  const depPosted = nov.some((t) => t.description.startsWith("Depreciation"));
  const reconciled = ["1000", "1010", "2100"].every((c) => ui.uploaded[`${c}-${period}`]);

  const items = [
    { key: "recon", label: "Reconcile bank & card accounts", sub: reconciled ? "All 3 accounts tied out" : "November RBC statement missing", done: reconciled, auto: true, go: () => goTo("reconciliation") },
    { key: "uncat", label: "Review uncategorized & AI-sorted transactions", sub: unreviewed ? `${unreviewed} transactions to review` : "Everything reviewed", done: unreviewed === 0, auto: true, go: () => goTo("transactions") },
    { key: "sales", label: "Tie out sales to POS & delivery reports", sub: "Square, Uber Eats, DoorDash, Skip", done: !!ui.checks.sales, auto: false },
    { key: "receipts", label: "Approve receipts", sub: receiptsPending ? `${receiptsPending} receipts awaiting approval` : "All receipts matched", done: receiptsPending === 0, auto: true, go: () => goTo("transactions") },
    { key: "dep", label: "Post depreciation & prepaid amortization", sub: depPosted ? "Posted for November" : "Generate from fixed asset register", done: depPosted, auto: true },
    { key: "ap", label: "Review payables & accruals", sub: "Confirm open bills and accrue unbilled costs", done: !!ui.checks.ap, auto: false, go: () => goTo("payables") },
  ];
  const doneCount = items.filter((i) => i.done).length;
  const pct = doneCount / items.length;

  const postDep = () => {
    const dep = depreciationByMonth()[2].total;
    const base = s.txns.length;
    ledger.set((L) => ({ txns: [...L.txns,
      { id: `TX-${String(base + 1).padStart(4, "0")}`, date: "2026-11-30", description: "Depreciation — Nov 2026", vendor: "Fixed asset register", source: "Manual JE" as const, status: "Approved" as const, loc: 0 as const, memo: "Per fixed asset register", lines: [{ account: "7100", debit: dep, credit: 0 }, { account: "1590", debit: 0, credit: dep }], history: [{ who: user.name, kind: "Human" as const, action: "Posted from close checklist", when: TODAY }] },
      { id: `TX-${String(base + 2).padStart(4, "0")}`, date: "2026-11-30", description: "Insurance amortization — Nov 2026", vendor: "Intact Insurance", source: "Manual JE" as const, status: "Approved" as const, loc: 0 as const, lines: [{ account: "7060", debit: 400, credit: 0 }, { account: "1300", debit: 0, credit: 400 }], history: [{ who: user.name, kind: "Human" as const, action: "Posted from close checklist", when: TODAY }] },
    ] }));
    toast("Depreciation and amortization posted for November");
  };
  const lock = () => {
    ledger.set((L) => ({ closed: { ...L.closed, [period]: { by: user.name, at: TODAY } } }));
    acctUi.set((u) => ({ closeLog: [...u.closeLog, { period, action: "Locked", who: user.name, when: TODAY }] }));
    setConfirm(false);
    toast("November 2026 is locked");
  };
  const doReopen = () => {
    if (!reopen) return;
    ledger.set((L) => ({ closed: { ...L.closed, [reopen]: undefined } }));
    acctUi.set((u) => ({ closeLog: [...u.closeLog, { period: reopen, action: "Reopened", who: user.name, when: TODAY, reason }] }));
    toast(`${PERIODS.find((p) => p.key === reopen)?.label} reopened`);
    setReopen(null); setReason("");
  };

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
      <div className="card" style={{ overflow: "hidden" }}>
        <div style={{ padding: 18, display: "flex", gap: 18, alignItems: "center", flexWrap: "wrap", borderBottom: "1px solid var(--line)" }}>
          <Ring value={pct} size={96} stroke={10} color={pct === 1 ? "var(--green-600)" : "var(--amber)"}>
            <div><div className="serif num" style={{ fontSize: 22, fontWeight: 600 }}>{Math.round(pct * 100)}%</div><div className="xs muted">{doneCount}/{items.length}</div></div>
          </Ring>
          <div style={{ flex: "1 1 200px" }}>
            <div style={{ fontWeight: 700, fontSize: "1.05rem" }}>Close November 2026</div>
            <div className="small muted">Month-end reconciliation and close are always included. They never use plan hours.</div>
            {locked && <div className="badge badge-human" style={{ marginTop: 8 }}><Lock /> Locked by {locked.by} · {formatDate(locked.at)}</div>}
          </div>
          {!locked ? (
            <button className="btn btn-primary" disabled={pct < 1 && !reviewer} onClick={() => setConfirm(true)} title={pct < 1 ? "Complete the checklist first" : ""}><Lock /> Lock period</button>
          ) : reviewer ? (
            <button className="btn btn-secondary" onClick={() => setReopen(period)}><Unlock /> Reopen with reason</button>
          ) : null}
        </div>
        {items.map((it) => (
          <div key={it.key} className="check-row" style={{ opacity: locked ? 0.7 : 1 }}>
            <button className={`checkbox ${it.done ? "on" : ""}`} disabled={it.auto || !!locked} aria-label={it.label}
              onClick={() => acctUi.set((u) => ({ checks: { ...u.checks, [it.key]: !u.checks[it.key] } }))}
              style={{ cursor: it.auto ? "default" : "pointer" }}>{it.done && <Check />}</button>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div className="small" style={{ fontWeight: 600, textDecoration: it.done ? "line-through" : "none", textDecorationColor: "var(--subtle)" }}>{it.label}</div>
              <div className="xs muted">{it.sub}{it.auto && " · checked automatically"}</div>
            </div>
            {it.key === "dep" && !it.done && !locked && <button className="btn btn-secondary btn-sm" onClick={postDep}>Post</button>}
            {it.go && !it.done && !locked && <button className="btn btn-ghost btn-sm" onClick={it.go}>Go <ArrowRight /></button>}
          </div>
        ))}
        {!reviewer && pct < 1 && <div className="xs muted" style={{ padding: "12px 16px" }}>Your bookkeeper can lock with open items if needed.</div>}
      </div>

      <div className="card card-pad" style={{ alignSelf: "start" }}>
        <div style={{ fontWeight: 650, display: "flex", alignItems: "center", gap: 8 }}><History size={16} /> Period history</div>
        <div style={{ display: "grid", gap: 8, marginTop: 12 }}>
          {PERIODS.map((p) => {
            const c = s.closed[p.key];
            return (
              <div key={p.key} className="card-muted" style={{ padding: "10px 12px", display: "flex", alignItems: "center", gap: 10 }}>
                <div style={{ flex: 1 }}>
                  <div className="small" style={{ fontWeight: 600 }}>{p.label}</div>
                  <div className="xs muted">{c ? `Locked · ${c.by}` : "Open"}</div>
                </div>
                {c ? <span className="badge badge-human"><Lock /> Locked</span> : <span className="badge badge-draft">Open</span>}
                {c && reviewer && <button className="btn btn-ghost btn-sm" onClick={() => setReopen(p.key)}>Reopen</button>}
              </div>
            );
          })}
        </div>
        {!reviewer && <div className="xs muted" style={{ marginTop: 12, display: "flex", gap: 6 }}><ShieldAlert size={13} style={{ flexShrink: 0 }} /> Only a reviewer (bookkeeper or admin) can reopen a locked period.</div>}
        <div style={{ marginTop: 14, display: "grid", gap: 6 }}>
          {ui.closeLog.slice().reverse().slice(0, 5).map((l, i) => (
            <div key={i} className="xs muted"><strong style={{ color: "var(--ink-2)" }}>{l.action}</strong> {PERIODS.find((p) => p.key === l.period)?.short} · {l.who} · {formatDate(l.when)}{l.reason && <div style={{ fontStyle: "italic" }}>"{l.reason}"</div>}</div>
          ))}
        </div>
      </div>

      <Modal open={confirm} onClose={() => setConfirm(false)} title="Lock November 2026?" sub="Locked periods are frozen for reporting and tax."
        footer={<><button className="btn btn-ghost" onClick={() => setConfirm(false)}>Cancel</button><button className="btn btn-primary" onClick={lock}><Lock /> Lock period</button></>}>
        <ul className="small" style={{ margin: 0, paddingLeft: 18, display: "grid", gap: 6 }}>
          <li><strong>{nov.length} transactions</strong> will be frozen and can't be edited.</li>
          <li>Statements for November will be published as an edition you can share.</li>
          <li>Changes after locking require a reviewer to reopen the period with a reason.</li>
          {pct < 1 && <li style={{ color: "var(--amber)" }}>{items.length - doneCount} checklist items are still open.</li>}
        </ul>
      </Modal>
      <Modal open={!!reopen} onClose={() => setReopen(null)} title={`Reopen ${PERIODS.find((p) => p.key === reopen)?.label ?? ""}`} sub="The reason is saved to the audit log and shared with the owner."
        footer={<><button className="btn btn-ghost" onClick={() => setReopen(null)}>Cancel</button><button className="btn btn-danger" disabled={reason.trim().length < 8} onClick={doReopen}><Unlock /> Reopen period</button></>}>
        <Field label="Reason for reopening" hint="At least 8 characters">
          <textarea className="textarea" rows={3} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Late Sysco credit memo for short delivery" autoFocus />
        </Field>
      </Modal>
    </div>
  );
}
