/* ============================================================
   GuildPost demo v0.07 — dashboards and financial reports (PROPOSAL)
   Joon hasn't approved the report list or the dashboard layout yet.

   Two pages for a Merchant or an Adventurer:
     #/dashboard  a short summary, one card per report, that each person can
                  arrange (pick what to see, in what order). The future home page.
     #/reports    the full reports, one per tab:
     Business: spend summary, funds held and committed, cost per quest
     Creator:  earnings summary, payout status, year-end tax summary
   A shared filter row (period, comparison, filter by) drives the summary
   and cost reports; the "as of today" snapshots ignore it. Exports: a
   printable PDF report and a CSV of the payments behind it.

   Every figure comes from one shared, fictional sample history plus any
   quests moved along in the workroom, so both sides always agree.
   ============================================================ */

/* ---------- Assumptions the demo makes (all to be decided) ---------- */
const BONUS_WINDOW_DAYS = 60;   // how long bonus results are tracked after approval
const PAYOUT_DELAY_DAYS = 3;    // approval → base pay released
const KILL_FEE_SHARE = 0.3;     // matches INFO.killfee
const HISTORY_MONTHS = 36;      // enough for "last year vs the year before"

/* IRS information-return thresholds, by tax year (payments made in that year).
   1099-NEC: $600 through 2025; $2,000 for 2026; $2,100 for 2027 (One Big Beautiful Bill Act).
   1099-K: more than $20,000 AND more than 200 transactions (reinstated retroactively). */
const TAX_THRESHOLDS = {
  2024: { nec: 600, k: "more than $20,000 and more than 200 transactions" },
  2025: { nec: 600, k: "more than $20,000 and more than 200 transactions" },
  2026: { nec: 2000, k: "more than $20,000 and more than 200 transactions" },
  2027: { nec: 2100, k: "more than $20,000 and more than 200 transactions" }
};

Object.assign(INFO, {
  held: "Money you've paid into GuildPost that hasn't gone to a creator yet. Base pay is released when you approve the work; a bonus cap stays held until its tracking window ends, and anything not earned comes back to you.",
  costPerPiece: "Cash paid (base, bonuses and kill fees) divided by the pieces you can use. Work rejected with a kill fee stays with the creator, so it adds cost but no pieces.",
  productCredit: "Products, experiences or store credit at retail value. It isn't cash, but it counts as the creator's taxable income.",
  payoutStages: "Held: the business has paid, and the work is in progress. Approved: the work is approved and your payout is on its way. Bonus tracking: results are still being counted; the final amount is paid when the window ends.",
  taxForms: "Which form you receive, and from whom, depends on how payments are routed. That's still being decided for GuildPost. Income is taxable whether or not a form arrives.",
  funded: "What you've paid into GuildPost to fund quests: base pay plus any bonus cap, charged when you fund. This is what shows on your bank or card statement. Released to creators is what has since gone to them; the rest is held or comes back to you.",
  accounting: "Proposed. Exports cover your whole account for the period you pick; Compare and Filter by don't apply. Plan and processing fees aren't included because prices haven't been set. Have your accountant confirm how to record these before you rely on them.",
  compare: "Previous period: the same length of time just before. Same period last year: the same dates a year earlier. Periods that end today compare the same number of days, so a partial year never looks like a drop."
});
Object.assign(INFO_LABEL, {
  held: "About funds held", costPerPiece: "About cost per piece", productCredit: "About product credit",
  payoutStages: "About payout stages", taxForms: "About tax forms", compare: "About comparisons",
  funded: "About funded", accounting: "About accounting exports"
});

/* ---------- Sample history ---------- */
const SAMPLE_PROFILE = {
  b1: { tiers: { C: 3, D: 1, B: 1 }, perMonth: 1.6, titles: ["Harvest Crush Reel", "Barrel Room Tour", "Wine Club Pickup Day", "Zinfandel Block Walk", "Holiday Gift Box Story", "Cave Tasting Reel"] },
  b2: { tiers: { A: 3, B: 1, S: 1 }, perMonth: 2.2, titles: ["Sunset Terrace Story", "Library Wine Release", "Estate Harvest Film", "Wine Club Weekend", "Winter Fireside Tasting"] },
  b3: { tiers: { D: 3, C: 1 }, perMonth: 1, titles: ["Wood-Fired Brunch Feature", "Seasonal Menu Launch", "Chef's Counter Night", "Farm Box Supper"] },
  b4: { tiers: { B: 2, C: 1 }, perMonth: 1.2, titles: ["Garden Breakfast Morning", "Hot Springs Weekend Stay", "Fall Foliage Getaway"] },
  b5: { tiers: { D: 1 }, perMonth: 0.7, titles: ["Olive Harvest Tasting", "New Oil Release", "Tasting Bar Visit"] },
  b6: { tiers: { C: 2, D: 1 }, perMonth: 0.7, titles: ["Vineyard E-Bike Tour", "Back Roads Sunset Ride"] },
  b7: { tiers: { C: 2, D: 1 }, perMonth: 1.1, titles: ["Mud Bath Morning", "Mineral Pool Evening", "Bathhouse History Tour"] }
};

const DAY = 864e5;
const addDays = (d, n) => new Date(d.getTime() + n * DAY);
const dayStart = d => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const daysBetween = (a, b) => Math.round((dayStart(b) - dayStart(a)) / DAY); // whole days, safe across daylight saving
const round5 = n => Math.round(n / 5) * 5;
const pick = (weights, r) => {
  const entries = Object.entries(weights), total = entries.reduce((s, [, w]) => s + w, 0);
  let x = r * total;
  for (const [k, w] of entries) { if ((x -= w) <= 0) return k; }
  return entries[entries.length - 1][0];
};

/* Builds every past engagement (one creator on one quest) for every business.
   Deterministic: the same records on every load, dated relative to today.
   Fills from the newest month back, so creators with few quests show up recently. */
function buildHistory(now) {
  let seed = 20261;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const used = {}, rows = [];
  for (let back = 0; back < HISTORY_MONTHS; back++) {
    const monthStart = new Date(now.getFullYear(), now.getMonth() - back, 1);
    BUSINESSES.forEach(b => {
      const prof = SAMPLE_PROFILE[b.id];
      if (!prof) return;
      const count = Math.floor(prof.perMonth + rand());
      for (let k = 0; k < count; k++) {
        const tier = pick(prof.tiers, rand());
        const posted = addDays(monthStart, Math.floor(rand() * 26));
        const quest = {
          key: `${b.id}-${back}-${k}`, businessId: b.id, title: prof.titles[Math.floor(rand() * prof.titles.length)], tier,
          base: round5(PAY_FLOOR[tier] * (1 + rand() * 0.8)), pieces: 1 + Math.floor(rand() * 3), revisions: 1 + Math.floor(rand() * 2),
          bonus: b.plan !== "Plus" && rand() < 0.4 ? { perUnit: round5(10 + rand() * 30), cap: round5(PAY_FLOOR[tier] * (0.5 + rand())) } : null,
          loot: rand() < 0.55 ? round5(40 + rand() * PAY_FLOOR[tier] * 0.6) : 0
        };
        const slots = 1 + Math.floor(rand() * 3);
        for (let s = 0; s < slots; s++) {
          const funded = addDays(posted, 2 + Math.floor(rand() * 5));
          if (funded > now) continue;
          // Featured creators take quests at tiers they've worked, up to their quest count;
          // newer creators only appear in recent months. Everyone else is from the wider pool.
          // Uses the starting data, not live progress, so paying a quest never reshuffles the history.
          const eligible = FEATURED_CREATORS.filter(c =>
            (c.tierCounts || {})[tier] && (used[c.id] || 0) < c.questsDone && back < (c.questsDone < HISTORY_MONTHS ? c.questsDone : 999) &&
            (b.category !== "wine" || c.age21) && !rows.some(r => r.quest.key === quest.key && r.creatorId === c.id));
          const c = eligible.length && rand() < 0.55 ? eligible[Math.floor(rand() * eligible.length)] : null;
          if (c) used[c.id] = (used[c.id] || 0) + 1;
          const approved = addDays(funded, 8 + Math.floor(rand() * 18));
          const killed = quest.revisions > 1 && rand() < 0.05;
          const units = quest.bonus ? Math.floor(rand() * (quest.bonus.cap / quest.bonus.perUnit + 1)) : 0;
          rows.push({
            quest, creatorId: c ? c.id : null, funded, approved, killed,
            paid: addDays(approved, PAYOUT_DELAY_DAYS), lootDate: addDays(funded, 5 + Math.floor(rand() * 6)),
            bonusEnds: addDays(approved, BONUS_WINDOW_DAYS),
            bonusEarned: quest.bonus ? Math.min(quest.bonus.cap, units * quest.bonus.perUnit) : 0,
            revisionsUsed: killed ? quest.revisions : Math.floor(rand() * (quest.revisions + 1))
          });
        }
      }
    });
  }
  return rows;
}

/* Quests moved along in the workroom join the history, dated today. */
function workroomRows(now) {
  return Object.entries(trackers).map(([key, t]) => {
    const [qid, cid] = key.split(":"), q = findQuest(qid);
    if (!q || t.step < 2) return null; // not funded yet: no money has moved
    const quest = {
      key: "live-" + qid, businessId: q.businessId, title: q.title, tier: q.tier, base: q.pay.base || 0,
      pieces: q.deliverables.length, revisions: q.revisions, bonus: q.pay.bonus ? { perUnit: q.pay.bonus.perUnit, cap: q.pay.bonus.cap } : null,
      loot: q.loot ? q.loot.value : 0, live: true
    };
    const far = addDays(now, 3650);
    const approved = t.killed || t.step >= 4 ? now : far;
    return {
      quest, creatorId: cid, funded: now, approved, killed: !!t.killed,
      paid: t.step >= 6 ? now : t.killed ? now : approved === far ? far : addDays(now, PAYOUT_DELAY_DAYS),
      lootDate: now, bonusEnds: approved === far ? far : addDays(approved, BONUS_WINDOW_DAYS),
      bonusEarned: 0, revisionsUsed: t.revisionsUsed || 0, fromWorkroom: true
    };
  }).filter(Boolean);
}

let historyCache = null;
function ledger() {
  const now = new Date();
  if (!historyCache || historyCache.day !== now.toDateString()) historyCache = { day: now.toDateString(), rows: buildHistory(now) };
  return historyCache.rows.concat(workroomRows(now));
}
const historyStart = now => new Date(now.getFullYear(), now.getMonth() - HISTORY_MONTHS + 1, 1);

/* Money movements from one engagement, on the dates they happen. */
function moves(r, now) {
  const m = [], base = r.quest.base, cap = r.quest.bonus ? r.quest.bonus.cap : 0;
  if (r.killed) {
    if (r.approved <= now) {
      const fee = Math.round(base * KILL_FEE_SHARE);
      m.push({ date: r.approved, kind: "killFee", amount: fee });
      m.push({ date: r.approved, kind: "refund", amount: base - fee + cap });
    }
  } else {
    if (r.paid <= now) m.push({ date: r.paid, kind: "base", amount: base });
    if (cap && r.bonusEnds <= now) {
      if (r.bonusEarned) m.push({ date: r.bonusEnds, kind: "bonus", amount: r.bonusEarned });
      if (cap - r.bonusEarned) m.push({ date: r.bonusEnds, kind: "refund", amount: cap - r.bonusEarned });
    }
  }
  if (r.quest.loot && r.lootDate <= now) m.push({ date: r.lootDate, kind: "loot", amount: r.quest.loot });
  return m;
}

/* Where each engagement stands today. */
function stageOf(r, now) {
  if (r.killed) return r.approved <= now ? "killed" : "progress";
  if (r.approved > now) return "progress";
  if (r.paid > now) return "approved";
  if (r.quest.bonus && r.bonusEnds > now) return "tracking";
  return "done";
}
/* Bonus earned so far while the window is open (the demo counts results evenly over the window). */
function bonusSoFar(r, now) {
  if (!r.quest.bonus || r.killed || r.approved > now) return 0;
  const share = Math.min(1, (now - r.approved) / (r.bonusEnds - r.approved));
  return Math.floor((r.bonusEarned * share) / r.quest.bonus.perUnit) * r.quest.bonus.perUnit;
}

/* ---------- Periods and comparisons ---------- */
const PERIODS = {
  mtd: "Month to date", lastmonth: "Last month", qtd: "Quarter to date", ytd: "Year to date",
  last3: "Last 3 months", last6: "Last 6 months", last12: "Last 12 months", lastyear: "Last year"
};
const COMPARES = { none: "No comparison", prev: "Previous period", yoy: "Same period last year" };
const monthEnd = (y, m) => new Date(y, m + 1, 0, 23, 59, 59, 999);
/* The same calendar day k months away; the 31st becomes the shorter month's last day. */
function shiftMonths(d, k) {
  const y = d.getFullYear(), m = d.getMonth() + k, last = new Date(y, m + 1, 0).getDate();
  return new Date(y, m, Math.min(d.getDate(), last), d.getHours(), d.getMinutes(), d.getSeconds(), d.getMilliseconds());
}
/* span = how many months "previous period" steps back; toDate = the period ends today.
   "Last 3/6/12 months" are whole finished months, so they compare cleanly. */
function periodRange(p, now) {
  const y = now.getFullYear(), m = now.getMonth(), q = m - (m % 3);
  if (p === "mtd") return { start: new Date(y, m, 1), end: now, span: 1, toDate: true };
  if (p === "lastmonth") return { start: new Date(y, m - 1, 1), end: monthEnd(y, m - 1), span: 1 };
  if (p === "qtd") return { start: new Date(y, q, 1), end: now, span: 3, toDate: true };
  if (/^last(3|6|12)$/.test(p)) { const n = +p.slice(4); return { start: new Date(y, m - n, 1), end: monthEnd(y, m - 1), span: n }; }
  if (p === "lastyear") return { start: new Date(y - 1, 0, 1), end: monthEnd(y - 1, 11), span: 12 };
  return { start: new Date(y, 0, 1), end: now, span: 12, toDate: true }; // ytd
}
/* The comparison window: same elapsed days for to-date periods, whole months otherwise. */
function compareRange(rg, mode) {
  if (mode !== "prev" && mode !== "yoy") return null;
  const k = mode === "prev" ? rg.span : 12;
  const start = shiftMonths(rg.start, -k);
  const end = rg.toDate ? shiftMonths(rg.end, -k) : monthEnd(rg.start.getFullYear(), rg.start.getMonth() - k + rg.span - 1);
  return { start, end, k };
}
function rangeLabel(r) {
  const sameYear = r.start.getFullYear() === r.end.getFullYear();
  const a = r.start.toLocaleDateString("en-US", sameYear ? { month: "short", day: "numeric" } : { month: "short", day: "numeric", year: "numeric" });
  return `${a}–${r.end.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}`;
}
const inRange = (d, rg) => d >= rg.start && d <= rg.end;

function sumMoves(rows, rg, now) {
  const t = { base: 0, bonus: 0, killFee: 0, loot: 0, refund: 0 };
  if (!rg) return null;
  rows.forEach(r => moves(r, now).forEach(m => { if (inRange(m.date, rg)) t[m.kind] += m.amount; }));
  t.cash = t.base + t.bonus + t.killFee;
  return t;
}
/* Funding: base pay plus any bonus cap, charged to the business when it funds a quest.
   Every funded dollar later goes to the creator or back to the business. */
const fundAmount = r => r.quest.base + (r.quest.bonus ? r.quest.bonus.cap : 0);
const fundedIn = (rows, rg, now) => rg ? rows.reduce((s, r) => s + (r.funded <= now && inRange(r.funded, rg) ? fundAmount(r) : 0), 0) : null;

/* Calendar months inside a range, each clipped to the range. */
function monthsIn(rg) {
  const out = [];
  for (let d = new Date(rg.start.getFullYear(), rg.start.getMonth(), 1); d <= rg.end; d = new Date(d.getFullYear(), d.getMonth() + 1, 1)) {
    const end = monthEnd(d.getFullYear(), d.getMonth());
    out.push({ start: d < rg.start ? rg.start : d, end: end > rg.end ? rg.end : end, month: d });
  }
  return out;
}

/* ---------- "Filter by" ---------- */
function byOptions(rows, side) {
  if (side === "business") {
    const tiers = [...new Set(rows.map(r => r.quest.tier))].sort((a, z) => TIERS.indexOf(a) - TIERS.indexOf(z));
    const cs = [...new Set(rows.map(r => r.creatorId).filter(Boolean))].map(id => creator(id)).sort((a, z) => a.name.localeCompare(z.name));
    return [["Tier", tiers.map(t => [`tier:${t}`, `Tier ${t} quests`])],
      ["Creator", cs.map(c => [`creator:${c.id}`, c.name]).concat(rows.some(r => !r.creatorId) ? [["creator:other", "Other creators"]] : [])]];
  }
  const bs = [...new Set(rows.map(r => r.quest.businessId))].map(findBiz).sort((a, z) => a.name.localeCompare(z.name));
  return [["Business", bs.map(b => [`biz:${b.id}`, b.name])]];
}
function applyBy(rows, by) {
  const [kind, val] = (by || "").split(":");
  if (kind === "tier") return rows.filter(r => r.quest.tier === val);
  if (kind === "creator") return rows.filter(r => val === "other" ? !r.creatorId : r.creatorId === val);
  if (kind === "biz") return rows.filter(r => r.quest.businessId === val);
  return rows;
}
function byLabel(rows, side, by) {
  for (const [, opts] of byOptions(rows, side)) for (const [v, l] of opts) if (v === by) return l;
  return "";
}

/* Reads the filter row's choices from the address, with safe defaults. */
function dashState(params, rows, side) {
  const now = new Date();
  const period = PERIODS[params.get("period")] ? params.get("period") : "ytd";
  const compare = COMPARES[params.get("compare")] ? params.get("compare") : "none";
  let by = params.get("by") || "";
  if (by && !byLabel(rows, side, by)) by = "";
  const rg = periodRange(period, now), cmp = compareRange(rg, compare);
  const hs = historyStart(now);
  return { now, period, compare, by, rg, cmp, side, rows: applyBy(rows, by), allRows: rows,
    cmpShort: cmp && cmp.start < hs ? `The sample history starts in ${hs.toLocaleDateString("en-US", { month: "long", year: "numeric" })}, so this comparison is incomplete.` : "" };
}

/* ---------- Small view helpers ---------- */
const creatorLink = r => r.creatorId ? `<a href="#/creator/${r.creatorId}">${esc(creator(r.creatorId).name)}</a>` : `<span class="muted">Another creator</span>`;
const bizLink = id => `<a href="#/business/${id}">${esc(findBiz(id).name)}</a>`;
const questName = r => `${esc(r.quest.title)} ${tierBadge(r.quest.tier)}${r.fromWorkroom ? ` <span class="pill">From your workroom</span>` : ""}`;
const shortDate = d => d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

/* Change versus the comparison. upGood: true when a rise is good news (creator earnings);
   spend and kill fees stay neutral. The sign and words carry the meaning, not color alone. */
function changeText(cur, prev) {
  const d = cur - prev;
  if (d === 0) return { d, txt: "No change" };
  const sign = d > 0 ? "+" : "−";
  const pct = prev ? ` (${sign}${Math.abs(Math.round((d / prev) * 100))}%)` : " (new)";
  return { d, txt: `${sign}${money(Math.abs(d))}${pct}` };
}
function deltaLine(cur, prev, st, upGood) {
  if (prev == null) return "";
  const { d, txt } = changeText(cur, prev);
  const cls = d === 0 || upGood == null ? "flat" : (d > 0) === upGood ? "good" : "bad";
  return `<span class="dash-delta ${cls}"><span aria-hidden="true">${d > 0 ? "▲ " : d < 0 ? "▼ " : ""}</span>${txt} <span class="dash-vs">vs ${COMPARES[st.compare].toLowerCase()}<span class="sr-only"> (${rangeLabel(st.cmp)})</span></span></span>`;
}
const tile = (label, value, extra = "") => `<div class="stat dash-stat"><small>${label}</small><b>${money(value)}</b>${extra}</div>`;
const sumTile = (label, key, t, p, st, upGood) => tile(label, t[key], p ? deltaLine(t[key], p[key], st, upGood) : "");
const prevNote = (p, key) => p ? ` <span class="muted">(${money(p[key])} in the comparison)</span>` : "";

/* The shared filter row. It drives the summary and cost reports; on the other tabs only the export buttons show. */
function filterRow(st, appliesTo, on = true) {
  const sel = (name, label, opts, value, extra = "") => `<label class="dash-field"><span>${label}${extra}</span><select data-dash-param="${name}">${opts}</select></label>`;
  const opt = (v, l, cur) => `<option value="${esc(v)}" ${v === cur ? "selected" : ""}>${esc(l)}</option>`;
  const byOpts = `<option value="">${st.side === "business" ? "All quests" : "All businesses"}</option>` +
    byOptions(st.allRows, st.side).map(([g, list]) => list.length ? `<optgroup label="${g}">${list.map(([v, l]) => opt(v, l, st.by)).join("")}</optgroup>` : "").join("");
  return `
  <div class="dash-filters${on ? "" : " snap"}" role="group" aria-labelledby="dash-filters-h">
    <h2 class="sr-only" id="dash-filters-h">Report filters and export</h2>
    ${sel("period", "Period", Object.entries(PERIODS).map(([v, l]) => opt(v, l, st.period)).join(""), st.period)}
    ${sel("compare", "Compare with", Object.entries(COMPARES).map(([v, l]) => opt(v, l, st.compare)).join(""), st.compare)}
    ${sel("by", "Filter by", byOpts, st.by)}
    <div class="dash-export" role="group" aria-label="Export">
      <button type="button" class="btn small" data-dash-print>Report (PDF)</button>
      <button type="button" class="btn small" data-dash-csv>Data (CSV)</button>
      ${st.side === "business" ? `<button type="button" class="btn small" aria-expanded="false" aria-controls="dash-acct" data-dash-acct>For accounting</button>` : ""}
    </div>
    <p class="dash-applies small muted">${rangeLabel(st.rg)}${st.cmp ? `, compared with ${rangeLabel(st.cmp)}` : ""}${st.by ? `. ${esc(byLabel(st.allRows, st.side, st.by))} only` : ""}. Applies to ${appliesTo}. ${info("compare")}</p>
    ${st.cmpShort ? `<p class="small notice-soft dash-short">${st.cmpShort}</p>` : ""}
    ${st.side === "business" ? acctPanel(st) : ""}
  </div>`;
}

/* Accounting exports (proposal): a full transactions file, and a QuickBooks Online upload file. */
function acctPanel(st) {
  return `<div class="dash-acct" id="dash-acct" hidden>
    <h3>Bring this into your accounting software ${info("accounting")}</h3>
    <p class="small muted">${PERIODS[st.period]}, ${rangeLabel(st.rg)}, whole account.</p>
    <div class="dash-acct-btns">
      <button type="button" class="btn small" data-acct-csv="full">Transactions (CSV)</button>
      <button type="button" class="btn small" data-acct-csv="qbo">QuickBooks Online (CSV)</button>
    </div>
    <details class="dash-acct-how small">
      <summary>How to set this up</summary>
      <p class="notice-soft"><b>Proposed setup.</b> A common way to handle a platform balance; have your accountant confirm it for your business.</p>
      <ol>
        <li>In your accounting software, add an account called "GuildPost balance". In QuickBooks Online it's usually set up like a bank account.</li>
        <li>Download the QuickBooks Online file and upload it into that account. It uses QuickBooks' three-column layout: Date, Description, Amount.</li>
        <li><b>Funding</b> lines (plus) match the charges on your bank or card statement. Record them as transfers from that account, so they aren't counted twice.</li>
        <li><b>Released</b> lines (minus) are your costs: base pay, bonuses and kill fees. Your accountant picks the category; the Transactions file suggests one.</li>
        <li><b>Returned to you</b> lines (minus) are transfers back to your bank or card.</li>
        <li>Product credit isn't cash, so it's only in the Transactions file. Your accountant can record it at what it cost you.</li>
      </ol>
      <p>The GuildPost balance in your books should match <b>Held now</b> on the Funds held tab. Every line has a transaction ID, so a line already entered is easy to spot.</p>
    </details>
  </div>`;
}

/* One entry per money movement, from the business's side: + into the GuildPost balance, − out of it. */
const txId = (r, kind) => { // stable ID from the engagement and the kind of movement
  let h = 2166136261; for (const ch of `${r.quest.key}|${r.creatorId || ""}|${r.funded.getTime()}|${r.approved.getTime()}|${kind}`) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return "TX-" + (h >>> 0).toString(36).toUpperCase().padStart(7, "0");
};
const ACCT_KIND = { fund: "Funding", base: "Base pay released", bonus: "Bonus released", killFee: "Kill fee released", refund: "Returned to you", loot: "Product credit (not cash)" };
const ACCT_CAT = { fund: "Transfer from your bank or card", base: "Advertising & marketing", bonus: "Advertising & marketing", killFee: "Advertising & marketing", refund: "Transfer to your bank or card", loot: "Advertising & marketing (at your cost)" };
function acctEntries(rows, now) {
  const out = [];
  rows.forEach(r => {
    if (r.funded <= now) out.push({ r, kind: "fund", date: r.funded, amount: fundAmount(r) });
    moves(r, now).forEach(m => out.push({ r, kind: m.kind, date: m.date, amount: m.kind === "loot" ? 0 : -m.amount, retail: m.kind === "loot" ? m.amount : 0 }));
  });
  return out.sort((a, z) => a.date - z.date || (a.kind === "fund" ? -1 : 1));
}
const acctDesc = e => `${ACCT_KIND[e.kind]}: ${e.r.quest.title} (${e.r.creatorId ? creator(e.r.creatorId).name : "Another creator"})`;
const isoDay = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const usDay = d => `${String(d.getMonth() + 1).padStart(2, "0")}/${String(d.getDate()).padStart(2, "0")}/${d.getFullYear()}`;
const dollars = n => n.toFixed(2);

function acctCsv(st, kind) {
  const all = acctEntries(st.allRows, st.now), inP = all.filter(e => inRange(e.date, st.rg));
  if (kind === "qbo") // QuickBooks Online's three-column layout; nothing else may be in the file
    return [["Date", "Description", "Amount"], ...inP.filter(e => e.kind !== "loot").map(e => [usDay(e.date), `${acctDesc(e)} ${txId(e.r, e.kind)}`, dollars(e.amount)])].map(csvLine).join("\r\n");
  const opening = all.filter(e => e.date < st.rg.start).reduce((s, e) => s + e.amount, 0);
  const closing = opening + inP.reduce((s, e) => s + e.amount, 0);
  const L = [["GuildPost demo transactions: sample data, fictional, not a real record"],
    ["Account", findBiz(viewAs.id).name], ["Period", `${PERIODS[st.period]} (${rangeLabel(st.rg)})`],
    ["Opening GuildPost balance (USD)", dollars(opening)], ["Closing GuildPost balance (USD)", dollars(closing)],
    ["Plan and processing fees", "Prices not set; not included"], [],
    ["Date", "Transaction ID", "Type", "Description", "Quest", "Creator", "Amount (USD, + into GuildPost balance, - out)", "Non-cash retail value (USD)", "Status", "Statement", "Suggested category"]];
  inP.forEach(e => L.push([isoDay(e.date), txId(e.r, e.kind), ACCT_KIND[e.kind], acctDesc(e), e.r.quest.title,
    e.r.creatorId ? creator(e.r.creatorId).name : "Another creator", dollars(e.amount), e.retail ? dollars(e.retail) : "",
    "Completed", `ST-${isoDay(e.date).slice(0, 7)}`, ACCT_CAT[e.kind]]));
  return L.map(csvLine).join("\r\n");
}

/* Header and footnotes that only appear in the printed (PDF) report. */
function printHead(st, who) {
  return `<div class="print-only dash-print-head">
    <p><b>GuildPost demo · Report</b> · ${esc(who)}</p>
    <p>Period: ${PERIODS[st.period]} (${rangeLabel(st.rg)})${st.cmp ? ` · Compared with: ${COMPARES[st.compare].toLowerCase()} (${rangeLabel(st.cmp)})` : ""}${st.by ? ` · Filter: ${esc(byLabel(st.allRows, st.side, st.by))}` : ""}</p>
    <p>Made ${shortDate(st.now)} · Sample data, fictional · Proposed reports, not yet approved</p>
  </div>`;
}
const printFoot = `<div class="print-only dash-print-foot small">
  <p>Notes: all amounts are fictional demo data. Plan and service fees haven't been set and aren't included. Demo assumptions, not decided: bonus results are tracked for ${BONUS_WINDOW_DAYS} days after approval; base pay is released ${PAYOUT_DELAY_DAYS} days after approval; the kill fee is ${KILL_FEE_SHARE * 100}% of base pay. Drafts approve automatically after 5 days without a reply.</p>
</div>`;

/* ---------- Charts ---------- */
/* Monthly columns: one series, one color, no legend. Each column is focusable and
   shows its value on hover or focus; a table view follows. */
function columnChart(st, kinds, title) {
  const months = monthsIn(st.rg).map(mo => {
    const t = sumMoves(st.rows, mo, st.now);
    return { ...mo, value: kinds.reduce((s, k) => s + t[k], 0), current: mo.end >= dayStart(st.now) && st.rg.toDate };
  });
  const max = Math.max(...months.map(m => m.value), 1), nice = Math.ceil(max / 500) * 500;
  const lbl = m => m.month.toLocaleDateString("en-US", { month: "long", year: "numeric" }) + (m.current ? " (so far)" : "");
  return `
  <figure class="dash-chart">
    <figcaption>${title}, by month</figcaption>
    <div class="dash-plot" style="--cols:${months.length}" role="list" aria-label="${esc(title)}, by month">
      <span class="dash-gridlabel" aria-hidden="true">${money(nice)}</span>
      ${months.map(m => `
        <div class="dash-col" role="listitem" tabindex="0" aria-label="${lbl(m)}: ${money(m.value)}">
          <span class="dash-bar" style="height:${(m.value / nice) * 100}%"></span>
          <span class="dash-tip" aria-hidden="true">${lbl(m)}<b>${money(m.value)}</b></span>
          <span class="dash-month" aria-hidden="true">${m.month.toLocaleDateString("en-US", { month: "short" })}</span>
        </div>`).join("")}
    </div>
    ${monthTable(st, kinds, title)}
  </figure>`;
}

/* Running total by day, for the period and (optionally) the comparison, aligned by day number. */
function runningTotal(rows, rg, now, kinds) {
  const end = rg.end > now ? now : rg.end;
  const n = Math.max(1, daysBetween(rg.start, end) + 1), arr = new Array(n).fill(0);
  rows.forEach(r => moves(r, now).forEach(m => {
    if (!kinds.includes(m.kind) || !inRange(m.date, rg)) return;
    const i = daysBetween(rg.start, m.date);
    if (i >= 0 && i < n) arr[i] += m.amount;
  }));
  for (let i = 1; i < n; i++) arr[i] += arr[i - 1];
  return arr;
}
/* Two lines on one money scale: this period solid wine, the comparison dashed gray.
   Both are named in a legend and at their line ends; hover, touch or arrow keys show values. */
function lineChart(st, kinds, title) {
  const cur = runningTotal(st.rows, st.rg, st.now, kinds);
  const cmp = st.cmp ? runningTotal(st.rows, st.cmp, st.now, kinds) : null;
  const n = Math.max(cur.length, cmp ? cmp.length : 0);
  const max = Math.max(1, cur[cur.length - 1], cmp ? cmp[cmp.length - 1] : 0), nice = Math.ceil(max / 500) * 500;
  const W = 1000, H = 260, x = i => n > 1 ? (i / (n - 1)) * W : 0, y = v => H - (v / nice) * H;
  const path = a => a.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join("");
  const curName = rangeLabel(st.rg), cmpName = st.cmp ? rangeLabel(st.cmp) : "";
  // End labels, nudged apart when the two lines finish close together.
  let yc = (y(cur[cur.length - 1]) / H) * 100, yp = cmp ? (y(cmp[cmp.length - 1]) / H) * 100 : 0;
  if (cmp && Math.abs(yc - yp) < 12) { const mid = (yc + yp) / 2, up = yc <= yp ? -6 : 6; yc = mid + up; yp = mid - up; }
  const data = { start: +st.rg.start, cstart: st.cmp ? +st.cmp.start : 0, cur, cmp, curName, cmpName };
  return `
  <figure class="dash-chart dash-line" data-series='${esc(JSON.stringify(data))}'>
    <figcaption>${title}, running total</figcaption>
    <ul class="dash-legend">
      <li><span class="key solid" aria-hidden="true"></span>${curName}: <b>${money(cur[cur.length - 1])}</b></li>
      ${cmp ? `<li><span class="key dashed" aria-hidden="true"></span>${cmpName}: <b>${money(cmp[cmp.length - 1])}</b></li>` : ""}
    </ul>
    <div class="dash-lineplot" tabindex="0" role="img" aria-label="${esc(`${title}, running total. ${curName}: ${money(cur[cur.length - 1])}${cmp ? `. ${cmpName}: ${money(cmp[cmp.length - 1])}` : ""}. Use the left and right arrow keys to read each day.`)}">
      <span class="dash-gridlabel" aria-hidden="true">${money(nice)}</span>
      <div class="dash-lineinner">
      <svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true" focusable="false">
        ${cmp ? `<path class="ln cmp" d="${path(cmp)}"/>` : ""}
        <path class="ln cur" d="${path(cur)}"/>
      </svg>
      <span class="dash-endlabel cur" style="top:${yc}%" aria-hidden="true">${money(cur[cur.length - 1])}</span>
      ${cmp ? `<span class="dash-endlabel cmp" style="top:${yp}%" aria-hidden="true">${money(cmp[cmp.length - 1])}</span>` : ""}
      <span class="dash-cross" hidden></span>
      </div>
      <span class="dash-tip dash-linetip" hidden></span>
      <span class="dash-axis start" aria-hidden="true">${shortDate(st.rg.start)}</span><span class="dash-axis end" aria-hidden="true">${shortDate(addDays(st.rg.start, n - 1))}</span>
    </div>
    <p class="sr-only dash-live" aria-live="polite"></p>
    ${monthTable(st, kinds, title)}
  </figure>`;
}

/* Table view: each month of the period, with the matching comparison month and the change. */
function monthTable(st, kinds, title) {
  const curM = monthsIn(st.rg), cmpM = st.cmp ? monthsIn(st.cmp) : [];
  const val = (mo) => { const t = sumMoves(st.rows, mo, st.now); return kinds.reduce((s, k) => s + t[k], 0); };
  const ml = m => m.month.toLocaleDateString("en-US", { month: "short", year: "numeric" });
  const rows = curM.map((m, i) => {
    const v = val(m), c = cmpM[i] ? val(cmpM[i]) : null;
    return `<tr><td>${ml(m)}</td><td class="num">${money(v)}</td>${st.cmp ? `<td>${cmpM[i] ? ml(cmpM[i]) : "—"}</td><td class="num">${c == null ? "—" : money(c)}</td><td class="num">${c == null ? "—" : changeText(v, c).txt}</td>` : ""}</tr>`;
  }).join("");
  return `<details class="dash-details"><summary>Show as a table</summary>
    <div class="table-wrap" tabindex="0" role="region" aria-label="${esc(title)} table"><table class="xp-table dash-table">
      <thead><tr><th scope="col">Month</th><th scope="col" class="num">Amount</th>${st.cmp ? `<th scope="col">Compared month</th><th scope="col" class="num">Amount</th><th scope="col" class="num">Change</th>` : ""}</tr></thead>
      <tbody>${rows}</tbody>
    </table></div>
  </details>`;
}
/* Comparison, or a single-month period, uses the running-total line; otherwise monthly columns. */
const trendChart = (st, kinds, title) => st.cmp || monthsIn(st.rg).length < 2 ? lineChart(st, kinds, title) : columnChart(st, kinds, title);

/* Hover, touch and arrow keys on the line chart: a crosshair and the values for that day. */
function lineAt(fig, i) {
  const d = JSON.parse(fig.dataset.series), n = Math.max(d.cur.length, d.cmp ? d.cmp.length : 0);
  i = Math.max(0, Math.min(n - 1, i));
  fig.dataset.idx = i;
  const plot = fig.querySelector(".dash-lineplot"), cross = plot.querySelector(".dash-cross"), tip = plot.querySelector(".dash-linetip");
  const pct = n > 1 ? (i / (n - 1)) * 100 : 0;
  const day = (s, k) => new Date(s + k * DAY).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  const cv = i < d.cur.length ? money(d.cur[i]) : "—", pv = d.cmp ? (i < d.cmp.length ? money(d.cmp[i]) : "—") : null;
  cross.hidden = tip.hidden = false;
  cross.style.left = pct + "%";
  tip.style.left = pct + "%";
  tip.classList.toggle("flip", pct > 60);
  tip.innerHTML = `Day ${i + 1}<span><i class="key solid"></i>${day(d.start, i)}: <b>${cv}</b></span>${pv != null ? `<span><i class="key dashed"></i>${day(d.cstart, i)}: <b>${pv}</b></span>` : ""}`;
  fig.querySelector(".dash-live").textContent = `Day ${i + 1}. ${day(d.start, i)}: ${cv}.${pv != null ? ` ${day(d.cstart, i)}: ${pv}.` : ""}`;
}
function lineHide(fig) { fig.querySelectorAll(".dash-cross, .dash-linetip").forEach(e => { e.hidden = true; }); }
function linePointer(e) {
  const plot = e.target.closest(".dash-lineplot");
  document.querySelectorAll(".dash-line").forEach(f => { if (!plot || !f.contains(plot)) { if (document.activeElement !== f.querySelector(".dash-lineplot")) lineHide(f); } });
  if (!plot) return;
  const fig = plot.closest(".dash-line"), d = JSON.parse(fig.dataset.series), n = Math.max(d.cur.length, d.cmp ? d.cmp.length : 0);
  const box = plot.getBoundingClientRect();
  lineAt(fig, Math.round(((e.clientX - box.left) / box.width) * (n - 1)));
}
document.addEventListener("pointermove", linePointer);
document.addEventListener("pointerdown", linePointer); // a tap on a phone shows that day too
document.addEventListener("keydown", e => {
  const plot = e.target.closest && e.target.closest(".dash-lineplot");
  if (!plot) return;
  const fig = plot.closest(".dash-line"), i = +(fig.dataset.idx || 0), d = JSON.parse(fig.dataset.series);
  const n = Math.max(d.cur.length, d.cmp ? d.cmp.length : 0), step = e.shiftKey ? 7 : 1;
  const next = { ArrowRight: i + step, ArrowLeft: i - step, Home: 0, End: n - 1 }[e.key];
  if (next == null) return;
  e.preventDefault();
  lineAt(fig, next);
});
document.addEventListener("focusin", e => { const p = e.target.closest && e.target.closest(".dash-lineplot"); if (p) { const f = p.closest(".dash-line"); lineAt(f, +(f.dataset.idx || JSON.parse(f.dataset.series).cur.length - 1)); } });
document.addEventListener("focusout", e => { const p = e.target.closest && e.target.closest(".dash-lineplot"); if (p) lineHide(p.closest(".dash-line")); });

const dashNote = `<p class="notice-soft dash-note small"><b>Proposed reports, sample figures.</b> These reports are a proposal, and every amount here is fictional demo data. Plan and service fees haven't been set, so they aren't included. Quests you move along in the workroom are added, dated today.</p>`;
/* Tabs: one report at a time, so phones don't face one long scroll. The open tab is kept in the
   address (?tab=...), so it survives a filter change and can be bookmarked. Printing shows them all. */
function dashTabs(params, items) {
  const active = items.some(t => t.key === params.get("tab")) ? params.get("tab") : items[0].key;
  const nav = `<div class="dash-tabs-mark" aria-hidden="true"></div><div class="dash-tabs" role="tablist" aria-label="Reports">${items.map(t => `<button type="button" role="tab" id="tab-${t.key}" aria-controls="panel-${t.key}" aria-selected="${t.key === active}" tabindex="${t.key === active ? 0 : -1}" data-dash-tab="${t.key}" data-filters="${t.filters ? 1 : 0}">${t.label}</button>`).join("")}</div>`;
  const panel = key => `class="dash-section" role="tabpanel" id="panel-${key}" aria-labelledby="tab-${key}" tabindex="0"${key === active ? "" : " hidden"}`;
  return { nav, panel, filtersOn: items.find(t => t.key === active).filters };
}

/* Funds a business has paid in that haven't reached a creator yet, as of today. */
function heldFor(rows, now) {
  const heldRows = rows.map(r => {
    const s = stageOf(r, now), cap = r.quest.bonus ? r.quest.bonus.cap : 0;
    if (s === "progress") return { r, s, held: r.quest.base + cap, next: r.fromWorkroom ? "Released when you approve the draft, or automatically 5 days after it's submitted" : `Due about ${shortDate(r.approved)}`, back: 0, when: r.approved };
    if (s === "approved") return { r, s, held: r.quest.base + cap, next: `Base pay releases ${shortDate(r.paid)}`, back: 0, when: r.paid };
    if (s === "tracking") { const so = bonusSoFar(r, now); return { r, s, held: cap, next: `Bonus window ends ${shortDate(r.bonusEnds)}; ${money(so)} earned so far`, back: cap - so, when: r.bonusEnds }; }
    return null;
  }).filter(Boolean).sort((a, z) => a.r.approved - z.r.approved);
  const heldWork = heldRows.filter(h => h.s !== "tracking").reduce((s, h) => s + h.held, 0);
  const heldBonus = heldRows.filter(h => h.s === "tracking").reduce((s, h) => s + h.held, 0);
  return { heldRows, heldWork, heldBonus, expectedBack: heldRows.reduce((s, h) => s + h.back, 0) };
}

/* Cost per quest: finished engagements, grouped by quest, in a range. */
function costFor(rows, range, now) {
  const groups = {};
  rows.forEach(r => {
    if (stageOf(r, now) === "progress" || !inRange(r.approved, range)) return;
    const g = groups[r.quest.key] = groups[r.quest.key] || { q: r.quest, rows: [], date: r.approved };
    g.rows.push(r); if (r.approved > g.date) g.date = r.approved;
  });
  return Object.values(groups).sort((a, z) => z.date - a.date).map(g => {
    let cash = 0, credit = 0, pieces = 0, kills = 0, revs = 0, tracking = false;
    g.rows.forEach(r => {
      moves(r, now).forEach(m => { if (m.kind === "loot") credit += m.amount; else if (m.kind !== "refund") cash += m.amount; });
      if (r.killed) kills++; else pieces += r.quest.pieces;
      if (!r.killed && stageOf(r, now) === "approved") cash += r.quest.base; // approved: the cost is set even if payout is pending
      if (stageOf(r, now) === "tracking") tracking = true;
      revs += r.revisionsUsed;
    });
    return { g, cash, credit, pieces, kills, revs: revs / g.rows.length, tracking };
  });
}
const perPiece = list => { const c = list.reduce((s, x) => s + x.cash, 0), n = list.reduce((s, x) => s + x.pieces, 0); return n ? Math.round(c / n) : null; };

/* A creator's money on its way, as of today. */
function payoutsFor(rows, now) {
  const stages = rows.map(r => ({ r, s: stageOf(r, now) }));
  const held = stages.filter(x => x.s === "progress").reduce((s, x) => s + x.r.quest.base, 0);
  const approved = stages.filter(x => x.s === "approved");
  const tracking = stages.filter(x => x.s === "tracking" || (x.s === "approved" && x.r.quest.bonus));
  const soFar = tracking.reduce((s, x) => s + bonusSoFar(x.r, now), 0), capLeft = tracking.reduce((s, x) => s + x.r.quest.bonus.cap, 0);
  const paid30 = sumMoves(rows, { start: addDays(now, -30), end: now }, now).cash;
  const upcoming = [
    ...stages.filter(x => x.s === "progress").map(x => ({ r: x.r, what: "Base pay, held", amount: x.r.quest.base, when: x.r.fromWorkroom ? "When the business approves (automatic after 5 days without a reply)" : `About ${shortDate(x.r.paid)}`, sort: x.r.paid })),
    ...approved.map(x => ({ r: x.r, what: "Base pay, approved", amount: x.r.quest.base, when: shortDate(x.r.paid), sort: x.r.paid })),
    ...tracking.map(x => ({ r: x.r, what: `Bonus, ${money(bonusSoFar(x.r, now))} earned so far`, amount: x.r.quest.bonus.cap, cap: true, when: shortDate(x.r.bonusEnds), sort: x.r.bonusEnds }))
  ].sort((a, z) => a.sort - z.sort);
  return { stages, held, approved, tracking, soFar, capLeft, paid30, upcoming };
}

/* ---------- Business reports ---------- */
function bizDashboard(b, params) {
  const st = dashState(params, ledger().filter(r => r.quest.businessId === b.id), "business");
  const { now, rg, cmp } = st;
  const t = sumMoves(st.rows, rg, now), p = sumMoves(st.rows, cmp, now);
  t.fund = fundedIn(st.rows, rg, now); if (p) p.fund = fundedIn(st.rows, cmp, now);
  const rows = st.allRows; // snapshots ignore the filters

  // Funds held today
  const { heldRows, heldWork, heldBonus, expectedBack } = heldFor(rows, now);
  const stageLabel = { progress: "Work in progress", approved: "Approved", tracking: "Bonus tracking" };

  const costRows = costFor(st.rows, rg, now), cpp = perPiece(costRows), cppPrev = cmp ? perPiece(costFor(st.rows, cmp, now)) : null;
  const tabs = dashTabs(params, [{ key: "spend", label: "Spend", filters: true }, { key: "held", label: "Funds held" }, { key: "cost", label: "Cost", filters: true }]);

  return `
  <div class="wrap page dash">
    ${printHead(st, b.name)}
    <div class="page-head">
      <p class="dash-back small"><a href="#/dashboard">← Dashboard</a></p>
      <p class="eyebrow">${esc(b.name)}</p>
      <h1>Reports</h1>
      <p class="greet">What your creator content costs, and where your money is right now.</p>
    </div>
    ${dashNote}
    ${tabs.nav}
    ${filterRow(st, "the Spend and Cost tabs", tabs.filtersOn)}

    <section ${tabs.panel("spend")}>
      <div class="dash-head"><h2 id="h-spend">Spend summary</h2></div>
      <p class="muted small">${PERIODS[st.period]}, ${rangeLabel(rg)}. Funded counts the day you paid in; released counts the day money reached the creator.</p>
      <div class="stats dash-stats">
        ${sumTile(`Funded from your account ${info("funded")}`, "fund", t, p, st, null)}
        ${sumTile("Released to creators", "cash", t, p, st, null)}
        ${sumTile("Base pay released", "base", t, p, st, null)}
        ${sumTile("Bonuses released", "bonus", t, p, st, null)}
      </div>
      <ul class="dash-extra small">
        <li>Kill fees released: <b>${money(t.killFee)}</b>${prevNote(p, "killFee")}</li>
        <li>Returned to you: <b>${money(t.refund)}</b> (unearned bonuses and the rest of base pay on rejected work)${prevNote(p, "refund")}</li>
        <li>Product or store credit given: <b>${money(t.loot)}</b> retail value${prevNote(p, "loot")} ${info("productCredit")}<br><span class="muted">Your books usually record this at what it cost you, not retail. Ask your accountant.</span></li>
        <li>Total program cost: <b>${money(t.cash)}</b> released to creators, plus your cost of the product credit, plus the ${esc(b.plan)} plan fee and processing fees (<span class="ph">prices to be set</span>)</li>
      </ul>
      ${trendChart(st, ["base", "bonus", "killFee"], "Released to creators")}
    </section>

    <section ${tabs.panel("held")}>
      <div class="dash-head"><h2 id="h-held">Funds held and committed ${info("held")}</h2></div>
      <p class="muted small">As of today, ${shortDate(now)}. Not affected by the filters.</p>
      <div class="stats dash-stats">
        ${tile("Held now", heldWork + heldBonus)}
        ${tile("For work in progress", heldWork, `<span class="muted small">Base pay, plus bonus caps</span>`)}
        ${tile("Bonus caps being tracked", heldBonus)}
        ${tile("Expected back to you", expectedBack, `<span class="muted small">Estimate, if no more results come in</span>`)}
      </div>
      ${heldRows.length ? `
      <div class="table-wrap" tabindex="0" role="region" aria-label="Funds held, by quest (scrolls sideways)"><table class="xp-table dash-table">
        <thead><tr><th scope="col">Quest</th><th scope="col">Creator</th><th scope="col">Stage</th><th scope="col" class="num">Held</th><th scope="col">What happens next</th></tr></thead>
        <tbody>${heldRows.map(h => `<tr><td>${questName(h.r)}</td><td>${creatorLink(h.r)}</td><td>${stageLabel[h.s]}</td><td class="num">${money(h.held)}</td><td>${h.next}</td></tr>`).join("")}</tbody>
      </table></div>` : `<p class="muted">Nothing is held right now.</p>`}
    </section>

    <section ${tabs.panel("cost")}>
      <div class="dash-head"><h2 id="h-cost">Cost per quest ${info("costPerPiece")}</h2></div>
      <p class="muted small">${PERIODS[st.period]}, ${rangeLabel(rg)}. Quests with at least one creator's work finished.${cpp != null ? ` Overall: <b>${money(cpp)}</b> per usable piece${cmp ? (cppPrev != null ? ` (${money(cppPrev)} in the comparison)` : " (no finished quests in the comparison)") : ""}.` : ""}</p>
      ${costRows.length ? `
      <div class="table-wrap" tabindex="0" role="region" aria-label="Cost per quest (scrolls sideways)"><table class="xp-table dash-table">
        <thead><tr><th scope="col">Quest</th><th scope="col">Finished</th><th scope="col" class="num">Creators</th><th scope="col" class="num">Usable pieces</th><th scope="col" class="num">Cash cost</th><th scope="col" class="num">Product credit</th><th scope="col" class="num">Per piece</th><th scope="col" class="num">Revisions used</th><th scope="col">Result</th></tr></thead>
        <tbody>${costRows.map(c => `<tr>
          <td>${esc(c.g.q.title)} ${tierBadge(c.g.q.tier)}</td><td>${shortDate(c.g.date)}</td>
          <td class="num">${c.g.rows.length}</td><td class="num">${c.pieces}</td>
          <td class="num">${money(c.cash)}${c.tracking ? "<sup>*</sup>" : ""}</td><td class="num">${c.credit ? money(c.credit) : "—"}</td>
          <td class="num">${c.pieces ? money(Math.round(c.cash / c.pieces)) : "—"}</td>
          <td class="num">${c.revs.toFixed(1)} of ${c.g.q.revisions}</td>
          <td>${c.kills ? `${c.g.rows.length - c.kills} approved, ${c.kills} kill fee` : "All approved"}</td></tr>`).join("")}</tbody>
      </table></div>
      ${costRows.some(c => c.tracking) ? `<p class="muted small"><sup>*</sup> Bonus results are still being tracked; the cost may rise up to the cap.</p>` : ""}` : `<p class="muted">No finished quests in this period.</p>`}
    </section>
    ${printFoot}
  </div>`;
}

/* ---------- Creator dashboard ---------- */
function creatorDashboard(c, params) {
  const st = dashState(params, ledger().filter(r => r.creatorId === c.id), "creator");
  const { now, rg, cmp } = st;
  const t = sumMoves(st.rows, rg, now), p = sumMoves(st.rows, cmp, now);
  const rows = st.allRows; // snapshots and the tax summary ignore the filters

  // Payout status
  const { stages, held, approved, tracking, soFar, capLeft, paid30, upcoming } = payoutsFor(rows, now);
  const recent = [];
  rows.forEach(r => moves(r, now).forEach(m => { if (m.kind !== "refund") recent.push({ r, m }); }));
  recent.sort((a, z) => z.m.date - a.m.date);
  const kindLabel = { base: "Base pay", bonus: "Performance bonus", killFee: "Kill fee", loot: "Product or store credit" };

  // Year-end tax summary (calendar year; ignores the filter row)
  const years = [...new Set(rows.flatMap(r => moves(r, now).map(m => m.date.getFullYear())))].sort((a, z) => z - a);
  const year = years.includes(+params.get("year")) ? +params.get("year") : (years[0] || now.getFullYear());
  const yr = { start: new Date(year, 0, 1), end: new Date(year, 11, 31, 23, 59, 59) };
  const byBiz = {};
  rows.forEach(r => moves(r, now).forEach(m => {
    if (!inRange(m.date, yr) || m.kind === "refund") return;
    const x = byBiz[r.quest.businessId] = byBiz[r.quest.businessId] || { cash: 0, credit: 0, payments: 0 };
    if (m.kind === "loot") x.credit += m.amount; else { x.cash += m.amount; x.payments++; }
  }));
  const taxRows = Object.entries(byBiz).sort((a, z) => (z[1].cash + z[1].credit) - (a[1].cash + a[1].credit));
  const tot = taxRows.reduce((s, [, x]) => ({ cash: s.cash + x.cash, credit: s.credit + x.credit, payments: s.payments + x.payments }), { cash: 0, credit: 0, payments: 0 });
  const th = TAX_THRESHOLDS[year], hs = historyStart(now);
  const partialYear = year === hs.getFullYear() && hs.getMonth() > 0;
  const tabs = dashTabs(params, [{ key: "earn", label: "Earnings", filters: true }, { key: "payouts", label: "Payouts" }, { key: "tax", label: "Tax summary" }]);

  return `
  <div class="wrap page dash">
    ${printHead(st, c.name)}
    <div class="page-head">
      <p class="dash-back small"><a href="#/dashboard">← Dashboard</a></p>
      <p class="eyebrow">${esc(c.name)} · ${standing(c).rank.name}</p>
      <h1>Reports</h1>
      <p class="greet">What you've earned, what's on its way, and what to hand your tax preparer.</p>
    </div>
    ${dashNote}
    ${tabs.nav}
    ${filterRow(st, "the Earnings tab", tabs.filtersOn)}

    <section ${tabs.panel("earn")}>
      <div class="dash-head"><h2 id="h-earn">Earnings summary</h2></div>
      <p class="muted small">${PERIODS[st.period]}, ${rangeLabel(rg)}. Counted when the money is paid out to you.</p>
      <div class="stats dash-stats">
        ${sumTile("Cash earned", "cash", t, p, st, true)}
        ${sumTile("Base pay", "base", t, p, st, true)}
        ${sumTile("Performance bonuses", "bonus", t, p, st, true)}
        ${sumTile("Kill fees", "killFee", t, p, st, null)}
      </div>
      <ul class="dash-extra small">
        <li>Product or store credit received: <b>${money(t.loot)}</b> retail value${prevNote(p, "loot")} ${info("productCredit")}</li>
        <li>Cash plus product credit: <b>${money(t.cash + t.loot)}</b>${p ? ` <span class="muted">(${money(p.cash + p.loot)} in the comparison)</span>` : ""}</li>
        <li>GuildPost service fee: <span class="ph">to be set</span> (not deducted here)</li>
      </ul>
      ${trendChart(st, ["base", "bonus", "killFee"], "Cash earned")}
    </section>

    <section ${tabs.panel("payouts")}>
      <div class="dash-head"><h2 id="h-pay">Payout status ${info("payoutStages")}</h2></div>
      <p class="muted small">As of today, ${shortDate(now)}. Not affected by the filters.</p>
      <div class="stats dash-stats">
        ${tile("Held for work in progress", held)}
        ${tile("Approved, payout coming", approved.reduce((s, x) => s + x.r.quest.base, 0))}
        ${tile("Bonuses being tracked", soFar, capLeft ? `<span class="muted small">Earned so far, of up to ${money(capLeft)}</span>` : "")}
        ${tile("Paid in the last 30 days", paid30)}
      </div>
      <h3>Coming up</h3>
      ${upcoming.length ? `
      <div class="table-wrap" tabindex="0" role="region" aria-label="Upcoming payouts (scrolls sideways)"><table class="xp-table dash-table">
        <thead><tr><th scope="col">Quest</th><th scope="col">Business</th><th scope="col">Payment</th><th scope="col" class="num">Amount</th><th scope="col">Expected</th></tr></thead>
        <tbody>${upcoming.map(u => `<tr><td>${questName(u.r)}</td><td>${bizLink(u.r.quest.businessId)}</td><td>${u.what}</td><td class="num">${u.cap ? "Up to " : ""}${money(u.amount)}</td><td>${u.when}</td></tr>`).join("")}</tbody>
      </table></div>` : `<p class="muted">Nothing pending right now.</p>`}
      <h3>Recent payments</h3>
      ${recent.length ? `
      <div class="table-wrap" tabindex="0" role="region" aria-label="Recent payments (scrolls sideways)"><table class="xp-table dash-table">
        <thead><tr><th scope="col">Date</th><th scope="col">Quest</th><th scope="col">Business</th><th scope="col">Type</th><th scope="col" class="num">Amount</th></tr></thead>
        <tbody>${recent.slice(0, 8).map(x => `<tr><td>${shortDate(x.m.date)}</td><td>${questName(x.r)}</td><td>${bizLink(x.r.quest.businessId)}</td><td>${kindLabel[x.m.kind]}</td><td class="num">${money(x.m.amount)}${x.m.kind === "loot" ? " value" : ""}</td></tr>`).join("")}</tbody>
      </table></div>` : `<p class="muted">No payments yet.</p>`}
    </section>

    <section ${tabs.panel("tax")}>
      <div class="dash-head"><h2 id="h-tax">Year-end tax summary ${info("taxForms")}</h2>
        ${years.length > 1 ? `<label class="dash-field"><span>Tax year</span><select data-dash-param="year">${years.map(y => `<option ${y === year ? "selected" : ""}>${y}</option>`).join("")}</select></label>` : ""}</div>
      <p class="muted small">${year}${year === now.getFullYear() ? " so far" : ""}, by the date each payment reached you. Uses the tax year, not the filters.${partialYear ? ` The sample history starts in ${hs.toLocaleDateString("en-US", { month: "long", year: "numeric" })}, so this year is incomplete.` : ""}</p>
      ${taxRows.length ? `
      <div class="table-wrap" tabindex="0" role="region" aria-label="Tax summary by business (scrolls sideways)"><table class="xp-table dash-table">
        <thead><tr><th scope="col">Business</th><th scope="col" class="num">Cash payments</th><th scope="col" class="num">Cash total</th><th scope="col" class="num">Product credit</th><th scope="col" class="num">Total income</th></tr></thead>
        <tbody>${taxRows.map(([id, x]) => `<tr><td>${bizLink(id)}</td><td class="num">${x.payments}</td><td class="num">${money(x.cash)}</td><td class="num">${x.credit ? money(x.credit) : "—"}</td><td class="num">${money(x.cash + x.credit)}</td></tr>`).join("")}</tbody>
        <tfoot><tr><th scope="row">Total</th><th class="num">${tot.payments}</th><th class="num">${money(tot.cash)}</th><th class="num">${money(tot.credit)}</th><th class="num">${money(tot.cash + tot.credit)}</th></tr></tfoot>
      </table></div>
      <button type="button" class="btn" data-tax-csv="${year}">Download for your tax preparer (CSV)</button>` : `<p class="muted">No income recorded for ${year}.</p>`}
      <div class="card dash-taxnote small">
        <h3>About tax forms</h3>
        ${th ? `<p>For payments made in ${year}, the IRS reporting threshold is <b>${money(th.nec)}</b> for Form 1099-NEC, and ${th.k} for Form 1099-K, which payment processors send.</p>` : `<p>Check the IRS website for ${year}'s reporting thresholds.</p>`}
        <p>Which form you get, and from whom, depends on how GuildPost routes payments, and that hasn't been decided. Either way, all of this is taxable income, including product credit and amounts below the thresholds, whether or not a form arrives.</p>
        <p class="muted">This summary isn't tax advice. Your tax preparer can tell you what to report and whether to make quarterly estimated payments.</p>
      </div>
    </section>
    ${printFoot}
  </div>`;
}

/* ---------- Exports ---------- */
const csvLine = l => l.map(v => `"${String(v ?? "").replace(/"/g, '""')}"`).join(",");
function download(name, text) {
  const url = URL.createObjectURL(new Blob([text], { type: "text/csv" }));
  const a = Object.assign(document.createElement("a"), { href: url, download: name });
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
const KIND_CSV = { base: "Base pay", bonus: "Performance bonus", killFee: "Kill fee", loot: "Product or store credit (retail value)", refund: "Returned to business" };

/* The data behind the current view: a short summary of both periods, then one row per payment. */
function dashCsv(st) {
  const isBizSide = st.side === "business", who = isBizSide ? findBiz(viewAs.id).name : creator(viewAs.id).name;
  const t = sumMoves(st.rows, st.rg, st.now), p = sumMoves(st.rows, st.cmp, st.now);
  const kinds = isBizSide ? ["fund", "cash", "base", "bonus", "killFee", "loot", "refund"] : ["cash", "base", "bonus", "killFee", "loot"];
  const names = { cash: isBizSide ? "Released to creators" : "Cash earned", fund: "Funded from your account", ...KIND_CSV };
  if (isBizSide) { t.fund = fundedIn(st.rows, st.rg, st.now); if (p) p.fund = fundedIn(st.rows, st.cmp, st.now); }
  const L = [];
  L.push(["GuildPost demo dashboard data: sample data, fictional, not a real record"]);
  L.push(["Account", who], ["Period", `${PERIODS[st.period]} (${rangeLabel(st.rg)})`]);
  if (st.cmp) L.push(["Compared with", `${COMPARES[st.compare]} (${rangeLabel(st.cmp)})`]);
  if (st.by) L.push(["Filter", byLabel(st.allRows, st.side, st.by)]);
  L.push([], ["Summary", "This period (USD)", ...(p ? ["Comparison (USD)", "Change (USD)"] : [])]);
  kinds.forEach(k => L.push([names[k], t[k].toFixed(2), ...(p ? [p[k].toFixed(2), (t[k] - p[k]).toFixed(2)] : [])]));
  L.push([], ["Date", isBizSide ? "Creator" : "Business", "Quest", "Tier", "Type", "Amount (USD)", "In"]);
  const items = [];
  const add = (range, tag) => st.rows.forEach(r => moves(r, st.now).forEach(m => {
    if (!inRange(m.date, range) || (!isBizSide && m.kind === "refund")) return;
    items.push([m.date, isBizSide ? (r.creatorId ? creator(r.creatorId).name : "Another creator") : findBiz(r.quest.businessId).name, r.quest.title, r.quest.tier, KIND_CSV[m.kind], m.amount.toFixed(2), tag]);
  }));
  add(st.rg, "This period");
  if (st.cmp) add(st.cmp, "Comparison");
  items.sort((a, z) => a[0] - z[0]).forEach(x => { x[0] = x[0].toISOString().slice(0, 10); L.push(x); });
  return L.map(csvLine).join("\r\n");
}

function taxCsv(c, year) {
  const now = new Date(), yr = { start: new Date(year, 0, 1), end: new Date(year, 11, 31, 23, 59, 59) };
  const lines = [["Date", "Business", "Quest", "Type", "Amount (USD)"]];
  const items = [];
  ledger().filter(r => r.creatorId === c.id).forEach(r => moves(r, now).forEach(m => { if (m.kind !== "refund" && inRange(m.date, yr)) items.push({ r, m }); }));
  items.sort((a, z) => a.m.date - z.m.date).forEach(({ r, m }) =>
    lines.push([m.date.toISOString().slice(0, 10), findBiz(r.quest.businessId).name, r.quest.title, KIND_CSV[m.kind], m.amount.toFixed(2)]));
  lines.push([], ["GuildPost demo: sample data, not a real tax record."]);
  return lines.map(csvLine).join("\r\n");
}

function currentState() {
  const p = new URLSearchParams(location.hash.split("?")[1] || "");
  return isBiz() ? dashState(p, ledger().filter(r => r.quest.businessId === viewAs.id), "business")
    : dashState(p, ledger().filter(r => r.creatorId === viewAs.id), "creator");
}

/* Print: open every table view so the PDF holds the numbers, then put them back. */
let openedForPrint = [];
window.addEventListener("beforeprint", () => {
  const closed = [...document.querySelectorAll(".dash-details:not([open])")];
  closed.forEach(d => { d.open = true; });
  openedForPrint.push(...closed); // keeps the list if the browser fires this twice
});
window.addEventListener("afterprint", () => { openedForPrint.forEach(d => { d.open = false; }); openedForPrint = []; });

document.addEventListener("click", e => {
  if (e.target.closest("[data-dash-print]")) { window.print(); return; }
  const ab = e.target.closest("[data-dash-acct]");
  if (ab) { const open = ab.getAttribute("aria-expanded") !== "true"; ab.setAttribute("aria-expanded", open); document.getElementById("dash-acct").hidden = !open; return; }
  const ac = e.target.closest("[data-acct-csv]");
  if (ac && isBiz()) {
    const st = currentState(), kind = ac.dataset.acctCsv;
    download(`guildpost-demo-${kind === "qbo" ? "quickbooks" : "transactions"}-${isoDay(st.rg.start)}-to-${isoDay(st.rg.end)}.csv`, acctCsv(st, kind));
    toast(kind === "qbo" ? "Downloaded the QuickBooks Online file" : "Downloaded the transactions file");
    return;
  }
  if (e.target.closest("[data-dash-csv]") && !isGuest()) {
    const st = currentState();
    download(`guildpost-demo-${st.side}-${st.period}${st.cmp ? "-vs-" + st.compare : ""}-${st.now.toISOString().slice(0, 10)}.csv`, dashCsv(st));
    toast("Downloaded the report data");
    return;
  }
  const b = e.target.closest("[data-tax-csv]");
  if (b && viewAs.type === "creator") {
    const year = +b.dataset.taxCsv;
    download(`guildpost-demo-income-${year}.csv`, taxCsv(creator(viewAs.id), year));
    toast("Downloaded your income summary");
  }
});

/* The tab bar sticks under the top bar. It slides away while you scroll down to read,
   and slides back in when you scroll up, like the floating buttons. It stays while a tab
   has keyboard focus, and never hides before it reaches the top. */
const tabsTop = () => (document.querySelector(".topbar")?.getBoundingClientRect().height || 0) + 8;
let tabsLastY = window.scrollY;
function placeTabs() {
  const bar = document.querySelector(".dash-tabs"), mark = document.querySelector(".dash-tabs-mark");
  if (!bar || !mark) return;
  const top = tabsTop(), y = window.scrollY;
  bar.style.top = top + "px";
  const stuck = mark.getBoundingClientRect().top < top;
  bar.classList.toggle("stuck", stuck);
  if (!stuck || bar.contains(document.activeElement)) bar.classList.remove("away");
  else if (Math.abs(y - tabsLastY) > 4) bar.classList.toggle("away", y > tabsLastY);
  if (Math.abs(y - tabsLastY) > 4 || !stuck) tabsLastY = y;
}
window.addEventListener("scroll", placeTabs, { passive: true });
window.addEventListener("resize", placeTabs);
document.addEventListener("focusin", e => { if (e.target.closest && e.target.closest(".dash-tabs")) e.target.closest(".dash-tabs").classList.remove("away"); });

/* Switching tabs shows one panel and hides the rest, without redrawing the page. */
function showTab(btn, focus) {
  const list = btn.closest("[role=tablist]");
  list.querySelectorAll("[role=tab]").forEach(t => {
    const on = t === btn;
    t.setAttribute("aria-selected", on); t.tabIndex = on ? 0 : -1;
    document.getElementById(t.getAttribute("aria-controls")).hidden = !on;
  });
  document.querySelector(".dash-filters")?.classList.toggle("snap", btn.dataset.filters !== "1");
  // If the bar is riding along further down the page, jump back to the top of the new report.
  const mark = document.querySelector(".dash-tabs-mark");
  if (mark && mark.getBoundingClientRect().top < 0) window.scrollTo(0, mark.getBoundingClientRect().top + window.scrollY - tabsTop());
  const p = new URLSearchParams(location.hash.split("?")[1] || "");
  p.set("tab", btn.dataset.dashTab);
  history.replaceState(null, "", "#/reports?" + p.toString());
  if (focus) btn.focus();
}
document.addEventListener("click", e => { const t = e.target.closest("[data-dash-tab]"); if (t) showTab(t); });
document.addEventListener("keydown", e => {
  const t = e.target.closest && e.target.closest("[data-dash-tab]");
  if (!t) return;
  const all = [...t.parentNode.children], i = all.indexOf(t);
  const next = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: all.length - 1 }[e.key];
  if (next == null) return;
  e.preventDefault();
  showTab(all[(next + all.length) % all.length], true);
});

/* Filter and year pickers rewrite the address, so a view can be bookmarked or shared. */
document.addEventListener("change", e => {
  const sel = e.target.closest("[data-dash-param]");
  if (!sel) return;
  const p = new URLSearchParams(location.hash.split("?")[1] || "");
  if (sel.value) p.set(sel.dataset.dashParam, sel.value); else p.delete(sel.dataset.dashParam);
  const name = sel.dataset.dashParam, q = p.toString();
  history.replaceState(null, "", "#/reports" + (q ? "?" + q : ""));
  render(true);
  document.querySelector(`[data-dash-param="${name}"]`)?.focus();
});

function pageReports(params) {
  if (isGuest()) return `<div class="wrap page narrow"><div class="card center"><h1>Reports</h1><p>Sign in to see your spend or earnings, payouts and reports.</p><a class="btn primary" href="#/signin?next=%23%2Freports">Sign in</a></div></div>`;
  if (isBiz()) { const b = findBiz(viewAs.id); return b ? bizDashboard(b, params) : notFound(); }
  const c = creator(viewAs.id);
  return c ? creatorDashboard(c, params) : notFound();
}

/* ============================================================
   Dashboard (#/dashboard): the short version. One card per report, with
   the headline numbers and a link into the full report. Each person picks
   which cards to show and in what order, like the corner lists in
   Settings > Display. Saved in qb_dashboard (only with "Allow all" storage).
   ============================================================ */
const HOME_CARDS = {
  business: { spend: "Spend", held: "Funds held", cost: "Cost" },
  creator: { earn: "Earnings", payouts: "Payouts", tax: "Tax summary" }
};
const homeLayout = store.init("dashboard", {});
function homeCards(side) { // the saved order, minus anything unknown; everything by default
  const keys = Object.keys(HOME_CARDS[side]), saved = homeLayout[side];
  return Array.isArray(saved) ? saved.filter(k => keys.includes(k)) : keys.slice();
}
function saveHome(side, list) { homeLayout[side] = list; store.set("dashboard", homeLayout); }

/* Year to date, compared with the same days last year: the same view the full reports start from, plus a comparison. */
function homeState(rows, side) {
  const now = new Date(), rg = periodRange("ytd", now), cmp = compareRange(rg, "yoy");
  return { now, rg, cmp, compare: "yoy", rows, side };
}
const homeCard = (key, title, scope, body, report) => `
  <section class="home-card" aria-labelledby="hc-${key}">
    <div class="home-card-head"><h2 id="hc-${key}">${title}</h2><span class="muted small">${scope}</span></div>
    ${body}
    <a class="home-more" href="#/reports?tab=${key}">Full report<span class="sr-only">: ${report}</span> <span aria-hidden="true">→</span></a>
  </section>`;
const homeBig = (value, label, delta = "") => `<p class="home-big"><b>${money(value)}</b> <span>${label}</span></p>${delta ? `<p class="home-delta small">${delta}</p>` : ""}`;
const homeFacts = items => `<ul class="home-facts small">${items.map(([l, v]) => `<li><span>${l}</span><b>${v}</b></li>`).join("")}</ul>`;

function bizHomeCard(key, b, rows, st) {
  const { now, rg, cmp } = st;
  if (key === "spend") {
    const t = sumMoves(rows, rg, now), p = sumMoves(rows, cmp, now);
    return homeCard(key, "Spend", "Year to date", homeBig(t.cash, "released to creators", deltaLine(t.cash, p.cash, st, null)) +
      homeFacts([["Funded from your account", money(fundedIn(rows, rg, now))], ["Product credit given (retail)", money(t.loot)]]), "Spend");
  }
  if (key === "held") {
    const h = heldFor(rows, now), next = h.heldRows.slice().sort((a, z) => a.when - z.when)[0];
    return homeCard(key, "Funds held", "As of today", homeBig(h.heldWork + h.heldBonus, "held now") +
      homeFacts([["Expected back to you", money(h.expectedBack)], ["Next", next ? `${esc(next.r.quest.title)}, ${shortDate(next.when)}` : "Nothing held"]]), "Funds held");
  }
  const list = costFor(rows, rg, now), cpp = perPiece(list), prev = perPiece(costFor(rows, cmp, now));
  return homeCard(key, "Cost", "Year to date", cpp != null
    ? homeBig(cpp, "per usable piece", prev != null ? deltaLine(cpp, prev, st, false) : "") +
      homeFacts([["Quests finished", list.length], ["Usable pieces", list.reduce((s, x) => s + x.pieces, 0)]])
    : `<p class="muted">No finished quests yet this year.</p>`, "Cost per quest");
}

function creatorHomeCard(key, c, rows, st) {
  const { now, rg, cmp } = st;
  if (key === "earn") {
    const t = sumMoves(rows, rg, now), p = sumMoves(rows, cmp, now);
    return homeCard(key, "Earnings", "Year to date", homeBig(t.cash, "cash earned", deltaLine(t.cash, p.cash, st, true)) +
      homeFacts([["Product credit received (retail)", money(t.loot)], ["Cash plus product credit", money(t.cash + t.loot)]]), "Earnings");
  }
  if (key === "payouts") {
    const d = payoutsFor(rows, now), next = d.upcoming.find(u => !u.cap);
    const coming = d.held + d.approved.reduce((s, x) => s + x.r.quest.base, 0);
    return homeCard(key, "Payouts", "As of today", homeBig(coming, "on its way") +
      homeFacts([["Bonuses earned so far", money(d.soFar)], ["Next payout", next ? `${money(next.amount)}, ${next.r.fromWorkroom && next.sort > addDays(now, 365) ? "when approved" : shortDate(next.sort)}` : "Nothing pending"]]), "Payout status");
  }
  const y = now.getFullYear(), yr = { start: new Date(y, 0, 1), end: now }, t = sumMoves(rows, yr, now), th = TAX_THRESHOLDS[y];
  return homeCard(key, "Tax summary", `${y} so far`, homeBig(t.cash + t.loot, "total income") +
    homeFacts([["Cash", money(t.cash)], ["Product credit", money(t.loot)]]) +
    `<p class="muted small home-note">All of it is taxable, with or without a form.${th ? ` The ${y} Form 1099-NEC threshold is ${money(th.nec)}.` : ""}</p>`, "Year-end tax summary");
}

/* The "Customize" panel: the same list, arrow and add controls as Settings > Display. */
function homeEditor(side, shown) {
  const names = HOME_CARDS[side], others = Object.keys(names).filter(k => !shown.includes(k));
  return `<div class="home-edit" id="home-edit" hidden>
    <h2 class="h3">Choose what you see at a glance</h2>
    <p class="muted small">Show the cards you want to focus on, in the order you want them. The full reports stay one tap away.</p>
    ${shown.length ? `<ol class="corner-list">${shown.map((k, i) => `
      <li><span class="cl-name">${names[k]}</span>
        <span class="cl-tools">
          <button type="button" class="cl-btn" data-home-nudge="${k}" data-dir="-1" ${i === 0 ? "disabled" : ""} aria-label="Move ${names[k]} up" title="Move up">${ARROW("up")}</button>
          <button type="button" class="cl-btn" data-home-nudge="${k}" data-dir="1" ${i === shown.length - 1 ? "disabled" : ""} aria-label="Move ${names[k]} down" title="Move down">${ARROW("down")}</button>
          <button type="button" class="btn small home-hide" data-home-hide="${k}" aria-label="Hide ${names[k]}">Hide</button>
        </span>
      </li>`).join("")}</ol>` : `<p class="muted small corner-empty">No cards shown.</p>`}
    ${others.length ? `<select class="cl-add" data-home-add aria-label="Add a card to your dashboard">
      <option value="">+ Add a card…</option>
      ${others.map(k => `<option value="${k}">${names[k]}</option>`).join("")}
    </select>` : ""}
    <div class="form-actions"><button type="button" class="btn small" data-home-reset>Show all, default order</button><button type="button" class="btn small primary" data-home-done>Done</button></div>
    ${allowed("dashboard") ? "" : `<p class="muted small">Your choice lasts until you close this tab. To keep it, allow all storage in Cookie settings.</p>`}
  </div>`;
}

function pageHome() {
  if (isGuest()) return `<div class="wrap page narrow"><div class="card center"><h1>Dashboard</h1><p>Sign in to see your dashboard.</p><a class="btn primary" href="#/signin?next=%23%2Fdashboard">Sign in</a></div></div>`;
  const side = isBiz() ? "business" : "creator", who = isBiz() ? findBiz(viewAs.id) : creator(viewAs.id);
  if (!who) return notFound();
  const rows = ledger().filter(r => side === "business" ? r.quest.businessId === who.id : r.creatorId === who.id);
  const st = homeState(rows, side), shown = homeCards(side);
  const card = k => side === "business" ? bizHomeCard(k, who, rows, st) : creatorHomeCard(k, who, rows, st);
  return `
  <div class="wrap page dash home">
    <div class="page-head home-head">
      <div>
        <p class="eyebrow">${esc(who.name)}${side === "creator" ? ` · ${standing(who).rank.name}` : ""}</p>
        <h1>Dashboard</h1>
      </div>
      <div class="home-actions">
        <button type="button" class="btn small" aria-expanded="false" aria-controls="home-edit" data-home-edit>Customize</button>
        <a class="btn small" href="#/reports">All reports</a>
      </div>
    </div>
    <p class="notice-soft dash-note small"><b>Proposed layout, sample figures.</b> Every amount is fictional demo data. Changes are year to date, compared with the same days last year.</p>
    ${homeEditor(side, shown)}
    ${shown.length ? `<div class="home-grid">${shown.map(card).join("")}</div>`
      : `<div class="card center"><p>Your dashboard is empty.</p><button type="button" class="btn" data-home-edit-open>Choose cards to show</button></div>`}
  </div>`;
}

/* Customize: open or close the panel, move, hide or add a card. Changes redraw the page and keep the panel open. */
function homeRedraw(list, focusSel) {
  saveHome(isBiz() ? "business" : "creator", list);
  render(true);
  document.getElementById("home-edit").hidden = false;
  document.querySelector("[data-home-edit]").setAttribute("aria-expanded", "true");
  (document.querySelector(focusSel) || document.querySelector("[data-home-done]")).focus();
}
document.addEventListener("click", e => {
  const side = isBiz() ? "business" : "creator";
  const t = e.target.closest("[data-home-edit],[data-home-edit-open],[data-home-done],[data-home-nudge],[data-home-hide],[data-home-reset]");
  if (!t || viewAs.type === "guest") return;
  const panel = document.getElementById("home-edit"), toggle = document.querySelector("[data-home-edit]");
  if (t.matches("[data-home-edit],[data-home-edit-open],[data-home-done]")) {
    const open = t.hasAttribute("data-home-edit-open") ? true : t.hasAttribute("data-home-done") ? false : panel.hidden;
    panel.hidden = !open; toggle.setAttribute("aria-expanded", open);
    if (open) panel.querySelector("button, select")?.focus(); else toggle.focus();
    return;
  }
  const list = homeCards(side);
  if (t.hasAttribute("data-home-reset")) { homeRedraw(Object.keys(HOME_CARDS[side]), "[data-home-reset]"); toast("Dashboard back to all cards"); return; }
  if (t.hasAttribute("data-home-hide")) {
    const k = t.dataset.homeHide; homeRedraw(list.filter(x => x !== k), "[data-home-add]");
    toast(`${HOME_CARDS[side][k]} hidden`); return;
  }
  const k = t.dataset.homeNudge, i = list.indexOf(k), j = i + +t.dataset.dir;
  if (j < 0 || j >= list.length) return;
  [list[i], list[j]] = [list[j], list[i]];
  homeRedraw(list, `[data-home-nudge="${k}"][data-dir="${t.dataset.dir}"]:not(:disabled)`);
});
document.addEventListener("change", e => {
  const sel = e.target.closest("[data-home-add]");
  if (!sel || !sel.value) return;
  const side = isBiz() ? "business" : "creator", k = sel.value;
  homeRedraw(homeCards(side).concat(k), `[data-home-hide="${k}"]`);
  toast(`${HOME_CARDS[side][k]} added`);
});

/* The menu's Home goes to the dashboard once you're signed in (it will be the home page). */
{
  const prevAfter = window.afterRender;
  window.afterRender = (parts, params) => {
    prevAfter(parts, params);
    const home = document.querySelector('#menuPanel a[data-home]');
    if (home) home.setAttribute("href", isGuest() ? "#/" : "#/dashboard");
  };
}

{
  const prevRoutes = window.ROUTES;
  window.ROUTES = (parts, params) => Object.assign(prevRoutes(parts, params), { dashboard: () => pageHome(), reports: () => pageReports(params) });
}
