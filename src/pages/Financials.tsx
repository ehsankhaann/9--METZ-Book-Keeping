import { Fragment, useMemo, useState } from "react";
import { CheckCircle2, AlertTriangle, Download, FileSpreadsheet, FileText, FileDown, Package, Lock, ChevronDown, Layers, BookMarked, Sparkles } from "lucide-react";
import AppShell from "../shell/AppShell";
import { Menu, Modal, SubTabs, Variance, useMoney, AskMenu, TableSkeleton, useBriefLoading } from "../components/ui";
import { DrillDrawer, drill } from "../components/Drill";
import { toast, useBusiness, formatDate } from "../app";
import { useLedger, balanceSheet, incomeStatement, cashFlow, trialBalance, periodView, locationNames, displayName, accountMap, CHANNELS, type StatementRow, type Txn } from "../ledger";

type Tab = "bs" | "is" | "cf" | "tb";
type Split = "none" | "location" | "channel";
type Edition = "working" | "pub-oct";
type Exp = "Excel" | "PDF" | "CSV" | "Year-end package";

const TABS: { key: Tab; label: string }[] = [
  { key: "bs", label: "Balance Sheet" }, { key: "is", label: "Income Statement" }, { key: "cf", label: "Cash Flow" }, { key: "tb", label: "Trial Balance" },
];

export default function Financials() {
  const s = useLedger();
  const biz = useBusiness();
  const money = useMoney();
  const [tab, setTab] = useState<Tab>("is");
  const [split, setSplit] = useState<Split>("none");
  const [edition, setEdition] = useState<Edition>("working");
  const [exp, setExp] = useState<Exp | null>(null);
  const periodKey = edition === "working" ? "2026-11" : "2026-10";
  const v = useMemo(() => periodView(periodKey), [periodKey]);
  const readOnly = edition !== "working";
  const map = accountMap(s);
  const locs = locationNames(biz.id);

  const segments = useMemo(() => {
    if (split === "location") return locs.map((l, i) => ({ name: l, f: (t: Txn) => t.loc === i }));
    if (split === "channel") return [...CHANNELS.map((c) => ({ name: c, f: (t: Txn) => t.channel === c })), { name: "Shared", f: (t: Txn) => !t.channel }];
    return [];
  }, [split, locs]);

  const bs = useMemo(() => balanceSheet(s, v), [s, v]);
  const report = useMemo(() => {
    const fn = (st: typeof s) => tab === "bs" ? balanceSheet(st, v).rows : tab === "is" ? incomeStatement(st, v).rows : tab === "cf" ? cashFlow(st, v).rows : [];
    const rows = fn(s);
    const segRows = segments.map((sg) => fn({ ...s, txns: s.txns.filter(sg.f) }));
    return rows.map((r) => ({ ...r, split: segRows.map((sr) => sr.find((x) => (r.code ? x.code === r.code : x.label === r.label))?.cur ?? 0) }));
  }, [s, v, tab, segments]);
  const cf = useMemo(() => cashFlow(s, v), [s, v]);
  const tb = useMemo(() => trialBalance(s, v), [s, v]);

  const isRange = tab === "is" || tab === "cf";
  const openDrill = (code: string | undefined, prior = false) => {
    if (!code) return;
    const from = isRange ? (prior ? v.priorStart : v.start) : null;
    const to = prior ? v.priorEnd : v.end;
    drill.account(code, from, to, `${isRange ? "Activity" : "Balance"} · ${prior ? v.priorLabel : v.label}`, readOnly);
  };
  const Num = ({ val, code, prior }: { val: number; code?: string; prior?: boolean }) =>
    code ? <button className="num-btn" onClick={() => openDrill(code, prior)}>{money(val)}</button> : <>{money(val)}</>;

  const startExport = (k: Exp) => {
    toast(`Preparing your export… (${k})`, "ai", 1600);
    setTimeout(() => setExp(k), 900);
  };

  const loading = useBriefLoading(tab + split + edition);
  const balanced = bs.balanced;
  const title = TABS.find((t) => t.key === tab)!.label;

  return (
    <AppShell title="Financials">
      <div style={{ display: "grid", gap: 16, maxWidth: 1280 }}>
        {/* Header */}
        <div className="fade-rise" style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap", alignItems: "flex-end" }}>
          <div>
            <h2 className="serif" style={{ fontSize: "clamp(1.5rem,3vw,1.9rem)", fontWeight: 600, margin: 0, letterSpacing: "-.02em" }}>Financial statements</h2>
            <div className="small muted" style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", marginTop: 4 }}>
              <span>{biz.name}</span>·<span>{v.label} vs {v.priorLabel}</span>·<span className="badge badge-neutral">Basis: Accrual</span>
            </div>
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
            <span className={`balance-pill ${balanced ? "" : "bad"}`} title="Checked live from the ledger">
              {balanced ? <CheckCircle2 size={15} /> : <AlertTriangle size={15} />} Assets = Liabilities + Equity {balanced ? "✓" : "✗"}
            </span>
            <Menu width={270} align="right"
              trigger={(t) => <button className="btn btn-secondary btn-sm" onClick={t}><BookMarked /> {edition === "working" ? "Working books" : "Published — October 2026"} <ChevronDown /></button>}
              items={[
                { label: "Working books (November 2026, live)", icon: <Sparkles />, onClick: () => setEdition("working") },
                { label: "Published — October 2026 (frozen)", icon: <Lock />, onClick: () => setEdition("pub-oct") },
              ]} />
            <Menu width={210} align="right"
              trigger={(t) => <button className="btn btn-primary btn-sm" onClick={t}><Download /> Export <ChevronDown /></button>}
              items={[
                { label: "Excel (.xlsx)", icon: <FileSpreadsheet />, onClick: () => startExport("Excel") },
                { label: "PDF", icon: <FileText />, onClick: () => startExport("PDF") },
                { label: "CSV", icon: <FileDown />, onClick: () => startExport("CSV") },
                "divider",
                { label: "Year-end package", icon: <Package />, onClick: () => startExport("Year-end package") },
              ]} />
          </div>
        </div>

        {readOnly ? (
          <div className="ai-banner human fade-in"><Lock size={16} /> <span><strong>Published — October 2026.</strong> Frozen edition, reviewed and published by Dana Okafor on {formatDate("2026-11-09")}. Numbers can't change.</span></div>
        ) : (
          <div className="ai-banner ai fade-in"><span className="badge badge-ai"><Sparkles /> AI</span><span>Working books include {s.txns.filter((t) => t.date >= "2026-11-01" && (t.status === "AI-sorted" || t.status === "Needs review")).length} AI-sorted or flagged transactions not yet reviewed. November is month-to-date.</span></div>
        )}

        <div className="card" style={{ overflow: "hidden" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, flexWrap: "wrap", padding: "0 12px 0 4px", borderBottom: "1px solid var(--line)" }}>
            <div style={{ flex: 1, minWidth: 0 }}><SubTabs tabs={TABS} value={tab} onChange={setTab} /></div>
            <div style={{ display: "flex", alignItems: "center", gap: 6, padding: "8px 0" }}>
              <Layers size={15} color="var(--muted)" />
              <select className="input input-sm" style={{ width: 170 }} value={split} onChange={(e) => setSplit(e.target.value as Split)} disabled={tab === "tb"} aria-label="Breakdown">
                <option value="none">Company total</option>
                <option value="location">By location</option>
                <option value="channel">By channel</option>
              </select>
              <AskMenu question={`Explain my ${title.toLowerCase()} for ${v.label}. What changed vs ${v.priorLabel}?`} context={title} />
            </div>
          </div>

          {loading ? <TableSkeleton rows={10} cols={4} /> : <div className="h-scroll fade-in" key={tab + split + edition}>
            {tab !== "tb" ? (
              <table className="table stmt" style={{ minWidth: split === "none" ? 620 : 300 + (segments.length + 1) * 130 }}>
                <thead>
                  <tr>
                    <th style={{ minWidth: 240 }}>{title}</th>
                    {split === "none" ? (
                      <><th className="num">This period<br /><span style={{ textTransform: "none", letterSpacing: 0, fontWeight: 500 }}>{v.label}</span></th>
                        <th className="num">Prior period<br /><span style={{ textTransform: "none", letterSpacing: 0, fontWeight: 500 }}>{v.priorLabel}</span></th>
                        <th className="num">Variance %</th></>
                    ) : (
                      <>{segments.map((sg) => <th key={sg.name} className="num">{sg.name}</th>)}<th className="num">Total</th></>
                    )}
                  </tr>
                </thead>
                <tbody>
                  {report.map((r: StatementRow, i) => (
                    <tr key={i} className={`r-${r.kind}`}>
                      <td>{r.code ? displayName(map[r.code], biz.country) : r.label}</td>
                      {r.kind === "header" ? <td colSpan={split === "none" ? 3 : segments.length + 1} /> : split === "none" ? (
                        <>
                          <td className="num"><Num val={r.cur} code={r.code} /></td>
                          <td className="num muted"><Num val={r.prior} code={r.code} prior /></td>
                          <td className="num"><Variance cur={r.cur} prior={r.prior} invert={tab === "is" && !!r.code && ["COGS", "Labour", "Operating", "Other"].includes(map[r.code]?.type)} /></td>
                        </>
                      ) : (
                        <>
                          {r.split!.map((x, k) => <td key={k} className="num">{money(x)}</td>)}
                          <td className="num" style={{ fontWeight: 650 }}><Num val={r.cur} code={r.code} /></td>
                        </>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <table className="table stmt" style={{ minWidth: 720 }}>
                <thead>
                  <tr><th style={{ minWidth: 260 }}>Account</th><th className="num">Debit</th><th className="num">Credit</th><th className="num">Prior net<br /><span style={{ textTransform: "none", letterSpacing: 0, fontWeight: 500 }}>{v.priorLabel}</span></th><th className="num">Variance %</th></tr>
                </thead>
                <tbody>
                  {(["Asset", "Liability", "Equity", "Revenue", "COGS", "Labour", "Operating", "Other"] as const).map((type) => {
                    const rows = tb.rows.filter((r) => r.a.type === type);
                    if (!rows.length) return null;
                    return (
                      <Fragment key={type}>
                        <tr className="r-header"><td>{type === "COGS" ? "Cost of goods sold" : type}</td><td colSpan={4} /></tr>
                        {rows.map(({ a, cur, prior }) => (
                          <tr key={a.code} className="r-account">
                            <td><span className="muted num" style={{ marginRight: 8 }}>{a.code}</span>{displayName(a, biz.country)}</td>
                            <td className="num">{cur > 0 ? <button className="num-btn" onClick={() => drill.account(a.code, null, v.end, `Balance · ${v.label}`, readOnly)}>{money(cur, true)}</button> : ""}</td>
                            <td className="num">{cur < 0 ? <button className="num-btn" onClick={() => drill.account(a.code, null, v.end, `Balance · ${v.label}`, readOnly)}>{money(-cur, true)}</button> : ""}</td>
                            <td className="num muted">{prior ? (prior > 0 ? `${money(prior, true)} Dr` : `${money(-prior, true)} Cr`) : "—"}</td>
                            <td className="num"><Variance cur={cur} prior={prior} /></td>
                          </tr>
                        ))}
                      </Fragment>
                    );
                  })}
                  <tr className="r-total">
                    <td>Totals {tb.balanced ? "· Debits = Credits ✓" : "· Out of balance"}</td>
                    <td className="num">{money(tb.dr, true)}</td><td className="num">{money(tb.cr, true)}</td><td colSpan={2} />
                  </tr>
                </tbody>
              </table>
            )}
          </div>}
          <div style={{ display: "flex", justifyContent: "space-between", gap: 10, flexWrap: "wrap", padding: "12px 16px", borderTop: "1px solid var(--line)", background: "var(--bg)" }}>
            <span className="xs muted">Basis: Accrual. Revenue is recorded when earned and expenses when incurred. Click any number to drill into its transactions.</span>
            {tab === "cf" && <span className="xs" style={{ color: cf.ties ? "var(--green-700)" : "var(--red)", fontWeight: 650 }}>{cf.ties ? "✓ Net change in cash ties to the bank balances" : "Cash doesn't tie"}</span>}
            {split !== "none" && <span className="xs muted">Each {split} column is built from its own balanced entries.</span>}
          </div>
        </div>
      </div>

      <DrillDrawer />
      <ExportModal kind={exp} onClose={() => setExp(null)} title={title} rows={report} label={v.label} />
    </AppShell>
  );
}

function ExportModal({ kind, onClose, title, rows, label }: { kind: Exp | null; onClose: () => void; title: string; rows: StatementRow[]; label: string }) {
  const money = useMoney();
  const biz = useBusiness();
  const preview = rows.filter((r) => r.kind !== "header").slice(0, 9);
  return (
    <Modal open={!!kind} onClose={onClose} size="lg" title={`Export preview · ${kind ?? ""}`} sub={`${biz.name} · ${title} · ${label}`}
      footer={<><button className="btn btn-ghost" onClick={onClose}>Cancel</button><button className="btn btn-primary" onClick={() => { toast(`${kind} ready. Download started (demo).`); onClose(); }}><Download /> Download</button></>}>
      {kind === "PDF" && (
        <div style={{ background: "var(--bg-2)", padding: 20, borderRadius: 14 }}>
          <div style={{ background: "#fff", maxWidth: 440, margin: "0 auto", padding: 28, boxShadow: "var(--sh-md)", borderRadius: 4, fontSize: 12 }}>
            <div className="serif" style={{ fontSize: 18, fontWeight: 600 }}>{biz.name}</div>
            <div className="muted">{title} · {label} · Basis: Accrual</div>
            <hr className="divider" style={{ margin: "12px 0" }} />
            {preview.map((r, i) => <div key={i} style={{ display: "flex", justifyContent: "space-between", padding: "3px 0", fontWeight: r.kind === "account" ? 400 : 700 }}><span>{r.label}</span><span className="num">{money(r.cur)}</span></div>)}
            <div className="muted" style={{ marginTop: 14, fontSize: 10 }}>Prepared by METZ · Page 1 of 3</div>
          </div>
        </div>
      )}
      {kind === "CSV" && (
        <pre style={{ background: "var(--ink)", color: "#d4f5e4", padding: 16, borderRadius: 12, fontSize: 12, overflowX: "auto", margin: 0 }}>
{`"Line","This period","Prior period"\n${preview.map((r) => `"${r.label}",${r.cur.toFixed(2)},${r.prior.toFixed(2)}`).join("\n")}\n…`}
        </pre>
      )}
      {kind === "Excel" && (
        <div className="table-wrap" style={{ borderRadius: 8 }}>
          <table className="table" style={{ fontSize: 12 }}>
            <thead><tr><th style={{ width: 30 }}></th><th>A</th><th className="num">B</th><th className="num">C</th></tr></thead>
            <tbody>{preview.map((r, i) => <tr key={i}><td className="muted">{i + 1}</td><td style={{ fontWeight: r.kind === "account" ? 400 : 650 }}>{r.label}</td><td className="num">{r.cur.toFixed(2)}</td><td className="num">{r.prior.toFixed(2)}</td></tr>)}</tbody>
          </table>
          <div className="xs muted" style={{ padding: 10 }}>Sheets: Balance Sheet · Income Statement · Cash Flow · Trial Balance · General Ledger</div>
        </div>
      )}
      {kind === "Year-end package" && (
        <div style={{ display: "grid", gap: 8 }}>
          {["Financial statements (PDF, signed off)", "Trial balance & general ledger (Excel)", "Adjusting journal entries", "Fixed asset & depreciation schedule", "HST / sales tax summary", "Bank reconciliations (12 months)", "Receipts archive (ZIP, 1,284 files)"].map((f, i) => (
            <div key={f} className="card-muted fade-rise" style={{ padding: "10px 14px", display: "flex", alignItems: "center", gap: 10, animationDelay: `${i * 50}ms` }}>
              <CheckCircle2 size={16} color="var(--green-600)" /><span className="small">{f}</span>
            </div>
          ))}
          <p className="xs muted" style={{ margin: "6px 0 0" }}>Ready to share with your CPA. Links expire after 7 days.</p>
        </div>
      )}
    </Modal>
  );
}
