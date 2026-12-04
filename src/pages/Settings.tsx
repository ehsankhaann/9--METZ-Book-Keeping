import { useState } from "react";
import { Plus, Trash2, Monitor, Smartphone, Laptop, LogOut, Download, AlertTriangle, ShieldCheck, Mail, Bell, MessageSquare, Loader2, CheckCircle2, Rocket } from "lucide-react";
import AppShell from "../shell/AppShell";
import { SubTabs, Modal, Field } from "../components/ui";
import { PageHeader, Initials } from "../components/ops";
import { navigate, toast, useBusiness } from "../app";
import { locationNames, CHANNELS } from "../ledger";
import { plan } from "../hub";

type Tab = "profile" | "modules" | "notify" | "users" | "security" | "data";
const TABS: { key: Tab; label: string }[] = [{ key: "profile", label: "Business profile" }, { key: "modules", label: "Modules" }, { key: "notify", label: "Notifications & language" }, { key: "users", label: "Users & access" }, { key: "security", label: "Security" }, { key: "data", label: "Data" }];
const Row = ({ title, sub, children }: { title: string; sub?: string; children: React.ReactNode }) => (
  <div style={{ display: "flex", gap: 14, alignItems: "center", padding: "14px 0", borderBottom: "1px solid var(--line-2)", flexWrap: "wrap" }}>
    <div style={{ flex: "1 1 220px" }}><div className="small" style={{ fontWeight: 600 }}>{title}</div>{sub && <div className="xs muted">{sub}</div>}</div>
    {children}
  </div>
);
const Sw = ({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) => <button className={`switch ${on ? "on" : ""}`} aria-label={label} aria-pressed={on} onClick={() => onChange(!on)} />;

export default function Settings() {
  const biz = useBusiness();
  const p = plan.use();
  const [tab, setTab] = useState<Tab>("profile");
  const [locs, setLocs] = useState(locationNames(biz.id).map((n) => ({ name: n })));
  const [channels, setChannels] = useState<string[]>([...CHANNELS]);
  const [mods, setMods] = useState<Record<string, boolean>>({ "Sales & menu": true, Inventory: true, People: true, Growth: true, "Menu & channel profit": true, "Voice notes": true, "Google Drive copy": true, "Multi-location consolidation": false });
  const [notif, setNotif] = useState<Record<string, [boolean, boolean, boolean]>>({ "Bookkeeper messages": [true, true, false], "AI flags & questions": [true, true, false], "Statements published": [true, true, false], "Bills due soon": [true, false, true], "Low cash warning": [true, true, true], "Weekly AI summary": [true, false, false] });
  const [lang, setLang] = useState("English");
  const [users, setUsers] = useState([{ n: "Priya Shah", e: "owner@metz.demo", r: "Owner" }, { n: "Leah Fontaine", e: "leah@maplevine.ca", r: "Viewer" }, { n: "Jordan Mensah", e: "jordan@maplevine.ca", r: "Uploader" }, { n: "Dana Okafor", e: "dana@metz.app", r: "METZ bookkeeper" }]);
  const [invite, setInvite] = useState({ open: false, email: "", role: "Viewer" });
  const [twoFA, setTwoFA] = useState(true);
  const [twoFAWarn, setTwoFAWarn] = useState(false);
  const [alerts, setAlerts] = useState(true);
  const [sessions, setSessions] = useState([{ id: 1, d: "MacBook Pro · Chrome", where: "Toronto, ON", when: "Active now", icon: Laptop, current: true }, { id: 2, d: "iPhone 15 · METZ app", where: "Toronto, ON", when: "2 hours ago", icon: Smartphone }, { id: 3, d: "Windows · Edge", where: "Mississauga, ON", when: "Nov 21", icon: Monitor }]);
  const [exporting, setExporting] = useState<null | number>(null);
  const [closeOpen, setCloseOpen] = useState(false);
  const [confirmName, setConfirmName] = useState("");
  const [removeUser, setRemoveUser] = useState<string | null>(null);

  const doExport = (then?: () => void) => {
    setExporting(0);
    const id = setInterval(() => setExporting((x) => { if (x === null) return null; if (x >= 100) { clearInterval(id); setTimeout(() => { setExporting(null); toast("Your full export is ready: METZ-export-2026-11-26.zip (demo)"); then?.(); }, 300); return 100; } return x + 10; }), 180);
  };

  return (
    <AppShell title="Settings">
      <div style={{ display: "grid", gap: 16, maxWidth: 1000 }}>
        <PageHeader title="Company setup & settings" sub={<>{biz.name} · changes in this demo aren't saved</>} right={<button className="btn btn-secondary btn-sm" onClick={() => navigate("onboarding.html")}><Rocket /> Re-run onboarding</button>} />
        <div className="card" style={{ padding: "0 6px", position: "sticky", top: 64, zIndex: 20 }}><SubTabs tabs={TABS} value={tab} onChange={setTab} /></div>
        <div key={tab} className="card fade-in" style={{ padding: "8px 20px 16px" }}>
          {tab === "profile" && (<>
            <Row title="Business name" sub="Shown on statements"><input className="input input-sm" style={{ maxWidth: 280 }} defaultValue={biz.name} onBlur={() => toast("Business name updated")} /></Row>
            <Row title="Plan" sub="Controls bookkeeper hours and monthly calls">
              <select className="input input-sm" style={{ maxWidth: 200 }} value={p} onChange={(e) => { plan.set(() => e.target.value as typeof p); toast(`Plan changed to ${e.target.value} (demo)`); }}>{["Free", "Quarterly", "Monthly", "Dedicated"].map((x) => <option key={x}>{x}</option>)}</select>
            </Row>
            <Row title="Locations" sub={`${locs.length} locations`}>
              <div style={{ display: "grid", gap: 6, flex: "1 1 280px" }}>
                {locs.map((l, i) => (
                  <div key={i} style={{ display: "flex", gap: 6 }}><input className="input input-sm" value={l.name} onChange={(e) => setLocs(locs.map((x, j) => j === i ? { name: e.target.value } : x))} /><button className="icon-btn" disabled={locs.length < 2} onClick={() => { setLocs(locs.filter((_, j) => j !== i)); toast("Location removed"); }} aria-label="Remove"><Trash2 size={15} /></button></div>
                ))}
                <button className="btn btn-ghost btn-sm" style={{ justifySelf: "start" }} onClick={() => { setLocs([...locs, { name: "New location" }]); toast("Location added"); }}><Plus /> Add location</button>
              </div>
            </Row>
            <Row title="Sales channels" sub="Used for channel mix and item profit">
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap", flex: "1 1 280px" }}>{[...CHANNELS, "Catering"].map((c) => <button key={c} className={`chip ${channels.includes(c) ? "active" : ""}`} onClick={() => { setChannels(channels.includes(c) ? channels.filter((x) => x !== c) : [...channels, c]); toast(`${c} ${channels.includes(c) ? "turned off" : "turned on"}`); }}>{c}</button>)}</div>
            </Row>
            <Row title="Fiscal year end"><select className="input input-sm" style={{ maxWidth: 200 }} defaultValue="Aug 31" onChange={() => toast("Fiscal year end updated")}><option>Aug 31</option><option>Dec 31</option></select></Row>
          </>)}
          {tab === "modules" && Object.entries(mods).map(([m, on]) => (
            <Row key={m} title={m} sub={on ? "On" : "Off: hidden from navigation"}><Sw label={m} on={on} onChange={(v) => { setMods({ ...mods, [m]: v }); toast(`${m} ${v ? "switched on" : "switched off"}`); }} /></Row>
          ))}
          {tab === "notify" && (<>
            <Row title="Language" sub="App and email language"><select className="input input-sm" style={{ maxWidth: 200 }} value={lang} onChange={(e) => { setLang(e.target.value); toast(`Language set to ${e.target.value}`); }}>{["English", "Français", "Español", "ਪੰਜਾਬੀ", "中文"].map((x) => <option key={x}>{x}</option>)}</select></Row>
            <div className="h-scroll">
              <table className="table" style={{ minWidth: 460, marginTop: 8 }}>
                <thead><tr><th>Notify me about</th><th style={{ textAlign: "center" }}><Mail size={14} style={{ display: "inline" }} /> Email</th><th style={{ textAlign: "center" }}><Bell size={14} style={{ display: "inline" }} /> Push</th><th style={{ textAlign: "center" }}><MessageSquare size={14} style={{ display: "inline" }} /> SMS</th></tr></thead>
                <tbody>{Object.entries(notif).map(([k, v]) => (
                  <tr key={k}><td className="small" style={{ fontWeight: 550 }}>{k}</td>{v.map((on, i) => <td key={i} style={{ textAlign: "center" }}><Sw label={`${k} ${["email", "push", "SMS"][i]}`} on={on} onChange={(nv) => { const n = [...v] as [boolean, boolean, boolean]; n[i] = nv; setNotif({ ...notif, [k]: n }); toast(`${k}: ${["email", "push", "SMS"][i]} ${nv ? "on" : "off"}`); }} /></td>)}</tr>
                ))}</tbody>
              </table>
            </div>
          </>)}
          {tab === "users" && (<>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "12px 0" }}><span className="small muted">{users.length} people have access</span><button className="btn btn-primary btn-sm" onClick={() => setInvite({ ...invite, open: true })}><Plus /> Invite</button></div>
            {users.map((u) => (
              <div key={u.e} style={{ display: "flex", gap: 12, alignItems: "center", padding: "12px 0", borderBottom: "1px solid var(--line-2)", flexWrap: "wrap" }}>
                <Initials name={u.n} />
                <div style={{ flex: "1 1 180px" }}><div className="small" style={{ fontWeight: 600 }}>{u.n}</div><div className="xs muted">{u.e}</div></div>
                <select className="input input-sm" style={{ width: 170 }} value={u.r} disabled={u.r === "Owner" || u.r === "METZ bookkeeper"} onChange={(e) => { setUsers(users.map((x) => x.e === u.e ? { ...x, r: e.target.value } : x)); toast(`${u.n} is now ${e.target.value}`); }}>
                  {["Owner", "Manager", "Viewer", "Uploader", "METZ bookkeeper"].map((r) => <option key={r}>{r}</option>)}
                </select>
                <button className="icon-btn" disabled={u.r === "Owner"} onClick={() => setRemoveUser(u.e)} aria-label="Remove user"><Trash2 size={15} /></button>
              </div>
            ))}
            <div className="xs muted" style={{ marginTop: 10 }}>Uploaders can only add receipts and see their own uploads. Viewers can see reports but not change anything.</div>
          </>)}
          {tab === "security" && (<>
            <Row title="2-step login" sub="Required for all users with access to financial data">
              <span className="badge badge-human"><ShieldCheck /> {twoFA ? "Authenticator app" : "Off"}</span>
              <Sw label="2-step login" on={twoFA} onChange={(v) => v ? (setTwoFA(true), toast("2-step login turned on")) : setTwoFAWarn(true)} />
            </Row>
            <Row title="New-device alerts" sub="Email me when someone signs in from a new device"><Sw label="New-device alerts" on={alerts} onChange={(v) => { setAlerts(v); toast(`New-device alerts ${v ? "on" : "off"}`); }} /></Row>
            <div style={{ padding: "14px 0 6px", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
              <span className="small" style={{ fontWeight: 700 }}>Active sessions</span>
              <button className="btn btn-secondary btn-sm" disabled={sessions.length < 2} onClick={() => { setSessions(sessions.filter((s) => s.current)); toast("Signed out of all other sessions"); }}><LogOut /> Sign out all others</button>
            </div>
            {sessions.map((s) => (
              <div key={s.id} className="fade-in" style={{ display: "flex", gap: 12, alignItems: "center", padding: "10px 0", borderBottom: "1px solid var(--line-2)" }}>
                <span className="icon-tile" style={{ width: 36, height: 36 }}><s.icon size={17} /></span>
                <div style={{ flex: 1 }}><div className="small" style={{ fontWeight: 600 }}>{s.d} {s.current && <span className="badge badge-human">This device</span>}</div><div className="xs muted">{s.where} · {s.when}</div></div>
                {!s.current && <button className="btn btn-ghost btn-sm" onClick={() => { setSessions(sessions.filter((x) => x.id !== s.id)); toast(`Signed out ${s.d}`); }}>Sign out</button>}
              </div>
            ))}
          </>)}
          {tab === "data" && (<>
            <Row title="Download everything" sub="Ledger, statements, receipts and documents in open formats. Available on every plan.">
              <button className="btn btn-primary btn-sm" disabled={exporting !== null} onClick={() => doExport()}>{exporting !== null ? <><Loader2 className="animate-spin" /> {exporting}%</> : <><Download /> Download everything</>}</button>
            </Row>
            {exporting !== null && <div style={{ height: 6, borderRadius: 6, background: "var(--bg-2)", overflow: "hidden", margin: "8px 0" }}><div style={{ height: "100%", width: `${exporting}%`, background: "var(--green-600)", transition: "width .18s" }} /></div>}
            <Row title="Data residency" sub="Stored in Supabase Canada Central (Montréal)"><span className="badge badge-human"><CheckCircle2 /> Canada</span></Row>
            <div style={{ marginTop: 18, padding: 16, borderRadius: 14, border: "1px solid #f5c2bd", background: "var(--red-100)", display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
              <AlertTriangle color="var(--red)" />
              <div style={{ flex: "1 1 240px" }}><div className="small" style={{ fontWeight: 700, color: "var(--red)" }}>Close account</div><div className="xs" style={{ color: "#7a1a12" }}>We'll create a final export first. Records are kept for the legally required period, then deleted.</div></div>
              <button className="btn btn-danger btn-sm" onClick={() => setCloseOpen(true)}>Close account…</button>
            </div>
          </>)}
        </div>
      </div>

      <Modal open={invite.open} onClose={() => setInvite({ ...invite, open: false })} title="Invite someone" footer={<><button className="btn btn-ghost" onClick={() => setInvite({ ...invite, open: false })}>Cancel</button><button className="btn btn-primary" disabled={!/\S+@\S+\.\S+/.test(invite.email)} onClick={() => { setUsers([...users, { n: invite.email.split("@")[0], e: invite.email, r: invite.role }]); setInvite({ open: false, email: "", role: "Viewer" }); toast(`Invite sent to ${invite.email}`); }}>Send invite</button></>}>
        <div style={{ display: "grid", gap: 12 }}>
          <Field label="Email"><input className="input" type="email" value={invite.email} onChange={(e) => setInvite({ ...invite, email: e.target.value })} placeholder="name@business.com" autoFocus /></Field>
          <Field label="Role"><select className="input" value={invite.role} onChange={(e) => setInvite({ ...invite, role: e.target.value })}><option>Manager</option><option>Viewer</option><option>Uploader</option></select></Field>
          <div className="xs muted">They'll set up 2-step login on first sign-in.</div>
        </div>
      </Modal>
      <Modal open={!!removeUser} onClose={() => setRemoveUser(null)} title="Remove access?" sub={removeUser ?? ""} footer={<><button className="btn btn-ghost" onClick={() => setRemoveUser(null)}>Cancel</button><button className="btn btn-danger" onClick={() => { setUsers(users.filter((u) => u.e !== removeUser)); toast("Access removed immediately"); setRemoveUser(null); }}>Remove</button></>}>
        <div className="small">They'll be signed out everywhere right away. Their past activity stays in the audit log.</div>
      </Modal>
      <Modal open={twoFAWarn} onClose={() => setTwoFAWarn(false)} title="Turn off 2-step login?" footer={<><button className="btn btn-primary" onClick={() => setTwoFAWarn(false)}>Keep it on</button><button className="btn btn-ghost" onClick={() => { setTwoFA(false); setTwoFAWarn(false); toast("2-step turned off for 24 hours. You'll be asked to re-enable it.", "error"); }}>Turn off for 24 h</button></>}>
        <div className="small">2-step login protects your financial data and is required for all METZ users. It can only be paused temporarily, for example while changing phones.</div>
      </Modal>
      <Modal open={closeOpen} onClose={() => setCloseOpen(false)} title="Close your METZ account" sub="This can't be undone."
        footer={<><button className="btn btn-ghost" onClick={() => setCloseOpen(false)}>Cancel</button><button className="btn btn-danger" disabled={confirmName !== biz.name || exporting !== null} onClick={() => doExport(() => { setCloseOpen(false); setConfirmName(""); toast("Final export created. Account closure scheduled (demo, nothing changed).", "error"); })}>{exporting !== null ? <><Loader2 className="animate-spin" /> Exporting {exporting}%</> : "Export & close account"}</button></>}>
        <div style={{ display: "grid", gap: 12 }}>
          <ul className="small" style={{ margin: 0, paddingLeft: 18, display: "grid", gap: 4 }}><li>A final export of everything is created and emailed to you.</li><li>Your bookkeeper and all users lose access.</li><li>Records are retained for 7 years for CRA/IRS, then deleted.</li></ul>
          <Field label={`Type "${biz.name}" to confirm`}><input className="input" value={confirmName} onChange={(e) => setConfirmName(e.target.value)} /></Field>
        </div>
      </Modal>
    </AppShell>
  );
}
