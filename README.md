# GuildPost — clickable demo v0.05

A clickable prototype of a quest board where businesses post paid content quests and verified creators ("adventurers") take them on. **Everything is fictional**: no real accounts, money or uploads.

Live: https://justinchun.me/quest-board-demo/ · Previous version: [v0.01](v0.01/)

The name GuildPost is likely but still needs a trademark check.

## What's new in v0.05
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
- **XP aligned with the rank gates:** tier C XP 25 → 30, Elite threshold 30,000 → 34,000. Satisfaction is now the average of the last 50 ratings × 20. Placed creators start with the placed rank's minimum XP and quest count. The Guide has worked tables and an XP calculator.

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
`index.html` (page shell) · `styles.css` · `data.js` (all demo data and rule numbers) · `app.js` (pages and logic) · `accounts.js` (sign-up and sign-in) · `settings.js` (settings and two-step verification) · `legal.js` (legal pages and directory) · `vendor/qrcode.js` (QR codes; MIT licence, Kazuhiko Arase) · `fonts/` (self-hosted Fraunces + Inter, OFL).

## Privacy
Storage needs your consent: choose None, Necessary (cookie choice + accessibility settings) or All (also demo activity). Uploaded photos and drafts stay in the browser tab and are never sent anywhere. Demo accounts you create are kept only with "All" storage; otherwise they disappear when you close the tab.

The standard agreement is a draft template and needs attorney review before any real use.
