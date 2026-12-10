/* ============================================================
   Guildpost demo v0.02 — app logic
   Plain JavaScript, no frameworks. Pages are switched by the part
   of the address after "#", e.g. index.html#/board
   ============================================================ */

/* ============================================================
   1. STORAGE + CONSENT
   "necessary" keeps the consent choice and accessibility settings.
   "all" also keeps demo activity. "none" keeps nothing.
   Everything also lives in memory, so the demo works either way.
   ============================================================ */
const NECESSARY_KEYS = ["a11y"];
let consent = (() => { try { return localStorage.getItem("qb_consent"); } catch (e) { return null; } })();
const mem = {};
const allowed = k => consent === "all" || (consent === "necessary" && NECESSARY_KEYS.includes(k));
const store = {
  init(k, fallback) {
    let v = fallback;
    if (allowed(k)) { try { const raw = localStorage.getItem("qb_" + k); if (raw) v = JSON.parse(raw); } catch (e) {} }
    mem[k] = v;
    return v;
  },
  set(k, v) {
    mem[k] = v;
    if (allowed(k)) { try { localStorage.setItem("qb_" + k, JSON.stringify(v)); } catch (e) {} }
  }
};
function setConsent(choice) {
  consent = choice;
  try {
    Object.keys(localStorage).filter(k => k.startsWith("qb_")).forEach(k => localStorage.removeItem(k));
    if (choice !== "none") {
      localStorage.setItem("qb_consent", choice);
      Object.keys(mem).forEach(k => { if (allowed(k)) localStorage.setItem("qb_" + k, JSON.stringify(mem[k])); });
    }
  } catch (e) {}
}

let viewAs = store.init("viewas", { type: "business", id: "b1" });
const postedQuests = store.init("posted", []);
const trackers = store.init("trackers", {});
const creatorState = store.init("creatorState", {});
let a11y = store.init("a11y", { ts: 1, hc: false, ul: false, sp: false, rm: false });

/* ============================================================
   2. HELPERS
   ============================================================ */
const $ = sel => document.querySelector(sel);
const $$ = sel => Array.from(document.querySelectorAll(sel));
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const fmt = n => n >= 1000 ? (n / 1000).toFixed(n >= 10000 ? 0 : 1).replace(/\.0$/, "") + "k" : String(n);
const money = n => "$" + Number(n || 0).toLocaleString();
const allQuests = () => QUESTS.concat(postedQuests);
const findQuest = id => allQuests().find(q => q.id === id);
const findBiz = id => BUSINESSES.find(b => b.id === id);
const findCreator = id => FEATURED_CREATORS.find(c => c.id === id);
const rankOf = xp => { let r = "F"; RANKS.forEach(k => { if (xp >= RANK_XP[k]) r = k; }); return r; };
const rankIdx = r => RANKS.indexOf(r);
const catLabel = c => CATEGORIES[c] || c;
const ordinal = n => n + (["th", "st", "nd", "rd"][(n % 100 - 20) % 10] || ["th", "st", "nd", "rd"][n % 100] || "th");
const isBiz = () => viewAs.type === "business";
const bizOf = q => findBiz(q.businessId) || { id: "", name: q.businessName || "Your business", city: "", verified: [] };

/* Shield-shaped rank badge; the letter always shows. */
const rankBadge = (r, size = "") =>
  `<span class="rank ${size}" style="--rc:${RANK_COLORS[r]}" title="${r}-Rank ${RANK_TITLES[r]}" aria-label="${r}-Rank ${RANK_TITLES[r]}">${r}</span>`;

/* Small "fantasy word" tag beside a plain term (money and contract screens). */
const aka = w => `<span class="aka">${w}</span>`;

function toast(msg) {
  const t = $("#toast");
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(toast.t);
  toast.t = setTimeout(() => t.classList.remove("show"), 2600);
}

/* ============================================================
   3. BRAND: wax-seal mark (from Brand identity, round 1)
   ============================================================ */
function sealSVG(size = 40, simple = false) {
  const w = "#5B1A36", g = "#C99A2E";
  let blobs = "";
  for (let i = 0; i < 20; i++) {
    const a = i / 20 * Math.PI * 2, r = 78 + (i % 3) * 3;
    blobs += `<circle cx="${(100 + r * Math.cos(a)).toFixed(1)}" cy="${(100 + r * Math.sin(a)).toFixed(1)}" r="${14 + (i % 2) * 3}" fill="${w}"/>`;
  }
  return `<svg width="${size}" height="${size}" viewBox="0 0 200 200" aria-hidden="true" focusable="false">
    ${blobs}<circle cx="100" cy="100" r="80" fill="${w}"/>
    <circle cx="104" cy="104" r="58" fill="#000" opacity=".14"/>
    <circle cx="100" cy="100" r="58" fill="none" stroke="${g}" stroke-width="${simple ? 7 : 5}"/>
    ${simple ? "" : `<path d="M48 62 A62 62 0 0 1 120 38" fill="none" stroke="#fff" stroke-width="5" opacity=".25" stroke-linecap="round"/>`}
    <text x="100" y="126" text-anchor="middle" font-family="Fraunces Variable, Georgia, serif" font-weight="700" font-size="74" fill="${g}">G</text>
    <rect x="94" y="134" width="12" height="12" transform="rotate(45 100 140)" fill="${g}"/></svg>`;
}

/* ============================================================
   4. CREATORS: state, avatar, eligibility
   ============================================================ */
function creator(id) {
  const base = findCreator(id);
  if (!base) return null;
  const s = creatorState[id] || {};
  return Object.assign({}, base, {
    coins: s.coins ?? base.coins,
    xp: s.xp ?? base.xp,
    questsDone: s.questsDone ?? base.questsDone,
    gear: Object.assign({}, base.gear, s.gear || {}),
    owned: s.owned || Object.values(base.gear).filter(Boolean)
  });
}
function saveCreator(id, patch) {
  creatorState[id] = Object.assign({}, creatorState[id] || {}, patch);
  store.set("creatorState", creatorState);
}
const me = () => viewAs.type === "creator" ? creator(viewAs.id) : null;

function avatarSVG(c, size = 64) {
  const a = c.avatar, g = c.gear || {};
  const cloak = GEAR.find(x => x.id === g.cloak);
  const uid = c.id + "-" + size + "-" + Math.random().toString(36).slice(2, 6);
  const hair = {
    short: `<path d="M33,44 Q33,25 50,25 Q67,25 67,44 Q61,33 50,33 Q39,33 33,44Z" fill="${a.hair}"/>`,
    long: `<path d="M32,62 L32,42 Q32,24 50,24 Q68,24 68,42 L68,62 L62,62 L62,40 Q56,33 50,33 Q44,33 38,40 L38,62Z" fill="${a.hair}"/>`,
    bun: `<circle cx="50" cy="22" r="7" fill="${a.hair}"/><path d="M33,44 Q33,26 50,26 Q67,26 67,44 Q61,34 50,34 Q39,34 33,44Z" fill="${a.hair}"/>`,
    curly: [30, 38, 46, 54, 62, 70].map((x, i) => `<circle cx="${x}" cy="${i % 2 ? 30 : 34}" r="7" fill="${a.hair}"/>`).join("")
  }[a.hairStyle] || "";
  const head = {
    "head-circlet": `<path d="M35,36 Q50,30 65,36" stroke="#cfd6dc" stroke-width="3" fill="none"/><circle cx="50" cy="32" r="2.5" fill="#7fb7e6"/>`,
    "head-crown": `<path d="M36,30 L40,18 L45,26 L50,15 L55,26 L60,18 L64,30Z" fill="#C99A2E" stroke="#8A6516" stroke-width="1"/>`,
    "head-hat": `<ellipse cx="50" cy="30" rx="24" ry="5" fill="#6b4a2b"/><rect x="38" y="16" width="24" height="14" rx="4" fill="#7d5a35"/>`
  }[g.head] || "";
  const badge = g.badge ? `<circle cx="61" cy="83" r="5" fill="#C99A2E" stroke="#fff" stroke-width="1.5"/>` : "";
  return `<svg class="avatar" width="${size}" height="${size}" viewBox="0 0 100 100" role="img" aria-label="${esc(c.name)}'s avatar">
    <clipPath id="clip-${uid}"><circle cx="50" cy="50" r="50"/></clipPath>
    <g clip-path="url(#clip-${uid})">
      <rect width="100" height="100" fill="#efe5d8"/>
      ${cloak ? `<path d="M18,104 L28,58 Q50,46 72,58 L82,104Z" fill="${cloak.color}"/>` : ""}
      <path d="M27,104 Q27,70 50,67 Q73,70 73,104Z" fill="${a.outfit}"/>
      <rect x="45" y="56" width="10" height="12" fill="${a.skin}"/>
      ${a.hairStyle === "long" ? hair : ""}
      <circle cx="50" cy="45" r="16" fill="${a.skin}"/>
      <circle cx="44" cy="46" r="1.8" fill="#221B1F"/><circle cx="56" cy="46" r="1.8" fill="#221B1F"/>
      <path d="M45,52 Q50,55 55,52" stroke="#221B1F" stroke-width="1.4" fill="none"/>
      ${a.hairStyle !== "long" ? hair : ""}
      ${head}${badge}
    </g></svg>`;
}
const bizMark = (b, cls = "") => `<span class="biz-mark ${cls}" aria-hidden="true">${esc((b.name || "?")[0])}</span>`;

function eligibility(c, q) {
  const checks = [];
  const cRank = rankOf(c.xp);
  checks.push({ label: `Rank ${q.minRank} or higher (yours: ${cRank})`, pass: rankIdx(cRank) >= rankIdx(q.minRank) });
  const mode = q.platformMode || "all";
  const results = q.platforms.map(req => {
    const acct = c.platforms[req.p];
    return { req, acct, followersOk: !!acct && acct.followers >= req.min, engOk: !!acct && acct.eng >= q.minEngagement };
  });
  const platOk = mode === "all" ? results.every(r => r.followersOk && r.engOk) : results.some(r => r.followersOk && r.engOk);
  results.forEach(r => {
    const name = PLATFORMS[r.req.p];
    checks.push({ label: `${name}: ${fmt(r.req.min)}+ verified followers` + (r.acct ? ` (yours: ${fmt(r.acct.followers)})` : " (not connected)"), pass: r.followersOk, soft: mode === "any" });
    checks.push({ label: `${name}: engagement in the ${ordinal(q.minEngagement)} percentile or higher for accounts your size` + (r.acct ? ` (yours: ${ordinal(r.acct.eng)})` : ""), pass: r.engOk, soft: mode === "any" });
  });
  if (mode === "any") checks.push({ label: "At least one listed platform meets both requirements", pass: platOk });
  checks.push({ label: `Content fits: ${q.niches.join(", ")}`, pass: q.niches.some(n => c.niches.includes(n)) });
  if (q.alcohol) {
    checks.push({ label: "Creator is 21+ (ID verified)", pass: !!c.age21 });
    checks.push({ label: `At least 70% of audience is 21+ (yours: ${c.audience21}%)`, pass: c.audience21 >= 70 });
  }
  return { checks, ok: checks.filter(x => !x.soft).every(x => x.pass) };
}
const everyone = () => CREATOR_POOL.concat(FEATURED_CREATORS);
const countQualified = q => everyone().filter(c => eligibility(c, q).ok).length;
const poolSize = () => everyone().length;

function paySummary(q) {
  const parts = [];
  if (q.pay.base) parts.push(money(q.pay.base));
  if (q.pay.bonus) parts.push(`+ up to ${money(q.pay.bonus.cap)} bonus`);
  return parts.join(" ") || "Bonus only";
}
const payModelLabel = m => ({ deliverable: "Per deliverable", result: "Per result", both: "Deliverable + performance bonus" }[m]);
const escrowFor = q => (q.pay.base + (q.pay.bonus ? q.pay.bonus.cap : 0)) * q.slots;

/* ============================================================
   5. PAGES
   ============================================================ */

/* ---------- Home: businesses first, creators second ---------- */
function pageHome() {
  const sample = QUESTS[0];
  const sb = bizOf(sample);
  return `
  <section class="hero">
    <div class="wrap hero-grid">
      <div class="hero-copy">
        <p class="eyebrow">For businesses and the creators they hire</p>
        <h1>Hire verified creators. <span class="accent">Pay only for approved work.</span></h1>
        <p class="lead">Post a content campaign in minutes. Every creator's social accounts are verified, every agreement is in writing, and payment is held until you approve the content.</p>
        <div class="cta-row">
          <a class="btn primary lg" href="#/plan" data-as-business>Plan your first quest</a>
          <a class="btn ghost lg" href="#creators">I'm a creator →</a>
        </div>
        <ul class="trust-row">
          <li>Verified accounts</li><li>Written agreements</li><li>Payment held until approval</li>
        </ul>
      </div>
      <div class="hero-card" aria-label="Sample quest">
        ${questCard(sample, true)}
        <p class="muted small center">Sample quest from ${esc(sb.name)} (fictional)</p>
      </div>
    </div>
  </section>

  <section class="wrap section">
    <h2 class="section-title">Why businesses trust it</h2>
    <div class="features">
      <div class="feature"><span class="f-ico" aria-hidden="true">✓</span><h3>Real creators, real reach</h3><p>Creators sign in to each social account to prove they own it. Engagement is compared with accounts of similar size, so bought followers stand out.</p></div>
      <div class="feature"><span class="f-ico" aria-hidden="true">✎</span><h3>Clear written terms</h3><p>Deliverables, an approval checklist, revision rounds, usage rights and how long posts stay live, agreed before work starts.</p></div>
      <div class="feature"><span class="f-ico" aria-hidden="true">$</span><h3>Payment held until approval</h3><p>You fund the campaign up front. Creators get paid when you approve, or automatically if you don't respond in 5 days.</p></div>
      <div class="feature"><span class="f-ico" aria-hidden="true">#</span><h3>See who qualifies first</h3><p>While you set requirements, a live count shows how many verified creators qualify, so you don't post a campaign nobody can take.</p></div>
    </div>
  </section>

  <section class="wrap section">
    <h2 class="section-title">How it works</h2>
    <ol class="how">
      <li><b>Plan</b><span>Set deliverables, requirements, pay and any product or store credit.</span></li>
      <li><b>Choose</b><span>Qualified creators apply. You accept the ones you want.</span></li>
      <li><b>Fund</b><span>Payment is held securely. The agreement is now sealed.</span></li>
      <li><b>Review</b><span>Approve a private draft before anything goes live.</span></li>
      <li><b>Publish</b><span>The post goes live, payment is released, and both sides rate each other.</span></li>
    </ol>
  </section>

  <section class="wrap section">
    <h2 class="section-title">Built for every kind of business</h2>
    <div class="verticals">${VERTICALS.map(v => `<span class="chip static">${esc(v)}</span>`).join("")}</div>
    <p class="muted small">Pilot region for this demo: Napa, Sonoma and Solano counties.</p>
  </section>

  <section class="creator-band" id="creators">
    <div class="wrap creator-grid">
      <div>
        <p class="eyebrow light">For creators</p>
        <h2>Join the guild. <span class="accent-light">Start at F. Rise to S.</span></h2>
        <p class="lead light">Take on paid quests from verified local businesses. Every quest you finish on time earns XP, Guild Coins and gear for your adventurer. Small accounts are welcome: you're measured against creators your size.</p>
        <div class="cta-row">
          <a class="btn gold lg" href="#/board" data-as-creator>Browse the Quest Board</a>
        </div>
        <ul class="creator-points">
          <li>Pay held before you start</li><li>Set revision rounds and a kill fee</li><li>You own your content</li>
        </ul>
      </div>
      <div class="ladder-card">
        <div class="avatar-row">${FEATURED_CREATORS.slice(0, 4).map(c => avatarSVG(creator(c.id), 72)).join("")}</div>
        <div class="ladder">
          ${RANKS.map(r => `<div class="rung">${rankBadge(r)}<b>${RANK_TITLES[r]}</b></div>`).join("")}
        </div>
      </div>
    </div>
  </section>

  <section class="wrap section">
    <h2 class="section-title">Plans for businesses</h2>
    ${plansGrid()}
  </section>

  <section class="wrap section final-cta">
    <h2>Ready to post your first quest?</h2>
    <div class="cta-row center"><a class="btn primary lg" href="#/plan" data-as-business>Plan a quest</a><a class="btn ghost lg" href="#/board" data-as-creator>Browse as a creator</a></div>
  </section>`;
}

/* ---------- Quest card ---------- */
function questCard(q, static_) {
  const b = bizOf(q);
  const c = me();
  let status = "";
  if (c && !static_) status = eligibility(c, q).ok ? `<span class="pill ok">You qualify</span>` : `<span class="pill no">Not yet</span>`;
  const tag = static_ ? "div" : "a";
  return `
  <${tag} class="quest-card" ${static_ ? "" : `href="#/quest/${q.id}"`}>
    <div class="qc-top"><span class="pill">${catLabel(q.category)}</span>${q.alcohol ? `<span class="pill age">21+</span>` : ""}${status}<span class="qc-rank">${rankBadge(q.minRank)}</span></div>
    <h3>${esc(q.title)}</h3>
    <p class="muted small">${esc(b.name)}${b.city ? " · " + esc(b.city) : ""}</p>
    <div class="qc-money"><span class="money">${q.pay.base ? money(q.pay.base) : "Bonus"}</span>${q.pay.bonus ? `<span class="pill">+ up to ${money(q.pay.bonus.cap)} bonus</span>` : ""}</div>
    ${q.loot && q.loot.item ? `<p class="loot">${esc(q.loot.item)} <span class="muted">(${money(q.loot.value)} value)</span></p>` : ""}
    <p class="qc-meta">${q.slots} slot${q.slots > 1 ? "s" : ""} · ${q.applicants || 0} applied · ${q.deadlineDays} days</p>
  </${tag}>`;
}

/* ---------- Quest Board ---------- */
function pageBoard(params) {
  const cat = params.get("cat") || "all";
  const rank = params.get("rank") || "all";
  const mine = params.get("mine") === "1";
  const c = me();
  let list = allQuests();
  if (cat !== "all") list = list.filter(q => q.category === cat);
  if (rank !== "all") list = list.filter(q => q.minRank === rank);
  if (mine && c) list = list.filter(q => eligibility(c, q).ok);
  const link = (k, v) => { const p = new URLSearchParams(params); p.set(k, v); return "#/board?" + p.toString(); };
  const qualifying = c ? allQuests().filter(q => eligibility(c, q).ok).length : 0;
  const greet = c
    ? `<p class="greet">Welcome back, adventurer ${esc(c.name.split(" ")[0])}. <b>${qualifying}</b> open quest${qualifying === 1 ? "" : "s"} match your rank.</p>`
    : `<p class="greet">Browse what creators see. <a href="#/plan">Plan a quest</a> to add yours.</p>`;
  return `
  <div class="wrap page">
    <div class="page-head"><h1>Quest Board</h1>${greet}</div>
    <div class="board-layout">
      <aside class="filters" aria-label="Filters">
        <div class="filter-group">
          <h2 class="filter-title">Category</h2>
          <div class="chips scroll-x">
            <a class="chip ${cat === "all" ? "on" : ""}" href="${link("cat", "all")}">All</a>
            ${Object.keys(CATEGORIES).map(k => `<a class="chip ${cat === k ? "on" : ""}" href="${link("cat", k)}">${CATEGORIES[k]}</a>`).join("")}
          </div>
        </div>
        <div class="filter-group">
          <h2 class="filter-title">Minimum rank</h2>
          <div class="chips scroll-x">
            <a class="chip ${rank === "all" ? "on" : ""}" href="${link("rank", "all")}">Any</a>
            ${RANKS.map(r => `<a class="chip ${rank === r ? "on" : ""}" href="${link("rank", r)}" aria-label="${r}-Rank">${r}</a>`).join("")}
          </div>
        </div>
        ${c ? `<a class="chip toggle ${mine ? "on" : ""}" href="${link("mine", mine ? "0" : "1")}">${mine ? "✓ " : ""}Only quests I qualify for</a>` : ""}
      </aside>
      <div class="grid">${list.map(q => questCard(q)).join("") || `<p class="muted">No quests match these filters.</p>`}</div>
    </div>
  </div>`;
}

/* ---------- Quest detail ---------- */
function pageQuest(id) {
  const q = findQuest(id);
  if (!q) return notFound();
  const b = bizOf(q);
  const c = me();
  const t = c && trackers[q.id + ":" + c.id];
  let side;
  if (c) {
    const e = eligibility(c, q);
    side = `
    <div class="card">
      <h2>Can ${esc(c.name.split(" ")[0])} take this quest?</h2>
      <ul class="checks">${e.checks.map(x => `<li class="${x.pass ? "pass" : "fail"}${x.soft ? " soft" : ""}"><span class="sr">${x.pass ? "Met:" : "Not met:"}</span>${esc(x.label)}</li>`).join("")}</ul>
      ${t ? `<a class="btn primary block" href="#/tracker/${q.id}">Open quest tracker</a>`
          : e.ok ? `<button class="btn primary block" data-apply="${q.id}">Accept this quest</button>`
                 : `<p class="muted small">Not eligible yet. Lower-rank quests earn XP toward this one.</p>`}
    </div>`;
  } else {
    side = `
    <div class="card">
      <h2>Who qualifies</h2>
      <p class="big-number">${countQualified(q)}<small> of ${poolSize()} demo creators</small></p>
      <p class="muted small">Businesses see this live while planning a quest.</p>
    </div>`;
  }
  return `
  <div class="wrap page">
    <a class="back" href="#/board">← Quest Board</a>
    <div class="detail">
      <div>
        <div class="qc-top">${rankBadge(q.minRank, "lg")}<span class="pill">${catLabel(q.category)}</span>${q.alcohol ? `<span class="pill age">21+ only</span>` : ""}</div>
        <h1 class="detail-title">${esc(q.title)}</h1>
        <p class="byline">${b.id ? `<a href="#/business/${b.id}">${esc(b.name)}</a>` : esc(b.name)}${b.city ? " · " + esc(b.city) : ""} ${(b.verified || []).length ? `<span class="pill ok">Verified business</span>` : ""}</p>

        <div class="card">
          <h2>Deliverables</h2>
          <ul class="plain-list">${q.deliverables.map(d => `<li>${esc(d)}</li>`).join("")}</ul>
          <h3>Approval checklist</h3>
          <p class="muted small">A draft can only be rejected by pointing to an item on this list.</p>
          <ul class="ticks">${q.checklist.map(d => `<li>${esc(d)}</li>`).join("")}</ul>
        </div>

        <div class="card">
          <h2>Payment ${aka("Bounty")}</h2>
          <dl class="facts">
            <dt>Pay model</dt><dd>${payModelLabel(q.pay.model)}</dd>
            <dt>Base payment</dt><dd>${q.pay.base ? money(q.pay.base) + " per creator" : "None (bonus only)"}</dd>
            ${q.pay.bonus ? `<dt>Performance bonus</dt><dd>${money(q.pay.bonus.perUnit)} each for ${esc(q.pay.bonus.kind)}, up to ${money(q.pay.bonus.cap)}. Funded up front; any unearned amount is refunded after the tracking window.</dd>` : ""}
            ${q.loot && q.loot.item ? `<dt>Product or store credit ${aka("Loot")}</dt><dd>${esc(q.loot.item)}. Retail value ${money(q.loot.value)}, which counts as taxable income.</dd>` : ""}
            <dt>Held until approval</dt><dd>${money(escrowFor(q))} for ${q.slots} slot${q.slots > 1 ? "s" : ""}</dd>
          </dl>
        </div>

        <div class="card">
          <h2>Agreement terms</h2>
          <dl class="facts">
            <dt>Usage rights</dt><dd>${USAGE_RIGHTS[q.usage]}</dd>
            <dt>Stays live</dt><dd>At least ${q.liveDays} days</dd>
            <dt>Revisions</dt><dd>${q.revisions} round${q.revisions > 1 ? "s" : ""} included</dd>
            <dt>Deadline</dt><dd>${q.deadlineDays} days after acceptance</dd>
            <dt>No response</dt><dd>Draft approves automatically after 5 days</dd>
            <dt>Kill fee</dt><dd>30% if rejected after all revisions; the creator keeps the content</dd>
            <dt>Ownership</dt><dd>The creator owns the content. Removal requests need notice and a reason; if the creator broke no rule, they keep their pay.</dd>
          </dl>
        </div>
      </div>
      <aside class="side">${side}</aside>
    </div>
  </div>`;
}

/* ---------- Creator profile ---------- */
function pageCreator(id) {
  const c = creator(id);
  if (!c) return notFound();
  const r = rankOf(c.xp);
  const next = RANKS[rankIdx(r) + 1];
  const pct = next ? Math.round((c.xp - RANK_XP[r]) / (RANK_XP[next] - RANK_XP[r]) * 100) : 100;
  const isMe = viewAs.type === "creator" && viewAs.id === id;
  const armory = isMe ? `
    <div class="card">
      <div class="card-head"><h2>Armory</h2><span class="coins">${c.coins} Guild Coins</span></div>
      <p class="muted small">Coins are earned from quests. They have no cash value and can't be bought, sold or traded.</p>
      <div class="gear-grid">
        ${GEAR.map(g => {
          const owned = c.owned.includes(g.id), equipped = c.gear[g.slot] === g.id;
          const action = equipped ? `<button class="btn small" data-unequip="${g.slot}">Remove</button>`
            : owned ? `<button class="btn small" data-equip="${g.id}">Equip</button>`
            : `<button class="btn small" data-buy="${g.id}" ${c.coins < g.cost ? "disabled" : ""}>${g.cost} coins</button>`;
          return `<div class="gear ${equipped ? "on" : ""}"><b>${g.name}</b><small>${g.slot}${equipped ? " · equipped" : ""}</small>${action}</div>`;
        }).join("")}
      </div>
    </div>` : "";
  return `
  <div class="wrap page">
    <div class="profile-layout">
      <aside class="card profile-card">
        ${avatarSVG(c, 140)}
        <p class="eyebrow">${isMe ? "Your adventurer" : "Adventurer"}</p>
        <h1>${esc(c.name)}</h1>
        <p class="muted">${esc(c.handle)} · ${esc(c.city)}</p>
        <div class="rank-line">${rankBadge(r, "lg")}<div><b>${r}-Rank ${RANK_TITLES[r]}</b>${c.officer ? `<span class="pill officer">Officer</span>` : ""}</div></div>
        <div class="xpbar" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100" aria-label="Progress to next rank"><span style="width:${pct}%"></span></div>
        <p class="small muted">${fmt(c.xp)} XP${next ? ` · ${fmt(RANK_XP[next] - c.xp)} XP to ${next}-Rank` : " · Highest rank"}</p>
        <div class="chips wrap-chips">${c.niches.map(n => `<span class="chip static">${n}</span>`).join("")}</div>
      </aside>
      <div>
        <div class="stats">
          <div class="stat"><b>${c.questsDone}</b><small>Quests completed</small></div>
          <div class="stat"><b>${c.onTime}%</b><small>On time</small></div>
          <div class="stat"><b>${c.rating.toFixed(1)}</b><small>Business rating</small></div>
          <div class="stat"><b>${c.audience21}%</b><small>Audience 21+</small></div>
        </div>
        <div class="card">
          <h2>Verified accounts</h2>
          <ul class="accounts">
            ${Object.entries(c.platforms).map(([p, a]) => `
              <li><b>${PLATFORMS[p]}</b><span class="pill ok">Ownership verified</span>
              <span>${fmt(a.followers)} followers</span>
              <span class="muted">Engagement: ${ordinal(a.eng)} percentile for its size</span></li>`).join("")}
          </ul>
          <p class="muted small">${c.age21 ? "Age 21+ verified." : "Under 21: alcohol quests are hidden."} Engagement is compared with accounts of similar size on the same platform.</p>
        </div>
        ${armory}
      </div>
    </div>
  </div>`;
}

/* ---------- Business profile ---------- */
function pageBusiness(id) {
  const b = findBiz(id);
  if (!b) return notFound();
  const qs = allQuests().filter(q => q.businessId === id);
  const isMe = isBiz() && viewAs.id === id;
  return `
  <div class="wrap page">
    <div class="card biz-head">
      ${bizMark(b, "xl")}
      <div>
        <p class="eyebrow">${isMe ? "Your business profile" : "Business"}</p>
        <h1>${esc(b.name)}</h1>
        <p class="muted">${catLabel(b.category)} · ${esc(b.city)} · ${esc(b.plan)} plan</p>
        <p>${esc(b.about)}</p>
        <div class="chips wrap-chips">${b.verified.map(v => `<span class="pill ok">✓ ${esc(v)}</span>`).join("")}</div>
      </div>
      ${isMe ? `<a class="btn primary" href="#/plan">+ Plan a quest</a>` : ""}
    </div>
    <div class="stats two">
      <div class="stat"><b>${b.rating.toFixed(1)}</b><small>Creator rating</small></div>
      <div class="stat"><b>${b.questsPosted}</b><small>Quests posted</small></div>
    </div>
    <h2 class="section-title">Open quests</h2>
    <div class="grid">${qs.map(q => questCard(q)).join("") || `<p class="muted">No open quests.</p>`}</div>
  </div>`;
}

/* ---------- Creators roster ---------- */
function pageCreators() {
  return `
  <div class="wrap page">
    <div class="page-head"><h1>Creators</h1><p class="greet">Sample verified creators. In the full app, businesses see who qualifies for each quest.</p></div>
    <div class="grid">${FEATURED_CREATORS.map(base => {
      const c = creator(base.id), r = rankOf(c.xp);
      return `<a class="roster-card" href="#/creator/${c.id}">${avatarSVG(c, 64)}
        <div><h3>${esc(c.name)}</h3><p class="muted small">${esc(c.handle)} · ${esc(c.city)}</p>
        <p class="small">${rankBadge(r)} ${RANK_TITLES[r]} · ${c.questsDone} quests · ${c.rating.toFixed(1)}★</p></div></a>`;
    }).join("")}</div>
  </div>`;
}

/* ---------- Plan a quest (businesses only) ---------- */
function pagePlan() {
  if (!isBiz()) return `
    <div class="wrap page narrow"><div class="card center">
      <h1>Planning quests is for businesses</h1>
      <p>You're viewing as a creator. Switch to a business to plan a quest.</p>
      <button class="btn primary" data-switch="business:b1">View as a sample business</button>
    </div></div>`;
  const biz = findBiz(viewAs.id);
  return `
  <div class="wrap page">
    <div class="page-head"><h1>Plan a quest</h1><p class="greet">Posting as <b>${esc(biz.name)}</b>. Plain-language terms; creators see the quest version.</p></div>
    <div class="live-mini" id="liveMini" aria-hidden="true"></div>
    <div class="detail">
      <form id="planForm" class="card form" novalidate>
        <h2><span class="step">1</span> The quest</h2>
        <label>Title <input name="title" required value="Weekend Tasting Feature"></label>
        <label>Category <select name="category">${Object.entries(CATEGORIES).map(([k, v]) => `<option value="${k}">${v}</option>`).join("")}</select></label>
        <label class="inline"><input type="checkbox" name="alcohol" checked> Involves alcohol (21+ creators, mostly 21+ audience)</label>

        <h2><span class="step">2</span> Who can take it</h2>
        <label>Minimum creator rank <select name="minRank">${RANKS.map(r => `<option value="${r}" ${r === "D" ? "selected" : ""}>${r}-Rank ${RANK_TITLES[r]}</option>`).join("")}</select></label>
        <fieldset>
          <legend>Platforms and minimum followers</legend>
          ${Object.entries(PLATFORMS).map(([k, v]) => `
            <div class="plat-row"><label class="inline"><input type="checkbox" name="plat_${k}" ${k === "instagram" ? "checked" : ""}> ${v}</label>
            <input type="number" inputmode="numeric" name="min_${k}" value="${k === "instagram" ? 3000 : 1000}" min="0" step="100" aria-label="${v} minimum followers"></div>`).join("")}
          <label>Creators need <select name="platformMode"><option value="all">all checked platforms</option><option value="any">any one of them</option></select></label>
        </fieldset>
        <label>Minimum engagement, compared with similar-size accounts: <output id="engOut">40th</output> percentile
          <input type="range" name="minEngagement" min="0" max="90" step="5" value="40"></label>
        <fieldset>
          <legend>Content fit</legend>
          <div class="checkrow">${["food", "wine", "lifestyle", "travel", "outdoors", "wellness", "luxury"].map(n => `<label class="inline"><input type="checkbox" name="niche" value="${n}" ${["wine", "lifestyle"].includes(n) ? "checked" : ""}> ${n}</label>`).join("")}</div>
        </fieldset>

        <h2><span class="step">3</span> Deliverables and approval</h2>
        <label>Deliverables (one per line)<textarea name="deliverables" rows="3">1 Instagram Reel (30–60s)
3 story frames on visit day</textarea></label>
        <label>Approval checklist (one per line)<textarea name="checklist" rows="4">Show the tasting room
Say the business name in the first 5 seconds
#ad or Paid Partnership label</textarea></label>
        <div class="row3">
          <label>Revision rounds <input type="number" inputmode="numeric" name="revisions" value="2" min="0" max="5"></label>
          <label>Days to deliver <input type="number" inputmode="numeric" name="deadlineDays" value="21" min="3"></label>
          <label>Creator slots <input type="number" inputmode="numeric" name="slots" value="3" min="1" max="50"></label>
        </div>
        <label>Usage rights <select name="usage">${Object.entries(USAGE_RIGHTS).map(([k, v]) => `<option value="${k}" ${k === "repost90" ? "selected" : ""}>${v}</option>`).join("")}</select></label>
        <label>Post must stay live (days) <input type="number" inputmode="numeric" name="liveDays" value="60" min="7"></label>

        <h2><span class="step">4</span> Payment ${aka("Bounty")}</h2>
        <div class="checkrow" role="radiogroup" aria-label="Pay model">
          <label class="inline"><input type="radio" name="model" value="deliverable"> Per deliverable</label>
          <label class="inline"><input type="radio" name="model" value="result"> Per result</label>
          <label class="inline"><input type="radio" name="model" value="both" checked> Both</label>
        </div>
        <label>Base payment per creator ($) <input type="number" inputmode="numeric" name="base" value="200" min="0" step="25"></label>
        <div class="row3">
          <label>Performance bonus for <input name="bonusKind" value="Sales (unique code)"></label>
          <label>$ per result <input type="number" inputmode="numeric" name="perUnit" value="20" min="0"></label>
          <label>Bonus cap per creator ($) <input type="number" inputmode="numeric" name="cap" value="200" min="0" step="25"></label>
        </div>
        <div class="row3">
          <label>Product or store credit ${aka("Loot")} <input name="lootItem" value="Tasting for two"></label>
          <label>Retail value ($) <input type="number" inputmode="numeric" name="lootValue" value="80" min="0"></label>
        </div>
        <button class="btn primary lg" type="submit">Post quest (demo)</button>
      </form>
      <aside class="side"><div class="card sticky" id="livePanel"></div></aside>
    </div>
  </div>`;
}

function readForm(form) {
  const f = new FormData(form);
  const platforms = Object.keys(PLATFORMS).filter(k => f.get("plat_" + k)).map(k => ({ p: k, min: +f.get("min_" + k) || 0 }));
  const model = f.get("model");
  const lines = s => String(s || "").split("\n").map(x => x.trim()).filter(Boolean);
  return {
    title: String(f.get("title") || "").trim() || "Untitled quest",
    category: f.get("category"), alcohol: !!f.get("alcohol"), minRank: f.get("minRank"),
    platforms, platformMode: f.get("platformMode"), minEngagement: +f.get("minEngagement"),
    niches: f.getAll("niche"), deliverables: lines(f.get("deliverables")), checklist: lines(f.get("checklist")),
    revisions: +f.get("revisions"), deadlineDays: +f.get("deadlineDays"), slots: Math.max(1, +f.get("slots") || 1),
    usage: f.get("usage"), liveDays: +f.get("liveDays"),
    pay: {
      model,
      base: model === "result" ? 0 : +f.get("base") || 0,
      bonus: model === "deliverable" ? null : { kind: f.get("bonusKind") || "Results", perUnit: +f.get("perUnit") || 0, cap: +f.get("cap") || 0 }
    },
    loot: { item: f.get("lootItem"), value: +f.get("lootValue") || 0 }
  };
}

function updateLivePanel() {
  const form = $("#planForm");
  if (!form) return;
  const q = readForm(form);
  $("#engOut").textContent = ordinal(q.minEngagement);
  const warnings = [];
  if (!q.platforms.length) warnings.push("Pick at least one platform.");
  if (!q.niches.length) warnings.push("Pick at least one content fit.");
  if (!q.checklist.length) warnings.push("Add a checklist item so approval is clear for both sides.");
  if (!q.checklist.some(x => /#ad|paid partnership/i.test(x))) warnings.push("Add an #ad or Paid Partnership item. Disclosure is required for sponsored posts.");
  const n = q.platforms.length && q.niches.length ? countQualified(q) : 0;
  if (n === 0) warnings.push("No creators qualify. Lower the rank, followers or engagement requirement.");
  else if (n < q.slots) warnings.push(`Only ${n} creator${n > 1 ? "s" : ""} qualify for ${q.slots} slots. Consider loosening requirements.`);
  const floor = PAY_FLOOR[q.minRank];
  if (q.pay.base + (q.loot.value || 0) < floor) warnings.push(`${q.minRank}-Rank quests usually offer at least ${money(floor)} in base payment plus product (example floor). Strict requirements with low pay attract few applicants.`);
  const tone = n === 0 ? "bad" : n < q.slots * 3 ? "warn" : "good";
  $("#livePanel").innerHTML = `
    <h2>Live check</h2>
    <p class="big-number ${tone}">${n}<small> of ${poolSize()} demo creators qualify</small></p>
    <dl class="facts compact">
      <dt>You'd fund now</dt><dd><b>${money(escrowFor(q))}</b><br><small class="muted">base${q.pay.bonus ? " + bonus cap" : ""} × ${q.slots} slots, held until approval</small></dd>
      ${q.loot.item ? `<dt>Product you provide</dt><dd>${esc(q.loot.item)} × ${q.slots} (${money(q.loot.value)} each)</dd>` : ""}
    </dl>
    ${warnings.length ? `<ul class="warnings">${warnings.map(w => `<li>${esc(w)}</li>`).join("")}</ul>` : `<p class="pill ok">Looks balanced</p>`}`;
  $("#liveMini").innerHTML = `<span class="lm-num ${tone}">${n}</span> qualify · <b>${money(escrowFor(q))}</b> to fund${warnings.length ? ` · <span class="lm-warn">${warnings.length} tip${warnings.length > 1 ? "s" : ""}</span>` : ""}`;
}

/* ---------- Quest tracker ---------- */
const STEPS = [["Applied", ""], ["Accepted", ""], ["Signed and funded", "Sealed"], ["Draft in review", ""], ["Approved", ""], ["Live", ""], ["Paid", ""]];

function pageTracker(qid) {
  const q = findQuest(qid);
  const c = me();
  if (!q) return notFound();
  const back = `<a class="back" href="#/quest/${qid}">← ${esc(q.title)}</a>`;
  if (!c) return `<div class="wrap page narrow">${back}<div class="card"><p>Switch “Viewing as” to a creator to follow a quest from their side.</p></div></div>`;
  const key = q.id + ":" + c.id;
  const t = trackers[key];
  if (!t) return `<div class="wrap page narrow">${back}<div class="card"><p>${esc(c.name)} hasn't accepted this quest yet.</p></div></div>`;
  const step = t.step;
  const btn = (act, label, who, cls = "") => `<button class="btn ${cls}" data-act="${act}">${label} <small>(as ${who})</small></button>`;
  let actions = "";
  if (!t.killed) {
    if (step === 0) actions = btn("accept", "Accept creator", "business", "primary");
    else if (step === 1) actions = btn("fund", `Sign and fund ${money(q.pay.base + (q.pay.bonus ? q.pay.bonus.cap : 0))}`, "business", "primary");
    else if (step === 2) actions = btn("draft", "Submit private draft", "creator", "primary");
    else if (step === 3) actions = btn("approve", "Approve draft", "business", "primary") +
      (t.revisionsUsed < q.revisions ? btn("revise", `Request revision (${q.revisions - t.revisionsUsed} left)`, "business")
                                     : btn("kill", "Reject (kill fee applies)", "business", "danger"));
    else if (step === 4) actions = btn("post", "Mark as posted", "creator", "primary");
    else if (step === 5) actions = btn("pay", "Release payment", "platform", "primary");
  }
  return `
  <div class="wrap page narrow">
    ${back}
    <h1>Quest tracker</h1>
    <p class="muted">${esc(c.name)} × ${esc(bizOf(q).name)}</p>
    <ol class="tracker">${STEPS.map(([s, f], i) => `<li class="${t.killed ? (i <= step ? "done" : "") : i < step ? "done" : i === step ? "now" : ""}" ${i === step && !t.killed ? 'aria-current="step"' : ""}>${s}${f ? aka(f) : ""}</li>`).join("")}</ol>
    ${t.killed ? `<div class="card notice">Rejected after all revision rounds. Kill fee of ${money(Math.round(q.pay.base * 0.3))} paid to the creator. The creator keeps the content; the business may not use it.</div>` : ""}
    ${step === 3 && !t.killed ? `<p class="muted small">If the business doesn't respond within 5 days, the draft is approved automatically. Rejections must cite a checklist item.</p>` : ""}
    <div class="actions">${actions}</div>
    <div class="card"><h2>Activity</h2><ul class="log">${t.log.slice().reverse().map(l => `<li>${esc(l)}</li>`).join("")}</ul></div>
    <button class="btn small ghost" data-act="reset">Reset this demo quest</button>
  </div>`;
}

function trackerAction(qid, act) {
  const q = findQuest(qid), c = me();
  const key = q.id + ":" + c.id;
  const t = trackers[key];
  const b = bizOf(q).name, first = c.name.split(" ")[0];
  const steps = {
    accept: () => { t.step = 1; t.log.push(`${b} accepted ${first}.`); },
    fund: () => { t.step = 2; t.log.push(`${b} signed and funded the agreement. Sealed. ${first} can start.`); },
    draft: () => { t.step = 3; t.log.push(`${first} submitted a private draft.`); },
    revise: () => { t.revisionsUsed++; t.step = 2; t.log.push(`${b} requested revision ${t.revisionsUsed} of ${q.revisions}, citing a checklist item.`); },
    approve: () => { t.step = 4; t.log.push(`${b} approved the draft.`); },
    kill: () => { t.killed = true; t.log.push(`${b} rejected after all revisions. Kill fee paid; creator keeps the content.`); },
    post: () => { t.step = 5; t.log.push(`${first} posted. It must stay live ${q.liveDays} days.`); },
    pay: () => {
      t.step = 6;
      const xp = 40 + rankIdx(q.minRank) * 40, coins = 10 + rankIdx(q.minRank) * 15;
      t.log.push(`Payment of ${money(q.pay.base)} released. ${first} earned ${xp} XP and ${coins} Guild Coins.`);
      const cur = creator(c.id);
      const before = rankOf(cur.xp);
      saveCreator(c.id, { xp: cur.xp + xp, coins: cur.coins + coins, questsDone: cur.questsDone + 1 });
      const after = rankOf(cur.xp + xp);
      toast(after !== before ? `Rank up! ${first} is now ${after}-Rank ${RANK_TITLES[after]}.` : `+${xp} XP · +${coins} Guild Coins`);
      fillViewAs();
    },
    reset: () => { delete trackers[key]; }
  };
  steps[act]();
  store.set("trackers", trackers);
  if (act === "reset") location.hash = "#/quest/" + qid; else render(true);
}

/* ---------- Plans ---------- */
function plansGrid() {
  const plans = [
    { name: "Plus", price: "Price TBD", items: ["Verified business profile", "Up to 2 open quests", "Per-deliverable payment", "Email support"] },
    { name: "Pro", price: "Price TBD", items: ["Everything in Plus", "Up to 10 open quests", "Performance bonuses with unique codes", "Usage-rights add-ons", "Quest templates"], featured: true },
    { name: "Enterprise", price: "Custom pricing", items: ["Everything in Pro", "Unlimited quests", "Multiple locations and team seats", "Priority dispute review", "Dedicated support"] }
  ];
  return `<div class="plans">${plans.map(p => `
    <div class="plan ${p.featured ? "featured" : ""}">
      ${p.featured ? `<span class="plan-flag">Most popular (expected)</span>` : ""}
      <h3>${p.name}</h3>
      <p class="price">${p.price}</p>
      <ul class="ticks">${p.items.map(x => `<li>${x}</li>`).join("")}</ul>
      <a class="btn ${p.featured ? "primary" : ""} block" href="${p.name === "Enterprise" ? "#/guide" : "#/plan"}">${p.name === "Enterprise" ? "Contact us" : "Start with " + p.name}</a>
    </div>`).join("")}</div>
    <p class="muted small">Features and prices are drafts for feedback.</p>`;
}
const pagePlans = () => `<div class="wrap page"><div class="page-head"><h1>Plans for businesses</h1><p class="greet">Creators always join free.</p></div>${plansGrid()}</div>`;

/* ---------- Guide ---------- */
function pageGuide() {
  return `
  <div class="wrap page narrow">
    <div class="page-head"><h1>Guide</h1><p class="greet">Draft help pages for businesses and creators.</p></div>
    <div class="card">
      <h2>For businesses</h2>
      <h3>Verification</h3><p>Verify your business registration and the owner's identity. Alcohol businesses also verify their license.</p>
      <h3>Planning a quest</h3><p>The form shows how many creators qualify while you set requirements, and warns you if pay is low for the rank you ask for.</p>
      <h3>Approvals and disputes</h3><p>You approve a private draft before it goes live. Rejections must cite your checklist. Drafts approve automatically after 5 days without a reply. Unresolved disputes go to the platform.</p>
      <h3>Performance bonuses</h3><p>Each creator gets a unique code or link. The bonus is funded up front with a cap, and any unearned amount is refunded after the tracking window.</p>
    </div>
    <div class="card">
      <h2>For creators ${aka("Adventurers")}</h2>
      <h3>Ranks</h3><p>Everyone starts at F-Rank Recruit and earns XP by finishing quests on time with good ratings: F Recruit, E Apprentice, D Journeyman, C Adept, B Veteran, A Champion, S Laureate. B-Rank and above can opt in to become Officers, who mentor newer creators.</p>
      <h3>Verification</h3><p>Connect each social account by signing in to it, which proves you own it. Alcohol quests also need an ID check confirming you're 21+, and audience data showing most of your audience is 21+.</p>
      <h3>Getting paid</h3><p>Payment is held before you start. If a business rejects your work after all revision rounds, you get a kill fee and keep your content. Product or store credit counts as income at its retail value.</p>
      <h3>Guild Coins and gear</h3><p>Coins come from finished quests and buy cosmetic gear for your avatar. They have no cash value.</p>
      <h3>Disclosure</h3><p>Every sponsored post must be clearly labelled (#ad or the platform's Paid Partnership tag).</p>
    </div>
    <div class="card">
      <h2>House rules (draft)</h2>
      <p>Not allowed: illegal products, weapons, tobacco and vapes, cannabis/THC/CBD, prescription drugs, adult content, gambling, crypto tokens and "get rich" programs, high-risk lending, counterfeits, fake engagement, hate content and political campaign ads. Extra review: alcohol, supplements, personal finance, dating and telehealth. All members must be 18+.</p>
    </div>
    <div class="card">
      <h2>Accessibility</h2>
      <p>Use the accessibility button (bottom left) to change text size, turn on high contrast, underline links, add text spacing or reduce motion. The site also works with keyboard navigation and screen readers. Rank badges always show their letter, so colour is never the only cue.</p>
    </div>
  </div>`;
}

const notFound = () => `<div class="wrap page narrow"><div class="card"><h1>Not found</h1><p><a href="#/board">Back to the Quest Board</a></p></div></div>`;

/* ============================================================
   6. CHROME: viewing-as switcher, profile buttons, plus buttons
   ============================================================ */
function fillViewAs() {
  const html =
    `<optgroup label="Businesses">${BUSINESSES.map(b => `<option value="business:${b.id}">${esc(b.name)}</option>`).join("")}</optgroup>` +
    `<optgroup label="Creators (adventurers)">${FEATURED_CREATORS.map(c => `<option value="creator:${c.id}">${esc(c.name)} · ${rankOf(creator(c.id).xp)}-Rank</option>`).join("")}</optgroup>`;
  $$(".viewas-select").forEach(sel => { sel.innerHTML = html; sel.value = viewAs.type + ":" + viewAs.id; });
  const face = isBiz() ? bizMark(findBiz(viewAs.id)) : avatarSVG(creator(viewAs.id), 40);
  $$(".profile-face").forEach(el => { el.innerHTML = face; });
  document.body.classList.toggle("is-biz", isBiz());
}
function switchView(value, silent) {
  const [type, id] = value.split(":");
  viewAs = { type, id };
  store.set("viewas", viewAs);
  fillViewAs();
  if (!silent) toast(`Now viewing as ${type === "business" ? findBiz(id).name : creator(id).name}`);
}

/* ============================================================
   7. ROUTER
   ============================================================ */
let lastPath = null;
function render(keepScroll) {
  const [path, query] = (location.hash.slice(1) || "/").split("?");
  const params = new URLSearchParams(query || "");
  const parts = path.split("/").filter(Boolean);
  if (parts[0] === "me") { location.replace(isBiz() ? `#/business/${viewAs.id}` : `#/creator/${viewAs.id}`); return; }
  const pages = {
    undefined: pageHome, board: () => pageBoard(params), quest: () => pageQuest(parts[1]),
    creator: () => pageCreator(parts[1]), business: () => pageBusiness(parts[1]), creators: pageCreators,
    plan: pagePlan, tracker: () => pageTracker(parts[1]), plans: pagePlans, guide: pageGuide
  };
  const html = (pages[parts[0]] || notFound)();
  $("#app").innerHTML = html;
  const section = "#/" + (parts[0] || "");
  $$(".nav-desktop a, .menu-panel a").forEach(a => {
    const on = a.getAttribute("href") === section || (section === "#/" && a.getAttribute("href") === "#/");
    a.classList.toggle("on", on);
    if (on) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
  });
  document.title = (parts[0] ? (parts[0][0].toUpperCase() + parts[0].slice(1)) + " · " : "") + "Guildpost (working name) · Demo v0.02";

  if (parts[0] === "plan" && isBiz()) {
    const form = $("#planForm");
    form.addEventListener("input", updateLivePanel);
    form.addEventListener("change", e => {
      if (e.target.name === "category") form.alcohol.checked = e.target.value === "wine";
      updateLivePanel();
    });
    form.addEventListener("submit", e => {
      e.preventDefault();
      const q = readForm(form);
      q.id = "u" + Date.now();
      q.businessId = viewAs.id;
      q.businessName = findBiz(viewAs.id).name;
      q.applicants = 0;
      postedQuests.push(q);
      store.set("posted", postedQuests);
      toast("Quest posted to the board (demo)");
      location.hash = "#/quest/" + q.id;
    });
    updateLivePanel();
  }
  const changedPage = path !== lastPath;
  lastPath = path;
  if (!keepScroll && changedPage) {
    window.scrollTo(0, 0);
    if (parts[0]) $("#app").focus({ preventScroll: true });
  }
}

/* ============================================================
   8. FLOATING BUTTONS, MENU, PANELS
   ============================================================ */
const menuBtn = $("#menuBtn"), menuPanel = $("#menuPanel");
const a11yBtn = $("#a11yBtn"), a11yPanel = $("#a11yPanel");
const cookiePanel = $("#cookiePanel");

function setMenu(open) {
  menuPanel.hidden = !open;
  menuBtn.setAttribute("aria-expanded", open);
  menuBtn.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  document.body.classList.toggle("menu-open", open);
  if (open) { setA11y(false); menuPanel.querySelector("a").focus(); }
}
function setA11y(open) {
  a11yPanel.hidden = !open;
  a11yBtn.setAttribute("aria-expanded", open);
  if (open) { setMenu(false); a11yPanel.querySelector("button[data-ts]").focus(); }
}
function setCookies(open) {
  cookiePanel.hidden = !open;
  document.body.classList.toggle("cookie-open", open);
  if (open) {
    $$("[data-consent]").forEach(b => b.setAttribute("aria-pressed", b.dataset.consent === consent));
    requestAnimationFrame(() => document.documentElement.style.setProperty("--cookie-h", cookiePanel.offsetHeight + "px"));
  } else {
    document.documentElement.style.setProperty("--cookie-h", "0px");
  }
}

function applyA11y() {
  const root = document.documentElement;
  root.style.fontSize = (a11y.ts * 100) + "%";
  ["hc", "ul", "sp", "rm"].forEach(k => root.classList.toggle("a11y-" + k, !!a11y[k]));
  $$("[data-ts]").forEach(b => b.setAttribute("aria-pressed", String(+b.dataset.ts === a11y.ts)));
  $$("[data-a11y]").forEach(i => { i.checked = !!a11y[i.dataset.a11y]; });
}
function saveA11y() { store.set("a11y", a11y); applyA11y(); }

menuBtn.addEventListener("click", () => setMenu(menuPanel.hidden));
a11yBtn.addEventListener("click", () => setA11y(a11yPanel.hidden));
$("#topBtn").addEventListener("click", () => {
  window.scrollTo({ top: 0, behavior: a11y.rm || matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  $(".logo").focus({ preventScroll: true });
});
$$("[data-ts]").forEach(b => b.addEventListener("click", () => { a11y.ts = +b.dataset.ts; saveA11y(); }));
$$("[data-a11y]").forEach(i => i.addEventListener("change", () => { a11y[i.dataset.a11y] = i.checked; saveA11y(); }));
$("#a11yReset").addEventListener("click", () => { a11y = { ts: 1, hc: false, ul: false, sp: false, rm: false }; saveA11y(); });
$$("[data-consent]").forEach(b => b.addEventListener("click", () => {
  setConsent(b.dataset.consent);
  setCookies(false);
  toast({ all: "Saved: all demo storage allowed", necessary: "Saved: necessary storage only", none: "Nothing will be stored" }[b.dataset.consent]);
}));
$$(".viewas-select").forEach(sel => sel.addEventListener("change", () => { switchView(sel.value); setMenu(false); render(); }));

document.addEventListener("click", e => {
  // close menu / a11y panel when clicking outside
  if (!menuPanel.hidden && !e.target.closest("#menuPanel, #menuBtn")) setMenu(false);
  if (!a11yPanel.hidden && !e.target.closest("#a11yPanel, #a11yBtn")) setA11y(false);
  if (e.target.closest("#menuPanel a")) setMenu(false);

  const el = e.target.closest("[data-open],[data-close],[data-apply],[data-act],[data-buy],[data-equip],[data-unequip],[data-switch],[data-as-business],[data-as-creator]");
  if (!el) return;
  if (el.dataset.open === "cookies") setCookies(true);
  else if (el.dataset.open === "a11y") setA11y(true);
  else if (el.dataset.close === "a11y") { setA11y(false); a11yBtn.focus(); }
  else if (el.hasAttribute("data-as-business") && !isBiz()) switchView("business:b1");
  else if (el.hasAttribute("data-as-creator") && isBiz()) switchView("creator:c1");
  else if (el.dataset.switch) { switchView(el.dataset.switch); render(); }
  else if (el.dataset.apply) {
    const c = me();
    trackers[el.dataset.apply + ":" + c.id] = { step: 0, revisionsUsed: 0, log: [`${c.name.split(" ")[0]} accepted the quest and applied.`] };
    store.set("trackers", trackers);
    location.hash = "#/tracker/" + el.dataset.apply;
  } else if (el.dataset.act) trackerAction(location.hash.split("/")[2], el.dataset.act);
  else if (el.dataset.buy) {
    const c = me(), g = GEAR.find(x => x.id === el.dataset.buy);
    if (c.coins >= g.cost) {
      saveCreator(c.id, { coins: c.coins - g.cost, owned: c.owned.concat(g.id), gear: Object.assign({}, c.gear, { [g.slot]: g.id }) });
      toast(`${g.name} equipped`); fillViewAs(); render(true);
    }
  } else if (el.dataset.equip) {
    const c = me(), g = GEAR.find(x => x.id === el.dataset.equip);
    saveCreator(c.id, { owned: c.owned, gear: Object.assign({}, c.gear, { [g.slot]: g.id }) });
    fillViewAs(); render(true);
  } else if (el.dataset.unequip) {
    const c = me();
    saveCreator(c.id, { owned: c.owned, gear: Object.assign({}, c.gear, { [el.dataset.unequip]: null }) });
    fillViewAs(); render(true);
  }
});
document.addEventListener("keydown", e => {
  if (e.key !== "Escape") return;
  if (!menuPanel.hidden) { setMenu(false); menuBtn.focus(); }
  if (!a11yPanel.hidden) { setA11y(false); a11yBtn.focus(); }
});

/* Back-to-top appears after scrolling; floating buttons go solid while scrolling. */
let scrollTimer;
window.addEventListener("scroll", () => {
  $("#topBtn").classList.toggle("show", window.scrollY > 500);
  document.body.classList.add("scrolling");
  clearTimeout(scrollTimer);
  scrollTimer = setTimeout(() => document.body.classList.remove("scrolling"), 700);
}, { passive: true });

/* ============================================================
   9. START
   ============================================================ */
$$(".logo-seal").forEach(el => { el.innerHTML = sealSVG(el.classList.contains("small") ? 22 : 40, el.classList.contains("small")); });
applyA11y();
fillViewAs();
window.addEventListener("hashchange", () => { setMenu(false); render(); });
render();
if (!consent) setCookies(true);
