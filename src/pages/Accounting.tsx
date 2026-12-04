import { useState } from "react";
import { Sparkles, Lock } from "lucide-react";
import AppShell from "../shell/AppShell";
import { SubTabs, AskMenu } from "../components/ui";
import { DrillDrawer } from "../components/Drill";
import { useLedger } from "../ledger";
import ChartOfAccounts from "./accounting/ChartOfAccounts";
import Transactions from "./accounting/Transactions";
import Reconciliation from "./accounting/Reconciliation";
import JournalEntries from "./accounting/JournalEntries";
import PeriodClose from "./accounting/PeriodClose";
import FixedAssets from "./accounting/FixedAssets";
import Payables from "./accounting/Payables";

type Tab = "coa" | "transactions" | "reconciliation" | "journal" | "close" | "assets" | "payables";
const TABS: { key: Tab; label: string }[] = [
  { key: "coa", label: "Chart of accounts" }, { key: "transactions", label: "Transactions" }, { key: "reconciliation", label: "Reconciliation" },
  { key: "journal", label: "Journal entries" }, { key: "close", label: "Period close" }, { key: "assets", label: "Fixed assets" }, { key: "payables", label: "Payables" },
];

export default function Accounting() {
  const s = useLedger();
  const initial = (new URLSearchParams(window.location.hash.split("?")[1] || "").get("tab") as Tab) || "transactions";
  const [tab, setTab] = useState<Tab>(TABS.some((t) => t.key === initial) ? initial : "transactions");
  const review = s.txns.filter((t) => t.date >= "2026-11-01" && (t.status === "AI-sorted" || t.status === "Needs review")).length;
  const change = (t: Tab) => { setTab(t); window.scrollTo({ top: 0, behavior: "smooth" }); };

  return (
    <AppShell title="Accounting">
      <div style={{ display: "grid", gap: 16, maxWidth: 1280 }}>
        <div className="fade-rise" style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap", alignItems: "flex-end" }}>
          <div>
            <h2 className="serif" style={{ fontSize: "clamp(1.5rem,3vw,1.9rem)", fontWeight: 600, margin: 0, letterSpacing: "-.02em" }}>Bookkeeping</h2>
            <div className="small muted" style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", marginTop: 4 }}>
              Double-entry ledger · November 2026 {s.closed["2026-11"] ? <span className="badge badge-human"><Lock /> Locked</span> : <span className="badge badge-draft">Open</span>}
              {review > 0 && <span className="badge badge-ai"><Sparkles /> {review} to review</span>}
            </div>
          </div>
          <AskMenu question={`What should I focus on in ${TABS.find((t) => t.key === tab)!.label.toLowerCase()} this week?`} context={TABS.find((t) => t.key === tab)!.label} />
        </div>
        <div className="card" style={{ padding: "0 6px", position: "sticky", top: 64, zIndex: 20 }}>
          <SubTabs tabs={TABS} value={tab} onChange={change} />
        </div>
        <div key={tab} className="fade-in">
          {tab === "coa" && <ChartOfAccounts />}
          {tab === "transactions" && <Transactions />}
          {tab === "reconciliation" && <Reconciliation />}
          {tab === "journal" && <JournalEntries />}
          {tab === "close" && <PeriodClose goTo={change} />}
          {tab === "assets" && <FixedAssets />}
          {tab === "payables" && <Payables />}
        </div>
      </div>
      <DrillDrawer />
    </AppShell>
  );
}
