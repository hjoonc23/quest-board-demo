/* ============================================================
   GuildPost demo v0.07.5 — Directory (Creators + Businesses tabs)
   Who sees whom (Joon, 2026-12-13):
   - Guests: no Directory (sign in first).
   - Businesses see every creator. Creators see other creators too,
     unless that creator chose "Hide me from other creators".
   - A business is listed only if it opts in, separately for creators
     and for other businesses. Its listing shows its name, plus its
     category and town only if it opts in to each. No activity, spend
     or quest counts.
   Choices are saved with the account's settings (qb_settings).
   ============================================================ */

/* A person's Directory choices: their saved settings, or the sample defaults in data.js.
   A detail (category, town, quests) only counts if the business is listed for that group. */
function dirPrefs(key) {
  const type = key.split(":")[0];
  const p = Object.assign({}, DIRECTORY_DEFAULTS[type], DIRECTORY_DEFAULTS.samples[key], (settingsAll[key] || {}).directory);
  if (type === "business") ["Creators", "Businesses"].forEach(g => {
    if (!p[g.toLowerCase()]) ["category", "town", "quests"].forEach(d => { if (d + g in p) p[d + g] = false; });
  });
  return p;
}
/* "Creators" or "Businesses": which column of a business's choices applies to the viewer. */
const viewerGroup = () => isBiz() ? "Businesses" : "Creators";
const isMeKey = key => !isGuest() && key === `${viewAs.type}:${viewAs.id}`;
/* Can the current viewer find this business in the Directory? */
const bizListedForMe = b => {
  const p = dirPrefs("business:" + b.id);
  return isBiz() ? p.businesses : p.creators;
};
/* Hidden creators still show to businesses, and to themselves. */
const creatorHiddenFromMe = id => viewAs.type === "creator" && !isMeKey("creator:" + id) && dirPrefs("creator:" + id).hideFromCreators;

function dirTabs(active) {
  const tab = (key, label) => `<a href="#/directory${key === "creators" ? "" : "/" + key}" ${key === active ? 'aria-current="page"' : ""}>${label}</a>`;
  return `<nav class="dir-tabs" aria-label="Directory sections">${tab("creators", "Creators")}${tab("businesses", "Businesses")}</nav>`;
}

function pageDirectory(parts, params) {
  if (isGuest()) return `<div class="wrap page narrow"><div class="card center"><h1>Directory</h1><p>Sign in to browse creators and businesses on GuildPost.</p><a class="btn primary" href="#/signin?next=%23%2Fdirectory">Sign in</a></div></div>`;
  const tab = parts[1] === "businesses" ? "businesses" : "creators";
  return `<div class="wrap page">
    <div class="page-head"><h1>Directory</h1><p class="greet">Sample accounts, all fictional.</p></div>
    ${dirTabs(tab)}
    ${tab === "businesses" ? businessesTab() : creatorsTab(params)}
  </div>`;
}

/* ---------- Creators tab (search and filters) ---------- */
function creatorsTab(params) {
  const opts = (name, label, val, pairs) => `<select name="${name}" aria-label="${label}">${pairs.map(([v, l]) => `<option value="${v}" ${val === v ? "selected" : ""}>${l}</option>`).join("")}</select>`;
  return `
    <p class="small muted">${isBiz() ? "Every verified creator. In the full app, you also see who qualifies for each quest." : "Other creators' public profiles. Earnings and the businesses they've worked with are never shown."}</p>
    <form class="toolbar" id="rosterTools" role="search" onsubmit="return false">
      <label class="search"><span class="sr">Search creators</span><input type="search" name="q" placeholder="Search names, handles, cities, niches…" value="${esc(params.get("q") || "")}" maxlength="80"></label>
      ${opts("rank", "Rank", params.get("rank") || "all", [["all", "All ranks"], ...RANKS.map(r => [r.id, r.name])])}
      ${opts("plat", "Platform", params.get("plat") || "all", [["all", "All platforms"], ...Object.entries(PLATFORMS)])}
      ${opts("niche", "Niche", params.get("niche") || "all", [["all", "All niches"], ...NICHES.map(n => [n, n])])}
      ${opts("sort", "Sort", params.get("sort") || "rank", [["rank", "Highest rank"], ["rating", "Best rated"], ["quests", "Most quests"]])}
      ${isBiz() ? `<label class="inline-check"><input type="checkbox" name="fav" ${params.get("fav") ? "checked" : ""}> Favorites only</label>` : ""}
    </form>
    <p class="muted small" id="rosterCount"></p>
    <div class="grid" id="rosterGrid"></div>`;
}
function renderRosterGrid() {
  const p = new URLSearchParams(location.hash.split("?")[1] || "");
  const s = (p.get("q") || "").toLowerCase().trim();
  let list = FEATURED_CREATORS.filter(x => !creatorHiddenFromMe(x.id)).map(x => creator(x.id));
  if (s) list = list.filter(c => [c.name, c.handle, c.city, c.niches.join(" ")].join(" ").toLowerCase().includes(s));
  if ((p.get("rank") || "all") !== "all") list = list.filter(c => standing(c).rank.id === p.get("rank"));
  if ((p.get("plat") || "all") !== "all") list = list.filter(c => c.platforms[p.get("plat")]);
  if ((p.get("niche") || "all") !== "all") list = list.filter(c => c.niches.includes(p.get("niche")));
  if (p.get("fav") && isBiz()) list = list.filter(c => isFav("creator:" + c.id));
  const sort = p.get("sort") || "rank";
  list.sort(sort === "rating" ? (a, b) => b.rating - a.rating : sort === "quests" ? (a, b) => b.questsDone - a.questsDone : (a, b) => rankIdx(standing(b).rank.id) - rankIdx(standing(a).rank.id));
  $("#rosterGrid").innerHTML = list.map(c => {
    const st = standing(c), me = isMeKey("creator:" + c.id);
    return `<a class="roster-card" href="#/creator/${c.id}">${faceFor(c, 64)}
      <div><h2 class="rc-title">${esc(c.name)}${me ? ` <span class="muted small">(you)</span>` : ""}${isBiz() && isFav("creator:" + c.id) ? ` <span class="fav-mark" title="In your favorites">♥<span class="sr"> Favorite</span></span>` : ""}</h2><p class="muted small">${esc(c.handle)} · ${esc(c.city)}</p>
      <p class="small fact-row"><span><b>${st.rank.name}</b> ·</span> <span>Clearance: ${st.rank.tier} Tier ·</span> <span>${c.questsDone} quests ·</span> <span>${c.rating.toFixed(1)}★</span></p>
      ${me && dirPrefs("creator:" + c.id).hideFromCreators ? `<p class="small muted">Hidden from other creators</p>` : ""}</div></a>`;
  }).join("") || `<p class="muted">No creators match.</p>`;
  $("#rosterCount").textContent = `${list.length} creator${list.length === 1 ? "" : "s"}`;
}

/* ---------- Businesses tab ---------- */
/* Only what the business chose to show this group: name always, category and town if it opted in.
   p can be passed in to draw a preview from unsaved choices. */
function bizListing(b, link, group = viewerGroup(), p = dirPrefs("business:" + b.id)) {
  const details = [p["category" + group] ? CATEGORIES[b.category] || "" : "", p["town" + group] ? b.city : ""].filter(Boolean);
  const inner = `${bizMark(b)}<div><h2 class="rc-title">${esc(b.name)}</h2>${details.length ? `<p class="muted small">${details.map(esc).join(" · ")}</p>` : ""}</div>`;
  return link ? `<a class="roster-card" href="#/business/${b.id}">${inner}</a>` : `<div class="roster-card static">${inner}</div>`;
}
function businessesTab() {
  // Businesses never see their own card here, and never a link into another business's profile (no activity).
  const list = BUSINESSES.filter(b => !isMeKey("business:" + b.id) && bizListedForMe(b));
  const own = isBiz() ? dirPrefs(meKey()) : null;
  const ownLine = own ? `<p class="notice-soft small">Your business is ${own.creators || own.businesses ? `listed for ${[own.creators && "creators", own.businesses && "other businesses"].filter(Boolean).join(" and ")}` : "not listed"}. <a href="#/settings/privacy#directory">Change in Settings</a></p>` : "";
  return `
    <p class="small muted">${isBiz() ? "Businesses that chose to be listed for other businesses. Only their name, and their category and town if they chose to show them." : "Businesses that chose to be listed. You'll also see every business's name on the quests it posts."}</p>
    ${ownLine}
    <p class="muted small">${list.length} business${list.length === 1 ? "" : "es"}</p>
    <div class="grid">${list.map(b => bizListing(b, !isBiz())).join("") || `<p class="muted">No businesses are listed yet.</p>`}</div>`;
}

/* ---------- Settings > Privacy & data: Directory card ----------
   Businesses get a grid (Joon, 2026-12-13): rows are what's shown, columns are who sees it.
   It's laid out like the Notifications table. Detail boxes stay disabled until "List my
   business" is ticked in the same column. A live preview shows each group's view. */
const DIR_ROWS = [
  ["", "List my business", "Your name, in the Directory"],
  ["category", "Category", ""],
  ["town", "Town", ""],
  ["quests", "Active quests", "Your live quests on the Quest Board and your profile"]
];
function dirPreviewHTML(p) {
  const b = findBiz(viewAs.id);
  const one = (g, title) => `<div><h3 class="small">${title}</h3>${p[g.toLowerCase()] ? bizListing(b, false, g, p) : `<p class="muted small">Not listed in the Directory.</p>`}
    <p class="muted small">${g === "Creators" ? "Creators always see your live quests." : p.questsBusinesses ? "They can see your live quests." : "They can't see your quests."}</p></div>`;
  return one("Creators", "How creators see you") + one("Businesses", "How other businesses see you");
}
function dirSettingsCard() {
  if (isGuest()) return "";
  const p = dirPrefs(meKey());
  const box = (name, label) => `<label class="inline"><input type="checkbox" name="${name}" ${p[name] ? "checked" : ""}> ${label}</label>`;
  if (isBiz()) {
    const b = findBiz(viewAs.id);
    const detail = { category: CATEGORIES[b.category] || "", town: b.city || "" };
    const cell = (row, g, label) => {
      if (row === "quests" && g === "Creators") return `<td><span class="muted small">Always shown</span></td>`;
      const name = row ? row + g : g.toLowerCase();
      return `<td><input type="checkbox" name="${name}" aria-label="${esc(label)}: ${g === "Creators" ? "creators" : "other businesses"}" ${p[name] ? "checked" : ""} ${row && !p[g.toLowerCase()] ? "disabled" : ""}></td>`;
    };
    return `<form class="card form" id="directory" tabindex="-1" novalidate>
      <h2>Directory and visibility</h2>
      <p>Your business isn't in the Directory unless you choose it here. Creators still see your name on the quests you post.</p>
      <div class="table-wrap"><table class="xp-table notify-table dir-grid">
        <caption class="sr">Who can see each part of your business</caption>
        <thead><tr><th scope="col">What's shown</th><th scope="col">Creators</th><th scope="col">Other businesses</th></tr></thead>
        <tbody>${DIR_ROWS.map(([row, label, hint]) => `<tr><th scope="row">${label}${row === "category" || row === "town" ? ` <span class="muted small">(${esc(detail[row])})</span>` : ""}${hint ? `<br><span class="muted small">${hint}</span>` : ""}</th>${cell(row, "Creators", label)}${cell(row, "Businesses", label)}</tr>`).join("")}</tbody>
      </table></div>
      <p class="hint">Tick "List my business" in a column to choose what else that group sees. Other businesses never see your spend, budgets or reports.</p>
      <div class="dir-preview" id="dirPreview" aria-live="polite">${dirPreviewHTML(p)}</div>
      <button class="btn primary" type="submit">Save Directory settings</button>
    </form>`;
  }
  return `<form class="card form" id="directory" tabindex="-1" novalidate>
    <h2>Directory</h2>
    <p>Businesses can always find you in the Directory: it's how they hire. Other creators see your public profile, never your earnings or the businesses you've worked with.</p>
    ${box("hideFromCreators", "Hide me from other creators")}
    <p class="hint">Hides you from other creators' Directory and keeps them off your profile page.</p>
    <button class="btn primary" type="submit">Save Directory settings</button>
  </form>`;
}
function bindDirSettings() {
  const f = $("#directory");
  if (!f) return;
  const keys = Object.keys(DIRECTORY_DEFAULTS[viewAs.type]);
  const read = () => Object.fromEntries(keys.map(k => [k, !!(f.elements[k] && f.elements[k].checked && !f.elements[k].disabled)]));
  // Business grid: turning a column's "List my business" on or off enables or disables that column's details,
  // and the preview redraws from the boxes as they are now (nothing is saved until Save).
  if (isBiz()) f.addEventListener("change", () => {
    ["Creators", "Businesses"].forEach(g => {
      const on = f.elements[g.toLowerCase()].checked;
      ["category", "town", "quests"].forEach(d => { if (f.elements[d + g]) f.elements[d + g].disabled = !on; });
    });
    $("#dirPreview").innerHTML = dirPreviewHTML(read());
  });
  f.addEventListener("submit", e => {
    e.preventDefault();
    mine().directory = read();
    saveSettings(); toast("Directory settings saved");
  });
}

/* A creator who hid themselves can't be opened by other creators. */
const hiddenProfile = () => `<div class="wrap page narrow"><div class="card center"><h1>Profile hidden</h1><p>This creator has chosen not to show their profile to other creators.</p><a class="btn" href="#/directory">Back to the Directory</a></div></div>`;

{
  const prevRoutes = window.ROUTES, prevAfter = window.afterRender;
  window.ROUTES = (parts, params) => Object.assign(prevRoutes(parts, params), {
    directory: () => pageDirectory(parts, params),
    // Old address from v0.07.4 and earlier
    creators: () => { location.replace("#/directory" + (location.hash.includes("?") ? "?" + location.hash.split("?")[1] : "")); return ""; },
    creator: () => creatorHiddenFromMe(parts[1]) ? hiddenProfile() : pageCreator(parts[1])
  });
  window.afterRender = (parts, params) => {
    prevAfter(parts, params);
    if (parts[0] === "directory" && parts[1] !== "businesses" && $("#rosterTools")) { renderRosterGrid(); bindToolbar("#rosterTools", "directory", renderRosterGrid); }
    if (parts[0] === "settings" && parts[1] === "privacy") bindDirSettings();
  };
}
