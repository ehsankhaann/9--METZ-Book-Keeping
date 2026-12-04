import { useMemo, useState, type ReactNode } from "react";
import { Clock, Bell } from "lucide-react";
import { CardHead, WrongLink, useMoney } from "./ui";
import { toast } from "../app";

/** Sales-by-hour heatmap card (shared by Dashboard and People). */
export function SalesHeatmap({ total, days, sub, question, overlay }: { total: number; days: number; sub: string; question?: string; overlay?: (h: number) => ReactNode }) {
  const money = useMoney();
  const [tip, setTip] = useState("");
  const heat = useMemo(() => {
    let a = 42;
    const r = () => { a = (a * 9301 + 49297) % 233280; return a / 233280; };
    const dayNames = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
    const hours = Array.from({ length: 16 }, (_, i) => i + 7);
    const scaleH = total / (Math.max(days, 1) * 16 * 0.55);
    const grid = dayNames.map((d, di) => hours.map((h) => {
      const weekend = di >= 5;
      const breakfast = Math.exp(-((h - (weekend ? 10.5 : 8.5)) ** 2) / (weekend ? 5 : 2.5));
      const lunch = Math.exp(-((h - 12.5) ** 2) / 2) * (weekend ? 0.8 : 1);
      const dinner = Math.exp(-((h - 18.5) ** 2) / 3) * (di >= 4 ? 0.9 : 0.55);
      return { d, h, v: (breakfast * 1.1 + lunch + dinner) * (0.85 + r() * 0.3) * (weekend ? 1.15 : 1) * scaleH };
    }));
    return { grid, hours, max: Math.max(...grid.flat().map((c) => c.v)) };
  }, [total, days]);
  const label = (h: number) => `${h % 12 || 12}${h < 12 ? "am" : "pm"}`;
  return (
    <div className="card fade-rise" style={{ display: "flex", flexDirection: "column" }}>
      <CardHead title="Sales by hour" sub={sub} question={question ?? "When are my busiest and slowest hours, and how should I schedule staff?"}
        right={<span className="xs muted hidden sm:inline">{tip || "Hover a cell"}</span>} />
      <div className="h-scroll" style={{ padding: "14px 20px 0" }}>
        <div style={{ minWidth: 560 }}>
          <div className="heat" style={{ gridTemplateColumns: `36px repeat(${heat.hours.length}, 1fr)` }}>
            <span />
            {heat.hours.map((h) => <span key={h} className="xs muted" style={{ textAlign: "center", fontSize: 10 }}>{h % 12 || 12}{h < 12 ? "a" : "p"}</span>)}
            {heat.grid.map((row) => (
              <div key={row[0].d} style={{ display: "contents" }}>
                <span className="xs muted" style={{ alignSelf: "center", fontWeight: 600 }}>{row[0].d}</span>
                {row.map((c) => (
                  <div key={c.h} className="heat-cell" title={`${c.d} ${label(c.h)}: ${money(c.v)}`}
                    onMouseEnter={() => setTip(`${c.d} ${label(c.h)}: ${money(c.v)}/hr`)}
                    onClick={() => setTip(`${c.d} ${label(c.h)}: ${money(c.v)}/hr`)}
                    style={{ background: `color-mix(in srgb, var(--green-700) ${Math.round(8 + (c.v / heat.max) * 92)}%, #f1f8f4)` }} />
                ))}
              </div>
            ))}
            {overlay && (
              <div style={{ display: "contents" }}>
                <span className="xs muted" style={{ alignSelf: "center", fontWeight: 600 }}>Staff</span>
                {heat.hours.map((h) => <div key={h} style={{ textAlign: "center" }}>{overlay(h)}</div>)}
              </div>
            )}
          </div>
        </div>
      </div>
      <div className="card-foot" style={{ flexWrap: "wrap" }}>
        <WrongLink context="Sales by hour" />
        <div className="xs muted" style={{ display: "flex", alignItems: "center", gap: 6 }}>
          Less {[10, 30, 55, 80, 100].map((p) => <span key={p} style={{ width: 14, height: 14, borderRadius: 3, background: `color-mix(in srgb, var(--green-700) ${p}%, #f1f8f4)` }} />)} More
        </div>
      </div>
    </div>
  );
}

export { Disclaimer } from "./ui";

export function ComingSoon({ title, desc, tag = "Coming soon" }: { title: string; desc: string; tag?: string }) {
  return (
    <div className="card fade-rise" style={{ padding: 24, borderStyle: "dashed", background: "repeating-linear-gradient(135deg, #fff, #fff 12px, #fbfaf6 12px, #fbfaf6 24px)", display: "flex", gap: 16, alignItems: "flex-start", flexWrap: "wrap" }}>
      <div className="icon-tile" style={{ background: "var(--bg-2)", color: "var(--muted)" }}><Clock /></div>
      <div style={{ flex: "1 1 220px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}><span style={{ fontWeight: 700 }}>{title}</span><span className="badge badge-neutral">{tag}</span></div>
        <p className="small muted" style={{ margin: "6px 0 0" }}>{desc}</p>
      </div>
      <button className="btn btn-secondary btn-sm" onClick={() => toast(`We'll let you know when ${title} is ready.`)}><Bell /> Notify me</button>
    </div>
  );
}

const AV_COLORS = ["#17573f", "#b7791f", "#5b4bdb", "#1d5fd1", "#b42318", "#2a8a63", "#7c4f10", "#0e3b2c"];
export function Initials({ name, size = 34 }: { name: string; size?: number }) {
  const init = name.split(/\s+/).filter((w) => /[A-Za-z]/.test(w[0])).slice(0, 2).map((w) => w[0]).join("").toUpperCase();
  const color = AV_COLORS[name.split("").reduce((t, c) => t + c.charCodeAt(0), 0) % AV_COLORS.length];
  return <span className="avatar" style={{ width: size, height: size, background: color, fontSize: size * 0.36 }}>{init}</span>;
}

export function PageHeader({ title, sub, right }: { title: string; sub?: ReactNode; right?: ReactNode }) {
  return (
    <div className="fade-rise" style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap", alignItems: "flex-end" }}>
      <div>
        <h2 className="serif" style={{ fontSize: "clamp(1.5rem,3vw,1.9rem)", fontWeight: 600, margin: 0, letterSpacing: "-.02em" }}>{title}</h2>
        {sub && <div className="small muted" style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", marginTop: 4 }}>{sub}</div>}
      </div>
      {right && <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>{right}</div>}
    </div>
  );
}

/** Small multi-series SVG line chart with hover. */
export function LineChart({ series, labels, height = 190, band, format }: { series: { name: string; color: string; data: number[]; area?: boolean }[]; labels: string[]; height?: number; band?: [number, number]; format: (v: number) => string }) {
  const [idx, setIdx] = useState<number | null>(null);
  const all = series.flatMap((s) => s.data).concat(band ?? []);
  const max = Math.max(...all) * 1.1, min = Math.min(0, Math.min(...all));
  const n = labels.length - 1;
  const x = (i: number) => (i / n) * 100;
  const y = (v: number) => 100 - ((v - min) / (max - min)) * 100;
  const path = (d: number[]) => d.map((v, i) => `${i ? "L" : "M"}${x(i)},${y(v)}`).join(" ");
  const pick = (cx: number, r: DOMRect) => setIdx(Math.max(0, Math.min(n, Math.round(((cx - r.left) / r.width) * n))));
  return (
    <div>
      <div style={{ position: "relative", height }} onMouseLeave={() => setIdx(null)}
        onMouseMove={(e) => pick(e.clientX, e.currentTarget.getBoundingClientRect())}
        onTouchMove={(e) => pick(e.touches[0].clientX, e.currentTarget.getBoundingClientRect())}>
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" width="100%" height="100%" style={{ overflow: "visible" }}>
          {band && <rect x="0" width="100" y={y(band[1])} height={y(band[0]) - y(band[1])} fill="var(--green-100)" opacity=".7" />}
          {[25, 50, 75].map((g) => <line key={g} x1="0" x2="100" y1={g} y2={g} stroke="var(--line)" strokeDasharray="1 1.5" vectorEffect="non-scaling-stroke" />)}
          {series.map((s) => (
            <g key={s.name}>
              {s.area && <path d={`${path(s.data)} L100,100 L0,100 Z`} fill={s.color} opacity=".12" />}
              <path d={path(s.data)} fill="none" stroke={s.color} strokeWidth="2.2" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
            </g>
          ))}
          {idx !== null && <line x1={x(idx)} x2={x(idx)} y1="0" y2="100" stroke="var(--ink)" strokeDasharray="3 3" vectorEffect="non-scaling-stroke" />}
        </svg>
        {idx !== null && (
          <>
            {series.map((s) => <span key={s.name} style={{ position: "absolute", left: `${x(idx)}%`, top: `${y(s.data[idx])}%`, width: 10, height: 10, borderRadius: 9, background: s.color, border: "2px solid #fff", transform: "translate(-50%,-50%)" }} />)}
            <div className="tooltip" style={{ left: `${Math.min(85, Math.max(15, x(idx)))}%`, top: 28 }}>
              <strong>{labels[idx]}</strong>{series.map((s) => <div key={s.name}>{s.name}: {format(s.data[idx])}</div>)}
            </div>
          </>
        )}
      </div>
      <div className="xs muted" style={{ display: "flex", justifyContent: "space-between", marginTop: 6 }}>
        {labels.filter((_, i) => i % Math.ceil(labels.length / 5) === 0).map((l) => <span key={l}>{l}</span>)}
      </div>
    </div>
  );
}
