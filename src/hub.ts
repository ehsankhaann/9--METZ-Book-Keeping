/* ==========================================================================
   METZ — communication, intake and internal workspace mock data
   ========================================================================== */
import { useSyncExternalStore } from "react";

function store<T>(initial: T) {
  let s = initial;
  const subs = new Set<() => void>();
  const api = {
    get: () => s,
    set: (fn: (x: T) => T) => { s = fn(s); subs.forEach((f) => f()); },
    use: () => useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f); }; }, api.get, api.get),
  };
  return api;
}

/* ------------------------------------------------------------ Inbox */
export type Who = "owner" | "ai" | "bookkeeper" | "admin";
export interface Voice { secs: number; lang: string; transcript: string; translation?: string }
export interface Msg { id: number; from: Who; name: string; text: string; time: string; internal?: boolean; voice?: Voice; file?: string; tag?: string }
export interface Thread {
  id: string; subject: string; kind: "AI" | "Human"; unread: boolean; updated: string;
  request?: { due: string; done?: boolean };
  link?: { type: "txn"; vendor: string } | { type: "file"; name: string };
  messages: Msg[];
}
export const threads = store<Thread[]>([
  {
    id: "t1", subject: "3 receipts need a category", kind: "AI", unread: true, updated: "9:42 AM", link: { type: "txn", vendor: "Costco Wholesale" },
    messages: [
      { id: 1, from: "ai", name: "METZ AI", time: "9:42 AM", text: "I found 3 card charges I'm not sure about: Costco Wholesale #535, Amazon.ca order 702-118 and Restaurant Depot. Costco looks like it could be food purchases or personal. Which is it?" },
      { id: 2, from: "owner", name: "Priya Shah", time: "9:51 AM", text: "Costco was for the café: cream, berries and paper towels." },
      { id: 3, from: "ai", name: "METZ AI", time: "9:51 AM", text: "Thanks! I'll split it: about 80% Food purchases and 20% Smallwares & supplies. Dana will confirm when she reviews November." },
      { id: 4, from: "bookkeeper", name: "Dana Okafor", time: "10:05 AM", text: "Internal: Costco split looks right; attach the receipt photo before close.", internal: true },
    ],
  },
  {
    id: "t2", subject: "Request: November RBC statement", kind: "Human", unread: true, updated: "Yesterday", request: { due: "2026-11-28" },
    messages: [
      { id: 1, from: "bookkeeper", name: "Dana Okafor", time: "Yesterday", text: "Hi Priya, I can't close November without the RBC chequing statement. You can download it from RBC online banking (Statements › November) and upload it, or forward the email to your METZ address." },
    ],
  },
  {
    id: "t3", subject: "Amazon.ca order: personal or business?", kind: "Human", unread: false, updated: "Mon", request: { due: "2026-11-25" }, link: { type: "txn", vendor: "Amazon.ca" },
    messages: [
      { id: 1, from: "bookkeeper", name: "Dana Okafor", time: "Mon", text: "There's an Amazon.ca charge for $214.02 on the Visa. Can you tell me what it was? If it's personal I'll move it to Owner draws." },
    ],
  },
  {
    id: "t4", subject: "October books published", kind: "Human", unread: false, updated: "Nov 9", link: { type: "file", name: "Oct-2026-statements.pdf" },
    messages: [
      { id: 1, from: "bookkeeper", name: "Dana Okafor", time: "Nov 9", text: "October is reconciled, closed and published. Prime cost was 55.9%, nicely under your 60% target. Labour came in lower after you trimmed the Tuesday afternoon shift.", file: "Oct-2026-statements.pdf" },
      { id: 2, from: "owner", name: "Priya Shah", time: "Nov 9", text: "Amazing, thank you! Can we talk about delivery pricing on our call?" },
      { id: 3, from: "bookkeeper", name: "Dana Okafor", time: "Nov 10", text: "Absolutely, I've added it to the agenda." },
    ],
  },
  {
    id: "t5", subject: "Voice note: produce costs", kind: "Human", unread: false, updated: "Nov 18",
    messages: [
      { id: 1, from: "owner", name: "Priya Shah", time: "Nov 18", text: "", voice: { secs: 34, lang: "Punjabi", transcript: "ਐਵੋਕਾਡੋ ਦੀ ਕੀਮਤ ਬਹੁਤ ਵੱਧ ਗਈ ਹੈ…", translation: "Avocado prices have gone up a lot. Should I change suppliers or raise the price of the avocado toast?" } },
      { id: 2, from: "bookkeeper", name: "Dana Okafor", time: "Nov 18", text: "Good catch. Avocado cases are up 19% since September. A $0.75 increase on avocado toast would cover it. I'll pull a comparison from Gordon Food Service too." },
    ],
  },
  {
    id: "t6", subject: "Review your Q4 HST draft", kind: "AI", unread: false, updated: "Nov 15", request: { due: "2027-01-31" },
    messages: [
      { id: 1, from: "ai", name: "METZ AI", time: "Nov 15", text: "Your Q4 HST return (Oct–Dec) is being drafted as transactions come in. Estimated net tax so far is shown in Financials. Dana will review it after the December close." },
    ],
  },
  {
    id: "t7", subject: "Why is my food cost up?", kind: "AI", unread: false, updated: "Nov 12",
    messages: [
      { id: 1, from: "owner", name: "Priya Shah", time: "Nov 12", text: "Why is my food cost up this month?" },
      { id: 2, from: "ai", name: "METZ AI", time: "Nov 12", text: "Produce is the main driver: avocado and berry invoices from Ontario Produce Co. rose while menu prices stayed flat. Comps also rose during the patio launch week." },
    ],
  },
]);

/* ------------------------------------------------------------ Plan */
export const plan = store<"Free" | "Quarterly" | "Monthly" | "Dedicated">("Monthly");
export const PLAN_HOURS: Record<string, { hours: number; per: string; calls: boolean }> = {
  Free: { hours: 0, per: "—", calls: false }, Quarterly: { hours: 1, per: "quarter", calls: false }, Monthly: { hours: 1, per: "month", calls: true }, Dedicated: { hours: 2, per: "month", calls: true },
};
export const hoursUsed = store(0.6);

/* ------------------------------------------------------------ Files */
export type FileType = "PDF" | "CSV" | "XLSX" | "IMG";
export interface SourceFile { id: string; name: string; type: FileType; source: "Upload" | "Email-in" | "Camera" | "Bank feed" | "Onboarding" | "Bookkeeper"; date: string; size: string; entries: number; drive: boolean; by: string }
export const files = store<SourceFile[]>([
  { id: "f1", name: "FY2025-yearend.pdf", type: "PDF", source: "Onboarding", date: "2026-08-29", size: "1.2 MB", entries: 1, drive: true, by: "Priya Shah" },
  { id: "f2", name: "rbc-chequing-oct-2026.csv", type: "CSV", source: "Upload", date: "2026-11-03", size: "18 KB", entries: 41, drive: true, by: "Priya Shah" },
  { id: "f3", name: "td-savings-nov-2026.pdf", type: "PDF", source: "Email-in", date: "2026-11-24", size: "240 KB", entries: 0, drive: true, by: "Email-in" },
  { id: "f4", name: "rbc-visa-nov-2026.csv", type: "CSV", source: "Upload", date: "2026-11-25", size: "9 KB", entries: 14, drive: false, by: "Priya Shah" },
  { id: "f5", name: "faema-invoice-4471.pdf", type: "PDF", source: "Email-in", date: "2026-10-14", size: "310 KB", entries: 1, drive: true, by: "Email-in" },
  { id: "f6", name: "IMG_2041.jpg", type: "IMG", source: "Camera", date: "2026-11-24", size: "2.4 MB", entries: 1, drive: false, by: "Jordan Mensah" },
  { id: "f7", name: "IMG_2038.jpg", type: "IMG", source: "Camera", date: "2026-11-22", size: "2.1 MB", entries: 1, drive: false, by: "Priya Shah" },
  { id: "f8", name: "inventory-count-2026-10.xlsx", type: "XLSX", source: "Upload", date: "2026-10-31", size: "44 KB", entries: 1, drive: true, by: "Leah Fontaine" },
  { id: "f9", name: "sysco-statement-nov.xlsx", type: "XLSX", source: "Email-in", date: "2026-11-20", size: "62 KB", entries: 2, drive: true, by: "Email-in" },
  { id: "f10", name: "wagepoint-payroll-register-nov.pdf", type: "PDF", source: "Bank feed", date: "2026-11-20", size: "180 KB", entries: 2, drive: true, by: "Wagepoint sync" },
  { id: "f11", name: "Oct-2026-statements.pdf", type: "PDF", source: "Bookkeeper", date: "2026-11-09", size: "520 KB", entries: 0, drive: true, by: "Dana Okafor" },
  { id: "f12", name: "lease-queen-st-2024.pdf", type: "PDF", source: "Onboarding", date: "2026-08-29", size: "3.8 MB", entries: 0, drive: true, by: "Priya Shah" },
  { id: "f13", name: "uber-eats-payouts-nov.csv", type: "CSV", source: "Upload", date: "2026-11-23", size: "6 KB", entries: 2, drive: false, by: "Priya Shah" },
  { id: "f14", name: "intact-insurance-policy.pdf", type: "PDF", source: "Onboarding", date: "2026-08-30", size: "920 KB", entries: 3, drive: true, by: "Priya Shah" },
]);
export interface Mapping { name: string; cols: string[]; lastUsed: string; uses: number }
export const mappings = store<Mapping[]>([
  { name: "RBC chequing CSV", cols: ["Date", "Description", "Withdrawal", "Deposit", "Balance"], lastUsed: "2026-11-03", uses: 3 },
  { name: "RBC Visa CSV", cols: ["Date", "Description", "Amount"], lastUsed: "2026-11-25", uses: 3 },
  { name: "Uber Eats payout report", cols: ["Date", "Order", "Gross", "Fee", "Net"], lastUsed: "2026-11-23", uses: 2 },
]);
export const EMAIL_IN = "maplevine-7f3k@in.metz.app";

/* ------------------------------------------------------------ Staff workspace */
export interface Client { id: string; name: string; city: string; plan: string; status: "Close in progress" | "Waiting on client" | "Ready to publish" | "On track"; used: number; included: number; questions: number; reviews: number; recon: number; close: number; color: string; initials: string }
export const CLIENTS: Client[] = [
  { id: "mv", name: "Maple & Vine Café", city: "Toronto, ON", plan: "Monthly", status: "Close in progress", used: 0.6, included: 1, questions: 3, reviews: 9, recon: 1, close: 0.5, color: "#1e6e4f", initials: "MV" },
  { id: "cs", name: "The Copper Skillet", city: "Indianapolis, IN", plan: "Quarterly", status: "Waiting on client", used: 0.2, included: 1, questions: 5, reviews: 14, recon: 2, close: 0.2, color: "#b7791f", initials: "CS" },
  { id: "lb", name: "Lakeshore Bakehouse", city: "Hamilton, ON", plan: "Dedicated", status: "Ready to publish", used: 1.4, included: 2, questions: 0, reviews: 0, recon: 0, close: 1, color: "#5b4bdb", initials: "LB" },
  { id: "rp", name: "Rolling Pho Truck", city: "Hamilton, ON", plan: "Monthly", status: "On track", used: 0.3, included: 1, questions: 1, reviews: 4, recon: 1, close: 0.67, color: "#b42318", initials: "RP" },
];

/* ------------------------------------------------------------ Admin */
export type URole = "Owner" | "Bookkeeper" | "Admin" | "Viewer";
export interface User { id: string; name: string; email: string; role: URole; org: string; twoFA: boolean; last: string; status: "Active" | "Invited" | "Suspended" }
export const users = store<User[]>([
  { id: "u1", name: "Priya Shah", email: "owner@metz.demo", role: "Owner", org: "Maple & Vine Café", twoFA: true, last: "Today 9:51", status: "Active" },
  { id: "u2", name: "Dana Okafor", email: "dana@metz.app", role: "Bookkeeper", org: "METZ staff", twoFA: true, last: "Today 10:05", status: "Active" },
  { id: "u3", name: "Marcus Lee", email: "marcus@metz.app", role: "Admin", org: "METZ staff", twoFA: true, last: "Today 8:12", status: "Active" },
  { id: "u4", name: "Kayla Brooks", email: "kayla@metz.app", role: "Bookkeeper", org: "METZ staff", twoFA: true, last: "Yesterday", status: "Active" },
  { id: "u5", name: "Ahmed Siddiqui", email: "ahmed@metz.app", role: "Bookkeeper", org: "METZ staff", twoFA: true, last: "Nov 24", status: "Active" },
  { id: "u6", name: "Tom Reyes", email: "tom@copperskillet.com", role: "Owner", org: "The Copper Skillet", twoFA: true, last: "Nov 22", status: "Active" },
  { id: "u7", name: "Lucie Bernard", email: "lucie@lakeshorebake.ca", role: "Owner", org: "Lakeshore Bakehouse", twoFA: true, last: "Nov 25", status: "Active" },
  { id: "u8", name: "Leah Fontaine", email: "leah@maplevine.ca", role: "Viewer", org: "Maple & Vine Café", twoFA: true, last: "Nov 20", status: "Active" },
  { id: "u9", name: "Linh Tran", email: "linh@rollingpho.ca", role: "Owner", org: "Rolling Pho Truck", twoFA: false, last: "—", status: "Invited" },
]);
export const PERMS = ["View financials", "Approve transactions", "Post journal entries", "Lock / reopen periods", "Export data", "Manage users", "View all clients"] as const;
export const perms = store<Record<URole, Record<string, boolean>>>({
  Owner: { "View financials": true, "Approve transactions": true, "Post journal entries": true, "Lock / reopen periods": false, "Export data": true, "Manage users": true, "View all clients": false },
  Bookkeeper: { "View financials": true, "Approve transactions": true, "Post journal entries": true, "Lock / reopen periods": true, "Export data": false, "Manage users": false, "View all clients": false },
  Admin: { "View financials": true, "Approve transactions": false, "Post journal entries": false, "Lock / reopen periods": true, "Export data": false, "Manage users": true, "View all clients": true },
  Viewer: { "View financials": true, "Approve transactions": false, "Post journal entries": false, "Lock / reopen periods": false, "Export data": false, "Manage users": false, "View all clients": false },
});
export interface Assignment { id: string; staff: string; client: string; role: "Lead" | "Backup" | "Reviewer"; since: string }
export const assignments = store<Assignment[]>([
  { id: "a1", staff: "Dana Okafor", client: "Maple & Vine Café", role: "Lead", since: "2026-08-29" },
  { id: "a2", staff: "Dana Okafor", client: "The Copper Skillet", role: "Lead", since: "2026-06-12" },
  { id: "a3", staff: "Dana Okafor", client: "Lakeshore Bakehouse", role: "Lead", since: "2025-11-02" },
  { id: "a4", staff: "Dana Okafor", client: "Rolling Pho Truck", role: "Lead", since: "2026-10-20" },
  { id: "a5", staff: "Kayla Brooks", client: "Maple & Vine Café", role: "Backup", since: "2026-08-29" },
  { id: "a6", staff: "Ahmed Siddiqui", client: "The Copper Skillet", role: "Reviewer", since: "2026-06-12" },
  { id: "a7", staff: "Kayla Brooks", client: "Lakeshore Bakehouse", role: "Reviewer", since: "2026-01-15" },
]);
export interface Audit { at: string; user: string; action: string; target: string; ip: string }
export const audit = store<Audit[]>([
  { at: "2026-11-26 10:05:12", user: "Dana Okafor", action: "Added internal note", target: "Thread · 3 receipts need a category", ip: "99.231.14.8" },
  { at: "2026-11-26 09:51:40", user: "Priya Shah", action: "Replied in inbox", target: "Thread · 3 receipts need a category", ip: "174.95.22.130" },
  { at: "2026-11-26 09:42:03", user: "METZ AI", action: "Flagged transaction", target: "Costco Wholesale #535", ip: "internal" },
  { at: "2026-11-26 08:12:55", user: "Marcus Lee", action: "Signed in (2-step ✓)", target: "Admin console", ip: "99.231.14.2" },
  { at: "2026-11-25 16:20:31", user: "Priya Shah", action: "Uploaded file", target: "rbc-visa-nov-2026.csv", ip: "174.95.22.130" },
  { at: "2026-11-25 14:02:18", user: "Dana Okafor", action: "Approved 12 transactions", target: "Maple & Vine Café · Nov 2026", ip: "99.231.14.8" },
  { at: "2026-11-24 11:47:09", user: "Kayla Brooks", action: "Viewed client", target: "Lakeshore Bakehouse", ip: "99.231.14.11" },
  { at: "2026-11-24 09:15:44", user: "Marcus Lee", action: "Changed role", target: "Leah Fontaine → Viewer", ip: "99.231.14.2" },
  { at: "2026-11-22 18:33:02", user: "Tom Reyes", action: "Signed in from new device", target: "iPhone · Indianapolis, IN", ip: "68.52.199.4" },
  { at: "2026-11-20 13:10:27", user: "Wagepoint sync", action: "Imported payroll", target: "Payroll period 2 · Nov", ip: "internal" },
  { at: "2026-11-09 17:45:00", user: "Dana Okafor", action: "Locked period", target: "Maple & Vine Café · Oct 2026", ip: "99.231.14.8" },
  { at: "2026-11-09 17:46:12", user: "Dana Okafor", action: "Published edition", target: "October 2026 statements", ip: "99.231.14.8" },
]);
export interface Payment { id: string; customer: string; plan: string; amount: number; currency: "CAD" | "USD"; status: "Paid" | "Failed" | "Refunded" | "Upcoming"; card: string; date: string }
export const payments = store<Payment[]>([
  { id: "pi_3QxA91", customer: "Maple & Vine Café", plan: "Monthly", amount: 150, currency: "CAD", status: "Paid", card: "Visa •• 4417", date: "2026-11-02" },
  { id: "pi_3QxA77", customer: "The Copper Skillet", plan: "Quarterly", amount: 99, currency: "USD", status: "Failed", card: "Mastercard •• 0021", date: "2026-11-02" },
  { id: "pi_3QxA52", customer: "Lakeshore Bakehouse", plan: "Dedicated", amount: 199, currency: "CAD", status: "Paid", card: "Amex •• 1005", date: "2026-11-01" },
  { id: "pi_3QxA40", customer: "Rolling Pho Truck", plan: "Monthly", amount: 150, currency: "CAD", status: "Paid", card: "Visa •• 8830", date: "2026-11-01" },
  { id: "pi_3Qw991", customer: "Harbour Tacos (3 loc.)", plan: "Multi-location", amount: 279, currency: "CAD", status: "Refunded", card: "Visa •• 2290", date: "2026-10-28" },
  { id: "pi_3QxB10", customer: "Maple & Vine Café", plan: "Monthly", amount: 150, currency: "CAD", status: "Upcoming", card: "Visa •• 4417", date: "2026-12-02" },
]);
export const STAFF_HOURS = [
  { name: "Dana Okafor", clients: 4, hours: 38.5, billable: 2.5, close: 31, questions: 5 },
  { name: "Kayla Brooks", clients: 6, hours: 41.0, billable: 4.0, close: 33, questions: 4 },
  { name: "Ahmed Siddiqui", clients: 5, hours: 29.5, billable: 1.5, close: 25, questions: 3 },
];
