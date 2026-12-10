# Guildpost (working name) — clickable demo v0.02

A clickable prototype of a quest board where businesses hire verified creators, with written agreements and payment held until approval. Creators rank up from F to S.

**Everything here is fictional:** businesses, creators, quests and numbers. There are no real accounts, no backend and no money.

- Live demo: GitHub Pages for this repo (Settings → Pages → Deploy from branch → `main` / root)
- Previous version: [`v0.01/`](v0.01/)

## What's new in v0.02
- Brand from "Brand identity, round 1": Guildpost name (working), wax-seal logo, Vintage palette, Fraunces + Inter (self-hosted, no Google requests)
- Homepage speaks to businesses first, then creators; plain words on money and contract screens, fantasy words in the creator experience
- Business plans: Plus, Pro, Enterprise (custom pricing)
- Ranks: F Recruit, E Apprentice, D Journeyman, C Adept, B Veteran, A Champion, S Laureate; Officer is an opt-in badge
- Desktop: top navigation, filter sidebar, sticky side panels
- Mobile: floating menu button (bottom right) that opens up and left and turns into an X, profile button above it, plan-a-quest + for businesses, back-to-top (bottom left)
- Accessibility tools (bottom left): text size, high contrast, underline links, extra text spacing, reduce motion; keyboard and screen-reader support
- Storage choices: None / Necessary only / All, and the choice is enforced

## Files
- `index.html`: page shell, floating buttons, panels
- `styles.css`: colours (top of file), layout, mobile and accessibility modes
- `data.js`: sample businesses, creators, quests, ranks and gear
- `app.js`: pages and behaviour
- `fonts/`: Fraunces and Inter (SIL Open Font License, see licence files)
- `favicon.svg`, `apple-touch-icon.png`: seal icon
