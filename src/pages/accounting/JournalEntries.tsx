import { useMemo, useState } from "react";
import { Plus, Trash2, Paperclip, CheckCircle2, AlertTriangle, X, FileText, Wand2 } from "lucide-react";
import { Field, useMoney } from "../../components/ui";
import { drill, StatusBadge } from "../../components/Drill";
import { currentUser, toast, useBusiness, formatDate } from "../../app";
import { ledger, useLedger, balanceAt, accountMap, displayName, TODAY, round2, type Txn } from "../../ledger";

type JLine = { account: string; memo: string; debit: string; credit: string };
const blank = (): JLine => ({ account: "", memo: "", debit: "", credit: "" });

export default function JournalEntries() {
  const s = useLedger();
  const biz = useBusiness();
  const money = useMoney();
  const user = currentUser();
  const map = accountMap(s);
  const [open, setOpen] = useState(false);
  const [date, setDate] = useState(TODAY);
  const [memo, setMemo] = useState("");
  const [lines, setLines] = useState<JLine[]>([blank(), blank()]);
  const [file, setFile] = useState("");

  const jes = s.txns.filter((t) => t.source === "Manual JE").slice().reverse();
  const n = (x: string) => round2(Number(x) || 0);
  const dr = round2(lines.reduce((t, l) => t + n(l.debit), 0));
  const cr = round2(lines.reduce((t, l) => t + n(l.credit), 0));
  const balanced = dr > 0 && Math.abs(dr - cr) < 0.005;
  const locked = !!s.closed[date.slice(0, 7)];
  const missingAcct = lines.some((l) => (n(l.debit) || n(l.credit)) && !l.account);
  const canPost = balanced && !locked && !missingAcct && !!memo.trim();

  const impact = useMemo(() => {
    const m: Record<string, number> = {};
    lines.forEach((l) => { if (l.account) m[l.account] = (m[l.account] ?? 0) + n(l.debit) - n(l.credit); });
    return Object.entries(m).filter(([, v]) => v).map(([code, raw]) => {
      const a = map[code];
      const before = balanceAt(s, code, TODAY);
      const delta = ["Liability", "Equity", "Revenue"].includes(a.type) ? -raw : raw;
      return { a, before, delta, after: round2(before + delta) };
    });
  }, [lines, s, map]);
  const touchesPL = impact.some((i) => ["Revenue", "COGS", "Labour", "Operating", "Other"].includes(i.a.type));
  const touchesBS = impact.some((i) => ["Asset", "Liability", "Equity"].includes(i.a.type));

  const upd = (i: number, k: keyof JLine, v: string) => setLines((ls) => ls.map((l, j) => j === i ? { ...l, [k]: v, ...(k === "debit" && v ? { credit: "" } : k === "credit" && v ? { debit: "" } : {}) } : l));
  const reset = () => { setLines([blank(), blank()]); setMemo(""); setFile(""); setDate(TODAY); };
  const template = (kind: "accrual" | "prepaid") => {
    if (kind === "accrual") { setMemo("Accrue November utilities (bill not yet received)"); setLines([{ account: "7010", memo: "Toronto Hydro est.", debit: "940", credit: "" }, { account: "2400", memo: "", debit: "", credit: "940" }]); }
    else { setMemo("Reclass annual software prepayment"); setLines([{ account: "1300", memo: "", debit: "600", credit: "" }, { account: "7070", memo: "", debit: "", credit: "600" }]); }
  };
  const post = () => {
    const id = `TX-${String(s.txns.length + 1).padStart(4, "0")}`;
    const status = user.role === "Owner" ? "Needs review" : "Approved";
    const t: Txn = {
      id, date, description: memo.trim(), vendor: user.name, source: "Manual JE", status, loc: 0, attachment: file || undefined, memo: memo.trim(),
      lines: lines.filter((l) => l.account && (n(l.debit) || n(l.credit))).map((l) => ({ account: l.account, debit: n(l.debit), credit: n(l.credit) })),
      history: [{ who: user.name, kind: "Human", action: "Created journal entry", when: TODAY }, ...(status === "Approved" ? [{ who: user.name, kind: "Human" as const, action: "Approved", when: TODAY }] : [])],
    };
    ledger.set((L) => ({ txns: [...L.txns, t].sort((a, b) => a.date.localeCompare(b.date)) }));
    toast(status === "Approved" ? "Journal entry posted" : "Journal entry sent to your bookkeeper for review");
    reset(); setOpen(false);
  };

  return (
    <div style={{ display: "grid", gap: 14 }}>
      <div style={{ display: "flex", justifyContent: "space-between", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
        <div className="small muted">{jes.length} journal entries · adjustments, accruals and month-end entries</div>
        {!open && <button className="btn btn-primary btn-sm" onClick={() => setOpen(true)}><Plus /> New journal entry</button>}
      </div>

      {open && (
        <div className="card fade-rise" style={{ padding: 18, display: "grid", gap: 14 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
            <div style={{ fontWeight: 700 }}>New journal entry</div>
            <div style={{ display: "flex", gap: 6 }}>
              <button className="btn btn-ghost btn-sm" onClick={() => template("accrual")}><Wand2 /> Accrual</button>
              <button className="btn btn-ghost btn-sm" onClick={() => template("prepaid")}><Wand2 /> Prepaid reclass</button>
              <button className="icon-btn" onClick={() => { reset(); setOpen(false); }} aria-label="Close"><X /></button>
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-[170px_1fr]">
            <Field label="Date" hint={locked ? <span style={{ color: "var(--red)" }}>This period is locked</span> : undefined}><input type="date" className={`input input-sm ${locked ? "is-invalid" : ""}`} value={date} onChange={(e) => setDate(e.target.value)} min="2026-09-01" /></Field>
            <Field label="Memo"><input className="input input-sm" placeholder="What is this entry for?" value={memo} onChange={(e) => setMemo(e.target.value)} /></Field>
          </div>

          <div className="h-scroll">
            <div style={{ minWidth: 600, display: "grid", gap: 6 }}>
              <div className="grid grid-cols-[1.6fr_1fr_120px_120px_36px] gap-2 xs muted" style={{ fontWeight: 600, padding: "0 2px" }}><span>Account</span><span>Line memo</span><span style={{ textAlign: "right" }}>Debit</span><span style={{ textAlign: "right" }}>Credit</span><span /></div>
              {lines.map((l, i) => (
                <div key={i} className="grid grid-cols-[1.6fr_1fr_120px_120px_36px] gap-2 fade-in">
                  <select className="input input-sm" value={l.account} onChange={(e) => upd(i, "account", e.target.value)}>
                    <option value="">Select account…</option>
                    {s.accounts.filter((a) => a.active).map((a) => <option key={a.code} value={a.code}>{a.code} · {displayName(a, biz.country)}</option>)}
                  </select>
                  <input className="input input-sm" value={l.memo} onChange={(e) => upd(i, "memo", e.target.value)} placeholder="Optional" />
                  <input className="input input-sm num" style={{ textAlign: "right" }} inputMode="decimal" value={l.debit} onChange={(e) => upd(i, "debit", e.target.value.replace(/[^\d.]/g, ""))} placeholder="0.00" />
                  <input className="input input-sm num" style={{ textAlign: "right" }} inputMode="decimal" value={l.credit} onChange={(e) => upd(i, "credit", e.target.value.replace(/[^\d.]/g, ""))} placeholder="0.00" />
                  <button className="icon-btn" style={{ width: 36, height: 36 }} disabled={lines.length <= 2} onClick={() => setLines((ls) => ls.filter((_, j) => j !== i))} aria-label="Remove line"><Trash2 size={15} /></button>
                </div>
              ))}
              <div className="grid grid-cols-[1.6fr_1fr_120px_120px_36px] gap-2" style={{ alignItems: "center", borderTop: "1px solid var(--line)", paddingTop: 8 }}>
                <button className="btn btn-ghost btn-sm" style={{ justifySelf: "start" }} onClick={() => setLines((ls) => [...ls, blank()])}><Plus /> Add line</button>
                <span className="small muted" style={{ textAlign: "right" }}>Totals</span>
                <span className="small num" style={{ textAlign: "right", fontWeight: 700 }}>{money(dr, true)}</span>
                <span className="small num" style={{ textAlign: "right", fontWeight: 700 }}>{money(cr, true)}</span><span />
              </div>
            </div>
          </div>

          <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
            <span className={`balance-pill ${balanced ? "" : "bad"}`} style={!balanced && dr === 0 && cr === 0 ? { background: "var(--bg-2)", color: "var(--muted)", borderColor: "var(--line)" } : undefined}>
              {balanced ? <><CheckCircle2 size={15} /> Debits = Credits ✓</> : dr === 0 && cr === 0 ? "Enter amounts" : <><AlertTriangle size={15} /> Out of balance by {money(Math.abs(dr - cr), true)}</>}
            </span>
            <label className="chip" style={{ cursor: "pointer" }}>
              <Paperclip size={14} /> {file || "Attach support"}
              <input type="file" style={{ display: "none" }} onChange={(e) => setFile(e.target.files?.[0]?.name ?? "")} />
            </label>
            {file && <button className="xs link" style={{ border: 0, background: "none" }} onClick={() => setFile("")}>Remove</button>}
          </div>

          {impact.length > 0 && (
            <div style={{ padding: 14, borderRadius: 12, background: "var(--ai-50)", border: "1px solid #dcd6ff" }}>
              <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 6, marginBottom: 8 }}>
                <span className="xs" style={{ fontWeight: 700, textTransform: "uppercase", letterSpacing: ".08em", color: "var(--ai)" }}>Impact preview</span>
                <span style={{ display: "flex", gap: 6 }}>{touchesPL && <span className="badge badge-ai">Income statement</span>}{touchesBS && <span className="badge badge-ai">Balance sheet</span>}</span>
              </div>
              <div style={{ display: "grid", gap: 4 }}>
                {impact.map((i) => (
                  <div key={i.a.code} className="small" style={{ display: "grid", gridTemplateColumns: "1fr auto auto auto", gap: 10, alignItems: "center" }}>
                    <span className="truncate">{i.a.code} · {displayName(i.a, biz.country)}</span>
                    <span className="num muted">{money(i.before, true)}</span>
                    <span className={`num ${i.delta >= 0 ? "var-pos" : "var-neg"}`}>{i.delta >= 0 ? "+" : "−"}{money(Math.abs(i.delta), true)}</span>
                    <span className="num" style={{ fontWeight: 650 }}>→ {money(i.after, true)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, flexWrap: "wrap" }}>
            <span className="xs muted" style={{ alignSelf: "center", marginRight: "auto" }}>{user.role === "Owner" ? "Your bookkeeper will review this entry before it's final." : "Posts immediately as Approved."}</span>
            <button className="btn btn-ghost" onClick={() => { reset(); setOpen(false); }}>Cancel</button>
            <button className="btn btn-primary" disabled={!canPost} onClick={post}>Post entry</button>
          </div>
        </div>
      )}

      <div className="table-wrap">
        {jes.map((t) => {
          const total = round2(t.lines.reduce((x, l) => x + l.debit, 0));
          return (
            <button key={t.id} className="m-item" onClick={() => drill.txn(t.id)}>
              <div className="icon-tile" style={{ width: 34, height: 34, borderRadius: 10 }}><FileText size={16} /></div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div className="small truncate" style={{ fontWeight: 600 }}>{t.description}</div>
                <div className="xs muted">{formatDate(t.date)} · {t.lines.length} lines · {t.id}</div>
              </div>
              <div className="hidden sm:block"><StatusBadge s={t.status} /></div>
              <div className="small num" style={{ fontWeight: 650, minWidth: 90, textAlign: "right" }}>{money(total, true)}</div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
