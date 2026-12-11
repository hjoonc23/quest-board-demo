/* ============================================================
   GuildPost demo v0.06 — campaign templates
   Save a quest as a template (or copy a past quest), then reuse it.
   Templates keep requirements, deliverables, checklist, hashtags,
   pay and terms. Dates are cleared, and the fields that usually
   change (title, deadline, slots, pay) are highlighted.
   Kept with demo activity, so they persist only with "All" storage.
   ============================================================ */

const SAMPLE_TEMPLATES = {
  b1: [{ id: "t-b1-1", name: "Weekend cave tasting (standard)", savedAt: "2026-11-02T17:00:00Z", quest: {
    title: "Weekend Cave Tasting", category: "wine", alcohol: true, tier: "C", tierReason: "", openToRising: true,
    platforms: [{ p: "instagram", min: 3000 }], platformMode: "all", minEngagement: 40, niches: ["wine", "lifestyle"], otherNiche: "",
    deliverables: ["1 Instagram Reel (30–60s) of the cave tasting", "3 story frames on visit day"],
    checklist: ["Show the cave entrance and tasting flight", "Say the winery name in the first 5 seconds", "#ad or Paid Partnership label", "No drinking while driving or near minors shown"],
    revisions: 2, deadline: { type: "days", days: 21 }, slots: 3, usage: "repost90", liveDays: 90, ongoing: false,
    pay: { model: "both", base: 300, bonus: { kind: "Wine club sign-ups (unique code)", perUnit: 25, cap: 250 } },
    loot: { item: "Private tasting for two + cave tour", value: 120 },
    customTerms: "Visits by appointment Thursday–Sunday, 11am–4pm. Please book through the quest workroom.",
    tags: { hashtagMode: "both", hashtags: ["#BrambleguardCellars", "#SonomaValley"], tagBusiness: true, handle: "@brambleguardcellars" }
  } }]
};
const templates = store.init("templates", clone(SAMPLE_TEMPLATES));
const saveTemplates = () => store.set("templates", templates);
const myTemplates = () => (templates[viewAs.id] = templates[viewAs.id] || []);
const templateById = id => isBiz() ? myTemplates().find(t => t.id === id) : null;

/* The Plans page lists quest templates under Pro. The demo leaves them open to every plan and says so. */
const planNote = () => (findBiz(viewAs.id) || {}).plan === "Plus" ? " Plans lists templates as a Pro feature; the demo opens them to every plan." : "";

/* Copy a quest's reusable parts. A fixed deadline date is cleared so it must be picked again. */
function clearDates(q) {
  const keep = clone(q);
  ["id", "businessId", "status", "applicants", "qa", "hoursAgo", "scheduledAt"].forEach(k => delete keep[k]);
  if (keep.deadline && keep.deadline.type === "date") keep.deadline = { type: "date", date: "" };
  return keep;
}

function saveTemplate(q) {
  const list = myTemplates();
  const base = q.title.replace(/\s+\(template\)$/, "");
  const same = list.find(t => t.name === base);
  const entry = { id: same ? same.id : "t" + Date.now(), name: base, savedAt: new Date().toISOString(), quest: clearDates(q) };
  if (same) Object.assign(same, entry); else list.push(entry);
  saveTemplates();
  toast(same ? `Template "${base}" updated` : `Saved as template "${base}"`);
}

/* Shown at the top of "Plan a quest". */
function templatePicker(tpl, copyOf) {
  const list = myTemplates();
  const past = quests.filter(q => q.businessId === viewAs.id);
  if (tpl || copyOf) return `
    <div class="card notice-soft template-note">
      <p><b>${tpl ? `Started from your template "${esc(tpl.name)}"` : `Copied from "${esc(copyOf.title)}"`}.</b> Check the highlighted fields before posting: title, deadline, slots and pay. Dates were cleared.</p>
      <a class="btn small" href="#/plan">Start blank instead</a>
    </div>`;
  if (!list.length && !past.length) return "";
  return `
    <form class="card template-pick" id="templatePick" onsubmit="return false">
      <div><h2>Start from a template ${info("templates")}</h2>
      <p class="muted small">Reuse a saved setup and change only what's new: dates, deadline, pay and slots.${planNote()}</p></div>
      <div class="template-row">
        <label><span class="sr">Template or past quest</span><select name="src">
          ${list.length ? `<optgroup label="Templates">${list.map(t => `<option value="tpl=${esc(t.id)}">${esc(t.name)}</option>`).join("")}</optgroup>` : ""}
          ${past.length ? `<optgroup label="Copy a past quest">${past.map(q => `<option value="from=${esc(q.id)}">${esc(q.title)}</option>`).join("")}</optgroup>` : ""}
        </select></label>
        <button type="button" class="btn" data-use-template>Use</button>
      </div>
    </form>`;
}

/* "Templates" on your business page. */
function templatesSection(bizId) {
  if (!isBiz() || viewAs.id !== bizId) return "";
  const list = myTemplates();
  return `
    <h2 class="section-title">Templates ${info("templates")}</h2>
    <div class="card">
      ${list.length ? `<ul class="template-list">${list.map(t => `
        <li><div><b>${esc(t.name)}</b><small class="muted">Saved ${fmtDate(t.savedAt)} · ${tierBadge(t.quest.tier)} · ${paySummary(t.quest)} · ${t.quest.slots} slot${t.quest.slots === 1 ? "" : "s"}</small></div>
          <span class="template-actions"><a class="btn small primary" href="#/plan?tpl=${esc(t.id)}">Use</a><button type="button" class="btn small" data-del-template="${esc(t.id)}">Delete</button></span></li>`).join("")}</ul>`
        : `<p class="muted">No templates yet. On "Plan a quest", choose <b>Save as template</b>.</p>`}
      <p class="muted small">Templates are private to your business.${planNote()}</p>
    </div>`;
}

document.addEventListener("click", e => {
  const use = e.target.closest("[data-use-template]");
  if (use) { const v = $("#templatePick select").value; location.hash = "#/plan?" + v; return; }
  const del = e.target.closest("[data-del-template]");
  if (del) {
    const list = myTemplates(), i = list.findIndex(t => t.id === del.dataset.delTemplate);
    if (i < 0) return;
    const [gone] = list.splice(i, 1);
    saveTemplates(); toast(`Deleted "${gone.name}"`); render(true);
  }
});
