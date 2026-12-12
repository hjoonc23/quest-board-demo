# Handoff: Directory + listing privacy (PR #18, v0.07.5), then guest/quest privacy
Date: 2026-12-13
Branch: claude/zealous-knuth-emu5lo @ aee9905 (this file is committed on top)
Status: In Progress (PR #18 open; decisions built, waiting on review)

## Start here
Joon approved (2026-12-13) the ID gate with all three layers and the settings grid; both are built and pushed
on this branch (see "Done"). Next: show Joon the result (screenshots), confirm Claude's open choices below,
run `/simplify` and `/code-review` on the diff, then `git rm HANDOFF.md` and ask for the merge OK.

## Goal
PR #18 ships the Directory, guests-see-no-quests, the ID gate and the settings grid, merged only with Joon's
explicit OK (remove HANDOFF.md first).

## Done
- PR #18 base (24f6dd2): Directory with Creators/Businesses tabs, opt-in listings, `#/pages` page directory.
- This session: guests see no quests (Board, quest pages, business profiles' open quests); ID gate for creators
  (`idPending`, `seesBrief`, `seesPay`, `seesQuest` in `app.js`); per-quest `payVisibility` on Plan a quest,
  sample q8 set to "qualifying"; Directory grid + live preview (`directory.js`, per-group keys in
  `DIRECTORY_DEFAULTS`); other businesses see quests only with `questsBusinesses`; terms (draft) rule against
  businesses holding creator accounts (`legal.js`); `DATA_VERSION` v4; README, CLAUDE.md, QA page list
  (new `unverified` role c4).
- Checked: local QA script vs. the previous commit: no new problems (156 page views, axe + HTML + console).
  Targeted Playwright checks (guest, c4 before/after verify, c1 on q8, b1 board/grid/save) all pass; no 390px overflow.

## Not done (in order)
1. Joon decided other businesses never see pay (built), and wants a stronger way to keep pay private to real
   creators: options proposed in chat, awaiting choice. Still to ask: the homepage sample quest card stays for guests; side panel still lists requirements for unverified creators.
2. `/simplify`, `/code-review`, screenshots in the PR description, `git rm HANDOFF.md`, merge OK.
3. Later, separate PRs: per-quest invite-only for any tier; "Quests posted" stat on business profiles for other
   businesses; guests can still open `#/creator/<id>` by address.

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
