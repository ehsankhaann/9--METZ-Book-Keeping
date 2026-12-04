/* Onboarding answers (save & resume via localStorage) + generated document checklist */
export interface OnboardData {
  legalName: string; operatingName: string; entity: string; industry: string; region: string; yearEnd: string;
  bn: string; taxNo: string; taxFreq: string; payrollAcct: boolean; liquor: boolean;
  channels: string[]; tips: boolean; catering: boolean;
  pos: string; payroll: string; bank: string; prevSoftware: string;
  locations: { name: string; address: string }[];
  employees: number; contractors: number; payFreq: string;
  accounts: { name: string; kind: string }[]; loans: boolean;
  vehicle: boolean; vehicleUse: number; homeOffice: boolean; homePct: number;
  priorUploaded: boolean; reviewRequested: boolean;
  language: string; statementLang: string; translateVoice: boolean;
  drive: boolean; driveFolder: string;
  received: string[];
}
export const DEFAULT_ONBOARD: OnboardData = {
  legalName: "Maple & Vine Hospitality Inc.", operatingName: "Maple & Vine Café", entity: "Corporation", industry: "Café", region: "Ontario", yearEnd: "08-31",
  bn: "", taxNo: "", taxFreq: "Quarterly", payrollAcct: true, liquor: false,
  channels: ["In-store", "Uber Eats", "DoorDash", "Skip", "Square Online"], tips: true, catering: true,
  pos: "Square", payroll: "Wagepoint", bank: "RBC", prevSoftware: "QuickBooks Online",
  locations: [{ name: "Queen St W", address: "812 Queen St W, Toronto, ON" }, { name: "Leslieville", address: "1104 Queen St E, Toronto, ON" }],
  employees: 10, contractors: 2, payFreq: "Bi-weekly",
  accounts: [{ name: "RBC Chequing", kind: "Bank" }, { name: "TD Savings", kind: "Bank" }, { name: "RBC Avion Visa", kind: "Credit card" }], loans: true,
  vehicle: true, vehicleUse: 70, homeOffice: false, homePct: 10,
  priorUploaded: false, reviewRequested: false,
  language: "English", statementLang: "English", translateVoice: true,
  drive: true, driveFolder: "METZ / Maple & Vine",
  received: ["Prior-year financial statements", "Bank statements (last 3 months)", "Lease agreement(s)", "Insurance policy"],
};
const KEY = "metz_onboarding";
export function loadOnboard(): { step: number; data: OnboardData; done: boolean } {
  try { const raw = localStorage.getItem(KEY); if (raw) { const v = JSON.parse(raw); return { step: v.step ?? 0, data: { ...DEFAULT_ONBOARD, ...v.data }, done: !!v.done }; } } catch { /* ignore */ }
  return { step: 0, data: DEFAULT_ONBOARD, done: false };
}
export function saveOnboard(step: number, data: OnboardData, done = false) { localStorage.setItem(KEY, JSON.stringify({ step, data, done })); }

export interface CheckItem { doc: string; why: string }
export function buildChecklist(d: OnboardData): CheckItem[] {
  const tax = d.region === "Indiana" ? "Sales tax" : "HST";
  const list: CheckItem[] = [
    { doc: "Prior-year financial statements", why: "Opening balances" },
    { doc: "Prior-year tax return", why: d.entity === "Corporation" ? "T2 / 1120 carry-forwards" : "Personal return, business schedule" },
    { doc: "Bank statements (last 3 months)", why: `${d.accounts.filter((a) => a.kind === "Bank").length} bank accounts` },
    { doc: `${tax} registration & last return`, why: `${d.taxFreq} filer` },
    { doc: "Lease agreement(s)", why: `${d.locations.length} location${d.locations.length > 1 ? "s" : ""}` },
    { doc: "Insurance policy", why: "Prepaid expense schedule" },
  ];
  if (d.accounts.some((a) => a.kind === "Credit card")) list.push({ doc: "Credit card statements (last 3 months)", why: "Card reconciliation" });
  if (d.loans) list.push({ doc: "Loan agreement & amortization schedule", why: "Interest vs principal split" });
  if (d.employees > 0) list.push({ doc: "Payroll registers & remittance summary", why: `${d.employees} employees, ${d.payFreq.toLowerCase()}` });
  if (d.contractors > 0) list.push({ doc: "Contractor agreements & invoices", why: "Classification & T4A / 1099" });
  if (d.liquor) list.push({ doc: d.region === "Indiana" ? "ATC alcohol permit" : "AGCO liquor licence", why: "Licence renewal tracking" });
  if (d.vehicle) list.push({ doc: "Vehicle purchase/lease + mileage log", why: `${d.vehicleUse}% business use` });
  if (d.homeOffice) list.push({ doc: "Home office measurements & utility bills", why: `${d.homePct}% of home` });
  if (d.channels.some((c) => ["Uber Eats", "DoorDash", "Skip"].includes(c))) list.push({ doc: "Delivery app payout reports", why: d.channels.filter((c) => ["Uber Eats", "DoorDash", "Skip"].includes(c)).join(", ") });
  list.push({ doc: "Fixed asset invoices (equipment > $500)", why: "Depreciation schedule" });
  return list;
}
