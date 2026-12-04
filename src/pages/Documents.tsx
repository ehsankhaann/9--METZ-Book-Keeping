import { useState } from "react";
import { LayoutGrid, List, Search, Share2, Link2, Copy, Clock, CheckCircle2, Circle, Upload, Download, Eye, ClipboardList, ShieldCheck, ArrowRight } from "lucide-react";
import AppShell from "../shell/AppShell";
import { Modal, Field, Menu } from "../components/ui";
import { PageHeader } from "../components/ops";
import { FileIcon } from "./Upload";
import { navigate, toast, formatDate } from "../app";
import { files, type FileType, type SourceFile } from "../hub";
import { loadOnboard, buildChecklist, saveOnboard } from "../onboard";

export default function Documents() {
  const lib = files.use();
  const [view, setView] = useState<"grid" | "list">("grid");
  const [type, setType] = useState<FileType | "All">("All");
  const [q, setQ] = useState("");
  const [share, setShare] = useState<SourceFile | null>(null);
  const [expiry, setExpiry] = useState("7 days");
  const [link, setLink] = useState("");
  const [preview, setPreview] = useState<SourceFile | null>(null);
  const [ob, setOb] = useState(loadOnboard());
  const checklist = buildChecklist(ob.data);
  const received = new Set(ob.data.received);
  const rows = lib.filter((f) => (type === "All" || f.type === type) && f.name.toLowerCase().includes(q.toLowerCase()));

  const genLink = () => setLink(`https://files.metz.app/s/${Math.random().toString(36).slice(2, 10)}?exp=${expiry.replace(" ", "")}`);
  const markReceived = (doc: string) => {
    const data = { ...ob.data, received: received.has(doc) ? ob.data.received.filter((d) => d !== doc) : [...ob.data.received, doc] };
    saveOnboard(ob.step, data, ob.done); setOb({ ...ob, data });
    toast(received.has(doc) ? `${doc} marked missing` : `${doc} received`);
  };
  const actions = (f: SourceFile) => [
    { label: "Preview", icon: <Eye />, onClick: () => setPreview(f) },
    { label: "Share (expiring link)", icon: <Share2 />, onClick: () => { setShare(f); setLink(""); } },
    { label: "Download", icon: <Download />, onClick: () => toast(`Downloading ${f.name} (demo)`) },
  ];

  return (
    <AppShell title="Documents">
      <div style={{ display: "grid", gap: 16, maxWidth: 1280 }}>
        <PageHeader title="Documents" sub={<>{lib.length} files · encrypted · stored in Canada</>} right={<button className="btn btn-primary btn-sm" onClick={() => navigate("upload.html")}><Upload /> Upload</button>} />
        <div className="grid gap-4 xl:grid-cols-[1fr_340px]">
          <div style={{ display: "grid", gap: 12, alignContent: "start" }}>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
              <div className="input-icon" style={{ flex: "1 1 200px", maxWidth: 300 }}><Search /><input className="input input-sm" style={{ paddingLeft: 36 }} placeholder="Search documents" value={q} onChange={(e) => setQ(e.target.value)} /></div>
              {(["All", "PDF", "CSV", "XLSX", "IMG"] as const).map((t) => <button key={t} className={`chip ${type === t ? "active" : ""}`} onClick={() => setType(t)}>{t}</button>)}
              <div className="segmented" style={{ marginLeft: "auto" }}><button className={view === "grid" ? "active" : ""} onClick={() => setView("grid")} aria-label="Grid"><LayoutGrid size={15} /></button><button className={view === "list" ? "active" : ""} onClick={() => setView("list")} aria-label="List"><List size={15} /></button></div>
            </div>
            {view === "grid" ? (
              <div className="grid gap-3 grid-cols-2 sm:grid-cols-3 lg:grid-cols-4">
                {rows.map((f, i) => (
                  <div key={f.id} className="card card-hover fade-rise" style={{ padding: 14, display: "grid", gap: 10, animationDelay: `${i * 30}ms` }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                      <FileIcon type={f.type} size={20} />
                      <Menu width={200} trigger={(t) => <button className="icon-btn" style={{ width: 28, height: 28 }} onClick={t} aria-label="File actions"><Share2 size={14} /></button>} items={actions(f)} />
                    </div>
                    <button onClick={() => setPreview(f)} style={{ border: 0, background: "none", padding: 0, textAlign: "left" }}>
                      <div className="small" style={{ fontWeight: 650, wordBreak: "break-all", lineHeight: 1.3 }}>{f.name}</div>
                      <div className="xs muted" style={{ marginTop: 4 }}>{f.source} · {formatDate(f.date).replace(", 2026", "")}</div>
                    </button>
                    <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                      <span className="badge badge-neutral"><Link2 /> {f.entries} linked</span>
                      {f.drive && <span className="badge badge-info">Drive</span>}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="table-wrap h-scroll">
                <table className="table stack-sm" style={{ minWidth: 640 }}>
                  <thead><tr><th>Name</th><th>Type</th><th>Source</th><th>Date</th><th className="num">Linked</th><th /></tr></thead>
                  <tbody>{rows.map((f) => (
                    <tr key={f.id}>
                      <td><div style={{ display: "flex", gap: 10, alignItems: "center" }}><FileIcon type={f.type} size={15} /><span className="small" style={{ fontWeight: 600 }}>{f.name}</span></div></td>
                      <td><span className="badge badge-neutral">{f.type}</span></td><td className="small">{f.source}</td><td className="small">{formatDate(f.date).replace(", 2026", "")}</td>
                      <td className="num">{f.entries}</td>
                      <td><button className="btn btn-ghost btn-sm" onClick={() => { setShare(f); setLink(""); }}><Share2 /> Share</button></td>
                    </tr>
                  ))}</tbody>
                </table>
              </div>
            )}
            {!rows.length && <div className="card card-pad small muted" style={{ textAlign: "center" }}>No documents match.</div>}
          </div>

          <div className="card" style={{ padding: 16, alignSelf: "start", display: "grid", gap: 10 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}><ClipboardList size={17} /><span style={{ fontWeight: 700, flex: 1 }}>Document checklist</span><span className="badge badge-human">{checklist.filter((c) => received.has(c.doc)).length}/{checklist.length}</span></div>
            <div className="xs muted">Generated from your onboarding answers.</div>
            <div style={{ height: 6, borderRadius: 6, background: "var(--bg-2)", overflow: "hidden" }}><div style={{ height: "100%", width: `${(checklist.filter((c) => received.has(c.doc)).length / checklist.length) * 100}%`, background: "var(--green-600)", transition: "width .3s" }} /></div>
            <div style={{ display: "grid" }}>
              {checklist.map((c) => {
                const ok = received.has(c.doc);
                return (
                  <div key={c.doc} style={{ display: "flex", gap: 10, alignItems: "flex-start", padding: "8px 0", borderBottom: "1px solid var(--line-2)" }}>
                    <button onClick={() => markReceived(c.doc)} style={{ border: 0, background: "none", padding: 0, marginTop: 1 }} aria-label={`Toggle ${c.doc}`}>{ok ? <CheckCircle2 size={18} color="var(--green-600)" /> : <Circle size={18} color="var(--subtle)" />}</button>
                    <div style={{ flex: 1, minWidth: 0 }}><div className="small" style={{ fontWeight: 600, color: ok ? "var(--muted)" : undefined }}>{c.doc}</div><div className="xs muted">{c.why}</div></div>
                    {!ok && <button className="btn btn-ghost btn-sm" style={{ height: 26, padding: "0 8px" }} onClick={() => navigate("upload.html")}><Upload size={13} /></button>}
                  </div>
                );
              })}
            </div>
            <button className="link small" style={{ border: 0, background: "none", justifySelf: "start" }} onClick={() => navigate("onboarding.html")}>Edit onboarding answers <ArrowRight size={14} /></button>
          </div>
        </div>
      </div>

      <Modal open={!!share} onClose={() => setShare(null)} title="Share with an expiring link" sub={share?.name}
        footer={<><button className="btn btn-ghost" onClick={() => setShare(null)}>Close</button><button className="btn btn-primary" onClick={genLink}><Link2 /> {link ? "Regenerate" : "Create link"}</button></>}>
        <div style={{ display: "grid", gap: 12 }}>
          <Field label="Link expires after">
            <div className="segmented">{["24 hours", "7 days", "30 days"].map((e) => <button key={e} className={expiry === e ? "active" : ""} onClick={() => { setExpiry(e); setLink(""); }}>{e}</button>)}</div>
          </Field>
          {link && (
            <div className="fade-rise" style={{ display: "grid", gap: 8 }}>
              <div style={{ display: "flex", gap: 6 }}>
                <code className="small" style={{ flex: 1, padding: "8px 10px", borderRadius: 10, background: "var(--bg)", border: "1px solid var(--line)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{link}</code>
                <button className="btn btn-secondary btn-sm" style={{ height: 38 }} onClick={() => { navigator.clipboard?.writeText(link).catch(() => {}); toast("Link copied"); }}><Copy /> Copy</button>
              </div>
              <div className="xs muted" style={{ display: "flex", gap: 6, alignItems: "center" }}><Clock size={12} /> Expires in {expiry} · view-only · every open is audit-logged</div>
            </div>
          )}
          <div className="xs muted" style={{ display: "flex", gap: 6 }}><ShieldCheck size={13} /> Links are signed and stop working automatically.</div>
        </div>
      </Modal>
      <Modal open={!!preview} onClose={() => setPreview(null)} title={preview?.name ?? ""} sub={preview ? `${preview.source} · ${preview.size} · uploaded by ${preview.by}` : ""}
        footer={<button className="btn btn-secondary" onClick={() => { const f = preview; setPreview(null); if (f) { setShare(f); setLink(""); } }}><Share2 /> Share</button>}>
        <div style={{ background: "var(--bg-2)", borderRadius: 14, padding: 24, display: "grid", placeItems: "center", minHeight: 220 }}>
          {preview && <div style={{ background: "#fff", width: "100%", maxWidth: 320, padding: 22, borderRadius: 6, boxShadow: "var(--sh-md)", display: "grid", gap: 8 }}>
            <FileIcon type={preview.type} /><div className="small" style={{ fontWeight: 650 }}>{preview.name}</div>
            {[80, 95, 60, 88, 72, 90, 50].map((w, i) => <div key={i} className="skeleton" style={{ height: 8, width: `${w}%` }} />)}
            <div className="xs muted">{preview.entries} entries in your books link to this file.</div>
          </div>}
        </div>
      </Modal>
    </AppShell>
  );
}
