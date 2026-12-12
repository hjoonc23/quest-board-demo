/* ============================================================
   DEMO DATA — everything here is fictional.
   Edit this file to change ranks, businesses, creators and quests.
   ============================================================ */

/* ---------- Ranks (adventurers) ----------
   Each rank has a quest clearance: the one quest tier it is cleared for (shown as "Clearance" in the app). Gates must ALL be met to rank up.
   Numbers are first guesses, to tune with real data. */
const RANKS = [
  { id: "recruit", name: "Recruit", tier: "D", xp: 0, quests: 0, sat: 0, onTime: 0, below: null,
    desc: "Entry-level trainee on probation. Easy, low-risk quests while you learn the ropes." },
  { id: "novice", name: "Novice", tier: "C", xp: 250, quests: 25, sat: 75, onTime: 90, below: { tier: "D", n: 20 },
    desc: "Certified junior member cleared for solo or small-party work: local requests and standard town quests." },
  { id: "journeyman", name: "Journeyman", tier: "B", xp: 1000, quests: 50, sat: 85, onTime: 90, below: { tier: "C", n: 20 },
    desc: "Experienced, reliable professional and the guild's backbone: regional contracts and mentoring Recruits." },
  { id: "captain", name: "Captain", tier: "A", xp: 4000, quests: 100, sat: 90, onTime: 90, below: { tier: "B", n: 30 },
    desc: "Veteran field leader: multi-party expeditions and high-stakes bounties. Delegation tools arrive after launch." },
  { id: "elite", name: "Elite", tier: "S", xp: 34000, quests: 300, sat: 95, onTime: 90, below: { tier: "A", n: 100 },
    desc: "Apex specialist and living legend. Takes S quests and invite-only S+ quests." }
];

/* ---------- Quest tiers ---------- */
const TIERS = ["D", "C", "B", "A", "S", "S+"];
const TIER_COLORS = { D: "#7a6f74", C: "#3F6B55", B: "#2f5d7a", A: "#5B1A36", S: "#8A6516", "S+": "#221B1F" };
/* XP per quest at par (4 stars, on time, at the rank's quest clearance) = example pay floor / 5.
   Rank XP thresholds are set so a creator at par reaches the XP gate on exactly the
   same quest as the quest-count gate: 25×10 = 250; +25×30 = 1,000; +50×60 = 4,000; +200×150 = 34,000. */
const TIER_XP = { D: 10, C: 30, B: 60, A: 150, S: 400, "S+": 800 };
/* Different-businesses gate, scaled to availability.
   Needed = the smaller of the target and share × businesses available, never below the floor
   (or below the number available, if that's smaller).
   "Available" = verified businesses in the creator's area that posted quests at the tier the
   creator works at (the tier below the next rank) in the last 12 months.
   All numbers are settings to revisit after launch. */
const BUSINESS_GATE = { targets: { novice: 5, journeyman: 10, captain: 20, elite: 40 }, share: 0.5, floor: 2, windowMonths: 12 };
/* Sample availability for the pilot region (invented for the demo, not real data). */
const DEMO_AVAILABILITY = { D: 60, C: 34, B: 18, A: 9, S: 3 };
const RATING_FACTOR = { 5: 1.25, 4: 1, 3: 0.6, 2: 0.25, 1: 0.25 };
const ONTIME_FACTOR = { ontime: 1, late: 0.5, missed: 0 };
const ACCESS_FACTOR = { home: 1, invite: 1, "step-down": 0.5, stretch: 1.5 };
/* Example minimum pay per tier (base + product value). Sample values. */
const PAY_FLOOR = { D: 50, C: 150, B: 300, A: 750, S: 2000, "S+": 4000 };

const CATEGORIES = {
  wine: "Wine & Tasting", food: "Food & Drink", stays: "Stays",
  experiences: "Experiences", shops: "Local Shops", wellness: "Wellness", other: "Other"
};
const NICHES = ["food", "wine", "lifestyle", "travel", "outdoors", "wellness", "luxury"];

/* Industries shown on the homepage: the platform is for every vertical. */
const VERTICALS = ["Food & drink", "Wine & spirits", "Hospitality", "Retail", "Beauty", "Wellness & fitness",
  "Outdoor", "Home & garden", "Books", "Local services", "Events", "Pets"];

const PLATFORMS = { tiktok: "TikTok", instagram: "Instagram", youtube: "YouTube" };

const USAGE_RIGHTS = {
  none: "Creator's account only",
  repost30: "Business may repost for 30 days",
  repost90: "Business may repost for 90 days",
  repost365: "Business may repost for 1 year",
  ads: "Business may use in paid ads (whitelisting)"
};
const LIVE_OPTIONS = { 30: "30 days", 90: "90 days", 180: "6 months", 365: "12 months" };

/* ---------- Plain-language explanations for the ⓘ buttons ---------- */
const INFO = {
  tier: "A quest's tier (D, C, B, A, S) sets which creators can take it. Each rank has a quest clearance, the tier it's cleared for: Recruit D, Novice C, Journeyman B, Captain A, Elite S. Creators one rank above can also take it after a 48-hour head start for creators cleared for that tier, for up to 1 in 3 slots. We suggest a tier from effort, reach, rights, risk and pay; you can change it.",
  rising: "Lets strong creators one rank below this tier apply. They must meet every audience requirement and be at least 75% of the way to their next rank. You'll see a “Stretch applicant” label.",
  engagement: "How actively a creator's audience likes, comments and shares, compared with accounts of a similar size on the same platform. The 50th percentile is average; higher is better. It filters out bought followers without punishing small accounts.",
  revisions: "How many times you can ask for changes to a draft before approving. Each request must point to an item on your approval checklist.",
  slots: "How many creators can take this quest. Each creator delivers the full set of deliverables and is paid separately.",
  usage: "Whether, and for how long, you can reuse the creator's content on your own accounts or in paid ads. The creator still owns it.",
  live: "How long the creator keeps the post up after publishing. Ongoing means it stays up until both sides agree otherwise; the creator may remove it after 12 months with 14 days' notice.",
  killfee: "If you reject the work after all revision rounds, the creator still receives 30% of the base payment and keeps the content. You may not use it.",
  bonus: "Extra pay per measurable result, such as sales through the creator's unique code. You fund the cap up front; anything not earned is refunded after the tracking window.",
  loot: "Products, experiences or store credit you provide. Enter the retail value: it counts toward the creator's taxable income.",
  checklist: "The objective list a draft is reviewed against. You can only request changes or reject by pointing to an item here, which keeps reviews fair for both sides.",
  deadline: "Either a number of days after the creator signs, or a fixed date for time-sensitive campaigns like events.",
  custom: "Extra terms specific to this quest. They add to the standard agreement. If they conflict with its protections for payment, the kill fee, ownership, disclosure or disputes, the standard agreement wins.",
  stages: "Draft → Ready for review (a preview you can share with your team) → Scheduled → Live. Scheduling is the default so you get one more chance to catch mistakes; you can still publish now.",
  rank: "Rank shows a creator's track record here. Every gate must be met: XP, quests completed, satisfaction score (average of the last 50 ratings × 20), on-time rate, and quests done at the tier below. Placement lets established creators start at Novice or Journeyman after a data check.",
  businesses: "How many different businesses you've completed quests for at the tier you work at. The number needed grows with how many businesses are posting at your tier near you, so a quiet area never blocks you unfairly. It stops one friendly business from inflating anyone's rank.",
  hashtags: "Choose the hashtags you need, let the creator pick their own, or both. Write them with or without #, separated by spaces or commas. The #ad or Paid Partnership label is always required on top of these.",
  tagbiz: "Whether the creator must tag or @mention your business account in the post. Add the handle so creators get it right.",
  templates: "Save any quest as a template to reuse it. A template keeps the requirements, deliverables, checklist, tags, pay and terms. Dates are cleared, and the fields that usually change are highlighted so you check them before posting.",
  payvis: "Every verified creator: anyone with a verified ID sees the pay, so creators below the tier can see what they're working toward. Only creators who qualify: creators who can't take this quest see the rest of the brief but not the pay. Other businesses see the pay only on quests shown to every verified creator, and only if you let them see your quests at all (Settings > Privacy & data).",
  satisfaction: "Average of your last 50 ratings (or all, if fewer) × 20. A 4.5-star average is 90. Ratings under dispute don't count until resolved. It's a gate for ranking up, separate from XP."
};

/* Screen-reader names for the ⓘ buttons, so each one says what it explains. */
const INFO_LABEL = {
  tier: "About quest tiers", rising: "About rising talent", engagement: "About engagement", revisions: "About revision rounds",
  slots: "About creator slots", usage: "About usage rights", live: "About how long the post stays up", killfee: "About the kill fee",
  bonus: "About bonuses", loot: "About product credit", checklist: "About the review checklist", deadline: "About deadlines",
  custom: "About custom terms", stages: "About quest stages", rank: "About ranks", businesses: "About distinct businesses",
  hashtags: "About hashtags", tagbiz: "About tagging your business", templates: "About templates", satisfaction: "About the satisfaction score",
  payvis: "About who sees the pay"
};

/* ---------- Businesses ---------- */
const BUSINESSES = [
  { id: "b1", name: "Brambleguard Cellars", category: "wine", city: "Sonoma Valley", plan: "Pro",
    verified: ["Business registration", "ABC license", "Owner ID"], rating: 4.8, questsPosted: 14,
    about: "Small family winery with a cave tasting room and a 40-year-old Zinfandel block." },
  { id: "b2", name: "Hollowmere Estate", category: "wine", city: "Napa", plan: "Enterprise",
    verified: ["Business registration", "ABC license", "Owner ID"], rating: 4.6, questsPosted: 31,
    about: "Hillside estate known for sunset terrace tastings and a wine club." },
  { id: "b3", name: "The Copper Ladle", category: "food", city: "Healdsburg", plan: "Plus",
    verified: ["Business registration", "Owner ID"], rating: 4.9, questsPosted: 6,
    about: "Farm-to-table bistro. Seasonal menu, wood-fired oven." },
  { id: "b4", name: "Thistledown Inn", category: "stays", city: "Calistoga", plan: "Pro",
    verified: ["Business registration", "Owner ID"], rating: 4.7, questsPosted: 9,
    about: "Nine-room inn near the hot springs, with garden breakfasts." },
  { id: "b5", name: "Saltmeadow Olive Mill", category: "shops", city: "Suisun Valley", plan: "Pro",
    verified: ["Business registration", "Owner ID"], rating: 4.5, questsPosted: 4,
    about: "Small-batch olive oil and a tasting bar on a working farm." },
  { id: "b6", name: "Fernhook Trail Co.", category: "experiences", city: "Glen Ellen", plan: "Plus",
    verified: ["Business registration", "Owner ID"], rating: 4.4, questsPosted: 3,
    about: "Guided e-bike tours through vineyard back roads." },
  { id: "b7", name: "Emberglass Mineral Spa", category: "wellness", city: "Calistoga", plan: "Pro",
    verified: ["Business registration", "Owner ID"], rating: 4.6, questsPosted: 7,
    about: "Mud baths and mineral pools in a restored 1920s bathhouse." }
];

/* ---------- Directory (Joon, 2026-12-13) ----------
   Fictional starting choices for the sample accounts, so the Directory has something to show.
   Businesses: nothing is shown unless they opt in. creators / businesses = who can find the listing;
   category / town = extra details beyond the name. Creators: hideFromCreators (businesses always see them). */
/* Who sees the pay on a quest (picked per quest when planning it). */
const PAY_VISIBILITY = { all: "Every verified creator", qualifying: "Only creators who qualify" };

/* Directory choices. A business picks, separately for creators and for other businesses,
   whether it's listed and what the listing shows. Creators always see live quests, so
   there's no "quests" choice for them. Everything starts off. */
const DIRECTORY_DEFAULTS = {
  business: { creators: false, categoryCreators: false, townCreators: false,
    businesses: false, categoryBusinesses: false, townBusinesses: false, questsBusinesses: false },
  creator: { hideFromCreators: false },
  samples: {
    "business:b1": { creators: true, categoryCreators: true, townCreators: true },
    "business:b2": { creators: true, categoryCreators: true, businesses: true, categoryBusinesses: true, questsBusinesses: true },
    "business:b3": { creators: true, categoryCreators: true, townCreators: true, businesses: true, categoryBusinesses: true, townBusinesses: true },
    "business:b5": { businesses: true, questsBusinesses: true },
    "business:b6": { creators: true },
    "creator:c4": { hideFromCreators: true }
  }
};

/* ---------- Quests ----------
   minEngagement = engagement percentile vs. similar-size accounts (0–100).
   hoursAgo = when it went live (for the 48-hour head start for creators cleared for that tier). */
const QUESTS = [
  { id: "q1", businessId: "b1", status: "live", hoursAgo: 72, title: "Cave Tasting Reel", category: "wine", alcohol: true,
    tier: "C", openToRising: true, platforms: [{ p: "instagram", min: 3000 }], minEngagement: 40,
    niches: ["wine", "lifestyle"], otherNiche: "",
    deliverables: ["1 Instagram Reel (30–60s) of the cave tasting", "3 story frames on visit day"],
    checklist: ["Show the cave entrance and tasting flight", "Say the winery name in the first 5 seconds",
      "#ad or Paid Partnership label", "No drinking while driving or near minors shown"],
    usage: "repost90", liveDays: 90, ongoing: false, revisions: 2, deadline: { type: "days", days: 21 }, slots: 3, applicants: 7,
    pay: { model: "both", base: 300, bonus: { kind: "Wine club sign-ups (unique code)", perUnit: 25, cap: 250 } },
    loot: { item: "Private tasting for two + cave tour", value: 120 }, customTerms: "Visits by appointment Thursday–Sunday, 11am–4pm. Please book through the quest workroom.",
    tags: { hashtagMode: "both", hashtags: ["#BrambleguardCellars", "#SonomaValley"], tagBusiness: true, handle: "@brambleguardcellars" },
    qa: [{ by: "Theo Park", q: "Is a weekday visit OK if I shoot the cave in the afternoon?", a: "Yes, Thursday or Friday afternoons are quietest." }] },

  { id: "q2", businessId: "b2", status: "live", hoursAgo: 30, title: "Sunset Terrace Story", category: "wine", alcohol: true,
    tier: "A", openToRising: false, platforms: [{ p: "instagram", min: 20000 }, { p: "tiktok", min: 20000 }], minEngagement: 55,
    niches: ["wine", "luxury", "lifestyle"], otherNiche: "",
    deliverables: ["1 TikTok (30–90s)", "1 Instagram Reel (same footage OK)"],
    checklist: ["Golden-hour terrace shots", "Mention the wine club", "#ad disclosure", "Audience 21+ check passed"],
    usage: "ads", liveDays: 365, ongoing: false, revisions: 2, deadline: { type: "days", days: 30 }, slots: 2, applicants: 11,
    pay: { model: "both", base: 1200, bonus: { kind: "Wine club sign-ups (unique code)", perUnit: 40, cap: 800 } },
    loot: { item: "Terrace dinner for two", value: 260 }, customTerms: "", qa: [] },

  { id: "q3", businessId: "b3", status: "live", hoursAgo: 12, title: "Wood-Fired Brunch Feature", category: "food", alcohol: false,
    tier: "D", openToRising: false, platforms: [{ p: "tiktok", min: 800 }], minEngagement: 30,
    niches: ["food"], otherNiche: "",
    deliverables: ["1 TikTok (15–45s) featuring two brunch dishes"],
    checklist: ["Show the oven", "Tag location", "#ad disclosure"],
    usage: "repost30", liveDays: 30, ongoing: false, revisions: 1, deadline: { type: "days", days: 14 }, slots: 5, applicants: 4,
    pay: { model: "deliverable", base: 75, bonus: null },
    loot: { item: "Brunch for two", value: 70 }, customTerms: "", qa: [] },

  { id: "q4", businessId: "b4", status: "live", hoursAgo: 96, title: "Garden Breakfast Stay", category: "stays", alcohol: false,
    tier: "B", openToRising: true, platforms: [{ p: "instagram", min: 5000 }], minEngagement: 45,
    niches: ["travel", "lifestyle"], otherNiche: "",
    deliverables: ["1 Reel room tour", "5 photos the inn may repost", "1 carousel post"],
    checklist: ["Room, garden and breakfast shown", "Booking link in caption", "#ad disclosure"],
    usage: "repost365", liveDays: 180, ongoing: false, revisions: 2, deadline: { type: "date", date: "2027-02-14" }, slots: 2, applicants: 6,
    pay: { model: "both", base: 300, bonus: { kind: "Bookings (unique code)", perUnit: 30, cap: 300 } },
    loot: { item: "One-night stay (weeknight)", value: 280 }, customTerms: "", qa: [] },

  { id: "q5", businessId: "b5", status: "live", hoursAgo: 200, title: "Olive Oil Tasting Bar", category: "shops", alcohol: false,
    tier: "D", openToRising: false, platforms: [{ p: "tiktok", min: 500 }, { p: "instagram", min: 500 }], platformMode: "any", minEngagement: 25,
    niches: ["food", "lifestyle"], otherNiche: "",
    deliverables: ["1 short video (TikTok or Reel) at the tasting bar"],
    checklist: ["Show at least 3 oils", "Mention Suisun Valley", "#ad disclosure"],
    usage: "repost90", liveDays: 90, ongoing: false, revisions: 1, deadline: { type: "days", days: 14 }, slots: 6, applicants: 2,
    pay: { model: "result", base: 0, bonus: { kind: "Online orders (unique code)", perUnit: 8, cap: 400 } },
    loot: { item: "Gift box of 3 oils", value: 55 }, customTerms: "", qa: [] },

  { id: "q6", businessId: "b6", status: "live", hoursAgo: 20, title: "Vineyard E-Bike Route", category: "experiences", alcohol: false,
    tier: "C", openToRising: true, platforms: [{ p: "youtube", min: 1000 }], minEngagement: 35,
    niches: ["outdoors", "travel"], otherNiche: "",
    deliverables: ["1 YouTube video (4–10 min) or Short series of 3"],
    checklist: ["Helmet worn on camera", "Route map shown", "#ad disclosure"],
    usage: "repost90", liveDays: 365, ongoing: false, revisions: 2, deadline: { type: "days", days: 28 }, slots: 2, applicants: 1,
    pay: { model: "deliverable", base: 200, bonus: null },
    loot: { item: "Half-day guided tour for two", value: 180 }, customTerms: "", qa: [] },

  { id: "q7", businessId: "b7", status: "live", hoursAgo: 60, title: "Mud Bath Day", category: "wellness", alcohol: false,
    tier: "C", openToRising: false, platforms: [{ p: "tiktok", min: 1000 }], minEngagement: 40,
    niches: ["wellness", "lifestyle"], otherNiche: "",
    deliverables: ["1 TikTok (30–60s)", "Before/after mood moments, no health claims"],
    checklist: ["No medical or health claims", "Show mineral pool", "#ad disclosure"],
    usage: "repost90", liveDays: 90, ongoing: false, revisions: 2, deadline: { type: "days", days: 21 }, slots: 3, applicants: 9,
    pay: { model: "deliverable", base: 175, bonus: null },
    loot: { item: "Mud bath + mineral soak", value: 150 }, customTerms: "", qa: [] },

  { id: "q8", businessId: "b2", status: "live", payVisibility: "qualifying", hoursAgo: 120, title: "Harvest Crush Behind the Scenes", category: "wine", alcohol: true,
    tier: "S", openToRising: false, platforms: [{ p: "youtube", min: 75000 }], minEngagement: 60,
    niches: ["wine", "travel"], otherNiche: "",
    deliverables: ["1 YouTube video (8–15 min) of harvest day", "2 Shorts"],
    checklist: ["Safety gear in the cellar", "Winemaker interview", "#ad disclosure", "Audience 21+ check passed"],
    usage: "ads", liveDays: 365, ongoing: true, revisions: 3, deadline: { type: "date", date: "2027-09-20" }, slots: 1, applicants: 3,
    pay: { model: "deliverable", base: 3500, bonus: null },
    loot: { item: "Harvest dinner for two", value: 400 }, customTerms: "", qa: [] }
];

/* ---------- Creators ----------
   tierCounts = completed quests per tier. placed = placement rank, if any.
   rating is the median business rating (satisfaction score = rating × 20). */
const FEATURED_CREATORS = [
  { id: "c1", name: "Mara Ellison", handle: "@maraeatsnorthbay", city: "Petaluma", age21: true, idVerified: true,
    bizByTier: { D: 6, C: 11, B: 3 }, xp: 1400, questsDone: 58, onTime: 96, rating: 4.9, tierCounts: { D: 22, C: 28, B: 8 },
    niches: ["food", "wine", "lifestyle"], audience21: 82,
    platforms: { instagram: { followers: 18400, eng: 71 }, tiktok: { followers: 9200, eng: 64 } } },
  { id: "c2", name: "Theo Park", handle: "@theorides", city: "Santa Rosa", age21: true, idVerified: true, placed: "novice",
    xp: 310, placementCredit: 25, bizByTier: { C: 2 }, questsDone: 3, onTime: 100, rating: 4.7, tierCounts: { C: 3 },
    niches: ["outdoors", "travel"], audience21: 74,
    platforms: { youtube: { followers: 3400, eng: 58 }, instagram: { followers: 2100, eng: 49 } } },
  { id: "c3", name: "Jules Ortega", handle: "@julesinwinecountry", city: "Napa", age21: true, idVerified: true,
    bizByTier: { D: 5, C: 9, B: 12, A: 4 }, xp: 5200, questsDone: 132, onTime: 93, rating: 4.8, tierCounts: { D: 20, C: 40, B: 52, A: 20 },
    niches: ["wine", "luxury", "travel", "lifestyle"], audience21: 88,
    platforms: { instagram: { followers: 64000, eng: 66 }, tiktok: { followers: 41000, eng: 72 } } },
  { id: "c4", name: "Priya Nandakumar", handle: "@priyaslowliving", city: "Fairfield", age21: true, idVerified: false,
    bizByTier: { D: 1 }, xp: 20, questsDone: 2, onTime: 100, rating: 5.0, tierCounts: { D: 2 },
    niches: ["wellness", "lifestyle", "food"], audience21: 61,
    platforms: { tiktok: { followers: 1300, eng: 81 } } },
  { id: "c5", name: "Sam Whitfield", handle: "@samsaysgo", city: "Vallejo", age21: false, idVerified: true,
    bizByTier: { D: 3 }, xp: 70, questsDone: 9, onTime: 80, rating: 4.3, tierCounts: { D: 9 },
    niches: ["food", "outdoors"], audience21: 35,
    platforms: { tiktok: { followers: 12500, eng: 22 } } },
  { id: "c6", name: "Dana Reyes", handle: "@danaharvests", city: "Sonoma", age21: true, idVerified: true,
    bizByTier: { D: 5, C: 8, B: 12, A: 15, S: 3 }, xp: 34000, questsDone: 318, onTime: 98, rating: 4.9, tierCounts: { D: 20, C: 40, B: 80, A: 138, S: 40 },
    niches: ["wine", "travel", "food"], audience21: 91,
    platforms: { youtube: { followers: 128000, eng: 77 }, instagram: { followers: 52000, eng: 63 } } }
];

/* A larger pool of generated creators so the "creators qualify" counter has
   something to count. Ranks are weighted toward the lower ranks. */
const CREATOR_POOL = (function () {
  let seed = 42;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const pool = [];
  for (let i = 0; i < 80; i++) {
    const roll = rand();
    const rank = roll < .45 ? "recruit" : roll < .75 ? "novice" : roll < .92 ? "journeyman" : roll < .985 ? "captain" : "elite";
    const size = Math.pow(10, 2.5 + rand() * 2.6);
    const platforms = {};
    ["tiktok", "instagram", "youtube"].forEach(p => {
      if (rand() < (p === "youtube" ? 0.3 : 0.65)) platforms[p] = { followers: Math.round(size * (0.4 + rand())), eng: Math.round(15 + rand() * 80) };
    });
    if (!Object.keys(platforms).length) platforms.instagram = { followers: Math.round(size), eng: Math.round(20 + rand() * 70) };
    const niches = NICHES.filter(() => rand() < 0.35);
    if (!niches.length) niches.push(NICHES[Math.floor(rand() * NICHES.length)]);
    pool.push({ id: "p" + i, fixedRank: rank, progress: rand(), age21: rand() < 0.85, audience21: Math.round(40 + rand() * 55), niches, platforms });
  }
  return pool;
})();

/* ---------- Demo sign-in accounts ----------
   Shared demo password for every sample account (never a real password). */
const DEMO_PASSWORD = "guildpost-demo-2026";
const DEMO_LOGINS = {
  "brambleguard@example.com": "business:b1", "hollowmere@example.com": "business:b2", "copperladle@example.com": "business:b3",
  "thistledown@example.com": "business:b4", "saltmeadow@example.com": "business:b5", "fernhook@example.com": "business:b6",
  "emberglass@example.com": "business:b7",
  "mara@example.com": "creator:c1", "theo@example.com": "creator:c2", "jules@example.com": "creator:c3",
  "priya@example.com": "creator:c4", "sam@example.com": "creator:c5", "dana@example.com": "creator:c6"
};
const US_STATES = ["AL","AK","AZ","AR","CA","CO","CT","DE","DC","FL","GA","HI","ID","IL","IN","IA","KS","KY","LA","ME","MD","MA","MI","MN","MS","MO","MT","NE","NV","NH","NJ","NM","NY","NC","ND","OH","OK","OR","PA","RI","SC","SD","TN","TX","UT","VT","VA","WA","WV","WI","WY"];
/* A tiny local stand-in for a breached-password check (the real app checks a large list). */
const COMMON_PASSWORDS = ["password", "123456", "12345678", "123456789", "qwerty", "iloveyou", "letmein", "welcome", "admin", "abc123", "football", "monkey", "dragon", "sunshine", "princess", "passw0rd", "password1", "password123", "qwertyuiop", "1234567890", "111111111111111", "aaaaaaaaaaaaaaa", "guildpost"];

/* ---------- Achievements and badges (v0.06) ----------
   An achievement is what you do; its badge is the mark that shows on your profile.
   status "demo" = already shown on profiles in this demo; "proposed" = a proposal
   for Joon to approve, change or drop. Names, thresholds and art are all open.
   Design rules proposed with it: badges never expire and are never taken away
   (except for fraud), no streaks, nothing for money spent, and every badge
   tells the other side something useful about reliability or fit. */
const BADGE_CATALOG = [
  { group: "Getting verified", who: "Adventurer", items: [
    { icon: "★", name: "Getting started", how: "Verify your ID and connect a social account.", status: "demo" },
    { icon: "✓", name: "Socials verified", how: "Prove you own at least one TikTok, Instagram or YouTube account.", status: "demo" },
    { icon: "ID", name: "ID verified", how: "Pass the government ID check (Stripe Identity in the real app).", status: "demo" },
    { icon: "21", name: "21+ verified", how: "ID check confirms you're 21 or older. Unlocks alcohol quests.", status: "demo" }
  ] },
  { group: "Quest milestones", who: "Adventurer", items: [
    { icon: "1", name: "First quest", how: "Complete your first quest.", status: "demo" },
    { icon: "10", name: "Reliable", how: "10 quests delivered on time.", status: "demo" },
    { icon: "50", name: "Dependable", how: "50 quests delivered on time.", status: "demo" },
    { icon: "100", name: "Steadfast", how: "100 quests delivered on time.", status: "demo" }
  ] },
  { group: "Ranks", who: "Adventurer", items: [
    { icon: "⇧", name: "Placed: Novice or Journeyman", how: "Start above Recruit after the placement check. Provisional until your first 5 quests are on time with 4★+.", status: "demo" },
    { icon: "C", name: "Novice", how: "Reach the Novice rank. One badge per rank, D to S, kept for good: probation never removes it.", status: "proposed" },
    { icon: "S+", name: "Invited to S+", how: "Receive your first invite-only S+ quest.", status: "proposed" }
  ] },
  { group: "Quality", who: "Adventurer", items: [
    { icon: "✎", name: "Clean first draft", how: "10 drafts approved with no revision requested.", status: "proposed" },
    { icon: "5★", name: "Five-star work", how: "10 five-star ratings.", status: "proposed" },
    { icon: "↻", name: "Rehired", how: "Hired again by the same business 3 times. The strongest signal a business can give.", status: "proposed" }
  ] },
  { group: "Specialties (pilot region)", who: "Adventurer", items: [
    { icon: "🍷", name: "Cellar hand", how: "5 approved wine or tasting-room quests.", status: "proposed" },
    { icon: "🍽", name: "Table scout", how: "5 approved food and restaurant quests.", status: "proposed" },
    { icon: "🛏", name: "Innkeeper's friend", how: "5 approved stays quests.", status: "proposed" },
    { icon: "⛰", name: "Trailblazer", how: "5 approved experiences or outdoors quests.", status: "proposed" },
    { icon: "≋", name: "Range", how: "Approved quests on 2 or more platforms.", status: "proposed" },
    { icon: "⌖", name: "Local regular", how: "Quests for 5 different businesses in one county.", status: "proposed" }
  ] },
  { group: "Merchants", who: "Merchant", items: [
    { icon: "✓", name: "Verified business", how: "Business registration and owner ID checked (shown as pills in this demo).", status: "demo" },
    { icon: "ABC", name: "ABC licensed", how: "California ABC license checked. Needed for alcohol quests.", status: "demo" },
    { icon: "⏱", name: "Quick reviewer", how: "Reviews drafts within 48 hours on 9 of the last 10 quests.", status: "proposed" },
    { icon: "⚖", name: "Fair pay", how: "10+ quests, all at or above the tier's example pay floor.", status: "proposed" },
    { icon: "✍", name: "Clear briefs", how: "Creators rate the brief 4.5★+ on average (needs a short brief rating after each quest).", status: "proposed" },
    { icon: "↻", name: "Repeat partner", how: "Rehired 5 different creators.", status: "proposed" },
    { icon: "↗", name: "Rising-talent friend", how: "5 quests open to rising talent.", status: "proposed" }
  ] },
  { group: "Founders (pilot only)", who: "Both", items: [
    { icon: "⚜", name: "Founding Merchant", how: "One of the first businesses in Napa, Sonoma or Solano to post a quest.", status: "proposed" },
    { icon: "⚜", name: "Founding Adventurer", how: "One of the first creators to complete a quest during the pilot.", status: "proposed" }
  ] }
];
