METZ - clickable prototype
==========================

A bookkeeper and a CFO for the price of a bookkeeper. Front-end prototype only:
ALL DATA IS MOCK. There is no back end, no real bank/POS connection, and no real
files are uploaded or exported. Nothing leaves your browser.

SIGN IN
  Email:     owner@metz.demo
  Password:  demo1234
  2-step:    123456
  Use "Autofill demo credentials" on the sign-in card if you like.

ROLE SELECTOR
  On the sign-in card choose Owner, Bookkeeper or Admin.
  - Owner:      the restaurant owner's app.
  - Bookkeeper: adds the Bookkeeper workspace (staff.html), internal notes in
                the inbox, and the ability to reopen locked periods.
  - Admin:      adds the Admin console (admin.html) and "View as client".
  Staff/admin pages also offer a one-click role switch for the demo.

SCREENS (hash routes inside one built file; the .html stubs redirect to them)
  Public:    index, pricing, security, login
  App:       dashboard, financials, accounting, sales, inventory, people, growth
  Hub:       inbox, upload, documents, onboarding, settings, integrations
  Internal:  staff, admin

WHERE THINGS LIVE
  src/styles.css   design tokens, typography, components, motion  (= styles.css)
  src/app.ts       data store (window.METZ_DATA), formatters, count-up, auth
                   guard, router, toasts, slide-over controller     (= app.js)
  src/ledger.ts    one double-entry ledger: every statement, KPI, drill-down,
                   reconciliation and payable is derived from it, so the
                   trial balance always balances and A = L + E always holds.
  src/ops.ts       menu, recipes (plate costs), orders, inventory, staff
  src/hub.ts       inbox threads, files, admin users, audit log, payments
  public/metz-logo.svg  logo asset (see note below)

WHAT IS SAVED
  Saved in localStorage: sign-in state, role, selected business, the
  "AI-prepared" toggle, onboarding progress (save & resume).
  Everything else (approvals, journal entries, uploads, admin changes) lives in
  memory and resets on a full reload.

NOTES
  - The METZ wordmark is rendered as a vector recreation of the supplied stencil
    logo, because the original image file was not available to the build. To use
    the original untouched, place it at public/metz-logo.png and point
    src/components/Logo.tsx at it.
  - Photography: Pexels (restaurant, cafe, bakery, food truck, menu items).
  - AI output is labelled "AI-prepared, not reviewed by a person". Insights carry
    "For information only; not financial, legal or tax advice."
  - Security copy: data stored in Canada (Supabase Canada Central), some
    processing in the US (disclosed), no SINs/SSNs stored.
  - Motion respects prefers-reduced-motion.
