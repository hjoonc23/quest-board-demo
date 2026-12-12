# Handoff: v0.07 dashboards with financial reports for businesses and creators
Date: 2026-12-12
Branch: claude/guildpost-handoff-oyyiag (main merged in after PR #7 and #8)
Status: In Progress (built, checked against CLAUDE.md, QA passing; waiting on Joon's feedback and OK to open a PR)

## Start here
Ask Joon for his feedback on the v0.07 dashboards (see Open questions). To look at them: `python3 -m http.server 8765` in the repo root, open http://localhost:8765/#/dashboard, and switch accounts with the menu's "Demo: view as" (Brambleguard Cellars = business b1, Mara Ellison = creator c1).

## Goal
A Dashboard page that shows each account type the financial reports that fit it, using fictional demo data, live on the demo once Joon approves. First set (proposed by Claude and taken as approved when Joon said "let's get back to coding"):
- Business: spend summary, funds held and committed, cost per quest
- Creator: earnings summary, payout status, year-end tax summary

## Done
- `reports.js` adds `#/dashboard` through the `window.ROUTES` hook (same pattern as favorites.js). Signed-out visitors see a sign-in prompt.
- Business dashboard: spend summary (base pay, bonuses, kill fees, product credit given, money returned, 12-month chart); funds held and committed (held now, held for work in progress, bonus caps being tracked, expected back, table by quest); cost per quest (creators, usable pieces, cash cost, product credit, cost per piece, revisions used, result).
- Creator dashboard: earnings summary (by type, product credit as its own line, 12-month chart); payout status (held, approved, bonuses being tracked, paid in the last 30 days, "Coming up" and "Recent payments" tables); year-end tax summary (income by business, CSV download, IRS thresholds for the year, "not tax advice" note).
- Data: one deterministic sample history (18 months, dated relative to today), shared by both sides, plus quests moved along in the workroom (dated today). The history uses the creators' starting data, so paying a quest in the workroom doesn't reshuffle it.
- Period picker (month, quarter, year, last 12 months), saved in the address (`#/dashboard?period=…`, `&year=…`). Section links reuse the `data-scroll` in-page jump from the earlier "I'm a creator" fix.
- Chart: one color (`--wine`), hover and keyboard-focus tooltip, a "Show as a table" view, and a forced-colors fallback.
- Menu: "Dashboard" link for signed-in users (index.html). Page directory: "Dashboard and reports" added (legal.js).
- Version 0.07: asset `?v=` links, `<title>`, demo banner, footer, `document.title` in app.js, and a README "What's new in v0.07" entry with reports.js added to the file list.
- After PR #7 and #8: merged main into this branch (no conflicts), read CLAUDE.md, and fixed what it flagged: business screens say "Another creator" (not "adventurer"); the page note, README entry and reports.js header label the dashboards a proposal; workroom rows mention auto-approval after 5 days; "Show as a table" made a 24px+ tap target; CLAUDE.md repo map and version line updated; `dashboard` added to the QA page list in `.github/qa/check.js` for guest, business and creator.
- Committed and pushed to this branch only. Main is still at 222f673 (v0.06.5), so the live demo doesn't have the dashboards.

## Not done (in order)
1. Joon's review of the dashboards; make any changes he asks for.
2. With his OK, open a PR from this branch (CLAUDE.md: work goes in through PRs; merging needs his explicit OK). HANDOFF.md must not reach main: remove it in the PR or exclude it. Before asking him to merge, CLAUDE.md asks for the code-review and simplify skills on the diff and screenshots in the PR description. Use the on-demand Claude review (label `claude-review`) once, when the PR is finished.
3. Next reports from the proposal, not started: bonus results, content library with usage-rights expiry, statements and CSV exports for businesses; quarterly tax set-aside reminder, earnings by tier and business, kill fees and revisions for creators.
4. Later list (from earlier handoffs, not started): waitlist (do a trademark search and write a short waitlist privacy notice first), payments flow, notifications center, reporting abuse and disputes, help and contact page, onboarding tour, contact sharing after acceptance, link previews, styled "Page not found" page, admin and moderation console.

## Decisions (this task only)
- Labeled the release v0.07: it's a new feature after v0.06.5. Claude chose this; Joon hasn't confirmed it.
- Plan and service fees show as "to be set" and are left out of totals: the legal drafts and Plans page say the prices aren't set.
- Demo assumptions, labeled in code and README: bonus tracking lasts 60 days after approval, base pay is released 3 days after approval, kill fee is 30% (matches the INFO text), and product credit counts as received a few days after funding.
- The sample history gives no bonuses to Plus-plan businesses, because the Plans page lists bonuses as a Pro feature.
- Sample creators outside the six featured ones appear as "Another adventurer": they have no names in data.js, and inventing names wasn't wanted.
- Money is counted when it reaches the creator (cash basis), for both spend and earnings, so the two sides match.
- Tax thresholds: 1099-NEC is $600 for 2025, $2,000 for 2026, $2,100 for 2027; 1099-K requires more than $20,000 and more than 200 transactions. Source: IRS Instructions for Forms 1099-MISC and 1099-NEC (12/2026) and the IRS Form 1099-K FAQs (checked 2026-12-12). The page doesn't say which form a creator will get, because GuildPost's payment routing isn't decided.

## Tried & ruled out
- Basing the history on live creator data (`creator()`): paying a quest raised a creator's quest count and reshuffled the whole history. Switched to the starting data in `FEATURED_CREATORS`.
- Showing the chart tooltip only on `:focus-visible`: browsers don't always apply it to keyboard focus, so it didn't appear. Now it uses `:focus` (the gold ring still uses `:focus-visible`).
- Running the dataviz palette validator on the single bar color: it judges multi-color palettes only. The check that applies, contrast against the surface, passes (≥ 3:1) in light and dark.

## Files
- `reports.js`: new
- `styles.css`: edited (dashboard styles appended at the end)
- `index.html`: edited (menu link, script tag, version 0.07)
- `app.js`: edited (document.title version only)
- `legal.js`: edited (page directory entry)
- `README.md`: edited (v0.07 notes, file list)
- `data.js`, `favorites.js`, `campaigns.js`, `display.js`, `settings.js`, `accounts.js`: read-only

## Checked
- Repo QA (`.github/qa/check.js`, with `dashboard` added), run locally against a main baseline: "no new problems" (100 page views; 0 new, 8 already on main). Two of the 8 also show on dashboard pages but come from shared code: `.logo` accessible name (site header) and `aria-label` on the tier badge (`tierBadge` in app.js).
- 390px phone, light and dark, b1 and c1: no horizontal overflow; no tap target under 24px after the summary fix.

Rerun on 2026-12-12 against commit 27ab72b (before the CLAUDE.md fixes), served locally with Playwright's Chromium:
- `node --check` on every .js file: no syntax errors.
- Desktop (1280×900) and phone (iPhone 13) for Brambleguard Cellars and Mara Ellison: no page or console errors.
- Both sides agree: Brambleguard's cash paid to Mara and Mara's cash from Brambleguard are both $2,075.
- No featured creator has more sample quests than their quest count (c1: 42 of 58, c2: 2 of 3, c3: 61 of 132, c4: 1 of 2, c5: 2 of 9, c6: 65 of 318).
- Workroom: accept + fund on Cave Tasting Reel (q1) for Mara raised Brambleguard's "Held now" from $170 to $720 ($300 base + $250 bonus cap); after approve, post and pay, Mara's top recent payment is $300 base pay dated today, and a bonus of up to $250 shows under "Coming up".
- Period picker changes the address to `?period=month`, relabels the section, and keeps focus on the picker.
- Section link "Tax summary" scrolls to that section (80px from the top), and the address stays `#/dashboard`.
- CSV downloads as `guildpost-demo-income-2026.csv`, with a header row and a "sample data" line at the end.
- Signed-out visit shows the sign-in prompt.
- Chart tooltip appears on keyboard focus.
- Dark mode and phone screenshots reviewed by eye: layout fine.

## Not checked
- The live site: this session's network can't reach justinchun.me, and v0.07 isn't on main anyway.
- Real iOS Safari, a real screen reader, and Windows high-contrast mode (forced colors).
- Dashboards for the other accounts (b2–b7, c2–c6) were only checked through the shared data, not by screenshot.
- Behaviour with storage set to "Necessary only" or "None" (workroom quests then don't persist; the sample history should still show).
- Early January: the current year will be nearly empty, and the tax summary will default to it while the previous year holds most of the data.
- The ad-hoc Playwright scripts lived in the session scratchpad and are not in the repo; the repo QA check covers the page-level checks.
- The QA checker's packages were installed outside the repo, and the browser was the preinstalled Chromium, not the pinned Playwright 1.66.0 the workflow uses, so GitHub's run could differ slightly.

## Open questions for Joon
- Push v0.07 to main so the dashboards go live?
- Is "v0.07" the version name you want?
- Are the demo assumptions (60-day bonus window, 3-day payout delay) acceptable, or do you have numbers in the brief?
- Saltmeadow Olive Mill is on the Plus plan, but its live quest pays a performance bonus, which the Plans page lists as a Pro feature. Which is right? (The sample history follows the Plans page.)
- CLAUDE.md says Adventurers land on their dashboard after sign-in. v0.07 doesn't do that yet (Dashboard is a menu link). Make it the landing page in this PR, or a separate one?
- Should businesses also land on their dashboard? CLAUDE.md only decides it for Adventurers.
- The tier badge's `aria-label` on a `<span>` is flagged site-wide; fix it in its own small PR?

## Do not touch
- `main`: don't push without Joon's explicit OK, and never commit HANDOFF.md to it.
- `UGC-Quest-App-Brief.md`: deliberately kept out of the repo because the repo is public.
- `v0.01/`: the archived first version, linked from the footer.
