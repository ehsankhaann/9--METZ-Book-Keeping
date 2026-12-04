import { useState } from "react";
import { Upload, CheckCircle2, AlertTriangle, Landmark, CreditCard, FileUp, Loader2, CalendarClock } from "lucide-react";
import { Modal, useMoney } from "../../components/ui";
import { drill } from "../../components/Drill";
import { toast, useBusiness, formatDate } from "../../app";
import { useLedger, balanceAt, accountActivity, displayName, accountMap, TODAY, addDays } from "../../ledger";
import { acctUi, useAcctUi } from "./state";

const BANKS = [
  { code: "1000", icon: Landmark, inst: "RBC" },
  { code: "1010", icon: Landmark, inst: "TD" },
  { code: "2100", icon: CreditCard, inst: "RBC Visa" },
];

export default function Reconciliation() {
  const s = useLedger();
  const ui = useAcctUi();
  const biz = useBusiness();
  const money = useMoney();
  const map = accountMap(s);
  const [upload, setUpload] = useState<string | null>(null);
  const [file, setFile] = useState<string>("");
  const [progress, setProgress] = useState<number | null>(null);
  const rbcMissing = !ui.uploaded["1000-2026-11"];

  const doUpload = () => {
    setProgress(0);
    const id = setInterval(() => setProgress((p) => {
      if (p === null) return null;
      if (p >= 100) {
        clearInterval(id);
        acctUi.set((u) => ({ uploaded: { ...u.uploaded, [`${upload}-2026-11`]: true } }));
        toast("Statement uploaded. AI matched 100% of lines.", "ai");
        setTimeout(() => { setUpload(null); setProgress(null); setFile(""); }, 300);
        return 100;
      }
      return p + 20;
    }), 220);
  };

  return (
    <div style={{ display: "grid", gap: 14 }}>
      {rbcMissing && (
        <div className="card fade-rise" style={{ padding: 16, display: "flex", gap: 14, alignItems: "center", flexWrap: "wrap", borderColor: "#f1d39a", background: "var(--amber-100)" }}>
          <div className="icon-tile" style={{ background: "#fff", color: "var(--amber)" }}><CalendarClock /></div>
          <div style={{ flex: "1 1 240px" }}>
            <div style={{ fontWeight: 700, color: "#7a4f0e" }}>Missing statement: November {biz.country === "CA" ? "RBC" : "Chase"}</div>
            <div className="small" style={{ color: "#8a5d17" }}>We need the November statement for {displayName(map["1000"], biz.country)} to reconcile and close the month.</div>
          </div>
          <button className="btn btn-dark btn-sm" onClick={() => setUpload("1000")}><Upload /> Upload now</button>
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-3">
        {BANKS.map(({ code, icon: I }) => {
          const done = !!ui.uploaded[`${code}-2026-11`];
          const start = done ? "2026-11-01" : "2026-10-01";
          const end = done ? TODAY : "2026-10-31";
          const opening = balanceAt(s, code, addDays(start, -1));
          const lines = accountActivity(s, code, start, end);
          const sumLines = lines.reduce((t, l) => t + l.amt, 0);
          const closing = balanceAt(s, code, end);
          const ties = Math.abs(opening + sumLines - closing) < 0.01;
          const toReview = lines.filter((l) => l.t.status === "AI-sorted" || l.t.status === "Needs review").length;
          return (
            <div key={code} className="card fade-rise" style={{ display: "flex", flexDirection: "column" }}>
              <div style={{ padding: 18, display: "flex", gap: 12, alignItems: "center" }}>
                <div className="icon-tile"><I /></div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 650 }} className="truncate">{displayName(map[code], biz.country)}</div>
                  <div className="xs muted">{done ? `Reconciled through ${formatDate(TODAY)}` : "Reconciled through Oct 31, 2026"}</div>
                </div>
                {done ? <span className="badge badge-human"><CheckCircle2 /> Tied out</span> : <span className="badge badge-draft badge-dot">Nov pending</span>}
              </div>
              {!done && <div className="xs" style={{ margin: "0 18px 8px", padding: "8px 10px", borderRadius: 10, background: "var(--amber-100)", color: "#6b4508", fontWeight: 600 }}>No November statement uploaded yet. We'll remind you. Showing October's tie-out.</div>}
              <div style={{ margin: "0 18px", padding: 14, borderRadius: 12, background: "var(--bg)", border: "1px solid var(--line-2)", display: "grid", gap: 6 }}>
                <div className="xs muted" style={{ fontWeight: 600, textTransform: "uppercase", letterSpacing: ".08em" }}>Statement tie-out · {done ? "Nov 2026" : "Oct 2026"}</div>
                <Row label="Opening balance" v={money(opening, true)} />
                <Row label={`+ ${lines.length} statement lines`} v={<button className="num-btn" onClick={() => drill.account(code, start, end, `Statement lines · ${done ? "Nov" : "Oct"}`)}>{money(sumLines, true)}</button>} />
                <div style={{ borderTop: "1px dashed var(--line)", margin: "2px 0" }} />
                <Row label="= Closing balance" v={<strong>{money(closing, true)}</strong>} />
                <div className="xs" style={{ display: "flex", alignItems: "center", gap: 6, fontWeight: 650, color: ties ? "var(--green-700)" : "var(--red)", marginTop: 2 }}>
                  {ties ? <CheckCircle2 size={14} /> : <AlertTriangle size={14} />} {ties ? `Matches ${done ? "statement" : "October statement"} ✓` : "Difference found"}
                </div>
              </div>
              <div className="card-foot" style={{ paddingTop: 14 }}>
                <span className="xs muted">{toReview ? `${toReview} lines to review` : "All lines reviewed"}</span>
                <button className="btn btn-secondary btn-sm" onClick={() => setUpload(code)}><Upload /> Upload statement</button>
              </div>
            </div>
          );
        })}
      </div>

      <Modal open={!!upload} onClose={() => { if (progress === null) setUpload(null); }} title="Upload statement" sub={upload ? `${displayName(map[upload], biz.country)} · November 2026` : ""}
        footer={<><button className="btn btn-ghost" onClick={() => setUpload(null)} disabled={progress !== null}>Cancel</button><button className="btn btn-primary" disabled={progress !== null} onClick={doUpload}>{progress !== null ? <><Loader2 className="animate-spin" /> Reading… {progress}%</> : "Upload & reconcile"}</button></>}>
        <label style={{ display: "grid", placeItems: "center", gap: 8, padding: 28, border: "2px dashed var(--line)", borderRadius: 14, background: "var(--bg)", cursor: "pointer", textAlign: "center" }}>
          <FileUp size={28} color="var(--green-600)" />
          <div style={{ fontWeight: 600 }}>{file || "Drop a PDF or CSV statement, or click to browse"}</div>
          <div className="xs muted">We'll read it and match every line to your books</div>
          <input type="file" accept=".pdf,.csv,.ofx,.qbo" style={{ display: "none" }} onChange={(e) => setFile(e.target.files?.[0]?.name ?? "")} />
        </label>
        {!file && <button className="btn btn-ghost btn-sm" style={{ marginTop: 10 }} onClick={() => setFile("rbc-chequing-2026-11.pdf")}>Use sample file</button>}
        {progress !== null && <div style={{ height: 6, borderRadius: 6, background: "var(--bg-2)", marginTop: 14, overflow: "hidden" }}><div style={{ height: "100%", width: `${progress}%`, background: "var(--green-600)", transition: "width .2s" }} /></div>}
      </Modal>
    </div>
  );
}
function Row({ label, v }: { label: string; v: React.ReactNode }) {
  return <div className="small" style={{ display: "flex", justifyContent: "space-between", gap: 8 }}><span className="muted">{label}</span><span className="num">{v}</span></div>;
}
