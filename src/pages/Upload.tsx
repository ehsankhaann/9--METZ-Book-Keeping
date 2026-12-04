import { useMemo, useState } from "react";
import { UploadCloud, Camera, Mail, Copy, FileText, FileSpreadsheet, Image as ImageIcon, CheckCircle2, AlertTriangle, Loader2, Save, Bookmark, Search, X, Sparkles, Copy as Dup, Calendar, Rows3, Layers } from "lucide-react";
import AppShell from "../shell/AppShell";
import { useMoney, Field, TableSkeleton } from "../components/ui";
import { PageHeader } from "../components/ops";
import { toast, navigate, formatDate } from "../app";
import { useLedger, accountActivity, balanceAt, TODAY } from "../ledger";
import { files, mappings, threads, EMAIL_IN, type FileType } from "../hub";
import { acctUi } from "./accounting/state";

type Role = "Date" | "Description" | "Reference" | "Money in" | "Money out" | "Balance" | "Ignore";
const ROLES: Role[] = ["Date", "Description", "Reference", "Money in", "Money out", "Balance", "Ignore"];
interface Preview { name: string; type: FileType; headers: string[]; map: Role[]; rows: string[][]; blanks: number; opening: number; closing: number; dupes: number; sheets?: string[]; target: string }

export const FileIcon = ({ type, size = 18 }: { type: FileType; size?: number }) => {
  const m = { PDF: [FileText, "var(--red)", "var(--red-100)"], CSV: [FileSpreadsheet, "var(--green-700)", "var(--green-100)"], XLSX: [FileSpreadsheet, "#1d6f42", "#e2f3e9"], IMG: [ImageIcon, "var(--ai)", "var(--ai-100)"] } as const;
  const [I, c, bg] = m[type];
  return <span style={{ width: size + 18, height: size + 18, borderRadius: 10, display: "grid", placeItems: "center", background: bg, color: c, flexShrink: 0 }}><I size={size} /></span>;
};
const mdy = (iso: string) => `${iso.slice(5, 7)}/${iso.slice(8, 10)}/${iso.slice(0, 4)}`;

export default function Upload() {
  const s = useLedger();
  const money = useMoney();
  const lib = files.use();
  const maps = mappings.use();
  const [phase, setPhase] = useState<"idle" | "uploading" | "preview" | "receipt" | "saved">("idle");
  const [progress, setProgress] = useState(0);
  const [pv, setPv] = useState<Preview | null>(null);
  const [map, setMap] = useState<Role[]>([]);
  const [fmt, setFmt] = useState("MM/DD/YYYY");
  const [sheet, setSheet] = useState("");
  const [mapName, setMapName] = useState("");
  const [drag, setDrag] = useState(false);
  const [q, setQ] = useState("");

  const buildBank = (): Preview => {
    const rows = accountActivity(s, "1000", "2026-11-01", TODAY);
    let bal = balanceAt(s, "1000", "2026-10-31");
    const out = rows.map(({ t, amt }) => { bal += amt; return [mdy(t.date), t.description.toUpperCase().slice(0, 38), amt < 0 ? (-amt).toFixed(2) : "", amt > 0 ? amt.toFixed(2) : "", bal.toFixed(2)]; });
    return { name: "rbc-chequing-nov-2026.csv", type: "CSV", headers: ["Transaction Date", "Description 1", "Withdrawals", "Deposits", "Balance"], map: ["Date", "Description", "Money out", "Money in", "Balance"], rows: out, blanks: 2, opening: balanceAt(s, "1000", "2026-10-31"), closing: balanceAt(s, "1000", TODAY), dupes: out.length, target: "1000" };
  };
  const buildSysco = (): Preview => {
    const sy = s.bills.filter((b) => b.supplier === "Sysco Canada");
    const opening = sy.filter((b) => b.date <= "2026-10-31" && (!b.paid || b.paid > "2026-10-31")).reduce((t, b) => t + b.amount + b.tax, 0);
    const ev: { d: string; ref: string; inn: number; out: number }[] = [];
    sy.forEach((b) => { if (b.date >= "2026-11-01") ev.push({ d: b.date, ref: `INV ${b.id.slice(2)}`, inn: b.amount + b.tax, out: 0 }); if (b.paid && b.paid >= "2026-11-01") ev.push({ d: b.paid, ref: `PMT ${b.id.slice(2)}`, inn: 0, out: b.amount + b.tax }); });
    ev.sort((a, b) => a.d.localeCompare(b.d));
    let bal = opening;
    const rows = ev.map((e) => { bal += e.inn - e.out; return [mdy(e.d), e.ref, e.inn ? e.inn.toFixed(2) : "", e.out ? e.out.toFixed(2) : "", bal.toFixed(2)]; });
    return { name: "sysco-statement-nov.xlsx", type: "XLSX", headers: ["Date", "Document", "Charges", "Credits/Payments", "Running Balance"], map: ["Date", "Reference", "Money in", "Money out", "Balance"], rows, blanks: 1, opening, closing: bal, dupes: rows.length, sheets: ["Statement", "Summary", "Credits"], target: "2000" };
  };

  const start = (kind: "bank" | "sysco" | "photo", name?: string) => {
    setPhase("uploading"); setProgress(0);
    const id = setInterval(() => setProgress((p) => {
      if (p >= 100) {
        clearInterval(id);
        if (kind === "photo") { setPhase("receipt"); setPv({ name: name ?? "IMG_2044.jpg", type: "IMG", headers: [], map: [], rows: [], blanks: 0, opening: 0, closing: 0, dupes: 0, target: "" }); return 100; }
        const p2 = kind === "bank" ? buildBank() : buildSysco();
        if (name) p2.name = name;
        setPv(p2); setMap(p2.map); setSheet(p2.sheets?.[0] ?? ""); setFmt("MM/DD/YYYY"); setMapName(kind === "bank" ? "RBC chequing CSV" : "Sysco monthly statement"); setPhase("preview");
        return 100;
      }
      return p + 25;
    }), 200);
  };
  const onFile = (f?: File) => {
    if (!f) return;
    const n = f.name.toLowerCase();
    start(n.endsWith(".xlsx") || n.endsWith(".xls") ? "sysco" : /\.(jpe?g|png|heic)$/.test(n) ? "photo" : "bank", f.name);
  };

  const tie = useMemo(() => {
    if (!pv || phase !== "preview") return null;
    const iIn = map.indexOf("Money in"), iOut = map.indexOf("Money out"), iDate = map.indexOf("Date");
    if (iIn < 0 || iOut < 0) return { ok: false, missing: true, inn: 0, out: 0, computed: 0, badDates: 0 };
    const inn = pv.rows.reduce((t, r) => t + (Number(r[iIn]) || 0), 0);
    const out = pv.rows.reduce((t, r) => t + (Number(r[iOut]) || 0), 0);
    const computed = pv.opening + inn - out;
    const badDates = iDate < 0 ? pv.rows.length : fmt === "DD/MM/YYYY" ? pv.rows.filter((r) => Number(r[iDate].slice(3, 5)) > 12).length : fmt === "YYYY-MM-DD" ? pv.rows.length : 0;
    return { ok: Math.abs(computed - pv.closing) < 0.01, missing: false, inn, out, computed, badDates };
  }, [pv, map, fmt, phase]);

  const save = (withMapping: boolean) => {
    if (!pv) return;
    files.set((fs) => [{ id: `f${Date.now()}`, name: pv.name, type: pv.type, source: pv.type === "IMG" ? "Camera" : "Upload", date: TODAY, size: pv.type === "IMG" ? "2.2 MB" : `${Math.max(4, pv.rows.length / 2).toFixed(0)} KB`, entries: pv.type === "IMG" ? 1 : pv.rows.length, drive: true, by: "Priya Shah" }, ...fs]);
    if (pv.target === "1000") {
      acctUi.set((u) => ({ uploaded: { ...u.uploaded, "1000-2026-11": true } }));
      threads.set((ts) => ts.map((t) => t.id === "t2" ? { ...t, request: { ...t.request!, done: true } } : t));
    }
    if (withMapping) mappings.set((m) => [{ name: mapName || pv.name, cols: map.filter((r) => r !== "Ignore"), lastUsed: TODAY, uses: 1 }, ...m.filter((x) => x.name !== mapName)]);
    toast(pv.target === "1000" ? "Statement saved. November RBC is now reconciled ✓" : withMapping ? "Saved, and the mapping is remembered for next time" : "Saved to your books");
    setPhase("saved");
  };

  const reset = () => { setPhase("idle"); setPv(null); };
  const libRows = lib.filter((f) => f.name.toLowerCase().includes(q.toLowerCase()) || f.source.toLowerCase().includes(q.toLowerCase()));

  return (
    <AppShell title="Upload">
      <div style={{ display: "grid", gap: 16, maxWidth: 1280 }}>
        <PageHeader title="Uploads & intake" sub="Every file is previewed before anything is saved to your books." />

        {phase === "idle" && (
          <div className="grid gap-4 lg:grid-cols-[1.6fr_1fr]">
            <label className="card fade-rise" onDragOver={(e) => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)} onDrop={(e) => { e.preventDefault(); setDrag(false); onFile(e.dataTransfer.files[0]); }}
              style={{ display: "grid", placeItems: "center", gap: 10, padding: "48px 20px", textAlign: "center", cursor: "pointer", borderStyle: "dashed", borderWidth: 2, borderColor: drag ? "var(--green-600)" : "var(--line)", background: drag ? "var(--green-50)" : "var(--surface)", transition: "all .2s", transform: drag ? "scale(1.01)" : "none" }}>
              <span style={{ width: 64, height: 64, borderRadius: 20, background: "var(--green-100)", color: "var(--green-700)", display: "grid", placeItems: "center" }}><UploadCloud size={30} /></span>
              <div style={{ fontWeight: 700, fontSize: "1.1rem" }}>Drag & drop statements, receipts or spreadsheets</div>
              <div className="small muted">PDF, CSV, XLSX, JPG, PNG · up to 25 MB · or click to browse</div>
              <input type="file" style={{ display: "none" }} accept=".pdf,.csv,.xlsx,.xls,.jpg,.jpeg,.png,.heic" onChange={(e) => onFile(e.target.files?.[0])} />
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap", justifyContent: "center", marginTop: 6 }} onClick={(e) => e.preventDefault()}>
                <button className="btn btn-secondary btn-sm" onClick={() => start("bank")}>Try: RBC statement (CSV)</button>
                <button className="btn btn-secondary btn-sm" onClick={() => start("sysco")}>Try: Sysco statement (XLSX)</button>
              </div>
            </label>
            <div style={{ display: "grid", gap: 12 }}>
              <label className="card card-hover fade-rise d-1" style={{ padding: 18, display: "flex", gap: 14, alignItems: "center", cursor: "pointer" }}>
                <span style={{ width: 52, height: 52, borderRadius: 16, background: "var(--green-700)", color: "#fff", display: "grid", placeItems: "center", boxShadow: "0 10px 24px -8px rgba(23,87,63,.6)" }}><Camera size={24} /></span>
                <div style={{ flex: 1 }}><div style={{ fontWeight: 650 }}>Take a photo</div><div className="xs muted">Snap a receipt; AI reads vendor, date, total and tax</div></div>
                <input type="file" accept="image/*" capture="environment" style={{ display: "none" }} onChange={(e) => e.target.files?.[0] ? start("photo", e.target.files[0].name) : undefined} />
              </label>
              <button className="btn btn-ghost btn-sm" style={{ justifySelf: "start", marginTop: -6 }} onClick={() => start("photo")}>Use a sample receipt photo</button>
              <div className="card fade-rise d-2" style={{ padding: 18, display: "grid", gap: 10 }}>
                <div style={{ display: "flex", gap: 14, alignItems: "center" }}>
                  <span className="icon-tile" style={{ width: 52, height: 52, borderRadius: 16, background: "var(--ai-100)", color: "var(--ai)" }}><Mail size={22} /></span>
                  <div><div style={{ fontWeight: 650 }}>Forward to your email-in address</div><div className="xs muted">Suppliers can send bills here directly</div></div>
                </div>
                <div style={{ display: "flex", gap: 6 }}>
                  <code className="small" style={{ flex: 1, padding: "8px 10px", borderRadius: 10, background: "var(--bg)", border: "1px solid var(--line)", overflow: "hidden", textOverflow: "ellipsis" }}>{EMAIL_IN}</code>
                  <button className="btn btn-secondary btn-sm" style={{ height: 38 }} onClick={() => { navigator.clipboard?.writeText(EMAIL_IN).catch(() => {}); toast("Email-in address copied"); }}><Copy /> Copy</button>
                </div>
              </div>
            </div>
          </div>
        )}

        {phase === "uploading" && (
          <div className="card fade-in" style={{ padding: 40, display: "grid", placeItems: "center", gap: 12, textAlign: "center" }}>
            <Loader2 size={30} className="animate-spin" color="var(--green-600)" />
            <div style={{ fontWeight: 650 }}>Reading your file…</div>
            <div style={{ width: 280, height: 6, borderRadius: 6, background: "var(--bg-2)", overflow: "hidden" }}><div style={{ height: "100%", width: `${progress}%`, background: "var(--green-600)", transition: "width .2s" }} /></div>
            <div className="xs muted">{progress < 50 ? "Detecting columns and dates" : "Checking totals and duplicates"}</div>
            <div style={{ width: "100%", maxWidth: 640, marginTop: 8, border: "1px solid var(--line)", borderRadius: 12, textAlign: "left" }}><TableSkeleton rows={5} cols={5} /></div>
          </div>
        )}

        {phase === "receipt" && pv && (
          <div className="card fade-rise grid gap-5 md:grid-cols-[220px_1fr]" style={{ padding: 20 }}>
            <div className="receipt-paper" style={{ fontSize: ".72rem" }}>
              <div style={{ textAlign: "center", fontWeight: 700 }}>RESTAURANT DEPOT</div><div style={{ textAlign: "center", opacity: .6 }}>{mdy(TODAY)} 10:14</div>
              <div style={{ borderTop: "1px dashed #c9c4b5", margin: "6px 0" }} />
              {[["Degreaser 4L", 38.99], ["Nitrile gloves L", 54.5], ["Sani-wipes", 24.0]].map(([a, b]) => <div key={a as string} style={{ display: "flex", justifyContent: "space-between" }}><span>{a}</span><span>{(b as number).toFixed(2)}</span></div>)}
              <div style={{ display: "flex", justifyContent: "space-between" }}><span>HST 13%</span><span>15.27</span></div>
              <div style={{ borderTop: "1px dashed #c9c4b5", margin: "6px 0" }} />
              <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 700 }}><span>TOTAL</span><span>132.76</span></div>
            </div>
            <div style={{ display: "grid", gap: 12, alignContent: "start" }}>
              <span className="badge badge-ai" style={{ justifySelf: "start" }}><Sparkles /> AI read this receipt · 97% confidence</span>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Vendor"><input className="input input-sm" defaultValue="Restaurant Depot" /></Field>
                <Field label="Date"><input type="date" className="input input-sm" defaultValue={TODAY} /></Field>
                <Field label="Total"><input className="input input-sm num" defaultValue="132.76" /></Field>
                <Field label="HST"><input className="input input-sm num" defaultValue="15.27" /></Field>
                <Field label="Category"><select className="input input-sm" defaultValue="7090"><option value="7090">7090 · Smallwares & supplies</option><option value="7040">7040 · Repairs & maintenance</option><option value="5000">5000 · Food purchases</option></select></Field>
                <Field label="Paid with"><select className="input input-sm"><option>RBC Avion Visa</option><option>RBC Chequing</option><option>Petty cash</option></select></Field>
              </div>
              <div className="ai-banner human small"><CheckCircle2 size={16} /> Matches a card charge of $132.76 on Nov 25. It will be linked, not duplicated.</div>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}><button className="btn btn-primary" onClick={() => save(false)}><Save /> Save</button><button className="btn btn-ghost" onClick={reset}><X /> Cancel</button></div>
            </div>
          </div>
        )}

        {phase === "preview" && pv && tie && (
          <div className="grid gap-4 xl:grid-cols-[1fr_340px] fade-rise">
            <div className="card" style={{ overflow: "hidden" }}>
              <div style={{ padding: "14px 16px", display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap", borderBottom: "1px solid var(--line)" }}>
                <FileIcon type={pv.type} />
                <div style={{ flex: 1, minWidth: 0 }}><div className="truncate" style={{ fontWeight: 700 }}>{pv.name}</div><div className="xs muted">Preview: nothing is saved yet</div></div>
                {pv.sheets && (
                  <label className="small" style={{ display: "flex", alignItems: "center", gap: 6 }}><Layers size={15} /> Sheet
                    <select className="input input-sm" style={{ width: 140 }} value={sheet} onChange={(e) => { setSheet(e.target.value); if (e.target.value !== "Statement") toast(`"${e.target.value}" has no transaction rows. Switch back to "Statement".`, "error"); }}>{pv.sheets.map((x) => <option key={x}>{x}</option>)}</select>
                  </label>
                )}
                <button className="btn btn-ghost btn-sm" onClick={reset}><X /> Cancel</button>
              </div>
              <div className="h-scroll" style={{ maxHeight: 460, overflowY: "auto", opacity: sheet && sheet !== "Statement" ? 0.3 : 1 }}>
                <table className="table" style={{ minWidth: 720, fontSize: ".82rem" }}>
                  <thead style={{ position: "sticky", top: 0, zIndex: 2 }}>
                    <tr>{pv.headers.map((h, i) => (
                      <th key={h} style={{ background: map[i] === "Ignore" ? "var(--bg-2)" : "var(--green-50)", textTransform: "none", letterSpacing: 0 }}>
                        <div className="xs muted" style={{ fontWeight: 500 }}>{h}</div>
                        <select className="input input-sm" style={{ height: 30, marginTop: 4, fontWeight: 650, fontSize: 12 }} value={map[i]} onChange={(e) => setMap(map.map((r, j) => j === i ? e.target.value as Role : r))}>{ROLES.map((r) => <option key={r}>{r}</option>)}</select>
                      </th>
                    ))}</tr>
                  </thead>
                  <tbody>
                    {pv.rows.map((r, i) => (
                      <tr key={i}>{r.map((c, j) => <td key={j} className={j >= 2 && j <= 4 ? "num" : ""} style={{ opacity: map[j] === "Ignore" ? 0.35 : 1, color: map[j] === "Date" && tie.badDates && fmt === "DD/MM/YYYY" && Number(c.slice(3, 5)) > 12 ? "var(--red)" : undefined }}>{c}</td>)}</tr>
                    ))}
                    {Array.from({ length: pv.blanks }, (_, i) => <tr key={`b${i}`} style={{ background: "repeating-linear-gradient(135deg,#faf8f3,#faf8f3 6px,#fff 6px,#fff 12px)" }}><td colSpan={pv.headers.length} className="xs muted">Blank row, set aside (not imported)</td></tr>)}
                  </tbody>
                </table>
              </div>
            </div>

            <div style={{ display: "grid", gap: 12, alignContent: "start" }}>
              <div className="card" style={{ padding: 16, display: "grid", gap: 10 }}>
                <div style={{ fontWeight: 700, display: "flex", gap: 8, alignItems: "center" }}><Sparkles size={16} color="var(--ai)" /> Detection</div>
                <div className="small" style={{ display: "flex", justifyContent: "space-between" }}><span className="muted"><Rows3 size={13} style={{ display: "inline" }} /> Rows found</span><strong>{pv.rows.length}</strong></div>
                <div className="small" style={{ display: "flex", justifyContent: "space-between" }}><span className="muted">Blank rows set aside</span><strong>{pv.blanks}</strong></div>
                <div className="small" style={{ display: "flex", justifyContent: "space-between" }}><span className="muted">Money in</span><span className="num">{money(tie.inn, true)}</span></div>
                <div className="small" style={{ display: "flex", justifyContent: "space-between" }}><span className="muted">Money out</span><span className="num">{money(tie.out, true)}</span></div>
                <Field label="Date format" hint={tie.badDates ? <span style={{ color: "var(--red)" }}>{tie.badDates} rows can't be read in this format</span> : <span style={{ color: "var(--green-700)" }}>✓ {pv.rows.length}/{pv.rows.length} dates parsed (detected MM/DD/YYYY)</span>}>
                  <select className="input input-sm" value={fmt} onChange={(e) => setFmt(e.target.value)}><option>MM/DD/YYYY</option><option>DD/MM/YYYY</option><option>YYYY-MM-DD</option></select>
                </Field>
              </div>

              <div className="card" style={{ padding: 16, display: "grid", gap: 6, borderColor: tie.ok ? "var(--green-200)" : "#f5c2bd" }}>
                <div className="xs muted" style={{ fontWeight: 700, textTransform: "uppercase", letterSpacing: ".08em" }}>Statement tie-out</div>
                {tie.missing ? <div className="small" style={{ color: "var(--red)" }}>Map one column to "Money in" and one to "Money out".</div> : (
                  <>
                    <div className="small" style={{ display: "flex", justifyContent: "space-between" }}><span className="muted">Opening balance</span><span className="num">{money(pv.opening, true)}</span></div>
                    <div className="small" style={{ display: "flex", justifyContent: "space-between" }}><span className="muted">+ in − out ({pv.rows.length} rows)</span><span className="num">{money(tie.inn - tie.out, true)}</span></div>
                    <div className="small" style={{ display: "flex", justifyContent: "space-between", borderTop: "1px dashed var(--line)", paddingTop: 6 }}><span className="muted">= Calculated closing</span><strong className="num">{money(tie.computed, true)}</strong></div>
                    <div className="small" style={{ display: "flex", justifyContent: "space-between" }}><span className="muted">Statement closing</span><span className="num">{money(pv.closing, true)}</span></div>
                    <div className={`balance-pill ${tie.ok ? "" : "bad"}`} style={{ justifySelf: "start", marginTop: 4 }}>{tie.ok ? <><CheckCircle2 size={14} /> Rows add up ✓</> : <><AlertTriangle size={14} /> Off by {money(Math.abs(tie.computed - pv.closing), true)}. Check column mapping.</>}</div>
                  </>
                )}
              </div>

              <div className="ai-banner human small" style={{ alignItems: "flex-start" }}><Dup size={16} style={{ flexShrink: 0, marginTop: 2 }} /><span><strong>Duplicate check:</strong> {pv.dupes} of {pv.rows.length} rows already exist from your {pv.type === "CSV" ? "bank feed" : "supplier bills"}. They'll be linked to this file, not added twice.</span></div>

              <div className="card" style={{ padding: 16, display: "grid", gap: 10 }}>
                <Field label="Mapping name"><input className="input input-sm" value={mapName} onChange={(e) => setMapName(e.target.value)} /></Field>
                <div style={{ display: "grid", gap: 8 }}>
                  <button className="btn btn-primary" disabled={!tie.ok || tie.badDates > 0 || (!!sheet && sheet !== "Statement")} onClick={() => save(false)}><Save /> Save</button>
                  <button className="btn btn-secondary" disabled={!tie.ok || tie.badDates > 0 || (!!sheet && sheet !== "Statement")} onClick={() => save(true)}><Bookmark /> Save mapping for next time</button>
                </div>
                {(!tie.ok || tie.badDates > 0) && <div className="xs" style={{ color: "var(--red)" }}>Fix the issues above before saving.</div>}
              </div>
            </div>
          </div>
        )}

        {phase === "saved" && pv && (
          <div className="card fade-rise" style={{ padding: 28, textAlign: "center", display: "grid", gap: 10, justifyItems: "center" }}>
            <div className="icon-tile" style={{ width: 56, height: 56, borderRadius: 18 }}><CheckCircle2 size={26} /></div>
            <div style={{ fontWeight: 700, fontSize: "1.1rem" }}>{pv.name} saved</div>
            <div className="small muted">{pv.type === "IMG" ? "Receipt linked to its card charge." : `${pv.rows.length} rows linked · original file kept in your source library.`}</div>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", justifyContent: "center" }}>
              <button className="btn btn-primary" onClick={reset}><UploadCloud /> Upload another</button>
              {pv.target === "1000" && <button className="btn btn-secondary" onClick={() => navigate("accounting.html?tab=reconciliation")}>View reconciliation</button>}
            </div>
          </div>
        )}

        <div className="grid gap-4 lg:grid-cols-[300px_1fr]">
          <div className="card" style={{ padding: 16, alignSelf: "start" }}>
            <div style={{ fontWeight: 700, display: "flex", gap: 8, alignItems: "center" }}><Bookmark size={16} /> Saved mappings</div>
            <div style={{ display: "grid", gap: 8, marginTop: 12 }}>
              {maps.map((m) => (
                <div key={m.name} className="card-muted fade-in" style={{ padding: "10px 12px" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}><span className="small" style={{ fontWeight: 600 }}>{m.name}</span><button className="icon-btn" style={{ width: 24, height: 24 }} aria-label="Delete mapping" onClick={() => { mappings.set((x) => x.filter((y) => y.name !== m.name)); toast("Mapping removed"); }}><X size={13} /></button></div>
                  <div className="xs muted">{m.cols.join(" · ")}</div>
                  <div className="xs muted"><Calendar size={11} style={{ display: "inline" }} /> Used {m.uses}× · last {formatDate(m.lastUsed).replace(", 2026", "")}</div>
                </div>
              ))}
            </div>
          </div>
          <div className="card" style={{ overflow: "hidden" }}>
            <div style={{ padding: "14px 16px", display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap", borderBottom: "1px solid var(--line)" }}>
              <div style={{ fontWeight: 700, flex: 1 }}>Source library <span className="xs muted" style={{ fontWeight: 500 }}>· every original file, kept forever</span></div>
              <div className="input-icon" style={{ width: 240 }}><Search /><input className="input input-sm" style={{ paddingLeft: 36 }} placeholder="Search files" value={q} onChange={(e) => setQ(e.target.value)} /></div>
            </div>
            <div className="h-scroll">
              <table className="table stack-sm" style={{ minWidth: 680 }}>
                <thead><tr><th>File</th><th>Source</th><th>Date</th><th className="num">Entries</th><th>Copy to Google Drive</th></tr></thead>
                <tbody>{libRows.map((f) => (
                  <tr key={f.id}>
                    <td><div style={{ display: "flex", gap: 10, alignItems: "center" }}><FileIcon type={f.type} size={15} /><div style={{ minWidth: 0 }}><div className="small truncate" style={{ fontWeight: 600, maxWidth: 260 }}>{f.name}</div><div className="xs muted">{f.size} · {f.by}</div></div></div></td>
                    <td><span className="badge badge-neutral">{f.source}</span></td>
                    <td className="small">{formatDate(f.date).replace(", 2026", "")}</td>
                    <td className="num">{f.entries ? <button className="num-btn link" onClick={() => navigate("accounting.html?tab=transactions")}>{f.entries} →</button> : <span className="muted">—</span>}</td>
                    <td><button className={`switch ${f.drive ? "on" : ""}`} aria-label="Copy to Google Drive" onClick={() => { files.set((fs) => fs.map((x) => x.id === f.id ? { ...x, drive: !x.drive } : x)); toast(f.drive ? "Removed from Google Drive sync" : "Copying to Google Drive › METZ › 2026"); }} /></td>
                  </tr>
                ))}</tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
