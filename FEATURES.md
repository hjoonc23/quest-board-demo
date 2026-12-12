# GuildPost demo: what it does today

**Version 0.07.** This is a clickable front-end prototype. Everything is fictional: there are
no real accounts, money, uploads or servers, and all numbers (XP, rank gates, pay) are
placeholders. "Simulated" below means it only looks real.

Live demo: https://justinchun.me/quest-board-demo/ · Release notes: [README.md](README.md)

## Accounts and security
- Business ("Merchant") and creator ("Adventurer") sign-up in steps, with an email code check.
- Sign in, keep me signed in, forgot password, sign out, and a signed-out guest view.
- Passwords: 15+ characters, common passwords blocked, strength meter, stored only as salted
  hashes, sign-in paused for 15 minutes after repeated failures. All of this runs in the browser.
- Two-step sign-in with an authenticator app works for real (RFC 6238 codes, QR code, recovery
  codes). Text-message codes and Google sign-in are simulated.
- Business verification is simulated: new businesses can draft quests but must verify to publish.

## Quests
- Plan a quest: suggested tier with reasons, deadlines, how long it stays live, required hashtags
  and tagging, character counters, info buttons, an agreement preview and custom terms.
- Templates: save a quest as a template, or start from a template or a past quest.
- Lifecycle: Draft, Ready for review, Scheduled or Publish now, Live. Changes after signing go
  through a revision the creator must accept.
- Quest pages with public Q&A and share buttons.
- Workroom: sign and apply, accept, fund, draft review against a checklist, approve, request a
  revision or reject with a kill fee, posted, paid. Messages and notifications included. Money
  is simulated.

## Creators
- Ranks Recruit (D), Novice (C), Journeyman (B), Captain (A), Elite (S); S+ quests are
  invite-only. XP, probation and placement rules, explained on the Guide page with a calculator.
- Profiles with an optional photo (simulated check), rank badge, simulated ID check and
  achievement badges.

## Finding each other
- Search and filters on the Quest Board and the Creators page.
- Favorites both ways, with a Favorites page and filters.

## Dashboard and reports (proposal)
- A short, customizable Dashboard with one card per report, and a Reports page with the full
  reports as tabs. The report list and layout are proposals for review.
- Businesses: spend summary, funds held and committed, cost per quest, and CSV exports for
  accounting (including a QuickBooks Online layout).
- Creators: earnings summary, payout status and a year-end tax summary with a CSV download.
- Period, comparison and filter choices; charts with a table view; print to PDF.
- All figures are fictional sample data. Plan and service fees are not set, so they are left
  out of the totals.

## Settings and display
- Settings for profile, sign-in email, password, recovery phone, notifications, billing (business),
  payouts (creator), data download and account deletion. All simulated.
- Light, Dark or System theme.
- On phones, each floating button can go in any corner; buttons step aside while you scroll down.

## Privacy and legal
- Nothing is stored until you choose None, Necessary or All storage.
- Draft legal pages for attorney review: Privacy Policy, Terms of Service, Merchant and Adventurer
  Terms, Standard Quest Agreement, Community Guidelines, Cookie & Storage Notice and
  Accessibility Statement. They are not final.

## Not in the demo
Real payments, ID checks, file uploads, Google or Apple sign-in, captcha, and notifications by
email or text.
