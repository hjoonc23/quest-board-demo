/* ============================================================
   GuildPost demo v0.06 — display settings
   Theme (light, dark or match the device) and which corners the
   floating buttons sit in on phones. Saved as "necessary" storage,
   like the accessibility settings, so it works without "All".
   ============================================================ */

const CORNERS = { tl: "Top left", tr: "Top right", bl: "Bottom left", br: "Bottom right" };
/* Every floating button has its own corner (Joon, v0.06.3). Buttons that share a corner line up
   together, in this order from the corner outward: menu, profile, plan a quest, accessibility,
   back to top. Back to top goes last because it only appears after scrolling. */
const FABS = {
  menu: { label: "Menu", tip: "menu button" },
  profile: { label: "Profile", tip: "profile button" },
  plus: { label: "Plan a quest", tip: "plan a quest button", biz: true },
  a11y: { label: "Accessibility", tip: "accessibility button" },
  top: { label: "Back to top", tip: "back to top button" }
};
const FAB_ORDER = ["top", "a11y", "plus", "profile", "menu"]; // farthest from the corner first
const POS_DEFAULT = { menu: "br", profile: "br", plus: "br", a11y: "bl", top: "bl" };
const DISPLAY_DEFAULT = { theme: "light", pos: POS_DEFAULT };
let display = Object.assign({}, DISPLAY_DEFAULT, store.init("display", DISPLAY_DEFAULT));
// Older saves kept two groups (menuPos, a11yPos). Split them into single buttons.
if (display.menuPos || display.a11yPos) {
  const m = display.menuPos || "br", a = display.a11yPos || "bl";
  display = { theme: display.theme, pos: { menu: m, profile: m, plus: m, a11y: a, top: a } };
}
display.pos = Object.assign({}, POS_DEFAULT, display.pos);
const darkQuery = matchMedia("(prefers-color-scheme: dark)");
const fabVisible = k => !FABS[k].biz || isBiz();

function applyDisplay() {
  const dark = display.theme === "dark" || (display.theme === "system" && darkQuery.matches);
  document.documentElement.classList.toggle("theme-dark", dark);
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.content = dark ? "#171215" : "#5B1A36";
  FAB_ORDER.forEach(k => {
    const btn = $(`[data-fab="${k}"]`), stack = $(`.fab-stack[data-pos="${display.pos[k]}"]`);
    if (btn && stack) stack.appendChild(btn);
  });
  $("#menuPanel").dataset.pos = display.pos.menu;
  $("#a11yPanel").dataset.pos = display.pos.a11y;
  // Leave room at the top of the page when a phone button sits in a top corner.
  document.body.dataset.fabTop = String(FAB_ORDER.some(k => fabVisible(k) && display.pos[k][0] === "t"));
  document.body.dataset.fabBottom = String(FAB_ORDER.some(k => fabVisible(k) && display.pos[k][0] === "b"));
  $$("[data-theme-pick]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.themePick === display.theme)));
}
function saveDisplay(patch) {
  Object.assign(display, patch);
  store.set("display", display);
  applyDisplay();
  if (location.hash.startsWith("#/settings/display")) render(true);
}
/* Any button can go to any corner on its own. A corner can hold several buttons. */
function placeButton(which, pos) {
  if (!FABS[which] || !CORNERS[pos]) return;
  saveDisplay({ pos: Object.assign({}, display.pos, { [which]: pos }) });
  toast(`${FABS[which].label} moved to ${CORNERS[pos].toLowerCase()}`);
}

/* ---------- Settings > Display ---------- */
let movingFab = "menu";
const FAB_ICONS = {
  menu: `<span class="bars"><i></i><i></i><i></i></span>`,
  profile: `<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4" fill="currentColor"/><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7" fill="currentColor"/></svg>`,
  plus: `<b>+</b>`,
  a11y: `<svg viewBox="0 0 24 24"><circle cx="12" cy="4.5" r="2" fill="currentColor"/><path d="M4 8.5c2.6.8 5.3 1.2 8 1.2s5.4-.4 8-1.2M12 9.7v4.6m0 0-3.2 6.2M12 14.3l3.2 6.2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`,
  top: `<svg viewBox="0 0 24 24"><path d="M6 14l6-6 6 6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`
};
function secDisplay() {
  if (!fabVisible(movingFab)) movingFab = "menu";
  const themeOpt = (k, label, note) => `
    <label class="theme-opt">
      <input type="radio" name="theme" value="${k}" ${display.theme === k ? "checked" : ""}>
      <span class="theme-swatch theme-swatch-${k}" aria-hidden="true"><i></i><i></i><i></i></span>
      <b>${label}</b><small>${note}</small>
    </label>`;
  const keys = Object.keys(FABS).filter(fabVisible);
  const ico = k => `<span class="slot-ico slot-${k} ${k === movingFab ? "moving" : ""}" aria-hidden="true">${FAB_ICONS[k]}</span>`;
  const slot = pos => {
    const here = FAB_ORDER.slice().reverse().filter(k => fabVisible(k) && display.pos[k] === pos); // nearest the corner first
    const label = here.length ? `${CORNERS[pos]}: ${here.map(k => FABS[k].label.toLowerCase()).join(", ")}` : `${CORNERS[pos]}: empty`;
    return `<button type="button" class="slot slot-${pos} ${here.length ? "filled" : ""}" data-slot="${pos}" aria-label="Move ${FABS[movingFab].tip} here. ${label}">${here.length ? here.map(ico).join("") : `<span class="slot-empty" aria-hidden="true">+</span>`}</button>`;
  };
  return `
  <div class="card">
    <h2>Theme</h2>
    <form class="theme-opts" id="themeForm" role="radiogroup" aria-label="Theme">
      ${themeOpt("light", "Light", "Cream paper, wine ink")}
      ${themeOpt("dark", "Dark", "Easier on the eyes at night")}
      ${themeOpt("system", "System", `Follows your device (now ${darkQuery.matches ? "dark" : "light"})`)}
    </form>
    <p class="muted small">Light is the default for now. Dark mode is new in this demo, so tell us if anything is hard to read.</p>
  </div>
  <div class="card">
    <h2>Button positions</h2>
    <p>On phones and small screens, each floating button can sit in any corner on its own. Buttons that share a corner line up together.</p>
    <div class="layout-editor">
      <div>
        <div class="seg seg-words mover" role="group" aria-label="Which button to move">
          ${keys.map(k => `<button type="button" data-moving="${k}" aria-pressed="${movingFab === k}"><span class="mover-ico" aria-hidden="true">${FAB_ICONS[k]}</span>${FABS[k].label}</button>`).join("")}
        </div>
        <div class="phone-mock" role="group" aria-label="Phone screen corners">
          <div class="phone-bar" aria-hidden="true"><span class="logo-seal small">${sealSVG(16, true)}</span> GuildPost</div>
          <div class="phone-lines" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div>
          ${["tl", "tr", "bl", "br"].map(slot).join("")}
        </div>
        <p class="muted small center">Pick a button, then tap a corner.</p>
      </div>
      <form id="cornerForm" class="form">
        ${keys.map(k => `
        <fieldset class="corner-radios"><legend>${FABS[k].label}</legend>
          ${Object.entries(CORNERS).map(([c, l]) => `<label class="inline"><input type="radio" name="${k}" value="${c}" ${display.pos[k] === c ? "checked" : ""}> ${l}</label>`).join("")}
        </fieldset>`).join("")}
        <div class="form-actions">
          <button type="button" class="btn small" data-reset-corners>Reset to default</button>
        </div>
      </form>
    </div>
    <p class="muted small">On a computer the ${isBiz() ? "plan a quest, profile and menu buttons live" : "profile and menu buttons live"} in the top bar. The accessibility and back to top buttons follow the corners you choose here. Top corners sit just under the top bar.</p>
  </div>`;
}
function bindDisplay() {
  const tf = $("#themeForm");
  if (tf) tf.addEventListener("change", e => { saveDisplay({ theme: e.target.value }); toast(`Theme: ${e.target.value === "system" ? "match my device" : e.target.value}`); });
  const cf = $("#cornerForm");
  if (cf) cf.addEventListener("change", e => { movingFab = e.target.name; placeButton(e.target.name, e.target.value); });
}

/* ---------- Wiring ---------- */
document.addEventListener("click", e => {
  const t = e.target.closest("[data-theme-pick],[data-moving],[data-slot],[data-reset-corners]");
  if (!t) return;
  if (t.dataset.themePick) saveDisplay({ theme: t.dataset.themePick });
  else if (t.dataset.moving) { movingFab = t.dataset.moving; render(true); $(`[data-moving="${movingFab}"]`)?.focus(); }
  else if (t.dataset.slot) { const pos = t.dataset.slot; placeButton(movingFab, pos); $(`[data-slot="${pos}"]`)?.focus(); }
  else if (t.hasAttribute("data-reset-corners")) { saveDisplay({ pos: Object.assign({}, POS_DEFAULT) }); toast("Buttons back in their default corners"); }
});
darkQuery.addEventListener?.("change", () => { if (display.theme === "system") applyDisplay(); });
applyDisplay();

{
  const prevAfter = window.afterRender;
  window.afterRender = (parts, params) => { prevAfter(parts, params); applyDisplay(); if (parts[0] === "settings" && parts[1] === "display") bindDisplay(); };
}
