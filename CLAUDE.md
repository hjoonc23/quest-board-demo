# CLAUDE.md — GuildPost quest board demo

Standing context for every Claude Code session in this repo. If this file and a newer
message from Joon disagree, Joon wins. Update this file when a decision changes.

**Start of every session:** after this file, read `HANDOFF.md` in the repo root if it
exists. It holds only the current task (written by `/handoff`, overwritten each time) and
is **committed on the working branch** so cloud/phone sessions get it. The repo is public:
no secrets, tokens, personal data or private business details in it. Standing rules stay here; if the two conflict, ask Joon.

## What this is
GuildPost (working name) is a UGC quest board: verified local businesses post paid content
"quests", and verified creators take them on and rank up through a guild-style tier system.
This repo is a **clickable front-end demo only**. Everything is fictional: no real accounts,
money, uploads or servers. The real app (later) will be a separate build.

- Live: https://justinchun.me/quest-board-demo/ (GitHub Pages from `main`, repo root)
- Previous version kept at `v0.01/`. Current version is in `README.md` and the `?v=` tags
  (main is v0.07.4 as of 2026-12-13; v0.07.5 (Directory) is in a PR). Work goes in through PRs; check `git log` for the latest.
- The decision log (`UGC-Quest-App-Brief.md`) is not in this repo. If a decision needs
  checking, ask Joon to attach it rather than guessing.

## How Joon works (follow these)
- **Ask clarifying questions whenever something is unclear.** Don't guess on product,
  wording or design choices. If you must assume to keep moving, say what you assumed.
- **Keep proposals separate from decisions.** Label anything Joon hasn't approved as a
  proposal, in code comments, README notes and replies. Never present a proposal as decided.
- **Never invent metrics, results, prices, stats or user quotes.** Demo numbers are
  placeholders; say so. Cite real sources for any outside fact.
- Joon builds solo with an **HTML/CSS background**. Keep code plain and readable, explain
  JavaScript changes in plain words, and avoid adding frameworks or build steps.
- Be critical, not a yes-person: if a request seems likely to hurt UX, accessibility or
  security, say why before (or instead of) doing it.
- **"sidebar:" rule:** when a message starts with `sidebar:`, finish that task first, then
  go straight back to the main task without being asked.
- **Merging to `main` needs Joon's explicit OK every time.** Work on a branch, open a PR.
- Prefer small PRs, one goal each, with before/after screenshots for visual changes.

## Repo map
Plain HTML/CSS/JS, no build, no package.json. Hash routing (`#/board`, `#/quest/q1`, ...).
| File | What it holds |
|---|---|
| `index.html` | Page shell; loads every script and `styles.css` with `?v=X` |
| `styles.css` | All styles (light + dark) |
| `data.js` | All demo data and rule numbers (ranks, XP, `BUSINESS_GATE`, plans) |
| `app.js` | Pages, routing, storage/consent (`qb_*` keys, `DATA_VERSION`) |
| `accounts.js` | Sign-up, sign-in, password rules |
| `settings.js` | Settings pages, real TOTP two-step verification |
| `legal.js` | Draft legal pages and page directory |
| `display.js` | Theme and per-corner floating button layout |
| `campaigns.js` / `favorites.js` | Quest templates / favorites |
| `directory.js` | Directory: Creators + Businesses tabs, listing choices (v0.07.5) |
| `reports.js` | Dashboard and financial reports (`#/dashboard`, v0.07, proposal) |
| `vendor/qrcode.js`, `fonts/` | Third-party (MIT / OFL); don't edit |

## Releasing
1. Bump the version everywhere: every `?v=` in `index.html` and the README heading.
   GitHub Pages caches ~10 min, so a missed bump serves stale files.
2. Add a "What's new in vX" section at the top of `README.md` in plain language.
3. If the shape of stored demo data changes, bump `DATA_VERSION` in `app.js`.

## Decided (Joon has approved)
- **Market:** US only. Pilot in Napa, Sonoma and Solano counties, CA. Pilot runs as a sole
  proprietorship; LLC later.
- **Model:** quest = contract, bounty = reward. Funds held (Stripe Connect planned) until the
  business approves; auto-approve after 5 days; dispute flow keeps the term "kill fee".
- **Accounts:** Merchant (business) and Adventurer (creator). Gov ID (Stripe Identity,
  planned) required to take quests. MFA plus Google/Apple sign-in in the real app.
- **Plans (business):** Plus, Pro, Enterprise (custom pricing). Keep these professional
  names; don't use fantasy names for plans. Businesses pay a monthly
  subscription plus processing; creators pay no subscription, only a % of earnings.
  Prices are NOT decided.
- **Ranks (creator):** Recruit D, Novice C, Journeyman B, Captain A, Elite S (S+ invite-only).
  Earned only by on-platform record; probation, not demotion.
- **Voice:** homepage and business screens are professional and plain (no Bounty/Loot/rank
  jargon). Creators still see the guild words, including "Bounty" and "Loot".
- **Brand (working choice, not final):** GuildPost, wax-seal "G", Vintage palette
  wine `#5B1A36`, paper `#FBF7F0`, gold `#C99A2E` (use dark gold `#8A6516` for text on paper;
  plain gold fails contrast), Fraunces + Inter. Trademark and domain checks still pending.
- **UX decided:**
  - Plans is **out of the menu**; it lives under Billing & plan and on the marketing home.
  - The current Home page will move to the marketing site; the signed-in home becomes a
    **dashboard**. Adventurers **land on their dashboard** after sign-in (Board one tap away).
  - **Calmer phone corners:** floating buttons are solid, hide while scrolling down, return
    on scroll up/idle; no duplicates (+ hidden on Plan a quest, profile hidden on own profile).
  - **Per-corner button settings** (Settings > Display): each corner lists its buttons in
    screen order; any button can go in any corner. Joon finds this complex, so simplify
    only with Joon's OK.
  - **Dashboard vs Reports** (Joon, 2026-12-12): the signed-in **Dashboard** (`#/dashboard`) is a short,
    customizable summary (cards picked and ordered like the Display corner lists); full details live on
    **Reports** (`#/reports`), one tab per report. The menu's Home goes to the Dashboard when signed in; the **logo always goes to the homepage** (`#/`), which must stay (Joon, 2026-12-12).
    Business report tabs: Spend, Funds held, Cost. Confirmed: tabs on all screen sizes; a tab bar that
    slides away on scroll down and back on scroll up; accounting exports use the Period only, whole account,
    signed from the GuildPost balance's side, "Advertising & marketing" as the suggested category,
    businesses only for now.
  - **Tier wording** (Joon, 2026-12-13): the letter comes first for every tier, "B Tier", "S Tier", everywhere.
    Hyphen (Joon, 2026-12-13): screens stay "A Tier" everywhere for a consistent look; docs and the Guide use
    proper grammar, so "A-Tier quests" when the tier comes before a noun ("Clearance: B Tier" stays open).
  - **Quest clearance** (Joon, 2026-12-13): replaces "home tier". Each rank has a quest clearance, the
    tier it's cleared for (Recruit D ... Elite S). In practice (screen labels) it's "Clearance: B Tier"; docs,
    descriptions, info text and the Guide name it "quest clearance". Internal code still calls it `home`.
  - **Menu order** (Joon, 2026-12-13): Home, Quest Board, Directory (was Creators), Favorites, Plan a quest (merchants),
    Reports, Display; an icon on every item. Guide is in the footer only (Claude suggested not putting it in
    Settings, since it's reference reading, not a setting; not confirmed by Joon).
  - **Settings order** (Joon, 2026-12-13): Account, Sign-in & security, Billing & plan (creators: Payouts &
    tax), Notifications, Display; Privacy & data kept last (Claude's choice, not in Joon's list).
    Dashboard card settings live in Settings > Display; the Dashboard's Customize links there.
  - **Directory** (Joon, 2026-12-13; built in v0.07.5, `directory.js`): one "Directory" menu item (Creators + Businesses tabs)
    replaces "Creators". Who sees whom: merchants see creators (rank, quest clearance, niches, rough area,
    sample work, rating; never earnings). Creators see businesses (name; category and town only if it opts in; no spend or budgets).
    Creators see other creators as profiles only (no earnings, no list of businesses worked with), with a
    "hide me from other creators" switch; merchants always see every creator. Businesses are listed only if they
    opt in, and the choice applies to everyone (creators and merchants); listed businesses show very limited
    information (merchants never see another business's activity), and "segment" visibility is opt-in too.
    "Segment" means both (Joon): showing the category is its own opt-in, and the business picks which groups
    (creators, other businesses) can find it. Guests: no directory. Claude's choices, not confirmed: the two
    "who can find you" boxes double as the listing switch (no separate on/off); town is a third opt-in; the
    switches live in Settings > Privacy & data; business cards aren't links for other businesses.
  - **Guests see no quests** (Joon, 2026-12-13; built in v0.07.5): "join to play". The Quest Board and quest
    pages need sign-in; business profiles hide open quests from guests.
  - **ID before quest details** (Joon, 2026-12-13; built in v0.07.5): creators without a verified ID see only title,
    business, tier, category and town; pay, product credit and the full brief need a verified ID. Each quest
    picks who sees the pay: every verified creator, or only creators who qualify (`payVisibility`). Terms (draft):
    businesses may not create, hold or use creator accounts. Not doing for now: hiding quests a creator can't take
    (seeing higher-tier pay motivates ranking up). For the real app: enforce on the server, plus view logs.
  - **Directory settings grid** (Joon, 2026-12-13; built in v0.07.5): rows List my business, Category, Town,
    Active quests; columns Creators, Other businesses; all off by default; details disabled until that column's
    List is on; Active quests for creators is "Always shown"; live preview under the grid. Other businesses never
    see any quest's pay (Joon, 2026-12-13). Claude's choice, not confirmed: the homepage sample quest card stays
    for guests. Open (Joon, 2026-12-13): a stronger way to keep pay private to real creators. Proposed, not decided: per-quest invite-only for any tier.
  - Desktop top bar: +, profile and menu are matching circles that grow on hover with a
    drop-down label; menu is a wine circle whose lines turn into an X when opened.

## Proposed or open (do not treat as decided)
- Plan prices and platform fee percentages; XP numbers; rank gate numbers (first guesses).
- Dashboard block order and contents beyond "creators land on it".
- Final name, badge art, avatar style, "Guild Council", Expo + Supabase stack, USDC later.
- Defaults Claude chose that Joon hasn't confirmed: Light theme default, private favorites,
  templates open to all plans, hover-open desktop menu, buttons return after ~0.9 s idle.
- **Financial reports and dashboards** (current task, proposed, not approved). Business:
  spend summary, funds held/committed, cost per quest and per piece, bonus results,
  content library with usage-rights expiry, statements/CSV. Creator: earnings summary
  (product credit as its own line), payout status, year-end tax summary, optional
  quarterly set-aside reminder (creator picks the %), earnings by tier/business, kill fees
  and revisions. Suggested first build: reports 1–3 for each, all labeled fictional.
  That first build is on main since v0.07 (`reports.js`, merged 2026-12-12),
  still a proposal: waits on Joon's feedback on the list and the dashboards. Joon approved
  building (2026-12-12): a filter row (8 period presets, compare with none /
  previous period / same period last year, one filter-by), change lines on tiles, a
  running-total comparison chart, Report (PDF via print) and Data (CSV) exports, and 36
  months of sample history; later the same day: dashboard tabs (sliding tab bar), the Spend tab revision (Funded vs Released) and Phase 1 accounting exports (transactions CSV with IDs, QuickBooks Online 3-column CSV); a direct QuickBooks/Xero connection and a public API are proposals for the real app. Defaults Claude chose: no comparison; whole finished months for
  "last X months". Money in the demo (`data.js`): base pay held until
  approval, per-result bonus up to a funded cap (unearned refunded), product credit
  ("Loot") at retail value as taxable income, 30% kill fee; plan/service fees not set.
  Who issues which tax form is an open question for an accountant or attorney.
- Backlog (not started): waitlist (trademark search + waitlist privacy notice first),
  payments flow, notifications, abuse reports and disputes, help/contact, onboarding tour,
  contact sharing after acceptance, link previews, styled 404, admin/moderation console.
- Open legal items for a CA lawyer: tied-house rules (wine as reward), AB 5, card surcharges.
  Legal pages are drafts for attorney review; never call them final.

## Run it locally
```bash
python3 -m http.server 8765   # from the repo root
# open http://localhost:8765/
```
No install needed. Demo sign-ins are listed on the sign-in page. To script a role, set
localStorage before load: `qb_consent` = `necessary`, `qb_viewas` =
`{"type":"business","id":"b1"}` or `{"type":"creator","id":"c1"}`, `qb_display` =
`{"theme":"dark"}`. Don't use `qb_consent=all` on a fresh profile: the `DATA_VERSION` check
wipes `qb_viewas`.

## Screenshot and QA expectations
Use the **Playwright plugin** (or `require('playwright')`) against the local server.
For every UI change, before opening a PR:
- Screenshot the changed pages at **390×844 (phone)** and **1440×900 (desktop)**, in
  **light and dark**, as guest, business (b1) and creator (c1) where relevant.
- Run **axe-core** on the changed pages; target 0 violations (WCAG 2.1 AA). Check keyboard
  focus, visible labels, 24px+ tap targets, contrast (watch gold on wine/paper).
- Check the browser console for errors and that nothing overflows a 390px screen.
- Put screenshots in the PR description; say plainly what you didn't test.

Installed tools to use:
- **Playwright plugin** for screenshots and click-throughs.
- **Accessibility review** (`design:accessibility-review`) for UI changes.
- **code-review** and **simplify** skills on your diff before asking Joon to merge.
- **Claude Security** and **Security Guidance** for anything touching sign-in, storage,
  payments or user input.

## Guardrails
- It's a demo: auth and storage are client-side by design. Note in the PR when something
  would need a real server (auth, payments, ID checks) instead of faking it as secure.
- Never add real payment, analytics or third-party tracking scripts.
- Keep storage behind the consent choice (`allowed(k)` in `app.js`); add any new `qb_*` key
  to the Cookie & Storage Notice in `legal.js`.
- Don't add real personal data, real business names presented as customers, or fake reviews.
