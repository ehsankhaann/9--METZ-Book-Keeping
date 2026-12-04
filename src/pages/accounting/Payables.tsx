import { useMemo, useState } from "react";
import { CheckCircle2, AlertTriangle, CalendarCheck, Banknote, Eye, MoreHorizontal, PauseCircle } from "lucide-react";
import { Menu, useMoney } from "../../components/ui";
import { drill } from "../../components/Drill";
import { currentUser, toast, formatDate, useBusiness } from "../../app";
import { ledger, useLedger, balanceAt, locationNames, TODAY, addDays, round2, type Bill } from "../../ledger";

type St = "Paid" | "Scheduled" | "On hold" | "Overdue" | "Due soon" | "Open";
const statusOf = (b: Bill): St => b.paid ? "Paid" : b.hold ? (b.due < TODAY ? "Overdue" : "On hold") : b.scheduled ? "Scheduled" : b.due < TODAY ? "Overdue" : b.due <= addDays(TODAY, 7) ? "Due soon" : "Open";
const CLS: Record<St, string> = { Paid: "badge-human", Scheduled: "badge-info", "On hold": "badge-neutral", Overdue: "badge-danger", "Due soon": "badge-draft", Open: "badge-neutral" };
const daysBetween = (a: string, b: string) => Math.round((new Date(b + "T12:00:00").getTime() - new Date(a + "T12:00:00").getTime()) / 86400000);

export default function Payables() {
  const s = useLedger();
  const biz = useBusiness();
  const money = useMoney();
  const user = currentUser();
  const locs = locationNames(biz.id);
  const [filter, setFilter] = useState<"All" | "Unpaid" | "Due soon" | "Overdue" | "Paid">("Unpaid");
  const bills = useMemo(() => s.bills.map((b) => ({ b, st: statusOf(b) })).sort((x, y) => x.b.due.localeCompare(y.b.due)), [s]);
  const shown = bills.filter(({ st }) => filter === "All" || (filter === "Unpaid" ? st !== "Paid" : filter === st)).slice().reverse().sort((x, y) => (x.st === "Paid" ? 1 : 0) - (y.st === "Paid" ? 1 : 0) || x.b.due.localeCompare(y.b.due));
  const unpaid = bills.filter((x) => x.st !== "Paid");
  const openTotal = round2(unpaid.reduce((t, x) => t + x.b.amount + x.b.tax, 0));
  const dueSoon = unpaid.filter((x) => x.st === "Due soon" || x.st === "Scheduled").reduce((t, x) => t + x.b.amount + x.b.tax, 0);
  const overdue = unpaid.filter((x) => x.st === "Overdue").reduce((t, x) => t + x.b.amount + x.b.tax, 0);
  const apLedger = balanceAt(s, "2000", TODAY);
  const ties = Math.abs(apLedger - openTotal) < 0.01;

  const billTxn = (b: Bill) => s.txns.find((t) => t.description.includes(`#${b.id.slice(2)}`) && t.source === "Bill");
  const pay = (b: Bill) => {
    const amt = round2(b.amount + b.tax);
    ledger.set((L) => ({
      bills: L.bills.map((x) => x.id === b.id ? { ...x, paid: TODAY, hold: undefined } : x),
      txns: [...L.txns, { id: `TX-${String(L.txns.length + 1).padStart(4, "0")}`, date: TODAY, description: `EFT payment — ${b.supplier} #${b.id.slice(2)}`, vendor: b.supplier, source: "Bank feed" as const, status: "Approved" as const, loc: b.loc, bank: "1000", lines: [{ account: "2000", debit: amt, credit: 0 }, { account: "1000", debit: 0, credit: amt }], history: [{ who: user.name, kind: "Human" as const, action: "Paid from Payables", when: TODAY }] }],
    }));
    toast(`Paid ${b.supplier} ${money(amt, true)}`);
  };
  const schedule = (b: Bill) => { ledger.set((L) => ({ bills: L.bills.map((x) => x.id === b.id ? { ...x, scheduled: b.due < TODAY ? TODAY : b.due } : x) })); toast(`Payment scheduled for ${formatDate(b.due < TODAY ? TODAY : b.due)}`); };
  const hold = (b: Bill) => { ledger.set((L) => ({ bills: L.bills.map((x) => x.id === b.id ? { ...x, hold: x.hold ? undefined : "Held by owner", scheduled: undefined } : x) })); toast(b.hold ? "Hold released" : "Bill put on hold"); };
  const dueText = (b: Bill, st: St) => {
    if (st === "Paid") return `Paid ${formatDate(b.paid!).replace(", 2026", "")}`;
    const d = daysBetween(TODAY, b.due);
    return d < 0 ? `${-d} days overdue` : d === 0 ? "Due today" : `In ${d} days`;
  };
  const actions = (b: Bill, st: St) => st === "Paid" ? [{ label: "View bill", icon: <Eye />, onClick: () => { const t = billTxn(b); t ? drill.txn(t.id) : toast("Opening balance bill: no source document in METZ", "error"); } }] : [
    { label: "Mark paid", icon: <Banknote />, onClick: () => pay(b) },
    { label: "Schedule payment", icon: <CalendarCheck />, onClick: () => schedule(b) },
    { label: b.hold ? "Release hold" : "Put on hold", icon: <PauseCircle />, onClick: () => hold(b) },
    "divider" as const,
    { label: "View bill", icon: <Eye />, onClick: () => { const t = billTxn(b); if (t) drill.txn(t.id); } },
  ];

  return (
    <div style={{ display: "grid", gap: 14 }}>
      <div className="grid gap-3 grid-cols-2 lg:grid-cols-4">
        {[["Open bills", openTotal, "var(--ink)"], ["Due in 7 days", dueSoon, "var(--amber)"], ["Overdue", overdue, "var(--red)"], ["Bills this month", s.bills.filter((b) => b.date.startsWith("2026-11")).length, "var(--green-700)"]].map(([l, v, c], i) => (
          <div key={l as string} className="card card-pad" style={{ padding: 16 }}>
            <div className="xs muted" style={{ fontWeight: 600 }}>{l as string}</div>
            <div className="serif num" style={{ fontSize: 24, fontWeight: 600, color: c as string }}>{i === 3 ? v as number : money(v as number)}</div>
          </div>
        ))}
      </div>
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
        {(["Unpaid", "Due soon", "Overdue", "Paid", "All"] as const).map((f) => <button key={f} className={`chip ${filter === f ? "active" : ""}`} onClick={() => setFilter(f)}>{f}</button>)}
        <span className={`balance-pill ${ties ? "" : "bad"}`} style={{ marginLeft: "auto" }}>{ties ? <CheckCircle2 size={15} /> : <AlertTriangle size={15} />} Open bills = A/P balance {ties ? "✓" : "✗"}</span>
      </div>

      <div className="table-wrap hidden md:block">
        <table className="table">
          <thead><tr><th>Supplier</th><th>Bill date</th><th>Due date</th><th className="num">Amount</th><th>Status</th><th style={{ width: 50 }} /></tr></thead>
          <tbody>
            {shown.map(({ b, st }) => (
              <tr key={b.id} className={st === "Due soon" ? "due-soon" : st === "Overdue" ? "overdue" : ""}>
                <td><div style={{ fontWeight: 600 }}>{b.supplier}</div><div className="xs muted">#{b.id.slice(2)} · {locs[b.loc]}{b.hold ? ` · ${b.hold}` : ""}</div></td>
                <td className="small">{formatDate(b.date).replace(", 2026", "")}</td>
                <td><div className="small">{formatDate(b.due).replace(", 2026", "")}</div><div className="xs" style={{ color: st === "Overdue" ? "var(--red)" : st === "Due soon" ? "var(--amber)" : "var(--muted)", fontWeight: 600 }}>{dueText(b, st)}</div></td>
                <td className="num" style={{ fontWeight: 650 }}>{money(b.amount + b.tax, true)}</td>
                <td><span className={`badge ${CLS[st]}`}>{st}</span></td>
                <td><Menu width={190} trigger={(t) => <button className="icon-btn" style={{ width: 30, height: 30 }} onClick={t} aria-label="Bill actions"><MoreHorizontal size={16} /></button>} items={actions(b, st)} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="table-wrap md:hidden">
        {shown.map(({ b, st }) => (
          <div key={b.id} className="m-item" style={{ background: st === "Overdue" ? "#fff5f4" : st === "Due soon" ? "#fffaf0" : undefined }}>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div className="small" style={{ fontWeight: 600 }}>{b.supplier}</div>
              <div className="xs" style={{ color: st === "Overdue" ? "var(--red)" : st === "Due soon" ? "var(--amber)" : "var(--muted)", fontWeight: 600 }}>{dueText(b, st)}</div>
              <span className={`badge ${CLS[st]}`} style={{ marginTop: 4 }}>{st}</span>
            </div>
            <div className="small num" style={{ fontWeight: 650 }}>{money(b.amount + b.tax, true)}</div>
            <Menu width={190} trigger={(t) => <button className="icon-btn" onClick={t} aria-label="Bill actions"><MoreHorizontal size={16} /></button>} items={actions(b, st)} />
          </div>
        ))}
      </div>
      {!shown.length && <div className="card card-pad small muted" style={{ textAlign: "center" }}>No bills here.</div>}
    </div>
  );
}
