import { useEffect, useMemo, useRef, useState } from "react";
import { Sparkles, Camera, ArrowUpRight, ArrowDownRight, ThumbsUp, Eye, Trash2, TrendingUp } from "lucide-react";
import AppShell, { AiBanner } from "../shell/AppShell";
import { SalesHeatmap } from "../components/ops";
import { MENU as OPS_MENU, plateCost } from "../ops";
import { CardHead, WrongLink, Sparkline, Ring, useMoney, AiLabel, Disclaimer } from "../components/ui";
import { countUp, currentUser, panel, useBusiness, formatDate, navigate } from "../app";
import { useLedger, metrics, cashAt, dueIn30, TODAY, addDays, CHANNELS, type Channel } from "../ledger";

type Period = "today" | "week" | "month" | "quarter";
const PERIODS: { key: Period; label: string }[] = [
  { key: "today", label: "Today" }, { key: "week", label: "Week" }, { key: "month", label: "Month" }, { key: "quarter", label: "Quarter" },
];
// Small JS data map for derived periods (scaled from month-to-date ledger figures)
const PERIOD_MAP: Record<Period, { from: string; base: "month" | "quarter"; scale: number; cogsAdj: number; labourAdj: number; cashFrom: string; days: number; units: number; label: string }> = {
  today: { from: TODAY, base: "month", scale: 1.12 / 26, cogsAdj: 0.97, labourAdj: 1.08, cashFrom: addDays(TODAY, -1), days: 7, units: 1 / 30, label: "today" },
  week: { from: addDays(TODAY, -6), base: "month", scale: 7 / 26, cogsAdj: 1.03, labourAdj: 0.98, cashFrom: addDays(TODAY, -7), days: 7, units: 7 / 30, label: "this week" },
  month: { from: "2026-11-01", base: "month", scale: 1, cogsAdj: 1, labourAdj: 1, cashFrom: "2026-10-31", days: 26, units: 26 / 30, label: "month to date" },
  quarter: { from: "2026-09-01", base: "quarter", scale: 1, cogsAdj: 1, labourAdj: 1, cashFrom: "2026-08-31", days: 87, units: 87 / 30, label: "quarter to date" },
};

const getMenu = () => OPS_MENU.map((m) => ({ name: m.name, img: m.img, price: m.price, cost: plateCost(m.id), units: m.units }));
const CH_COLORS: Record<Channel, string> = { "In-store": "#17573f", "Uber Eats": "#2a8a63", DoorDash: "#e5484d", Skip: "#f08c00", "Square Online": "#5b4bdb" };

function seeded(seed: number) { let a = seed; return () => { a = (a * 9301 + 49297) % 233280; return a / 233280; }; }

function useAnimated(value: number, ms = 750) {
  const [v, setV] = useState(0);
  const prev = useRef(0);
  useEffect(() => { const from = prev.current; prev.current = value; return countUp(from, value, ms, setV); }, [value, ms]);
  return v;
}

function bandColor(v: number, green: number, amber: number) { return v <= green ? "var(--green-600)" : v <= amber ? "var(--amber)" : "var(--red)"; }

function KpiCard({ label, value, fmt, delta, deltaGood, spark, color, extra, question, i }: { label: string; value: number; fmt: (v: number) => string; delta: string; deltaGood: boolean; spark: number[]; color?: string; extra?: React.ReactNode; question: string; i: number }) {
  const v = useAnimated(value);
  return (
    <div className={`card fade-rise d-${i + 1}`} style={{ display: "flex", flexDirection: "column" }}>
      <CardHead title={label} question={question} />
      <div style={{ padding: "6px 20px 0", display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 8 }}>
        <div>
          <div className="serif num" style={{ fontSize: 28, fontWeight: 600, letterSpacing: "-.02em", lineHeight: 1.1 }}>{fmt(v)}</div>
          <div className="xs" style={{ marginTop: 6, display: "inline-flex", alignItems: "center", gap: 3, fontWeight: 650, color: deltaGood ? "var(--green-600)" : "var(--red)" }}>
            {deltaGood ? <ArrowUpRight size={13} /> : <ArrowDownRight size={13} />}{delta}
          </div>
        </div>
        <Sparkline data={spark} color={color} w={90} h={34} />
      </div>
      {extra}
      <div className="card-foot"><WrongLink context={label} /></div>
    </div>
  );
}

export default function Dashboard() {
  const s = useLedger();
  const user = currentUser();
  const biz = useBusiness();
  const money = useMoney();
  const [period, setPeriod] = useState<Period>("month");
  const [rankBy, setRankBy] = useState<"revenue" | "units" | "profit">("revenue");
  const [mixBy, setMixBy] = useState<"sales" | "profit">("sales");
  const [bridgeTip, setBridgeTip] = useState<{ x: number; label: string; v: number; pct: number } | null>(null);
  const [trendIdx, setTrendIdx] = useState<number | null>(null);
  const cfg = PERIOD_MAP[period];

  const data = useMemo(() => {
    const baseFrom = cfg.base === "month" ? "2026-11-01" : "2026-09-01";
    const m = metrics(s, baseFrom, TODAY);
    const sales = m.sales * cfg.scale, cogs = m.cogs * cfg.scale * cfg.cogsAdj, labour = m.labour * cfg.scale * cfg.labourAdj, opex = m.opex * cfg.scale;
    const gross = sales - cogs, profit = gross - labour - opex;
    const cash = cashAt(s, TODAY), cashStart = cashAt(s, cfg.cashFrom);
    const due = dueIn30(s);
    const n = Math.min(Math.max(cfg.days, 7), 30);
    const span = Math.max(cfg.days, 7);
    const cashSpark: number[] = Array.from({ length: n }, (_, i) => cashAt(s, addDays(TODAY, -Math.round(((n - 1 - i) * span) / n))));
    // Channel figures
    const ch = CHANNELS.map((c) => {
      const cm = metrics(s, baseFrom, TODAY, (t) => t.channel === c);
      const rev = cm.sales * cfg.scale;
      const comm = ((cm.raw["7020"] ?? 0) + (cm.raw["7030"] ?? 0)) * cfg.scale;
      const pack = c === "In-store" ? 0 : rev * 0.035;
      return { c, rev, profit: rev - comm - rev * m.foodPct - pack };
    });
    return { sales, cogs, labour, opex, gross, profit, cash, cashStart, due, cashSpark, ch, foodPct: cogs / sales, labourPct: labour / sales, primePct: (cogs + labour) / sales };
  }, [s, cfg]);

  const rnd = seeded({ today: 3, week: 7, month: 11, quarter: 19 }[period]);
  const profitSpark = Array.from({ length: 12 }, (_, i) => data.profit * (0.7 + rnd() * 0.5 + i * 0.02));
  const primeSpark = Array.from({ length: 12 }, () => data.primePct * 100 * (0.97 + rnd() * 0.06));

  const items = useMemo(() => {
    const r = seeded({ today: 5, week: 9, month: 13, quarter: 17 }[period]);
    return getMenu().map((it) => {
      const units = Math.max(1, Math.round(it.units * cfg.units * (0.85 + r() * 0.3)));
      return { ...it, unitsN: units, revenue: units * it.price, profit: units * (it.price - it.cost), margin: (it.price - it.cost) / it.price };
    });
  }, [period, cfg.units]);
  const ranked = [...items].sort((a, b) => (rankBy === "units" ? b.unitsN - a.unitsN : rankBy === "profit" ? b.profit - a.profit : b.revenue - a.revenue));
  const rankVal = (i: (typeof items)[number]) => (rankBy === "units" ? i.unitsN : rankBy === "profit" ? i.profit : i.revenue);
  const rankMax = Math.max(...ranked.map(rankVal));

  const trend = useMemo(() => {
    const r = seeded(77);
    const weeklyNow = metrics(s, "2026-11-01", TODAY).sales * (7 / 26);
    return Array.from({ length: 13 }, (_, i) => {
      const sales = weeklyNow * (0.86 + i * 0.012 + (r() - 0.5) * 0.1);
      const profit = sales * (0.08 + (r() - 0.5) * 0.05 + i * 0.002);
      return { w: formatDate(addDays(TODAY, -(12 - i) * 7)).replace(/, \d{4}/, ""), sales, profit };
    });
  }, [s]);

  const prime = data.primePct * 100;
  const primeColor = bandColor(prime, 60, 65);
  const realAvail = data.cash - data.due.total;
  const hour = new Date().getHours();
  const greet = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  const segs = [
    { label: "COGS", v: data.cogs, color: "#c98a1b" },
    { label: "Labour", v: data.labour, color: "#2a8a63" },
    { label: "Operating costs", v: data.opex, color: "#6b726e" },
    { label: "Profit", v: Math.max(0, data.profit), color: "#0e3b2c" },
  ];

  const tMaxS = Math.max(...trend.map((t) => t.sales)) * 1.1;
  const tx = (i: number) => (i / 12) * 100;
  const ty = (v: number) => 100 - (v / tMaxS) * 100;
  const salesPath = trend.map((t, i) => `${i ? "L" : "M"}${tx(i)},${ty(t.sales)}`).join(" ");
  const profitPath = trend.map((t, i) => `${i ? "L" : "M"}${tx(i)},${ty(t.profit)}`).join(" ");

  const sortedItemsByMargin = [...items].sort((a, b) => b.margin * b.unitsN - a.margin * a.unitsN);
  const chTotal = data.ch.reduce((t, c) => t + Math.max(0, mixBy === "sales" ? c.rev : c.profit), 0);

  return (
    <AppShell title="Home">
      <div style={{ display: "grid", gap: 18, maxWidth: 1280 }}>
        {/* Header */}
        <div className="fade-rise" style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", gap: 14, flexWrap: "wrap" }}>
          <div>
            <div className="xs muted" style={{ fontWeight: 600 }}>{formatDate(TODAY, "long")}</div>
            <h2 className="serif" style={{ fontSize: "clamp(1.5rem,3vw,1.95rem)", margin: "2px 0 0", fontWeight: 600, letterSpacing: "-.02em" }}>{greet}, {user.name.split(" ")[0]}</h2>
            <div className="small muted">{biz.name} · {biz.city}, {biz.region}</div>
          </div>
          <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
            <div className="pills" role="tablist" aria-label="Period">
              {PERIODS.map((p) => <button key={p.key} className={period === p.key ? "active" : ""} onClick={() => setPeriod(p.key)}>{p.label}</button>)}
            </div>
            <button className="btn btn-secondary hidden sm:inline-flex" onClick={() => navigate("upload.html")}><Camera /> Snap receipt</button>
          </div>
        </div>

        <AiBanner />

        {/* KPIs */}
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <KpiCard i={0} label="Cash on hand" value={data.cash} fmt={(v) => money(v)} spark={data.cashSpark}
            delta={`${money(data.cash - data.cashStart)} ${cfg.label}`} deltaGood={data.cash >= data.cashStart}
            question={`Why did my cash change by ${money(data.cash - data.cashStart)} ${cfg.label}?`} />
          <KpiCard i={1} label="Real available cash" value={realAvail} fmt={(v) => money(v)} spark={data.cashSpark.map((c) => c - data.due.total)} color="var(--ai)"
            delta={`after ${money(data.due.total)} due in 30 days`} deltaGood={realAvail > 0}
            question={`What makes up the ${money(data.due.total)} due in the next 30 days?`}
            extra={<div className="xs muted" style={{ padding: "8px 20px 0" }}>Bills {money(data.due.bills)} · Card {money(data.due.visa)} · Payroll {money(data.due.payroll + data.due.tips)}</div>} />
          <KpiCard i={2} label={`Profit · ${PERIODS.find((p) => p.key === period)!.label}`} value={data.profit} fmt={(v) => money(v)} spark={profitSpark}
            delta={`${((data.profit / data.sales) * 100).toFixed(1)}% margin`} deltaGood={data.profit > 0}
            question={`How can I improve my ${((data.profit / data.sales) * 100).toFixed(1)}% profit margin ${cfg.label}?`} />
          <KpiCard i={3} label="Prime cost %" value={prime} fmt={(v) => `${v.toFixed(1)}%`} spark={primeSpark} color={primeColor}
            delta={`Food ${(data.foodPct * 100).toFixed(1)}% + labour ${(data.labourPct * 100).toFixed(1)}%`} deltaGood={prime <= 60}
            question={`Why is my prime cost ${prime.toFixed(1)}% ${cfg.label}?`}
            extra={
              <div style={{ padding: "10px 20px 0" }}>
                <div style={{ position: "relative", height: 8, borderRadius: 6, display: "flex", overflow: "hidden" }}>
                  <div style={{ flex: 60, background: "var(--green-200)" }} /><div style={{ flex: 5, background: "#f5dcae" }} /><div style={{ flex: 15, background: "#f6c6c1" }} />
                  <div style={{ position: "absolute", top: -3, bottom: -3, width: 3, borderRadius: 2, background: primeColor, left: `${Math.min(98, (prime / 80) * 100)}%`, transition: "left .6s var(--ease-out)", boxShadow: "0 0 0 2px #fff" }} />
                </div>
                <div className="xs muted" style={{ display: "flex", justifyContent: "space-between", marginTop: 4 }}><span>On target ≤60%</span><span>65%</span><span>80%</span></div>
              </div>
            } />
        </div>

        {/* Bridge + prime */}
        <div className="grid gap-4 lg:grid-cols-[1.6fr_1fr]">
          <div className="card fade-rise d-2" style={{ display: "flex", flexDirection: "column" }}>
            <CardHead title="Profit bridge" sub={`How ${money(data.sales)} of sales became ${money(data.profit)} profit ${cfg.label}`} question={`Walk me through my profit bridge ${cfg.label}: where did the money go?`} />
            <div style={{ padding: "18px 20px 4px", position: "relative" }}>
              <div style={{ display: "flex", height: 46, borderRadius: 12, overflow: "hidden", gap: 2 }} onMouseLeave={() => setBridgeTip(null)}>
                {segs.map((sg) => (
                  <div key={sg.label} className="seg" style={{ flexGrow: Math.max(sg.v, 0.0001), flexBasis: 0, background: sg.color }}
                    onMouseMove={(e) => { const r = (e.currentTarget.parentElement as HTMLElement).getBoundingClientRect(); setBridgeTip({ x: e.clientX - r.left + 20, label: sg.label, v: sg.v, pct: sg.v / data.sales }); }}>
                    <span className="truncate" style={{ padding: "0 6px" }}>{sg.v / data.sales > 0.09 ? sg.label : ""}</span>
                  </div>
                ))}
              </div>
              {bridgeTip && (
                <div className="tooltip" style={{ left: bridgeTip.x, top: 18 }}>
                  <strong>{bridgeTip.label}</strong><br />{money(bridgeTip.v)} · {(bridgeTip.pct * 100).toFixed(1)}% of sales
                </div>
              )}
              <div style={{ display: "flex", marginTop: 6 }}>
                <div style={{ flexGrow: data.cogs, flexBasis: 0 }} />
                <div style={{ flexGrow: data.gross, flexBasis: 0, borderTop: "2px solid var(--green-700)", position: "relative", height: 8 }}>
                  <span className="xs" style={{ position: "absolute", top: 4, left: 0, fontWeight: 650, color: "var(--green-800)" }}>Gross profit {money(data.gross)}</span>
                </div>
              </div>
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6, padding: "26px 20px 4px", alignItems: "center" }}>
              {[["Sales", data.sales, "var(--ink)"], ["COGS", -data.cogs, "#c98a1b"], ["Gross profit", data.gross, "var(--green-700)"], ["Labour", -data.labour, "#2a8a63"], ["Operating", -data.opex, "#6b726e"], ["Profit", data.profit, "#0e3b2c"]].map(([l, v, c], i) => (
                <div key={l as string} style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  {i > 0 && <span className="muted xs">→</span>}
                  <div style={{ padding: "6px 10px", borderRadius: 10, background: "var(--bg)", border: "1px solid var(--line-2)" }}>
                    <div className="xs muted" style={{ display: "flex", alignItems: "center", gap: 5 }}><span style={{ width: 7, height: 7, borderRadius: 2, background: c as string }} />{l as string}</div>
                    <div className="small num" style={{ fontWeight: 650 }}>{(v as number) < 0 ? "−" : ""}{money(Math.abs(v as number))}</div>
                  </div>
                </div>
              ))}
            </div>
            <div className="card-foot"><WrongLink context="Profit bridge" /><span className="xs muted">Basis: accrual</span></div>
          </div>

          <div className="card fade-rise d-3" style={{ display: "flex", flexDirection: "column" }}>
            <CardHead title="Prime cost" sub="Food and labour as % of sales" question={`My food cost is ${(data.foodPct * 100).toFixed(1)}% and labour ${(data.labourPct * 100).toFixed(1)}%. What should I change?`} />
            <div style={{ display: "flex", justifyContent: "space-around", gap: 12, padding: "18px 16px 6px", flexWrap: "wrap" }}>
              {[
                { l: "Food", v: data.foodPct, band: [0.28, 0.32] as [number, number], c: bandColor(data.foodPct * 100, 32, 34) },
                { l: "Labour", v: data.labourPct, band: [0.25, 0.3] as [number, number], c: bandColor(data.labourPct * 100, 30, 33) },
              ].map((r) => (
                <div key={r.l} style={{ textAlign: "center" }}>
                  <Ring value={r.v / 0.5} band={[r.band[0] / 0.5, r.band[1] / 0.5]} color={r.c} size={118}>
                    <div>
                      <div className="serif num" style={{ fontSize: 24, fontWeight: 600 }}>{(r.v * 100).toFixed(1)}%</div>
                      <div className="xs muted">{r.l}</div>
                    </div>
                  </Ring>
                  <div className="xs muted" style={{ marginTop: 6 }}>Target {r.band[0] * 100}–{r.band[1] * 100}%</div>
                </div>
              ))}
            </div>
            <div className="small" style={{ margin: "10px 20px 0", padding: "10px 12px", borderRadius: 12, background: prime <= 60 ? "var(--green-50)" : "var(--amber-100)", color: prime <= 60 ? "var(--green-900)" : "#7a4f0e", display: "flex", gap: 8 }}>
              <TrendingUp size={16} style={{ flexShrink: 0, marginTop: 2 }} />
              {data.foodPct > 0.32 ? "Food cost is above target. Produce invoices from Sysco and Ontario Produce are the biggest driver." : prime <= 60 ? `Prime cost of ${prime.toFixed(1)}% is on target. Labour scheduling is doing the heavy lifting.` : "Labour is running hot. Consider trimming the Tue–Wed 2–5pm shift."}
            </div>
            <Disclaimer style={{ margin: "8px 20px 0" }} />
            <div className="card-foot"><WrongLink context="Prime cost" /><span className="xs muted">Green ring = target band</span></div>
          </div>
        </div>

        {/* Item ranking + channel mix */}
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="card fade-rise d-3" style={{ display: "flex", flexDirection: "column" }}>
            <CardHead title="Item ranking" sub={`Top menu items ${cfg.label}`} question={`Which menu items should I reprice based on ${rankBy} ${cfg.label}?`}
              right={<div className="segmented" style={{ padding: 2 }}>{(["revenue", "units", "profit"] as const).map((k) => <button key={k} className={rankBy === k ? "active" : ""} style={{ padding: "4px 9px", fontSize: 12, textTransform: "capitalize" }} onClick={() => setRankBy(k)}>{k}</button>)}</div>} />
            <div style={{ padding: "12px 12px 0" }}>
              {ranked.map((it, i) => (
                <div key={it.name} style={{ display: "flex", alignItems: "center", gap: 10, padding: "7px 8px", borderRadius: 10, transition: "background .15s" }} className="hover:bg-[#faf8f3]">
                  <span className="xs num muted" style={{ width: 16, textAlign: "right", fontWeight: 700 }}>{i + 1}</span>
                  <img className="thumb" src={it.img} alt={it.name} loading="lazy" />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div className="small truncate" style={{ fontWeight: 600 }}>{it.name}</div>
                    <div style={{ height: 4, borderRadius: 4, background: "var(--bg-2)", marginTop: 4 }}>
                      <div style={{ height: "100%", borderRadius: 4, width: `${(rankVal(it) / rankMax) * 100}%`, background: "var(--green-600)", transition: "width .5s var(--ease-out)" }} />
                    </div>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <div className="small num" style={{ fontWeight: 650 }}>{rankBy === "units" ? it.unitsN.toLocaleString() : money(rankVal(it))}</div>
                    <div className="xs muted">{(it.margin * 100).toFixed(0)}% margin</div>
                  </div>
                </div>
              ))}
            </div>
            <div className="card-foot"><WrongLink context="Item ranking" /><span className="xs muted">From Square item sales</span></div>
          </div>

          <div className="card fade-rise d-4" style={{ display: "flex", flexDirection: "column" }}>
            <CardHead title="Channel mix" sub={`Split by ${mixBy} ${cfg.label}`} question={`Which channel is most profitable for me ${cfg.label}, and should I change delivery pricing?`}
              right={<div className="segmented" style={{ padding: 2 }}>{(["sales", "profit"] as const).map((k) => <button key={k} className={mixBy === k ? "active" : ""} style={{ padding: "4px 9px", fontSize: 12, textTransform: "capitalize" }} onClick={() => setMixBy(k)}>By {k}</button>)}</div>} />
            <div style={{ padding: "18px 20px 0" }}>
              <div style={{ display: "flex", height: 30, borderRadius: 10, overflow: "hidden", gap: 2 }}>
                {data.ch.map((c) => {
                  const v = Math.max(0, mixBy === "sales" ? c.rev : c.profit);
                  return <div key={c.c} className="seg" title={`${c.c}: ${money(v)}`} style={{ flexGrow: v, flexBasis: 0, background: CH_COLORS[c.c] }}>{v / chTotal > 0.1 ? `${((v / chTotal) * 100).toFixed(0)}%` : ""}</div>;
                })}
              </div>
              <div style={{ marginTop: 16, display: "grid", gap: 2 }}>
                {data.ch.map((c) => {
                  const v = mixBy === "sales" ? c.rev : c.profit;
                  const margin = c.rev ? c.profit / c.rev : 0;
                  return (
                    <div key={c.c} style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 0", borderBottom: "1px solid var(--line-2)" }}>
                      <span style={{ width: 10, height: 10, borderRadius: 3, background: CH_COLORS[c.c] }} />
                      <span className="small" style={{ flex: 1, fontWeight: 550 }}>{c.c}</span>
                      <span className="xs muted">{((Math.max(0, v) / chTotal) * 100).toFixed(1)}%</span>
                      <span className="small num" style={{ fontWeight: 650, width: 90, textAlign: "right" }}>{money(v)}</span>
                      <span className={`badge ${margin > 0.2 ? "badge-human" : margin > 0.08 ? "badge-draft" : "badge-danger"}`} style={{ width: 62, justifyContent: "center" }}>{(margin * 100).toFixed(0)}% mgn</span>
                    </div>
                  );
                })}
              </div>
            </div>
            <div className="card-foot"><WrongLink context="Channel mix" /><span className="xs muted">Profit after commissions, fees, food cost & packaging</span></div>
          </div>
        </div>

        <SalesHeatmap total={data.sales} days={cfg.days} sub={`Average sales per hour, ${cfg.label}`} />

        {/* Trend + AI summary */}
        <div className="grid gap-4 lg:grid-cols-[1.5fr_1fr]">
          <div className="card fade-rise d-5" style={{ display: "flex", flexDirection: "column" }}>
            <CardHead title="13-week trend" sub="Weekly sales vs profit" question="What's driving my sales and profit trend over the last 13 weeks?"
              right={<div className="xs" style={{ display: "flex", gap: 10 }}><span style={{ display: "flex", alignItems: "center", gap: 4 }}><i style={{ width: 10, height: 10, borderRadius: 3, background: "var(--green-200)" }} />Sales</span><span style={{ display: "flex", alignItems: "center", gap: 4 }}><i style={{ width: 10, height: 3, background: "var(--ai)" }} />Profit</span></div>} />
            <div style={{ padding: "16px 20px 0", position: "relative" }}>
              <div style={{ position: "relative", height: 200 }} onMouseLeave={() => setTrendIdx(null)}
                onMouseMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); setTrendIdx(Math.max(0, Math.min(12, Math.round(((e.clientX - r.left) / r.width) * 12)))); }}
                onTouchMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); setTrendIdx(Math.max(0, Math.min(12, Math.round(((e.touches[0].clientX - r.left) / r.width) * 12)))); }}>
                <svg viewBox="0 0 100 100" preserveAspectRatio="none" width="100%" height="100%" style={{ overflow: "visible" }}>
                  <defs><linearGradient id="tg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2a8a63" stopOpacity=".35" /><stop offset="1" stopColor="#2a8a63" stopOpacity="0" /></linearGradient></defs>
                  {[25, 50, 75].map((y) => <line key={y} x1="0" x2="100" y1={y} y2={y} stroke="var(--line)" strokeDasharray="1 1.5" vectorEffect="non-scaling-stroke" />)}
                  <path d={`${salesPath} L100,100 L0,100 Z`} fill="url(#tg)" />
                  <path d={salesPath} fill="none" stroke="var(--green-600)" strokeWidth="2" vectorEffect="non-scaling-stroke" />
                  <path d={profitPath} fill="none" stroke="var(--ai)" strokeWidth="2.2" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
                  {trendIdx !== null && <line x1={tx(trendIdx)} x2={tx(trendIdx)} y1="0" y2="100" stroke="var(--ink)" strokeWidth="1" vectorEffect="non-scaling-stroke" strokeDasharray="3 3" />}
                </svg>
                {trendIdx !== null && (
                  <>
                    <span style={{ position: "absolute", left: `${tx(trendIdx)}%`, top: `${ty(trend[trendIdx].sales)}%`, width: 10, height: 10, borderRadius: 9, background: "var(--green-600)", border: "2px solid #fff", transform: "translate(-50%,-50%)" }} />
                    <span style={{ position: "absolute", left: `${tx(trendIdx)}%`, top: `${ty(trend[trendIdx].profit)}%`, width: 10, height: 10, borderRadius: 9, background: "var(--ai)", border: "2px solid #fff", transform: "translate(-50%,-50%)" }} />
                    <div className="tooltip" style={{ left: `${Math.min(85, Math.max(15, tx(trendIdx)))}%`, top: 30 }}>
                      <strong>Week of {trend[trendIdx].w}</strong><br />Sales {money(trend[trendIdx].sales)}<br />Profit {money(trend[trendIdx].profit)}
                    </div>
                  </>
                )}
              </div>
              <div className="xs muted" style={{ display: "flex", justifyContent: "space-between", marginTop: 6 }}>
                {trend.filter((_, i) => i % 3 === 0).map((t) => <span key={t.w}>{t.w}</span>)}
              </div>
            </div>
            <div className="card-foot"><WrongLink context="13-week trend" /></div>
          </div>

          <div className="card fade-rise d-6" style={{ display: "flex", flexDirection: "column", background: "linear-gradient(180deg, var(--ai-50), var(--surface) 40%)" }}>
            <CardHead title={<span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>Weekly AI summary <span className="badge badge-ai"><Sparkles /> AI</span></span>} sub={`Week ending ${formatDate(TODAY)}`} question="Expand on this week's AI summary. What should I do first?" />
            <ul style={{ margin: "14px 20px 0", padding: 0, listStyle: "none", display: "grid", gap: 10 }}>
              {[
                `Prime cost is ${prime.toFixed(1)}% ${cfg.label}, ${prime <= 60 ? "inside" : "above"} your 60% target. Labour is ${(data.labourPct * 100).toFixed(1)}% of sales.`,
                `Delivery apps were ${((data.ch.filter((c) => c.c !== "In-store" && c.c !== "Square Online").reduce((t, c) => t + c.rev, 0) / data.sales) * 100).toFixed(0)}% of sales but earn a thinner margin after commissions. Consider a 10% delivery menu markup.`,
                `${money(data.due.total)} is due in the next 30 days, including an overdue Ontario Produce bill on hold.`,
              ].map((b, i) => (
                <li key={i} className="small" style={{ display: "flex", gap: 10 }}>
                  <span style={{ width: 20, height: 20, borderRadius: 6, background: "var(--ai-100)", color: "var(--ai)", display: "grid", placeItems: "center", fontSize: 11, fontWeight: 700, flexShrink: 0 }}>{i + 1}</span>{b}
                </li>
              ))}
            </ul>
            <div style={{ margin: "16px 20px 0", display: "grid", gap: 6 }}>
              {[
                { tag: "Keep", icon: ThumbsUp, cls: "badge-human", item: sortedItemsByMargin[0] },
                { tag: "Keep", icon: ThumbsUp, cls: "badge-human", item: sortedItemsByMargin[1] },
                { tag: "Review", icon: Eye, cls: "badge-draft", item: sortedItemsByMargin[sortedItemsByMargin.length - 2] },
                { tag: "Drop", icon: Trash2, cls: "badge-danger", item: sortedItemsByMargin[sortedItemsByMargin.length - 1] },
              ].map(({ tag, icon: I, cls, item }) => (
                <div key={item.name + tag} style={{ display: "flex", alignItems: "center", gap: 10, padding: "6px 8px", borderRadius: 10, background: "var(--surface)", border: "1px solid var(--line-2)" }}>
                  <span className={`badge ${cls}`} style={{ width: 70, justifyContent: "center" }}><I /> {tag}</span>
                  <span className="small truncate" style={{ flex: 1, fontWeight: 550 }}>{item.name}</span>
                  <span className="xs muted">{(item.margin * 100).toFixed(0)}% mgn</span>
                </div>
              ))}
            </div>
            <div style={{ margin: "14px 20px 0", display: "grid", gap: 4 }}><AiLabel /><Disclaimer /></div>
            <div className="card-foot">
              <WrongLink context="Weekly AI summary" />
              <button className="btn btn-ai btn-sm" onClick={() => panel.ask("Turn this week's summary into an action plan for my team.")}><Sparkles /> Action plan</button>
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
