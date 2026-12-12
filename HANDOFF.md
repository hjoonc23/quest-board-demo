# Handoff: Directory + listing privacy (PR #18, v0.07.5), then guest/quest privacy
Date: 2026-12-13
Branch: claude/zealous-knuth-emu5lo @ aee9905 (this file is committed on top)
Status: In Progress (PR #18 open, waiting on Joon's decisions)

## Start here
Ask Joon the open questions below, one at a time, starting with the ID question (he said he'd decide
after this handoff). Then build what he approves into PR #18 (hjoonc23/quest-board-demo#18), on this branch.
Local preview: `python3 -m http.server 8765` from the repo root. Test script pattern: set localStorage
`qb_consent=necessary`, `qb_viewas`, `qb_display` before load (see CLAUDE.md).

## Goal
PR #18 ships the Directory with the privacy controls Joon approves, plus "guests see no quests", and is
merged only with Joon's explicit OK (remove HANDOFF.md first).

## Done
- Earlier this session: PR #17 (v0.07.4) merged to main with Joon's OK (merge 9a6a888). Guide hyphen rule applied first.
- PR #18 (v0.07.5), on this branch:
  - `directory.js` (new): `#/directory` (Creators tab) and `#/directory/businesses`. Guests get a sign-in card;
    the menu item is `user-only`. `#/creators` redirects to `#/directory` keeping filters.
  - Creators tab: businesses see all creators; creators don't see creators with `hideFromCreators`
    (except themselves), and `#/creator/<id>` shows "Profile hidden" to other creators.
  - Businesses tab: only businesses that opted in for the viewer's group; name always, category/town only if
    opted in. For business viewers the cards aren't links. Own business excluded, with a status line.
  - Settings > Privacy & data: Directory card (`dirSettingsCard()`, called from `secPrivacy()` in `settings.js`),
    saved in existing `qb_settings` as `mine().directory` (no new storage key).
  - `data.js`: `DIRECTORY_DEFAULTS` with fictional sample choices (b4, b7 unlisted; b5 businesses only; c4 hidden).
  - Old "Creators" roster code removed from `app.js`; links in `favorites.js`, `legal.js` updated.
  - Footer "Page directory" moved from `#/directory` to `#/pages` (`pageSiteMap` in `legal.js`): name and route clash found by /code-review.
  - QA page list in `.github/qa/check.js` now covers directory tabs and settings/privacy.
  - Version bump to v0.07.5 (all `?v=`, banner, title, footer), README "What's new in v0.07.5", CLAUDE.md decisions.
- CLAUDE.md records: Directory decisions, "segment" = both, guests see no quests (not built).

## Not done (in order)
1. Ask Joon: hide pay, product credit and full brief until a creator verifies ID? (Claude recommended layers
   1 + 3 + 4: ID before details, per-quest "pay visible to all / qualifying", terms + no business-held creator
   accounts; view logs for the real app; hold off on need-to-know because it undercuts rank-up motivation.)
2. Ask Joon to approve the proposed settings grid (replace current switches in PR #18). Rows: List my business
   (name), Category, Town, Active quests; columns: Creators, Other businesses. All off by default; detail rows
   disabled unless that column's "List" is on; Active quests for Creators is "Always shown". Live preview
   "How creators see you / How other businesses see you". No separate master switch (Claude's view; pause
   could be added later). Pattern mirrors the Notifications table in `settings.js`.
3. Build "guests see no quests" (decided): Quest Board and quest pages need sign-in. Check what the homepage
   and QA guest pages (`board`, `quest/q1` in `.github/qa/check.js`) expect; update the QA list.
4. If approved: "Active quests" hidden from other businesses on the Board (businesses currently see every
   quest: `pageBoard` greet says "This is what creators see").
5. Later, separate PRs: per-quest invite-only for any tier (S+ already has invites); stop other businesses
   opening `#/business/<id>` profiles that show quests; guests can still open `#/creator/<id>` by address.
6. Before asking to merge: `/simplify` (not run), screenshots, axe, then `git rm HANDOFF.md`.

## Decisions (this task only)
- Joon: Directory replaces Creators; who-sees-whom as in CLAUDE.md.
- Joon: business listing opt-in for everyone; "segment" = category opt-in AND choice of groups.
- Joon: guests see nothing ("join to play").
- Claude's choices, not confirmed: no separate listing on/off; town as an opt-in; switches in Privacy & data;
  business cards not links for businesses; hiding from creators also hides the profile page; sample defaults.

## Tried & ruled out
- Reusing `#/directory` / `pageDirectory` for both pages: clashed with the footer page directory; renamed that one.

## Files
- `directory.js`: new
- `app.js`, `data.js`, `settings.js`, `legal.js`, `favorites.js`, `index.html`, `styles.css`, `.github/qa/check.js`, `README.md`, `CLAUDE.md`: edited
- `vendor/`, `fonts/`: read-only

## Checked
- `node --check` on every .js: OK (re-run for this handoff).
- Playwright this session (on 24f6dd2 code): guest, b1, b4, c1, c4 at 390x844 and 1440x900, light and dark:
  axe 0 violations, no console errors, no 390px overflow; b4 opt-in shows to b1 with town only; c1 sees
  "Profile hidden" for c4; `#/creators?rank=captain` redirects; `#/pages` works.
- CI `qa` on 24f6dd2: success, "no new problems" (132 page views).

## Not checked
- CI `qa` on aee9905 (CLAUDE.md-only change) was still running when this was written.
- Screen reader, real phone, `/simplify`.

## Open questions for Joon
- Hide pay/product/brief until ID verification? (he'll decide after handoff)
- Approve the settings grid (with Active quests row and preview) for PR #18?
- Which other privacy layers (per-quest pay visibility, terms rule) to build in the demo?

## Do not touch
- `main`: merging needs Joon's explicit OK; HANDOFF.md must never go to main.
- `claude/nav-tiers-settings`: merged as PR #17.
- `vendor/`, `fonts/`: third-party.
