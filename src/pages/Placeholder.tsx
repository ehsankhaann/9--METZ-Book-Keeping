import { Construction, ArrowLeft } from "lucide-react";
import AppShell, { AiBanner } from "../shell/AppShell";
import { href } from "../app";

export default function Placeholder({ title }: { title: string }) {
  return (
    <AppShell title={title}>
      <div style={{ display: "grid", gap: 20, maxWidth: 1100 }}>
        <AiBanner />
        <div className="card fade-rise" style={{ padding: "56px 24px", textAlign: "center", borderStyle: "dashed" }}>
          <div className="icon-tile" style={{ margin: "0 auto", width: 52, height: 52, borderRadius: 16 }}><Construction /></div>
          <h2 className="serif" style={{ fontSize: "1.7rem", fontWeight: 600, margin: "16px 0 6px" }}>{title === "Not found" ? "This screen isn't part of the prototype" : `${title} is on its way`}</h2>
          <p className="muted" style={{ margin: "0 auto 20px", maxWidth: 440 }}>This module plugs into the shell in an upcoming part. The sidebar, top bar and AI panel already work here.</p>
          <a href={href("dashboard.html")} className="btn btn-secondary"><ArrowLeft /> Back to Home</a>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="card card-pad" style={{ display: "grid", gap: 10 }}>
              <div className="skeleton" style={{ height: 12, width: "35%" }} />
              <div className="skeleton" style={{ height: 70 }} />
              <div className="skeleton" style={{ height: 10, width: "60%" }} />
            </div>
          ))}
        </div>
      </div>
    </AppShell>
  );
}
