import { useState } from "react";
import { Shield, Users, KeyRound, Link2, ScrollText, Eye, CreditCard, X, Plus, Search, ShieldAlert, RotateCcw, RefreshCw, Download } from "lucide-react";
import AppShell from "../shell/AppShell";
import { SubTabs, Modal, Field } from "../components/ui";
import { PageHeader, Initials } from "../components/ops";
import { currentUser, navigate, setAuth, toast, viewAsStore, setBusiness, formatCurrency } from "../app";
import { users, perms, assignments, audit, payments, CLIENTS, STAFF_HOURS, PERMS, type URole } from "../hub";

type Tab = "users" | "perms" | "assign" | "audit" | "viewas" | "hours" | "billing";
const TABS: { key: Tab; label: string }[] = [{ key: "users", label: "Users & roles" }, { key: "perms", label: "Permissions" }, { key: "assign", label: "Assignments" }, { key: "audit", label: "Audit log" }, { key: "viewas", label: "View as client" }, { key: "hours", label: "Staff hours" }, { key: "billing", label: "Subscriptions" }];
const ROLES: URole[] = ["Owner", "Bookkeeper", "Admin", "Viewer"];
const nowStamp = () => { const d = new Date(); return `2026-11-26 ${d.toTimeString().slice(0, 8)}`; };

export default function Admin() {
  const me = currentUser();
  const us = users.use();
  const pm = perms.use();
  const as = assignments.use();
  const log = audit.use();
  const pays = payments.use();
  const [tab, setTab] = useState<Tab>("users");
  const [confirm, setConfirm] = useState<null | { title: string; body: string; label: string; danger?: boolean; run: () => void }>(null);
  const [q, setQ] = useState("");
  const [newA, setNewA] = useState({ open: false, staff: "Kayla Brooks", client: CLIENTS[3].name, role: "Backup" as "Lead" | "Backup" | "Reviewer" });

  const logIt = (action: string, target: string) => audit.set((a) => [{ at: nowStamp(), user: me.name, action, target, ip: "99.231.14.2" }, ...a]);
  const ask = (title: string, body: string, label: string, run: () => void, danger = false) => setConfirm({ title, body, label, run, danger });

  if (me.role !== "Admin") return (
    <AppShell title="Admin console">
      <div className="card fade-rise" style={{ maxWidth: 520, margin: "40px auto", padding: 28, textAlign: "center", display: "grid", gap: 12 }}>
        <div className="icon-tile" style={{ margin: "0 auto", width: 52, height: 52 }}><ShieldAlert /></div>
        <div style={{ fontWeight: 700, fontSize: "1.1rem" }}>Admins only</div>
        <div className="small muted">You're signed in as {me.role}. For this demo you can switch to the Admin role.</div>
        <button className="btn btn-primary" style={{ justifySelf: "center" }} onClick={() => { setAuth("Admin", "marcus@metz.app"); window.location.reload(); }}>Switch to Admin</button>
      </div>
    </AppShell>
  );

  const staffNames = us.filter((u) => u.role === "Bookkeeper").map((u) => u.name);
  const logRows = log.filter((l) => `${l.user} ${l.action} ${l.target} ${l.ip}`.toLowerCase().includes(q.toLowerCase()));
  const mrr = pays.filter((p) => p.status === "Paid").reduce((t, p) => t + p.amount, 0);

  return (
    <AppShell title="Admin console">
      <div style={{ display: "grid", gap: 16, maxWidth: 1280 }}>
        <PageHeader title="Admin console" sub={<><Shield size={14} /> Every change here is confirmed and written to the audit log</>} />
        <div className="grid gap-3 grid-cols-2 lg:grid-cols-4">
          {[[Users, "Users", us.length], [Link2, "Assignments", as.length], [ScrollText, "Audit events today", log.filter((l) => l.at.startsWith("2026-11-26")).length], [CreditCard, "Collected (Nov)", formatCurrency(mrr, "CAD")]].map(([I, l, v]) => {
            const Icon = I as typeof Users;
            return <div key={l as string} className="card" style={{ padding: 14, display: "flex", gap: 10, alignItems: "center" }}><span className="icon-tile" style={{ width: 36, height: 36 }}><Icon size={17} /></span><div><div className="xs muted">{l as string}</div><div className="serif num" style={{ fontSize: 22, fontWeight: 600 }}>{v as string}</div></div></div>;
          })}
        </div>
        <div className="card" style={{ padding: "0 6px", position: "sticky", top: 64, zIndex: 20 }}><SubTabs tabs={TABS} value={tab} onChange={setTab} /></div>

        <div key={tab} className="fade-in">
          {tab === "users" && (
            <div className="table-wrap h-scroll">
              <table className="table stack-sm" style={{ minWidth: 820 }}>
                <thead><tr><th>User</th><th>Organization</th><th>Role</th><th>2-step</th><th>Last active</th><th>Status</th><th /></tr></thead>
                <tbody>{us.map((u) => (
                  <tr key={u.id}>
                    <td><div style={{ display: "flex", gap: 10, alignItems: "center" }}><Initials name={u.name} /><div><div style={{ fontWeight: 600 }}>{u.name}</div><div className="xs muted">{u.email}</div></div></div></td>
                    <td className="small">{u.org}</td>
                    <td><select className="input input-sm" style={{ width: 140 }} value={u.role} disabled={u.id === "u3"} onChange={(e) => {
                      const r = e.target.value as URole;
                      ask(`Change ${u.name}'s role?`, `${u.role} → ${r}. Their permissions change immediately and they'll be asked to sign in again.`, "Change role", () => { users.set((x) => x.map((y) => y.id === u.id ? { ...y, role: r } : y)); logIt("Changed role", `${u.name} → ${r}`); toast(`${u.name} is now ${r}`); });
                    }}>{ROLES.map((r) => <option key={r}>{r}</option>)}</select></td>
                    <td>{u.twoFA ? <span className="badge badge-human">On</span> : <span className="badge badge-danger">Not set up</span>}</td>
                    <td className="small muted">{u.last}</td>
                    <td><span className={`badge ${u.status === "Active" ? "badge-human" : u.status === "Invited" ? "badge-info" : "badge-danger"}`}>{u.status}</span></td>
                    <td>{u.id !== "u3" && (
                      <button className="btn btn-ghost btn-sm" onClick={() => ask(u.status === "Suspended" ? `Reactivate ${u.name}?` : `Suspend ${u.name}?`, u.status === "Suspended" ? "They'll be able to sign in again." : "They'll be signed out everywhere immediately.", u.status === "Suspended" ? "Reactivate" : "Suspend", () => { users.set((x) => x.map((y) => y.id === u.id ? { ...y, status: y.status === "Suspended" ? "Active" : "Suspended" } : y)); logIt(u.status === "Suspended" ? "Reactivated user" : "Suspended user", u.name); toast(`${u.name} ${u.status === "Suspended" ? "reactivated" : "suspended"}`); }, u.status !== "Suspended")}>{u.status === "Suspended" ? "Reactivate" : "Suspend"}</button>
                    )}</td>
                  </tr>
                ))}</tbody>
              </table>
            </div>
          )}

          {tab === "perms" && (
            <div className="table-wrap h-scroll">
              <table className="table" style={{ minWidth: 640 }}>
                <thead><tr><th>Permission</th>{ROLES.map((r) => <th key={r} style={{ textAlign: "center" }}>{r}</th>)}</tr></thead>
                <tbody>{PERMS.map((p) => (
                  <tr key={p}><td style={{ fontWeight: 550 }}>{p}</td>{ROLES.map((r) => (
                    <td key={r} style={{ textAlign: "center" }}>
                      <button className={`checkbox ${pm[r][p] ? "on" : ""}`} style={{ margin: "0 auto" }} aria-label={`${r}: ${p}`} onClick={() => ask(`${pm[r][p] ? "Remove" : "Grant"} "${p}" for ${r}?`, `Applies to all ${us.filter((u) => u.role === r).length} ${r.toLowerCase()} users immediately. Enforced in the database (row-level security).`, pm[r][p] ? "Remove" : "Grant", () => { perms.set((x) => ({ ...x, [r]: { ...x[r], [p]: !x[r][p] } })); logIt(pm[r][p] ? "Revoked permission" : "Granted permission", `${r} · ${p}`); toast("Permission updated"); }, pm[r][p])}>
                        {pm[r][p] && <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><path d="M5 12l5 5L20 7" /></svg>}
                      </button>
                    </td>
                  ))}</tr>
                ))}</tbody>
              </table>
            </div>
          )}

          {tab === "assign" && (
            <div style={{ display: "grid", gap: 12 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}><span className="small muted">Staff see only the clients assigned to them.</span><button className="btn btn-primary btn-sm" onClick={() => setNewA({ ...newA, open: true })}><Plus /> Assign</button></div>
              <div className="table-wrap">
                {as.map((a) => (
                  <div key={a.id} className="m-item fade-in">
                    <Initials name={a.staff} />
                    <div style={{ flex: 1, minWidth: 0 }}><div className="small" style={{ fontWeight: 600 }}>{a.staff} <span className="muted">→</span> {a.client}</div><div className="xs muted">Since {a.since}</div></div>
                    <span className={`badge ${a.role === "Lead" ? "badge-human" : a.role === "Reviewer" ? "badge-info" : "badge-neutral"}`}>{a.role}</span>
                    <button className="btn btn-ghost btn-sm" style={{ color: "var(--red)" }} onClick={() => ask(`Remove ${a.staff} from ${a.client}?`, "Access is removed instantly. Any open session for this client is closed.", "Remove now", () => { assignments.set((x) => x.filter((y) => y.id !== a.id)); logIt("Removed assignment", `${a.staff} ✕ ${a.client}`); toast("Assignment removed instantly"); }, true)}><X /> Remove</button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === "audit" && (
            <div style={{ display: "grid", gap: 10 }}>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <div className="input-icon" style={{ flex: "1 1 240px", maxWidth: 360 }}><Search /><input className="input input-sm" style={{ paddingLeft: 36 }} placeholder="Filter by user, action, target or IP" value={q} onChange={(e) => setQ(e.target.value)} /></div>
                <span title="Audit logs can't be exported from the browser" style={{ marginLeft: "auto" }}><button className="btn btn-secondary btn-sm" disabled><Download /> Export</button></span>
              </div>
              <div className="table-wrap h-scroll">
                <table className="table" style={{ minWidth: 820, fontSize: ".84rem" }}>
                  <thead><tr><th>Timestamp</th><th>User</th><th>Action</th><th>Target</th><th>IP</th></tr></thead>
                  <tbody>{logRows.map((l, i) => (
                    <tr key={l.at + i} className={i === 0 && l.user === me.name ? "fade-in" : ""}>
                      <td className="num muted" style={{ whiteSpace: "nowrap", fontFamily: "ui-monospace, monospace", fontSize: 12 }}>{l.at}</td>
                      <td style={{ fontWeight: 600 }}>{l.user}</td><td>{l.action}</td><td className="muted">{l.target}</td>
                      <td style={{ fontFamily: "ui-monospace, monospace", fontSize: 12 }}>{l.ip}</td>
                    </tr>
                  ))}</tbody>
                </table>
              </div>
            </div>
          )}

          {tab === "viewas" && (
            <div className="grid gap-3 sm:grid-cols-2">
              {CLIENTS.map((c) => (
                <div key={c.id} className="card" style={{ padding: 16, display: "flex", gap: 12, alignItems: "center" }}>
                  <span className="biz-avatar" style={{ background: c.color, width: 40, height: 40 }}>{c.initials}</span>
                  <div style={{ flex: 1, minWidth: 0 }}><div className="small" style={{ fontWeight: 650 }}>{c.name}</div><div className="xs muted">{c.city} · {c.plan}</div></div>
                  <button className="btn btn-secondary btn-sm" onClick={() => ask(`View as ${c.name}?`, "You'll see their dashboard read-only with a visible banner. The session is audit-logged and the client can see it in their activity.", "View as client", () => {
                    viewAsStore.set(c.name); logIt("Started view-as session", c.name);
                    if (["mv", "cs", "lb"].includes(c.id)) setBusiness(c.id);
                    navigate("dashboard.html");
                  })}><Eye /> View as client</button>
                </div>
              ))}
            </div>
          )}

          {tab === "hours" && (
            <div className="table-wrap h-scroll">
              <table className="table" style={{ minWidth: 700 }}>
                <thead><tr><th>Staff</th><th className="num">Clients</th><th className="num">Hours (Nov)</th><th style={{ width: 220 }}>Split</th><th className="num">Plan hours used</th><th className="num">Open questions</th></tr></thead>
                <tbody>{STAFF_HOURS.map((h) => (
                  <tr key={h.name}>
                    <td><div style={{ display: "flex", gap: 10, alignItems: "center" }}><Initials name={h.name} size={30} /><span style={{ fontWeight: 600 }}>{h.name}</span></div></td>
                    <td className="num">{h.clients}</td><td className="num" style={{ fontWeight: 650 }}>{h.hours.toFixed(1)}</td>
                    <td>
                      <div style={{ display: "flex", height: 8, borderRadius: 6, overflow: "hidden" }}><div style={{ flexGrow: h.close, background: "var(--green-600)" }} title="Close (included)" /><div style={{ flexGrow: h.billable, background: "var(--ai)" }} title="Plan hours" /><div style={{ flexGrow: h.hours - h.close - h.billable, background: "var(--line)" }} title="Other" /></div>
                      <div className="xs muted" style={{ marginTop: 3 }}>Close {h.close} h · plan {h.billable} h</div>
                    </td>
                    <td className="num">{h.billable.toFixed(1)}</td><td className="num">{h.questions}</td>
                  </tr>
                ))}</tbody>
              </table>
            </div>
          )}

          {tab === "billing" && (
            <div style={{ display: "grid", gap: 10 }}>
              <div className="xs muted" style={{ display: "flex", gap: 6, alignItems: "center" }}><CreditCard size={13} /> Synced from Stripe (test mode) · cards are never stored in METZ</div>
              <div className="table-wrap h-scroll">
                <table className="table stack-sm" style={{ minWidth: 820 }}>
                  <thead><tr><th>Payment</th><th>Customer</th><th>Plan</th><th className="num">Amount</th><th>Card</th><th>Date</th><th>Status</th><th /></tr></thead>
                  <tbody>{pays.map((p) => (
                    <tr key={p.id}>
                      <td style={{ fontFamily: "ui-monospace, monospace", fontSize: 12 }}>{p.id}</td>
                      <td style={{ fontWeight: 600 }}>{p.customer}</td><td className="small">{p.plan}</td>
                      <td className="num" style={{ fontWeight: 650 }}>{formatCurrency(p.amount, p.currency, { cents: true })} <span className="xs muted">{p.currency}</span></td>
                      <td className="small">{p.card}</td><td className="small">{p.date}</td>
                      <td><span className={`badge ${p.status === "Paid" ? "badge-human" : p.status === "Failed" ? "badge-danger" : p.status === "Refunded" ? "badge-neutral" : "badge-info"}`}>{p.status}</span></td>
                      <td>
                        {p.status === "Paid" && <button className="btn btn-ghost btn-sm" onClick={() => ask(`Refund ${p.customer}?`, `${formatCurrency(p.amount, p.currency, { cents: true })} ${p.currency} back to ${p.card}. Takes 5–10 business days.`, "Refund", () => { payments.set((x) => x.map((y) => y.id === p.id ? { ...y, status: "Refunded" } : y)); logIt("Refunded payment", `${p.id} · ${p.customer}`); toast("Refund issued"); }, true)}><RotateCcw /> Refund</button>}
                        {p.status === "Failed" && <button className="btn btn-secondary btn-sm" onClick={() => ask(`Retry charge for ${p.customer}?`, `Attempt ${p.card} again for ${formatCurrency(p.amount, p.currency, { cents: true })} ${p.currency}.`, "Retry charge", () => { payments.set((x) => x.map((y) => y.id === p.id ? { ...y, status: "Paid" } : y)); logIt("Retried payment", `${p.id} · ${p.customer}`); toast("Payment succeeded"); })}><RefreshCw /> Retry</button>}
                      </td>
                    </tr>
                  ))}</tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>

      <Modal open={!!confirm} onClose={() => setConfirm(null)} title={confirm?.title ?? ""} footer={<><button className="btn btn-ghost" onClick={() => setConfirm(null)}>Cancel</button><button className={`btn ${confirm?.danger ? "btn-danger" : "btn-primary"}`} onClick={() => { confirm?.run(); setConfirm(null); }}>{confirm?.label}</button></>}>
        <div className="small">{confirm?.body}</div>
        <div className="xs muted" style={{ marginTop: 10, display: "flex", gap: 6 }}><KeyRound size={12} /> Logged as {me.name} · {nowStamp()}</div>
      </Modal>
      <Modal open={newA.open} onClose={() => setNewA({ ...newA, open: false })} title="Assign staff to client" footer={<><button className="btn btn-ghost" onClick={() => setNewA({ ...newA, open: false })}>Cancel</button><button className="btn btn-primary" onClick={() => {
        const exists = as.some((a) => a.staff === newA.staff && a.client === newA.client);
        setNewA({ ...newA, open: false });
        if (exists) { toast("Already assigned", "error"); return; }
        ask(`Give ${newA.staff} access to ${newA.client}?`, `Role: ${newA.role}. They'll see this client in their workspace immediately.`, "Assign", () => { assignments.set((x) => [...x, { id: `a${Date.now()}`, staff: newA.staff, client: newA.client, role: newA.role, since: "2026-11-26" }]); logIt("Added assignment", `${newA.staff} → ${newA.client}`); toast("Assigned"); });
      }}>Continue</button></>}>
        <div style={{ display: "grid", gap: 12 }}>
          <Field label="Staff"><select className="input" value={newA.staff} onChange={(e) => setNewA({ ...newA, staff: e.target.value })}>{staffNames.map((n) => <option key={n}>{n}</option>)}</select></Field>
          <Field label="Client"><select className="input" value={newA.client} onChange={(e) => setNewA({ ...newA, client: e.target.value })}>{CLIENTS.map((c) => <option key={c.id}>{c.name}</option>)}</select></Field>
          <Field label="Role"><select className="input" value={newA.role} onChange={(e) => setNewA({ ...newA, role: e.target.value as "Lead" | "Backup" | "Reviewer" })}><option>Lead</option><option>Backup</option><option>Reviewer</option></select></Field>
        </div>
      </Modal>
    </AppShell>
  );
}

