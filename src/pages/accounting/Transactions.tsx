import { useMemo, useState } from "react";
import { Search, CheckCheck, Receipt } from "lucide-react";
import { useMoney, TableSkeleton, EmptyState, useBriefLoading } from "../../components/ui";
import { drill, StatusBadge } from "../../components/Drill";
import { currentUser, toast, useBusiness, formatDate } from "../../app";
import { ledger, useLedger, accountMap, txnSummary, displayName, type TxnStatus, type Source } from "../../ledger";

const STATUSES: (TxnStatus | "All")[] = ["All", "AI-sorted", "Needs review", "Approved", "Matched to receipt"];
const SOURCES: Source[] = ["Bank feed", "Card feed", "Receipt", "POS", "Delivery app", "Payroll", "Bill", "Manual JE"];

export default function Transactions() {
  const s = useLedger();
  const biz = useBusiness();
  const money = useMoney();
  const user = currentUser();
  const map = accountMap(s);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState<TxnStatus | "All">("All");
  const [source, setSource] = useState("");
  const [account, setAccount] = useState("");
  const [month, setMonth] = useState("2026-11");
  const [limit, setLimit] = useState(40);

  const rows = useMemo(() => s.txns
    .filter((t) => t.source !== "Manual JE" || t.description.indexOf("Opening") === -1)
    .filter((t) => !month || t.date.startsWith(month))
    .filter((t) => status === "All" || t.status === status)
    .filter((t) => !source || t.source === source)
    .filter((t) => !account || t.lines.some((l) => l.account === account))
    .filter((t) => !q || `${t.description} ${t.vendor} ${t.id}`.toLowerCase().includes(q.toLowerCase()))
    .slice().reverse(), [s, q, status, source, account, month]);

  const counts = useMemo(() => {
    const base = s.txns.filter((t) => !month || t.date.startsWith(month));
    return Object.fromEntries(STATUSES.map((st) => [st, st === "All" ? base.length : base.filter((t) => t.status === st).length]));
  }, [s, month]);
  const loading = useBriefLoading(`${month}|${status}|${source}|${account}`);
  const aiSorted = rows.filter((t) => t.status === "AI-sorted" && !s.closed[t.date.slice(0, 7)]);

  const approveAll = () => {
    const ids = new Set(aiSorted.map((t) => t.id));
    ledger.set((L) => ({ txns: L.txns.map((t) => ids.has(t.id) ? { ...t, status: t.receipt ? "Matched to receipt" : "Approved", history: [...t.history, { who: user.name, kind: "Human", action: "Approved (bulk)", when: new Date().toISOString().slice(0, 10) }] } : t) }));
    toast(`${ids.size} transactions approved`);
  };

  return (
    <div style={{ display: "grid", gap: 12 }}>
      <div style={{ display: "flex", gap: 6, overflowX: "auto", paddingBottom: 2 }} className="h-scroll">
        {STATUSES.map((st) => (
          <button key={st} className={`chip ${status === st ? "active" : ""}`} onClick={() => setStatus(st)}>{st} <span style={{ opacity: 0.7 }}>{counts[st]}</span></button>
        ))}
      </div>
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr_auto]">
        <div className="input-icon"><Search /><input className="input input-sm" style={{ paddingLeft: 36 }} placeholder="Search description, vendor, ID" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <select className="input input-sm" value={month} onChange={(e) => setMonth(e.target.value)} aria-label="Period">
          <option value="2026-11">November 2026</option><option value="2026-10">October 2026</option><option value="2026-09">September 2026</option><option value="">All periods</option>
        </select>
        <select className="input input-sm" value={source} onChange={(e) => setSource(e.target.value)} aria-label="Source">
          <option value="">All sources</option>{SOURCES.map((x) => <option key={x}>{x}</option>)}
        </select>
        <select className="input input-sm" value={account} onChange={(e) => setAccount(e.target.value)} aria-label="Account">
          <option value="">All accounts</option>{s.accounts.map((a) => <option key={a.code} value={a.code}>{a.code} · {displayName(a, biz.country)}</option>)}
        </select>
        <button className="btn btn-primary btn-sm" disabled={!aiSorted.length} onClick={approveAll}><CheckCheck /> Approve {aiSorted.length} AI-sorted</button>
      </div>
      <div className="xs muted">{rows.length} transactions</div>

      {loading ? <div className="table-wrap"><TableSkeleton rows={8} cols={5} /></div> : <>
      {/* Desktop table */}
      <div className="table-wrap hidden md:block">
        <table className="table">
          <thead><tr><th>Date</th><th>Description</th><th>Account</th><th className="num">Amount</th><th>Source</th><th>Status</th></tr></thead>
          <tbody>
            {rows.slice(0, limit).map((t) => {
              const sm = txnSummary(t);
              return (
                <tr key={t.id} onClick={() => drill.txn(t.id)} style={{ cursor: "pointer" }}>
                  <td className="small muted" style={{ whiteSpace: "nowrap" }}>{formatDate(t.date).replace(", 2026", "")}</td>
                  <td>
                    <div style={{ fontWeight: 600, display: "flex", alignItems: "center", gap: 6 }}>{t.description}{t.receipt && <Receipt size={13} color="var(--blue)" />}</div>
                    <div className="xs muted">{t.vendor} · {t.id}</div>
                  </td>
                  <td className="small">{displayName(map[sm.main], biz.country)}</td>
                  <td className="num" style={{ fontWeight: 650, color: sm.signed && sm.amount > 0 ? "var(--green-700)" : undefined, whiteSpace: "nowrap" }}>{money(sm.amount, true)}</td>
                  <td><span className="badge badge-neutral">{t.source}</span></td>
                  <td><StatusBadge s={t.status} /></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Mobile list */}
      <div className="table-wrap md:hidden m-list">
        {rows.slice(0, limit).map((t) => {
          const sm = txnSummary(t);
          return (
            <button key={t.id} className="m-item" onClick={() => drill.txn(t.id)}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div className="small truncate" style={{ fontWeight: 600 }}>{t.description}</div>
                <div className="xs muted truncate">{formatDate(t.date).replace(", 2026", "")} · {displayName(map[sm.main], biz.country)}</div>
                <div style={{ marginTop: 4 }}><StatusBadge s={t.status} /></div>
              </div>
              <div className="small num" style={{ fontWeight: 650, color: sm.signed && sm.amount > 0 ? "var(--green-700)" : undefined }}>{money(sm.amount, true)}</div>
            </button>
          );
        })}
      </div>
      </>}
      {!loading && rows.length > limit && <button className="btn btn-secondary" onClick={() => setLimit((l) => l + 40)}>Load more ({rows.length - limit} remaining)</button>}
      {!loading && !rows.length && <div className="card"><EmptyState title="No transactions match these filters" body="Try another period or status, or clear the search." action={<button className="btn btn-secondary btn-sm" onClick={() => { setQ(""); setStatus("All"); setSource(""); setAccount(""); }}>Clear filters</button>} /></div>}
    </div>
  );
}
