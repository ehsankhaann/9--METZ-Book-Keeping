import { useEffect, useMemo, useRef, useState } from "react";
import { Search, Sparkles, UserCheck, Send, Mic, Square, Play, Pause, Languages, Loader2, Lock, ArrowLeft, Paperclip, CalendarPlus, FileText, Link2, CheckCircle2, Info, PanelRight, AtSign, Plus, Shield } from "lucide-react";
import AppShell from "../shell/AppShell";
import { DrillDrawer, drill, StatusBadge } from "../components/Drill";
import { useMoney } from "../components/ui";
import { currentUser, navigate, toast, formatDate } from "../app";
import { useLedger, txnSummary, TODAY } from "../ledger";
import { threads, plan, PLAN_HOURS, hoursUsed, type Msg, type Who, type Voice } from "../hub";

type Mode = "ai" | "bookkeeper" | "tag";
const WHO: Record<Who, { bg: string; label: string; badge: string }> = {
  owner: { bg: "linear-gradient(135deg,var(--green-600),var(--green-900))", label: "Owner", badge: "badge-neutral" },
  ai: { bg: "linear-gradient(135deg,#7c6cf0,#4a3bc4)", label: "AI", badge: "badge-ai" },
  bookkeeper: { bg: "linear-gradient(135deg,#b7791f,#7c4f10)", label: "Bookkeeper", badge: "badge-human" },
  admin: { bg: "linear-gradient(135deg,#1d5fd1,#0f3a85)", label: "Admin", badge: "badge-info" },
};
const daysTo = (iso: string) => Math.round((new Date(iso + "T12:00:00").getTime() - new Date(TODAY + "T12:00:00").getTime()) / 86400000);
const DueChip = ({ due, done }: { due: string; done?: boolean }) => {
  if (done) return <span className="badge badge-human"><CheckCircle2 /> Done</span>;
  const d = daysTo(due);
  return <span className={`badge ${d < 0 ? "badge-danger" : d <= 3 ? "badge-draft" : "badge-neutral"}`}>{d < 0 ? `Overdue ${-d}d` : d === 0 ? "Due today" : `Due ${formatDate(due).replace(/, \d{4}/, "")}`}</span>;
};

function Avatar({ m }: { m: Msg }) {
  const init = m.from === "ai" ? <Sparkles size={15} /> : m.name.split(" ").map((w) => w[0]).join("").slice(0, 2);
  return <span className="avatar" style={{ width: 34, height: 34, background: WHO[m.from].bg, fontSize: 12 }}>{init}</span>;
}

function VoiceBubble({ v }: { v: Voice }) {
  const [playing, setPlaying] = useState(false);
  const [t, setT] = useState(0);
  const [showTr, setShowTr] = useState(!!v.translation);
  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => setT((x) => (x >= v.secs ? (setPlaying(false), 0) : x + 0.5)), 500);
    return () => clearInterval(id);
  }, [playing, v.secs]);
  const bars = [8, 14, 10, 18, 22, 12, 7, 16, 20, 11, 6, 15, 19, 9, 13, 17, 21, 10, 8, 14, 18, 9, 12, 16];
  return (
    <div style={{ display: "grid", gap: 8, minWidth: 240 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <button onClick={() => setPlaying(!playing)} aria-label="Play voice note" style={{ width: 32, height: 32, borderRadius: 99, border: 0, background: "var(--green-700)", color: "#fff", display: "grid", placeItems: "center" }}>{playing ? <Pause size={14} /> : <Play size={14} />}</button>
        <div style={{ display: "flex", gap: 2, alignItems: "center", flex: 1, height: 24 }}>{bars.map((h, i) => <span key={i} style={{ flex: 1, height: h, borderRadius: 2, background: i / bars.length <= t / v.secs ? "var(--green-700)" : "var(--green-200)" }} />)}</div>
        <span className="xs num muted">0:{String(Math.floor(playing || t ? t : v.secs)).padStart(2, "0")}</span>
      </div>
      {v.translation && (
        <button className="xs link" style={{ border: 0, background: "none", justifySelf: "start", padding: 0 }} onClick={() => setShowTr(!showTr)}><Languages size={13} /> {showTr ? "Hide" : "Show"} transcript</button>
      )}
      {showTr && v.translation && (
        <div className="fade-in" style={{ padding: 10, borderRadius: 10, background: "var(--surface)", border: "1px solid var(--line)" }}>
          <div className="xs muted">{v.lang} · original</div><div className="small">{v.transcript}</div>
          <div className="xs muted" style={{ marginTop: 6 }}>English · translated by AI</div><div className="small" style={{ fontWeight: 550 }}>{v.translation}</div>
        </div>
      )}
    </div>
  );
}

function Recorder({ onDone, onCancel }: { onDone: (v: Voice) => void; onCancel: () => void }) {
  const [phase, setPhase] = useState<"rec" | "done" | "transcribing" | "ready">("rec");
  const [secs, setSecs] = useState(0);
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (phase !== "rec") return;
    const id = setInterval(() => { setSecs((s) => s + 1); setTick((t) => t + 1); }, 1000);
    const id2 = setInterval(() => setTick((t) => t + 1), 120);
    return () => { clearInterval(id); clearInterval(id2); };
  }, [phase]);
  const voice: Voice = { secs: Math.max(secs, 3), lang: "French (detected)", transcript: "Bonjour Dana, est-ce qu'on peut déplacer notre appel de jeudi à vendredi matin? J'ai aussi une facture Sysco à vous envoyer.", translation: "Hi Dana, can we move our Thursday call to Friday morning? I also have a Sysco invoice to send you." };
  return (
    <div className="fade-in" style={{ padding: 12, borderRadius: 14, background: phase === "rec" ? "var(--red-100)" : "var(--bg)", border: "1px solid var(--line)", display: "grid", gap: 10 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        {phase === "rec" ? <span className="pulse-dot" style={{ width: 10, height: 10, borderRadius: 99, background: "var(--red)", color: "var(--red)" }} /> : <Mic size={16} color="var(--green-700)" />}
        <div style={{ display: "flex", gap: 2, alignItems: "center", flex: 1, height: 28 }}>
          {Array.from({ length: 36 }, (_, i) => <span key={i} style={{ flex: 1, borderRadius: 2, background: phase === "rec" ? "var(--red)" : "var(--green-600)", height: phase === "rec" ? 4 + Math.abs(Math.sin((i + tick) * 0.7) * Math.cos(i * 0.3 + tick * 0.2)) * 24 : 4 + Math.abs(Math.sin(i * 0.9)) * 18, transition: "height .12s" }} />)}
        </div>
        <span className="small num" style={{ fontWeight: 650 }}>0:{String(secs).padStart(2, "0")}</span>
        {phase === "rec" ? <button className="btn btn-danger btn-sm" onClick={() => setPhase("done")}><Square /> Stop</button> : <button className="btn btn-ghost btn-sm" onClick={onCancel}>Discard</button>}
      </div>
      {phase === "done" && (
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <button className="btn btn-ai btn-sm" onClick={() => { setPhase("transcribing"); setTimeout(() => setPhase("ready"), 1300); }}><Languages /> Transcribe & translate</button>
          <button className="btn btn-primary btn-sm" onClick={() => onDone({ secs: voice.secs, lang: "French", transcript: "" })}><Send /> Send voice note</button>
        </div>
      )}
      {phase === "transcribing" && <div className="small muted" style={{ display: "flex", gap: 8, alignItems: "center" }}><Loader2 size={15} className="animate-spin" /> Transcribing and translating…</div>}
      {phase === "ready" && (
        <div className="fade-rise" style={{ display: "grid", gap: 8 }}>
          <div style={{ padding: 12, borderRadius: 12, background: "var(--surface)", border: "1px solid #dcd6ff" }}>
            <span className="badge badge-ai"><Sparkles /> AI transcript</span>
            <div className="xs muted" style={{ marginTop: 8 }}>{voice.lang}</div><div className="small">{voice.transcript}</div>
            <div className="xs muted" style={{ marginTop: 8 }}>English translation</div><div className="small" style={{ fontWeight: 600 }}>{voice.translation}</div>
          </div>
          <button className="btn btn-primary btn-sm" style={{ justifySelf: "start" }} onClick={() => onDone(voice)}><Send /> Send with transcript</button>
        </div>
      )}
    </div>
  );
}

export default function Inbox() {
  const all = threads.use();
  const p = plan.use();
  const used = hoursUsed.use();
  const s = useLedger();
  const money = useMoney();
  const user = currentUser();
  const staff = user.role !== "Owner";
  const [activeId, setActiveId] = useState(all[0].id);
  const [mobileView, setMobileView] = useState<"list" | "thread">("list");
  const [showCtx, setShowCtx] = useState(true);
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<"All" | "Requests" | "AI" | "Human" | "Unread">("All");
  const [mode, setMode] = useState<Mode>("ai");
  const [tag, setTag] = useState("@bookkeeper");
  const [text, setText] = useState("");
  const [internal, setInternal] = useState(false);
  const [recording, setRecording] = useState(false);
  const [typing, setTyping] = useState<Who | null>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const t = all.find((x) => x.id === activeId) ?? all[0];
  const ph = PLAN_HOURS[p];

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" }); }, [t.messages.length, typing, activeId]);

  const list = useMemo(() => all.filter((x) => (filter === "All" || (filter === "Requests" ? !!x.request : filter === "Unread" ? x.unread : x.kind === filter)) && `${x.subject} ${x.messages.map((m) => m.text).join(" ")}`.toLowerCase().includes(q.toLowerCase())), [all, filter, q]);
  const linkedTxn = t.link?.type === "txn" ? s.txns.find((x) => x.vendor === (t.link as { vendor: string }).vendor) : undefined;

  const open = (id: string) => { setActiveId(id); setMobileView("thread"); threads.set((ts) => ts.map((x) => x.id === id ? { ...x, unread: false } : x)); };
  const push = (id: string, m: Omit<Msg, "id" | "time">) => threads.set((ts) => ts.map((x) => x.id === id ? { ...x, updated: "Just now", messages: [...x.messages, { ...m, id: Date.now() + Math.random(), time: "Just now" }] } : x));

  const send = (voice?: Voice) => {
    const body = text.trim();
    if (!body && !voice) return;
    const fromWho: Who = user.role === "Owner" ? "owner" : user.role === "Admin" ? "admin" : "bookkeeper";
    const effective: Mode = mode === "tag" ? (tag === "@AI" ? "ai" : "bookkeeper") : mode;
    push(t.id, { from: fromWho, name: user.name, text: mode === "tag" ? `${tag} ${body}` : body, internal: staff && internal, voice, tag: mode === "tag" ? tag : undefined });
    setText(""); setRecording(false);
    if (staff && internal) { toast("Internal note saved. Only METZ staff can see it."); return; }
    if (effective === "ai") {
      setTyping("ai");
      setTimeout(() => {
        setTyping(null);
        push(t.id, { from: "ai", name: "METZ AI", text: linkedTxn ? `${linkedTxn.description} was ${money(Math.abs(txnSummary(linkedTxn).amount), true)} on ${formatDate(linkedTxn.date)}. It's currently "${linkedTxn.status}". I can re-categorize it or pass it to Dana. Just say which.` : "Here's what I found in your books: November is tracking well, with prime cost under target. Want me to loop in Dana for a second look?" });
      }, 1200);
    } else {
      if (tag === "@admin" && mode === "tag") toast("Sent to METZ admin team");
      else { hoursUsed.set((h) => Math.round((h + 0.1) * 10) / 10); toast("Sent to Dana. She usually replies the same day."); }
      setTimeout(() => { setTyping("bookkeeper"); setTimeout(() => { setTyping(null); push(t.id, { from: "bookkeeper", name: "Dana Okafor", text: "Thanks, got it! I'll take a look and get back to you today." }); }, 1600); }, 900);
    }
  };

  const newThread = () => {
    const id = `t${Date.now()}`;
    threads.set((ts) => [{ id, subject: "New conversation", kind: "AI", unread: false, updated: "Just now", messages: [{ id: 1, from: "ai", name: "METZ AI", time: "Just now", text: "Hi! Ask me anything about your books, or switch to “Ask my bookkeeper” to reach Dana." }] }, ...ts]);
    open(id);
  };

  const visibleMsgs = t.messages.filter((m) => staff || !m.internal);

  return (
    <AppShell title="Inbox">
      <div className="card inbox-shell" style={{ display: "grid", overflow: "hidden", gridTemplateColumns: "minmax(0,1fr)" }}>
        <div className={`grid h-full ${showCtx ? "lg:grid-cols-[300px_minmax(0,1fr)_300px]" : "lg:grid-cols-[300px_minmax(0,1fr)]"} md:grid-cols-[280px_minmax(0,1fr)]`} style={{ minHeight: 0 }}>
          {/* Thread list */}
          <aside className={`${mobileView === "thread" ? "hidden md:flex" : "flex"} flex-col`} style={{ borderRight: "1px solid var(--line)", minHeight: 0 }}>
            <div style={{ padding: 12, display: "grid", gap: 8, borderBottom: "1px solid var(--line)" }}>
              <div style={{ display: "flex", gap: 6 }}>
                <div className="input-icon" style={{ flex: 1 }}><Search /><input className="input input-sm" style={{ paddingLeft: 36 }} placeholder="Search inbox" value={q} onChange={(e) => setQ(e.target.value)} /></div>
                <button className="btn btn-primary btn-sm btn-icon" style={{ height: 36, width: 36 }} onClick={newThread} aria-label="New conversation"><Plus /></button>
              </div>
              <div style={{ display: "flex", gap: 4, overflowX: "auto" }}>{(["All", "Requests", "AI", "Human", "Unread"] as const).map((f) => <button key={f} className={`chip ${filter === f ? "active" : ""}`} style={{ height: 28, fontSize: 12 }} onClick={() => setFilter(f)}>{f}</button>)}</div>
            </div>
            <div className="scroll-thin" style={{ overflowY: "auto", flex: 1 }}>
              {list.map((x) => {
                const last = x.messages.filter((m) => staff || !m.internal).slice(-1)[0];
                return (
                  <button key={x.id} onClick={() => open(x.id)} style={{ display: "block", width: "100%", textAlign: "left", border: 0, borderBottom: "1px solid var(--line-2)", padding: "12px 14px", background: x.id === t.id ? "var(--green-50)" : "transparent", borderLeft: `3px solid ${x.id === t.id ? "var(--green-600)" : "transparent"}` }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                      {x.unread && <span style={{ width: 8, height: 8, borderRadius: 9, background: "var(--green-600)", flexShrink: 0 }} />}
                      <span className={`badge ${x.kind === "AI" ? "badge-ai" : "badge-human"}`}>{x.kind === "AI" ? <Sparkles /> : <UserCheck />}{x.kind}</span>
                      {x.request && <DueChip due={x.request.due} done={x.request.done} />}
                      <span className="xs muted" style={{ marginLeft: "auto", whiteSpace: "nowrap" }}>{x.updated}</span>
                    </div>
                    <div className="small truncate" style={{ fontWeight: x.unread ? 700 : 550, marginTop: 6 }}>{x.subject}</div>
                    <div className="xs muted truncate">{last?.voice ? "Voice note" : last?.text}</div>
                  </button>
                );
              })}
              {!list.length && <div className="small muted" style={{ padding: 16 }}>No conversations.</div>}
            </div>
          </aside>

          {/* Conversation */}
          <section className={`${mobileView === "list" ? "hidden md:flex" : "flex"} flex-col`} style={{ minHeight: 0, minWidth: 0 }}>
            <header style={{ padding: "12px 16px", borderBottom: "1px solid var(--line)", display: "flex", alignItems: "center", gap: 10 }}>
              <button className="icon-btn md:hidden" onClick={() => setMobileView("list")} aria-label="Back"><ArrowLeft /></button>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div className="truncate" style={{ fontWeight: 700 }}>{t.subject}</div>
                <div className="xs muted">Priya Shah · Dana Okafor · METZ AI</div>
              </div>
              {t.request && <DueChip due={t.request.due} done={t.request.done} />}
              <button className="icon-btn hidden lg:grid" onClick={() => setShowCtx(!showCtx)} aria-label="Toggle context"><PanelRight /></button>
            </header>
            <div className="scroll-thin" style={{ flex: 1, overflowY: "auto", padding: 16, display: "grid", gap: 14, alignContent: "start", background: "var(--bg)" }}>
              {visibleMsgs.map((m) => {
                const mine = (user.role === "Owner" && m.from === "owner") || (user.role !== "Owner" && m.name === user.name);
                return (
                  <div key={m.id} className="fade-in" style={{ display: "flex", gap: 10, flexDirection: mine ? "row-reverse" : "row", alignItems: "flex-end" }}>
                    <Avatar m={m} />
                    <div style={{ maxWidth: "min(78%, 560px)", display: "grid", gap: 4, justifyItems: mine ? "end" : "start" }}>
                      <div className="xs" style={{ display: "flex", gap: 6, alignItems: "center" }}>
                        <strong>{m.name}</strong><span className={`badge ${WHO[m.from].badge}`} style={{ height: 18 }}>{m.from === "ai" ? <Sparkles /> : null}{WHO[m.from].label}</span>
                        {m.internal && <span className="badge badge-draft" style={{ height: 18 }}><Lock /> Internal</span>}
                        <span className="muted">{m.time}</span>
                      </div>
                      <div style={{ padding: "10px 13px", borderRadius: 14, fontSize: ".9rem", lineHeight: 1.5, background: m.internal ? "#fff8e6" : mine ? "var(--green-700)" : m.from === "ai" ? "var(--ai-50)" : "var(--surface)", color: mine && !m.internal ? "#fff" : "var(--ink)", border: m.internal ? "1px dashed #e6c46a" : mine ? "none" : `1px solid ${m.from === "ai" ? "#dcd6ff" : "var(--line)"}`, borderBottomRightRadius: mine ? 4 : 14, borderBottomLeftRadius: mine ? 14 : 4 }}>
                        {m.voice ? <VoiceBubble v={m.voice} /> : m.text}
                        {m.from === "ai" && <div style={{ marginTop: 6 }}><span className="xs" style={{ color: "var(--ai)", fontWeight: 600 }}>AI-prepared, not reviewed by a person</span></div>}
                        {m.file && <button onClick={() => navigate("documents.html")} className="chip" style={{ marginTop: 8, display: "flex" }}><FileText size={14} /> {m.file}</button>}
                      </div>
                    </div>
                  </div>
                );
              })}
              {typing && <div className="small muted fade-in" style={{ display: "flex", gap: 8, alignItems: "center" }}><span className="avatar" style={{ width: 26, height: 26, background: WHO[typing].bg }}>{typing === "ai" ? <Sparkles size={12} /> : "DO"}</span>{typing === "ai" ? "METZ AI" : "Dana"} is typing<span className="caret" /></div>}
              <div ref={endRef} />
            </div>

            {/* Composer */}
            <div style={{ borderTop: "1px solid var(--line)", padding: 12, display: "grid", gap: 8, background: "var(--surface)" }}>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
                <div className="segmented">
                  <button className={mode === "ai" ? "active" : ""} onClick={() => setMode("ai")}><Sparkles size={13} style={{ display: "inline", marginRight: 4 }} />Ask AI</button>
                  <button className={mode === "bookkeeper" ? "active" : ""} onClick={() => setMode("bookkeeper")}><UserCheck size={13} style={{ display: "inline", marginRight: 4 }} />Ask my bookkeeper</button>
                  <button className={mode === "tag" ? "active" : ""} onClick={() => setMode("tag")}><AtSign size={13} style={{ display: "inline", marginRight: 2 }} />Tag</button>
                </div>
                {mode === "tag" && <div style={{ display: "flex", gap: 4 }} className="fade-in">{["@bookkeeper", "@AI", "@admin"].map((x) => <button key={x} className={`chip ${tag === x ? "active" : ""}`} style={{ height: 28, fontSize: 12 }} onClick={() => setTag(x)}>{x}</button>)}</div>}
                {staff && (
                  <label style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 8, cursor: "pointer" }} className="xs">
                    <button className={`switch ${internal ? "on" : ""}`} onClick={() => setInternal(!internal)} aria-pressed={internal} aria-label="Internal note" style={internal ? { background: "#d4a017" } : undefined} />
                    <span style={{ fontWeight: 600 }}><Lock size={12} style={{ display: "inline" }} /> Internal note (staff only)</span>
                  </label>
                )}
              </div>
              {mode === "bookkeeper" && !internal && <div className="xs muted" style={{ display: "flex", gap: 6, alignItems: "center" }}><Info size={12} /> Bookkeeper questions use plan hours ({Math.max(0, ph.hours - used).toFixed(1)} h left this {ph.per}). Month-end close never does.</div>}
              {recording ? <Recorder onCancel={() => setRecording(false)} onDone={(v) => send(v)} /> : (
                <div style={{ display: "flex", gap: 8, alignItems: "flex-end", border: `1.5px solid ${internal ? "#e6c46a" : "var(--line)"}`, borderRadius: 14, padding: 6, background: internal ? "#fffbef" : "var(--surface)" }}>
                  <button className="icon-btn" style={{ width: 34, height: 34 }} onClick={() => toast("Attach a file from Documents or your device (demo)")} aria-label="Attach"><Paperclip size={16} /></button>
                  <textarea rows={1} value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }}
                    placeholder={internal ? "Write an internal note…" : mode === "ai" ? "Ask METZ AI about your books…" : mode === "bookkeeper" ? "Message Dana…" : `Message ${tag}…`}
                    style={{ flex: 1, border: 0, outline: 0, resize: "none", font: "inherit", fontSize: 14, background: "transparent", padding: "7px 2px", maxHeight: 120 }} />
                  <button className="icon-btn" style={{ width: 34, height: 34 }} onClick={() => setRecording(true)} aria-label="Record voice note"><Mic size={16} /></button>
                  <button className="btn btn-sm btn-icon" style={{ height: 34, width: 34, background: internal ? "#d4a017" : mode === "ai" ? "var(--ai)" : "var(--green-700)", color: "#fff" }} onClick={() => send()} aria-label="Send"><Send /></button>
                </div>
              )}
            </div>
          </section>

          {/* Context */}
          {showCtx && (
            <aside className="hidden lg:flex flex-col scroll-thin" style={{ borderLeft: "1px solid var(--line)", overflowY: "auto", padding: 16, gap: 16 }}>
              <div>
                <div className="xs muted" style={{ fontWeight: 700, textTransform: "uppercase", letterSpacing: ".08em", marginBottom: 8 }}>Linked</div>
                {linkedTxn ? (
                  <button onClick={() => drill.txn(linkedTxn.id)} className="card" style={{ width: "100%", textAlign: "left", padding: 12, display: "grid", gap: 6 }}>
                    <div className="xs muted" style={{ display: "flex", alignItems: "center", gap: 6 }}><Link2 size={12} /> Transaction · {linkedTxn.id}</div>
                    <div className="small" style={{ fontWeight: 650 }}>{linkedTxn.description}</div>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}><span className="xs muted">{formatDate(linkedTxn.date)}</span><span className="small num" style={{ fontWeight: 700 }}>{money(txnSummary(linkedTxn).amount, true)}</span></div>
                    <StatusBadge s={linkedTxn.status} />
                  </button>
                ) : t.link?.type === "file" ? (
                  <button onClick={() => navigate("documents.html")} className="card" style={{ width: "100%", textAlign: "left", padding: 12, display: "flex", gap: 10, alignItems: "center" }}>
                    <span className="icon-tile" style={{ background: "var(--red-100)", color: "var(--red)" }}><FileText /></span>
                    <div style={{ minWidth: 0 }}><div className="small truncate" style={{ fontWeight: 650 }}>{t.link.name}</div><div className="xs muted">Open in Documents</div></div>
                  </button>
                ) : <div className="xs muted">Nothing linked to this conversation.</div>}
              </div>
              {t.request && (
                <div className="card-muted" style={{ padding: 12, display: "grid", gap: 8 }}>
                  <div className="small" style={{ fontWeight: 650 }}>Request from your bookkeeper</div>
                  <DueChip due={t.request.due} done={t.request.done} />
                  {!t.request.done && <button className="btn btn-secondary btn-sm" onClick={() => { threads.set((ts) => ts.map((x) => x.id === t.id ? { ...x, request: { ...x.request!, done: true } } : x)); toast("Marked as done. Dana has been notified."); }}><CheckCircle2 /> Mark done</button>}
                </div>
              )}
              <div>
                <div className="xs muted" style={{ fontWeight: 700, textTransform: "uppercase", letterSpacing: ".08em", marginBottom: 8 }}>Bookkeeper hours · {p}</div>
                {ph.hours ? (
                  <>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}><span className="serif num" style={{ fontSize: 26, fontWeight: 600 }}>{Math.max(0, ph.hours - used).toFixed(1)} h</span><span className="xs muted">remaining this {ph.per}</span></div>
                    <div style={{ height: 8, borderRadius: 6, background: "var(--bg-2)", overflow: "hidden", marginTop: 6 }}><div style={{ height: "100%", width: `${Math.min(100, (used / ph.hours) * 100)}%`, background: used / ph.hours > 0.8 ? "var(--amber)" : "var(--green-600)", transition: "width .4s" }} /></div>
                    <div className="xs muted" style={{ marginTop: 6 }}>{used.toFixed(1)} of {ph.hours} h used · close & reconciliation not counted</div>
                  </>
                ) : <div className="small muted">The Free plan doesn't include bookkeeper time.</div>}
              </div>
              <div title={ph.calls ? "" : "Monthly calls are included on Monthly and Dedicated plans"}>
                <button className="btn btn-primary btn-block" disabled={!ph.calls} onClick={() => toast("Call booked: Thu, Dec 3 at 2:00 PM with Dana")}><CalendarPlus /> Book a monthly call</button>
                {!ph.calls && <div className="xs muted" style={{ marginTop: 6, display: "flex", gap: 6 }}><Lock size={12} /> Available on Monthly and Dedicated plans. <a className="link" href="#/settings">Upgrade</a></div>}
              </div>
              <div className="xs muted" style={{ display: "flex", gap: 6, marginTop: "auto" }}><Shield size={13} style={{ flexShrink: 0 }} /> Conversations are encrypted and kept with your records.</div>
            </aside>
          )}
        </div>
      </div>
      <DrillDrawer />
    </AppShell>
  );
}
