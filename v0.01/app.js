/* ============================================================
   Quest Board demo — app logic.
   Plain JavaScript, no frameworks. Pages are switched by the
   part of the address after "#", e.g. index.html#/board
   ============================================================ */

/* ---------- Saved demo state (stays in this browser only) ---------- */
const store = {
  get(key, fallback) {
    try { const v = localStorage.getItem("qb_" + key); return v ? JSON.parse(v) : fallback; }
    catch (e) { return fallback; }
  },
  set(key, value) { try { localStorage.setItem("qb_" + key, JSON.stringify(value)); } catch (e) {} }
};

let viewAs = store.get("viewas", { type: "creator", id: "c1" });
const postedQuests = store.get("posted", []);
const trackers = store.get("trackers", {});
const creatorState = store.get("creatorState", {}); // coins, owned and equipped gear per creator

/* ---------- Small helpers ---------- */
const $ = sel => document.querySelector(sel);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const fmt = n => n >= 1000 ? (n / 1000).toFixed(n >= 10000 ? 0 : 1).replace(/\.0$/, "") + "k" : String(n);
const money = n => "$" + Number(n || 0).toLocaleString();
const allQuests = () => QUESTS.concat(postedQuests);
const findQuest = id => allQuests().find(q => q.id === id);
const findBiz = id => BUSINESSES.find(b => b.id === id);
const findCreator = id => FEATURED_CREATORS.find(c => c.id === id);
const rankOf = xp => { let r = "F"; RANKS.forEach(k => { if (xp >= RANK_XP[k]) r = k; }); return r; };
const rankIdx = r => RANKS.indexOf(r);
const rankBadge = (r, big) => `<span class="rank rank-${r}${big ? " big" : ""}" title="${r}-Rank">${r}</span>`;
const catLabel = c => CATEGORIES[c] || c;
const ordinal = n => n + (["th", "st", "nd", "rd"][(n % 100 - 20) % 10] || ["th", "st", "nd", "rd"][n % 100] || "th");

/* Creator data merged with anything changed in the demo (coins, gear). */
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

/* ---------- Eligibility: can this creator take this quest? ---------- */
function eligibility(c, q) {
  const checks = [];
  const cRank = rankOf(c.xp);
  checks.push({ label: `Rank ${q.minRank} or higher (yours: ${cRank})`, pass: rankIdx(cRank) >= rankIdx(q.minRank) });

  const mode = q.platformMode || "all";
  const platformResults = q.platforms.map(req => {
    const acct = c.platforms[req.p];
    return {
      req,
      followersOk: !!acct && acct.followers >= req.min,
      engOk: !!acct && acct.eng >= q.minEngagement,
      acct
    };
  });
  const platOk = mode === "all" ? platformResults.every(r => r.followersOk && r.engOk)
                                : platformResults.some(r => r.followersOk && r.engOk);
  platformResults.forEach(r => {
    const name = PLATFORMS[r.req.p];
    checks.push({
      label: `${name}: ${fmt(r.req.min)}+ verified followers` + (r.acct ? ` (yours: ${fmt(r.acct.followers)})` : " (not connected)"),
      pass: r.followersOk, soft: mode === "any"
    });
    checks.push({
      label: `${name}: engagement in the ${ordinal(q.minEngagement)} percentile or higher for accounts your size` + (r.acct ? ` (yours: ${ordinal(r.acct.eng)})` : ""),
      pass: r.engOk, soft: mode === "any"
    });
  });
  if (mode === "any") checks.push({ label: "At least one listed platform meets both requirements", pass: platOk });

  checks.push({ label: `Content fits: ${q.niches.join(", ")}`, pass: q.niches.some(n => c.niches.includes(n)) });
  if (q.alcohol) {
    checks.push({ label: "Creator is 21+ (ID verified)", pass: !!c.age21 });
    checks.push({ label: `At least 70% of audience is 21+ (yours: ${c.audience21}%)`, pass: c.audience21 >= 70 });
  }
  const required = checks.filter(x => !x.soft);
  return { checks, ok: required.every(x => x.pass) };
}
function countQualified(q) {
  const everyone = CREATOR_POOL.concat(FEATURED_CREATORS);
  return everyone.filter(c => eligibility(c, q).ok).length;
}
const poolSize = () => CREATOR_POOL.length + FEATURED_CREATORS.length;

/* ---------- Pay summary text ---------- */
function paySummary(q) {
  const parts = [];
  if (q.pay.base) parts.push(money(q.pay.base) + " per creator");
  if (q.pay.bonus) parts.push(`+ ${money(q.pay.bonus.perUnit)} per ${q.pay.bonus.kind.split(" (")[0].toLowerCase().replace(/s$/, "")} (cap ${money(q.pay.bonus.cap)})`);
  return parts.join(" ") || "Loot only";
}
const payModelLabel = m => ({ deliverable: "Pay per deliverable", result: "Pay per result", both: "Deliverable + results bonus" }[m]);

/* ---------- Avatar drawing (original simple shapes, no outside art) ---------- */
function avatarSVG(c, size = 64) {
  const a = c.avatar, g = c.gear || {};
  const cloak = GEAR.find(x => x.id === g.cloak);
  const hair = {
    short: `<path d="M33,44 Q33,25 50,25 Q67,25 67,44 Q61,33 50,33 Q39,33 33,44Z" fill="${a.hair}"/>`,
    long: `<path d="M32,62 L32,42 Q32,24 50,24 Q68,24 68,42 L68,62 L62,62 L62,40 Q56,33 50,33 Q44,33 38,40 L38,62Z" fill="${a.hair}"/>`,
    bun: `<circle cx="50" cy="22" r="7" fill="${a.hair}"/><path d="M33,44 Q33,26 50,26 Q67,26 67,44 Q61,34 50,34 Q39,34 33,44Z" fill="${a.hair}"/>`,
    curly: [30, 38, 46, 54, 62, 70].map((x, i) => `<circle cx="${x}" cy="${i % 2 ? 30 : 34}" r="7" fill="${a.hair}"/>`).join("")
  }[a.hairStyle] || "";
  const head = {
    "head-circlet": `<path d="M35,36 Q50,30 65,36" stroke="#cfd6dc" stroke-width="3" fill="none"/><circle cx="50" cy="32" r="2.5" fill="#7fb7e6"/>`,
    "head-crown": `<path d="M36,30 L40,18 L45,26 L50,15 L55,26 L60,18 L64,30Z" fill="#c9a227" stroke="#8a6d12" stroke-width="1"/>`,
    "head-hat": `<ellipse cx="50" cy="30" rx="24" ry="5" fill="#6b4a2b"/><rect x="38" y="16" width="24" height="14" rx="4" fill="#7d5a35"/>`
  }[g.head] || "";
  const badge = g.badge ? `<circle cx="61" cy="83" r="5" fill="#c9a227" stroke="#fff" stroke-width="1.5"/>` : "";
  return `<svg class="avatar" width="${size}" height="${size}" viewBox="0 0 100 100" role="img" aria-label="${esc(c.name)} avatar">
    <circle cx="50" cy="50" r="50" fill="#efe4cc"/>
    <clipPath id="clip-${c.id}-${size}"><circle cx="50" cy="50" r="50"/></clipPath>
    <g clip-path="url(#clip-${c.id}-${size})">
      ${cloak ? `<path d="M18,104 L28,58 Q50,46 72,58 L82,104Z" fill="${cloak.color}"/>` : ""}
      <path d="M27,104 Q27,70 50,67 Q73,70 73,104Z" fill="${a.outfit}"/>
      <rect x="45" y="56" width="10" height="12" fill="${a.skin}"/>
      ${a.hairStyle === "long" ? hair : ""}
      <circle cx="50" cy="45" r="16" fill="${a.skin}"/>
      <circle cx="44" cy="46" r="1.8" fill="#2b2118"/><circle cx="56" cy="46" r="1.8" fill="#2b2118"/>
      <path d="M45,52 Q50,55 55,52" stroke="#2b2118" stroke-width="1.4" fill="none"/>
      ${a.hairStyle !== "long" ? hair : ""}
      ${head}${badge}
    </g></svg>`;
}

/* ---------- "Viewing as" switcher ---------- */
function buildViewAs() {
  const sel = $("#viewas");
  sel.innerHTML =
    `<optgroup label="Creators">${FEATURED_CREATORS.map(c => `<option value="creator:${c.id}">${esc(c.name)} (${rankOf(creator(c.id).xp)}-Rank)</option>`).join("")}</optgroup>` +
    `<optgroup label="Businesses">${BUSINESSES.map(b => `<option value="business:${b.id}">${esc(b.name)}</option>`).join("")}</optgroup>`;
  sel.value = viewAs.type + ":" + viewAs.id;
  sel.onchange = () => {
    const [type, id] = sel.value.split(":");
    viewAs = { type, id };
    store.set("viewas", viewAs);
    render();
  };
}
const me = () => viewAs.type === "creator" ? creator(viewAs.id) : null;

/* ============================================================
   PAGES
   ============================================================ */

function pageHome() {
  return `
  <section class="hero">
    <p class="eyebrow">Napa · Sonoma · Solano pilot</p>
    <h1>Take on quests. Earn your rank.</h1>
    <p class="lead">A guild hall where local businesses post paid content quests, and verified creators of every size take them on, deliver, and rise from F-Rank to S-Rank.</p>
    <div class="cta-row">
      <a class="btn primary" href="#/board">Browse the Quest Board</a>
      <a class="btn" href="#/post">Post a Quest</a>
    </div>
  </section>

  <section class="two-col">
    <div class="card">
      <h2>For creators</h2>
      <ul class="ticks">
        <li>Connect and verify your social accounts</li>
        <li>Small accounts welcome: engagement is compared with creators your size, not giants</li>
        <li>Pay is held in escrow before you start</li>
        <li>Clear checklists, set revision rounds, and a kill fee if a business walks away</li>
        <li>Earn XP, Guild Coins and gear for your avatar</li>
      </ul>
    </div>
    <div class="card">
      <h2>For businesses</h2>
      <ul class="ticks">
        <li>Verified business profile creators can trust</li>
        <li>Post a quest in minutes with a guided form</li>
        <li>See how many creators qualify while you set requirements</li>
        <li>Approve drafts before anything goes live</li>
        <li>Pay per deliverable, per result, or both</li>
      </ul>
    </div>
  </section>

  <section class="card">
    <h2>How a quest works</h2>
    <ol class="steps">
      <li><b>Post</b> The business sets deliverables, requirements, pay and loot.</li>
      <li><b>Accept</b> A qualified creator applies; the business accepts.</li>
      <li><b>Fund</b> Pay is charged and held until approval.</li>
      <li><b>Create</b> The creator submits a private draft, with set revision rounds.</li>
      <li><b>Post & get paid</b> Approved work goes live; payment is released and XP is earned.</li>
    </ol>
  </section>

  <section class="card">
    <h2>The rank ladder</h2>
    <div class="ladder">
      ${RANKS.map(r => `<div class="rung">${rankBadge(r, true)}<div><b>${RANK_TITLES[r]}</b><small>${fmt(RANK_XP[r])} XP</small></div></div>`).join("")}
    </div>
    <p class="muted">Rank comes mostly from your track record here: quests completed, on time, and well rated. Audience size matters only for quests where you post to your own followers. Rank names are drafts.</p>
  </section>`;
}

function questCard(q) {
  const b = findBiz(q.businessId) || { name: q.businessName || "Your business", city: "" };
  const c = me();
  let pill = "";
  if (c) {
    const e = eligibility(c, q);
    pill = e.ok ? `<span class="pill ok">You qualify</span>` : `<span class="pill no">Not yet</span>`;
  }
  return `
  <a class="quest-card" href="#/quest/${q.id}">
    <div class="qc-top">${rankBadge(q.minRank)}<span class="cat">${catLabel(q.category)}</span>${q.alcohol ? `<span class="pill age">21+</span>` : ""}${pill}</div>
    <h3>${esc(q.title)}</h3>
    <p class="muted">${esc(b.name)}${b.city ? " · " + esc(b.city) : ""}</p>
    <p class="pay">${paySummary(q)}</p>
    ${q.loot && q.loot.item ? `<p class="loot">Loot: ${esc(q.loot.item)}</p>` : ""}
    <p class="muted small">${q.slots} slot${q.slots > 1 ? "s" : ""} · ${q.applicants || 0} applied · ${q.deadlineDays} days to deliver</p>
  </a>`;
}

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
  return `
  <h1>Quest Board</h1>
  <div class="filters">
    <div class="chips">
      <a class="chip ${cat === "all" ? "on" : ""}" href="${link("cat", "all")}">All</a>
      ${Object.keys(CATEGORIES).map(k => `<a class="chip ${cat === k ? "on" : ""}" href="${link("cat", k)}">${CATEGORIES[k]}</a>`).join("")}
    </div>
    <div class="chips">
      <a class="chip ${rank === "all" ? "on" : ""}" href="${link("rank", "all")}">Any rank</a>
      ${RANKS.map(r => `<a class="chip ${rank === r ? "on" : ""}" href="${link("rank", r)}">${r}</a>`).join("")}
      ${c ? `<a class="chip ${mine ? "on" : ""}" href="${link("mine", mine ? "0" : "1")}">Only quests I qualify for</a>` : ""}
    </div>
  </div>
  <div class="grid">${list.map(questCard).join("") || `<p class="muted">No quests match these filters.</p>`}</div>`;
}

function pageQuest(id) {
  const q = findQuest(id);
  if (!q) return notFound();
  const b = findBiz(q.businessId) || { name: q.businessName || "Your business", city: "", verified: [] };
  const c = me();
  const t = trackers[q.id + ":" + (c ? c.id : "")];
  let side = "";
  if (c) {
    const e = eligibility(c, q);
    side = `
    <div class="card">
      <h2>Can ${esc(c.name.split(" ")[0])} take this quest?</h2>
      <ul class="checks">${e.checks.map(x => `<li class="${x.pass ? "pass" : "fail"}${x.soft ? " soft" : ""}">${esc(x.label)}</li>`).join("")}</ul>
      ${t ? `<a class="btn primary" href="#/tracker/${q.id}">Open quest tracker</a>`
          : e.ok ? `<button class="btn primary" data-apply="${q.id}">Apply for this quest</button>`
                 : `<p class="muted">Not eligible yet. Completing lower-rank quests earns XP toward this one.</p>`}
    </div>`;
  } else {
    const n = countQualified(q);
    side = `
    <div class="card">
      <h2>Creator pool</h2>
      <p class="big-number">${n}<small> of ${poolSize()} demo creators qualify</small></p>
      <p class="muted">Businesses see this number live while setting requirements.</p>
    </div>`;
  }
  const escrow = (q.pay.base + (q.pay.bonus ? q.pay.bonus.cap : 0)) * q.slots;
  return `
  <a class="back" href="#/board">← Quest Board</a>
  <div class="detail">
    <div>
      <div class="qc-top">${rankBadge(q.minRank, true)}<span class="cat">${catLabel(q.category)}</span>${q.alcohol ? `<span class="pill age">21+ only</span>` : ""}</div>
      <h1>${esc(q.title)}</h1>
      <p><a href="#/business/${b.id || ""}">${esc(b.name)}</a>${b.city ? " · " + esc(b.city) : ""} ${(b.verified || []).length ? `<span class="pill ok">Verified business</span>` : ""}</p>

      <div class="card">
        <h2>Deliverables</h2>
        <ul>${q.deliverables.map(d => `<li>${esc(d)}</li>`).join("")}</ul>
        <h3>Approval checklist</h3>
        <p class="muted small">The business can only reject a draft by pointing to an item on this list.</p>
        <ul class="ticks">${q.checklist.map(d => `<li>${esc(d)}</li>`).join("")}</ul>
      </div>

      <div class="card">
        <h2>Bounty</h2>
        <dl class="facts">
          <dt>Pay model</dt><dd>${payModelLabel(q.pay.model)}</dd>
          <dt>Base pay</dt><dd>${q.pay.base ? money(q.pay.base) + " per creator" : "None (results only)"}</dd>
          ${q.pay.bonus ? `<dt>Results bonus</dt><dd>${money(q.pay.bonus.perUnit)} each for ${esc(q.pay.bonus.kind)}, capped at ${money(q.pay.bonus.cap)}. Bonus pool funded upfront; unused amount refunded after the tracking window.</dd>` : ""}
          ${q.loot && q.loot.item ? `<dt>Loot</dt><dd>${esc(q.loot.item)} (retail value ${money(q.loot.value)}, counts as taxable income)</dd>` : ""}
          <dt>Held in escrow</dt><dd>${money(escrow)} for ${q.slots} slot${q.slots > 1 ? "s" : ""}</dd>
        </dl>
      </div>

      <div class="card">
        <h2>Terms</h2>
        <dl class="facts">
          <dt>Usage rights</dt><dd>${USAGE_RIGHTS[q.usage]}</dd>
          <dt>Stays live</dt><dd>At least ${q.liveDays} days</dd>
          <dt>Revisions</dt><dd>${q.revisions} round${q.revisions > 1 ? "s" : ""} included</dd>
          <dt>Deadline</dt><dd>${q.deadlineDays} days after acceptance</dd>
          <dt>No response</dt><dd>Draft auto-approves after 5 days without a reply</dd>
          <dt>Kill fee</dt><dd>30% if rejected after all revisions; creator keeps the content</dd>
          <dt>Ownership</dt><dd>Creator owns the content. Removal requests need notice and a reason; if the creator broke no rule, they keep their pay.</dd>
        </dl>
      </div>
    </div>
    <aside>${side}</aside>
  </div>`;
}

function pageCreator(id) {
  const c = creator(id);
  if (!c) return notFound();
  const r = rankOf(c.xp);
  const next = RANKS[rankIdx(r) + 1];
  const pct = next ? Math.round((c.xp - RANK_XP[r]) / (RANK_XP[next] - RANK_XP[r]) * 100) : 100;
  const isMe = viewAs.type === "creator" && viewAs.id === id;
  const armory = isMe ? `
    <div class="card">
      <h2>Armory <small class="muted">${c.coins} Guild Coins</small></h2>
      <p class="muted small">Guild Coins are earned from quests. They have no cash value and can't be bought, sold or traded.</p>
      <div class="gear-grid">
        ${GEAR.map(g => {
          const owned = c.owned.includes(g.id);
          const equipped = c.gear[g.slot] === g.id;
          const action = equipped ? `<button class="btn small" data-unequip="${g.slot}">Remove</button>`
            : owned ? `<button class="btn small" data-equip="${g.id}">Equip</button>`
            : `<button class="btn small" data-buy="${g.id}" ${c.coins < g.cost ? "disabled" : ""}>${g.cost} coins</button>`;
          return `<div class="gear ${equipped ? "on" : ""}"><b>${g.name}</b><small>${g.slot}</small>${action}</div>`;
        }).join("")}
      </div>
    </div>` : "";
  return `
  <div class="profile">
    <div class="card profile-head">
      ${avatarSVG(c, 120)}
      <div>
        <h1>${esc(c.name)} ${rankBadge(r, true)}</h1>
        <p class="muted">${esc(c.handle)} · ${esc(c.city)} · ${RANK_TITLES[r]}</p>
        <div class="xpbar"><span style="width:${pct}%"></span></div>
        <p class="small muted">${fmt(c.xp)} XP${next ? ` · ${fmt(RANK_XP[next] - c.xp)} XP to ${next}-Rank` : " · Highest rank"}</p>
        <p>${c.niches.map(n => `<span class="chip static">${n}</span>`).join(" ")}</p>
      </div>
    </div>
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
          <li><b>${PLATFORMS[p]}</b> <span class="pill ok">Ownership verified</span>
          <span>${fmt(a.followers)} followers</span>
          <span>Engagement: ${ordinal(a.eng)} percentile for accounts this size</span></li>`).join("")}
      </ul>
      <p class="muted small">${c.age21 ? "Age 21+ verified." : "Under 21: alcohol quests hidden."} Engagement is compared with accounts of similar size on the same platform.</p>
    </div>
    ${armory}
  </div>`;
}

function pageBusiness(id) {
  const b = findBiz(id);
  if (!b) return notFound();
  const qs = allQuests().filter(q => q.businessId === id);
  return `
  <div class="card profile-head">
    <div class="biz-mark">${esc(b.name[0])}</div>
    <div>
      <h1>${esc(b.name)}</h1>
      <p class="muted">${catLabel(b.category)} · ${esc(b.city)} · ${esc(b.plan)} plan</p>
      <p>${esc(b.about)}</p>
      <p>${b.verified.map(v => `<span class="pill ok">${esc(v)}</span>`).join(" ")}</p>
    </div>
  </div>
  <div class="stats">
    <div class="stat"><b>${b.rating.toFixed(1)}</b><small>Creator rating</small></div>
    <div class="stat"><b>${b.questsPosted}</b><small>Quests posted</small></div>
  </div>
  <h2>Open quests</h2>
  <div class="grid">${qs.map(questCard).join("") || `<p class="muted">No open quests.</p>`}</div>`;
}

/* ---------- Post a Quest form ---------- */
function pagePost() {
  const bizName = viewAs.type === "business" ? findBiz(viewAs.id).name : "Your business";
  return `
  <h1>Post a Quest</h1>
  <p class="muted">Posting as <b>${esc(bizName)}</b>. ${viewAs.type === "creator" ? "Switch “Viewing as” to a business to post as one." : ""}</p>
  <div class="detail">
    <form id="postForm" class="card form">
      <h2>1. The quest</h2>
      <label>Title <input name="title" required value="Weekend Tasting Feature"></label>
      <label>Category <select name="category">${Object.entries(CATEGORIES).map(([k, v]) => `<option value="${k}">${v}</option>`).join("")}</select></label>
      <label class="inline"><input type="checkbox" name="alcohol" checked> Involves alcohol (21+ creators, mostly 21+ audience)</label>

      <h2>2. Who can take it</h2>
      <label>Minimum rank <select name="minRank">${RANKS.map(r => `<option ${r === "D" ? "selected" : ""}>${r}</option>`).join("")}</select></label>
      <fieldset>
        <legend>Platforms and minimum followers</legend>
        ${Object.entries(PLATFORMS).map(([k, v]) => `
          <div class="plat-row"><label class="inline"><input type="checkbox" name="plat_${k}" ${k === "instagram" ? "checked" : ""}> ${v}</label>
          <input type="number" name="min_${k}" value="${k === "instagram" ? 3000 : 1000}" min="0" step="100" aria-label="${v} minimum followers"></div>`).join("")}
        <label>Creators need <select name="platformMode"><option value="all">all checked platforms</option><option value="any">any one of them</option></select></label>
      </fieldset>
      <label>Minimum engagement percentile (vs. similar-size accounts): <output id="engOut">40th</output>
        <input type="range" name="minEngagement" min="0" max="90" step="5" value="40"></label>
      <fieldset>
        <legend>Content fit</legend>
        <div class="checkrow">${["food", "wine", "lifestyle", "travel", "outdoors", "wellness", "luxury"].map(n => `<label class="inline"><input type="checkbox" name="niche" value="${n}" ${["wine", "lifestyle"].includes(n) ? "checked" : ""}> ${n}</label>`).join("")}</div>
      </fieldset>

      <h2>3. Deliverables and approval</h2>
      <label>Deliverables (one per line)<textarea name="deliverables" rows="3">1 Instagram Reel (30–60s)
3 story frames on visit day</textarea></label>
      <label>Approval checklist (one per line)<textarea name="checklist" rows="4">Show the tasting room
Say the business name in the first 5 seconds
#ad or Paid Partnership label</textarea></label>
      <div class="row3">
        <label>Revision rounds <input type="number" name="revisions" value="2" min="0" max="5"></label>
        <label>Days to deliver <input type="number" name="deadlineDays" value="21" min="3"></label>
        <label>Creator slots <input type="number" name="slots" value="3" min="1" max="50"></label>
      </div>
      <label>Usage rights <select name="usage">${Object.entries(USAGE_RIGHTS).map(([k, v]) => `<option value="${k}" ${k === "repost90" ? "selected" : ""}>${v}</option>`).join("")}</select></label>
      <label>Post must stay live (days) <input type="number" name="liveDays" value="60" min="7"></label>

      <h2>4. Bounty</h2>
      <div class="checkrow">
        <label class="inline"><input type="radio" name="model" value="deliverable"> Per deliverable</label>
        <label class="inline"><input type="radio" name="model" value="result"> Per result</label>
        <label class="inline"><input type="radio" name="model" value="both" checked> Both</label>
      </div>
      <label>Base pay per creator ($) <input type="number" name="base" value="200" min="0" step="25"></label>
      <div class="row3">
        <label>Results bonus for <input name="bonusKind" value="Sales (unique code)"></label>
        <label>$ per result <input type="number" name="perUnit" value="20" min="0"></label>
        <label>Cap per creator ($) <input type="number" name="cap" value="200" min="0" step="25"></label>
      </div>
      <div class="row3">
        <label>Loot (optional) <input name="lootItem" value="Tasting for two"></label>
        <label>Loot retail value ($) <input type="number" name="lootValue" value="80" min="0"></label>
      </div>
      <button class="btn primary" type="submit">Post quest (demo)</button>
    </form>

    <aside>
      <div class="card sticky" id="livePanel"></div>
    </aside>
  </div>`;
}

function readForm(form) {
  const f = new FormData(form);
  const platforms = Object.keys(PLATFORMS).filter(k => f.get("plat_" + k)).map(k => ({ p: k, min: +f.get("min_" + k) || 0 }));
  const model = f.get("model");
  const lines = s => String(s || "").split("\n").map(x => x.trim()).filter(Boolean);
  return {
    title: f.get("title") || "Untitled quest",
    category: f.get("category"),
    alcohol: !!f.get("alcohol"),
    minRank: f.get("minRank"),
    platforms, platformMode: f.get("platformMode"),
    minEngagement: +f.get("minEngagement"),
    niches: f.getAll("niche"),
    deliverables: lines(f.get("deliverables")),
    checklist: lines(f.get("checklist")),
    revisions: +f.get("revisions"), deadlineDays: +f.get("deadlineDays"), slots: Math.max(1, +f.get("slots")),
    usage: f.get("usage"), liveDays: +f.get("liveDays"),
    pay: {
      model,
      base: model === "result" ? 0 : +f.get("base"),
      bonus: model === "deliverable" ? null : { kind: f.get("bonusKind") || "Results", perUnit: +f.get("perUnit"), cap: +f.get("cap") }
    },
    loot: { item: f.get("lootItem"), value: +f.get("lootValue") || 0 }
  };
}

function updateLivePanel() {
  const form = $("#postForm");
  if (!form) return;
  const q = readForm(form);
  $("#engOut").textContent = ordinal(q.minEngagement);
  const warnings = [];
  if (!q.platforms.length) warnings.push("Pick at least one platform.");
  if (!q.niches.length) warnings.push("Pick at least one content fit.");
  if (!q.checklist.length) warnings.push("Add at least one checklist item, so approval is clear for both sides.");
  if (q.alcohol && !q.checklist.some(x => /#ad|paid partnership/i.test(x))) warnings.push("Alcohol quests should include an #ad disclosure item.");
  const n = q.platforms.length && q.niches.length ? countQualified(q) : 0;
  if (n === 0) warnings.push("No creators qualify. Lower the rank, followers or engagement requirement.");
  else if (n < q.slots) warnings.push(`Only ${n} creator${n > 1 ? "s" : ""} qualify for ${q.slots} slots. Consider loosening requirements.`);
  const floor = PAY_FLOOR[q.minRank];
  const guaranteed = q.pay.base + (q.loot.value || 0);
  if (guaranteed < floor) warnings.push(`${q.minRank}-Rank quests usually offer at least ${money(floor)} in base pay plus loot (example floor). Higher requirements with low pay attract few applicants.`);
  const escrow = (q.pay.base + (q.pay.bonus ? q.pay.bonus.cap : 0)) * q.slots;
  const tone = n === 0 ? "bad" : n < q.slots * 3 ? "warn" : "good";
  $("#livePanel").innerHTML = `
    <h2>Live check</h2>
    <p class="big-number ${tone}">${n}<small> of ${poolSize()} demo creators qualify</small></p>
    <dl class="facts">
      <dt>You'd fund now</dt><dd>${money(escrow)} <small class="muted">(base${q.pay.bonus ? " + bonus cap" : ""} × ${q.slots} slots, held in escrow)</small></dd>
      ${q.loot.item ? `<dt>Loot you ship</dt><dd>${esc(q.loot.item)} × ${q.slots} (${money(q.loot.value)} each)</dd>` : ""}
    </dl>
    ${warnings.length ? `<ul class="warnings">${warnings.map(w => `<li>${esc(w)}</li>`).join("")}</ul>` : `<p class="pill ok">Looks balanced</p>`}`;
}

/* ---------- Quest tracker ---------- */
const STEPS = ["Applied", "Accepted", "Funded", "Draft in review", "Approved", "Live", "Paid"];

function pageTracker(qid) {
  const q = findQuest(qid);
  const c = me();
  if (!q) return notFound();
  if (!c) return `<a class="back" href="#/quest/${qid}">← Quest</a><div class="card"><p>Switch “Viewing as” to a creator to follow a quest from their side. Businesses see the same tracker for each creator they accept.</p></div>`;
  const key = q.id + ":" + c.id;
  const t = trackers[key];
  if (!t) return `<a class="back" href="#/quest/${qid}">← Quest</a><div class="card"><p>${esc(c.name)} hasn't applied to this quest yet.</p></div>`;
  const step = t.step;
  const btn = (act, label, who, cls = "") => `<button class="btn ${cls}" data-act="${act}">${label} <small>(as ${who})</small></button>`;
  let actions = "";
  if (t.killed) actions = "";
  else if (step === 0) actions = btn("accept", "Accept creator", "business", "primary");
  else if (step === 1) actions = btn("fund", `Fund escrow: ${money(q.pay.base + (q.pay.bonus ? q.pay.bonus.cap : 0))}`, "business", "primary");
  else if (step === 2) actions = btn("draft", "Submit private draft", "creator", "primary");
  else if (step === 3) actions =
      btn("approve", "Approve draft", "business", "primary") +
      (t.revisionsUsed < q.revisions ? btn("revise", `Request revision (${q.revisions - t.revisionsUsed} left)`, "business")
                                     : btn("kill", "Reject (kill fee applies)", "business", "danger"));
  else if (step === 4) actions = btn("post", "Mark as posted", "creator", "primary");
  else if (step === 5) actions = btn("pay", "Release payment", "platform", "primary");
  return `
  <a class="back" href="#/quest/${qid}">← ${esc(q.title)}</a>
  <h1>Quest tracker</h1>
  <p class="muted">${esc(c.name)} × ${esc((findBiz(q.businessId) || {}).name || "Your business")}</p>
  <ol class="tracker">${STEPS.map((s, i) => `<li class="${t.killed ? (i <= step ? "done" : "") : i < step ? "done" : i === step ? "now" : ""}">${s}</li>`).join("")}</ol>
  ${t.killed ? `<div class="card notice">Rejected after all revision rounds. Kill fee of ${money(Math.round(q.pay.base * 0.3))} paid to the creator. The creator keeps the content; the business may not use it.</div>` : ""}
  ${step === 3 && !t.killed ? `<p class="muted small">If the business doesn't respond within 5 days, the draft is approved automatically. Rejections must cite a checklist item.</p>` : ""}
  <div class="actions">${actions}</div>
  <div class="card"><h2>Activity</h2><ul class="log">${t.log.slice().reverse().map(l => `<li>${esc(l)}</li>`).join("")}</ul></div>
  <button class="btn small" data-act="reset">Reset this demo quest</button>`;
}

function trackerAction(qid, act) {
  const q = findQuest(qid), c = me();
  const key = q.id + ":" + c.id;
  const t = trackers[key];
  const b = (findBiz(q.businessId) || {}).name || "Business";
  const first = c.name.split(" ")[0];
  const msgs = {
    accept: () => { t.step = 1; t.log.push(`${b} accepted ${first}.`); },
    fund: () => { t.step = 2; t.log.push(`${b} funded escrow. ${first} can start.`); },
    draft: () => { t.step = 3; t.log.push(`${first} submitted a private draft.`); },
    revise: () => { t.revisionsUsed++; t.step = 2; t.log.push(`${b} requested revision ${t.revisionsUsed} of ${q.revisions}, citing a checklist item.`); },
    approve: () => { t.step = 4; t.log.push(`${b} approved the draft.`); },
    kill: () => { t.killed = true; t.log.push(`${b} rejected after all revisions. Kill fee paid; creator keeps content.`); },
    post: () => { t.step = 5; t.log.push(`${first} posted. Must stay live ${q.liveDays} days.`); },
    pay: () => {
      t.step = 6;
      const xp = 40 + rankIdx(q.minRank) * 40, coins = 10 + rankIdx(q.minRank) * 15;
      t.log.push(`Payment of ${money(q.pay.base)} released. ${first} earned ${xp} XP and ${coins} Guild Coins.`);
      const cur = creator(c.id);
      saveCreator(c.id, { xp: cur.xp + xp, coins: cur.coins + coins, questsDone: cur.questsDone + 1 });
      buildViewAs();
    },
    reset: () => { delete trackers[key]; }
  };
  msgs[act]();
  store.set("trackers", trackers);
  if (act === "reset") location.hash = "#/quest/" + qid; else render();
}

/* ---------- Plans ---------- */
function pagePlans() {
  const plans = [
    { name: "Merchant", plain: "Starter", items: ["Verified business profile", "Up to 2 open quests", "Pay per deliverable", "Email support"] },
    { name: "Merchant League", plain: "Pro", items: ["Everything in Merchant", "Up to 10 open quests", "Results bonuses with unique codes", "Usage-rights add-ons", "Quest templates"] },
    { name: "Grand Guild", plain: "Enterprise", items: ["Everything in Merchant League", "Unlimited quests", "Multiple locations and team seats", "Priority dispute review"] }
  ];
  return `
  <h1>Business plans</h1>
  <p class="muted">Names, features and prices are drafts for feedback. Prices to be decided.</p>
  <div class="grid plans">
    ${plans.map((p, i) => `
      <div class="card plan ${i === 1 ? "featured" : ""}">
        <h2>${p.name}</h2><p class="muted">${p.plain}</p>
        <p class="price">Price TBD</p>
        <ul class="ticks">${p.items.map(x => `<li>${x}</li>`).join("")}</ul>
      </div>`).join("")}
  </div>`;
}

/* ---------- Guide ---------- */
function pageGuide() {
  return `
  <h1>Guild guide</h1>
  <p class="muted">Draft help pages for creators and businesses.</p>
  <div class="card">
    <h2>For creators</h2>
    <h3>Ranks</h3>
    <p>Everyone starts at F-Rank. You earn XP by completing quests on time with good ratings. Rank mostly reflects your track record here, so small accounts can rise.</p>
    <h3>Verification</h3>
    <p>Connect each social account by signing in to it, which proves you own it. Follower counts and engagement come from the platform, not from screenshots, where the platform allows it. Alcohol quests also need an ID check confirming you are 21+, and audience age data showing most of your audience is 21+.</p>
    <h3>Engagement</h3>
    <p>Your engagement is compared with accounts of similar size on the same platform, shown as a percentile. A 2,000-follower account isn't compared with a 200,000-follower one.</p>
    <h3>Getting paid</h3>
    <p>Pay is held in escrow before you start. If a business rejects your work after all revision rounds, you receive a kill fee and keep your content. Loot counts as income at its retail value.</p>
    <h3>Disclosure</h3>
    <p>Every sponsored post must be clearly labeled (#ad or the platform's Paid Partnership tag).</p>
  </div>
  <div class="card">
    <h2>For businesses</h2>
    <h3>Verification</h3>
    <p>Verify your business registration and owner identity. Alcohol businesses also verify their license.</p>
    <h3>Posting a quest</h3>
    <p>The form shows how many creators qualify while you set requirements, and warns if pay is low for the rank you ask for.</p>
    <h3>Approvals and disputes</h3>
    <p>You approve drafts before they go live. Rejections must cite your checklist. Drafts auto-approve after 5 days without a reply. Unresolved disputes go to the platform.</p>
    <h3>Results bonuses</h3>
    <p>Each creator gets a unique code or link. The bonus pool is funded upfront with a cap, and any unused amount is refunded after the tracking window.</p>
  </div>
  <div class="card">
    <h2>House rules (draft)</h2>
    <p>Not allowed: illegal products, weapons, tobacco and vapes, cannabis/THC/CBD, prescription drugs, adult content, gambling, crypto tokens and "get rich" programs, high-risk lending, counterfeits, fake engagement, hate content, political campaign ads. Extra review: alcohol, supplements, personal finance, dating, telehealth. All members must be 18+.</p>
  </div>`;
}

function pageRoster() {
  return `
  <h1>Guild roster</h1>
  <p class="muted">Sample creators. In the real app, businesses would see creators who qualify for their quests.</p>
  <div class="grid">${FEATURED_CREATORS.map(base => {
    const c = creator(base.id), r = rankOf(c.xp);
    return `<a class="quest-card roster" href="#/creator/${c.id}">${avatarSVG(c, 64)}
      <div><h3>${esc(c.name)} ${rankBadge(r)}</h3><p class="muted small">${esc(c.handle)} · ${esc(c.city)}</p>
      <p class="small">${RANK_TITLES[r]} · ${c.questsDone} quests · ${c.rating.toFixed(1)}★</p></div></a>`;
  }).join("")}</div>`;
}

function notFound() { return `<div class="card"><h1>Not found</h1><p><a href="#/board">Back to the Quest Board</a></p></div>`; }

/* ============================================================
   ROUTER + EVENTS
   ============================================================ */
function render() {
  const [path, query] = (location.hash.slice(1) || "/").split("?");
  const params = new URLSearchParams(query || "");
  const parts = path.split("/").filter(Boolean);
  let html;
  switch (parts[0]) {
    case undefined: html = pageHome(); break;
    case "board": html = pageBoard(params); break;
    case "quest": html = pageQuest(parts[1]); break;
    case "creator": html = pageCreator(parts[1]); break;
    case "business": html = pageBusiness(parts[1]); break;
    case "post": html = pagePost(); break;
    case "tracker": html = pageTracker(parts[1]); break;
    case "plans": html = pagePlans(); break;
    case "roster": html = pageRoster(); break;
    case "guide": html = pageGuide(); break;
    default: html = notFound();
  }
  // "Me" link next to the switcher
  const meLink = viewAs.type === "creator" ? `#/creator/${viewAs.id}` : `#/business/${viewAs.id}`;
  $("#app").innerHTML = `<div class="me-link"><a href="${meLink}">View my profile →</a></div>` + html;
  document.querySelectorAll(".nav a").forEach(a => a.classList.toggle("on", location.hash.startsWith(a.getAttribute("href"))));
  if (parts[0] === "post") {
    const form = $("#postForm");
    form.addEventListener("input", updateLivePanel);
    form.addEventListener("change", e => {
      if (e.target.name === "category") form.alcohol.checked = e.target.value === "wine";
      updateLivePanel();
    });
    form.addEventListener("submit", e => {
      e.preventDefault();
      const q = readForm(form);
      q.id = "u" + Date.now();
      q.businessId = viewAs.type === "business" ? viewAs.id : null;
      q.businessName = viewAs.type === "business" ? findBiz(viewAs.id).name : "Your business";
      q.applicants = 0;
      postedQuests.push(q);
      store.set("posted", postedQuests);
      location.hash = "#/quest/" + q.id;
    });
    updateLivePanel();
  }
  window.scrollTo(0, 0);
}

document.addEventListener("click", e => {
  const el = e.target.closest("[data-apply],[data-act],[data-buy],[data-equip],[data-unequip]");
  if (!el) return;
  const c = me();
  if (el.dataset.apply) {
    trackers[el.dataset.apply + ":" + c.id] = { step: 0, revisionsUsed: 0, log: [`${c.name.split(" ")[0]} applied.`] };
    store.set("trackers", trackers);
    location.hash = "#/tracker/" + el.dataset.apply;
  } else if (el.dataset.act) {
    trackerAction(location.hash.split("/")[2], el.dataset.act);
  } else if (el.dataset.buy) {
    const g = GEAR.find(x => x.id === el.dataset.buy);
    if (c.coins >= g.cost) {
      saveCreator(c.id, { coins: c.coins - g.cost, owned: c.owned.concat(g.id), gear: Object.assign({}, c.gear, { [g.slot]: g.id }) });
      render();
    }
  } else if (el.dataset.equip) {
    const g = GEAR.find(x => x.id === el.dataset.equip);
    saveCreator(c.id, { owned: c.owned, gear: Object.assign({}, c.gear, { [g.slot]: g.id }) });
    render();
  } else if (el.dataset.unequip) {
    saveCreator(c.id, { owned: c.owned, gear: Object.assign({}, c.gear, { [el.dataset.unequip]: null }) });
    render();
  }
});

window.addEventListener("hashchange", render);
buildViewAs();
render();
