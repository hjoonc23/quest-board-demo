# Handoff: v0.07.4 (tier wording, quest clearance, menu/settings order) in PR #17, plus the Directory question
Date: 2026-12-13
Branch: claude/nav-tiers-settings @ 2201573 (this file is committed on top)
Status: In Progress (PR open, waiting on Joon)

## Start here
Ask Joon the two open questions below (hyphen, then merge). If he says merge: remove HANDOFF.md from
this branch first (`git rm HANDOFF.md`, commit, push), wait for the `qa` check, then merge
hjoonc23/quest-board-demo#17 with `gh api -X PUT repos/hjoonc23/quest-board-demo/pulls/17/merge -f merge_method=merge`.
Then give Joon the Directory UX thoughts (see Not done 3).
Local preview: `python3 -m http.server 8765` from the repo root.

## Goal
Joon's 2026-12-13 requests are live on main as v0.07.4, and the Directory (Creators + Businesses)
visibility question is decided so it can be built in its own PR.

## Done (all on this branch, in PR #17, not merged)
- Letter-first tiers for every letter: "B Tier", not "Tier B" (badges incl. screen-reader text, Quest Board
  filter, Plan a quest picker and warnings, rank gates, Reports "Filter by").
- "Home tier" replaced: screens say "Clearance: B Tier"; the Guide, info text (`data.js` INFO), README,
  CLAUDE.md and code comments say "quest clearance". Internal code still uses `home` (access kind, ACCESS_FACTOR).
- Menu: Home, Quest Board, Creators, Favorites, Plan a quest (merchants), Reports, Display; inline SVG icon on
  every item (`.mi` in `index.html`, CSS in `styles.css`); Plan a quest keeps its gold +. Guide removed from the
  menu (already in the footer).
- Settings order (`SECTIONS` in `settings.js`): Account, Sign-in & security, Billing & plan / Payouts & tax,
  Notifications, Display, Privacy & data.
- Dashboard card settings moved to Settings > Display (`dashSettingsCard()` in `reports.js`, called from
  `secDisplay()` in `display.js`, card id `dashboard`). The Dashboard's Customize and empty-state buttons link to
  `#/settings/display#dashboard`. The old inline Customize panel is gone. `app.js` now scrolls to any in-page
  anchor (`#/page#id`) on navigation, not just `#xp`/`#badges`.
- Creator fact rows (Creators list, Favorites) use `.fact-row` so each fact stays whole when wrapping
  (note: `.facts` was already taken by a grid style).
- v0.07.4 bump (all `?v=`, banner, title, footer), README "What's new in v0.07.4", CLAUDE.md decisions.

## Not done (in order)
1. Hyphen question (Joon hasn't answered): if yes, hyphenate where "[letter] Tier" comes before a noun
   ("A-Tier quests": Quest Board filter options, Plan a quest tier picker, rank gate text, Reports filter);
   standalone uses ("Clearance: B Tier", badges, "A Tier is above your rank") stay open.
2. Merge PR #17 only with Joon's explicit OK (remove HANDOFF.md first).
3. Directory: Joon likes one "Directory" menu item (Creators + Businesses tabs) replacing "Creators", and asked
   for Claude's UX view on whether both sides should see who else is on the platform. Not given yet. Points to
   cover: merchants seeing creators (core, yes); creators seeing businesses (useful, businesses are public);
   creators seeing other creators (rank as social status vs comparison/poaching; hide earnings, offer opt-out);
   merchants seeing other merchants (competitor intel: hide spend/quest volume); guests (privacy). There is no
   businesses list page yet; needs one. Build in its own PR after Joon decides.

## Decisions (this task only)
- Joon: "[letter] Tier" for every tier.
- Joon: "Clearance" in practice (screen labels), "quest clearance" in docs, descriptions, info text and Guide.
- Joon: icons on every menu item; Reports after Plan a quest (merchants) / after Favorites (creators).
- Joon: Dashboard's Customize links to Settings > Display.
- Claude's choices, not confirmed: Guide in footer only (not in Settings, since it's reference, not a setting);
  Privacy & data kept last in Settings; menu icon designs; profile/roster wording "Clearance: B Tier";
  workroom label "Quest at clearance"; "Matches Journeyman clearance" in quest checks.

## Tried & ruled out
- `for=` on labels that also wrap an info button: html-validate still flags it (fixed in v0.07.3 differently).
- Reusing class `facts` for the fact rows: it's an existing grid style; renamed to `fact-row`.
- Force-pushing to reset the old handoff branch: blocked by the permission classifier.

## Files
- `app.js`, `reports.js`, `display.js`, `settings.js`, `favorites.js`, `data.js`, `index.html`, `styles.css`: edited
- `README.md`, `CLAUDE.md`: edited
- `vendor/`, `fonts/`: read-only

## Checked
- `node --check` on every .js file: OK (re-run for this handoff).
- CI `qa` on 2201573: success, "no new problems" (0 on main before this PR either).
- Playwright, earlier this session: menu items per role (guest, merchant, creator) match the order above in
  light and dark; Customize scrolls to the Dashboard card; move/hide/add in Settings > Display update the
  Dashboard; axe 0 violations on Settings > Display, Dashboard, profile, quest page, Guide; no console errors;
  Creators card wraps cleanly at 390px; clearance text on profile, Creators, Board greeting, Guide, quest page.

## Not checked
- The last commit (2201573, "quest clearance" wording) was only checked by `node --check` and CI, not by a
  fresh Playwright pass.
- A real phone, a screen reader, every page containing tier text (spot-checked only).
- Live site after merge (justinchun.me is blocked from these sessions).

## Open questions for Joon
- Hyphenate "[letter] Tier" before a noun ("A-Tier quests")?
- OK to merge PR #17?
- Directory: who should see whom (after Claude gives the UX view)?
- Journeyman: Joon asked earlier if it was removed; every record keeps it. Left as is; he may have a decision log.

## Do not touch
- `main`: merging needs Joon's explicit OK each time; HANDOFF.md must never go to main.
- `vendor/`, `fonts/`: third-party.
- Old branches `claude/guildpost-handoff-oyyiag` and `claude/guildpost-handoff-17970642389030`: stale handoffs.
