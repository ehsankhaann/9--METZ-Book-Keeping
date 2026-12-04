import { useEffect, useRef, useState, type FormEvent } from "react";
import { Mail, Lock, Wand2, AlertCircle, ArrowLeft, ShieldCheck, Loader2, Info, Eye, EyeOff, Briefcase, Crown, Shield } from "lucide-react";
import Logo from "../components/Logo";
import { href, navigate, setAuth, toast, type Role, getAuth } from "../app";

const IMG = "https://images.pexels.com/photos/4784165/pexels-photo-4784165.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=1600&w=1100";
const DEMO = { email: "owner@metz.demo", password: "demo1234", code: "123456" };

export default function Login() {
  const [step, setStep] = useState<"creds" | "otp">("creds");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [role, setRole] = useState<Role>("Owner");
  const [error, setError] = useState("");
  const [shakeKey, setShakeKey] = useState(0);
  const [typing, setTyping] = useState<"" | "email" | "password">("");
  const [loading, setLoading] = useState(false);
  const [code, setCode] = useState<string[]>(Array(6).fill(""));
  const otpRefs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    if (getAuth()) toast("You're already signed in. Signing in again will switch roles.", "ai");
  }, []);

  const autofill = async () => {
    setError("");
    setEmail(""); setPassword("");
    const type = (text: string, set: (s: string) => void, which: "email" | "password") =>
      new Promise<void>((res) => {
        setTyping(which);
        let i = 0;
        const t = setInterval(() => {
          i++;
          set(text.slice(0, i));
          if (i >= text.length) { clearInterval(t); res(); }
        }, which === "email" ? 38 : 60);
      });
    await type(DEMO.email, setEmail, "email");
    await type(DEMO.password, setPassword, "password");
    setTyping("");
  };

  const fail = (msg: string) => { setError(msg); setShakeKey((k) => k + 1); };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setError("");
    if (!email || !password) return fail("Enter your email and password.");
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      if (email.trim().toLowerCase() !== DEMO.email || password !== DEMO.password) return fail("That email and password don't match. Try the demo credentials below.");
      setStep("otp");
      setTimeout(() => otpRefs.current[0]?.focus(), 60);
    }, 650);
  };

  const verify = (digits: string[]) => {
    const value = digits.join("");
    if (value.length < 6) return;
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      if (value !== DEMO.code) {
        fail("That code isn't right. Check the hint and try again.");
        setCode(Array(6).fill(""));
        otpRefs.current[0]?.focus();
        return;
      }
      setAuth(role, email.trim().toLowerCase());
      toast(`Welcome back! Signed in as ${role}.`);
      navigate("dashboard.html");
    }, 600);
  };

  const setDigit = (i: number, v: string) => {
    const clean = v.replace(/\D/g, "");
    if (!clean) { const n = [...code]; n[i] = ""; setCode(n); return; }
    const n = [...code];
    clean.split("").slice(0, 6 - i).forEach((d, k) => (n[i + k] = d));
    setCode(n);
    setError("");
    const next = Math.min(i + clean.length, 5);
    otpRefs.current[next]?.focus();
    if (n.every(Boolean)) verify(n);
  };

  const roles: { r: Role; icon: typeof Crown; d: string }[] = [
    { r: "Owner", icon: Crown, d: "Business owner view" },
    { r: "Bookkeeper", icon: Briefcase, d: "Analyst workspace" },
    { r: "Admin", icon: Shield, d: "Includes Admin console" },
  ];

  return (
    <div className="grid min-h-screen lg:grid-cols-[1.05fr_1fr]" style={{ background: "var(--bg)" }}>
      {/* Left visual */}
      <aside className="relative hidden lg:block" style={{ overflow: "hidden" }}>
        <img src={IMG} alt="Warm restaurant interior" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} />
        <div style={{ position: "absolute", inset: 0, background: "linear-gradient(160deg, rgba(14,59,44,.88) 0%, rgba(14,59,44,.62) 45%, rgba(8,38,28,.9) 100%)" }} />
        <div style={{ position: "relative", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 48, color: "#fff" }}>
          <a href={href("index.html")}><Logo height={30} color="#fff" /></a>
          <div className="fade-rise d-2" style={{ maxWidth: 480 }}>
            <p className="serif" style={{ fontSize: "2.4rem", lineHeight: 1.12, margin: 0, fontWeight: 500, letterSpacing: "-.02em" }}>
              A bookkeeper and a CFO for the price of a bookkeeper.
            </p>
            <p style={{ opacity: 0.75, marginTop: 16 }}>AI drafts your books. Real bookkeeper-analysts review, close and explain them.</p>
            <div style={{ display: "flex", gap: 10, marginTop: 28, flexWrap: "wrap" }}>
              {["Stored in Canada", "2-step login", "Human-reviewed"].map((t) => (
                <span key={t} className="badge" style={{ background: "rgba(255,255,255,.1)", color: "#fff", borderColor: "rgba(255,255,255,.2)", height: 28, padding: "0 12px" }}>
                  <ShieldCheck size={13} /> {t}
                </span>
              ))}
            </div>
          </div>
          <div className="xs" style={{ opacity: 0.55 }}>© METZ Financial Inc. · Ontario & Indiana</div>
        </div>
      </aside>

      {/* Right form */}
      <main style={{ display: "flex", alignItems: "center", justifyContent: "center", padding: "40px 20px" }}>
        <div style={{ width: "100%", maxWidth: 420 }}>
          <div className="lg:hidden" style={{ marginBottom: 28 }}><a href={href("index.html")}><Logo height={24} /></a></div>

          {step === "creds" ? (
            <div key="creds" className="fade-rise">
              <h1 className="serif" style={{ fontSize: "2rem", fontWeight: 600, margin: 0, letterSpacing: "-.02em" }}>Sign in to METZ</h1>
              <p className="muted" style={{ margin: "6px 0 24px" }}>Welcome back. Your books are waiting.</p>

              <div className="card" key={shakeKey} style={{ padding: 24, borderRadius: 20 }}>
                <div className={shakeKey ? "shake" : ""}>
                  <form onSubmit={submit} style={{ display: "grid", gap: 16 }} noValidate>
                    <div className="field">
                      <label className="label" htmlFor="role">Sign in as</label>
                      <div className="grid grid-cols-3 gap-2" id="role">
                        {roles.map(({ r, icon: I, d }) => (
                          <button type="button" key={r} onClick={() => setRole(r)} title={d}
                            style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 4, padding: "10px 6px", borderRadius: 12, border: `1.5px solid ${role === r ? "var(--green-600)" : "var(--line)"}`, background: role === r ? "var(--green-50)" : "var(--surface)", color: role === r ? "var(--green-800)" : "var(--ink-2)", fontSize: 13, fontWeight: 600, transition: "all .15s" }}>
                            <I size={17} /> {r}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="field">
                      <label className="label" htmlFor="email">Email</label>
                      <div className="input-icon">
                        <Mail />
                        <input id="email" type="email" autoComplete="email" className={`input ${error && !email ? "is-invalid" : ""}`} placeholder="you@restaurant.com" value={email} onChange={(e) => { setEmail(e.target.value); setError(""); }} />
                      </div>
                    </div>
                    <div className="field">
                      <div style={{ display: "flex", justifyContent: "space-between" }}>
                        <label className="label" htmlFor="pw">Password</label>
                        <a className="xs link" href="#/login" onClick={(e) => { e.preventDefault(); toast("Password reset link sent (demo)."); }}>Forgot?</a>
                      </div>
                      <div className="input-icon" style={{ position: "relative" }}>
                        <Lock />
                        <input id="pw" type={showPw ? "text" : "password"} autoComplete="current-password" className={`input ${error ? "is-invalid" : ""}`} placeholder="••••••••" value={password} onChange={(e) => { setPassword(e.target.value); setError(""); }} style={{ paddingRight: 42 }} />
                        <button type="button" onClick={() => setShowPw((s) => !s)} aria-label="Toggle password" style={{ position: "absolute", right: 8, top: "50%", transform: "translateY(-50%)", border: 0, background: "none", color: "var(--muted)", padding: 4 }}>
                          {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
                        </button>
                      </div>
                    </div>

                    {error && (
                      <div className="fade-in small" role="alert" style={{ display: "flex", gap: 8, alignItems: "flex-start", color: "var(--red)", background: "var(--red-100)", padding: "10px 12px", borderRadius: 10 }}>
                        <AlertCircle size={16} style={{ flexShrink: 0, marginTop: 2 }} /> {error}
                      </div>
                    )}

                    <button className="btn btn-primary btn-lg btn-block" disabled={loading || !!typing}>
                      {loading ? <><Loader2 className="animate-spin" /> Checking…</> : "Sign in"}
                    </button>
                    <button type="button" className="btn btn-ghost btn-block" onClick={() => toast(email ? `Sign-in link sent to ${email} (demo).` : "Enter your email first.", email ? "success" : "error")}>
                      <Mail /> Email me a sign-in link
                    </button>
                  </form>
                </div>
              </div>

              <div style={{ marginTop: 16, padding: 14, borderRadius: 14, background: "var(--ai-50)", border: "1px solid #dcd6ff" }}>
                <div style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
                  <Info size={16} color="var(--ai)" style={{ marginTop: 3, flexShrink: 0 }} />
                  <div style={{ flex: 1 }}>
                    <div className="small" style={{ fontWeight: 650, color: "#3d31a8" }}>Demo credentials</div>
                    <div className="xs" style={{ color: "#4a3fb5", marginTop: 2, fontFamily: "ui-monospace, monospace" }}>
                      <span className={typing === "email" ? "caret" : ""}>owner@metz.demo</span> / <span className={typing === "password" ? "caret" : ""}>demo1234</span>
                    </div>
                    <button type="button" className="btn btn-ai btn-sm" style={{ marginTop: 10 }} onClick={autofill} disabled={!!typing}>
                      <Wand2 /> {typing ? "Typing…" : "Autofill demo credentials"}
                    </button>
                  </div>
                </div>
              </div>

              <p className="small muted" style={{ textAlign: "center", marginTop: 22 }}>
                New to METZ? <a className="link" href="#/login" onClick={(e) => { e.preventDefault(); toast("Account creation is coming soon. Use the demo for now.", "ai"); }}>Create an account</a>
              </p>
            </div>
          ) : (
            <div key="otp" className="fade-rise">
              <button className="btn btn-ghost btn-sm" style={{ marginLeft: -10, marginBottom: 12 }} onClick={() => { setStep("creds"); setCode(Array(6).fill("")); setError(""); }}>
                <ArrowLeft /> Back
              </button>
              <div className="icon-tile" style={{ width: 52, height: 52, borderRadius: 16 }}><ShieldCheck /></div>
              <h1 className="serif" style={{ fontSize: "2rem", fontWeight: 600, margin: "18px 0 0", letterSpacing: "-.02em" }}>Enter the 6-digit code</h1>
              <p className="muted" style={{ margin: "6px 0 24px" }}>We sent a code to your authenticator app for <strong style={{ color: "var(--ink)" }}>{email}</strong>.</p>

              <div className="card" key={shakeKey} style={{ padding: 24, borderRadius: 20 }}>
                <div className={shakeKey ? "shake" : ""}>
                  <div style={{ display: "flex", gap: 8, justifyContent: "space-between" }} onPaste={(e) => { e.preventDefault(); setDigit(0, e.clipboardData.getData("text")); }}>
                    {code.map((d, i) => (
                      <input
                        key={i}
                        ref={(el) => { otpRefs.current[i] = el; }}
                        className={`input otp num ${error ? "is-invalid" : ""}`}
                        inputMode="numeric"
                        autoComplete={i === 0 ? "one-time-code" : "off"}
                        maxLength={6}
                        value={d}
                        aria-label={`Digit ${i + 1}`}
                        onFocus={(e) => e.target.select()}
                        onChange={(e) => setDigit(i, e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Backspace" && !code[i] && i > 0) otpRefs.current[i - 1]?.focus();
                          if (e.key === "ArrowLeft" && i > 0) otpRefs.current[i - 1]?.focus();
                          if (e.key === "ArrowRight" && i < 5) otpRefs.current[i + 1]?.focus();
                        }}
                      />
                    ))}
                  </div>
                  {error && (
                    <div className="fade-in small" role="alert" style={{ display: "flex", gap: 8, color: "var(--red)", marginTop: 14 }}>
                      <AlertCircle size={16} style={{ flexShrink: 0, marginTop: 2 }} /> {error}
                    </div>
                  )}
                  <button className="btn btn-primary btn-lg btn-block" style={{ marginTop: 18 }} disabled={loading || code.some((c) => !c)} onClick={() => verify(code)}>
                    {loading ? <><Loader2 className="animate-spin" /> Verifying…</> : `Verify & continue as ${role}`}
                  </button>
                </div>
              </div>

              <div style={{ marginTop: 16, padding: "12px 14px", borderRadius: 14, background: "var(--ai-50)", border: "1px solid #dcd6ff", display: "flex", gap: 10, alignItems: "center" }}>
                <Info size={16} color="var(--ai)" />
                <span className="small" style={{ color: "#3d31a8" }}>Demo code hint: <strong style={{ fontFamily: "ui-monospace, monospace", letterSpacing: ".15em" }}>123456</strong></span>
                <button className="btn btn-ai btn-sm" style={{ marginLeft: "auto" }} onClick={() => setDigit(0, DEMO.code)}>Fill</button>
              </div>
              <p className="small muted" style={{ textAlign: "center", marginTop: 20 }}>
                Didn't get it? <a className="link" href="#/login" onClick={(e) => { e.preventDefault(); toast("New code sent (demo)."); }}>Resend code</a>
              </p>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
