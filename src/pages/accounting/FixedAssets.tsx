import { useState } from "react";
import { CheckCircle2, AlertTriangle, Car } from "lucide-react";
import { useMoney } from "../../components/ui";
import { drill } from "../../components/Drill";
import { useBusiness, formatDate } from "../../app";
import { useLedger, FIXED_ASSETS, depreciationByMonth, depreciationSchedule, balanceAt, locationNames, TODAY, round2 } from "../../ledger";

export default function FixedAssets() {
  const s = useLedger();
  const biz = useBusiness();
  const money = useMoney();
  const locs = locationNames(biz.id);
  const [sel, setSel] = useState(FIXED_ASSETS[0].id);
  const deps = depreciationByMonth();
  const novPosted = s.txns.some((t) => t.date.startsWith("2026-11") && t.description.startsWith("Depreciation"));
  const accum = novPosted ? deps[2].accum : deps[1].accum;
  const rows = FIXED_ASSETS.map((a) => ({ a, accum: accum[a.id], book: round2(a.cost - accum[a.id]) }));
  const totCost = rows.reduce((t, r) => t + r.a.cost, 0);
  const totAccum = round2(rows.reduce((t, r) => t + r.accum, 0));
  const ledgerCost = ["1500", "1510", "1520", "1530"].reduce((t, c) => t + balanceAt(s, c, TODAY), 0);
  const ledgerAccum = -balanceAt(s, "1590", TODAY);
  const ties = Math.abs(ledgerCost - totCost) < 0.01 && Math.abs(ledgerAccum - totAccum) < 0.01;
  const asset = FIXED_ASSETS.find((a) => a.id === sel)!;
  const sched = depreciationSchedule(asset, 6);
  const maxBook = asset.cost;

  return (
    <div style={{ display: "grid", gap: 14 }}>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
        <span className={`balance-pill ${ties ? "" : "bad"}`}>{ties ? <CheckCircle2 size={15} /> : <AlertTriangle size={15} />} Register ties to ledger {ties ? "✓" : "✗"}</span>
        <span className="xs muted">Cost {money(totCost)} · Accumulated depreciation {money(totAccum)} · through {novPosted ? "Nov" : "Oct"} 2026</span>
      </div>
      <div className="table-wrap h-scroll">
        <table className="table stack-sm" style={{ minWidth: 820 }}>
          <thead><tr><th>Asset</th><th>In service</th><th className="num">Cost</th><th>Method</th><th className="num">Mixed-use %</th><th className="num">Accum. dep.</th><th className="num">Book value</th></tr></thead>
          <tbody>
            {rows.map(({ a, accum: ac, book }) => (
              <tr key={a.id} onClick={() => setSel(a.id)} style={{ cursor: "pointer", background: sel === a.id ? "var(--green-50)" : undefined }}>
                <td><div style={{ fontWeight: 600 }}>{a.name}</div><div className="xs muted">{a.id} · {locs[a.loc]}</div></td>
                <td className="small">{formatDate(a.inService)}</td>
                <td className="num"><button className="num-btn" onClick={(e) => { e.stopPropagation(); drill.account(a.account, null, TODAY, "Cost to date"); }}>{money(a.cost)}</button></td>
                <td className="small">{a.method === "Straight-line" ? `Straight-line · ${a.lifeYears} yrs` : `Declining · ${(a.rate! * 100).toFixed(0)}%`}</td>
                <td className="num">{a.mixedUse < 100 ? <span className="badge badge-draft"><Car /> {a.mixedUse}%</span> : "100%"}</td>
                <td className="num muted">({money(ac)})</td>
                <td className="num" style={{ fontWeight: 650 }}>{money(book)}</td>
              </tr>
            ))}
            <tr style={{ background: "var(--green-50)", fontWeight: 700 }}>
              <td colSpan={2}>Total</td><td className="num">{money(totCost)}</td><td colSpan={2} /><td className="num">({money(totAccum)})</td><td className="num">{money(totCost - totAccum)}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div className="card" style={{ padding: 18 }}>
        <div style={{ display: "flex", justifyContent: "space-between", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
          <div>
            <div style={{ fontWeight: 700 }}>Depreciation schedule · {asset.name}</div>
            <div className="xs muted">{asset.method}{asset.method === "Straight-line" ? `, ${asset.lifeYears}-year life, no salvage` : `, ${(asset.rate! * 100).toFixed(0)}% per year on declining balance`} · {asset.mixedUse < 100 ? `${asset.mixedUse}% business use (tax CCA/MACRS adjusted, book unaffected)` : "100% business use"}</div>
          </div>
          <select className="input input-sm" style={{ width: 240 }} value={sel} onChange={(e) => setSel(e.target.value)}>{FIXED_ASSETS.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}</select>
        </div>
        <div className="grid gap-5 md:grid-cols-[1fr_1fr]" style={{ marginTop: 14 }}>
          <div className="h-scroll">
            <table className="table" style={{ fontSize: ".85rem", minWidth: 380 }}>
              <thead><tr><th>Year</th><th className="num">Opening</th><th className="num">Depreciation</th><th className="num">Closing</th>{asset.mixedUse < 100 && <th className="num">Tax-deductible</th>}</tr></thead>
              <tbody>{sched.map((r) => (
                <tr key={r.year}><td>{r.year}</td><td className="num">{money(r.opening)}</td><td className="num">{money(r.dep)}</td><td className="num" style={{ fontWeight: 600 }}>{money(r.closing)}</td>{asset.mixedUse < 100 && <td className="num muted">{money(r.dep * asset.mixedUse / 100)}</td>}</tr>
              ))}</tbody>
            </table>
          </div>
          <div style={{ display: "flex", alignItems: "flex-end", gap: 8, height: 190, padding: "10px 4px 0" }}>
            {sched.map((r, i) => (
              <div key={r.year} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 4, height: "100%", justifyContent: "flex-end" }}>
                <span className="xs num muted" style={{ fontSize: 10 }}>{money(r.closing)}</span>
                <div className="grow-bar" style={{ width: "100%", height: `${(r.closing / maxBook) * 80}%`, minHeight: 2, background: "linear-gradient(180deg, var(--green-500), var(--green-700))", borderRadius: "6px 6px 2px 2px", animationDelay: `${i * 60}ms` }} />
                <span className="xs muted">{r.year}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
