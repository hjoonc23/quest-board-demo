# Handoff: v0.07 dashboards: filters, comparisons, exports (proposal)
Date: 2026-12-12
Branch: claude/guildpost-handoff-oyyiag (main merged in after PR #7 and #8)
Status: In Progress (built and checked; waiting on Joon's feedback on the draft dashboards, then his OK to open a PR)

## Start here
Ask Joon for feedback on the dashboards, one side at a time, starting with the business side. To look: `python3 -m http.server 8765` in the repo root, open http://localhost:8765/#/dashboard, and switch accounts with the menu's "Demo: view as" (Brambleguard Cellars = business b1, Mara Ellison = creator c1). Try `#/dashboard?compare=yoy` and `#/dashboard?period=last6&compare=prev`.

## Goal
Joon treats the draft dashboards as a sketch to react to. Finished = he has approved the reports and layout for both sides, and v0.07 goes to main through a PR with his explicit OK.

## Done
- v0.07 draft dashboards in `reports.js` at `#/dashboard` (menu > Dashboard, signed in). Business: spend summary, funds held and committed, cost per quest. Creator: earnings summary, payout status, year-end tax summary. Labeled a proposal on the page, in the README and in the code.
- Built at Joon's request (2026-12-12):
  - One filter row: **Period** (month to date, last month, quarter to date, year to date [default], last 3, 6 or 12 whole months, last year), **Compare with** (none [default], previous period, same period last year), **Filter by** (business: a tier or a creator; creator: a business). Saved in the address (`?period=…&compare=…&by=…`).
  - The filters drive the summary and cost per quest; funds held, payout status and the tax summary ignore them (said on the page).
  - Change lines on tiles ("▲ +$2,104 (+25%) vs same period last year"; exact dates for screen readers). To-date periods compare the same number of days. "new" instead of a percentage from $0. Creator earnings: green up, red down; spend and kill fees neutral.
  - Charts: running-total line chart (solid wine this period, dashed gray comparison, legend plus end labels, crosshair tooltip on hover, tap and arrow keys) when comparing or for one-month periods; monthly columns otherwise. Table view with the comparison month and change.
  - Exports: **Report (PDF)** = print stylesheet plus `window.print()` (print-only header with filters and date, footnotes with assumptions, table views opened while printing). **Data (CSV)** = summary of both periods, then one row per payment, tagged "This period" or "Comparison".
  - Sample history extended to 36 months, filled newest month first so creators with few quests appear recently.
- After PR #7 and #8: merged main into this branch, followed CLAUDE.md (business screens say "creator", proposal labels, auto-approve wording, 24px tap targets), added `dashboard` to `.github/qa/check.js`, updated the CLAUDE.md repo map and current-task note, and README "What's new in v0.07".
- Tabs (Joon asked, 2026-12-12, for phones): each dashboard shows one report at a time via ARIA tabs (`dashTabs`/`showTab` in `reports.js`, `?tab=` in the address). The filter pickers hide on snapshot tabs (Funds held, Payouts, Tax summary); export stays. Print shows every panel. Tabs on all screen sizes (Claude's choice, not confirmed). Joon chose (2026-12-12) a tab bar that sticks under the top bar, slides away on scroll down and slides back on scroll up (`placeTabs` in `reports.js`). Third tab renamed "Cost" (Joon, 2026-12-12) so it fits one line on phones; it doesn't return on idle (unlike the floating buttons) so it doesn't cover what you're reading; Claude's choice, not confirmed. Tapping a tab while the bar is stuck scrolls back to the top of that report.
- Spend tab revised + accounting export (Joon approved building, 2026-12-12): "Funded from your account" tile (`fundedIn`, `fundAmount`), "Released to creators" rename, kill fees moved to the list, product-credit-at-cost note, Total program cost line. "For accounting" button (business only) opens `acctPanel`: Transactions CSV (`acctCsv(st,"full")`: signed from the GuildPost balance's side, stable `txId`, suggested category, statement ID ST-YYYY-MM, opening/closing balance) and QuickBooks Online CSV (`acctCsv(st,"qbo")`: Date MM/DD/YYYY, Description incl. ID, Amount; cash only). Uses the Period only (whole account; Compare and Filter by ignored). Not changed: the Cost tab (cutting "Revisions used" was suggested but not asked for).
- Dashboard/Reports split (Joon, 2026-12-12): the full reports moved to `#/reports` (`pageReports`, h1 "Reports", "← Dashboard" link; filters and tabs rewrite `#/reports?...`). New `#/dashboard` (`pageHome`): cards per side (`HOME_CARDS`), YTD vs same days last year, "Full report" links to `#/reports?tab=x`; Customize panel (`homeEditor`) reuses `.corner-list`/`.cl-btn`/`.cl-add`/`ARROW` from Settings > Display; saved in `qb_dashboard` (All storage only; added to the storage notice in legal.js). Menu: Home has `data-home` and points to `#/dashboard` when signed in (`afterRender` in reports.js); the Dashboard menu item became Reports. Computations lifted out for reuse: `heldFor`, `costFor`, `perPiece`, `payoutsFor`. QA page lists include `reports`.
- Joon confirmed (2026-12-12): "Cost" tab name; tabs on all sizes; slide-away tab bar; accounting export choices (Period only, whole account, signs, suggested category, business only); Cost tab left as is.
- Nothing is on main; no PR is open.

## Not done (in order)
1. Joon's feedback on the dashboards (business first, then creator); make the changes he asks for.
2. Decide whether creators (and businesses) land on the dashboard after sign-in (CLAUDE.md decides it for Adventurers; v0.07 only adds a menu link).
3. Before a PR: run the code-review and simplify skills on the diff; put phone and desktop screenshots (light and dark) in the PR description; remove HANDOFF.md from the PR so it never reaches main. Add the `claude-review` label once, when the PR is finished.
4. Later reports from the proposal: bonus results, content library with usage-rights expiry, statements (business); quarterly set-aside reminder, earnings by tier and business, kill fees and revisions (creator).

## Decisions (this task only)
- Joon approved (2026-12-12): the filter row, comparisons, running-total comparison chart, PDF + CSV exports, 36 months of history.
- Claude's defaults, not confirmed by Joon: no comparison by default; "last X months" = whole finished months; tiles say "vs previous period / same period last year" (dates are in the filter row and legend); one-month periods use the line chart; PDF via the browser's print (no library, per CLAUDE.md).
- Demo assumptions (labeled in code, README and the PDF notes): 60-day bonus window, base pay 3 days after approval, kill fee 30%, product credit counted a few days after funding.
- The sample history gives Plus-plan businesses no bonuses (Plans page lists bonuses as Pro).
- Tax thresholds: 1099-NEC $600 (2024–2025), $2,000 (2026), $2,100 (2027); 1099-K more than $20,000 and more than 200 transactions. Source: IRS Instructions for Forms 1099-MISC and 1099-NEC (12/2026); IRS Form 1099-K FAQs (checked 2026-12-12).

## Tried & ruled out
- Side-by-side monthly bars for comparisons: "previous period" months don't line up by name, and 24 bars crowd a phone.
- Free "last X months" number box: odd periods, harder to compare. Fixed 3, 6, 12.
- Excel (.xlsx) export: needs a library; CLAUDE.md says avoid. Better done server-side in the real app.
- Filling the history oldest first: creators used up their quest counts in 2024 and looked idle recently.
- Printing with sections that never split: a tall section left page 1 almost blank.
- `display: block` on the chart tooltip overrode `hidden`, showing an empty box; fixed with `[hidden] { display: none }`.
- `aria-label` on the legend `<ul>` is invalid HTML; removed (the figure caption names the chart).

## Files
- `reports.js`: new (rewritten this round)
- `styles.css`: edited (dashboard, filter row, line chart and print styles at the end)
- `index.html`, `app.js`, `legal.js`: edited earlier in v0.07 (menu link, script tag, version, page directory)
- `README.md`, `CLAUDE.md`: edited (v0.07 notes; repo map; current-task note)
- `.github/qa/check.js`: edited (`dashboard` added to the page list)
- `data.js` and the other modules: read-only

## Checked
All on 2026-12-12, local server, preinstalled Chromium via Playwright:
- `node --check` on every .js file: OK.
- Period and comparison ranges for every preset on Dec 12 2026, Mar 31 2026 and Feb 29 2028: correct (e.g. QTD Oct 1–Dec 12 vs Jul 1–Sep 12; MTD on Mar 31 vs all of Feb; leap day vs Feb 28).
- History: starts Jan 2024, 636 records; every featured creator appears in the last 6 months; none exceeds their quest count.
- Business YTD vs last YTD: tiles show changes; line chart, legend and end labels render; hover shows both dates and values; arrow keys announce days.
- Filter by tier: address updates; funds held unchanged ($625); cost per piece shows the comparison.
- Data (CSV): summary block plus tagged payment rows. Report (PDF): 5 pages (business), 4 (creator), Letter, starts on page 1, table headers repeat.
- Repo QA (`.github/qa/check.js`) against a main baseline: "no new problems" (100 page views; 8 already on main).
- Extra axe + HTML check on comparison views (YTD vs last YTD; MTD vs previous; last 6 vs previous with a filter), business and creator, light and dark, 1440 and 390 wide: 0 axe violations, no JS errors, no overflow. Only remaining HTML item is the shared tier badge's `aria-label` (also on main).
- 390px phone: no tap target under 24px.
- Tabs: phone page height 3996→2116 px (business), 4253→2116 px (creator, Earnings tab). Click, arrow keys, Home/End and wrap work; a filter change keeps the open tab; print shows all panels. axe on all six tabs, light and dark, 390 and 1440: only the known `.logo` item from main; no JS errors, no overflow.
- Accounting export, b1/b2/b5: opening + transactions = closing; closing = Held now ($625 for b1); IDs unique; QuickBooks file sums to the same change; axe only the known `.logo` item; no JS errors or overflow at 390 and 1440, light and dark.
- Dashboard: 390 and 1440, light and dark, b1 and c1: cards render, axe only the known `.logo` item, no JS errors or overflow; phone page ~1,650 px. Customize: move, hide, add, empty state, reset and Done work; saved order survives reload with All storage; a card link opens the right Reports tab; filters on Reports keep the `#/reports` address; guest menu Home stays `#/`.
- Sliding tab bar (phone light business, phone dark creator, desktop): hides after scrolling down, returns on scroll up, stays while a tab has keyboard focus, tab tap returns to the report top; axe same as above; no JS errors.

## Not checked
- The live site (not on main; this session can't reach justinchun.me).
- Real Safari (desktop and iOS) printing to PDF, and the CSV opened in Excel or Numbers.
- A real screen reader; Windows high-contrast mode.
- Accounts other than b1 and c1 by screenshot (shared data checked).
- The repo QA ran with packages installed outside the repo and the preinstalled Chromium, not the workflow's pinned Playwright 1.66.0.
- Ad-hoc test scripts lived in the session scratchpad, not the repo.

## Open questions for Joon
- Feedback on each dashboard: keep, change or cut (business first)?
- Default comparison: keep "No comparison", or open on "Same period last year"?
- Should creators, and businesses, land on their dashboard after sign-in, in this PR or a separate one?
- Saltmeadow Olive Mill is on Plus but its live quest pays a bonus (a Pro feature). Which is right?
- Fix the shared tier badge `aria-label` in its own small PR?

## Do not touch
- `main`: no push or merge without Joon's explicit OK; HANDOFF.md must never reach it.
- `UGC-Quest-App-Brief.md`: deliberately kept out of the public repo.
- `v0.01/`: the archived first version.
