import { useMemo, useState } from "react";
import { Upload, LayoutGrid, List, Search, FileSpreadsheet, Store, CheckCircle2, Plug, Loader2, Zap, FileText, ArrowLeft } from "lucide-react";
import AppShell from "../shell/AppShell";
import { SubTabs, Modal, CardHead, WrongLink, useMoney } from "../components/ui";
import { PageHeader, Disclaimer } from "../components/ops";
import { toast, useBusiness } from "../app";
import { useLedger, metrics, locationNames, CHANNELS, TODAY, type Channel } from "../ledger";
import { MENU, ORDERS, PROMOS, CH_INFO, useRecipes, plateCost, unitProfit, type OrderType } from "../ops";

type Tab = "menu" | "orders" | "delivery" | "promos" | "profit";
const TABS: { key: Tab; label: string }[] = [{ key: "menu", label: "Menu" }, { key: "orders", label: "Orders" }, { key: "delivery", label: "Delivery channels" }, { key: "promos", label: "Promotions" }, { key: "profit", label: "Item profit" }];
const marginCls = (m: number) => (m >= 0.65 ? "badge-human" : m >= 0.55 ? "badge-draft" : "badge-danger");
const short = (c: Channel) => (c === "Square Online" ? "Online" : c === "In-store" ? "In-store" : c);

/* ------------------------------------------------------------ Menu */
function MenuTab() {
  const money = useMoney();
  const recipes = useRecipes();
  const [view, setView] = useState<"grid" | "table">("grid");
  const [cat, setCat] = useState("All");
  const [q, setQ] = useState("");
  const [avail, setAvail] = useState<Record<string, Channel[]>>(() => Object.fromEntries(MENU.map((m) => [m.id, m.channels])));
  const [imp, setImp] = useState<null | "choose" | "preview">(null);
  const [src, setSrc] = useState("Square POS export");
  const cats = ["All", ...Array.from(new Set(MENU.map((m) => m.category)))];
  const items = MENU.filter((m) => (cat === "All" || m.category === cat) && m.name.toLowerCase().includes(q.toLowerCase()));
  const toggle = (id: string, c: Channel) => setAvail((a) => {
    const has = a[id].includes(c);
    toast(`${MENU.find((m) => m.id === id)!.name} ${has ? "removed from" : "added to"} ${c}`);
    return { ...a, [id]: has ? a[id].filter((x) => x !== c) : [...a[id], c] };
  });
  const Chips = ({ id }: { id: string }) => (
    <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
      {CHANNELS.map((c) => {
        const on = avail[id].includes(c);
        return <button key={c} onClick={() => toggle(id, c)} className="badge" title={`${on ? "Available" : "Not available"} on ${c}`}
          style={{ cursor: "pointer", background: on ? CH_INFO[c].color : "var(--bg-2)", color: on ? "#fff" : "var(--subtle)", borderColor: on ? "transparent" : "var(--line)", textDecoration: on ? "none" : "line-through" }}>{short(c)}</button>;
      })}
    </div>
  );
  const preview = [
    { name: "Avocado toast", price: 14.5, cat: "Brunch", st: "Matches existing" },
    { name: "Flat white", price: 5.5, cat: "Coffee", st: "Price change ($5.25 → $5.50)" },
    { name: "Pumpkin spice latte", price: 6.75, cat: "Coffee", st: "New item" },
    { name: "Smash burger", price: 18.5, cat: "Lunch", st: "Matches existing" },
    { name: "Maple pecan scone", price: 4.95, cat: "Bakery", st: "New item" },
    { name: "Kale caesar", price: 15.0, cat: "Lunch", st: "Matches existing" },
  ];

  return (
    <div style={{ display: "grid", gap: 14 }}>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
        <div className="input-icon" style={{ flex: "1 1 200px", maxWidth: 300 }}><Search /><input className="input input-sm" style={{ paddingLeft: 36 }} placeholder="Search menu" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <div style={{ display: "flex", gap: 6, overflowX: "auto" }}>{cats.map((c) => <button key={c} className={`chip ${cat === c ? "active" : ""}`} onClick={() => setCat(c)}>{c}</button>)}</div>
        <div style={{ marginLeft: "auto", display: "flex", gap: 8 }}>
          <div className="segmented"><button className={view === "grid" ? "active" : ""} onClick={() => setView("grid")} aria-label="Grid"><LayoutGrid size={15} /></button><button className={view === "table" ? "active" : ""} onClick={() => setView("table")} aria-label="Table"><List size={15} /></button></div>
          <button className="btn btn-primary btn-sm" onClick={() => setImp("choose")}><Upload /> Import menu</button>
        </div>
      </div>

      {view === "grid" ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {items.map((m, i) => {
            const pc = plateCost(m.id, recipes), mg = (m.price - pc) / m.price;
            return (
              <div key={m.id} className="card card-hover fade-rise" style={{ overflow: "hidden", animationDelay: `${i * 40}ms` }}>
                <div style={{ position: "relative", aspectRatio: "16/10", overflow: "hidden" }}>
                  <img src={m.img} alt={m.name} loading="lazy" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                  <span className={`badge ${marginCls(mg)}`} style={{ position: "absolute", top: 10, right: 10 }}>{(mg * 100).toFixed(0)}% margin</span>
                </div>
                <div style={{ padding: 14, display: "grid", gap: 10 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
                    <div><div style={{ fontWeight: 650 }}>{m.name}</div><div className="xs muted">{m.category}</div></div>
                    <div style={{ textAlign: "right" }}><div className="serif num" style={{ fontSize: 20, fontWeight: 600 }}>{money(m.price, true)}</div><div className="xs muted">Plate {money(pc, true)}</div></div>
                  </div>
                  <Chips id={m.id} />
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="table-wrap h-scroll">
          <table className="table" style={{ minWidth: 760 }}>
            <thead><tr><th>Item</th><th className="num">Price</th><th className="num">Plate cost</th><th className="num">Margin</th><th>Channels</th></tr></thead>
            <tbody>{items.map((m) => {
              const pc = plateCost(m.id, recipes), mg = (m.price - pc) / m.price;
              return (
                <tr key={m.id}>
                  <td><div style={{ display: "flex", gap: 10, alignItems: "center" }}><img className="thumb" src={m.img} alt="" /><div><div style={{ fontWeight: 600 }}>{m.name}</div><div className="xs muted">{m.category}</div></div></div></td>
                  <td className="num">{money(m.price, true)}</td><td className="num">{money(pc, true)}</td>
                  <td className="num"><span className={`badge ${marginCls(mg)}`}>{(mg * 100).toFixed(1)}%</span></td>
                  <td><Chips id={m.id} /></td>
                </tr>
              );
            })}</tbody>
          </table>
        </div>
      )}
      <div className="xs muted">Plate costs come from Inventory › Recipes. Tap a channel chip to turn availability on or off.</div>

      <Modal open={!!imp} onClose={() => setImp(null)} size="lg" title="Import menu" sub={imp === "preview" ? `Preview from ${src}` : "Bring in items and prices from your POS or a spreadsheet"}
        footer={imp === "choose"
          ? <><button className="btn btn-ghost" onClick={() => setImp(null)}>Cancel</button><button className="btn btn-primary" onClick={() => setImp("preview")}>Continue</button></>
          : <><button className="btn btn-ghost" onClick={() => setImp("choose")}><ArrowLeft /> Back</button><button className="btn btn-primary" onClick={() => { toast("Menu imported: 2 new items, 1 price change. AI is drafting recipes.", "ai"); setImp(null); }}>Import 6 items</button></>}>
        {imp === "choose" ? (
          <div className="grid gap-3 sm:grid-cols-3">
            {[{ n: "Square POS export", i: Store, d: "Items, modifiers & prices" }, { n: "Toast / Lightspeed", i: Zap, d: "CSV from your POS" }, { n: "Spreadsheet", i: FileSpreadsheet, d: "Excel or Google Sheets" }].map((o) => (
              <button key={o.n} onClick={() => setSrc(o.n)} style={{ textAlign: "left", padding: 16, borderRadius: 14, border: `1.5px solid ${src === o.n ? "var(--green-600)" : "var(--line)"}`, background: src === o.n ? "var(--green-50)" : "var(--surface)", display: "grid", gap: 8 }}>
                <div className="icon-tile"><o.i /></div><div style={{ fontWeight: 650 }}>{o.n}</div><div className="xs muted">{o.d}</div>
              </button>
            ))}
            <label className="sm:col-span-3" style={{ display: "grid", placeItems: "center", gap: 6, padding: 22, border: "2px dashed var(--line)", borderRadius: 14, background: "var(--bg)", cursor: "pointer" }}>
              <Upload size={22} color="var(--green-600)" /><span className="small" style={{ fontWeight: 600 }}>Drop your file here or click to browse</span><span className="xs muted">.csv, .xlsx, up to 10 MB</span>
              <input type="file" style={{ display: "none" }} onChange={() => setImp("preview")} />
            </label>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="table" style={{ fontSize: ".85rem" }}>
              <thead><tr><th>Item</th><th>Category</th><th className="num">Price</th><th>Match</th></tr></thead>
              <tbody>{preview.map((r) => (
                <tr key={r.name}><td style={{ fontWeight: 600 }}>{r.name}</td><td>{r.cat}</td><td className="num">{money(r.price, true)}</td>
                  <td><span className={`badge ${r.st.startsWith("New") ? "badge-info" : r.st.startsWith("Price") ? "badge-draft" : "badge-human"}`}>{r.st}</span></td></tr>
              ))}</tbody>
            </table>
          </div>
        )}
      </Modal>
    </div>
  );
}

/* ------------------------------------------------------------ Orders */
function OrdersTab() {
  const money = useMoney();
  const biz = useBusiness();
  const locs = locationNames(biz.id);
  const [ch, setCh] = useState<Channel | "All">("All");
  const [type, setType] = useState<OrderType | "">("");
  const [loc, setLoc] = useState("");
  const rows = ORDERS.filter((o) => (ch === "All" || o.channel === ch) && (!type || o.type === type) && (loc === "" || o.loc === Number(loc)));
  const total = rows.filter((o) => o.status !== "Voided" && o.status !== "Refunded").reduce((t, o) => t + o.total, 0);
  const stCls = { Completed: "badge-human", "In progress": "badge-info", Refunded: "badge-danger", Voided: "badge-neutral" } as const;
  return (
    <div style={{ display: "grid", gap: 12 }}>
      <div className="grid grid-cols-3 gap-3">
        {[["Orders today", rows.length.toString()], ["Net sales", money(total)], ["Avg ticket", money(rows.length ? total / rows.length : 0, true)]].map(([l, v]) => (
          <div key={l} className="card" style={{ padding: 14 }}><div className="xs muted" style={{ fontWeight: 600 }}>{l}</div><div className="serif num" style={{ fontSize: 22, fontWeight: 600 }}>{v}</div></div>
        ))}
      </div>
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
        {(["All", ...CHANNELS] as const).map((c) => <button key={c} className={`chip ${ch === c ? "active" : ""}`} onClick={() => setCh(c)}>{c !== "All" && <i style={{ width: 8, height: 8, borderRadius: 4, background: CH_INFO[c].color }} />}{c}</button>)}
        <select className="input input-sm" style={{ width: 150, marginLeft: "auto" }} value={type} onChange={(e) => setType(e.target.value as OrderType)} aria-label="Order type">
          <option value="">All order types</option>{["Dine-in", "Takeout", "Delivery", "Pickup", "Catering"].map((t) => <option key={t}>{t}</option>)}
        </select>
        <select className="input input-sm" style={{ width: 150 }} value={loc} onChange={(e) => setLoc(e.target.value)} aria-label="Location"><option value="">All locations</option>{locs.map((l, i) => <option key={l} value={i}>{l}</option>)}</select>
      </div>
      <div className="table-wrap hidden md:block">
        <table className="table">
          <thead><tr><th>Time</th><th>Order</th><th>Type</th><th>Location</th><th className="num">Items</th><th className="num">Total</th><th>Channel</th><th>Status</th></tr></thead>
          <tbody>{rows.map((o) => (
            <tr key={o.id}><td className="num">{o.time}</td><td className="muted">{o.id}</td><td>{o.type}</td><td className="small">{locs[o.loc]}</td><td className="num">{o.items}</td>
              <td className="num" style={{ fontWeight: 650, textDecoration: o.status === "Voided" ? "line-through" : "none" }}>{money(o.total, true)}</td>
              <td><span className="badge" style={{ background: CH_INFO[o.channel].color, color: "#fff" }}>{o.channel}</span></td><td><span className={`badge ${stCls[o.status]}`}>{o.status}</span></td></tr>
          ))}</tbody>
        </table>
      </div>
      <div className="table-wrap md:hidden">{rows.map((o) => (
        <div key={o.id} className="m-item">
          <div className="num small" style={{ fontWeight: 650, width: 44 }}>{o.time}</div>
          <div style={{ flex: 1, minWidth: 0 }}><div className="small" style={{ fontWeight: 600 }}>{o.type} · {o.items} items</div><div className="xs muted">{o.channel} · {locs[o.loc]}</div></div>
          <div style={{ textAlign: "right" }}><div className="small num" style={{ fontWeight: 650 }}>{money(o.total, true)}</div><span className={`badge ${stCls[o.status]}`}>{o.status}</span></div>
        </div>
      ))}</div>
      {!rows.length && <div className="card card-pad small muted" style={{ textAlign: "center" }}>No orders match.</div>}
    </div>
  );
}

/* ------------------------------------------------------------ Delivery */
const connState: Record<string, boolean> = { "Uber Eats": true };
function DeliveryTab() {
  const s = useLedger();
  const money = useMoney();
  const [conn, setConn] = useState({ ...connState });
  const [connecting, setConnecting] = useState<string | null>(null);
  const adjustments: Record<string, number> = { "Uber Eats": -84.2, DoorDash: -36.5, Skip: 12.0 };
  const connect = (c: string) => {
    setConnecting(c);
    setTimeout(() => { connState[c] = true; setConn({ ...connState }); setConnecting(null); toast(`${c} connected. Payouts will sync daily.`); }, 1300);
  };
  return (
    <div style={{ display: "grid", gap: 14 }}>
      <div className="grid gap-4 lg:grid-cols-3">
        {(["Uber Eats", "DoorDash", "Skip"] as Channel[]).map((c, i) => {
          const m = metrics(s, "2026-11-01", TODAY, (t) => t.channel === c);
          const gross = m.sales, comm = m.raw["7020"] ?? 0;
          const promos = PROMOS.filter((p) => p.platform === c).reduce((t, p) => t + p.discount * p.merchantShare, 0);
          const adj = adjustments[c];
          const net = gross - comm - promos + adj;
          const on = !!conn[c];
          return (
            <div key={c} className="card fade-rise" style={{ display: "flex", flexDirection: "column", animationDelay: `${i * 60}ms` }}>
              <CardHead title={<span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}><i style={{ width: 12, height: 12, borderRadius: 4, background: CH_INFO[c].color }} />{c}</span>} sub="November 2026, month to date" question={`Is ${c} worth it after commissions and promotions this month?`}
                right={on ? <span className="badge badge-human"><Zap /> API · Connected</span> : <span className="badge badge-neutral"><FileText /> File upload</span>} />
              <div style={{ padding: "14px 20px 0", display: "grid", gap: 8 }}>
                {[["Gross sales", gross, ""], [`Commission (${((comm / gross) * 100).toFixed(0)}%)`, -comm, ""], ["Promotions (you paid)", -promos, ""], ["Adjustments", adj, "Refunds, error charges, credits"]].map(([l, v, hint]) => (
                  <div key={l as string} className="small" style={{ display: "flex", justifyContent: "space-between", gap: 8 }} title={hint as string}>
                    <span className="muted">{l as string}</span><span className="num" style={{ color: (v as number) < 0 ? "var(--red)" : undefined }}>{(v as number) < 0 ? "−" : ""}{money(Math.abs(v as number), true)}</span>
                  </div>
                ))}
                <div style={{ borderTop: "1px solid var(--line)", paddingTop: 8, display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
                  <span style={{ fontWeight: 650 }}>Net payout</span><span className="serif num" style={{ fontSize: 24, fontWeight: 600 }}>{money(net, true)}</span>
                </div>
                <div style={{ height: 8, borderRadius: 6, display: "flex", overflow: "hidden", gap: 1 }}>
                  <div style={{ flexGrow: net, background: "var(--green-600)" }} title="Net" /><div style={{ flexGrow: comm, background: "var(--red)" }} title="Commission" /><div style={{ flexGrow: Math.max(promos, 0.01), background: "var(--amber)" }} title="Promotions" />
                </div>
                <div className="xs muted">You keep {((net / gross) * 100).toFixed(0)}¢ of every dollar sold</div>
              </div>
              <div className="card-foot" style={{ paddingTop: 14 }}>
                <WrongLink context={`${c} payouts`} />
                {on ? <button className="btn btn-ghost btn-sm" onClick={() => toast(`${c} synced just now`)}><CheckCircle2 /> Synced</button>
                  : <button className="btn btn-primary btn-sm" disabled={connecting === c} onClick={() => connect(c)}>{connecting === c ? <><Loader2 className="animate-spin" /> Connecting…</> : <><Plug /> Connect</>}</button>}
              </div>
            </div>
          );
        })}
      </div>
      <div className="xs muted">Gross sales and commissions come from payouts recorded in your books. Prices on delivery apps carry a 10–12% markup.</div>
    </div>
  );
}

/* ------------------------------------------------------------ Promotions */
function PromosTab() {
  const money = useMoney();
  const [who, setWho] = useState<"All" | "Merchant" | "Platform" | "Shared">("All");
  const rows = PROMOS.filter((p) => who === "All" || (who === "Merchant" ? p.merchantShare === 1 : who === "Platform" ? p.merchantShare === 0 : p.merchantShare > 0 && p.merchantShare < 1));
  const merchant = PROMOS.reduce((t, p) => t + p.discount * p.merchantShare, 0);
  const platform = PROMOS.reduce((t, p) => t + p.discount * (1 - p.merchantShare), 0);
  return (
    <div style={{ display: "grid", gap: 14 }}>
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="card" style={{ padding: 16 }}><div className="xs muted" style={{ fontWeight: 600 }}>Total discounts</div><div className="serif num" style={{ fontSize: 24, fontWeight: 600 }}>{money(merchant + platform)}</div></div>
        <div className="card" style={{ padding: 16, borderColor: "#f1d39a" }}><div className="xs muted" style={{ fontWeight: 600 }}>You paid (merchant-funded)</div><div className="serif num" style={{ fontSize: 24, fontWeight: 600, color: "var(--amber)" }}>{money(merchant)}</div></div>
        <div className="card" style={{ padding: 16, borderColor: "var(--green-200)" }}><div className="xs muted" style={{ fontWeight: 600 }}>Platform paid</div><div className="serif num" style={{ fontSize: 24, fontWeight: 600, color: "var(--green-700)" }}>{money(platform)}</div></div>
      </div>
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>{(["All", "Merchant", "Platform", "Shared"] as const).map((w) => <button key={w} className={`chip ${who === w ? "active" : ""}`} onClick={() => setWho(w)}>{w === "All" ? "All promotions" : `${w}-funded`}</button>)}</div>
      <div className="table-wrap h-scroll">
        <table className="table stack-sm" style={{ minWidth: 880 }}>
          <thead><tr><th>Promotion</th><th>Type</th><th className="num">Orders</th><th className="num">Discount</th><th style={{ width: 170 }}>Who paid</th><th className="num">You paid</th><th className="num">Platform paid</th><th className="num">Return</th></tr></thead>
          <tbody>{rows.map((p) => {
            const mine = p.discount * p.merchantShare, theirs = p.discount - mine;
            const roi = mine ? p.incremental / mine : Infinity;
            return (
              <tr key={p.name}>
                <td><div style={{ fontWeight: 600 }}>{p.name}</div><div className="xs muted" style={{ display: "flex", alignItems: "center", gap: 6 }}><i style={{ width: 8, height: 8, borderRadius: 4, background: CH_INFO[p.platform].color }} />{p.platform} · {p.period}</div></td>
                <td><span className="badge badge-neutral">{p.type}</span></td>
                <td className="num">{p.orders}</td><td className="num">{money(p.discount, true)}</td>
                <td>
                  <div style={{ display: "flex", height: 8, borderRadius: 6, overflow: "hidden", background: "var(--green-200)" }}><div style={{ width: `${p.merchantShare * 100}%`, background: "var(--amber)" }} /></div>
                  <div className="xs muted" style={{ marginTop: 3 }}>{p.merchantShare === 1 ? "Merchant 100%" : p.merchantShare === 0 ? "Platform 100%" : `Merchant ${p.merchantShare * 100}% / Platform ${(1 - p.merchantShare) * 100}%`}</div>
                </td>
                <td className="num" style={{ color: mine ? "var(--amber)" : undefined }}>{money(mine, true)}</td>
                <td className="num" style={{ color: "var(--green-700)" }}>{money(theirs, true)}</td>
                <td className="num">{roi === Infinity ? <span className="badge badge-human">Free to you</span> : <span className={`badge ${roi >= 2 ? "badge-human" : roi >= 1 ? "badge-draft" : "badge-danger"}`}>{roi.toFixed(1)}×</span>}</td>
              </tr>
            );
          })}</tbody>
        </table>
      </div>
      <div className="xs muted">Return = incremental sales ÷ what you paid. Incremental sales are estimated against the prior 4 weeks.</div>
    </div>
  );
}

/* ------------------------------------------------------------ Item profit */
function ProfitTab() {
  const money = useMoney();
  const recipes = useRecipes();
  const [mode, setMode] = useState<"unit" | "total">("total");
  const [focus, setFocus] = useState<Channel | "All">("All");
  const cells = useMemo(() => MENU.map((m) => ({ m, vals: CHANNELS.map((c, ci) => m.channels.includes(c) ? (mode === "unit" ? unitProfit(m, c, recipes) : unitProfit(m, c, recipes) * m.units * m.mix[ci]) : null) })), [mode, recipes]);
  const max = Math.max(...cells.flatMap((r) => r.vals.filter((v): v is number => v !== null).map(Math.abs)));
  const color = (v: number) => v >= 0 ? `color-mix(in srgb, var(--green-700) ${Math.round(10 + (v / max) * 85)}%, #f1f8f4)` : `color-mix(in srgb, var(--red) ${Math.round(20 + (Math.abs(v) / max) * 70)}%, #fdecea)`;
  const fi = focus === "All" ? -1 : CHANNELS.indexOf(focus);
  const ranked = fi >= 0 ? cells.filter((r) => r.vals[fi] !== null).sort((a, b) => b.vals[fi]! - a.vals[fi]!) : [];
  return (
    <div style={{ display: "grid", gap: 14 }}>
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
        {(["All", ...CHANNELS] as const).map((c) => <button key={c} className={`chip ${focus === c ? "active" : ""}`} onClick={() => setFocus(c)}>{c === "All" ? "All channels" : c}</button>)}
        <div className="segmented" style={{ marginLeft: "auto" }}><button className={mode === "total" ? "active" : ""} onClick={() => setMode("total")}>Monthly total</button><button className={mode === "unit" ? "active" : ""} onClick={() => setMode("unit")}>Per unit</button></div>
      </div>
      <div className="card" style={{ overflow: "hidden" }}>
        <CardHead title="Item profit by channel" sub="After plate cost, commissions, card fees and packaging" question={`Which items lose money on ${focus === "All" ? "delivery apps" : focus}, and what should I change?`} />
        <div className="h-scroll" style={{ padding: 16 }}>
          <table style={{ borderCollapse: "separate", borderSpacing: 4, minWidth: 680, width: "100%" }}>
            <thead><tr><th />{CHANNELS.map((c, i) => <th key={c} className="xs" style={{ fontWeight: 650, color: fi === i ? "var(--green-800)" : "var(--muted)", padding: 4 }}>{c}</th>)}</tr></thead>
            <tbody>{cells.map(({ m, vals }) => (
              <tr key={m.id}>
                <td style={{ paddingRight: 8 }}><div style={{ display: "flex", alignItems: "center", gap: 8 }}><img className="thumb" src={m.img} alt="" style={{ width: 30, height: 30 }} /><span className="small" style={{ fontWeight: 600, whiteSpace: "nowrap" }}>{m.name}</span></div></td>
                {vals.map((v, i) => (
                  <td key={i} title={v === null ? "Not sold here" : `${m.name} · ${CHANNELS[i]}: ${money(v, true)}`}
                    style={{ textAlign: "center", borderRadius: 8, padding: "10px 6px", fontSize: 12, fontWeight: 650, fontVariantNumeric: "tabular-nums", transition: "opacity .2s, transform .2s",
                      background: v === null ? "repeating-linear-gradient(135deg,#f4f1ea,#f4f1ea 4px,#fff 4px,#fff 8px)" : color(v),
                      color: v === null ? "var(--subtle)" : Math.abs(v) / max > 0.45 ? "#fff" : "var(--ink)",
                      opacity: fi >= 0 && fi !== i ? 0.3 : 1 }}>
                    {v === null ? "—" : money(v, mode === "unit")}
                  </td>
                ))}
              </tr>
            ))}</tbody>
          </table>
        </div>
        {fi >= 0 && (
          <div style={{ padding: "0 20px 8px", display: "grid", gap: 6 }} className="fade-in">
            <div className="xs muted" style={{ fontWeight: 600, textTransform: "uppercase", letterSpacing: ".08em" }}>Ranked on {focus}</div>
            {ranked.map(({ m, vals }) => (
              <div key={m.id} style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <span className="small" style={{ width: 160 }}>{m.name}</span>
                <div style={{ flex: 1, height: 8, background: "var(--bg-2)", borderRadius: 6 }}><div style={{ height: "100%", width: `${Math.max(2, (Math.max(0, vals[fi]!) / max) * 100)}%`, background: vals[fi]! >= 0 ? "var(--green-600)" : "var(--red)", borderRadius: 6, transition: "width .5s" }} /></div>
                <span className="small num" style={{ width: 90, textAlign: "right", fontWeight: 650 }}>{money(vals[fi]!, mode === "unit")}</span>
              </div>
            ))}
          </div>
        )}
        <div className="card-foot" style={{ flexWrap: "wrap" }}><WrongLink context="Item profit by channel" /><Disclaimer /></div>
      </div>
    </div>
  );
}

export default function Sales() {
  const [tab, setTab] = useState<Tab>("menu");
  return (
    <AppShell title="Sales & menu">
      <div style={{ display: "grid", gap: 16, maxWidth: 1280 }}>
        <PageHeader title="Sales & menu" sub={<>{MENU.length} menu items · {ORDERS.length} orders today · 5 channels</>} />
        <div className="card" style={{ padding: "0 6px", position: "sticky", top: 64, zIndex: 20 }}><SubTabs tabs={TABS} value={tab} onChange={setTab} /></div>
        <div key={tab} className="fade-in">
          {tab === "menu" && <MenuTab />}
          {tab === "orders" && <OrdersTab />}
          {tab === "delivery" && <DeliveryTab />}
          {tab === "promos" && <PromosTab />}
          {tab === "profit" && <ProfitTab />}
        </div>
      </div>
    </AppShell>
  );
}
