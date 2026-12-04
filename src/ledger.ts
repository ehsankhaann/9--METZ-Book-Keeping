/* ==========================================================================
   METZ — double-entry ledger (mock, internally consistent)
   Every transaction is a balanced journal entry. All statements are derived
   from the same entries, so Assets = Liabilities + Equity always holds.
   ========================================================================== */
import { useSyncExternalStore } from "react";

export type AcctType = "Asset" | "Liability" | "Equity" | "Revenue" | "COGS" | "Labour" | "Operating" | "Other";
export type CfClass = "cash" | "operating" | "investing" | "financing" | "none";
export interface Account {
  code: string;
  name: string;
  type: AcctType;
  group: string;
  cf: CfClass;
  contra?: boolean;
  active: boolean;
  statementLine?: string;
}
export type TxnStatus = "AI-sorted" | "Needs review" | "Approved" | "Matched to receipt";
export type Source = "Bank feed" | "Card feed" | "Receipt" | "POS" | "Delivery app" | "Payroll" | "Bill" | "Manual JE";
export type Channel = "In-store" | "Uber Eats" | "DoorDash" | "Skip" | "Square Online";
export const CHANNELS: Channel[] = ["In-store", "Uber Eats", "DoorDash", "Skip", "Square Online"];
export interface Line { account: string; debit: number; credit: number }
export interface HistoryItem { who: string; kind: "AI" | "Human" | "System"; action: string; when: string }
export interface Txn {
  id: string;
  date: string;
  description: string;
  vendor: string;
  source: Source;
  status: TxnStatus;
  lines: Line[];
  loc: 0 | 1;
  channel?: Channel;
  receipt?: boolean;
  bank?: string; // bank/card account code the line hit
  memo?: string;
  attachment?: string;
  history: HistoryItem[];
}

export const TODAY = "2026-11-26";
export const FISCAL_START = "2026-09-01";

export const PERIODS = [
  { key: "2026-09", label: "September 2026", short: "Sep 2026", start: "2026-09-01", end: "2026-09-30" },
  { key: "2026-10", label: "October 2026", short: "Oct 2026", start: "2026-10-01", end: "2026-10-31" },
  { key: "2026-11", label: "November 2026", short: "Nov 2026", start: "2026-11-01", end: "2026-11-30" },
];

/* ------------------------------------------------------------ Chart of accounts */
const A = (code: string, name: string, type: AcctType, group: string, cf: CfClass, contra = false): Account => ({ code, name, type, group, cf, contra, active: true });
export const BASE_ACCOUNTS: Account[] = [
  A("1000", "Cash — RBC Chequing", "Asset", "Current assets", "cash"),
  A("1010", "Cash — TD Savings", "Asset", "Current assets", "cash"),
  A("1050", "Petty cash", "Asset", "Current assets", "cash"),
  A("1100", "Accounts receivable — catering", "Asset", "Current assets", "operating"),
  A("1200", "Inventory — food", "Asset", "Current assets", "operating"),
  A("1210", "Inventory — beverage", "Asset", "Current assets", "operating"),
  A("1300", "Prepaid insurance", "Asset", "Current assets", "operating"),
  A("1500", "Kitchen equipment", "Asset", "Fixed assets", "investing"),
  A("1510", "Furniture & POS hardware", "Asset", "Fixed assets", "investing"),
  A("1520", "Leasehold improvements", "Asset", "Fixed assets", "investing"),
  A("1530", "Vehicle (mixed-use)", "Asset", "Fixed assets", "investing"),
  A("1590", "Accumulated depreciation", "Asset", "Fixed assets", "operating", true),
  A("2000", "Accounts payable", "Liability", "Current liabilities", "operating"),
  A("2100", "RBC Avion Visa", "Liability", "Current liabilities", "operating"),
  A("2200", "HST payable", "Liability", "Current liabilities", "operating"),
  A("2300", "Payroll liabilities", "Liability", "Current liabilities", "operating"),
  A("2310", "Tips payable", "Liability", "Current liabilities", "operating"),
  A("2400", "Accrued liabilities", "Liability", "Current liabilities", "operating"),
  A("2700", "BDC term loan", "Liability", "Long-term liabilities", "financing"),
  A("3000", "Owner's capital", "Equity", "Equity", "financing"),
  A("3100", "Owner draws", "Equity", "Equity", "financing", true),
  A("3200", "Retained earnings", "Equity", "Equity", "none"),
  A("4000", "Food sales", "Revenue", "Revenue", "none"),
  A("4010", "Beverage sales", "Revenue", "Revenue", "none"),
  A("4020", "Catering sales", "Revenue", "Revenue", "none"),
  A("4100", "Delivery sales", "Revenue", "Revenue", "none"),
  A("4900", "Discounts & comps", "Revenue", "Revenue", "none", true),
  A("5000", "Food purchases", "COGS", "Cost of goods sold", "none"),
  A("5010", "Beverage purchases", "COGS", "Cost of goods sold", "none"),
  A("5050", "Packaging", "COGS", "Cost of goods sold", "none"),
  A("6000", "Wages — kitchen", "Labour", "Labour", "none"),
  A("6010", "Wages — front of house", "Labour", "Labour", "none"),
  A("6050", "Payroll taxes & benefits", "Labour", "Labour", "none"),
  A("7000", "Rent", "Operating", "Operating costs", "none"),
  A("7010", "Utilities", "Operating", "Operating costs", "none"),
  A("7020", "Delivery app commissions", "Operating", "Operating costs", "none"),
  A("7030", "Card processing fees", "Operating", "Operating costs", "none"),
  A("7040", "Repairs & maintenance", "Operating", "Operating costs", "none"),
  A("7050", "Marketing", "Operating", "Operating costs", "none"),
  A("7060", "Insurance", "Operating", "Operating costs", "none"),
  A("7070", "Software & subscriptions", "Operating", "Operating costs", "none"),
  A("7080", "Professional fees", "Operating", "Operating costs", "none"),
  A("7090", "Smallwares & supplies", "Operating", "Operating costs", "none"),
  A("7100", "Depreciation", "Operating", "Operating costs", "none"),
  A("7200", "Interest expense", "Other", "Other expenses", "none"),
];
export const isDebitNormal = (t: AcctType) => !["Liability", "Equity", "Revenue"].includes(t);
export const PL_TYPES: AcctType[] = ["Revenue", "COGS", "Labour", "Operating", "Other"];

/* ------------------------------------------------------------ Fixed asset register */
export interface FixedAsset {
  id: string;
  name: string;
  account: string;
  inService: string;
  cost: number;
  method: "Straight-line" | "Declining balance";
  lifeYears?: number;
  rate?: number;
  mixedUse: number; // business-use %
  accumOpening: number; // as of Aug 31, 2026
  loc: 0 | 1;
}
export const FIXED_ASSETS: FixedAsset[] = [
  { id: "FA-01", name: "Rational combi oven", account: "1500", inService: "2024-03-01", cost: 24000, method: "Straight-line", lifeYears: 10, mixedUse: 100, accumOpening: 7200, loc: 0 },
  { id: "FA-02", name: "Walk-in cooler", account: "1500", inService: "2024-03-01", cost: 18000, method: "Straight-line", lifeYears: 10, mixedUse: 100, accumOpening: 5400, loc: 0 },
  { id: "FA-03", name: "Hobart dish machine", account: "1500", inService: "2024-03-01", cost: 9000, method: "Straight-line", lifeYears: 10, mixedUse: 100, accumOpening: 2700, loc: 1 },
  { id: "FA-04", name: "Range & hood system", account: "1500", inService: "2024-09-01", cost: 17000, method: "Declining balance", rate: 0.2, mixedUse: 100, accumOpening: 4250, loc: 1 },
  { id: "FA-05", name: "Dining furniture", account: "1510", inService: "2024-03-01", cost: 16000, method: "Declining balance", rate: 0.2, mixedUse: 100, accumOpening: 3200, loc: 0 },
  { id: "FA-06", name: "Square POS hardware", account: "1510", inService: "2024-09-01", cost: 6000, method: "Straight-line", lifeYears: 5, mixedUse: 100, accumOpening: 2400, loc: 1 },
  { id: "FA-07", name: "Leasehold renovation — Queen St", account: "1520", inService: "2024-03-01", cost: 45000, method: "Straight-line", lifeYears: 15, mixedUse: 100, accumOpening: 3750, loc: 0 },
  { id: "FA-08", name: "Ford Transit Connect van", account: "1530", inService: "2025-06-01", cost: 28000, method: "Declining balance", rate: 0.3, mixedUse: 70, accumOpening: 2600, loc: 0 },
  { id: "FA-09", name: "La Marzocco espresso machine", account: "1500", inService: "2026-10-14", cost: 8400, method: "Straight-line", lifeYears: 7, mixedUse: 100, accumOpening: 0, loc: 1 },
];
const round2 = (n: number) => Math.round(n * 100) / 100;
/** Monthly depreciation for an asset given accumulated depreciation so far. */
export function monthlyDep(a: FixedAsset, accum: number) {
  if (a.method === "Straight-line") return Math.min(round2(a.cost / ((a.lifeYears ?? 10) * 12)), Math.max(0, a.cost - accum));
  return round2(((a.cost - accum) * (a.rate ?? 0.2)) / 12);
}
/** Depreciation per asset for each of the 3 ledger months (asset must be in service before month end). */
export function depreciationByMonth() {
  const accum: Record<string, number> = Object.fromEntries(FIXED_ASSETS.map((a) => [a.id, a.accumOpening]));
  return PERIODS.map((p) => {
    const per: Record<string, number> = {};
    FIXED_ASSETS.forEach((a) => {
      if (a.inService > p.end) { per[a.id] = 0; return; }
      // first month in service: half month
      const dep = a.inService >= p.start ? round2(monthlyDep(a, accum[a.id]) / 2) : monthlyDep(a, accum[a.id]);
      per[a.id] = dep;
      accum[a.id] = round2(accum[a.id] + dep);
    });
    return { period: p.key, per, total: round2(Object.values(per).reduce((s, x) => s + x, 0)), accum: { ...accum } };
  });
}
/** Multi-year schedule for one asset (yearly). */
export function depreciationSchedule(a: FixedAsset, years = 6) {
  const rows: { year: number; opening: number; dep: number; closing: number }[] = [];
  let accum = 0;
  const startYear = Number(a.inService.slice(0, 4));
  for (let y = 0; y < years; y++) {
    const opening = round2(a.cost - accum);
    let dep = 0;
    const months = y === 0 ? 12 - Number(a.inService.slice(5, 7)) + 1 : 12;
    for (let m = 0; m < months; m++) dep += monthlyDep(a, accum + dep);
    dep = round2(Math.min(dep, opening));
    accum = round2(accum + dep);
    rows.push({ year: startYear + y, opening, dep, closing: round2(a.cost - accum) });
  }
  return rows;
}

/* ------------------------------------------------------------ Supplier bills (drive A/P) */
export interface Bill {
  id: string;
  supplier: string;
  date: string;
  due: string;
  amount: number;
  tax: number;
  account: string;
  loc: 0 | 1;
  paid?: string;
  hold?: string;
  scheduled?: string;
}

/* ------------------------------------------------------------ Generator */
function mulberry32(a: number) {
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const addDays = (iso: string, n: number) => {
  const d = new Date(iso + "T12:00:00");
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
};
export { addDays };

function generate() {
  const rng = mulberry32(20261126);
  const vary = (base: number, pct = 0.08) => round2(base * (1 + (rng() * 2 - 1) * pct));
  const txns: Txn[] = [];
  const bills: Bill[] = [];
  let seq = 0;
  const date = (m: number, day: number) => `2026-${String(m).padStart(2, "0")}-${String(day).padStart(2, "0")}`;

  const historyFor = (status: TxnStatus, d: string, source: Source): HistoryItem[] => {
    const h: HistoryItem[] = [{ who: source === "Manual JE" ? "Dana Okafor" : `${source} import`, kind: source === "Manual JE" ? "Human" : "System", action: source === "Manual JE" ? "Created journal entry" : "Imported", when: d }];
    if (source !== "Manual JE") h.push({ who: "METZ AI", kind: "AI", action: "Categorized (confidence 96%)", when: d });
    if (status === "Matched to receipt") h.push({ who: "METZ AI", kind: "AI", action: "Matched to receipt image", when: addDays(d, 1) });
    if (status === "Needs review") h.push({ who: "METZ AI", kind: "AI", action: "Flagged for review: unusual vendor or amount", when: d });
    if (status === "Approved" || status === "Matched to receipt") h.push({ who: "Dana Okafor", kind: "Human", action: "Approved", when: addDays(d, 2) });
    return h;
  };

  const add = (t: Omit<Txn, "id" | "history" | "status"> & { status?: TxnStatus }) => {
    const lines = t.lines.filter((l) => l.debit || l.credit).map((l) => ({ ...l, debit: round2(l.debit), credit: round2(l.credit) }));
    const dr = round2(lines.reduce((s, l) => s + l.debit, 0));
    const cr = round2(lines.reduce((s, l) => s + l.credit, 0));
    if (Math.abs(dr - cr) > 0.001) throw new Error(`Unbalanced ${t.description} ${dr} ${cr}`);
    let status = t.status;
    if (!status) {
      if (t.date < "2026-11-01" || t.source === "Payroll" || t.source === "Manual JE") status = t.receipt ? "Matched to receipt" : "Approved";
      else if (t.date >= "2026-11-17") status = t.receipt ? (rng() < 0.5 ? "Matched to receipt" : "AI-sorted") : rng() < 0.75 ? "AI-sorted" : "Needs review";
      else status = t.receipt ? "Matched to receipt" : "Approved";
    }
    const id = `TX-${String(++seq).padStart(4, "0")}`;
    txns.push({ ...t, lines, id, status, history: historyFor(status, t.date, t.source) });
  };
  const L = (account: string, debit: number, credit = 0): Line => ({ account, debit, credit });

  // Opening balances (Aug 31, 2026)
  const opening: [string, number][] = [
    ["1000", 38000], ["1010", 15000], ["1050", 500], ["1100", 2400], ["1200", 6800], ["1210", 3200], ["1300", 4800],
    ["1500", 68000], ["1510", 22000], ["1520", 45000], ["1530", 28000], ["1590", -31500],
    ["2000", -9600], ["2100", -4200], ["2200", -6900], ["2300", -5200], ["2400", -1800], ["2700", -52000], ["3000", -60000],
  ];
  const net = round2(opening.reduce((s, [, v]) => s + v, 0));
  opening.push(["3200", -net]); // retained earnings plug
  add({ date: "2026-08-31", description: "Opening balances — conversion from prior bookkeeper", vendor: "METZ onboarding", source: "Manual JE", loc: 0, lines: opening.map(([a, v]) => L(a, v > 0 ? v : 0, v < 0 ? -v : 0)), memo: "Balances per FY2025 year-end statements", attachment: "FY2025-yearend.pdf" });

  // Opening A/P bills (paid in Sep)
  bills.push({ id: "B-0001", supplier: "Sysco Canada", date: "2026-08-26", due: "2026-09-09", amount: 6100, tax: 0, account: "5000", loc: 0 });
  bills.push({ id: "B-0002", supplier: "Ontario Produce Co.", date: "2026-08-28", due: "2026-09-04", amount: 3500, tax: 0, account: "5000", loc: 1 });

  const deps = depreciationByMonth();
  let tipsAccrued = 0;
  let payrollLiab = 5200;
  let visaPrevMonth = 4200;
  let loan = 52000;
  let billSeq = 2;
  const hstQ3Snapshot = { value: 0 };

  PERIODS.forEach((p, mi) => {
    const m = 9 + mi;
    const f = [0.95, 1.0, 1.06][mi];
    const daysInMonth = Number(p.end.slice(8));
    const events: { day: number; fn: () => void }[] = [];
    const ev = (day: number, fn: () => void) => { if (date(m, day) <= TODAY) events.push({ day, fn }); };
    let visaThisMonth = 0;
    const visa = (day: number, vendor: string, desc: string, account: string, base: number, loc: 0 | 1, receipt = true, taxable = true, status?: TxnStatus) =>
      ev(day, () => {
        const amt = vary(base);
        const tax = taxable ? round2(amt * 0.13) : 0;
        visaThisMonth = round2(visaThisMonth + amt + tax);
        add({ date: date(m, day), description: desc, vendor, source: "Card feed", loc, receipt, bank: "2100", status, lines: [L(account, amt), L("2200", tax), L("2100", 0, amt + tax)] });
      });

    // Rent (PAD)
    ([[0, 6500, "Queen West Properties"], [1, 4800, "Leslieville Holdings"]] as const).forEach(([loc, rent, ll]) =>
      ev(1, () => add({ date: date(m, 1), description: `Pre-authorized debit — ${ll}`, vendor: ll, source: "Bank feed", loc, bank: "1000", lines: [L("7000", rent), L("2200", rent * 0.13), L("1000", 0, rent * 1.13)] })));

    // Subscriptions & METZ fee
    visa(1, "Square", "Square for Restaurants — Plus", "7070", 160, 0, false);
    visa(1, "7shifts", "7shifts scheduling", "7070", 89, 1, false);
    visa(2, "METZ", "METZ Monthly plan", "7080", 150, 0, false);
    visa(5, "Meta Platforms", "Meta ads — local reach", "7050", 450, 0, false);
    visa(18, "Toronto Hydro", "Toronto Hydro — electricity", "7010", 980, 0, true);
    visa(19, "Enbridge Gas", "Enbridge — natural gas", "7010", 520, 1, true);
    visa(22, "Nella Cutlery", "Smallwares — sheet pans, tongs", "7090", 340, 1, true);

    // Loan payment
    ev(5, () => {
      const interest = round2((loan * 0.072) / 12);
      const principal = round2(1450 - interest);
      loan = round2(loan - principal);
      add({ date: date(m, 5), description: "BDC loan payment", vendor: "BDC", source: "Bank feed", loc: 0, bank: "1000", lines: [L("2700", principal), L("7200", interest), L("1000", 0, 1450)] });
    });

    // Payroll remittance (prior month's liabilities)
    ev(15, () => {
      const amt = round2(payrollLiab);
      add({ date: date(m, 15), description: "CRA — payroll source deductions remittance", vendor: "Canada Revenue Agency", source: "Bank feed", loc: 0, bank: "1000", lines: [L("2300", amt), L("1000", 0, amt)] });
      payrollLiab = 0;
    });

    // POS deposits — weekly, per location
    [5, 12, 19, 26].forEach((day) => ([0, 1] as const).forEach((loc) => ev(day, () => {
      const k = loc === 0 ? 1 : 0.78;
      const food = vary(7200 * f * k), bev = vary(1900 * f * k), comps = vary(220 * k, 0.3), tips = vary(950 * k);
      const hst = round2((food + bev - comps) * 0.13);
      const fee = round2((food + bev - comps + hst + tips) * 0.022);
      const cash = round2(food + bev - comps + hst + tips - fee);
      tipsAccrued = round2(tipsAccrued + tips);
      add({ date: date(m, day), description: `Square deposit — ${loc === 0 ? "Queen St W" : "Leslieville"} week ending ${m}/${day}`, vendor: "Square", source: "POS", loc, channel: "In-store", bank: "1000",
        lines: [L("1000", cash), L("7030", fee), L("4900", comps), L("4000", 0, food), L("4010", 0, bev), L("2200", 0, hst), L("2310", 0, tips)] });
    })));

    // Square Online
    [15, 30].forEach((day, i) => ev(day, () => {
      const g = vary(1400 * f);
      const hst = round2(g * 0.13), fee = round2((g + hst) * 0.029);
      add({ date: date(m, day), description: "Square Online — order payouts", vendor: "Square Online", source: "POS", loc: i === 0 ? 0 : 1, channel: "Square Online", bank: "1000",
        lines: [L("1000", g + hst - fee), L("7030", fee), L("4000", 0, g), L("2200", 0, hst)] });
    }));

    // Delivery apps
    ([["Uber Eats", 2600, 0.25], ["DoorDash", 1900, 0.22], ["Skip", 900, 0.2]] as const).forEach(([app, base, rate], ai) =>
      [9, 23].forEach((day, i) => ev(day, () => {
        const g = vary(base * f, 0.12);
        const hst = round2(g * 0.13), comm = round2(g * rate);
        add({ date: date(m, day), description: `${app} payout`, vendor: app, source: "Delivery app", loc: ((ai + i) % 2) as 0 | 1, channel: app as Channel, bank: "1000",
          lines: [L("1000", g + hst - comm), L("7020", comm), L("4100", 0, g), L("2200", 0, hst)] });
      })));

    // Catering invoice + payment
    ev(12, () => {
      const g = vary(2200 * f, 0.15), hst = round2(g * 0.13);
      add({ date: date(m, 12), description: `Catering invoice — ${["Shopify Toronto", "MaRS Discovery", "Ryerson Alumni"][mi]}`, vendor: "Catering client", source: "Manual JE", loc: 0, channel: "In-store", lines: [L("1100", g + hst), L("4020", 0, g), L("2200", 0, hst)] });
    });
    ev(mi === 0 ? 18 : 27, () => {
      // collect previous AR (Sep collects opening; later months collect that month's invoice)
      const ar = txns.filter((t) => t.lines.some((l) => l.account === "1100")).reduce((s, t) => s + t.lines.filter((l) => l.account === "1100").reduce((a, l) => a + l.debit - l.credit, 0), 0);
      const amt = round2(mi === 0 ? 2400 : ar);
      if (amt > 0) add({ date: date(m, mi === 0 ? 18 : 27), description: "Catering payment received — e-transfer", vendor: "Catering client", source: "Bank feed", loc: 0, channel: "In-store", bank: "1000", lines: [L("1000", amt), L("1100", 0, amt)] });
    });

    // Supplier bills
    const bill = (day: number, supplier: string, account: string, base: number, loc: 0 | 1, terms: number, taxable = false, hold?: string) => {
      const d = date(m, day);
      if (d > TODAY) return;
      const amount = vary(base * f);
      const tax = taxable ? round2(amount * 0.13) : 0;
      const b: Bill = { id: `B-${String(++billSeq).padStart(4, "0")}`, supplier, date: d, due: addDays(d, terms), amount, tax, account, loc, hold };
      bills.push(b);
      ev(day, () => add({ date: d, description: `Bill — ${supplier} #${b.id.slice(2)}`, vendor: supplier, source: "Bill", loc, receipt: true, attachment: `${supplier.split(" ")[0].toLowerCase()}-${b.id}.pdf`,
        lines: [L(account, amount), L("2200", tax), L("2000", 0, amount + tax)] }));
    };
    bill(2, "Sysco Canada", "5000", 5900, 0, 14);
    bill(16, "Sysco Canada", "5000", 5900, 1, 14);
    bill(6, "Ontario Produce Co.", "5000", 2000, 0, 7, false, mi === 2 ? "Disputed — short delivery (8 cases avocado)" : undefined);
    bill(20, "Ontario Produce Co.", "5000", 2000, 1, 7);
    bill(11, "Gordon Food Service", "5000", 2800, 0, 21);
    bill(8, "Craft Beverage Distributors", "5010", 1600, 1, 30, true);
    bill(13, "Uline Canada", "5050", 650, 0, 30, true);

    // Pay any bill due this month (and not on hold)
    bills.forEach((b) => {
      if (b.paid || b.hold) return;
      if (b.due >= p.start && b.due <= p.end && b.due <= TODAY) {
        const day = Number(b.due.slice(8));
        b.paid = b.due;
        ev(day, () => add({ date: b.due, description: `EFT payment — ${b.supplier} #${b.id.slice(2)}`, vendor: b.supplier, source: "Bank feed", loc: b.loc, bank: "1000", lines: [L("2000", b.amount + b.tax), L("1000", 0, b.amount + b.tax)] }));
      }
    });

    // Payroll (bi-weekly)
    const payDays = [[11, 25], [9, 23], [6, 20]][mi];
    payDays.forEach((day, i) => ev(day, () => {
      const k = vary(5600 * f), foh = vary(4400 * f);
      const gross = k + foh;
      const employer = round2(gross * 0.08), withheld = round2(gross * 0.22);
      const tips = tipsAccrued;
      tipsAccrued = 0;
      payrollLiab = round2(payrollLiab + employer + withheld);
      add({ date: date(m, day), description: `Wagepoint payroll — period ${i + 1}`, vendor: "Wagepoint", source: "Payroll", loc: 0, bank: "1000",
        lines: [L("6000", k), L("6010", foh), L("6050", employer), L("2310", tips), L("2300", 0, employer + withheld), L("1000", 0, gross - withheld + tips)] });
    }));

    // Repairs (bank, with receipt)
    ev(24, () => { const a = vary(680, 0.25), t = round2(a * 0.13); add({ date: date(m, 24), description: "Ace Refrigeration — compressor service", vendor: "Ace Refrigeration", source: "Receipt", loc: 0, receipt: true, bank: "1000", lines: [L("7040", a), L("2200", t), L("1000", 0, a + t)] }); });

    // Petty cash produce
    ev(17, () => add({ date: date(m, 17), description: "Farmers market — herbs & microgreens", vendor: "Evergreen Brick Works market", source: "Receipt", loc: 1, receipt: true, bank: "1050", lines: [L("5000", 120), L("1050", 0, 120)] }));

    // One-offs
    if (mi === 0) {
      ev(10, () => add({ date: date(m, 10), description: "Year-end accrual paid — prior accountant", vendor: "Kim & Partners CPA", source: "Bank feed", loc: 0, bank: "1000", lines: [L("2400", 1800), L("1000", 0, 1800)] }));
    }
    if (mi === 1) {
      ev(3, () => add({ date: date(m, 3), description: "Transfer from TD Savings", vendor: "Internal transfer", source: "Bank feed", loc: 0, bank: "1000", lines: [L("1000", 5000), L("1010", 0, 5000)] }));
      ev(14, () => add({ date: date(m, 14), description: "La Marzocco Linea PB — espresso machine", vendor: "Faema Canada", source: "Receipt", loc: 1, receipt: true, bank: "1000", attachment: "faema-invoice-4471.pdf", lines: [L("1500", 8400), L("2200", 1092), L("1000", 0, 9492)] }));
      ev(30, () => {
        const amt = round2(hstQ3Snapshot.value);
        add({ date: date(m, 30), description: "CRA — HST remittance Q3 (Jul–Sep)", vendor: "Canada Revenue Agency", source: "Bank feed", loc: 0, bank: "1000", lines: [L("2200", amt), L("1000", 0, amt)] });
      });
    }
    if (mi === 2) {
      visa(22, "Costco Wholesale", "Costco Wholesale #535", "5000", 412.18, 0, true, false, "Needs review");
      visa(24, "Amazon.ca", "Amazon.ca — order 702-118", "7090", 189.4, 1, false, true, "Needs review");
      visa(25, "Restaurant Depot", "Restaurant Depot — cleaning supplies", "7090", 268, 0, true, true);
    }

    // Visa payment of last month's balance
    ev(27, () => add({ date: date(m, 27), description: "RBC Avion Visa — payment", vendor: "RBC", source: "Bank feed", loc: 0, bank: "1000", lines: [L("2100", visaPrevMonth), L("1000", 0, visaPrevMonth)] }));
    // Owner draw
    ev(28, () => add({ date: date(m, 28), description: "Owner draw — Priya Shah", vendor: "Priya Shah", source: "Bank feed", loc: 0, bank: "1000", lines: [L("3100", 3000), L("1000", 0, 3000)] }));

    // Month-end JEs
    ev(daysInMonth, () => {
      add({ date: p.end, description: `Insurance amortization — ${p.short}`, vendor: "Intact Insurance", source: "Manual JE", loc: 0, lines: [L("7060", 400), L("1300", 0, 400)], memo: "12-month policy, $4,800 prepaid" });
      add({ date: p.end, description: `Depreciation — ${p.short}`, vendor: "Fixed asset register", source: "Manual JE", loc: 0, lines: [L("7100", deps[mi].total), L("1590", 0, deps[mi].total)], memo: "Per fixed asset register" });
      const adj = [350, -420][mi];
      if (adj !== undefined) add({ date: p.end, description: `Inventory count adjustment — ${p.short}`, vendor: "Month-end count", source: "Manual JE", loc: 0, lines: adj > 0 ? [L("1200", adj), L("5000", 0, adj)] : [L("5000", -adj), L("1200", 0, -adj)], memo: "Per physical count sheets", attachment: `inventory-count-${p.key}.xlsx` });
    });

    events.sort((a, b) => a.day - b.day).forEach((e) => e.fn());
    if (mi === 0) {
      // snapshot HST payable at Sep 30 for Q3 remittance in Oct
      hstQ3Snapshot.value = -txns.filter((t) => t.date <= "2026-09-30").reduce((s, t) => s + t.lines.filter((l) => l.account === "2200").reduce((a, l) => a + l.debit - l.credit, 0), 0);
    }
    visaPrevMonth = round2(visaThisMonth);
  });

  // bills paid status is based on payment events that actually happened
  bills.forEach((b) => { if (b.paid && b.paid > TODAY) b.paid = undefined; });
  txns.sort((a, b) => (a.date === b.date ? a.id.localeCompare(b.id) : a.date.localeCompare(b.date)));
  return { txns, bills };
}

/* ------------------------------------------------------------ Store */
interface LedgerState {
  accounts: Account[];
  txns: Txn[];
  bills: Bill[];
  closed: Record<string, { by: string; at: string } | undefined>;
  version: number;
}
const gen = generate();
let state: LedgerState = {
  accounts: BASE_ACCOUNTS.map((a) => ({ ...a })),
  txns: gen.txns,
  bills: gen.bills,
  closed: { "2026-09": { by: "Dana Okafor", at: "2026-10-08" }, "2026-10": { by: "Dana Okafor", at: "2026-11-09" } },
  version: 0,
};
const subs = new Set<() => void>();
export const ledger = {
  get: () => state,
  set: (fn: (s: LedgerState) => Partial<LedgerState>) => {
    state = { ...state, ...fn(state), version: state.version + 1 };
    subs.forEach((f) => f());
  },
  subscribe: (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; },
};
export const useLedger = () => useSyncExternalStore(ledger.subscribe, ledger.get, ledger.get);

/* ------------------------------------------------------------ Queries */
export const acct = (code: string) => state.accounts.find((a) => a.code === code)!;
export function accountMap(s: LedgerState = state) {
  return Object.fromEntries(s.accounts.map((a) => [a.code, a])) as Record<string, Account>;
}
export type Filter = (t: Txn) => boolean;
/** Raw debit-minus-credit totals per account. */
export function rawTotals(txns: Txn[], from: string | null, to: string, filter?: Filter) {
  const m: Record<string, number> = {};
  for (const t of txns) {
    if (t.date > to || (from && t.date < from)) continue;
    if (filter && !filter(t)) continue;
    for (const l of t.lines) m[l.account] = (m[l.account] ?? 0) + l.debit - l.credit;
  }
  Object.keys(m).forEach((k) => (m[k] = round2(m[k])));
  return m;
}
/** Signed per account normal side (positive = normal). */
export const natural = (a: Account, raw: number) => round2(isDebitNormal(a.type) ? raw : -raw);

export interface StatementRow { code?: string; label: string; cur: number; prior: number; kind: "account" | "subtotal" | "total" | "header" | "memo"; indent?: number; split?: number[] }

export interface PeriodView { start: string; end: string; priorStart: string; priorEnd: string; label: string; priorLabel: string }
export function periodView(periodKey: string): PeriodView {
  const i = PERIODS.findIndex((p) => p.key === periodKey);
  const p = PERIODS[i];
  const prior = PERIODS[i - 1];
  return {
    start: p.start, end: p.end, label: p.short,
    priorStart: prior ? prior.start : "2026-08-01", priorEnd: prior ? prior.end : "2026-08-31", priorLabel: prior ? prior.short : "Aug 2026",
  };
}

export function incomeStatement(s: LedgerState, v: PeriodView, segFilters?: Filter[]) {
  const map = accountMap(s);
  const cur = rawTotals(s.txns, v.start, v.end);
  const pri = rawTotals(s.txns, v.priorStart, v.priorEnd);
  const segs = segFilters?.map((f) => rawTotals(s.txns, v.start, v.end, f)) ?? [];
  const rows: StatementRow[] = [];
  const sum = (type: AcctType, src: Record<string, number>) => round2(s.accounts.filter((a) => a.type === type).reduce((t, a) => t + natural(a, src[a.code] ?? 0), 0));
  const sumSeg = (type: AcctType) => segs.map((sg) => sum(type, sg));
  const block = (type: AcctType, title: string) => {
    rows.push({ label: title, cur: 0, prior: 0, kind: "header" });
    s.accounts.filter((a) => a.type === type && a.active).forEach((a) => {
      const c = natural(a, cur[a.code] ?? 0), p = natural(a, pri[a.code] ?? 0);
      if (c === 0 && p === 0) return;
      rows.push({ code: a.code, label: a.name, cur: a.contra && type === "Revenue" ? -Math.abs(c) : c, prior: a.contra && type === "Revenue" ? -Math.abs(p) : p, kind: "account", indent: 1, split: segs.map((sg) => natural(a, sg[a.code] ?? 0)) });
    });
    rows.push({ label: `Total ${title.toLowerCase()}`, cur: sum(type, cur), prior: sum(type, pri), kind: "subtotal", split: sumSeg(type) });
  };
  // contra revenue is debit balance → natural() returns negative already for Revenue type (credit-normal)
  block("Revenue", "Revenue");
  block("COGS", "Cost of goods sold");
  const gp = (src: Record<string, number>) => round2(sum("Revenue", src) - sum("COGS", src));
  rows.push({ label: "Gross profit", cur: gp(cur), prior: gp(pri), kind: "total", split: segs.map(gp) });
  block("Labour", "Labour");
  const prime = (src: Record<string, number>) => round2(sum("COGS", src) + sum("Labour", src));
  rows.push({ label: "Prime cost (COGS + labour)", cur: prime(cur), prior: prime(pri), kind: "memo", split: segs.map(prime) });
  block("Operating", "Operating costs");
  const op = (src: Record<string, number>) => round2(gp(src) - sum("Labour", src) - sum("Operating", src));
  rows.push({ label: "Operating profit", cur: op(cur), prior: op(pri), kind: "total", split: segs.map(op) });
  block("Other", "Other expenses");
  const ni = (src: Record<string, number>) => round2(op(src) - sum("Other", src));
  rows.push({ label: "Net income", cur: ni(cur), prior: ni(pri), kind: "total", split: segs.map(ni) });
  void map;
  return { rows, netIncome: ni(cur), priorNetIncome: ni(pri) };
}

export function netIncomeBetween(s: LedgerState, from: string, to: string, filter?: Filter) {
  const t = rawTotals(s.txns, from, to, filter);
  return round2(s.accounts.filter((a) => PL_TYPES.includes(a.type)).reduce((sum, a) => sum - (t[a.code] ?? 0), 0));
}

export function balanceSheet(s: LedgerState, v: PeriodView) {
  const cur = rawTotals(s.txns, null, v.end);
  const pri = rawTotals(s.txns, null, v.priorEnd);
  const rows: StatementRow[] = [];
  const groupRows = (type: AcctType, groups: string[]) => {
    let tc = 0, tp = 0;
    groups.forEach((g) => {
      const accts = s.accounts.filter((a) => a.type === type && a.group === g);
      rows.push({ label: g, cur: 0, prior: 0, kind: "header" });
      let gc = 0, gpr = 0;
      accts.forEach((a) => {
        const c = natural(a, cur[a.code] ?? 0), p = natural(a, pri[a.code] ?? 0);
        gc += c; gpr += p;
        if (c === 0 && p === 0) return;
        rows.push({ code: a.code, label: a.name, cur: c, prior: p, kind: "account", indent: 1 });
      });
      rows.push({ label: `Total ${g.toLowerCase()}`, cur: round2(gc), prior: round2(gpr), kind: "subtotal" });
      tc += gc; tp += gpr;
    });
    return [round2(tc), round2(tp)];
  };
  const [ac, ap] = groupRows("Asset", ["Current assets", "Fixed assets"]);
  rows.push({ label: "Total assets", cur: ac, prior: ap, kind: "total" });
  const [lc, lp] = groupRows("Liability", ["Current liabilities", "Long-term liabilities"]);
  rows.push({ label: "Total liabilities", cur: lc, prior: lp, kind: "total" });
  rows.push({ label: "Equity", cur: 0, prior: 0, kind: "header" });
  let ec = 0, ep = 0;
  s.accounts.filter((a) => a.type === "Equity").forEach((a) => {
    const c = natural(a, cur[a.code] ?? 0), p = natural(a, pri[a.code] ?? 0);
    ec += c; ep += p;
    if (c === 0 && p === 0) return;
    rows.push({ code: a.code, label: a.name, cur: c, prior: p, kind: "account", indent: 1 });
  });
  const niC = netIncomeBetween(s, FISCAL_START, v.end);
  const niP = v.priorEnd >= FISCAL_START ? netIncomeBetween(s, FISCAL_START, v.priorEnd) : 0;
  rows.push({ label: "Net income — fiscal year to date", cur: niC, prior: niP, kind: "account", indent: 1 });
  ec += niC; ep += niP;
  rows.push({ label: "Total equity", cur: round2(ec), prior: round2(ep), kind: "subtotal" });
  rows.push({ label: "Total liabilities & equity", cur: round2(lc + ec), prior: round2(lp + ep), kind: "total" });
  return { rows, assets: ac, liabilities: lc, equity: round2(ec), balanced: Math.abs(ac - (lc + ec)) < 0.01 && Math.abs(ap - (lp + ep)) < 0.01 };
}

export function cashFlow(s: LedgerState, v: PeriodView) {
  const build = (from: string, to: string, prevEnd: string) => {
    const open = rawTotals(s.txns, null, prevEnd);
    const close = rawTotals(s.txns, null, to);
    const d = (code: string) => round2((close[code] ?? 0) - (open[code] ?? 0));
    const ni = netIncomeBetween(s, from, to);
    const lines: { section: string; label: string; code?: string; amt: number }[] = [];
    lines.push({ section: "Operating activities", label: "Net income", amt: ni });
    s.accounts.forEach((a) => {
      const delta = d(a.code);
      if (!delta) return;
      if (a.cf === "operating") {
        const label = a.code === "1590" ? "Depreciation (non-cash)" : `${isDebitNormal(a.type) ? (delta > 0 ? "Increase" : "Decrease") : (delta < 0 ? "Increase" : "Decrease")} in ${a.name.toLowerCase()}`;
        lines.push({ section: "Operating activities", label, code: a.code, amt: round2(-delta) });
      } else if (a.cf === "investing") lines.push({ section: "Investing activities", label: `Purchase of ${a.name.toLowerCase()}`, code: a.code, amt: round2(-delta) });
      else if (a.cf === "financing") lines.push({ section: "Financing activities", label: a.code === "2700" ? "Loan principal repaid" : a.code === "3100" ? "Owner draws" : a.name, code: a.code, amt: round2(-delta) });
    });
    const cashOpen = round2(s.accounts.filter((a) => a.cf === "cash").reduce((t, a) => t + (open[a.code] ?? 0), 0));
    const cashClose = round2(s.accounts.filter((a) => a.cf === "cash").reduce((t, a) => t + (close[a.code] ?? 0), 0));
    return { lines, cashOpen, cashClose };
  };
  const c = build(v.start, v.end, addDays(v.start, -1));
  const p = build(v.priorStart, v.priorEnd, addDays(v.priorStart, -1));
  const sections = ["Operating activities", "Investing activities", "Financing activities"];
  const rows: StatementRow[] = [];
  const keyOf = (l: { label: string; code?: string }) => l.code ?? l.label;
  sections.forEach((sec) => {
    rows.push({ label: sec, cur: 0, prior: 0, kind: "header" });
    const keys = Array.from(new Set([...c.lines, ...p.lines].filter((l) => l.section === sec).map(keyOf)));
    keys.forEach((k) => {
      const cl = c.lines.find((l) => l.section === sec && keyOf(l) === k);
      const pl = p.lines.find((l) => l.section === sec && keyOf(l) === k);
      rows.push({ code: cl?.code ?? pl?.code, label: (cl ?? pl)!.label, cur: cl?.amt ?? 0, prior: pl?.amt ?? 0, kind: "account", indent: 1 });
    });
    const tc = round2(c.lines.filter((l) => l.section === sec).reduce((t, l) => t + l.amt, 0));
    const tp = round2(p.lines.filter((l) => l.section === sec).reduce((t, l) => t + l.amt, 0));
    rows.push({ label: `Net cash from ${sec.toLowerCase()}`, cur: tc, prior: tp, kind: "subtotal" });
  });
  const netC = round2(c.cashClose - c.cashOpen), netP = round2(p.cashClose - p.cashOpen);
  rows.push({ label: "Net change in cash", cur: netC, prior: netP, kind: "total" });
  rows.push({ label: "Cash — beginning of period", cur: c.cashOpen, prior: p.cashOpen, kind: "memo" });
  rows.push({ label: "Cash — end of period", cur: c.cashClose, prior: p.cashClose, kind: "total" });
  const sumSections = round2(rows.filter((r) => r.kind === "subtotal").reduce((t, r) => t + r.cur, 0));
  return { rows, ties: Math.abs(sumSections - netC) < 0.01 };
}

export function trialBalance(s: LedgerState, v: PeriodView) {
  const cur = rawTotals(s.txns, null, v.end);
  const pri = rawTotals(s.txns, null, v.priorEnd);
  const rows = s.accounts.map((a) => ({ a, cur: cur[a.code] ?? 0, prior: pri[a.code] ?? 0 })).filter((r) => r.cur || r.prior);
  const dr = round2(rows.reduce((t, r) => t + (r.cur > 0 ? r.cur : 0), 0));
  const cr = round2(rows.reduce((t, r) => t + (r.cur < 0 ? -r.cur : 0), 0));
  return { rows, dr, cr, balanced: Math.abs(dr - cr) < 0.01 };
}

/** Transactions touching an account within a range, with signed amount (natural side). */
export function accountActivity(s: LedgerState, code: string, from: string | null, to: string) {
  const a = accountMap(s)[code];
  return s.txns
    .filter((t) => t.date <= to && (!from || t.date >= from) && t.lines.some((l) => l.account === code))
    .map((t) => ({ t, amt: natural(a, t.lines.filter((l) => l.account === code).reduce((x, l) => x + l.debit - l.credit, 0)) }));
}

/** Main (non-bank) account and signed cash amount for list display. */
export function txnSummary(t: Txn) {
  const bank = t.bank;
  const bankLine = bank ? t.lines.find((l) => l.account === bank) : undefined;
  const main = t.lines.filter((l) => l.account !== bank && l.account !== "2200").sort((a, b) => b.debit + b.credit - (a.debit + a.credit))[0] ?? t.lines[0];
  const amount = bankLine ? round2(bankLine.debit - bankLine.credit) : round2(t.lines.reduce((s, l) => s + l.debit, 0));
  return { main: main.account, amount, signed: !!bankLine };
}

export function balanceAt(s: LedgerState, code: string, to: string) {
  const a = accountMap(s)[code];
  return natural(a, rawTotals(s.txns, null, to)[code] ?? 0);
}
export const cashCodes = () => state.accounts.filter((a) => a.cf === "cash").map((a) => a.code);
export function cashAt(s: LedgerState, to: string) {
  const t = rawTotals(s.txns, null, to);
  return round2(s.accounts.filter((a) => a.cf === "cash").reduce((x, a) => x + (t[a.code] ?? 0), 0));
}
/** What's due in the next 30 days from TODAY. */
export function dueIn30(s: LedgerState) {
  const horizon = addDays(TODAY, 30);
  const bills = s.bills.filter((b) => !b.paid && b.due <= horizon).reduce((t, b) => t + b.amount + b.tax, 0);
  const visa = balanceAt(s, "2100", TODAY);
  const payroll = balanceAt(s, "2300", TODAY);
  const tips = balanceAt(s, "2310", TODAY);
  return { bills: round2(bills), visa, payroll, tips, total: round2(bills + visa + payroll + tips) };
}

/** P&L metrics for dashboards. */
export function metrics(s: LedgerState, from: string, to: string, filter?: Filter) {
  const t = rawTotals(s.txns, from, to, filter);
  const sumType = (type: AcctType) => round2(s.accounts.filter((a) => a.type === type).reduce((x, a) => x + natural(a, t[a.code] ?? 0), 0));
  const sales = sumType("Revenue");
  const cogs = sumType("COGS");
  const labour = sumType("Labour");
  const opex = round2(sumType("Operating") + sumType("Other"));
  const gross = round2(sales - cogs);
  const profit = round2(gross - labour - opex);
  return { sales, cogs, labour, opex, gross, profit, foodPct: sales ? cogs / sales : 0, labourPct: sales ? labour / sales : 0, primePct: sales ? (cogs + labour) / sales : 0, raw: t };
}

export function locationNames(bizId: string): [string, string] {
  return ({ mv: ["Queen St W", "Leslieville"], cs: ["Mass Ave", "Fountain Square"], lb: ["Locke St", "James St N"] } as Record<string, [string, string]>)[bizId] ?? ["Location 1", "Location 2"];
}
export const taxName = (country: "CA" | "US") => (country === "CA" ? "HST" : "Sales tax");
export const displayName = (a: Account, country: "CA" | "US") => (country === "US" ? a.name.replace("HST", "Sales tax").replace("RBC Avion Visa", "Chase Ink Visa").replace("RBC", "Chase").replace("TD", "Fifth Third").replace("BDC", "SBA") : a.name);
export { round2 };
