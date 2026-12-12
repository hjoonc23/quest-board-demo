# Handoff: v0.07.3 on main; next: Joon's review of Dashboard and Reports
Date: 2026-12-12
Branch: this branch, made from main @ 156be5e (only this file is on top). The old branch
claude/guildpost-handoff-oyyiag is merged and stale; ignore it.
Status: Waiting on Joon (nothing in progress)

## Start here
Ask Joon what he thinks of the Dashboard and Reports on the live demo
(https://justinchun.me/quest-board-demo/, menu > Home when signed in, and menu > Reports).
Apply his feedback in small PRs. Report list and layout are still proposals.

## Done this session (all merged with Joon's OK)
- hjoonc23/quest-board-demo#11 v0.07 Dashboard + Reports. Review fixes: `reports.js` had
  `function pageHome`, which overwrote the marketing homepage (#/); renamed `pageDashboard`. CSV dates
  local, not UTC. `addDays` steps by calendar day (DST). Chart end label inside the period. Menu Home
  `href` set in `app.js` render before the current-page check.
- Joon: the logo always goes to the homepage (#/), which must stay (recorded in CLAUDE.md).
- hjoonc23/quest-board-demo#12 storage notice: `qb_favorites`, `qb_templates`, plus `qb_display` and `qb_dataversion`.
- hjoonc23/quest-board-demo#13 tier badge: `sr-only` "Tier " text instead of `aria-label` on a span (QA: 48 -> 4 views).
- hjoonc23/quest-board-demo#14 b5 Saltmeadow to Pro (Joon's choice); v0.07.1 bump and README notes. Sample report
  figures shifted for every account (seeded history), so old numbers (e.g. b1 Held now $625) may differ.

## Not done / open
1. Joon's review of Dashboard and Reports, then his feedback.
2. Done: hjoonc23/quest-board-demo#15 (v0.07.2) fixed the logo name and the homepage sample-quest label.
   hjoonc23/quest-board-demo#16 (v0.07.3) fixed the six older QA items; QA now reports 0 problems.
   Note: the "niche" duplicate-name item was handled by allowing checkbox groups in .github/qa/check.js
   (standard HTML), not by renaming fields; Joon may still prefer renaming.
3. Later proposals (not started): more reports (bonus results, content library, statements, set-aside
   reminder, earnings by tier/business), creator dashboard cards beyond money, landing on the Dashboard
   after sign-in, direct QuickBooks/Xero connection and public API (real app only).

## Claude's choices, NOT confirmed
Dashboard cards fixed to YTD vs same days last year; `qb_dashboard` saved only with "Allow all"; tab bar
doesn't return on idle; QuickBooks dates MM/DD/YYYY; no comparison by default on Reports.

## Not checked
Live site after deploy (justinchun.me is blocked from these sessions), a real phone, a screen reader,
Safari PDF printing, CSVs in Excel/Numbers, a real QuickBooks Online upload.

## Do not touch
`main` without Joon's OK each time; HANDOFF.md never goes to main; `vendor/`, `fonts/`.
