import { useCallback, useEffect, useState, type ReactNode } from "react";
import {
  Home, LineChart, BookOpen, UtensilsCrossed, Package, Users, FileText, Inbox, Settings, Shield, Building2, ListChecks,
  ChevronsUpDown, Check, LogOut, Rocket, Briefcase, Eye, X, Plug, Search, Upload, Bell, Sparkles, Camera, BarChart3, MoreHorizontal, User, CreditCard, HelpCircle, Plus,
} from "lucide-react";
import Logo from "../components/Logo";
import SlidePanel from "./SlidePanel";
import {
  NAV_ADMIN, NAV_MODULES, currentUser, href, mockBusiness, panel, setBusiness, signOut, toast, useAiMode, aiModeStore,
  useBusiness, useClickOutside, usePanel, useRoute, navigate, useViewAs, viewAsStore,
} from "../app";

const ICONS = { Plug, Briefcase, Rocket, Home, LineChart, BookOpen, UtensilsCrossed, Package, Users, FileText, Inbox, Settings, Shield, Building2, ListChecks } as const;
type IconName = keyof typeof ICONS;

function BusinessSwitcher() {
  const biz = useBusiness();
  const [open, setOpen] = useState(false);
  const ref = useClickOutside<HTMLDivElement>(useCallback(() => setOpen(false), []));
  return (
    <div className="biz-switch" ref={ref}>
      <button className="biz-btn" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
        <span className="biz-avatar" style={{ background: biz.color }}>{biz.initials}</span>
        <span style={{ minWidth: 0, flex: 1 }}>
          <span className="small truncate" style={{ display: "block", fontWeight: 650 }}>{biz.name}</span>
          <span className="xs muted truncate" style={{ display: "block" }}>{biz.city}, {biz.region} · {biz.currency}</span>
        </span>
        <ChevronsUpDown size={15} color="var(--muted)" />
      </button>
      {open && (
        <div className="dropdown" style={{ left: 0, right: 0, top: "calc(100% + 6px)" }}>
          <div className="xs muted" style={{ padding: "6px 10px", fontWeight: 600 }}>Switch business</div>
          {mockBusiness.map((b) => (
            <button key={b.id} className="dropdown-item" onClick={() => { if (b.id !== biz.id) setBusiness(b.id); setOpen(false); }}>
              <span className="biz-avatar" style={{ background: b.color, width: 26, height: 26, fontSize: 11 }}>{b.initials}</span>
              <span style={{ flex: 1, minWidth: 0 }}>
                <span className="truncate" style={{ display: "block", fontWeight: 600 }}>{b.name}</span>
                <span className="xs muted">{b.city}, {b.region}</span>
              </span>
              {b.id === biz.id && <Check size={16} color="var(--green-600)" />}
            </button>
          ))}
          <hr className="divider" style={{ margin: "6px 0" }} />
          <button className="dropdown-item" onClick={() => { setOpen(false); navigate("onboarding.html"); }}><Plus /> Add a business</button>
        </div>
      )}
    </div>
  );
}

function NavTree({ onNavigate }: { onNavigate?: () => void }) {
  const route = useRoute();
  const user = currentUser();
  const isActive = (page: string) => route === `/${page.replace(/\.html$/, "")}`;
  return (
    <>
      <div className="nav-section">
        <div className="nav-label">Workspace</div>
        {NAV_MODULES.map((n) => {
          const I = ICONS[n.icon as IconName];
          return (
            <a key={n.key} href={href(n.page)} className={`nav-item ${isActive(n.page) ? "active" : ""}`} onClick={onNavigate}>
              <I /> {n.label}
              {"count" in n && n.count ? <span className="count">{n.count}</span> : null}
            </a>
          );
        })}
      </div>
      {user.role !== "Owner" && (
        <div className="nav-section">
          <div className="nav-label">Staff</div>
          {NAV_ADMIN.filter((n) => (n.roles as readonly string[]).includes(user.role)).map((n) => {
            const I = ICONS[n.icon as IconName];
            return (
              <a key={n.key} href={href(n.page)} className={`nav-item ${isActive(n.page) ? "active" : ""}`} onClick={onNavigate}>
                <I /> {n.label}
              </a>
            );
          })}
        </div>
      )}
    </>
  );
}

function Sidebar() {
  const user = currentUser();
  return (
    <aside className="sidebar" aria-label="Main navigation">
      <div className="logo-row"><a href={href("dashboard.html")}><Logo height={20} /></a></div>
      <BusinessSwitcher />
      <div className="scroll-thin" style={{ flex: 1, overflowY: "auto", paddingBottom: 12 }}>
        <NavTree />
      </div>
      <div style={{ borderTop: "1px solid var(--line)", padding: 12, display: "grid", gap: 4 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "6px 8px" }}>
          <span className="avatar">{user.initials}</span>
          <div style={{ minWidth: 0, flex: 1 }}>
            <div className="small truncate" style={{ fontWeight: 650 }}>{user.name}</div>
            <div className="xs muted">{user.role} · {user.plan} plan</div>
          </div>
        </div>
        <button className="nav-item" style={{ border: 0, background: "none", width: "100%" }} onClick={signOut}><LogOut /> Sign out</button>
      </div>
    </aside>
  );
}

function ProfileMenu() {
  const user = currentUser();
  const [open, setOpen] = useState(false);
  const ref = useClickOutside<HTMLDivElement>(useCallback(() => setOpen(false), []));
  return (
    <div ref={ref} style={{ position: "relative" }}>
      <button onClick={() => setOpen((o) => !o)} style={{ border: 0, background: "none", padding: 2, borderRadius: 999 }} aria-label="Profile menu">
        <span className="avatar" style={{ width: 34, height: 34 }}>{user.initials}</span>
      </button>
      {open && (
        <div className="dropdown" style={{ right: 0, top: "calc(100% + 8px)", width: 240 }}>
          <div style={{ padding: "8px 10px 10px" }}>
            <div style={{ fontWeight: 650 }}>{user.name}</div>
            <div className="xs muted">{user.email}</div>
            <span className="badge badge-human" style={{ marginTop: 8 }}>{user.role}</span>
          </div>
          <hr className="divider" style={{ margin: "2px 0 6px" }} />
          <a className="dropdown-item" href={href("setup.html")}><User /> Profile & security</a>
          <a className="dropdown-item" href={href("setup.html")}><CreditCard /> Plan & billing</a>
          <button className="dropdown-item" onClick={() => toast("Help centre opens in a later release.", "ai")}><HelpCircle /> Help</button>
          <hr className="divider" style={{ margin: "6px 0" }} />
          <button className="dropdown-item" onClick={signOut} style={{ color: "var(--red)" }}><LogOut style={{ color: "var(--red)" }} /> Sign out</button>
        </div>
      )}
    </div>
  );
}

function Topbar({ title }: { title: string }) {
  const aiMode = useAiMode();
  return (
    <header className="topbar">
      <span className="md:hidden"><Logo height={16} /></span>
      <h1 className="title hidden md:block" style={{ margin: 0 }}>{title}</h1>
      <button className={`ai-pill hidden md:inline-flex ${aiMode ? "on" : ""}`} onClick={() => aiModeStore.set(!aiMode)} title="Toggle AI-prepared state" aria-pressed={aiMode} aria-label={aiMode ? "AI-prepared, not reviewed by a person. Switch to reviewed" : "Reviewed by your bookkeeper. Switch to AI-prepared"}>
        {aiMode ? <Sparkles size={13} /> : <Check size={13} />}
        <span className="hidden xl:inline">{aiMode ? "AI-prepared, not reviewed by a person" : "Reviewed by your bookkeeper"}</span>
        <span className="xl:hidden">{aiMode ? "AI-prepared" : "Reviewed"}</span>
        <span className={`switch ${aiMode ? "on" : ""}`} />
      </button>
      <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 6 }}>
        <div className="search hidden lg:block">
          <Search size={15} style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "var(--subtle)" }} />
          <input className="input" placeholder="Search transactions, vendors…" onKeyDown={(e) => { if (e.key === "Enter") toast(`Searching for "${(e.target as HTMLInputElement).value}"…`, "ai"); }} />
          <kbd>⌘K</kbd>
        </div>
        <button className="btn btn-primary btn-sm hidden sm:inline-flex" style={{ height: 36 }} onClick={() => navigate("upload.html")}><Upload /> Upload</button>
        <button className="icon-btn" aria-label="Notifications" onClick={() => panel.toggle("inbox")}><Bell /><span className="dot" /></button>
        <button className="btn btn-ai btn-sm" style={{ height: 36 }} onClick={() => panel.toggle("ai")}><Sparkles /> <span className="hidden sm:inline">Ask AI</span></button>
        <ProfileMenu />
      </div>
    </header>
  );
}

function BottomBar({ onMore }: { onMore: () => void }) {
  const route = useRoute();
  return (
    <nav className="bottom-bar" aria-label="Primary">
      <a href={href("dashboard.html")} className={route === "/dashboard" ? "active" : ""}><Home /> Home</a>
      <button onClick={() => panel.open("inbox")}><Inbox /> Inbox</button>
      <button onClick={() => navigate("upload.html")} aria-label="Upload receipt" style={{ height: 70 }}>
        <span className="cam"><Camera /></span>
      </button>
      <a href={href("financials.html")} className={route === "/financials" ? "active" : ""}><BarChart3 /> Reports</a>
      <button onClick={onMore}><MoreHorizontal /> More</button>
    </nav>
  );
}

function MoreSheet({ onClose }: { onClose: () => void }) {
  const user = currentUser();
  return (
    <>
      <div className="sheet-scrim" onClick={onClose} />
      <div className="sheet" role="dialog" aria-label="All modules">
        <div className="sheet-handle" />
        <div style={{ margin: "0 0 8px" }}><BusinessSwitcher /></div>
        <NavTree onNavigate={onClose} />
        <hr className="divider" style={{ margin: "10px 0" }} />
        <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "6px 12px" }}>
          <span className="avatar">{user.initials}</span>
          <div style={{ flex: 1 }}>
            <div className="small" style={{ fontWeight: 650 }}>{user.name}</div>
            <div className="xs muted">{user.role}</div>
          </div>
          <button className="btn btn-secondary btn-sm" onClick={signOut}><LogOut /> Sign out</button>
        </div>
      </div>
    </>
  );
}

function ViewAsBanner() {
  const v = useViewAs();
  const user = currentUser();
  if (!v) return null;
  return (
    <div className="fade-in" style={{ position: "relative", zIndex: 35, display: "flex", alignItems: "center", gap: 10, padding: "8px 16px", background: "var(--ai)", color: "#fff", fontSize: 13, fontWeight: 600, flexWrap: "wrap" }}>
      <Eye size={15} /> Viewing as {v} (read-only) · logged in as {user.name} ({user.role}). All actions are audit-logged.
      <button className="btn btn-sm" style={{ marginLeft: "auto", background: "rgba(255,255,255,.18)", color: "#fff" }} onClick={() => { viewAsStore.set(null); toast("Exited client view"); navigate("admin.html"); }}><X /> Exit</button>
    </div>
  );
}

export function AiBanner() {
  const ai = useAiMode();
  return (
    <div className={`ai-banner ${ai ? "ai" : "human"}`}>
      {ai ? <span className="badge badge-ai"><Sparkles /> AI</span> : <span className="badge badge-human"><Check /> Human</span>}
      <span>{ai ? "These numbers were prepared by AI and haven't been reviewed by a person yet." : "Reviewed and closed by Dana Okafor, your bookkeeper-analyst."}</span>
      <button className="link xs" style={{ marginLeft: "auto", border: 0, background: "none" }} onClick={() => ai ? panel.ask("Could you review these AI-prepared numbers before I rely on them?", true) : navigate("inbox.html")}>
        {ai ? "Request review" : "View notes"}
      </button>
    </div>
  );
}

export default function AppShell({ title, children }: { title: string; children: ReactNode }) {
  const { open } = usePanel();
  const [more, setMore] = useState(false);
  useEffect(() => {
    document.title = `${title} · METZ`;
  }, [title]);
  // Label stacked-table cells from their column headers (for phone card layout)
  useEffect(() => {
    const label = () => document.querySelectorAll<HTMLTableElement>("table.stack-sm").forEach((t) => {
      const heads = Array.from(t.querySelectorAll("thead th")).map((th) => (th.textContent ?? "").trim());
      t.querySelectorAll("tbody tr").forEach((tr) => Array.from(tr.children).forEach((td, i) => { if (heads[i] && !td.getAttribute("data-label")) td.setAttribute("data-label", heads[i]); }));
    });
    label();
    const mo = new MutationObserver(label);
    const main = document.getElementById("main");
    if (main) mo.observe(main, { childList: true, subtree: true });
    return () => mo.disconnect();
  }, []);
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key === "Escape") { panel.close(); setMore(false); }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); (document.querySelector(".search input") as HTMLInputElement | null)?.focus(); }
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, []);
  return (
    <div className={`app ${open ? "panel-open" : ""}`}>
      <a href="#main" className="skip-link" onClick={(e) => { e.preventDefault(); document.getElementById("main")?.focus(); }}>Skip to content</a>
      <Sidebar />
      <div className="main">
        <ViewAsBanner />
        <Topbar title={title} />
        <main id="main" tabIndex={-1} className="page" style={{ outline: "none" }}>{children}</main>
      </div>
      <SlidePanel />
      <BottomBar onMore={() => setMore(true)} />
      {more && <MoreSheet onClose={() => setMore(false)} />}
    </div>
  );
}
