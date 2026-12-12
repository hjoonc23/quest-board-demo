# Handoff: PR #18 (v0.07.5) Directory + quest privacy, next: keeping pay private to real creators
Date: 2026-12-13
Branch: claude/zealous-knuth-emu5lo @ 1a833c6 (this file is committed on top)
Session: GuildPost demo: directory and quest privacy (pt 3)
Status: In Progress (PR #18 open; built work waiting on Joon's review)

## Start here
Joon paused while weighing how to keep quest pay private to real creators. Remind him briefly of options A–F
below (Claude recommended A + B + C in the demo, D + E as real-app plan, not F) and ask which to explore.
Ask one question at a time. Local preview: `python3 -m http.server 8765` from the repo root.

## Goal
PR #18 (hjoonc23/quest-board-demo#18) ships the Directory, guests-see-no-quests, the ID gate, per-quest pay
visibility and the settings grid, plus whatever pay-privacy layers Joon approves. Merge only with his explicit OK,
after `git rm HANDOFF.md`.

## Done
- 24f6dd2: Directory (Creators/Businesses tabs), opt-in listings, page directory moved to `#/pages`.
- 4f316b5: guests see no quests (Board, quest pages, open quests on business profiles); creators without a
  verified ID see only title, business, tier, category, town (`idPending`, `seesQuest`, `seesBrief`, `seesPay`
  in `app.js`); per-quest `payVisibility` on Plan a quest (sample q8 = "qualifying"); Directory grid + live
  preview (`directory.js`, per-group keys in `DIRECTORY_DEFAULTS`); other businesses see quests only with
  `questsBusinesses`; draft terms bar businesses from holding creator accounts (`legal.js`); `DATA_VERSION` v4;
  README, CLAUDE.md, QA list (new `unverified` role, c4). PR description updated.
- 1a833c6: other businesses never see any quest's pay (Joon); `payHiddenText` says "Pay is shown only to creators".

## Not done (in order)
1. Joon picks pay-privacy options (below); build the demo parts he approves, record decisions in CLAUDE.md.
2. Ask: the homepage sample quest card (shows pay) stays for guests? Side panel still lists requirements to unverified creators: OK?
3. `/simplify`, `/code-review`, screenshots into the PR description, `git rm HANDOFF.md`, ask for merge OK.
4. Later, separate PRs: per-quest invite-only for any tier; "Quests posted" stat on business profiles seen by
   other businesses; guests can still open `#/creator/<id>` by address.

## Pay-privacy options proposed to Joon (all proposals, none decided)
- A. "Real creator" check before pay shows: verified ID plus at least one ownership-verified social account.
- B. One person, one role: a verified business owner can't hold a creator account. Unknown: whether Stripe
  Identity can match the same person across verifications; fallback (hashed ID fingerprint) is a lawyer question.
- C. Sign-up question: "Do you own or work for a business on GuildPost?"; yes blocks pay on competitors; false answer breaks terms.
- D. Real app: log pay views + faint per-viewer mark so leaks trace back (privacy-notice/lawyer item).
- E. Real app: flag unusually many quest views in a short time.
- F. Pay ranges until applying: Claude advised against (hurts creator trust).
- Framing given: ID alone doesn't prove "real creator"; aim is costly and traceable, not impossible.

## Decisions (this task only)
- Joon: ID gate with all three layers; settings grid with preview; other businesses never see pay.

## Checked
- `node --check` on every .js: OK (just now).
- Local QA script (`.github/qa/check.js`) vs. f247c39, on 4f316b5: no new problems, 156 page views.
- Playwright on 4f316b5: guest, c4 before/after verify, c1 on q8, b1 board/grid/save all pass; no 390px overflow.
- Playwright on 1a833c6: b1 sees no pay on other businesses' quests, sees own; no console errors.

## Not checked
- CI `qa` on 4f316b5 / 1a833c6; full QA script on 1a833c6; screen reader; real phone; `/simplify`; `/code-review`.

## Do not touch
- `main`: merging needs Joon's explicit OK; HANDOFF.md must never go to main.
- `vendor/`, `fonts/`: third-party.
