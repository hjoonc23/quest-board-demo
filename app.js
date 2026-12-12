/* ============================================================
   GuildPost demo v0.06 — app logic
   Plain JavaScript, no frameworks. Pages are switched by the part
   of the address after "#", e.g. index.html#/board
   ============================================================ */

/* ============================================================
   1. STORAGE + CONSENT
   "necessary": consent choice + accessibility settings.
   "all": also demo activity. "none": nothing is stored.
   ============================================================ */
const NECESSARY_KEYS = ["a11y", "viewas", "display"]; // sign-in state is strictly necessary; display = theme and button positions
const DATA_VERSION = "v4"; // v4 (v0.07.5): quests gained payVisibility; Directory choices are per group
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
// Older demo data has a different shape: start fresh for v0.03.
try { if (consent === "all" && localStorage.getItem("qb_dataversion") !== DATA_VERSION) {
  ["viewas", "quests", "trackers", "creatorState", "posted"].forEach(k => localStorage.removeItem("qb_" + k));
  localStorage.setItem("qb_dataversion", DATA_VERSION);
} } catch (e) {}

const clone = o => JSON.parse(JSON.stringify(o));
let viewAs = store.init("viewas", { type: "guest", id: "" });
// "Keep me signed in" off: this tab's session wins over the stored one.
try { const tab = sessionStorage.getItem("qb_tab_session"); if (tab) viewAs = JSON.parse(tab); } catch (e) {}
const quests = store.init("quests", clone(QUESTS));
const trackers = store.init("trackers", {});
const creatorState = store.init("creatorState", {});
let a11y = store.init("a11y", { ts: 1, hc: false, ul: false, sp: false, rm: false });
const saveQuests = () => store.set("quests", quests);
const saveTrackers = () => store.set("trackers", trackers);

/* ============================================================
   2. HELPERS
   ============================================================ */
const $ = sel => document.querySelector(sel);
const $$ = sel => Array.from(document.querySelectorAll(sel));
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const fmt = n => n >= 1000 ? (n / 1000).toFixed(n >= 10000 ? 0 : 1).replace(/\.0$/, "") + "k" : String(n);
const money = n => "$" + Number(n || 0).toLocaleString();
const findQuest = id => quests.find(q => q.id === id);
const findBiz = id => BUSINESSES.find(b => b.id === id);
const catLabel = c => CATEGORIES[c] || c;
const ordinal = n => n + (["th", "st", "nd", "rd"][(n % 100 - 20) % 10] || ["th", "st", "nd", "rd"][n % 100] || "th");
const isBiz = () => viewAs.type === "business";
const isGuest = () => viewAs.type === "guest";
const bizOf = q => findBiz(q.businessId) || { id: "", name: "Your business", city: "", verified: [] };
const ownsQuest = q => isBiz() && q.businessId === viewAs.id;
const tierIdx = t => TIERS.indexOf(t);
const rankById = id => RANKS.find(r => r.id === id);
const rankIdx = id => RANKS.findIndex(r => r.id === id);
const fmtDate = d => new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
const fmtDateTime = d => new Date(d).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
const deadlineText = q => q.deadline.type === "date" ? `By ${fmtDate(q.deadline.date + "T12:00")}` : `Within ${q.deadline.days} days of signing`;
const liveText = q => q.ongoing ? "Ongoing (until both sides agree otherwise)" : `At least ${LIVE_OPTIONS[q.liveDays] || q.liveDays + " days"}`;
// Guild words ("Bounty", "Loot") are for creators; businesses get plain terms.
const aka = w => isBiz() ? "" : `<span class="aka">${w}</span>`;
// "1 creator qualifies", "3 creators qualify"
const plural = (n, one, many = one + "s") => `${n} ${n === 1 ? one : many}`;
const qualifyCount = n => `${plural(n, "creator")} ${n === 1 ? "qualifies" : "qualify"}`;
// Who qualifies, in plain words for businesses: "1 at this tier, 1 from the tier above"
function qualifyMix(qa, withRising = true) {
  const bits = [];
  if (qa.home) bits.push(`${qa.home} at this tier`);
  if (qa.step) bits.push(`${qa.step} stepping down from the tier above`);
  if (withRising && qa.stretch) bits.push(`${qa.stretch} rising from the tier below`);
  return bits.join(", ");
}
// Headline price on a card: base pay, else the product's value, else "Bonus only"
const headlinePay = q => q.pay.base ? money(q.pay.base) : q.loot && q.loot.value ? `${money(q.loot.value)} in product` : "Bonus only";
const tierBadge = (t, size = "") => `<span class="tier ${size}" style="--tc:${TIER_COLORS[t]}" title="${t} Tier quest">${t}<span class="sr-only"> Tier</span></span>`; // a plain <span> can't carry aria-label, so screen readers get hidden text instead
const info = key => `<span class="info-wrap"><button type="button" class="info-btn" data-info aria-expanded="false" aria-label="${esc(INFO_LABEL[key] || "What does this mean?")}">i</button><span class="info-pop" role="note" hidden>${esc(INFO[key])}</span></span>`;

function toast(msg) {
  const t = $("#toast");
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(toast.t);
  toast.t = setTimeout(() => t.classList.remove("show"), 2800);
}

/* ============================================================
   3. BRAND: wax-seal mark and rank badges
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

/* Rank badges: themed shields (placeholder art; redesign later). */
const RANK_STYLE = {
  recruit: { fill: "#8b6a46", rim: "#5e452c" },
  novice: { fill: "#a8693c", rim: "#6e4122" },
  journeyman: { fill: "#8796a3", rim: "#56626d" },
  captain: { fill: "#C99A2E", rim: "#8A6516" },
  elite: { fill: "#5B1A36", rim: "#C99A2E" }
};
function rankEmblem(id, size = 48) {
  const s = RANK_STYLE[id], name = rankById(id).name;
  const emblem = {
    recruit: `<path d="M34 46 L50 58 L66 46" fill="none" stroke="#f6ead7" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>`,
    novice: `<path d="M64 26 C46 30 38 48 36 70 L40 70 C44 54 52 42 64 26Z" fill="#f6ead7"/><path d="M36 70 L33 78" stroke="#f6ead7" stroke-width="3" stroke-linecap="round"/>`,
    journeyman: `<rect x="34" y="34" width="32" height="30" rx="3" fill="#f6ead7"/><circle cx="34" cy="38" r="5" fill="#e3d4bd"/><circle cx="66" cy="60" r="5" fill="#e3d4bd"/><path d="M40 44 H60 M40 50 H60 M40 56 H54" stroke="#8796a3" stroke-width="2.5"/>`,
    captain: `<path d="M38 26 V76" stroke="#5B1A36" stroke-width="4" stroke-linecap="round"/><path d="M40 28 H66 L60 38 L66 48 H40Z" fill="#5B1A36"/><circle cx="50" cy="38" r="3.5" fill="#C99A2E"/>`,
    elite: `<path d="M30 62 C28 48 34 36 44 30 M70 62 C72 48 66 36 56 30" fill="none" stroke="#C99A2E" stroke-width="3.5" stroke-linecap="round"/>${[0,1,2].map(i => `<ellipse cx="${32 + i * 1}" cy="${54 - i * 9}" rx="3" ry="6" transform="rotate(-30 ${32 + i} ${54 - i * 9})" fill="#C99A2E"/><ellipse cx="${68 - i}" cy="${54 - i * 9}" rx="3" ry="6" transform="rotate(30 ${68 - i} ${54 - i * 9})" fill="#C99A2E"/>`).join("")}<path d="M50 34 L54 44 L65 44 L56 51 L59 62 L50 55 L41 62 L44 51 L35 44 L46 44Z" fill="#C99A2E"/>`
  }[id];
  return `<svg class="rank-emblem" width="${size}" height="${size * 1.1}" viewBox="0 0 100 110" role="img" aria-label="${name} rank badge">
    <path d="M50 4 L92 18 V56 C92 82 72 98 50 106 C28 98 8 82 8 56 V18 Z" fill="${s.fill}" stroke="${s.rim}" stroke-width="5"/>
    <path d="M50 4 L92 18 V56 C92 82 72 98 50 106 Z" fill="#000" opacity=".1"/>
    ${emblem}</svg>`;
}

/* ============================================================
   4. CREATORS: rank, progress, access rules, eligibility
   ============================================================ */
function creator(id) {
  const base = FEATURED_CREATORS.find(c => c.id === id);
  if (!base) return null;
  const s = creatorState[id] || {};
  return Object.assign(clone(base), s);
}
function saveCreator(id, patch) {
  creatorState[id] = Object.assign({}, creatorState[id] || {}, patch);
  store.set("creatorState", creatorState);
}
const me = () => viewAs.type === "creator" ? creator(viewAs.id) : null;
// Satisfaction score = average of the last 50 ratings x 20 (the demo keeps a running average).
const sat = c => Math.round((c.rating || 0) * 20);

/* Different businesses needed for rank r, scaled to how many are available. */
function businessesNeeded(r, available = DEMO_AVAILABILITY[r.below ? r.below.tier : "D"] || 0) {
  const g = BUSINESS_GATE, target = g.targets[r.id];
  if (!target) return 0;
  const scaled = Math.min(target, Math.ceil(g.share * available));
  return Math.min(available, Math.max(g.floor, scaled));
}
function gatesFor(c, r) {
  const g = [
    { label: `${r.xp.toLocaleString()} XP`, have: `${c.xp.toLocaleString()} XP`, pass: c.xp >= r.xp },
    // Placement credit counts as the placed rank's minimum quests; everything after is real work.
    { label: `${r.quests} quests completed`, have: `${c.questsDone + (c.placementCredit || 0)}${c.placementCredit ? ` incl. ${c.placementCredit} placement credit` : ""}`, pass: c.questsDone + (c.placementCredit || 0) >= r.quests }
  ];
  if (r.sat) g.push({ label: `Satisfaction score ${r.sat}+`, have: `${sat(c)}`, pass: sat(c) >= r.sat });
  if (r.onTime) g.push({ label: `On-time rate ${r.onTime}%+`, have: `${c.onTime}%`, pass: c.onTime >= r.onTime });
  const nb = businessesNeeded(r);
  const nbHave = (c.bizByTier || {})[r.below ? r.below.tier : "D"] || 0;
  if (nb) g.push({ label: `${nb} different businesses at ${r.below.tier} Tier`, have: `${nbHave}`, pass: nbHave >= nb, info: "businesses" });
  if (r.below) g.push({ label: `${r.below.n}+ ${r.below.tier} Tier quests`, have: `${(c.tierCounts || {})[r.below.tier] || 0}`, pass: ((c.tierCounts || {})[r.below.tier] || 0) >= r.below.n });
  return g;
}
/* Returns the creator's standing: rank, how it was reached, and progress to the next rank. */
function standing(c) {
  if (c.fixedRank) { // generated pool creators
    const i = rankIdx(c.fixedRank);
    return { rank: RANKS[i], next: RANKS[i + 1] || null, progress: c.progress, placed: false, provisional: false, probation: false };
  }
  let earned = 0;
  RANKS.forEach((r, i) => { if (gatesFor(c, r).every(g => g.pass)) earned = i; });
  let i = earned, placed = false;
  if (c.placed && rankIdx(c.placed) > earned) { i = rankIdx(c.placed); placed = true; }
  const rank = RANKS[i], next = RANKS[i + 1] || null;
  const progress = next ? Math.max(0, Math.min(1, (c.xp - rank.xp) / (next.xp - rank.xp))) : 1;
  // Probation needs a fair sample: at least 5 rated quests.
  const probation = i > 0 && c.questsDone >= 5 && (c.onTime < 80 || sat(c) < rank.sat);
  return { rank, next, progress, placed, provisional: placed && c.questsDone < 5, probation };
}

/* Access rules between a creator's rank and a quest's tier. */
function activeTrackers(cid) {
  return Object.entries(trackers).filter(([k, t]) => k.endsWith(":" + cid) && t.step < 6 && !t.killed).map(([, t]) => t);
}
function access(c, q, ignoreTiming) {
  const st = standing(c);
  const h = tierIdx(st.rank.tier), qi = tierIdx(q.tier);
  if (q.tier === "S+") {
    return st.rank.id === "elite" && (q.invited || []).includes(c.id)
      ? { ok: true, kind: "invite", label: "Invited (S+)", xp: 1 }
      : { ok: false, kind: "blocked", label: "S+ quests are invite-only for Elites" };
  }
  if (st.probation && qi >= h) return { ok: false, kind: "blocked", label: "On probation: step-down quests only until your record recovers" };
  if (qi === h) return { ok: true, kind: "home", label: `Matches ${st.rank.name} clearance`, xp: 1 };
  if (qi === h - 1) {
    if (!ignoreTiming) {
      if (q.hoursAgo < 48) return { ok: false, kind: "blocked", label: `Head start for creators cleared for ${q.tier} Tier: opens to you in ${48 - q.hoursAgo} hours` };
      const cap = Math.max(1, Math.floor(q.slots / 3));
      const used = Object.entries(trackers).filter(([k, t]) => k.startsWith(q.id + ":") && t.kind === "step-down").length;
      if (used >= cap) return { ok: false, kind: "blocked", label: "Step-down slots for this quest are full" };
      if (c.id && activeTrackers(c.id).filter(t => t.kind === "step-down").length >= 2) return { ok: false, kind: "blocked", label: "You already have 2 active step-down quests" };
    }
    return { ok: true, kind: "step-down", label: "Step down one tier (half XP)", xp: 0.5 };
  }
  if (qi === h + 1) {
    if (!q.openToRising) return { ok: false, kind: "blocked", label: `${q.tier} Tier is above your rank, and this quest isn't open to rising talent` };
    if (st.progress < 0.75) return { ok: false, kind: "blocked", label: `Stretch quests need 75% progress to ${st.next.name} (you're at ${Math.round(st.progress * 100)}%)` };
    if (!ignoreTiming && c.id && activeTrackers(c.id).some(t => t.kind === "stretch")) return { ok: false, kind: "blocked", label: "You already have an active stretch quest" };
    return { ok: true, kind: "stretch", label: "Stretch quest (1.5× XP)", xp: 1.5 };
  }
  return { ok: false, kind: "blocked", label: qi < h ? `${q.tier} Tier is reserved for lower ranks` : `${q.tier} Tier is above your rank` };
}

function eligibility(c, q, ignoreTiming) {
  const checks = [];
  const a = access(c, q, ignoreTiming);
  checks.push({ label: a.label, pass: a.ok });
  if (c.idVerified === false) checks.push({ label: "ID verification required", pass: false });
  const mode = q.platformMode || "all";
  const results = q.platforms.map(req => {
    const acct = c.platforms[req.p];
    return { req, acct, ok: !!acct && acct.followers >= req.min && acct.eng >= q.minEngagement };
  });
  const platOk = mode === "all" ? results.every(r => r.ok) : results.some(r => r.ok);
  results.forEach(r => {
    const n = PLATFORMS[r.req.p];
    checks.push({ label: `${n}: ${fmt(r.req.min)}+ verified followers, engagement ${ordinal(q.minEngagement)} percentile+` + (r.acct ? ` (yours: ${fmt(r.acct.followers)}, ${ordinal(r.acct.eng)})` : " (not connected)"), pass: r.ok, soft: mode === "any" });
  });
  if (mode === "any") checks.push({ label: "At least one listed platform qualifies", pass: platOk });
  checks.push({ label: `Content fits: ${q.niches.concat(q.otherNiche ? [q.otherNiche] : []).join(", ")}`, pass: q.niches.some(n => c.niches.includes(n)) || (!q.niches.length && !!q.otherNiche) });
  if (q.alcohol) {
    checks.push({ label: "Creator is 21+ (ID verified)", pass: !!c.age21 });
    checks.push({ label: `At least 70% of audience is 21+ (yours: ${c.audience21}%)`, pass: c.audience21 >= 70 });
  }
  return { checks, ok: checks.filter(x => !x.soft).every(x => x.pass), access: a };
}
/* Who sees what on a quest (Joon, 2026-12-13):
   - Guests see no quests at all ("join to play").
   - Creators see every live quest, but until their ID is verified only the title, business,
     tier, category and town. Pay, product credit and the full brief need a verified ID.
   - Each quest's business picks who sees the pay: every verified creator ("all"), or only
     creators who qualify for it ("qualifying").
   - Other businesses see a business's live quests only if it chose that in Settings >
     Privacy & data (Directory grid, "Active quests" row), and never see the pay (Joon, 2026-12-13).
   In the real app the server would enforce all of this; here it only changes what's drawn. */
const idPending = () => { const c = me(); return !!c && c.idVerified !== true; };
function seesQuest(q) {
  if (isGuest()) return false;
  if (!isBiz() || ownsQuest(q)) return true;
  return !!dirPrefs("business:" + q.businessId).questsBusinesses;
}
const seesBrief = q => seesQuest(q) && !idPending();
function seesPay(q) {
  if (!seesBrief(q)) return false;
  if (ownsQuest(q)) return true;
  const c = me();
  if (!c) return false; // other businesses never see pay
  return q.payVisibility !== "qualifying" || eligibility(c, q, true).ok;
}
/* Short line shown where the pay would be. */
const payHiddenText = q => isBiz() ? "Pay is shown only to creators" : idPending() ? "Verify your ID to see the pay" : "Pay shown to creators who qualify";
const everyone = () => CREATOR_POOL.concat(FEATURED_CREATORS.map(c => creator(c.id)));
function qualified(q) {
  const out = { total: 0, home: 0, step: 0, stretch: 0 };
  everyone().forEach(c => {
    const e = eligibility(c, q, true);
    if (e.ok) { out.total++; if (e.access.kind === "home" || e.access.kind === "invite") out.home++; else if (e.access.kind === "step-down") out.step++; else out.stretch++; }
  });
  return out;
}
const poolSize = () => everyone().length;

/* Achievement badges */
function badgesFor(c) {
  const st = standing(c);
  const onTimeCount = Math.round(c.questsDone * c.onTime / 100);
  const list = [
    { icon: "★", name: "Getting started", earned: !!c.idVerified && Object.keys(c.platforms).length > 0, note: "Verify your ID and connect a social account" },
    { icon: "✓", name: "Socials verified", earned: Object.keys(c.platforms).length > 0, note: Object.keys(c.platforms).map(p => PLATFORMS[p]).join(", ") },
    { icon: "ID", name: "ID verified", earned: !!c.idVerified, note: "Government ID checked" },
    { icon: "21", name: "21+ verified", earned: !!c.age21 && c.idVerified === true, note: "Can take alcohol quests" },
    { icon: "1", name: "First quest", earned: c.questsDone >= 1, note: "Completed a first quest" },
    { icon: "10", name: "Reliable", earned: onTimeCount >= 10, note: "10 quests on time" },
    { icon: "50", name: "Dependable", earned: onTimeCount >= 50, note: "50 quests on time" },
    { icon: "100", name: "Steadfast", earned: onTimeCount >= 100, note: "100 quests on time" }
  ];
  if (c.placed) list.push({ icon: "⇧", name: `Placed: ${rankById(c.placed).name}`, earned: true, note: st.provisional ? "Provisional: first 5 quests must be on time with 4★+" : "Placement confirmed" });
  return list;
}

/* ============================================================
   5. QUEST TIER SUGGESTION
   ============================================================ */
function effortHours(line) {
  const s = line.toLowerCase();
  const n = parseInt(s, 10) || 1;
  if (/youtube|vlog|(\d+)\s*[–-]\s*(\d+)\s*min|long/.test(s) && !/short/.test(s)) return 8 * n;
  if (/reel|tiktok|short|video/.test(s)) return 3 * n;
  if (/photo|carousel|image/.test(s)) return /\d/.test(s) ? 0.5 * n : 2;
  if (/stor(y|ies)|frame/.test(s)) return 0.3 * n;
  return 2;
}
function suggestTier(q) {
  const reasons = [];
  const add = (pts, text) => { if (pts) reasons.push(`${text} (+${pts})`); return pts; };
  let score = 0;
  const hours = q.deliverables.reduce((s, d) => s + effortHours(d), 0);
  score += add(hours >= 20 ? 3 : hours >= 8 ? 2 : hours >= 3 ? 1 : 0, `About ${Math.round(hours)} hours of production`);
  const n = q.deliverables.length;
  score += add(n >= 7 ? 3 : n >= 4 ? 2 : n >= 2 ? 1 : 0, `${n} deliverables`);
  const reach = Math.max(0, ...q.platforms.map(p => p.min));
  score += add(reach >= 50000 ? 3 : reach >= 10000 ? 2 : reach >= 2000 ? 1 : 0, `${fmt(reach)}+ followers required`);
  const rights = q.usage === "ads" ? 3 : q.usage === "repost365" ? 2 : q.usage === "none" ? 0 : 1;
  const live = q.ongoing ? 3 : q.liveDays >= 365 ? 2 : q.liveDays >= 180 ? 1 : 0;
  score += add(Math.max(rights, live), rights >= live ? USAGE_RIGHTS[q.usage] : (q.ongoing ? "Post stays live ongoing" : `Post stays live ${LIVE_OPTIONS[q.liveDays]}`));
  score += add(q.alcohol ? 1 : 0, "Regulated category (alcohol)");
  const days = q.deadline.type === "days" ? q.deadline.days : Math.round((new Date(q.deadline.date) - Date.now()) / 864e5);
  score += add(days < 7 ? 1 : 0, "Tight deadline (under 7 days)");
  const pay = q.pay.base + (q.pay.bonus ? q.pay.bonus.cap : 0);
  score += add(pay >= 2000 ? 3 : pay >= 500 ? 2 : pay >= 150 ? 1 : 0, `${money(pay)} possible pay per creator`);
  const tier = score >= 13 ? "S" : score >= 10 ? "A" : score >= 7 ? "B" : score >= 4 ? "C" : "D";
  return { tier, score, reasons: reasons.length ? reasons : ["Simple, low-risk quest"] };
}

const fundFor = q => (q.pay.base + (q.pay.bonus ? q.pay.bonus.cap : 0)) * q.slots;
function paySummary(q) { return headlinePay(q) + (q.pay.bonus ? ` + up to ${money(q.pay.bonus.cap)}` : ""); }
const payModelLabel = m => ({ deliverable: "Per deliverable", result: "Per result", both: "Deliverable + performance bonus" }[m]);
const liveQuests = () => quests.filter(q => q.status === "live");
function promoteScheduled() {
  quests.forEach(q => { if (q.status === "scheduled" && new Date(q.scheduledAt) <= new Date()) { q.status = "live"; q.hoursAgo = 0; } });
}

/* ============================================================
   6. STANDARD AGREEMENT (draft — attorney review required)
   ============================================================ */
function agreementHTML(q) {
  const b = bizOf(q);
  return `
  <div class="agreement">
    <p class="muted small">Draft template for the demo. It must be reviewed by an attorney before real use.</p>
    <h3>Standard quest agreement</h3>
    <ol>
      <li><b>Parties.</b> ${esc(b.name)} (the Business) and the creator who signs (the Creator). GuildPost provides the platform and holds payment; it is not a party to the creative work.</li>
      <li><b>Work.</b> The Creator delivers: ${q.deliverables.map(esc).join("; ")}. Deadline: ${deadlineText(q)}.${q.tags && q.tags.hashtags.length ? ` Required hashtags: ${q.tags.hashtags.map(esc).join(" ")}.` : ""}${q.tags && q.tags.tagBusiness ? ` The post tags ${esc(q.tags.handle)}.` : ""}</li>
      <li><b>Approval.</b> The Creator submits a private draft. The Business reviews it against the approval checklist and may request up to ${q.revisions} revision${q.revisions === 1 ? "" : "s"}, each citing a checklist item. If the Business does not respond within 5 days, the draft is approved automatically.</li>
      <li><b>Payment.</b> The Business funds ${money(q.pay.base)} base payment${q.pay.bonus ? ` and a performance bonus of ${money(q.pay.bonus.perUnit)} per result up to ${money(q.pay.bonus.cap)}` : ""} before work starts. Base payment is released on approval and no later than 30 days after the work is completed. Unearned bonus funds are refunded to the Business after the tracking window.</li>
      ${q.loot && q.loot.item ? `<li><b>Product or store credit.</b> ${esc(q.loot.item)}, retail value ${money(q.loot.value)}, reported as income to the Creator.</li>` : ""}
      <li><b>Kill fee.</b> If the Business rejects the work after all revision rounds, the Creator receives 30% of the base payment and keeps all rights to the content. The Business may not use it.</li>
      <li><b>Ownership and use.</b> The Creator owns the content. Usage rights granted to the Business: ${USAGE_RIGHTS[q.usage]}.</li>
      <li><b>Keeping the post live.</b> ${liveText(q)}.${q.ongoing ? " The Creator may remove it after 12 months with 14 days' written notice." : ""} The Business may request earlier removal with notice and a reason; if the Creator broke no term, the Creator keeps full payment.</li>
      <li><b>Disclosure.</b> Every sponsored post is clearly labelled (#ad or the platform's Paid Partnership tag), as the FTC requires.</li>
      <li><b>Changes after signing.</b> Changes need a post-acceptance revision that the Creator accepts. If the Creator declines, the original terms stand, or either side may cancel without penalty before work is submitted.</li>
      <li><b>Disputes.</b> Unresolved disagreements go to GuildPost review before any other step.</li>
      <li><b>Order of precedence.</b> Custom terms add to this agreement. If they conflict with sections 3–11, this standard agreement controls.</li>
    </ol>
    <h3>Custom terms from ${esc(b.name)}</h3>
    <p>${q.customTerms ? esc(q.customTerms).replace(/\n/g, "<br>") : "<span class='muted'>None.</span>"}</p>
  </div>`;
}

/* ============================================================
   7. SHARED PIECES
   ============================================================ */
function questCard(q, static_) {
  const b = bizOf(q);
  const c = me();
  let status = "";
  if (c && !static_) {
    const e = eligibility(c, q);
    status = e.ok ? `<span class="pill ok">${e.access.kind === "home" ? "You qualify" : e.access.kind === "step-down" ? "Step down" : e.access.kind === "stretch" ? "Stretch" : "Invited"}</span>` : `<span class="pill no">Not yet</span>`;
  }
  const tag = static_ ? "div" : "a";
  return `
  <${tag} class="quest-card" ${static_ ? "" : `href="#/quest/${q.id}"`}>
    <div class="qc-top"><span class="pill">${catLabel(q.category)}</span>${q.alcohol ? `<span class="pill age">21+</span>` : ""}${status}<span class="qc-tier">${tierBadge(q.tier)}</span></div>
    <h2 class="qc-title">${esc(q.title)}</h2>
    <p class="muted small">${esc(b.name)}${b.city ? " · " + esc(b.city) : ""}</p>
    ${static_ || seesPay(q) ? `<div class="qc-money"><span class="money">${headlinePay(q)}</span>${q.pay.bonus ? `<span class="pill">+ up to ${money(q.pay.bonus.cap)} bonus</span>` : ""}</div>
    ${q.loot && q.loot.item ? `<p class="loot">${esc(q.loot.item)} <span class="muted">(${money(q.loot.value)} value)</span></p>` : ""}`
      : `<p class="qc-locked">${payHiddenText(q)}</p>`}
    ${static_ || seesBrief(q) ? `<p class="qc-meta">${q.slots} slot${q.slots > 1 ? "s" : ""} · ${q.applicants || 0} applied · ${deadlineText(q)}</p>` : ""}
  </${tag}>`;
}
function shareBlock(url, title) {
  const u = encodeURIComponent(url), t = encodeURIComponent(title);
  return `<div class="share">
    <button type="button" class="btn small" data-share="${esc(url)}" data-share-title="${esc(title)}">Share</button>
    <div class="share-menu" hidden>
      <button type="button" class="linkbtn" data-copy="${esc(url)}">Copy link</button>
      <a href="mailto:?subject=${t}&body=${u}">Email</a>
      <a href="sms:?&body=${t}%20${u}">Text message</a>
      <a href="https://twitter.com/intent/tweet?url=${u}&text=${t}" target="_blank" rel="noopener">X</a>
      <a href="https://www.facebook.com/sharer/sharer.php?u=${u}" target="_blank" rel="noopener">Facebook</a>
      <a href="https://www.linkedin.com/sharing/share-offsite/?url=${u}" target="_blank" rel="noopener">LinkedIn</a>
    </div></div>`;
}
const pageURL = hash => location.href.split("#")[0] + hash;
function faceFor(c, size = 40) {
  if (c.photo) return `<img class="photo" src="${c.photo}" width="${size}" height="${size}" alt="${esc(c.name)}">`;
  return `<span class="face-rank" style="width:${size}px;height:${size}px">${rankEmblem(standing(c).rank.id, size * .8)}</span>`;
}
const bizMark = (b, cls = "") => `<span class="biz-mark ${cls}" aria-hidden="true">${esc((b.name || "?")[0])}</span>`;

/* ============================================================
   8. PAGES
   ============================================================ */
function pageHome() {
  const sample = quests.find(q => q.id === "q1") || liveQuests()[0];
  return `
  <section class="hero">
    <div class="wrap hero-grid">
      <div class="hero-copy">
        <p class="eyebrow">For businesses and the creators they hire</p>
        <h1>Hire verified creators. <span class="accent">Pay only for approved work.</span></h1>
        <p class="lead">Post a content campaign in minutes. Every creator's social accounts and ID are verified, every agreement is in writing, and payment is held until you approve the content.</p>
        <div class="cta-row">
          <a class="btn primary lg" href="#/plan" data-as-business>Plan your first quest</a>
          <a class="btn ghost lg" href="#/" data-scroll="#creators">I'm a creator →</a>
        </div>
        <ul class="trust-row"><li>Verified accounts</li><li>Written agreements</li><li>Payment held until approval</li></ul>
      </div>
      <div class="hero-card" role="group" aria-label="Sample quest (fictional)">
        ${questCard(sample, true)}
        <p class="muted small center">Sample quest (fictional)</p>
      </div>
    </div>
  </section>

  <section class="wrap section">
    <h2 class="section-title">Why businesses trust it</h2>
    <div class="features">
      <div class="feature"><span class="f-ico" aria-hidden="true">✓</span><h3>Real creators, real reach</h3><p>Creators verify their ID and sign in to each social account. Engagement is compared with accounts of similar size, so bought followers stand out.</p></div>
      <div class="feature"><span class="f-ico" aria-hidden="true">✎</span><h3>Clear written terms</h3><p>A standard agreement both sides sign, plus your own custom terms, all previewed before anything goes live.</p></div>
      <div class="feature"><span class="f-ico" aria-hidden="true">$</span><h3>Payment held until approval</h3><p>You fund the quest up front. Creators are paid when you approve their draft, or automatically if you don't respond in 5 days.</p></div>
      <div class="feature"><span class="f-ico" aria-hidden="true">#</span><h3>The right level, suggested</h3><p>We suggest a quest tier from effort, reach and pay, and show how many verified creators qualify before you post.</p></div>
    </div>
  </section>

  <section class="wrap section">
    <h2 class="section-title">How it works</h2>
    <ol class="how">
      <li><b>Plan</b><span>Deliverables, requirements, pay, and any product or store credit.</span></li>
      <li><b>Review &amp; schedule</b><span>Preview the full quest, share it with your team, then schedule or publish.</span></li>
      <li><b>Sign &amp; fund</b><span>Qualified creators sign; you accept and fund. The agreement is sealed.</span></li>
      <li><b>Review drafts</b><span>Creators submit in a private workroom. Approve or request changes.</span></li>
      <li><b>Publish</b><span>The post goes live, payment is released, and both sides rate each other.</span></li>
    </ol>
  </section>

  <section class="wrap section">
    <h2 class="section-title">Built for every kind of business</h2>
    <div class="verticals">${VERTICALS.map(v => `<span class="chip static">${esc(v)}</span>`).join("")}</div>
    <p class="muted small">Pilot region for this demo: Napa, Sonoma and Solano counties.</p>
  </section>

  <section class="creator-band" id="creators" tabindex="-1">
    <div class="wrap creator-grid">
      <div>
        <p class="eyebrow light">For creators</p>
        <h2>Join the guild. <span class="accent-light">Rise from Recruit to Elite.</span></h2>
        <p class="lead light">Take on paid quests from verified businesses. Every quest you finish on time earns XP toward your next rank, and each rank opens bigger quests. Established creators can be placed at a higher starting rank.</p>
        <div class="cta-row"><a class="btn gold lg" href="#/join/adventurer">Become an Adventurer</a><a class="btn ghost-light lg" href="#/board">Browse the Quest Board</a></div>
        <ul class="creator-points"><li>Pay held before you start</li><li>Set revision rounds and a kill fee</li><li>You own your content</li></ul>
      </div>
      <div class="ladder-card">
        <div class="ladder">
          ${RANKS.map(r => `<div class="rung">${rankEmblem(r.id, 44)}<b>${r.name}</b><small>${r.tier} Tier</small></div>`).join("")}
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
    <div class="cta-row center"><a class="btn primary lg" href="#/join/merchant">Create a Merchant account</a><a class="btn ghost lg" href="#/plan" data-as-business>Try it with a sample business</a></div>
  </section>`;
}

/* ---------- Quest Board with search and filters ---------- */
function boardList(params) {
  const s = (params.get("q") || "").toLowerCase().trim();
  const cat = params.get("cat") || "all", tier = params.get("tier") || "all", plat = params.get("plat") || "all";
  const sort = params.get("sort") || "new", mine = params.get("mine") === "1";
  const c = me();
  let list = liveQuests().filter(seesQuest);
  // Deliverables are part of the brief, so they're only searched when the viewer can see them.
  if (s) list = list.filter(q => [q.title, bizOf(q).name, bizOf(q).city, catLabel(q.category), seesBrief(q) ? q.deliverables.join(" ") : ""].join(" ").toLowerCase().includes(s));
  if (cat !== "all") list = list.filter(q => q.category === cat);
  if (tier !== "all") list = list.filter(q => q.tier === tier);
  if (plat !== "all") list = list.filter(q => q.platforms.some(p => p.p === plat));
  if (mine && c) list = list.filter(q => eligibility(c, q).ok);
  if (params.get("fav") && c) list = list.filter(q => isFav("business:" + q.businessId));
  // Quests whose pay the viewer can't see sort last, so the order doesn't give the pay away.
  const pay = q => seesPay(q) ? q.pay.base + (q.pay.bonus ? q.pay.bonus.cap : 0) : -1;
  const due = q => q.deadline.type === "days" ? q.deadline.days : Math.round((new Date(q.deadline.date) - Date.now()) / 864e5);
  list.sort(sort === "pay" ? (a, b) => pay(b) - pay(a) : sort === "deadline" ? (a, b) => due(a) - due(b) : (a, b) => a.hoursAgo - b.hoursAgo);
  return list;
}
/* Guests see no quests: a sign-in card instead of the Board or a quest page. */
const questsSignIn = next => `<div class="wrap page narrow"><div class="card center"><h1>Quest Board</h1>
  <p>Sign in to see open quests. Quests are only shown to GuildPost members.</p>
  <a class="btn primary" href="#/signin?next=${encodeURIComponent(next)}">Sign in</a>
  <p class="small"><a href="#/join/adventurer">New? Become an Adventurer</a> · <a href="#/join/merchant">Join as a business</a></p></div></div>`;
function pageBoard(params) {
  if (isGuest()) return questsSignIn("#/board");
  const c = me();
  const opts = (name, val, pairs) => `<select name="${name}" aria-label="${name}">${pairs.map(([v, l]) => `<option value="${v}" ${val === v ? "selected" : ""}>${l}</option>`).join("")}</select>`;
  const qualifying = c ? liveQuests().filter(q => eligibility(c, q).ok).length : 0;
  const st = c && standing(c);
  const greet = c
    ? `<p class="greet">Welcome back, ${esc(c.name.split(" ")[0])}. As a ${st.rank.name}, your clearance is <b>${st.rank.tier} Tier</b>; <b>${qualifying}</b> open quest${qualifying === 1 ? "" : "s"} match you.</p>
      ${idPending() ? `<p class="notice-soft small">Verify your ID to see each quest's pay, product credit and full brief. <a href="#/creator/${c.id}#verify">Verify ID</a></p>` : ""}`
    : `<p class="greet">Your quests, plus quests from businesses that chose to show theirs to other businesses. <a href="#/plan">Plan a quest</a> to add yours.</p>`;
  return `
  <div class="wrap page">
    <div class="page-head"><h1>Quest Board</h1>${greet}</div>
    <form class="toolbar" id="boardTools" role="search" onsubmit="return false">
      <label class="search"><span class="sr">Search quests</span><input type="search" name="q" placeholder="Search quests, businesses, cities…" value="${esc(params.get("q") || "")}" maxlength="80"></label>
      ${opts("cat", params.get("cat") || "all", [["all", "All categories"], ...Object.entries(CATEGORIES)])}
      ${opts("tier", params.get("tier") || "all", [["all", "All tiers"], ...TIERS.map(t => [t, t + " Tier"])])}
      ${opts("plat", params.get("plat") || "all", [["all", "All platforms"], ...Object.entries(PLATFORMS)])}
      ${opts("sort", params.get("sort") || "new", [["new", "Newest"], ["pay", "Highest pay"], ["deadline", "Soonest deadline"]])}
      ${c ? `<label class="inline-check"><input type="checkbox" name="mine" ${params.get("mine") === "1" ? "checked" : ""}> Only quests I can take</label>
        <label class="inline-check"><input type="checkbox" name="fav" ${params.get("fav") ? "checked" : ""}> From my favorite businesses</label>` : ""}
    </form>
    <p class="muted small" id="boardCount"></p>
    <div class="grid" id="boardGrid"></div>
  </div>`;
}
function renderBoardGrid() {
  const params = new URLSearchParams(location.hash.split("?")[1] || "");
  const list = boardList(params);
  $("#boardGrid").innerHTML = list.map(q => questCard(q)).join("") || `<p class="muted">No quests match. Try clearing a filter.</p>`;
  $("#boardCount").textContent = `${list.length} quest${list.length === 1 ? "" : "s"}`;
}

/* ---------- Quest detail ---------- */
function pageQuest(id) {
  if (isGuest()) return questsSignIn("#/quest/" + id);
  const q = findQuest(id);
  if (!q || (q.status !== "live" && !ownsQuest(q)) || !seesQuest(q)) return notFound();
  if (q.status !== "live") { location.replace("#/preview/" + id); return ""; }
  const b = bizOf(q);
  const c = me();
  const t = c && trackers[q.id + ":" + c.id];
  const signed = Object.entries(trackers).filter(([k, tr]) => k.startsWith(q.id + ":"));
  let side;
  if (c) {
    const e = eligibility(c, q);
    side = `
    <div class="card">
      <h2>Can ${esc(c.name.split(" ")[0])} take this quest?</h2>
      <ul class="checks">${e.checks.map(x => `<li class="${x.pass ? "pass" : "fail"}${x.soft ? " soft" : ""}"><span class="sr">${x.pass ? "Met:" : "Not met:"}</span>${esc(x.label)}</li>`).join("")}</ul>
      ${t ? `<a class="btn primary block" href="#/workroom/${q.id}/${c.id}">Open quest workroom</a>`
          : e.ok ? `<button type="button" class="btn primary block" data-toggle="#signBox">Review agreement &amp; accept</button>`
                 : `<p class="muted small">Not eligible yet. Finishing quests at your clearance earns XP toward the next rank.</p>`}
    </div>`;
  } else if (ownsQuest(q)) {
    const qa = qualified(q);
    side = `
    <div class="card">
      <h2>Your quest</h2>
      <p class="big-number">${qa.total}<small> ${qa.total === 1 ? "creator qualifies" : "creators qualify"}${qualifyMix(qa) ? ` (${qualifyMix(qa)})` : ""}</small></p>
      <div class="edit-menu">
        <button type="button" class="btn block" data-toggle="#editMenu" aria-expanded="false">Edit ▾</button>
        <div id="editMenu" class="dropdown" hidden>
          ${signed.length ? `<button type="button" class="linkbtn" disabled>Edit quest <small>(locked: ${signed.length} creator${signed.length > 1 ? "s have" : " has"} signed)</small></button>
            <button type="button" class="linkbtn" data-toggle="#reviseBox">Propose post-acceptance revision</button>`
            : `<a href="#/plan?edit=${q.id}">Edit quest</a>`}
        </div>
      </div>
      <form id="reviseBox" class="form" hidden>
        <label>What would change, and why? <textarea name="revise" rows="3" data-max="500" required></textarea></label>
        <button class="btn primary small" type="submit" data-revise="${q.id}">Notify signed creators</button>
        <p class="muted small">Creators must accept. If they decline, the original terms stand.</p>
      </form>
      <h3>Creators on this quest</h3>
      ${signed.length ? `<ul class="plain-list">${signed.map(([k, tr]) => { const cr = creator(k.split(":")[1]); return `<li><a href="#/workroom/${q.id}/${cr.id}">${esc(cr.name)}</a> · ${STEPS[tr.step][0]}${tr.killed ? " (rejected)" : ""}</li>`; }).join("")}</ul>` : `<p class="muted small">No one has signed yet. Switch to a creator to try accepting it.</p>`}
    </div>`;
  } else {
    const qa = qualified(q);
    side = `<div class="card"><h2>Who qualifies</h2><p class="big-number">${qa.total}<small> of ${poolSize()} demo creators</small></p>
      </div>`;
  }
  const canAsk = c && c.idVerified !== false && Object.keys(c.platforms).length;
  return `
  <div class="wrap page">
    <a class="back" href="#/board">← Quest Board</a>
    <div class="detail">
      <div>
        <div class="qc-top">${tierBadge(q.tier, "lg")}<span class="pill">${catLabel(q.category)}</span>${q.alcohol ? `<span class="pill age">21+ only</span>` : ""}${q.openToRising ? `<span class="pill">Open to rising talent</span>` : ""}<div class="push">${shareBlock(pageURL("#/quest/" + q.id), q.title + " on GuildPost")}</div></div>
        <h1 class="detail-title">${esc(q.title)}</h1>
        <p class="byline">${b.id ? `<a href="#/business/${b.id}">${esc(b.name)}</a>` : esc(b.name)}${b.city ? " · " + esc(b.city) : ""} ${(b.verified || []).length ? `<span class="pill ok">Verified business</span>` : ""} ${b.id ? favButton("business:" + b.id, true) : ""}</p>
        ${seesBrief(q) ? questBody(q) : lockedBody(c)}
        ${c && !t && eligibility(c, q).ok ? `
        <div class="card sign-box" id="signBox" hidden>
          <h2>Agreement</h2>
          ${agreementHTML(q)}
          <label class="inline-check"><input type="checkbox" id="agreeChk"> I've read and agree to the standard agreement and this quest's custom terms.</label>
          <button type="button" class="btn primary lg" data-apply="${q.id}" disabled id="applyBtn">Sign &amp; apply</button>
        </div>` : ""}
        ${seesBrief(q) ? `<div class="card" id="qa">
          <h2>Questions &amp; answers</h2>
          <p class="muted small">Answers are public so every applicant gets the same information.</p>
          ${(q.qa || []).map((x, i) => `
            <div class="qa-item"><p><b>Q:</b> ${esc(x.q)} <span class="muted small">— ${esc(x.by)}</span></p>
            ${x.a ? `<p><b>A:</b> ${esc(x.a)}</p>` : ownsQuest(q) ? `<form class="qa-answer" data-answer="${i}"><input name="a" maxlength="500" placeholder="Write an answer…" required><button type="submit" class="btn small">Answer</button></form>` : `<p class="muted small">Awaiting answer</p>`}</div>`).join("") || `<p class="muted">No questions yet.</p>`}
          ${canAsk ? `<form class="form" id="askForm"><label>Ask ${esc(b.name)} a question <textarea name="q" rows="2" data-max="500" required></textarea></label><button type="submit" class="btn small">Post question</button></form>` : ""}
        </div>` : ""}
      </div>
      <aside class="side" aria-label="Quest actions">${side}</aside>
    </div>
  </div>`;
}
function tagsHTML(q) {
  const t = tagsOf(q);
  if (!q.tags) return "";
  const tags = t.hashtags.map(h => `<span class="chip static">${esc(h)}</span>`).join("");
  return `<h3>Hashtags and tags</h3>
    <dl class="facts">
      <dt>Hashtags ${info("hashtags")}</dt><dd>${t.hashtagMode === "none" ? "None" : t.hashtagMode === "creator" ? "Creator's choice" : `<span class="tag-chips">${tags}</span>${t.hashtagMode === "both" ? `<small class="muted">Required. The creator may add their own.</small>` : `<small class="muted">Required. Use these only.</small>`}`}</dd>
      <dt>Tag the business ${info("tagbiz")}</dt><dd>${t.tagBusiness ? `Yes: ${esc(t.handle)}` : "Not required"}</dd>
    </dl>`;
}
/* Shown instead of the brief to creators who haven't verified their ID. */
const lockedBody = c => `<div class="card notice-soft"><h2>Verify your ID to see the details</h2>
  <p>Pay, product credit, deliverables and terms are shown once your ID is verified. It's also needed to ask questions and take quests.</p>
  ${c ? `<a class="btn primary" href="#/creator/${c.id}#verify">Verify ID</a>` : ""}
  <p class="muted small">Demo: simulated. The real app uses Stripe Identity, so GuildPost never stores ID images.</p></div>`;
function questBody(q) {
  return `
  <div class="card">
    <h2>Deliverables</h2>
    <ul class="plain-list">${q.deliverables.map(d => `<li>${esc(d)}</li>`).join("")}</ul>
    <h3>Approval checklist ${info("checklist")}</h3>
    <ul class="ticks">${q.checklist.map(d => `<li>${esc(d)}</li>`).join("")}</ul>
    ${tagsHTML(q)}
  </div>
  <div class="card">
    <h2>Payment ${aka("Bounty")}</h2>
    ${!seesPay(q) && seesQuest(q) ? `<p>${payHiddenText(q)}. ${isBiz() ? "Other businesses never see a quest's pay." : "You'll see it here if you qualify for this quest."}</p>` : `
    <dl class="facts">
      <dt>Pay model</dt><dd>${payModelLabel(q.pay.model)}</dd>
      <dt>Base payment</dt><dd>${q.pay.base ? money(q.pay.base) + " per creator" : "None (bonus only)"}</dd>
      ${q.pay.bonus ? `<dt>Performance bonus ${info("bonus")}</dt><dd>${money(q.pay.bonus.perUnit)} each for ${esc(q.pay.bonus.kind)}, up to ${money(q.pay.bonus.cap)}</dd>` : ""}
      ${q.loot && q.loot.item ? `<dt>Product or store credit ${aka("Loot")}</dt><dd>${esc(q.loot.item)} (retail value ${money(q.loot.value)}, taxable)</dd>` : ""}
      <dt>Held until approval</dt><dd>${money(fundFor(q))} for ${q.slots} slot${q.slots > 1 ? "s" : ""}</dd>
      ${ownsQuest(q) ? `<dt>Pay shown to</dt><dd>${PAY_VISIBILITY[q.payVisibility || "all"]}</dd>` : ""}
    </dl>`}
  </div>
  <div class="card">
    <h2>Agreement terms</h2>
    <dl class="facts">
      <dt>Deadline ${info("deadline")}</dt><dd>${deadlineText(q)}</dd>
      <dt>Usage rights ${info("usage")}</dt><dd>${USAGE_RIGHTS[q.usage]}</dd>
      <dt>Stays live ${info("live")}</dt><dd>${liveText(q)}</dd>
      <dt>Revisions ${info("revisions")}</dt><dd>${q.revisions} round${q.revisions === 1 ? "" : "s"}</dd>
      <dt>Kill fee ${info("killfee")}</dt><dd>30% of base payment; the creator keeps the content</dd>
      ${q.customTerms ? `<dt>Custom terms ${info("custom")}</dt><dd>${esc(q.customTerms)}</dd>` : ""}
    </dl>
    ${seesPay(q) ? `<button type="button" class="linkbtn" data-toggle="#fullAgreement">Read the full agreement</button>
    <div id="fullAgreement" hidden>${agreementHTML(q)}</div>` : `<p class="muted small">The full agreement includes the pay, so it's shown with it.</p>`}
  </div>`;
}

/* ---------- Creator profile ---------- */
function pageCreator(id) {
  const c = creator(id);
  if (!c) return notFound();
  const st = standing(c);
  const isMe = viewAs.type === "creator" && viewAs.id === id;
  const gates = st.next ? gatesFor(c, st.next) : [];
  return `
  <div class="wrap page">
    <div class="profile-layout">
      <aside class="card profile-card" aria-label="Profile summary">
        <div class="photo-slot">${faceFor(c, 128)}</div>
        ${isMe ? `<label class="btn small upload">Upload photo<input type="file" accept="image/*" id="photoInput" hidden></label>
          ${c.photoStatus ? `<p class="small muted">${c.photoStatus}</p>` : `<p class="small muted">Optional. Faces not required once your ID is verified. Every photo is checked for nudity, violence and drugs.</p>`}` : ""}
        <p class="eyebrow">${isMe ? "Your adventurer profile" : "Adventurer"}</p>
        <h1>${esc(c.name)}</h1>
        <p class="muted">${esc(c.handle)} · ${esc(c.city)}</p>
        ${favButton("creator:" + id)}
        <div class="rank-line">${rankEmblem(st.rank.id, 40)}<div><b>${st.rank.name}</b><small>Clearance: ${st.rank.tier} Tier ${info("rank")}</small></div></div>
        ${st.placed ? `<p><span class="pill">${st.provisional ? "Provisional placement" : "Placed"}</span></p>` : ""}
        ${st.probation ? `<p><span class="pill no">On probation</span></p>` : ""}
        <div class="chips wrap-chips">${c.niches.map(n => `<span class="chip static">${n}</span>`).join("")}</div>
      </aside>
      <div>
        <div class="stats">
          <div class="stat"><b>${c.questsDone}</b><small>Quests completed</small></div>
          <div class="stat"><b>${c.questsDone ? c.onTime + "%" : "—"}</b><small>On time</small></div>
          <div class="stat"><b>${c.questsDone ? sat(c) : "—"}</b><small>Satisfaction ${info("satisfaction")}</small></div>
          <div class="stat"><b>${c.xp.toLocaleString()}</b><small>XP</small></div>
        </div>
        <div class="card">
          <div class="card-head"><h2>${st.next ? `Progress to ${st.next.name}` : "Highest rank reached"}</h2>${st.next ? rankEmblem(st.next.id, 28) : ""}</div>
          ${st.next ? `<div class="xpbar wide" role="progressbar" aria-valuenow="${Math.round(st.progress * 100)}" aria-valuemin="0" aria-valuemax="100" aria-label="XP progress"><span style="width:${Math.round(st.progress * 100)}%"></span></div>
          <p class="small muted">${st.next && c.xp != null ? `<b class="xp-count">${Number(c.xp).toLocaleString()} of ${Number(st.next.xp).toLocaleString()} XP</b> · ` : ""}${Math.round(st.progress * 100)}% of the way. Every gate below must also be met.</p>
          <ul class="checks">${gates.map(g => `<li class="${g.pass ? "pass" : "fail"}">${esc(g.label)} ${g.info ? info(g.info) : ""} <span class="muted">(now: ${esc(g.have)})</span></li>`).join("")}</ul>` : `<p>${esc(st.rank.desc)}</p>`}
          <a class="small" href="#/guide#xp">How ranks and XP work</a>
        </div>
        <div class="card">
          <div class="card-head"><h2>Badges</h2><a class="small" href="#/guide#badges">All achievements and badges</a></div>
          <div class="badges">${badgesFor(c).map(b => `<div class="badge ${b.earned ? "" : "locked"}" title="${esc(b.note)}"><span class="badge-ico">${b.icon}</span><b>${esc(b.name)}</b><small>${b.earned ? esc(b.note) : "Not yet"}</small></div>`).join("")}</div>
        </div>
        <div class="card">
          <h2>Verified accounts</h2>
          <ul class="accounts">
            ${Object.entries(c.platforms).map(([p, a]) => `<li><b>${PLATFORMS[p]}</b><span class="pill ok">Ownership verified</span><span>${fmt(a.followers)} followers</span><span class="muted">Engagement: ${ordinal(a.eng)} percentile for its size</span></li>`).join("")}
            <li id="verify" tabindex="-1"><b>Government ID</b>${c.idVerified ? `<span class="pill ok">Verified</span>` : isMe ? `<button type="button" class="btn small" data-verify-id>Verify ID</button><span class="muted small">Demo: simulated. The real app uses Stripe Identity, so GuildPost never stores ID images.</span>` : `<span class="pill no">Not verified</span>`}</li>
          </ul>
          <p class="muted small">${c.age21 && c.idVerified ? "Age 21+ verified." : c.age21 ? "Age 21+ as entered at sign-up; confirmed when you verify your ID." : "Under 21: alcohol quests are hidden."}</p>
        </div>
        <div class="card locked-card">
          <h2>🔒 Armory</h2>
          <p class="muted">Avatars, gear and Guild Coins unlock after launch.</p>
        </div>
      </div>
    </div>
  </div>`;
}

/* ---------- Business profile and quest management ---------- */
function pageBusiness(id) {
  const b = findBiz(id);
  if (!b) return notFound();
  const isMe = isBiz() && viewAs.id === id;
  const mine = quests.filter(q => q.businessId === id);
  const group = (status, title, link) => {
    const list = mine.filter(q => q.status === status);
    return `<div class="stage"><h3>${title} <span class="count-pill">${list.length}</span></h3>${list.length ? `<ul class="stage-list">${list.map(q => `<li><a href="${link(q)}">${esc(q.title)}</a>${tierBadge(q.tier)}${status === "scheduled" ? `<small class="muted">${fmtDateTime(q.scheduledAt)}</small>` : ""}</li>`).join("")}</ul>` : `<p class="muted small">None</p>`}</div>`;
  };
  return `
  <div class="wrap page">
    <div class="card biz-head">
      ${bizMark(b, "xl")}
      <div>
        <p class="eyebrow">${isMe ? "Your business profile" : "Business"}</p>
        <h1>${esc(b.name)}</h1>
        ${favButton("business:" + id)}
        <p class="muted">${catLabel(b.category)} · ${esc(b.city)} · ${esc(b.plan)} plan</p>
        <p>${esc(b.about)}</p>
        <div class="chips wrap-chips">${b.verified.map(v => `<span class="pill ok">✓ ${esc(v)}</span>`).join("")}</div>
      </div>
      ${isMe ? `<a class="btn primary" href="#/plan">+ Plan a quest</a>` : ""}
    </div>
    ${isMe && !b.verified.length ? `<div class="card notice-soft"><h2>Finish verification</h2>
      <p>You can plan and draft quests now. To publish, we verify your business registration and the owner's ID (Stripe Identity in the real app, so GuildPost never stores ID images)${b.alcohol ? ", plus your ABC license" : ""}.</p>
      <button type="button" class="btn primary" data-verify-biz>Verify business (simulated)</button></div>` : ""}
    <div class="stats two">
      <div class="stat"><b>${b.rating ? b.rating.toFixed(1) : "New"}</b><small>Creator rating</small></div>
      <div class="stat"><b>${b.questsPosted}</b><small>Quests posted</small></div>
    </div>
    ${isMe ? `
      <h2 class="section-title">Your quests ${info("stages")}</h2>
      <div class="stages">
        ${group("draft", "Drafts", q => `#/plan?edit=${q.id}`)}
        ${group("review", "Ready for review", q => `#/preview/${q.id}`)}
        ${group("scheduled", "Scheduled", q => `#/preview/${q.id}`)}
        ${group("live", "Live", q => `#/quest/${q.id}`)}
      </div>
      ${templatesSection(id)}` : `
      <h2 class="section-title">Open quests</h2>
      ${isGuest() ? `<p class="muted"><a href="#/signin?next=${encodeURIComponent("#/business/" + id)}">Sign in</a> to see open quests.</p>`
        : isBiz() && !mine.some(seesQuest) ? `<p class="muted">This business shows its quests to creators only.</p>`
        : `<div class="grid">${mine.filter(q => q.status === "live" && seesQuest(q)).map(q => questCard(q)).join("") || `<p class="muted">No open quests.</p>`}</div>`}`}
  </div>`;
}

/* The Creators list moved to directory.js (Directory, Creators tab). */

/* ---------- Plan a quest (businesses only) ---------- */
const LIMITS = { title: 70, line: 150, lines: 10, bonusKind: 80, lootItem: 80, other: 40, custom: 2000, reason: 200, hashtags: 200, handle: 60 };
const MAX_HASHTAGS = 10;
const HASHTAG_MODES = { required: "We set them", both: "We set some, the creator can add more", creator: "The creator chooses", none: "No hashtags" };
/* Default hashtags and tagging for older quests that predate these fields. */
const tagsOf = q => q.tags || { hashtagMode: "creator", hashtags: [], tagBusiness: false, handle: "" };
const suggestedHandle = b => "@" + String(b.name || "").toLowerCase().replace(/[^a-z0-9]/g, "");
/* "wine country, #Sonoma Napa" → ["#winecountry"...]: split on commas/spaces, keep letters, numbers and _ */
function parseHashtags(text) {
  const out = [];
  String(text || "").split(/[\s,]+/).forEach(w => {
    const t = w.replace(/^#+/, "").replace(/[^\p{L}\p{N}_]/gu, "");
    if (t && !out.some(x => x.toLowerCase() === "#" + t.toLowerCase())) out.push("#" + t);
  });
  return out;
}
function pagePlan(params) {
  if (!isBiz()) return `
    <div class="wrap page narrow"><div class="card center">
      <h1>Planning quests is for businesses</h1>
      <p>${isGuest() ? "Sign in or create a Merchant account to plan a quest." : "You're signed in as a creator. Switch to a business to plan a quest."}</p>
      ${isGuest() ? `<a class="btn primary" href="#/join/merchant">Create a Merchant account</a> <a class="btn" href="#/signin">Sign in</a>` : `<button type="button" class="btn primary" data-switch="business:b1">View as a sample business</button>`}
    </div></div>`;
  const biz = findBiz(viewAs.id);
  const editId = params.get("edit");
  const e = editId ? findQuest(editId) : null;
  if (editId && (!e || !ownsQuest(e))) return notFound();
  // Start from a saved template or copy a past quest (campaigns.js); dates are cleared.
  const tpl = !e && params.get("tpl") ? templateById(params.get("tpl")) : null;
  const copyOf = !e && params.get("from") ? findQuest(params.get("from")) : null;
  if ((params.get("tpl") && !tpl) || (copyOf && !ownsQuest(copyOf))) return notFound();
  const fromSaved = tpl ? clearDates(tpl.quest) : copyOf ? clearDates(copyOf) : null;
  const v = e || fromSaved || {
    title: "Weekend Tasting Feature", category: "wine", alcohol: true, tier: "", openToRising: false,
    platforms: [{ p: "instagram", min: 3000 }], platformMode: "all", minEngagement: 40, niches: ["wine", "lifestyle"], otherNiche: "",
    deliverables: ["1 Instagram Reel (30–60s)", "3 story frames on visit day"],
    checklist: ["Show the tasting room", "Say the business name in the first 5 seconds", "#ad or Paid Partnership label"],
    revisions: 2, deadline: { type: "days", days: 21 }, slots: 3, usage: "repost90", liveDays: 90, ongoing: false,
    pay: { model: "both", base: 200, bonus: { kind: "Sales (unique code)", perUnit: 20, cap: 200 } },
    loot: { item: "Tasting for two", value: 80 }, customTerms: "",
    tags: { hashtagMode: "both", hashtags: ["#" + biz.name.replace(/[^A-Za-z0-9]/g, "")], tagBusiness: true, handle: suggestedHandle(biz) }
  };
  const tg = tagsOf(v);
  const check = fromSaved ? " check-me" : ""; // highlight fields that usually change between runs
  const plat = k => v.platforms.find(p => p.p === k);
  const tomorrow = new Date(Date.now() + 864e5).toISOString().slice(0, 10);
  return `
  <div class="wrap page">
    <div class="page-head"><h1>${e ? "Edit quest" : "Plan a quest"}</h1><p class="greet">Posting as <b>${esc(biz.name)}</b>. Next step: a full preview you can share before anything goes live.</p></div>
    ${e ? "" : templatePicker(tpl, copyOf)}
    <div class="live-mini" id="liveMini" aria-hidden="true"></div>
    <div class="detail">
      <form id="planForm" class="card form" novalidate data-edit="${e ? e.id : ""}">
        <h2><span class="step">1</span> The quest</h2>
        <label class="${check.trim()}">Title <input name="title" required data-max="${LIMITS.title}" value="${esc(v.title)}"></label>
        <label>Category <select name="category">${Object.entries(CATEGORIES).map(([k, l]) => `<option value="${k}" ${v.category === k ? "selected" : ""}>${l}</option>`).join("")}</select></label>
        <label class="inline"><input type="checkbox" name="alcohol" ${v.alcohol ? "checked" : ""}> Involves alcohol (21+ creators, mostly 21+ audience)</label>

        <h2><span class="step">2</span> Who can take it</h2>
        <fieldset>
          <legend>Platforms and minimum followers</legend>
          ${Object.entries(PLATFORMS).map(([k, n]) => `
            <div class="plat-row"><label class="inline"><input type="checkbox" name="plat_${k}" ${plat(k) ? "checked" : ""}> ${n}</label>
            <input type="number" inputmode="numeric" name="min_${k}" value="${plat(k) ? plat(k).min : 1000}" min="0" step="100" aria-label="${n} minimum followers"></div>`).join("")}
          <label>Creators need <select name="platformMode"><option value="all" ${v.platformMode !== "any" ? "selected" : ""}>all checked platforms</option><option value="any" ${v.platformMode === "any" ? "selected" : ""}>any one of them</option></select></label>
        </fieldset>
        <div class="flabel"><label for="pf-minEngagement">Minimum engagement</label> ${info("engagement")}: <output id="engOut"></output> percentile
          <input type="range" id="pf-minEngagement" name="minEngagement" min="0" max="90" step="5" value="${v.minEngagement}"></div>
        <fieldset>
          <legend>Content fit</legend>
          <div class="checkrow">${NICHES.map(n => `<label class="inline"><input type="checkbox" name="niche" value="${n}" ${v.niches.includes(n) ? "checked" : ""}> ${n}</label>`).join("")}
            <label class="inline"><input type="checkbox" name="otherOn" ${v.otherNiche ? "checked" : ""}> Other</label></div>
          <label class="other-field">Other content fit <input name="otherNiche" data-max="${LIMITS.other}" value="${esc(v.otherNiche || "")}" ${v.otherNiche ? "" : "disabled"} placeholder="e.g. pets, books"></label>
        </fieldset>

        <h2><span class="step">3</span> Deliverables and approval</h2>
        <label>Deliverables (one per line) <textarea name="deliverables" rows="3" data-lines="${LIMITS.lines}" data-linemax="${LIMITS.line}">${esc(v.deliverables.join("\n"))}</textarea></label>
        <div class="flabel"><label for="pf-checklist">Approval checklist (one per line)</label> ${info("checklist")} <textarea id="pf-checklist" name="checklist" rows="4" data-lines="${LIMITS.lines}" data-linemax="${LIMITS.line}">${esc(v.checklist.join("\n"))}</textarea></div>
        <fieldset class="${check.trim()}">
          <legend>Deadline ${info("deadline")}</legend>
          <div class="deadline-row"><label class="inline"><input type="radio" name="deadlineType" value="days" ${v.deadline.type === "days" ? "checked" : ""}> Within</label>
            <input type="number" inputmode="numeric" name="deadlineDays" value="${v.deadline.days || 21}" min="3" max="180" aria-label="Days after signing"><span>days of signing</span></div>
          <div class="deadline-row"><label class="inline"><input type="radio" name="deadlineType" value="date" ${v.deadline.type === "date" ? "checked" : ""}> By a fixed date</label>
            <input type="date" name="deadlineDate" min="${tomorrow}" value="${v.deadline.date || ""}" aria-label="Deadline date"></div>
        </fieldset>
        <div class="row3">
          <div class="flabel"><label for="pf-revisions">Revision rounds</label> ${info("revisions")} <input type="number" inputmode="numeric" id="pf-revisions" name="revisions" value="${v.revisions}" min="0" max="5"></div>
          <div class="flabel${check}"><label for="pf-slots">Creator slots</label> ${info("slots")} <input type="number" inputmode="numeric" id="pf-slots" name="slots" value="${v.slots}" min="1" max="50"></div>
        </div>
        <div class="flabel"><label for="pf-usage">Usage rights</label> ${info("usage")} <select id="pf-usage" name="usage">${Object.entries(USAGE_RIGHTS).map(([k, l]) => `<option value="${k}" ${v.usage === k ? "selected" : ""}>${l}</option>`).join("")}</select></div>
        <fieldset>
          <legend>Post stays live ${info("live")}</legend>
          <select name="liveDays" aria-label="Minimum time live" ${v.ongoing ? "disabled" : ""}>${Object.entries(LIVE_OPTIONS).map(([k, l]) => `<option value="${k}" ${+k === v.liveDays ? "selected" : ""}>${l}</option>`).join("")}</select>
          <label class="inline"><input type="checkbox" name="ongoing" ${v.ongoing ? "checked" : ""}> Ongoing: stays live until both sides agree otherwise</label>
        </fieldset>

        <h2><span class="step">4</span> Hashtags and tags</h2>
        <fieldset>
          <legend>Hashtags ${info("hashtags")}</legend>
          <div class="checkrow">${Object.entries(HASHTAG_MODES).map(([k, l]) => `<label class="inline"><input type="radio" name="hashtagMode" value="${k}" ${tg.hashtagMode === k ? "checked" : ""}> ${l}</label>`).join("")}</div>
          <label class="hashtag-field">Your hashtags <span class="muted small">(up to ${MAX_HASHTAGS})</span> <input name="hashtags" data-max="${LIMITS.hashtags}" value="${esc(tg.hashtags.join(" "))}" placeholder="#BrambleguardCellars #SonomaValley" autocapitalize="off" spellcheck="false"></label>
          <div class="hashtag-preview" id="hashtagPreview" aria-live="polite"></div>
        </fieldset>
        <fieldset>
          <legend>Tag your business in the post? ${info("tagbiz")}</legend>
          <div class="checkrow"><label class="inline"><input type="radio" name="tagBusiness" value="yes" ${tg.tagBusiness ? "checked" : ""}> Yes, tag or @mention us</label>
            <label class="inline"><input type="radio" name="tagBusiness" value="no" ${tg.tagBusiness ? "" : "checked"}> No</label></div>
          <label class="handle-field">Account to tag <input name="handle" data-max="${LIMITS.handle}" value="${esc(tg.handle || suggestedHandle(biz))}" autocapitalize="off" spellcheck="false" placeholder="@yourbusiness"></label>
        </fieldset>

        <h2><span class="step">5</span> Payment ${aka("Bounty")}</h2>
        <div class="checkrow" role="radiogroup" aria-label="Pay model">
          ${[["deliverable", "Per deliverable"], ["result", "Per result"], ["both", "Both"]].map(([k, l]) => `<label class="inline"><input type="radio" name="model" value="${k}" ${v.pay.model === k ? "checked" : ""}> ${l}</label>`).join("")}
        </div>
        <label class="${check.trim()}">Base payment per creator ($) <input type="number" inputmode="numeric" name="base" value="${v.pay.base}" min="0" step="25"></label>
        <div class="row3">
          <div class="flabel"><label for="pf-bonusKind">Performance bonus for</label> ${info("bonus")} <input id="pf-bonusKind" name="bonusKind" data-max="${LIMITS.bonusKind}" value="${esc(v.pay.bonus ? v.pay.bonus.kind : "Sales (unique code)")}"></div>
          <label>$ per result <input type="number" inputmode="numeric" name="perUnit" value="${v.pay.bonus ? v.pay.bonus.perUnit : 20}" min="0"></label>
          <label>Bonus cap per creator ($) <input type="number" inputmode="numeric" name="cap" value="${v.pay.bonus ? v.pay.bonus.cap : 200}" min="0" step="25"></label>
        </div>
        <div class="row3">
          <div class="flabel"><label for="pf-lootItem">Product or store credit</label> ${info("loot")} <input id="pf-lootItem" name="lootItem" data-max="${LIMITS.lootItem}" value="${esc(v.loot.item || "")}"></div>
          <label>Retail value ($) <input type="number" inputmode="numeric" name="lootValue" value="${v.loot.value || 0}" min="0"></label>
        </div>
        <fieldset class="field"><legend>Who sees the pay ${info("payvis")}</legend>
          ${Object.entries(PAY_VISIBILITY).map(([k, l]) => `<label class="inline"><input type="radio" name="payVisibility" value="${k}" ${(v.payVisibility || "all") === k ? "checked" : ""}> ${l}</label>`).join("")}
        </fieldset>

        <h2><span class="step">6</span> Quest tier ${info("tier")}</h2>
        <div class="suggest" id="tierSuggest"></div>
        <label>Tier <select name="tier">${TIERS.map(t => `<option value="${t}">${t === "S+" ? "S+ (invite-only, Elites)" : t + " Tier · " + (RANKS.find(r => r.tier === t) || {}).name + "s"}</option>`).join("")}</select></label>
        <label class="override-field" hidden>Why a different tier? (needed when moving more than one tier) <input name="tierReason" data-max="${LIMITS.reason}" value="${esc(v.tierReason || "")}"></label>
        <label class="inline"><input type="checkbox" name="openToRising" ${v.openToRising ? "checked" : ""}> Open to rising talent</label>${info("rising")}

        <h2><span class="step">7</span> Agreement</h2>
        <p class="small">Every quest uses the standard agreement. <button type="button" class="linkbtn" data-toggle="#stdAgreement">Preview the standard agreement</button></p>
        <div id="stdAgreement" class="std-agree" hidden></div>
        <div class="flabel"><label for="pf-customTerms">Custom terms (optional)</label> ${info("custom")} <textarea id="pf-customTerms" name="customTerms" rows="4" data-max="${LIMITS.custom}" placeholder="e.g. visiting hours, parking, brand words to avoid">${esc(v.customTerms || "")}</textarea></div>

        <div class="form-actions">
          <button class="btn lg" type="submit" data-save="template">Save as template</button>
          <button class="btn lg" type="submit" data-save="draft">Save draft</button>
          <button class="btn primary lg" type="submit" data-save="review">Preview &amp; review →</button>
        </div>
      </form>
      <aside class="side" aria-label="Live check"><div class="card sticky" id="livePanel"></div></aside>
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
    category: f.get("category"), alcohol: !!f.get("alcohol"),
    tier: f.get("tier"), tierReason: f.get("tierReason") || "", openToRising: !!f.get("openToRising"),
    platforms, platformMode: f.get("platformMode"), minEngagement: +f.get("minEngagement"),
    niches: f.getAll("niche"), otherNiche: f.get("otherOn") ? String(f.get("otherNiche") || "").trim() : "",
    deliverables: lines(f.get("deliverables")), checklist: lines(f.get("checklist")),
    deadline: f.get("deadlineType") === "date" ? { type: "date", date: f.get("deadlineDate") } : { type: "days", days: +f.get("deadlineDays") || 21 },
    revisions: +f.get("revisions"), slots: Math.max(1, +f.get("slots") || 1),
    usage: f.get("usage"), ongoing: !!f.get("ongoing"), liveDays: +(f.get("liveDays") || form.liveDays.value),
    pay: {
      model,
      base: model === "result" ? 0 : +f.get("base") || 0,
      bonus: model === "deliverable" ? null : { kind: f.get("bonusKind") || "Results", perUnit: +f.get("perUnit") || 0, cap: +f.get("cap") || 0 }
    },
    loot: { item: String(f.get("lootItem") || "").trim(), value: +f.get("lootValue") || 0 },
    payVisibility: f.get("payVisibility") === "qualifying" ? "qualifying" : "all",
    customTerms: String(f.get("customTerms") || "").trim(),
    tags: {
      hashtagMode: f.get("hashtagMode") || "creator",
      hashtags: ["required", "both"].includes(f.get("hashtagMode")) ? parseHashtags(f.get("hashtags")) : [],
      tagBusiness: f.get("tagBusiness") === "yes",
      handle: f.get("tagBusiness") === "yes" ? String(f.get("handle") || "").trim().replace(/^@*/, "@").replace(/^@$/, "") : ""
    }
  };
}

let tierTouched = false;
function updatePlan(first) {
  const form = $("#planForm");
  if (!form) return;
  // dependent fields
  form.otherNiche.disabled = !form.otherOn.checked;
  form.liveDays.disabled = form.ongoing.checked;
  form.deadlineDays.disabled = form.deadlineType.value !== "days";
  form.deadlineDate.disabled = form.deadlineType.value !== "date";
  const setsTags = ["required", "both"].includes(form.hashtagMode.value);
  form.hashtags.disabled = !setsTags;
  form.handle.disabled = form.tagBusiness.value !== "yes";
  const tagsNow = parseHashtags(form.hashtags.value);
  $("#hashtagPreview").innerHTML = setsTags
    ? (tagsNow.length ? tagsNow.slice(0, MAX_HASHTAGS).map(t => `<span class="chip static">${esc(t)}</span>`).join("") : `<span class="muted small">Your hashtags will show here.</span>`)
      + (form.hashtagMode.value === "both" ? `<span class="muted small">+ the creator's own</span>` : "")
    : `<span class="muted small">${form.hashtagMode.value === "creator" ? "Creators add the hashtags they think fit." : "Creators won't be asked to use hashtags."}</span>`;
  $("#engOut").textContent = ordinal(+form.minEngagement.value);
  const sugg = suggestTier(readForm(form));
  if (first) { const ed = findQuest(form.dataset.edit); form.tier.value = ed ? ed.tier : sugg.tier; tierTouched = !!ed; }
  else if (!tierTouched) form.tier.value = sugg.tier;
  const q = readForm(form);
  const gap = Math.abs(tierIdx(q.tier) - tierIdx(sugg.tier));
  $(".override-field").hidden = !(gap > 1 && q.tier !== "S+");
  $("#tierSuggest").innerHTML = `<p><b>Suggested: ${tierBadge(sugg.tier)} ${sugg.tier} Tier</b> <span class="muted small">(score ${sugg.score})</span></p>
    <ul class="reasons">${sugg.reasons.map(r => `<li>${esc(r)}</li>`).join("")}</ul>
    ${q.tier !== sugg.tier ? `<p class="small">You chose ${q.tier} Tier. <button type="button" class="linkbtn" data-use-suggested="${sugg.tier}">Use the suggestion</button></p>` : ""}`;
  // warnings
  const warnings = [];
  ["deliverables", "checklist"].forEach(n => {
    const ls = q[n];
    if (ls.length > LIMITS.lines) warnings.push(`${n === "checklist" ? "Checklist" : "Deliverables"}: keep it to ${LIMITS.lines} lines.`);
    if (ls.some(l => l.length > LIMITS.line)) warnings.push(`${n === "checklist" ? "Checklist" : "Deliverables"}: each line must be ${LIMITS.line} characters or fewer.`);
  });
  if (!q.platforms.length) warnings.push("Pick at least one platform.");
  if (!q.niches.length && !q.otherNiche) warnings.push("Pick at least one content fit.");
  if (!q.checklist.length) warnings.push("Add a checklist item so approval is clear for both sides.");
  if (!q.checklist.some(x => /#ad|paid partnership|disclos/i.test(x))) warnings.push("Add an #ad or Paid Partnership item. Disclosure is required for sponsored posts.");
  if (q.deadline.type === "date" && !q.deadline.date) warnings.push("Pick a deadline date.");
  if (["required", "both"].includes(q.tags.hashtagMode) && !q.tags.hashtags.length) warnings.push("Add at least one hashtag, or let the creator choose.");
  if (q.tags.hashtags.length > MAX_HASHTAGS) warnings.push(`Keep it to ${MAX_HASHTAGS} hashtags.`);
  else if (q.tags.hashtags.length > 5) warnings.push("Long hashtag lists crowd the caption. Consider 3 to 5.");
  if (q.tags.tagBusiness && !/^@[A-Za-z0-9._]{2,}$/.test(q.tags.handle)) warnings.push("Add the account to tag, like @yourbusiness.");
  if (gap > 1 && q.tier !== "S+" && !q.tierReason) warnings.push(`${q.tier} Tier is more than one tier from the suggestion (${sugg.tier}). Add a reason.`);
  const qa = q.platforms.length ? qualified(q) : { total: 0, home: 0, step: 0, stretch: 0 };
  if (q.tier === "S+") warnings.push("S+ is invite-only: you'll choose Elites to invite after posting.");
  else if (qa.total === 0) warnings.push("No creators qualify. Lower the tier, followers or engagement requirement.");
  else if (qa.total < q.slots) warnings.push(`Only ${qualifyCount(qa.total)} for ${plural(q.slots, "slot")}.`);
  if (q.pay.base + q.loot.value < PAY_FLOOR[q.tier]) warnings.push(`${q.tier} Tier quests usually offer at least ${money(PAY_FLOOR[q.tier])} in base payment plus product (example floor).`);
  const tone = qa.total === 0 ? "bad" : qa.total < q.slots * 3 ? "warn" : "good";
  $("#livePanel").innerHTML = `
    <h2>Live check</h2>
    <p class="big-number ${tone}">${qa.total}<small> of ${poolSize()} demo creators ${qa.total === 1 ? "qualifies" : "qualify"}${qualifyMix(qa, q.openToRising) ? `<br>${qualifyMix(qa, q.openToRising)}` : ""}</small></p>
    <dl class="facts compact">
      <dt>Tier</dt><dd>${tierBadge(q.tier)} ${q.tier === sugg.tier ? "matches the suggestion" : `suggested ${sugg.tier}`}</dd>
      <dt>You'd fund at signing</dt><dd><b>${money(fundFor(q))}</b><br><small class="muted">base${q.pay.bonus ? " + bonus cap" : ""} × ${q.slots} slots, held until approval</small></dd>
      ${q.loot.item ? `<dt>Product you provide</dt><dd>${esc(q.loot.item)} × ${q.slots} (${money(q.loot.value)} each)</dd>` : ""}
    </dl>
    ${warnings.length ? `<ul class="warnings">${warnings.map(w => `<li>${esc(w)}</li>`).join("")}</ul>` : `<p class="pill ok">Looks balanced</p>`}`;
  $("#liveMini").innerHTML = `${tierBadge(q.tier)} <span class="lm-num ${tone}">${qa.total}</span> ${qa.total === 1 ? "qualifies" : "qualify"} · <b>${money(fundFor(q))}</b>${warnings.length ? ` · <span class="lm-warn">${warnings.length} tip${warnings.length > 1 ? "s" : ""}</span>` : ""}`;
  const std = $("#stdAgreement");
  if (!std.hidden) std.innerHTML = agreementHTML(Object.assign({ businessId: viewAs.id }, q));
  updateCounters();
  return warnings;
}

/* ---------- Preview, share, schedule ---------- */
function pagePreview(id) {
  const q = findQuest(id);
  if (!q) return notFound();
  const own = ownsQuest(q);
  const when = new Date(Date.now() + 864e5); when.setHours(9, 0, 0, 0);
  const local = new Date(when - when.getTimezoneOffset() * 6e4).toISOString().slice(0, 16);
  const stage = { draft: "Draft", review: "Ready for review", scheduled: "Scheduled", live: "Live" }[q.status];
  return `
  <div class="wrap page">
    <div class="preview-bar">
      <div><span class="pill">${stage}</span> ${q.status === "scheduled" ? `<span class="muted small">Goes live ${fmtDateTime(q.scheduledAt)}</span>` : ""} ${info("stages")}</div>
      <div class="preview-actions">
        ${shareBlock(pageURL("#/preview/" + q.id), "Review this quest draft: " + q.title)}
        ${own && q.status !== "live" ? `<a class="btn small" href="#/plan?edit=${q.id}">Edit</a>` : ""}
      </div>
    </div>
    <p class="muted small">This is exactly what creators will see. Share the link with your team before it goes live.</p>
    <div class="detail">
      <div class="preview-frame">
        <div class="qc-top">${tierBadge(q.tier, "lg")}<span class="pill">${catLabel(q.category)}</span>${q.alcohol ? `<span class="pill age">21+ only</span>` : ""}</div>
        <h1 class="detail-title">${esc(q.title)}</h1>
        <p class="byline">${esc(bizOf(q).name)}</p>
        ${questBody(q)}
        <div class="card"><h2>Full agreement</h2>${agreementHTML(q)}</div>
      </div>
      <aside class="side" aria-label="Publishing">
        ${own && !(bizOf(q).verified || []).length ? `<div class="card sticky notice-soft"><h2>Verify your business first</h2><p>Quests go live only from verified businesses. We check your business registration and the owner's ID${q.alcohol ? ", plus your ABC license for alcohol quests" : ""}.</p><a class="btn primary block" href="#/business/${q.businessId}">Go to verification</a></div>` : own ? `<div class="card sticky">
          <h2>${q.status === "scheduled" ? "Scheduled" : "Ready to go live?"}</h2>
          <form id="scheduleForm" class="form">
            <label>${q.status === "scheduled" ? "Change the date" : "Schedule for"} <input type="datetime-local" name="when" value="${q.scheduledAt ? new Date(new Date(q.scheduledAt) - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 16) : local}" required></label>
            <button class="btn primary block" type="submit">${q.status === "scheduled" ? "Update schedule" : "Schedule"}</button>
          </form>
          <button type="button" class="btn block" data-publish="${q.id}">Publish now</button>
          <p class="muted small">Scheduling is the default, so there's one more chance to catch mistakes.</p>
        </div>` : `<div class="card"><p class="muted">Preview shared by ${esc(bizOf(q).name)}. Only they can publish it.</p></div>`}
      </aside>
    </div>
  </div>`;
}

/* ---------- Quest workroom (drafts, review, messages) ---------- */
const STEPS = [["Signed & applied", ""], ["Accepted", ""], ["Funded", "Sealed"], ["Draft in review", ""], ["Approved", ""], ["Posted", ""], ["Paid", ""]];
function pageWorkroom(qid, cid) {
  const q = findQuest(qid), c = creator(cid);
  if (!q || !c) return notFound();
  const t = trackers[qid + ":" + cid];
  const isCreator = viewAs.type === "creator" && viewAs.id === cid, isOwner = ownsQuest(q);
  if (!t || (!isCreator && !isOwner)) return `<div class="wrap page narrow"><h1>Quest workroom</h1><div class="card"><p>This workroom is private to ${esc(c.name)} and ${esc(bizOf(q).name)}.</p><button type="button" class="btn" data-switch="creator:${cid}">View as ${esc(c.name)}</button> <button type="button" class="btn" data-switch="business:${q.businessId}">View as ${esc(bizOf(q).name)}</button></div></div>`;
  const b = bizOf(q), step = t.step;
  const wait = (who, sw) => `<p class="muted">Waiting on ${esc(who)}. <button type="button" class="linkbtn" data-switch="${sw}">Switch to ${esc(who)}</button></p>`;
  let panel = "";
  if (t.killed) panel = `<div class="card notice">Rejected after all revision rounds. Kill fee of ${money(Math.round(q.pay.base * 0.3))} paid to the creator, who keeps the content.</div>`;
  else if (step === 0) panel = isOwner ? `<button type="button" class="btn primary" data-act="accept">Accept ${esc(c.name.split(" ")[0])}</button>` : wait(b.name, "business:" + q.businessId);
  else if (step === 1) panel = isOwner ? `<button type="button" class="btn primary" data-act="fund">Sign &amp; fund ${money(q.pay.base + (q.pay.bonus ? q.pay.bonus.cap : 0))}</button>` : wait(b.name, "business:" + q.businessId);
  else if (step === 2) panel = isCreator ? `
    <form class="card form" id="draftForm">
      <h2>Submit your draft</h2>
      ${t.revisionNote ? `<div class="notice-soft"><b>Revision requested:</b> ${esc(t.revisionNote)}</div>` : ""}
      <label>Upload files <input type="file" name="files" multiple accept="image/*,video/*"></label>
      <label>Or a private link (unlisted video, Drive or Dropbox) <input type="url" name="link" placeholder="https://" maxlength="300"></label>
      <label>Note to the business <textarea name="note" rows="2" data-max="500"></textarea></label>
      <button class="btn primary" type="submit">Submit for review</button>
      <p class="muted small">Demo: files stay in your browser and aren't uploaded anywhere.</p>
    </form>` : wait(c.name, "creator:" + cid);
  else if (step === 3) panel = isOwner ? `
    <form class="card form" id="reviewForm">
      <h2>Review the draft</h2>
      ${draftView(t.draft)}
      <fieldset><legend>Checklist: tick each item the draft meets</legend>
        ${q.checklist.map((x, i) => `<label class="inline-check"><input type="checkbox" name="ck" value="${i}" checked> ${esc(x)}</label>`).join("")}
      </fieldset>
      <label>Comments <textarea name="comment" rows="2" data-max="500"></textarea></label>
      <label>Rate this creator <select name="rating">${[5, 4, 3, 2, 1].map(n => `<option value="${n}">${"★".repeat(n)} ${n}</option>`).join("")}</select></label>
      <div class="form-actions">
        <button class="btn primary" type="submit" data-review="approve">Approve</button>
        ${t.revisionsUsed < q.revisions ? `<button class="btn" type="submit" data-review="revise">Request revision (${q.revisions - t.revisionsUsed} left)</button>` : `<button class="btn danger" type="submit" data-review="kill">Reject (kill fee applies)</button>`}
      </div>
      <p class="muted small">Revision requests must untick at least one checklist item. Drafts approve automatically after 5 days without a reply.</p>
    </form>` : `${draftView(t.draft)}${wait(b.name, "business:" + q.businessId)}`;
  else if (step === 4) panel = isCreator ? `<form class="card form" id="postedForm"><h2>Approved! Post it</h2><label>Link to the live post <input type="url" name="url" placeholder="https://" maxlength="300" required></label><button type="submit" class="btn primary">Mark as posted</button></form>` : wait(c.name, "creator:" + cid);
  else if (step === 5) panel = `<button type="button" class="btn primary" data-act="pay">Release payment <small>(automatic in the real app)</small></button>`;
  const pending = (t.revisions || []).filter(r => r.status === "pending");
  return `
  <div class="wrap page narrow">
    <a class="back" href="#/quest/${qid}">← ${esc(q.title)}</a>
    <h1>Quest workroom</h1>
    <p class="muted">${esc(c.name)} × ${esc(b.name)} · ${tierBadge(q.tier)} ${t.kind === "step-down" ? "Step-down quest" : t.kind === "stretch" ? "Stretch quest" : "Quest at clearance"} · Private to both sides</p>
    <ol class="tracker">${STEPS.map(([s, f], i) => `<li class="${t.killed ? (i <= step ? "done" : "") : i < step ? "done" : i === step ? "now" : ""}" ${i === step && !t.killed ? 'aria-current="step"' : ""}>${s}${f ? aka(f) : ""}</li>`).join("")}</ol>
    ${pending.map((r, i) => `<div class="card notice-soft"><h3>Post-acceptance revision proposed</h3><p>${esc(r.text)}</p>${isCreator ? `<button type="button" class="btn primary small" data-rev="accept">Accept change</button> <button type="button" class="btn small" data-rev="decline">Decline (keep original terms)</button>` : `<p class="muted small">Waiting for ${esc(c.name.split(" ")[0])} to respond.</p>`}</div>`).join("")}
    <div class="actions">${panel}</div>
    <div class="card">
      <h2>Messages</h2>
      <ul class="thread">${(t.messages || []).map(m => `<li class="${m.role === viewAs.type ? "mine" : ""}"><b>${esc(m.from)}</b><span>${esc(m.text)}</span></li>`).join("") || `<li class="muted">No messages yet. Messages stay with this quest, so both sides have a record.</li>`}</ul>
      <form id="msgForm" class="msg-form"><label class="sr" for="msgText">Message</label><input id="msgText" name="text" maxlength="500" placeholder="Write a message…" required><button type="submit" class="btn small primary">Send</button></form>
    </div>
    <div class="card"><h2>Activity</h2><ul class="log">${t.log.slice().reverse().map(l => `<li>${esc(l)}</li>`).join("")}</ul></div>
    <button type="button" class="btn small ghost" data-act="reset">Reset this demo quest</button>
  </div>`;
}
function draftView(d) {
  if (!d) return "";
  return `<div class="draft-view"><h3>Submitted draft</h3>
    ${(d.files || []).map(f => f.url && f.type.startsWith("image/") ? `<img src="${f.url}" alt="${esc(f.name)}">` : f.url && f.type.startsWith("video/") ? `<video src="${f.url}" controls></video>` : `<p>📎 ${esc(f.name)}</p>`).join("")}
    ${d.link ? `<p>🔗 <a href="${esc(d.link)}" target="_blank" rel="noopener">${esc(d.link)}</a></p>` : ""}
    ${d.note ? `<p><b>Note:</b> ${esc(d.note)}</p>` : ""}</div>`;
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
      <h3>${p.name}</h3><p class="price">${p.price}</p>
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
    <div class="card" id="xp">
      <h2>How ranks, tiers and XP work</h2>
      <div class="rank-table">
        ${RANKS.map(r => `<div class="rank-row">${rankEmblem(r.id, 40)}<div><b>${r.name}</b> · Quest clearance: ${r.tier} Tier<p class="small">${esc(r.desc)}</p>
          <p class="small muted">${r.quests ? `Needs ${r.quests} quests, ${r.xp.toLocaleString()} XP, satisfaction ${r.sat}+, on time ${r.onTime}%+, and ${r.below.n}+ ${r.below.tier}-Tier quests.` : "Everyone starts here, unless placed higher."}</p></div></div>`).join("")}
      </div>
      <h3>Which quests you can take</h3>
      <ul>
        <li><b>Your quest clearance:</b> always open. Each rank has one: Recruit D Tier, Novice C Tier, Journeyman B Tier, Captain A Tier, Elite S Tier. Elsewhere in GuildPost it's shown as "Clearance".</li>
        <li><b>One tier below (step down):</b> after a 48-hour head start for creators cleared for that tier, for up to 1 in 3 slots, half XP, and at most 2 at a time.</li>
        <li><b>One tier above (stretch):</b> only on quests open to rising talent, once you're 75% of the way to your next rank. 1.5× XP, one at a time.</li>
        <li><b>S+:</b> invite-only for Elites.</li>
      </ul>
      <h3>Earning XP</h3>
      <p><b>XP per quest = tier XP × rating factor × on-time factor × access factor.</b></p>
      <div class="table-wrap" tabindex="0" role="region" aria-label="XP factors table (scrolls sideways)"><table class="xp-table">
        <caption>Factors (draft numbers to tune)</caption>
        <tr><th scope="row">Tier XP</th>${TIERS.map(t => `<td>${t} ${TIER_XP[t]}</td>`).join("")}</tr>
        <tr><th scope="row">Rating</th><td>5★ ×1.25</td><td>4★ ×1</td><td>3★ ×0.6</td><td>1–2★ ×0.25</td><td></td><td></td></tr>
        <tr><th scope="row">Delivery</th><td>On time ×1</td><td>Late ×0.5</td><td>Missed 0</td><td></td><td></td><td></td></tr>
        <tr><th scope="row">Access</th><td>Home ×1</td><td>Step down ×0.5</td><td>Stretch ×1.5</td><td></td><td></td><td></td></tr>
      </table></div>
      <p class="small">Tier XP is the tier's example minimum pay ÷ 5. It's tied to the tier, not to what a business actually pays, so inflating a quest's pay can't buy anyone XP.</p>

      <h3>How XP lines up with the rank gates</h3>
      <p>"Par" means 4★, on time, at your quest clearance. The XP thresholds are set so a creator at par meets the XP gate on the same quest as the quest-count gate:</p>
      <div class="table-wrap" tabindex="0" role="region" aria-label="XP and rank gates table (scrolls sideways)"><table class="xp-table">
        <thead><tr><th scope="col">Rank</th><th scope="col">Quests</th><th scope="col">XP at par</th><th scope="col">Satisfaction</th><th scope="col">On time</th><th scope="col">At tier below</th></tr></thead>
        <tbody>
          <tr><td>Novice</td><td>25</td><td>25 × 10 = 250</td><td>75+ (3.75★ avg)</td><td>90%+</td><td>20 D</td></tr>
          <tr><td>Journeyman</td><td>50</td><td>250 + 25 × 30 = 1,000</td><td>85+ (4.25★)</td><td>90%+</td><td>20 C</td></tr>
          <tr><td>Captain</td><td>100</td><td>1,000 + 50 × 60 = 4,000</td><td>90+ (4.5★)</td><td>90%+</td><td>30 B</td></tr>
          <tr><td>Elite</td><td>300</td><td>4,000 + 200 × 150 = 34,000</td><td>95+ (4.75★)</td><td>90%+</td><td>100 A</td></tr>
        </tbody>
      </table></div>
      <p>So each gate does a different job:</p>
      <ul>
        <li><b>Quest count</b> is the floor. Nobody ranks up faster than this, however good their ratings.</li>
        <li><b>XP</b> adds quests when quality slips. Below-par ratings, late deliveries and step-downs all mean more quests before the XP gate is met.</li>
        <li><b>Satisfaction</b> is the ceiling. A creator who averages 4.3★ can keep earning XP forever and still not become a Captain (4.5★ needed). This is what keeps Elite rare.</li>
        <li><b>On-time rate</b> and <b>tier below</b> stop people ranking up on step-downs or late work.</li>
        <li><b>Different businesses</b> stops one friendly business from inflating someone's rank. It scales with how many businesses are posting near you, so a quiet area doesn't hold you back.</li>
      </ul>
      <h3>Different businesses, scaled to availability</h3>
      <p>Counted at the tier you work at: to become a Captain, it's different businesses you've done B-Tier quests for. Needed = the smaller of the target and half the businesses available, but at least ${BUSINESS_GATE.floor} (or all of them, if fewer than ${BUSINESS_GATE.floor} are available). "Available" means verified businesses near you that posted quests at the tier you work at in the last ${BUSINESS_GATE.windowMonths} months.</p>
      <div class="table-wrap" tabindex="0" role="region" aria-label="Different businesses table (scrolls sideways)"><table class="xp-table">
        <thead><tr><th scope="col">Rank</th><th scope="col">Target</th><th scope="col">Businesses available (sample)</th><th scope="col">Needed now</th><th scope="col">In a quiet area (3 available)</th></tr></thead>
        <tbody>${RANKS.slice(1).map(r => `<tr><td>${r.name}</td><td>${BUSINESS_GATE.targets[r.id]}</td><td>${DEMO_AVAILABILITY[r.below.tier]} at ${r.below.tier} Tier</td><td>${businessesNeeded(r)}</td><td>${businessesNeeded(r, 3)}</td></tr>`).join("")}</tbody>
      </table></div>
      <p class="small muted">Availability numbers are invented for the demo. The real figure is recalculated monthly for each creator's area.</p>
      <div class="table-wrap" tabindex="0" role="region" aria-label="Worked examples table (scrolls sideways)"><table class="xp-table">
        <caption>Worked examples: total quests to reach each rank from Recruit</caption>
        <thead><tr><th scope="col">Creator</th><th scope="col">Novice</th><th scope="col">Journeyman</th><th scope="col">Captain</th><th scope="col">Elite</th></tr></thead>
        <tbody>
          <tr><td>Excellent: 70% 5★, 30% 4★ (4.7★), always on time</td><td>25</td><td>50</td><td>100</td><td>Blocked (needs 4.75★)</td></tr>
          <tr><td>Solid: 30% 5★, 70% 4★ (4.3★)</td><td>25</td><td>50</td><td>Blocked (needs 4.5★)</td><td>—</td></tr>
          <tr><td>Solid, but 30% step-downs after Recruit</td><td>25</td><td>54 (C-Tier count decides)</td><td>Blocked</td><td>—</td></tr>
          <tr><td>Average: 80% 4★, 20% 3★ (3.8★)</td><td>28 (XP decides)</td><td>Blocked (needs 4.25★)</td><td>—</td><td>—</td></tr>
          <tr><td>Top: 80% 5★, 20% 4★ (4.8★), always on time</td><td>25</td><td>50</td><td>100</td><td>300</td></tr>
        </tbody>
      </table></div>
      <p class="small"><b>Rules can change.</b> Every number here is a starting point we'll review with real data after launch. Changes are announced in advance, and a rank you've earned is never taken away.</p>
      <p class="small muted">Try your own mix below. The calculator leaves out the different-businesses gate. Times assume a steady pace; real pace depends on how many quests are posted in your tier.</p>
      <form class="card form xp-calc" id="xpCalc" onsubmit="return false">
        <h3>XP calculator</h3>
        <div class="row3">
          <label>Starting rank <select name="start">${RANKS.slice(0, 4).map(r => `<option value="${r.id}">${r.name}</option>`).join("")}</select></label>
          <label>Quests per week <input type="number" name="pace" value="1" min="0.25" max="10" step="0.25"></label>
        </div>
        <div class="row3">
          <label>% rated 5★ <input type="number" name="p5" value="30" min="0" max="100"></label>
          <label>% rated 4★ <input type="number" name="p4" value="70" min="0" max="100"></label>
          <label>% rated 3★ <input type="number" name="p3" value="0" min="0" max="100"></label>
        </div>
        <div class="row3">
          <label>% delivered late <input type="number" name="late" value="0" min="0" max="100"></label>
          <label>% step-down quests <input type="number" name="sd" value="0" min="0" max="66"></label>
        </div>
        <p class="small muted">Whatever isn't 5★, 4★ or 3★ counts as 1–2★.</p>
        <div id="xpOut" aria-live="polite"></div>
      </form>
      <h3>Placement</h3>
      <p>Established creators can start higher. <b>Novice:</b> 1,000+ followers, engagement at the 40th percentile or higher, a post a week for 90 days, an account 6+ months old. <b>Journeyman:</b> 10,000+ followers, 60th percentile, 2 posts a week, 12+ months, and 3+ verifiable sponsored posts in the last year. Placement is provisional until your first 5 quests are on time with 4★ or better.</p>
      <h3>Probation</h3>
      <p>Ranks never drop. If your on-time rate falls below 80% or your satisfaction score below your rank's minimum, you can take step-down quests only until it recovers.</p>
    </div>
    <div class="card" id="badges" tabindex="-1">
      <h2>Achievements and badges</h2>
      <p class="notice-soft small"><b>Proposal, not final.</b> Items marked <span class="pill ok">In demo</span> already show on profiles. Items marked <span class="pill">Proposed</span> are suggestions to approve, change or drop. Names, thresholds and badge art are all open.</p>
      <p class="small">An <b>achievement</b> is what you do; its <b>badge</b> is the mark that shows on your profile. Proposed rules: badges never expire and are never taken away (except for fraud), there are no streaks, nothing is earned by spending money, and each badge tells the other side something useful.</p>
      ${BADGE_CATALOG.map(g => `
        <h3>${esc(g.group)} <span class="muted small">· ${g.who === "Both" ? "Merchants and Adventurers" : g.who + "s"}</span></h3>
        <ul class="badge-catalog">${g.items.map(b => `
          <li><span class="badge-ico" aria-hidden="true">${esc(b.icon)}</span>
            <div><b>${esc(b.name)}</b> ${b.status === "demo" ? `<span class="pill ok">In demo</span>` : `<span class="pill">Proposed</span>`}<p class="small">${esc(b.how)}</p></div></li>`).join("")}</ul>`).join("")}
    </div>
    <div class="card">
      <h2>For businesses</h2>
      <h3>Quest tiers</h3><p>We suggest a tier from production effort, number of deliverables, follower requirements, usage rights and how long the post stays live, regulated categories, tight deadlines, and pay. You can change it; moving more than one tier asks for a reason.</p>
      <h3>Stages</h3><p>${esc(INFO.stages)}</p>
      <h3>Agreements</h3><p>Every quest uses the standard agreement, and you can add custom terms. If custom terms conflict with the standard protections, the standard agreement wins.</p>
      <h3>Changing a quest</h3><p>Edit freely until someone signs. After that, propose a post-acceptance revision; signed creators must accept it.</p>
      <h3>Reviewing drafts</h3><p>Creators submit drafts in a private workroom. Approve, or request a revision by unticking checklist items. Drafts approve automatically after 5 days.</p>
    </div>
    <div class="card">
      <h2>House rules (draft)</h2>
      <p>Not allowed: illegal products, weapons, tobacco and vapes, cannabis/THC/CBD, prescription drugs, adult content, gambling, crypto tokens and "get rich" programs, high-risk lending, counterfeits, fake engagement, hate content and political campaign ads. Extra review: alcohol, supplements, personal finance, dating and telehealth. All members must be 18+, and profile photos must not show nudity, violence or drugs.</p>
    </div>
    <div class="card">
      <h2>Accessibility</h2>
      <p>Use the accessibility button (bottom left unless you move it) to change text size, turn on high contrast, underline links, add text spacing, reduce motion or switch to dark mode. <a href="#/settings/display">Display settings</a> let you choose light, dark or your device's setting, and move the floating buttons to another corner. The site works with keyboard navigation and screen readers, and badges always carry text, so colour is never the only cue.</p>
    </div>
  </div>`;
}

const notFound = () => `<div class="wrap page narrow"><div class="card"><h1>Not found</h1><p><a href="#/board">Back to the Quest Board</a></p></div></div>`;

/* XP calculator on the Guide page: walks the rank path with the creator's mix. */
function bindXpCalc() {
  const f = $("#xpCalc");
  if (!f) return;
  const run = () => {
    const v = k => Math.max(0, +f[k].value || 0);
    let p5 = v("p5") / 100, p4 = v("p4") / 100, p3 = v("p3") / 100;
    const tot = p5 + p4 + p3; if (tot > 1) { p5 /= tot; p4 /= tot; p3 /= tot; }
    const p2 = Math.max(0, 1 - p5 - p4 - p3);
    const late = Math.min(1, v("late") / 100), sd = Math.min(0.66, v("sd") / 100), pace = v("pace") || 1;
    const rf = 1.25 * p5 + p4 + 0.6 * p3 + 0.25 * p2, tf = 1 - late * 0.5, af = 1 - sd * 0.5;
    const avg = 5 * p5 + 4 * p4 + 3 * p3 + 1.5 * p2, satScore = Math.round(avg * 20), onTime = Math.round((1 - late) * 100);
    let i = rankIdx(f.start.value), xp = RANKS[i].xp, n = RANKS[i].quests;
    const rows = [];
    let blocked = false;
    for (let j = i + 1; j < RANKS.length; j++) {
      const r = RANKS[j], home = RANKS[j - 1].tier;
      if (blocked) { rows.push(`<tr><td>${r.name}</td><td colspan="3">—</td></tr>`); continue; }
      const why = [];
      if (satScore < r.sat) why.push(`satisfaction ${satScore} (needs ${r.sat})`);
      if (onTime < r.onTime) why.push(`on time ${onTime}% (needs ${r.onTime}%)`);
      if (why.length) { blocked = true; rows.push(`<tr class="blocked"><td>${r.name}</td><td colspan="3">Blocked: ${why.join(", ")}. More quests won't help; ratings or delivery must improve.</td></tr>`); continue; }
      const sdHere = j === 1 ? 0 : sd; // Recruits have no tier below to step down to
      const per = TIER_XP[home] * rf * tf * (1 - sdHere * 0.5);
      let k = 0, binding = "quest count";
      const homeStart = n; // quests done at this rank
      while (n < r.quests || xp < r.xp || (n - homeStart) * (1 - sdHere) < r.below.n) {
        n++; k++; xp += per;
      }
      if (xp - per < r.xp && n > r.quests) binding = "XP";
      if ((n - homeStart - 1) * (1 - sdHere) < r.below.n && n > r.quests && binding !== "XP") binding = `${home}-Tier count`;
      const weeks = n / pace;
      rows.push(`<tr><td>${r.name}</td><td>${n}</td><td>${binding}</td><td>${weeks < 104 ? Math.round(weeks / 4.35) + " months" : (weeks / 52).toFixed(1) + " years"}</td></tr>`);
    }
    $("#xpOut").innerHTML = `<p class="small">At your quest clearance, each quest earns: rating factor ${rf.toFixed(2)} × delivery ${tf.toFixed(2)} × access ${af.toFixed(2)}. Satisfaction ${satScore}, on time ${onTime}%.</p>
      <div class="table-wrap" tabindex="0" role="region" aria-label="Your pace table (scrolls sideways)"><table class="xp-table"><thead><tr><th scope="col">Rank</th><th scope="col">Total quests</th><th scope="col">Gate that decides</th><th scope="col">Time at your pace</th></tr></thead><tbody>${rows.join("")}</tbody></table></div>`;
  };
  f.addEventListener("input", run);
  run();
}

/* ============================================================
   9. CHROME: viewing-as switcher, profile buttons, menu status
   ============================================================ */
function fillViewAs() {
  const html =
    `<optgroup label="Businesses">${BUSINESSES.map(b => `<option value="business:${b.id}">${esc(b.name)}</option>`).join("")}</optgroup>` +
    `<optgroup label="Creators (adventurers)">${FEATURED_CREATORS.map(c => `<option value="creator:${c.id}">${esc(c.name)} · ${standing(creator(c.id)).rank.name}</option>`).join("")}</optgroup>`;
  $$(".viewas-select").forEach(sel => { sel.innerHTML = html; sel.value = viewAs.type + ":" + viewAs.id; });
  let face, status;
  const guestOpt = `<option value="guest:">Signed out (guest)</option>`;
  $$(".viewas-select").forEach(sel => { sel.insertAdjacentHTML("afterbegin", guestOpt); sel.value = viewAs.type + ":" + viewAs.id; });
  if (isGuest()) {
    face = `<span class="guest-face" aria-hidden="true"><svg viewBox="0 0 24 24" width="60%" height="60%"><circle cx="12" cy="8" r="4" fill="currentColor"/><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7" fill="currentColor"/></svg></span>`;
    status = `<div class="menu-auth"><a class="btn small primary" href="#/signin">Sign in</a><a class="btn small" href="#/join">Join</a></div>`;
  } else if (isBiz()) {
    const b = findBiz(viewAs.id);
    face = bizMark(b);
    status = `${bizMark(b)}<div><b>${esc(b.name)}</b><small>${esc(b.plan)} plan</small></div>`;
  } else {
    const c = creator(viewAs.id), st = standing(c);
    face = faceFor(c, 40);
    status = `${rankEmblem(st.rank.id, 30)}<div><b>${st.rank.name}</b><small>${esc(c.name)} · Clearance: ${st.rank.tier} Tier</small></div>`;
  }
  if (!isGuest()) status += `<a class="menu-settings" href="#/settings">Settings</a><button type="button" class="linkbtn menu-signout" data-signout>Sign out</button>`;
  $$(".profile-face").forEach(el => { el.innerHTML = face; });
  $$(".profile-btn, .fab-profile").forEach(a => a.setAttribute("aria-label", isGuest() ? "Sign in" : "My profile"));
  $$(".profile-btn").forEach(a => { a.dataset.tip = isGuest() ? "Sign in" : "Profile"; });
  $("#menuStatus").innerHTML = status;
  document.body.classList.toggle("is-biz", isBiz());
  document.body.classList.toggle("is-guest", isGuest());
  document.body.classList.toggle("is-user", !isGuest());
}
function switchView(value, silent, keep = true) {
  const [type, id] = value.split(":");
  viewAs = { type, id: id || "" };
  try {
    if (keep) { sessionStorage.removeItem("qb_tab_session"); store.set("viewas", viewAs); }
    else { sessionStorage.setItem("qb_tab_session", JSON.stringify(viewAs)); mem.viewas = viewAs; }
  } catch (e) { store.set("viewas", viewAs); }
  fillViewAs();
  if (!silent) toast(type === "guest" ? "Signed out" : `Now viewing as ${type === "business" ? findBiz(id).name : creator(id).name}`);
}

/* Character counters for [data-max] fields and line limits for [data-lines]. */
function updateCounters() {
  $$("[data-max]").forEach(el => {
    el.maxLength = +el.dataset.max;
    let c = el.nextElementSibling;
    if (!c || !c.classList.contains("count")) { c = document.createElement("span"); c.className = "count"; c.setAttribute("aria-live", "off"); el.after(c); }
    c.textContent = `${el.value.length}/${el.dataset.max}`;
  });
  $$("[data-lines]").forEach(el => {
    let c = el.nextElementSibling;
    if (!c || !c.classList.contains("count")) { c = document.createElement("span"); c.className = "count"; el.after(c); }
    const ls = el.value.split("\n").filter(x => x.trim());
    const long = ls.filter(l => l.length > +el.dataset.linemax).length;
    c.textContent = `${ls.length}/${el.dataset.lines} lines · ${el.dataset.linemax} characters each${long ? ` · ${long} too long` : ""}`;
    c.classList.toggle("over", ls.length > +el.dataset.lines || long > 0);
  });
}

/* ============================================================
   10. ROUTER
   ============================================================ */
let lastPath = null;
function render(keepScroll) {
  promoteScheduled();
  let [path, query] = (location.hash.slice(1) || "/").split("?");
  path = path.split("#")[0]; // allow in-page anchors like #/guide#xp
  const params = new URLSearchParams(query || "");
  const parts = path.split("/").filter(Boolean);
  // Old addresses from earlier versions
  if (parts[0] === "post") { location.replace("#/plan"); return; }
  if (parts[0] === "tracker") { location.replace(`#/workroom/${parts[1]}/${viewAs.id}`); return; }
  if (parts[0] === "me") { location.replace(isGuest() ? "#/signin" : isBiz() ? `#/business/${viewAs.id}` : `#/creator/${viewAs.id}`); return; }
  const pages = {
    undefined: pageHome, board: () => pageBoard(params), quest: () => pageQuest(parts[1]),
    creator: () => pageCreator(parts[1]), business: () => pageBusiness(parts[1]),
    plan: () => pagePlan(params), preview: () => pagePreview(parts[1]), workroom: () => pageWorkroom(parts[1], parts[2]),
    plans: pagePlans, guide: pageGuide
  };
  Object.assign(pages, window.ROUTES ? window.ROUTES(parts, params) : {});
  const html = (pages[parts[0]] || notFound)();
  if (html === "") return;
  $("#app").innerHTML = html;
  const section = "#/" + (parts[0] || "");
  // Signed in, the menu's Home goes to the dashboard. The logo always goes to the homepage (#/).
  $$("a[data-home]").forEach(a => a.setAttribute("href", isGuest() ? "#/" : "#/dashboard"));
  $$(".nav-desktop a, .menu-panel a").forEach(a => {
    const on = a.getAttribute("href") === section;
    a.classList.toggle("on", on);
    if (on) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
  });
  document.title = (parts[0] ? parts[0][0].toUpperCase() + parts[0].slice(1) + " · " : "") + "GuildPost · Demo v0.07.5";

  if (parts[0] === "board" && $("#boardGrid")) { renderBoardGrid(); bindToolbar("#boardTools", "board", renderBoardGrid); }
  if (parts[0] === "plan" && isBiz() && $("#planForm")) bindPlanForm();
  if (parts[0] === "guide") bindXpCalc();
  if (window.afterRender) window.afterRender(parts, params);
  updateCounters();
  // Drop floating buttons that would only repeat the page you're on.
  document.body.classList.toggle("on-plan", parts[0] === "plan");
  document.body.classList.toggle("on-own-profile", !isGuest() && (parts[0] === "creator" || parts[0] === "business") && parts[1] === viewAs.id && (parts[0] === "business") === isBiz());
  fabsAway(false);
  const changed = path !== lastPath;
  lastPath = path;
  if (!keepScroll && changed) {
    window.scrollTo(0, 0);
    if (parts[0]) $("#app").focus({ preventScroll: true });
  }
  // In-page anchors such as #/guide#xp or #/settings/display#dashboard (not on a redraw of the same page)
  const anchor = location.hash.split("?")[0].split("#")[2];
  if (anchor && !keepScroll) document.getElementById(anchor)?.scrollIntoView();
}

/* Search/filter toolbars update the address and the list without a full re-render. */
function bindToolbar(sel, route, rerender) {
  const form = $(sel);
  const apply = () => {
    const f = new FormData(form), p = new URLSearchParams();
    for (const [k, v] of f.entries()) if (v && v !== "all" && !(k === "mine" && v !== "on")) p.set(k, k === "mine" ? "1" : v);
    history.replaceState(null, "", `#/${route}${p.toString() ? "?" + p : ""}`);
    rerender();
  };
  form.addEventListener("input", apply);
  form.addEventListener("change", apply);
}

function bindPlanForm() {
  const form = $("#planForm");
  tierTouched = false;
  form.addEventListener("input", e => { if (e.target.name === "tier") tierTouched = true; updatePlan(); });
  form.addEventListener("change", e => {
    if (e.target.name === "tier") tierTouched = true;
    if (e.target.name === "category") form.alcohol.checked = e.target.value === "wine";
    updatePlan();
  });
  let mode = "review";
  form.addEventListener("click", e => { const b = e.target.closest("[data-save]"); if (b) mode = b.dataset.save; });
  form.addEventListener("submit", e => {
    e.preventDefault();
    const warnings = updatePlan();
    if (mode === "template") { saveTemplate(readForm(form)); return; }
    const blocking = warnings.filter(w => /lines|characters|platform|content fit|deadline date|Add a reason|at least one hashtag|to \d+ hashtags|account to tag/.test(w));
    if (mode === "review" && blocking.length) { toast("Fix the highlighted items first"); $("#livePanel").scrollIntoView({ block: "nearest" }); return; }
    const q = readForm(form);
    const existing = findQuest(form.dataset.edit);
    if (existing) {
      const keep = { id: existing.id, businessId: existing.businessId, applicants: existing.applicants, qa: existing.qa, hoursAgo: existing.hoursAgo, scheduledAt: existing.scheduledAt };
      const status = existing.status === "live" ? "live" : mode;
      Object.keys(existing).forEach(k => delete existing[k]);
      Object.assign(existing, q, keep, { status });
      saveQuests();
      toast(status === "live" ? "Live quest updated" : mode === "draft" ? "Draft saved" : "Ready for review");
      location.hash = status === "live" ? "#/quest/" + existing.id : mode === "draft" ? "#/business/" + viewAs.id : "#/preview/" + existing.id;
    } else {
      Object.assign(q, { id: "u" + Date.now(), businessId: viewAs.id, applicants: 0, qa: [], hoursAgo: 0, status: mode });
      quests.push(q);
      saveQuests();
      toast(mode === "draft" ? "Draft saved" : "Ready for review: check the preview");
      location.hash = mode === "draft" ? "#/business/" + viewAs.id : "#/preview/" + q.id;
    }
  });
  updatePlan(true);
}

/* ============================================================
   11. ACTIONS
   ============================================================ */
function trackerAction(qid, cid, act, extra) {
  const q = findQuest(qid), c = creator(cid);
  const key = qid + ":" + cid, t = trackers[key];
  const b = bizOf(q).name, first = c.name.split(" ")[0];
  const steps = {
    accept: () => { t.step = 1; t.log.push(`${b} accepted ${first}.`); toast(`${first} has been notified`); },
    fund: () => { t.step = 2; t.log.push(`${b} signed and funded the agreement. Sealed.`); toast("Agreement sealed. Payment held."); },
    draft: () => { t.step = 3; t.draft = extra; t.revisionNote = ""; t.log.push(`${first} submitted a draft for review.`); toast(`${b} has been notified`); },
    revise: () => { t.revisionsUsed++; t.step = 2; t.revisionNote = extra; t.log.push(`${b} requested revision ${t.revisionsUsed} of ${q.revisions}: ${extra}`); toast(`${first} has been notified`); },
    approve: () => { t.step = 4; t.rating = extra; t.log.push(`${b} approved the draft and rated it ${extra}★.`); toast(`${first} has been notified`); },
    kill: () => { t.killed = true; t.log.push(`${b} rejected after all revisions. Kill fee paid; ${first} keeps the content.`); },
    post: () => { t.step = 5; t.postUrl = extra; t.log.push(`${first} posted it live. It stays up: ${liveText(q).toLowerCase()}.`); },
    pay: () => {
      t.step = 6;
      const ratingF = RATING_FACTOR[t.rating || 5];
      const accessF = ACCESS_FACTOR[t.kind] ?? 1;
      const xp = Math.round(TIER_XP[q.tier] * ratingF * accessF);
      const before = standing(c).rank;
      const counts = Object.assign({}, c.tierCounts); counts[q.tier] = (counts[q.tier] || 0) + 1;
      const n = c.questsDone + 1;
      // Different businesses are counted per tier.
      const bizIds = Object.assign({}, c.bizIds), seen = (bizIds[q.tier] || []).slice(), newBiz = !seen.includes(q.businessId);
      if (newBiz) seen.push(q.businessId);
      bizIds[q.tier] = seen;
      const bizByTier = Object.assign({}, c.bizByTier); if (newBiz) bizByTier[q.tier] = (bizByTier[q.tier] || 0) + 1;
      const ratingNew = Math.round(((c.rating * c.questsDone + (t.rating || 5)) / n) * 10) / 10;
      saveCreator(cid, { bizIds, bizByTier, xp: c.xp + xp, questsDone: n, tierCounts: counts, rating: ratingNew, onTime: Math.round((c.onTime * c.questsDone + 100) / n) });
      const after = standing(creator(cid)).rank;
      t.log.push(`Payment of ${money(q.pay.base)} released. ${first} earned ${xp} XP.`);
      toast(after.id !== before.id ? `Rank up! ${first} is now a ${after.name}.` : `+${xp} XP for ${first}`);
      fillViewAs();
    },
    reset: () => { delete trackers[key]; }
  };
  steps[act]();
  saveTrackers();
  if (act === "reset") location.hash = "#/quest/" + qid; else render(true);
}

function shareLink(url, title) {
  if (navigator.share) { navigator.share({ title, url }).catch(() => {}); return true; }
  return false;
}

/* ============================================================
   12. FLOATING BUTTONS, MENU, PANELS
   ============================================================ */
const menuBtn = $("#menuBtn"), menuBtnTop = $("#menuBtnTop"), menuPanel = $("#menuPanel");
// Desktop (wider than 860px) uses the menu button in the top bar; phones use the floating one.
const desktopNav = () => matchMedia("(min-width: 861px)").matches;
const activeMenuBtn = () => desktopNav() ? menuBtnTop : menuBtn;
const a11yBtn = $("#a11yBtn"), a11yPanel = $("#a11yPanel");
const cookiePanel = $("#cookiePanel");

function setMenu(open, focusFirst = true) {
  menuPanel.dataset.mode = desktopNav() ? "top" : "fab";
  if (open && desktopNav()) {
    // Drop the desktop menu down from just under the top-bar button, aligned to its right edge.
    const r = menuBtnTop.getBoundingClientRect();
    document.documentElement.style.setProperty("--menu-top", Math.round(r.bottom + 8) + "px");
    document.documentElement.style.setProperty("--menu-right", Math.round(document.documentElement.clientWidth - r.right) + "px");
  }
  menuPanel.hidden = !open;
  [menuBtn, menuBtnTop].forEach(b => {
    b.setAttribute("aria-expanded", open);
    b.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  });
  document.body.classList.toggle("menu-open", open);
  if (open) { setA11y(false); if (focusFirst) menuPanel.querySelector("a").focus(); }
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
  } else document.documentElement.style.setProperty("--cookie-h", "0px");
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
/* Desktop menu (Joon, v0.06.2): hovering shows a "Menu" label, like Plan a quest.
   A click turns the lines into an X and drops the menu down; another click, Esc,
   a click elsewhere or picking a link closes it. */
menuBtnTop.addEventListener("click", e => {
  setMenu(menuPanel.hidden, e.detail === 0); // keyboard opens move focus into the menu
});
window.addEventListener("resize", () => { if (!menuPanel.hidden && desktopNav() !== (menuPanel.dataset.mode === "top")) setMenu(false); });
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
  try { if (b.dataset.consent === "all") localStorage.setItem("qb_dataversion", DATA_VERSION); } catch (e) {}
  setCookies(false);
  toast({ all: "Saved: all demo storage allowed", necessary: "Saved: necessary storage only", none: "Nothing will be stored" }[b.dataset.consent]);
}));
$$(".viewas-select").forEach(sel => sel.addEventListener("change", () => { switchView(sel.value); setMenu(false); render(); }));

document.addEventListener("click", e => {
  if (!menuPanel.hidden && !e.target.closest("#menuPanel, #menuBtn, #menuBtnTop")) setMenu(false);
  if (!a11yPanel.hidden && !e.target.closest("#a11yPanel, #a11yBtn")) setA11y(false);
  if (e.target.closest("#menuPanel a")) setMenu(false);
  if (!e.target.closest(".share")) $$(".share-menu").forEach(m => { m.hidden = true; });

  const el = e.target.closest("[data-open],[data-close],[data-info],[data-toggle],[data-share],[data-copy],[data-apply],[data-act],[data-rev],[data-switch],[data-signout],[data-verify-biz],[data-publish],[data-use-suggested],[data-verify-id],[data-as-business],[data-as-creator],[data-scroll]");
  if (!el) return;
  const parts = location.hash.split("?")[0].split("/");
  if (el.dataset.scroll) {
    // In-page jump: a plain #id link would be read by the router as a page path.
    e.preventDefault();
    const target = $(el.dataset.scroll);
    if (target) {
      const still = a11y.rm || matchMedia("(prefers-reduced-motion: reduce)").matches;
      target.scrollIntoView({ block: "start", behavior: still ? "auto" : "smooth" });
      target.focus({ preventScroll: true });
    }
  }
  else if (el.dataset.open === "cookies") setCookies(true);
  else if (el.dataset.open === "a11y") setA11y(true);
  else if (el.dataset.close === "a11y") { setA11y(false); a11yBtn.focus(); }
  else if (el.hasAttribute("data-info")) {
    e.preventDefault();
    const pop = el.nextElementSibling, open = pop.hidden;
    pop.hidden = !open; el.setAttribute("aria-expanded", open);
  } else if (el.dataset.toggle) {
    const target = $(el.dataset.toggle);
    target.hidden = !target.hidden;
    el.setAttribute("aria-expanded", !target.hidden);
    if (el.dataset.toggle === "#stdAgreement" && !target.hidden) updatePlan();
    if (!target.hidden) target.scrollIntoView({ block: "nearest", behavior: "smooth" });
  } else if (el.hasAttribute("data-share")) {
    if (!shareLink(el.dataset.share, el.dataset.shareTitle)) { const m = el.nextElementSibling; m.hidden = !m.hidden; }
  } else if (el.dataset.copy) {
    navigator.clipboard?.writeText(el.dataset.copy).then(() => toast("Link copied"), () => toast("Copy failed"));
  } else if (el.hasAttribute("data-as-business") && !isBiz()) switchView("business:b1");
  else if (el.hasAttribute("data-as-creator") && isBiz()) switchView("creator:c1");
  else if (el.dataset.switch) { switchView(el.dataset.switch); render(true); }
  else if (el.hasAttribute("data-signout")) { switchView("guest:"); setMenu(false); location.hash = "#/"; render(); }
  else if (el.hasAttribute("data-verify-biz")) {
    el.disabled = true; el.textContent = "Checking…";
    setTimeout(() => { const b = findBiz(viewAs.id); b.verified = ["Business registration", "Owner ID"].concat(b.alcohol ? ["ABC license"] : []); if (window.saveAccountBiz) saveAccountBiz(b); toast("Business verified (simulated)"); render(true); }, 1200);
  }
  else if (el.dataset.useSuggested) { const f = $("#planForm"); f.tier.value = el.dataset.useSuggested; tierTouched = false; updatePlan(); }
  else if (el.dataset.publish) {
    const q = findQuest(el.dataset.publish);
    q.status = "live"; q.hoursAgo = 0; delete q.scheduledAt; saveQuests();
    toast("Published. Your quest is live."); location.hash = "#/quest/" + q.id;
  } else if (el.hasAttribute("data-verify-id")) {
    el.disabled = true; el.textContent = "Checking…";
    setTimeout(() => { saveCreator(viewAs.id, { idVerified: true }); toast("ID verified (simulated)"); fillViewAs(); render(true); }, 1200);
  } else if (el.dataset.apply) {
    const c = me(), q = findQuest(el.dataset.apply), a = access(c, q);
    trackers[q.id + ":" + c.id] = { step: 0, revisionsUsed: 0, kind: a.kind, messages: [], revisions: [], log: [`${c.name.split(" ")[0]} signed the agreement and applied.`] };
    q.applicants = (q.applicants || 0) + 1;
    saveTrackers(); saveQuests();
    toast(`${bizOf(q).name} has been notified`);
    location.hash = `#/workroom/${q.id}/${c.id}`;
  } else if (el.dataset.act) trackerAction(parts[2], parts[3], el.dataset.act);
  else if (el.dataset.rev) {
    const t = trackers[parts[2] + ":" + parts[3]];
    const r = t.revisions.find(x => x.status === "pending");
    r.status = el.dataset.rev === "accept" ? "accepted" : "declined";
    t.log.push(`Post-acceptance revision ${r.status}: ${r.text}`);
    saveTrackers(); toast(`Revision ${r.status}`); render(true);
  }
});

document.addEventListener("change", e => {
  if (e.target.id === "agreeChk") $("#applyBtn").disabled = !e.target.checked;
  if (e.target.id === "photoInput" && e.target.files[0]) {
    const file = e.target.files[0];
    if (file.size > 5e6) { toast("Please choose an image under 5 MB"); return; }
    const r = new FileReader();
    r.onload = () => {
      saveCreator(viewAs.id, { photo: r.result, photoStatus: "Pending content review…" });
      render(true); fillViewAs();
      setTimeout(() => { saveCreator(viewAs.id, { photoStatus: "Approved (simulated content check)" }); render(true); }, 1500);
    };
    r.readAsDataURL(file);
  }
});
document.addEventListener("input", e => { if (e.target.matches("[data-max],[data-lines]")) updateCounters(); });

document.addEventListener("submit", e => {
  const f = e.target, parts = location.hash.split("?")[0].split("/");
  if (f.id === "planForm" || f.id === "boardTools" || f.id === "rosterTools") return;
  e.preventDefault();
  const data = new FormData(f);
  if (f.id === "askForm") {
    const q = findQuest(parts[2]), c = me();
    q.qa = q.qa || []; q.qa.push({ by: c.name, q: String(data.get("q")).trim(), a: "" }); saveQuests();
    toast(`${bizOf(q).name} has been notified`); render(true);
  } else if (f.classList.contains("qa-answer")) {
    const q = findQuest(parts[2]); q.qa[+f.dataset.answer].a = String(data.get("a")).trim(); saveQuests();
    toast("Answer posted"); render(true);
  } else if (f.id === "reviseBox") {
    const q = findQuest(parts[2]), text = String(data.get("revise")).trim();
    Object.entries(trackers).filter(([k]) => k.startsWith(q.id + ":")).forEach(([, t]) => { t.revisions = t.revisions || []; t.revisions.push({ text, status: "pending" }); t.log.push(`Post-acceptance revision proposed: ${text}`); });
    saveTrackers(); toast("Signed creators have been notified"); render(true);
  } else if (f.id === "scheduleForm") {
    const q = findQuest(parts[2]); q.status = "scheduled"; q.scheduledAt = new Date(data.get("when")).toISOString(); saveQuests();
    toast(`Scheduled for ${fmtDateTime(q.scheduledAt)}`); render(true);
  } else if (f.id === "draftForm") {
    const files = Array.from(f.files.files || []).map(x => ({ name: x.name, type: x.type, url: URL.createObjectURL(x) }));
    const link = String(data.get("link") || "").trim();
    if (!files.length && !link) { toast("Add a file or a link"); return; }
    trackerAction(parts[2], parts[3], "draft", { files, link, note: String(data.get("note") || "").trim() });
  } else if (f.id === "reviewForm") {
    const which = e.submitter ? e.submitter.dataset.review : "approve";
    const q = findQuest(parts[2]);
    const ticked = data.getAll("ck").map(Number);
    const missed = q.checklist.filter((_, i) => !ticked.includes(i));
    const comment = String(data.get("comment") || "").trim();
    if (which === "revise") {
      if (!missed.length) { toast("Untick the checklist item(s) that need changes"); return; }
      trackerAction(parts[2], parts[3], "revise", `Needs: ${missed.join("; ")}${comment ? ". " + comment : ""}`);
    } else if (which === "kill") trackerAction(parts[2], parts[3], "kill");
    else trackerAction(parts[2], parts[3], "approve", +data.get("rating"));
  } else if (f.id === "postedForm") trackerAction(parts[2], parts[3], "post", String(data.get("url")));
  else if (f.id === "msgForm") {
    const t = trackers[parts[2] + ":" + parts[3]];
    const from = isBiz() ? findBiz(viewAs.id).name : creator(viewAs.id).name;
    t.messages = t.messages || []; t.messages.push({ from, role: viewAs.type, text: String(data.get("text")).trim() });
    saveTrackers(); render(true);
  }
});

document.addEventListener("keydown", e => {
  if (e.key !== "Escape") return;
  if (!menuPanel.hidden) { setMenu(false); activeMenuBtn().focus(); }
  if (!a11yPanel.hidden) { setA11y(false); a11yBtn.focus(); }
  $$(".info-pop").forEach(p => { p.hidden = true; });
});

/* Calmer corners: the floating buttons step aside while you scroll down,
   and come back when you scroll up or stop. They stay put while a panel is
   open or one of them has keyboard focus. */
let scrollTimer, lastScrollY = window.scrollY;
function fabsAway(away) {
  if (away && (!menuPanel.hidden || !a11yPanel.hidden || document.activeElement?.closest(".fab-stack"))) away = false;
  document.body.classList.toggle("fabs-away", away);
}
window.addEventListener("scroll", () => {
  const y = window.scrollY;
  $("#topBtn").classList.toggle("show", y > 500);
  if (Math.abs(y - lastScrollY) > 4) { fabsAway(y > lastScrollY && y > 120); lastScrollY = y; }
  clearTimeout(scrollTimer);
  scrollTimer = setTimeout(() => fabsAway(false), 900);
}, { passive: true });

/* ============================================================
   13. START
   ============================================================ */
$$(".logo-seal").forEach(el => { el.innerHTML = sealSVG(el.classList.contains("small") ? 22 : 40, el.classList.contains("small")); });
// Start after every script (auth.js adds routes) has loaded.
document.addEventListener("DOMContentLoaded", () => {
  if ((viewAs.type === "creator" && !creator(viewAs.id)) || (viewAs.type === "business" && !findBiz(viewAs.id))) viewAs = { type: "guest", id: "" };
  applyA11y();
  fillViewAs();
  window.addEventListener("hashchange", () => { setMenu(false); render(); });
  render();
  if (!consent) setCookies(true);
});
