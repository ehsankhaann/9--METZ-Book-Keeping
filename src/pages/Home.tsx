import { useEffect } from "react";
import {
  ArrowRight, Camera, Sparkles, UserCheck, FileSpreadsheet, BookOpen, UtensilsCrossed, LayoutDashboard,
  MessagesSquare, ShieldCheck, Check, Quote, TrendingUp, Play, MapPin, Receipt,
} from "lucide-react";
import PublicLayout, { scrollToSection } from "../components/PublicLayout";
import { href } from "../app";

const IMG = {
  hero: "https://images.pexels.com/photos/36430150/pexels-photo-36430150.jpeg?auto=compress&cs=tinysrgb&w=1200",
  restaurants: "https://images.pexels.com/photos/36904788/pexels-photo-36904788.jpeg?auto=compress&cs=tinysrgb&w=600",
  cafes: "https://images.pexels.com/photos/20117299/pexels-photo-20117299.jpeg?auto=compress&cs=tinysrgb&w=600",
  trucks: "https://images.pexels.com/photos/5920681/pexels-photo-5920681.jpeg?auto=compress&cs=tinysrgb&w=600",
  bakeries: "https://images.pexels.com/photos/7405059/pexels-photo-7405059.jpeg?auto=compress&cs=tinysrgb&w=600",
  franchises: "https://images.pexels.com/photos/33114639/pexels-photo-33114639.jpeg?auto=compress&cs=tinysrgb&w=600",
  other: "https://images.pexels.com/photos/8475169/pexels-photo-8475169.jpeg?auto=compress&cs=tinysrgb&w=600",
  band: "https://images.pexels.com/photos/16563702/pexels-photo-16563702.jpeg?auto=compress&cs=tinysrgb&w=1600",
};

function Hero() {
  return (
    <section style={{ position: "relative", overflow: "hidden" }}>
      <div className="hero-bg" />
      <div className="grid-lines" style={{ position: "absolute", inset: 0, zIndex: -1, opacity: 0.6 }} />
      <div className="container grid items-center gap-14 lg:grid-cols-[1.05fr_1fr]" style={{ paddingTop: 72, paddingBottom: 96 }}>
        <div>
          <div className="fade-rise">
            <span className="badge badge-human" style={{ height: 28, padding: "0 12px", fontSize: 12 }}>
              <Sparkles size={13} /> AI books · human-reviewed · built for food businesses
            </span>
          </div>
          <h1 className="h1 fade-rise d-1" style={{ margin: "22px 0 0" }}>
            A bookkeeper and a CFO <span style={{ fontStyle: "italic", color: "var(--green-700)" }}>for the price</span> of a bookkeeper.
          </h1>
          <p className="lead fade-rise d-2" style={{ marginTop: 22, maxWidth: 540 }}>
            METZ's AI handles the grunt work: reading receipts, matching bank and card statements, drafting your books.
            Then a real bookkeeper-analyst reviews everything, closes your month and tells you what it means for your margins.
          </p>
          <div className="fade-rise d-3" style={{ display: "flex", gap: 12, marginTop: 32, flexWrap: "wrap" }}>
            <a href={href("login.html")} className="btn btn-primary btn-lg">Start free <ArrowRight /></a>
            <button className="btn btn-secondary btn-lg" onClick={() => scrollToSection("how")}><Play /> See how it works</button>
          </div>
          <div className="fade-rise d-4 small muted" style={{ display: "flex", gap: 20, marginTop: 28, flexWrap: "wrap" }}>
            {["Free year-end statements", "No credit card", "Cancel anytime"].map((t) => (
              <span key={t} style={{ display: "inline-flex", alignItems: "center", gap: 6 }}><Check size={15} color="var(--green-600)" /> {t}</span>
            ))}
          </div>
        </div>

        <div className="fade-rise d-3" style={{ position: "relative" }}>
          <div style={{ borderRadius: 28, overflow: "hidden", boxShadow: "var(--sh-xl)", aspectRatio: "4/4.4", position: "relative" }}>
            <img src={IMG.hero} alt="Chef plating a dish in a restaurant kitchen" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
            <div style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg, transparent 55%, rgba(8,38,28,.5))" }} />
          </div>

          {/* Floating KPI */}
          <div className="card" style={{ position: "absolute", left: -28, bottom: 48, padding: 16, width: 250, boxShadow: "var(--sh-lg)", borderRadius: 18 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span className="xs muted" style={{ fontWeight: 600 }}>Prime cost · May</span>
              <span className="badge badge-human">On target</span>
            </div>
            <div style={{ display: "flex", alignItems: "baseline", gap: 8, marginTop: 6 }}>
              <span className="serif num" style={{ fontSize: 34, fontWeight: 600, letterSpacing: "-.02em" }}>58%</span>
              <span className="xs" style={{ color: "var(--green-600)", fontWeight: 600 }}>▼ 1.4 pts</span>
            </div>
            <div style={{ height: 8, borderRadius: 8, background: "var(--bg-2)", marginTop: 8, overflow: "hidden", position: "relative" }}>
              <div className="grow-x" style={{ width: "58%", height: "100%", background: "linear-gradient(90deg, var(--green-500), var(--green-700))", borderRadius: 8, animationDelay: ".6s" }} />
              <div style={{ position: "absolute", left: "60%", top: -2, bottom: -2, width: 2, background: "var(--ink)" }} />
            </div>
            <div className="xs muted" style={{ marginTop: 6 }}>Target ≤ 60% · food 31% + labour 27%</div>
          </div>

          {/* Receipt capture */}
          <div className="card" style={{ position: "absolute", right: -18, top: 36, padding: 12, width: 220, boxShadow: "var(--sh-lg)", borderRadius: 16, animationDelay: "-3s" }}>
            <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
              <div className="icon-tile" style={{ width: 36, height: 36, borderRadius: 10 }}><Receipt /></div>
              <div style={{ minWidth: 0 }}>
                <div className="small" style={{ fontWeight: 600 }}>Sysco Canada</div>
                <div className="xs muted">Food & beverage · $1,204.50</div>
              </div>
            </div>
            <div style={{ display: "flex", gap: 6, marginTop: 10 }}>
              <span className="badge badge-ai"><Sparkles /> AI sorted</span>
              <span className="badge badge-neutral">HST $138.57</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function WhoFor() {
  const items = [
    ["Restaurants", IMG.restaurants, "Full-service & fine dining"],
    ["Cafés", IMG.cafes, "Coffee, brunch, bakery-cafés"],
    ["Food trucks", IMG.trucks, "Mobile, events & catering"],
    ["Bakeries", IMG.bakeries, "Retail & wholesale"],
    ["Franchises", IMG.franchises, "Single & multi-unit"],
    ["Other business", IMG.other, "Retail, services & more"],
  ] as const;
  return (
    <section id="who" className="section" style={{ paddingTop: 40 }}>
      <div className="container">
        <div className="reveal" style={{ display: "flex", justifyContent: "space-between", alignItems: "end", gap: 24, flexWrap: "wrap", marginBottom: 36 }}>
          <div>
            <span className="eyebrow">Who it's for</span>
            <h2 className="h2" style={{ margin: "10px 0 0", maxWidth: 560 }}>Made for businesses that live on thin margins.</h2>
          </div>
          <p className="muted" style={{ maxWidth: 380, margin: 0 }}>Our chart of accounts, reports and bookkeepers speak food: prime cost, delivery-app fees, tips, spoilage and comps.</p>
        </div>
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">
          {items.map(([t, src, sub], i) => (
            <a key={t} href={href("login.html")} className={`photo-card reveal`} style={{ transitionDelay: `${i * 60}ms` }}>
              <img src={src} alt={t} loading="lazy" />
              <div className="label-wrap">
                <div style={{ fontWeight: 650 }}>{t}</div>
                <div className="xs" style={{ opacity: 0.8 }}>{sub}</div>
              </div>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}

function HowItWorks() {
  const steps = [
    { icon: Camera, t: "Snap or forward receipts and statements", d: "Take a photo, forward an email, or connect your bank, POS and delivery apps. No shoebox required." },
    { icon: Sparkles, t: "AI sorts and drafts your statements", d: "METZ reads every line, categorizes it to a food-business chart of accounts and drafts your P&L and balance sheet." },
    { icon: UserCheck, t: "A bookkeeper-analyst reviews, closes and explains", d: "A real person reconciles, closes the month and walks you through what changed, in plain language." },
  ];
  return (
    <section id="how" className="section" style={{ background: "var(--surface)", borderTop: "1px solid var(--line)", borderBottom: "1px solid var(--line)" }}>
      <div className="container">
        <div className="reveal" style={{ textAlign: "center", maxWidth: 640, margin: "0 auto 56px" }}>
          <span className="eyebrow">How it works</span>
          <h2 className="h2" style={{ margin: "10px 0 14px" }}>Three steps. Zero spreadsheets.</h2>
          <p className="muted" style={{ margin: 0 }}>AI does the typing. People do the thinking. You get books you can trust and advice you can act on.</p>
        </div>
        <div className="grid gap-5 md:grid-cols-3">
          {steps.map((s, i) => (
            <div key={s.t} className="card card-pad card-hover reveal" style={{ transitionDelay: `${i * 100}ms`, padding: 28, position: "relative" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "start" }}>
                <div className="step-num">0{i + 1}</div>
                <div className="icon-tile"><s.icon /></div>
              </div>
              <h3 className="h3" style={{ margin: "22px 0 8px" }}>{s.t}</h3>
              <p className="muted small" style={{ margin: 0 }}>{s.d}</p>
              {i === 1 && <span className="badge badge-ai" style={{ marginTop: 16 }}><Sparkles /> AI</span>}
              {i === 2 && <span className="badge badge-human" style={{ marginTop: 16 }}><UserCheck /> Human</span>}
              {i === 0 && <span className="badge badge-neutral" style={{ marginTop: 16 }}><Camera /> You</span>}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function Features() {
  const f = [
    { icon: FileSpreadsheet, t: "AI starter statements", d: "Upload last year's bank statements and get draft year-end statements free, in minutes." },
    { icon: BookOpen, t: "Double-entry ledger", d: "Real accounting under the hood: every entry balances, every change is logged, CPA-ready." },
    { icon: UtensilsCrossed, t: "Menu & channel profit", d: "See margin by dish and by channel: dine-in, takeout, Uber Eats, DoorDash, catering." },
    { icon: LayoutDashboard, t: "Owner dashboard", d: "Prime cost, cash runway and profit bridge on one screen, built for a 2-minute check-in." },
    { icon: MessagesSquare, t: "Shared AI + human inbox", d: "Ask anything. AI answers instantly, and your bookkeeper steps in when it matters." },
    { icon: ShieldCheck, t: "Security-first", d: "Data stored in Canada, 2-step login, database-enforced separation and full audit logs." },
  ];
  return (
    <section className="section">
      <div className="container">
        <div className="reveal" style={{ maxWidth: 620, marginBottom: 48 }}>
          <span className="eyebrow">What you get</span>
          <h2 className="h2" style={{ margin: "10px 0 0" }}>Everything a CFO would set up, without the CFO salary.</h2>
        </div>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {f.map((x, i) => (
            <div key={x.t} className="card card-pad card-hover reveal" style={{ transitionDelay: `${(i % 3) * 80}ms` }}>
              <div className="icon-tile"><x.icon /></div>
              <h3 className="h3" style={{ margin: "18px 0 6px" }}>{x.t}</h3>
              <p className="muted small" style={{ margin: 0 }}>{x.d}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function Plans() {
  const plans = [
    { n: "Free", p: 0, d: "AI year-end statements", hi: false },
    { n: "Quarterly", p: 99, d: "Human review every quarter", hi: false },
    { n: "Monthly", p: 150, d: "Monthly close + review call", hi: true },
    { n: "Dedicated", p: 199, d: "Your own bookkeeper-analyst", hi: false },
  ];
  return (
    <section className="section-sm">
      <div className="container">
        <div className="card reveal" style={{ padding: 32, borderRadius: 28 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "end", gap: 16, flexWrap: "wrap", marginBottom: 24 }}>
            <div>
              <span className="eyebrow">Plans</span>
              <h2 className="h2" style={{ margin: "8px 0 0", fontSize: "2rem" }}>Simple, flat monthly pricing.</h2>
            </div>
            <a href={href("pricing.html")} className="link">See full pricing <ArrowRight size={16} /></a>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {plans.map((p) => (
              <div key={p.n} style={{ padding: 20, borderRadius: 18, border: `1px solid ${p.hi ? "var(--green-600)" : "var(--line)"}`, background: p.hi ? "var(--green-50)" : "var(--bg)", position: "relative" }}>
                {p.hi && <span className="badge badge-dark" style={{ position: "absolute", top: 14, right: 14 }}>Most popular</span>}
                <div style={{ fontWeight: 650 }}>{p.n}</div>
                <div style={{ display: "flex", alignItems: "baseline", gap: 4, marginTop: 8 }}>
                  <span className="serif num" style={{ fontSize: 36, fontWeight: 600 }}>${p.p}</span>
                  <span className="muted small">/mo</span>
                </div>
                <div className="small muted" style={{ marginTop: 4 }}>{p.d}</div>
              </div>
            ))}
          </div>
          <p className="small" style={{ margin: "18px 0 0", display: "flex", alignItems: "center", gap: 8, color: "var(--green-800)", fontWeight: 600 }}>
            <UserCheck size={16} /> Human-reviewed on every paid plan.
          </p>
        </div>
      </div>
    </section>
  );
}

function Regions() {
  return (
    <section className="section-sm" style={{ paddingTop: 24 }}>
      <div className="container reveal" style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "center", gap: 14 }}>
        <span className="muted small" style={{ marginRight: 8 }}>Proudly serving</span>
        {[
          ["CA", "Ontario, Canada", "HST · CRA · T2125 & T2"],
          ["US", "Indiana, USA", "Sales tax · IRS · Schedule C & 1120-S"],
        ].map(([f, n, s]) => (
          <div key={n} className="card" style={{ display: "flex", alignItems: "center", gap: 12, padding: "10px 16px", borderRadius: 999 }}>
            <span style={{ width: 34, height: 34, borderRadius: 999, display: "grid", placeItems: "center", background: "var(--green-900)", color: "#fff", fontSize: 11, fontWeight: 700, letterSpacing: ".04em" }}>{f}</span>
            <div>
              <div className="small" style={{ fontWeight: 650, display: "flex", alignItems: "center", gap: 6 }}><MapPin size={13} /> {n}</div>
              <div className="xs muted">{s}</div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

function Testimonials() {
  const q = [
    { q: "I used to spend Sunday nights on receipts. Now I snap them at the pass and Dana tells me on our monthly call exactly where my food cost leaked.", n: "Amara N.", r: "Owner, Jollof Kitchen · Toronto", i: "AN" },
    { q: "The menu profit report made me drop two dishes and reprice three. Our margin went up 4 points in a quarter.", n: "Tom R.", r: "Chef-owner, Southside Smokehouse · Indianapolis", i: "TR" },
    { q: "Three locations, one dashboard. I finally know which store is carrying the others and why.", n: "Lucie B.", r: "Franchisee, 3 units · Mississauga", i: "LB" },
  ];
  return (
    <section className="section" style={{ background: "var(--bg-2)" }}>
      <div className="container">
        <div className="reveal" style={{ textAlign: "center", marginBottom: 44 }}>
          <span className="eyebrow">Owners on METZ</span>
          <h2 className="h2" style={{ margin: "10px 0 0" }}>Less paperwork. More margin.</h2>
        </div>
        <div className="grid gap-5 md:grid-cols-3">
          {q.map((x, i) => (
            <figure key={x.n} className="card card-pad reveal" style={{ margin: 0, transitionDelay: `${i * 90}ms`, display: "flex", flexDirection: "column" }}>
              <Quote size={26} color="var(--green-500)" />
              <blockquote className="serif" style={{ margin: "14px 0 22px", fontSize: "1.12rem", lineHeight: 1.5, flex: 1 }}>"{x.q}"</blockquote>
              <figcaption style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <span className="avatar">{x.i}</span>
                <div>
                  <div className="small" style={{ fontWeight: 650 }}>{x.n}</div>
                  <div className="xs muted">{x.r}</div>
                </div>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}

function CtaBand() {
  return (
    <section className="section-sm">
      <div className="container">
        <div className="reveal" style={{ position: "relative", overflow: "hidden", borderRadius: 32, padding: "64px 40px", color: "#fff", background: "var(--green-900)" }}>
          <img src={IMG.band} alt="" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", opacity: 0.22 }} />
          <div style={{ position: "absolute", inset: 0, background: "linear-gradient(90deg, rgba(8,38,28,.95), rgba(14,59,44,.6))" }} />
          <div style={{ position: "relative", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 32, flexWrap: "wrap" }}>
            <div style={{ maxWidth: 600 }}>
              <h2 className="h2" style={{ margin: 0, color: "#fff" }}>Start with free year-end statements.</h2>
              <p style={{ margin: "14px 0 0", opacity: 0.8, fontSize: "1.05rem" }}>Upload last year's statements. Get AI-prepared financials in minutes. Upgrade when you want a human in your corner.</p>
            </div>
            <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
              <a href={href("login.html")} className="btn btn-light btn-lg">Get free statements <ArrowRight /></a>
              <a href={href("pricing.html")} className="btn btn-lg" style={{ color: "#fff", border: "1px solid rgba(255,255,255,.3)" }}><TrendingUp /> Compare plans</a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default function Home() {
  useEffect(() => {
    const s = new URLSearchParams(window.location.hash.split("?")[1] || "").get("s");
    if (s) setTimeout(() => scrollToSection(s), 150);
  }, []);
  return (
    <PublicLayout>
      <Hero />
      <WhoFor />
      <HowItWorks />
      <Features />
      <Plans />
      <Regions />
      <Testimonials />
      <CtaBand />
    </PublicLayout>
  );
}
