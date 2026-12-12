/* ============================================================
   GuildPost demo v0.06 — favorites
   Merchants can favorite Adventurers, and Adventurers can favorite
   Merchants. Favorites are private: the other side isn't told.
   Kept with demo activity, so they persist only with "All" storage.
   ============================================================ */

const SAMPLE_FAVORITES = { "business:b1": ["creator:c1", "creator:c3"], "creator:c1": ["business:b1", "business:b3"] };
const favorites = store.init("favorites", clone(SAMPLE_FAVORITES));
const saveFavorites = () => store.set("favorites", favorites);
const favKey = () => `${viewAs.type}:${viewAs.id}`;
const myFavs = () => (favorites[favKey()] = favorites[favKey()] || []);
const isFav = key => !isGuest() && myFavs().includes(key);
/* Only the other account type can be favorited: businesses save creators, creators save businesses. */
const canFav = key => (isBiz() && key.startsWith("creator:")) || (viewAs.type === "creator" && key.startsWith("business:"));

/* TEST ONLY (do not merge): a small helper with deliberate mistakes, to check the Claude review. */
function favSummary(name) {
  const n = myFavs().length - 1;
  return `<p>${name} has ${n} favorites</p>`;
}

function favButton(key, compact) {
  if (!canFav(key)) return "";
  const on = isFav(key);
  return `<button type="button" class="fav-btn ${compact ? "compact" : ""}" data-fav="${esc(key)}" aria-pressed="${on}">
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5s-7.5-4.6-7.5-10.3A4.3 4.3 0 0 1 12 7.6a4.3 4.3 0 0 1 7.5 2.6c0 5.7-7.5 10.3-7.5 10.3Z"/></svg>
    <span>${on ? "Favorited" : "Favorite"}</span></button>`;
}

function pageFavorites() {
  if (isGuest()) return `<div class="wrap page narrow"><div class="card center"><h1>Favorites</h1><p>Sign in to keep a list of the creators or businesses you like working with.</p><a class="btn primary" href="#/signin?next=%23%2Ffavorites">Sign in</a></div></div>`;
  const list = myFavs();
  if (isBiz()) {
    const cs = list.filter(k => k.startsWith("creator:")).map(k => creator(k.split(":")[1])).filter(Boolean);
    return `
    <div class="wrap page">
      <div class="page-head"><h1>Favorite creators</h1><p class="greet">Adventurers you'd like to work with again. Only you can see this list.</p></div>
      ${cs.length ? `<div class="grid">${cs.map(c => { const st = standing(c); return `
        <div class="card fav-card">
          <a class="fav-card-link" href="#/creator/${c.id}">${faceFor(c, 56)}<div><h2 class="rc-title">${esc(c.name)}</h2><p class="muted small">${esc(c.handle)} · ${esc(c.city)}</p>
          <p class="small"><b>${st.rank.name}</b> · tier ${st.rank.tier} · ${c.questsDone} quests · ${c.questsDone ? c.rating.toFixed(1) + "★" : "new"}</p></div></a>
          ${favButton("creator:" + c.id, true)}
        </div>`; }).join("")}</div>
        <p><a href="#/creators?fav=on">Filter the Creators page to your favorites</a></p>`
        : `<div class="card"><p>No favorites yet. Choose <b>Favorite</b> on a creator's profile to save them here.</p><a class="btn" href="#/creators">Browse creators</a></div>`}
    </div>`;
  }
  const bs = list.filter(k => k.startsWith("business:")).map(k => findBiz(k.split(":")[1])).filter(Boolean);
  return `
  <div class="wrap page">
    <div class="page-head"><h1>Favorite businesses</h1><p class="greet">Merchants you'd like to work with again. Only you can see this list.</p></div>
    ${bs.length ? `<div class="grid">${bs.map(b => { const open = liveQuests().filter(q => q.businessId === b.id).length; return `
      <div class="card fav-card">
        <a class="fav-card-link" href="#/business/${b.id}">${bizMark(b)}<div><h2 class="rc-title">${esc(b.name)}</h2><p class="muted small">${catLabel(b.category)} · ${esc(b.city)}</p>
        <p class="small">${open ? `<b>${open}</b> open quest${open === 1 ? "" : "s"}` : "No open quests right now"} · ${b.rating ? b.rating.toFixed(1) + "★" : "New"}</p></div></a>
        ${favButton("business:" + b.id, true)}
      </div>`; }).join("")}</div>
      <p><a href="#/board?fav=on">See open quests from your favorites</a></p>`
      : `<div class="card"><p>No favorites yet. Choose <b>Favorite</b> on a business page or quest to save it here.</p><a class="btn" href="#/board">Browse the Quest Board</a></div>`}
  </div>`;
}

document.addEventListener("click", e => {
  const b = e.target.closest("[data-fav]");
  if (!b) return;
  const key = b.dataset.fav, list = myFavs(), i = list.indexOf(key);
  if (i >= 0) list.splice(i, 1); else list.push(key);
  saveFavorites();
  const [type, id] = key.split(":");
  const name = type === "creator" ? creator(id).name : findBiz(id).name;
  toast(i >= 0 ? `Removed ${name} from favorites` : `Added ${name} to favorites`);
  if (location.hash.startsWith("#/favorites")) { render(true); return; }
  // Update every button for this account in place, so the page doesn't jump.
  $$(`[data-fav="${CSS.escape(key)}"]`).forEach(x => { x.setAttribute("aria-pressed", String(i < 0)); x.querySelector("span").textContent = i < 0 ? "Favorited" : "Favorite"; });
});

{
  const prevRoutes = window.ROUTES;
  window.ROUTES = (parts, params) => Object.assign(prevRoutes(parts, params), { favorites: pageFavorites });
}
