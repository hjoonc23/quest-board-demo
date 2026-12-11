/* ============================================================
   GuildPost demo v0.06 — display settings
   Theme (light, dark or match the device) and which corners the
   floating buttons sit in on phones. Saved as "necessary" storage,
   like the accessibility settings, so it works without "All".
   ============================================================ */

const CORNERS = { tl: "Top left", tr: "Top right", bl: "Bottom left", br: "Bottom right" };
const DISPLAY_DEFAULT = { theme: "light", menuPos: "br", a11yPos: "bl" };
let display = Object.assign({}, DISPLAY_DEFAULT, store.init("display", DISPLAY_DEFAULT));
const darkQuery = matchMedia("(prefers-color-scheme: dark)");

function applyDisplay() {
  const dark = display.theme === "dark" || (display.theme === "system" && darkQuery.matches);
  document.documentElement.classList.toggle("theme-dark", dark);
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.content = dark ? "#171215" : "#5B1A36";
  $(".fab-right").dataset.pos = $("#menuPanel").dataset.pos = display.menuPos;
  $(".fab-left").dataset.pos = $("#a11yPanel").dataset.pos = display.a11yPos;
  document.body.dataset.menuPos = display.menuPos;
  document.body.dataset.a11yPos = display.a11yPos;
  $$("[data-theme-pick]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.themePick === display.theme)));
}
function saveDisplay(patch) {
  Object.assign(display, patch);
  store.set("display", display);
  applyDisplay();
  if (location.hash.startsWith("#/settings/display")) render(true);
}
/* Each corner holds one group. Moving a group into the other group's corner swaps them,
   the way app icons trade places on a phone's home screen. */
function placeButtons(which, pos) {
  const other = which === "menuPos" ? "a11yPos" : "menuPos";
  const patch = { [which]: pos };
  if (display[other] === pos) patch[other] = display[which];
  saveDisplay(patch);
  toast(patch[other] ? "Swapped places" : `Moved to ${CORNERS[pos].toLowerCase()}`);
}

/* ---------- Settings > Display ---------- */
let movingGroup = "menuPos";
function secDisplay() {
  const themeOpt = (k, label, note) => `
    <label class="theme-opt">
      <input type="radio" name="theme" value="${k}" ${display.theme === k ? "checked" : ""}>
      <span class="theme-swatch theme-swatch-${k}" aria-hidden="true"><i></i><i></i><i></i></span>
      <b>${label}</b><small>${note}</small>
    </label>`;
  const icon = which => which === "menuPos"
    ? `<span class="slot-ico menu-ico" aria-hidden="true"><span class="bars"><i></i><i></i><i></i></span></span>`
    : `<span class="slot-ico a11y-ico" aria-hidden="true"><svg viewBox="0 0 24 24"><circle cx="12" cy="4.5" r="2" fill="currentColor"/><path d="M4 8.5c2.6.8 5.3 1.2 8 1.2s5.4-.4 8-1.2M12 9.7v4.6m0 0-3.2 6.2M12 14.3l3.2 6.2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></span>`;
  const slot = pos => {
    const who = display.menuPos === pos ? "menuPos" : display.a11yPos === pos ? "a11yPos" : "";
    const label = who ? `${CORNERS[pos]}: ${who === "menuPos" ? "menu buttons" : "accessibility button"}` : `${CORNERS[pos]}: empty`;
    return `<button type="button" class="slot slot-${pos} ${who ? "filled" : ""} ${who === movingGroup ? "moving" : ""}" data-slot="${pos}" aria-label="Move ${movingGroup === "menuPos" ? "menu buttons" : "accessibility button"} here. ${label}">${who ? icon(who) : `<span class="slot-empty" aria-hidden="true">+</span>`}</button>`;
  };
  const radios = (which, legend) => `
    <fieldset class="corner-radios"><legend>${legend}</legend>
      ${Object.entries(CORNERS).map(([k, l]) => `<label class="inline"><input type="radio" name="${which}" value="${k}" ${display[which] === k ? "checked" : ""}> ${l}</label>`).join("")}
    </fieldset>`;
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
    <p>On phones and small screens, choose which corner holds the <b>menu buttons</b> (menu, profile${isBiz() ? ", plan a quest" : ""}) and which holds the <b>accessibility button</b>. Moving one into the other's corner swaps them.</p>
    <div class="layout-editor">
      <div>
        <div class="seg seg-words mover" role="group" aria-label="Which buttons to move">
          <button type="button" data-moving="menuPos" aria-pressed="${movingGroup === "menuPos"}">Move menu</button>
          <button type="button" data-moving="a11yPos" aria-pressed="${movingGroup === "a11yPos"}">Move accessibility</button>
        </div>
        <div class="phone-mock" role="group" aria-label="Phone screen corners">
          <div class="phone-bar" aria-hidden="true"><span class="logo-seal small">${sealSVG(16, true)}</span> GuildPost</div>
          <div class="phone-lines" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div>
          ${["tl", "tr", "bl", "br"].map(slot).join("")}
        </div>
        <p class="muted small center">Pick a group, then tap a corner.</p>
      </div>
      <form id="cornerForm" class="form">
        ${radios("menuPos", "Menu buttons")}
        ${radios("a11yPos", "Accessibility button")}
        <div class="form-actions">
          <button type="button" class="btn small" data-swap-corners>Swap them</button>
          <button type="button" class="btn small" data-reset-corners>Reset to default</button>
        </div>
      </form>
    </div>
    <p class="muted small">On a computer the menu lives in the top bar (top right), and the accessibility button follows the corner you choose here. Top corners sit just under the top bar.</p>
  </div>`;
}
function bindDisplay() {
  const tf = $("#themeForm");
  if (tf) tf.addEventListener("change", e => { saveDisplay({ theme: e.target.value }); toast(`Theme: ${e.target.value === "system" ? "match my device" : e.target.value}`); });
  const cf = $("#cornerForm");
  if (cf) cf.addEventListener("change", e => placeButtons(e.target.name, e.target.value));
}

/* ---------- Wiring ---------- */
document.addEventListener("click", e => {
  const t = e.target.closest("[data-theme-pick],[data-moving],[data-slot],[data-swap-corners],[data-reset-corners]");
  if (!t) return;
  if (t.dataset.themePick) saveDisplay({ theme: t.dataset.themePick });
  else if (t.dataset.moving) { movingGroup = t.dataset.moving; render(true); $(`[data-moving="${movingGroup}"]`)?.focus(); }
  else if (t.dataset.slot) { const pos = t.dataset.slot; placeButtons(movingGroup, pos); $(`[data-slot="${pos}"]`)?.focus(); }
  else if (t.hasAttribute("data-swap-corners")) { saveDisplay({ menuPos: display.a11yPos, a11yPos: display.menuPos }); toast("Swapped places"); }
  else if (t.hasAttribute("data-reset-corners")) { saveDisplay({ menuPos: DISPLAY_DEFAULT.menuPos, a11yPos: DISPLAY_DEFAULT.a11yPos }); toast("Buttons back in their default corners"); }
});
darkQuery.addEventListener?.("change", () => { if (display.theme === "system") applyDisplay(); });
applyDisplay();

{
  const prevAfter = window.afterRender;
  window.afterRender = (parts, params) => { prevAfter(parts, params); if (parts[0] === "settings" && parts[1] === "display") bindDisplay(); };
}
