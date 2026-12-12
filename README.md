# GuildPost — clickable demo v0.07.5

A clickable prototype of a quest board where businesses post paid content quests and verified creators ("adventurers") take them on. **Everything is fictional**: no real accounts, money or uploads.

Live: https://justinchun.me/quest-board-demo/ · Previous version: [v0.01](v0.01/)

The name GuildPost is likely but still needs a trademark check.

## What's new in v0.07.5
- **Directory replaces Creators.** One menu item, two tabs: **Creators** and **Businesses**. Sign in to use it; guests don't see it. The old `#/creators` address still works and opens the Directory.
- **Who sees whom.** Businesses see every creator. Creators see each other's public profiles (never earnings or who they've worked with), unless a creator turns on **Hide me from other creators** in Settings > Privacy & data. That also keeps other creators off their profile page.
- **Businesses choose to be listed.** Nothing is shown until a business opts in. Settings > Privacy & data has a grid: rows are **List my business**, **Category**, **Town** and **Active quests**; columns are **Creators** and **Other businesses**. Everything starts off, and a column's other boxes only work once "List my business" is ticked in it. Creators always see live quests. A preview under the grid shows how creators and other businesses see you before you save. Business cards aren't links for other businesses.
- **Guests see no quests.** The Quest Board and quest pages ask you to sign in first, and business profiles hide their open quests from guests. (The homepage's sample quest card stays: it's an illustration.)
- **Verify your ID to see the details.** Creators without a verified ID see each quest's title, business, tier, category and town, but not the pay, product credit, deliverables or terms, and can't ask questions. Verifying (simulated in the demo) shows everything.
- **Each quest picks who sees the pay:** every verified creator, or only creators who qualify. One sample quest (Harvest Crush Behind the Scenes) is set to "only creators who qualify". Other businesses see a business's quests only if it ticked **Active quests** for them, and then see the pay only on quests shown to every verified creator (Claude's choice, not confirmed).
- **Terms (draft):** a business, or anyone acting for one, may not create, hold or use a creator account to see other businesses' quests or pay.
- Stored sample data restarts once (data version 4), because quests gained the pay setting.
- The footer's **Page directory** (the list of every page) moved to `#/pages`, since `#/directory` is now the Directory.
- Some sample businesses start listed and some don't (fictional starting choices in `data.js`), so both cases show up.

## What's new in v0.07.4
- **"B Tier", not "Tier B".** The letter comes first for every tier (D, C, B, A, S, S+): badges, filters, rank pages, quest checks and reports (screen readers hear "B Tier"). Screens keep "B Tier" everywhere for consistency; the Guide uses the grammatical hyphen when the tier comes before a noun ("B-Tier quests").
- **Quest clearance replaces "home tier".** Each rank has a quest clearance, the tier it's cleared for (Recruit D, Novice C, Journeyman B, Captain A, Elite S). Screens show it as "Clearance: B Tier" (profiles, the Creators list, the menu); the Guide and the info buttons use the full name, "quest clearance".
- **Menu, reordered:** Home, Quest Board, Creators, Favorites, Plan a quest (merchants), Reports, Display. Every item has an icon now. Guide moved out of the menu; it's in the footer.
- **Settings, reordered:** Account, Sign-in & security, Billing & plan (Payouts & tax for creators), Notifications, Display, Privacy & data.
- **Dashboard settings live in Settings > Display.** Choose and order your dashboard cards there, next to the theme and button corners. The Dashboard's Customize button opens that section.

## What's new in v0.07.3
- **Cleaner page code, mostly for screen readers.** On Plan a quest, each field's label now points at the field itself instead of its info (i) button, so screen readers name the field correctly and tapping a label puts you in its box. Side panels have names (Quest actions, Live check, Publishing, Profile summary), table headings say they head columns, and every button says what kind of button it is, so none can submit a form by accident. Nothing should look different.

## What's new in v0.07.2
- **Accessibility fixes** from the automatic check: the logo link is now named by its visible text, "GuildPost" (it was "GuildPost home", which didn't match what's on screen, a problem for voice-control users), and the sample quest on the homepage is labelled as a group, so screen readers announce it.

## What's new in v0.07.1
- **Saltmeadow Olive Mill is on the Pro plan.** Its live quest pays a performance bonus, which is a Pro feature, so the plan now matches. Because the sample history follows each business's plan, all the fictional report figures shift a little.
- **Cookie & Storage Notice** now lists every item the demo saves, including favorites, templates, display settings and the data version.
- **Tier badges** read "Tier D" (and so on) to screen readers. The old label sat on an element screen readers ignore.

## What's new in v0.07
- **Dashboard and Reports are now two pages (proposal).** **Dashboard** (menu > Home when signed in; the GuildPost logo still opens the homepage) is a short summary: one card per report with the headline number, the change from the same days last year, two supporting figures and a "Full report" link. **Customize** lets each person pick which cards to show and in what order, with the same arrows and "+ Add" menu as Settings > Display. The choice is saved only with "Allow all" storage. **Reports** (menu > Reports) holds the full reports as tabs, each opening from its dashboard card. Everything described below now lives on the Reports page.
- **Reports (proposal, not yet approved)** (menu > Reports, signed in): financial reports for each side. The report list and layout are proposals for review. All figures are fictional sample data, 36 months of past quests that are the same on every visit. Quests you move along in the workroom are added, dated today. Plan and service fees aren't set yet, so they're shown as "to be set" and left out of the totals.
- **Merchants:** a **spend summary** (paid to creators, split into base pay, bonuses and kill fees, plus product credit given and money returned, with a 12-month chart); **funds held and committed** (money paid in but not yet released, unearned bonus caps still being tracked, and the estimated amount coming back); and **cost per quest** (creators, usable pieces, cash cost, product credit, cost per piece, revisions used and result).
- **Adventurers:** an **earnings summary** (cash earned by type, product credit received, with a 12-month chart); **payout status** (held, approved, bonuses being tracked, paid in the last 30 days, what's coming up and recent payments); and a **year-end tax summary** (income by business, with a CSV download for a tax preparer and the IRS reporting thresholds for that year).
- Both sides draw on the same records, so what a business paid a creator matches what that creator earned from it.
- **Filters (proposal):** one row at the top with **Period** (month to date, last month, quarter to date, year to date, last 3, 6 or 12 whole months, last year), **Compare with** (none, previous period, or same period last year) and **Filter by** (businesses: a tier or a creator; creators: a business). Choices are saved in the address, so a view can be bookmarked. They drive the spend or earnings summary and cost per quest; funds held, payout status and the tax summary don't change with them.
- **Comparisons:** each number tile shows the change, such as "▲ +$2,104 (+25%) vs same period last year". Periods that end today compare the same number of days. A change from $0 says "new" instead of a percentage. Rising earnings show green and falling red for creators; business spend stays neutral; arrows and signs carry the meaning, so color isn't needed.
- **Charts:** with a comparison, or for a one-month period, a running-total line chart (this period solid, the comparison dashed, both labeled; hover, tap or arrow keys read each day). Otherwise monthly columns. Every chart has a table view, with the comparison month and the change.
- **Export:** **Report (PDF)** prints a clean report (use the browser's Save as PDF) with the filters, tiles, chart, tables and notes on the demo's assumptions. **Data (CSV)** downloads both periods' totals and every payment behind them, for Excel, Google Sheets or accounting tools.
- **Tabs:** each dashboard shows one report at a time (businesses: Spend, Funds held, Cost; creators: Earnings, Payouts, Tax summary), so phones don't face one long scroll. The open tab is saved in the address. The tab bar rides along at the top of the screen: it slides away while you scroll down to read and slides back in when you scroll up, like the floating buttons. The filters only appear on the tabs they change; the PDF still prints every report.
- **Merchant Spend tab, revised (proposal):** a new first number, **Funded from your account** (what you paid in, which matches your bank or card statement), then **Released to creators**, base pay and bonuses. Kill fees moved into the list below. Product credit carries a note that books usually record it at your cost, not retail. A **Total program cost** line adds plan and processing fees once prices are set.
- **For accounting (merchants, proposal):** under the export buttons. **Transactions (CSV)** lists every money movement for the chosen period with a transaction ID that never changes, the type, a suggested category, and opening and closing GuildPost balances. **QuickBooks Online (CSV)** uses QuickBooks' three-column upload layout (Date, Description, Amount). A short setup guide explains the "GuildPost balance" account approach; an accountant should confirm it. The closing balance matches Held now on the Funds held tab.
- Demo assumptions, all to be decided: bonus results are tracked for 60 days after approval, and base pay is released 3 days after approval.

## v0.06.5
- **Calmer corners on phones:** floating buttons are solid, step aside while you scroll down, and come back when you scroll up or stop. The "+" button is hidden on Plan a quest, and the profile button is hidden on your own profile.
- **Review fixes:** legal and settings links wrap on phones; the template row fits a 390px screen; each info button names its topic and has a 28px tap area; badge contrast is fixed (dark gold; badges not yet earned keep full-contrast text and show a dashed ring); counts read correctly ("1 creator qualifies"); businesses see plain terms instead of Bounty, Loot and rank jargon, while creators keep the guild words; a full-width XP bar that reads "1,400 of 4,000 XP".
- **Accessibility fixes from an automated (axe) check:** banner landmark, heading order, a page heading in the workroom, a labelled group for the theme choice, focusable tables, and a readable attorney note in dark mode.

## v0.06.4
- **Display settings, by corner:** each corner lists its buttons with arrows to reorder them, a "Move to" menu and an "Add a button" menu. Lists read in screen order (bottom corners top to bottom, top corners left to right), matching the phone preview. Back to top takes no room until you scroll, so it never leaves a gap in a stack. Older saved layouts are converted.

## v0.06.3
- **Every floating button moves on its own:** on phones, menu, profile, plan a quest, accessibility and back to top can each go in any corner (Settings > Display); buttons sharing a corner line up together. This replaces the two groups described under v0.06, and older saves are split automatically.
- **Top bar on desktop:** the +, profile and menu buttons are matching circles that behave alike: they grow on hover and show a drop-down label or the menu. Hovering the menu button shows "Menu"; clicking turns its lines into an X and drops the menu.
- **Plans** is out of the menu. It's still on the home page and under Billing & plan for businesses.
- Asset links carry a version number, so browsers don't mix old and new files.

## v0.06
- **Desktop menu:** the row of nav links is gone. A three-line menu button at the top right opens the menu when you rest the pointer on it (click or keyboard work too, and a click keeps it open). It includes Favorites, Display, Settings and a clear **Sign out**.
- **Display settings** (Settings > Display, also from the menu and the accessibility panel, and available signed out): **Light, Dark or System** theme, and **button positions** for phones. Put the menu buttons and the accessibility button in any of the four corners; moving one into the other's corner swaps them. Top corners line the buttons up in a row under the top bar. Saved as necessary storage, like accessibility settings. Light stays the default.
- **Hashtags and tags** on "Plan a quest": set required hashtags, let the creator choose, or both; choose whether the post must tag your business and which account. Shown on the quest page and in the agreement.
- **Templates:** save any quest as a template, start a new quest from a template or a copy of a past quest, and manage templates on your business page. Dates are cleared and the fields that usually change are highlighted. (Plans lists templates as a Pro feature; the demo opens them to every plan.)
- **Favorites:** Merchants can favorite Adventurers and Adventurers can favorite Merchants, from profiles and quest pages. A Favorites page lists them, the Creators page can filter to favorites, and the Quest Board can show only quests from favorite businesses. Favorites are private.
- **Achievements and badges (proposal):** the Guide lists every badge with how it's earned, marked "In demo" or "Proposed".
- Fixed: the "Why a different tier?" field showed even when it wasn't needed.
- Fixed: "I'm a creator" on the home page opened the Creators directory; it now scrolls to the For creators section.

## v0.05
- **Settings** (gear icon, or the menu): profile, sign-in email (re-verified by code), password, phone number for recovery (simulated text code), notification email and per-type email/text choices, billing details and plan (businesses), payouts and mailing address (creators), data download, and account deletion.
- **Two-step verification with an authenticator app is real:** it follows RFC 6238, so Google Authenticator, Microsoft Authenticator, 1Password and similar apps produce working codes. Includes a QR code, a manual key, 10 one-time recovery codes, replay protection and a code step at sign-in. Text-message codes and "Continue with Google" are simulated.
- **Legal pages** (drafts for attorney review): Privacy Policy (a true notice for this demo, plus a draft for the service), Terms of Service, Merchant Terms, Adventurer Terms, Standard Quest Agreement, Community Guidelines, Cookie & Storage Notice and Accessibility Statement. Linked from the footer and the sign-up forms.
- **Page directory** listing every page.
- Fixed: links such as `#/guide#xp` showed "Not found".

## v0.04
- **Accounts:** Merchant (business) and Adventurer (creator) sign-up in steps, with an email code check, sign in, "keep me signed in", forgot password, sign out, and a signed-out guest view. Demo accounts are listed on the sign-in page.
- **Password rules:** 15+ characters with no forced symbols, common passwords blocked, show/hide button, strength meter. Passwords are stored only as salted PBKDF2 hashes. Repeated failures pause sign-in for 15 minutes. MFA, captcha and Sign in with Apple/Google need outside services and aren't in the demo.
- **Business verification:** new businesses can draft quests but must verify (simulated) before publishing.
- **Different-businesses gate, scaled to availability:** ranking up needs quests from several different businesses at the tier you work at. The number needed is the smaller of a target (Novice 5, Journeyman 10, Captain 20, Elite 40) and half the businesses posting at that tier nearby, with a minimum of 2. All of it is set in `BUSINESS_GATE` in data.js and will be reviewed after launch.
- **XP aligned with the rank gates:** C Tier XP 25 → 30, Elite threshold 30,000 → 34,000. Satisfaction is now the average of the last 50 ratings × 20. Placed creators start with the placed rank's minimum XP and quest count. The Guide has worked tables and an XP calculator.

## v0.03
- **Ranks and tiers:** Recruit (D), Novice (C), Journeyman (B), Captain (A), Elite (S). S+ quests are invite-only for Elites. Rules for stepping down, stretch quests, probation, XP and placement are on the Guide page. All numbers are first guesses to tune.
- **Plan a quest:** suggested tier with its reasons (you can override it), deadline in days or by a fixed date, a stays-live period or "Ongoing", an "Other" content-fit option, character limits with counters, ⓘ explanations, a standard agreement preview and custom terms.
- **Lifecycle:** Draft → Ready for review (a shareable preview) → Scheduled (the default) or Publish now → Live. A quest can be edited until someone signs; after that, changes go through a post-acceptance revision the creator must accept.
- **Quest pages:** public Q&A (verified creators ask, the business answers) and share buttons.
- **Workroom:** sign and apply → accept → fund (sealed) → draft review against the checklist (approve, request a revision, or reject with the kill fee) → posted → paid, with a message thread and notifications.
- **Profiles:** avatars removed. Optional photo upload (simulated content check) with a rank badge as the placeholder, simulated ID verification, achievement badges, and a locked Armory for after launch.
- **Search and filters** on the Quest Board and the Creators page.
- The menu shows your rank or plan. Old `#/post` and `#/tracker` links redirect.

## Files
`index.html` (page shell) · `styles.css` · `data.js` (all demo data and rule numbers) · `app.js` (pages and logic) · `accounts.js` (sign-up and sign-in) · `settings.js` (settings and two-step verification) · `legal.js` (legal pages and directory) · `display.js` (theme and button positions) · `campaigns.js` (quest templates) · `favorites.js` · `reports.js` (dashboard and financial reports) · `vendor/qrcode.js` (QR codes; MIT licence, Kazuhiko Arase) · `fonts/` (self-hosted Fraunces + Inter, OFL).

## Privacy
Storage needs your consent: choose None, Necessary (cookie choice + accessibility settings) or All (also demo activity). Uploaded photos and drafts stay in the browser tab and are never sent anywhere. Demo accounts you create are kept only with "All" storage; otherwise they disappear when you close the tab.

The standard agreement is a draft template and needs attorney review before any real use.
