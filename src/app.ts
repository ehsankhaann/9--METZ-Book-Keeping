/* ==========================================================================
   METZ — app.ts (shared runtime)
   Mock data store · helpers · auth guard · router · toast + panel controllers
   ========================================================================== */
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { ledger } from "./ledger";
import { MENU, recipeStore } from "./ops";
import { threads } from "./hub";

/* ------------------------------------------------------------ Types */
export type Role = "Owner" | "Bookkeeper" | "Admin";
export type Currency = "CAD" | "USD";

export interface Business {
  id: string;
  name: string;
  city: string;
  region: string;
  country: "CA" | "US";
  currency: Currency;
  color: string;
  initials: string;
  type: string;
}

export interface MockUser {
  name: string;
  email: string;
  initials: string;
  role: Role;
  businessName: string;
  plan: string;
}

/* ------------------------------------------------------------ Mock data */
export const mockBusiness: Business[] = [
  { id: "mv", name: "Maple & Vine Café", city: "Toronto", region: "ON", country: "CA", currency: "CAD", color: "#1e6e4f", initials: "MV", type: "Café" },
  { id: "cs", name: "The Copper Skillet", city: "Indianapolis", region: "IN", country: "US", currency: "USD", color: "#b7791f", initials: "CS", type: "Restaurant" },
  { id: "lb", name: "Lakeshore Bakehouse", city: "Hamilton", region: "ON", country: "CA", currency: "CAD", color: "#5b4bdb", initials: "LB", type: "Bakery" },
];

export const mockUser: MockUser = {
  name: "Priya Shah",
  email: "owner@metz.demo",
  initials: "PS",
  role: "Owner",
  businessName: mockBusiness[0].name,
  plan: "Monthly",
};

/** Single source of truth, exposed for debugging: everything reads from the ledger, menu and inbox stores. */
export const METZ_DATA = {
  user: mockUser,
  businesses: mockBusiness,
  get ledger() { return ledger.get(); },
  get accounts() { return ledger.get().accounts; },
  get transactions() { return ledger.get().txns; },
  get bills() { return ledger.get().bills; },
  menu: MENU,
  get recipes() { return recipeStore.get(); },
  get inbox() { return threads.get(); },
};

declare global {
  interface Window {
    METZ_DATA: typeof METZ_DATA;
  }
}
if (typeof window !== "undefined") window.METZ_DATA = METZ_DATA;

/* ------------------------------------------------------------ Formatters */
export function formatCurrency(value: number, currency: Currency = "CAD", opts: { compact?: boolean; cents?: boolean } = {}) {
  const locale = currency === "CAD" ? "en-CA" : "en-US";
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    currencyDisplay: "narrowSymbol",
    notation: opts.compact ? "compact" : "standard",
    minimumFractionDigits: opts.cents ? 2 : 0,
    maximumFractionDigits: opts.cents ? 2 : opts.compact ? 1 : 0,
  }).format(value);
}

export function formatDate(d: Date | string, style: "short" | "long" | "relative" = "short") {
  const date = typeof d === "string" ? new Date(d) : d;
  if (style === "relative") {
    const diff = (Date.now() - date.getTime()) / 1000;
    if (diff < 60) return "just now";
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
    if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
    return `${Math.floor(diff / 86400)}d ago`;
  }
  return date.toLocaleDateString("en-CA", style === "long" ? { weekday: "long", month: "long", day: "numeric", year: "numeric" } : { month: "short", day: "numeric", year: "numeric" });
}

export const formatPct = (v: number, digits = 1) => `${(v * 100).toFixed(digits)}%`;

/** Count-up animation helper (imperative). */
export const prefersReducedMotion = () => typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
export function countUp(from: number, to: number, duration: number, onUpdate: (v: number) => void) {
  if (prefersReducedMotion()) { onUpdate(to); return () => {}; }
  const start = performance.now();
  let raf = 0;
  const tick = (now: number) => {
    const t = Math.min(1, (now - start) / duration);
    const eased = 1 - Math.pow(1 - t, 3);
    onUpdate(from + (to - from) * eased);
    if (t < 1) raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);
  return () => cancelAnimationFrame(raf);
}

export function useCountUp(to: number, duration = 1100) {
  const [v, setV] = useState(0);
  useEffect(() => countUp(0, to, duration, setV), [to, duration]);
  return v;
}

/** Adds `.in` to `.reveal` elements when they scroll into view. */
export function useReveal(dep: unknown = null) {
  useEffect(() => {
    const els = document.querySelectorAll(".reveal:not(.in)");
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }),
      { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [dep]);
}

/* ------------------------------------------------------------ Tiny store */
function createStore<T>(initial: T) {
  let state = initial;
  const subs = new Set<() => void>();
  return {
    get: () => state,
    set: (next: T | ((s: T) => T)) => {
      state = typeof next === "function" ? (next as (s: T) => T)(state) : next;
      subs.forEach((f) => f());
    },
    subscribe: (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; },
  };
}
export function useStore<T>(store: ReturnType<typeof createStore<T>>) {
  return useSyncExternalStore(store.subscribe, store.get, store.get);
}

/* ------------------------------------------------------------ Router (hash) */
export const routeStore = createStore<string>(parseHash());
function parseHash() {
  if (typeof window === "undefined") return "/";
  const h = window.location.hash.replace(/^#/, "") || "/";
  return h.split("?")[0].replace(/\.html$/, "") || "/";
}
if (typeof window !== "undefined") {
  window.addEventListener("hashchange", () => { routeStore.set(parseHash()); });
}
/** Convert a legacy "page.html" href into an in-app route. */
export const href = (page: string) => {
  const clean = page.replace(/\.html$/, "").replace(/^\/?/, "");
  return clean === "" || clean === "index" ? "#/" : `#/${clean}`;
};
export function navigate(page: string) {
  window.location.hash = href(page);
  window.scrollTo({ top: 0 });
}
export const useRoute = () => useStore(routeStore);

/* ------------------------------------------------------------ Auth */
export interface AuthState { email: string; role: Role; at: number }
export function getAuth(): AuthState | null {
  try {
    const raw = localStorage.getItem("metz_auth");
    return raw ? JSON.parse(raw) : null;
  } catch { return null; }
}
export function setAuth(role: Role, email: string) {
  localStorage.setItem("metz_auth", JSON.stringify({ email, role, at: Date.now() }));
  localStorage.setItem("metz_role", role);
}
export function signOut() {
  localStorage.removeItem("metz_auth");
  toast("You've been signed out.");
  navigate("login.html");
}
/** Auth guard — call on every logged-in screen. */
export function requireAuth(): boolean {
  if (!localStorage.getItem("metz_auth")) {
    navigate("login.html");
    return false;
  }
  return true;
}
export function currentUser(): MockUser {
  const a = getAuth();
  const role = (a?.role ?? (localStorage.getItem("metz_role") as Role)) || "Owner";
  const names: Record<Role, [string, string]> = { Owner: ["Priya Shah", "PS"], Bookkeeper: ["Dana Okafor", "DO"], Admin: ["Marcus Lee", "ML"] };
  return { ...mockUser, role, name: names[role][0], initials: names[role][1], email: a?.email ?? mockUser.email };
}

/* ------------------------------------------------------------ Business switcher */
export const businessStore = createStore<string>(
  (typeof localStorage !== "undefined" && localStorage.getItem("metz_biz")) || mockBusiness[0].id
);
export function setBusiness(id: string) {
  localStorage.setItem("metz_biz", id);
  businessStore.set(id);
  const b = mockBusiness.find((x) => x.id === id)!;
  toast(`Switched to ${b.name}`);
}
export const useBusiness = () => {
  const id = useStore(businessStore);
  return mockBusiness.find((b) => b.id === id) ?? mockBusiness[0];
};

/* ------------------------------------------------------------ AI-prepared state */
export const aiModeStore = createStore<boolean>(typeof localStorage === "undefined" || localStorage.getItem("metz_ai_mode") !== "0");
aiModeStore.subscribe(() => localStorage.setItem("metz_ai_mode", aiModeStore.get() ? "1" : "0"));
export const useAiMode = () => useStore(aiModeStore);

/* ------------------------------------------------------------ Slide-over panel controller */
export type PanelTab = "ai" | "inbox";
export interface PanelPrompt { text: string; human?: boolean; nonce: number }
export const panelStore = createStore<{ open: boolean; tab: PanelTab; prompt?: PanelPrompt }>({ open: false, tab: "ai" });
export const panel = {
  open: (tab: PanelTab = "ai") => panelStore.set((s) => ({ ...s, open: true, tab })),
  close: () => panelStore.set((s) => ({ ...s, open: false })),
  toggle: (tab: PanelTab = "ai") => panelStore.set((s) => (s.open && s.tab === tab ? { ...s, open: false } : { ...s, open: true, tab })),
  setTab: (tab: PanelTab) => panelStore.set((s) => ({ ...s, tab })),
  /** Open the AI tab pre-filled with a question (optionally routed to the bookkeeper). */
  ask: (text: string, human = false) => panelStore.set({ open: true, tab: "ai", prompt: { text, human, nonce: Date.now() } }),
};
export const usePanel = () => useStore(panelStore);

/* ------------------------------------------------------------ Toasts */
export type ToastKind = "success" | "error" | "ai";
export interface ToastItem { id: number; msg: string; kind: ToastKind; leaving?: boolean }
export const toastStore = createStore<ToastItem[]>([]);
let toastId = 0;
export function toast(msg: string, kind: ToastKind = "success", ms = 3200) {
  const id = ++toastId;
  toastStore.set((t) => [...t, { id, msg, kind }]);
  setTimeout(() => toastStore.set((t) => t.map((x) => (x.id === id ? { ...x, leaving: true } : x))), ms);
  setTimeout(() => toastStore.set((t) => t.filter((x) => x.id !== id)), ms + 240);
}

/* ------------------------------------------------------------ Misc hooks */
export function useClickOutside<T extends HTMLElement>(onOutside: () => void) {
  const ref = useRef<T>(null);
  useEffect(() => {
    const h = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) onOutside(); };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, [onOutside]);
  return ref;
}

/* ------------------------------------------------------------ Navigation model */
export const NAV_MODULES = [
  { key: "dashboard", label: "Home", page: "dashboard.html", icon: "Home" },
  { key: "financials", label: "Financials", page: "financials.html", icon: "LineChart" },
  { key: "accounting", label: "Accounting", page: "accounting.html", icon: "BookOpen" },
  { key: "sales", label: "Sales & menu", page: "sales.html", icon: "UtensilsCrossed" },
  { key: "inventory", label: "Asset management", page: "inventory.html", icon: "Package" },
  { key: "people", label: "People", page: "people.html", icon: "Users" },
  { key: "growth", label: "Growth", page: "growth.html", icon: "Rocket" },
  { key: "documents", label: "Documents", page: "documents.html", icon: "FileText" },
  { key: "inbox", label: "Inbox", page: "inbox.html", icon: "Inbox", count: 2 },
  { key: "settings", label: "Company setup", page: "settings.html", icon: "Settings" },
  { key: "integrations", label: "Integrations", page: "integrations.html", icon: "Plug" },
] as const;

export const NAV_ADMIN = [
  { key: "staff", label: "Bookkeeper workspace", page: "staff.html", icon: "Briefcase", roles: ["Bookkeeper", "Admin"] },
  { key: "admin", label: "Admin console", page: "admin.html", icon: "Shield", roles: ["Admin"] },
] as const;

/* ------------------------------------------------------------ View-as (admin impersonation, read-only) */
export const viewAsStore = createStore<string | null>(null);
export const useViewAs = () => useStore(viewAsStore);
