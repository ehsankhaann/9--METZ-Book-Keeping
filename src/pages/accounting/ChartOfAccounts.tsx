import { useMemo, useState } from "react";
import { Plus, Search, MoreHorizontal, Pencil, Ban, GitMerge, Shuffle, ChevronRight, LayoutTemplate, RotateCcw, AlertTriangle, CheckCircle2 } from "lucide-react";
import { Menu, Modal, Field, useMoney } from "../../components/ui";
import { drill } from "../../components/Drill";
import { toast, useBusiness } from "../../app";
import { ledger, useLedger, balanceAt, displayName, TODAY, type AcctType, type Account } from "../../ledger";

const TYPES: { type: AcctType; label: string; group: string }[] = [
  { type: "Asset", label: "Assets", group: "Current assets" },
  { type: "Liability", label: "Liabilities", group: "Current liabilities" },
  { type: "Equity", label: "Equity", group: "Equity" },
  { type: "Revenue", label: "Revenue", group: "Revenue" },
  { type: "COGS", label: "Cost of goods sold", group: "Cost of goods sold" },
  { type: "Labour", label: "Labour", group: "Labour" },
  { type: "Operating", label: "Operating costs", group: "Operating costs" },
  { type: "Other", label: "Other expenses", group: "Other expenses" },
];
const TEMPLATES = {
  "Restaurant — Ontario": ["4200 · Gift card breakage", "2210 · Gift card liability", "6060 · Vacation pay accrual", "7110 · Liquor licence (AGCO)"],
  "Restaurant — Indiana": ["2210 · Indiana sales tax payable", "2220 · Food & beverage tax (county)", "6060 · FUTA / SUTA", "7110 · Alcohol permit (ATC)"],
  "Café — Ontario": ["4030 · Retail coffee beans", "5020 · Coffee beans (COGS)", "7120 · Equipment rental — grinder"],
  "Food truck": ["7130 · Commissary kitchen rent", "7140 · Fuel & propane", "7150 · Event & festival fees"],
} as const;
type Template = keyof typeof TEMPLATES;
type Action = { kind: "rename" | "deactivate" | "merge" | "remap"; a: Account } | { kind: "add" } | { kind: "template"; t: Template };

export default function ChartOfAccounts() {
  const s = useLedger();
  const biz = useBusiness();
  const money = useMoney();
  const [q, setQ] = useState("");
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  const [action, setAction] = useState<Action | null>(null);
  const [input, setInput] = useState("");
  const [target, setTarget] = useState("");
  const [newAcct, setNewAcct] = useState({ code: "", name: "", type: "Operating" as AcctType });

  const usage = useMemo(() => {
    const m: Record<string, { all: number; open: number }> = {};
    s.txns.forEach((t) => {
      const open = !s.closed[t.date.slice(0, 7)];
      new Set(t.lines.map((l) => l.account)).forEach((c) => { m[c] ??= { all: 0, open: 0 }; m[c].all++; if (open) m[c].open++; });
    });
    return m;
  }, [s]);

  const filtered = s.accounts.filter((a) => !q || `${a.code} ${a.name}`.toLowerCase().includes(q.toLowerCase()));
  const open = (act: Action) => {
    setAction(act);
    if ("a" in act) { setInput(act.a.name); setTarget(act.kind === "remap" ? act.a.type : ""); }
  };
  const close = () => setAction(null);

  const apply = () => {
    if (!action) return;
    if (action.kind === "rename") { ledger.set((L) => ({ accounts: L.accounts.map((x) => x.code === action.a.code ? { ...x, name: input.trim() || x.name } : x) })); toast(`Renamed to "${input}"`); }
    if (action.kind === "deactivate") { ledger.set((L) => ({ accounts: L.accounts.map((x) => x.code === action.a.code ? { ...x, active: !x.active } : x) })); toast(action.a.active ? "Account deactivated" : "Account reactivated"); }
    if (action.kind === "merge" && target) {
      ledger.set((L) => ({
        txns: L.txns.map((t) => t.lines.some((l) => l.account === action.a.code) ? { ...t, lines: t.lines.map((l) => l.account === action.a.code ? { ...l, account: target } : l) } : t),
        accounts: L.accounts.map((x) => x.code === action.a.code ? { ...x, active: false } : x),
      }));
      toast(`Merged ${action.a.code} into ${target}`);
    }
    if (action.kind === "remap") {
      const t = TYPES.find((x) => x.type === target)!;
      ledger.set((L) => ({ accounts: L.accounts.map((x) => x.code === action.a.code ? { ...x, type: t.type, group: t.group } : x) }));
      toast(`${action.a.name} now reports under ${t.label}`);
    }
    if (action.kind === "add") {
      const t = TYPES.find((x) => x.type === newAcct.type)!;
      ledger.set((L) => ({ accounts: [...L.accounts, { code: newAcct.code, name: newAcct.name, type: t.type, group: t.group, cf: (["Asset", "Liability"].includes(t.type) ? "operating" : "none") as Account["cf"], active: true }].sort((a, b) => a.code.localeCompare(b.code)) }));
      toast(`Account ${newAcct.code} added`);
      setNewAcct({ code: "", name: "", type: "Operating" });
    }
    if (action.kind === "template") {
      const add = TEMPLATES[action.t].map((x) => x.split(" · ")).filter(([c]) => !s.accounts.some((a) => a.code === c));
      ledger.set((L) => ({ accounts: [...L.accounts, ...add.map(([code, name]) => {
        const type: AcctType = code.startsWith("2") ? "Liability" : code.startsWith("4") ? "Revenue" : code.startsWith("5") ? "COGS" : code.startsWith("6") ? "Labour" : "Operating";
        return { code, name, type, group: TYPES.find((x) => x.type === type)!.group, cf: (type === "Liability" ? "operating" : "none") as Account["cf"], active: true };
      })].sort((a, b) => a.code.localeCompare(b.code)) }));
      toast(`${add.length} accounts added from "${action.t}"`);
    }
    close();
  };

  const codeTaken = s.accounts.some((a) => a.code === newAcct.code);
  const a = action && "a" in action ? action.a : null;
  const u = a ? usage[a.code] ?? { all: 0, open: 0 } : { all: 0, open: 0 };
  const bal = a ? balanceAt(s, a.code, TODAY) : 0;

  return (
    <div style={{ display: "grid", gap: 14 }}>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
        <div className="input-icon" style={{ flex: "1 1 220px", maxWidth: 340 }}><Search /><input className="input input-sm" style={{ paddingLeft: 36 }} placeholder="Search code or name" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <div style={{ marginLeft: "auto", display: "flex", gap: 8, flexWrap: "wrap" }}>
          <Menu width={240} trigger={(t) => <button className="btn btn-secondary btn-sm" onClick={t}><LayoutTemplate /> Template: Restaurant — Ontario</button>}
            items={(Object.keys(TEMPLATES) as Template[]).map((k) => ({ label: k, onClick: () => open({ kind: "template", t: k }) }))} />
          <button className="btn btn-primary btn-sm" onClick={() => open({ kind: "add" })}><Plus /> Add account</button>
        </div>
      </div>

      <div className="table-wrap h-scroll">
        <table className="table" style={{ minWidth: 640 }}>
          <thead><tr><th style={{ width: 90 }}>Code</th><th>Name</th><th className="hidden md:table-cell">Type</th><th className="num">Balance</th><th style={{ width: 50 }} /></tr></thead>
          <tbody>
            {TYPES.map((T) => {
              const rows = filtered.filter((x) => x.type === T.type);
              if (!rows.length) return null;
              const total = rows.reduce((t, x) => t + balanceAt(s, x.code, TODAY), 0);
              const isC = collapsed[T.type];
              return [
                <tr key={T.type} style={{ background: "var(--bg)", cursor: "pointer" }} onClick={() => setCollapsed((c) => ({ ...c, [T.type]: !c[T.type] }))}>
                  <td colSpan={3} style={{ fontWeight: 700 }}>
                    <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}><ChevronRight size={15} style={{ transform: isC ? "none" : "rotate(90deg)", transition: "transform .2s" }} />{T.label} <span className="badge badge-neutral">{rows.length}</span></span>
                  </td>
                  <td className="num" style={{ fontWeight: 700 }}>{money(total)}</td><td />
                </tr>,
                ...(isC ? [] : rows.map((x) => (
                  <tr key={x.code} style={{ opacity: x.active ? 1 : 0.55 }}>
                    <td className="num muted" style={{ paddingLeft: 32 }}>{x.code}</td>
                    <td>
                      <button className="num-btn" style={{ fontWeight: 550 }} onClick={() => drill.account(x.code, null, TODAY, "Balance to date")}>{displayName(x, biz.country)}</button>
                      {!x.active && <span className="badge badge-neutral" style={{ marginLeft: 8 }}>Inactive</span>}
                      {x.contra && <span className="badge badge-neutral" style={{ marginLeft: 8 }}>Contra</span>}
                    </td>
                    <td className="hidden md:table-cell muted small">{x.group}</td>
                    <td className="num">{money(balanceAt(s, x.code, TODAY), true)}</td>
                    <td>
                      <Menu width={190} trigger={(t) => <button className="icon-btn" style={{ width: 30, height: 30 }} onClick={t} aria-label="Row actions"><MoreHorizontal size={16} /></button>}
                        items={[
                          { label: "Rename", icon: <Pencil />, onClick: () => open({ kind: "rename", a: x }) },
                          { label: "Re-map", icon: <Shuffle />, onClick: () => open({ kind: "remap", a: x }) },
                          { label: "Merge into…", icon: <GitMerge />, onClick: () => open({ kind: "merge", a: x }) },
                          "divider",
                          { label: x.active ? "Deactivate" : "Reactivate", icon: x.active ? <Ban /> : <RotateCcw />, danger: x.active, onClick: () => open({ kind: "deactivate", a: x }) },
                        ]} />
                    </td>
                  </tr>
                ))),
              ];
            })}
          </tbody>
        </table>
      </div>

      <Modal open={!!action} onClose={close}
        title={action?.kind === "add" ? "Add account" : action?.kind === "template" ? `Template: ${action.t}` : a ? `${action!.kind === "remap" ? "Re-map" : action!.kind[0].toUpperCase() + action!.kind.slice(1)} · ${a.code} ${a.name}` : ""}
        footer={<>
          <button className="btn btn-ghost" onClick={close}>Cancel</button>
          <button className={`btn ${action?.kind === "deactivate" && a?.active ? "btn-danger" : "btn-primary"}`}
            disabled={(action?.kind === "merge" && !target) || (action?.kind === "add" && (!newAcct.code || !newAcct.name || codeTaken)) || (action?.kind === "deactivate" && !!a?.active && Math.abs(bal) > 0.004)}
            onClick={apply}>
            {action?.kind === "add" ? "Add account" : action?.kind === "template" ? "Apply template" : action?.kind === "deactivate" ? (a?.active ? "Deactivate" : "Reactivate") : "Confirm"}
          </button>
        </>}>
        <div style={{ display: "grid", gap: 14 }}>
          {action?.kind === "rename" && <Field label="New name"><input className="input" value={input} onChange={(e) => setInput(e.target.value)} autoFocus /></Field>}
          {action?.kind === "merge" && a && (
            <Field label="Merge into">
              <select className="input" value={target} onChange={(e) => setTarget(e.target.value)}>
                <option value="">Choose an account…</option>
                {s.accounts.filter((x) => x.type === a.type && x.code !== a.code && x.active).map((x) => <option key={x.code} value={x.code}>{x.code} · {x.name}</option>)}
              </select>
            </Field>
          )}
          {action?.kind === "remap" && a && (
            <Field label="Report this account under">
              <select className="input" value={target} onChange={(e) => setTarget(e.target.value)}>
                {TYPES.map((t) => <option key={t.type} value={t.type}>{t.label}</option>)}
              </select>
            </Field>
          )}
          {action?.kind === "add" && (
            <>
              <div className="grid grid-cols-[110px_1fr] gap-3">
                <Field label="Code"><input className={`input ${codeTaken ? "is-invalid" : ""}`} value={newAcct.code} onChange={(e) => setNewAcct({ ...newAcct, code: e.target.value.replace(/\D/g, "").slice(0, 4) })} placeholder="7160" /></Field>
                <Field label="Name"><input className="input" value={newAcct.name} onChange={(e) => setNewAcct({ ...newAcct, name: e.target.value })} placeholder="Linen service" /></Field>
              </div>
              <Field label="Type"><select className="input" value={newAcct.type} onChange={(e) => setNewAcct({ ...newAcct, type: e.target.value as AcctType })}>{TYPES.map((t) => <option key={t.type} value={t.type}>{t.label}</option>)}</select></Field>
              {codeTaken && <div className="xs" style={{ color: "var(--red)" }}>Code {newAcct.code} is already in use.</div>}
            </>
          )}
          {action?.kind === "template" && (
            <div style={{ display: "grid", gap: 6 }}>
              <div className="small muted">These accounts will be added (existing codes are skipped):</div>
              {TEMPLATES[action.t].map((x) => {
                const exists = s.accounts.some((a2) => a2.code === x.split(" · ")[0]);
                return <div key={x} className="card-muted small" style={{ padding: "8px 12px", display: "flex", justifyContent: "space-between" }}><span>{x}</span>{exists ? <span className="badge badge-neutral">Exists</span> : <span className="badge badge-human">New</span>}</div>;
              })}
            </div>
          )}

          {/* Impact preview */}
          {a && (
            <div style={{ padding: 14, borderRadius: 12, background: action?.kind === "deactivate" && a.active && Math.abs(bal) > 0.004 ? "var(--red-100)" : "var(--ai-50)", border: "1px solid #dcd6ff" }}>
              <div className="xs" style={{ fontWeight: 700, textTransform: "uppercase", letterSpacing: ".08em", color: "var(--ai)", marginBottom: 6 }}>Impact preview</div>
              {action?.kind === "rename" && <div className="small">Name updates on all statements and <strong>{u.all}</strong> transactions. Codes and balances don't change.</div>}
              {action?.kind === "merge" && <div className="small"><strong>{u.all} transactions</strong> will be re-mapped from {a.code} to {target || "…"}. {a.code} will be deactivated. Combined balance: <strong>{money(bal + (target ? balanceAt(s, target, TODAY) : 0), true)}</strong>.</div>}
              {action?.kind === "remap" && <div className="small"><strong>{u.all} transactions</strong> ({money(bal, true)}) will move from <strong>{TYPES.find((t) => t.type === a.type)!.label}</strong> to <strong>{TYPES.find((t) => t.type === target)?.label}</strong> on your statements. {u.open} are in open periods.</div>}
              {action?.kind === "deactivate" && (a.active ? (Math.abs(bal) > 0.004
                ? <div className="small" style={{ color: "var(--red)", display: "flex", gap: 6 }}><AlertTriangle size={15} style={{ flexShrink: 0 }} /> Balance is {money(bal, true)}. Merge it or move the balance to zero before deactivating.</div>
                : <div className="small" style={{ display: "flex", gap: 6 }}><CheckCircle2 size={15} color="var(--green-600)" /> Zero balance. {u.all} historical transactions stay visible; the account is hidden from new entries.</div>)
                : <div className="small">The account will be available for new entries again.</div>)}
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
}
