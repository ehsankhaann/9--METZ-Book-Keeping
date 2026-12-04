/* ==========================================================================
   METZ — operational mock data (menu, recipes, orders, inventory, people)
   Plate costs come from recipes × ingredient costs, so Menu, Recipes and
   Item profit always agree.
   ========================================================================== */
import { useSyncExternalStore } from "react";
import type { Channel } from "./ledger";
import { TODAY, addDays } from "./ledger";

const px = (id: number, ext = "jpeg") => `https://images.pexels.com/photos/${id}/pexels-photo-${id}.${ext}?auto=compress&cs=tinysrgb&w=240&h=240&fit=crop`;

/* ------------------------------------------------------------ Ingredients */
export interface Ingredient { id: string; name: string; unit: string; cost: number }
export const INGREDIENTS: Ingredient[] = [
  { id: "sourdough", name: "Sourdough slice", unit: "slice", cost: 0.45 },
  { id: "avocado", name: "Avocado", unit: "each", cost: 1.85 },
  { id: "egg", name: "Free-run egg", unit: "each", cost: 0.42 },
  { id: "feta", name: "Feta", unit: "g", cost: 0.024 },
  { id: "micro", name: "Microgreens", unit: "g", cost: 0.08 },
  { id: "espresso", name: "Espresso beans", unit: "g", cost: 0.038 },
  { id: "milk", name: "Whole milk", unit: "ml", cost: 0.0018 },
  { id: "oatmilk", name: "Oat milk", unit: "ml", cost: 0.0032 },
  { id: "cup", name: "Cup & lid", unit: "each", cost: 0.18 },
  { id: "brioche", name: "Brioche bun", unit: "each", cost: 0.85 },
  { id: "cheddar", name: "Aged cheddar", unit: "g", cost: 0.018 },
  { id: "bacon", name: "Smoked bacon", unit: "g", cost: 0.035 },
  { id: "butter", name: "Butter", unit: "g", cost: 0.014 },
  { id: "croissant", name: "Laminated croissant dough", unit: "piece", cost: 1.1 },
  { id: "quinoa", name: "Cooked quinoa", unit: "g", cost: 0.012 },
  { id: "kale", name: "Lacinato kale", unit: "g", cost: 0.016 },
  { id: "chickpea", name: "Roasted chickpeas", unit: "g", cost: 0.006 },
  { id: "chicken", name: "Chicken thigh", unit: "g", cost: 0.022 },
  { id: "tahini", name: "Tahini dressing", unit: "ml", cost: 0.02 },
  { id: "patty", name: "Beef smash patty", unit: "each", cost: 2.9 },
  { id: "fries", name: "Fries", unit: "g", cost: 0.006 },
  { id: "matcha", name: "Ceremonial matcha", unit: "g", cost: 0.42 },
  { id: "parm", name: "Parmigiano", unit: "g", cost: 0.04 },
  { id: "caesar", name: "Caesar dressing", unit: "ml", cost: 0.018 },
];
export const ing = (id: string) => INGREDIENTS.find((i) => i.id === id)!;

/* ------------------------------------------------------------ Menu */
export interface MenuItem { id: string; name: string; category: string; img: string; price: number; units: number; channels: Channel[]; mix: number[] }
// mix = unit share per channel [In-store, Uber Eats, DoorDash, Skip, Square Online]
export const MENU: MenuItem[] = [
  { id: "avo", name: "Avocado toast", category: "Brunch", img: px(6327126), price: 14.5, units: 1180, channels: ["In-store", "Uber Eats", "DoorDash", "Skip", "Square Online"], mix: [0.58, 0.16, 0.12, 0.05, 0.09] },
  { id: "flat", name: "Flat white", category: "Coffee", img: px(36851643), price: 5.25, units: 3420, channels: ["In-store", "Square Online"], mix: [0.9, 0, 0, 0, 0.1] },
  { id: "egg", name: "Egg & cheddar brioche", category: "Brunch", img: px(793770), price: 11.0, units: 1460, channels: ["In-store", "Uber Eats", "DoorDash", "Skip", "Square Online"], mix: [0.55, 0.18, 0.13, 0.06, 0.08] },
  { id: "croissant", name: "Butter croissant", category: "Bakery", img: px(3892469), price: 4.75, units: 2210, channels: ["In-store", "Uber Eats", "DoorDash", "Square Online"], mix: [0.78, 0.08, 0.06, 0, 0.08] },
  { id: "bowl", name: "Harvest grain bowl", category: "Lunch", img: px(101669), price: 16.0, units: 640, channels: ["In-store", "Uber Eats", "DoorDash", "Skip"], mix: [0.45, 0.25, 0.2, 0.1, 0] },
  { id: "burger", name: "Smash burger", category: "Lunch", img: px(20722029), price: 18.5, units: 820, channels: ["In-store", "Uber Eats", "DoorDash", "Skip"], mix: [0.4, 0.28, 0.22, 0.1, 0] },
  { id: "matcha", name: "Matcha latte", category: "Coffee", img: px(14704657), price: 6.25, units: 1350, channels: ["In-store", "Square Online"], mix: [0.88, 0, 0, 0, 0.12] },
  { id: "kale", name: "Kale caesar", category: "Lunch", img: px(6671871, "png"), price: 15.0, units: 420, channels: ["In-store", "Uber Eats", "DoorDash"], mix: [0.5, 0.3, 0.2, 0, 0] },
];

/* ------------------------------------------------------------ Recipes (store) */
export interface RecipeLine { ing: string; qty: number }
const INITIAL_RECIPES: Record<string, RecipeLine[]> = {
  avo: [{ ing: "sourdough", qty: 2 }, { ing: "avocado", qty: 1 }, { ing: "egg", qty: 1 }, { ing: "feta", qty: 30 }, { ing: "micro", qty: 10 }],
  flat: [{ ing: "espresso", qty: 18 }, { ing: "milk", qty: 150 }, { ing: "cup", qty: 1 }],
  egg: [{ ing: "brioche", qty: 1 }, { ing: "egg", qty: 2 }, { ing: "cheddar", qty: 30 }, { ing: "butter", qty: 10 }, { ing: "bacon", qty: 40 }],
  croissant: [{ ing: "croissant", qty: 1 }, { ing: "butter", qty: 15 }],
  bowl: [{ ing: "quinoa", qty: 120 }, { ing: "kale", qty: 60 }, { ing: "chickpea", qty: 80 }, { ing: "chicken", qty: 120 }, { ing: "tahini", qty: 40 }, { ing: "feta", qty: 20 }],
  burger: [{ ing: "brioche", qty: 1 }, { ing: "patty", qty: 2 }, { ing: "cheddar", qty: 30 }, { ing: "fries", qty: 150 }],
  matcha: [{ ing: "matcha", qty: 3 }, { ing: "oatmilk", qty: 200 }, { ing: "cup", qty: 1 }],
  kale: [{ ing: "kale", qty: 120 }, { ing: "parm", qty: 25 }, { ing: "chicken", qty: 120 }, { ing: "sourdough", qty: 1 }, { ing: "caesar", qty: 40 }],
};
let recipes = INITIAL_RECIPES;
const rsubs = new Set<() => void>();
export const recipeStore = {
  get: () => recipes,
  save: (id: string, lines: RecipeLine[]) => { recipes = { ...recipes, [id]: lines }; rsubs.forEach((f) => f()); },
};
export const useRecipes = () => useSyncExternalStore((f) => { rsubs.add(f); return () => { rsubs.delete(f); }; }, recipeStore.get, recipeStore.get);
export const recipeCost = (lines: RecipeLine[]) => Math.round(lines.reduce((t, l) => t + ing(l.ing).cost * l.qty, 0) * 100) / 100;
export const plateCost = (id: string, r = recipes) => recipeCost(r[id] ?? []);

/* ------------------------------------------------------------ Channel economics */
export const CH_INFO: Record<Channel, { markup: number; comm: number; pack: number; color: string }> = {
  "In-store": { markup: 0, comm: 0.022, pack: 0, color: "#17573f" },
  "Uber Eats": { markup: 0.12, comm: 0.25, pack: 0.45, color: "#2a8a63" },
  DoorDash: { markup: 0.12, comm: 0.22, pack: 0.45, color: "#e5484d" },
  Skip: { markup: 0.1, comm: 0.2, pack: 0.45, color: "#f08c00" },
  "Square Online": { markup: 0, comm: 0.029, pack: 0.3, color: "#5b4bdb" },
};
export function unitProfit(item: MenuItem, ch: Channel, r = recipes) {
  const c = CH_INFO[ch];
  const price = item.price * (1 + c.markup);
  return price * (1 - c.comm) - plateCost(item.id, r) - c.pack;
}

/* ------------------------------------------------------------ Orders (today) */
export type OrderType = "Dine-in" | "Takeout" | "Delivery" | "Pickup" | "Catering";
export interface Order { id: string; time: string; type: OrderType; loc: 0 | 1; items: number; total: number; channel: Channel; status: "Completed" | "In progress" | "Refunded" | "Voided" }
function rng(seed: number) { let a = seed; return () => { a = (a * 16807) % 2147483647; return (a - 1) / 2147483646; }; }
export const ORDERS: Order[] = (() => {
  const r = rng(91);
  const out: Order[] = [];
  for (let i = 0; i < 72; i++) {
    const minutes = 7 * 60 + Math.floor(Math.pow(r(), 0.9) * 8.5 * 60);
    const x = r();
    const channel: Channel = x < 0.6 ? "In-store" : x < 0.75 ? "Uber Eats" : x < 0.86 ? "DoorDash" : x < 0.91 ? "Skip" : "Square Online";
    const type: OrderType = channel === "In-store" ? (r() < 0.55 ? "Dine-in" : r() < 0.97 ? "Takeout" : "Catering") : channel === "Square Online" ? "Pickup" : "Delivery";
    const items = type === "Catering" ? 18 + Math.floor(r() * 20) : 1 + Math.floor(r() * 4);
    const total = Math.round(items * (6 + r() * 9) * (channel === "In-store" || channel === "Square Online" ? 1 : 1.12) * 1.13 * 100) / 100;
    const sr = r();
    out.push({ id: `#${4800 + i}`, time: `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`, type, loc: r() < 0.56 ? 0 : 1, items, total, channel, status: minutes > 15 * 60 + 10 ? "In progress" : sr < 0.03 ? "Refunded" : sr < 0.05 ? "Voided" : "Completed" });
  }
  return out.sort((a, b) => b.time.localeCompare(a.time));
})();

/* ------------------------------------------------------------ Promotions */
export interface Promo { name: string; platform: Channel; type: "BOGO" | "% off" | "$ off" | "Free delivery"; period: string; orders: number; discount: number; merchantShare: number; incremental: number }
export const PROMOS: Promo[] = [
  { name: "BOGO Avocado toast", platform: "Uber Eats", type: "BOGO", period: "Nov 1–15", orders: 142, discount: 2059, merchantShare: 1, incremental: 3180 },
  { name: "20% off $25+", platform: "DoorDash", type: "% off", period: "Nov 4–24", orders: 96, discount: 612.4, merchantShare: 0.5, incremental: 2210 },
  { name: "DashPass free delivery", platform: "DoorDash", type: "Free delivery", period: "Ongoing", orders: 210, discount: 839.6, merchantShare: 0, incremental: 1460 },
  { name: "$5 off first order", platform: "Skip", type: "$ off", period: "Nov 1–30", orders: 38, discount: 190, merchantShare: 0, incremental: 980 },
  { name: "Uber One member deal", platform: "Uber Eats", type: "% off", period: "Nov 10–26", orders: 74, discount: 455.3, merchantShare: 0.3, incremental: 1320 },
  { name: "Buy 1 get 1 croissant", platform: "Square Online", type: "BOGO", period: "Nov 20–26", orders: 51, discount: 242.25, merchantShare: 1, incremental: 410 },
];

/* ------------------------------------------------------------ Inventory */
export interface Purchase { name: string; supplier: string; unit: string; history: number[] }
export const PURCHASES: Purchase[] = [
  { name: "Hass avocados", supplier: "Ontario Produce Co.", unit: "case / 48", history: [71.5, 72.9, 74.4, 76.2, 81.0, 88.8] },
  { name: "Free-run eggs", supplier: "Sysco Canada", unit: "case / 180", history: [79.2, 78.4, 77.9, 76.5, 75.6, 75.6] },
  { name: "Whole milk 3.25%", supplier: "Sysco Canada", unit: "4 L", history: [6.49, 6.49, 6.59, 6.59, 6.79, 6.79] },
  { name: "Oat milk barista", supplier: "Gordon Food Service", unit: "case / 12 L", history: [39.0, 39.0, 38.4, 37.8, 37.8, 38.4] },
  { name: "Espresso beans", supplier: "Pilot Coffee Roasters", unit: "5 lb", history: [79.0, 79.0, 82.0, 84.5, 86.0, 86.0] },
  { name: "Beef smash patties", supplier: "Sysco Canada", unit: "case / 80", history: [221.0, 224.0, 229.6, 232.0, 236.5, 232.0] },
  { name: "Brioche buns", supplier: "Blackbird Baking", unit: "dozen", history: [10.2, 10.2, 10.2, 10.8, 10.8, 10.2] },
  { name: "Aged cheddar", supplier: "Gordon Food Service", unit: "2.27 kg", history: [38.9, 39.5, 40.1, 40.1, 41.2, 43.1] },
  { name: "Lacinato kale", supplier: "Ontario Produce Co.", unit: "case / 24 bunch", history: [42.0, 40.5, 38.0, 36.0, 34.8, 33.6] },
  { name: "Chicken thighs", supplier: "Sysco Canada", unit: "4 kg", history: [84.0, 85.6, 86.8, 88.0, 87.2, 88.0] },
  { name: "Ceremonial matcha", supplier: "Gordon Food Service", unit: "500 g", history: [189, 189, 199, 199, 210, 210] },
  { name: "Butter unsalted", supplier: "Sysco Canada", unit: "454 g × 36", history: [198.0, 196.4, 192.0, 189.5, 187.0, 184.0] },
];
export interface ExpiryLine { id: string; product: string; supplier: string; received: string; expires: string; qty: string; loc: 0 | 1 }
export const EXPIRY: ExpiryLine[] = [
  { id: "L-2291", product: "Whole milk 3.25% (4 L)", supplier: "Sysco Canada", received: addDays(TODAY, -6), expires: addDays(TODAY, 0), qty: "3 jugs", loc: 0 },
  { id: "L-2302", product: "Microgreens mix", supplier: "Ontario Produce Co.", received: addDays(TODAY, -3), expires: addDays(TODAY, 1), qty: "6 clamshells", loc: 1 },
  { id: "L-2288", product: "Heavy cream 36%", supplier: "Sysco Canada", received: addDays(TODAY, -9), expires: addDays(TODAY, -1), qty: "2 L", loc: 0 },
  { id: "L-2310", product: "Hass avocados", supplier: "Ontario Produce Co.", received: addDays(TODAY, -2), expires: addDays(TODAY, 3), qty: "1 case", loc: 0 },
  { id: "L-2311", product: "Chicken thighs", supplier: "Sysco Canada", received: addDays(TODAY, -1), expires: addDays(TODAY, 2), qty: "8 kg", loc: 1 },
  { id: "L-2296", product: "Feta, brined", supplier: "Gordon Food Service", received: addDays(TODAY, -8), expires: addDays(TODAY, 12), qty: "2 tubs", loc: 0 },
  { id: "L-2315", product: "Brioche buns", supplier: "Blackbird Baking", received: TODAY, expires: addDays(TODAY, 4), qty: "4 dozen", loc: 1 },
  { id: "L-2304", product: "Lacinato kale", supplier: "Ontario Produce Co.", received: addDays(TODAY, -3), expires: addDays(TODAY, 5), qty: "18 bunches", loc: 0 },
  { id: "L-2299", product: "Oat milk barista", supplier: "Gordon Food Service", received: addDays(TODAY, -5), expires: addDays(TODAY, 41), qty: "1 case", loc: 1 },
];
export const WASTE_REASONS = ["Expired", "Spoiled", "Overproduction", "Dropped / damaged", "Customer return", "Quality: didn't meet standard"];
export interface Waste { id: number; item: string; qty: string; cost: number; photo: string; ai: string; confirmed?: string; date: string; by: string }
export const INITIAL_WASTE: Waste[] = [
  { id: 1, item: "Butter croissants", qty: "14 pcs", cost: 18.34, photo: px(3892469), ai: "Overproduction", confirmed: "Overproduction", date: TODAY, by: "Jordan M." },
  { id: 2, item: "Avocado (overripe)", qty: "9 each", cost: 16.65, photo: px(6327126), ai: "Spoiled", date: TODAY, by: "Sam K." },
  { id: 3, item: "Kale caesar (prepped)", qty: "6 portions", cost: 40.38, photo: px(6671871, "png"), ai: "Expired", confirmed: "Overproduction", date: addDays(TODAY, -1), by: "Jordan M." },
  { id: 4, item: "Smash burger", qty: "2 plates", cost: 16.18, photo: px(20722029), ai: "Customer return", confirmed: "Quality: didn't meet standard", date: addDays(TODAY, -2), by: "Alex R." },
  { id: 5, item: "Pastry case assortment", qty: "11 pcs", cost: 21.45, photo: px(7405059), ai: "Overproduction", date: addDays(TODAY, -2), by: "Sam K." },
];
export const KEY_ITEMS = [
  { name: "Hass avocados", unit: "each", expected: 64 }, { name: "Free-run eggs", unit: "each", expected: 210 }, { name: "Whole milk", unit: "4 L jug", expected: 11 },
  { name: "Oat milk", unit: "1 L", expected: 18 }, { name: "Espresso beans", unit: "5 lb bag", expected: 6 }, { name: "Beef patties", unit: "each", expected: 96 },
  { name: "Brioche buns", unit: "each", expected: 60 }, { name: "Aged cheddar", unit: "kg", expected: 3.4 }, { name: "Chicken thighs", unit: "kg", expected: 9 },
  { name: "Croissant dough", unit: "piece", expected: 120 }, { name: "Butter", unit: "454 g", expected: 22 }, { name: "Feta", unit: "kg", expected: 2.1 },
  { name: "Lacinato kale", unit: "bunch", expected: 16 }, { name: "Matcha", unit: "500 g tin", expected: 2 }, { name: "Cups & lids (12 oz)", unit: "sleeve", expected: 14 },
];

/* ------------------------------------------------------------ People */
export interface Staff { name: string; role: string; kind: "Employee" | "Contractor"; rate: string; hourly: number; hours: number; status: "Active" | "On leave" | "Onboarding" | "Inactive"; loc: 0 | 1; since: string }
export const STAFF: Staff[] = [
  { name: "Jordan Mensah", role: "Head chef", kind: "Employee", rate: "$27.50/hr", hourly: 27.5, hours: 160, status: "Active", loc: 0, since: "2024-03" },
  { name: "Sam Kowalski", role: "Line cook", kind: "Employee", rate: "$19.75/hr", hourly: 19.75, hours: 140, status: "Active", loc: 0, since: "2024-06" },
  { name: "Alex Rivera", role: "Line cook", kind: "Employee", rate: "$19.25/hr", hourly: 19.25, hours: 128, status: "Active", loc: 1, since: "2025-01" },
  { name: "Mei Tanaka", role: "Pastry lead", kind: "Employee", rate: "$23.00/hr", hourly: 23, hours: 150, status: "Active", loc: 1, since: "2024-09" },
  { name: "Leah Fontaine", role: "Barista lead", kind: "Employee", rate: "$20.50/hr", hourly: 20.5, hours: 144, status: "Active", loc: 0, since: "2024-03" },
  { name: "Omar Haddad", role: "Barista", kind: "Employee", rate: "$17.60/hr + tips", hourly: 17.6, hours: 96, status: "Active", loc: 0, since: "2025-05" },
  { name: "Grace Liu", role: "Server", kind: "Employee", rate: "$17.60/hr + tips", hourly: 17.6, hours: 88, status: "On leave", loc: 1, since: "2025-02" },
  { name: "Daniel Osei", role: "Dishwasher", kind: "Employee", rate: "$17.60/hr", hourly: 17.6, hours: 112, status: "Active", loc: 1, since: "2025-08" },
  { name: "Riya Patel", role: "Barista", kind: "Employee", rate: "$17.60/hr + tips", hourly: 17.6, hours: 40, status: "Onboarding", loc: 1, since: "2026-11" },
  { name: "Northline Social Co.", role: "Social media", kind: "Contractor", rate: "$1,200/mo invoice", hourly: 0, hours: 0, status: "Active", loc: 0, since: "2025-04" },
  { name: "Marco Bellini", role: "Catering chef (events)", kind: "Contractor", rate: "$45/hr invoice", hourly: 45, hours: 22, status: "Active", loc: 0, since: "2025-10" },
  { name: "Tess Nguyen", role: "Server", kind: "Employee", rate: "$17.60/hr + tips", hourly: 17.6, hours: 0, status: "Inactive", loc: 0, since: "2024-05" },
];

/* ------------------------------------------------------------ Reviews */
export const REVIEWS = {
  rating: 4.6, count: 412, last30: 38, dist: [292, 74, 21, 11, 14],
  mentions: [
    { item: "avo", count: 23, stars: 4.8, quote: "Best avocado toast in Leslieville. The feta + microgreens make it." },
    { item: "flat", count: 31, stars: 4.9, quote: "Flat white is consistently perfect." },
    { item: "burger", count: 12, stars: 4.1, quote: "Burger was great but arrived soggy via Uber Eats." },
    { item: "kale", count: 6, stars: 3.7, quote: "Caesar was pricey for the portion." },
  ],
};
