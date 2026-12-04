import { useEffect, useState, type ReactNode } from "react";
import { Menu, X, MapPin, ShieldCheck } from "lucide-react";
import Logo from "./Logo";
import { href, useRoute, useReveal, toast } from "../app";

const NAV = [
  { label: "How it works", to: "#/?s=how" },
  { label: "Pricing", to: "#/pricing" },
  { label: "Security", to: "#/security" },
  { label: "For restaurants", to: "#/?s=who" },
];

export function scrollToSection(id: string) {
  const el = document.getElementById(id);
  if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 80, behavior: "smooth" });
}

function NavLink({ item, onClick }: { item: (typeof NAV)[number]; onClick?: () => void }) {
  const route = useRoute();
  const isSection = item.to.includes("?s=");
  const section = isSection ? item.to.split("?s=")[1] : "";
  const active = !isSection && item.to === `#${route}`;
  return (
    <a
      href={item.to}
      className={active ? "active" : ""}
      onClick={(e) => {
        onClick?.();
        if (isSection) {
          e.preventDefault();
          if (route !== "/") {
            window.location.hash = "#/";
            setTimeout(() => scrollToSection(section), 120);
          } else scrollToSection(section);
        }
      }}
    >
      {item.label}
    </a>
  );
}

export function SiteHeader() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 8);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  return (
    <>
      <header className={`site-header ${scrolled ? "scrolled" : ""}`}>
        <div className="container inner">
          <a href={href("index.html")} aria-label="METZ home"><Logo height={22} /></a>
          <nav className="site-nav">{NAV.map((n) => <NavLink key={n.label} item={n} />)}</nav>
          <div style={{ marginLeft: "auto", display: "flex", gap: 8, alignItems: "center" }}>
            <a href={href("login.html")} className="btn btn-ghost hide-md">Sign in</a>
            <a href={href("login.html")} className="btn btn-primary hide-md">Get free year-end statements</a>
            <a href={href("login.html")} className="btn btn-primary btn-sm show-md">Start free</a>
            <button className="btn btn-ghost btn-icon show-md" onClick={() => setOpen((o) => !o)} aria-label="Menu">{open ? <X /> : <Menu />}</button>
          </div>
        </div>
      </header>
      {open && (
        <div className="mobile-menu show-md">
          {NAV.map((n) => <NavLink key={n.label} item={n} onClick={() => setOpen(false)} />)}
          <a href={href("login.html")} onClick={() => setOpen(false)}>Sign in</a>
        </div>
      )}
    </>
  );
}

export function SiteFooter() {
  const cols = [
    { h: "Product", l: ["How it works", "Pricing", "Owner dashboard", "Menu & channel profit", "Multi-location"] },
    { h: "Company", l: ["About", "Bookkeeper-analysts", "Careers", "Contact"] },
    { h: "Resources", l: ["Restaurant P&L guide", "Prime cost calculator", "HST & sales tax", "Help centre"] },
    { h: "Legal", l: ["Terms", "Privacy", "Data processing", "Security"] },
  ];
  return (
    <footer className="footer">
      <div className="container" style={{ padding: "72px 24px 36px" }}>
        <div className="grid gap-10 md:grid-cols-[1.4fr_repeat(4,1fr)]">
          <div>
            <Logo height={26} color="#fff" />
            <p className="small" style={{ marginTop: 16, maxWidth: 280 }}>AI-powered bookkeeping with real bookkeeper-analysts for food businesses in Ontario and Indiana.</p>
            <div className="small" style={{ marginTop: 18, display: "flex", alignItems: "center", gap: 8, color: "#fff" }}>
              <MapPin size={15} /> Data stored in Canada
            </div>
            <div className="small" style={{ marginTop: 8, display: "flex", alignItems: "center", gap: 8 }}>
              <ShieldCheck size={15} /> Encrypted at rest and in transit
            </div>
          </div>
          {cols.map((c) => (
            <div key={c.h}>
              <h4>{c.h}</h4>
              <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "grid", gap: 10 }} className="small">
                {c.l.map((x) => (
                  <li key={x}>{x === "Pricing" || x === "Security" ? <a href={x === "Pricing" ? "#/pricing" : "#/security"}>{x}</a> : x === "How it works" || x === "Owner dashboard" ? <a href="#/" onClick={(e) => { e.preventDefault(); window.location.hash = "#/"; setTimeout(() => scrollToSection(x === "How it works" ? "how" : "who"), 120); }}>{x}</a> : <button style={{ border: 0, background: "none", padding: 0, color: "inherit", font: "inherit", cursor: "pointer" }} onClick={() => toast(`"${x}" is not part of this prototype yet.`, "ai")}>{x}</button>}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <hr style={{ border: 0, height: 1, background: "rgba(255,255,255,.12)", margin: "48px 0 24px" }} />
        <div className="xs" style={{ display: "grid", gap: 8, color: "rgba(255,255,255,.5)" }}>
          <p style={{ margin: 0 }}>
            METZ is not a CPA firm and does not provide audit, assurance or legal services. AI-prepared statements are drafts until reviewed by a METZ bookkeeper-analyst.
            Tax filing support is available in Ontario, Canada and Indiana, USA. Some processing happens with US-based providers; see Security for details.
          </p>
          <p style={{ margin: 0 }}>© {new Date().getFullYear()} METZ Financial Inc. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
}

export default function PublicLayout({ children }: { children: ReactNode }) {
  useReveal();
  return (
    <div>
      <SiteHeader />
      <main>{children}</main>
      <SiteFooter />
    </div>
  );
}
