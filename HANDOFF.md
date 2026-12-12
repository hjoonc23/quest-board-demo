# Handoff: v0.07 Dashboard + Reports (proposal), next: PR to main
Date: 2026-12-12
Branch: claude/guildpost-handoff-oyyiag @ bbcd51e (this file is committed on top)
Status: In Progress (built and checked; waiting on Joon's review and his OK to open a PR)

## Start here
Ask Joon the open question below: "Open a pull request from this branch to main?" Then, before the PR,
run the code-review and simplify skills on the diff vs `origin/main` (CLAUDE.md asks for both).
Local preview: `python3 -m http.server 8765` from the repo root, then open `#/dashboard` and `#/reports`.

## Goal
Signed-in users get a short, customizable Dashboard (the future home page) and a full Reports page,
for both Merchants and Adventurers. Finished = Joon has reviewed it on the live demo after he merges a PR.

## Done
- `#/dashboard` (`pageHome` in `reports.js`): one card per report, year to date vs the same days last year,
  "Full report" link to `#/reports?tab=<key>`. Business cards: Spend, Funds held, Cost. Creator cards:
  Earnings, Payouts, Tax summary (`HOME_CARDS`).
- Customize panel (`homeEditor`): arrows, Hide, "+ Add a card…", "Show all, default order", Done. It reuses
  `.corner-list`, `.cl-btn`, `.cl-add` and `ARROW` from Settings > Display. Saved in `qb_dashboard`
  (only with "Allow all" storage; added to the storage notice in `legal.js`).
- `#/reports` (`pageReports`): the full reports as ARIA tabs (`dashTabs`/`showTab`, `?tab=` in the address).
  The tab bar sticks under the top bar, slides away on scroll down and back on scroll up (`placeTabs`).
  Tapping a tab while the bar is stuck scrolls to the top of that report. Print shows every tab.
- Filter row (8 period presets, compare with none / previous / same period last year, filter by), change
  lines on tiles, running-total comparison chart, Report (PDF via print), Data (CSV), 36 months of sample history.
- Spend tab: "Funded from your account" (`fundedIn`, `fundAmount`), "Released to creators", base pay and
  bonuses released; kill fees moved into the list; product credit "recorded at your cost" note; Total program cost line.
- "For accounting" (business only, `acctPanel`): Transactions CSV (`acctCsv(st,"full")`, stable `txId`,
  opening/closing balance, suggested category, statement ID) and QuickBooks Online 3-column CSV (`acctCsv(st,"qbo")`).
- Menu: Home has `data-home` and points to `#/dashboard` when signed in (guests: `#/`). The Dashboard menu
  item became Reports. Page directory lists both. QA page lists include `dashboard` and `reports`.
- Helpers lifted out for reuse: `heldFor`, `costFor`, `perPiece`, `payoutsFor`.
- README "What's new in v0.07" and CLAUDE.md updated. Nothing is on main; no PR is open.

## Not done (in order)
1. Ask Joon whether to open the PR to main. If yes: code-review + simplify skills, PR description with
   before/after screenshots (phone 390 and desktop 1440, light and dark, b1 and c1), say what wasn't tested,
   keep HANDOFF.md out of main, then add the `claude-review` label once.
2. Joon's review of the Dashboard and Reports on the live demo, then apply his feedback.
3. Later (proposals, not started): other report ideas from the list (bonus results, content library with
   usage-rights expiry, statements tab, creator set-aside reminder, earnings by tier/business), creator
   dashboard cards beyond money (active quests, rank progress), landing on the Dashboard after sign-in,
   direct QuickBooks/Xero connection and a public API (real app only).

## Decisions (this task only)
- Joon (2026-12-12): Dashboard = short customizable summary; Reports = full detail in tabs; menu Home -> Dashboard.
- Joon confirmed: "Cost" tab name; tabs on all screen sizes; the slide-away tab bar; accounting exports use
  the Period only (whole account, Compare and Filter by ignored), amounts signed from the GuildPost balance's
  side, "Advertising & marketing" as the suggested category, businesses only; Cost tab left as is.
- Claude's choices, NOT confirmed: Dashboard cards fixed to YTD vs same days last year (no picker there);
  `qb_dashboard` saved only with "Allow all"; cards cover the six financial reports only; logo still goes to
  the marketing home; tab bar doesn't return on idle; QuickBooks dates MM/DD/YYYY.
- Earlier defaults Claude chose, status unclear (ask if it matters): no comparison by default on Reports;
  "last X months" = whole finished months; tiles say "vs previous period" instead of dates.
- Demo assumptions (labeled in code, README and PDF notes): 60-day bonus window, base pay 3 days after
  approval, 30% kill fee. Tax thresholds were checked on irs.gov on 2026-12-12 (sources in README/code comments).

## Tried & ruled out
- One long dashboard page: too long on phones (~4,000 px); replaced by tabs, then by the Dashboard/Reports split.
- Pinned (always visible) tab bar: costs ~60 px of every phone screen; Joon chose slide-away instead.
- Excel (.xlsx) export: needs a library (CLAUDE.md says avoid).
- Element screenshots taller than the screen: Playwright stitches them and the sticky header lands mid-image
  (Joon saw this as "broken"). Use viewport screenshots after scrolling, or full-page screenshots.

## Files
- `reports.js`: new in v0.07 (all dashboard, reports, export and customize code)
- `styles.css`: edited (dashboard, tabs, filter row, charts, accounting panel, home cards, print)
- `index.html`: edited (menu Home `data-home`, Reports link, `reports.js` script, `?v=0.07`)
- `app.js`: edited earlier in v0.07 (creator-button scroll, title)
- `legal.js`: edited (page directory; `qb_dashboard` in the storage notice)
- `.github/qa/check.js`: edited (`dashboard`, `reports` pages)
- `README.md`, `CLAUDE.md`: edited
- `data.js`, other modules, `vendor/`, `fonts/`: read-only

## Checked
- `node --check` on every .js file: OK (re-run for this handoff).
- Repo QA (`.github/qa/check.js` vs a main baseline), last run after the final code change: "no new problems",
  0 new, 8 already on main (112 page views).
- Dashboard at 390 and 1440, light and dark, b1 and c1: axe shows only the `.logo` item already on main; no JS
  errors; no overflow; phone page ~1,650 px.
- Customize: move, hide, add, empty state, reset, Done; order survives reload with "Allow all"; card links open
  the right Reports tab; Reports filters keep the `#/reports` address; guest menu Home stays `#/`.
- Accounting export for b1, b2, b5: opening + transactions = closing; closing = Held now ($625 for b1);
  transaction IDs unique; the QuickBooks file sums to the same change.
- Tabs: arrow keys, Home/End, wrap; a filter change keeps the tab; print shows all panels; the tab bar hides and
  returns as described and stays while a tab has keyboard focus.
- Period ranges for every preset on Dec 12 2026, Mar 31 2026 and Feb 29 2028: correct.

## Not checked
- The live site (justinchun.me is blocked from these sessions; it only shows main anyway).
- Uploading the QuickBooks file into a real QuickBooks Online company, and the US date format it expects.
- Xero's statement CSV columns (not researched yet).
- A real phone (iPhone Safari toolbars with the slide-away tab bar), VoiceOver or another screen reader,
  Safari PDF printing, the CSVs opened in Excel or Numbers, Windows high-contrast mode.
- Accounts other than b1, b2, b5 and c1.

## Open questions for Joon
- Open a pull request from this branch to main so the checks run and he can merge it to see it live?
- Should the logo also go to the Dashboard when signed in?
- Saltmeadow (b5) is on the Plus plan but its live quest pays a bonus (a Pro feature): fix the data or the plan?
- Fix the tier badge `aria-label` on `<span>` (shared `tierBadge` in app.js) in its own PR?
- `qb_favorites` and `qb_templates` are missing from the storage notice (from before this work): fix in a small PR?

## Do not touch
- `main`: merging needs Joon's explicit OK every time; HANDOFF.md must never go to main.
- `vendor/`, `fonts/`: third-party.
