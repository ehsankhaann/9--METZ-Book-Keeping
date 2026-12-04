import { useSyncExternalStore } from "react";

interface AcctUi {
  uploaded: Record<string, boolean>; // statement uploads, e.g. "1000-2026-11"
  checks: Record<string, boolean>; // manual period-close checks
  closeLog: { period: string; action: string; who: string; when: string; reason?: string }[];
}
let st: AcctUi = {
  uploaded: { "1010-2026-11": true, "2100-2026-11": true },
  checks: {},
  closeLog: [
    { period: "2026-09", action: "Locked", who: "Dana Okafor", when: "2026-10-08" },
    { period: "2026-10", action: "Locked", who: "Dana Okafor", when: "2026-11-09" },
  ],
};
const subs = new Set<() => void>();
export const acctUi = {
  get: () => st,
  set: (fn: (s: AcctUi) => Partial<AcctUi>) => { st = { ...st, ...fn(st) }; subs.forEach((f) => f()); },
};
export const useAcctUi = () => useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f); }; }, acctUi.get, acctUi.get);
