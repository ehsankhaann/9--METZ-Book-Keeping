import { useMemo, useState } from "react";
import { ArrowUpRight, ArrowDownRight, Minus, Plus, Camera, Sparkles, UserCheck, Trash2, Check, Save, RotateCcw, ClipboardCheck, Search } from "lucide-react";
import AppShell from "../shell/AppShell";
import { SubTabs, Sparkline, Field, useMoney } from "../components/ui";
import { PageHeader, ComingSoon, Disclaimer } from "../components/ops";
import { currentUser, toast, useBusiness, formatDate } from "../app";
import { TODAY, locationNames } from "../ledger";
import { PURCHASES, EXPIRY, INITIAL_WASTE, WASTE_REASONS, KEY_ITEMS, MENU, INGREDIENTS, ing, recipeStore, useRecipes, recipeCost, type Waste, type RecipeLine } from "../ops";

type Tab = "prices" | "expiry" | "waste" | "counts" | "recipes" | "usage";
const TABS: { key: Tab; label: string }[] = [{ key: "prices", label: "Purchase prices" }, { key: "expiry", label: "Expiry" }, { key: "waste", label: "Waste log" }, { key: "counts", label: "Key-item counts" }, { key: "recipes", label: "Recipes" }, { key: "usage", label: "Usage" }];
const daysLeft = (iso: string) => Math.round((new Date(iso + "T12:00:00").getTime() - new Date(TODAY + "T12:00:00").getTime()) / 86400000);

function Prices() {
  const money = useMoney();
  const [q, setQ] = useState("");
  const rows = PURCHASES.map((p) => { const last = p.history[p.history.length - 1], prior = p.history[p.history.length - 2]; return { p, last, prior, chg: (last - prior) / prior }; })
    .filter((r) => r.p.name.toLowerCase().includes(q.toLowerCase())).sort((a, b) => b.chg - a.chg);
  const ups = rows.filter((r) => r.chg > 0.005).length;
  return (
    <div style={{ display: "grid", gap: 12 }}>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
        <div className="input-icon" style={{ flex: "1 1 200px", maxWidth: 300 }}><Search /><input className="input input-sm" style={{ paddingLeft: 36 }} placeholder="Search items" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <span className="badge badge-danger">{ups} prices up since last order</span>
        <span className="xs muted" style={{ marginLeft: "auto" }}>From supplier bills read by AI · last 6 orders</span>
      </div>
      <div className="table-wrap h-scroll">
        <table className="table stack-sm" style={{ minWidth: 720 }}>
          <thead><tr><th>Item</th><th className="num">Last price</th><th className="num">Prior price</th><th className="num">Change</th><th>Trend</th></tr></thead>
          <tbody>{rows.map(({ p, last, prior, chg }) => {
            const up = chg > 0.005, down = chg < -0.005;
            return (
              <tr key={p.name}>
                <td><div style={{ fontWeight: 600 }}>{p.name}</div><div className="xs muted">{p.supplier} · {p.unit}</div></td>
                <td className="num" style={{ fontWeight: 650 }}>{money(last, true)}</td>
                <td className="num muted">{money(prior, true)}</td>
                <td className="num"><span style={{ display: "inline-flex", alignItems: "center", gap: 3, fontWeight: 650, color: up ? "var(--red)" : down ? "var(--green-600)" : "var(--muted)" }}>
                  {up ? <ArrowUpRight size={15} /> : down ? <ArrowDownRight size={15} /> : <Minus size={15} />}{(chg * 100).toFixed(1)}%</span></td>
                <td><Sparkline data={p.history} color={up ? "var(--red)" : down ? "var(--green-600)" : "var(--subtle)"} w={100} h={28} /></td>
              </tr>
            );
          })}</tbody>
        </table>
      </div>
    </div>
  );
}

function Expiry() {
  const biz = useBusiness();
  const locs = locationNames(biz.id);
  const [done, setDone] = useState<Record<string, string>>({});
  const rows = EXPIRY.map((e) => ({ e, d: daysLeft(e.expires) })).sort((a, b) => a.d - b.d);
  const chip = (d: number) => d < 0 ? { cls: "badge-danger", t: `Expired ${-d}d ago` } : d === 0 ? { cls: "badge-danger", t: "Expires today" } : d <= 2 ? { cls: "badge-danger", t: `${d} day${d > 1 ? "s" : ""} left` } : d <= 5 ? { cls: "badge-draft", t: `${d} days left` } : { cls: "badge-human", t: `${d} days left` };
  return (
    <div style={{ display: "grid", gap: 12 }}>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <span className="badge badge-danger badge-dot">{rows.filter((r) => r.d <= 2 && !done[r.e.id]).length} use or toss now</span>
        <span className="badge badge-draft badge-dot">{rows.filter((r) => r.d > 2 && r.d <= 5 && !done[r.e.id]).length} this week</span>
        <span className="badge badge-human badge-dot">{rows.filter((r) => r.d > 5).length} fine</span>
      </div>
      <div className="table-wrap">
        {rows.map(({ e, d }) => {
          const c = chip(d);
          return (
            <div key={e.id} className="m-item" style={{ opacity: done[e.id] ? 0.5 : 1, borderLeft: `4px solid ${d <= 2 ? "var(--red)" : d <= 5 ? "var(--amber)" : "var(--green-500)"}` }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div className="small" style={{ fontWeight: 600 }}>{e.product} <span className="muted xs">· {e.qty}</span></div>
                <div className="xs muted">{e.supplier} · received {formatDate(e.received).replace(", 2026", "")} · {locs[e.loc]} · lot {e.id}</div>
              </div>
              <div style={{ textAlign: "right", display: "grid", gap: 4, justifyItems: "end" }}>
                {done[e.id] ? <span className="badge badge-neutral">{done[e.id]}</span> : <span className={`badge ${c.cls}`}>{c.t}</span>}
                <span className="xs muted">{formatDate(e.expires).replace(", 2026", "")}</span>
              </div>
              {!done[e.id] && d <= 5 && (
                <div style={{ display: "flex", gap: 4 }}>
                  <button className="btn btn-ghost btn-sm" onClick={() => { setDone({ ...done, [e.id]: "Used" }); toast(`${e.product} marked used`); }}><Check /></button>
                  <button className="btn btn-ghost btn-sm" onClick={() => { setDone({ ...done, [e.id]: "Logged as waste" }); toast(`${e.product} added to waste log`); }}><Trash2 /></button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function WasteLog() {
  const money = useMoney();
  const user = currentUser();
  const [list, setList] = useState<Waste[]>(INITIAL_WASTE);
  const [form, setForm] = useState({ item: "", qty: "", cost: "", reason: "" });
  const [photo, setPhoto] = useState<string>("");
  const [aiGuess, setAiGuess] = useState("");
  const [thinking, setThinking] = useState(false);
  const total = list.reduce((t, w) => t + w.cost, 0);
  const onPhoto = (name: string) => {
    setPhoto(name); setThinking(true);
    setTimeout(() => { setThinking(false); setAiGuess("Spoiled"); setForm((f) => ({ ...f, item: f.item || "Hass avocados", reason: f.reason || "Spoiled" })); }, 1100);
  };
  const add = () => {
    setList([{ id: Date.now(), item: form.item, qty: form.qty, cost: Number(form.cost) || 0, photo: MENU[0].img, ai: aiGuess || form.reason, confirmed: form.reason, date: TODAY, by: user.name }, ...list]);
    toast("Waste logged");
    setForm({ item: "", qty: "", cost: "", reason: "" }); setPhoto(""); setAiGuess("");
  };
  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_360px]">
      <div style={{ display: "grid", gap: 10, alignContent: "start" }}>
        <div className="small muted">{list.length} entries · {money(total, true)} this week</div>
        {list.map((w) => (
          <div key={w.id} className="card fade-in" style={{ padding: 12, display: "flex", gap: 12, alignItems: "center" }}>
            <img src={w.photo} alt="" style={{ width: 64, height: 64, borderRadius: 12, objectFit: "cover", flexShrink: 0 }} />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
                <span className="small" style={{ fontWeight: 650 }}>{w.item}</span><span className="small num" style={{ fontWeight: 650, color: "var(--red)" }}>−{money(w.cost, true)}</span>
              </div>
              <div className="xs muted">{w.qty} · {formatDate(w.date).replace(", 2026", "")} · {w.by}</div>
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 6 }}>
                <span className="badge badge-ai"><Sparkles /> AI: {w.ai}</span>
                {w.confirmed ? <span className="badge badge-human"><UserCheck /> {w.confirmed === w.ai ? "Confirmed" : `Owner: ${w.confirmed}`}</span> : (
                  <>
                    <button className="badge badge-neutral" style={{ cursor: "pointer" }} onClick={() => setList(list.map((x) => x.id === w.id ? { ...x, confirmed: x.ai } : x))}><Check /> Confirm</button>
                    <select className="badge badge-neutral" style={{ cursor: "pointer", paddingRight: 4 }} value="" onChange={(e) => setList(list.map((x) => x.id === w.id ? { ...x, confirmed: e.target.value } : x))}>
                      <option value="" disabled>Change…</option>{WASTE_REASONS.map((r) => <option key={r}>{r}</option>)}
                    </select>
                  </>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
      <div className="card" style={{ padding: 18, display: "grid", gap: 12, alignSelf: "start", position: "sticky", top: 130 }}>
        <div style={{ fontWeight: 700 }}>Add waste</div>
        <label style={{ display: "grid", placeItems: "center", gap: 6, padding: 20, borderRadius: 16, border: "2px dashed var(--line)", background: photo ? "var(--green-50)" : "var(--bg)", cursor: "pointer", textAlign: "center" }}>
          <span style={{ width: 52, height: 52, borderRadius: 999, background: "var(--green-700)", color: "#fff", display: "grid", placeItems: "center", boxShadow: "0 8px 20px -6px rgba(23,87,63,.5)" }}><Camera size={22} /></span>
          <span className="small" style={{ fontWeight: 600 }}>{photo || "Snap a photo"}</span>
          <span className="xs muted">{thinking ? "AI is looking…" : aiGuess ? `AI suggests: ${aiGuess}` : "AI suggests the item and reason"}</span>
          <input type="file" accept="image/*" capture="environment" style={{ display: "none" }} onChange={(e) => e.target.files?.[0] && onPhoto(e.target.files[0].name)} />
        </label>
        {!photo && <button className="btn btn-ghost btn-sm" onClick={() => onPhoto("IMG_2041.jpg")}>Use sample photo</button>}
        <Field label="Item"><input className="input input-sm" value={form.item} onChange={(e) => setForm({ ...form, item: e.target.value })} placeholder="e.g. Croissants" /></Field>
        <div className="grid grid-cols-2 gap-2">
          <Field label="Quantity"><input className="input input-sm" value={form.qty} onChange={(e) => setForm({ ...form, qty: e.target.value })} placeholder="12 pcs" /></Field>
          <Field label="Est. cost"><input className="input input-sm" inputMode="decimal" value={form.cost} onChange={(e) => setForm({ ...form, cost: e.target.value.replace(/[^\d.]/g, "") })} placeholder="0.00" /></Field>
        </div>
        <Field label="Reason">
          <select className="input input-sm" value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })}><option value="">Choose…</option>{WASTE_REASONS.map((r) => <option key={r}>{r}</option>)}</select>
        </Field>
        {aiGuess && <span className="badge badge-ai" style={{ justifySelf: "start" }}><Sparkles /> AI-suggested reason: {aiGuess}</span>}
        <button className="btn btn-primary" disabled={!form.item || !form.qty || !form.reason} onClick={add}><Plus /> Log waste</button>
      </div>
    </div>
  );
}

function Counts() {
  const [vals, setVals] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState(false);
  const filled = KEY_ITEMS.filter((k) => vals[k.name] !== undefined && vals[k.name] !== "").length;
  const step = (name: string, d: number, exp: number) => setVals((v) => ({ ...v, [name]: String(Math.max(0, Math.round(((Number(v[name] ?? exp) || 0) + d) * 10) / 10)) }));
  const variances = KEY_ITEMS.map((k) => ({ k, v: Number(vals[k.name] ?? k.expected) - k.expected })).filter((x) => Math.abs(x.v) / x.k.expected > 0.1);
  return (
    <div style={{ maxWidth: 480, margin: "0 auto", width: "100%", display: "grid", gap: 12 }}>
      <div className="card" style={{ padding: 16, display: "flex", alignItems: "center", gap: 12 }}>
        <div className="icon-tile"><ClipboardCheck /></div>
        <div style={{ flex: 1 }}><div style={{ fontWeight: 650 }}>Weekly key-item count</div><div className="xs muted">Top 15 items · {formatDate(TODAY)}</div></div>
        <span className="small num" style={{ fontWeight: 700 }}>{filled}/15</span>
      </div>
      <div style={{ height: 6, borderRadius: 6, background: "var(--bg-2)", overflow: "hidden" }}><div style={{ height: "100%", width: `${(filled / 15) * 100}%`, background: "var(--green-600)", transition: "width .3s" }} /></div>
      {submitted ? (
        <div className="card fade-rise" style={{ padding: 20, textAlign: "center", display: "grid", gap: 10 }}>
          <div className="icon-tile" style={{ margin: "0 auto", width: 52, height: 52 }}><Check /></div>
          <div style={{ fontWeight: 700 }}>Count submitted</div>
          <div className="small muted">{variances.length ? `${variances.length} items differ more than 10% from expected. Your bookkeeper will review them:` : "Everything is within 10% of expected."}</div>
          {variances.map(({ k, v }) => <div key={k.name} className="small" style={{ display: "flex", justifyContent: "space-between" }}><span>{k.name}</span><span className="num" style={{ color: v < 0 ? "var(--red)" : "var(--green-700)", fontWeight: 650 }}>{v > 0 ? "+" : ""}{Math.round(v * 10) / 10} {k.unit}</span></div>)}
          <button className="btn btn-secondary" onClick={() => { setSubmitted(false); setVals({}); }}><RotateCcw /> Start a new count</button>
        </div>
      ) : (
        <>
          <div className="card" style={{ overflow: "hidden" }}>
            {KEY_ITEMS.map((k) => {
              const has = vals[k.name] !== undefined && vals[k.name] !== "";
              return (
                <div key={k.name} className="check-row" style={{ padding: "10px 12px" }}>
                  <span className={`checkbox ${has ? "on" : ""}`} style={{ width: 20, height: 20 }}>{has && <Check />}</span>
                  <div style={{ flex: 1, minWidth: 0 }}><div className="small truncate" style={{ fontWeight: 600 }}>{k.name}</div><div className="xs muted">{k.unit} · expected {k.expected}</div></div>
                  <button className="icon-btn" style={{ width: 36, height: 36, border: "1px solid var(--line)" }} onClick={() => step(k.name, -1, k.expected)} aria-label="Decrease"><Minus size={16} /></button>
                  <input className="input num" inputMode="decimal" style={{ width: 64, height: 40, textAlign: "center", padding: 0, fontWeight: 650 }} placeholder={String(k.expected)} value={vals[k.name] ?? ""} onChange={(e) => setVals({ ...vals, [k.name]: e.target.value.replace(/[^\d.]/g, "") })} />
                  <button className="icon-btn" style={{ width: 36, height: 36, border: "1px solid var(--line)" }} onClick={() => step(k.name, 1, k.expected)} aria-label="Increase"><Plus size={16} /></button>
                </div>
              );
            })}
          </div>
          <button className="btn btn-primary btn-lg btn-block" disabled={filled < 15} onClick={() => { setSubmitted(true); toast("Count submitted. Variances flagged for review."); }}>{filled < 15 ? `Count ${15 - filled} more items` : "Submit count"}</button>
          <button className="btn btn-ghost btn-sm" onClick={() => setVals(Object.fromEntries(KEY_ITEMS.map((k) => [k.name, String(Math.round(k.expected * (0.85 + Math.random() * 0.25) * 10) / 10)])))}>Fill sample counts</button>
        </>
      )}
    </div>
  );
}

function Recipes() {
  const money = useMoney();
  const recipes = useRecipes();
  const [item, setItem] = useState(MENU[0].id);
  const [lines, setLines] = useState<RecipeLine[]>(recipes[MENU[0].id]);
  const menu = MENU.find((m) => m.id === item)!;
  const cost = recipeCost(lines);
  const pct = cost / menu.price;
  const dirty = JSON.stringify(lines) !== JSON.stringify(recipes[item]);
  const pick = (id: string) => { setItem(id); setLines(recipes[id]); };
  const sorted = useMemo(() => [...INGREDIENTS].sort((a, b) => a.name.localeCompare(b.name)), []);
  return (
    <div className="grid gap-4 lg:grid-cols-[260px_1fr]">
      <div className="card" style={{ padding: 8, alignSelf: "start" }}>
        {MENU.map((m) => {
          const c = recipeCost(recipes[m.id]);
          return (
            <button key={m.id} onClick={() => pick(m.id)} className="dropdown-item" style={{ background: item === m.id ? "var(--green-50)" : undefined, padding: 8 }}>
              <img className="thumb" src={m.img} alt="" style={{ width: 32, height: 32 }} />
              <span style={{ flex: 1, minWidth: 0 }}><span className="truncate" style={{ display: "block", fontWeight: 600 }}>{m.name}</span><span className="xs muted">{((c / m.price) * 100).toFixed(0)}% food cost</span></span>
            </button>
          );
        })}
      </div>
      <div className="card" style={{ padding: 18, display: "grid", gap: 14 }}>
        <div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
          <img src={menu.img} alt="" style={{ width: 56, height: 56, borderRadius: 14, objectFit: "cover" }} />
          <div style={{ flex: 1 }}><div style={{ fontWeight: 700, fontSize: "1.05rem" }}>{menu.name}</div><div className="xs muted">Menu price {money(menu.price, true)} · {menu.category}</div></div>
          <div style={{ textAlign: "right" }}>
            <div className="xs muted">Plate cost</div>
            <div className="serif num" style={{ fontSize: 28, fontWeight: 600 }}>{money(cost, true)}</div>
            <span className={`badge ${pct <= 0.3 ? "badge-human" : pct <= 0.35 ? "badge-draft" : "badge-danger"}`}>{(pct * 100).toFixed(1)}% food cost · target ≤30%</span>
          </div>
        </div>
        <div className="h-scroll">
          <div style={{ minWidth: 520, display: "grid", gap: 6 }}>
            <div className="grid grid-cols-[1.6fr_100px_70px_90px_36px] gap-2 xs muted" style={{ fontWeight: 600 }}><span>Ingredient</span><span style={{ textAlign: "right" }}>Portion</span><span>Unit</span><span style={{ textAlign: "right" }}>Cost</span><span /></div>
            {lines.map((l, i) => (
              <div key={i} className="grid grid-cols-[1.6fr_100px_70px_90px_36px] gap-2 fade-in" style={{ alignItems: "center" }}>
                <select className="input input-sm" value={l.ing} onChange={(e) => setLines(lines.map((x, j) => j === i ? { ...x, ing: e.target.value } : x))}>{sorted.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}</select>
                <input className="input input-sm num" style={{ textAlign: "right" }} inputMode="decimal" value={l.qty} onChange={(e) => setLines(lines.map((x, j) => j === i ? { ...x, qty: Number(e.target.value.replace(/[^\d.]/g, "")) || 0 } : x))} />
                <span className="xs muted">{ing(l.ing).unit}</span>
                <span className="small num" style={{ textAlign: "right", fontWeight: 600 }}>{money(ing(l.ing).cost * l.qty, true)}</span>
                <button className="icon-btn" style={{ width: 34, height: 34 }} onClick={() => setLines(lines.filter((_, j) => j !== i))} aria-label="Remove"><Trash2 size={15} /></button>
              </div>
            ))}
            <button className="btn btn-ghost btn-sm" style={{ justifySelf: "start" }} onClick={() => setLines([...lines, { ing: "micro", qty: 5 }])}><Plus /> Add ingredient</button>
          </div>
        </div>
        <div style={{ display: "flex", height: 10, borderRadius: 6, overflow: "hidden", gap: 1 }}>
          {lines.map((l, i) => <div key={i} title={`${ing(l.ing).name}: ${money(ing(l.ing).cost * l.qty, true)}`} style={{ flexGrow: ing(l.ing).cost * l.qty, background: `hsl(${150 - i * 28} 45% ${32 + i * 7}%)` }} />)}
        </div>
        <div style={{ display: "flex", gap: 8, justifyContent: "space-between", flexWrap: "wrap", alignItems: "center" }}>
          <span className="small">Margin at menu price: <strong>{money(menu.price - cost, true)}</strong> ({((1 - pct) * 100).toFixed(1)}%) · Price for 30% food cost: <strong>{money(cost / 0.3, true)}</strong></span>
          <div style={{ display: "flex", gap: 8 }}>
            <button className="btn btn-ghost btn-sm" disabled={!dirty} onClick={() => setLines(recipes[item])}><RotateCcw /> Reset</button>
            <button className="btn btn-primary btn-sm" disabled={!dirty} onClick={() => { recipeStore.save(item, lines); toast(`${menu.name} plate cost updated to ${money(cost, true)} everywhere`); }}><Save /> Save recipe</button>
          </div>
        </div>
        <Disclaimer />
      </div>
    </div>
  );
}

export default function Inventory() {
  const [tab, setTab] = useState<Tab>("prices");
  return (
    <AppShell title="Inventory">
      <div style={{ display: "grid", gap: 16, maxWidth: 1280 }}>
        <PageHeader title="Inventory & perishables" sub={<>Food & beverage inventory · counts feed your month-end inventory adjustment</>} />
        <div className="card" style={{ padding: "0 6px", position: "sticky", top: 64, zIndex: 20 }}><SubTabs tabs={TABS} value={tab} onChange={setTab} /></div>
        <div key={tab} className="fade-in">
          {tab === "prices" && <Prices />}
          {tab === "expiry" && <Expiry />}
          {tab === "waste" && <WasteLog />}
          {tab === "counts" && <Counts />}
          {tab === "recipes" && <Recipes />}
          {tab === "usage" && (
            <div style={{ display: "grid", gap: 14 }}>
              <ComingSoon title="Actual vs theoretical usage" tag="P2 · Coming soon" desc="Compare what your recipes say you should have used (from item sales) with what you actually used (from counts and purchases), so you can pinpoint over-portioning, waste and theft by ingredient." />
              <div className="grid gap-3 sm:grid-cols-3" style={{ opacity: 0.55, pointerEvents: "none" }}>
                {["Avocado: theoretical 1,180 · actual 1,262", "Chicken: theoretical 91 kg · actual 97 kg", "Cheddar: theoretical 68 kg · actual 66 kg"].map((t) => <div key={t} className="card card-pad small">{t}<div className="skeleton" style={{ height: 40, marginTop: 10 }} /></div>)}
              </div>
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}
