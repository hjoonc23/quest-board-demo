/* ============================================================
   DEMO DATA — everything here is fictional.
   Edit this file to change businesses, creators and quests.
   ============================================================ */

/* Creator ranks, lowest to highest. Titles are draft names. */
const RANKS = ["F", "E", "D", "C", "B", "A", "S"];
const RANK_TITLES = {
  F: "Recruit", E: "Apprentice", D: "Journeyman", C: "Adept",
  B: "Veteran", A: "Champion", S: "Laureate"
};
/* Rank badge colours (from Brand identity, round 1). The letter always shows,
   so colour is never the only cue. */
const RANK_COLORS = {
  F: "#7a6f74", E: "#8a7a52", D: "#4f6d8a", C: "#3F6B55",
  B: "#2f5d7a", A: "#5B1A36", S: "#8A6516"
};
/* XP needed to reach each rank (sample values for the demo). */
const RANK_XP = { F: 0, E: 100, D: 300, C: 700, B: 1500, A: 3000, S: 6000 };

/* Example minimum pay per quest tier, used to warn businesses
   who set high requirements with low pay. Sample values only. */
const PAY_FLOOR = { F: 50, E: 75, D: 150, C: 250, B: 500, A: 1000, S: 2000 };

const CATEGORIES = {
  wine: "Wine & Tasting",
  food: "Food & Drink",
  stays: "Stays",
  experiences: "Experiences",
  shops: "Local Shops",
  wellness: "Wellness"
};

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

/* ---------- Businesses ---------- */
const BUSINESSES = [
  { id: "b1", name: "Brambleguard Cellars", category: "wine", city: "Sonoma Valley",
    plan: "Pro", verified: ["Business registration", "ABC license", "Owner ID"],
    rating: 4.8, questsPosted: 14, about: "Small family winery with a cave tasting room and a 40-year-old Zinfandel block." },
  { id: "b2", name: "Hollowmere Estate", category: "wine", city: "Napa",
    plan: "Enterprise", verified: ["Business registration", "ABC license", "Owner ID"],
    rating: 4.6, questsPosted: 31, about: "Hillside estate known for sunset terrace tastings and a wine club." },
  { id: "b3", name: "The Copper Ladle", category: "food", city: "Healdsburg",
    plan: "Plus", verified: ["Business registration", "Owner ID"],
    rating: 4.9, questsPosted: 6, about: "Farm-to-table bistro. Seasonal menu, wood-fired oven." },
  { id: "b4", name: "Thistledown Inn", category: "stays", city: "Calistoga",
    plan: "Pro", verified: ["Business registration", "Owner ID"],
    rating: 4.7, questsPosted: 9, about: "Nine-room inn near the hot springs, with garden breakfasts." },
  { id: "b5", name: "Saltmeadow Olive Mill", category: "shops", city: "Suisun Valley",
    plan: "Plus", verified: ["Business registration", "Owner ID"],
    rating: 4.5, questsPosted: 4, about: "Small-batch olive oil and a tasting bar on a working farm." },
  { id: "b6", name: "Fernhook Trail Co.", category: "experiences", city: "Glen Ellen",
    plan: "Plus", verified: ["Business registration", "Owner ID"],
    rating: 4.4, questsPosted: 3, about: "Guided e-bike tours through vineyard back roads." },
  { id: "b7", name: "Emberglass Mineral Spa", category: "wellness", city: "Calistoga",
    plan: "Pro", verified: ["Business registration", "Owner ID"],
    rating: 4.6, questsPosted: 7, about: "Mud baths and mineral pools in a restored 1920s bathhouse." }
];

/* ---------- Quests ---------- */
/* minEngagement = engagement percentile compared with accounts of
   similar size on the same platform (0–100). */
const QUESTS = [
  { id: "q1", businessId: "b1", title: "Cave Tasting Reel", category: "wine", alcohol: true,
    minRank: "D", platforms: [{ p: "instagram", min: 3000 }], minEngagement: 40,
    niches: ["wine", "lifestyle"],
    deliverables: ["1 Instagram Reel (30–60s) of the cave tasting", "3 story frames on visit day"],
    checklist: ["Show the cave entrance and tasting flight", "Say the winery name in the first 5 seconds",
      "#ad or Paid Partnership label", "No drinking while driving or near minors shown"],
    usage: "repost90", liveDays: 60, revisions: 2, deadlineDays: 21, slots: 3, applicants: 7,
    pay: { model: "both", base: 300, bonus: { kind: "Wine club sign-ups (unique code)", perUnit: 25, cap: 250 } },
    loot: { item: "Private tasting for two + cave tour", value: 120 } },

  { id: "q2", businessId: "b2", title: "Sunset Terrace Story", category: "wine", alcohol: true,
    minRank: "B", platforms: [{ p: "instagram", min: 20000 }, { p: "tiktok", min: 20000 }], minEngagement: 55,
    niches: ["wine", "luxury", "lifestyle"],
    deliverables: ["1 TikTok (30–90s)", "1 Instagram Reel (same footage OK)"],
    checklist: ["Golden-hour terrace shots", "Mention the wine club", "#ad disclosure", "Audience 21+ check passed"],
    usage: "ads", liveDays: 90, revisions: 2, deadlineDays: 30, slots: 2, applicants: 11,
    pay: { model: "both", base: 1200, bonus: { kind: "Wine club sign-ups (unique code)", perUnit: 40, cap: 800 } },
    loot: { item: "Terrace dinner for two", value: 260 } },

  { id: "q3", businessId: "b3", title: "Wood-Fired Brunch Feature", category: "food", alcohol: false,
    minRank: "F", platforms: [{ p: "tiktok", min: 800 }], minEngagement: 30,
    niches: ["food"],
    deliverables: ["1 TikTok (15–45s) featuring two brunch dishes"],
    checklist: ["Show the oven", "Tag location", "#ad disclosure"],
    usage: "repost30", liveDays: 30, revisions: 1, deadlineDays: 14, slots: 5, applicants: 4,
    pay: { model: "deliverable", base: 75, bonus: null },
    loot: { item: "Brunch for two", value: 70 } },

  { id: "q4", businessId: "b4", title: "Garden Breakfast Stay", category: "stays", alcohol: false,
    minRank: "C", platforms: [{ p: "instagram", min: 5000 }], minEngagement: 45,
    niches: ["travel", "lifestyle"],
    deliverables: ["1 Reel room tour", "5 photos the inn may repost", "1 carousel post"],
    checklist: ["Room, garden and breakfast shown", "Booking link in caption", "#ad disclosure"],
    usage: "repost365", liveDays: 90, revisions: 2, deadlineDays: 30, slots: 2, applicants: 6,
    pay: { model: "both", base: 250, bonus: { kind: "Bookings (unique code)", perUnit: 30, cap: 300 } },
    loot: { item: "One-night stay (weeknight)", value: 280 } },

  { id: "q5", businessId: "b5", title: "Olive Oil Tasting Bar", category: "shops", alcohol: false,
    minRank: "F", platforms: [{ p: "tiktok", min: 500 }, { p: "instagram", min: 500 }], minEngagement: 25,
    niches: ["food", "lifestyle"],
    deliverables: ["1 short video (TikTok or Reel) at the tasting bar"],
    checklist: ["Show at least 3 oils", "Mention Suisun Valley", "#ad disclosure"],
    usage: "repost90", liveDays: 30, revisions: 1, deadlineDays: 14, slots: 6, applicants: 2,
    pay: { model: "result", base: 0, bonus: { kind: "Online orders (unique code)", perUnit: 8, cap: 400 } },
    loot: { item: "Gift box of 3 oils", value: 55 } },

  { id: "q6", businessId: "b6", title: "Vineyard E-Bike Route", category: "experiences", alcohol: false,
    minRank: "E", platforms: [{ p: "youtube", min: 1000 }], minEngagement: 35,
    niches: ["outdoors", "travel"],
    deliverables: ["1 YouTube video (4–10 min) or Short series of 3"],
    checklist: ["Helmet worn on camera", "Route map shown", "#ad disclosure"],
    usage: "repost90", liveDays: 90, revisions: 2, deadlineDays: 28, slots: 2, applicants: 1,
    pay: { model: "deliverable", base: 200, bonus: null },
    loot: { item: "Half-day guided tour for two", value: 180 } },

  { id: "q7", businessId: "b7", title: "Mud Bath Day", category: "wellness", alcohol: false,
    minRank: "D", platforms: [{ p: "tiktok", min: 3000 }], minEngagement: 40,
    niches: ["wellness", "lifestyle"],
    deliverables: ["1 TikTok (30–60s)", "Before/after mood moments, no health claims"],
    checklist: ["No medical or health claims", "Show mineral pool", "#ad disclosure"],
    usage: "repost90", liveDays: 60, revisions: 2, deadlineDays: 21, slots: 3, applicants: 9,
    pay: { model: "deliverable", base: 175, bonus: null },
    loot: { item: "Mud bath + mineral soak", value: 150 } },

  { id: "q8", businessId: "b2", title: "Harvest Crush Behind the Scenes", category: "wine", alcohol: true,
    minRank: "S", platforms: [{ p: "youtube", min: 75000 }], minEngagement: 60,
    niches: ["wine", "travel"],
    deliverables: ["1 YouTube video (8–15 min) of harvest day", "2 Shorts"],
    checklist: ["Safety gear in the cellar", "Winemaker interview", "#ad disclosure", "Audience 21+ check passed"],
    usage: "ads", liveDays: 365, revisions: 3, deadlineDays: 45, slots: 1, applicants: 3,
    pay: { model: "deliverable", base: 3500, bonus: null },
    loot: { item: "Harvest dinner for two", value: 400 } }
];

/* ---------- Creators ---------- */
/* Six hand-made sample creators you can "view as". */
const FEATURED_CREATORS = [
  { id: "c1", name: "Mara Ellison", handle: "@maraeatsnorthbay", city: "Petaluma", age21: true,
    xp: 820, questsDone: 23, onTime: 96, rating: 4.9, niches: ["food", "wine", "lifestyle"],
    platforms: { instagram: { followers: 18400, eng: 71 }, tiktok: { followers: 9200, eng: 64 } },
    audience21: 82, coins: 340,
    avatar: { skin: "#c68863", hair: "#2b1a12", hairStyle: "long", outfit: "#5b1a2e" },
    gear: { cloak: "cloak-moss", head: null, badge: "badge-ladle" } },
  { id: "c2", name: "Theo Park", handle: "@theorides", city: "Santa Rosa", age21: true,
    xp: 260, questsDone: 7, onTime: 100, rating: 4.7, niches: ["outdoors", "travel"],
    platforms: { youtube: { followers: 3400, eng: 58 }, instagram: { followers: 2100, eng: 49 } },
    audience21: 74, coins: 90,
    avatar: { skin: "#e0b18f", hair: "#111111", hairStyle: "short", outfit: "#4f6b3a" },
    gear: { cloak: null, head: null, badge: null } },
  { id: "c3", name: "Jules Ortega", handle: "@julesinwinecountry", city: "Napa", age21: true,
    xp: 3400, questsDone: 61, onTime: 93, rating: 4.8, niches: ["wine", "luxury", "travel", "lifestyle"],
    platforms: { instagram: { followers: 64000, eng: 66 }, tiktok: { followers: 41000, eng: 72 } },
    audience21: 88, coins: 1250,
    avatar: { skin: "#8d5a3b", hair: "#3a2414", hairStyle: "curly", outfit: "#2d3e5c" },
    gear: { cloak: "cloak-wine", head: "head-circlet", badge: "badge-grape" }, officer: true },
  { id: "c4", name: "Priya Nandakumar", handle: "@priyaslowliving", city: "Fairfield", age21: true,
    xp: 60, questsDone: 2, onTime: 100, rating: 5.0, niches: ["wellness", "lifestyle", "food"],
    platforms: { tiktok: { followers: 1300, eng: 81 } },
    audience21: 61, coins: 20,
    avatar: { skin: "#a86b45", hair: "#1c1410", hairStyle: "bun", outfit: "#7a5c8e" },
    gear: { cloak: null, head: null, badge: null } },
  { id: "c5", name: "Sam Whitfield", handle: "@samsaysgo", city: "Vallejo", age21: false,
    xp: 150, questsDone: 5, onTime: 80, rating: 4.3, niches: ["food", "outdoors"],
    platforms: { tiktok: { followers: 12500, eng: 22 } },
    audience21: 35, coins: 45,
    avatar: { skin: "#f1c9a5", hair: "#b5651d", hairStyle: "short", outfit: "#c9a227" },
    gear: { cloak: null, head: null, badge: null } },
  { id: "c6", name: "Dana Reyes", handle: "@danaharvests", city: "Sonoma", age21: true,
    xp: 6900, questsDone: 118, onTime: 98, rating: 4.9, niches: ["wine", "travel", "food"],
    platforms: { youtube: { followers: 128000, eng: 77 }, instagram: { followers: 52000, eng: 63 } },
    audience21: 91, coins: 2600,
    avatar: { skin: "#c68863", hair: "#6b4a2b", hairStyle: "long", outfit: "#1f1a17" },
    gear: { cloak: "cloak-gold", head: "head-crown", badge: "badge-grape" }, officer: true }
];

/* Gear catalog — bought with Guild Coins (no cash value, not tradeable). */
const GEAR = [
  { id: "cloak-moss", slot: "cloak", name: "Mossweave Cloak", cost: 80, color: "#4f6b3a" },
  { id: "cloak-wine", slot: "cloak", name: "Vintner's Cloak", cost: 200, color: "#7b2340" },
  { id: "cloak-gold", slot: "cloak", name: "Gilded Mantle", cost: 900, color: "#c9a227" },
  { id: "head-circlet", slot: "head", name: "Silver Circlet", cost: 150 },
  { id: "head-crown", slot: "head", name: "Elite Crown", cost: 1200 },
  { id: "head-hat", slot: "head", name: "Explorer's Hat", cost: 60 },
  { id: "badge-grape", slot: "badge", name: "Grape Cluster Pin", cost: 50 },
  { id: "badge-ladle", slot: "badge", name: "Copper Ladle Pin", cost: 50 },
  { id: "badge-leaf", slot: "badge", name: "Oak Leaf Pin", cost: 50 }
];

/* A larger pool of generated creators so the "X creators qualify"
   counter on the Post-a-Quest form has something to count. */
const CREATOR_POOL = (function () {
  let seed = 42;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const nicheList = ["food", "wine", "lifestyle", "travel", "outdoors", "wellness", "luxury"];
  const pool = [];
  for (let i = 0; i < 60; i++) {
    const size = Math.pow(10, 2.5 + rand() * 2.6); // ~300 to ~130k followers
    const platforms = {};
    ["tiktok", "instagram", "youtube"].forEach(p => {
      if (rand() < (p === "youtube" ? 0.3 : 0.65)) {
        platforms[p] = { followers: Math.round(size * (0.4 + rand())), eng: Math.round(15 + rand() * 80) };
      }
    });
    if (!Object.keys(platforms).length) platforms.instagram = { followers: Math.round(size), eng: Math.round(20 + rand() * 70) };
    const niches = nicheList.filter(() => rand() < 0.35);
    if (!niches.length) niches.push(nicheList[Math.floor(rand() * nicheList.length)]);
    pool.push({
      id: "p" + i,
      xp: Math.round(Math.pow(rand(), 2) * 7000),
      age21: rand() < 0.85,
      audience21: Math.round(40 + rand() * 55),
      niches, platforms
    });
  }
  return pool;
})();
