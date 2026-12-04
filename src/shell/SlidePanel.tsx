import { useEffect, useMemo, useRef, useState } from "react";
import { X, Sparkles, Inbox, Send, UserCheck, Play, Pause, Mic, Paperclip, ArrowRight } from "lucide-react";
import { panel, toast, usePanel, currentUser, navigate } from "../app";
import { useLedger, metrics, PERIODS, TODAY } from "../ledger";
import { threads } from "../hub";
import { AiLabel, Disclaimer, useFocusTrap } from "../components/ui";

type Msg = { id: number; from: "me" | "ai" | "human"; text: string; chart?: boolean; pending?: boolean };

function useFoodTrend() {
  const s = useLedger();
  return useMemo(() => PERIODS.map((p) => ({ m: p.short.slice(0, 3), v: metrics(s, p.start, p.end > TODAY ? TODAY : p.end).foodPct * 100 })), [s]);
}

function MiniBarChart() {
  const data = useFoodTrend();
  const max = 36;
  return (
    <div style={{ marginTop: 10, padding: 12, background: "var(--surface)", borderRadius: 12, border: "1px solid var(--line)" }}>
      <div className="xs muted" style={{ fontWeight: 600, marginBottom: 8, display: "flex", justifyContent: "space-between" }}><span>Food cost % of sales</span><span>Target ≤ 30%</span></div>
      <div style={{ display: "flex", alignItems: "flex-end", gap: 14, height: 90, position: "relative" }} role="img" aria-label={`Food cost: ${data.map((d) => `${d.m} ${d.v.toFixed(1)}%`).join(", ")}`}>
        <div style={{ position: "absolute", left: 0, right: 0, bottom: `${(30 / max) * 78 + 14}%`, borderTop: "1.5px dashed var(--subtle)" }} />
        {data.map((d, i) => (
          <div key={d.m} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 4, height: "100%", justifyContent: "flex-end" }}>
            <span className="xs num" style={{ fontWeight: 650, color: d.v > 30 ? "var(--red)" : "var(--green-700)", fontSize: 10 }}>{d.v.toFixed(1)}%</span>
            <div className="grow-bar" style={{ width: "100%", height: `${(d.v / max) * 70}%`, borderRadius: "5px 5px 2px 2px", background: i === data.length - 1 ? "var(--green-700)" : "var(--green-200)", animationDelay: `${i * 70}ms` }} />
            <span className="xs muted" style={{ fontSize: 10 }}>{d.m}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function VoiceNote() {
  const [playing, setPlaying] = useState(false);
  const [t, setT] = useState(0);
  const total = 34;
  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => setT((x) => { if (x >= total) { setPlaying(false); return 0; } return x + 0.25; }), 250);
    return () => clearInterval(id);
  }, [playing]);
  const bars = [6, 12, 9, 16, 20, 14, 8, 18, 22, 12, 7, 15, 19, 10, 6, 13, 17, 21, 11, 8, 14, 18, 9, 12];
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 10px", background: "var(--green-50)", border: "1px solid var(--green-200)", borderRadius: 12, marginTop: 8 }}>
      <button onClick={() => setPlaying((p) => !p)} aria-label={playing ? "Pause voice note" : "Play voice note"} style={{ width: 32, height: 32, borderRadius: 999, border: 0, background: "var(--green-700)", color: "#fff", display: "grid", placeItems: "center", flexShrink: 0 }}>
        {playing ? <Pause size={14} /> : <Play size={14} style={{ marginLeft: 2 }} />}
      </button>
      <div style={{ display: "flex", alignItems: "center", gap: 2, flex: 1, height: 24 }} aria-hidden>{bars.map((h, i) => <span key={i} style={{ flex: 1, height: h, borderRadius: 2, background: i / bars.length <= t / total ? "var(--green-700)" : "var(--green-200)" }} />)}</div>
      <span className="xs num muted">0:{String(Math.floor(playing || t ? t : total)).padStart(2, "0")}</span>
    </div>
  );
}

function AiTab() {
  const user = currentUser();
  const trend = useFoodTrend();
  const [last, prev] = [trend[trend.length - 1], trend[trend.length - 2]];
  const up = last.v > prev.v;
  const [askHuman, setAskHuman] = useState(false);
  const [input, setInput] = useState("");
  const [msgs, setMsgs] = useState<Msg[]>(() => [
    { id: 1, from: "me", text: "How is my food cost trending?" },
    { id: 2, from: "ai", text: `Food cost is ${last.v.toFixed(1)}% of sales in November so far, ${up ? "up" : "down"} from ${prev.v.toFixed(1)}% in October. ${up ? "Produce is the main driver: avocado cases are up 19% since September." : "Lower Sysco volume helped, even though avocado cases are up 19% since September."} You're ${last.v <= 30 ? "inside" : "above"} your 30% target.`, chart: true },
    { id: 3, from: "ai", text: "Want me to flag the dishes most exposed to avocado prices, or ask Dana to cover it on your next call?" },
  ]);
  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const { prompt } = usePanel();
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth" }); }, [msgs]);
  useEffect(() => {
    if (!prompt) return;
    setInput(prompt.text);
    setAskHuman(!!prompt.human);
    setTimeout(() => inputRef.current?.focus(), 220);
  }, [prompt?.nonce]); // eslint-disable-line react-hooks/exhaustive-deps

  const send = () => {
    const text = input.trim();
    if (!text) return;
    const id = Date.now();
    setMsgs((m) => [...m, { id, from: "me", text }, { id: id + 1, from: askHuman ? "human" : "ai", text: "", pending: true }]);
    setInput("");
    setTimeout(() => {
      setMsgs((m) => m.map((x) => x.id === id + 1 ? { ...x, pending: false, text: askHuman ? "Thanks, got it! I'll look into this and reply by end of day. — Dana" : `Based on your books for the last 90 days, "${text}" mostly comes down to cost of goods and delivery-app commissions. I've linked the details in Financials. Want me to send it to Dana for review?` } : x));
      if (askHuman) toast("Sent to your bookkeeper. Typical reply: same day.");
    }, 1100);
  };

  return (
    <>
      <div className="scroll-thin" style={{ flex: 1, overflowY: "auto", padding: 16, display: "flex", flexDirection: "column", gap: 12 }} aria-live="polite">
        {msgs.map((m) => (
          <div key={m.id} className="fade-in" style={{ display: "flex", flexDirection: "column", alignItems: m.from === "me" ? "flex-end" : "flex-start" }}>
            {m.from !== "me" && <span className={`badge ${m.from === "ai" ? "badge-ai" : "badge-human"}`} style={{ marginBottom: 4 }}>{m.from === "ai" ? <><Sparkles /> METZ AI</> : <><UserCheck /> Dana · Bookkeeper</>}</span>}
            <div className={`bubble ${m.from === "me" ? "me" : "them"}`} style={m.chart ? { maxWidth: "100%" } : undefined}>
              {m.pending ? <span className="muted">Typing<span className="caret" /></span> : m.text}
              {m.chart && <MiniBarChart />}
            </div>
            {m.from === "ai" && !m.pending && <AiLabel style={{ marginTop: 4 }} />}
          </div>
        ))}
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          {["What's my prime cost?", "Top 5 expenses this month", "Am I on track for HST?"].map((s) => <button key={s} className="badge badge-neutral" style={{ height: 28, cursor: "pointer" }} onClick={() => setInput(s)}>{s}</button>)}
        </div>
        <Disclaimer />
        <div ref={endRef} />
      </div>
      <div style={{ borderTop: "1px solid var(--line)", padding: 12 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "4px 4px 10px" }}>
          <button className={`switch ${askHuman ? "on" : ""}`} onClick={() => setAskHuman((v) => !v)} aria-pressed={askHuman} aria-label="Ask my bookkeeper instead of AI" />
          <span className="small" style={{ fontWeight: 600 }}>Ask my bookkeeper</span>
          <span className="xs muted" style={{ marginLeft: "auto" }}>{askHuman ? "Dana replies same day" : "AI answers instantly"}</span>
        </div>
        <div style={{ display: "flex", gap: 8, alignItems: "center", border: "1px solid var(--line)", borderRadius: 14, padding: 6, background: "var(--surface)" }}>
          <button className="icon-btn" style={{ width: 32, height: 32 }} aria-label="Attach a file" onClick={() => { panel.close(); navigate("upload.html"); }}><Paperclip size={16} /></button>
          <input ref={inputRef} aria-label="Message" value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => e.key === "Enter" && send()} placeholder={askHuman ? "Message Dana…" : `Ask anything, ${user.name.split(" ")[0]}…`} style={{ flex: 1, border: 0, outline: 0, font: "inherit", fontSize: 14, background: "transparent", minWidth: 0 }} />
          <button className="btn btn-primary btn-sm btn-icon" onClick={send} aria-label="Send" style={{ background: askHuman ? undefined : "var(--ai)" }}><Send /></button>
        </div>
      </div>
    </>
  );
}

function InboxTab() {
  const all = threads.use();
  const [active, setActive] = useState<string | null>(null);
  return (
    <div className="scroll-thin" style={{ flex: 1, overflowY: "auto" }}>
      {all.slice(0, 6).map((t) => {
        const last = t.messages.filter((m) => !m.internal).slice(-1)[0];
        return (
          <div key={t.id} style={{ borderBottom: "1px solid var(--line-2)", background: active === t.id ? "var(--bg)" : "transparent" }}>
            <button onClick={() => setActive(active === t.id ? null : t.id)} aria-expanded={active === t.id} style={{ display: "block", width: "100%", textAlign: "left", border: 0, background: "none", padding: "14px 16px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                {t.unread && <span style={{ width: 7, height: 7, borderRadius: 9, background: "var(--green-600)" }} aria-label="Unread" />}
                <span className={`badge ${t.kind === "AI" ? "badge-ai" : "badge-human"}`}>{t.kind === "AI" ? <Sparkles /> : <UserCheck />} {t.kind}</span>
                <span className="xs muted truncate" style={{ flex: 1 }}>{last?.name}</span>
                <span className="xs muted">{t.updated}</span>
              </div>
              <div className="small" style={{ fontWeight: t.unread ? 650 : 550, marginTop: 6 }}>{t.subject}</div>
              <div className="xs muted" style={{ marginTop: 2, display: "-webkit-box", WebkitLineClamp: active === t.id ? 6 : 1, WebkitBoxOrient: "vertical", overflow: "hidden" }}>{last?.voice ? (last.voice.translation ?? "Voice note") : last?.text}</div>
            </button>
            {active === t.id && last?.voice && <div style={{ padding: "0 16px 12px" }}><VoiceNote /></div>}
          </div>
        );
      })}
      <div style={{ padding: 16, display: "grid", gap: 8 }}>
        <button className="btn btn-primary btn-block" onClick={() => { panel.close(); navigate("inbox.html"); }}>Open full inbox <ArrowRight /></button>
        <button className="btn btn-secondary btn-block" onClick={() => { panel.close(); navigate("inbox.html"); toast("Tap the microphone in the composer to record", "ai"); }}><Mic /> Record a voice note</button>
      </div>
    </div>
  );
}

export default function SlidePanel() {
  const { open, tab } = usePanel();
  const unread = threads.use().filter((t) => t.unread).length;
  const ref = useFocusTrap<HTMLElement>(open, panel.close);
  return (
    <>
      <div className={`panel-scrim ${open ? "open" : ""}`} onClick={panel.close} />
      <aside ref={ref} className={`panel ${open ? "open" : ""}`} aria-hidden={!open} aria-label="AI and inbox panel" role="dialog" inert={!open}>
        <div style={{ padding: "14px 14px 12px", borderBottom: "1px solid var(--line)", display: "flex", gap: 10, alignItems: "center" }}>
          <div className="tabs" style={{ flex: 1 }} role="tablist">
            <button role="tab" aria-selected={tab === "ai"} className={tab === "ai" ? "active" : ""} onClick={() => panel.setTab("ai")}><Sparkles /> AI</button>
            <button role="tab" aria-selected={tab === "inbox"} className={tab === "inbox" ? "active" : ""} onClick={() => panel.setTab("inbox")}><Inbox /> Inbox {unread > 0 && <span className="badge badge-human" style={{ height: 18, padding: "0 6px" }}>{unread}</span>}</button>
          </div>
          <button className="icon-btn" onClick={panel.close} aria-label="Close panel"><X /></button>
        </div>
        {tab === "ai" ? <AiTab /> : <InboxTab />}
      </aside>
    </>
  );
}
