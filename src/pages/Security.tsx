import { MapPin, Globe2, Lock, Database, Smartphone, ScrollText, UserX, Link2, Download, FileSearch, ArrowRight, CheckCircle2, ShieldCheck } from "lucide-react";
import PublicLayout from "../components/PublicLayout";
import { href } from "../app";

const CARDS = [
  { icon: MapPin, t: "Data stored in Canada", d: "Your books, documents and backups live in Supabase Canada Central (Montréal). Canadian residency by default, for Ontario and Indiana clients alike.", tag: "Residency" },
  { icon: Globe2, t: "US processing, disclosed", d: "Some AI and OCR processing runs with US-based providers under strict data-processing agreements. Nothing is used to train third-party models.", tag: "Transparency" },
  { icon: Lock, t: "Encrypted at rest and in transit", d: "AES-256 encryption at rest and TLS 1.2+ for every connection, including uploads from your phone.", tag: "Encryption" },
  { icon: Database, t: "Database-enforced separation", d: "Row-level security (RLS) in the database itself means one business can never see another's data, even if application code has a bug.", tag: "RLS" },
  { icon: Smartphone, t: "2-step login for all users", d: "Every owner, bookkeeper and admin signs in with a second factor. No exceptions, no opt-outs.", tag: "2FA" },
  { icon: ScrollText, t: "Audit logs", d: "Every change to your ledger records who made it, when, and whether it was AI or human, viewable by you anytime.", tag: "Accountability" },
  { icon: UserX, t: "No SINs or SSNs stored", d: "We never ask for or store Social Insurance or Social Security numbers. Payroll identifiers stay with your payroll provider.", tag: "Minimization" },
  { icon: Link2, t: "Expiring file links", d: "Shared documents use signed links that expire automatically, so a forwarded email doesn't become a permanent leak.", tag: "Sharing" },
  { icon: Download, t: "Export promise", d: "Download everything, on any plan, including Free: ledger, statements, receipts and documents in open formats.", tag: "Ownership" },
];

export default function Security() {
  return (
    <PublicLayout>
      <section style={{ position: "relative", overflow: "hidden", background: "var(--green-950)", color: "#fff" }}>
        <div style={{ position: "absolute", inset: 0, background: "radial-gradient(700px 360px at 80% 0%, rgba(42,138,99,.35), transparent 60%)" }} />
        <div className="container" style={{ position: "relative", padding: "96px 24px 88px", display: "grid", gap: 40 }}>
          <div style={{ maxWidth: 720 }}>
            <span className="eyebrow fade-rise" style={{ color: "#8fd3b1" }}><ShieldCheck size={14} /> Security & privacy</span>
            <h1 className="h1 fade-rise d-1" style={{ margin: "14px 0 18px", color: "#fff" }}>Your books are always yours.</h1>
            <p className="lead fade-rise d-2" style={{ color: "rgba(255,255,255,.75)", margin: 0 }}>
              Financial data is personal. We built METZ so your data is stored in Canada, locked down by the database itself, and exportable whenever you want it.
            </p>
          </div>
          <div className="fade-rise d-3" style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            {["Stored in Canada", "AES-256 at rest", "TLS in transit", "Mandatory 2FA", "Row-level security"].map((t) => (
              <span key={t} className="badge" style={{ background: "rgba(255,255,255,.08)", color: "#fff", borderColor: "rgba(255,255,255,.15)", height: 30, padding: "0 12px", fontSize: 12 }}>
                <CheckCircle2 size={13} /> {t}
              </span>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {CARDS.map((c, i) => (
            <div key={c.t} className="card card-pad card-hover reveal" style={{ transitionDelay: `${(i % 3) * 80}ms` }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "start" }}>
                <div className="icon-tile"><c.icon /></div>
                <span className="badge badge-neutral">{c.tag}</span>
              </div>
              <h3 className="h3" style={{ margin: "18px 0 6px" }}>{c.t}</h3>
              <p className="muted small" style={{ margin: 0 }}>{c.d}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="section" style={{ paddingTop: 0 }}>
        <div className="container">
          <div className="card reveal grid gap-10 lg:grid-cols-[1fr_1.3fr]" style={{ padding: 40, borderRadius: 28, background: "var(--bg-2)" }}>
            <div>
              <div className="icon-tile" style={{ background: "var(--amber-100)", color: "var(--amber)" }}><FileSearch /></div>
              <h2 className="h2" style={{ margin: "18px 0 12px", fontSize: "2.1rem" }}>What happens if CRA or the IRS asks?</h2>
              <p className="muted" style={{ margin: 0 }}>A review or audit letter is stressful. With METZ, your records are already organized, documented and traceable.</p>
            </div>
            <ol style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gap: 18 }}>
              {[
                ["Tell us right away", "Forward the letter to your inbox. Your bookkeeper-analyst acknowledges within one business day."],
                ["We assemble the package", "Every transaction links to its receipt or statement, with audit logs showing who categorized it and when."],
                ["You (or your CPA) respond", "We prepare the schedules and supporting documents. Your CPA or representative handles the correspondence."],
                ["Records kept 6–7 years", "We retain documents for the CRA's 6-year and the IRS's typical 3–7 year windows, and you can export them anytime."],
              ].map(([t, d], i) => (
                <li key={t} style={{ display: "flex", gap: 14 }}>
                  <span style={{ width: 30, height: 30, borderRadius: 999, background: "var(--green-700)", color: "#fff", display: "grid", placeItems: "center", fontWeight: 700, fontSize: 13, flexShrink: 0 }}>{i + 1}</span>
                  <div>
                    <div style={{ fontWeight: 650 }}>{t}</div>
                    <div className="small muted">{d}</div>
                  </div>
                </li>
              ))}
            </ol>
          </div>
          <p className="xs muted reveal" style={{ marginTop: 16, maxWidth: 780 }}>
            METZ is not a law or CPA firm and does not represent clients before the CRA or IRS. Audit support is limited to record preparation and documentation.
          </p>
          <div className="reveal" style={{ marginTop: 32, display: "flex", gap: 12, flexWrap: "wrap" }}>
            <a href={href("login.html")} className="btn btn-primary btn-lg">Start free <ArrowRight /></a>
            <a href={href("pricing.html")} className="btn btn-secondary btn-lg">See pricing</a>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
