/* ============================================================
   GuildPost demo — legal pages and the page directory.
   Everything marked DRAFT needs review by a licensed attorney before
   GuildPost takes real users or money. Square-bracket placeholders
   are facts that don't exist yet (company name, address, contact).
   ============================================================ */

const LEGAL_UPDATED = "December 10, 2026";
const PH = t => `<span class="ph">[${t}]</span>`;
const draftBanner = () => `<div class="legal-draft" role="note"><b>Draft for attorney review.</b> Not in effect. GuildPost hasn't launched; this outlines what the real document will cover. ${PH("Company legal name")} and other bracketed details will be filled in once the company is formed.</div>`;
const attorney = t => `<aside class="attorney-note"><b>Note for the attorney:</b> ${t}</aside>`;

const LEGAL_PAGES = [
  ["privacy", "Privacy Policy", "What this demo stores (nothing leaves your browser) and a draft of the policy for the real service."],
  ["terms", "Terms of Service", "The rules for everyone who uses GuildPost."],
  ["merchant", "Merchant Terms", "Extra terms for businesses that post quests."],
  ["adventurer", "Adventurer Terms", "Extra terms for creators who take quests."],
  ["quest-agreement", "Standard Quest Agreement", "The agreement a business and a creator sign for each quest."],
  ["community", "Community Guidelines", "What's allowed on GuildPost, including banned and restricted categories."],
  ["cookies", "Cookie & Storage Notice", "Exactly what this site stores on your device, and why."],
  ["accessibility", "Accessibility Statement", "Our accessibility goals, features and known gaps."]
];

function legalShell(id, body) {
  const [, title] = LEGAL_PAGES.find(p => p[0] === id);
  return `
  <div class="wrap page legal">
    <a class="back" href="#/legal">← Legal</a>
    <h1>${title}</h1>
    <p class="muted small">Last updated ${LEGAL_UPDATED}</p>
    <div class="legal-layout">
      <nav class="legal-nav" aria-label="Legal pages">${LEGAL_PAGES.map(([k, t]) => `<a href="#/legal/${k}" ${k === id ? 'aria-current="page" class="on"' : ""}>${t}</a>`).join("")}</nav>
      <article class="card legal-body">${body}</article>
    </div>
  </div>`;
}

function pageLegalIndex() {
  return `
  <div class="wrap page narrow">
    <div class="page-head"><h1>Legal</h1><p class="greet">Plain-language summaries first; details below each.</p></div>
    <ul class="legal-index">${LEGAL_PAGES.map(([k, t, d]) => `<li><a href="#/legal/${k}"><b>${t}</b><span>${d}</span></a></li>`).join("")}</ul>
  </div>`;
}

const LEGAL = {
  privacy: () => `
    <p class="summary"><b>In short:</b> this demo sends nothing to GuildPost. What you type stays in your own browser, only as much as your storage choice allows. There's no tracking, no ads and no analytics. Below that is a draft of the policy for the real service.</p>
    <h2 id="demo">Part 1: This demo website (in effect now)</h2>
    <h3>Who runs it</h3><p>This is a clickable demo built by GuildPost's founder while the company is being formed. ${PH("Contact email")}</p>
    <h3>What we collect</h3><p>Nothing reaches us. Account details, quests, messages and settings you enter are kept in your browser's local storage on your device, depending on your <a href="#/legal/cookies">storage choice</a>. Passwords are stored only as salted, scrambled hashes. Photos and files you pick stay in the open tab.</p>
    <h3>Who else is involved</h3>
    <ul>
      <li><b>Hosting:</b> GitHub Pages (GitHub, Inc.) serves this site. Like any web host, GitHub may log your IP address and browser details for security. See GitHub's privacy statement.</li>
      <li><b>Fonts</b> are served from this site, not from Google or other font services.</li>
      <li><b>Share buttons</b> open X, Facebook or LinkedIn only if you click them. Those sites' policies then apply.</li>
      <li><b>“Continue with Google”</b> is simulated here; nothing is sent to Google.</li>
    </ul>
    <h3>Do Not Track and Global Privacy Control</h3><p>We don't track you across sites or sell or share personal information, so these signals don't change anything here.</p>
    <h3>Your choices</h3><p>Choose <b>None</b> in <button type="button" class="linkbtn" data-open="cookies">storage settings</button> to erase everything this demo stored, or clear this site's data in your browser. In Settings you can download or delete accounts you created.</p>
    <h3>Age</h3><p>GuildPost is for adults 18 and older.</p>
    <h3>Changes</h3><p>If this notice changes, we'll update the date at the top.</p>

    <h2 id="service">Part 2: The GuildPost service</h2>
    ${draftBanner()}
    <h3>1. Information we collect</h3>
    <ul>
      <li><b>Account:</b> name, email, password (stored only as a hash), phone number if you add one, sign-in method, and two-step verification settings.</li>
      <li><b>Businesses (Merchants):</b> business and legal name, address, category, website, phone, role of the person signing up, and alcohol license details if relevant.</li>
      <li><b>Creators (Adventurers):</b> date of birth, handle, city and ZIP, niches, bio, and data from social accounts you connect with your permission: follower counts, engagement and audience age ranges. We never receive your social passwords.</li>
      <li><b>Identity checks:</b> done by our provider (planned: Stripe Identity). We receive the result (verified or not, and whether you're 21+), not your ID images.</li>
      <li><b>Payments and tax:</b> handled by our payment provider (planned: Stripe). We receive status and the last 4 digits; we don't store full card numbers, bank account numbers or Social Security numbers.</li>
      <li><b>Quest activity:</b> quests, applications, drafts, messages, questions and answers, ratings and reviews.</li>
      <li><b>Device and usage:</b> IP address, browser, sign-in times and security logs.</li>
    </ul>
    <h3>2. How we use it</h3>
    <p>To run the service; check eligibility and verification; prevent fraud and fake engagement; process payments and tax forms; send the notifications you choose; moderate content; meet legal duties; and improve GuildPost using aggregated data.</p>
    <h3>3. Who we share it with</h3>
    <ul>
      <li><b>Other members:</b> your public profile; inside a quest, the business and creator see each other's workroom details.</li>
      <li><b>Service providers</b> under contract: payments, identity checks, hosting and database, email and text delivery.</li>
      <li><b>Social platforms</b> you choose to connect.</li>
      <li><b>Legal reasons:</b> when required by law, or to protect people's safety.</li>
      <li><b>A buyer or successor</b> if the business is sold or merged, under this policy.</li>
    </ul>
    <p><b>We don't sell personal information or share it for cross-context behavioral advertising.</b></p>
    <h3>4. Your choices and rights</h3>
    <p>You can see and correct your information in Settings, download a copy, change notifications and delete your account. California residents may have additional rights under the CCPA; we'll honor requests to know, correct and delete regardless of whether the law applies to us yet. We treat Global Privacy Control signals as an opt-out of any sale or sharing.</p>
    <h3>5. How long we keep it</h3>
    <p>For as long as your account is open. After deletion we remove your data within 30 days, except records we must keep longer, such as payment and tax records.</p>
    <h3>6. Security</h3><p>Hashed passwords, two-step verification, encryption in transit, and limited staff access. No system is perfectly secure; we'll notify you of a breach as the law requires.</p>
    <h3>7. Children</h3><p>GuildPost isn't for anyone under 18. Alcohol quests require ID-verified creators who are 21+.</p>
    <h3>8. Changes</h3><p>We'll post updates here with a new date and email you in advance about important changes.</p>
    <h3>9. Contact</h3><p>${PH("Company legal name")}, ${PH("mailing address")}, ${PH("privacy contact email")}</p>
    ${attorney(`CalOPPA (Cal. Bus. & Prof. Code § 22575) requires a conspicuously posted privacy policy for any commercial site collecting personal information from Californians, regardless of size, including a Do Not Track disclosure and effective date. The CCPA applies once a business meets a threshold such as $26,625,000 in annual gross revenue (2025 adjustment), buying, selling or sharing the data of 100,000+ consumers or households, or earning 50%+ of revenue from selling or sharing it. Confirm data processing terms with Stripe, the database host and the email provider, and other states' laws as GuildPost expands.`)}
  `,
  terms: () => `
    <p class="summary"><b>In short:</b> GuildPost connects businesses with creators. Each quest is an agreement between the business and the creator; GuildPost runs the platform and holds payment. Be honest, label sponsored posts, and follow the law.</p>
    ${draftBanner()}
    <h3>1. Who can use GuildPost</h3><p>You must be 18+, able to form a contract, and in the United States. Businesses must be legitimately operating. One person, one account per role. A business, or anyone acting for one, may not create, hold or use a creator account, for example to see other businesses' quests, pay or briefs.</p>
    <h3>2. Your account</h3><p>Keep your sign-in details secure; we strongly recommend two-step verification. You're responsible for activity on your account. Tell us right away about unauthorized use.</p>
    <h3>3. How quests work</h3><p>Businesses post quests; eligible creators apply; the business accepts and funds; both sign the <a href="#/legal/quest-agreement">Standard Quest Agreement</a> plus any custom terms. GuildPost isn't a party to that agreement but provides the tools, payment holding and dispute review.</p>
    <h3>4. Payments and fees</h3><p>Payments run through our payment provider. Funds are held until approval and released as the quest agreement says. Plan fees and any service fees: ${PH("to be set")}. Don't arrange payment for GuildPost quests outside GuildPost.</p>
    <h3>5. Content and ownership</h3><p>Creators own what they create; businesses get the usage rights stated in each quest. You give GuildPost a limited license to host and display your content to run the service.</p>
    <h3>6. Rules</h3><p>Follow the <a href="#/legal/community">Community Guidelines</a>. No fake engagement, impersonation, harassment, discrimination, illegal products or misleading claims. Sponsored content must be disclosed.</p>
    <h3>7. Ranks, tiers and XP</h3><p>Ranks reflect your track record on GuildPost. We may adjust the rules with notice; an earned rank won't be taken away, except where it was gained through fraud or rule-breaking.</p>
    <h3>8. Disputes</h3><p>Disagreements about a quest go to GuildPost review first. ${PH("Dispute resolution, governing law and venue: attorney to draft")}</p>
    <h3>9. Ending your account</h3><p>You can delete your account in Settings at any time. We may suspend accounts that break these terms, with notice where possible.</p>
    <h3>10. Disclaimers and limits</h3><p>${PH("Warranty disclaimer and limitation of liability: attorney to draft")}</p>
    <h3>11. Changes</h3><p>We'll give advance notice of material changes. Continuing to use GuildPost after they take effect means you accept them.</p>
    ${attorney("Decide arbitration and class-action terms, governing law (likely California), and California-specific consumer disclosures. Check the payment-holding model against money-transmission rules with the payment provider's structure (e.g. Stripe Connect).")}
  `,
  merchant: () => `
    <p class="summary"><b>In short:</b> describe quests honestly, fund them before work starts, review drafts fairly against your checklist, and follow advertising and alcohol rules.</p>
    ${draftBanner()}
    <h3>1. Verification</h3><p>Before publishing, we verify your business registration and the owner's identity, plus your alcohol license for alcohol quests. You can draft quests before then.</p>
    <h3>2. Posting quests</h3><p>Quest details must be accurate and lawful. You can edit until someone signs; after that, changes need a post-acceptance revision the creator accepts.</p>
    <h3>3. Funding</h3><p>You fund each accepted creator's base pay and bonus cap when the agreement is sealed. Unearned bonus funds are refunded after the tracking window.</p>
    <h3>4. Reviewing work</h3><p>Review drafts within 5 days or they're approved automatically. Revision requests must cite a checklist item. Rejecting after all revisions triggers the kill fee.</p>
    <h3>5. Using content</h3><p>Use content only within the usage rights you bought. Request removal through GuildPost, not by pressuring creators.</p>
    <h3>6. Alcohol and regulated products</h3><p>Alcohol quests are limited to ID-verified creators 21+ with mostly 21+ audiences. Product given as payment must comply with alcohol beverage laws.</p>
    <h3>7. Ratings</h3><p>Rate creators honestly. Ratings can be disputed and are paused until resolved.</p>
    <h3>8. Creator accounts and other businesses' quests</h3><p>Don't create, hold or use a creator account for your business, or ask a creator to share what they see. Other businesses' quests, pay and briefs are shown only where those businesses chose to show them.</p>
    ${attorney("California ABC tied-house and free-goods rules for wine given as payment; FTC Endorsement Guides responsibilities for advertisers; NYC and Los Angeles freelance-worker written-contract and payment-timing rules for creators there.")}
  `,
  adventurer: () => `
    <p class="summary"><b>In short:</b> you're an independent creator, not a GuildPost employee. Deliver what you agree to, label every sponsored post, keep your audience numbers real, and handle your own taxes.</p>
    ${draftBanner()}
    <h3>1. Eligibility</h3><p>18+, ID-verified before your first quest, and 21+ for alcohol quests. At least one connected social account to take quests.</p>
    <h3>2. Your relationship with GuildPost</h3><p>You're an independent contractor working for each business under that quest's agreement. You choose which quests to take and how to create the work.</p>
    <h3>3. Doing the work</h3><p>Deliver on time and meet the approval checklist. Submit drafts in the workroom; post only after approval.</p>
    <h3>4. Disclosure</h3><p>Label every sponsored post clearly (#ad or the platform's Paid Partnership tag), as the FTC requires. Don't claim experiences you didn't have.</p>
    <h3>5. Real audiences only</h3><p>No bought followers, likes or views, and no engagement pods meant to mislead. Accounts found doing this lose access.</p>
    <h3>6. Pay and taxes</h3><p>You're paid through our payment provider after approval. You're responsible for your taxes; you may receive a 1099 form. Product or store credit counts as income at its retail value.</p>
    <h3>7. Ranks</h3><p>See <a href="#/guide#xp">how ranks work</a>. Placement at a higher starting rank is provisional for your first 5 quests.</p>
    ${attorney("Worker classification under California AB 5 (Labor Code § 2775 et seq.) and similar laws; FTC rule on fake reviews and social media indicators (16 CFR Part 465); Endorsement Guides (16 CFR Part 255).")}
  `,
  "quest-agreement": () => `
    <p class="summary"><b>In short:</b> every quest uses this agreement. Businesses can add custom terms, but where they conflict with the protections below, this agreement wins. Here it's shown with a sample quest.</p>
    ${agreementHTML(findQuest("q1") || quests[0])}
    ${attorney("Order-of-precedence clause, kill fee, auto-approval after 5 days, and post-acceptance revision process need review.")}
  `,
  community: () => `
    <p class="summary"><b>In short:</b> be honest, be respectful, keep it legal. Some product categories aren't allowed and some get extra review.</p>
    <h3>Not allowed</h3>
    <p>Illegal products or services; weapons; tobacco and vapes; cannabis, THC and CBD; prescription drugs; adult content; gambling; crypto tokens and “get rich” programs; high-risk lending; counterfeits; fake engagement; hate content; political campaign ads.</p>
    <h3>Extra review</h3><p>Alcohol, supplements, personal finance, dating and telehealth.</p>
    <h3>How to behave</h3>
    <ul><li>Be respectful in messages and reviews. No harassment, threats or discrimination.</li><li>Keep communication and payment for quests on GuildPost.</li><li>Don't impersonate anyone or misrepresent your audience or business.</li><li>Rate honestly; don't trade ratings.</li></ul>
    <h3>Photos</h3><p>Profile photos and drafts can't include nudity, graphic violence or drug use, and are checked automatically. A face isn't required once your ID is verified.</p>
    <h3>Reporting</h3><p>Report a quest, profile or message from its menu (coming soon). We review reports and may remove content or suspend accounts.</p>
  `,
  cookies: () => `
    <p class="summary"><b>In short:</b> this site uses no cookies and no trackers. It stores a few items in your browser's local storage, only as much as you allow.</p>
    <div class="table-wrap"><table class="xp-table">
      <thead><tr><th scope="col">Item</th><th scope="col">Purpose</th><th scope="col">Kept with</th></tr></thead>
      <tbody>
        <tr><td><code>qb_consent</code></td><td>Remembers your storage choice</td><td>Necessary, All</td></tr>
        <tr><td><code>qb_a11y</code></td><td>Your accessibility settings</td><td>Necessary, All</td></tr>
        <tr><td><code>qb_viewas</code></td><td>Whether you're signed in, and as whom</td><td>Necessary, All</td></tr>
        <tr><td><code>qb_display</code></td><td>Your theme and where the floating buttons sit</td><td>Necessary, All</td></tr>
        <tr><td><code>qb_tab_session</code></td><td>Sign-in for this tab only (when “Keep me signed in” is off); cleared when the tab closes</td><td>Session storage</td></tr>
        <tr><td><code>qb_accounts</code>, <code>qb_settings</code></td><td>Demo accounts you create and their settings (passwords as hashes only)</td><td>All</td></tr>
        <tr><td><code>qb_quests</code>, <code>qb_trackers</code>, <code>qb_creatorState</code></td><td>Quests, workrooms and progress in the demo</td><td>All</td></tr>
        <tr><td><code>qb_dashboard</code></td><td>Which cards your dashboard shows, and in what order</td><td>All</td></tr>
        <tr><td><code>qb_favorites</code>, <code>qb_templates</code></td><td>Your saved favorites and quest templates</td><td>All</td></tr>
        <tr><td><code>qb_dataversion</code></td><td>Which version of the demo data your browser holds, so old saved data can be reset after an update</td><td>All</td></tr>
      </tbody></table></div>
    <p>Choose <b>None</b> to remove everything. <button type="button" class="btn small" data-open="cookies">Change storage choices</button></p>
    <p class="small muted">The real app will list its cookies here, including sign-in cookies and any provider cookies (for example, Stripe's fraud-prevention cookies on payment pages).</p>
  `,
  accessibility: () => `
    <p class="summary"><b>In short:</b> we aim to meet WCAG 2.2 Level AA and welcome reports of anything that gets in your way.</p>
    <h3>What's built in</h3>
    <ul>
      <li>Keyboard navigation, visible focus, and a “skip to content” link.</li>
      <li>Text size, high contrast, underlined links, extra spacing and reduced motion, in the accessibility tools (bottom left).</li>
      <li>Labels on every form field, error messages linked to fields, and status updates announced to screen readers.</li>
      <li>Colour is never the only cue: ranks, tiers and statuses always include text.</li>
    </ul>
    <h3>Known gaps</h3>
    <ul><li>Simulated pop-ups (Continue with Google, recovery codes) haven't been tested with every screen reader.</li><li>Rank badge artwork is a placeholder and will be checked again after redesign.</li><li>No formal audit yet; one is planned before launch.</li></ul>
    <h3>Contact</h3><p>Tell us about a barrier: ${PH("accessibility contact email")}. We aim to reply within 5 business days.</p>
  `
};

function pageSiteMap() { // "Page directory" in the footer; at #/pages since v0.07.5 (#/directory is the Directory)
  const signedIn = !isGuest();
  const groups = [
    ["Explore", [["#/", "Home"], ["#/board", "Quest Board"], ["#/directory", "Directory"], ["#/plans", "Plans"], ["#/guide", "Guide"], ["#/guide#xp", "How ranks, tiers and XP work"], ["#/guide#badges", "Achievements and badges (proposal)"], ["#/settings/display", "Display: theme and button positions"]]],
    ["Join and sign in", [["#/join", "Join GuildPost"], ["#/join/merchant", "Create a Merchant account"], ["#/join/adventurer", "Become an Adventurer"], ["#/signin", "Sign in"], ["#/signin?reset=1", "Reset your password"]]],
    ["Your account", signedIn ? [["#/me", "Your profile"], ["#/dashboard", "Dashboard"], ["#/reports", "Reports"], ["#/settings/account", "Settings: Account"], ["#/settings/security", "Settings: Sign-in & security"], ["#/settings/notifications", "Settings: Notifications"], isBiz() ? ["#/settings/billing", "Settings: Billing & plan"] : ["#/settings/payouts", "Settings: Payouts & tax"], ["#/settings/display", "Settings: Display"], ["#/settings/privacy", "Settings: Privacy & data"], ["#/favorites", "Favorites"]].concat(isBiz() ? [["#/plan", "Plan a quest"], ["#/plan?tpl=t-b1-1", "Plan a quest from a template"]] : []) : [["#/signin?next=%23%2Fsettings", "Sign in to see your account pages"]]],
    ["Examples", [["#/quest/q1", "A quest page"], ["#/preview/q1", "A quest preview"], ["#/business/b1", "A business profile"], ["#/creator/c6", "An Elite creator's profile"]]],
    ["Legal", [["#/legal", "Legal overview"]].concat(LEGAL_PAGES.map(([k, t]) => ["#/legal/" + k, t]))],
    ["Demo versions", [["v0.01/", "Version 0.01 (first demo)"]]]
  ];
  return `
  <div class="wrap page">
    <div class="page-head"><h1>Page directory</h1><p class="greet">Every page in the demo.</p></div>
    <div class="directory">${groups.map(([t, links]) => `<section class="card"><h2>${t}</h2><ul>${links.map(([h, l]) => `<li><a href="${h}">${l}</a></li>`).join("")}</ul></section>`).join("")}</div>
  </div>`;
}

{
  const prevRoutes = window.ROUTES;
  window.ROUTES = (parts, params) => Object.assign(prevRoutes(parts, params), {
    legal: () => parts[1] && LEGAL[parts[1]] ? legalShell(parts[1], LEGAL[parts[1]]()) : pageLegalIndex(),
    pages: pageSiteMap
  });
}
