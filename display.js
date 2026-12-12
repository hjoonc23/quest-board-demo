/* ============================================================
   GuildPost demo v0.06 — display settings
   Theme (light, dark or match the device) and which corners the
   floating buttons sit in on phones. Saved as "necessary" storage,
   like the accessibility settings, so it works without "All".
   ============================================================ */

const CORNERS = { tl: "Top left", tr: "Top right", bl: "Bottom left", br: "Bottom right" };
/* Phone floating buttons, organised by corner (Joon, v0.06.3): each corner holds a list of
   buttons, nearest the corner first. Any button can go in any corner, in any order. */
const FABS = {
  menu: { label: "Menu" },
  profile: { label: "Profile" },
  plus: { label: "Plan a quest", biz: true },
  a11y: { label: "Accessibility" },
  top: { label: "Back to top" }
};
const LAYOUT_DEFAULT = { tl: [], tr: [], bl: ["a11y", "top"], br: ["menu", "profile", "plus"] };
const DISPLAY_DEFAULT = { theme: "light", layout: LAYOUT_DEFAULT };
const cloneLayout = l => ({ tl: [...l.tl], tr: [...l.tr], bl: [...l.bl], br: [...l.br] });
/* Make sure every button sits in exactly one corner. Accepts older saves:
   v0.06.2 kept two groups (menuPos, a11yPos); an early v0.06.3 build kept one corner per button (pos). */
function cleanLayout(saved) {
  let l = { tl: [], tr: [], bl: [], br: [] };
  if (saved.layout) Object.keys(l).forEach(c => { l[c] = (saved.layout[c] || []).filter(k => FABS[k]); });
  else if (saved.pos || saved.menuPos || saved.a11yPos) {
    const m = saved.menuPos || "br", a = saved.a11yPos || "bl";
    const pos = saved.pos || { menu: m, profile: m, plus: m, a11y: a, top: a };
    ["menu", "profile", "plus", "a11y", "top"].forEach(k => { const c = CORNERS[pos[k]] ? pos[k] : "br"; l[c].push(k); });
  } else l = cloneLayout(LAYOUT_DEFAULT);
  const seen = new Set();
  Object.keys(l).forEach(c => { l[c] = l[c].filter(k => !seen.has(k) && seen.add(k)); });
  Object.keys(FABS).forEach(k => { if (!seen.has(k)) l[Object.keys(LAYOUT_DEFAULT).find(c => LAYOUT_DEFAULT[c].includes(k))].push(k); });
  return l;
}
const savedDisplay = store.init("display", DISPLAY_DEFAULT);
let display = { theme: savedDisplay.theme || "light", layout: cleanLayout(savedDisplay) };
const darkQuery = matchMedia("(prefers-color-scheme: dark)");
const fabVisible = k => !FABS[k].biz || isBiz();
const cornerOf = k => Object.keys(display.layout).find(c => display.layout[c].includes(k));

function applyDisplay() {
  const dark = display.theme === "dark" || (display.theme === "system" && darkQuery.matches);
  document.documentElement.classList.toggle("theme-dark", dark);
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.content = dark ? "#171215" : "#5B1A36";
  // Each holder lays out its last child nearest the corner, so add the list back to front.
  Object.entries(display.layout).forEach(([c, list]) => {
    const stack = $(`.fab-stack[data-pos="${c}"]`);
    [...list].reverse().forEach(k => { const btn = $(`[data-fab="${k}"]`); if (btn && stack) stack.appendChild(btn); });
  });
  $("#menuPanel").dataset.pos = cornerOf("menu");
  $("#a11yPanel").dataset.pos = cornerOf("a11y");
  // Leave room at the top of the page when a phone button sits in a top corner.
  const used = c => display.layout[c].some(fabVisible);
  document.body.dataset.fabTop = String(used("tl") || used("tr"));
  document.body.dataset.fabBottom = String(used("bl") || used("br"));
  $$("[data-theme-pick]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.themePick === display.theme)));
}
function saveDisplay(patch) {
  Object.assign(display, patch);
  store.set("display", display);
  applyDisplay();
  if (location.hash.startsWith("#/settings/display")) render(true);
}
/* Put a button at the end of a corner's list (farthest from the corner). */
function placeButton(k, corner) {
  if (!FABS[k] || !CORNERS[corner]) return;
  const l = cloneLayout(display.layout);
  Object.keys(l).forEach(c => { l[c] = l[c].filter(x => x !== k); });
  l[corner].push(k);
  saveDisplay({ layout: l });
}
/* Swap a button with its neighbour, one place nearer to (-1) or farther from (+1) the corner.
   Buttons this account doesn't show (plan a quest is for businesses only) are skipped over. */
function nudgeButton(k, dir) {
  const c = cornerOf(k), shown = display.layout[c].filter(fabVisible), i = shown.indexOf(k), other = shown[i + dir];
  if (!other) return;
  const l = cloneLayout(display.layout), full = l[c], a = full.indexOf(k), b = full.indexOf(other);
  [full[a], full[b]] = [full[b], full[a]];
  saveDisplay({ layout: l });
}

/* ---------- Settings > Display ---------- */
const FAB_ICONS = {
  menu: `<span class="bars"><i></i><i></i><i></i></span>`,
  profile: `<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4" fill="currentColor"/><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7" fill="currentColor"/></svg>`,
  plus: `<b>+</b>`,
  a11y: `<svg viewBox="0 0 24 24"><circle cx="12" cy="4.5" r="2" fill="currentColor"/><path d="M4 8.5c2.6.8 5.3 1.2 8 1.2s5.4-.4 8-1.2M12 9.7v4.6m0 0-3.2 6.2M12 14.3l3.2 6.2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`,
  top: `<svg viewBox="0 0 24 24"><path d="M6 14l6-6 6 6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`
};
const ARROW_PATHS = { up: "M6 15l6-6 6 6", down: "M6 9l6 6 6-6", left: "M15 6l-6 6 6 6", right: "M9 6l6 6-6 6" };
/* The settings lists read in screen order, like the preview: top to bottom for bottom corners,
   left to right for top corners (Joon, v0.06.4). The saved list runs nearest-the-corner first,
   so bottom corners and top right are shown reversed. */
const FLIPPED = { tl: false, tr: true, bl: true, br: true };
const screenOrder = c => { const l = display.layout[c].filter(fabVisible); return FLIPPED[c] ? l.reverse() : l; };
const ARROW = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ARROW_PATHS[d]}" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
function secDisplay() {
  const themeOpt = (k, label, note) => `
    <label class="theme-opt">
      <input type="radio" name="theme" value="${k}" ${display.theme === k ? "checked" : ""}>
      <span class="theme-swatch theme-swatch-${k}" aria-hidden="true"><i></i><i></i><i></i></span>
      <b>${label}</b><small>${note}</small>
    </label>`;
  const ico = k => `<span class="slot-ico ico-${k}" aria-hidden="true">${FAB_ICONS[k]}</span>`;
  const cornerCard = c => {
    const list = screenOrder(c);
    const others = Object.keys(FABS).filter(k => fabVisible(k) && !list.includes(k));
    // Arrows move a button one place on screen: up/down in bottom corners, left/right in top ones.
    const [back, fwd] = c[0] === "b" ? ["up", "down"] : ["left", "right"];
    const dir = v => FLIPPED[c] ? -v : v; // screen step -> step in the saved, corner-first list
    return `
    <section class="corner-card corner-${c}" aria-labelledby="cc-${c}">
      <h3 id="cc-${c}">${CORNERS[c]}</h3>
      ${list.length ? `<ol class="corner-list ${c[0] === "t" ? "is-row" : ""}">${list.map((k, i) => `
        <li>${ico(k)}<span class="cl-name">${FABS[k].label}</span>
          <span class="cl-tools">
            <button type="button" class="cl-btn" data-nudge="${k}" data-dir="${dir(-1)}" ${i === 0 ? "disabled" : ""} aria-label="Move ${FABS[k].label} ${back}" title="Move ${back}">${ARROW(back)}</button>
            <button type="button" class="cl-btn" data-nudge="${k}" data-dir="${dir(1)}" ${i === list.length - 1 ? "disabled" : ""} aria-label="Move ${FABS[k].label} ${fwd}" title="Move ${fwd}">${ARROW(fwd)}</button>
            <select class="cl-move" data-move="${k}" aria-label="Move ${FABS[k].label} to another corner">
              <option value="">Move to…</option>
              ${Object.keys(CORNERS).filter(x => x !== c).map(x => `<option value="${x}">${CORNERS[x]}</option>`).join("")}
            </select>
          </span>
        </li>`).join("")}</ol>` : `<p class="muted small corner-empty">No buttons here.</p>`}
      ${others.length ? `<select class="cl-add" data-add="${c}" aria-label="Add a button to ${CORNERS[c].toLowerCase()}">
        <option value="">+ Add a button…</option>
        ${others.map(k => `<option value="${k}">${FABS[k].label} (now ${CORNERS[cornerOf(k)].toLowerCase()})</option>`).join("")}
      </select>` : ""}
    </section>`;
  };
  const slot = c => {
    const list = screenOrder(c);
    return `<span class="slot slot-${c} ${list.length ? "filled" : ""}">${list.map(ico).join("")}</span>`;
  };
  return `
  <div class="card">
    <h2>Theme</h2>
    <form class="theme-opts" id="themeForm"><fieldset class="bare"><legend class="sr">Theme</legend>
      ${themeOpt("light", "Light", "Cream paper, wine ink")}
      ${themeOpt("dark", "Dark", "Easier on the eyes at night")}
      ${themeOpt("system", "System", `Follows your device (now ${darkQuery.matches ? "dark" : "light"})`)}
    </fieldset></form>
    <p class="muted small">Light is the default for now. Dark mode is new in this demo, so tell us if anything is hard to read.</p>
  </div>
  <div class="card">
    <h2>Button positions</h2>
    <p>On phones and small screens, choose what goes in each corner. Add any button to any corner, stack as many as you like, and use the arrows to set the order. Each list matches the screen: top to bottom in the bottom corners, left to right in the top corners.</p>
    <div class="layout-editor">
      <div class="phone-mock" aria-hidden="true">
        <div class="phone-bar"><span class="logo-seal small">${sealSVG(16, true)}</span> GuildPost</div>
        <div class="phone-lines"><i></i><i></i><i></i><i></i><i></i></div>
        ${["tl", "tr", "bl", "br"].map(slot).join("")}
      </div>
      <div class="corner-grid">
        ${["tl", "tr", "bl", "br"].map(cornerCard).join("")}
      </div>
    </div>
    <div class="form-actions"><button type="button" class="btn small" data-reset-corners>Reset to default</button></div>
    <p class="muted small">On a computer the ${isBiz() ? "plan a quest, profile and menu buttons live" : "profile and menu buttons live"} in the top bar. Accessibility and back to top keep the corners and order you set here. Top corners sit just under the top bar.</p>
  </div>
  ${typeof dashSettingsCard === "function" ? dashSettingsCard() : ""}`; // Dashboard cards (reports.js), signed in only
}
/* After a change the page redraws; put focus back on the matching control. */
function refocus(sel) { requestAnimationFrame(() => { const el = $(sel); if (el && !el.disabled) el.focus(); }); }
function bindDisplay() {
  const tf = $("#themeForm");
  if (tf) tf.addEventListener("change", e => { saveDisplay({ theme: e.target.value }); toast(`Theme: ${e.target.value === "system" ? "match my device" : e.target.value}`); });
  $$("[data-add]").forEach(s => s.addEventListener("change", () => {
    if (!s.value) return;
    const k = s.value, c = s.dataset.add;
    placeButton(k, c); toast(`${FABS[k].label} added to ${CORNERS[c].toLowerCase()}`); refocus(`[data-move="${k}"]`);
  }));
  $$("[data-move]").forEach(s => s.addEventListener("change", () => {
    if (!s.value) return;
    const k = s.dataset.move, c = s.value;
    placeButton(k, c); toast(`${FABS[k].label} moved to ${CORNERS[c].toLowerCase()}`); refocus(`[data-move="${k}"]`);
  }));
}

/* ---------- Wiring ---------- */
document.addEventListener("click", e => {
  const t = e.target.closest("[data-theme-pick],[data-nudge],[data-reset-corners]");
  if (!t) return;
  if (t.dataset.themePick) saveDisplay({ theme: t.dataset.themePick });
  else if (t.dataset.nudge) {
    const k = t.dataset.nudge, dir = +t.dataset.dir;
    nudgeButton(k, dir);
    refocus(`[data-nudge="${k}"][data-dir="${dir}"]`);
  }
  else if (t.hasAttribute("data-reset-corners")) { saveDisplay({ layout: cloneLayout(LAYOUT_DEFAULT) }); toast("Buttons back in their default corners"); }
});
darkQuery.addEventListener?.("change", () => { if (display.theme === "system") applyDisplay(); });
applyDisplay();

{
  const prevAfter = window.afterRender;
  window.afterRender = (parts, params) => { prevAfter(parts, params); applyDisplay(); if (parts[0] === "settings" && parts[1] === "display") bindDisplay(); };
}
