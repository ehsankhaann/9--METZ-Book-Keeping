import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { MoreHorizontal, Sparkles, X, Flag, Copy, Info, Inbox as InboxIcon } from "lucide-react";
import { panel, toast, useClickOutside, useBusiness, formatCurrency } from "../app";


/* ---------------------------------------------------------------- Accessibility: focus trap */
const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
/** Traps Tab focus inside the element while open, closes on Esc, and restores focus on close. */
export function useFocusTrap<T extends HTMLElement>(open: boolean, onClose: () => void) {
  const ref = useRef<T>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    const t = setTimeout(() => {
      const el = ref.current;
      if (!el) return;
      const auto = el.querySelector<HTMLElement>("[autofocus], input:not([type=hidden]), textarea, select");
      (auto ?? el.querySelector<HTMLElement>(FOCUSABLE))?.focus();
    }, 30);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") { e.stopPropagation(); closeRef.current(); return; }
      if (e.key !== "Tab" || !ref.current) return;
      const items = Array.from(ref.current.querySelectorAll<HTMLElement>(FOCUSABLE)).filter((x) => x.offsetParent !== null);
      if (!items.length) return;
      const first = items[0], last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener("keydown", onKey);
    return () => { clearTimeout(t); document.removeEventListener("keydown", onKey); prev?.focus?.(); };
  }, [open]);
  return ref;
}

/* ---------------------------------------------------------------- Copy helpers */
export const AI_LABEL = "AI-prepared, not reviewed by a person";
export function AiLabel({ style }: { style?: React.CSSProperties }) {
  return <span className="xs" style={{ display: "inline-flex", alignItems: "center", gap: 4, color: "var(--ai)", fontWeight: 600, ...style }}><Sparkles size={11} /> {AI_LABEL}</span>;
}
export function Disclaimer({ style }: { style?: React.CSSProperties }) {
  return <p className="xs muted" style={{ margin: 0, display: "flex", gap: 6, alignItems: "flex-start", ...style }}><Info size={13} style={{ flexShrink: 0, marginTop: 1 }} /> For information only; not financial, legal or tax advice.</p>;
}

/* ---------------------------------------------------------------- Empty / loading */
export function EmptyState({ icon, title, body, action }: { icon?: ReactNode; title: string; body?: ReactNode; action?: ReactNode }) {
  return (
    <div className="fade-in" style={{ display: "grid", justifyItems: "center", gap: 8, padding: "32px 16px", textAlign: "center" }}>
      <span style={{ width: 48, height: 48, borderRadius: 16, display: "grid", placeItems: "center", background: "var(--bg-2)", color: "var(--muted)" }}>{icon ?? <InboxIcon size={22} />}</span>
      <div style={{ fontWeight: 650 }}>{title}</div>
      {body && <div className="small muted" style={{ maxWidth: 380 }}>{body}</div>}
      {action}
    </div>
  );
}
export function TableSkeleton({ rows = 6, cols = 4 }: { rows?: number; cols?: number }) {
  return (
    <div style={{ padding: 16, display: "grid", gap: 12 }} aria-busy="true" aria-label="Loading">
      {Array.from({ length: rows }, (_, r) => (
        <div key={r} style={{ display: "grid", gridTemplateColumns: `2fr repeat(${cols - 1}, 1fr)`, gap: 16 }}>
          {Array.from({ length: cols }, (_, c) => <div key={c} className="skeleton" style={{ height: 12, width: c === 0 ? `${60 + ((r * 13) % 35)}%` : "70%", justifySelf: c === 0 ? "start" : "end" }} />)}
        </div>
      ))}
    </div>
  );
}
/** Brief loading state when a dependency changes (simulates fetching). */
export function useBriefLoading(dep: unknown, ms = 380) {
  const [loading, setLoading] = useState(true);
  useEffect(() => { setLoading(true); const t = setTimeout(() => setLoading(false), ms); return () => clearTimeout(t); }, [dep, ms]);
  return loading;
}

/* ---------------------------------------------------------------- Modal */
export function Modal({ open, onClose, title, sub, children, footer, size }: { open: boolean; onClose: () => void; title: ReactNode; sub?: ReactNode; children: ReactNode; footer?: ReactNode; size?: "lg" }) {
  const ref = useFocusTrap<HTMLDivElement>(open, onClose);
  if (!open) return null;
  return createPortal(
    <div className="modal-scrim" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={ref} className={`modal ${size ?? ""}`} role="dialog" aria-modal="true" aria-label={typeof title === "string" ? title : "Dialog"}>
        <div className="modal-head">
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontWeight: 700, fontSize: "1.05rem" }}>{title}</div>
            {sub && <div className="small muted" style={{ marginTop: 2 }}>{sub}</div>}
          </div>
          <button className="icon-btn" onClick={onClose} aria-label="Close" style={{ width: 32, height: 32 }}><X /></button>
        </div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-foot">{footer}</div>}
      </div>
    </div>,
    document.body
  );
}

/* ---------------------------------------------------------------- Drawer */
export function Drawer({ open, onClose, title, children, head }: { open: boolean; onClose: () => void; title: ReactNode; children: ReactNode; head?: ReactNode }) {
  const ref = useFocusTrap<HTMLElement>(open, onClose);
  if (!open) return null;
  return createPortal(
    <>
      <div className="drawer-scrim" onClick={onClose} />
      <aside ref={ref} className="drawer" role="dialog" aria-modal="true" aria-label={typeof title === "string" ? title : "Details"}>
        <div className="drawer-head">
          {head}
          <div style={{ flex: 1, minWidth: 0, fontWeight: 650 }} className="truncate">{title}</div>
          <button className="icon-btn" onClick={onClose} aria-label="Close"><X /></button>
        </div>
        <div className="drawer-body scroll-thin">{children}</div>
      </aside>
    </>,
    document.body
  );
}

/* ---------------------------------------------------------------- Menu */
export function Menu({ trigger, items, align = "right", width = 200 }: { trigger: (toggle: () => void, open: boolean) => ReactNode; items: ({ label: string; icon?: ReactNode; onClick: () => void; danger?: boolean } | "divider")[]; align?: "left" | "right"; width?: number }) {
  const [open, setOpen] = useState(false);
  const ref = useClickOutside<HTMLDivElement>(useCallback(() => setOpen(false), []));
  return (
    <div ref={ref} style={{ position: "relative", display: "inline-block" }}>
      {trigger(() => setOpen((o) => !o), open)}
      {open && (
        <div className="dropdown" style={{ [align]: 0, top: "calc(100% + 6px)", width } as React.CSSProperties}>
          {items.map((it, i) =>
            it === "divider" ? <hr key={i} className="divider" style={{ margin: "4px 0" }} /> : (
              <button key={it.label} className="dropdown-item" style={it.danger ? { color: "var(--red)" } : undefined} onClick={() => { setOpen(false); it.onClick(); }}>
                {it.icon}{it.label}
              </button>
            )
          )}
        </div>
      )}
    </div>
  );
}

/* ---------------------------------------------------------------- Card header w/ ask affordance */
export function AskMenu({ question, context }: { question: string; context: string }) {
  return (
    <Menu
      width={220}
      trigger={(t) => <button className="icon-btn" style={{ width: 30, height: 30 }} onClick={t} aria-label={`More options for ${context}`}><MoreHorizontal size={16} /></button>}
      items={[
        { label: "Ask about this", icon: <Sparkles style={{ color: "var(--ai)" }} />, onClick: () => panel.ask(question) },
        { label: "Ask my bookkeeper", icon: <Flag />, onClick: () => panel.ask(`About "${context}": `, true) },
        "divider",
        { label: "Copy link to card", icon: <Copy />, onClick: () => toast("Link copied") },
      ]}
    />
  );
}
export function CardHead({ title, sub, question, right }: { title: ReactNode; sub?: ReactNode; question: string; right?: ReactNode }) {
  return (
    <div className="card-head">
      <div style={{ minWidth: 0 }}>
        <h3 className="card-title">{title}</h3>
        {sub && <div className="card-sub">{sub}</div>}
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 6, flexShrink: 0 }}>
        {right}
        <AskMenu question={question} context={typeof title === "string" ? title : "this card"} />
      </div>
    </div>
  );
}
export function WrongLink({ context }: { context: string }) {
  return (
    <button className="wrong-link" onClick={() => panel.ask(`Something looks wrong in "${context}": `, true)}>Something looks wrong?</button>
  );
}

/* ---------------------------------------------------------------- Charts */
export function Sparkline({ data, color = "var(--green-600)", w = 110, h = 32, fill = true }: { data: number[]; color?: string; w?: number; h?: number; fill?: boolean }) {
  if (data.length < 2) return null;
  const min = Math.min(...data), max = Math.max(...data);
  const range = max - min || 1;
  const pts = data.map((v, i) => [(i / (data.length - 1)) * w, h - 3 - ((v - min) / range) * (h - 6)]);
  const d = pts.map((p, i) => `${i ? "L" : "M"}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" ");
  const id = `sp${Math.abs(data.reduce((a, b) => a + b, 0) | 0)}${data.length}`;
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} style={{ overflow: "visible", display: "block" }} aria-hidden>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={color} stopOpacity=".25" />
          <stop offset="1" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      {fill && <path d={`${d} L${w},${h} L0,${h} Z`} fill={`url(#${id})`} />}
      <path d={d} fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={{ strokeDasharray: 400, strokeDashoffset: 400, animation: "draw 1s var(--ease-out) forwards" }} />
      <circle cx={pts[pts.length - 1][0]} cy={pts[pts.length - 1][1]} r="2.6" fill={color} />
      <style>{"@keyframes draw{to{stroke-dashoffset:0}}"}</style>
    </svg>
  );
}

export function Ring({ value, size = 120, stroke = 12, color = "var(--green-600)", track = "var(--bg-2)", band, children }: { value: number; size?: number; stroke?: number; color?: string; track?: string; band?: [number, number]; children?: ReactNode }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const [v, setV] = useState(0);
  useEffect(() => { const t = setTimeout(() => setV(value), 60); return () => clearTimeout(t); }, [value]);
  return (
    <div style={{ position: "relative", width: size, height: size, flexShrink: 0 }}>
      <svg width={size} height={size} style={{ transform: "rotate(-90deg)" }}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={track} strokeWidth={stroke} />
        {band && (
          <circle cx={size / 2} cy={size / 2} r={r + stroke / 2 + 4} fill="none" stroke="var(--green-200)" strokeWidth={4}
            strokeDasharray={`${(band[1] - band[0]) * 2 * Math.PI * (r + stroke / 2 + 4)} ${2 * Math.PI * (r + stroke / 2 + 4)}`}
            strokeDashoffset={-band[0] * 2 * Math.PI * (r + stroke / 2 + 4)} strokeLinecap="round" />
        )}
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c * (1 - Math.min(1, v))} style={{ transition: "stroke-dashoffset 900ms var(--ease-out), stroke 300ms" }} />
      </svg>
      <div style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", textAlign: "center" }}>{children}</div>
    </div>
  );
}

/* ---------------------------------------------------------------- Tabs */
export function SubTabs<T extends string>({ tabs, value, onChange }: { tabs: { key: T; label: string }[]; value: T; onChange: (k: T) => void }) {
  return (
    <div className="subtabs" role="tablist">
      {tabs.map((t) => (
        <button key={t.key} role="tab" aria-selected={value === t.key} className={value === t.key ? "active" : ""} onClick={() => onChange(t.key)}>{t.label}</button>
      ))}
    </div>
  );
}

/* ---------------------------------------------------------------- Money */
export function useMoney() {
  const biz = useBusiness();
  return useCallback((v: number, cents = false) => {
    const s = formatCurrency(Math.abs(v), biz.currency, { cents });
    return v < -0.004 ? `(${s})` : s;
  }, [biz.currency]);
}
export function Variance({ cur, prior, invert = false }: { cur: number; prior: number; invert?: boolean }) {
  if (!prior) return <span className="muted">—</span>;
  const pct = (cur - prior) / Math.abs(prior);
  const good = invert ? pct < 0 : pct > 0;
  if (Math.abs(pct) < 0.0005) return <span className="muted">0.0%</span>;
  return <span className={good ? "var-pos" : "var-neg"}>{pct > 0 ? "+" : ""}{(pct * 100).toFixed(1)}%</span>;
}

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: ReactNode }) {
  return (
    <label className="field">
      <span className="label">{label}</span>
      {children}
      {hint && <span className="xs muted">{hint}</span>}
    </label>
  );
}
